// node tools/bake/make-mobile-lm.mjs [--force]
// Tạo bản lightmap 1024×1024 KTX2 (<khu>-lm-1024.ktx2, <khu>-lm-night-1024.ktx2) cho điện thoại
// bằng cách trích mức mip 2 (1024×1024) từ bản 4096×4096 đã nướng + nén lại UASTC+Zstd kèm mipmap.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { ZONES } from './zones.mjs';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = path.join(ROOT, 'client/assets/baked');
const KTX = process.env.KTX || 'E:/Apps/KTX-Software/bin/ktx.exe';
const TOKTX = process.env.TOKTX || 'E:/Apps/KTX-Software/bin/toktx.exe';
const FORCE = process.argv.includes('--force');

const jobs = [];
for (const zone of Object.keys(ZONES)) {
  for (const suffix of ['-lm', '-lm-night']) {
    const src = path.join(DIR, `${zone}${suffix}.ktx2`);
    const dst = path.join(DIR, `${zone}${suffix}-1024.ktx2`);
    if (!fs.existsSync(src)) continue;
    if (!FORCE && fs.existsSync(dst) && fs.statSync(dst).mtimeMs >= fs.statSync(src).mtimeMs) continue;
    jobs.push({ zone, suffix, src, dst });
  }
}

if (!jobs.length) {
  console.log('✓ Tất cả bản 1024 mobile đã sẵn sàng.');
  process.exit(0);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lm1024-'));
let done = 0, failed = 0, totalBytes = 0;

async function convertOne({ zone, suffix, src, dst }) {
  const tmpPng = path.join(tmpDir, `${zone}${suffix}.png`);
  try {
    await execFileAsync(KTX, ['extract', '--transcode', 'rgba8', '--level', '2', src, tmpPng]);
    await execFileAsync(TOKTX, [
      '--t2', '--encode', 'uastc', '--uastc_quality', '1', '--uastc_rdo_l', '2.5',
      '--zcmp', '12', '--genmipmap', '--assign_oetf', 'srgb', '--threads', '2',
      dst, tmpPng,
    ]);
    totalBytes += fs.statSync(dst).size;
    done++;
  } catch (e) {
    failed++;
    console.error(`✗ ${zone}${suffix}:`, e.message);
  } finally {
    fs.rmSync(tmpPng, { force: true });
  }
}

const CONCURRENCY = 6;
const queue = [...jobs];
const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, jobs.length) }, async () => {
  for (let j; (j = queue.shift());) await convertOne(j);
}));
fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`✓ 1024px mobile KTX2: ${done}/${jobs.length} file (${(totalBytes / 1048576).toFixed(1)} MB) trong ${((Date.now() - t0) / 1000).toFixed(1)}s${failed ? ` · lỗi ${failed}` : ''}`);
process.exit(failed ? 1 : 0);
