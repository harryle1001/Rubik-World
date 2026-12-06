// tools/n2-cam.mjs — chụp góc tuỳ ý: node tools/n2-cam.mjs --url=... --out=dir  "tên:camx,camy,camz,lookx,looky,lookz" ... (trời quang, giờ 10, card NVIDIA)
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const shots = process.argv.slice(2).filter(a => !a.startsWith('--')), OUT = arg('out') || 'docs/shots/nang-cap/N2-cam'; fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
await page.evaluate(() => { const c = __island, pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; }; try { c.weather.set('clear', true); } catch (e) {} });
for (const s of shots) {
  const [name, rest] = s.split(':'), v = rest.split(',').map(Number);
  await page.evaluate(v => { const P = __island.player; P.frozen = false; P.teleport(v[0], v[2]); window.__cam = { cam: v.slice(0, 3), look: v.slice(3) }; try { __island.weather.set('clear', true); } catch (e) {} }, v);
  await page.waitForTimeout(shots.indexOf(s) === 0 ? 16000 : 5000);
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 82 }); console.log('ok', name);
}
console.log(errors.filter(e => !/404|computeBounding/.test(e)).join('\n')); await browser.close();
