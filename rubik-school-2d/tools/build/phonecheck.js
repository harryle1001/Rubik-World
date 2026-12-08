// Kiểm tra game trên điện thoại + máy tính bằng Playwright (Chromium).
// Dùng: node tools/build/phonecheck.js [url=http://localhost:8761/] [thư-mục-kết-quả=tools/build/phonecheck-out]
// Cần máy chủ đang chạy (node tools/build/serve.js . 8761). Kết quả: report.md, report.json, ảnh *.png.
// v78p: game chạy theo GIỜ THẬT → đêm/thời tiết nặng làm FPS thấp hơn ban ngày. Báo cáo ghi giờ trong game + thời tiết lúc đo.
//   Muốn so giữa các lần chạy thì ghim giờ: PC_AT=2026-12-02T21:30:00+07:00 node tools/build/phonecheck.js (giờ VN, giả đồng hồ trình duyệt).
//   Đo kỹ / ngân sách hiệu năng: node tools/build/v78p-perf.js --budget (xem README).
// Kiểm: lỗi console, tràn ngang, nút < 44px, chữ < 14px, nút lọt ra ngoài màn hình, FPS đứng yên / khi đi, nhân vật có đi được không.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = process.argv[2] || 'http://localhost:8761/';
const OUT = path.resolve(process.argv[3] || path.join(__dirname, 'phonecheck-out'));
const VIEWS = [
  { name: 'phone-portrait', w: 390, h: 844, touch: true },
  { name: 'phone-landscape', w: 844, h: 390, touch: true },
  { name: 'desktop', w: 1440, h: 900, touch: false },
];
// vùng bấm: 44px trên màn cảm ứng; máy tính dùng chuột theo WCAG 2.5.8 (≥ 24px)
const MIN_TAP_TOUCH = 44, MIN_TAP_MOUSE = 24, MIN_FONT = 14, FPS_OK = 40;
const IGNORE = /willReadFrequently|AudioContext|GPU stall due to ReadPixels/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// chạy trong trang: nút nhỏ, chữ nhỏ, tràn, nút ra ngoài màn hình
function audit({ MIN_TAP, MIN_FONT }) {
  const vw = innerWidth, vh = innerHeight;
  const vis = e => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return null;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return null;
    if (r.right < 0 || r.bottom < 0 || r.left > vw || r.top > vh) return null; return r; };
  const label = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')) +
    ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
  const smallTap = [], offscreen = [];
  document.querySelectorAll('button, a[href], [role=button], input, select, .mobctl').forEach(e => {
    const r = vis(e); if (!r) return;
    if (r.width < MIN_TAP - 0.5 || r.height < MIN_TAP - 0.5) smallTap.push({ el: label(e), w: Math.round(r.width), h: Math.round(r.height) });
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) offscreen.push({ el: label(e), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  });
  const smallText = [], seen = new Set();
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    if (!n.nodeValue.trim()) continue; const e = n.parentElement; if (!e || seen.has(e)) continue; seen.add(e);
    if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !vis(e)) continue;
    const px = parseFloat(getComputedStyle(e).fontSize); if (px < MIN_FONT - 0.01) smallText.push({ el: label(e), px });
  }
  return { overflowX: document.documentElement.scrollWidth - vw, smallTap, smallText, offscreen };
}

// đếm khung hình trong ms mili-giây
const fpsFor = (page, ms) => page.evaluate(ms => new Promise(res => { let n = 0, worst = 0; const t0 = performance.now(); let last = t0;
  const f = t => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else res({ fps: Math.round(n * 1000 / (t - t0)), worstMs: Math.round(worst) }); };
  requestAnimationFrame(f); }), ms);

// vị trí nhân vật (window.__dbg chỉ có ở localhost / file:)
const pos = page => page.evaluate(() => { try { return window.__dbg('[PLAYER.x, PLAYER.y]'); } catch (e) { return null; } });

async function moveFor(page, v, ms) {
  if (v.touch) {
    const box = await page.locator('#mJoy').boundingBox().catch(() => null);
    if (box) { // giữ cần điều khiển: sang phải rồi lên trên
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy); await page.mouse.down();
      await page.mouse.move(cx + box.width * 0.4, cy, { steps: 5 }); await sleep(ms / 2);
      await page.mouse.move(cx, cy - box.height * 0.4, { steps: 5 }); await sleep(ms / 2);
      await page.mouse.up(); return 'cần điều khiển';
    }
    // không có cần điều khiển: giữ NGÓN TAY kéo trên bản đồ (v34 "vuốt để đi" bỏ qua chuột → phải là chạm thật qua CDP)
    const w = await page.locator('#world').boundingBox().catch(() => null);
    if (w) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
      const cx = w.x + w.width / 2, cy = w.y + w.height / 2;
      await touch('touchStart', cx, cy);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', cx + i * 11, cy); await sleep(16); }
      await sleep(ms / 2);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', cx + 88, cy - i * 11); await sleep(16); }
      await sleep(ms / 2);
      await touch('touchEnd'); await cdp.detach();
      return 'vuốt bằng ngón tay';
    }
  }
  await page.keyboard.down('KeyD'); await sleep(ms / 2); await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyW'); await sleep(ms / 2); await page.keyboard.up('KeyW');
  return 'bàn phím';
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const report = { url: URL, at: new Date().toISOString(), views: [] };
  for (const v of VIEWS) {
    const ctx = await browser.newContext({ timezoneId: 'Asia/Ho_Chi_Minh', viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.touch ? 2 : 1, isMobile: v.touch, hasTouch: v.touch,
      userAgent: v.touch ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' : undefined });
    // Không đụng Firebase thật: chặn SDK + API Google, nhân vật thử chỉ sống trong trình duyệt thử này.
    await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
    if (process.env.PC_AT) await ctx.addInitScript(at => { const off = Date.parse(at) - Date.now(), D = Date;
      window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, process.env.PC_AT);
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push('lỗi JS: ' + e.message.slice(0, 200)));
    page.on('console', m => { if (m.type() !== 'error' || IGNORE.test(m.text())) return; const u = (m.location() || {}).url || '';
      if (/Failed to load resource/.test(m.text()) && /gstatic|googleapis|firebase/.test(u)) return; // Firebase do script tự chặn
      errors.push('console: ' + m.text().slice(0, 200) + (u ? ' — ' + u.replace(URL, '') : '')); });
    page.on('requestfailed', q => { if (!/gstatic|googleapis|firebase/.test(q.url())) errors.push('tải hỏng: ' + q.url().replace(URL, '') + ' ' + (q.failure() || {}).errorText); });
    const t0 = Date.now();
    await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
    const loadMs = Date.now() - t0;
    await sleep(2500);
    await page.locator('#cv-cover').click({ timeout: 5000 }).catch(() => {});
    await sleep(800);
    // v78f: màn hình tiêu đề — chụp ảnh rồi bấm “Bỏ qua” (thử luôn đường bỏ qua nhanh)
    if (await page.locator('#v78fTitle').count()) {
      await page.screenshot({ path: path.join(OUT, `${v.name}-title.png`) }).catch(() => {});
      await page.locator('#v78fTitle .v78ft-skip').click({ timeout: 5000 }).catch(() => errors.push('không bấm được "Bỏ qua" ở màn hình tiêu đề'));
      await sleep(600);
    }
    await page.locator('#lgGuest').click({ timeout: 8000 }).catch(() => errors.push('không bấm được "Chỉ xem, chưa chơi"'));
    await sleep(1200);
    // vào game bằng nhân vật thử (chỉ localhost có __dbg); không tạo tài khoản
    const entered = await page.evaluate(() => { try { return window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); !!PLAYER && PLAYER.x != null'); } catch (e) { return 'ERR ' + e.message; } });
    if (entered !== true) errors.push('không vào được game bằng nhân vật thử: ' + entered);
    await sleep(2500);
    // đóng các bảng chào mừng (lời dẫn truyện, quà điểm danh…) để đo đúng màn hình chơi
    const popups = [];
    for (let i = 0; i < 10; i++) {
      const hit = await page.evaluate(() => {
        const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
        const skip = [...document.querySelectorAll('button, [role=button], a')].find(b => vis(b) && /^\W*(Bỏ qua|Để sau\b.*)$/.test(b.textContent.trim()));
        const close = [...document.querySelectorAll('[aria-label="Đóng"], .mclose')].find(vis);
        const b = skip || close; if (!b) return null;
        const t = (b.closest('[role=dialog], .modal, .mbox, section, div') || b).textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
        b.click(); return t;
      });
      if (!hit) { if (i < 9) { await sleep(1500); continue; } break; } // lời dẫn truyện có thể hiện muộn
      popups.push(hit); await sleep(700);
    }
    await page.keyboard.press('Escape').catch(() => {});
    await sleep(800);
    await page.screenshot({ path: path.join(OUT, v.name + '-1-vao.png') });
    const MIN_TAP = v.touch ? MIN_TAP_TOUCH : MIN_TAP_MOUSE;
    const a = await page.evaluate(audit, { MIN_TAP, MIN_FONT });
    const scene = await page.evaluate(() => { try { return window.__dbg('fmt(clock) + " · " + WEATHERS[weather].name + (lightLevel() > .05 ? " · đêm" : "")'); } catch (e) { return '?'; } });
    const idle = await fpsFor(page, 4000);
    const p0 = await pos(page);
    const [moving, how] = await Promise.all([fpsFor(page, 4000), moveFor(page, v, 3600)]);
    await sleep(300);
    const p1 = await pos(page);
    const walked = p0 && p1 ? Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) : null;
    await page.screenshot({ path: path.join(OUT, v.name + '-2-sau-khi-di.png') });
    report.views.push({ ...v, scene, loadMs, idle, moving, moveBy: how, walked, popups, errors: [...new Set(errors)], ...a });
    await ctx.close();
    console.log(`${v.name} (${scene}): ${idle.fps} fps đứng / ${moving.fps} fps đi, đi được ${walked}px, ${errors.length} lỗi, ${a.smallTap.length} nút nhỏ, ${a.smallText.length} chữ nhỏ`);
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  const warn = (x, bad) => bad ? x + ' ⚠' : x;
  const md = ['# Kiểm tra điện thoại — ' + report.at, '', 'URL: ' + URL, '',
    '| Màn hình | Giờ game · thời tiết | Tải (s) | FPS đứng | FPS khi đi | Khung chậm nhất | Đi được | Lỗi | Tràn ngang | Nút nhỏ (cảm ứng < 44px, chuột < 24px) | Chữ < 14px | Nút ra ngoài |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...report.views.map(v => `| ${v.name} ${v.w}×${v.h} | ${v.scene} | ${(v.loadMs / 1000).toFixed(1)} | ${warn(v.idle.fps, v.idle.fps < FPS_OK)} | ${warn(v.moving.fps, v.moving.fps < FPS_OK)} | ${v.moving.worstMs} ms | ${warn(v.walked == null ? '?' : v.walked + 'px', !v.walked)} | ${warn(v.errors.length, v.errors.length)} | ${warn(v.overflowX > 0 ? v.overflowX + 'px' : 'không', v.overflowX > 0)} | ${v.smallTap.length} | ${v.smallText.length} | ${v.offscreen.length} |`)];
  for (const v of report.views) {
    md.push('', `## ${v.name} (đi bằng ${v.moveBy})`, '', `Ảnh: ${v.name}-1-vao.png, ${v.name}-2-sau-khi-di.png`);
    if (v.popups.length) md.push('', 'Bảng tự hiện khi vào game (đã đóng): ' + v.popups.map(p => '“' + p + '”').join(', '));
    if (v.errors.length) md.push('', '**Lỗi:**', ...v.errors.slice(0, 15).map(e => '- ' + e));
    if (v.smallTap.length) md.push('', '**Nút nhỏ hơn ' + (v.touch ? MIN_TAP_TOUCH : MIN_TAP_MOUSE) + 'px:**', ...v.smallTap.slice(0, 25).map(t => `- ${t.el} — ${t.w}×${t.h}`));
    if (v.smallText.length) md.push('', '**Chữ nhỏ hơn 14px:**', ...v.smallText.slice(0, 25).map(t => `- ${t.el} — ${t.px}px`));
    if (v.offscreen.length) md.push('', '**Nút lọt ra ngoài màn hình:**', ...v.offscreen.slice(0, 15).map(t => `- ${t.el} — x${t.x} y${t.y} ${t.w}×${t.h}`));
  }
  fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n') + '\n');
  console.log('Báo cáo:', path.join(OUT, 'report.md'));
})().catch(e => { console.error(e); process.exit(1); });
