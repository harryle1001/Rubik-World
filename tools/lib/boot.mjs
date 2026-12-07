// tools/lib/boot.mjs — mở đảo 3D trong Chromium (card GPU qua launch-args.mjs; SWIFTSHADER=1 = vẽ bằng CPU), bỏ qua tài khoản/đoạn dẫn chuyện, khoá giờ. Dùng chung cho bot.
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
import { launchArgs } from './launch-args.mjs';
const { chromium } = require('playwright');
export async function boot({ mobile = false, hour = 10, url = 'http://localhost:3000/ocean.html', w = 1280, h = 800, args = [], init = null, verbose = false } = {}) {
  const bt0 = Date.now();
  const log = (...m) => { if (verbose) console.log(`  [boot +${((Date.now() - bt0) / 1000).toFixed(1)}s]`, ...m); };
  log('launch', mobile ? 'mobile' : `${w}x${h}`);
  const browser = await chromium.launch({ args: launchArgs(args) });
  try {
    const page = await browser.newPage(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' } : { viewport: { width: w, height: h } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    if (init) await page.addInitScript(init);
    await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
    log('goto', url);
    await page.goto(url, { timeout: 120000 });
    log('wait ready');
    await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
    log('guest click');
    await page.locator('#accBox:not([hidden]) button[data-a="guest"]').first().click({ force: true, timeout: 15000 }).catch(() => {});
    await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); });
    await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
    await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
    await page.waitForTimeout(6000);
    log('wait unfreeze');
    await page.waitForFunction(() => !document.body.classList.contains('st-cut') && !__island.freeCam, null, { timeout: 20000 }).catch(() => {});
    await page.waitForFunction(() => !__island.player.frozen && !__island.loading.veil, null, { timeout: 300000 }).catch(() => {});
    await page.evaluate(H => { __island.quality = () => {}; Object.defineProperty(__island.sky.state, 'hour', { get: () => H, set() {}, configurable: true }); }, hour);
    log('done');
    return { browser, page, errors };
  } catch (err) {
    await browser.close().catch(() => {});
    throw err;
  }
}
