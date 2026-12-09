// node do-mau.mjs <thư mục ảnh> <ra anh-sang.json> — đo màu thật trên ảnh (không đoán): thu ảnh 344×192 bằng ffmpeg → RGB thô.
// troi_tren: trung vị dải 0–6 % trên cùng · troi_chan/suong: trung vị dải 20–28 % (chân trời/xa) · nang: TB 1 % điểm sáng nhất
// bong: TB 5 % điểm tối nhất · nuoc: trung vị điểm "xanh nước" (b > r+30, b ≥ g−10) · den_am: TB điểm ấm sáng (r>200, g>140, b<130) — chỉ khi ≥ 0,3 % ảnh
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [dir, out] = process.argv.slice(2), W = 344, H = 192;
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const med = a => { if (!a.length) return null; const k = [0, 1, 2].map(i => a.map(p => p[i]).sort((x, y) => x - y)[a.length >> 1]); return k; };
const avg = a => a.length ? [0, 1, 2].map(i => a.reduce((s, p) => s + p[i], 0) / a.length) : null;
const res = [];
for (const f of fs.readdirSync(dir).filter(f => /\.(png|jpe?g)$/i.test(f)).sort()) {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', `${dir}/${f}`, '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  const px = [], band = (y0, y1) => { const a = []; for (let y = Math.floor(H * y0); y < H * y1; y++) for (let x = 0; x < W; x++) a.push(px[y * W + x]); return a; };
  for (let i = 0; i < W * H; i++) px.push([buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]]);
  const L = p => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2], byL = [...px].sort((a, b) => L(a) - L(b));
  const top = byL.slice(-Math.ceil(px.length * 0.01)), dark = byL.slice(0, Math.ceil(px.length * 0.05));
  const water = px.filter(p => p[2] > p[0] + 30 && p[2] >= p[1] - 10), warm = px.filter(p => p[0] > 200 && p[1] > 140 && p[2] < 130);
  const far = med(band(0.2, 0.28));
  res.push({ canh: f.replace(/\.\w+$/, ''), troi_tren: hex(med(band(0, 0.06))), troi_chan: hex(far), suong: hex(far), nang: hex(avg(top)),
    nang_cuong_do: +(L(avg(top)) / 255).toFixed(2), bong: hex(avg(dark)), nuoc: water.length > px.length * 0.02 ? hex(med(water)) : null,
    den_am: warm.length > px.length * 0.003 ? hex(avg(warm)) : null });
}
fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.length, 'cảnh →', out);
