// v89b — THẾ GIỚI "SỐNG" HƠN (sửa theo lần chơi thử trên iPhone):
//  (1) thú trong khu Flow (hươu, thỏ, công, bò, lợn, gà, vịt) đi lại quanh chỗ ở thay vì đứng yên (tách khỏi nền nướng);
//  (2) bóng vật Flow mỏng và sát chân (bóng elip dày bị bảng 32 màu v80a làm đậm → vật trông lơ lửng);
//  (3) va chạm: thân cây, chuồng/nhà nhỏ, hàng rào chặn đường đi; ĐANG NHẢY thì qua được hàng rào (kể cả rào thấp cốt truyện v78r);
//  (4) lối đi vào khu (v65c) dùng cùng nền đá với đường đảo, bỏ viền nâu đậm + đầu bo tròn đè lên đường.
// Tắt thử: ?nov89b · Thử: __dbg("v89bDem()")
const V89B = {on: !/[?&]nov89b/.test(location.search), PHI: 1.61803, thu: [], grid: null, n: 0, t: 0, ve: false, src: null};
const V89B_THU = new Set(['huou-sao-dung', 'huou-sao-cui', 'chim-cong-xoe', 'chim-cong-dung', 'tho-trang', 'tho-nau', 'tho-dom', 'bo-sua', 'lon', 'ga-mai-con', 'vit']);
const V89B_CELL = 128;
function v89bNhay(){ return typeof V79K === 'object' && V79K.jt >= 0; }
function v89bDem(){ v89bLuoi(); return JSON.stringify({thu: V89B.thu.length, chan: V89B.n}); }
// ---------- thú đi lại ----------
function v89bThu(L){
  V89B.thu = [];
  for(const t of L){ if(!V89B_THU.has(t.k) || t.nen) continue; t.thu = 1; t.hx = t.x; t.hy = t.y; t.tx = t.x; t.ty = t.y; t.cho = Math.random()*4; t.lat0 = t.lat;
    t.tho = /^tho/.test(t.k); t.vt = t.tho ? 26 : /cong|ga|vit/.test(t.k) ? 16 : 10; V89B.thu.push(t); }
}
function v89bBuoc(dt){
  const R = 68;
  for(const t of V89B.thu){
    if(t.cho > 0){ t.cho -= dt; t.nhun = 0; continue; }
    const dx = t.tx - t.x, dy = t.ty - t.y, d = Math.hypot(dx, dy);
    if(d < 1.5){ t.cho = 1 + Math.random()*4.236; const a = Math.random()*6.2832, r = 16 + Math.random()*(R - 16); t.tx = Math.round(t.hx + Math.cos(a)*r); t.ty = Math.round(t.hy + Math.sin(a)*r*.618); continue; }
    const s = Math.min(d, t.vt*dt); t.x += dx/d*s; t.y += dy/d*s; if(Math.abs(dx) > 1) t.lat = dx < 0 ? !t.lat0 : t.lat0;
    t.nhun = t.tho ? -Math.abs(Math.sin(V89B.t*10))*5 : Math.sin(V89B.t*8)*1;
  }
}
function v89bVeThu(VBn){
  const now = typeof realT === 'number' ? realT : performance.now()/1000, dt = Math.max(0, Math.min(.05, now - V89B.t)); V89B.t = now;
  if(!V89B.thu.length) return;
  const yen = (typeof V70F === 'object' && V70F && V70F.q === 0) || (typeof RM === 'object' && RM && RM.matches);
  if(!yen) v89bBuoc(dt);
  const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; V89B.ve = true;
  try { for(const t of V89B.thu){ if(t.old) continue; if(t.x + t.w < VBn.x0 || t.x - t.w > VBn.x1 || t.y < VBn.y0 || t.y - t.h > VBn.y1 + 8) continue;
    ctx.fillStyle = 'rgba(40,30,20,.2)'; ctx.beginPath(); ctx.ellipse(t.x, t.y - 1, t.w*.34, Math.max(1.5, t.w*.07), 0, 0, 6.2832); ctx.fill();
    const y0 = t.y; t.y = y0 + (t.nhun || 0); V89B.d0(ctx, t, 2); t.y = y0; } } finally { V89B.ve = false; ctx.imageSmoothingEnabled = ys; }
}
// ---------- va chạm ----------
function v89bThem(b){ const G = V89B.grid, x0 = b.r ? b.x - b.r : b.x0, x1 = b.r ? b.x + b.r : b.x1, y0 = b.r ? b.y - b.r : b.y0, y1 = b.r ? b.y + b.r : b.y1;
  for(let gx = Math.floor(x0/V89B_CELL); gx <= Math.floor(x1/V89B_CELL); gx++) for(let gy = Math.floor(y0/V89B_CELL); gy <= Math.floor(y1/V89B_CELL); gy++){ const k = gx + ',' + gy; let a = G.get(k); if(!a) G.set(k, a = []); a.push(b); }
  V89B.n++; }
function v89bLuoi(){
  const A = typeof V83F === 'object' ? V83F.list : null, N = typeof V83N === 'object' ? V83N.list : null;
  if(V89B.grid && V89B.src === A && V89B.srcN === N) return V89B.grid;
  V89B.grid = new Map(); V89B.n = 0; V89B.src = A; V89B.srcN = N;
  if(A) for(const t of A){ if(t.nen || t.thu) continue;
    if(/^cay-/.test(t.k)) v89bThem({x: t.x, y: t.y - 4, r: Math.max(7, Math.min(13, t.w*.16))});
    else if(/hang-rao/.test(t.k)) v89bThem({x0: t.x - t.w/2, x1: t.x + t.w/2, y0: t.y - 9, y1: t.y + 1, rao: 1});
    else if(/^(chuong-|nha-|choi-|leu-|gian-hang-)/.test(t.k)) v89bThem({x0: t.x - t.w*.4, x1: t.x + t.w*.4, y0: t.y - t.h*.3, y1: t.y}); }
  if(N) for(const t of N){ if(t.tall && t.k !== 'hang-da') v89bThem({x: t.x, y: t.y - 4, r: t.k === 'cay-da' ? 14 : 9}); else if(t.k === 'da-lon') v89bThem({x: t.x, y: t.y - 5, r: 12}); }
  try { (V46T.deco || []).forEach(t => { if(t.k < 2) v89bThem({x: t.x, y: t.y - 4, r: 9}); }); } catch(e){}
  return V89B.grid;
}
function v89bTrong(b, x, y){ return b.r ? (x - b.x)**2 + (y - b.y)**2 < b.r*b.r : x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1; }
function v89bChan(ox, oy, nx, ny){
  const G = v89bLuoi(), a = G.get(Math.floor(nx/V89B_CELL) + ',' + Math.floor(ny/V89B_CELL)); if(!a) return false;
  const nhay = v89bNhay();
  for(const b of a){ if(!v89bTrong(b, nx, ny)) continue; if(b.rao && nhay) continue;
    if(v89bTrong(b, ox, oy)){ if(b.rao) continue; const cx = b.r ? b.x : (b.x0 + b.x1)/2, cy = b.r ? b.y : (b.y0 + b.y1)/2; if((nx - cx)**2 + (ny - cy)**2 >= (ox - cx)**2 + (oy - cy)**2) continue; }   // đang kẹt bên trong → cho đi ra
    return true; }
  return false;
}
(function v89bInit(){
  if(!V89B.on) return;
  // (1)+(2) vật Flow: bóng mỏng sát chân; thú không nướng vào nền
  if(typeof v83fDraw === 'function' && typeof v83fBuild === 'function'){
    V89B.d0 = v83fDraw;
    v83fDraw = function(g, t, lod){
      if(t.thu && !t.old && !V89B.ve) return;
      if(!t.bong || lod === 2 || t.thu) return V89B.d0(g, t, t.thu && t.old ? lod : 2);
      g.fillStyle = 'rgba(40,30,20,.18)'; g.beginPath(); g.ellipse(t.x, t.y - 1, t.w*.42, Math.max(1.5, Math.min(3.5, t.w*.05)), 0, 0, Math.PI*2); g.fill();
      return V89B.d0(g, t, 2);
    };
    const b0 = v83fBuild; v83fBuild = function(){ const was = V83F.list, L = b0.apply(this, arguments); if(L && L !== was){ try { v89bThu(L.concat(V83F.zo || [])); } catch(e){ console.warn('v89b thu', e); } } return L; };
    if(typeof v46Shore === 'function'){ const s0 = v46Shore; v46Shore = function(VBn){ const r = s0.apply(this, arguments); try { if(V46.on && !V46.sky) v89bVeThu(VBn); } catch(e){} return r; }; }
  }
  // (3) va chạm (chỉ khi đi bộ trên đảo, toạ độ đảo = x - V46E)
  const ganCM = () => { if(V89B.cm) return true; if(typeof canMove !== 'function' || typeof V46 !== 'object' || !V46.ready || typeof PLAYER === 'undefined' || !PLAYER) return false; V89B.cm = 1; const c0 = canMove;
    canMove = function(ox, oy, nx, ny){ let S = null, giu;
      if(v89bNhay() && typeof v78rS === 'function'){ try { S = v78rS(); if(S && S.ch && !S.ch[3]){ giu = S.ch[3]; S.ch[3] = true; } else S = null; } catch(e){ S = null; } }   // đang nhảy → qua được rào thấp v78r
      let r; try { r = c0(ox, oy, nx, ny); } finally { if(S) S.ch[3] = giu; }
      try { if(r && V46.on && !V46.sky && v46Raw(ox) && v46Raw(nx) && v89bChan(ox - V46E, oy, nx - V46E, ny)) return false; } catch(e){}
      return r; }; return true; };
  if(!ganCM()){ const iv = setInterval(() => { if(ganCM()) clearInterval(iv); }, 686); }   // gắn SAU khi v46/v78r đã bọc canMove (chúng bỏ qua lớp trong khi đi trên đảo)
  // (4) lối vào khu: cùng nền đá với đường đảo, viền mềm, không bo tròn đầu viền
  if(typeof v65cPath === 'function' && typeof v84wPat === 'function'){ const p0 = v65cPath;
    v65cPath = function(g, P, w, lod, sand){
      if(sand || lod >= 2 || P.length < 2 || typeof V84W !== 'object' || !V84W.ok || !V84W.on) return p0.apply(this, arguments);
      let pat = null; try { pat = v84wPat(g, 'duong-da'); } catch(e){} if(!pat) return p0.apply(this, arguments);
      const path = () => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
      g.lineJoin = 'round'; g.lineCap = 'butt'; path(); g.strokeStyle = 'rgba(74,52,40,.38)'; g.lineWidth = w + 4; g.stroke();
      g.lineCap = 'round'; path(); g.strokeStyle = pat; g.lineWidth = w; g.stroke();
    }; }
  window.V89B = V89B;
})();
