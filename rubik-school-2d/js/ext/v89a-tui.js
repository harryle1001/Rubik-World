// v89a — GIAO DIỆN GỌN: (1) ẩn hết nút nổi khi chơi, chỉ còn cần điều khiển, nút nhảy, bản đồ tròn và MỘT nút túi;
//  (2) TÚI NHÂN VẬT: trái 38,2% = nhân vật + ô trang bị, phải 61,8% = Vật phẩm · Phương tiện · Thời gian · Thêm (gom các nút cũ, bấm hộ nút gốc);
//  v89a2: nút túi ở góc dưới phải; bỏ hình cần điều khiển + nút nhảy (vuốt ở đâu cũng đi, chạm 2 lần để nhảy); bỏ nhãn bạn online; bản đồ chỉ để hình.
//  (3) khoá zoom khi đang điều khiển nhân vật (xem toàn cảnh thì mở bản đồ); (4) điện thoại cầm dọc → nhắc xoay ngang.
// Tắt thử: ?nov89 · Thử: __dbg("v89Mo('xe')") / __dbg("v89Dong()")
const V89 = {on: !/[?&]nov89/.test(location.search), PHI: 1.61803, el: null, mo: false, tab: 'do', doc: false, t: 0};
const V89_AN = ['#prof', '#v32MenuBtn', '#v32MisBtn', '#v32LogBtn', '#v41Col', '#v70sPill', '#v70sIc', '#v75uFab', '#v70eGo', '#v85bBar', '#v86dBar', '#v86lChip', '#zin', '#zout', '#quick', '#v76gChip', '#mBtnJump'];
const V89_TAB = [['do', '🎒', 'Vật phẩm'], ['xe', '🚲', 'Phương tiện'], ['gio', '🕐', 'Thời gian'], ['them', '☰', 'Thêm']];
function v89Choi(){ return V89.on && typeof PLAYER !== 'undefined' && !!PLAYER && !!PLAYER.controlled; }
function v89Esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function v89Goc(q){ const e = document.querySelector(q); return e && !e.hidden && e.style.display !== 'none' ? e : null; }
function v89Chu(q){ const e = document.querySelector(q); return e ? e.textContent.trim().replace(/\s+/g, ' ') : ''; }
function v89Css(){
  if(document.getElementById('v89Css')) return;
  const S = [6, 10, 16, 26, 42, 68, 110], an = V89_AN.map(q => 'body.v89g ' + q).join(',');
  const st = document.createElement('style'); st.id = 'v89Css';
  st.textContent = `
${an}{display:none!important}
body.v89g #stage .mjoy,body.v32phone.v88.v89g #stage .mjoy{display:none!important}
#v32Map.v89on #v32MapListBtn{display:none!important}
#v89Btn{position:fixed;right:max(${S[2]}px,env(safe-area-inset-right));bottom:max(${S[2]}px,env(safe-area-inset-bottom));width:${S[4] + S[1]}px;height:${S[4] + S[1]}px;border-radius:${S[2]}px;border:2px solid #6b4a2a;background:#fff8e6;box-shadow:0 0 0 2px #f5e2ba,0 4px 10px rgba(24,14,6,.38);font-size:${S[3]}px;line-height:1;padding:0;z-index:60;opacity:.8;cursor:pointer;display:none;transition:opacity 262ms ease,transform 162ms ease}
#v89Btn:active{transform:scale(.92)}
body.v89g #v89Btn{display:block}body.v89g.v88mv #v89Btn{opacity:.382}
#v89Tui{position:fixed;inset:0;z-index:300;display:none;place-items:center;background:rgba(8,12,30,.618);font-family:Nunito,'Be Vietnam Pro',system-ui,sans-serif;color:#4a2f17}
#v89Tui.on{display:grid;animation:v89In 262ms ease}
@keyframes v89In{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
#v89Tui .hop{width:min(96vw,864px);height:min(94vh,534px);display:grid;grid-template-columns:38.2fr 61.8fr;gap:${S[1]}px;padding:${S[1]}px;box-sizing:border-box;background:#fff8e6;border:3px solid #6b4a2a;border-radius:${S[2]}px;box-shadow:0 0 0 3px #f5e2ba,0 16px 42px rgba(0,0,0,.5);position:relative}
#v89Tui .x{position:absolute;right:${S[0]}px;top:${S[0]}px;width:44px;height:44px;border-radius:${S[1]}px;border:2px solid #6b4a2a;background:#fff;font-size:${S[3] - 4}px;font-weight:900;color:#4a2f17;cursor:pointer;z-index:2}
#v89Tui .nv{display:flex;flex-direction:column;gap:${S[0]}px;min-height:0;overflow:auto;background:#f5e2ba;border:2px solid #d9b77e;border-radius:${S[1]}px;padding:${S[1]}px}
#v89Tui .than{display:flex;gap:${S[1]}px;align-items:center}
#v89Tui .than canvas{width:${S[5]}px;height:${Math.round(S[5]*60/52)}px;image-rendering:pixelated;background:#fff8e6;border:2px solid #6b4a2a;border-radius:${S[1]}px;flex:none}
#v89Tui .ten{font-size:${S[2] + 2}px;font-weight:900;line-height:1.2}
#v89Tui .phu{font-size:14px;font-weight:700;line-height:1.4;opacity:.85}
#v89Tui h4{margin:${S[0]}px 0 0;font-size:14px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;opacity:.7}
#v89Tui .o5{display:grid;grid-template-columns:repeat(5,1fr);gap:${S[0]}px}
#v89Tui .o{aspect-ratio:1;min-height:44px;display:grid;place-items:center;background:#fff8e6;border:2px solid #d9b77e;border-radius:${S[1]}px;cursor:pointer;padding:0;position:relative;overflow:hidden}
#v89Tui .o.on{border-color:#6b4a2a;background:#ffd23f;box-shadow:inset 0 0 0 2px #fff8e6}
#v89Tui .dong{display:flex;align-items:center;gap:${S[1]}px;min-height:44px;width:100%;text-align:left;background:#fff8e6;border:2px solid #d9b77e;border-radius:${S[1]}px;padding:${S[0]}px ${S[1]}px;font:800 ${S[2]}px/1.3 inherit;color:inherit;cursor:pointer;box-sizing:border-box}
#v89Tui button{font-weight:800!important;font-family:inherit}
#v89Tui .dong{justify-content:flex-start!important}
#v89Tui .dong i{font-style:normal;font-size:${S[3] - 4}px;flex:none}
#v89Tui .dong small{display:block;font-size:14px;font-weight:700;opacity:.75}
#v89Tui .phai{display:flex;flex-direction:column;gap:${S[1]}px;min-width:0;min-height:0}
#v89Tui .tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:${S[0]}px;margin-right:${S[4] + S[1]}px}
#v89Tui .tabs button{min-height:44px;border:2px solid #d9b77e;border-radius:${S[1]}px;background:#fff;font:800 14px/1.2 inherit;color:inherit;cursor:pointer;padding:2px 4px}
#v89Tui .tabs button.on{background:#ffd23f;border-color:#6b4a2a}
#v89Tui .nd{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border:2px solid #d9b77e;border-radius:${S[1]}px;background:#fff;padding:${S[1]}px}
#v89Tui .luoi{display:grid;grid-template-columns:repeat(auto-fill,minmax(${S[5] + S[1]}px,1fr));gap:${S[0]}px}
#v89Tui .mon{min-height:${S[5] + S[1]}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#fff8e6;border:2px solid #e8d3a6;border-radius:${S[1]}px;font:800 14px/1.2 inherit;color:inherit;cursor:pointer;padding:${S[0]}px 2px;text-align:center}
#v89Tui .mon:disabled{opacity:.382;cursor:default}
#v89Tui .mon.on{background:#ffd23f;border-color:#6b4a2a}
#v89Tui .mon .ic{width:${S[3] + 4}px;height:${S[3] + 4}px;display:grid;place-items:center;font-size:${S[3]}px;line-height:1}
#v89Tui .mon .ic:has(svg){background:#6b4a2a;color:#fff8e6;border-radius:50%;padding:4px;box-sizing:border-box}
#v89Tui .mon .ic svg{width:100%;height:100%}
#v89Tui .mon b{font-weight:700;opacity:.75}
#v89Tui .dongho{font-size:${S[4]}px;font-weight:900;line-height:1.1;letter-spacing:.02em}
#v89Tui .cot{display:flex;flex-direction:column;gap:${S[0]}px}
#v89Tui .trong{font-size:${S[2]}px;line-height:1.618;font-weight:700;opacity:.7;text-align:center;padding:${S[3]}px ${S[1]}px}
@media (orientation:portrait){#v89Tui .hop{grid-template-columns:1fr;grid-template-rows:auto 1fr;height:min(94vh,760px)}#v89Tui .tabs{margin-right:0}#v89Tui .nv{padding-right:${S[4] + S[2]}px;max-height:38.2vh}}
#v89MapTab{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:6;writing-mode:vertical-rl;min-width:44px;min-height:${S[6]}px;padding:${S[1]}px ${S[0]}px;border:2px solid #6b4a2a;border-right:0;border-radius:${S[2]}px 0 0 ${S[2]}px;background:#fff8e6;color:#4a2f17;font:800 ${S[2]}px/1.2 Nunito,'Be Vietnam Pro',system-ui,sans-serif;cursor:pointer;transition:right 262ms ease}
#v32Map.v89ds #v89MapTab{right:min(38.2%,320px)}
#v32Map.v89on #v32MapList{position:absolute!important;left:auto!important;right:0!important;top:68px!important;bottom:0!important;width:min(38.2%,320px)!important;max-width:none!important;max-height:none!important;height:auto!important;margin:0!important;border-radius:0!important;overflow:auto;z-index:5;transform:none!important}
#v89Xoay{position:fixed;inset:0;z-index:400;display:none;place-items:center;background:rgba(8,12,30,.92);color:#fff8e6;font-family:Nunito,'Be Vietnam Pro',system-ui,sans-serif;text-align:center;padding:${S[3]}px}
@media (orientation:portrait){body.v32phone.v89g:not(.v89doc) #v89Xoay{display:grid}}
#v89Xoay .q{font-size:${S[5]}px;line-height:1;animation:v89Q 1618ms ease-in-out infinite}
@keyframes v89Q{0%,38.2%{transform:rotate(0)}61.8%,100%{transform:rotate(-90deg)}}
#v89Xoay p{font-size:${S[3] - 4}px;font-weight:900;line-height:1.3;margin:${S[2]}px 0}
#v89Xoay .c{display:block;margin:0 auto ${S[2]}px;min-height:44px;padding:${S[1]}px ${S[3]}px;border-radius:${S[3]}px;border:0;background:#ffd23f;color:#4a2f17;font:900 ${S[2]}px/1.2 inherit;cursor:pointer}
#v89Xoay .d{min-height:44px;background:none;border:0;color:#fff8e6;opacity:.7;font:700 ${S[2]}px/1.2 inherit;text-decoration:underline;cursor:pointer}`;
  document.head.appendChild(st);
}
// ---------- nội dung từng ngăn ----------
function v89XeNay(){ const P = typeof PLAYER !== 'undefined' && PLAYER; return !P ? ['🚶', 'Đi bộ'] : P.v16fly ? ['🎈', 'Đang bay'] : P.boat ? ['⛵', 'Đi thuyền'] : P.cycling ? ['🚲', 'Xe đạp'] : ['🚶', 'Đi bộ']; }
function v89Nang(){ return v89Chu('#v86dBar').replace(/[^\d]/g, ''); }
function v89VeNv(){
  const s = typeof v85bS === 'function' ? v85bS() : null, xe = v89XeNay(), nl = v89Nang();
  let o5 = '';
  if(s) o5 = s.thanh.map((id, i) => { const co = id && v85bCo(id) > 0, d = co && v85bMeta(id);
    return `<button type="button" class="o${i === s.cam ? ' on' : ''}" data-cam="${i}" aria-label="${d ? 'Cầm ' + v89Esc(d.ten) : 'Ô trống ' + (i + 1)}">${d ? v85bHinh(id, 26) : ''}</button>`; }).join('');
  const cam = s && typeof v85bCamGoc === 'function' && v85bCamGoc(), dc = cam && v85bMeta(cam);
  return `<div class="than"><canvas width="52" height="60" aria-hidden="true"></canvas><div><div class="ten">${v89Esc(v89Chu('#profName'))}</div>
    <div class="phu">${v89Esc(v89Chu('#profLvl'))} · ${v89Esc(v89Chu('#profMoney'))}${nl ? ' · ⚡' + nl : ''}</div></div></div>
  <h4>Trang bị · tay cầm</h4><div class="o5">${o5}</div>
  <div class="phu">${dc ? 'Đang cầm: ' + v89Esc(dc.ten) : 'Tay không'} · chạm ô để đổi</div>
  <h4>Phương tiện</h4><button type="button" class="dong" data-tab="xe"><i>${xe[0]}</i><span>${xe[1]}<small>Chạm để đổi phương tiện</small></span></button>
  <button type="button" class="dong" data-goc="#prof"><i>🪪</i><span>Hồ sơ<small>Trang phục, thành tích</small></span></button>`;
}
function v89VeDo(){
  if(typeof v85bS !== 'function' || !v85bS()) return '<div class="trong">Túi đồ chưa sẵn sàng.</div>';
  const ids = Object.keys((PROF && PROF.bag) || {}).filter(id => v85bCo(id) > 0);
  const luoi = ids.length ? '<div class="luoi">' + ids.map(id => { const d = v85bMeta(id);
    return `<button type="button" class="mon" data-do="${v89Esc(id)}"><span class="ic">${v85bHinh(id, 26)}</span>${v89Esc(d.ten)}<b>×${v85bCo(id)}</b></button>`; }).join('') + '</div>'
    : '<div class="trong">Túi còn trống. Đi trồng cây, câu cá để có vật phẩm nhé.</div>';
  return luoi + `<button type="button" class="dong" data-do="" style="margin-top:10px"><i>🎒</i><span>Mở túi đầy đủ<small>Xếp ngăn, nâng bậc, bán đồ</small></span></button>`;
}
function v89VeXe(){
  const col = document.getElementById('v41Col'), L = col ? [...col.querySelectorAll('button')] : [];
  if(!L.length) return '<div class="trong">Chưa có phương tiện.</div>';
  return '<div class="luoi">' + L.filter(b => !b.hidden).map(b => { const ic = b.querySelector('.ic'), sm = b.querySelector('small');
    const ten = b.getAttribute('aria-label') || b.title || (sm && sm.textContent) || 'Phương tiện';
    return `<button type="button" class="mon${b.classList.contains('on') ? ' on' : ''}" data-goc="#${b.id}"${b.disabled ? ' disabled' : ''}><span class="ic">${ic ? ic.innerHTML : b.innerHTML}</span>${v89Esc(ten)}</button>`; }).join('') + '</div>';
}
function v89VeGio(){
  const gio = typeof clock === 'number' && typeof fmt === 'function' ? fmt(clock) : '--:--';
  let tt = ''; try { tt = WEATHERS[weather].name; } catch(e){}
  const lich = v89Chu('#v86lChip'), nl = v89Nang(), le = v89Goc('#v70eGo');
  return `<div class="cot"><div class="dongho" id="v89Gio">${gio}</div><div class="phu">${v89Esc([lich, tt].filter(Boolean).join(' · '))}${nl ? ' · ⚡ ' + nl + ' năng lượng' : ''}</div>
  ${document.getElementById('v86lChip') ? '<button type="button" class="dong" data-goc="#v86lChip"><i>📅</i><span>Xem lịch<small>Mùa, ngày lễ, hoạt động</small></span></button>' : ''}
  ${le ? `<button type="button" class="dong" data-goc="#v70eGo"><i>🎪</i><span>${v89Esc(le.textContent.trim().replace(/\s+/g, ' '))}<small>Sự kiện đang diễn ra</small></span></button>` : ''}</div>`;
}
function v89VeThem(){
  const n = v89Chu('#v32MisN'), ch = v89Chu('#v70sPill').replace(/^\W+/, '');
  const bb = v89Goc('#v76gChip');
  const L = [['#mini', '🗺️', 'Bản đồ', 'Xem toàn cảnh đảo'], ['#v70sIc', '⭐', 'Hành trình', ch], ['#v32MisBtn', '📜', 'Nhiệm vụ', n ? n + ' việc' : ''], ['#v32LogBtn', '📖', 'Nhật ký', ''], ['#v32MenuBtn', '☰', 'Menu', 'Trò chơi, cửa hàng, cài đặt']];
  if(bb) L.splice(1, 0, ['#v76gChip', '👥', 'Bạn bè', bb.textContent.replace(/^\W+/, '')]);
  return '<div class="cot">' + L.filter(x => document.querySelector(x[0])).map(x => `<button type="button" class="dong" data-goc="${x[0]}"><i>${x[1]}</i><span>${x[2]}${x[3] ? '<small>' + v89Esc(x[3]) + '</small>' : ''}</span></button>`).join('') + '</div>';
}
function v89Ve(){
  const el = V89.el; if(!el) return;
  el.querySelector('.nv').innerHTML = v89VeNv();
  const av = document.getElementById('profAv'), cv = el.querySelector('.than canvas');
  if(av && cv) try { cv.getContext('2d').drawImage(av, 0, 0, 52, 60); } catch(e){}
  el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === V89.tab));
  el.querySelector('.nd').innerHTML = V89.tab === 'xe' ? v89VeXe() : V89.tab === 'gio' ? v89VeGio() : V89.tab === 'them' ? v89VeThem() : v89VeDo();
}
function v89Bam(e){
  const b = e.target.closest('button'); if(!b){ if(e.target === V89.el) v89Dong(); return; }
  if(b.classList.contains('x')) return v89Dong();
  if(b.dataset.tab){ V89.tab = b.dataset.tab; return v89Ve(); }
  if(b.dataset.cam != null){ try { v85bChon(+b.dataset.cam); } catch(err){} return v89Ve(); }
  if(b.dataset.do != null){ const id = b.dataset.do, d = id && v85bMeta(id); v89Dong(); if(d) V85B.chon = id; try { v85bMo(d ? d.ngan : null); } catch(err){} return; }
  if(b.dataset.goc){ const g = document.querySelector(b.dataset.goc); v89Dong(); if(g) setTimeout(() => g.click(), 30); }
}
function v89Mo(tab){
  if(!V89.on) return; v89Css(); if(tab) V89.tab = tab;
  let el = V89.el;
  if(!el){ el = V89.el = document.createElement('div'); el.id = 'v89Tui'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Túi nhân vật');
    el.innerHTML = `<div class="hop"><button type="button" class="x" aria-label="Đóng">✕</button><div class="nv"></div><div class="phai"><div class="tabs">${V89_TAB.map(t => `<button type="button" data-tab="${t[0]}">${t[1]} ${t[2]}</button>`).join('')}</div><div class="nd"></div></div></div>`;
    el.addEventListener('click', v89Bam);
    ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), {passive: true}));
    document.body.appendChild(el); }
  v89Ve(); el.classList.add('on'); V89.mo = true;
  clearInterval(V89.t); V89.t = setInterval(() => { const g = document.getElementById('v89Gio'); if(g && typeof clock === 'number') g.textContent = fmt(clock); }, 1000);
}
function v89Dong(){ if(V89.el) V89.el.classList.remove('on'); V89.mo = false; clearInterval(V89.t); }
function v89Ngang(){
  const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
  try { const p = f && f.call(d); const k = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch(e){} }; if(p && p.then) p.then(k, k); else k(); } catch(e){}
}
// chạm 2 lần vào màn chơi = nhảy (vuốt để đi đã có ở v34; cần điều khiển + nút nhảy đã ẩn)
function v89Cham(){
  if(typeof cvs === 'undefined' || !cvs) return; let t0 = 0, x0 = 0, y0 = 0, lt = 0, lx = 0, ly = 0;
  cvs.addEventListener('pointerdown', e => { if((typeof V92 !== 'undefined' && V92.on) || e.pointerType === 'mouse') return; t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; }, true);
  cvs.addEventListener('pointerup', e => { if((typeof V92 !== 'undefined' && V92.on) || e.pointerType === 'mouse' || !v89Choi()) return; const n = performance.now();
    if(n - t0 > 262 || Math.hypot(e.clientX - x0, e.clientY - y0) > 16){ lt = 0; return; }
    if(n - lt < 424 && Math.hypot(e.clientX - lx, e.clientY - ly) < 68){ lt = 0; try { if(typeof v79kJump === 'function') v79kJump(); } catch(err){} }
    else { lt = n; lx = e.clientX; ly = e.clientY; } }, true);
}
// bản đồ chỉ để hình: bỏ chữ 'B' ở bản đồ tròn, bỏ nhãn tên trên bản đồ lớn (còn chấm + biểu tượng); tên địa điểm nằm ở cột dọc bên phải, bấm thẻ dọc để ẩn/hiện
function v89BanDo(){
  if(typeof miniCtx !== 'undefined' && miniCtx){ const f = miniCtx.fillText; miniCtx.fillText = function(t){ if(t === 'B') return; return f.apply(this, arguments); }; }
  if(typeof v64mLabels === 'function'){ const l0 = v64mLabels;
    v64mLabels = function(g, P, ox, oy, z, Wc, Hc){
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '16px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      for(const p of P){ if(p.small && z < .16) continue; const x = ox + p.x*z, y = oy + p.y*z; if(x < -20 || x > Wc + 20 || y < -20 || y > Hc + 20) continue; const sel = MAP.sel === p;
        g.fillStyle = sel ? '#ffd23f' : 'rgba(10,15,34,.78)'; g.beginPath(); g.arc(x, y, sel ? 16 : 13, 0, 6.2832); g.fill(); if(p.ic){ g.fillStyle = '#fff'; g.fillText(p.ic, x, y + 1); } }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }; }
  const gan = () => { const m = document.getElementById('v32Map'), box = document.getElementById('v32MapList'); if(!m || !box || document.getElementById('v89MapTab')) return !!m;
    m.classList.add('v89on'); const b = document.createElement('button'); b.type = 'button'; b.id = 'v89MapTab'; b.textContent = '☰ Địa điểm'; b.setAttribute('aria-label', 'Ẩn hoặc hiện danh sách địa điểm');
    b.onclick = e => { e.stopPropagation(); if(box.hidden){ try { mapList(''); } catch(err){} box.hidden = false; } else box.hidden = true; };
    m.appendChild(b); new MutationObserver(() => m.classList.toggle('v89ds', !box.hidden)).observe(box, {attributes: true, attributeFilter: ['hidden']}); return true; };
  if(!gan()){ let n = 0; const iv = setInterval(() => { if(gan() || ++n > 60) clearInterval(iv); }, 1000); }
}
(function v89Init(){
  if(!V89.on) return;
  v89Css();
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'v89Btn'; btn.textContent = '🎒'; btn.setAttribute('aria-label', 'Túi nhân vật: trang bị, vật phẩm, phương tiện, thời gian');
  btn.onclick = e => { e.stopPropagation(); V89.mo ? v89Dong() : v89Mo(); }; document.body.appendChild(btn);
  const xoay = document.createElement('div'); xoay.id = 'v89Xoay';
  xoay.innerHTML = '<div><div class="q">📱</div><p>Xoay ngang điện thoại để chơi</p><button type="button" class="c">Chơi ngang toàn màn hình</button><button type="button" class="d">Chơi dọc tạm</button></div>';
  xoay.querySelector('.c').onclick = v89Ngang; xoay.querySelector('.d').onclick = () => { V89.doc = true; document.body.classList.add('v89doc'); };
  document.body.appendChild(xoay);
  // chỉ gọn khi đang điều khiển nhân vật (màn đăng nhập, chế độ xem vẫn như cũ)
  setInterval(() => { const g = v89Choi(); if(g !== document.body.classList.contains('v89g')){ document.body.classList.toggle('v89g', g); if(!g) v89Dong(); } }, 262);
  // khoá zoom: lăn chuột, chụm 2 ngón, phím +/- đều đi qua zoomAt
  if(typeof zoomAt === 'function'){ const z0 = zoomAt; zoomAt = function(){ if(v89Choi()) return; return z0.apply(this, arguments); }; }
  v89Cham(); v89BanDo();
  window.addEventListener('keydown', e => { if(V89.mo && e.code === 'Escape'){ e.stopImmediatePropagation(); v89Dong(); } }, true);
  window.V89 = V89;
})();
