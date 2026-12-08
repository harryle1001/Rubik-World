// node tools/lod/run.mjs [--only=kit/house_shop_j,den] [--workers=4] [--force] [--no-bake] [--no-gpu-chay] [--meshopt]
// Chạy nền Blender 5.3 qua gpu-chay.mjs (mỗi mô hình 1 job --vram 1) cho mọi .glb tĩnh trong client/assets/models/
// → tạo <tên>.lod1.glb (~38.2%) và <tên>.lod2.glb (~14.6%) có nướng normal map từ LOD0 + xuất GLB Draco (+ meshopt nếu bật)
// → ghi client/assets/models/lod-index.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MODELS_DIR = path.join(ROOT, 'client', 'assets', 'models');
const INDEX_PATH = path.join(MODELS_DIR, 'lod-index.json');
const PY = path.join(ROOT, 'tools', 'lod', 'make_lod.py');
const GPU_CHAY = 'E:/CLAUDE CODE/scripts/gpu-chay.mjs';
const BLENDER = process.env.BLENDER || (fs.existsSync('E:/Apps/Blender-5.3/blender.exe') ? 'E:/Apps/Blender-5.3/blender.exe' : 'D:/Apps/Blender-5.3/blender.exe');

const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const ONLY = arg('only') ? new Set(arg('only').split(',')) : null;
const WORKERS = Math.max(1, Math.min(12, +(arg('workers') || 6)));
const VRAM = +(arg('vram') || 1);
const CARD = arg('card') || '1080';
const FORCE = process.argv.includes('--force');
const NO_BAKE = process.argv.includes('--no-bake');
const NO_GPU_CHAY = process.argv.includes('--no-gpu-chay');
const USE_MESHOPT = process.argv.includes('--meshopt');

function quickIsStatic(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) return false;
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
  if ((j.skins && j.skins.length) || (j.animations && j.animations.length)) return false;
  return true;
}

function scanGlbs(dir, list = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) scanGlbs(p, list);
    else if (e.name.endsWith('.glb') && !/\.lod[12]\.glb$/i.test(e.name) && !/_lod\.glb$/i.test(e.name) && !/\.hlod\.glb$/i.test(e.name)) list.push(p);
  }
  return list;
}

const files = scanGlbs(MODELS_DIR).sort();
const existing = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8')) : {};
const jobs = [];
let preSkipped = 0;

for (const f of files) {
  const rel = path.relative(MODELS_DIR, f).split(path.sep).join('/').replace(/\.glb$/i, '');
  if (ONLY && !ONLY.has(rel)) continue;
  if (!quickIsStatic(f)) { preSkipped++; continue; }
  const lod1 = f.replace(/\.glb$/i, '.lod1.glb');
  const lod2 = f.replace(/\.glb$/i, '.lod2.glb');
  if (!FORCE && existing[rel] && (!existing[rel][1] || fs.existsSync(lod1)) && (!existing[rel][2] || fs.existsSync(lod2))) {
    const srcM = fs.statSync(f).mtimeMs;
    const ok1 = !existing[rel][1] || fs.statSync(lod1).mtimeMs >= srcM;
    const ok2 = !existing[rel][2] || fs.statSync(lod2).mtimeMs >= srcM;
    if (ok1 && ok2) continue;
  }
  jobs.push({ src: f, lod1, lod2, rel });
}

console.log(`LOD scan: ${files.length} glb · bỏ qua có xương/anim=${preSkipped} · cần xử lý=${jobs.length} (${WORKERS} luồng, gpu-chay=${!NO_GPU_CHAY}, vram=${VRAM}GB)`);

function runOneJob(jb) {
  return new Promise((resolve) => {
    const blenderArgs = ['-b', '--factory-startup', '--python', PY, '--', jb.src, jb.lod1, jb.lod2, ...(NO_BAKE ? ['--no-bake'] : [])];
    const cmd = (!NO_GPU_CHAY && fs.existsSync(GPU_CHAY)) ? process.execPath : BLENDER;
    const args = (!NO_GPU_CHAY && fs.existsSync(GPU_CHAY))
      ? [GPU_CHAY, '--card', CARD, '--vram', String(VRAM), '--ten', `r3-lod:${jb.rel}`, '--', BLENDER, ...blenderArgs]
      : blenderArgs;
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let buf = '', err = '';
    let res = null;
    p.stdout.on('data', d => {
      buf += d.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line.startsWith('LOD_JSON ')) {
          try { res = JSON.parse(line.slice(9)); res.rel = jb.rel; } catch {}
        }
      }
    });
    p.stderr.on('data', d => { err += d.toString('utf8'); });
    p.on('exit', code => {
      if (!res) resolve({ src: jb.src, rel: jb.rel, error: `exit ${code}: ${err.slice(-300)}` });
      else resolve(res);
    });
  });
}

function runMeshopt(file) {
  return new Promise(resolve => {
    const p = spawn('npx', ['--no-install', '@gltf-transform/cli', 'meshopt', file, file], { shell: true, stdio: 'ignore', windowsHide: true });
    p.on('exit', () => resolve());
  });
}

if (jobs.length) {
  const t0 = Date.now();
  const resAll = [];
  let nextIdx = 0;
  let done = 0;
  async function worker() {
    while (nextIdx < jobs.length) {
      const jb = jobs[nextIdx++];
      const r = await runOneJob(jb);
      if (USE_MESHOPT && !r.error && !r.skipped) {
        if (r.lod1 && fs.existsSync(r.lod1)) await runMeshopt(r.lod1);
        if (r.lod2 && fs.existsSync(r.lod2)) await runMeshopt(r.lod2);
      }
      resAll.push(r);
      done++;
      if (done % 25 === 0 || done === jobs.length) {
        console.log(`  [${done}/${jobs.length}] ${(Date.now() - t0) / 1000 | 0}s — gần nhất: ${jb.rel} (${r.error ? 'ERR' : r.skipped || `${r.pct1}%/${r.pct2}%`})`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, () => worker()));

  let ok = 0, skip = 0, errN = 0, t0Sum = 0, t1Sum = 0, t2Sum = 0, nrmCount = 0;
  for (const r of resAll) {
    if (r.error) { errN++; console.error('  ✗', r.rel, r.error); continue; }
    if (r.skipped) { skip++; delete existing[r.rel]; continue; }
    ok++;
    existing[r.rel] = [r.tris0, r.tris1 || 0, r.tris2 || 0, r.nrm1 || 0, r.nrm2 || 0];
    if (r.nrm1 || r.nrm2) nrmCount++;
    t0Sum += r.tris0;
    t1Sum += r.tris1 || r.tris0;
    t2Sum += r.tris2 || r.tris1 || r.tris0;
  }
  const sorted = Object.fromEntries(Object.entries(existing).sort((a, b) => a[0].localeCompare(b[0])));
  fs.writeFileSync(INDEX_PATH, JSON.stringify(sorted) + '\n');
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`✓ Xong trong ${sec}s: ${ok} tạo LOD (${nrmCount} nướng normal) · ${skip} bỏ qua · ${errN} lỗi`);
  if (t0Sum) console.log(`  Tổng tam giác: LOD0=${t0Sum} → LOD1=${t1Sum} (${(t1Sum * 100 / t0Sum).toFixed(1)}%) → LOD2=${t2Sum} (${(t2Sum * 100 / t0Sum).toFixed(1)}%)`);
} else {
  console.log('✓ Tất cả LOD đã cập nhật.');
}
