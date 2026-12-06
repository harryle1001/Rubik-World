// node tools/bake/run.mjs --zone=<khu> [--url=http://localhost:3621] [--mau=64] [--tam=3] [--chi-nuong]
// NƯỚNG SÁNG MỘT KHU (GĐ 1b): xuất lưới từ game (export-zone.mjs, cần máy chủ đang chạy + trình duyệt — Antigravity chạy)
// → Blender Cycles OptiX nướng AO (bake.py) → client/assets/baked/<khu>.bin/.json → game tự áp khi dựng khu (baked.js).
// --chi-nuong: bỏ bước xuất (dùng lại tools/bake/in/<khu>.glb đã có).
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BLENDER = process.env.BLENDER || 'E:/Apps/Blender-5.3/blender.exe';
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const zone = opt('zone'); if (!zone) { console.log('Dùng: node tools/bake/run.mjs --zone=lighthouse'); process.exit(2); }
if (!process.argv.includes('--chi-nuong')) execFileSync(process.execPath, [path.join(ROOT, 'tools/bake/export-zone.mjs'), `--zone=${zone}`, ...(opt('url') ? [`--url=${opt('url')}`] : [])], { stdio: 'inherit' });
const inp = path.join(ROOT, 'tools/bake/in', zone);
// card đang bị app khác giữ VRAM (trình duyệt thử, ComfyUI…) → Cycles có thể hết bộ nhớ: thử lại tối đa 3 lần, nghỉ 13 s giữa các lần
let out = '', line = null;
for (let lan = 1; lan <= 3 && !line; lan++) {
  try { out = execFileSync(BLENDER, ['-b', '--factory-startup', '--python', path.join(ROOT, 'tools/bake/bake.py'), '--', inp + '.glb', inp + '.keys.json', path.join(ROOT, 'client/assets/baked'), zone, opt('mau') || '64', opt('tam') || '1.618'], { encoding: 'utf8', maxBuffer: 64 << 20 }); }
  catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); }
  line = out.split('\n').find(l => l.startsWith('BAKE_JSON '));
  if (!line && lan < 3) { console.log(`! nướng lần ${lan} hỏng (${/out of (GPU )?memory/i.test(out) ? 'hết bộ nhớ card' : 'lỗi khác'}) — thử lại sau 13 s`); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 13000); }
}
if (!line) { console.error(out.slice(-3000)); console.error('✗ nướng hỏng sau 3 lần'); process.exit(1); }
const r = JSON.parse(line.slice(10));
console.log(`✓ nướng ${zone}: ${r.meshes} lưới, ${r.verts} đỉnh, AO trung bình ${r.ao_tb} (${r.device}) → client/assets/baked/${zone}.bin${r.bo_qua_kin.length ? ` · bỏ ${r.bo_qua_kin.length} lưới trong không gian kín: ${r.bo_qua_kin.join(', ')}` : ''}`);
