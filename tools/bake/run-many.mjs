// node tools/bake/run-many.mjs [--zones=a,b,c | --all] [--lm] [--mau=1024] [--co=4096] [--mode=both] [--chi-nuong] [--skip-done] [--gpus=1080,4060] [--concurrency=8]
// NƯỚNG NHIỀU KHU SONG SONG QUA HÀNG ĐỢI gpu-chay.mjs (1080 Ti nhận trước, 4060 Ti nhận phần tràn <= 4 GB & trần 75% màn hình).
// Mỗi khu 1 job riêng biệt = 1 card NVIDIA (c3d.gpu()). Không bao giờ gộp 2 card 1 render.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ZONES, ZONE_VRAM } from './zones.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const GC = 'E:/CLAUDE CODE/scripts/gpu-chay.mjs';
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const has = k => process.argv.includes(`--${k}`);

const allZones = Object.keys(ZONES);
let zones = has('all') ? allZones : (opt('zones') || '').split(',').filter(Boolean);
if (!zones.length) {
  console.log('Dùng: node tools/bake/run-many.mjs [--zones=lighthouse,academy | --all] [--lm] [--mau=1024] [--co=4096] [--chi-nuong] [--skip-done] [--gpus=1080,4060]');
  process.exit(2);
}

const outDir = path.join(ROOT, 'client/assets/baked');
const inDir = path.join(ROOT, 'tools/bake/in');
if (has('chi-nuong')) {
  zones = zones.filter(z => fs.existsSync(path.join(inDir, `${z}.glb`)));
}
if (has('skip-done')) {
  zones = zones.filter(z => !(
    fs.existsSync(path.join(outDir, `${z}-lm.ktx2`)) &&
    fs.existsSync(path.join(outDir, `${z}-lm-night.ktx2`)) &&
    fs.existsSync(path.join(outDir, `${z}.lm.bin`))
  ));
}

if (!zones.length) { console.log('✓ tất cả khu đã nướng đủ bản ngày + đêm KTX2'); process.exit(0); }

const gpus = opt('gpus') || '1080,4060';
const pinCard = !gpus.includes(',') ? ['--card', gpus] : [];   // bỏ --card để gpu-chay ưu tiên 1080 Ti trước rồi tràn sang 4060 Ti
const concurrency = Math.max(1, Number(opt('concurrency') || 8));
const pass = process.argv.slice(2).filter(a => !/^--(zones|all|gpus|skip-done|concurrency)=?/.test(a) && a !== '--all' && a !== '--skip-done');
if (!pass.includes('--lm') && !has('ao-only')) pass.push('--lm');
if (pass.includes('--lm') && !pass.some(a => a.startsWith('--mau='))) pass.push('--mau=1024');
if (pass.includes('--lm') && !pass.some(a => a.startsWith('--co='))) pass.push('--co=4096');

console.log(`→ Xếp ${zones.length} khu vào hàng đợi gpu-chay (1080 trước, gpus=${gpus}, đồng thời=${concurrency}): ${zones.join(', ')}`);

const queue = [...zones], bad = [], ok = [];
function runZone(zone) {
  return new Promise(res => {
    const vram = String(ZONE_VRAM[zone] || 2);
    const args = [
      GC, ...pinCard, '--vram', vram, '--ten', `lm4096:${zone}`, '--',
      process.execPath, path.join(ROOT, 'tools/bake/run.mjs'), `--zone=${zone}`, ...pass,
    ];
    const p = spawn(process.execPath, args, { cwd: ROOT });
    let tail = '';
    for (const s of [p.stdout, p.stderr]) s.on('data', d => { tail = (tail + d).slice(-3000); });
    p.on('close', c => {
      const line = tail.split('\n').reverse().find(l => /^[✓✗]/.test(l.trim())) || '';
      const card = (tail.match(/\[gpu-chay\] ▶ .*?\(nvidia-smi (\d+)/) || [])[1];
      const tag = card === '0' ? '1080' : card === '1' ? '4060' : 'gpu';
      console.log(`[${tag}] ${zone}: ${c === 0 ? line : '✗ hỏng — ' + tail.slice(-300).replace(/\s+/g, ' ')}`);
      if (c === 0) ok.push(zone); else bad.push(zone);
      res();
    });
  });
}

async function worker(idx) {
  await new Promise(r => setTimeout(r, idx * 400));
  for (let z; (z = queue.shift());) await runZone(z);
}

const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(concurrency, zones.length) }, (_, i) => worker(i)));
console.log(`xong ${ok.length}/${zones.length} khu trong ${((Date.now() - t0) / 1000).toFixed(0)} s${bad.length ? ' · hỏng: ' + bad.join(', ') : ''}`);
process.exit(bad.length ? 1 : 0);
