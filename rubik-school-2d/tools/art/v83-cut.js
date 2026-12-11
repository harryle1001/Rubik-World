// v83 · Cắt BẢNG VẬT RỜI của Flow (nền trơn) thành sprite pixel đúng lưới → atlas PNG + JSON.
// Dùng: node tools/art/v83-cut.js <ảnh bảng vật> <thư mục ra> <tiền tố> [tên1,tên2,...] [--p=<cỡ ô px>] [--max=<cạnh dài tối đa sprite>]
//  · tự dò cỡ điểm ảnh to (P) của ảnh Flow, lấy mẫu giữa ô → ảnh pixel thật
//  · xoá nền (màu hay gặp nhất), bỏ bóng elip dưới vật, tách từng vật theo cụm điểm (cụm gần nhau < GAP ô thì gộp)
//  · thứ tự sprite: trên→dưới, trái→phải (khớp bảng tên trong BAO-CAO.md)
// Đọc/ghi ảnh bằng ffmpeg (rawvideo), không cần thư viện.
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const PHI = 1.61803;

function readRGB(file){
  const sz = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
  return { W: sz[0], H: sz[1], d: execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 }) };
}
function writeRGBA(file, w, h, buf){
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', w + 'x' + h, '-i', '-', '-frames:v', '1', file], { input: buf, maxBuffer: 1 << 28 });
}
const lum = (d, k) => .299*d[k] + .587*d[k + 1] + .114*d[k + 2];

// Dò cỡ ô: gom vị trí các mép mạnh theo trục, chấm điểm P bằng độ đồng pha.
function gridOf(img, axis){
  const { W, H, d } = img, N = axis ? H : W, M = axis ? W : H, hist = new Float64Array(N);
  for(let m = 0; m < M; m += 3) for(let n = 1; n < N; n++){
    const a = axis ? ((n - 1)*W + m)*3 : (m*W + n - 1)*3, b = axis ? (n*W + m)*3 : (m*W + n)*3;
    const g = Math.abs(lum(d, a) - lum(d, b)); if(g > 28) hist[n] += g;
  }
  let best = { P: 0, s: 0, o: 0 }; const cand = [];
  for(let P = 4.5; P <= 8; P += .01){
    let re = 0, im = 0, tot = 0;
    for(let n = 0; n < N; n++){ const v = hist[n]; if(!v) continue; const a = 2*Math.PI*n/P; re += v*Math.cos(a); im += v*Math.sin(a); tot += v; }
    const s = Math.hypot(re, im)/(tot || 1); cand.push({ P, s, o: ((Math.atan2(im, re)/(2*Math.PI))*P + P) % P });
    if(s > best.s) best = cand[cand.length - 1];
  }
  // ước số của P thật cũng đồng pha → lấy P LỚN nhất còn đạt 85% điểm cao nhất
  // ảnh Flow 1376px ≈ 240 điểm ảnh ngang → ô ≈ 5,73px; điểm đồng pha thấp (ảnh không sắc lưới) thì dùng cỡ đó
  if(best.s < .5) return { P: N === img.W ? img.W/240 : img.W/240, s: best.s, o: 0 };
  return best;
}

function snap(img, P, ox, oy){
  const nw = Math.floor((img.W - ox)/P), nh = Math.floor((img.H - oy)/P), px = new Array(nw*nh);
  const med = a => a.sort((p, q) => p - q)[a.length >> 1], r = P >= 5 ? 1 : 0;
  for(let j = 0; j < nh; j++) for(let i = 0; i < nw; i++){
    const cx = Math.min(img.W - 2, Math.round(ox + (i + .5)*P)), cy = Math.min(img.H - 2, Math.round(oy + (j + .5)*P)), R = [], G = [], B = [];
    for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){ const k = ((cy + dy)*img.W + cx + dx)*3; R.push(img.d[k]); G.push(img.d[k + 1]); B.push(img.d[k + 2]); }
    px[j*nw + i] = [med(R), med(G), med(B)];
  }
  return { w: nw, h: nh, px };
}

// nền = màu hay gặp nhất ở viền ảnh; lấp từ mép vào (flood) để không xoá nhầm màu kem BÊN TRONG vật
function clearBg(s, tol){
  const cnt = new Map(), key = p => (p[0] >> 3) << 10 | (p[1] >> 3) << 5 | p[2] >> 3;
  for(let x = 0; x < s.w; x++) for(const y of [0, 1, s.h - 2, s.h - 1]){ const k = key(s.px[y*s.w + x]); cnt.set(k, (cnt.get(k) || 0) + 1); }
  for(let y = 0; y < s.h; y++) for(const x of [0, 1, s.w - 2, s.w - 1]){ const k = key(s.px[y*s.w + x]); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const top = [...cnt].sort((a, b) => b[1] - a[1])[0][0], bg = [(top >> 10 & 31)*8 + 4, (top >> 5 & 31)*8 + 4, (top & 31)*8 + 4];
  const near = p => Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]) < tol;
  const out = new Uint8Array(s.w*s.h), st = [];
  const push = (x, y) => { if(x < 0 || y < 0 || x >= s.w || y >= s.h) return; const i = y*s.w + x; if(out[i] || !near(s.px[i])) return; out[i] = 1; st.push(i); };
  for(let x = 0; x < s.w; x++){ push(x, 0); push(x, s.h - 1); } for(let y = 0; y < s.h; y++){ push(0, y); push(s.w - 1, y); }
  while(st.length){ const i = st.pop(), x = i % s.w, y = (i - x)/s.w; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  // bóng elip dưới vật: nền sẫm hơn một chút, cùng tông → cũng coi là trống (lấp tiếp từ vùng trống)
  // bóng Flow: nền kem bị làm tối, ngả ô-liu (kênh xanh dương tụt nhiều hơn) — đỏ và lục vẫn tụt gần bằng nhau (gỗ/cát thì đỏ giữ cao hơn lục)
  const shade = p => { const r = p[0]/bg[0], g = p[1]/bg[1], b = p[2]/bg[2]; return r > .45 && r < .98 && Math.abs(r - g) < .075 && b > g - .3 && b < g + .05; };
  const q = []; for(let i = 0; i < out.length; i++) if(out[i]) q.push(i);
  const push2 = (x, y) => { if(x < 0 || y < 0 || x >= s.w || y >= s.h) return; const i = y*s.w + x; if(out[i] || !shade(s.px[i])) return; out[i] = 1; q.push(i); };
  while(q.length){ const i = q.pop(), x = i % s.w, y = (i - x)/s.w; push2(x + 1, y); push2(x - 1, y); push2(x, y + 1); push2(x, y - 1); }
  // nền kem bị vật bao kín (trong khung xích đu, giữa thang): gần đúng màu nền thành cụm ≥ 4 ô → cũng trống (tránh đục lỗ highlight trên tượng trắng)
  const vis = new Uint8Array(out.length), holeCand = i => !out[i] && Math.hypot(s.px[i][0] - bg[0], s.px[i][1] - bg[1], s.px[i][2] - bg[2]) < 14;
  for(let i0 = 0; i0 < out.length; i0++){
    if(vis[i0] || !holeCand(i0)) continue;
    const comp = [i0], qs = [i0]; vis[i0] = 1;
    while(qs.length){ const i = qs.pop(), x = i % s.w, y = (i - x)/s.w;
      for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const X = x + dx, Y = y + dy; if(X < 0 || Y < 0 || X >= s.w || Y >= s.h) continue; const j = Y*s.w + X; if(!vis[j] && holeCand(j)){ vis[j] = 1; qs.push(j); comp.push(j); } } }
    if(comp.length >= 4) for(const i of comp) out[i] = 1;
  }
  for(let i = 0; i < out.length; i++) if(out[i]) s.px[i] = null;
  s.bg = bg; return s;
}

// cụm điểm liền nhau (8 hướng); cụm cách nhau < gap ô thì gộp; bỏ cụm vụn
function blobs(s, gap, minArea){
  const lab = new Int32Array(s.w*s.h), B = [];
  for(let i0 = 0; i0 < lab.length; i0++){
    if(!s.px[i0] || lab[i0]) continue; const id = B.length + 1, st = [i0]; lab[i0] = id; const b = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 };
    while(st.length){ const i = st.pop(), x = i % s.w, y = (i - x)/s.w; b.n++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){ const X = x + dx, Y = y + dy; if(X < 0 || Y < 0 || X >= s.w || Y >= s.h) continue; const j = Y*s.w + X; if(s.px[j] && !lab[j]){ lab[j] = id; st.push(j); } } }
    B.push(b);
  }
  let L = B, ch = true;
  const close = (a, b) => a.x0 - gap <= b.x1 && b.x0 - gap <= a.x1 && a.y0 - gap <= b.y1 && b.y0 - gap <= a.y1;
  while(ch){ ch = false; outer: for(let i = 0; i < L.length; i++) for(let j = i + 1; j < L.length; j++) if(close(L[i], L[j])){
    const a = L[i], b = L[j]; L[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), n: a.n + b.n }; L.splice(j, 1); ch = true; break outer; } }
  L = L.filter(b => b.n >= minArea);
  // xếp theo hàng (trên→dưới) rồi trái→phải: hai vật cùng hàng khi khoảng dọc chồng nhau > 38,2%
  L.sort((a, b) => a.y0 - b.y0); const rows = [];
  for(const b of L){ const r = rows.find(r => Math.min(r.y1, b.y1) - Math.max(r.y0, b.y0) > (1 - 1/PHI)*Math.min(r.y1 - r.y0, b.y1 - b.y0)); if(r){ r.it.push(b); r.y0 = Math.min(r.y0, b.y0); r.y1 = Math.max(r.y1, b.y1); } else rows.push({ y0: b.y0, y1: b.y1, it: [b] }); }
  rows.sort((a, b) => a.y0 - b.y0); return rows.flatMap(r => r.it.sort((a, b) => a.x0 - b.x0));
}

function cut(file, outDir, prefix, names, opt){
  opt = opt || {}; const img = readRGB(file);
  let gx = gridOf(img, 0), gy = gridOf(img, 1), P = opt.p || (gx.s >= gy.s ? gx.P : gy.P);
  const ox = opt.p ? 0 : (gx.s >= gy.s ? gx.o : gridOf(img, 0).o), oy = opt.p ? 0 : gy.o;
  const s = clearBg(snap(img, P, ox % P, oy % P), 46);
  const B = blobs(s, opt.gap || 3, opt.min || 24);
  // xếp vào atlas theo hàng, cách nhau 1 ô
  const maxW = 512; let x = 0, y = 0, rowH = 0, W = 0; const spr = {}, place = [];
  B.forEach((b, i) => { const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1; if(x + w > maxW){ x = 0; y += rowH + 1; rowH = 0; } place.push([x, y]); const nm = prefix + '_' + (names[i] || String(i + 1).padStart(2, '0')); spr[nm] = [x, y, w, h]; x += w + 1; rowH = Math.max(rowH, h); W = Math.max(W, x); });
  const H = y + rowH, buf = Buffer.alloc(W*H*4);
  B.forEach((b, i) => { for(let yy = b.y0; yy <= b.y1; yy++) for(let xx = b.x0; xx <= b.x1; xx++){ const p = s.px[yy*s.w + xx]; if(!p) continue; const k = ((place[i][1] + yy - b.y0)*W + place[i][0] + xx - b.x0)*4; buf[k] = p[0]; buf[k + 1] = p[1]; buf[k + 2] = p[2]; buf[k + 3] = 255; } });
  fs.mkdirSync(outDir, { recursive: true });
  writeRGBA(path.join(outDir, prefix + '.png'), W, H, buf);
  fs.writeFileSync(path.join(outDir, prefix + '.json'), JSON.stringify({ src: path.basename(file), P: +P.toFixed(2), score: +Math.max(gx.s, gy.s).toFixed(3), w: W, h: H, spr }));
  return { P, score: Math.max(gx.s, gy.s), n: B.length, W, H, spr };
}

module.exports = { cut, readRGB, writeRGBA, gridOf, snap, clearBg, blobs };
if(require.main === module){
  const a = process.argv.slice(2), flag = k => { const f = a.find(v => v.startsWith('--' + k + '=')); return f ? +f.split('=')[1] : 0; }, pos = a.filter(v => !v.startsWith('--'));
  if(pos.length < 3){ console.log('Dùng: node tools/art/v83-cut.js <ảnh> <thư mục ra> <tiền tố> [tên1,tên2,...] [--p=] [--gap=] [--min=]'); process.exit(1); }
  const r = cut(pos[0], pos[1], pos[2], (pos[3] || '').split(',').filter(Boolean), { p: flag('p'), gap: flag('gap'), min: flag('min') });
  console.log(`${pos[2]}: ô ${r.P.toFixed(2)}px (điểm ${r.score.toFixed(2)}), ${r.n} vật, atlas ${r.W}×${r.H}`);
}
