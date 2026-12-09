// node tools/bake/run-many.mjs --zones=a,b,c [--url=…] [--mau=64] [--tam=1.618] [--chi-nuong] [--gpus=1080 (mặc định) | 1080,4060]
// NƯỚNG NHIỀU KHU SONG SONG TRÊN CẢ HAI CARD (luật máy 06/12: việc nặng chạy song song RTX 4060 Ti + GTX 1080 Ti 11 GB).
// Mỗi card một hàng: khu kế tiếp chờ card rảnh; mỗi tiến trình Blender ghim một card qua BAKE_GPU (bake.py). Card nào hỏng 3 lần → báo, không dừng hàng kia.
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const zones = (opt('zones') || '').split(',').filter(Boolean);
if (!zones.length) { console.log('Dùng: node tools/bake/run-many.mjs --zones=lighthouse,academy [--gpus=4060,1080]'); process.exit(2); }
const gpus = (opt('gpus') || '1080').split(',');
const pass = process.argv.slice(2).filter(a => !/^--(zones|gpus)=/.test(a));
const queue = [...zones], bad = [];
function one(gpu, zone) {
  return new Promise(res => {
    const p = spawn(process.execPath, [path.join(ROOT, 'tools/bake/run.mjs'), `--zone=${zone}`, ...pass], { env: { ...process.env, BAKE_GPU: gpu } });
    let tail = '';
    for (const s of [p.stdout, p.stderr]) s.on('data', d => { tail = (tail + d).slice(-2000); });
    p.on('close', c => { const ok = tail.split('\n').reverse().find(l => /^[✓✗]/.test(l)) || ''; console.log(`[${gpu}] ${zone}: ${c === 0 ? ok : '✗ hỏng — ' + tail.slice(-300).replace(/\s+/g, ' ')}`); if (c !== 0) bad.push(zone); res(); });
  });
}
async function worker(gpu) { for (let z; (z = queue.shift());) await one(gpu, z); }
const t0 = Date.now();
await Promise.all(gpus.map(worker));
console.log(`xong ${zones.length - bad.length}/${zones.length} khu trong ${((Date.now() - t0) / 1000).toFixed(0)} s${bad.length ? ' · hỏng: ' + bad.join(', ') : ''}`);
process.exit(bad.length ? 1 : 0);
