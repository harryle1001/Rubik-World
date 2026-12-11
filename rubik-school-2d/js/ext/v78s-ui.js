// ================= v78s · CỐT TRUYỆN CHƯƠNG 3/3: giao diện — bản đồ chọn chương (6 mặt màu), thẻ tiêu đề chương, nút chơi màn, bảng nhiệm vụ, chân dung bạn đồng hành =================
// Tỉ lệ vàng: chữ 16/26/42 · khoảng cách 6/10/16/26/42 · bố cục 61.8/38.2 · thời lượng 162/262/424 ms. Chạm ≥ 44px. Chữ Nunito ≥ 16px.
function v78sCss(){ return `
#v78sMap,#v78sCard{font-family:Nunito,sans-serif}
#v78sMap[hidden],#v78sCard[hidden],#v78sAct[hidden]{display:none!important}
#v78sMap{position:fixed;inset:0;z-index:118;display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));background:radial-gradient(120% 90% at 50% 0%,rgba(40,52,110,.92),rgba(8,11,28,.96));color:#fff;animation:v78sIn .262s ease-out}
@keyframes v78sIn{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:none}}
#v78sMap .v78sPg{width:min(1040px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;padding:16px;border-radius:16px;background:rgba(14,19,44,.82);border:2px solid rgba(255,210,63,.55);box-shadow:0 26px 60px rgba(0,0,0,.55)}
#v78sMap .v78sHd{display:flex;align-items:center;gap:10px;margin:0 0 6px}
#v78sMap h2{margin:0;font:900 26px/1.15 Nunito,sans-serif;letter-spacing:.2px}
#v78sMap .v78sX{margin-left:auto;flex:none;min-width:44px;min-height:44px;border-radius:12px;border:2px solid rgba(255,255,255,.5);background:rgba(255,255,255,.08);color:#fff;font:900 18px Nunito,sans-serif;cursor:pointer}
#v78sMap .v78sSub{margin:0 0 16px;font-size:16px;font-weight:700;color:#cfd8ff}
#v78sMap .v78sBody{display:grid;gap:16px}
@media (min-width:700px){#v78sMap .v78sBody{grid-template-columns:1.618fr 1fr;align-items:start}}
#v78sMap .v78sFace{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px;border-radius:14px;background:#0b0e1c;border:3px solid #000;box-shadow:inset 0 0 0 2px #2a3050}
@media (max-width:520px){#v78sMap .v78sFace{grid-template-columns:repeat(2,1fr)}}
#v78sMap .v78sT{position:relative;min-height:104px;border-radius:10px;border:3px solid #000;padding:10px 34px 8px 10px;text-align:left;cursor:pointer;color:var(--ink);background:linear-gradient(160deg,rgba(255,255,255,.35),rgba(255,255,255,0) 42%),var(--c);box-shadow:inset 0 -6px 0 rgba(0,0,0,.18);font-family:Nunito,sans-serif;display:flex;flex-direction:column;gap:2px;transition:transform .162s}
#v78sMap .v78sT:hover{transform:translateY(-2px)}#v78sMap .v78sT.sel{outline:4px solid #fff;outline-offset:2px}
#v78sMap .v78sT.lock{color:#fff;background:linear-gradient(rgba(12,14,30,.7),rgba(12,14,30,.7)),var(--c)}#v78sMap .v78sT.lock strong,#v78sMap .v78sT.lock b,#v78sMap .v78sT.lock span{text-shadow:0 1px 0 #000}
#v78sMap .v78sT.gray:not(.lock){filter:saturate(.35) brightness(.92)}
#v78sMap .v78sT b{font:900 16px Nunito,sans-serif;opacity:.8}#v78sMap .v78sT strong{font:900 18px/1.2 Nunito,sans-serif}
#v78sMap .v78sT span{margin-top:auto;font:800 16px Nunito,sans-serif}
#v78sMap .v78sT i{position:absolute;top:8px;right:10px;font-style:normal;font-size:18px}
#v78sMap .v78sD{border-radius:14px;background:#f6ecd2;color:#2b1a10;border:3px solid #000;box-shadow:0 0 0 3px var(--c);padding:16px}
#v78sMap .v78sD h3{margin:0;font:900 20px/1.2 Nunito,sans-serif}#v78sMap .v78sD p{margin:6px 0 10px;font-size:16px;font-weight:700;opacity:.8}
#v78sMap .v78sL{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;padding:10px 0;border-top:2px dashed rgba(43,26,16,.25)}
#v78sMap .v78sL div{font:800 16px/1.3 Nunito,sans-serif}#v78sMap .v78sL small{display:block;font-size:16px;font-weight:700;opacity:.7}
#v78sMap .v78sL .v78sSt{letter-spacing:2px;color:#c98a00}
#v78sMap .v78sL button{min-width:88px;min-height:44px;border-radius:12px;border:3px solid #2b1a10;background:#ffd23f;color:#2b1a10;font:900 16px Nunito,sans-serif;cursor:pointer;box-shadow:0 3px 0 #2b1a10}
#v78sMap .v78sL button:disabled{background:#d9d0b8;box-shadow:none;cursor:default;opacity:.8}
#v78sMap .v78sBar{display:grid;grid-template-columns:1.618fr 1fr;gap:10px;margin-top:16px}
#v78sMap .v78sBar button{min-height:52px;border-radius:14px;border:3px solid #000;font:900 17px Nunito,sans-serif;cursor:pointer;background:#fff;color:#1b1b1b}
#v78sMap .v78sBar .go{background:#ffd23f;box-shadow:0 4px 0 #000}
#v78sCard{position:fixed;inset:0;z-index:121;display:grid;place-items:center;cursor:pointer;text-align:center;color:#fff;padding:26px;background:radial-gradient(circle,rgba(8,12,30,.68),rgba(8,12,30,.92));animation:v78sCardA 2.8s ease-in-out forwards}
#v78sCard .k{font:900 16px Nunito,sans-serif;letter-spacing:4px;color:var(--c);text-shadow:0 2px 0 #000}
#v78sCard .t{font:900 clamp(26px,7vw,42px)/1.15 Nunito,sans-serif;margin:10px 0 16px;text-shadow:0 4px 0 #0b1028;animation:v78sZ 2.8s ease-out}
#v78sCard .f{display:inline-flex;gap:6px}#v78sCard .f i{width:26px;height:26px;border:3px solid #0b1028;border-radius:5px;background:#3a4060}
#v78sCard .g{margin-top:16px;font-size:16px;font-weight:800;opacity:.85}
@media (max-height:480px){#v78sCard{align-items:start;padding:max(68px,calc(env(safe-area-inset-top) + 64px)) 26px 86px}#v78sCard .t{font-size:clamp(24px,6vw,34px);margin:6px 0 10px}#v78sCard .g{margin-top:10px}}
body:has(#v78sCard:not([hidden]),#v70sCard:not([hidden]),#v70sDlg:not([hidden])) :is(#v70eGo,#v53cEnter,#v78rGo,#v66tGo,#v67lGoStage,#v78sAct){opacity:0!important;pointer-events:none!important}
@keyframes v78sCardA{0%{opacity:0}10%{opacity:1}85%{opacity:1}100%{opacity:0}}@keyframes v78sZ{0%{transform:scale(.85)}22%{transform:scale(1)}}
#v78sAct{position:fixed;left:50%;transform:translateX(-50%);bottom:max(26px,calc(env(safe-area-inset-bottom) + 16px));z-index:60;display:grid;gap:10px;width:min(420px,calc(100% - 32px));font-family:Nunito,sans-serif}
body.v32phone #v78sAct{bottom:calc(env(safe-area-inset-bottom) + 112px);width:min(320px,calc(100% - 120px))}
#v70sDlg .v70sWho i{font-size:16px}@media (max-width:560px),(max-height:430px){#v70sDlg .v70sWho i{display:none}}
#v78sAct button{min-height:52px;border-radius:26px;border:3px solid #000;background:var(--c,#ffd23f);color:#111;font:900 17px/1.2 Nunito,sans-serif;padding:6px 16px;cursor:pointer;box-shadow:0 4px 0 #000,0 10px 26px rgba(0,0,0,.35);animation:v78sPulse 1.6s ease-in-out infinite}
@keyframes v78sPulse{50%{transform:translateY(-2px);box-shadow:0 6px 0 #000,0 0 26px var(--c,#ffd23f)}}
body:not(.v32phone) #v70sPill.v78{display:none!important}
body.v32phone #v70sPill.v78{transform:translateY(58px)}
#v70sPill.v78 small{font-size:16px;line-height:1.15}#v70sPill.v78 span{font-size:16px}
#mtrackList li.v78sTrk{cursor:pointer;border-radius:8px;background:rgba(255,210,63,.16);box-shadow:inset 3px 0 0 #ffd23f;padding:4px 6px;margin-bottom:4px;min-height:44px;display:flex;flex-direction:column;justify-content:center}
#mtrackList li.v78sTrk small{color:#ffd23f;font-weight:900}
@media (prefers-reduced-motion:reduce){#v78sAct button,#v78sCard .t,#v78sMap{animation:none}}
`; }

// ---------- chân dung bạn đồng hành (thêm vào khung thoại v70s, vẽ một lần) ----------
function v78sXamCv(){
  const c = document.createElement('canvas'); c.width = c.height = 30; const g = c.getContext('2d'), s = v78sSt(), happy = s.ch.length >= 5, sq = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const body = happy ? '#dfe6f2' : '#9aa3b2', dark = happy ? '#b9c3d6' : '#727a89';
  sq(6, 12, 18, 12, body); sq(4, 15, 22, 8, body); sq(8, 9, 6, 4, body); sq(15, 8, 8, 5, body); sq(4, 21, 22, 2, dark); sq(7, 23, 4, 3, dark); sq(19, 23, 4, 3, dark);
  sq(10, 15, 3, 4, '#2b2f3a'); sq(17, 15, 3, 4, '#2b2f3a'); sq(11, 15, 1, 1, '#fff'); sq(18, 15, 1, 1, '#fff');
  if(happy){ sq(12, 20, 6, 1, '#2b2f3a'); sq(11, 19, 1, 1, '#2b2f3a'); sq(18, 19, 1, 1, '#2b2f3a'); sq(8, 18, 2, 1, '#ffb3c7'); sq(20, 18, 2, 1, '#ffb3c7'); sq(25, 7, 2, 2, '#fff'); sq(3, 10, 1, 1, '#fff'); }
  else { sq(12, 21, 6, 1, '#2b2f3a'); sq(11, 22, 1, 1, '#2b2f3a'); sq(18, 22, 1, 1, '#2b2f3a'); sq(20, 19, 1, 2, '#8fd0ff'); }
  return c;
}
function v78sCast(){
  if(typeof V70S_PEOPLE === 'undefined') return;
  for(const k in V78S_CAST){ if(!V70S_PEOPLE[k]) V70S_PEOPLE[k] = {n:V78S_CAST[k].n, ic:V78S_CAST[k].ic, c:V78S_CAST[k].c, L:V78S_CAST[k].L}; }
  if(typeof v70sWho === 'function'){ const w0 = v70sWho; v70sWho = function(who){ const C = V78S_CAST[who]; if(C) return {n:C.n, ic:C.ic, c:C.c, s:C.s}; return w0.apply(this, arguments); }; }
  if(typeof v70sPortrait === 'function'){ const p0 = v70sPortrait; v70sPortrait = function(who){ if(who === 'xam'){ const k = 'xam' + (v78sSt().ch.length >= 5 ? 1 : 0); if(V70S_POR[k] === undefined){ try { V70S_POR[k] = v78sXamCv().toDataURL(); } catch(e){ V70S_POR[k] = ''; } } return V70S_POR[k]; } return p0.apply(this, arguments); }; }
}

// ---------- thẻ tiêu đề chương (chạm để bỏ qua) ----------
function v78sChapterCard(C, unlock, cb){
  let c = V78S.ui.card; if(!c){ c = document.createElement('div'); c.id = 'v78sCard'; c.hidden = true; document.body.appendChild(c); V78S.ui.card = c; }
  const s = v78sSt(), i = V78S_CH.indexOf(C); let done = false; const fin = () => { if(done) return; done = true; clearTimeout(V78S.cardT); c.hidden = true; V78S.cardDismiss = null; cb && cb(); };
  V78S.cardDismiss = fin;
  const kick = C.pro ? 'MỞ ĐẦU' : C.fin ? 'KẾT THÚC · CẢ ĐẢO RỰC RỠ' : `${unlock ? 'MỞ KHOÁ · ' : ''}CHƯƠNG ${i + 1} / 6 · MẶT ${C.face.toUpperCase()}`;
  const sub = C.pro ? 'Khối Rubik Ánh Sáng · Bóng Xám · 6 mặt màu' : C.fin ? 'Bóng Xám đã thành Mây Bạc — người bạn mới của cả trường' : `Điều hay của chương: ${C.gift}`;
  c.style.setProperty('--c', C.col);
  c.innerHTML = `<div><div class="k">${kick}</div><div class="t">${C.ic} ${v70sEsc(C.name)}</div><div class="f">${V78S_CH.map(X => `<i style="${s.ch.includes(X.id) || X === C && C.fin ? 'background:' + X.col + ';box-shadow:0 0 12px ' + X.col : ''}"></i>`).join('')}</div><div class="g">${v70sEsc(sub)}</div></div>`;
  c.onclick = fin; c.hidden = false; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
  if(unlock) v78sSfx('unlock', 1568); V78S.cardT = setTimeout(fin, 2800);
}

// ---------- bản đồ chọn chương ----------
function v78sStarTxt(n){ return '★'.repeat(n) + '☆'.repeat(3 - n); }
function v78sMap(sel){
  if(typeof PROF === 'undefined' || !PROF){ v78sToast('🗺️ Đăng nhập để mở bản đồ chương nhé!'); return; }
  let m = V78S.ui.map; if(!m){ m = document.createElement('div'); m.id = 'v78sMap'; m.hidden = true; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Bản đồ chương'); document.body.appendChild(m); V78S.ui.map = m; m.onclick = e => { if(e.target === m) v78sMapClose(); }; }
  const s = v78sSt(), nx = v78sNext(), tot = V78S_CH.reduce((a, C) => a + v78sChStars(C), 0);
  if(typeof sel !== 'number'){ sel = nx ? nx.ci : V78S_CH.length - 1; } V78S.sel = sel;
  const C = V78S_CH[sel], open = v78sChOpen(sel);
  const tiles = V78S_CH.map((X, i) => { const op = v78sChOpen(i), dn = s.ch.includes(X.id);
    return `<button type="button" class="v78sT${op ? '' : ' lock'}${dn ? '' : ' gray'}${i === sel ? ' sel' : ''}" data-i="${i}" style="--c:${X.col};--ink:${X.ink}"><b>Chương ${i + 1}</b><strong>${v70sEsc(X.name)}</strong><span>${op ? `★ ${v78sChStars(X)}/12` : '🔒 Chưa mở'}</span><i>${dn ? '✓' : op ? X.ic : ''}</i></button>`; }).join('');
  const rows = C.L.map((L, k) => { const st = v78sStars(L.id), op = v78sLvOpen(L.id);
    return `<div class="v78sL"><div>${L.boss ? '🧠 Thử thách trí tuệ' : `Màn ${k + 1}`} · ${v70sEsc(L.boss ? L.n.replace(/^Thử thách trí tuệ:\s*/, '') : L.n)}<small>📍 ${v70sEsc(v78sPlaceName(L.at))} · <span class="v78sSt" aria-label="${st} sao">${v78sStarTxt(st)}</span></small></div>` +
      `<button type="button" data-p="${L.id}" ${op ? '' : 'disabled'}>${op ? (st ? '↻ Chơi lại' : '▶ Chơi') : '🔒'}</button></div>`; }).join('');
  m.innerHTML = `<div class="v78sPg"><div class="v78sHd"><h2>🗺️ Hành trình Sáu Mặt Màu</h2><button type="button" class="v78sX" aria-label="Đóng">✕</button></div>
    <p class="v78sSub">${s.ch.length}/6 mặt màu đã về · ${tot}/72 ⭐${s.on ? '' : ' · Đang chơi tự do'}</p>
    <div class="v78sBody"><div class="v78sFace">${tiles}</div>
    <div class="v78sD" style="--c:${C.col}"><h3>${C.ic} Chương ${sel + 1}: ${v70sEsc(C.name)}</h3><p>${open ? `Mặt ${v70sEsc(C.face)} · Điều hay: ${v70sEsc(C.gift)}${s.ch.includes(C.id) ? ' · ✓ Vùng đã có lại màu' : ''}` : '🔒 Hoàn thành chương trước để mở khoá.'}</p>${rows}</div></div>
    <div class="v78sBar">${nx ? `<button type="button" class="go" data-a="next">▶ Chơi tiếp · ${v70sEsc(v78sLabel(nx))}</button>` : '<button type="button" class="go" data-a="end">🌈 Xem lại cảnh kết</button>'}<button type="button" data-a="${nx ? 'guide' : 'x'}">${nx ? '👣 Chỉ đường' : '✕ Đóng'}</button></div></div>`;
  m.querySelector('.v78sX').onclick = v78sMapClose;
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; if(!v78sChOpen(i)){ v78sToast('🔒 Hoàn thành chương ' + i + ' để mở chương này nhé!'); } v78sMap(i); v78sSfx('tap', 880); });
  m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => v78sPlay(b.dataset.p));
  m.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a;
    if(a === 'next' && nx) v78sPlay(nx.L.id);
    else if(a === 'guide'){ v78sMapClose(); if(!s.on){ s.on = 1; s.intro = 1; v78sSave(); v78sUiSync(); } v78sGuide(false); }
    else if(a === 'end'){ v78sMapClose(); const L = V78S_CH[5]; v78sScene(L.end, () => v78sChapterCard({fin:1, ic:'🌈', name:'Khối Rubik Ánh Sáng rực rỡ!', col:'#ffd23f'}, false, () => {})); }
    else v78sMapClose(); });
  if(m.hidden){ m.hidden = false; v78sMusic('map'); try { m.querySelector('.go').focus({preventScroll:true}); } catch(e){} }
  if(V78S.ui.card && !V78S.ui.card.hidden && typeof V78S.cardDismiss === 'function') V78S.cardDismiss();
}
function v78sMapClose(){ const m = V78S.ui.map; if(m && !m.hidden){ m.hidden = true; v78sMusic(null); } }

// ---------- nút hành động trong thế giới (tới nơi chơi màn / bệ đá) ----------
function v78sAct(list){
  const a = V78S.ui.act; if(!a) return; const k = list ? list.map(x => x.k).join('|') : '';
  if(k === V78S.act) return; V78S.act = k;
  if(!list){ a.hidden = true; a.innerHTML = ''; return; }
  a.innerHTML = ''; list.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.t; b.style.setProperty('--c', x.col); b.onclick = () => { V78S.act = ''; a.hidden = true; x.f(); }; a.appendChild(b); });
  a.hidden = false;
}

// ---------- thẻ nhiệm vụ chính (dùng nút tròn/thẻ của v70s) + bảng nhiệm vụ ----------
function v78sPill(){
  const p = V70S.ui && V70S.ui.pill; if(!p) return; const x = v78sOn() ? v78sNext() : null, show = !!(x && !V70S.busy && typeof PROF !== 'undefined' && PROF);
  if(show){ const k = 'v78' + x.L.id; if(p.dataset.k !== k){ p.dataset.k = k; p.classList.add('v78'); p.innerHTML = `<b style="background:${x.C.col}">⭐</b><span><small>${v70sEsc(v78sLabel(x))}</small>${v70sEsc(v78sShort(x.L))}</span>`; } }
  if(!show) p.classList.remove('v78'), delete p.dataset.k;
  if(p.hidden === show) p.hidden = !show;
}
function v78sTrack(){
  const box = document.getElementById('mtrackList'); if(!box) return; const old = box.querySelector('.v78sTrk'); if(old) old.remove();
  if(typeof PROF === 'undefined' || !PROF) return; const s = v78sSt(); if(!s.intro) return; const x = v78sNext();
  const li = document.createElement('li'); li.className = 'v78sTrk'; li.setAttribute('role', 'button');
  li.innerHTML = x ? `<span>⭐ ${v70sEsc(v78sLabel(x))}: ${v70sEsc(v78sShort(x.L))}</span><small>${s.on ? '👣 Chạm để chỉ đường · ' + v70sEsc(v78sPlaceName(x.L.at)) : '🗺️ Chạm để mở Bản đồ chương'}</small>` : '<span>🌈 Cốt truyện: đã hoàn thành 6 chương!</span><small>🗺️ Chạm để xem lại</small>';
  li.onclick = e => { e.stopPropagation(); if(x && s.on) v78sGuide(false); else v78sMap(); };
  box.insertBefore(li, box.firstChild);
}
function v78sUiSync(){ try { v78sPill(); } catch(e){} try { if(!V70S.busy) v78sTrack(); } catch(e){} }

function v78sUiInit(){
  const st = document.createElement('style'); st.id = 'v78sCss'; st.textContent = v78sCss(); document.head.appendChild(st);
  const a = document.createElement('div'); a.id = 'v78sAct'; a.hidden = true; document.body.appendChild(a); V78S.ui.act = a;
  v78sCast();
  try { const p = V70S.ui.pill; if(p) p.onclick = () => v78sOn() ? v78sMap() : v70sBook(); } catch(e){}
  const q = document.getElementById('quick'); if(q){ const b = document.createElement('button'); b.type = 'button'; b.id = 'v78sQuick'; b.title = 'Bản đồ chương · cốt truyện (phím K)'; b.textContent = '🗺️ Chương'; b.onclick = () => v78sMap(); const ref = document.getElementById('v70sQuick'); q.insertBefore(b, ref ? ref.nextSibling : (q.children[1] || null)); }
  addEventListener('keydown', e => {
    const m = V78S.ui.map; if(m && !m.hidden && e.code === 'Escape'){ v78sMapClose(); e.stopPropagation(); return; }
    if(e.code === 'KeyK' && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && !(typeof openModal !== 'undefined' && openModal)){ if(m && !m.hidden) v78sMapClose(); else v78sMap(); }
  }, true);
}
