// v80 · BỘ SINH ẢNH "MỘT NÉT VẼ" cho cả thế giới (tự vẽ bằng code, không dùng ảnh có bản quyền, không cần AI ngoài).
// Dùng: node tools/art/v80-gen.js   → assets/art-v80/atlas.png, atlas.json, preview.png  + ghi bảng toạ độ vào js/ext/v80a-art.js
// Quy tắc (docs/art-v80.md): 32 màu · viền tối 1px cùng tông · nắng chiếu từ trên-trái · nhìn từ trên xuống 3/4 · ô 32×32.
// Không cần thư viện ngoài: tự mã hoá PNG bằng zlib của Node. Mọi ngẫu nhiên đều có hạt giống → chạy lại ra đúng ảnh cũ.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'assets/art-v80');

// ---------- 32 màu ----------
const PAL = {
  ink:'#1f2433',
  g0:'#2c5e3b', g1:'#3e8045', g2:'#5aa24d', g3:'#7fc25c', g4:'#b4e07a',
  o1:'#7d8a3a', o2:'#a8a64a',
  e0:'#5a3b2e', e1:'#84553a', e2:'#b07a4c', e3:'#d3a46a',
  s1:'#e6c98a', s2:'#f2dfac', s3:'#fbf1d3',
  t0:'#4a5066', t1:'#6e7690', t2:'#9aa2b8', t3:'#c8cedd',
  n2:'#e4ecf4', n3:'#ffffff',
  w0:'#1f4f8f', w1:'#2f74c0', w2:'#4aa3e0', w3:'#8fd3f4',
  a0:'#c75b2c', a1:'#e8913a', a2:'#f4c04e',
  r1:'#d8483e', p1:'#ff9fc0', v1:'#8b5fc0', r0:'#6b2f4a'
};
const PAL_LIST = Object.values(PAL);
if(PAL_LIST.length !== 32) throw new Error('bảng màu phải đúng 32 màu, đang có ' + PAL_LIST.length);
// dải màu cho từng chất liệu nền (tối → sáng; ô 0 = viền)
const RAMP = {
  grass:['g0', 'g1', 'g2', 'g3', 'g4'], grassThu:['g0', 'o1', 'o2', 'a2', 's2'], dirt:['e0', 'e1', 'e2', 'e3'], sand:['e2', 's1', 's2', 's3'],
  stone:['e1', 'e2', 's1', 's2'], wood:['e0', 'e1', 'e2', 'e3'], snow:['t2', 't3', 'n2', 'n3'], water:['w0', 'w1', 'w2', 'w3']
};
const BASE = {grass:2, grassThu:2, dirt:2, sand:2, stone:2, wood:2, snow:2, water:2};
// viền "cùng tông" cho mỗi màu
const OUTLINE = {};
['g1', 'g2', 'g3', 'g4', 'o1', 'o2'].forEach(k => OUTLINE[k] = 'g0');
['e1', 'e2', 'e3', 's1', 's2', 's3', 'a0', 'a1', 'a2'].forEach(k => OUTLINE[k] = 'e0');
['t1', 't2', 't3', 'n2', 'n3'].forEach(k => OUTLINE[k] = 't0');
['w1', 'w2', 'w3'].forEach(k => OUTLINE[k] = 'w0');
['r1', 'p1', 'v1'].forEach(k => OUTLINE[k] = 'r0');
['g0', 'e0', 't0', 'w0', 'r0', 'ink'].forEach(k => OUTLINE[k] = 'ink');
const RGB = k => { const h = PAL[k]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };

// ---------- ảnh RGBA + PNG ----------
class Img {
  constructor(w, h){ this.w = w; this.h = h; this.d = new Uint8Array(w*h*4); }
  set(x, y, k){ x |= 0; y |= 0; if(x < 0 || y < 0 || x >= this.w || y >= this.h || !k) return; const c = RGB(k), o = (y*this.w + x)*4; this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = 255; }
  rgb(x, y, c, a){ const o = (y*this.w + x)*4; this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = a == null ? 255 : a; }
  get(x, y){ const o = (y*this.w + x)*4; return this.d[o + 3] ? [this.d[o], this.d[o + 1], this.d[o + 2]] : null; }
  blit(src, dx, dy, s){ s = s || 1; for(let y = 0; y < src.h*s; y++) for(let x = 0; x < src.w*s; x++){ const o = ((y/s|0)*src.w + (x/s|0))*4; if(!src.d[o + 3]) continue; const X = dx + x, Y = dy + y; if(X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; this.rgb(X, Y, [src.d[o], src.d[o + 1], src.d[o + 2]]); } }
  fill(c){ for(let i = 0; i < this.w*this.h; i++){ this.d.set(c, i*4); this.d[i*4 + 3] = 255; } }
}
const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = 0xffffffff; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(img){
  const raw = Buffer.alloc((img.w*4 + 1)*img.h); for(let y = 0; y < img.h; y++){ raw[y*(img.w*4 + 1)] = 0; Buffer.from(img.d.buffer, y*img.w*4, img.w*4).copy(raw, y*(img.w*4 + 1) + 1); }
  const chunk = (t, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(t), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(img.w, 0); ih.writeUInt32BE(img.h, 4); ih[8] = 8; ih[9] = 6; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, {level:9})), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- ngẫu nhiên có hạt giống + nhiễu lặp chu kỳ 32 (ô nền nối liền không thấy đường ghép) ----------
const hash = (x, y, s) => { let h = (x*374761393 + y*668265263 + s*2147483647) | 0; h = (h ^ (h >>> 13))*1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
const rng = s => () => { s = (s*16807) % 2147483647; return s/2147483647; };
function vnoise(x, y, cell, seed, P){   // nhiễu giá trị lặp lại sau P điểm ảnh
  const n = P/cell, gx = x/cell, gy = y/cell, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
  const q = (a, b) => hash(((a % n) + n) % n, ((b % n) + n) % n, seed);
  const sx = fx*fx*(3 - 2*fx), sy = fy*fy*(3 - 2*fy);
  return (q(ix, iy)*(1 - sx) + q(ix + 1, iy)*sx)*(1 - sy) + (q(ix, iy + 1)*(1 - sx) + q(ix + 1, iy + 1)*sx)*sy;
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y) => (BAYER[y & 3][x & 3] + .5)/16;

// ---------- ô nền 32×32: mảng chỉ số trong dải màu ----------
const T = 32;
function tile(mat, v, frame){
  const R = RAMP[mat], n = R.length, b = BASE[mat], I = new Int8Array(T*T), seed = 1000 + v*97 + (frame || 0)*13 + mat.length*7;
  const at = (x, y) => I[((y + T) % T)*T + ((x + T) % T)];
  const put = (x, y, k) => { I[((y + T) % T)*T + ((x + T) % T)] = Math.max(0, Math.min(n - 1, k)); };
  for(let y = 0; y < T; y++) for(let x = 0; x < T; x++){
    const sN = 1000 + mat.length*7 + (frame || 0)*13, nz = vnoise(x, y, 8, sN, T)*.65 + vnoise(x, y, 4, sN + 5, T)*.35, d = dith(x, y);
    const calm = mat === 'grass' || mat === 'grassThu' || mat === 'sand' || mat === 'water', hi = mat === 'sand' ? .99 : calm ? .95 : .86, lo = mat === 'sand' ? .01 : calm ? .025 : .14;
    let k = b; if(nz + d*.32 > hi) k = b + 1; else if(nz - d*.32 < lo) k = b - 1; put(x, y, k); }
  const r = rng(seed*31 + 7);
  if(mat === 'grass' || mat === 'grassThu'){   // ngọn cỏ: sáng ở trên, tối ở dưới (nắng trên-trái)
    const nb = v < 2 ? 2 : 1; for(let i = 0; i < nb; i++){ const x = 3 + (r()*(T - 7))|0, y = 3 + (r()*(T - 7))|0; put(x, y, b + 1); put(x, y + 1, b + 1); }
  }
  if(mat === 'dirt'){ for(let i = 0; i < 7 + v; i++){ const x = r()*T|0, y = r()*T|0; put(x, y, b + 1); put(x + 1, y, b + 1); put(x, y + 1, b - 1); put(x + 1, y + 1, b - 2); } }
  if(mat === 'sand'){ for(let i = 0; i < 2 - (v >> 1); i++){ const x = r()*T|0, y = r()*T|0; put(x, y, b - 1); put(x + 1, y, b + 1); } }
  if(mat === 'snow'){ for(let i = 0; i < 6; i++){ const x = r()*T|0, y = r()*T|0; put(x, y, b + 1); put(x + 1, y, b + 1); put(x, y + 1, b - 1); } }
  if(mat === 'stone'){   // đá lát: lưới 4×4 lệch nhẹ, mạch vữa tối, mặt đá sáng trên-trái
    const C = 4, s = T/C, pts = []; for(let j = 0; j < C; j++) for(let i = 0; i < C; i++) pts.push([i*s + s/2 + (hash(i, j, seed) - .5)*s*.45 + (j % 2)*s*.5, j*s + s/2 + (hash(j, i, seed + 1) - .5)*s*.4]);
    for(let y = 0; y < T; y++) for(let x = 0; x < T; x++){ let d1 = 1e9, d2 = 1e9, p1 = null;
      for(const p of pts) for(let ox = -T; ox <= T; ox += T) for(let oy = -T; oy <= T; oy += T){ const dx = x - p[0] - ox, dy = y - p[1] - oy, d = dx*dx + dy*dy; if(d < d1){ d2 = d1; d1 = d; p1 = [p[0] + ox, p[1] + oy]; } else if(d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1);
      if(e < 1.1) put(x, y, 1); else { const lx = (x - p1[0])/s, ly = (y - p1[1])/s; put(x, y, (lx + ly) < -.38 ? 3 : 2); } }
  }
  if(mat === 'wood'){   // ván gỗ 8px, đầu ván so le, vân gỗ
    for(let y = 0; y < T; y++) for(let x = 0; x < T; x++){ const row = y >> 3, yy = y & 7, cut = ((row*13 + v*7) % 24) + 4;
      let k = 2; if(yy === 7) k = 0; else if(yy === 0) k = 3; else if(((x + row*5) % 9 === 0) && yy > 2 && yy < 6) k = 1;
      if(x === cut && yy !== 7) k = 0; if(x === cut + 1 && yy < 7) k = 3; put(x, y, k); }
  }
  if(mat === 'water'){   // gợn sóng: 4 khung, dịch 8px mỗi khung → lặp tròn
    for(let y = 0; y < T; y++) for(let x = 0; x < T; x++) put(x, y, b);
    for(let i = 0; i < 2; i++){ const x = (hash(i, v, 81)*T)|0, y = (hash(v, i, 82)*T)|0; put(x, y, b + 1); put(x + 1, y, b + 1); }
    const sh = (frame || 0)*8;
    for(let i = 0; i < (v === 0 ? 1 : 0); i++){ const x0 = (hash(i, v, 77)*T)|0, y0 = (hash(v, i, 78)*T)|0, L = 4 + (hash(i, i, 79)*4|0);
      for(let k = 0; k < L; k++){ const x = x0 + k + sh; put(x, y0, b - 1); put(x + 1, y0 - 1, b + 1); } }
  }
  return I;
}
function paintTile(img, I, mat, ox, oy){ const R = RAMP[mat]; for(let y = 0; y < T; y++) for(let x = 0; x < T; x++) img.set(ox + x, oy + y, R[I[y*T + x]]); }

// ---------- ô chuyển tiếp: cỏ phủ lên chất liệu khác (4 cạnh + 4 góc ngoài + 4 góc trong) ----------
const TR_KINDS = ['N', 'E', 'S', 'W', 'NE', 'NW', 'SE', 'SW', 'iNE', 'iNW', 'iSE', 'iSW'];
function transMask(kind, v){   // true = cỏ
  const m = new Uint8Array(T*T), wob = (t, s) => Math.round((vnoise(t, 0, 8, 400 + s + v, T) - .5)*5);
  for(let y = 0; y < T; y++) for(let x = 0; x < T; x++){
    const eN = y < 12 + wob(x, 1), eS = y > 19 + wob(x, 2), eW = x < 12 + wob(y, 3), eE = x > 19 + wob(y, 4);
    const k = kind.replace('i', ''); let g;
    if(kind.length === 1) g = {N:eN, S:eS, W:eW, E:eE}[kind];
    else if(kind[0] !== 'i') g = (k.includes('N') ? eN : eS) && (k.includes('E') ? eE : eW);   // góc ngoài: cỏ chỉ ở góc
    else g = (k.includes('N') ? eN : eS) || (k.includes('E') ? eE : eW);                        // góc trong: cỏ bao 2 cạnh
    m[y*T + x] = g ? 1 : 0; }
  return m;
}
function paintTrans(img, other, kind, ox, oy){
  const v = TR_KINDS.indexOf(kind) % 4, A = tile('grass', v), B = tile(other, v), M = transMask(kind, v), RG = RAMP.grass, RB = RAMP[other];
  for(let y = 0; y < T; y++) for(let x = 0; x < T; x++){ const g = M[y*T + x];
    if(!g){ // bóng cỏ đổ xuống chất liệu dưới (dưới-phải)
      const sh = (y > 0 && M[(y - 1)*T + x]) || (x > 0 && M[y*T + x - 1]); img.set(ox + x, oy + y, RB[Math.max(0, B[y*T + x] - (sh ? 1 : 0))]); continue; }
    const edge = (x > 0 && !M[y*T + x - 1]) || (x < T - 1 && !M[y*T + x + 1]) || (y > 0 && !M[(y - 1)*T + x]) || (y < T - 1 && !M[(y + 1)*T + x]);
    const top = y > 0 && !M[(y - 1)*T + x];
    img.set(ox + x, oy + y, edge ? (top ? RG[3] : RG[0]) : RG[A[y*T + x]]); }
}

// ---------- vẽ đồ vật: tô khối có đổ bóng theo nắng trên-trái, rồi tự viền tối cùng tông ----------
class Spr extends Img {
  blob(cx, cy, rx, ry, ramp, opt){ opt = opt || {}; const n = ramp.length;
    for(let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for(let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++){
      const dx = (x + .5 - cx)/rx, dy = (y + .5 - cy)/ry, d = dx*dx + dy*dy; if(d > 1) continue;
      let l = .55 - (dx*.62 + dy*.78)*.55 - d*.12 + (opt.lift || 0); l += (dith(x, y) - .5)*.22; const k = Math.max(0, Math.min(n - 1, Math.floor(l*n)));
      this.set(x, y, ramp[k]); } }
  rect(x, y, w, h, k){ for(let j = 0; j < h; j++) for(let i = 0; i < w; i++) this.set(x + i, y + j, k); }
  shadeRect(x, y, w, h, ramp){ for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const k = i === 0 ? ramp[ramp.length - 1] : i === w - 1 ? ramp[0] : ramp[Math.min(ramp.length - 1, 1 + (j === 0 ? 1 : 0))]; this.set(x + i, y + j, k); } }
  tri(cx, top, bot, hw, ramp){ const n = ramp.length; for(let y = top; y <= bot; y++){ const t = (y - top)/Math.max(1, bot - top), w = hw*t;
      for(let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++){ const u = (x + .5 - cx)/Math.max(1, w); let l = .62 - u*.42 - t*.18 + (dith(x, y) - .5)*.2; this.set(x, y, ramp[Math.max(0, Math.min(n - 1, Math.floor(l*n)))]); } } }
  dot(x, y, k){ this.set(x, y, k); }
  outline(){ const key = c => Object.keys(PAL).find(k => { const q = RGB(k); return q[0] === c[0] && q[1] === c[1] && q[2] === c[2]; });
    const add = []; for(let y = 0; y < this.h; y++) for(let x = 0; x < this.w; x++){ if(this.get(x, y)) continue; let best = null;
      for(const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]){ const X = x + dx, Y = y + dy; if(X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const c = this.get(X, Y); if(c){ best = OUTLINE[key(c)] || 'ink'; break; } }
      if(best) add.push([x, y, best]); }
    add.forEach(([x, y, k]) => this.set(x, y, k)); return this; }
}
const SEASONS = ['xuan', 'ha', 'thu', 'dong'];
const LEAF = {xuan:['g0', 'g1', 'g2', 'g3', 'g4'], ha:['g0', 'g1', 'g2', 'g3'], thu:['e1', 'a0', 'a1', 'a2'], dong:['g0', 'g1', 'g2', 'g3']};
function snowCap(s, cx, cy, rx, ry){ for(let y = Math.floor(cy - ry); y <= cy - ry*.15; y++) for(let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++){ const dx = (x + .5 - cx)/rx, dy = (y + .5 - cy)/ry; if(dx*dx + dy*dy > 1 || !s.get(x, y)) continue; s.set(x, y, dx + dy < -.75 ? 'n3' : 'n2'); } }
function treeRound(se, big){
  const s = new Spr(48, 64), k = big ? 1 : .86, L = LEAF[se], cx = 24, top = 30;
  s.rect(21, 44, 6, 17, 'e1'); s.rect(21, 44, 2, 17, 'e2'); s.rect(26, 44, 1, 17, 'e0'); s.rect(19, 59, 10, 2, 'e1');
  s.blob(cx, top + 4, 19*k, 15*k, L); s.blob(cx - 7*k, top - 3*k, 13*k, 12*k, L, {lift:.12}); s.blob(cx + 8*k, top - 1*k, 12*k, 11*k, L, {lift:.05});
  if(se === 'xuan') for(let i = 0; i < 14; i++){ const a = hash(i, 1, 5)*6.28, r = hash(i, 2, 5)*14*k; s.dot(cx + Math.cos(a)*r - 3, top + Math.sin(a)*r*.8, i % 3 ? 'p1' : 's3'); }
  if(se === 'dong'){ snowCap(s, cx - 7*k, top - 3*k, 13*k, 12*k); snowCap(s, cx + 8*k, top - 1*k, 12*k, 11*k); }
  return s.outline();
}
function treePine(se){
  const s = new Spr(40, 64), L = se === 'thu' ? ['g0', 'o1', 'g1', 'g2'] : ['g0', 'g1', 'g2', 'g3'];
  s.rect(18, 50, 5, 11, 'e1'); s.rect(18, 50, 1, 11, 'e2'); s.rect(22, 50, 1, 11, 'e0');
  s.tri(20, 26, 52, 17, L); s.tri(20, 14, 40, 13, L); s.tri(20, 3, 27, 9, L);
  if(se === 'dong') for(const [t, b, w] of [[26, 52, 17], [14, 40, 13], [3, 27, 9]]) for(let y = t; y < t + (b - t)*.35; y++){ const ww = w*(y - t)/(b - t); for(let x = Math.floor(20 - ww); x <= 20 + ww; x++) if(s.get(x, y)) s.set(x, y, x < 20 ? 'n3' : 'n2'); }
  return s.outline();
}
function bush(se, berry){
  const s = new Spr(32, 32), L = se === 'thu' ? ['e1', 'a0', 'a1', 'a2'] : ['g0', 'g1', 'g2', 'g3'];
  s.blob(16, 21, 13, 8, L); s.blob(10, 18, 8, 7, L, {lift:.1}); s.blob(21, 17, 8, 7, L, {lift:.05});
  if(berry && se !== 'dong') for(let i = 0; i < 7; i++){ const x = 6 + hash(i, 3, 9)*20 | 0, y = 14 + hash(i, 4, 9)*10 | 0; s.dot(x, y, se === 'xuan' ? 'p1' : 'r1'); s.dot(x, y - 1, 's3'); }
  if(se === 'xuan' && !berry) for(let i = 0; i < 5; i++) s.dot(6 + hash(i, 5, 9)*20 | 0, 13 + hash(i, 6, 9)*8 | 0, 'p1');
  if(se === 'dong'){ snowCap(s, 10, 18, 8, 7); snowCap(s, 21, 17, 8, 7); }
  return s.outline();
}
function fruitTree(se){
  const s = treeRound(se === 'dong' ? 'dong' : se === 'thu' ? 'ha' : 'ha', true), fc = {xuan:'p1', ha:'r1', thu:'a1', dong:null}[se];
  if(fc) for(let i = 0; i < 11; i++){ const x = 10 + hash(i, 7, 3)*28 | 0, y = 20 + hash(i, 8, 3)*20 | 0; if(!s.get(x, y)) continue; s.set(x, y, fc); s.set(x + 1, y, fc); s.set(x, y + 1, fc); s.set(x + 1, y + 1, OUTLINE[fc]); s.set(x, y - 1, 's3'); }
  return s;
}
function flower(c){ const s = new Spr(16, 16); s.rect(7, 8, 1, 6, 'g1'); s.set(6, 11, 'g2'); s.set(8, 10, 'g2'); s.set(5, 10, 'g2');
  [[7, 4], [5, 6], [9, 6], [6, 8], [8, 8]].forEach(([x, y]) => { s.set(x, y, c); s.set(x + 1, y, c); s.set(x, y + 1, c); s.set(x + 1, y + 1, OUTLINE[c] === 'ink' ? c : c); });
  s.set(7, 6, 'a2'); s.set(8, 6, 'a2'); s.set(7, 7, 'a1'); s.set(5, 6, c === 's3' ? 'n3' : c); return s.outline(); }
function tuft(se, v){ const s = new Spr(16, 16), L = se === 'thu' ? ['o1', 'o2', 'a2'] : se === 'dong' ? ['t3', 'n2', 'n3'] : ['g1', 'g2', 'g3'];
  const bl = [[4, 6], [7, 3], [10, 5], [12, 8], [6, 7]].slice(0, 3 + v % 3);
  bl.forEach(([x, h], i) => { for(let y = 0; y < 12 - h + 4; y++){ const X = x + Math.round((y < 3 ? (i % 2 ? 1 : -1) : 0)); s.set(X, 14 - (12 - h + 4) + y, y < 2 ? L[2] : y < 5 ? L[1] : L[0]); } });
  return s.outline(); }
function rock(v){ const s = new Spr(32, 32), R = ['t0', 't1', 't2', 't3']; s.blob(16, 21, 12 - v*2, 8 - v, R); s.blob(11 + v*3, 17, 7, 6, R, {lift:.1}); if(!v) s.blob(23, 24, 5, 4, R); return s.outline(); }
function pebble(v){ const s = new Spr(16, 16), R = v % 2 ? ['t0', 't1', 't2', 't3'] : ['e1', 'e2', 'e3', 's2']; s.blob(7, 10, 3 + v % 2, 2.5, R); s.blob(11, 11, 2, 2, R); return s.outline(); }
function stump(){ const s = new Spr(32, 32); s.rect(8, 15, 16, 10, 'e1'); s.rect(8, 15, 3, 10, 'e2'); s.rect(21, 15, 3, 10, 'e0');
  s.blob(16, 15, 8, 4, ['e2', 'e3', 'e3', 's1']); s.set(16, 15, 'e2'); s.set(14, 14, 'e2'); s.set(18, 16, 'e2'); s.rect(6, 23, 4, 2, 'e1'); s.rect(22, 23, 4, 2, 'e1'); return s.outline(); }
function mush(v){ const s = new Spr(16, 16), cap = [['r0', 'r1', 'r1', 'p1'], ['e0', 'e1', 'e2', 'e3'], ['r0', 'v1', 'v1', 'p1']][v % 3];
  s.rect(6, 8, 4, 6, 's2'); s.rect(6, 8, 1, 6, 's3'); s.rect(9, 8, 1, 6, 's1'); s.blob(8, 7, 6, 4, cap); s.set(5, 6, 's3'); s.set(9, 5, 's3'); s.set(11, 7, 's3'); return s.outline(); }
function fenceH(){ const s = new Spr(32, 32); [3, 27].forEach(x => { s.rect(x, 9, 3, 19, 'e1'); s.rect(x, 9, 1, 19, 'e2'); s.set(x + 1, 8, 'e2'); });
  [13, 21].forEach(y => { s.rect(0, y, 32, 3, 'e2'); s.rect(0, y, 32, 1, 'e3'); s.rect(0, y + 2, 32, 1, 'e1'); }); return s.outline(); }
function fencePost(){ const s = new Spr(16, 32); s.rect(6, 7, 4, 21, 'e1'); s.rect(6, 7, 1, 21, 'e2'); s.rect(9, 7, 1, 21, 'e0'); s.rect(6, 6, 4, 1, 'e3'); return s.outline(); }
function bench(){ const s = new Spr(48, 32); s.rect(4, 22, 3, 7, 't0'); s.rect(41, 22, 3, 7, 't0'); s.rect(5, 22, 1, 7, 't1'); s.rect(42, 22, 1, 7, 't1');
  for(let i = 0; i < 2; i++){ s.rect(2, 12 + i*5, 44, 3, 'e2'); s.rect(2, 12 + i*5, 44, 1, 'e3'); s.rect(2, 14 + i*5, 44, 1, 'e1'); }
  s.rect(2, 7, 44, 3, 'e2'); s.rect(2, 7, 44, 1, 'e3'); s.rect(6, 10, 2, 2, 'e1'); s.rect(40, 10, 2, 2, 'e1'); return s.outline(); }
function lamp(){ const s = new Spr(16, 56); s.rect(6, 12, 4, 40, 't1'); s.rect(6, 12, 1, 40, 't2'); s.rect(9, 12, 1, 40, 't0'); s.rect(3, 50, 10, 4, 't0'); s.rect(3, 50, 10, 1, 't1');
  s.rect(3, 4, 10, 9, 't0'); s.rect(4, 5, 8, 6, 'a2'); s.rect(4, 5, 3, 2, 's3'); s.rect(2, 2, 12, 2, 't1'); s.rect(5, 0, 6, 2, 't0'); return s.outline(); }

// v81: nhà phố (98×104, game phóng ×2), chậu cây gỗ, đồ bờ biển
const ROOF = {red:['r0', 'r0', 'r1', 'a1'], blue:['w0', 'w1', 'w2', 'w3'], green:['g0', 'g1', 'g2', 'g3'], orange:['e0', 'a0', 'a1', 'a2'], purple:['r0', 'v1', 'p1', 's3']};
function house(rc, shop, st){
  st = st || 0; const s = new Spr(98, 104), R = ROOF[rc], top = st === 2 ? 22 : 10;
  for(let y = top; y <= 50; y++){ const ins = Math.round((50 - y)*.28), x0 = 4 + ins, x1 = 94 - ins, row = (y - top) % 7;
    for(let x = x0; x <= x1; x++){ let k = row === 6 ? 1 : row === 0 ? 3 : 2; if(row !== 6 && ((x + ((y - top)/7|0)*4) % 9 === 0)) k = 1; if(x < 30 && k === 2 && dith(x, y) < .35) k = 3; if(x > 72 && k === 2 && dith(x, y) < .3) k = 1; s.set(x, y, R[k]); } }
  s.rect(4, 51, 91, 3, R[0]); if(st !== 2){ s.rect(70, 12, 8, 14, 't1'); s.rect(70, 12, 2, 14, 't2'); s.rect(69, 11, 10, 2, 't0'); }
  if(st === 1){ s.blob(49, 32, 7, 7, ['e0', 'e1', 'e2', 'e3']); s.blob(49, 32, 5, 5, ['w1', 'w2', 'w3', 'w3']); }   // cửa sổ tròn trên mái
  for(let y = 54; y <= 99; y++) for(let x = 10; x <= 88; x++){ const brick = (y - 54) % 8 === 7 || ((x + (((y - 54) >> 3) % 2)*6) % 12 === 0 && (y - 54) % 8 !== 7); s.set(x, y, x === 10 ? 'n3' : x >= 86 ? 's1' : brick && dith(x, y) < .6 ? 's2' : 's3'); }
  const win = (x, y, w, h) => { s.rect(x - 1, y - 1, w + 2, h + 2, 'e1'); s.rect(x, y, w, h, 'w2'); s.rect(x, y, 3, 2, 'w3'); s.rect(x + (w >> 1), y, 1, h, 'e1'); s.rect(x, y + (h >> 1), w, 1, 'e1'); s.rect(x - 1, y + h + 1, w + 2, 2, 'e2'); };
  if(shop){ for(let x = 8; x <= 90; x++) for(let y = 55; y <= 63; y++) s.set(x, y, ((x - 8) / 6 | 0) % 2 ? 's3' : y === 63 ? 'r0' : 'r1'); win(16, 68, 22, 18); win(60, 68, 22, 18); }
  else if(st === 2){ win(19, 58, 14, 10); win(65, 58, 14, 10); s.rect(10, 72, 79, 2, 's1'); win(19, 78, 14, 12); win(65, 78, 14, 12); }
  else { win(19, 63, 16, 14); win(63, 63, 16, 14); }
  if(st === 1 && !shop){ [19, 63].forEach(x => { s.rect(x - 2, 80, 20, 4, 'e1'); s.rect(x - 2, 80, 20, 1, 'e2'); for(let k = 0; k < 5; k++){ s.set(x + k*4, 79, k % 2 ? 'p1' : 'r1'); s.set(x + k*4 + 1, 79, 'g2'); } }); }   // hộp hoa
  s.rect(41, 70, 16, 30, 'e1'); s.rect(41, 70, 16, 2, 'e2'); for(let y = 74; y < 100; y += 5) s.rect(43, y, 12, 1, 'e2'); s.rect(53, 85, 2, 2, 'a2');
  s.rect(36, 100, 26, 3, 't2'); s.rect(36, 100, 26, 1, 't3');
  return s.outline();
}
function planter(se){ const s = new Spr(24, 40), L = se === 'thu' ? ['e1', 'a0', 'a1', 'a2'] : ['g0', 'g1', 'g2', 'g3'];
  s.rect(4, 26, 16, 12, 'e1'); s.rect(4, 26, 16, 2, 'e3'); s.rect(4, 28, 2, 10, 'e2'); s.rect(4, 32, 16, 1, 'e0');
  s.blob(12, 19, 9, 9, L); s.blob(9, 15, 5, 5, L, {lift:.15}); if(se === 'dong') snowCap(s, 12, 19, 9, 9); if(se === 'xuan'){ s.dot(8, 17, 'p1'); s.dot(15, 14, 'p1'); s.dot(13, 21, 's3'); }
  return s.outline(); }
function shell(v){ const s = new Spr(16, 16); if(v === 0){ s.blob(8, 10, 4, 3, ['s1', 's2', 's3', 'n3']); s.set(6, 10, 'e2'); s.set(8, 9, 'e2'); s.set(10, 10, 'e2'); }
  else { const P = ['r0', 'a1', 'a2', 's3']; [[8, 6], [5, 9], [11, 9], [6, 12], [10, 12]].forEach(([x, y]) => { s.set(x, y, P[1]); s.set(x, y + 1, P[1]); }); s.set(8, 9, P[2]); s.set(8, 10, P[1]); s.set(7, 9, P[1]); s.set(9, 10, P[1]); s.set(8, 7, P[2]); }
  return s.outline(); }
function reed(v){ const s = new Spr(16, 24), L = ['g0', 'o1', 'o2', 'a2']; [[4, 8], [8, 3], [12, 7]].slice(0, 2 + v % 2).forEach(([x, h], i) => { for(let y = h; y < 22; y++) s.set(x + (y < h + 4 ? (i % 2 ? 1 : 0) : 0), y, y < h + 5 ? (i ? 'e1' : 'e2') : L[1 + (y & 1)]); }); return s.outline(); }

// ---------- xếp vào atlas ----------
const W = 512, atlas = new Img(W, 1400), map = {T, ground:{}, trans:{}, spr:{}, PAL:PAL_LIST, RAMP:{}, BASE};
Object.keys(RAMP).forEach(m => map.RAMP[m] = RAMP[m].map(k => PAL[k]));
let cell = 0; const cellXY = () => { const x = (cell % (W/T))*T, y = Math.floor(cell/(W/T))*T; cell++; return [x, y]; };
const GROUND = ['grass', 'grassThu', 'dirt', 'sand', 'stone', 'wood', 'snow'];
GROUND.forEach(m => { map.ground[m] = []; for(let v = 0; v < 4; v++){ const [x, y] = cellXY(); paintTile(atlas, tile(m, v), m, x, y); map.ground[m].push([x, y]); } });
for(let f = 0; f < 4; f++){ map.ground['water' + f] = []; for(let v = 0; v < 4; v++){ const [x, y] = cellXY(); paintTile(atlas, tile('water', v, f), 'water', x, y); map.ground['water' + f].push([x, y]); } }
while(cell % 16) cell++;
['dirt', 'sand', 'water', 'stone'].forEach(o => { map.trans['grass-' + o] = {}; TR_KINDS.forEach(k => { const [x, y] = cellXY(); paintTrans(atlas, o, k, x, y); map.trans['grass-' + o][k] = [x, y]; }); });
while(cell % 16) cell++;
// đồ vật: xếp kệ theo hàng, mép 16px
let sx = 0, sy = Math.floor(cell/16)*T, rowH = 0;
function place(name, s){ if(sx + s.w > W){ sx = 0; sy += rowH; rowH = 0; } atlas.blit(s, sx, sy); map.spr[name] = [sx, sy, s.w, s.h]; sx += Math.ceil(s.w/16)*16; rowH = Math.max(rowH, Math.ceil(s.h/16)*16); }
SEASONS.forEach(se => { place('tree_' + se + '_0', treeRound(se, false)); place('tree_' + se + '_1', treeRound(se, true)); place('pine_' + se, treePine(se)); place('fruit_' + se, fruitTree(se)); });
SEASONS.forEach(se => { place('bush_' + se, bush(se, false)); place('berry_' + se, bush(se, true)); for(let v = 0; v < 3; v++) place('tuft_' + se + '_' + v, tuft(se, v)); });
['p1', 'a2', 's3', 'v1', 'r1', 'w2', 'a1', 'a0'].forEach((c, i) => place('flower_' + i, flower(c)));
place('rock_0', rock(0)); place('rock_1', rock(1)); for(let v = 0; v < 4; v++) place('pebble_' + v, pebble(v));
place('stump', stump()); for(let v = 0; v < 3; v++) place('mush_' + v, mush(v));
Object.keys(ROOF).forEach((rc, i) => { place('house_' + rc, house(rc, false, 0)); place('house_' + rc + '_1', house(rc, false, 1)); place('house_' + rc + '_2', house(rc, false, 2)); }); place('shop_red', house('red', true)); place('shop_blue', house('blue', true));
SEASONS.forEach(se => place('planter_' + se, planter(se))); place('shell_0', shell(0)); place('shell_1', shell(1)); place('reed_0', reed(0)); place('reed_1', reed(1));
place('fence_h', fenceH()); place('fence_post', fencePost()); place('bench', bench()); place('lamp', lamp());
const H = sy + rowH; const out = new Img(W, H); out.d.set(atlas.d.subarray(0, W*H*4));

// kiểm: mọi điểm ảnh đều thuộc 32 màu
const okC = new Set(PAL_LIST.map(h => h.toLowerCase())); for(let i = 0; i < W*H; i++){ if(!out.d[i*4 + 3]) continue; const h = '#' + [0, 1, 2].map(k => out.d[i*4 + k].toString(16).padStart(2, '0')).join(''); if(!okC.has(h)) throw new Error('màu lạ trong atlas: ' + h); }

fs.mkdirSync(OUT, {recursive:true});
fs.writeFileSync(path.join(OUT, 'atlas.png'), png(out));
fs.writeFileSync(path.join(OUT, 'atlas.json'), JSON.stringify(map));

// ---------- ảnh xem trước: atlas phóng ×2 + một cảnh mẫu ghép từ ô nền, chuyển tiếp và đồ vật ----------
const PV = new Img(W*2 + 32 + 640, Math.max(H*2 + 32, 520)); PV.fill([42, 47, 66]);
PV.blit(out, 16, 16, 2);
const sc = new Img(320, 240), G = (m, v, x, y) => { const p = map.ground[m][v]; for(let j = 0; j < T; j++) for(let i = 0; i < T; i++){ const o = ((p[1] + j)*W + p[0] + i)*4; sc.rgb(x + i, y + j, [out.d[o], out.d[o + 1], out.d[o + 2]]); } };
const TT = (key, kind, x, y) => { const p = map.trans[key][kind]; for(let j = 0; j < T; j++) for(let i = 0; i < T; i++){ const o = ((p[1] + j)*W + p[0] + i)*4; sc.rgb(x + i, y + j, [out.d[o], out.d[o + 1], out.d[o + 2]]); } };
for(let j = 0; j < 8; j++) for(let i = 0; i < 10; i++) G('grass', (i*3 + j*7) % 4, i*T, j*T);
for(let i = 0; i < 10; i++){ G('stone', i % 4, i*T, 4*T); TT('grass-stone', 'S', i*T, 3*T); TT('grass-stone', 'N', i*T, 5*T); }
for(let j = 0; j < 2; j++) for(let i = 6; i < 10; i++) G('water0', (i + j) % 4, i*T, j*T); for(let i = 6; i < 10; i++) TT('grass-water', 'N', i*T, 2*T); TT('grass-water', 'W', 5*T, 0); TT('grass-water', 'W', 5*T, T); TT('grass-water', 'NW', 5*T, 2*T);
for(let i = 0; i < 3; i++){ G('dirt', i, i*T, 6*T); G('dirt', (i + 1) % 4, i*T, 7*T); } TT('grass-dirt', 'W', 3*T, 6*T); TT('grass-dirt', 'W', 3*T, 7*T); TT('grass-dirt', 'S', 0, 5*T + 0);
const SP = (n, x, y) => { const r = map.spr[n]; for(let j = 0; j < r[3]; j++) for(let i = 0; i < r[2]; i++){ const o = ((r[1] + j)*W + r[0] + i)*4; if(!out.d[o + 3]) continue; const X = x + i, Y = y + j; if(X >= 0 && Y >= 0 && X < sc.w && Y < sc.h) sc.rgb(X, Y, [out.d[o], out.d[o + 1], out.d[o + 2]]); } };
SP('tree_ha_1', 8, 20); SP('pine_ha', 58, 10); SP('tree_ha_0', 120, 30); SP('bush_ha', 30, 70); SP('berry_ha', 170, 60); SP('fence_h', 96, 150); SP('fence_h', 128, 150); SP('fence_post', 160, 150);
SP('bench', 200, 168); SP('lamp', 250, 150); SP('rock_0', 140, 196); SP('flower_0', 20, 140); SP('flower_1', 36, 146); SP('flower_3', 50, 138); SP('tuft_ha_1', 70, 100); SP('mush_0', 110, 110); SP('stump', 4, 96);
PV.blit(sc, W*2 + 24, 16, 2);
fs.writeFileSync(path.join(OUT, 'preview.png'), png(PV));

// ---------- ghi bảng toạ độ vào lớp game ----------
const JS = path.join(ROOT, 'js/ext/v80a-art.js');
if(fs.existsSync(JS)){ const s = fs.readFileSync(JS, 'utf8'), a = '/*ATLAS*/', i = s.indexOf(a), j = s.indexOf(a, i + 1);
  if(i >= 0 && j > i){ const lite = {T, ground:map.ground, trans:map.trans, spr:map.spr, RAMP:map.RAMP, BASE, PAL:PAL_LIST}; fs.writeFileSync(JS, s.slice(0, i + a.length) + JSON.stringify(lite) + s.slice(j)); console.log('đã ghi bảng toạ độ vào', path.relative(ROOT, JS)); } }
console.log('atlas', W + '×' + H, 'ô nền', Object.keys(map.ground).length*4, 'ô chuyển tiếp', 48, 'đồ vật', Object.keys(map.spr).length, '→', path.relative(ROOT, OUT));
