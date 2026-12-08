// node tools/bake/run-many.mjs [--zones=a,b,c | --all] [--lm] [--mau=1024] [--co=4096] [--mode=both] [--chi-nuong] [--skip-done] [--gpus=1080,4060] [--concurrency=8]
// NƯỚNG NHIỀU KHU SONG SONG QUA HÀNG ĐỢI gpu-chay.mjs (1080 Ti nhận trước, 4060 Ti nhận phần tràn <= 4 GB & trần 75% màn hình).
// Mỗi khu 1 job riêng biệt = 1 card NVIDIA (c3d.gpu()). Không bao giờ gộp 2 card 1 render.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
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
const allowOverflow4060 = gpus.includes('4060') && gpus.includes('1080');
const logDir = opt('log-dir') || path.join(ROOT, 'tools/bake/logs');
fs.mkdirSync(logDir, { recursive: true });
const concurrency = Math.max(1, Number(opt('concurrency') || 5));
const pass = process.argv.slice(2).filter(a => !/^--(zones|all|gpus|skip-done|concurrency|log-dir)=?/.test(a) && a !== '--all' && a !== '--skip-done');
if (!pass.includes('--lm') && !has('ao-only')) pass.push('--lm');
if (pass.includes('--lm') && !pass.some(a => a.startsWith('--mau='))) pass.push('--mau=1024');
if (pass.includes('--lm') && !pass.some(a => a.startsWith('--co='))) pass.push('--co=4096');
if (!pass.some(a => a.startsWith('--log-dir='))) pass.push(`--log-dir=${logDir}`);

const smiSnap = () => { try { return execFileSync('nvidia-smi', ['--query-gpu=index,name,utilization.gpu,memory.used,memory.total', '--format=csv,noheader'], { encoding: 'utf8' }).trim(); } catch { return ''; } };
console.log(`→ Xếp ${zones.length} khu vào hàng đợi gpu-chay (1080 ưu tiên chính, 4060 chỉ tràn <= 4 GB, gpus=${gpus}, đồng thời=${concurrency}): ${zones.join(', ')}`);

const queue = [...zones], bad = [], ok = [], records = [];
let overflow4060Vram = 0;

function runZone(zone, workerIdx) {
  return new Promise(res => {
    const vram = Number(ZONE_VRAM[zone] || 2);
    // Luôn ưu tiên 1080 Ti; chỉ 1 luồng tràn được phép mượn 4060 Ti nếu tổng VRAM tràn <= 4 GB
    const canOverflow = allowOverflow4060 && workerIdx === 0 && (overflow4060Vram + vram <= 4);
    const pinCard = canOverflow ? [] : ['--card', gpus.includes('1080') ? '1080' : gpus];
    if (canOverflow) overflow4060Vram += vram;
    const args = [
      GC, ...pinCard, '--vram', String(vram), '--ten', `lm4096:${zone}`, '--',
      process.execPath, path.join(ROOT, 'tools/bake/run.mjs'), `--zone=${zone}`, ...pass,
    ];
    const p = spawn(process.execPath, args, { cwd: ROOT });
    let tail = '';
    const gpuLines = [];
    for (const s of [p.stdout, p.stderr]) s.on('data', d => {
      const txt = String(d);
      tail = (tail + txt).slice(-4000);
      for (const ln of txt.split(/\r?\n/)) if (/\[gpu-chay\]/.test(ln)) gpuLines.push(ln.trim());
    });
    p.on('close', c => {
      if (canOverflow) overflow4060Vram = Math.max(0, overflow4060Vram - vram);
      const line = tail.split('\n').reverse().find(l => /^[✓✗]/.test(l.trim())) || '';
      const card = (tail.match(/\[gpu-chay\] ▶ .*?\(nvidia-smi (\d+)/) || [])[1];
      const tag = card === '0' ? '1080' : card === '1' ? '4060' : (pinCard[1] || 'gpu');
      console.log(`[${tag}] ${zone}: ${c === 0 ? line : '✗ hỏng — ' + tail.slice(-300).replace(/\s+/g, ' ')}`);
      records.push({ zone, card: tag, vram, code: c, summary: line, gpuChay: gpuLines });
      if (c === 0) ok.push(zone); else bad.push(zone);
      res();
    });
  });
}

async function worker(idx) {
  await new Promise(r => setTimeout(r, idx * 400));
  for (let z; (z = queue.shift());) await runZone(z, idx);
}

const t0 = Date.now(), smiBefore = smiSnap();
await Promise.all(Array.from({ length: Math.min(concurrency, zones.length) }, (_, i) => worker(i)));
const smiAfter = smiSnap(), elapsedS = +((Date.now() - t0) / 1000).toFixed(1);
fs.writeFileSync(path.join(logDir, 'run-many-summary.json'), JSON.stringify({ elapsedS, gpus, smiBefore, smiAfter, ok, bad, records }, null, 2));
console.log(`xong ${ok.length}/${zones.length} khu trong ${elapsedS} s${bad.length ? ' · hỏng: ' + bad.join(', ') : ''}`);
process.exit(bad.length ? 1 : 0);
