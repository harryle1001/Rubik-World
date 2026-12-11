// Cắt nhân vật chính từ ảnh Flow (pixel art phóng ~5,73 lần) về đúng lưới pixel → từng khung RGBA.
// Dùng chung cho v81p-gen.js. Đọc PNG bằng ffmpeg (rawvideo rgb24).
'use strict';
const { execFileSync } = require('child_process');
function readRGB(file){ const W = 1376, H = 768; return { W, H, d: execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 }) }; }
const L = (r, g, b) => .299*r + .587*g + .114*b;
// lấy mẫu giữa ô (trung vị 3×3)
function snap(img, P, ox, oy){
  const nw = Math.floor((img.W - ox)/P), nh = Math.floor((img.H - oy)/P), px = new Array(nw*nh);
  const med = a => a.sort((p, q) => p - q)[a.length >> 1];
  for(let j = 0; j < nh; j++) for(let i = 0; i < nw; i++){
    const cx = Math.round(ox + (i + .5)*P), cy = Math.round(oy + (j + .5)*P), R = [], G = [], B = [];
    for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){ const k = ((cy + dy)*img.W + cx + dx)*3; R.push(img.d[k]); G.push(img.d[k + 1]); B.push(img.d[k + 2]); }
    px[j*nw + i] = [med(R), med(G), med(B)];
  }
  return { w: nw, h: nh, px };
}
// nền = màu hay gặp nhất; chỉ xóa nền nối thông từ viền ngoài ảnh (không đục thủng lòng trắng mắt/cổ áo)
function clearBg(s){
  const cnt = new Map(); for(const p of s.px){ const k = (p[0] >> 3) << 10 | (p[1] >> 3) << 5 | p[2] >> 3; cnt.set(k, (cnt.get(k) || 0) + 1); }
  const top = [...cnt].sort((a, b) => b[1] - a[1])[0][0], bg = [(top >> 10 & 31)*8 + 4, (top >> 5 & 31)*8 + 4, (top & 31)*8 + 4];
  const dist = p => Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]);
  const w = s.w, h = s.h, vis = new Uint8Array(w*h), q = [];
  const push = i => { if(!vis[i] && dist(s.px[i]) < 40){ vis[i] = 1; q.push(i); } };
  for(let x = 0; x < w; x++){ push(x); push((h - 1)*w + x); }
  for(let y = 1; y < h - 1; y++){ push(y*w); push(y*w + w - 1); }
  for(let k = 0; k < q.length; k++){
    const i = q[k], x = i % w, y = (i / w) | 0;
    if(x > 0) push(i - 1); if(x + 1 < w) push(i + 1); if(y > 0) push(i - w); if(y + 1 < h) push(i + w);
  }
  s.px = s.px.map((p, i) => vis[i] ? null : p); s.bg = bg; s.dist = dist; return s;
}
// tách người theo lưới rows × cols (cụm điểm), trả bbox từng người
function figures(s, rows, cols){
  const op = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[y*s.w + x];
  const colsHit = [...Array(s.w)].map((_, x) => { let n = 0; for(let y = 0; y < s.h; y++) if(op(x, y)) n++; return n; });
  const rowsHit = [...Array(s.h)].map((_, y) => { let n = 0; for(let x = 0; x < s.w; x++) if(op(x, y)) n++; return n; });
  const bands = (hit, n) => { const b = []; let st = -1; hit.forEach((v, i) => { if(v && st < 0) st = i; if(!v && st >= 0){ b.push([st, i - 1]); st = -1; } }); if(st >= 0) b.push([st, hit.length - 1]);
    while(b.length > n){ let bi = 0, bg = 1e9; for(let i = 0; i < b.length - 1; i++){ const g = b[i + 1][0] - b[i][1]; if(g < bg){ bg = g; bi = i; } } b.splice(bi, 2, [b[bi][0], b[bi + 1][1]]); } return b; };
  const rb = bands(rowsHit, rows), F = [];
  for(const [y0, y1] of rb){
    const ch = [...Array(s.w)].map((_, x) => { let n = 0; for(let y = y0; y <= y1; y++) if(op(x, y)) n++; return n; });
    for(const [x0, x1] of bands(ch, cols)) F.push({ x0, x1, y0, y1 });
  }
  return F;
}
// 1 người → ô 24×40 (chân ở hàng 38, đầu giữa cột 12). Bỏ bóng đất (vàng nâu ở 3 hàng dưới) và viền lem sát nền.
function cell(s, f, opt){
  opt = opt || {};
  const get = (x, y) => (x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1) ? s.px[y*s.w + x] : null;
  const pts = [];
  for(let y = f.y0; y <= f.y1; y++) for(let x = f.x0; x <= f.x1; x++){ const p = get(x, y); if(p) pts.push([x, y, p]); }
  const shadow = ([r, g, b]) => r >= g && g >= b && r - b > 18 && r - b < 95 && L(r, g, b) > 70 && L(r, g, b) < 200 && !(r > 200 && g > 150 && r - b > 70);
  const keep = pts.filter(([x, y, p]) => !(y >= f.y1 - 4 && shadow(p)));
  let foot = -1; for(const [, y] of keep) foot = Math.max(foot, y);
  // viền lem: điểm gần nền, sát chỗ trống
  const has = new Set(keep.map(([x, y]) => x + ',' + y));
  const clean = keep.filter(([x, y, p]) => !(s.dist(p) < 70 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !has.has((x + dx) + ',' + (y + dy)))));
  let top = 1e9; for(const [, y] of clean) top = Math.min(top, y);
  const head = clean.filter(([, y]) => y < top + 8); const hx = head.reduce((a, [x]) => a + x, 0)/Math.max(1, head.length);
  const out = new Array(24*40).fill(null), dx = Math.round(12 - hx), dy = 38 - foot + (opt.lift || 0);
  for(const [x, y, p] of clean){ const X = x + dx, Y = y + dy; if(X >= 0 && Y >= 0 && X < 24 && Y < 40) out[Y*24 + X] = p; }
  return { px: out, h: foot - top + 1, w: f.x1 - f.x0 + 1 };
}
module.exports = { readRGB, snap, clearBg, figures, cell, L };
