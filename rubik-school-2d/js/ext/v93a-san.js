// ================= v93 · 24 MÀN CỐT TRUYỆN CHƠI NGAY TRÊN CẢNH =================
// Đề: docs/v93-man-tren-canh/LENH-CODEX-v93.md · cổng: tools/build/kiem-v93.mjs · tắt: ?nov93 (màn chơi phủ kín màn hình như cũ).
// Cách làm: giữ nguyên bộ máy v78l (luật, dữ liệu, kỷ lục, lời hứa v78lStart). Khi V93.on:
//  - sân của màn được vẽ ngay trong lượt vẽ thế giới (móc v46ZoneCaches, trước khi vẽ người) tại V93.san = {x, y, w, h, T} (toạ độ đảo);
//  - nhân vật thật (PLAYER) là quân cờ của màn mê cung / đẩy khối / vượt chướng ngại;
//  - lớp phủ v78l chỉ còn dải nhỏ trên cùng + thẻ nhỏ cạnh nhân vật (CSS .v93), không nền tối;
//  - vuốt = đi 1 ô (giữ = đi tiếp), chạm ô = đi về phía ô đó, vuốt trên mặt Rubik = xoay hàng / cột.
const V93 = { on: !/[?&]nov93(&|$)/.test(location.search), PHI: 1.61803, san: null,
  act: false, sub: null, ox: 0, oy: 0, vw: 0, vh: 0, kieu: '', t0: 0, cam: null, giu: null, ptr: null, lap: 0 };
const V93_CSS = `
#v78lOv.v93{background:none;pointer-events:none;display:block}
#v78lOv.v93[hidden]{display:none}
#v78lOv.v93 .v78lMain,#v78lOv.v93 .v78lStage{display:contents}
#v78lOv.v93 #v78lCv,#v78lOv.v93 .v78lPad{display:none}
#v78lOv.v93 .v78lTop{position:absolute;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);max-width:62%;gap:6px;padding:4px 6px;border-radius:16px;background:rgba(255,253,247,.92);box-shadow:0 3px 0 rgba(0,0,0,.18);pointer-events:auto;color:#1d2233}
#v78lOv.v93 .v78lTop .v78lB{min-width:44px;min-height:44px;font-size:16px;padding:0 10px;background:#eef1f7;color:#1d2233;box-shadow:0 2px 0 rgba(0,0,0,.18)}
#v78lOv.v93 .v78lTitle{flex:0 1 auto;padding:0 6px}
#v78lOv.v93 .v78lTitle b{font-size:16px}
#v78lOv.v93 .v78lTitle span{display:none}
#v78lOv.v93 #v78lStat{left:50%;top:calc(max(6px,env(safe-area-inset-top)) + 58px);transform:translateX(-50%);white-space:nowrap;background:rgba(255,253,247,.92);color:#1d2233}
#v78lOv.v93 #v78lStat:empty{display:none}
#v78lOv.v93 .v78lCtl{position:absolute;right:max(10px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);padding:0;pointer-events:auto;flex:none}
#v78lOv.v93 .v78lMain.q .v78lCtl{right:calc(50% + 42px);width:min(330px,calc(50% - 52px));flex:none}
#v78lOv.v93:not([data-st="play"]) .v78lCtl{display:none}
#v78lOv.v93 .v78lQ{gap:6px;background:rgba(255,253,247,.95);border-radius:16px;padding:6px;box-shadow:0 3px 0 rgba(0,0,0,.18)}
#v78lOv.v93 .v78lQ p{font-size:16px;padding:4px 6px;background:none;color:#1d2233}
#v78lOv.v93 .v78lQ div{gap:6px}
#v78lOv.v93 .v78lQ button{min-height:44px;font-size:16px;background:#eef1f7}
#v78lOv.v93 .v78lQ button.ok{background:#3cb371}#v78lOv.v93 .v78lQ button.no{background:#e8413c}
#v78lOv.v93 #v78lCard{position:absolute;inset:auto;right:calc(50% + 42px);top:50%;transform:translateY(-50%);width:min(290px,calc(50% - 52px));padding:0;background:none;display:block;pointer-events:none}
#v78lOv.v93 #v78lCard[hidden]{display:none}
#v78lOv.v93 .v78lPan{width:100%;max-height:calc(100vh - 20px);padding:10px;border-radius:16px;box-shadow:0 4px 0 rgba(0,0,0,.18);pointer-events:auto;box-sizing:border-box}
#v78lOv.v93 .v78lPan h2{font-size:20px;margin:2px 0}
#v78lOv.v93 .v78lPan p{font-size:16px;margin:2px 0;line-height:1.3}
#v78lOv.v93 .v78lStars{font-size:26px;margin:0;letter-spacing:4px}
#v78lOv.v93 .v78lRow{margin-top:6px;gap:6px;bottom:-10px;padding:4px 0}
#v78lOv.v93 .v78lRow .v78lB{min-height:44px;font-size:16px;padding:0 10px}
#v78lOv.v93 .v78lSay canvas{width:48px;height:48px}
#v78lOv.v93 .v78lSay p{font-size:16px;padding:4px 6px}
#v78lOv.v93 .v78lList{grid-template-columns:repeat(4,1fr);gap:4px}
#v78lOv.v93 .v78lList button{min-height:44px}
@media (orientation:portrait){
  #v78lOv.v93 #v78lCard,#v78lOv.v93 .v78lMain.q .v78lCtl{right:auto;left:50%;top:calc(50% + 42px);transform:translateX(-50%);width:min(330px,calc(100% - 20px))}
  #v78lOv.v93 .v78lPan{max-height:calc(50vh - 52px)}
}
body.v93choi #v89Btn,body.v93choi #v89MapTab,body.v93choi [id^="v92"]{opacity:.382}
body.v93choi #v91Hoi{display:none}`;

// ---------- chọn chỗ đặt sân: đất trống gần nhất đủ rộng (cỏ, không đè khu, không đè đường) ----------
function v93Trong(x, y, w, h){
  try { const L = V46L;
    try { const G = v53cGeo('tower81'); if(x < G.x1 + 48 && x + w > G.x0 - 48 && y < G.y1 && y + h > G.y0 - 1600) return false; } catch(e){}   // Tháp Rubik 81 rất cao: không đặt sân sau lưng tháp (sẽ bị tháp che)
    try { for(const f of V64S_LAY){ const r = v64sAbs(f); if(x < r.x1 + 24 && x + w > r.x0 - 24 && y < r.y1 + 24 && y + h > r.y0 - (f.b ? 120 : 24)) return false; } } catch(e){}   // công trình trong khuôn viên trường (sân bóng rổ, ao cá, căn tin…)
    for(const p of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w/2, y + h/2]]) if(typeof v46Walk === 'function' && !v46Walk(p[0], p[1])) return false;
    if(typeof v83fTrong === 'function') return v83fTrong(x + w/2 - L.CX, y + h/2 - L.CY, w + 32, h + 32);
    for(let i = 0; i <= 4; i++) for(let j = 0; j <= 4; j++) if(v46ZoneNew(x + w*i/4, y + h*j/4)) return false;
    return true; } catch(e){ return true; }
}
function v93Tim(px, py, w, h, ax, ay){   // (ax, ay): điểm trong sân nên trùng chỗ nhân vật đang đứng
  const x0 = Math.round((px - ax)/16)*16, y0 = Math.round((py - ay)/16)*16;
  for(let r = 0; r <= 48; r++){ let best = null, bd = 1e18;
    for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){ if(Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = x0 + dx*32, y = y0 + dy*32, d = dx*dx + dy*dy; if(d < bd && v93Trong(x, y, w, h)){ best = [x, y]; bd = d; } }
    if(best) return best; }
  return [x0, y0];
}
function v93P(){ try { return v46Pos(PLAYER); } catch(e){ return [cam.x, cam.y]; } }
function v93Dat(nx, ny){ const P = PLAYER; if(!P) return; P.x = nx + V46E; P.y = ny; P._z = null; P.v46p = null; P.v46t = null; P.path = []; P._lx = P.x; P._ly = P.y; }
// ---------- trải sân cho chặng đang chơi (V78L.sub) ----------
function v93Trai(){
  const sub = V78L.sub; V93.sub = sub; if(!sub){ V93.san = null; return; }
  const S = sub.S, kieu = sub.cfg.type, cu = V93.san, p = cu ? [cu.x + cu.w/2, cu.y + cu.h/2] : v93P(), z = 1;
  let T = 32, vw, vh, gx, gy, w, h, ax, ay;
  if(kieu === 'quiz'){ T = 32; w = 5*T; h = 3*T; vw = w; vh = h; gx = 0; gy = 0; ax = cu ? w/2 : T; ay = cu ? h/2 : 2*T; }
  else if(kieu === 'rubik'){ T = 48; const n = S.n; vh = 140 + n*T; vw = Math.ceil((n*T + 106)/.62) + 8; const g = sub.M.geo(S, vw, vh); T = g.T; gx = g.gx; gy = g.gy; w = h = n*T; ax = cu ? gx + w/2 : g.px + n*g.pv/2; ay = cu ? gy + h/2 : vh + 6; }
  else { T = (S.w*48 <= cw/z - 40 && S.h*48 <= ch/z - 100) ? 48 : 32; w = S.w*T; h = S.h*T; vw = w + 8; vh = h + 44; gx = 4; gy = 40; ax = cu ? gx + w/2 : gx + (S.px + .5)*T; ay = cu ? gy + h/2 : gy + (S.py + .72)*T; }
  const o = v93Tim(p[0], p[1], vw, vh, ax, ay);
  V93.ox = o[0]; V93.oy = o[1]; V93.vw = vw; V93.vh = vh; V93.kieu = kieu; V93.t0 = performance.now();
  V93.san = {x:o[0] + gx, y:o[1] + gy, w, h, T};
  V78L.cw = vw; V78L.chh = vh; V78L.ver++;
  // chỗ đứng của nhân vật ở màn không dùng nhân vật làm quân cờ
  if(kieu === 'quiz') V93.giu = [V93.san.x + T, V93.san.y + 2*T]; else if(kieu === 'rubik'){ const g = sub.M.geo(S, vw, vh); V93.giu = [o[0] + g.px + S.n*g.pv/2, o[1] + vh + 6]; } else V93.giu = null;
  v93Giu(0);
}
function v93Luoi(){ return V93.kieu === 'maze' || V93.kieu === 'push' || V93.kieu === 'run'; }
// ---------- mỗi khung: giữ nhân vật trong sân + máy quay ----------
function v93Giu(dt){
  const s = V93.san, P = PLAYER; if(!s || !P) return;
  try { if(typeof keys === 'object') for(const k in keys) keys[k] = false; } catch(e){}
  try { if(typeof V70S === 'object' && V70S.pan) V70S.pan = null; if(typeof V78S === 'object' && V78S.cam) V78S.cam = null; followCam = false; } catch(e){}   // đang chơi màn thì không lia máy quay đi giới thiệu cảnh
  if(v93Luoi()){ const S = V93.sub.S, mv = Math.hypot(S.px - S.ax, S.py - S.ay) > .02;
    v93Dat(s.x + (S.ax + .5)*s.T + (S.bump || 0)*Math.sin(performance.now()*.06)*2, s.y + (S.ay + .72)*s.T);
    P.moving = mv; if(mv) P.walk = (P.walk || 0) + dt*10; if(S.face && 'dir' in P) P.dir = S.face < 0 ? -1 : 1; }
  else if(V93.giu){ v93Dat(V93.giu[0], V93.giu[1]); P.moving = false; if('dir' in P) P.dir = 1; }
  // máy quay: bám nhân vật nhưng giữ sân trong khung hình; thu nhỏ về 1 nếu sân không lọt
  const zs = [V93.cam ? V93.cam.z : cam.z, 1], vua = z => s.w <= cw/z - 24 && s.h <= ch/z - 96;
  const z = vua(zs[0]) ? zs[0] : Math.min(zs[0], 1); cam.z = z;
  const p = v93P(), cx = s.x + s.w/2, cy = s.y + s.h/2 - 16, rx = Math.max(0, (s.w - cw/z + 48)/2), ry = Math.max(0, (s.h - ch/z + 128)/2);
  let tx = Math.max(cx - rx, Math.min(cx + rx, p[0])), ty = Math.max(cy - ry, Math.min(cy + ry, p[1] - 20));
  if(V93.kieu === 'quiz'){ tx = p[0]; ty = p[1] - 20; }
  else if(V78L.st !== 'play' && V78L.dom && !V78L.dom.card.hidden && cw > ch) tx -= Math.min(170, cw*.2)/z;   // có thẻ bên trái: đẩy sân sang phải cho khỏi bị che
  const k = dt ? Math.min(1, dt*8) : 1; cam.x += (tx - cam.x)*k; cam.y += (ty - cam.y)*k; try { clampCam(); } catch(e){}
}
// ---------- vẽ sân trong lượt vẽ thế giới ----------
function v93VeQuiz(S, c, t){
  const P = v78lPal(), s = V93.san, T = s.T, w = s.w, h = s.h, sang = P.main === '#f4f2e8' ? '#ffffff' : P.main;
  for(let y = 0; y < h/T; y++) for(let x = 0; x < w/T; x++){ c.fillStyle = (x + y) & 1 ? P.floor2 : P.floor; c.fillRect(x*T, y*T, T, T); }
  const n = S.n, gap = Math.min(22, (w - 12)/n);
  for(let i = 0; i < n; i++){ const x = Math.round(w/2 + (i - (n - 1)/2)*gap), y = Math.round(T*.8), lit = S.lit.includes(i), cur = i === S.i, r = cur ? 8 : 6;
    c.fillStyle = cur ? '#1d2030' : P.wall; c.fillRect(x - r - 2, y - r - 2, 2*r + 4, 2*r + 4); c.fillStyle = lit ? sang : '#a7adb8'; c.fillRect(x - r, y - r, 2*r, 2*r); }
  if(S.ans && !S.lock){ const k = Math.max(0, S.left/S.sec); c.fillStyle = P.wall; c.fillRect(0, h - 6, w, 6); c.fillStyle = k > .38 ? '#3cb371' : '#ff8c2a'; c.fillRect(0, h - 6, Math.round(w*k), 6); }
  const ax = w - T, ay = T*2;   // người hỏi đứng đối diện
  if(S.boss) v78lShadow(c, ax, ay - T*.5, T*.5, V78L.si/((V78L.L.stages || []).length || 1), t, V78L.ch);
  else { c.fillStyle = P.wall; c.fillRect(ax - 3, ay - T*.7, 6, T*.7); c.fillStyle = P.top; c.fillRect(ax - T*.4, ay - T*1.4, T*.8, T*.8);
    c.fillStyle = sang; for(let i = 0; i < S.lit.length; i++){ c.fillRect(ax - T*.3 + (i % 3)*T*.22, ay - T*1.3 + Math.floor(i/3)*T*.22, 4, 4); } }
}
function v93Ve(){
  const s = V93.san, sub = V78L.sub; if(!V93.act || !s || !sub || sub !== V93.sub) return;
  const z = DPR*cam.z, t = performance.now(), a = Math.min(1, (t - V93.t0)/424), P = v78lPal(), kid = v78lKid;
  ctx.save();
  try { ctx.setTransform(z, 0, 0, z, Math.round(DPR*(cw/2 - cam.x*cam.z)), Math.round(DPR*(ch/2 - cam.y*cam.z))); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(s.x - 2, s.y + 4, s.w + 8, s.h + 4);
    ctx.fillStyle = P.wall; ctx.fillRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8);
    ctx.translate(V93.ox, V93.oy); V78L.dpr = Math.max(1, Math.round(z));
    if(V93.kieu === 'quiz') v93VeQuiz(sub.S, ctx, t/1000);
    else { if(v93Luoi()) v78lKid = function(){}; try { sub.M.draw(sub.S, ctx, V93.vw, V93.vh, t/1000); } finally { v78lKid = kid; } }
  } catch(e){ if(!V93.loi){ V93.loi = 1; console.warn('v93 vẽ', e); } }
  ctx.restore();
  try { if(PLAYER && PLAYER.visible && a >= 1) v46DrawRaw(PLAYER); } catch(e){}
}
// ---------- vào / rời màn ----------
function v93Vao(){
  if(V93.act) return; V93.act = true; V93.san = null; V93.sub = null;
  V93.cam = {z:cam.z, f:followCam}; followCam = false; document.body.classList.add('v93choi');
  try { if(typeof v91Dong === 'function') v91Dong(); } catch(e){}
}
function v93Roi(){
  if(!V93.act) return; V93.act = false; V93.san = null; V93.sub = null; V93.giu = null; V93.ptr = null; clearTimeout(V93.lap);
  if(V93.cam){ cam.z = V93.cam.z; followCam = true; V93.cam = null; try { clampCam(); } catch(e){} }
  if(PLAYER){ PLAYER.moving = false; if(PLAYER.controlled === false && typeof setControl === 'function'){ try { select(PLAYER, false); setControl(true); } catch(e){} } }
  document.body.classList.remove('v93choi');
}
// ---------- cử chỉ: vuốt / chạm ngay trên cảnh ----------
function v93Man(e){ const t = e.target; return V93.act && V78L.on && !(t && t.closest && t.closest('button,.v78lPan,.v78lQ,.v78lTop,[id^="v89"],[id^="v92"]')); }
function v93Ao(x, y){ return [cam.x + (x - cw/2)/cam.z - V93.ox, cam.y + (y - ch/2)/cam.z - V93.oy]; }   // màn hình → toạ độ ảo của màn
function v93Huong(dx, dy){
  const p = V93.ptr, sub = V78L.sub; if(!p || !sub || V78L.st !== 'play') return;
  if(V93.kieu === 'rubik'){ const s = V93.san, a = v93Ao(p.x, p.y), i = Math.floor((a[1] + V93.oy - s.y)/s.T), j = Math.floor((a[0] + V93.ox - s.x)/s.T), n = sub.S.n;
    if(dx && i >= 0 && i < n) sub.M.move(sub.S, {r:true, i, d:dx}); else if(dy && j >= 0 && j < n) sub.M.move(sub.S, {r:false, i:j, d:dy}); return; }
  v78lDir(dx, dy); clearTimeout(V93.lap); V93.lap = setTimeout(function rep(){ if(V93.ptr === p && V78L.st === 'play'){ v78lDir(dx, dy); V93.lap = setTimeout(rep, 140); } }, 262);
}
function v93Cham(e){
  if(!V93.on || !V93.act) return; const k = e.type;
  if(!v93Man(e)){ if(k === 'pointerup' || k === 'pointercancel'){ V93.ptr = null; clearTimeout(V93.lap); } return; }
  e.stopImmediatePropagation(); if(e.cancelable && k !== 'pointerdown' && k !== 'mousedown' && k !== 'click') e.preventDefault();
  if(k === 'pointerdown'){ V93.ptr = {x:e.clientX, y:e.clientY, id:e.pointerId, d:0}; return; }
  const p = V93.ptr; if(!p || (e.pointerId != null && e.pointerId !== p.id)) return;
  if(k === 'pointermove'){ if(p.d) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if(Math.hypot(dx, dy) > 22){ p.d = 1; if(Math.abs(dx) > Math.abs(dy)) v93Huong(dx > 0 ? 1 : -1, 0); else v93Huong(0, dy > 0 ? 1 : -1); } return; }
  if(k === 'pointerup'){ clearTimeout(V93.lap); V93.ptr = null; if(!p.d && V78L.st === 'play'){ const a = v93Ao(e.clientX, e.clientY); v78lTap(a[0], a[1]); } return; }
  if(k === 'pointercancel'){ clearTimeout(V93.lap); V93.ptr = null; }
}
// ---------- nối vào bộ máy v78l ----------
if(V93.on){
  const dom0 = v78lDom; v78lDom = function(){ const co = !!V78L.dom, d = dom0();
    if(!co){ const css = document.createElement('style'); css.id = 'v93Css'; css.textContent = V93_CSS; document.head.appendChild(css); d.ov.classList.add('v93');
      const b = document.createElement('button'); b.className = 'v78lB'; b.id = 'v93Goi'; b.setAttribute('aria-label', 'Gợi ý'); b.textContent = '?';
      b.onclick = () => { v78lSfx('click'); if(V78L.L) v78lMsg(V78L.L.hint, 4200); }; d.ov.querySelector('.v78lTop').appendChild(b); }
    return d; };
  const fit0 = v78lFit; v78lFit = function(){ if(V93.act && V93.san){ V78L.cw = V93.vw; V78L.chh = V93.vh; return; } return fit0(); };
  const open0 = v78lOpen; v78lOpen = function(L, opts, res){ v93Vao(); try { return open0(L, opts, res); } finally { if(!V78L.on) v93Roi(); } };
  const close0 = v78lClose; v78lClose = function(ok){ const r = close0(ok); if(!V78L.on) v93Roi(); return r; };
  const eu0 = extUpdate; extUpdate = function(dt){ const r = eu0(dt);
    if(V93.act){ try { const d = V78L.dom; if(d && d.ov.dataset.st !== V78L.st) d.ov.dataset.st = V78L.st;
        if(!V78L.on) v93Roi(); else { if(V78L.sub !== V93.sub) v93Trai(); v93Giu(Math.min(.05, +dt || .016)); } } catch(e){ if(!V93.loi2){ V93.loi2 = 1; console.warn('v93', e); } } }
    return r; };
  // vẽ sau nhà cửa và người (trước lớp ánh sáng) rồi vẽ lại nhân vật lên trên: sân không bao giờ bị toà nhà cao che mất
  const ww0 = v47wWorld; v47wWorld = function(){ const r = ww0.apply(this, arguments); v93Ve(); return r; };
  const how0 = v78lHowTo; v78lHowTo = function(type){ const t = how0(type); return V78L.touch ? t.replace('Vuốt trên sân hoặc bấm nút mũi tên để đi.', 'Vuốt để đi từng ô (giữ để đi tiếp), hoặc chạm vào ô muốn tới.').replace('Chạm mũi tên ở mép để xoay hàng hoặc cột', 'Vuốt ngang hoặc dọc trên mặt Rubik (hay chạm mũi tên ở mép) để xoay hàng, cột') : t; };
  if(typeof v91Hoi === 'function'){ const h0 = v91Hoi; v91Hoi = function(id){ return V93.act ? false : h0(id); }; }
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mousemove', 'mouseup', 'click', 'wheel'].forEach(k => window.addEventListener(k, v93Cham, {capture:true, passive:false}));
}
