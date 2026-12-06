// tools/look-ab.mjs — chụp so sắc độ (trời quang 10h) vài khu, góc trên + mặt đất. node tools/look-ab.mjs --url=… --out=<thư mục> --tag=a --only=H,G
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/nang-cap/look', TAG = arg('tag') || 'a', ONLY = (arg('only') || 'H,G').split(','); fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
const MK = JSON.parse(fs.readFileSync('docs/shots/unify/walk-bot.json', 'utf8')).rows.filter(r => ONLY.includes(r.id));
await page.evaluate(() => { const c = __island, pu = c.player.update; c.weather.set('clear'); const W = c.weather.state || {}; for (const k of ['c','r','f','s']) if (typeof W[k] === 'number') W[k] = 0; c.sky.state.lock = 10;
  c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; }; });
for (const m of MK) {
  await page.evaluate(([x, z]) => { window.__cam = null; const P = __island.player; P.frozen = false; P.teleport(x, z); }, [m.x, m.z]);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/${m.id}-ground-${TAG}.jpg`, type: 'jpeg', quality: 80 });
  await page.evaluate(([x, z]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), 0); window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; }, [m.x, m.z]);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT}/${m.id}-top-${TAG}.jpg`, type: 'jpeg', quality: 80 });
}
console.log('xong', TAG, 'errors', errors.length);
await browser.close();
