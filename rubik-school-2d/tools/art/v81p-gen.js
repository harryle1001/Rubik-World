// v81p · NHÂN VẬT CHÍNH TỪ ẢNH FLOW → atlas 24×40 cho người chơi (áo trắng mặc định + vest tủ đồ).
// Dùng: node tools/art/v81p-gen.js → assets/art-v81c/player.png + player.json + player-preview.png
// Nguồn: tools/art/flow-nv/ (S1 áo trắng, S1b vest, S2 biểu cảm — Flow, Nano Banana; ảnh gốc ở antigravity-viec/ket-qua/20261206-120955-…).
// Ảnh Flow là pixel art phóng ~5,73 lần → lấy mẫu đúng lưới (tools/art/flow-cat.js), bỏ nền/bóng/viền lem, chân ở hàng 38.
// Vest: tóc nâu → tóc đen (người dùng chốt 06/12). Biểu cảm mặt trước (áo trắng) lấy từ S2; vest chưa có ảnh biểu cảm.
// Hướng phải = lật hướng trái (cả 2 hàng ngang của sheet Flow đều quay trái).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), C = require('./flow-cat.js');
const ROOT = path.resolve(__dirname, '../..'), SRC = path.join(__dirname, 'flow-nv'), OUT = path.join(ROOT, 'assets/art-v81c');
const CW = 24, CH = 40;
const load = (f, o, r, c) => { const s = C.clearBg(C.snap(C.readRGB(path.join(SRC, f)), ...o)); return C.figures(s, r, c).map(q => C.cell(s, q).px); };
// S1 áo trắng + S2 biểu cảm: làm lại trong Flow từ chính sheet vest (cùng mặt, cùng nét) — 06/12 14h40
const S1 = load('S1-ao-trang.png', [5.73, 5.25, 2], 4, 5), S1b = load('S1b-vest.png', [5.73, 5.25, 2], 4, 5), S2 = load('S2-bieu-cam.png', [5.73, 5.25, 2], 4, 5);

// tóc nâu → đen theo độ sáng (dải tóc đen của S1)
const HAIR = (() => { const c = new Map(); for(const k of [0, 5, 10]) S1[k].forEach((p, i) => { const y = Math.floor(i/CW); if(p && y < 22 && C.L(...p) < 80) c.set(p.join(), p); }); return [...c.values()].sort((a, b) => C.L(...a) - C.L(...b)); })();
const brown = ([r, g, b]) => r > g + 12 && r > b + 6 && C.L(r, g, b) < 112 && !(r > 140 && g < 70);   // nâu đỏ tối của tóc (không phải da, cà vạt)
function blackHair(px){ return px.map((p, i) => { const y = Math.floor(i/CW); if(!p || y > 22 || !brown(p)) return p;
  const l = C.L(...p), k = Math.min(HAIR.length - 1, Math.max(0, Math.round((l - 25)/80*(HAIR.length - 1)))); return HAIR[k]; }); }
const V = S1b.map(blackHair);

// bảng khung: tên → px
const CELLS = [], MAP = {};
const add = (name, px) => { MAP[name] = CELLS.length; CELLS.push(px); };
const flip = px => px.map((_, i) => { const x = i % CW, y = Math.floor(i/CW); return px[y*CW + (CW - 1 - x)]; });
const center = px => { let sx = 0, n = 0; for(let y = 10; y < 20; y++) for(let x = 0; x < CW; x++) if(px[y*CW + x]){ sx += x; n++; }
  const dx = n ? Math.round(12 - sx/n) : 0; if(!dx) return px;
  return px.map((_, i) => { const x = i % CW - dx, y = Math.floor(i/CW); return x >= 0 && x < CW ? px[y*CW + x] : null; }); };
const faceLeft = px => { let ls = 0, rs = 0; for(let y = 15; y <= 23; y++) for(let x = 0; x < CW; x++){ const p = px[y*CW + x]; if(p && p[0] > 160 && p[1] > 100 && p[2] < 180){ if(x < 12) ls++; else rs++; } } return ls >= rs; };
const DIRROW = { d: 0, u: 1, l: 2 };
for(const [o, src] of [['trang', S1], ['vest', V]]){
  for(const d of ['d', 'u', 'l', 'r']){ const row = DIRROW[d === 'r' ? 'l' : d];
    for(let f = 0; f < 5; f++){ let px = src[row*5 + f]; if((d === 'l' || d === 'r') && !faceLeft(px)) px = center(flip(px)); add(`${o}.${d}.${f}`, d === 'r' ? center(flip(px)) : px); } }
}
// biểu cảm mặt trước (đứng): n h s z b; nhảy
// hàng 1 của S2: thường · cười · ngạc nhiên · buồn ngủ · nhảy. Ghép đầu biểu cảm (y < 24 gồm cả miệng/cằm) lên thân đứng S2[0] để đứng yên không co chân.
const HEAD = 24;   // hàng < 24 = đầu (chân ở hàng 38, cao ~29, cổ bắt đầu từ hàng 24)
const headOn = (body, face) => body.map((p, i) => Math.floor(i/CW) < HEAD ? face[i] : p);
const sleepy = headOn(S2[0], S2[3]);
for(const [e, px] of [['n', S2[0]], ['h', headOn(S2[0], S2[1])], ['s', headOn(S2[0], S2[2])], ['z', sleepy], ['b', sleepy]]) add(`trang.d.e${e}`, px);   // vest: chưa có ảnh biểu cảm → dùng khung đứng
const up = (px, n) => px.map((_, i) => { const y = Math.floor(i/CW) + n; return y < CH ? px[y*CW + i % CW] : null; });
add('trang.d.jump', up(S2[4], 3)); add('vest.d.jump', up(V[0], 3));

// ---------- PNG ----------
const CRC = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(w, h, d){ const raw = Buffer.alloc((w*4 + 1)*h); for(let y = 0; y < h; y++){ raw[y*(w*4 + 1)] = 0; Buffer.from(d.buffer, y*w*4, w*4).copy(raw, y*(w*4 + 1) + 1); }
  const ch = (t, x) => { const l = Buffer.alloc(4); l.writeUInt32BE(x.length); const td = Buffer.concat([Buffer.from(t), x]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw, { level: 9 })), ch('IEND', Buffer.alloc(0))]); }
const COLS = 10, ROWS = Math.ceil(CELLS.length/COLS), AW = COLS*CW, AH = ROWS*CH, A = new Uint8Array(AW*AH*4);
CELLS.forEach((px, i) => { const cx = (i % COLS)*CW, cy = Math.floor(i/COLS)*CH; px.forEach((p, j) => { if(!p) return; const o = ((cy + Math.floor(j/CW))*AW + cx + j % CW)*4; A[o] = p[0]; A[o + 1] = p[1]; A[o + 2] = p[2]; A[o + 3] = 255; }); });
fs.writeFileSync(path.join(OUT, 'player.png'), png(AW, AH, A));
fs.writeFileSync(path.join(OUT, 'player.json'), JSON.stringify({ CW, CH, COLS, cells: MAP }));
{ const JS = path.join(ROOT, 'js/ext/v81c-char.js'), src = fs.readFileSync(JS, 'utf8'), a = src.indexOf('/*V81P-MAP*/'), b = src.indexOf('/*END*/', a);
  if(a < 0 || b < 0) throw new Error('không thấy /*V81P-MAP*/…/*END*/ trong v81c-char.js');
  fs.writeFileSync(JS, src.slice(0, a) + '/*V81P-MAP*/' + JSON.stringify({ CW, CH, COLS, cells: MAP }) + src.slice(b)); }
// preview ×4 trên nền kem
const SC = 4, PW = AW*SC, PH = AH*SC, PV = new Uint8Array(PW*PH*4);
for(let y = 0; y < PH; y++) for(let x = 0; x < PW; x++){ const o = (y*PW + x)*4, s = ((Math.floor(y/SC)*AW) + Math.floor(x/SC))*4, chk = ((x >> 5) + (y >> 5)) & 1;
  if(A[s + 3]){ PV[o] = A[s]; PV[o + 1] = A[s + 1]; PV[o + 2] = A[s + 2]; } else { PV[o] = chk ? 242 : 251; PV[o + 1] = chk ? 223 : 241; PV[o + 2] = chk ? 172 : 211; } PV[o + 3] = 255; }
fs.writeFileSync(path.join(OUT, 'player-preview.png'), png(PW, PH, PV));
console.log(`OK ${CELLS.length} khung · atlas ${AW}×${AH}`);
