// ================= v79k · PHÍM: SPACE = NHẢY · E = VÀO NHÀ / LEO THANG CÂY THẦN KỲ / CHƠI XÍCH ĐU =================
// Chủ game: "Bỏ khi bấm dấu cách là dừng lại. Dấu cách là nhảy lên. E là vào nhà. Chỗ cầu thang cây thần kỳ bấm E là leo được.
// Xích đu bấm E là chơi." Tên toàn cục tiền tố v79k / V79K.
// - Space trong thế giới: nhân vật bật lên (≈0,42 s), không còn tạm dừng hay bấm nhầm nút đang được chọn trên màn hình.
//   Đang có hội thoại, màn chơi, bảng, ô gõ chữ… thì Space vẫn làm việc cũ của chỗ đó.
// - E: gần chân thang dây Cây Thần Kỳ → leo lên nhà trên cây (E lần nữa hoặc đi → leo xuống);
//   gần xích đu dưới cành trái → ngồi đu (E lần nữa hoặc đi → xuống). Còn lại: vào nhà/cửa như cũ.
// - Điện thoại: thêm nút ⤒ (nhảy) cạnh nút E; nút E cũng leo thang / ngồi xích đu.
const V79K = {z:0, jt:-1, JT:.42, JH:30, mode:'', climbK:0, climbDir:0, raf:0, last:0, swAmp:.3, hintT:0, upH:0};

// ---------- độ cao vẽ nhân vật (nhảy / leo thang) ----------
function v79kZ(){ return V79K.z || 0; }
const v79kDB0 = drawBody;
drawBody = function(a, swim){
  if(typeof PLAYER !== 'undefined' && a === PLAYER){
    if(V79K.mode === 'swing' && !V79K.inSeat) return;                 // đang ngồi xích đu: vẽ ở ghế (v66tSwing), không vẽ dưới đất
    if(V79K.mode === 'ladder' && !V79K.inTree) return;                // đang leo thang: vẽ sau thân cây (v66tDraw) để không bị tán/thang che
    const z = v79kZ(); if(z > .5){ ctx.save(); ctx.translate(0, -z); try { return v79kDB0.apply(this, arguments); } finally { ctx.restore(); } }
  }
  return v79kDB0.apply(this, arguments);
};
// tên trên đầu nâng theo
if(typeof v72Lift === 'function'){ const lf0 = v72Lift; v72Lift = function(a){ return lf0(a) + ((typeof PLAYER !== 'undefined' && a === PLAYER) ? v79kZ() : 0); }; }

// ---------- trạng thái: có đang ở ngoài thế giới, điều khiển được không ----------
function v79kWorld(){
  if(typeof openModal !== 'undefined' && openModal) return false;
  if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible || !PLAYER.controlled) return false;
  if(typeof V78L !== 'undefined' && V78L.st && V78L.st !== 'off') return false;
  if(typeof V70S !== 'undefined' && V70S.ui && V70S.ui.dlg && !V70S.ui.dlg.hidden && V70S.ui.dlg.offsetParent !== null) return false;
  if(document.getElementById('v78fTitle')) return false;
  if((typeof V50 !== 'undefined' && V50.open) || (typeof V51A !== 'undefined' && V51A.open) || (typeof V51T !== 'undefined' && V51T.open) || (typeof V52LC !== 'undefined' && V52LC.open)) return false;
  // có lớp phủ lớn (che ≥ 60% màn hình) ở giữa màn hình → không phải đang ở thế giới; thẻ nhỏ, thông báo thì bỏ qua
  let c = document.elementFromPoint(innerWidth/2, innerHeight/2);
  while(c && c !== cvs && c !== document.body && c.id !== 'stage'){ const r = c.getBoundingClientRect(); if(r.width >= innerWidth*.6 && r.height >= innerHeight*.6) return false; c = c.parentElement; }
  return true;
}
function v79kFree(){ return !PLAYER.boat && !PLAYER.flying && !PLAYER.v16fly && !PLAYER.mount && !PLAYER.cycling && !PLAYER.inSub && !(typeof down === 'function' && down(PLAYER)); }

// ---------- nhảy ----------
function v79kJump(){
  if(!v79kWorld() || V79K.mode || V79K.jt >= 0) return false;
  if(!v79kFree()){ try { toast('Xuống xe / thú cưỡi / thuyền rồi mới nhảy được nhé.'); } catch(e){} return false; }
  V79K.jt = 0; v79kLoop(); try { if(typeof v78fSfx === 'function') v78fSfx('whoosh'); else blipSfx(620); } catch(e){}
  return true;
}

// ---------- Cây Thần Kỳ: thang + xích đu ----------
function v79kTree(){ return typeof v66tReady === 'function' && v66tReady() && typeof v66tGeo === 'function' ? v66tGeo() : null; }
function v79kNear(){
  const G = v79kTree(); if(!G || typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible) return '';
  const p = v46Pos(PLAYER);
  if(Math.hypot(p[0] - G.ladder[0], p[1] - G.ladder[1]) < 90) return v79kWorld() ? 'ladder' : '';
  if(Math.abs(p[0] - G.swing[0]) < 120 && Math.abs(p[1] - (G.swing[1] + 239)) < 80) return v79kWorld() ? 'swing' : '';   // dưới ghế xích đu (tính theo điểm treo, không theo lúc ghế đang đu)
  return '';
}
function v79kSeat(G){ const a = Math.sin((typeof realT === 'number' ? realT : 0)*1.25)*V79K.swAmp, Ls = 225; return [G.swing[0] + Math.sin(a)*Ls, G.swing[1] + Math.cos(a)*Ls]; }
function v79kPlace(nx, ny){ const o = v46ToOld(nx, ny); PLAYER.x = o[0]; PLAYER.y = o[1]; PLAYER.path = []; PLAYER.queue = []; PLAYER.cur = null; }
function v79kStop(){ try { keys.up = keys.down = keys.left = keys.right = false; } catch(e){} }
function v79kLadder(){
  const G = v79kTree(); if(!G) return;
  V79K.upH = Math.max(200, G.ladder[1] - (G.sy + (V66T_TH.y + 6)*2));   // từ chân thang tới sàn nhà trên cây
  v79kStop(); v79kPlace(G.ladder[0], G.ladder[1] + 4); PLAYER.dir = 1;
  V79K.mode = 'ladder'; V79K.climbDir = 1; v79kLoop();
  try { toast('🪜 Đang leo lên nhà trên cây… (bấm E hoặc đi để xuống)'); } catch(e){}
}
function v79kSwing(){
  const G = v79kTree(); if(!G) return;
  v79kStop(); V79K.mode = 'swing'; V79K.swT = 0; v79kLoop();
  try { toast('🪢 Đu thôi! Bấm E hoặc đi để xuống xích đu.'); if(typeof v78fSfx === 'function') v78fSfx('pop'); } catch(e){}
}
function v79kLeave(){
  if(V79K.mode === 'ladder'){ if(V79K.climbDir >= 0){ V79K.climbDir = -1; try { toast('🪜 Leo xuống…'); } catch(e){} } return; }
  if(V79K.mode === 'swing'){ V79K.mode = ''; V79K.swAmp = .3; const G = v79kTree(); if(G){ const s = v79kSeat(G); v79kPlace(s[0], s[1] + 26); } try { followCam = true; } catch(e){} }
}
// xích đu: đu mạnh hơn khi có người ngồi + vẽ người trên ghế
if(typeof v66tSwing === 'function'){
  v66tSwing = function(G, t){
    const a = Math.sin(t*1.25)*V79K.swAmp, Ls = 225, top = G.swing, sx = top[0] + Math.sin(a)*Ls, sy = top[1] + Math.cos(a)*Ls;
    ctx.fillStyle = '#24130b'; for(const o of [-20, 20]){ ctx.strokeStyle = '#24130b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(top[0] + o, top[1]); ctx.lineTo(sx + o, sy); ctx.stroke(); ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(top[0] + o - 1, top[1]); ctx.lineTo(sx + o - 1, sy); ctx.stroke(); }
    if(V79K.mode === 'swing' && typeof PLAYER !== 'undefined' && PLAYER){   // người ngồi: vẽ trước mép ghế
      ctx.save(); ctx.translate(Math.round(sx), Math.round(sy + 6)); ctx.rotate(a*.6); V79K.inSeat = true;
      try { const m = PLAYER.moving; PLAYER.moving = false; drawBody(PLAYER, false); PLAYER.moving = m; } catch(e){} V79K.inSeat = false; ctx.restore(); }
    ctx.fillStyle = '#24130b'; ctx.fillRect(Math.round(sx - 28), Math.round(sy - 2), 56, 12); ctx.fillStyle = '#b97a45'; ctx.fillRect(Math.round(sx - 26), Math.round(sy), 52, 8); ctx.fillStyle = '#d99a5c'; ctx.fillRect(Math.round(sx - 26), Math.round(sy), 52, 2);
    if(v66tSe() === 'dong'){ ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(sx - 26), Math.round(sy - 3), 52, 3); }
  };
}

// thang: vẽ người chơi SAU cây (cây xếp lớp theo gốc nên sẽ che người đang ở trên cao)
if(typeof v66tDraw === 'function'){
  const td0 = v66tDraw; v66tDraw = function(){ const r = td0.apply(this, arguments);
    if(V79K.mode === 'ladder' && typeof PLAYER !== 'undefined' && PLAYER){ try { const q = v46Pos(PLAYER); ctx.save(); ctx.translate(Math.round(q[0]), Math.round(q[1])); V79K.inTree = true; drawBody(PLAYER, false); } catch(e){} V79K.inTree = false; ctx.restore(); }
    return r; };
}
// ---------- vòng cập nhật (chỉ chạy khi đang nhảy / leo / đu) ----------
function v79kLoop(){ if(V79K.raf) return; V79K.last = performance.now(); V79K.raf = requestAnimationFrame(v79kStep); }
function v79kStep(now){
  V79K.raf = 0; const dt = Math.max(0, Math.min(.05, (now - V79K.last)/1000)); V79K.last = now; let more = false;
  if(V79K.jt >= 0){ V79K.jt += dt; const k = V79K.jt/V79K.JT; if(k >= 1){ V79K.jt = -1; V79K.z = 0; try { if(typeof v78fSfx === 'function') v78fSfx('drop'); } catch(e){} } else { V79K.z = Math.sin(Math.PI*k)*V79K.JH; more = true; } }
  if(V79K.mode === 'ladder'){
    const G = v79kTree(); more = true;
    if(!G){ V79K.mode = ''; V79K.z = 0; }
    else {
      V79K.climbK = Math.max(0, Math.min(1, V79K.climbK + V79K.climbDir*dt/2.2));
      V79K.z = V79K.climbK*V79K.upH; PLAYER.moving = V79K.climbDir !== 0 && V79K.climbK > 0 && V79K.climbK < 1; if(PLAYER.moving) PLAYER.walk = (PLAYER.walk || 0) + dt*8;
      try { followCam = false; const q = v46Pos(PLAYER); cam.x += (q[0] - cam.x)*.15; cam.y += (q[1] - V79K.z*.85 - cam.y)*.15; } catch(e){}
      if(V79K.climbK >= 1 && V79K.climbDir > 0){ V79K.climbDir = 0; try { toast('🏡 Đã lên nhà trên cây! Ngắm toàn cảnh nhé. Bấm E hoặc đi để xuống.'); if(typeof v78fSfx === 'function') v78fSfx('sparkle'); } catch(e){} }
      if(V79K.climbK <= 0 && V79K.climbDir < 0){ V79K.mode = ''; V79K.z = 0; V79K.climbDir = 0; PLAYER.moving = false; try { followCam = true; } catch(e){} more = false; }
    }
  }
  if(V79K.mode === 'swing'){
    const G = v79kTree(); more = true;
    if(!G){ V79K.mode = ''; }
    else { V79K.swAmp += (.62 - V79K.swAmp)*Math.min(1, dt*.8); const s = v79kSeat(G); v79kPlace(s[0], s[1] + 4); PLAYER.moving = false;
      try { followCam = false; const q = v46Pos(PLAYER); cam.x += (q[0] - cam.x)*.1; cam.y += (q[1] - 60 - cam.y)*.1; } catch(e){} }
  }
  if(!V79K.mode && V79K.swAmp > .3){ V79K.swAmp = Math.max(.3, V79K.swAmp - dt*.15); more = true; }
  if(more) v79kLoop();
}

// ---------- phím ----------
function v79kKey(e){
  const tg = e.target && e.target.tagName; if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (e.target && e.target.isContentEditable)) return;
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.code === 'Space'){
    if(!v79kWorld()) return;                                              // hội thoại / màn chơi / bảng: để Space làm việc cũ
    e.preventDefault(); e.stopImmediatePropagation();                     // không tạm dừng, không bấm lại nút đang được chọn
    try { if(document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); } catch(x){}
    if(!e.repeat) v79kJump(); return;
  }
  if(e.code === 'KeyE'){
    if(V79K.mode){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) v79kLeave(); return; }
    const n = v79kNear(); if(!n) return;                                   // không gần thang/xích đu → E vào nhà như cũ
    if(typeof NEAR_DOOR !== 'undefined' && NEAR_DOOR) return;              // đang đứng trước cửa thì ưu tiên vào cửa
    e.preventDefault(); e.stopImmediatePropagation(); if(e.repeat) return;
    if(n === 'ladder') v79kLadder(); else v79kSwing(); return;
  }
  if(V79K.mode && /^(Arrow|Key[WASD]$)/.test(e.code) && typeof KEYMAP !== 'undefined' && KEYMAP[e.code]){ e.preventDefault(); e.stopImmediatePropagation(); v79kLeave(); }
}
// đang leo/đu thì không đi
if(typeof canMove === 'function'){ const cm0 = canMove; canMove = function(ox, oy, nx, ny){ if(V79K.mode && typeof PLAYER !== 'undefined' && PLAYER && ox === PLAYER.x && oy === PLAYER.y) return false; return cm0(ox, oy, nx, ny); }; }

function v79kInit(){
  setPaused = function(){ paused = false; };                               // Space không còn tạm dừng (giữ cả khi bản cũ gán lại)
  window.addEventListener('keydown', v79kKey, true);
  // điện thoại: nút E cũng leo thang / đu xích đu; thêm nút ⤒ nhảy
  const be = document.getElementById('mBtnE');
  if(be){ be.addEventListener('click', e => { if(V79K.mode){ e.stopImmediatePropagation(); v79kLeave(); return; } const n = v79kNear(); if(n && !(typeof NEAR_DOOR !== 'undefined' && NEAR_DOOR)){ e.stopImmediatePropagation(); n === 'ladder' ? v79kLadder() : v79kSwing(); } }, true);
    if(!document.getElementById('mBtnJump')){ const j = document.createElement('button'); j.id = 'mBtnJump'; j.className = 'mbtn'; j.type = 'button'; j.setAttribute('aria-label', 'Nhảy'); j.textContent = '⤒';
      j.addEventListener('click', e => { e.preventDefault(); v79kJump(); }); be.parentNode.insertBefore(j, be.nextSibling); } }
  // gợi ý khi đứng gần thang / xích đu
  setInterval(() => { try { const n = v79kNear(); if(n && !V79K.mode && performance.now() - V79K.hintT > 20000){ V79K.hintT = performance.now(); toast(n === 'ladder' ? '🪜 Bấm E để leo lên nhà trên cây.' : '🪢 Bấm E để chơi xích đu.'); } } catch(e){} }, 700);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v79k = {V79K, v79kJump, v79kLadder, v79kSwing, v79kLeave, v79kNear, v79kWorld};
}
