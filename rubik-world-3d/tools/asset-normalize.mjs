// node tools/asset-normalize.mjs <vào.glb> <ra.glb> [--cao=<m>] [--tamgiac=<n>] [--khong-nen]
// DÂY CHUYỀN CHUẨN HOÁ (docs/ke-hoach-nang-cap-do-hoa.md mục 3): mọi model CC0 mới phải qua đây trước khi vào client/assets/models.
//   Blender 5.3 chạy ngầm (tools/blender/normalize.py): màu → bảng PAL (màu đỉnh), 1 vật liệu, gốc giữa đáy, đúng chiều cao, giảm mặt
//   → nén meshopt (@gltf-transform/cli) → in số đo. Sau đó: thêm nguồn vào client/assets/manifest.json, chạy node tools/asset-lint.mjs --baseline.
// Mặc định --tamgiac theo docs/perf/budget.md: 5000 (nhà 13000 — tự nhận theo tên ra.glb).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BLENDER = process.env.BLENDER || 'D:/Apps/Blender-5.3/blender.exe';
const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--')), opt = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
if (pos.length < 2) { console.log('Dùng: node tools/asset-normalize.mjs <vào.glb> <ra.glb> [--cao=m] [--tamgiac=n] [--khong-nen]'); process.exit(2); }
const [src, dst] = pos.map(p => path.resolve(p));
const house = /house|building|nha|hangar|castle|tower|church|temple|dinh/i.test(path.basename(dst));
const maxTris = +(opt('tamgiac') || (house ? 13000 : 5000)), height = +(opt('cao') || 0);

const pal = [...fs.readFileSync(path.join(ROOT, 'client/js/island/sample/palette.js'), 'utf8').matchAll(/^\s*\w+:\s*\['(#[0-9a-fA-F]{6})'/gm)].map(m => m[1]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chuanhoa-')), palFile = path.join(tmp, 'pal.json'), raw = path.join(tmp, 'tho.glb');
fs.writeFileSync(palFile, JSON.stringify(pal));
const out = execFileSync(BLENDER, ['-b', '--factory-startup', '--python', path.join(ROOT, 'tools/blender/normalize.py'), '--', src, raw, palFile, String(height), String(maxTris)], { encoding: 'utf8', maxBuffer: 64 << 20 });
const line = out.split('\n').find(l => l.startsWith('NORMALIZE_JSON '));
if (!line || !fs.existsSync(raw)) { console.error(out.slice(-3000)); console.error('✗ Blender không xuất được file'); process.exit(1); }
const st = JSON.parse(line.slice(15));
fs.mkdirSync(path.dirname(dst), { recursive: true });
if (args.includes('--khong-nen')) fs.copyFileSync(raw, dst);
else execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['-y', '@gltf-transform/cli@4', 'meshopt', raw, dst], { stdio: 'inherit', shell: process.platform === 'win32' });
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`✓ ${path.relative(process.cwd(), dst)} · ${st.vao_tam_giac} → ${st.ra_tam_giac} tam giác · ${st.mau_dung.length} màu PAL${st.cao_m != null ? ` · cao ${st.cao_m} m` : ''} · ${Math.round(fs.statSync(dst).size / 1024)} KB${st.ghi_chu ? ' · ' + st.ghi_chu : ''}`);
