// tutorial.js — Hướng dẫn chơi lồng trong ngữ cảnh (Contextual Onboarding) + xem lại 3 bước từ menu ☰ (❓ Hướng dẫn).
// 4 gợi ý ngữ cảnh 1 lần (không khoá điều khiển player.frozen = false, lưu riêng từng cờ vào localStorage):
//   move (vào game, đi 5 m) · act (lại gần nút E / ✋ lần đầu) · swim (xuống nước lần đầu) · shop (mở cửa hàng lần đầu).
// Tỷ lệ vàng: bo góc 13/21 px, chữ 13 → 21 px, chuyển cảnh 0,382 / 0,618 s, nút chạm tối thiểu 42/44 px.
const KEY = 'island.tut';
const TIP_PREFIX = 'island.tut.';
const CSS = `
#tut{position:fixed;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 89px);transform:translate(-50%,-13px);z-index:28;width:min(92vw,377px);opacity:0;transition:opacity .618s,transform .618s;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#tut.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#tut.low{top:auto;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 110px);left:max(12px,env(safe-area-inset-left));width:min(calc(100vw - 89px),377px);transform:translateY(13px)}#tut.low.on{transform:none}
#tut .c{background:#fff8ec;color:#3a2a1a;border-radius:21px;padding:13px 21px 13px;border-top:8px solid #f0a23a;box-shadow:0 8px 34px #0006;text-align:center}
#tut .ic{font-size:34px;line-height:1.2;animation:tutB 1.618s ease-in-out infinite}
@keyframes tutB{50%{transform:translateY(-5px) scale(1.06)}}
#tut h3{margin:3px 0 5px;font:900 21px/1.25 system-ui}#tut p{margin:0 0 8px;font:600 15px/1.5 system-ui}#tut p b{color:#c0662a}
#tut .row{display:flex;align-items:center;gap:8px;margin-top:8px}
#tut .dots{display:flex;gap:5px;flex:1}#tut .dots i{width:8px;height:8px;border-radius:50%;background:#e2d3b5}#tut .dots i.on{background:#f0a23a;width:21px;border-radius:5px}
#tut button{min-height:44px;border-radius:13px;border:0;font:800 15px system-ui;cursor:pointer;touch-action:manipulation;white-space:nowrap}
#tut .skip{background:none;color:#8a7458;padding:0 8px}#tut .next{background:#f0a23a;color:#fff;padding:0 13px}
body.rs-modal #tut,body.mg-on #tut{display:none}
.tutGlow{animation:tutG 1.236s ease-in-out infinite!important;border-radius:21px}
@keyframes tutG{0%,100%{box-shadow:0 0 0 0 #ffd36e00}50%{box-shadow:0 0 0 8px #ffd36ecc}}
#tutTip{position:fixed;z-index:42;left:max(13px,env(safe-area-inset-left));bottom:max(13px,env(safe-area-inset-bottom));max-width:min(377px,max(180px,calc(50vw - 210px)));opacity:0;transform:translateY(13px);transition:opacity .382s,transform .382s;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#tutTip.on{opacity:1;transform:none}
body:has(#ldr.on) #tutTip:not(.shop){bottom:calc(max(13px,env(safe-area-inset-bottom)) + 62px)}#tutTip{transition:opacity .382s,transform .382s,bottom .382s}
#tutTip .card{position:relative;display:flex;align-items:center;gap:8px;background:#fff8ecf2;color:#3a2a1a;border-radius:16px;padding:8px 10px 8px 12px;border-left:5px solid #f0a23a;box-shadow:0 5px 21px #0004;overflow:hidden;pointer-events:none}
#tutTip.ok .card{border-left-color:#3fa36b;background:#effbf2f5}
#tutTip .ic{font-size:21px;line-height:1;flex:none}
#tutTip .bd{flex:1;min-width:0;font:600 13px/1.38 system-ui}
#tutTip .bd b{color:#b85a1c;font-weight:800}
#tutTip .bd .tt{display:block;font:800 13px/1.25 system-ui;color:#2e2418;margin-bottom:2px}
#tutTip .x{pointer-events:auto;flex:none;width:34px;height:34px;border:0;border-radius:50%;background:#efe3cc;color:#5a4630;font:800 14px/1 system-ui;cursor:pointer;touch-action:manipulation;padding:0;display:grid;place-items:center}
#tutTip .bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:#e6d7bd}
#tutTip .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f0a23a,#3fa36b);transition:width .18s}
@media (pointer:coarse){#tutTip{left:max(12px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));max-width:min(220px,calc(100vw - 204px))}#tutTip .bd{font-size:12px;line-height:1.35}#tutTip .x{width:44px;height:44px;font-size:15px}}
@media (pointer:coarse) and (orientation:portrait){#tutTip:not(.shop),body:has(#ldr.on) #tutTip:not(.shop){top:calc(max(8px,env(safe-area-inset-top)) + 78px);bottom:auto;max-width:min(320px,calc(100vw - 76px));transform:translateY(-13px)}#tutTip:not(.shop).on,body:has(#ldr.on) #tutTip:not(.shop).on{transform:none}body.hudOpen #tutTip:not(.shop){display:none!important}}
@media (max-height:500px) and (orientation:landscape){#tutTip{bottom:max(12px,env(safe-area-inset-bottom));max-width:min(377px,calc(100vw - 320px))}}
@media (max-width:899px){#tutTip.shop{top:calc(max(8px,env(safe-area-inset-top)) + 48px);bottom:auto;max-width:min(377px,calc(100vw - 24px))}}
#tutTip.hide,body.intro-on #tutTip,body.op-on #tutTip,body.st-cut #tutTip,body.mg-on #tutTip,body.rs-modal #tutTip:not(.shop),body.rs-modal:not(.eco-open) #tutTip{display:none!important}`;

const readFlag = k => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } };
const writeFlag = k => { try { localStorage.setItem(k, '1'); } catch (e) {} };

export function createTutorial(ctx) {
  const phone = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
  const trailer = /[?&]trailer\b/.test(location.search);
  const STEPS = [
    { ic: phone ? '👆🕹️' : '⌨️🖱️', t: 'Đi dạo quanh đảo',
      p: phone ? 'Đặt ngón tay ở <b>nửa trái</b> màn hình rồi kéo để đi. Vuốt <b>nửa phải</b> để nhìn xung quanh.'
        : 'Bấm <b>W A S D</b> hoặc <b>phím mũi tên</b> để đi, giữ <b>Shift</b> để chạy. Kéo chuột để nhìn xung quanh.',
      hint: 'Thử đi vài bước nào!', glow: phone ? ['#bRun', '#bJump'] : [] },
    { ic: '🏫✨', t: 'Vào lớp học & trò chơi',
      p: `Đi tới gần <b>cửa lớp</b>, thầy cô hay bạn bè. Khi hiện <b>nút cam</b> ở dưới, bấm vào${phone ? '' : ' (hoặc phím <b>E</b>)'} để học và chơi: cờ vua, Rubik, ngắm sao, ném rổ…`,
      glow: ['#bSchool'] },
    { ic: '🚲🎈🗺️', t: 'Xe, thú cưỡi & bản đồ',
      p: `Cột nút bên phải: <b>🚲</b> xe đạp, <b>🎈</b> khinh khí cầu, <b>🎶</b> gọi thú cưỡi. <b>🗺️</b> mở bản đồ${phone ? '' : ' (phím <b>M</b>)'}, <b>☀️</b> chỉnh độ sáng.`,
      glow: ['.vbtns', '#bMap', '#bBright'], low: true },
  ];

  // Bảng cấu hình thống nhất cho 4 gợi ý ngữ cảnh lồng trong chơi
  const TIPS = {
    move: {
      ic: phone ? '👆🕹️' : '⌨️🖱️',
      title: 'Đi lại & nhìn quanh',
      text: phone ? 'Kéo <b>nửa trái</b> để đi, vuốt <b>nửa phải</b> để nhìn quanh. Thử đi <b>5 m</b> nào!'
        : 'Bấm <b>W A S D</b> hoặc mũi tên để đi, giữ <b>Shift</b> chạy, kéo chuột nhìn quanh. Đi thử <b>5 m</b>!',
      doneText: 'Tuyệt vời! Em đã làm quen cách đi lại.',
      maxSec: 21, progress: true,
    },
    act: {
      ic: phone ? '✋' : '✨',
      title: 'Tương tác',
      text: phone ? 'Chạm nút cam <b>✋</b> bên phải để nói chuyện, mở cửa hoặc chơi!'
        : 'Bấm phím <b>E</b> (hoặc nhấp nút cam) để nói chuyện, mở cửa hoặc chơi!',
      doneText: 'Tốt lắm! Em đã biết cách tương tác.',
      glow: '#bAct', maxSec: 13, minShow: 2.618,
    },
    swim: {
      ic: '🏊',
      title: 'Bơi & lặn biển',
      text: phone ? 'Giữ <b>🤿 Lặn</b> để lặn ngắm san hô, chạm <b>⬆ Nổi</b> để ngoi lên.'
        : 'Giữ phím <b>Q</b> để lặn xuống ngắm san hô, bấm <b>Space</b> để nổi lên.',
      doneText: 'Sẵn sàng khám phá đại dương!',
      glow: phone ? '#bDive' : null, maxSec: 13, minShow: 2.618,
    },
    shop: {
      ic: '🛒',
      title: 'Cửa hàng Đảo Rubik',
      text: 'Dùng <b>🪙 đồng vàng</b> kiếm khi học & làm nhiệm vụ để mua đồ mặc, xe, thú cưng!',
      doneText: 'Chúc em mua sắm vui vẻ!',
      maxSec: 13, minShow: 1.618, shop: true,
    },
  };

  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'tut'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Hướng dẫn chơi');
  document.body.appendChild(el);
  const tipEl = document.createElement('div'); tipEl.id = 'tutTip'; tipEl.setAttribute('role', 'status'); tipEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(tipEl);

  let i = -1, start = null, moved = 0;
  let activeTip = null, tipShownSec = 0, tipCompleting = false, tipFinishT = 0, moveBase = null;
  let tipGlowEl = null, barFill = null, bootGrace = 0.618;

  const glowOff = () => document.querySelectorAll('.tutGlow').forEach(e => e.classList.remove('tutGlow'));
  const tipGlowOff = () => { if (tipGlowEl) { tipGlowEl.classList.remove('tutGlow'); tipGlowEl = null; } };

  function render() {
    const S = STEPS[i]; glowOff();
    el.innerHTML = `<div class="c"><div class="ic">${S.ic}</div><h3>${S.t}</h3><p>${S.p}</p><div class="row"><div class="dots">${STEPS.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`
      + `<button class="skip" type="button">Bỏ qua</button><button class="next" type="button">${i === STEPS.length - 1 ? 'Chơi thôi! 🎉' : 'Tiếp ➜'}</button></div></div>`;
    el.querySelector('.skip').onclick = () => done();
    el.querySelector('.next').onclick = () => go(i + 1);
    el.classList.toggle('low', !!S.low);
    for (const q of S.glow || []) { const e = document.querySelector(q); if (e) e.classList.add('tutGlow'); }
    ctx.sfx && ctx.sfx('ui');
  }
  function go(k) { if (k >= STEPS.length) return done(); hideTip(false); i = k; start = null; moved = 0; render(); el.classList.add('on'); }
  function done() { i = -1; el.classList.remove('on'); glowOff(); writeFlag(KEY); hideTip(true); }

  function isTipSeen(id) { return readFlag(KEY) || readFlag(TIP_PREFIX + id); }
  function hideTip(markSeen) {
    if (activeTip && markSeen) writeFlag(TIP_PREFIX + activeTip);
    activeTip = null; tipShownSec = 0; tipCompleting = false; tipFinishT = 0; barFill = null;
    tipGlowOff(); tipEl.classList.remove('on', 'ok', 'shop', 'hide');
  }
  function completeTip(id) {
    if (activeTip !== id || tipCompleting) return;
    writeFlag(TIP_PREFIX + id); tipCompleting = true; tipFinishT = 1.618;
    tipGlowOff(); tipEl.classList.add('ok');
    const txt = tipEl.querySelector('.txt'), T = TIPS[id];
    if (txt && T && T.doneText) txt.innerHTML = `✅ ${T.doneText}`;
    if (barFill) barFill.style.width = '100%';
    ctx.sfx && ctx.sfx('ok');
  }
  function showTip(id) {
    const T = TIPS[id]; if (!T || activeTip === id || isTipSeen(id)) return;
    hideTip(false); activeTip = id; tipShownSec = 0; tipCompleting = false; tipFinishT = 0;
    if (id === 'move' && moveBase === null) moveBase = ctx.player ? ctx.player.walkDist || 0 : 0;
    tipEl.innerHTML = `<div class="card"><div class="ic">${T.ic}</div><div class="bd"><span class="tt">${T.title}</span><span class="txt">${T.text}</span></div>`
      + `<button class="x" type="button" aria-label="Đóng gợi ý">✕</button>${T.progress ? '<div class="bar"><i></i></div>' : ''}</div>`;
    barFill = T.progress ? tipEl.querySelector('.bar i') : null;
    tipEl.querySelector('.x').onclick = () => hideTip(true);
    tipEl.classList.toggle('shop', !!T.shop);
    tipEl.classList.remove('ok', 'hide');
    tipEl.classList.add('on');
    if (T.glow) { const g = document.querySelector(T.glow); if (g) { g.classList.add('tutGlow'); tipGlowEl = g; } }
  }

  function worldReady() {
    if (trailer || i >= 0 || !ctx.warmed || (ctx.loading && ctx.loading.veil)) return false;
    const acc = ctx.account, box = document.getElementById('accBox');
    if (!acc || !acc.profile || (box && !box.hidden)) return false;
    if (ctx.intro && (ctx.intro.open || ctx.intro.pending || ctx.intro.decided === false)) return false;
    if (ctx.opening && ctx.opening.active) return false;
    return true;
  }
  function canShowPlayTip() {
    if (!worldReady() || ctx.mgActive || ctx.player.frozen) return false;
    const cl = document.body.classList;
    return !cl.contains('st-cut') && !cl.contains('rs-modal') && !cl.contains('mg-on') && !cl.contains('intro-on') && !cl.contains('op-on');
  }

  function tickActiveTip(dt) {
    const id = activeTip, T = TIPS[id]; if (!T) return;
    if (tipCompleting) { if ((tipFinishT -= dt) <= 0) hideTip(true); return; }
    const shopOpen = document.body.classList.contains('eco-open') && !!document.getElementById('ecoShop');
    const visibleNow = id === 'shop' ? shopOpen && worldReady() : canShowPlayTip();
    tipEl.classList.toggle('hide', !visibleNow);
    if (!visibleNow) {
      if (id === 'shop' && !shopOpen && tipShownSec >= (T.minShow || 0)) hideTip(true);
      else if (id === 'shop' && !shopOpen) hideTip(false);
      return;
    }
    tipShownSec += dt;
    if (id === 'move' && ctx.player) {
      const walked = Math.max(0, (ctx.player.walkDist || 0) - (moveBase || 0));
      if (barFill) barFill.style.width = Math.min(100, (walked / 5) * 100).toFixed(1) + '%';
      if (walked >= 5) { completeTip('move'); return; }
    } else if (id === 'act' && !ctx.actOffer) {
      hideTip(tipShownSec >= (T.minShow || 0)); return;
    } else if (id === 'swim') {
      if (ctx.dive && ctx.dive.diving) { completeTip('swim'); return; }
      if (!ctx.dive || !ctx.dive.swimming) { hideTip(tipShownSec >= (T.minShow || 0)); return; }
    }
    if (tipShownSec >= T.maxSec) hideTip(true);
  }

  return {
    show: () => go(0),
    done,
    get open() { return i >= 0; },
    get activeTip() { return activeTip; },
    get seen() {
      return {
        move: isTipSeen('move'), act: isTipSeen('act'),
        swim: isTipSeen('swim'), shop: isTipSeen('shop'),
      };
    },
    onAct() {
      if (activeTip === 'act') completeTip('act');
      else if (!isTipSeen('act') && canShowPlayTip()) writeFlag(TIP_PREFIX + 'act');
    },
    update(dt) {
      if (i >= 0) {
        if (i === 0) {   // bước 1: tự sang bước 2 khi em đã đi được 5 m (Fibonacci)
          const p = ctx.player.pos; if (!start) start = { x: p.x, z: p.z };
          moved = Math.hypot(p.x - start.x, p.z - start.z); if (moved > 5) go(1);
        }
        return;
      }
      if (readFlag(KEY)) { if (activeTip) hideTip(false); return; }
      if (!worldReady()) { if (activeTip) tickActiveTip(dt); return; }

      if (ctx.dive && ctx.dive.diving && activeTip !== 'swim' && !isTipSeen('swim')) writeFlag(TIP_PREFIX + 'swim');
      if (moveBase !== null && activeTip !== 'move' && !isTipSeen('move') && ctx.player && (ctx.player.walkDist || 0) - moveBase >= 5) {
        writeFlag(TIP_PREFIX + 'move');
      }

      const shopOpen = document.body.classList.contains('eco-open') && !!document.getElementById('ecoShop');
      if (shopOpen && !isTipSeen('shop') && activeTip !== 'shop') {
        if (activeTip) hideTip(tipCompleting);
        showTip('shop');
        return;
      }
      if (activeTip === 'move' && !tipCompleting && canShowPlayTip()) {
        if (ctx.dive && ctx.dive.swimming && !isTipSeen('swim')) { hideTip(false); showTip('swim'); return; }
        if (ctx.actOffer && !isTipSeen('act')) { hideTip(false); showTip('act'); return; }
      }

      if (activeTip) { tickActiveTip(dt); if (activeTip) return; }

      // Ưu tiên ngữ cảnh tức thời: mở cửa hàng → xuống nước → nút E/✋ → đi lại 5 m lúc mới vào game
      if (shopOpen && !isTipSeen('shop')) { showTip('shop'); return; }
      if (!canShowPlayTip()) return;
      if (bootGrace > 0) { bootGrace -= dt; return; }
      if (ctx.dive && ctx.dive.swimming && !isTipSeen('swim')) { showTip('swim'); return; }
      if (ctx.actOffer && !isTipSeen('act')) { showTip('act'); return; }
      if (!isTipSeen('move')) { showTip('move'); }
    },
  };
}
