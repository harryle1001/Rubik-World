// v83 · Dựng atlas sprite từng khu từ bảng vật Flow + vat.json (hộp từng vật do phiên làm ảnh ghi).
// Dùng: node tools/art/v83-atlas.js [thư mục ket-qua chứa các việc v83] [mã khu,...]
//  · mỗi bảng: cỡ ô lấy mẫu P = chiều cao hình học sinh mẫu ("nguoi-mau") / 29 → vật ra đúng tỉ lệ với nhân vật trong game
//    (nhân vật chính v81p cao ~29 điểm ảnh); bảng không có nguoi-mau → P = W/240
//  · xoá nền + bóng (v83-cut.clearBg), trong hộp giữ các cụm điểm ≥ 5% cụm lớn nhất
//  · thẻ cảnh: <khu>/canh.png → assets/art-v83/canh/<khu>.jpg + atlas._canh
//  · ra assets/art-v83/<khu>.png + assets/art-v83/atlas.json { khu: { w, h, spr: { tên: [x, y, w, h] } } }
'use strict';
const fs = require('fs'), path = require('path');
const { readRGB, writeRGBA, snap, clearBg } = require('./v83-cut.js');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'assets', 'art-v83');
const SRC = process.argv[2] || 'E:/CLAUDE CODE/antigravity-viec/ket-qua', ONLY = (process.argv[3] || '').split(',').filter(Boolean);
const CHAR_H = 29;   // chiều cao nhân vật chính (điểm ảnh) — v81p
const PHI = 1.61803;

function parts(s, x0, y0, x1, y1){
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(s.w - 1, x1); y1 = Math.min(s.h - 1, y1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1; if(w < 2 || h < 2) return null;
  const lab = new Int32Array(w*h), comps = [];
  for(let i0 = 0; i0 < lab.length; i0++){
    const X0 = i0 % w, Y0 = (i0 - X0)/w; if(lab[i0] || !s.px[(y0 + Y0)*s.w + x0 + X0]) continue;
    const id = comps.length + 1, st = [i0]; lab[i0] = id; let n = 0;
    while(st.length){ const i = st.pop(), x = i % w, y = (i - x)/w; n++;
      for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){ const X = x + dx, Y = y + dy; if(X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y*w + X; if(!lab[j] && s.px[(y0 + Y)*s.w + x0 + X]){ lab[j] = id; st.push(j); } } }
    comps.push(n);
  }
  if(!comps.length) return null;
  const big = Math.max(...comps), keep = new Set(comps.map((n, i) => n >= big*.05 ? i + 1 : 0).filter(Boolean));
  let a = 1e9, b = 1e9, c = -1, d = -1;
  for(let i = 0; i < lab.length; i++) if(keep.has(lab[i])){ const x = i % w, y = (i - x)/w; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  const W = c - a + 1, H = d - b + 1, px = new Array(W*H).fill(null);
  for(let y = b; y <= d; y++) for(let x = a; x <= c; x++) if(keep.has(lab[y*w + x])) px[(y - b)*W + x - a] = s.px[(y0 + y)*s.w + x0 + x];
  return { w: W, h: H, px };
}

function zone(dir, code){
  const vat = JSON.parse(fs.readFileSync(path.join(dir, 'vat.json'), 'utf8')).vat, items = [];
  for(const sheet of Object.keys(vat)){
    const file = path.join(dir, sheet); if(!fs.existsSync(file)) continue;
    const img = readRGB(file), man = vat[sheet].find(v => v.ten === 'nguoi-mau' && Array.isArray(v.hop));
    const P = man ? Math.max(2.5, (man.hop[3] - man.hop[1])/CHAR_H) : img.W/240;
    const s = clearBg(snap(img, P, 0, 0), 22), seen = {};
    for(const v of vat[sheet]){
      if(v.ten === 'nguoi-mau' || !Array.isArray(v.hop)) continue;
      const p = parts(s, Math.floor(v.hop[0]/P), Math.floor(v.hop[1]/P), Math.ceil(v.hop[2]/P), Math.ceil(v.hop[3]/P)); if(!p) continue;
      let nm = v.ten; seen[nm] = (seen[nm] || 0) + 1; if(seen[nm] > 1 || items.some(it => it.nm === nm)) nm += '_' + (items.filter(it => it.nm.replace(/_\d+$/, '') === v.ten).length + 1);
      items.push({ nm, big: sheet.startsWith('vat-lon'), ...p });
    }
  }
  if(!items.length) return null;
  const maxW = Math.max(512, ...items.map(it => it.w)); let x = 0, y = 0, rowH = 0, W = 0; const spr = {};
  for(const it of items){ if(x + it.w > maxW){ x = 0; y += rowH + 1; rowH = 0; } it.x = x; it.y = y; spr[it.nm] = [x, y, it.w, it.h]; x += it.w + 1; rowH = Math.max(rowH, it.h); W = Math.max(W, x - 1); }
  const H = y + rowH, buf = Buffer.alloc(W*H*4);
  for(const it of items) for(let j = 0; j < it.h; j++) for(let i = 0; i < it.w; i++){ const p = it.px[j*it.w + i]; if(!p) continue; const k = ((it.y + j)*W + it.x + i)*4; buf[k] = p[0]; buf[k + 1] = p[1]; buf[k + 2] = p[2]; buf[k + 3] = 255; }
  writeRGBA(path.join(OUT, code + '.png'), W, H, buf);
  return { w: W, h: H, spr };
}

fs.mkdirSync(OUT, { recursive: true });
const atlasFile = path.join(OUT, 'atlas.json'), atlas = fs.existsSync(atlasFile) ? JSON.parse(fs.readFileSync(atlasFile, 'utf8')) : {};
for(const job of fs.readdirSync(SRC).filter(d => /v8[3-9]/.test(d))){
  for(const code of fs.readdirSync(path.join(SRC, job))){
    const dir = path.join(SRC, job, code); if(!fs.existsSync(path.join(dir, 'vat.json')) || (ONLY.length && !ONLY.includes(code))) continue;
    try { const z = zone(dir, code); if(z){ atlas[code] = z; console.log(`${code}: ${Object.keys(z.spr).length} vật, ${z.w}×${z.h}`); } } catch(e){ console.log(`${code}: LỖI ${e.message}`); }
  }
}
// thẻ cảnh: <khu>/canh.png → assets/art-v83/canh/<khu>.jpg (rộng 610 = 377·φ), ghi danh sách vào atlas._canh
const CANH = path.join(OUT, 'canh'); fs.mkdirSync(CANH, { recursive: true }); atlas._canh = atlas._canh || {};
for(const job of fs.readdirSync(SRC).filter(d => /v8[3-9]/.test(d))){
  for(const code of fs.readdirSync(path.join(SRC, job))){
    const src = path.join(SRC, job, code, 'canh.png'); if(!fs.existsSync(src) || (ONLY.length && !ONLY.includes(code))) continue;
    try { require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', 'scale=610:-2:flags=lanczos', '-q:v', '4', path.join(CANH, code + '.jpg')]); atlas._canh[code] = 1; } catch(e){ console.log(code + ': LỖI thẻ cảnh ' + e.message); }
  }
}
fs.writeFileSync(atlasFile, JSON.stringify(atlas));
void PHI;
