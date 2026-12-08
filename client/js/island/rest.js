// rest.js — 🌿 NHẮC NGHỈ & ĐIỂM DỪNG TỰ NHIÊN (docs/gd-audit-loop.md §5.6; skill systems-balance §6, edu-games §6: không cơ chế gây nghiện).
//  · Chơi liền 34 phút (chỉ tính lúc trang đang mở) → thẻ "Nghỉ mắt chút nhé" (quy tắc 20-20-20: nhìn xa 20 s) — "😌 Nghỉ mắt 20 s" chạy đồng hồ
//    nhìn xa rồi tự đóng, hoặc "Chơi tiếp". Nhắc lại sau mỗi 21 phút. Rời trang ≥ 5 phút = đã nghỉ → đếm lại từ 0.
//  · Xong 1 chương (story/index.js gọi ctx.rest.stopPoint): chơi ≥ 21 phút → thẻ "Chỗ dừng đẹp — tiến độ đã lưu" (Chương tiếp / Nghỉ thôi);
//    chưa tới 21 phút → toast nhỏ rồi sang chương. "Nghỉ thôi": chương sau chỉ mở khi em đi tiếp ≥ 8 m (không tự kéo em chơi tiếp).
//  · Không thưởng/phạt theo thời gian, không đếm ngược bắt quay lại. Thẻ chờ lúc rảnh (không chen giữa câu hỏi, thoại, mini game).
// Bot Playwright (navigator.webdriver) không bị nhắc, trừ khi mở ?rest. φ: 34 · 21 phút (Fibonacci), thẻ rộng 377, chữ 15/21, bo 21, nghỉ mắt 20 s (khuyến nghị nhãn khoa).
const FIRST = 34 * 60, AGAIN = 21 * 60, STOP = 21 * 60, AWAY = 5 * 60e3, KEY = 'island.rest';
const CSS = `#rsCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:45;box-sizing:border-box;width:min(377px,calc(100vw - 26px));background:#f4fbef;color:#24361f;border-radius:21px;border-top:8px solid #6cbf5a;padding:21px;font:600 15px/1.5 system-ui;box-shadow:0 13px 34px #0008;text-align:center}
#rsCard .ic{font-size:42px;line-height:1.1}#rsCard h3{margin:5px 0 8px;font:900 21px system-ui}#rsCard p{margin:0 0 13px}#rsCard .t{font:900 34px system-ui;color:#3f8f34;margin:0 0 8px}
#rsCard .row{display:flex;gap:8px}#rsCard button{flex:1;min-height:52px;border:0;border-radius:13px;font:800 15px system-ui;cursor:pointer;background:#e2efd9;color:#24361f;touch-action:manipulation}#rsCard button.pri{background:#6cbf5a;color:#fff}`;

export function createRest(ctx) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bot = navigator.webdriver && !/[?&]rest\b/.test(location.search);   // công cụ tự động (Playwright) chạy hàng giờ: không chen thẻ, trừ ?rest
  let s0 = {}; try { s0 = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) {}
  let play = s0.play || 0, next = s0.next || FIRST, hidAt = 0, card = null, want = null, pend = null, pendAt = null, keep = 0;
  const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ play: Math.round(play), next })); } catch (e) {} };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hidAt = Date.now();
    else if (hidAt && Date.now() - hidAt >= AWAY) { play = 0; next = FIRST; persist(); }   // đã rời đi nghỉ ≥ 5 phút
  });
  const busy = () => card || document.body.classList.contains('rs-modal') || document.body.classList.contains('mg-on') || document.body.classList.contains('st-cut')
    || (ctx.intro && ctx.intro.open) || ctx.mgActive || document.getElementById('lnCard');
  function close() { if (!card) return; card.remove(); card = null; if (ctx.syncModal) ctx.syncModal(); else ctx.player.frozen = false; }
  function show(html, btns) {
    card = document.createElement('div'); card.id = 'rsCard'; card.setAttribute('role', 'dialog');
    card.innerHTML = html + `<div class="row">${btns.map((b, i) => `<button type="button" class="${i ? '' : 'pri'}" data-i="${i}">${b[0]}</button>`).join('')}</div>`;
    card.onclick = e => { const i = e.target.dataset && e.target.dataset.i; if (i != null) btns[+i][1](); };
    document.body.appendChild(card); ctx.player.frozen = true; ctx.sfx && ctx.sfx('ui');
  }
  function eyes() {   // 20 giây nhìn xa (quy tắc 20-20-20)
    let n = 20; card.innerHTML = `<div class="ic">🌳👀</div><h3>Nhìn thật xa nào</h3><p>Nhìn ra cửa sổ, cái cây hay ngọn núi xa nhất em thấy. Chớp mắt vài cái.</p><div class="t">20</div>`;
    const iv = setInterval(() => { if (!card) return clearInterval(iv); n--; const t = card.querySelector('.t'); if (t) t.textContent = n; if (n <= 0) { clearInterval(iv); close(); ctx.toast('🌿 Mắt khoẻ rồi! Chơi tiếp nào 😊', 2600); } }, 1000);
  }
  function remind() {
    const m = Math.round(play / 60);
    show(`<div class="ic">🌿</div><h3>Em đã chơi ${m} phút rồi!</h3><p>Nghỉ mắt một chút nhé: nhìn ra xa, uống ngụm nước, vươn vai thật dài. Đảo Rubik vẫn ở đây chờ em.</p>`,
      [['😌 Nghỉ mắt 20 s', eyes], ['Chơi tiếp', () => { close(); }]]);
    next = play + AGAIN; persist();
  }
  // gọi từ story/index.js khi xong 1 chương: cb = mở chương tiếp
  function stopPoint(C, cb) {
    if (play < STOP || bot) { ctx.toast(`🌙 Xong <b>${C.name}</b> — tiến độ đã lưu. Muốn dừng lúc nào cũng được!`, 3400); return cb(); }
    want = () => show(`<div class="ic">🌙</div><h3>Chỗ dừng đẹp!</h3><p>Em vừa ghép xong <b>${C.name}</b>, tiến độ đã lưu. Đây là lúc nghỉ thật hay — hoặc đi tiếp nếu em còn muốn.</p>`,
      [['▶ Chương tiếp', () => { close(); cb(); }], ['🌙 Nghỉ thôi', () => { close(); pend = cb; pendAt = null; ctx.toast('🌙 Hẹn gặp lại! Lần sau đi tiếp là chương mới tự mở.', 3400); }]]);
  }
  function update(dt) {
    if (document.hidden) return;
    play += dt; if ((keep += dt) > 5) { keep = 0; persist(); }
    if (pend) {   // "Nghỉ thôi" rồi vẫn đi tiếp ≥ 8 m → mở chương sau
      const p = ctx.player.pos; if (!pendAt) pendAt = [p.x, p.z]; else if (Math.hypot(p.x - pendAt[0], p.z - pendAt[1]) > 8 && !busy()) { const f = pend; pend = null; f(); }
    }
    if (busy()) return;
    if (want) { const f = want; want = null; f(); return; }
    if (play >= next && !bot) remind();
  }
  return ctx.rest = { update, stopPoint, get minutes() { return play / 60; }, remind };
}
