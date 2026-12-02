// tools/arch-top.mjs — ảnh nhìn từ trên xuống một vùng (chọn chỗ đặt công trình): node tools/arch-top.mjs out.jpg x z [cao=60] [x2 z2 …]
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [out, ...nums] = process.argv.slice(2); const P = []; for (let i = 0; i + 1 < nums.length; i += 3) P.push([+nums[i], +nums[i + 1], +(nums[i + 2] || 60)]);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); } catch (e) {} });
await page.goto('http://localhost:3000/ocean.html?test');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => Object.defineProperty(__island.sky.state, 'hour', { get: () => 11, set() {}, configurable: true }));
let k = 0;
for (const [x, z, h] of P) {
  await page.evaluate(([x, z]) => { const c = __island; c.player.teleport(x, z); }, [x, z]);
  await page.waitForTimeout(6000);
  await page.evaluate(([x, z, h]) => { const c = __island, cam = c.camera; c.__top = () => { cam.position.set(x, c.terrain.heightAt(x, z) + h, z + 0.01); cam.lookAt(x, 0, z); }; const r = c.post.render; if (!c.__topWrap) { c.__topWrap = 1; c.post.render = function () { c.__top && c.__top(); return r.apply(this, arguments); }; } }, [x, z, h]);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: P.length > 1 ? out.replace(/\.jpg$/, `-${k++}.jpg`) : out, quality: 75, type: 'jpeg' });
}
await browser.close();
