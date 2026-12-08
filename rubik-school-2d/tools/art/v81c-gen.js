// v81c · BỘ SINH NHÂN VẬT theo nét v80 (tự vẽ bằng code, không dùng ảnh có bản quyền).
// Dùng: node tools/art/v81c-gen.js → assets/art-v81c/atlas.png, atlas.json, preview.png + ghi bảng ô vào js/ext/v81c-char.js
// Quy tắc: docs/v81c-nhan-vat.md (32 màu v80 · viền 1px cùng tông · nắng trên-trái · Bayer 4×4 · cao 34 = đầu 13 + thân 21).
// Mỗi lớp (tóc, thân, chân, cặp, mặt…) tô bằng màu giữ chỗ theo vai trò → game thay bằng dải màu thật (ghép theo bộ phận).
// Không có ngẫu nhiên: chạy lại ra đúng ảnh cũ.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'assets/art-v81c'), JS = path.join(ROOT, 'js/ext/v81c-char.js');

// ---------- 32 màu (giống hệt v80) ----------
const PAL = {
  ink:'#1f2433', g0:'#2c5e3b', g1:'#3e8045', g2:'#5aa24d', g3:'#7fc25c', g4:'#b4e07a', o1:'#7d8a3a', o2:'#a8a64a',
  e0:'#5a3b2e', e1:'#84553a', e2:'#b07a4c', e3:'#d3a46a', s1:'#e6c98a', s2:'#f2dfac', s3:'#fbf1d3',
  t0:'#4a5066', t1:'#6e7690', t2:'#9aa2b8', t3:'#c8cedd', n2:'#e4ecf4', n3:'#ffffff',
  w0:'#1f4f8f', w1:'#2f74c0', w2:'#4aa3e0', w3:'#8fd3f4', a0:'#c75b2c', a1:'#e8913a', a2:'#f4c04e',
  r1:'#d8483e', p1:'#ff9fc0', v1:'#8b5fc0', r0:'#6b2f4a'
};
if(Object.keys(PAL).length !== 32) throw new Error('bảng màu phải đúng 32 màu');
const RGB = k => { const h = PAL[k]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
// màu giữ chỗ theo vai trò: [viền, tối, giữa, sáng] — không trùng nhau, không trùng màu cố định
const HOLD = {skin:['e0', 'e1', 'e2', 'e3'], hair:['t0', 't1', 't2', 't3'], shirt:['g0', 'g1', 'g2', 'g3'], pants:['w0', 'w1', 'w2', 'w3'], bag:['a0', 'a1', 'a2', 's3'], shoe:['o1', 'o2', 'g4', 's2']};
// dải màu thật dùng trong game (ô 0 = viền)
const RAMPS = {
  black:['ink', 'ink', 't0', 't1'], coal:['ink', 't0', 't1', 't2'], gray:['t0', 't1', 't2', 't3'], white:['t0', 't2', 'n2', 'n3'],
  dbrown:['ink', 'e0', 'e1', 'e2'], brown:['e0', 'e1', 'e2', 'e3'], tan:['e0', 'e2', 'e3', 's1'], cream:['e0', 's1', 's2', 's3'],
  gold:['e0', 'a1', 'a2', 's2'], orange:['e0', 'a0', 'a1', 'a2'], red:['ink', 'r0', 'r1', 'p1'], pink:['r0', 'r1', 'p1', 's3'],
  purple:['ink', 'r0', 'v1', 'p1'], navy:['ink', 'w0', 'w1', 'w2'], dnavy:['ink', 'ink', 'w0', 'w1'], blue:['w0', 'w1', 'w2', 'w3'], green:['g0', 'g1', 'g2', 'g3'],
  lime:['g0', 'g2', 'g3', 'g4'], olive:['g0', 'o1', 'o2', 'a2']
};
const SKINR = {fair:['e0', 's1', 's2', 's3'], light:['e0', 'e3', 's1', 's2'], tan:['e0', 'e2', 'e3', 's1'], brown:['e0', 'e1', 'e2', 'e3'], deep:['ink', 'e0', 'e1', 'e2']};
const SHOER = {black:['ink', 'ink', 't0', 't1'], brown:['ink', 'e0', 'e1', 'e2'], white:['t0', 't2', 'n2', 'n3'], red:['ink', 'r0', 'r1', 'p1']};
const FIXED = new Set(['ink', 'n3', 'r0', 'r1', 'p1']);
{ const all = Object.values(HOLD).flat(); if(new Set(all).size !== all.length || all.some(k => FIXED.has(k))) throw new Error('màu giữ chỗ bị trùng'); }

// ---------- ảnh RGBA + PNG (giống v80) ----------
class Img {
  constructor(w, h){ this.w = w; this.h = h; this.d = new Uint8Array(w*h*4); }
  set(x, y, k, a){ if(x < 0 || y < 0 || x >= this.w || y >= this.h) return; const c = RGB(k), o = (y*this.w + x)*4; this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = a == null ? 255 : a; }
}
const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = 0xffffffff; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(img){
  const raw = Buffer.alloc((img.w*4 + 1)*img.h); for(let y = 0; y < img.h; y++){ raw[y*(img.w*4 + 1)] = 0; Buffer.from(img.d.buffer, y*img.w*4, img.w*4).copy(raw, y*(img.w*4 + 1) + 1); }
  const chunk = (t, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(t), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(img.w, 0); ih.writeUInt32BE(img.h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, {level:9})), chunk('IEND', Buffer.alloc(0))]);
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y) => (BAYER[y & 3][x & 3] + .5)/16;

// ---------- một lớp 24×40, gốc ở chân (cột 12, hàng 38) ----------
const CW = 24, CH = 40, OX = 12, OY = 38;
class Layer {
  constructor(mirror){ this.m = !!mirror; this.reg = new Int16Array(CW*CH); this.role = [null]; this.dim = [0]; this.fx = new Map(); this.det = new Map(); this.noOut = [false]; this.outK = [null]; }
  at(x, y){ if(this.m) x = -x; const X = x + OX, Y = y + OY; return (X < 0 || Y < 0 || X >= CW || Y >= CH) ? -1 : Y*CW + X; }
  newReg(role, o){ o = o || {}; this.role.push(role); this.dim.push(o.dim || 0); this.noOut.push(!!o.noOut); this.outK.push(o.out || null); return this.role.length - 1; }
  // ô chữ nhật: x, y = góc trên-trái (y âm là lên trên). Vẽ sau đè vẽ trước.
  rect(role, x, y, w, h, o){ const r = (o && o.reg) || this.newReg(role, o); for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const k = this.at(x + i, y + j); if(k >= 0){ this.reg[k] = r; this.fx.delete(k); this.det.delete(k); } } return r; }
  span(role, y, x0, x1, o){ return this.rect(role, x0, y, x1 - x0 + 1, 1, o); }
  rows(role, rows, o){ const r = (o && o.reg) || this.newReg(role, o); rows.forEach(([y, x0, x1]) => this.span(role, y, x0, x1, {reg:r})); return r; }
  clear(x, y, w, h){ for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const k = this.at(x + i, y + j); if(k >= 0){ this.reg[k] = 0; this.fx.delete(k); this.det.delete(k); } } }
  // điểm màu cố định; solid = điểm riêng (tự có ô) nếu chỗ đó đang trống
  dot(x, y, key, solid){ const k = this.at(x, y); if(k < 0) return; this.fx.set(k, key); if(solid && !this.reg[k]) this.reg[k] = this.newReg('fx', {noOut:true}); }
  fxFill(r, key){ for(let k = 0; k < CW*CH; k++) if(this.reg[k] === r) this.fx.set(k, key); }
  shade(x, y, s){ const k = this.at(x, y); if(k >= 0 && this.reg[k]) this.det.set(k, s); }
  // tô sáng SAU khi lật (nắng luôn từ trên-trái) + viền ngoài → mảng tên màu
  bake(outline){
    const R = this.reg, out = new Array(CW*CH).fill(null), same = (X, Y, r) => X >= 0 && Y >= 0 && X < CW && Y < CH && R[Y*CW + X] === r;
    for(let Y = 0; Y < CH; Y++) for(let X = 0; X < CW; X++){
      const k = Y*CW + X, r = R[k];
      if(!r){ if(this.fx.has(k)) out[k] = this.fx.get(k); continue; }
      const role = this.role[r];
      if(role === 'fx'){ out[k] = this.fx.get(k) || 'ink'; continue; }
      const L = same(X - 1, Y, r), U = same(X, Y - 1, r), Rt = same(X + 1, Y, r), D = same(X, Y + 1, r);
      let s = 2; if(!Rt || !D) s = 1; else if(!L || !U) s = 3;
      else { const d = dith(X, Y); if((!same(X + 2, Y, r) || !same(X, Y + 2, r)) && d > .55) s = 1; else if((!same(X - 2, Y, r) || !same(X, Y - 2, r)) && d < .3) s = 3; }
      if(this.det.has(k)) s = this.det.get(k);
      s = Math.max(1, s - this.dim[r]);
      out[k] = this.fx.has(k) ? this.fx.get(k) : HOLD[role][s];
    }
    if(outline !== false) for(let Y = 0; Y < CH; Y++) for(let X = 0; X < CW; X++){
      const k = Y*CW + X; if(R[k] || out[k]) continue;
      for(const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]){ const X2 = X + dx, Y2 = Y + dy; if(X2 < 0 || Y2 < 0 || X2 >= CW || Y2 >= CH) continue; const r = R[Y2*CW + X2];
        if(!r || this.noOut[r]) continue; out[k] = this.outK[r] || (this.role[r] === 'fx' ? 'ink' : HOLD[this.role[r]][0]); break; }
    }
    return out;
  }
}

// ---------- hình học (vẽ cho hướng 'l' = nhìn sang trái; 'r' = lật của 'l') ----------
const DIRS = ['d', 'u', 'l', 'r'];
const side = d => d === 'l' || d === 'r';
const range = (n, f) => [...Array(n)].map((_, i) => f(i));
// chân: lf 0 đứng · 1 chạm A · 2 lướt A · 3 chạm B · 4 lướt B
function legs(L, d, bottom, lf){
  if(!side(d)){
    // nhìn trước/sau: chân trái x −4…−1, chân phải x 1…4. Chân bước tới thấp hơn 1, chân nhấc cao hơn 1.
    const ext = [[0, 0], [1, -1], [0, 0], [-1, 1], [0, 0]][lf];
    [[-4, ext[0]], [1, ext[1]]].forEach(([x, e]) => {
      if(bottom === 'skirt'){ const sx = x < 0 ? x + 1 : x; L.rect('skin', sx, -6 + Math.min(0, e), 3, 3 + Math.abs(e)); const r = L.rect('fx', sx, -3 + e, 3, 1, {out:'t0'}); L.fxFill(r, 'n3'); }
      else if(bottom === 'shorts'){ L.rect('pants', x, -9, 4, 4); L.rect('skin', x + (x < 0 ? 1 : 0), -5, 3, 3 + e); }
      else L.rect('pants', x, -9, 4, 7 + e);
      L.rect('shoe', x, -2 + e, 4, 2); if(d === 'd') L.shade(x < 0 ? x : x + 1, -2 + e, 3);
    });
    if(bottom === 'skirt') L.rows('pants', [[-11, -5, 5], [-10, -5, 5], [-9, -6, 6], [-8, -6, 6], [-7, -6, 6], [-6, -7, 7]]);
    else L.rect('pants', -4, -10, 9, 2);
    return;
  }
  // nhìn ngang (sang trái): chân xa (tối hơn 1 bậc) rồi chân gần. [gần dx, xa dx, gần nhấc, xa nhấc]
  const P = [[0, 0, 0, 0], [-4, 4, 0, 0], [0, 0, 0, -1], [4, -4, 0, 0], [0, 0, -1, 0]][lf];   // sải ±4: sau viền 2 giày vẫn hở 1px nền
  const one = (dx, up, dim) => {
    const o = {dim:dim ? 1 : 0};
    if(bottom === 'skirt'){ L.rect('skin', -1 + dx, -6 + up, 3, 3, o); const r = L.rect('fx', -1 + dx, -3 + up, 3, 1, {out:'t0'}); L.fxFill(r, dim ? 'n3' : 'n3'); }
    else if(bottom === 'shorts'){ L.rect('pants', -2, -9, 4, 4, o); const r = L.rect('skin', -1 + Math.trunc(dx/2), -5 + up, 3, 1, o); L.rect('skin', -1 + dx, -4 + up, 3, 2, {reg:r}); }
    else { const r = L.rect('pants', -2, -9, 4, 3, o); L.rect('pants', -2 + Math.trunc(dx/2), -6 + up, 4, 2, {reg:r}); L.rect('pants', -2 + dx, -4 + up, 4, 2, {reg:r}); }
    L.rect('shoe', -3 + dx, -2 + up, 5, 2, o); L.shade(-3 + dx, -2 + up, 3);
  };
  one(P[1], P[3], true); one(P[0], P[2], false);
  if(bottom === 'skirt') L.rows('pants', [[-11, -4, 4], [-10, -4, 4], [-9, -5, 4], [-8, -5, 5], [-7, -5, 5], [-6, -6, 5]]);
}
function head(L, d){
  const r = L.rows('skin', [[-32, -5, 5], ...range(9, i => [-31 + i, -6, 6]), [-22, -5, 5]]);
  if(d === 'd'){ L.rect('skin', -7, -28, 1, 2, {reg:r}); L.rect('skin', 7, -28, 1, 2, {reg:r}); }
  if(side(d)){ L.shade(1, -28, 1); L.shade(2, -27, 1); L.shade(1, -26, 1); L.shade(1, -27, 3); }   // tai
}
// thân: áo + tay + đầu. af 0 thả · 1 tay A · 2 tay B
function body(L, d, top, af){
  const long = top === 'aodai', slv = long || top === 'vest';   // vest: tay dài như áo dài, thân ngắn như sơ mi
  if(!side(d)){
    if(af === 3) [[-7, -9], [6, 8]].forEach(([x, hx]) => { L.rect('shirt', x, -21, 2, 3); L.rect('skin', hx, -27, 2, 6); });   // giơ hai tay (nhảy)
    else { const sh = [[0, 0], [0, -1], [-1, 0]][af];   // tay đưa tới ngắn đi 1 (phối cảnh)
      [[-7, sh[0]], [6, sh[1]]].forEach(([x, s]) => { const sl = slv ? 7 : 4; L.rect('shirt', x, -21, 2, sl + s); L.rect('skin', x, -21 + sl + s, 2, slv ? 2 : 5); }); }
    if(long){ L.rect('shirt', -5, -21, 11, 13); L.rows('shirt', [[-8, -5, -2], [-7, -5, -2], [-6, -5, -2], [-5, -4, -2], [-8, 2, 5], [-7, 2, 5], [-6, 2, 5], [-5, 2, 4]]); }
    else L.rect('shirt', -5, -21, 11, 13);
    if(d === 'd'){
      if(top === 'tee'){ L.rect('skin', -1, -21, 3, 1); }
      else if(top === 'shirt'){ L.rect('skin', 0, -21, 1, 1); for(const [x, y] of [[-2, -21], [-1, -20], [2, -21], [1, -20]]) L.shade(x, y, 3);
        for(const y of [-18, -15, -12]) L.shade(0, y, 1); for(const x of [-4, -3, -2]) L.shade(x, -17, 1); L.shade(-4, -16, 1); L.shade(-2, -16, 1); }
      else if(top === 'vest'){ for(const [y, x0, x1] of [[-21, -2, 2], [-20, -2, 2], [-19, -1, 1], [-18, -1, 1]]) for(let x = x0; x <= x1; x++) L.dot(x, y, x === x0 || x === x1 ? 'n2' : 'n3');
        L.dot(0, -20, 'r0'); for(let y = -19; y <= -14; y++) L.dot(0, y, 'r1'); L.dot(0, -13, 'r0');   // nút + thân + mũi cà vạt
        for(const [x, y] of [[-2, -17], [2, -17], [-1, -16], [1, -16]]) L.shade(x, y, 1);   // ve áo
        L.dot(-2, -13, 's1'); L.dot(-2, -11, 's1'); }   // 2 khuy vàng nhạt
      else { L.rect('skin', 0, -21, 1, 1); L.shade(1, -20, 1); L.shade(1, -19, 1); L.shade(2, -18, 1); L.shade(3, -17, 1); }   // áo dài: cài chéo
    } else for(let x = -4; x <= 4; x++) L.shade(x, -21, 1);
    head(L, d);
    return;
  }
  const sw = [0, 2, -2, 0][af];   // tay gần: + ra sau, − ra trước
  const up = dim => { const o = {dim:dim ? 1 : 0}, dx = dim ? 1 : 0; L.rect('shirt', -1 + dx, -21, 2, 3, o); L.rows('skin', [[-22, -2 + dx, -1 + dx], [-23, -2 + dx, -1 + dx], [-24, -3 + dx, -2 + dx], [-25, -3 + dx, -2 + dx], [-26, -3 + dx, -2 + dx], [-27, -3 + dx, -2 + dx]], o); };
  const arm = (s, dim) => { if(af === 3) return up(dim); const o = {dim:dim ? 1 : 0}, sl = slv ? 7 : 4, h = Math.trunc(s/2);
    const seg = [[-21, 0], [-20, 0], [-19, 0], [-18, h], [-17, h], [-16, h], [-15, s], [-14, s], [-13, s], [-12, s]];
    const r1 = L.newReg('shirt', o), r2 = L.newReg('skin', o);
    seg.forEach(([y, dx], i) => L.span(i < sl ? 'shirt' : 'skin', y, -1 + dx, dx, {reg:i < sl ? r1 : r2})); };
  arm(-sw, true);
  if(long){ L.rect('shirt', -4, -21, 9, 13); L.rows('shirt', [[-8, -4, 3], [-7, -4, 3], [-6, -3, 3], [-5, -3, 2]]); }
  else L.rect('shirt', -4, -21, 9, 13);
  if(top === 'shirt'){ L.shade(-4, -21, 3); L.shade(-3, -20, 3); L.shade(-3, -17, 1); L.shade(-2, -17, 1); }
  else if(top === 'tee') L.rect('skin', -4, -21, 2, 1);
  else if(top === 'vest'){ L.dot(-4, -21, 'n3'); L.dot(-3, -21, 'n2'); L.dot(-4, -20, 'n3'); L.dot(-4, -19, 'r0'); for(let y = -18; y <= -15; y++) L.dot(-4, y, 'r1'); L.shade(-3, -19, 1); L.shade(-3, -18, 1); }
  else { L.shade(-3, -20, 1); L.shade(-2, -19, 1); }
  arm(sw, false);
  head(L, d);
}
// mặt: n thường · h vui · s ngạc nhiên · z buồn ngủ · b chớp mắt (chỉ màu cố định → dùng chung mọi người)
function face(L, d, e){
  const eye = (x, tall) => { for(let j = 0; j < tall; j++) for(let i = 0; i < 2; i++) L.dot(x + i, -28 - (tall - 2) + j + 1, 'ink'); L.dot(x, -27 - (tall - 2), 'n3'); };
  const xs = d === 'd' ? [-4, 3] : [-4];
  xs.forEach(x => {
    if(e === 'n') eye(x, 2);
    else if(e === 's'){ const fr = d === 'd' ? 1 : 0; L.dot(x, -27, 'n3'); L.dot(x + 1, -27, 'n3'); L.dot(x + 1 - fr, -26, 'n3'); L.dot(x + fr, -26, 'ink'); L.dot(x, -29, 'ink'); L.dot(x + 1, -29, 'ink'); }   // mắt tròn trắng + lông mày nhướn
    else if(e === 'h'){ L.dot(x, -26, 'ink'); L.dot(x + 1, -27, 'ink'); if(d === 'd') L.dot(x + (x < 0 ? -1 : 2), -26, 'ink'); else L.dot(x - 1, -26, 'ink'); }
    else if(e === 'z'){ for(let i = -1; i <= 2; i++) L.dot(x + i, -27, 'ink'); L.dot(x, -26, 'ink'); L.dot(x + 1, -26, 'ink'); L.dot(x, -25, 'e1'); L.dot(x + 1, -25, 'e1'); }   // mí sụp dài 4 + quầng mắt (khác hẳn chớp mắt 1 vạch)
    else { L.dot(x, -26, 'ink'); L.dot(x + 1, -26, 'ink'); }
  });
  if(d === 'd'){
    if(e === 'h'){ L.dot(-2, -24, 'r0'); L.dot(-1, -24, 'n3'); L.dot(0, -24, 'n3'); L.dot(1, -24, 'n3'); L.dot(2, -24, 'r0'); L.dot(-1, -23, 'r0'); L.dot(0, -23, 'r0'); L.dot(1, -23, 'r0'); }   // cười hở răng
    else if(e === 's'){ L.dot(0, -25, 'r0'); L.dot(-1, -24, 'r0'); L.dot(1, -24, 'r0'); L.dot(0, -23, 'r0'); L.dot(0, -24, 'r1'); }   // miệng "o"
    else if(e === 'z') L.dot(0, -23, 'r0');
    else { L.dot(-1, -24, 'r0'); L.dot(0, -24, 'r0'); }
    if(e !== 'z'){ L.dot(-5, -25, 'p1'); L.dot(5, -25, 'p1'); }
  } else {
    if(e === 'h'){ L.dot(-5, -24, 'n3'); L.dot(-4, -24, 'r0'); L.dot(-5, -23, 'r0'); }
    else if(e === 's'){ L.dot(-5, -25, 'r0'); L.dot(-5, -24, 'r1'); L.dot(-5, -23, 'r0'); }
    else L.dot(-5, -24, 'r0');
    if(e !== 'z') L.dot(-2, -25, 'p1');
  }
}
function glasses(L, d){
  const ring = x => { for(let i = -1; i <= 2; i++) L.dot(x + i, -29, 'ink'); for(const j of [-28, -27]){ L.dot(x - 1, j, 'ink'); L.dot(x + 2, j, 'ink'); } L.dot(x - 1, -26, 'n2'); L.dot(x + 2, -26, 'n2'); };   // gọng mảnh, hở dưới → mắt + biểu cảm vẫn đọc được
  if(d === 'd'){ ring(-4); ring(3); L.dot(-1, -28, 'ink'); L.dot(0, -28, 'ink'); L.dot(1, -28, 'ink'); }
  else { ring(-4); for(let x = -1; x <= 1; x++) L.dot(x, -28, 'ink'); }
}
// khăn quàng đỏ (học sinh)
function scarf(L, d){
  const o = {out:'r0'};
  if(d === 'd'){ const r = L.rows('fx', [[-21, -3, 3], [-20, -2, 2], [-19, -1, 1], [-18, -1, 0], [-17, -1, 0], [-16, 0, 0]], o); L.fxFill(r, 'r1'); L.dot(0, -20, 'r0'); L.dot(-2, -21, 'p1'); }
  else if(d === 'u'){ const r = L.rows('fx', [[-21, -4, 4]], o); L.fxFill(r, 'r1'); }
  else { const r = L.rows('fx', [[-21, -4, -1], [-20, -4, -2], [-19, -4, -3], [-18, -4, -4]], o); L.fxFill(r, 'r1'); L.dot(-4, -21, 'p1'); }
}
// cặp sau lưng
function bag(L, d){
  if(d === 'u'){ L.rect('bag', -4, -20, 9, 10); for(let x = -4; x <= 4; x++) L.shade(x, -17, 1); const r = L.rect('bag', -2, -15, 5, 3); L.shade(0, -19, 3); }
  else if(d === 'd'){ L.rect('bag', -5, -21, 1, 6, {dim:1}); L.rect('bag', 5, -21, 1, 6, {dim:1}); }
  else { L.rect('bag', 5, -20, 3, 10); for(let x = 5; x <= 7; x++) L.shade(x, -17, 1); L.rect('bag', 1, -21, 1, 7, {dim:1}); }
}
// ---------- 9 kiểu tóc (tên trùng tủ đồ người chơi, thêm 'side' = rẽ ngôi). F = lớp trước, B = lớp sau thân ----------
const HAIRS = ['short', 'side', 'spiky', 'long', 'bob', 'pony', 'bun', 'twin', 'afro'];
function cap(L, d, fringe){
  let r;
  if(d === 'd'){
    r = L.rows('hair', [[-34, -4, 4], [-33, -6, 6], [-32, -7, 7], [-31, -7, 7], [-30, -7, 7], [-29, -7, 7], [-28, -7, -6], [-28, 6, 7], [-27, -7, -7], [-27, 7, 7]]);
    if(fringe) for(let x = -5; x <= 5; x += 2) L.span('hair', -28, x, x, {reg:r});
  }
  else if(d === 'u') r = L.rows('hair', [[-34, -4, 4], [-33, -6, 6], ...range(8, i => [-32 + i, -7, 7]), [-24, -6, 6]]);
  else r = L.rows('hair', [[-34, -4, 3], [-33, -6, 6], [-32, -7, 7], [-31, -7, 7], [-30, -7, 7], [-29, -6, -4], [-29, 0, 7], [-28, 3, 7], [-27, 3, 7], [-26, 3, 7], [-25, 4, 6]]);
  return r;
}
function hair(L, d, hs, part){
  const F = part === 'F', S = side(d);
  if(hs === 'afro'){
    if(!F) return;
    if(d === 'u') L.rows('hair', [[-37, -4, 4], [-36, -7, 7], ...range(11, i => [-35 + i, -9, 9]), [-24, -8, 8], [-23, -6, 6]]);
    else if(d === 'd') L.rows('hair', [[-37, -4, 4], [-36, -7, 7], [-35, -8, 8], [-34, -9, 9], [-33, -9, 9], [-32, -9, 9], [-31, -9, 9], [-30, -9, 9], [-29, -9, -6], [-29, 6, 9], [-28, -9, -7], [-28, 7, 9], [-27, -9, -7], [-27, 7, 9], [-26, -8, -7], [-26, 7, 8], [-25, -8, -7], [-25, 7, 8]]);
    else L.rows('hair', [[-37, -3, 4], [-36, -6, 7], [-35, -7, 8], [-34, -8, 9], [-33, -8, 9], [-32, -8, 9], [-31, -7, 9], [-30, -7, 9], [-29, -6, -5], [-29, 0, 9], [-28, 2, 9], [-27, 2, 9], [-26, 3, 9], [-25, 3, 8], [-24, 4, 7]]);
    return;
  }
  if(!F){
    if(d === 'd' && hs === 'long') L.rows('hair', range(12, i => [-28 + i, -7, 7]));
    if(d === 'd' && hs === 'pony') L.rows('hair', [[-27, -8, -7], [-26, -8, -7], [-25, -8, -7]]);
    if(S && hs === 'long') L.rows('hair', range(4, i => [-24 + i, 5, 7]));
    if(hs === 'twin'){ const tail = x => { L.rect('hair', x, -29, 3, 10); for(let i = 0; i < 3; i++) L.dot(x + i, -27, 'r1'); }; if(S) tail(8); else { tail(-10); tail(8); } }   // sau thân: tay giơ khi nhảy không bị che
    return;
  }
  const cr = cap(L, d, hs !== 'side'), one = {reg:cr};
  if(hs === 'side'){ if(d === 'd') L.rows('hair', [[-28, -6, 1], [-27, -6, -2], [-26, -6, -4]]); else if(S) L.rows('hair', [[-28, -6, -2], [-27, -6, -4]]); }
  if(hs === 'spiky'){ for(const x of [-5, -2, 1, 4]) L.rect('hair', x, -36, 2, 2); if(S) L.rect('hair', 6, -34, 2, 2); }
  if(hs === 'long'){
    if(d === 'd'){ L.rect('hair', -8, -30, 2, 12, one); L.rect('hair', 7, -30, 2, 12, one); }
    else if(d === 'u') L.rows('hair', range(12, i => [-24 + i, -6, 6]), one);
    else L.rows('hair', range(6, i => [-25 + i, 3, 7]), one);
  }
  if(hs === 'bob'){
    if(d === 'd'){ L.rect('hair', -8, -30, 2, 7, one); L.rect('hair', 7, -30, 2, 7, one); }
    else if(d === 'u') L.rows('hair', [[-24, -7, 7], [-23, -6, 6]], one);
    else L.rows('hair', [[-25, 3, 7], [-24, 3, 7], [-23, 4, 6]], one);
  }
  if(hs === 'pony'){
    if(d === 'u'){ L.rect('hair', -1, -25, 3, 7); for(let x = -1; x <= 1; x++) L.dot(x, -25, 'r1'); }
    else if(S){ L.rows('hair', [[-31, 8, 9], [-30, 8, 10], [-29, 8, 10], [-28, 8, 10], [-27, 8, 10], [-26, 8, 10], [-25, 8, 9], [-24, 8, 9]]); L.dot(8, -31, 'r1'); L.dot(8, -30, 'r1'); }
  }
  if(hs === 'bun') L.rows('hair', [[-37, -1, 1], [-36, -2, 2], [-35, -2, 2]]);
  if(hs === 'twin'){
    const tail = x => { L.rect('hair', x, -29, 3, 10); for(let i = 0; i < 3; i++) L.dot(x + i, -27, 'r1'); };
    if(d === 'u'){ tail(-10); tail(8); }
  }
}

// ---------- danh sách ô ----------
const CELLS = [];
function add(name, fn, outline, mirror){ const L = new Layer(mirror); fn(L); const px = L.bake(outline); if(px.some(v => v)) CELLS.push({name, px}); }
const BOTTOMS = ['pants', 'skirt', 'shorts'], TOPS = ['shirt', 'tee', 'aodai', 'vest'], EXPR = ['n', 'h', 's', 'z', 'b'];
CELLS.push({name:'sh', px:(() => { const px = new Array(CW*CH).fill(null); for(let y = -2; y <= 0; y++) for(let x = -7; x <= 7; x++){ if((x*x)/(7.6*7.6) + ((y + 1)*(y + 1))/(1.7*1.7) <= 1) px[(y + OY)*CW + x + OX] = 'SH'; } return px; })()});
for(const d of DIRS){
  const m = d === 'r', dd = m ? 'l' : d;
  for(const b of BOTTOMS) for(let lf = 0; lf < 5; lf++) add(`L.${b}.${d}.${lf}`, L => legs(L, dd, b, lf), true, m);
  for(const t of TOPS) for(let af = 0; af < 4; af++) add(`B.${t}.${d}.${af}`, L => body(L, dd, t, af), true, m);
  add(`G.${d}`, L => bag(L, dd), true, m);
  add(`K.${d}`, L => scarf(L, dd), true, m);
  for(const hs of HAIRS){ add(`HB.${hs}.${d}`, L => hair(L, dd, hs, 'B'), true, m); add(`HF.${hs}.${d}`, L => hair(L, dd, hs, 'F'), true, m); }
  if(d !== 'u'){ for(const e of EXPR) add(`F.${e}.${d}`, L => face(L, dd, e), false, m); add(`Q.${d}`, L => glasses(L, dd), false, m); }
}
// khăn quàng: bỏ viền trên ở hàng −22 (dính vào cằm + miệng cười)
CELLS.filter(c => c.name.startsWith('K.')).forEach(c => { for(let x = 0; x < CW; x++){ const k = (OY - 22)*CW + x; if(c.px[k] === 'r0') c.px[k] = null; } });
// mặt nhìn phải là ảnh lật: dời chấm sáng trong mắt về góc trên-trái
CELLS.filter(c => /^F\.[ns]\.r$/.test(c.name)).forEach(c => { for(let k = 1; k < c.px.length; k++) if(c.px[k] === 'n3' && c.px[k - 1] === 'ink'){ c.px[k] = 'ink'; c.px[k - 1] = 'n3'; } });

// ---------- atlas + tự kiểm ----------
const COLS = 16, ROWS = Math.ceil(CELLS.length/COLS), atlas = new Img(COLS*CW, ROWS*CH), MAP = {}, SHA = 51;
CELLS.forEach((c, i) => { const cx = (i % COLS)*CW, cy = Math.floor(i/COLS)*CH; MAP[c.name] = i;
  c.px.forEach((k, j) => { if(!k) return; const x = cx + j % CW, y = cy + Math.floor(j/CW); if(k === 'SH') atlas.set(x, y, 'ink', SHA); else atlas.set(x, y, k); }); });
const PALSET = new Set(Object.values(PAL));
for(let i = 0; i < atlas.w*atlas.h; i++){ const a = atlas.d[i*4 + 3]; if(!a) continue; const h = '#' + [0, 1, 2].map(j => atlas.d[i*4 + j].toString(16).padStart(2, '0')).join('');
  if(!PALSET.has(h)) throw new Error('màu ngoài bảng: ' + h); if(a !== 255 && !(a === SHA && h === PAL.ink)) throw new Error('độ trong suốt lạ: ' + a); }

// ---------- ghép thử (đúng thứ tự game ghép) → preview ----------
const POSES = [[0, 0, 0], [0, 0, 1], [1, 1, 0], [2, 0, -1], [3, 2, 0], [4, 0, -1], [2, 3, -1]];   // … · 6 nhảy (giơ tay)   // [chân, tay, nửa trên lệch]
function compose(l, d, p, e){
  const M = new Map(), put2 = (hold, ramp) => hold.forEach((k, i) => M.set(k, ramp[i]));
  put2(HOLD.skin, SKINR[l.skin]); put2(HOLD.hair, RAMPS[l.hair]); put2(HOLD.shirt, RAMPS[l.shirt]); put2(HOLD.pants, RAMPS[l.pants]); put2(HOLD.bag, RAMPS[l.bagC]); put2(HOLD.shoe, SHOER[l.shoe]);
  const out = new Array(CW*CH).fill(null), [lf, af, off] = POSES[p];
  const put = (name, o) => { const c = CELLS[MAP[name]]; if(!c) return; c.px.forEach((k, j) => { if(!k) return; const y = Math.floor(j/CW) + o; if(y < 0 || y >= CH) return; const t = y*CW + j % CW; if(k === 'SH'){ if(!out[t]) out[t] = 'SH'; } else out[t] = M.get(k) || k; }); };
  put('sh', 0); if(d !== 'u') put(`HB.${l.hs}.${d}`, off); put(`L.${l.bottom}.${d}.${lf}`, 0); put(`B.${l.top}.${d}.${af}`, off);
  if(d === 'u') put(`HF.${l.hs}.${d}`, off);   // lưng: tóc dưới cặp
  if(l.scarf) put(`K.${d}`, off); if(l.bag) put(`G.${d}`, off);
  if(d !== 'u'){ put(`F.${e}.${d}`, off); put(`HF.${l.hs}.${d}`, off); } if(l.glasses && d !== 'u') put(`Q.${d}`, off);
  return out;
}
const LOOKS = [
  {hs:'short', top:'shirt', bottom:'pants', skin:'light', hair:'black', shirt:'white', pants:'navy', bagC:'blue', shoe:'black', scarf:1, bag:1},
  {hs:'twin', top:'shirt', bottom:'skirt', skin:'fair', hair:'dbrown', shirt:'white', pants:'navy', bagC:'pink', shoe:'black', scarf:1, bag:1},
  {hs:'spiky', top:'tee', bottom:'shorts', skin:'tan', hair:'black', shirt:'red', pants:'coal', bagC:'orange', shoe:'white'},
  {hs:'pony', top:'tee', bottom:'skirt', skin:'light', hair:'brown', shirt:'pink', pants:'navy', bagC:'red', shoe:'white'},
  {hs:'bob', top:'tee', bottom:'pants', skin:'brown', hair:'gold', shirt:'gold', pants:'gray', bagC:'blue', shoe:'brown', glasses:1},
  {hs:'long', top:'aodai', bottom:'pants', skin:'fair', hair:'black', shirt:'white', pants:'white', bagC:'blue', shoe:'white'},
  {hs:'side', top:'shirt', bottom:'pants', skin:'tan', hair:'dbrown', shirt:'blue', pants:'dbrown', bagC:'green', shoe:'brown', glasses:1},
  {hs:'bun', top:'tee', bottom:'pants', skin:'deep', hair:'black', shirt:'purple', pants:'black', bagC:'gold', shoe:'red', bag:1},
  {hs:'afro', top:'tee', bottom:'pants', skin:'deep', hair:'black', shirt:'green', pants:'coal', bagC:'orange', shoe:'white'},
  {hs:'short', top:'tee', bottom:'shorts', skin:'light', hair:'orange', shirt:'lime', pants:'navy', bagC:'red', shoe:'black', bag:1},
  {hs:'long', top:'tee', bottom:'skirt', skin:'tan', hair:'purple', shirt:'blue', pants:'purple', bagC:'gold', shoe:'black'},
  {hs:'short', top:'shirt', bottom:'pants', skin:'light', hair:'gray', shirt:'cream', pants:'coal', bagC:'brown', shoe:'brown', glasses:1},
  {hs:'short', top:'shirt', bottom:'pants', skin:'light', hair:'black', shirt:'white', pants:'dnavy', bagC:'blue', shoe:'white'},   // 12 người chơi mặc định (Flow S1)
  {hs:'short', top:'vest', bottom:'pants', skin:'light', hair:'black', shirt:'dnavy', pants:'dnavy', bagC:'blue', shoe:'black'}     // 13 bộ vest tủ đồ (Flow S1b, tóc đen)
];
// bố cục 16 cột × 5 hàng (ô 24×40, phóng ×3): hàng 1–3 = 12 nhân vật × 4 hướng (đứng) · hàng 4 = đi 4 khung × 4 hướng ·
// hàng 5 = 5 biểu cảm (trước) · 5 biểu cảm (ngang) · thở, lưng có cặp, đi, áo dài nhìn phải. Nền ô cờ cát v80.
const SC = 3, PCOLS = 16, pv = new Img(PCOLS*CW*SC, 6*CH*SC);
for(let y = 0; y < pv.h; y++) for(let x = 0; x < pv.w; x++) pv.set(x, y, (((x/SC) >> 4) + ((y/SC) >> 4)) & 1 ? 's2' : 's3');
const stamp = (px, cx, cy) => px.forEach((k, j) => { if(!k) return; const x = j % CW, y = Math.floor(j/CW);
  for(let a = 0; a < SC; a++) for(let b = 0; b < SC; b++){ const X = (cx + x)*SC + a, Y = (cy + y)*SC + b;
    if(k === 'SH'){ const o = (Y*pv.w + X)*4, ik = RGB('ink'); for(let i = 0; i < 3; i++) pv.d[o + i] = Math.round(pv.d[o + i]*.8 + ik[i]*.2); } else pv.set(X, Y, k); } });
LOOKS.forEach((l, i) => DIRS.forEach((d, j) => { const s = i*4 + j; stamp(compose(l, d, 0, 'n'), (s % PCOLS)*CW, Math.floor(s/PCOLS)*CH); }));
DIRS.forEach((d, j) => [2, 3, 4, 5].forEach((p, k) => stamp(compose(LOOKS[0], d, p, 'n'), (j*4 + k)*CW, 3*CH)));
EXPR.forEach((e, k) => stamp(compose(LOOKS[1], 'd', 0, e), k*CW, 4*CH));
EXPR.forEach((e, k) => stamp(compose(LOOKS[9], 'l', 0, e), (5 + k)*CW, 4*CH));
stamp(compose(LOOKS[2], 'd', 1, 'n'), 10*CW, 4*CH); stamp(compose(LOOKS[7], 'u', 0, 'n'), 11*CW, 4*CH);
stamp(compose(LOOKS[8], 'r', 3, 'n'), 12*CW, 4*CH); stamp(compose(LOOKS[5], 'r', 0, 'n'), 13*CW, 4*CH);
stamp(compose(LOOKS[0], 'd', 6, 'h'), 14*CW, 4*CH); stamp(compose(LOOKS[6], 'u', 4, 'n'), 15*CW, 4*CH);
// hàng 6 = nhân vật chính: áo trắng 4 hướng · vest 4 hướng · vest đi trái 4 khung · nhảy (2 bộ) · vest đi lên · áo trắng đi phải
DIRS.forEach((d, j) => { stamp(compose(LOOKS[12], d, 0, 'n'), j*CW, 5*CH); stamp(compose(LOOKS[13], d, 0, 'n'), (4 + j)*CW, 5*CH); });
[2, 3, 4, 5].forEach((p, k) => stamp(compose(LOOKS[13], 'l', p, 'n'), (8 + k)*CW, 5*CH));
stamp(compose(LOOKS[12], 'd', 6, 'h'), 12*CW, 5*CH); stamp(compose(LOOKS[13], 'd', 6, 'h'), 13*CW, 5*CH); stamp(compose(LOOKS[13], 'u', 3, 'n'), 14*CW, 5*CH); stamp(compose(LOOKS[12], 'r', 3, 'n'), 15*CW, 5*CH);

// ---------- ghi file ----------
fs.mkdirSync(OUT, {recursive:true});
fs.writeFileSync(path.join(OUT, 'atlas.png'), png(atlas));
fs.writeFileSync(path.join(OUT, 'preview.png'), png(pv));
const hx = o => Object.fromEntries(Object.entries(o).map(([r, a]) => [r, a.map(k => PAL[k])]));
const META = {CW, CH, OX, OY, COLS, cells:MAP, POSES, HAIRS, TOPS, BOTTOMS, EXPR, HOLD:hx(HOLD), RAMPS:hx(RAMPS), SKINR:hx(SKINR), SHOER:hx(SHOER)};
fs.writeFileSync(path.join(OUT, 'atlas.json'), JSON.stringify(META, null, 1));
if(fs.existsSync(JS)){ const src = fs.readFileSync(JS, 'utf8'), re = /\/\*V81C-MAP\*\/[\s\S]*?\/\*END\*\//;
  if(!re.test(src)) throw new Error('không thấy /*V81C-MAP*/…/*END*/ trong ' + JS);
  fs.writeFileSync(JS, src.replace(re, () => '/*V81C-MAP*/' + JSON.stringify(META) + '/*END*/')); }
console.log(`OK ${CELLS.length} ô · atlas ${atlas.w}×${atlas.h} · preview ${pv.w}×${pv.h} · mọi điểm thuộc 32 màu`);
