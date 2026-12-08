// ================= v78r · TIẾN TRÌNH & SƯU TẬP 3/3: giao diện — 📒 Sổ sưu tập · ✨ Năng lực · 💞 Bạn bè + hộp thoại =================
// Tỷ lệ vàng: chữ 16/26/42, khoảng cách 6/10/16/26/42, cột 61.8/38.2, chuyển động 162/262/424 ms. Nút ≥ 44px.
function v78rCss(){
  if(document.getElementById('v78rCss')) return; const s = document.createElement('style'); s.id = 'v78rCss';
  s.textContent = `
#v78rPanel,#v78rPop{position:fixed;inset:0;z-index:128;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,12,6,.62);font-family:Nunito,"Be Vietnam Pro",sans-serif;color:#2b1a10}
#v78rPanel[hidden],#v78rPop[hidden]{display:none}#v78rPop{z-index:131}
.v78rCard{width:min(680px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;border-radius:26px;border:3px solid #2b1a10;background:#fff8ec;box-shadow:0 16px 42px rgba(0,0,0,.5);overflow:hidden;animation:v78rIn .262s cubic-bezier(.2,1.3,.4,1)}
@keyframes v78rIn{from{transform:translateY(16px) scale(.96);opacity:0}}
.v78rHead{background:linear-gradient(110deg,#3a2414,#6b3f1f 61.8%,#3a2414);color:#fff3d6;padding:10px 10px 0 16px}
.v78rTop{display:flex;align-items:center;gap:10px}.v78rTop .ic{font-size:26px}.v78rTop div{flex:1;min-width:0}.v78rTop b{display:block;font-size:22px;font-weight:900;line-height:1.2}.v78rTop span{display:block;font-size:16px;color:#f3d9a8}
.v78rX{width:44px;height:44px;border-radius:50%;border:2px solid #fff3d6;background:transparent;color:#fff3d6;font:900 20px Nunito,sans-serif;cursor:pointer}
.v78rTabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
.v78rTabs button{min-height:48px;border:0;border-radius:16px 16px 0 0;background:#8a5a2f;color:#ffe9c8;font:900 16px Nunito,sans-serif;cursor:pointer}.v78rTabs button.on{background:#fff8ec;color:#2b1a10}
.v78rBody{overflow:auto;padding:16px;display:flex;flex-direction:column;gap:16px;-webkit-overflow-scrolling:touch}
.v78rBody h3{margin:0 0 6px;font-size:18px;font-weight:900}.v78rBody p{margin:0;font-size:16px;line-height:1.5}
.v78rBar{height:14px;border-radius:8px;background:#efe2c8;overflow:hidden}.v78rBar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#43a047,#ffd23f 61.8%,#e0a21a)}
.v78rPct{display:grid;grid-template-columns:1.618fr 1fr;gap:10px;align-items:center}.v78rPct b{font-size:42px;font-weight:900;line-height:1;color:#7a4a0a;text-align:right}.v78rPct small{display:block;font-size:16px;color:#7a6048;font-weight:800}
.v78rChips{display:flex;flex-wrap:wrap;gap:6px}.v78rChips button{min-height:44px;padding:4px 14px;border-radius:22px;border:2px solid #dcb98a;background:#fff;font:800 16px Nunito,sans-serif;color:#3a2414;cursor:pointer}.v78rChips button.on{background:#5a3418;color:#fff6e0;border-color:#2b1a10}
.v78rGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:10px}
.v78rIt{min-height:120px;padding:10px 6px;border-radius:16px;border:2px solid #dcb98a;background:#fff;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;font:800 16px Nunito,sans-serif;color:#2b1a10;text-align:center;line-height:1.2}
.v78rIt.no{background:#f2ead8;color:#9a8468}.v78rIt.on{outline:3px solid #e0a21a;border-color:#2b1a10}.v78rIt span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.v78rPx{width:48px;height:48px;image-rendering:pixelated;image-rendering:crisp-edges}.v78rIt.no .v78rPx{filter:brightness(0);opacity:.3}
.v78rDet{display:grid;grid-template-columns:84px 1fr;gap:16px;align-items:center;padding:16px;border-radius:16px;background:#fff;border:3px solid #2b1a10;box-shadow:0 4px 0 #2b1a10}.v78rDet .v78rPx{width:84px;height:84px}
.v78rDet b{display:block;font-size:22px;font-weight:900}.v78rDet small{display:block;margin-top:6px;font-size:16px;color:#7a6048;font-weight:800}
.v78rRow{display:grid;grid-template-columns:56px 1fr;gap:10px;align-items:center;padding:10px;border-radius:16px;border:2px solid #dcb98a;background:#fff}
.v78rRow .ab{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;font-size:28px;border:3px solid #2b1a10;box-shadow:inset 0 -5px 0 rgba(0,0,0,.18)}
.v78rRow.lock{background:#f2ead8}.v78rRow.lock .ab{filter:grayscale(1);opacity:.55}
.v78rRow b{font-size:18px;font-weight:900}.v78rRow small{display:block;font-size:16px;color:#6a5038;line-height:1.4}
.v78rAct{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.v78rAct button{min-height:44px;padding:4px 14px;border-radius:14px;border:2px solid #2b1a10;background:#ffd23f;font:900 16px Nunito,sans-serif;color:#2b1a10;cursor:pointer}.v78rAct button.w{background:#fff}.v78rAct button:disabled{opacity:.5;cursor:default}
.v78rHearts{font-size:16px;letter-spacing:1px;color:#e0577a}.v78rHearts i{font-style:normal;color:#d8c8a8}
.v78rNote{font-size:16px;color:#6a5038;font-weight:800}
.v78rPopC{width:min(440px,100%);padding:26px 16px 16px;border-radius:26px;border:3px solid #2b1a10;background:#fff8ec;text-align:center;box-shadow:0 16px 42px rgba(0,0,0,.5);animation:v78rIn .262s cubic-bezier(.2,1.3,.4,1)}
.v78rPopC .big{font-size:42px;line-height:1}.v78rPopC .v78rPx{width:84px;height:84px}.v78rPopC h4{margin:10px 0 6px;font-size:26px;font-weight:900;line-height:1.2}
.v78rPopC p{margin:0 0 10px;font-size:18px;line-height:1.5;font-weight:700}.v78rPopC small{display:block;font-size:16px;color:#6a5038;font-weight:800;line-height:1.4}
.v78rPopC .v78rAct{justify-content:center;margin-top:16px}.v78rPopC .v78rAct button{min-height:52px;padding:6px 26px;font-size:18px;border-radius:26px}
.v78rPopC.ab{background:linear-gradient(#fff8ec 61.8%,var(--v78rC))}.v78rPopC.ab .tag{display:inline-block;padding:4px 16px;border-radius:16px;background:#2b1a10;color:#ffd23f;font-size:16px;font-weight:900}
.v78rPfB{display:block;width:100%;min-height:52px;margin-top:10px;border-radius:14px;border:3px solid #2b1a10;background:linear-gradient(#c8e6c9,#81c784);font:900 18px Nunito,sans-serif;color:#2b1a10;cursor:pointer}.v78rPfB small{display:block;font-size:16px;font-weight:800}
.v78rGo{background:linear-gradient(#3f9a4a,#1f6a2a)!important}
.v78rTabs button:hover,.v78rTabs button:focus{color:#ffe9c8!important;background:#8a5a2f!important}.v78rTabs button.on:hover,.v78rTabs button.on:focus{background:#fff8ec!important;color:#2b1a10!important}
.v78rChips button:hover,.v78rChips button:focus{background:#fff!important;color:#3a2414!important}.v78rChips button.on:hover,.v78rChips button.on:focus{background:#5a3418!important;color:#fff6e0!important}
@media (max-height:500px){.v78rHead{padding-top:6px}.v78rTop span{display:none}.v78rTabs{margin-top:6px}.v78rTabs button{min-height:44px}.v78rBody{padding:10px;gap:10px}.v78rPct b{font-size:26px}.v78rPopC{padding:16px 10px 10px}.v78rPopC .v78rPx{width:48px;height:48px}.v78rPopC h4{font-size:22px;margin:6px 0}.v78rPopC p{font-size:16px}}
@media (prefers-reduced-motion:reduce){.v78rCard,.v78rPopC{animation:none}}
`;
  document.head.appendChild(s);
}
const v78rEsc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
// hình pixel: vẽ biểu tượng vào ô 20×20 rồi phóng to giữ nguyên điểm ảnh
const V78R_PX = {};
function v78rPx(ic){ if(V78R_PX[ic]) return V78R_PX[ic]; let u = ''; try { const c = document.createElement('canvas'); c.width = c.height = 20; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '17px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.fillText(ic, 10, 11); u = c.toDataURL(); } catch(e){} return V78R_PX[ic] = u; }
const v78rImg = (ic, alt) => `<img class="v78rPx" src="${v78rPx(ic)}" alt="${v78rEsc(alt || '')}">`;

// ---------- bảng ----------
function v78rOpen(tab){
  let p = document.getElementById('v78rPanel');
  if(!p){ p = document.createElement('div'); p.id = 'v78rPanel'; p.onclick = e => { if(e.target === p) v78rClose(); }; document.body.appendChild(p);
    document.addEventListener('keydown', e => { if(e.key === 'Escape'){ if(V78R.popOn) v78rPopClose(); else if(!p.hidden) v78rClose(); } }); }
  try { if(typeof openModal !== 'undefined' && openModal) hideModal(); } catch(e){}
  V78R.panel = p; if(tab) V78R.tab = tab; p.hidden = false; v78rRender();
}
function v78rClose(){ if(V78R.panel) V78R.panel.hidden = true; }
function v78rRender(){
  const p = V78R.panel; if(!p) return; const tab = V78R.tab, s = v78rS();
  const tabs = [['dex', '📒 Sổ sưu tập'], ['ab', '✨ Năng lực'], ['fr', '💞 Bạn bè']].map(([k, n]) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('');
  const nCh = Object.keys(s.ch).length;
  let body = ''; try { body = tab === 'ab' ? v78rAbHtml(s) : tab === 'fr' ? v78rFrHtml(s) : v78rDexHtml(s); } catch(e){ console.warn('v78r render', e); body = '<p>Có lỗi nhỏ, thử lại nhé.</p>'; }
  p.innerHTML = `<div class="v78rCard" role="dialog" aria-label="Sổ tay hành trình"><div class="v78rHead"><div class="v78rTop"><span class="ic" aria-hidden="true">📒</span><div><b>Sổ tay hành trình</b><span>${nCh}/6 chương · ${v78rDexPct()}% sổ sưu tập</span></div><button type="button" class="v78rX" aria-label="Đóng">✕</button></div><div class="v78rTabs">${tabs}</div></div><div class="v78rBody">${body}</div></div>`;
  p.querySelector('.v78rX').onclick = v78rClose;
  p.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { V78R.tab = b.dataset.tab; V78R.sel = ''; v78rRender(); });
  p.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { V78R.cat = b.dataset.cat; V78R.sel = ''; v78rRender(); });
  p.querySelectorAll('[data-it]').forEach(b => b.onclick = () => { V78R.sel = V78R.sel === b.dataset.it ? '' : b.dataset.it; v78rRender(); const d = p.querySelector('.v78rDet'); if(d) d.scrollIntoView({block:'nearest'}); });
  p.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => { v78rClose(); v78rNav(b.dataset.nav); });
  p.querySelectorAll('[data-dash]').forEach(b => b.onclick = () => { s.dashOff = s.dashOff ? 0 : 1; v78rSave(); v78rRender(); });
  p.querySelectorAll('[data-talk]').forEach(b => b.onclick = () => { v78rTalk(b.dataset.talk); v78rRender(); });
  p.querySelectorAll('[data-gift]').forEach(b => b.onclick = () => { const m = v78rGift(b.dataset.gift); if(m) toast(m); v78rRender(); });
  p.querySelectorAll('[data-find]').forEach(b => b.onclick = () => { const a = typeof A !== 'undefined' && A[b.dataset.find], F = V78R_FR.find(f => f.id === b.dataset.find);
    if(!a || !a.visible){ toast(`${F.n} không ở trên đảo lúc này. Ghé lại sau nhé!`); return; } v78rClose(); try { const q = v46Pos(a), o = v46ToOld(q[0], q[1]); v32Nav(o[0], o[1], F.n, true); toast(`🧭 Đang dẫn đường tới ${F.n}`); } catch(e){ toast('Chưa tìm được đường.'); } });
}
// ---- 📒 sổ sưu tập ----
function v78rDexHtml(s){
  const got = id => !!s.dex[id], all = V78R_DEX, n = all.filter(e => got(e.id)).length, cat = V78R.cat;
  const chips = [['all', '📚', 'Tất cả']].concat(V78R_CAT).map(([k, ic, nm]) => { const L = k === 'all' ? all : all.filter(e => e.c === k);
    return `<button type="button" data-cat="${k}" class="${cat === k ? 'on' : ''}">${ic} ${nm} ${L.filter(e => got(e.id)).length}/${L.length}</button>`; }).join('');
  const L = cat === 'all' ? all : all.filter(e => e.c === cat);
  const E = V78R.sel && v78rDexE(V78R.sel); let det = '';
  if(E){ const g = got(E.id); det = `<div class="v78rDet">${g ? v78rImg(E.ic, E.n) : `<span style="filter:brightness(0);opacity:.3">${v78rImg(E.ic)}</span>`}<div><b>${g ? v78rEsc(E.n) : '???'}</b><p>${g ? v78rEsc(E.t) : 'Em chưa tìm thấy mục này.'}</p><small>${g ? '📅 Tìm thấy ngày ' + s.dex[E.id].split('-').reverse().join('/') : E.w ? '💡 Gợi ý: ' + v78rEsc(E.w) : '💡 Gợi ý: qua màn ' + E.id.replace('c', 'Chương ').replace('-boss', ' · Thử thách trí tuệ').replace(/-(\d)/, ' · Màn $1')}</small></div></div>`; }
  const grid = L.map(e => `<button type="button" class="v78rIt ${got(e.id) ? '' : 'no'} ${V78R.sel === e.id ? 'on' : ''}" data-it="${e.id}">${v78rImg(e.ic, got(e.id) ? e.n : 'Chưa tìm thấy')}<span>${got(e.id) ? v78rEsc(e.n) : '???'}</span></button>`).join('');
  return `<div class="v78rPct"><div><h3>Hoàn thành sổ sưu tập</h3><div class="v78rBar"><i style="width:${Math.round(n/all.length*100)}%"></i></div><small>${n}/${all.length} mục · chạm vào ô để đọc</small></div><b>${Math.round(n/all.length*100)}%</b></div>
    <div class="v78rChips">${chips}</div>${det}<div class="v78rGrid">${grid}</div>`;
}
// ---- ✨ năng lực ----
function v78rAbHtml(s){
  const rows = V78R_AB.map((a, i) => { const on = v78rHas(i), k = a.sec, S = V78R_SEC[k], found = !!s.sec[k], C = V78R_COL[i];
    const act = on ? `<div class="v78rAct"><button type="button" data-nav="${k}">🧭 ${found ? 'Tới' : 'Tìm'} ${v78rEsc(S.n)}</button>${a.k === 'dash' ? `<button type="button" class="w" data-dash="1">${s.dashOff ? '▶️ Bật lại' : '⏸️ Tạm tắt'}</button>` : ''}</div>` : '';
    return `<div class="v78rRow ${on ? '' : 'lock'}"><span class="ab" style="background:${C}">${a.ic}</span><div><b>${v78rEsc(a.n)}</b> <span class="v78rNote">· Chương ${i + 1} ${V78R_CNAME[i]}</span><small>${on ? v78rEsc(a.d) : '🔒 Hoàn thành Chương ' + (i + 1) + ' để mở.'}</small><small>${found ? '✅ Đã tìm ' + S.ic + ' ' + v78rEsc(S.n) : on ? '🔎 Còn bí mật: ' + S.ic + ' ' + v78rEsc(S.n) : ''}</small>${act}</div></div>`; }).join('');
  const nS = Object.keys(s.sec).length;
  return `<div><h3>Năng lực mở theo chương</h3><p>Mỗi mặt màu Rubik tìm lại được cho em một năng lực dùng ngay trên đảo. Năng lực mở đường tới ${V78R_AB.length} chỗ bí mật (đã tìm ${nS}/6).</p></div>${rows}`;
}
// ---- 💞 bạn bè ----
function v78rFrHtml(s){
  const d = v78rDay(), rows = V78R_FR.filter(v78rFrOk).map(F => { const f = s.fr[F.id] || {h:0}, h = f.h || 0, nx = V78R_MILE.find(m => m > h);
    const hearts = '❤'.repeat(h) + `<i>${'❤'.repeat(10 - h)}</i>`;
    const near = F.npc === false || (() => { try { const a = A[F.id]; return a && a.visible && PLAYER && Math.hypot(v46Pos(a)[0] - v46Pos(PLAYER)[0], v46Pos(a)[1] - v46Pos(PLAYER)[1]) < 120; } catch(e){ return false; } })();
    const talk = near ? `<button type="button" data-talk="${F.id}" ${f.t === d ? 'disabled' : ''}>💬 ${f.t === d ? 'Đã trò chuyện' : 'Trò chuyện'}</button>` : `<button type="button" class="w" data-find="${F.id}">🧭 Đi gặp bạn</button>`;
    return `<div class="v78rRow"><span class="ab" style="background:#fff3d6">${F.ic}</span><div><b>${v78rEsc(F.n)}</b>${F.ch >= 1 && F.ch <= 6 ? ` <span class="v78rNote">· bạn đồng hành Chương ${F.ch}</span>` : ''}<div class="v78rHearts" aria-label="${h}/10 tim">${hearts}</div>
      <small>${nx ? `Còn ${nx - h} tim để mở tâm sự tiếp theo.` : 'Bạn thân nhất! Đã mở hết tâm sự.'}</small><div class="v78rAct">${talk}<button type="button" data-gift="${F.id}" ${f.g === d ? 'disabled' : ''}>🎁 ${f.g === d ? 'Đã tặng hôm nay' : 'Tặng quà $' + V78R_GIFT}</button></div></div></div>`; }).join('');
  return `<div><h3>Tình bạn</h3><p>Trò chuyện (+1 tim, mỗi ngày), tặng quà nhỏ bằng tiền game (+2 tim, mỗi ngày), giúp bạn qua chương cốt truyện (+2 tim). Đủ 3 · 6 · 10 tim, bạn sẽ kể em nghe chuyện riêng và tặng quà.</p></div>${rows}`;
}

// ---------- hộp thoại ----------
function v78rPop(o){
  let p = document.getElementById('v78rPop'); if(!p){ p = document.createElement('div'); p.id = 'v78rPop'; document.body.appendChild(p); }
  V78R.popOn = true; V78R.popO = o; p.hidden = false;
  p.innerHTML = `<div class="v78rPopC ${o.cls || ''}" role="dialog" aria-label="${v78rEsc(o.h)}" style="${o.col ? '--v78rC:' + o.col : ''}">${o.tag ? `<span class="tag">${v78rEsc(o.tag)}</span><br>` : ''}${v78rImg(o.ic, '')}<h4>${v78rEsc(o.h)}</h4><p>${v78rEsc(o.t)}</p>${o.s ? `<small>${v78rEsc(o.s)}</small>` : ''}
    <div class="v78rAct">${o.go ? `<button type="button" data-pgo="1">${v78rEsc(o.go)}</button><button type="button" class="w" data-pok="1">Để sau</button>` : '<button type="button" data-pok="1">Hay quá!</button>'}</div></div>`;
  p.querySelector('[data-pok]').onclick = () => v78rPopClose();
  const g = p.querySelector('[data-pgo]'); if(g) g.onclick = () => { const f = o.onGo; v78rPopClose(); try { f && f(); } catch(e){} };
  try { p.querySelector('button').focus(); } catch(e){}
}
function v78rPopClose(){ const p = document.getElementById('v78rPop'), o = V78R.popO; if(p) p.hidden = true; V78R.popOn = false; V78R.popO = null; try { o && o.onOk && o.onOk(); } catch(e){} setTimeout(v78rQueue, 424); }
function v78rAbPop(i){
  const a = V78R_AB[i], S = V78R_SEC[a.sec]; try { cheerSfx(); } catch(e){}
  v78rPop({cls:'ab', col:V78R_COL[i], tag:`✨ Năng lực mới · Chương ${i + 1}`, ic:a.ic, h:a.n, t:a.d, s:`Mở đường tới chỗ bí mật: ${S.ic} ${S.n}`, go:'🧭 Đi thử ngay', onGo:() => v78rNav(a.sec)});
}
function v78rProfBtn(){
  const box = document.getElementById('pfInfo'); if(!box || box.querySelector('.v78rPfB')) return; const s = v78rS();
  const b = document.createElement('button'); b.type = 'button'; b.className = 'v78rPfB'; b.innerHTML = `📒 Sổ tay hành trình <small>${Object.keys(s.ch).length}/6 chương · ${v78rDexPct()}% sổ sưu tập</small>`;
  b.onclick = () => { try { closeModal('mProfile'); } catch(e){} try { hideModal(); } catch(e){} v78rOpen('dex'); }; box.appendChild(b);
}
