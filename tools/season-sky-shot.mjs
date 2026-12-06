// tools/season-sky-shot.mjs — chụp trời 4 mùa lúc 10h (nắng) để kiểm SEASON_SKY của sky.js. Chạy: node tools/season-sky-shot.mjs --url=http://localhost:3640/ocean.html --out=docs/shots/nang-cap/mua
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/nang-cap/mua'; fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
const res = {};
for (const s of ['xuan', 'ha', 'thu', 'dong']) {
  res[s] = await page.evaluate(s => { const c = __island; c.weather.setSeason(s); c.weather.set('clear'); c.sky.state.lock = 10; return s; }, s);
  await page.waitForTimeout(4000);
  res[s] = await page.evaluate(() => { const c = __island, S = c.sky.state; return { season: S.season, hour: S.hour, fog: '#' + c.scene.fog.color.getHexString() }; });
  await page.screenshot({ path: `${OUT}/troi-${s}.jpg`, type: 'jpeg', quality: 80 });
}
console.log(JSON.stringify(res), 'errors', errors.length, errors.slice(0, 3));
await browser.close();
