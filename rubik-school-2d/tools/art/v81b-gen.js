// v81b · BỘ SINH ẢNH TOÀ NHÀ "CÙNG MỘT NÉT" với v80 (tự vẽ bằng code, không ảnh có bản quyền, không AI ngoài).
// Dùng: node tools/art/v81b-gen.js → assets/art-v81b/atlas.png, atlas.json, preview.png + ghi bảng toạ độ vào js/ext/v81b-build.js
// Quy tắc (docs/v81b-toa-nha.md, docs/art-v80.md): 32 màu · viền 1px cùng tông · nắng trên-trái · chấm Bayer 4×4 · nhìn 3/4.
// Mỗi kiểu kiến trúc = 1 khối "9 mảnh" cùng khuôn với nhà Ninja Adventure cũ (mái trái/giữa/phải × trên/giữa/dưới, hàng tường ô T):
//   mái 4T × 2T (trên .75T · giữa .5T lặp · dưới .75T; trái 1.5T · giữa T lặp · phải 1.5T) → phần "giữa" lặp liền không thấy mối nối.
//   ô tường T × T: mép trái, mép phải, cửa, cửa (đêm), cửa sổ A/B, cửa sổ A/B sáng đèn, tường trơn · chân tường T × T/8 · ống khói T/2 × T.
// Hai cỡ ô: T = 32 (nhà tỷ lệ 2) và T = 24 (nhà tỷ lệ 1.5) — vẽ thẳng từng cỡ, không phóng to/thu nhỏ → nét 1px đều.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'assets/art-v81b'), JS = path.join(ROOT, 'js/ext/v81b-build.js');

// ---------- 32 màu (đúng bảng v80) ----------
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
if(PAL_LIST.length !== 32) throw new Error('bảng màu phải đúng 32 màu');
const RGB = k => { const h = PAL[k]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };

// ---------- ảnh RGBA + PNG (giống v80-gen) ----------
class Img {
  constructor(w, h){ this.w = w; this.h = h; this.d = new Uint8Array(w*h*4); }
  set(x, y, k){ x |= 0; y |= 0; if(x < 0 || y < 0 || x >= this.w || y >= this.h || !k) return; const c = RGB(k), o = (y*this.w + x)*4; this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = 255; }
  // chép vùng (sx, sy, sw, sh) của ảnh khác vào (dx, dy)
  copy(src, sx, sy, sw, sh, dx, dy){
    for(let y = 0; y < sh; y++) for(let x = 0; x < sw; x++){ const o = ((sy + y)*src.w + sx + x)*4; if(!src.d[o + 3]) continue;
      const tx = dx + x, ty = dy + y; if(tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue; this.d.set(src.d.subarray(o, o + 4), (ty*this.w + tx)*4); } }
}
const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = 0xffffffff; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(img){
  const raw = Buffer.alloc((img.w*4 + 1)*img.h); for(let y = 0; y < img.h; y++){ raw[y*(img.w*4 + 1)] = 0; Buffer.from(img.d.buffer, y*img.w*4, img.w*4).copy(raw, y*(img.w*4 + 1) + 1); }
  const chunk = (t, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(t), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(img.w, 0); ih.writeUInt32BE(img.h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, {level:9})), chunk('IEND', Buffer.alloc(0))]);
}
// ngẫu nhiên có hạt giống (băm toạ độ) + chấm Bayer 4×4
const hash = (x, y, s) => { let h = (x*374761393 + y*668265263 + s*2147483647) | 0; h = (h ^ (h >>> 13))*1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y) => (BAYER[y & 3][x & 3] + .5)/16;

// ---------- 4 kiểu kiến trúc (sty cũ của nhà NA → kiểu mới) ----------
// roof: hoa văn mái · rp: dải màu mái [viền, tối, nền, sáng] · wall: chất liệu tường · wp: dải tường [viền, tối, nền, sáng] · door: dải cửa · cur: 2 cặp màu rèm [sáng, tối]
const STY = {
  ngoi: {sty:0,  roof:'scallop', rp:['e0', 'e1', 'a0', 'a1'], wall:'brick',  wp:['e0', 'a0', 'a1', 'e3'], door:['e0', 'e1', 'e2', 'e3'], cur:[['p1', 'r1'], ['s3', 's1']]},
  phang:{sty:4,  roof:'flat',    rp:['t0', 't1', 't2', 't3'], wall:'stucco', wp:['e0', 's1', 's2', 's3'], door:['w0', 'w1', 'w2', 'w3'], cur:[['v1', 'r0'], ['w3', 'w2']]},
  go:   {sty:8,  roof:'shingle', rp:['e0', 'e1', 'e2', 'e3'], wall:'plank',  wp:['e0', 'e1', 'e2', 'e3'], door:['r0', 'a0', 'r1', 'a1'], cur:[['r1', 'r0'], ['s2', 's1']]},
  do:   {sty:12, roof:'amduong', rp:['r0', 'a0', 'r1', 'a1'], wall:'cream',  wp:['e0', 's2', 's3', 'n3'], door:['e0', 'e1', 'e2', 'e3'], cur:[['r1', 'r0'], ['a2', 'a1']]}
,
  // biến thể (chọn theo băm vị trí nhà): ngói đá xám + vữa kem · sân thượng vườn xanh + gạch xám · ván xám + mái ván đỏ · ngói âm dương xám
  ngoi2: {sty:0,  alt:1, roof:'scallop', rp:['t0', 't1', 't2', 't3'], wall:'stucco', wp:['e0', 's1', 's2', 's3'], door:['r0', 'a0', 'r1', 'a1'], cur:[['w1', 'w0'], ['s3', 's1']]},
  phang2:{sty:4,  alt:1, roof:'flat',    rp:['g0', 'g1', 'g2', 'g3'], wall:'brick',  wp:['t0', 't1', 't2', 't3'], door:['e0', 'e1', 'e2', 'e3'], cur:[['a1', 'a0'], ['s3', 's1']]},
  go2:   {sty:8,  alt:1, roof:'shingle', rp:['r0', 'a0', 'r1', 'a1'], wall:'plank',  wp:['t0', 't1', 't2', 't3'], door:['w0', 'w1', 'w2', 'w3'], cur:[['v1', 'r0'], ['s2', 's1']]},
  do2:   {sty:12, alt:1, roof:'amduong', rp:['t0', 't1', 't2', 't3'], wall:'cream',  wp:['e0', 's2', 's3', 'n3'], door:['r0', 'a0', 'r1', 'a1'], cur:[['g1', 'g0'], ['a2', 'a1']]}
};
const STY_KEYS = Object.keys(STY);

// ---------- MÁI: vẽ cả khối 4T × 2T; ở phần giữa, hoa văn chỉ phụ thuộc (x mod T, y mod T/2) → lặp liền ----------
function drawRoof(img, ox, oy, T, st){
  const W = 4*T, H = 2*T, c = T/4, R = st.rp, P = (x, y, k) => img.set(ox + x, oy + y, k);
  const ridge = T/4, eave = Math.round(T*3/16), v = Math.max(2, Math.round(T/12));   // nóc · diềm mái · bề rộng mép đầu hồi
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
    let k = R[2];
    if(st.roof === 'flat'){
      // mái bằng nhìn từ trên: lan can đá 4 phía, mặt sàn sỏi, mặt trước lan can dày (thấy mặt trước)
      const face = H - T/4;
      if(y >= face){ const yy = y - face; k = yy === 0 ? R[3] : yy < T/8 ? (dith(x, y) < .7 ? R[2] : R[3]) : yy < T/4 - 2 ? R[2] : R[1];
        if((x % (T/2)) === 0 && yy > 1 && yy < T/4 - 2) k = R[1]; }
      else if(y < T/8){ k = y === 0 ? R[0] : y === 1 ? R[3] : R[2]; }
      else { const lx = x % (T/2), ly = (y - T/8) % (T/4); k = dith(x, y) < .25 ? R[1] : R[2]; if(hash(lx, ly, 41) < .05) k = R[3]; if((lx === 0 || ly === 0) && dith(x, y) < .6) k = R[1]; if(y === T/8 || y === face - 1) k = R[1]; }
      if(x === 0 || x === W - 1 || y === H - 1) k = R[0]; else if(x === 1 && y > 0) k = R[3]; else if(x === W - 2 && y > 0) k = R[1];
    } else {
      // mái dốc: nóc (ridge) → các hàng ngói (mỗi hàng c) → diềm gỗ (eave)
      if(y < ridge){ k = y === 0 ? R[0] : y === 1 ? R[3] : y < ridge - 2 ? (dith(x, y) < .45 ? R[3] : R[2]) : y === ridge - 2 ? R[1] : R[0];
        if(st.roof === 'amduong' && y > 1 && y < ridge - 2 && (x % (T/2)) === 0) k = R[1]; }
      else if(y >= H - eave){ const yy = y - (H - eave); k = yy === 0 ? R[0] : yy === eave - 1 ? 'e0' : yy === 1 ? 'e3' : 'e2'; }
      else {
        const y2 = y - ridge, kr = Math.floor(y2/c), yy = y2 % c, off = (kr % 2)*c/2, xx = (x + off) % c, ti = Math.floor((x + off)/c) % 4;
        if(st.roof === 'scallop'){   // ngói vảy cá: mép dưới bo tròn, mặt ngói sáng trên-trái
          const cx = xx - (c - 1)/2, edge = yy === c - 1 || (yy >= c - 3 && Math.abs(cx) > c/2 - 1.5) || (yy >= c - 2 && Math.abs(cx) > c/2 - 2.5);
          k = edge ? R[1] : yy === 0 ? (dith(x, y) < .6 ? R[3] : R[2]) : (xx === 0 && yy < c - 2) ? R[3] : xx === c - 1 ? R[1] : R[2];
        } else if(st.roof === 'shingle'){   // ván lợp gỗ chữ nhật so le, vài tấm đậm hơn
          const dark = hash(ti, kr % 2, 7) < .3;
          k = yy === c - 1 ? R[0] : xx === 0 ? R[1] : yy === 0 ? (dith(x, y) < .55 ? R[3] : R[2]) : xx === c - 1 ? R[1] : dark ? (dith(x, y) < .5 ? R[1] : R[2]) : R[2];
        } else {   // ngói âm dương: rãnh dọc (âm) tối, gờ úp (dương) sáng mép trái, ngấn ngang mỗi viên
          const lx = x % c; k = lx === 0 ? R[0] : lx === 1 ? R[3] : lx === 2 ? (dith(x, y) < .55 ? R[3] : R[2]) : lx === c - 1 ? R[1] : lx >= c - 3 ? (dith(x, y) < .5 ? R[1] : R[2]) : R[2];
          if(yy === c - 1 && lx > 0) k = lx < c - 2 ? R[1] : R[0];
        }
      }
      // mép đầu hồi: trái được nắng (sáng), phải khuất (tối)
      if(x < v && y > 0 && y < H - eave) k = x === 0 ? R[0] : R[3];
      if(x >= W - v && y > 0 && y < H - eave) k = x === W - 1 ? R[0] : R[1];
      if((x === 0 || x === W - 1) && y >= H - eave) k = 'e0';
    }
    P(x, y, k);
  }
  if(st.roof === 'flat'){ // hộp kỹ thuật nhỏ (ô thông gió) ở mảnh trái — chỉ nằm trong mảnh trái nên không lặp
    const bx = Math.round(T*.45), by = Math.round(T*.22), bw = Math.round(T*.5), bh = Math.round(T*.34);
    for(let y = 0; y < bh; y++) for(let x = 0; x < bw; x++){ const k = x === 0 || y === 0 || x === bw - 1 || y === bh - 1 ? R[0] : y < bh/2 ? (x < 2 ? 'n3' : R[3]) : R[2]; P(bx + x, by + y, k); }
    for(let x = 2; x < bw - 2; x += 2) P(bx + x, by + bh - 2, R[1]);
  }
}

// ---------- TƯỜNG: chất liệu lặp chu kỳ T theo chiều ngang ----------
function wallPix(st, x, y, T){
  const P = st.wp, b = T/8;
  if(st.wall === 'brick'){ const row = Math.floor(y/b), yy = y % b, off = (row % 2)*T/8, xx = (x + off) % (T/4);   // gạch: mạch vữa sáng, vài viên đậm
    if(yy === b - 1 || xx === 0) return P[3]; return yy === 0 && dith(x, y) < .6 ? P[2] : hash(Math.floor((x + off)/(T/4)) % 4, row % 8, 3) < .25 ? (dith(x, y) < .5 ? P[2] : P[1]) : P[1]; }
  if(st.wall === 'plank'){ const yy = y % b; return yy === b - 1 ? P[1] : yy === 0 ? (dith(x, y) < .6 ? P[3] : P[2]) : (x % (T/2) === T/4 && yy === Math.floor(b/2)) ? P[1] : P[2]; }   // ván gỗ ngang
  if(st.wall === 'stucco'){ const hv = hash(x % T, y % T, 11); return hv < .06 ? P[1] : hv > .95 ? P[3] : dith(x, y) < .1 ? P[1] : P[2]; }   // vữa
  // vữa kem + dầm gỗ ngang trên cùng (nhà cổ)
  const bm = Math.max(3, T/8); if(y < bm) return y === 0 ? 'e0' : y === 1 ? 'e3' : y === bm - 1 ? 'e0' : 'e1';
  const hv = hash(x % T, y % T, 13); return hv < .05 ? P[1] : dith(x, y) < .12 ? P[1] : P[2];
}
// một ô tường T × T; kind: 'L' 'R' 'plain' 'win' 'door'; v: biến thể rèm 0/1; lit: sáng đèn đêm
function drawCell(img, ox, oy, T, st, kind, v, lit, dark){
  const P = (x, y, k) => img.set(ox + x, oy + y, k), shadow = Math.max(2, Math.round(T/12)), cream = st.wall === 'cream';
  for(let y = 0; y < T; y++) for(let x = 0; x < T; x++){
    let k = wallPix(st, x, y, T);
    if(y < shadow && !cream) k = y === 0 ? st.wp[0] : (dith(x, y) < .55 ? st.wp[1] : k);   // bóng mái hắt xuống
    P(x, y, k);
  }
  const pil = Math.max(3, Math.round(T/8));
  if(kind === 'L') for(let y = 0; y < T; y++){   // góc nhà được nắng: cột sáng + viền ngoài
    P(0, y, st.wp[0]); for(let x = 1; x < pil; x++) P(x, y, cream ? (x === 1 ? 'e3' : 'e2') : (x === 1 ? st.wp[3] : (dith(x, y) < .5 ? st.wp[3] : st.wp[2]))); P(pil, y, cream ? 'e0' : st.wp[1]); }
  if(kind === 'R') for(let y = 0; y < T; y++){   // góc khuất: cột tối
    P(T - 1, y, st.wp[0]); for(let x = T - pil; x < T - 1; x++) P(x, y, cream ? 'e1' : (dith(x, y) < .6 ? st.wp[1] : st.wp[2])); P(T - pil - 1, y, cream ? 'e0' : st.wp[1]); }
  if(kind === 'win') drawWindow(img, ox, oy, T, st, v, lit, dark);
  if(kind === 'door') drawDoor(img, ox, oy, T, st, lit);
}
// cửa sổ: khung gỗ (sáng trên-trái), kính 2 cánh + song ngang, rèm 2 bên + diềm rèm, bậu đá
function drawWindow(img, ox, oy, T, st, v, lit, dark){
  const P = (x, y, k) => img.set(ox + x, oy + y, k);
  const ww = Math.round(T*.56), wh = Math.round(T*.6), x0 = Math.round((T - ww)/2), y0 = Math.round(T*.18), [cl, cd] = st.cur[v];
  for(let y = 0; y < wh; y++) for(let x = 0; x < ww; x++){
    let k;
    if(x === 0 || y === 0 || x === ww - 1 || y === wh - 1) k = 'e0';
    else if(x === 1 || y === 1) k = 'e3';
    else if(x === ww - 2 || y === wh - 2) k = 'e1';
    else {
      const gx = x - 2, gy = y - 2, gw = ww - 4, gh = wh - 4, mid = Math.floor(gw/2), cw = Math.max(2, Math.round(gw*.2)), val = Math.max(2, Math.round(gh*.18));
      if(lit){ const dx = (gx - gw/2)/(gw/2), dy = (gy - gh/2)/(gh/2), r = dx*dx + dy*dy; k = r < .35 ? (dith(x, y) < .7 ? 's3' : 'a2') : r < .9 ? 'a2' : (dith(x, y) < .5 ? 'a2' : 'a1'); }   // đèn vàng ấm, sáng giữa
      else if(dark){ k = gy < gh*.3 && dith(x, y) < .35 ? 'w0' : 'ink'; if(gx + gy === 3) k = 't0'; }   // đêm, đèn tắt: kính tối, ánh trăng mờ
      else { k = gy > gh*.65 ? (dith(x, y) < .5 ? 'w1' : 'w2') : 'w2'; const d = gx + gy; if((d >= 2 && d <= 3) || d === 6) k = 'w3'; if(gy === 0) k = 'w1'; }   // kính trời + vệt phản chiếu chéo
      if(gx === mid || (gx === mid - 1 && gw % 2 === 0) || gy === Math.floor(gh*.5)) k = lit ? 'e1' : 'e2';   // song cửa
      if(gx < cw || gx >= gw - cw){ const lx = gx < cw ? gx : gw - 1 - gx, fold = lx % 2 === 1; k = lit ? (fold ? 'a0' : 'a1') : dark ? (fold ? 'ink' : cd) : (fold ? cd : cl); }   // rèm 2 bên, nếp gấp
      if(gy < val) k = lit ? (gy === val - 1 ? 'a0' : 'a1') : dark ? (gy === val - 1 ? 'ink' : cd) : (gy === val - 1 || gx % 3 === 2 ? cd : cl);   // diềm rèm
    }
    P(x0 + x, y0 + y, k);
  }
  const sy = y0 + wh;   // bậu cửa đá (rộng hơn khung 1px mỗi bên) + bóng dưới bậu
  for(let x = -1; x <= ww; x++){ P(x0 + x, sy, x === -1 || x === ww ? 't0' : 't3'); P(x0 + x, sy + 1, x === -1 || x === ww ? 't0' : 't1'); }
  for(let x = 0; x < ww; x++) if(dith(x0 + x, sy + 2) < .5) P(x0 + x, sy + 2, st.wp[1]);
}
// cửa ra vào: khung, cánh ván dọc, ô kính nhỏ phía trên (sáng đèn ban đêm), núm cửa, bậc đá
function drawDoor(img, ox, oy, T, st, lit){
  const P = (x, y, k) => img.set(ox + x, oy + y, k), D = st.door;
  const dw = Math.round(T*.5), dh = Math.round(T*.78), x0 = Math.round((T - dw)/2), y0 = T - dh;
  for(let y = 0; y < dh; y++) for(let x = 0; x < dw; x++){
    let k;
    if(x === 0 || y === 0 || x === dw - 1) k = st.wp[0];
    else if(x === 1 || y === 1) k = 'e3';
    else if(x === dw - 2) k = 'e1';
    else { const gx = x - 2, gy = y - 2, tw = dw - 4, tr = Math.max(3, Math.round(dh*.22));
      if(gy < tr){ k = gy === tr - 1 ? 'e1' : lit ? (dith(x, y) < .7 ? 'a2' : 's3') : (gx + gy === 2 ? 'w3' : 'w2'); if(gx === Math.floor(tw/2)) k = 'e1'; }
      else { const lx = gx % 4; k = lx === 0 ? D[1] : lx === 1 ? (dith(x, y) < .5 ? D[3] : D[2]) : D[2]; if(gy === tr) k = D[0]; } }
    P(x0 + x, y0 + y, k);
  }
  // đèn tường cạnh cửa (concept B5/B6): giá mực, chao 3×4; ban đêm sáng vàng
  const lx = x0 - 5, ly = y0 + 2; P(lx + 1, ly - 1, 'ink'); for(let j = 0; j < 4; j++) for(let i = 0; i < 3; i++) P(lx + i, ly + j, i === 1 && j > 0 && j < 3 ? (lit ? 's3' : 'e3') : (j === 0 || j === 3 ? 'ink' : (lit ? 'a2' : 'e2'))); P(lx + 3, ly + 1, 'ink'); P(lx + 4, ly + 1, 'ink');
  const ky = y0 + Math.round(dh*.6); P(x0 + dw - 4, ky, 'a2'); P(x0 + dw - 4, ky + 1, 'a0');
  for(let x = -2; x < dw + 2; x++){ P(x0 + x, T - 2, x === -2 || x === dw + 1 ? 't0' : 't3'); P(x0 + x, T - 1, 't0'); }   // bậc đá
}
// chân tường đá (dưới hàng tường thấp nhất, trừ ô cửa)
function drawPlinth(img, ox, oy, T){
  const h = T/8;
  for(let y = 0; y < h; y++) for(let x = 0; x < T; x++){ let k = y === 0 ? 't3' : y === h - 1 ? 't0' : (dith(x, y) < .35 ? 't1' : 't2'); if(y > 0 && y < h - 1 && x % (T/4) === 0) k = 't0'; img.set(ox + x, oy + y, k); }
}
// ống khói gạch có nắp đá (khói là việc của lớp hiệu ứng, không vẽ ở đây)
function drawChimney(img, ox, oy, T){
  const w = T/2, h = T;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
    let k;
    if(y < 4) k = y === 0 || x === 0 || x === w - 1 || y === 3 ? 't0' : y === 1 ? 't3' : 't2';
    else { const row = Math.floor((y - 4)/3), yy = (y - 4) % 3, off = (row % 2)*3, xx = (x + off) % 6; k = yy === 2 || xx === 0 ? 's1' : xx === 1 ? 'a1' : 'a0'; if(x === 0 || x === w - 1 || y === h - 1) k = 'e0'; else if(x === w - 2) k = 'a0'; else if(x === 1 && yy !== 2) k = 'a1'; }
    img.set(ox + x, oy + y, k);
  }
}

// ---------- ghép atlas: mỗi cỡ T, mỗi kiểu 1 hàng cao 2T ----------
const SIZES = [32, 24], CELLS = ['L', 'R', 'door', 'doorN', 'winA', 'winB', 'winAN', 'winBN', 'plain', 'winAD', 'winBD'];
const AW = 15*32, AH = SIZES.reduce((s, T) => s + 2*T*STY_KEYS.length, 0);
const out = new Img(AW, AH), map = {sizes:SIZES, cells:CELLS, sty:{}, alt:{}, set:{}};
let oy = 0;
for(const T of SIZES){ map.set[T] = {};
  for(const key of STY_KEYS){ const st = STY[key]; (st.alt ? map.alt : map.sty)[st.sty] = key;
    drawRoof(out, 0, oy, T, st);
    CELLS.forEach((c, i) => { const kind = c === 'L' || c === 'R' || c === 'plain' ? c : c.startsWith('door') ? 'door' : 'win';
      drawCell(out, 4*T + i*T, oy, T, st, kind, c.startsWith('winB') ? 1 : 0, c.endsWith('N'), c.endsWith('D')); });
    drawPlinth(out, 4*T, oy + T, T); drawChimney(out, 5*T, oy + T, T);
    map.set[T][key] = {roof:[0, oy, 4*T, 2*T], cell:[4*T, oy], plinth:[4*T, oy + T, T, T/8], chim:[5*T, oy + T, T/2, T]};
    oy += 2*T; } }

// ---------- tự kiểm: mọi điểm ảnh có màu đều thuộc 32 màu ----------
const PSET = new Set(PAL_LIST.map(h => h.toLowerCase()));
function check(img, name){ let bad = 0; for(let i = 0; i < img.w*img.h; i++){ const o = i*4; if(!img.d[o + 3]) continue; if(img.d[o + 3] !== 255){ bad++; continue; }
  const hx = '#' + [img.d[o], img.d[o + 1], img.d[o + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); if(!PSET.has(hx)) bad++; }
  if(bad) throw new Error(name + ': ' + bad + ' điểm ảnh ngoài 32 màu'); console.log(name + ': 32 màu OK'); }
check(out, 'atlas.png');

// ---------- ghép nhà đúng như hàm trong game (để xem trước) ----------
function house(dst, key, x, y, wT, rT, wlT, doors, T, night){
  const S = map.set[T][key], R = S.roof, nMid = Math.max(0, Math.round((rT*T - 1.5*T)/(T/2))), mCols = Math.max(0, wT - 3), Wpx = wT*T;
  const rows = [[0, .75*T]]; for(let i = 0; i < nMid; i++) rows.push([.75*T, .5*T]); rows.push([1.25*T, .75*T]);
  let yy = y;
  rows.forEach(([sy, sh]) => { dst.copy(out, R[0], R[1] + sy, 1.5*T, sh, x, yy); for(let i = 0; i < mCols; i++) dst.copy(out, R[0] + 1.5*T, R[1] + sy, T, sh, x + 1.5*T + i*T, yy); dst.copy(out, R[0] + 2.5*T, R[1] + sy, 1.5*T, sh, x + Wpx - 1.5*T, yy); yy += sh; });
  const cell = (c, dx, dy) => dst.copy(out, S.cell[0] + CELLS.indexOf(c)*T, S.cell[1], T, T, dx, dy);
  for(let r = 0; r < wlT; r++){ const low = r === wlT - 1;
    cell('L', x, yy); for(let i = 1; i < wT - 1; i++){ const d = low && doors.includes(i), lit = night && hash(i, r, wT) < .75;
      cell(d ? (night ? 'doorN' : 'door') : ((i + r) % 2 ? 'winB' : 'winA') + (lit ? 'N' : night ? 'D' : ''), x + i*T, yy); }
    cell('R', x + Wpx - T, yy);
    if(low) for(let i = 0; i < wT; i++) if(!doors.includes(i)) dst.copy(out, S.plinth[0], S.plinth[1], T, T/8, x + i*T, yy + T - T/8);
    yy += T; }
}
const PV = new Img(1400, 470), bg = RGB('g2'); for(let i = 0; i < PV.w*PV.h; i++){ PV.d.set(bg, i*4); PV.d[i*4 + 3] = 255; }
for(let y = 0; y < PV.h; y++) for(let x = 0; x < PV.w; x++) if(dith(x, y) < .12) PV.set(x, y, 'g3');
const lane = y0 => { for(let y = y0; y < y0 + 26; y++) for(let x = 0; x < PV.w; x++) PV.set(x, y, y === y0 || y === y0 + 25 ? 't0' : dith(x, y) < .3 ? 't2' : 't3'); };
// hàng 1: ban ngày T = 32 · hàng 2: cửa sổ sáng đèn (trong game trời tối phủ lên) · hàng 3: T = 24, xen kẽ ngày/đêm
let px = 10; STY_KEYS.forEach((k, i) => { const S = map.set[32][k]; if(i === 0) PV.copy(out, S.chim[0], S.chim[1], 16, 32, px + 104, 10); house(PV, k, px, 20, 5, 2, 1, [2], 32, false); px += 172; });
lane(116);
px = 10; STY_KEYS.forEach(k => { house(PV, k, px, 160, 5, 2, 2, [2], 32, true); px += 172; });
lane(288);
px = 10; STY_KEYS.forEach((k, i) => { house(PV, k, px, 360, 4, 2, 1, [1], 24, i % 2 === 1); px += 110; });
house(PV, 'phang', 900, 312, 3, 2, 3, [1], 24, false);
house(PV, 'do2', 1000, 360, 3, 2, 1, [1], 24, true);
house(PV, 'go2', 1090, 360, 4, 2, 1, [1, 2], 24, false);
house(PV, 'ngoi2', 1200, 336, 6, 3, 1, [2, 3], 24, true);
check(PV, 'preview.png');

fs.mkdirSync(OUT, {recursive:true});
fs.writeFileSync(path.join(OUT, 'atlas.png'), png(out));
fs.writeFileSync(path.join(OUT, 'atlas.json'), JSON.stringify(map));
fs.writeFileSync(path.join(OUT, 'preview.png'), png(PV));
console.log('atlas', AW + '×' + AH, '→', path.relative(ROOT, OUT));
if(fs.existsSync(JS)){ const s = fs.readFileSync(JS, 'utf8'), a = '/*ATLAS*/', i = s.indexOf(a), j = s.indexOf(a, i + 1);
  if(i >= 0 && j > i){ fs.writeFileSync(JS, s.slice(0, i + a.length) + JSON.stringify(map) + s.slice(j)); console.log('đã ghi bảng toạ độ vào', path.relative(ROOT, JS)); } }
