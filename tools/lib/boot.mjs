// tools/lib/boot.mjs — mở đảo 3D trong Chromium (SwiftShader), bỏ qua tài khoản/đoạn dẫn chuyện, khoá giờ. Dùng chung cho bot.
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
export async function boot({ mobile = false, hour = 10, url = 'http://localhost:3000/ocean.html', w = 1280, h = 800 } = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });   // vẽ bằng card NVIDIA (luật máy: không SwiftShader)
  const page = await browser.newPage(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' } : { viewport: { width: w, height: h } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
  await page.goto(url);
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
  await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
  await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
  await page.waitForTimeout(6000);
  await page.waitForFunction(() => !document.body.classList.contains('st-cut') && !__island.freeCam, null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => !__island.player.frozen && !__island.loading.veil, null, { timeout: 300000 }).catch(() => {});
  await page.evaluate(H => { __island.quality = () => {}; Object.defineProperty(__island.sky.state, 'hour', { get: () => H, set() {}, configurable: true }); }, hour);
  return { browser, page, errors };
}
