// node tools/bake/run.mjs --zone=<khu> [--url=http://localhost:3621] [--mau=64] [--tam=3] [--chi-nuong]
// NƯỚNG SÁNG MỘT KHU (GĐ 1b): xuất lưới từ game (export-zone.mjs, cần máy chủ đang chạy + trình duyệt — Antigravity chạy)
// → Blender Cycles OptiX nướng AO (bake.py) → client/assets/baked/<khu>.bin/.json → game tự áp khi dựng khu (baked.js).
// --chi-nuong: bỏ bước xuất (dùng lại tools/bake/in/<khu>.glb đã có).
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BLENDER = process.env.BLENDER || 'D:/Apps/Blender-5.3/blender.exe';
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const zone = opt('zone'); if (!zone) { console.log('Dùng: node tools/bake/run.mjs --zone=lighthouse'); process.exit(2); }
if (!process.argv.includes('--chi-nuong')) execFileSync(process.execPath, [path.join(ROOT, 'tools/bake/export-zone.mjs'), `--zone=${zone}`, ...(opt('url') ? [`--url=${opt('url')}`] : [])], { stdio: 'inherit' });
const inp = path.join(ROOT, 'tools/bake/in', zone);
const out = execFileSync(BLENDER, ['-b', '--factory-startup', '--python', path.join(ROOT, 'tools/bake/bake.py'), '--', inp + '.glb', inp + '.keys.json', path.join(ROOT, 'client/assets/baked'), zone, opt('mau') || '64', opt('tam') || '3'], { encoding: 'utf8', maxBuffer: 64 << 20 });
const line = out.split('\n').find(l => l.startsWith('BAKE_JSON '));
if (!line) { console.error(out.slice(-3000)); console.error('✗ nướng hỏng'); process.exit(1); }
const r = JSON.parse(line.slice(10));
console.log(`✓ nướng ${zone}: ${r.meshes} lưới, ${r.verts} đỉnh, AO trung bình ${r.ao_tb} (${r.device}) → client/assets/baked/${zone}.bin`);
