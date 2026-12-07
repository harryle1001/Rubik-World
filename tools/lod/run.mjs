// node tools/lod/run.mjs [--only=kit/house_shop_j,den] [--workers=4] [--force]
// Chạy nền Blender 5.3 (tools/lod/make_lod.py) cho mọi model .glb tĩnh (không xương) trong client/assets/models/
// → tạo <tên>.lod1.glb (~50%) và <tên>.lod2.glb (~20%) + ghi client/assets/models/lod-index.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MODELS_DIR = path.join(ROOT, 'client', 'assets', 'models');
const INDEX_PATH = path.join(MODELS_DIR, 'lod-index.json');
const PY = path.join(ROOT, 'tools', 'lod', 'make_lod.py');
const BLENDER = process.env.BLENDER || (fs.existsSync('E:/Apps/Blender-5.3/blender.exe') ? 'E:/Apps/Blender-5.3/blender.exe' : 'D:/Apps/Blender-5.3/blender.exe');

const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const ONLY = arg('only') ? new Set(arg('only').split(',')) : null;
const WORKERS = Math.max(1, Math.min(8, +(arg('workers') || 4)));
const FORCE = process.argv.includes('--force');

// Đọc nhanh GLB xem có xương (skins) hoặc animation không, đỡ phải mở Blender cho file có xương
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
    else if (e.name.endsWith('.glb') && !/\.lod[12]\.glb$/i.test(e.name) && !/_lod\.glb$/i.test(e.name)) list.push(p);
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

console.log(`LOD scan: ${files.length} glb · bỏ qua có xương/anim=${preSkipped} · cần xử lý=${jobs.length} (${WORKERS} luồng Blender)`);

function runWorker(chunk, wid) {
  return new Promise((resolve, reject) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `lod-w${wid}-`));
    const jobFile = path.join(tmp, 'jobs.json');
    fs.writeFileSync(jobFile, JSON.stringify(chunk));
    const p = spawn(BLENDER, ['-b', '--factory-startup', '--python', PY, '--', '--batch', jobFile], { stdio: ['ignore', 'pipe', 'pipe'] });
    let buf = '', err = '';
    const out = [];
    p.stdout.on('data', d => {
      buf += d.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line.startsWith('LOD_JSON ')) {
          const obj = JSON.parse(line.slice(9));
          out.push(obj);
          if (out.length % 25 === 0) console.log(`  [w${wid}] ${out.length}/${chunk.length}`);
        }
      }
    });
    p.stderr.on('data', d => { err += d.toString('utf8'); });
    p.on('exit', code => {
      fs.rmSync(tmp, { recursive: true, force: true });
      if (code !== 0 && out.length === 0) reject(new Error(`Blender worker ${wid} exit ${code}: ${err.slice(-500)}`));
      else resolve(out);
    });
  });
}

if (jobs.length) {
  const chunks = Array.from({ length: Math.min(WORKERS, jobs.length) }, () => []);
  jobs.forEach((j, i) => chunks[i % chunks.length].push(j));
  const t0 = Date.now();
  const resAll = (await Promise.all(chunks.map((c, i) => runWorker(c, i)))).flat();
  let ok = 0, skip = 0, errN = 0, t0Sum = 0, t1Sum = 0, t2Sum = 0;
  for (const r of resAll) {
    if (r.error) { errN++; console.error('  ✗', r.rel, r.error); continue; }
    if (r.skipped) { skip++; delete existing[r.rel]; continue; }
    ok++;
    existing[r.rel] = [r.tris0, r.tris1 || 0, r.tris2 || 0];
    t0Sum += r.tris0;
    t1Sum += r.tris1 || r.tris0;
    t2Sum += r.tris2 || r.tris1 || r.tris0;
  }
  const sorted = Object.fromEntries(Object.entries(existing).sort((a, b) => a[0].localeCompare(b[0])));
  fs.writeFileSync(INDEX_PATH, JSON.stringify(sorted) + '\n');
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`✓ Xong trong ${sec}s: ${ok} tạo LOD · ${skip} bỏ qua · ${errN} lỗi`);
  if (t0Sum) console.log(`  Tổng tam giác lô này: LOD0=${t0Sum} → LOD1=${t1Sum} (-${Math.round((1 - t1Sum / t0Sum) * 100)}%) → LOD2=${t2Sum} (-${Math.round((1 - t2Sum / t0Sum) * 100)}%)`);
} else {
  console.log('✓ Tất cả LOD đã cập nhật.');
}
