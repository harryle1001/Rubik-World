// node tools/lod/run_hlod.mjs [--url=http://localhost:3456/ocean.html?nosplit] [--card=1080]
// 1) Xuất nguồn các cụm HLOD từ game (export_hlod_sources.mjs)
// 2) Nướng tất cả cụm trong 1 job Blender GPU qua gpu-chay.mjs --card 1080 --vram 1 → client/assets/models/hlod/<ten>.hlod.glb
// 3) Ghi client/assets/models/hlod/hlod-index.json và dọn thư mục tạm _hlod_src.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC_DIR = path.join(ROOT, 'tools', 'lod', '_hlod_src');
const OUT_DIR = path.join(ROOT, 'client', 'assets', 'models', 'hlod');
const INDEX_PATH = path.join(OUT_DIR, 'hlod-index.json');
const PY = path.join(ROOT, 'tools', 'lod', 'bake_hlod.py');
const GPU_CHAY = 'E:/CLAUDE CODE/scripts/gpu-chay.mjs';
const BLENDER = process.env.BLENDER || (fs.existsSync('E:/Apps/Blender-5.3/blender.exe') ? 'E:/Apps/Blender-5.3/blender.exe' : 'D:/Apps/Blender-5.3/blender.exe');

const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3456/ocean.html?nosplit';
const CARD = arg('card') || '1080';
const SKIP_EXPORT = process.argv.includes('--skip-export');

if (!SKIP_EXPORT) {
  console.log('[HLOD] Bước 1: Xuất cụm thô từ game...');
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'lod', 'export_hlod_sources.mjs'), URL], { stdio: 'inherit' });
}

const sources = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'sources.json'), 'utf8'));
const entries = Object.values(sources);
fs.mkdirSync(OUT_DIR, { recursive: true });
const batchPath = path.join(SRC_DIR, 'batch.json');
fs.writeFileSync(batchPath, JSON.stringify(entries.map(item => ({
  name: item.name,
  src: item.src,
  out: path.join(OUT_DIR, `${item.name}.hlod.glb`),
})), null, 2));

console.log(`[HLOD] Bước 2: Nướng ${entries.length} cụm bằng Blender GPU (--card ${CARD})...`);
const stdout = execFileSync(process.execPath, [
  GPU_CHAY, '--card', CARD, '--vram', '1', '--ten', 'r3-hlod-batch', '--',
  BLENDER, '-b', '--factory-startup', '--python', PY, '--', '--batch', batchPath,
], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });

const index = {};
for (const line of stdout.split(/\r?\n/)) {
  if (!line.startsWith('HLOD_JSON ')) continue;
  const r = JSON.parse(line.slice(10));
  if (r.error) { console.error(`  ✗ ${r.name}: ${r.error}`); continue; }
  const item = sources[r.name];
  const kb = Math.round(fs.statSync(r.out).size / 1024);
  console.log(`  ✓ ${r.name}: ${item.origTris} → ${r.proxyTris} tris (${(r.proxyTris * 100 / item.origTris).toFixed(1)}%), ${kb} KB (${r.gpu})`);
  index[r.name] = {
    file: `${r.name}.hlod.glb`,
    center: item.center,
    radius: item.radius,
    origTris: item.origTris,
    proxyTris: r.proxyTris,
    kb,
  };
}

const sorted = Object.fromEntries(Object.entries(index).sort((a, b) => a[0].localeCompare(b[0])));
fs.writeFileSync(INDEX_PATH, JSON.stringify(sorted, null, 2) + '\n');
fs.rmSync(SRC_DIR, { recursive: true, force: true });
console.log(`[HLOD] Xong ${Object.keys(sorted).length} cụm → ${INDEX_PATH}`);
