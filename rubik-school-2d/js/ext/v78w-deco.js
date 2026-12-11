// ================= v78w · THẾ GIỚI SỐNG ĐỘNG 2/2: vẽ thêm chi tiết cho các bãi cỏ còn trống =================
// Nướng sẵn vào nền đảo (v46Paint) → mỗi khung KHÔNG tốn thêm gì, điện thoại cũng có.
// Hình CC0: Ninja Adventure TilesetNature (cây ăn quả theo mùa, bụi quả, đá, cỏ, hoa, gốc cây) + Tiny Swords Deco (nấm).
// Tự vẽ bằng code: khu cắm trại nhỏ (lều, lửa trại toả sáng ban đêm, khúc gỗ ngồi). Không đụng Tháp Rubik 81, Cây Thần Kỳ, các khu.
// Chỉ đặt cạnh các cây/hoa nền đã có sẵn (chỗ đó chắc chắn là đất trống, đã được các lớp khác dọn) và tránh đường, khu, lẫn nhau.
const V78WD = {list:null, n0:-1, camps:[], ts:{}, tsN:0, ready:false};
const V78WD_TS = 'assets/cc0/tiny-swords/Deco/';
const v78wdRnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647);
function v78wdImg(){
  if(V78WD.tsN) return; V78WD.tsN = 1;
  ['01', '02', '03'].forEach(k => { const im = new Image(); im.onload = () => { V78WD.ts[k] = im; if(++V78WD.tsN === 4) v78wdRebake(); }; im.src = V78WD_TS + k + '.png'; });
}
function v78wdRebake(){ try { V46T.L0.clear(); V46T.L1.clear(); } catch(e){} }
function v78wdRoad(x, y, m){
  if(typeof V46R !== 'object' || !V46R.cell) return false; const cx = Math.floor(x/100), cy = Math.floor(y/100), R = Math.ceil(m/100);
  for(let gx = cx - R; gx <= cx + R; gx++) for(let gy = cy - R; gy <= cy + R; gy++){ const c = V46R.cell[gx + ',' + gy]; if(c) for(const j of c){ const p = V46R.nodes[j]; if((p[0] - x)**2 + (p[1] - y)**2 < m*m) return true; } }
  return false;
}
// danh sách đồ trang trí mới (tính 1 lần; tính lại nếu nền cây/hoa gốc thay đổi)
function v78wdBuild(){
  const D = (typeof V46T === 'object' && V46T.deco) || []; if(!D.length || !V46.ready) return null;
  if(V78WD.list && V78WD.n0 === D.length) return V78WD.list;
  const rnd = v78wdRnd(7801), out = [], G = new Map(), cs = 64, L = V46L, R2 = (L.GRASS - 90)**2;
  const key = (x, y) => Math.floor(x/cs) + ',' + Math.floor(y/cs);
  const add = (t) => { const k = key(t.x, t.y); let a = G.get(k); if(!a) G.set(k, a = []); a.push(t); };
  D.forEach(t => { if(t.k <= 9) add({x:t.x, y:t.y, r:t.k < 3 ? 26 : t.k === 9 ? 40 : 10}); });
  const free = (x, y, r) => { const gx = Math.floor(x/cs), gy = Math.floor(y/cs);
    for(let i = gx - 2; i <= gx + 2; i++) for(let j = gy - 2; j <= gy + 2; j++){ const a = G.get(i + ',' + j); if(a) for(const o of a) if((o.x - x)**2 + (o.y - y)**2 < (o.r + r)**2) return false; }
    return true; };
  // các công trình lớn không nằm trong V46.Z (Cây Thần Kỳ, Tháp Rubik 81, toà công nghệ, cứu hoả, công an, khuôn viên trường…): chừa lề 110px
  const OB = []; const box = (b, p) => { if(b && b.x1 > b.x0) OB.push({x0:b.x0 - p, y0:b.y0 - p, x1:b.x1 + p, y1:b.y1 + p}); };
  try { if(typeof v66tGeo === 'function') box(v66tGeo().box, 110); } catch(e){}
  try { if(typeof v51tGeo === 'function') box(v51tGeo(), 110); } catch(e){}
  try { if(typeof v53cIds === 'function') v53cIds().forEach(i => box(v53cGeo(i), 110)); } catch(e){}
  try { if(typeof V64S === 'object' && V64S.block) V64S.block.forEach(b => box(b, 60)); } catch(e){}
  try { if(typeof v70eGeo === 'function'){ const g = v70eGeo(); box({x0:g.cx - g.R, y0:g.cy - g.R, x1:g.cx + g.R, y1:g.cy + g.R}, 80); } } catch(e){}
  try { if(typeof V83F === 'object' && V83F.khu && typeof v83fRect === 'function') for(const id in V83F.khu){ if(V46.ZI && V46.ZI[id]) continue; box(v83fRect(id), 26); } } catch(e){}
  const hitOB = (x, y, r) => OB.some(b => x + r > b.x0 && x - r < b.x1 && y + r > b.y0 && y - r*2 < b.y1);
  const ok = (x, y, r, road) => (x - L.CX)**2 + (y - L.CY)**2 < R2 && !hitOB(x, y, r) && !v46ZoneNew(x, y) && !v46ZoneNew(x - r, y - r*2) && !v46ZoneNew(x + r, y) && !v78wdRoad(x, y, road) && free(x, y, r);
  const put = (t) => { out.push(t); add({x:t.x, y:t.y, r:t.r}); };
  const trees = D.filter(t => t.k <= 1);
  // 1. vườn cây ăn quả theo mùa (cụm 2–4 cây)
  trees.forEach(t => { if(rnd() > .085) return; const n = 2 + Math.floor(rnd()*3);
    for(let i = 0; i < n; i++){ const a = rnd()*Math.PI*2, d = 62 + rnd()*70, x = Math.round(t.x + Math.cos(a)*d), y = Math.round(t.y + Math.sin(a)*d*.7);
      if(ok(x, y, 30, 64)) put({k:'fruit', x, y, r:30, v:Math.floor(rnd()*3)}); } });
  // 2. bụi quả, đá, gốc cây
  D.forEach(t => { if(t.k > 4) return; const u = rnd();
    let k = u < .05 ? 'berry' : u < .085 ? 'rocks' : u < .1 ? 'stump' : null; if(!k) return;
    const a = rnd()*Math.PI*2, d = 40 + rnd()*50, x = Math.round(t.x + Math.cos(a)*d), y = Math.round(t.y + Math.sin(a)*d*.7), r = k === 'rocks' ? 26 : 18;
    if(ok(x, y, r, 48)) put({k, x, y, r, v:Math.floor(rnd()*4)}); });
  // 3. cỏ, hoa, sỏi, nấm lấm tấm quanh mọi cây/hoa nền
  D.forEach(t => { if(t.k > 4) return; const n = rnd() < .72 ? 1 + Math.floor(rnd()*3) : 0;
    for(let i = 0; i < n; i++){ const a = rnd()*Math.PI*2, d = 22 + rnd()*58, x = Math.round(t.x + Math.cos(a)*d), y = Math.round(t.y + Math.sin(a)*d*.75), u = rnd();
      const k = u < .42 ? 'tuft' : u < .7 ? 'flower' : u < .86 ? 'pebble' : 'mush';
      if(ok(x, y, 9, 34)) put({k, x, y, r:9, v:Math.floor(rnd()*8)}); } });
  // 4. khu cắm trại nhỏ: chỗ có nhiều cây, xa đường; tối đa 6, cách nhau xa
  const camps = [], offs = [[90, 30], [-90, 30], [0, 90], [80, -70], [-80, -70]];
  trees.forEach(t => { if(camps.length >= 6) return;
    if(camps.some(c => Math.hypot(c.x - t.x, c.y - t.y) < 2200)) return;
    let nb = 0; for(const o of trees){ if(Math.abs(o.x - t.x) < 300 && Math.abs(o.y - t.y) < 300 && ++nb >= 3) break; } if(nb < 3) return;
    for(const [ox, oy] of offs){ const x = Math.round(t.x + ox), y = Math.round(t.y + oy);
      if(!ok(x, y, 56, 105) || !ok(x - 58, y - 6, 30, 90) || !ok(x + 40, y + 10, 26, 90)) continue;
      const c = {k:'camp', x, y, r:62}; camps.push(c); put(c); break; } });
  V78WD.camps = camps;
  out.sort((a, b) => a.y - b.y); V78WD.list = out; V78WD.n0 = D.length; V78WD.grid = null;
  return out;
}
// ---------- vẽ từng món ----------
function v78wdN(g, sx, sy, sw, sh, x, y, s){ const im = typeof V64S === 'object' && V64S.img && V64S.img.N; if(!im || !im.complete) return false; g.drawImage(im, sx, sy, sw, sh, Math.round(x), Math.round(y), sw*s, sh*s); return true; }
function v78wdShadow(g, x, y, w){ g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(x, y, w, w*.32, 0, 0, Math.PI*2); g.fill(); }
const V78WD_FRUIT = {xuan:0, ha:48, thu:144, dong:96};      // TilesetNature hàng dưới (3×3 ô): hồng · xanh · trắng tuyết · cam
const V78WD_TUFT = [[0, 160], [16, 160], [32, 160], [48, 160], [64, 160], [80, 160], [112, 160], [128, 160]];
const V78WD_FLOWER = [[0, 176], [16, 176], [48, 176], [96, 176], [32, 176], [0, 176], [48, 176], [96, 176]];
function v78wdItem(g, t, lod){
  const se = season, x = t.x, y = t.y;
  if(t.k === 'fruit'){ v78wdShadow(g, x, y - 2, 22); const sx = V78WD_FRUIT[se] != null ? V78WD_FRUIT[se] : 48; v78wdN(g, sx, 288, 48, 48, x - 36, y - 68, 1.5); return; }
  if(lod === 2) return;
  if(t.k === 'berry'){ v78wdShadow(g, x, y, 15); const sx = se === 'dong' ? 160 : [112, 144][t.v % 2], sy = [224, 256][(t.v >> 1) % 2]; if(se === 'dong') v78wdN(g, 32, 192, 32, 32, x - 16, y - 28, 1); else v78wdN(g, sx, sy, 32, 32, x - 20, y - 34, 1.25); return; }
  if(t.k === 'rocks'){ const gray = t.v % 2; v78wdShadow(g, x, y + 1, 20); v78wdN(g, gray ? 256 : 208, gray ? 128 : 128, 32, 32, x - 18, y - 30, 1.15);
    v78wdN(g, gray ? 288 : 240, 144, 16, 16, x + 12, y - 12, 1); v78wdN(g, gray ? 288 : 240, 144, 16, 16, x - 30, y - 10, .75); return; }
  if(t.k === 'stump'){ v78wdShadow(g, x, y, 13); v78wdN(g, t.v % 2 ? 32 : 0, 128, 32, 32, x - 16, y - 26, 1); return; }
  if(lod !== 0) return;
  if(t.k === 'tuft'){ if(se === 'dong'){ v78wdN(g, 144, 208, 16, 16, x - 8, y - 12, 1); return; } const p = V78WD_TUFT[t.v % 8]; v78wdN(g, p[0], p[1], 16, 16, x - 8, y - 13, 1); return; }
  if(t.k === 'flower'){ if(se === 'dong') return; const p = se === 'thu' ? [64, 224 + 16*(t.v % 1)] : V78WD_FLOWER[t.v % 8]; v78wdN(g, p[0], p[1], 16, 16, x - 8, y - 14, 1); return; }
  if(t.k === 'pebble'){ g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x - 6, y + 1, 12, 2); v78wdN(g, 240 + 16*(t.v % 4), 288, 16, 16, x - 8, y - 10, 1); return; }
  if(t.k === 'mush'){ if(se === 'dong') return; const im = V78WD.ts[['01', '02', '03'][t.v % 3]]; if(!im) return; g.drawImage(im, 0, 0, 64, 64, x - 16, y - 24, 32, 32); return; }
  if(t.k === 'camp') v78wdCamp(g, t);
}
// khu cắm trại tự vẽ: lều tam giác, lửa trại, 2 khúc gỗ, dây cờ nhỏ
function v78wdCamp(g, c){
  const x = c.x, y = c.y, dong = season === 'dong', R = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(a), Math.round(b), w, h); };
  // nền đất quanh lửa
  g.fillStyle = dong ? 'rgba(150,140,130,.35)' : 'rgba(150,110,60,.32)'; g.beginPath(); g.ellipse(x, y + 4, 52, 20, 0, 0, Math.PI*2); g.fill();
  // lều (trái)
  const tx = x - 58, ty = y - 6; v78wdShadow(g, tx + 2, ty + 2, 30);
  g.fillStyle = '#2f5d8a'; g.beginPath(); g.moveTo(tx - 28, ty); g.lineTo(tx, ty - 40); g.lineTo(tx + 28, ty); g.closePath(); g.fill();
  g.fillStyle = '#4b86c0'; g.beginPath(); g.moveTo(tx - 28, ty); g.lineTo(tx, ty - 40); g.lineTo(tx - 4, ty); g.closePath(); g.fill();
  g.fillStyle = '#1b2f45'; g.beginPath(); g.moveTo(tx - 6, ty); g.lineTo(tx + 2, ty - 22); g.lineTo(tx + 10, ty); g.closePath(); g.fill();
  R(tx - 1, ty - 44, 2, 6, '#5a3a20'); R(tx + 1, ty - 44, 7, 4, '#ef4b4b');
  if(dong){ g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(tx - 10, ty - 27); g.lineTo(tx, ty - 40); g.lineTo(tx + 10, ty - 27); g.closePath(); g.fill(); }
  // khúc gỗ ngồi
  [[x - 6, y + 22], [x + 34, y - 2]].forEach(([a, b]) => { R(a - 14, b - 5, 28, 8, '#7a4b2a'); R(a - 14, b - 5, 28, 2, '#9a6a3f'); R(a + 12, b - 5, 3, 8, '#c98a4a'); });
  // lửa trại: đá vòng + củi + ngọn lửa (đứng yên; ban đêm có ánh sáng toả)
  for(let i = 0; i < 8; i++){ const a = i/8*Math.PI*2; R(x + Math.cos(a)*11 - 3, y + Math.sin(a)*5 - 2, 6, 4, i % 2 ? '#8d8d95' : '#6f6f78'); }
  R(x - 9, y - 2, 18, 3, '#5a3418'); R(x - 3, y - 5, 6, 8, '#6b4226');
  R(x - 5, y - 10, 10, 7, '#ff8a2a'); R(x - 3, y - 15, 6, 6, '#ffb347'); R(x - 1, y - 19, 3, 5, '#ffe08a'); R(x - 7, y - 6, 3, 3, '#ffcf5a'); R(x + 4, y - 7, 3, 3, '#ffcf5a');
  // dây cờ giữa lều và cây
  for(let i = 0; i < 6; i++) R(tx + 6 + i*9, ty - 34 + Math.abs(i - 2.5)*2, 5, 5, ['#ef4b4b', '#ffd23f', '#2fbf71', '#3d7bff', '#ff8a2a', '#ffffff'][i]);
}
// vẽ đồ trang trí vào ô nền (gọi sau v46Paint gốc + các lớp khác)
function v78wdPaint(g, x0, y0, w, h, lod){
  const L = v78wdBuild(); if(!L || !L.length) return; const x1 = x0 + w, y1 = y0 + h;
  if(lod === 2){ for(const t of L){ if(t.k === 'fruit' && t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1){ g.fillStyle = season === 'dong' ? '#e9eff3' : season === 'thu' ? '#e0a050' : season === 'xuan' ? '#f2a8c0' : '#5fb04a'; g.fillRect(t.x - 16, t.y - 40, 32, 30); } } return; }
  const ys = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  for(const t of L){ if(t.x < x0 - 80 || t.x > x1 + 80 || t.y < y0 - 10 || t.y > y1 + 90) continue; try { v78wdItem(g, t, lod); } catch(e){} }
  g.imageSmoothingEnabled = ys;
}
// cây ăn quả + bụi quả cũng đung đưa trong lớp GPU (thêm vào lưới tán cây của v78w)
function v78wdSway(){
  const L = V78WD.list; if(!L || !V78W.treeGrid || V78W.treeGrid._v78wd === L) return; const G = V78W.treeGrid; G._v78wd = L;
  L.forEach(t => { let d = null;
    if(t.k === 'fruit') d = {x:t.x, y:t.y - 6, k:0, s:1.05, c:(t.x*.017) % 1};
    else if(t.k === 'berry') d = {x:t.x, y:t.y + 2, k:2, s:1, c:(t.y*.013) % 1};
    else if(t.k === 'tuft' || t.k === 'flower') d = {x:t.x, y:t.y, k:3, s:1, c:(t.x*.031) % 1};
    if(!d) return; const k = Math.floor(d.x/512) + ',' + Math.floor(d.y/512); let a = G.get(k); if(!a) G.set(k, a = []); a.push(d); });
}
function v78wdInit(){
  if(typeof v46Paint !== 'function' || typeof V46 !== 'object' || /[?&]nov78wd/.test(location.search)) return;
  v78wdImg();
  const p0 = v46Paint; v46Paint = function(g, x0, y0, w, h, lod){ p0(g, x0, y0, w, h, lod); try { v78wdPaint(g, x0, y0, w, h, lod); } catch(e){ console.warn('v78wd paint', e); } };
  // lửa trại toả sáng ban đêm (toạ độ đảo mới → V46.raw)
  if(typeof v25Collect === 'function'){ const vc0 = v25Collect; v25Collect = function(dk){ const r = vc0.apply(this, arguments);
    if(V46.on && !V46.sky && V78WD.camps.length){ const on = v25Ramp(clock, 1065, 345); if(on > 0){ V46.raw = true; try { V78WD.camps.forEach((c, i) => v25Push(c.x, c.y - 12, 100*(1 + .05*Math.sin(realT*9 + i*2)), on, 1)); } finally { V46.raw = false; } } }
    return r; }; }
  // cập nhật GPU (nếu có) khi danh sách sẵn sàng
  setInterval(() => { try { if(V78WD.list && typeof V78W === 'object') v78wdSway(); } catch(e){} }, 1500);
  v78wdRebake();
}
