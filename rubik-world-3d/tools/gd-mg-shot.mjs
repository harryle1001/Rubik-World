// tools/gd-mg-shot.mjs — chụp mini game (ảnh trước/sau skill game-design): mở game, chờ, chụp 2 khoảnh khắc, bấm thử đáp án/nút, ghi lỗi console.
// Chạy: node tools/gd-mg-shot.mjs --out=<thư-mục> [--url=…] [--only=reader,garden] [--mobile]
import fs from 'fs'; import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/gd-world/mg', ONLY = (arg('only') || 'reader,garden,house-tour,football,basketball').split(','), MOBILE = process.argv.includes('--mobile');
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ mobile: MOBILE, url: arg('url') || undefined });
await page.evaluate(() => { const c = __island; if (c.premium) c.premium.allow = () => true; });
for (const k of ONLY) {
  const ok = await page.evaluate(k => { const q = __island.mg.doorOf ? __island.mg.doorOf(k) : null; return __island.mg.start(k, q); }, k);
  if (!ok) { console.log(k, 'không mở được'); continue; }
  await page.waitForTimeout(13000); await page.screenshot({ path: `${OUT}/${k}-1.jpg`, quality: 70 });
  const bar = await page.evaluate(() => [...document.querySelectorAll('#mgHud .mg-bar button, #mgHud .mg-msg')].map(b => b.textContent.trim()).filter(Boolean).slice(0, 5));
  await page.evaluate(() => { const b = document.querySelector('#mgHud .mg-bar button.on') || document.querySelector('#mgHud .mg-bar button'); if (b) b.click(); });
  await page.waitForTimeout(4000); await page.screenshot({ path: `${OUT}/${k}-2.jpg`, quality: 70 });
  const msg = await page.evaluate(() => (document.querySelector('#mgHud .mg-msg') || {}).textContent || '');
  console.log(JSON.stringify({ k, bar, msg: msg.slice(0, 120) }));
  await page.evaluate(() => __island.mg.exit && __island.mg.exit()); await page.waitForTimeout(1500);
}
console.log('lỗi console:', errors.length ? errors.slice(0, 8) : 'không');
await browser.close();
