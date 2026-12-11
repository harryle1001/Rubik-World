// v86d · NHỊP MỘT NGÀY kiểu nông trại chill (lõi Claude + nâng cấp kỹ thuật):
// - Sức: tối đa V86D_MAX (178 = φ-thang). Việc nông tốn sức theo bậc dụng cụ (2/3/5 — Fibonacci ≈ φ), gieo/thu/hái/trồng/cho ăn 1, vuốt ve/chơi 0,
//   câu được 1 con 3. Ăn (sự kiện v85:an) hồi sức. Hết sức KHÔNG ngất, KHÔNG phạt: chỉ không làm việc nặng được nữa, nhắc ăn hoặc đi ngủ.
// - Ngủ (E ở chòi ngủ cạnh 5 ruộng / khu houses / trong nhà, từ 18:00): màn tối 686 ms + nhạc ru → thẻ tổng kết ngày nét Flow ấm + gà gáy sáng nhẹ → 6:00 sáng hôm sau,
//   cây nông trại lớn thêm đúng 1 "ngày nông trại" (V85F.tt0 += V85F_NGAY, lưu PROF.v86.lech để tải lại vẫn giữ), sức đầy.
//   Thức quá 2:00 (không ở chế độ giờ thật ×1 / Dừng) → tự ngủ gật tại chỗ, sáng dậy sức 61.8 % — không mất tiền, không mất đồ.
// - Thùng bán (đặt tại V86D_CHO.thung cạnh 5 ruộng, sprite Flow): E ở thùng → chọn đồ trong túi có giá (gia > 0) bỏ vào; sáng hôm sau nhận tiền. Lấy lại được trước khi ngủ.
// - Nhịp "nông trại" ×86 (1 phút game = 0,7 s thật → 6:00–2:00 ≈ 14 phút): V25_MPS.x86; bật/tắt ở thẻ tổng kết hoặc __dbg("v86dNhip(1)").
// API: v86dSuc() → số · v86dDoiSuc(d, ly) · v86dNgu(gat) · v86dThung() mở thùng · V86D_CHO {thung, giuong} (dx, dy so với tâm đảo)
//      sự kiện 'v86:sang' {ngay, tien, gat} · 'v86:suc' {suc}. Lưu PROF.v86 = {suc, ngay, lech, sang, thung:{id:n}, nhip}. Tắt: ?nov86d
'use strict';
const V86D_PHI = 1.61803, V86D_MAX = 178, V86D_NGU_TU = 1080, V86D_GAT = 120, V86D_SANG = 360;
const V86D_CHO = {thung:[2112, -335], giuong:[2208, -322]};          // đất trống ngay dưới ruộng 5 & cạnh ruộng 3 (khu nong-trai-dao)
const V86D = {on:true, ap:false, profRef:null, appliedLech:0, nay:{ban:0, thu:0, ca:0, vat:0}, el:null, bar:null, busy:false, freeClock:false, t:0, sfxT:0};

// Đặt sprite Flow sẵn có cho thùng bán (chong-thung) & chòi ngủ (nha-go) trước khi v83fInit nạp atlas
if(!/[?&]nov86d/.test(location.search) && typeof v83fDat === 'function'){
  v83fDat('nong-trai-dao', [
    ['chong-thung', (V86D_CHO.thung[0] - 1860)/820, (V86D_CHO.thung[1] + 720)/840, {tu:'houses', s:1.25}],
    ['nha-go', (V86D_CHO.giuong[0] - 1860)/820, (V86D_CHO.giuong[1] + 720)/840, {tu:'lake', s:1.05}]
  ]);
}

// Bọc v76tInit (nếu có) để chỉ giữ giờ thật ×1 khi người chơi chưa bật nhịp nông trại / chưa ngủ / chưa chọn tốc độ khác
if(!/[?&]nov86d/.test(location.search) && typeof v76tInit === 'function'){
  const v86dV76t0 = v76tInit;
  v76tInit = function(){
    const si0 = window.setInterval;
    window.setInterval = function(fn, ms){
      if(ms === 1000 && /v76tMode0\s*\(\s*['"]x1['"]\s*\)/.test(String(fn))){
        return si0.call(window, () => {
          if(typeof paused !== 'undefined' && paused) paused = false;
          if(typeof V25 === 'object' && V25.mode !== 'x1' && !V86D.freeClock) try { v76tMode0('x1'); } catch(e){}
        }, ms);
      }
      return si0.apply(window, arguments);
    };
    try { return v86dV76t0.apply(this, arguments); } finally { window.setInterval = si0; }
  };
}

function v86dS(){
  if(typeof PROF === 'undefined' || !PROF) return null;
  const s = PROF.v86 || (PROF.v86 = {suc:V86D_MAX, ngay:1, lech:0, sang:-1, thung:{}, nhip:0});
  if(!s.thung) s.thung = {}; if(s.suc == null) s.suc = V86D_MAX; if(s.lech == null) s.lech = 0; return s;
}
function v86dLuu(){ try { saveProfile(); } catch(e){} }
function v86dSuc(){ const s = v86dS(); return s ? s.suc : V86D_MAX; }
function v86dNoi(t){ try { toast(t); } catch(e){} }
function v86dDoiSuc(d, ly){
  const s = v86dS(); if(!s || !d) return; const truoc = s.suc;
  s.suc = Math.max(0, Math.min(V86D_MAX, Math.round(s.suc + d)));
  if(s.suc !== truoc){ v86dVeBar(s.suc - truoc); try { window.dispatchEvent(new CustomEvent('v86:suc', {detail:{suc:s.suc, d, ly}})); } catch(e){} }
  if(d < 0 && truoc > V86D_MAX*.146 && s.suc <= V86D_MAX*.146) v86dNoi('😮‍💨 Hơi mệt rồi… ăn gì đó hoặc về ngủ nhé.');
}

// ---------- âm thanh nhẹ cho ngủ / sáng (gà gáy nhẹ) ----------
function v86dSfx(k){
  try { if(typeof ensureAC === 'function') ensureAC(); } catch(e){}
  try {
    if(typeof AC === 'undefined' || !AC || AC.state !== 'running') return;
    if(typeof V39S === 'object' && V39S.vol && !(V39S.vol.sfx > 0)) return;
    const out = typeof v39Bus === 'function' ? v39Bus() : AC.destination;
    const t = AC.currentTime + .02;
    const note = (f0, f1, dt0, dur, type, vol) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t + dt0);
      if(f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dt0 + dur);
      g.gain.setValueAtTime(.0001, t + dt0);
      g.gain.exponentialRampToValueAtTime(vol || .05, t + dt0 + .025);
      g.gain.exponentialRampToValueAtTime(.0001, t + dt0 + dur);
      o.connect(g); g.connect(out); o.start(t + dt0); o.stop(t + dt0 + dur + .03);
    };
    if(k === 'ngu'){
      // Giai điệu ru ngủ êm (E4 → C4 → A3)
      note(329.63, 329.63, 0, .24, 'sine', .045);
      note(261.63, 261.63, .19, .26, 'sine', .042);
      note(220.00, 196.00, .38, .36, 'triangle', .035);
      return;
    }
    if(k === 'gat'){
      note(392.00, 293.66, 0, .26, 'sine', .04);
      note(261.63, 220.00, .22, .32, 'triangle', .035);
      return;
    }
    if(k === 'sang'){
      // Gà gáy nhẹ êm tai ("ò ó o~") + chuông ban mai ấm
      note(523.25, 659.25, 0, .13, 'triangle', .042);
      note(659.25, 880.00, .14, .18, 'triangle', .048);
      note(783.99, 659.25, .34, .34, 'sine', .038);
      note(523.25, 523.25, .74, .22, 'sine', .032);
      note(659.25, 659.25, .86, .24, 'sine', .032);
      note(783.99, 783.99, .98, .34, 'sine', .035);
    }
  } catch(e){}
}

// ---------- 1. sức theo hành động ----------
function v86dGia(q){
  const a = q && q.a; if(!a || q.k !== 'lam') return 0; const id = String(a.id || q.id || ''), n = a.nhan || '';
  if(!/^[ogv]:/.test(id)) return 0;
  if(/^(Cuốc|Tưới|Lấp|Nhổ)/.test(n)){
    const cam = typeof v85bCamGoc === 'function' ? v85bCamGoc() : null;
    const b = cam && typeof v85bBac === 'function' ? v85bBac(cam) : 1;
    return [2, 3, 5][b - 1] || 2;
  }
  if(/^Vuốt ve|^Hố trồng cây/.test(n)) return 0;
  return 1;
}
function v86dBocStart(){
  if(typeof v85eStart !== 'function') return; const s0 = v85eStart;
  v85eStart = function(q){
    const c = V86D.on ? v86dGia(q) : 0;
    if(c > 0 && v86dSuc() < c){ v86dNoi('😴 Hết sức làm việc nặng rồi — ăn chút gì hoặc đi ngủ để mai làm tiếp nhé.'); return false; }
    const r = s0.apply(this, arguments);
    if(r !== false && c > 0) v86dDoiSuc(-c, 'lam');
    return r;
  };
}

// ---------- 2. thùng bán + giao diện nét Flow ấm ----------
function v86dGiaDo(id){ const d = typeof V85B === 'object' && V85B.do[id]; return d && d.gia > 0 && !d.dc ? d : null; }
function v86dTongThung(){ const s = v86dS(); let t = 0; if(s) for(const id in s.thung){ const d = v86dGiaDo(id); if(d) t += d.gia*s.thung[id]; } return t; }
function v86dBoVao(id, n){ const s = v86dS(); if(!s || !v86dGiaDo(id) || !n) return; if(typeof v85bBo === 'function' ? !v85bBo(id, n) : true) return; s.thung[id] = (s.thung[id] || 0) + n; v86dLuu(); }
function v86dLayRa(id){ const s = v86dS(); const n = s && s.thung[id]; if(!n) return; delete s.thung[id]; try { v85bThem(id, n, 1); } catch(e){} v86dLuu(); }
function v86dHinh(id, px){
  try { if(typeof v85bHinh === 'function') return v85bHinh(id, px); } catch(e){}
  const d = v86dGiaDo(id) || {};
  return `<span style="font-size:${Math.round(px*.75)}px;line-height:1">${d.ic || '📦'}</span>`;
}
function v86dCss(){
  if(document.getElementById('v86dCss')) return; const st = document.createElement('style'); st.id = 'v86dCss';
  st.textContent = `
#v86dBar{position:fixed;left:max(10px,env(safe-area-inset-left,0px));top:280px;z-index:42;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;transition:transform 262ms ease}
#v86dBar .v86d-tube{position:relative;width:18px;height:110px;border-radius:10px;background:linear-gradient(180deg,#2c1d11,#3d2918);border:2px solid #6b4a2a;box-shadow:0 0 0 2px #f5e2ba,0 4px 12px rgba(24,14,6,.42);overflow:hidden}
#v86dBar .v86d-fill{position:absolute;left:1px;right:1px;bottom:1px;border-radius:7px;background:linear-gradient(180deg,#ffe05d,#7bc950 55%,#4fa336);transition:height 262ms cubic-bezier(.2,.8,.2,1),background 262ms ease;box-shadow:inset 2px 0 0 rgba(255,255,255,.35)}
#v86dBar .v86d-tick{position:absolute;left:2px;right:2px;height:1px;background:rgba(255,248,230,.22);pointer-events:none}
#v86dBar.vua .v86d-fill{background:linear-gradient(180deg,#ffd23f,#f59f3b)}
#v86dBar.it .v86d-fill{background:linear-gradient(180deg,#ff9b6b,#e0503c);animation:v86dPulse 1.1s ease-in-out infinite}
#v86dBar .v86d-val{padding:2px 6px;border-radius:8px;background:rgba(59,42,26,.9);border:1.5px solid #c99d5e;color:#fff8e6;font:800 14px/1.2 Nunito,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.35)}
#v86dBar.it .v86d-val{border-color:#ff8a65;color:#ffd8cc}
#v86dBar.nay{animation:v86dNay 262ms cubic-bezier(.2,.8,.2,1)}
#v86dBar.hoi .v86d-tube{box-shadow:0 0 0 2px #ffe066,0 0 14px rgba(123,201,80,.75)}
.v86d-delta{position:absolute;left:44px;top:16px;padding:2px 6px;border-radius:8px;font:800 14px/1.1 Nunito,system-ui,sans-serif;white-space:nowrap;pointer-events:none;animation:v86dDelta 686ms ease-out forwards;text-shadow:0 1px 2px rgba(0,0,0,.55)}
.v86d-delta.tru{color:#ffd2b8;background:rgba(120,34,24,.82);border:1px solid #ff8a65}
.v86d-delta.cong{color:#e6ffd9;background:rgba(36,102,48,.85);border:1px solid #8be36b}
@keyframes v86dNay{50%{transform:scale(1.12)}}
@keyframes v86dPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.22)}}
@keyframes v86dDelta{0%{opacity:0;transform:translateY(6px) scale(.9)}20%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(-22px) scale(.96)}}
@media (orientation:portrait) and (max-width:540px){#v86dBar{top:122px}}
@media (orientation:landscape) and (max-height:500px){#v86dBar{top:112px}#v86dBar .v86d-tube{height:82px}}
@media (prefers-reduced-motion:reduce){#v86dBar,#v86dBar .v86d-fill,#v86dBar.it .v86d-fill,.v86d-delta{animation:none!important;transition:none!important}}

#v86dMan{position:fixed;inset:0;z-index:160;background:radial-gradient(circle at 50% 42%,#1c162b,#090710);opacity:0;transition:opacity 686ms ease;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:16px}
#v86dMan.mo{opacity:1;pointer-events:auto}
.v86dThe{position:relative;background:linear-gradient(180deg,#fff9ea,#f6e6c3);color:#3b2a1a;border:3px solid #5c3b1e;box-shadow:inset 0 0 0 2px #dfb97a,0 16px 42px rgba(0,0,0,.58);border-radius:16px;padding:22px 26px;width:min(92vw,424px);max-height:88dvh;overflow:auto;font:700 16px/1.618 Nunito,system-ui,sans-serif;animation:v86dCardPop 262ms cubic-bezier(.2,.8,.2,1)}
@keyframes v86dCardPop{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
.v86dHead{display:flex;align-items:center;gap:12px;margin-bottom:10px;padding-bottom:10px;border-bottom:2px solid #e0c38c}
.v86dBadge{width:46px;height:46px;flex:0 0 46px;border-radius:12px;display:grid;place-items:center;font-size:26px;background:linear-gradient(180deg,#ffe484,#f6b93b);border:2px solid #8a5a2b;box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
.v86dBadge.gat{background:linear-gradient(180deg,#d6c9f7,#9c87d6)}
.v86dThe h3{margin:0;font-size:24px;line-height:1.25;font-weight:800;color:#4a2b10}
.v86dSub{font-size:14px;color:#6e4b26;font-weight:700}
.v86dNote{background:rgba(255,255,255,.65);border:1.5px solid #e3c998;border-radius:10px;padding:8px 12px;margin:8px 0 12px;font-size:15px;color:#4b331b}
.v86dThe .r{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 4px;border-bottom:1px dashed #d8bc8b}
.v86dThe .r .l{display:flex;align-items:center;gap:8px;min-width:0}
.v86dThe .r b{font-variant-numeric:tabular-nums;color:#4a2b10}
.v86dThe .r.tong{border-bottom:0;margin-top:4px;padding:9px 10px;border-radius:10px;background:#fff1cc;border:1.5px solid #dfba6a;font-weight:800}
.v86dMeter{display:flex;align-items:center;gap:8px;margin:10px 0 4px;font-size:14px;color:#5c3b1e}
.v86dMeter i{flex:1;height:10px;border-radius:6px;background:#e4cfa6;border:1px solid #b58d52;overflow:hidden;display:block}
.v86dMeter i span{display:block;height:100%;background:linear-gradient(90deg,#7bc950,#ffd23f)}
.v86dBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.v86dThe button{min-height:44px;min-width:44px;border:2px solid #7d5126;border-radius:12px;background:linear-gradient(180deg,#ffe066,#f7be38);color:#3b2410;font:800 16px/1.2 Nunito,system-ui,sans-serif;padding:10px 16px;cursor:pointer;box-shadow:0 3px 0 #8a5a2b;transition:transform 162ms ease,filter 162ms ease}
.v86dThe button:hover{background:linear-gradient(180deg,#ffea8a,#f9ca54);filter:brightness(1.03)}
.v86dThe button:active{transform:translateY(2px);box-shadow:0 1px 0 #8a5a2b}
.v86dThe button.phu{background:linear-gradient(180deg,#fff3d6,#ead5a8);border-color:#9e784b;box-shadow:0 3px 0 #9e784b;font-size:14px;flex:1}
.v86dThe button.phu:hover{background:linear-gradient(180deg,#fff8e6,#f0dfb8)}

#v86dThung{position:fixed;inset:0;z-index:150;background:rgba(16,10,6,.62);display:flex;align-items:center;justify-content:center;padding:16px}
.v86dO{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;margin:8px 0 12px}
.v86dO button{margin:0;padding:8px 6px;min-height:76px;font-size:14px;background:#fffaf0;border:2px solid #cfa96e;box-shadow:0 2px 0 #b88c4f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.v86dO button:hover{background:#fff1cc;border-color:#9e6b2b}
.v86dO button span{font-size:14px;line-height:1.2}
#v86dHouseBtn{min-height:44px;padding:6px 14px;border-radius:10px;border:2px solid #7d5126;background:linear-gradient(180deg,#ffe066,#f7be38);color:#3b2410;font:800 14px Nunito,system-ui,sans-serif;cursor:pointer}
`; document.head.appendChild(st);
}
function v86dThung(){
  const s = v86dS(); if(!s) return; v86dCss(); let w = document.getElementById('v86dThung'); if(w) w.remove();
  w = document.createElement('div'); w.id = 'v86dThung'; const the = document.createElement('div'); the.className = 'v86dThe';
  the.setAttribute('role', 'dialog'); the.setAttribute('aria-label', 'Thùng bán'); w.appendChild(the); document.body.appendChild(w);
  const ve = () => {
    const tui = typeof PROF === 'object' && PROF.bag ? Object.keys(PROF.bag).filter(id => PROF.bag[id] > 0 && v86dGiaDo(id)) : [];
    const o = (id, n, f) => {
      const d = v86dGiaDo(id) || {}, b = document.createElement('button');
      b.type = 'button'; b.title = d.ten || id;
      b.innerHTML = `${v86dHinh(id, 30)}<span>${(d.ten || id).slice(0, 12)}</span><span style="color:#7d5126">×${n} · $${(d.gia || 0)*n}</span>`;
      b.onclick = f; return b;
    };
    the.innerHTML = `<div class="v86dHead"><div class="v86dBadge">📦</div><div><h3>Thùng bán</h3><div class="v86dSub">Sáng mai thương lái ghé lấy, tiền vào túi bạn</div></div></div>`;
    const h1 = document.createElement('div'); h1.innerHTML = `<b>Trong thùng · $${v86dTongThung()}</b> <small>(chạm để lấy lại)</small>`; the.appendChild(h1);
    const g1 = document.createElement('div'); g1.className = 'v86dO';
    for(const id in s.thung) g1.appendChild(o(id, s.thung[id], () => { v86dLayRa(id); ve(); }));
    if(!Object.keys(s.thung).length) g1.innerHTML = '<i style="grid-column:1/-1;font-size:14px;color:#7a5832">Thùng đang trống.</i>';
    the.appendChild(g1);
    const h2 = document.createElement('div'); h2.innerHTML = `<b>Trong túi</b> <small>(chạm: bỏ 1 · giữ: bỏ hết)</small>`; the.appendChild(h2);
    const g2 = document.createElement('div'); g2.className = 'v86dO';
    tui.forEach(id => {
      const b = o(id, PROF.bag[id], () => {}); let tm = 0, het = false;
      b.onpointerdown = () => { het = false; tm = setTimeout(() => { het = true; v86dBoVao(id, PROF.bag[id]); ve(); }, 424); };
      b.onpointerup = () => { clearTimeout(tm); if(!het){ v86dBoVao(id, 1); ve(); } };
      b.onpointerleave = () => clearTimeout(tm);
      g2.appendChild(b);
    });
    if(!tui.length) g2.innerHTML = '<i style="grid-column:1/-1;font-size:14px;color:#7a5832">Chưa có nông sản, cá hay món ăn nào bán được.</i>';
    the.appendChild(g2);
    const btns = document.createElement('div'); btns.className = 'v86dBtns';
    const dong = document.createElement('button'); dong.type = 'button'; dong.textContent = 'Xong'; dong.onclick = () => w.remove();
    btns.appendChild(dong); the.appendChild(btns);
  };
  ve(); w.onclick = e => { if(e.target === w) w.remove(); };
}

// ---------- 3. ngủ → sáng hôm sau ----------
function v86dDonTruocNgu(){
  try { const th = document.getElementById('v86dThung'); if(th) th.remove(); } catch(e){}
  try { if(typeof v85bDong === 'function') v85bDong(); } catch(e){}
  try { if(typeof openModal !== 'undefined' && openModal && typeof hideModal === 'function') hideModal(); } catch(e){}
  try { if(typeof V85E === 'object' && V85E.cur && typeof v85eEnd === 'function') v85eEnd(); } catch(e){}
  try { if(typeof PLAYER !== 'undefined' && PLAYER && typeof down === 'function' && down(PLAYER) && typeof v25StandUp === 'function') v25StandUp(PLAYER, true); } catch(e){}
}
function v86dQuaNuaDem(){   // giống lượt sang ngày của v25AfterSim + dọn concert/festival + thời tiết
  try { if(typeof concert !== 'undefined' && concert && typeof endConcert === 'function') endConcert(true); } catch(e){}
  try { if(typeof festival !== 'undefined' && festival && typeof endFestival === 'function') endFestival(true); } catch(e){}
  try { agents.forEach(a => { if(a.isPlayer) return; if(a.id !== 'nam') hide(a); a.controlled = false; }); } catch(e){}
  newDay(false); lastBrainMin = -1;
  try { if(SETTINGS.seasonDaily){ const s = SEASON_ORDER[((day % 4) + 4) % 4]; if(s !== season) setSeason(s, true); } } catch(e){}
  try { if(typeof V25 === 'object'){ V25.wslot = -1; if(typeof v25Weather === 'function') v25Weather(); } } catch(e){}
}
function v86dSetMode(m){
  V86D.freeClock = (m !== 'x1');
  try {
    if(typeof v76tMode0 === 'function') v76tMode0(m);
    else if(typeof v25Mode === 'function') v25Mode(m);
  } catch(e){}
  try { const ts = document.getElementById('stTScale'); if(ts) ts.value = m; } catch(e){}
}
function v86dNgu(gat){
  const s = v86dS(); if(!s || V86D.busy) return false;
  if(!gat && clock >= V86D_SANG && clock < V86D_NGU_TU){ v86dNoi('🌤️ Trời còn sáng — từ 18:00 mới đi ngủ được nhé.'); return false; }
  V86D.busy = true; v86dCss(); v86dDonTruocNgu();
  v86dSfx(gat ? 'gat' : 'ngu');
  let man = document.getElementById('v86dMan'); if(!man){ man = document.createElement('div'); man.id = 'v86dMan'; document.body.appendChild(man); }
  man.innerHTML = ''; requestAnimationFrame(() => man.classList.add('mo'));
  setTimeout(() => {
    const truocNuaDem = clock >= V86D_NGU_TU;
    try { if(typeof V25 === 'object' && V25.mode === 'x1') v86dSetMode(s.nhip ? 'x86' : 'x10'); } catch(e){}
    if(truocNuaDem) v86dQuaNuaDem();
    clock = V86D_SANG; lastBrainMin = -1;
    try { if(typeof runBrains === 'function') runBrains(); lastBrainMin = Math.floor(clock); } catch(e){}
    try { if(typeof updatePanel === 'function') updatePanel(); } catch(e){}
    // nông trại lớn thêm 1 ngày + cập nhật ngay mặt luống
    try {
      if(typeof V85F === 'object' && typeof V85F_NGAY === 'number'){
        V85F.tt0 += V85F_NGAY; s.lech = (s.lech || 0) + V85F_NGAY; V86D.appliedLech = s.lech;
        if(typeof v85fTick === 'function') v85fTick();
      }
    } catch(e){}
    // thùng bán
    let tien = 0; const ban = [];
    for(const id in s.thung){ const d = v86dGiaDo(id), n = s.thung[id]; if(d){ tien += d.gia*n; ban.push([id, d, n]); } }
    s.thung = {}; if(tien){ PROF.money += tien; try { renderProfHud(); } catch(e){} }
    s.suc = gat ? Math.round(V86D_MAX/V86D_PHI) : V86D_MAX; s.ngay = (s.ngay || 1) + 1; s.sang = day;
    const nay = V86D.nay; V86D.nay = {ban:0, thu:0, ca:0, vat:0};
    v86dLuu(); v86dVeBar(s.suc);
    v86dSfx('sang');
    try { window.dispatchEvent(new CustomEvent('v86:sang', {detail:{ngay:s.ngay, tien, gat:!!gat}})); } catch(e){}
    v86dTheSang(man, s, ban, tien, nay, gat);
  }, 686);
  return true;
}
function v86dTheSang(man, s, ban, tien, nay, gat){
  const the = document.createElement('div'); the.className = 'v86dThe';
  the.setAttribute('role', 'dialog'); the.setAttribute('aria-label', 'Tổng kết ngày mới');
  const mua = (typeof SEASONS === 'object' && SEASONS[season]) ? SEASONS[season].name : '';
  const pct = Math.round(100*s.suc/V86D_MAX);
  the.innerHTML =
    `<div class="v86dHead"><div class="v86dBadge ${gat ? 'gat' : ''}">${gat ? '🌙' : '☀️'}</div><div><h3>Ngày ${s.ngay} · Mùa ${mua}</h3><div class="v86dSub">06:00 · ${gat ? 'Ngủ gật khuya (61.8% sức)' : 'Sáng tinh mơ · Đầy sức!'}</div></div></div>` +
    `<div class="v86dNote">${gat ? 'Hôm qua bạn thức quá 02:00 nên ngủ gật tại chỗ — không mất đồ, không mất tiền.' : 'Một giấc ngủ sâu bên vườn cây. Sẵn sàng cho ngày mới trên đảo Rubik!'}</div>` +
    `<div class="r"><span class="l">🧺 Thu hoạch hôm qua</span><b>${nay.thu}</b></div>` +
    `<div class="r"><span class="l">🎣 Cá câu được</span><b>${nay.ca}</b></div>` +
    ban.map(([id, d, n]) => `<div class="r"><span class="l">${v86dHinh(id, 24)} ${d.ten} ×${n}</span><b>$${d.gia*n}</b></div>`).join('') +
    `<div class="r tong"><span class="l">💰 Tiền thùng bán</span><b>+$${tien}</b></div>` +
    `<div class="v86dMeter"><span>⚡ ${s.suc}/${V86D_MAX} (${pct}%)</span><i><span style="width:${pct}%"></span></i></div>`;
  const btns = document.createElement('div'); btns.className = 'v86dBtns';
  const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Ngày mới ☀️';
  const nhip = document.createElement('button'); nhip.type = 'button'; nhip.className = 'phu';
  const veNhip = () => { nhip.textContent = s.nhip ? '⏱️ Nhịp ×86: BẬT (14p/ngày)' : '⏱️ Nhịp ×86: tắt'; };
  veNhip(); nhip.onclick = () => { v86dNhip(!s.nhip); veNhip(); };
  ok.onclick = () => { man.classList.remove('mo'); setTimeout(() => { man.innerHTML = ''; V86D.busy = false; }, 686); };
  btns.appendChild(ok); btns.appendChild(nhip); the.appendChild(btns); man.appendChild(the); setTimeout(() => ok.focus(), 262);
}
function v86dNhip(on){
  const s = v86dS(); if(s){ s.nhip = on ? 1 : 0; v86dLuu(); }
  v86dSetMode(on ? 'x86' : 'x10');
  return 'nhịp nông trại ' + (on ? 'bật' : 'tắt');
}
function v86dBocNhip(){   // thêm chế độ x86 vào đồng hồ v25 + mở khoá v25Mode khi có v76t
  if(typeof V25_MPS !== 'object') return; V25_MPS.x86 = 86/60;
  if(typeof v25Mode === 'function'){
    v25Mode = function(m){
      const s = v86dS(); if(s && m !== 'x86' && m !== 'x1' && s.nhip){ s.nhip = 0; v86dLuu(); }
      if(s && m === 'x86' && !s.nhip){ s.nhip = 1; v86dLuu(); }
      if(s && m === 'x1' && s.nhip){ s.nhip = 0; v86dLuu(); }
      return v86dSetMode(m);
    };
  }
  const ts = document.getElementById('stTScale');
  if(ts && !ts.querySelector('option[value="x86"]')){
    const op = document.createElement('option'); op.value = 'x86'; op.textContent = '×86 (nhịp nông trại)'; ts.appendChild(op);
  }
  if(typeof v25AfterSim === 'function'){
    const a0 = v25AfterSim;
    v25AfterSim = function(){
      if(typeof V25 === 'object' && V25.mode === 'x86'){
        V25.mode = 'x30'; try { return a0.apply(this, arguments); } finally { V25.mode = 'x86'; }
      }
      return a0.apply(this, arguments);
    };
  }
}

// ---------- 4. thanh sức + vòng kiểm + vẽ chỉ báo thế giới ----------
function v86dVeBar(d){
  if(!V86D.bar){
    v86dCss(); const b = document.createElement('div'); b.id = 'v86dBar';
    b.innerHTML = '<div class="v86d-tube"><div class="v86d-fill"></div><span class="v86d-tick" style="bottom:25%"></span><span class="v86d-tick" style="bottom:50%"></span><span class="v86d-tick" style="bottom:75%"></span></div><div class="v86d-val">⚡178</div>';
    document.body.appendChild(b); V86D.bar = b;
  }
  const s = v86dS(), v = s ? s.suc : V86D_MAX, b = V86D.bar, pct = 100*v/V86D_MAX;
  b.style.display = s ? '' : 'none';
  b.querySelector('.v86d-fill').style.height = pct.toFixed(1) + '%';
  b.querySelector('.v86d-val').textContent = '⚡' + v;
  b.classList.toggle('it', v <= V86D_MAX*.146);
  b.classList.toggle('vua', v > V86D_MAX*.146 && v <= V86D_MAX*.382);
  if(d){
    b.classList.remove('nay', 'hoi'); void b.offsetWidth;
    b.classList.add(d > 0 ? 'hoi' : 'nay');
    const pop = document.createElement('span');
    pop.className = 'v86d-delta ' + (d > 0 ? 'cong' : 'tru');
    pop.textContent = (d > 0 ? '+' : '') + d;
    b.appendChild(pop);
    setTimeout(() => pop.remove(), 700);
  }
}
function v86dDrawWorld(){
  if(!V86D.on || typeof V46L !== 'object' || typeof cam === 'undefined' || cam.z < .35) return;
  const cx = V46L.CX, cy = V46L.CY;
  const [tx, ty] = [cx + V86D_CHO.thung[0], cy + V86D_CHO.thung[1]];
  const [gx, gy] = [cx + V86D_CHO.giuong[0], cy + V86D_CHO.giuong[1]];
  // Nếu tắt lớp Flow (?nov83f), vẽ dự phòng thùng gỗ & chòi nhỏ
  if(typeof V83F !== 'object' || !V83F.on){
    ctx.fillStyle = '#7a4b24'; ctx.fillRect(tx - 15, ty - 24, 30, 22);
    ctx.strokeStyle = '#4a2b10'; ctx.lineWidth = 2; ctx.strokeRect(tx - 15, ty - 24, 30, 22);
    ctx.fillStyle = '#b97b42'; ctx.fillRect(tx - 17, ty - 26, 34, 6);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(gx - 24, gy - 42, 48, 40);
    ctx.fillStyle = '#c45b33'; ctx.beginPath(); ctx.moveTo(gx - 28, gy - 42); ctx.lineTo(gx, gy - 64); ctx.lineTo(gx + 28, gy - 42); ctx.closePath(); ctx.fill();
  }
  const tong = v86dTongThung();
  if(tong > 0 && typeof inVB === 'function' && inVB(tx, ty)){
    ctx.save(); ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center';
    const label = '📦 $' + tong, w = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(59,42,26,.86)'; ctx.fillRect(Math.round(tx - w/2), Math.round(ty - 52), Math.round(w), 18);
    ctx.fillStyle = '#ffe066'; ctx.fillText(label, tx, ty - 39);
    ctx.restore();
  }
  if((clock >= V86D_NGU_TU || clock < V86D_SANG) && typeof inVB === 'function' && inVB(gx, gy)){
    const pulse = .55 + .35*Math.sin(realT*2.6);
    ctx.save();
    ctx.fillStyle = `rgba(255,214,102,${(pulse*.45).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(gx + 10, gy - 26, 16, 0, Math.PI*2); ctx.fill();
    ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('💤', gx, gy - 76 - Math.sin(realT*2)*3);
    ctx.restore();
  }
}
function v86dTick(){
  if(!V86D.on) return; const s = v86dS(); if(!s) return;
  if(V86D.profRef !== s){ V86D.profRef = s; V86D.ap = false; V86D.appliedLech = 0; }
  if(!V86D.ap){
    V86D.ap = true;
    try {
      const delta = (s.lech || 0) - V86D.appliedLech;
      if(delta && typeof V85F === 'object'){ V85F.tt0 += delta; V86D.appliedLech = s.lech; }
    } catch(e){}
    if(s.sang < 0) s.sang = day;
    if(s.nhip) try { if(typeof V25 !== 'object' || V25.mode !== 'x86') v86dSetMode('x86'); } catch(e){}
    v86dVeBar(0);
  }
  // thức quá 2:00 (đã qua nửa đêm kể từ lần dậy) → ngủ gật
  try { if(!V86D.busy && V25.mode !== 'x1' && V25.mode !== 'stop' && day > s.sang && clock >= V86D_GAT && clock < V86D_SANG) v86dNgu(true); } catch(e){}
}
function v86dDiem(){
  if(typeof V46L !== 'object' || !V46L.CX) return []; const out = [], p = (k) => [V46L.CX + V86D_CHO[k][0], V46L.CY + V86D_CHO[k][1]];
  const [tx, ty] = p('thung'), [gx, gy] = p('giuong');
  out.push({x:tx, y:ty, r:42, kieu:'lam', ic:'📦', id:'v86:thung', nhan:'Thùng bán' + (v86dTongThung() ? ' ($' + v86dTongThung() + ')' : ''), chay:() => v86dThung()});
  if(clock >= V86D_NGU_TU || clock < V86D_SANG) out.push({x:gx, y:gy, r:48, kieu:'lam', ic:'🛏️', id:'v86:ngu', nhan:'Đi ngủ', chay:() => v86dNgu(false)});
  return out;
}
function v86dHookHouse(){
  if(typeof openHouse !== 'function') return;
  const oh0 = openHouse;
  openHouse = function(h){
    const r = oh0.apply(this, arguments);
    try {
      v86dCss();
      const row = document.querySelector('#mHouse .row');
      if(row){
        let b = document.getElementById('v86dHouseBtn');
        if(!b){ b = document.createElement('button'); b.id = 'v86dHouseBtn'; b.type = 'button'; row.appendChild(b); }
        b.textContent = (clock >= V86D_NGU_TU || clock < V86D_SANG) ? '🛏️ Ngủ tới sáng' : '🛏️ Nghỉ ngơi (từ 18:00)';
        b.onclick = () => v86dNgu(false);
      }
    } catch(e){}
    return r;
  };
}
function v86dInit(){
  if(/[?&]nov86d/.test(location.search)){ V86D.on = false; return; }
  v86dBocNhip(); v86dBocStart(); v86dHookHouse();
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(VBn){ const r = w0.apply(this, arguments); try { v86dDrawWorld(); } catch(e){} return r; };
  }
  if(typeof v85ActNguon === 'function') v85ActNguon(v86dDiem);
  // Lối đi thoáng giữa hàng nhà 2 và 3 trong khu houses (canMove=true, cách cửa >= 46px để không bị NEAR_DOOR che)
  if(typeof v85Act === 'function') v85Act({khu:'houses', u:.462, v:.726, r:44, kieu:'lam', ic:'🛏️', nhan:'Về nhà ngủ', dk:() => clock >= V86D_NGU_TU || clock < V86D_SANG, chay:() => v86dNgu(false)});
  window.addEventListener('v85:an', e => { const a = e.detail && +e.detail.an || 0; v86dDoiSuc(Math.max(13, a), 'an'); });
  window.addEventListener('v85:thu', () => { V86D.nay.thu++; });
  window.addEventListener('v85:cau', () => { V86D.nay.ca++; v86dDoiSuc(-3, 'cau'); });
  window.addEventListener('keydown', e => {
    if(e.code === 'Escape'){
      const th = document.getElementById('v86dThung');
      if(th){ e.preventDefault(); e.stopImmediatePropagation(); th.remove(); }
    }
  }, true);
  setInterval(v86dTick, 1000);
}
if(typeof v83fInit === 'function'){ const v86dPrev = v83fInit; v83fInit = function(){ const r = v86dPrev.apply(this, arguments); try { v86dInit(); } catch(e){ console.warn('v86d', e); } return r; }; }
