// ================= v81a · MỘT NÉT VẼ (vòng 2): đồ vật CC0 còn sót + nhà phố → sprite atlas v80 =================
// Thay đúng các chỗ còn dùng ảnh CC0 Ninja Adventure / tranh cũ (duyệt mỹ thuật REVIEW-r3):
//  · v64sT 'N' hàng 10 (bụi vàng-ô liu) / hàng 12 (bụi tuyết) → bụi atlas · 'E' 0,7 (chậu cam) → chậu gỗ atlas
//  · v64sTreeSpr (cây, thông, cây cổ thụ) · v64sLampSpr · v64sBenchSpr → cây/đèn/ghế atlas
//  · v65dPlotSpr (8 nhà phố người chơi) → nhà tự vẽ 98×104 phóng ×2 (4 màu mái + cửa hàng có mái hiên)
// Ảnh nằm trong assets/art-v80/atlas.png (tools/art/v80-gen.js). Atlas chưa tải → giữ ảnh cũ.
const V81A = {cv:new Map()};
const V81A_ROOFS = ['red', 'blue', 'green', 'orange', 'purple'];
function v81aOk(){ return typeof V80A === 'object' && V80A.ok && V80A.img; }
// vẽ sprite atlas `name` vào g, khung (x, y, w, h), căn giữa ngang + đáy, phóng s lần (nguyên)
function v81aFit(g, name, x, y, w, h, s){
  const r = V80A_MAP.spr[name]; if(!r) return false; s = s || 1; const dw = r[2]*s, dh = r[3]*s;
  const ys = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  g.drawImage(V80A.img, r[0], r[1], r[2], r[3], Math.round(x + (w - dw)/2), Math.round(y + h - dh), dw, dh); g.imageSmoothingEnabled = ys; return true;
}
// canvas đệm theo khoá (khoá có mùa → đổi mùa tự dựng ảnh mới; tối đa 80 ảnh)
function v81aCv(key, w, h, draw){
  let c = V81A.cv.get(key); if(c) return c; c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; try { draw(g); } catch(e){ console.warn('v81a', e); }
  if(V81A.cv.size > 80) V81A.cv.clear(); V81A.cv.set(key, c); return c;
}
function v81aInit(){
  if(typeof V80A !== 'object' || /[?&]nov80a/.test(location.search)) return;
  if(typeof v64sT === 'function'){ const t0 = v64sT; v64sT = function(g, k, c, r, x, y, w, h, s){
    if(v81aOk()){ w = w || 1; h = h || 1; s = s || 2; const W = w*16*s, H = h*16*s;
      if(k === 'N' && r === 10 && c <= 1 && w === 1 && h === 1 && v81aFit(g, 'bush_' + season, x, y, W, H, 1)) return;
      if(k === 'N' && r === 12 && (c === 1 || c === 5) && w === 1 && h === 1 && v81aFit(g, 'bush_dong', x, y, W, H, 1)) return;
      if(k === 'E' && c === 0 && r === 7 && h === 2 && v81aFit(g, 'planter_' + season, x, y, W, H, 1)) return; }
    return t0.apply(this, arguments); }; }
  if(typeof v64sTreeSpr === 'function'){ const s0 = v64sTreeSpr; v64sTreeSpr = function(kind, v){ if(!v81aOk()) return s0.apply(this, arguments); const se = season;
    if(kind === 'old') return v81aCv('old' + se, 144, 144, g => v81aFit(g, 'tree_' + se + '_1', 0, 0, 144, 140, 2));
    if(kind === 'pine') return v81aCv('pine' + se, 72, 100, g => v81aFit(g, 'pine_' + se, 0, 0, 66, 99, 1));
    return v81aCv('tree' + se + ((v || 0) % 2), 64, 64, g => v81aFit(g, 'tree_' + se + '_' + ((v || 0) % 2), 0, 0, 64, 63, 1)); }; }
  if(typeof v64sLampSpr === 'function'){ const l0 = v64sLampSpr; v64sLampSpr = function(){ if(!v81aOk()) return l0.apply(this, arguments); return v81aCv('lamp', 24, 62, g => v81aFit(g, 'lamp', 0, 0, 24, 62, 1)); }; }
  if(typeof v64sBenchSpr === 'function'){ const b0 = v64sBenchSpr; v64sBenchSpr = function(){ if(!v81aOk()) return b0.apply(this, arguments); return v81aCv('bench', 72, 34, g => v81aFit(g, 'bench', 0, 0, 72, 32, 1)); }; }
  if(typeof v65dPlotSpr === 'function'){ const p0 = v65dPlotSpr; v65dPlotSpr = function(i, s){ if(!v81aOk()) return p0.apply(this, arguments);
    const shop = s && (s.kind === 'shop' || s.kind === 'pshop'), stv = typeof v48mPlotStyle === 'function' ? ['', '_1', '_2'][Math.abs(String(v48mPlotStyle(i)).split('').reduce((a, c) => a + c.charCodeAt(0), i)) % 3] : '';
    const nm = shop ? (i % 2 ? 'shop_blue' : 'shop_red') : 'house_' + V81A_ROOFS[i % V81A_ROOFS.length] + stv;
    const col = (s && s.col) || '#ffd23f', own = !!(s && s.own), se = season, nite = typeof lightLevel === 'function' && lightLevel() > .3;
    return v81aCv(['plot', nm, own ? 1 : 0, col, se, nite ? 1 : 0].join('|'), 195, 208, g => {
      g.fillStyle = 'rgba(31,36,51,.22)'; g.fillRect(28, 200, 160, 8); g.fillRect(180, 112, 10, 90);   // bóng đổ dưới-phải (nắng trên-trái)
      v81aFit(g, nm, -1, 0, 196, 208, 2);
      const P = c => typeof v80aPalColor === 'function' ? v80aPalColor(c) : c;
      // mái hiên cửa hàng theo màu người chơi chọn
      if(shop){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = P(col); for(let k = 0; k < 14; k += 2) g.fillRect(15 + k*12, 110, 12, 16); g.globalCompositeOperation = 'source-over'; }
      // mùa đông: tuyết phủ mái (chỉ trên phần đã vẽ)
      if(se === 'dong'){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 18, 196, 12); g.fillStyle = '#e4ecf4'; g.fillRect(0, 30, 196, 6); g.globalCompositeOperation = 'source-over'; }
      // ban đêm: cửa sổ sáng vàng ấm (chỉ tô lên kính màu xanh của sprite)
      if(nite){ const im = g.getImageData(0, 110, 195, 98), d = im.data; for(let o = 0; o < d.length; o += 4){ if(d[o + 3] && d[o] === 0x4a && d[o + 1] === 0xa3 && d[o + 2] === 0xe0){ d[o] = 0xf4; d[o + 1] = 0xc0; d[o + 2] = 0x4e; } else if(d[o + 3] && d[o] === 0x8f && d[o + 1] === 0xd3 && d[o + 2] === 0xf4){ d[o] = 0xfb; d[o + 1] = 0xf1; d[o + 2] = 0xd3; } } g.putImageData(im, 0, 110); }   // chỉ phần tường (dưới mái, y ≥ 110) — mái xanh dương cùng màu kính nên không đụng
      // nhà của chính mình: cờ ★ màu người chơi trên mái
      if(own){ g.fillStyle = '#1f2433'; g.fillRect(29, 2, 4, 44); g.fillRect(33, 2, 30, 22); g.fillStyle = P(col); g.fillRect(33, 4, 28, 18); g.fillStyle = '#fbf1d3'; g.font = '700 16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 47, 14); }
    }); }; }
}
