// a11y.js — Bảng Cài đặt Trợ năng (Accessibility) trong menu ☰:
//   1. Tự động tôn trọng `prefers-reduced-motion: reduce` (có thể bật/tắt thủ công, lưu localStorage 'island.a11y').
//   2. Giảm chuyển động / nhấp nháy: tắt rung camera (camShake), tắt chớp sét (weather.js), giảm tốc độ hiệu ứng HUD.
//   3. Hỗ trợ mù màu: thêm ký hiệu ● ▲ ■ ★ ◆ ✚ lên 6 màu mặt Rubik (rubik.js) và các giọt màu (story/index.js).
//   4. Cỡ chữ lớn: tăng font HUD & thoại ×1.25.
const KEY = 'island.a11y';

const CSS = `
#bA11y{font-size:15px}
#a11yBox{position:fixed;z-index:45;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 55px);box-sizing:border-box;width:min(calc(100vw - 24px),377px);max-height:calc(100dvh - 76px);overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:13px;border-radius:21px;background:#101a2ef2;border:2px solid #ffffff38;color:#f2f4ff;font:600 14px/1.4 system-ui;box-shadow:0 8px 26px #0008}
#a11yBox[hidden]{display:none}
#a11yBox .a11y-hd{display:flex;align-items:center;gap:8px}
#a11yBox .a11y-hd b{flex:1;font-size:16px}
#a11yBox .a11y-x{min-width:44px;min-height:44px;border-radius:21px;border:1px solid #fff4;background:#ffffff14;color:#fff;font:700 16px system-ui;cursor:pointer}
#a11yBox .a11y-row{display:flex;align-items:center;gap:10px;width:100%;min-height:55px;padding:8px 13px;border-radius:13px;border:1px solid #fff3;background:#ffffff12;color:#f2f4ff;text-align:left;font:600 14px/1.35 system-ui;cursor:pointer}
#a11yBox .a11y-row[aria-checked=true]{border-color:#ffc23e;background:#ffc23e22}
#a11yBox .a11y-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
#a11yBox .a11y-txt small{font-size:12px;font-weight:500;opacity:.82}
#a11yBox .a11y-pill{flex:none;min-width:46px;padding:5px 10px;border-radius:13px;background:#ffffff1f;color:#d6dcf2;font:800 12px/1 system-ui;text-align:center}
#a11yBox .a11y-row[aria-checked=true] .a11y-pill{background:#ffc23e;color:#231600}
body.rs-modal #a11yBox{display:none}
@media (max-height:500px) and (orientation:landscape){#a11yBox{right:auto;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 55px)}}

/* 1. Giảm chuyển động / nhấp nháy: tắt rung/nháy vô hạn, giảm tốc độ hiệu ứng HUD */
body.a11y-motion #hudPill.ready,
body.a11y-motion #questHud.ready,
body.a11y-motion #stHud.go,
body.a11y-motion #o2.low{animation:none!important}
body.a11y-motion .jxOk,
body.a11y-motion .jxNo,
body.a11y-motion #ecoWallet.pulse,
body.a11y-motion #accBox .go,
body.a11y-motion #stBook .nd.can .pri,
body.a11y-motion #tut .ic,
body.a11y-motion .tutGlow,
body.a11y-motion #trBox .md,
body.a11y-motion #trTags button.hit,
body.a11y-motion #trTags button.bad,
body.a11y-motion #luScr,
body.a11y-motion #luScr .ray,
body.a11y-motion #luScr .star,
body.a11y-motion #luScr h2,
body.a11y-motion #luScr .sub,
body.a11y-motion #luScr .nw,
body.a11y-motion #luScr i.sp{animation:none!important}
body.a11y-motion #photoFlash,
body.a11y-motion .natFlash{display:none!important}
body.a11y-motion button,
body.a11y-motion [role=button]{transition:none!important}
body.a11y-motion button:active,
body.a11y-motion [role=button]:active{scale:1!important}
body.a11y-motion .fxPop{animation-duration:2.618s!important;animation-timing-function:ease-out!important}
body.a11y-motion .jxT.go{animation-duration:2.2s!important;animation-timing-function:ease-out!important}
body.a11y-motion #fxVeil{transition-duration:.618s!important}
body.a11y-motion .fxBar,
body.a11y-motion #fxRegion,
body.a11y-motion #stBars::before,
body.a11y-motion #stBars::after{transition-duration:1s!important}
body.a11y-motion #hudPill .ar,
body.a11y-motion #info,
body.a11y-motion #mgHud .mg-msg,
body.a11y-motion #o2{transition-duration:.618s!important}

/* 2. Cỡ chữ lớn: tăng font HUD & thoại ×1.25 */
body.a11y-large #hud{font-size:17.5px}
body.a11y-large #hudBar{height:42px;border-radius:21px;max-width:calc(100vw - 58px - env(safe-area-inset-left) - env(safe-area-inset-right))}
body.a11y-large #hudBar{overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
body.a11y-large #hudBar::-webkit-scrollbar{display:none}
body.a11y-large #hudBar>*{flex-shrink:0;height:42px;font-size:16.25px!important}
body.a11y-large #hudBar i{font-size:20px!important}
body.a11y-large #hudBar b{font-size:16.25px!important}
body.a11y-large #bMore{width:42px!important;height:42px!important;min-width:42px!important;font-size:22.5px!important}
body.a11y-large #moreMenu{top:calc(max(8px,env(safe-area-inset-top)) + 50px)!important}
body.a11y-large #moreMenu>*{font-size:18.75px!important}
body.a11y-large #hudPill{top:calc(max(8px,env(safe-area-inset-top)) + 47px);height:32px;border-radius:16px;font-size:15px}
body.a11y-large #hudPanel{top:calc(max(8px,env(safe-area-inset-top)) + 84px);width:min(280px,calc(100vw - 89px))}
body.a11y-large #stHud{font-size:16.25px}
body.a11y-large #stHud .d{font-size:15px}
body.a11y-large #questHud{font-size:16.25px}
body.a11y-large #questHud .hd{font-size:16.25px}
body.a11y-large #questHud .tag{font-size:15px}
body.a11y-large #questHud .claim{font-size:17.5px}
body.a11y-large #info{font-size:18.75px}
body.a11y-large #bAct .cap{font-size:15px}
@media (pointer:fine){body.a11y-large #bAct{font-size:21.25px}}
body.a11y-large #stSay{font-size:18.75px}
body.a11y-large #stSay .w{font-size:17.5px}
body.a11y-large #stSay p{font-size:20px}
body.a11y-large #stSay button{font-size:17.5px}
body.a11y-large #tQuiz{font-size:17.5px}
body.a11y-large #tQuiz .who{font-size:16.25px}
body.a11y-large #tQuiz .who b{font-size:17.5px}
body.a11y-large #tQuiz .chip{font-size:15px}
body.a11y-large #tQuiz h3{font-size:20px}
body.a11y-large #tQuiz .say{font-size:18.75px}
body.a11y-large #tQuiz .ch button,
body.a11y-large #tQuiz .row button{font-size:17.5px}
body.a11y-large #tQuiz .ex{font-size:16.25px}
body.a11y-large #quiz .sub{font-size:16.25px}
body.a11y-large #quiz h3{font-size:23.75px}
body.a11y-large #quiz button,
body.a11y-large #quiz .ex{font-size:18.75px}
body.a11y-large #tame h3{font-size:23.75px}
body.a11y-large #tame p,
body.a11y-large #tame button{font-size:18.75px}
body.a11y-large #whistle,
body.a11y-large #whistle button{font-size:17.5px}
body.a11y-large #mgHud{font-size:16.25px}
body.a11y-large #mgHud .mg-chip,
body.a11y-large #mgHud .mg-x{font-size:16.25px}
body.a11y-large #mgHud .mg-chip b{font-size:20px}
body.a11y-large #mgHud .mg-msg{font-size:18.75px}
body.a11y-large #mgHud .mg-bar button,
body.a11y-large #mgHud .mg-card button{font-size:18.75px}
body.a11y-large #mgHud .mg-bar button.sm{font-size:17.5px}
body.a11y-large #mgHud .mg-card h3{font-size:26.25px}
body.a11y-large #mgHud .mg-card p{font-size:18.75px}
body.a11y-large #brightBox,
body.a11y-large #a11yBox{font-size:17.5px}
body.a11y-large #a11yBox .a11y-hd b{font-size:20px}
body.a11y-large #a11yBox .a11y-row{font-size:17.5px}
body.a11y-large #a11yBox .a11y-txt small,
body.a11y-large #a11yBox .a11y-pill{font-size:15px}
body.a11y-large #tMode button,
body.a11y-large #qMode button{font-size:16.25px}
@media (max-width:480px){body.a11y-large #hudBar>*{padding:0 3px!important;gap:2px!important;font-size:16.25px!important}body.a11y-large #hudBar i{font-size:15px!important}body.a11y-large #hudBar b{font-size:16.25px!important}body.a11y-large #hudBar .ecoIc{width:13px!important;height:13px!important}body.a11y-large #hudBar #ecoWallet{gap:2px!important}body.a11y-large #hudBar #ecoWallet span{gap:1px!important}body.a11y-large #hudBar #ecoWallet span+span{padding-left:2px!important}}
@media (max-height:500px) and (orientation:landscape){body.a11y-large #hudBar>*{padding:0 6px!important}}
@media (max-width:379px){body.a11y-large #hudBar>*{padding:0 2px!important;gap:1px!important;font-size:16.25px!important}body.a11y-large #hudBar i{font-size:14px!important}body.a11y-large #hudBar b{font-size:16.25px!important}}
`;

export function createA11y(ctx) {
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }

  const state = {
    motion: typeof saved.motion === 'boolean' ? saved.motion : null,
    colorblind: !!saved.colorblind,
    largeText: !!saved.largeText,
  };
  const listeners = new Set();

  const isReducedMotion = () => state.motion !== null ? state.motion : !!(mq && mq.matches);

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.id = 'bA11y';
  btn.type = 'button';
  btn.textContent = '♿ Trợ năng';
  btn.title = 'Cài đặt trợ năng (giảm chuyển động, mù màu, cỡ chữ lớn)';
  (document.getElementById('moreMenu') || document.querySelector('.topbtns') || document.body).appendChild(btn);

  const box = document.createElement('div');
  box.id = 'a11yBox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Cài đặt trợ năng');
  box.innerHTML = `
    <div class="a11y-hd"><b>♿ Trợ năng</b><button type="button" class="a11y-x" aria-label="Đóng bảng trợ năng">✕</button></div>
    <button type="button" class="a11y-row" role="switch" data-k="motion" aria-checked="false">
      <span class="a11y-txt"><span>🎞️ Giảm chuyển động / nhấp nháy</span><small data-sub="motion">Tắt rung camera, chớp sét &amp; làm dịu hiệu ứng HUD</small></span>
      <span class="a11y-pill">TẮT</span>
    </button>
    <button type="button" class="a11y-row" data-auto-motion>↺ Theo cài đặt chuyển động của máy</button>
    <button type="button" class="a11y-row" role="switch" data-k="colorblind" aria-checked="false">
      <span class="a11y-txt"><span>🎨 Hỗ trợ mù màu</span><small>Thêm ký hiệu ● ▲ ■ ★ ◆ ✚ lên khối Rubik &amp; giọt màu</small></span>
      <span class="a11y-pill">TẮT</span>
    </button>
    <button type="button" class="a11y-row" role="switch" data-k="largeText" aria-checked="false">
      <span class="a11y-txt"><span>🔠 Cỡ chữ lớn (×1,25)</span><small>Tăng cỡ chữ HUD &amp; hộp thoại</small></span>
      <span class="a11y-pill">TẮT</span>
    </button>`;
  document.body.appendChild(box);

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function renderUI() {
    const vals = { motion: isReducedMotion(), colorblind: state.colorblind, largeText: state.largeText };
    for (const row of box.querySelectorAll('.a11y-row[role=switch]')) {
      const k = row.dataset.k, on = !!vals[k];
      row.setAttribute('aria-checked', String(on));
      row.querySelector('.a11y-pill').textContent = on ? 'BẬT' : 'TẮT';
    }
    const sub = box.querySelector('[data-sub="motion"]');
    if (sub) {
      const auto = state.motion === null && mq && mq.matches;
      sub.textContent = 'Tắt rung camera, chớp sét & làm dịu hiệu ứng HUD' + (auto ? ' (tự động theo máy)' : '');
    }
  }

  function apply() {
    const rm = isReducedMotion();
    document.body.classList.toggle('a11y-motion', rm);
    document.body.classList.toggle('a11y-color', state.colorblind);
    document.body.classList.toggle('a11y-large', state.largeText);
    renderUI();
    const detail = { reducedMotion: rm, colorblind: state.colorblind, largeText: state.largeText };
    for (const fn of listeners) try { fn(detail); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('a11y:change', { detail })); } catch (e) {}
  }

  function set(patch = {}) {
    if ('motion' in patch) state.motion = patch.motion === null ? null : !!patch.motion;
    if ('colorblind' in patch) state.colorblind = !!patch.colorblind;
    if ('largeText' in patch) state.largeText = !!patch.largeText;
    save();
    apply();
  }

  function toggle(k) {
    if (k === 'motion') set({ motion: !isReducedMotion() });
    else if (k === 'colorblind') set({ colorblind: !state.colorblind });
    else if (k === 'largeText') set({ largeText: !state.largeText });
  }

  box.addEventListener('click', e => {
    if (e.target.closest('.a11y-x')) { box.hidden = true; return; }
    if (e.target.closest('[data-auto-motion]')) { set({ motion: null }); return; }
    const row = e.target.closest('.a11y-row');
    if (row) toggle(row.dataset.k);
  });

  btn.onclick = () => { box.hidden = !box.hidden; };
  addEventListener('pointerdown', e => {
    if (!box.hidden && !box.contains(e.target) && e.target !== btn) box.hidden = true;
  }, true);
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && !box.hidden) { box.hidden = true; e.stopPropagation(); }
  });
  if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (state.motion === null) apply(); });

  apply();

  const api = {
    get reducedMotion() { return isReducedMotion(); },
    get colorblind() { return state.colorblind; },
    get largeText() { return state.largeText; },
    get state() { return { reducedMotion: isReducedMotion(), colorblind: state.colorblind, largeText: state.largeText }; },
    set,
    toggle,
    open: () => { box.hidden = false; },
    close: () => { box.hidden = true; },
    onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };
  ctx.a11y = api;
  return api;
}
