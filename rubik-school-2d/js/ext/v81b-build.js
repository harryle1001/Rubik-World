// ================= v81b · TOÀ NHÀ CÙNG MỘT NÉT v80: mái ngói/lớp, tường có chất liệu, cửa sổ khung + rèm, đèn cửa sổ ban đêm =================
// Trước v81b mọi nhà trên đảo (trường, phố nhà, Đà Lạt, khu nhà học sinh, phố mua sắm, nông trại, chùa…) ghép từ tileset Ninja Adventure
// (ảnh CC0, tỷ lệ ×2, màu riêng) qua 2 hàm v64sHouse / v65dHouse → khác nét với nền + cây v80 (32 màu, 1px, nắng trên-trái).
// Cách làm (docs/v81b-toa-nha.md): ảnh assets/art-v81b/atlas.png tự sinh bằng tools/art/v81b-gen.js (32 màu, hạt giống cố định).
//  1. Thay 2 hàm ghép nhà bằng bản đọc atlas v81b, GIỮ NGUYÊN khuôn (chiều rộng ô, số hàng mái, hàng tường, vị trí cửa) → mọi khu
//     đổi nét một lần mà không xê dịch bố cục. sty cũ → kiểu kiến trúc: 0 ngói vảy cá + gạch · 4 mái bằng + vữa · 8 ván gỗ · 12 ngói âm dương + vữa kem.
//  2. Nhà "nguyên khối" của tileset (shop, market, round, wood, cabin, tall), ống khói, bảng tên → vẽ lại cùng nét.
//  3. Ban đêm (theo giờ trong game) ô cửa sổ / ô kính trên cửa đổi sang bản sáng đèn (~3/4 số cửa). Quầng sáng toàn cảnh: việc của v81l.
//  4. Sprite toà nhà đã cache (v64s/v65b/v65c/v65d) được đưa về 32 màu một lần khi tạo (tint mái, tuyết, mái hiên, chữ…).
// Chi phí mỗi khung: ~0 (chỉ đổi lúc tạo sprite). Đổi ngày ↔ đêm: xoá cache toà nhà một lần, dựng lại dần khi hiện trên màn hình.
// Atlas không tải được → giữ cách vẽ cũ. Tắt thử: ?nov81b · thống kê: window.__v81b (localhost).
const V81B_MAP = /*ATLAS*/{"sizes":[32,24],"cells":["L","R","door","doorN","winA","winB","winAN","winBN","plain","winAD","winBD"],"sty":{"0":"ngoi","4":"phang","8":"go","12":"do"},"alt":{"0":"ngoi2","4":"phang2","8":"go2","12":"do2"},"set":{"24":{"ngoi":{"roof":[0,512,96,48],"cell":[96,512],"plinth":[96,536,24,3],"chim":[120,536,12,24]},"phang":{"roof":[0,560,96,48],"cell":[96,560],"plinth":[96,584,24,3],"chim":[120,584,12,24]},"go":{"roof":[0,608,96,48],"cell":[96,608],"plinth":[96,632,24,3],"chim":[120,632,12,24]},"do":{"roof":[0,656,96,48],"cell":[96,656],"plinth":[96,680,24,3],"chim":[120,680,12,24]},"ngoi2":{"roof":[0,704,96,48],"cell":[96,704],"plinth":[96,728,24,3],"chim":[120,728,12,24]},"phang2":{"roof":[0,752,96,48],"cell":[96,752],"plinth":[96,776,24,3],"chim":[120,776,12,24]},"go2":{"roof":[0,800,96,48],"cell":[96,800],"plinth":[96,824,24,3],"chim":[120,824,12,24]},"do2":{"roof":[0,848,96,48],"cell":[96,848],"plinth":[96,872,24,3],"chim":[120,872,12,24]}},"32":{"ngoi":{"roof":[0,0,128,64],"cell":[128,0],"plinth":[128,32,32,4],"chim":[160,32,16,32]},"phang":{"roof":[0,64,128,64],"cell":[128,64],"plinth":[128,96,32,4],"chim":[160,96,16,32]},"go":{"roof":[0,128,128,64],"cell":[128,128],"plinth":[128,160,32,4],"chim":[160,160,16,32]},"do":{"roof":[0,192,128,64],"cell":[128,192],"plinth":[128,224,32,4],"chim":[160,224,16,32]},"ngoi2":{"roof":[0,256,128,64],"cell":[128,256],"plinth":[128,288,32,4],"chim":[160,288,16,32]},"phang2":{"roof":[0,320,128,64],"cell":[128,320],"plinth":[128,352,32,4],"chim":[160,352,16,32]},"go2":{"roof":[0,384,128,64],"cell":[128,384],"plinth":[128,416,32,4],"chim":[160,416,16,32]},"do2":{"roof":[0,448,128,64],"cell":[128,448],"plinth":[128,480,32,4],"chim":[160,480,16,32]}}}}/*ATLAS*/;
const V81B = {ok:false, img:null, night:false, why:'', snapN:0, snapMs:0, bustN:0, near:null, pal:null};
const V81B_PAL = ['#1f2433', '#2c5e3b', '#3e8045', '#5aa24d', '#7fc25c', '#b4e07a', '#7d8a3a', '#a8a64a', '#5a3b2e', '#84553a', '#b07a4c', '#d3a46a', '#e6c98a', '#f2dfac', '#fbf1d3',
  '#4a5066', '#6e7690', '#9aa2b8', '#c8cedd', '#e4ecf4', '#ffffff', '#1f4f8f', '#2f74c0', '#4aa3e0', '#8fd3f4', '#c75b2c', '#e8913a', '#f4c04e', '#d8483e', '#ff9fc0', '#8b5fc0', '#6b2f4a'];
// nhà nguyên khối của tileset cũ → [sty, ô ngang, hàng mái, hàng tường, cửa]
const V81B_WHOLE = {shop:[4, 3, 2, 1, [1]], market:[12, 4, 2, 1, [1, 2]], round:[8, 3, 2, 1, [1]], wood:[8, 3, 2, 1, [1]], cabin:[0, 4, 2, 1, [1]], tall:[4, 3, 2, 3, [1]]};

// băm chuỗi khoá sprite → hạt giống chọn biến thể kiểu nhà (mỗi toà nhà cố định một biến thể)
const v81bSeedOf = t => { let h = 2166136261; t = String(t); for(let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
function v81bSeeded(seed, f){ const o = V81B.seed; V81B.seed = seed; try { return f(); } finally { V81B.seed = o; } }
const v81bH = (a, b, c) => { let h = (a*374761393 + b*668265263 + c*2147483647) | 0; h = (h ^ (h >>> 13))*1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
// ---------- 1. ghép nhà từ atlas (cùng khuôn với v64sHouse / v65dHouse: đơn vị 16 × s) ----------
function v81bHouse(g, sty, x, y, wT, rT, wlT, doors, s){
  let key = V81B_MAP.sty && V81B_MAP.sty[sty]; if(!V81B.ok || !key) return null;
  const alt = V81B_MAP.alt && V81B_MAP.alt[sty]; if(alt && V81B.seed != null && v81bH(V81B.seed % 99991, Math.round(x/8), sty) < .5) key = alt;   // biến thể: nửa số nhà
  s = s || 2; const T0 = 16*s, T = V81B_MAP.set[T0] ? T0 : 32, k = T0/T, S = V81B_MAP.set[T][key], R = S.roof, im = V81B.img;
  const D = (sx, sy, sw, sh, dx, dy) => g.drawImage(im, sx, sy, sw, sh, dx, dy, sw*k, sh*k);
  const Wpx = wT*T0, nMid = Math.max(0, Math.round((rT*16 - 24)/8)), mCols = Math.max(0, wT - 3);
  const rows = [[0, .75*T]]; for(let i = 0; i < nMid; i++) rows.push([.75*T, .5*T]); rows.push([1.25*T, .75*T]);
  let yy = y;
  for(const [sy, sh] of rows){ D(R[0], R[1] + sy, 1.5*T, sh, x, yy); for(let i = 0; i < mCols; i++) D(R[0] + 1.5*T, R[1] + sy, T, sh, x + 1.5*T0 + i*T0, yy); D(R[0] + 2.5*T, R[1] + sy, 1.5*T, sh, x + Wpx - 1.5*T0, yy); yy += sh*k; }
  const wallY = yy, C = V81B_MAP.cells, cell = (c, dx, dy) => D(S.cell[0] + C.indexOf(c)*T, S.cell[1], T, T, dx, dy), n = V81B.night;
  for(let r = 0; r < (wlT || 0); r++){ const low = r === wlT - 1;
    cell('L', x, yy);
    for(let i = 1; i < wT - 1; i++){ const d = low && doors && doors.includes(i), on = v81bH(i + sty, r, wT) < .75, lit = n && on;
      cell(d ? (n ? 'doorN' : 'door') : ((i + r) % 2 ? 'winB' : 'winA') + (lit ? 'N' : n ? 'D' : ''), x + i*T0, yy);
      if(V81B.rec && (d || on)){ const M = g.getTransform(), p = M.transformPoint(d ? new DOMPoint(x + i*T0 + T0/4 - 3.5*k, yy + T0*.22 + 4*k) : new DOMPoint(x + i*T0 + T0/2, yy + T0*.45));
        V81B.rec.push([p.x, p.y, T0, d ? 'den' : 'cuaso']); } }   // tâm cửa sổ sáng / đèn tường cạnh cửa → quầng đèn v81l
    if(wT > 1) cell('R', x + Wpx - T0, yy);
    if(low) for(let i = 0; i < wT; i++) if(!(doors && doors.includes(i))) D(S.plinth[0], S.plinth[1], T, T/8, x + i*T0, yy + T0 - T0/8);
    yy += T0; }
  return {roofY:y, wallY, h:yy - y, w:Wpx};
}
// ---------- 2. bảng tên: gỗ (thường) / sơn son (lớn) / vàng (đứng gần), viền nâu, đinh vàng, chữ kem có bóng ----------
function v81bBoard(g, x, y, w, h, big, near){
  const B = big ? ['#6b2f4a', '#d8483e', '#e8913a', '#6b2f4a'] : near ? ['#5a3b2e', '#f4c04e', '#fbf1d3', '#c75b2c'] : ['#5a3b2e', '#84553a', '#b07a4c', '#5a3b2e'];
  g.fillStyle = B[0]; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = B[1]; g.fillRect(x, y, w, h);
  g.fillStyle = B[2]; g.fillRect(x, y, w, 2); g.fillRect(x, y, 1, h); g.fillStyle = B[3]; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 1, y, 1, h);
  if(!big && !near){ g.fillStyle = '#5a3b2e'; for(let yy = y + 7; yy < y + h - 4; yy += 7) for(let xx = x + 4 + (yy % 3)*5; xx < x + w - 8; xx += 17) g.fillRect(xx, yy, 6, 1); }   // vân gỗ
  g.fillStyle = '#f4c04e'; g.fillRect(x + 3, y + 4, 2, 2); g.fillRect(x + w - 5, y + 4, 2, 2);   // đinh
}
function v81bBoardText(g, cx, cy, t, col){ g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1f2433'; g.fillText(t, cx + 1, cy + 1); g.fillStyle = col || '#fbf1d3'; g.fillText(t, cx, cy); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
// ---------- 3. đưa canvas về 32 màu (điểm ảnh đục; điểm trong suốt — bóng, viền mờ — giữ nguyên) ----------
function v81bLut(){
  if(V81B.near) return; if(typeof V80A === 'object' && V80A.near && V80A.pal){ V81B.near = V80A.near; V81B.pal = V80A.pal; return; }
  const P = V81B_PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]), near = new Uint8Array(32768);
  for(let q = 0; q < 32768; q++){ const r = ((q >> 10) & 31)*8 + 4, gg = ((q >> 5) & 31)*8 + 4, b = (q & 31)*8 + 4; let bi = 0, bd = 1e9;
    for(let i = 0; i < 32; i++){ const dr = r - P[i][0], dg = gg - P[i][1], db = b - P[i][2], d = dr*dr*3 + dg*dg*4 + db*db*2; if(d < bd){ bd = d; bi = i; } } near[q] = bi; }
  V81B.near = near; V81B.pal = P;
}
function v81bSnap(cv){
  if(!cv || cv._v81b || !V81B.ok || !cv.width || !cv.height) return; cv._v81b = 1; const t0 = performance.now();
  try { v81bLut(); const g = cv.getContext('2d'), D = g.getImageData(0, 0, cv.width, cv.height), d = D.data, N = V81B.near, P = V81B.pal;
    for(let o = 0; o < d.length; o += 4){ if(d[o + 3] !== 255) continue; const c = P[N[((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3)]]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
    g.putImageData(D, 0, 0); } catch(e){}
  V81B.snapN++; V81B.snapMs += performance.now() - t0;
}
// ---------- 4. ngày ↔ đêm: theo giờ trong game, có trễ để không bật tắt liên tục lúc chạng vạng ----------
// bật 18:05 (cùng lúc quầng đèn v81l bắt đầu sáng dần) → tắt 06:30; trễ 10 phút mỗi đầu
function v81bNightNow(){ let t = 600; try { t = clock; } catch(e){} return V81B.night ? !(t >= 390 && t < 1075) : (t >= 1085 || t < 380); }
// ---------- 4b. quầng đèn cửa sổ (API của phiên v81l, nếu có): tâm cửa sổ sáng của nhà v65d, toạ độ đảo ----------
// Vẽ thử từng nhà vào canvas nháp 1×1 với V81B.rec bật → v81bHouse ghi tâm ô cửa sổ (đã qua mọi phép dời của người gọi).
// Quét tâm các ô cửa sổ trên canvas nhà v81a (195×208) khi v65dPlotSpr bị v81a bọc đè
function v81bScanGlass(cv, shop){
  const w = cv.width, h = cv.height, y0 = shop ? 128 : 110, y1 = Math.min(h, 196), x0 = 16, x1 = Math.min(w, 179);
  const D = cv.getContext('2d').getImageData(0, 0, w, h).data, vis = new Uint8Array(w*h), raw = [];
  const isGlass = o => { if(D[o + 3] < 200) return false; const r = D[o], g = D[o + 1], b = D[o + 2];
    return (r === 0x4a && g === 0xa3 && b === 0xe0) || (r === 0x8f && g === 0xd3 && b === 0xf4) ||
      (r === 0xf4 && g === 0xc0 && b === 0x4e) || (r === 0xfb && g === 0xf1 && b === 0xd3); };
  for(let y = y0; y < y1; y++) for(let x = x0; x < x1; x++){
    const idx = y*w + x; if(vis[idx] || !isGlass(idx*4)) continue;
    const q = [idx]; vis[idx] = 1; let sx = 0, sy = 0, n = 0;
    for(let qi = 0; qi < q.length; qi++){ const p = q[qi], px = p % w, py = (p/w)|0; sx += px; sy += py; n++;
      for(const [nx, ny] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]]){
        if(nx < x0 || nx >= x1 || ny < y0 || ny >= y1) continue;
        const ni = ny*w + nx; if(!vis[ni] && isGlass(ni*4)){ vis[ni] = 1; q.push(ni); } } }
    if(n >= 10) raw.push([sx/n, sy/n, 1]);
  }
  const out = [];
  for(const c of raw){ const m = out.find(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 22);
    if(m){ m[0] = (m[0]*m[2] + c[0])/(m[2] + 1); m[1] = (m[1]*m[2] + c[1])/(m[2] + 1); m[2]++; } else out.push(c.slice()); }
  return out.map(o => [Math.round(o[0]), Math.round(o[1])]);
}
function v81bLights(){
  if(typeof V81L !== 'object' || !V81L || typeof V81L.setLights !== 'function' || typeof V65D !== 'object' || !V65D.built) return;
  const sig = (V65D.gen || 0) + '|' + (typeof STREET !== 'undefined' ? STREET.length : 0); if(V81B.lsig === sig) return; V81B.lsig = sig;
  const g = (V81B.dg || (V81B.dg = document.createElement('canvas').getContext('2d'))), L = [];
  const push = (lx, ly, r, kd) => {
    // tránh đặt chồng hai quầng quá sát nhau gây cháy sáng trắng ở mặt tiền đông cửa sổ
    if(L.some(q => Math.hypot(q[0] - lx, q[1] - ly) < (kd === 'den' ? 28 : 24))) return;
    L.push([lx, ly, r, '#f4c04e', {kind:kd, on:'dem'}]);
  };
  const rec = (ox, oy, f) => { V81B.rec = []; g.setTransform(1, 0, 0, 1, 0, 0); try { f(); } catch(e){}
    const got = V81B.rec.length;
    for(const [x, y, T, kd] of V81B.rec) push(ox + x, oy + y, Math.round(T*(kd === 'den' ? .85 : 1.15)), kd);
    V81B.rec = null; return got; };
  try { for(const id in V65D.B) for(const b of V65D.B[id]) if(b.draw) rec(b.x, b.y, () => b.draw(g)); } catch(e){}
  try { const z = V46.ZI.pstreet; if(z && typeof PLOTS !== 'undefined') PLOTS.forEach((P, i) => { const s = STREET[i]; if(!s) return;
    const ox = P.x + z.d[0], oy = P.y + P.h - 6 - 196 + z.d[1];
    const got = rec(ox, oy, () => { V81B.recDraw = g; try { v65dPlotSpr(i, s); } finally { V81B.recDraw = null; } });
    if(!got){ const cv = v65dPlotSpr(i, s); if(cv && cv.width) for(const [wx, wy] of v81bScanGlass(cv, s.kind === 'shop' || s.kind === 'pshop')) push(ox + wx, oy + wy, 36, 'cuaso'); } }); } catch(e){}
  V81B.lights = L.length; try { V81L.setLights('v81b', L); } catch(e){ console.warn('v81b lights', e); }
}
function v81bBust(ground){
  V81B.bustN++;
  try { for(const k in V64S.spr) if(k[0] === 'B') delete V64S.spr[k]; } catch(e){}
  try { for(const k in V65B.spr) delete V65B.spr[k]; } catch(e){}
  try { for(const k in V65C.spr) delete V65C.spr[k]; } catch(e){}
  try { for(const k in V65E.spr) delete V65E.spr[k]; } catch(e){}
  try { V65D.spr = {}; for(const id in V65D.B) for(const b of V65D.B[id]) b._k = null; } catch(e){}
  try { for(const k in V46ZC) delete V46ZC[k]; } catch(e){}
  if(ground){ try { if(typeof v80aRebake === 'function') v80aRebake(); else { V46T.L0.clear(); V46T.L1.clear(); V46T.ov = null; } } catch(e){} }
}
function v81bTick(){ if(!V81B.ok) return; const n = v81bNightNow(); if(n !== V81B.night){ V81B.night = n; v81bBust(false); }
  const t = performance.now(); if(t - (V81B.lt || 0) > 2000){ V81B.lt = t; try { v81bLights(); } catch(e){} } }

// ---------- 5. gắn vào các hàm cũ ----------
function v81bHook(){
  if(typeof v64sHouse === 'function'){ const f0 = v64sHouse; v64sHouse = function(g, sty, x, y, wT, rT, wlT, doors){ return v81bHouse(g, sty, x, y, wT, rT, wlT, doors, 2) || f0.apply(this, arguments); }; }
  if(typeof v65dHouse === 'function'){ const f0 = v65dHouse; v65dHouse = function(g, sty, x, y, wT, rT, wlT, doors, s){ return v81bHouse(g, sty, x, y, wT, rT, wlT, doors, s || 2) || f0.apply(this, arguments); }; }
  if(typeof v65dWhole === 'function'){ const f0 = v65dWhole; v65dWhole = function(g, k, x, y, s){ const q = V81B_WHOLE[k]; if(!V81B.ok || !q) return f0.apply(this, arguments);
    if(k === 'cabin'){ const C = V81B_MAP.set[32].ngoi.chim; g.drawImage(V81B.img, C[0], C[1], C[2], C[3], x + 44*s, y - 4*s, 8*s, 16*s); }
    const H = v81bHouse(g, q[0], x, y, q[1], q[2], q[3], q[4], s);
    if(k === 'market' && H && typeof v65dAwning === 'function') v65dAwning(g, x + 2*s, H.wallY + 1, q[1]*16*s - 4*s, '#d8483e', Math.round(5*s));
    return {w:q[1]*16*s, h:(q[3]*16 + 32)*s}; }; }
  if(typeof v65dChimney === 'function'){ const f0 = v65dChimney; v65dChimney = function(g, x, y){ if(!V81B.ok) return f0.apply(this, arguments); const C = V81B_MAP.set[32].ngoi.chim; g.drawImage(V81B.img, C[0], C[1], C[2], C[3], x - 1, y - 1, 16, 30); }; }
  if(typeof v64sBoard === 'function'){ const f0 = v64sBoard; v64sBoard = function(g, cx, y, text, big){ if(!V81B.ok) return f0.apply(this, arguments);
    g.font = `800 ${big ? 19 : 16}px Nunito, 'Be Vietnam Pro', sans-serif`; const w = Math.ceil(g.measureText(text).width) + 22, h = big ? 30 : 26, x = Math.round(cx - w/2);
    v81bBoard(g, x, y, w, h, big); v81bBoardText(g, cx, y + h/2 + 1, text); }; }
  if(typeof v65dPlaque === 'function'){ const f0 = v65dPlaque; v65dPlaque = function(g, cx, y, t){ if(!V81B.ok) return f0.apply(this, arguments);
    g.font = "800 16px Nunito, 'Be Vietnam Pro', sans-serif"; const w = Math.ceil(g.measureText(t).width) + 14, x = Math.round(cx - w/2); v81bBoard(g, x, y, w, 22, false); v81bBoardText(g, cx, y + 12, t); }; }
  // bảng tên nhà trên phố người chơi (vẽ trực tiếp mỗi khung, chỉ đổi màu bảng — vị trí, chữ, gợi ý "Vào nhà" giữ nguyên như v65d-street.js)
  if(typeof v65dStreetSprites === 'function' && typeof v65dPlotSpr === 'function'){ const f0 = v65dStreetSprites; v65dStreetSprites = function(sp){ if(!V81B.ok) return f0.apply(this, arguments);
    const r = R.pstreet; if(VB.x1 < r.x || VB.x0 > r.x + r.w || VB.y0 > r.y + r.h || VB.y1 < r.y) return;
    PLOTS.forEach((P, i) => { const s = STREET[i]; if(!s) return;
    const near = !!PLAYER && Math.hypot(PLAYER.x - (P.x + P.w/2), PLAYER.y - (P.y + P.h + 4)) < 40;
    sp.push({y:P.y + P.h - 6, f:() => {
      const x = P.x, gy = P.y + P.h - 6, cv = v65dPlotSpr(i, s);
      let behind = false; try { behind = PLAYER && PLAYER.y < gy - 6 && PLAYER.y > gy - 150 && PLAYER.x > x + 24 && PLAYER.x < x + P.w - 24; } catch(e){}
      if(behind) ctx.globalAlpha = .5; ctx.drawImage(cv, x, gy - 196, 195, 208); ctx.globalAlpha = 1;
      const t = (s.name || '').slice(0, 26);
      ctx.font = "800 16px Nunito, 'Be Vietnam Pro', sans-serif"; const tw = ctx.measureText(t).width + 20, ty = gy - 196 + (s.own ? 2 : 8);
      v81bBoard(ctx, Math.round(x + P.w/2 - tw/2), ty, Math.round(tw), 24, false, near); v81bBoardText(ctx, x + P.w/2, ty + 13, t, near ? '#1f2433' : '#fbf1d3');
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }});
    // gợi ý "Vào nhà" đẩy thẳng vào sp TRƯỚC lúc sắp xếp (đẩy trong f() thì vòng vẽ đã chạy qua → không hiện), y lớn → vẽ sau mọi toà nhà/bảng tên
    if(near) sp.push({y:P.y + P.h + 4000, f:() => {
      const h = 'Vào nhà · ' + V48M_STN[v48mPlotStyle(i)], cx = P.x + P.w/2, cy = P.y + P.h + 13; ctx.font = "800 16px Nunito, 'Be Vietnam Pro', sans-serif";
      const w = Math.ceil(ctx.measureText(h).width) + 16; ctx.fillStyle = 'rgba(31,36,51,.88)'; ctx.fillRect(Math.round(cx - w/2), cy - 12, w, 24);
      ctx.fillStyle = '#f4c04e'; ctx.fillRect(Math.round(cx - w/2), cy + 11, w, 1); v81bBoardText(ctx, cx, cy + 1, h, '#f4c04e');
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }}); }); }; }
  // cache sprite toà nhà: khoá theo ngày/đêm + đưa về 32 màu đúng 1 lần lúc tạo
  if(typeof v65dCv === 'function'){ const f0 = v65dCv; v65dCv = function(key, w, h, draw){ if(!V81B.ok) return f0.apply(this, arguments);
    if(V81B.recDraw){ try { draw(V81B.recDraw); } catch(e){} return null; }   // chỉ đo vị trí cửa sổ (v81bLights), không tạo sprite
    const c = v81bSeeded(v81bSeedOf(key), () => f0.call(this, key + (V81B.night ? '|v81bN' : '|v81b'), w, h, draw)); v81bSnap(c); return c; }; }
  if(typeof v64sBuildSpr === 'function'){ const f0 = v64sBuildSpr; v64sBuildSpr = function(it){ const c = v81bSeeded(v81bSeedOf(it && it.k), () => f0.apply(this, arguments)); if(V81B.ok && c) v81bSnap(c.cv); return c; }; }
  if(typeof v65bSprCv === 'function'){ const f0 = v65bSprCv; v65bSprCv = function(sx){ const c = v81bSeeded(v81bSeedOf(sx && sx.k), () => f0.apply(this, arguments)); if(V81B.ok && c) v81bSnap(c.cv); return c; }; }
  if(typeof v65cBig === 'function'){ const f0 = v65cBig; v65cBig = function(key){ const c = v81bSeeded(v81bSeedOf(key), () => f0.apply(this, arguments)); if(V81B.ok && c) v81bSnap(c.cv); return c; }; }
  // mỗi khung: xem đã sang đêm / sang ngày chưa (1 phép so sánh)
  if(typeof v46DrawGround === 'function'){ const f0 = v46DrawGround; v46DrawGround = function(){ try { v81bTick(); } catch(e){} return f0.apply(this, arguments); }; }
}
function v81bReady(){
  V81B.night = v81bNightNow(); V81B.ok = true;
  v81bBust(true);   // dựng lại nhà đã cache + ô nền có mái nướng sẵn (nhà xe, mái phòng học) bằng nét mới
}
function v81bInit(){
  if(/[?&]nov81b/.test(location.search) || typeof v64sHouse !== 'function') return;
  v81bHook();
  const im = new Image(); im.onload = () => { V81B.img = im; try { v81bReady(); } catch(e){ V81B.ok = false; V81B.why = 'lỗi dựng'; console.warn('v81b', e); } };
  im.onerror = () => { V81B.why = 'không tải được atlas'; };
  im.src = 'assets/art-v81b/atlas.png';
  if(/^(localhost|127\.0\.0\.[12])$/.test(location.hostname)) window.__v81b = V81B;
}
try { v81bInit(); } catch(e){ console.warn('v81b init', e); }
