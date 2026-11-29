// ================= v76g · ĐI CHƠI CÙNG NHAU: ĐI THEO BẠN, TỚI CHỖ BẠN, RỦ BẠN, VẪY TAY =================
// Chủ game: "làm sao nhiều người online cùng lúc có thể chạy theo nhau đi chơi đây đó, khám phá thế giới cùng nhau".
// - Nút "👥 n bạn online" (chỉ hiện khi có người) → danh sách bạn → bảng hành động cho từng bạn.
// - Chạm vào nhân vật bạn trên bản đồ (hoặc tên trong danh sách cũ) cũng mở bảng đó.
// - 🚶 Đi theo: nhân vật tự chạy theo bạn (dùng đúng cách đi thường nên không xuyên tường); kẹt hoặc quá xa thì tự tới gần bạn.
// - ✨ Tới chỗ bạn · 📣 Rủ bạn tới đây · 👋 Vẫy tay: gửi qua kênh sự kiện của phòng (room.emit 'v76g').
// Tên toàn cục tiền tố v76g / V76G.
const V76G = {fol:null, folN:'', last:null, stuckT:0, wave:{}, sheet:null, chip:null, list:null, on:false};
function v76gPeers(){ return ((typeof ONLINE !== 'undefined' && ONLINE.peers) || []).filter(p => p.presence && p.presence.n); }
function v76gPeer(id){ return v76gPeers().find(p => p.peer === id) || null; }
const v76gName = p => String((p && p.presence && p.presence.n) || 'Bạn').slice(0, 20);
function v76gEmit(d){ try { if(ONLINE.room) ONLINE.room.emit('v76g', Object.assign({v:1, from:ONLINE.myPeer || '', n:PROF ? PROF.name : 'Bạn'}, d)).catch(() => {}); } catch(e){} }
function v76gBusy(){ return (typeof V50 !== 'undefined' && V50.open) || (typeof V51A !== 'undefined' && V51A.open) || !PLAYER || !PLAYER.visible; }
function v76gStopKeys(){ try { keys.up = keys.down = keys.left = keys.right = false; } catch(e){} }

// ---------- tới chỗ bạn ----------
function v76gGoTo(p){
  const pr = p && p.presence; if(!pr || pr.x == null){ toast(`${v76gName(p)} chưa vào bản đồ.`); return; }
  if(v76gBusy()){ toast('Hãy ra ngoài bản đồ chính trước rồi mới tới chỗ bạn nhé.'); return; }
  try { if(PLAYER.boat && typeof leaveBoat === 'function') leaveBoat(PLAYER); } catch(e){}
  try { if(PLAYER.mount && typeof dismount === 'function') dismount(PLAYER, true); } catch(e){}
  PLAYER.x = +pr.x - 26; PLAYER.y = +pr.y + 8; PLAYER.path = []; PLAYER.queue = []; PLAYER.cur = null; PLAYER.moving = false;
  try { followCam = true; cam.x = PLAYER.x; cam.y = PLAYER.y; if(typeof clampCam === 'function') clampCam(); } catch(e){}
  try { if(typeof v70fBurst === 'function') v70fBurst(PLAYER.x, PLAYER.y - 20); } catch(e){}
  toast(`✨ Đã tới chỗ ${v76gName(p)}!`);
}
// ---------- đi theo ----------
function v76gFollow(p){
  if(!p) return; if(v76gBusy()){ toast('Hãy ra ngoài bản đồ chính trước rồi mới đi theo bạn nhé.'); return; }
  V76G.fol = p.peer; V76G.folN = v76gName(p); V76G.last = null; V76G.stuckT = 0;
  v76gEmit({k:'fol', to:p.peer}); toast(`🚶 Đang đi theo ${V76G.folN}. Bấm "Dừng" hoặc tự di chuyển để thôi.`); v76gChip();
}
function v76gUnfollow(msg){ if(!V76G.fol) return; V76G.fol = null; v76gStopKeys(); if(msg) toast(msg); v76gChip(); }
function v76gTick(){
  if(!V76G.fol) return; const p = v76gPeer(V76G.fol);
  if(!p){ v76gUnfollow(`${V76G.folN} đã rời game.`); return; }
  if(v76gBusy() || openModal) { v76gStopKeys(); return; }
  const pr = p.presence; if(pr.x == null) return; const dx = +pr.x - PLAYER.x, dy = +pr.y - PLAYER.y, d = Math.hypot(dx, dy);
  if(d > 1400){ v76gGoTo(p); return; }                                   // quá xa (bạn vừa vào nhà, bay, dịch chuyển): tới luôn
  if(d < 55){ v76gStopKeys(); V76G.stuckT = 0; V76G.last = null; return; }
  const now = performance.now(), k = Math.max(Math.abs(dx), Math.abs(dy))*.4;
  if(V76G.dt && now < V76G.dt.until){ const v = V76G.dt.v; keys.left = v[0] < 0; keys.right = v[0] > 0; keys.up = v[1] < 0; keys.down = v[1] > 0; }   // đang lách vật cản
  else { keys.left = dx < -k; keys.right = dx > k; keys.up = dy < -k; keys.down = dy > k; }
  // không nhích được: lách sang ngang (lần lượt hai phía); kẹt lâu: tới thẳng chỗ bạn
  const mv = V76G.pos ? Math.hypot(PLAYER.x - V76G.pos[0], PLAYER.y - V76G.pos[1]) : 99; V76G.pos = [PLAYER.x, PLAYER.y];
  if(mv < .5 && !(V76G.dt && now < V76G.dt.until)){ V76G.blk = (V76G.blk || 0) + 1; if(V76G.blk > 5){ V76G.blk = 0; V76G.side = -(V76G.side || 1); const h = Math.abs(dx) > Math.abs(dy);
    V76G.dt = {until:now + 700, v:h ? [Math.sign(dx)*.0 , V76G.side] : [V76G.side, 0]}; } } else if(mv >= .5) V76G.blk = 0;
  if(!V76G.last){ V76G.last = {d, t:now}; return; }
  if(V76G.last.d - d > 25){ V76G.last = {d, t:now}; return; }
  if(now - V76G.last.t > 5000 && d > 160){ V76G.last = null; v76gGoTo(p); }
}
// ---------- nhận sự kiện ----------
function v76gOnMsg(m){
  const d = m && (m.data || m); if(!d || d.v !== 1) return; const me = ONLINE.myPeer;
  if(d.to && d.to !== me) return; if(d.from && d.from === me) return; const n = String(d.n || 'Bạn').slice(0, 20);
  if(d.k === 'wave'){ V76G.wave[d.from] = performance.now() + 3500; toast(`👋 ${n} vẫy tay chào bạn!`); }
  else if(d.k === 'fol') toast(`🚶 ${n} đang đi theo bạn. Cùng khám phá nhé!`);
  else if(d.k === 'call') v76gCallCard(d.from, n);
}
function v76gCallCard(from, n){
  let c = document.getElementById('v76gCall'); if(c) c.remove();
  c = document.createElement('div'); c.id = 'v76gCall'; c.className = 'v76gBox';
  c.innerHTML = '<p class="v76gT"></p><div class="v76gRow"><button type="button" class="v76gGo">✨ Tới ngay</button><button type="button" class="v76gNo">Để sau</button></div>';
  c.querySelector('.v76gT').textContent = `📣 ${n} rủ bạn tới chơi cùng!`;
  c.querySelector('.v76gGo').onclick = () => { c.remove(); v76gGoTo(v76gPeer(from)); };
  c.querySelector('.v76gNo').onclick = () => c.remove();
  stage.appendChild(c); setTimeout(() => { if(c.isConnected) c.remove(); }, 20000);
}
// ---------- giao diện ----------
function v76gSheet(p){
  v76gClose(); if(!p) return; const s = document.createElement('div'); s.id = 'v76gSheet'; s.className = 'v76gBox';
  const pr = p.presence || {}, where = (typeof R !== 'undefined' && R[pr.rg]) ? R[pr.rg].name : '';
  s.innerHTML = '<div class="v76gH"><b></b><button type="button" class="v76gX" aria-label="Đóng">✕</button></div><p class="v76gW"></p><div class="v76gGrid">' +
    '<button type="button" data-a="fol">🚶 Đi theo bạn</button><button type="button" data-a="go">✨ Tới chỗ bạn</button><button type="button" data-a="call">📣 Rủ bạn tới đây</button><button type="button" data-a="wave">👋 Vẫy tay</button></div>';
  s.querySelector('b').textContent = `${v76gName(p)} · Lv ${+pr.l || 1}`; s.querySelector('.v76gW').textContent = where ? `Đang ở: ${where}` : 'Đang online';
  if(V76G.fol === p.peer){ const b = s.querySelector('[data-a="fol"]'); b.textContent = '✋ Thôi đi theo'; b.dataset.a = 'unfol'; }
  s.querySelector('.v76gX').onclick = v76gClose;
  s.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; v76gClose();
    if(a === 'fol') v76gFollow(p); else if(a === 'unfol') v76gUnfollow('Đã thôi đi theo.'); else if(a === 'go') v76gGoTo(p);
    else if(a === 'call'){ v76gEmit({k:'call', to:p.peer}); toast(`📣 Đã rủ ${v76gName(p)} tới chỗ bạn.`); }
    else if(a === 'wave'){ v76gEmit({k:'wave', to:p.peer}); toast(`👋 Đã vẫy tay chào ${v76gName(p)}.`); } });
  stage.appendChild(s); V76G.sheet = s;
}
function v76gClose(){ ['v76gSheet', 'v76gList'].forEach(id => { const e = document.getElementById(id); if(e) e.remove(); }); V76G.sheet = null; }
function v76gListOpen(){
  v76gClose(); const ps = v76gPeers(); const s = document.createElement('div'); s.id = 'v76gList'; s.className = 'v76gBox';
  s.innerHTML = '<div class="v76gH"><b>👥 Bạn đang online</b><button type="button" class="v76gX" aria-label="Đóng">✕</button></div><div class="v76gL"></div>';
  s.querySelector('.v76gX').onclick = v76gClose; const L = s.querySelector('.v76gL');
  if(!ps.length){ const e = document.createElement('p'); e.className = 'v76gW'; e.textContent = 'Chưa có ai khác online. Rủ bạn bè mở game cùng lúc nhé!'; L.appendChild(e); }
  ps.forEach(p => { const b = document.createElement('button'); b.type = 'button'; const pr = p.presence, where = (typeof R !== 'undefined' && R[pr.rg]) ? R[pr.rg].name : 'đang online';
    b.textContent = `${v76gName(p)} · Lv ${+pr.l || 1} · ${where}`; b.onclick = () => { try { locatePeer0(p); } catch(e){} v76gSheet(p); }; L.appendChild(b); });
  stage.appendChild(s);
}
function v76gChip(){
  const n = v76gPeers().length; let c = V76G.chip;
  if(!c){ c = V76G.chip = document.createElement('button'); c.type = 'button'; c.id = 'v76gChip'; c.onclick = () => { if(V76G.fol) v76gUnfollow('Đã thôi đi theo.'); else v76gListOpen(); }; stage.appendChild(c); }
  c.hidden = !n && !V76G.fol; c.classList.toggle('fol', !!V76G.fol);
  c.textContent = V76G.fol ? `✋ Dừng đi theo ${V76G.folN}` : `👥 ${n} bạn online`;
}
// vẫy tay: vẽ 👋 trên đầu bạn
const v76gOS0 = onlineSprites;
onlineSprites = function(sp){
  v76gOS0(sp); const now = performance.now();
  (ONLINE.peers || []).forEach(p => { const id = String(p.peer).replace(/^raw:/, ''), w = V76G.wave[id]; if(!w || w < now) return; const S = V76O.st[p.peer]; if(!S) return;
    sp.push({y:S.y + 1, f:() => { ctx.font = '22px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👋', S.x + Math.sin(now/120)*3, S.y - 74); ctx.textAlign = 'left'; }}); });
};
// bấm tên trong danh sách cũ: vẫn soi camera như trước + mở bảng
const locatePeer0 = locatePeer;
locatePeer = function(p){ locatePeer0(p); v76gSheet(p); };

function v76gInit(){
  const css = document.createElement('style');
  css.textContent = `.v76gBox{position:absolute;z-index:60;left:50%;transform:translateX(-50%);top:84px;width:min(92vw,380px);background:rgba(16,22,48,.95);color:#fff;border:2px solid #26c6da;border-radius:16px;padding:12px 14px;font:600 16px Nunito,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)}
.v76gH{display:flex;align-items:center;justify-content:space-between;gap:8px}.v76gH b{font-size:18px}.v76gX{background:none;border:0;color:#fff;font-size:20px;min-width:44px;min-height:44px;cursor:pointer}
.v76gW,.v76gT{margin:4px 0 10px;font-size:16px;color:#cfe9ff}.v76gGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.v76gBox button[data-a],.v76gL button,.v76gRow button{min-height:48px;border-radius:12px;border:0;background:#1f6feb;color:#fff;font:700 16px Nunito,system-ui,sans-serif;cursor:pointer;padding:6px 10px}
.v76gL{display:flex;flex-direction:column;gap:8px;max-height:50vh;overflow:auto}.v76gL button{text-align:left;background:#243a6b}
.v76gRow{display:flex;gap:8px}.v76gRow button{flex:1}.v76gNo{background:#4a5574!important}
#v76gChip{position:absolute;z-index:55;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));min-height:44px;padding:6px 16px;border-radius:22px;border:2px solid #26c6da;background:rgba(16,22,48,.9);color:#fff;font:700 16px Nunito,system-ui,sans-serif;cursor:pointer}
#v76gChip.fol{background:#e8590c;border-color:#ffd23f}`;
  document.head.appendChild(css);
  // kênh sự kiện: gắn khi phòng sẵn sàng
  const hook = setInterval(() => { if(typeof ONLINE !== 'undefined' && ONLINE.room && ONLINE.room.on && !V76G.on){ V76G.on = true; try { ONLINE.room.on('v76g', v76gOnMsg); } catch(e){} clearInterval(hook); } }, 1000);
  setInterval(() => { try { v76gTick(); } catch(e){} }, 100);
  setInterval(() => { try { v76gChip(); } catch(e){} }, 1500);
  // tự di chuyển (phím thật / cần điều khiển) → thôi đi theo
  addEventListener('keydown', e => { if(V76G.fol && e.isTrusted && KEYMAP[e.code] && !openModal) v76gUnfollow('Bạn tự đi rồi, thôi đi theo nhé.'); }, true);
  const joy = document.getElementById('mJoy'); if(joy) joy.addEventListener('pointerdown', e => { if(V76G.fol && e.isTrusted) v76gUnfollow('Bạn tự đi rồi, thôi đi theo nhé.'); }, true);
  // chạm vào nhân vật bạn trên bản đồ → mở bảng
  cvs.addEventListener('pointerdown', e => { const ps = v76gPeers(); if(!ps.length || openModal) return; const r = cvs.getBoundingClientRect(); let w; try { w = toWorld(e.clientX - r.left, e.clientY - r.top); } catch(x){ return; }
    const hit = ps.find(p => { const pr = p.presence; if(pr.x == null) return false; const S = V76O.st[p.peer], pts = [[+pr.x, +pr.y]]; if(S) pts.push([S.x, S.y]); const R2 = V76O.st['raw:' + p.peer]; if(R2 && typeof V46E !== 'undefined') pts.push([R2.x + V46E, R2.y]);
      return pts.some(q => Math.abs(w[0] - q[0]) < 22 && w[1] > q[1] - 50 && w[1] < q[1] + 8); });
    if(hit){ e.stopImmediatePropagation(); e.preventDefault(); v76gSheet(hit); } }, true);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v76g = {V76G, v76gSheet, v76gListOpen, v76gFollow, v76gGoTo, v76gOnMsg, v76gChip};
}
