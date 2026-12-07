// account-hud.js — Lớp HUD đăng nhập của đảo 3D (thay hộp đăng nhập của game 2D trong iframe trước đây).
// Chip góc trên: 👤 tên · Lv (ví 🪙 đồng vàng · 💎 kim cương ở chip riêng — economy/wallet.js) → bấm mở bảng: ▶ Chơi ngay (khách, 1 chạm) · Đăng nhập / Tạo tài khoản (thu gọn), ô "Lưu đăng nhập".
// Đã lưu đăng nhập → vào thẳng. Kích thước theo φ: bo góc 13/21, đệm 13/21, chữ 13/16/21.
import { createAccount } from './data/account.js';
import { CREDIT } from './loader.js';

export function createAccountHud(ctx) {
  const acc = ctx.account = createAccount();
  const css = document.createElement('style');
  css.textContent = `#accChip{padding:5px 13px;border-radius:13px;border:2px solid #fff5;background:#1b1626aa;color:#fff;font:700 13px/1.3 system-ui;cursor:pointer;max-width:62vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#accChip b{color:#ffd36e}
#accBox{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:#0a1222b3;padding:13px;overflow-y:auto;-webkit-overflow-scrolling:touch}
#accBox .card{max-height:none;margin:auto 0;width:min(100%,377px);box-sizing:border-box;background:#fff8ec;color:#3a2a1a;border-radius:21px;padding:21px;border-top:8px solid #f0a23a;box-shadow:0 13px 34px #0008;font:16px/1.5 system-ui}
@media (max-height:500px) and (orientation:landscape){#accBox{place-items:start center}#accBox .card{padding:13px 21px;font-size:14px;line-height:1.35}}
#accBox h3{margin:0 0 8px;font-size:21px}#accBox h3.brand{display:flex;align-items:center;gap:13px}#accBox h3.brand img{width:34px;height:34px;border-radius:8px;box-shadow:0 3px 8px #0003}#accBox p{margin:0 0 13px;font-size:13px;opacity:.75}
#accBox label{display:block;font:700 13px system-ui;margin:8px 0 3px}
#accBox input[type=text],#accBox input[type=password]{width:100%;box-sizing:border-box;padding:10px 13px;border-radius:13px;border:2px solid #d9c6a3;background:#fff;font:600 16px system-ui;color:#3a2a1a}
#accBox .rem{display:flex;gap:8px;align-items:center;margin:13px 0;font:600 13px system-ui;cursor:pointer}
#accBox .row{display:flex;gap:8px;flex-wrap:wrap}#accBox .row button{flex:1 1 30%;padding:12px 8px;border-radius:13px;border:2px solid transparent;background:#efe3cc;color:#3a2a1a;font:800 15px system-ui;cursor:pointer}
#accBox .row button.pri{background:#f0a23a;color:#2a1a0a}
#accBox .go{display:block;width:100%;min-height:68px;margin:8px 0 5px;border:0;border-radius:21px;background:linear-gradient(#ffc04d,#f0a23a);color:#2a1a0a;font:900 26px system-ui;cursor:pointer;box-shadow:0 5px 0 #b8741c,0 8px 21px #f0a23a66;animation:accGo 1.618s ease-in-out infinite}
@keyframes accGo{50%{box-shadow:0 5px 0 #b8741c,0 0 34px #ffd23f}}#accBox p.sub{text-align:center;margin:0 0 8px}
#accBox details.lg{border-top:1px solid #e2cfa6;padding-top:8px}#accBox details.lg summary{min-height:44px;display:flex;align-items:center;font:800 14px system-ui;color:#7a5a2e;cursor:pointer}#accBox .msg{min-height:21px;margin:8px 0 0;color:#b23a2a;font:700 13px system-ui}
#accBox .stat{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:13px 0}#accBox .stat div{background:#f3e6cc;border-radius:13px;padding:8px 13px;font:700 13px system-ui}#accBox .stat b{display:block;font-size:21px}#accBox .stat .full{grid-column:1/-1;background:linear-gradient(135deg,#fff4d2,#f3e6cc)}
body.rs-modal #accChip,body.mg-on #accChip{display:none}`;
  document.head.appendChild(css);
  const row = document.getElementById('chipRow') || (() => { const r = document.createElement('div'); r.id = 'chipRow'; document.body.appendChild(r); const st = document.createElement('style'); st.textContent = `#chipRow{position:fixed;z-index:26;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 47px);display:flex;flex-wrap:wrap;gap:8px;max-width:calc(100vw - 80px);pointer-events:none}#chipRow>*{pointer-events:auto}body.rs-modal #chipRow,body.mg-on #chipRow{display:none}`; document.head.appendChild(st); return r; })();
  const chip = document.createElement('div'); chip.id = 'accChip'; chip.style.order = 1; chip.setAttribute('role', 'button'); chip.tabIndex = 0; row.appendChild(chip);
  const box = document.createElement('div'); box.id = 'accBox'; box.hidden = true; document.body.appendChild(box);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Gói Phụ huynh (premium.js): trạng thái gói + mã liên kết phụ huynh (sau cổng phụ huynh) + mã trường (giấy phép B2B)
  const KIND = { paid: '⭐ Gói Phụ huynh', trial: '🎁 Dùng thử', school: '🏫 Gói của trường', gift: '🎀 Được tặng' };
  const planHtml = () => { const e = acc.user && acc.user.plan; if (!e || acc.online === false) return '';
    return `<p style="margin:0 0 8px;font-weight:700">${e.on ? `${KIND[e.kind] || '⭐'} · đến ${new Date(e.until).toLocaleDateString('vi-VN')}` : '🌱 Đang chơi phần miễn phí'}</p>
      <div class="row" style="margin-bottom:8px"><button data-a="parent">👪 Mã liên kết phụ huynh</button></div>
      <details style="margin-bottom:13px;font:600 13px system-ui"><summary>🏫 Trường em có mã Trường Rubik?</summary><div class="row" style="margin-top:8px"><input type="text" id="accLic" maxlength="6" placeholder="Mã trường" style="flex:1 1 55%;text-transform:uppercase"><button data-a="lic">Nhập</button></div><div class="msg"></div></details>`; };
  const render = () => {
    const p = acc.profile;
    chip.innerHTML = p ? `<span class="nm">${acc.guest ? '🙂' : '👤'} ${esc(acc.name)} · </span>Lv <b>${p.level}</b>` : '👤 Đăng nhập';   // ví 🪙/💎 là chip riêng (economy/wallet.js)
    if (p && !acc.guest) { ctx.playerName = acc.name; try { localStorage.setItem('island.name', acc.name); } catch (e) {} }
  };
  acc.onChange(render);
  const close = () => { box.hidden = true; ctx.player && (ctx.player.frozen = false); };
  const open = () => {
    const p = acc.profile;
    if (p && !acc.guest) {
      const inv = (() => { try { return JSON.parse(localStorage.getItem('island.inventory') || '{}'); } catch (e) { return {}; } })();
      const stars = ctx.eco ? ctx.eco.stars() : (p.stars ?? inv.sao?.n ?? 0) | 0;
      const phaLe = ctx.eco ? ctx.eco.phaLe() : (p.phaLe ?? inv['pha-le']?.n ?? 0) | 0;
      box.innerHTML = `<div class="card"><h3>👤 ${esc(acc.name)}</h3><p>${acc.cloud ? `☁️ Tiến độ lưu trên máy chủ trường — chơi máy nào cũng được.${acc.user ? ` Mã bạn bè: <b style="letter-spacing:2px">${esc(acc.user.code)}</b>` : ''}` : `Tài khoản lưu trên máy này${acc.migrated ? ' (đã chuyển từ Trường Rubik 2D)' : ''}.`}</p>
        <div class="stat"><div>Cấp độ<b>${p.level}</b></div><div>Ví<b>🪙 ${p.money | 0} · 💎 ${p.gems | 0}</b></div><div>Kinh nghiệm<b>${p.exp | 0}/${acc.needExp(p.level)}</b></div><div>Cặp sách<b>🎒 ${Object.values(p.bag || {}).reduce((a, n) => a + n, 0)}/${p.cap || 21}</b></div><div class="full">Sao &amp; Pha lê<b>⭐ ${stars} · 💠 ${phaLe}</b></div></div>
        ${acc.cloud ? planHtml() : ''}<div class="row"><button class="pri" data-a="close">Chơi tiếp</button><button data-a="out">Đăng xuất</button></div></div>`;
    } else {
      // 60 giây đầu (gd-audit-loop §2): người mới chỉ cần 1 chạm "▶ Chơi ngay"; ô đăng nhập thu gọn (mở sẵn nếu máy đã nhớ tên)
      const known = !!acc.lastName();
      box.innerHTML = `<div class="card"><h3 class="brand"><img src="/icons/logo.svg" alt="">Đảo Rubik</h3>
        <button class="go" data-a="guest">▶ Chơi ngay</button><p class="sub">Không cần đăng nhập — tiến độ lưu trên máy này.</p>
        <details class="lg"${known ? ' open' : ''}><summary>👤 Đã có tài khoản? Đăng nhập</summary><p>${acc.online ? '☁️ Đăng nhập để lưu tiến độ lên máy chủ trường và chơi cùng bạn bè. Không cần email.' : 'Đăng nhập để lưu cấp độ, đồng vàng và đồ của bạn.'} Đừng dùng tên thật đầy đủ hay mật khẩu dùng ở nơi khác nhé.</p>
        <form id="accForm" autocomplete="on" onsubmit="return false"><label for="accName">Tên đăng nhập</label><input type="text" id="accName" name="username" maxlength="20" autocomplete="username" value="${esc(acc.lastName())}">
        <label for="accPass">Mật khẩu <small style="font-weight:600;opacity:.6">(ít nhất 6 ký tự)</small></label><input type="password" id="accPass" name="password" maxlength="40" autocomplete="current-password">
        <label class="rem"><input type="checkbox" id="accKeep" ${acc.nameRemembered() ? 'checked' : ''}> Nhớ tên đăng nhập (lần sau không phải gõ lại)</label>
        <label class="rem" style="margin-top:-5px"><input type="checkbox" id="accRem" checked> Lưu đăng nhập (lần sau vào thẳng, không cần mật khẩu)</label></form>
        <div class="row"><button class="pri" data-a="in">Đăng nhập</button><button data-a="new">Tạo tài khoản</button></div>
        <div class="msg" aria-live="polite"></div></details></div>${CREDIT}`;
      if (known) setTimeout(() => box.querySelector('#accPass').focus(), 50); else setTimeout(() => box.querySelector('.go').focus(), 50);
    }
    box.hidden = false; ctx.player && (ctx.player.frozen = true);
  };
  box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.tagName === 'INPUT' && box.querySelector('#accPass')) box.querySelector('[data-a=in]').click(); if (e.key === 'Escape') close(); });
  box.addEventListener('keyup', e => e.stopPropagation());
  box.addEventListener('click', async e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) { if (e.target === box && acc.profile) close(); return; }
    const msg = box.querySelector('.msg'), v = id => (box.querySelector(id) || {}).value || '', rem = !!(box.querySelector('#accRem') || {}).checked;
    if (a === 'close') return close();
    if (a === 'parent') { close(); return ctx.premium && ctx.premium.parentGate(); }
    if (a === 'lic') { const r = await acc.api('/license/join', { code: v('#accLic') }); if (r.error) { msg.textContent = r.error; return; } if (acc.user) acc.user.plan = r.plan; ctx.toast && ctx.toast('🏫 Đã nhận gói của trường! Học viện Pha Lê đang chờ em.'); return open(); }
    if (a === 'out') { acc.logout(); ctx.toast && ctx.toast('Đã đăng xuất.'); return open(); }
    if (a === 'guest') { acc.playGuest(); close(); ctx.toast && ctx.toast('🙂 Đang chơi khách — bấm 👤 để đăng nhập lưu tiến độ'); return; }
    const keepName = !!(box.querySelector('#accKeep') || {}).checked;
    msg.textContent = '…'; await acc.ready; const err = await (a === 'in' ? acc.login(v('#accName'), v('#accPass'), rem) : acc.register(v('#accName'), v('#accPass'), rem));
    if (err === 'reload') { msg.textContent = '☁️ Đang tải tiến độ của em…'; return; }
    if (err) { msg.textContent = err; return; }
    acc.rememberName(acc.name, keepName || rem);
    close(); ctx.sfx && ctx.sfx('ok'); ctx.toast && ctx.toast(`👋 Chào ${esc(acc.name)}!${rem ? ' Đã lưu đăng nhập trên máy này.' : ''}`);
  });
  acc.onExpired = () => { ctx.toast && ctx.toast('🔑 Phiên đăng nhập đã hết, em đăng nhập lại nhé.'); open(); };
  acc.ready.then(() => { if (!box.hidden && !acc.profile) open(); });
  chip.onclick = open; chip.onkeydown = e => { if (e.key === 'Enter') open(); };
  // vào game: đã "Lưu đăng nhập" → vào thẳng; chưa → mở bảng đăng nhập (có nút Chơi khách)
  if (acc.resume()) setTimeout(() => ctx.toast && ctx.toast(`👋 Chào mừng ${esc(acc.name)} quay lại!`), 1500);
  else { render(); setTimeout(open, 600); }
  render();
  return { open, account: acc };
}
