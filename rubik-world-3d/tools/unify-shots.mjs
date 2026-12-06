// tools/unify-shots.mjs — KIỂM KÊ PHONG CÁCH: chụp mọi khu từ trên cao (chéo 55 m) + mặt đất (camera người chơi)
// và đo draw call / tam giác ở mỗi khu. Ảnh: <out>/<id>-top.jpg · <id>-ground.jpg; số liệu: <out>/shots.json
// Chạy: node server/index.js &  rồi  node tools/unify-shots.mjs [--out=docs/shots/unify/before] [--only=id1,id2] [--mobile]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/unify/before', ONLY = arg('only') ? arg('only').split(',') : null, MOBILE = process.argv.includes('--mobile');
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ mobile: MOBILE, w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
const B = (fn, a) => page.evaluate(fn, a);
if (process.argv.includes('--clear')) await B(() => { const w = __island.weather; w.set('clear', true); Object.assign(w.cur, { c: 0.05, r: 0, w: 0.1, f: 0, wet: 0, snow: 0, hail: 0 }); setInterval(() => w.set('clear', true), 3000); });   // trời quang để so màu với concept
// mốc: lấy từ walk-bot.json (chạy tools/walk-bot.mjs trước); bỏ bến phà / lồng bè (đã có khu cha)
const MK = JSON.parse(fs.readFileSync(arg('marks') || 'docs/shots/unify/walk-bot.json', 'utf8')).rows.filter(r => !/^mp:(Bến|Lồng)/.test(r.id));
const A = MK.filter(r => !ONLY || ONLY.includes(r.id));
await B(() => { const c = __island, pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; };
  const r = c.renderer; r.info.autoReset = false; const pr = c.post.render.bind(c.post); c.post.render = function () { r.info.reset(); const o = pr(...arguments); window.__ri = { calls: r.info.render.calls, tris: r.info.render.triangles }; return o; }; });
const CLEAR = process.argv.includes('--clear');   // trời quang: ctx.weather.set('clear') + giờ khoá 10 h (ảnh so concept không dính mưa/tuyết)
const clear = () => CLEAR && B(() => { const c = __island; if (c.weather) { c.weather.set('clear', true); Object.assign(c.weather.cur, { c: 0.05, r: 0, w: 0.1, f: 0, snow: 0, hail: 0, hot: 0, wet: 0, cov: 0 }); } if (c.sky && c.sky.state) { c.sky.state.lock = 10; c.sky.state.hour = 10; } });
const res = [];
for (const a of A) {
  const m = a;
  await B(([x, z]) => { window.__cam = null; const P = __island.player; P.frozen = false; P.teleport(x, z); }, [m.x, m.z]);
  await clear(); await page.waitForTimeout(3500);
  // trainA: camera người chơi kẹt trong tường nhà ga → đặt camera mặt đất từ phía phố (lat −34 m, cao 2,2 m) nhìn vào cửa ga
  if (a.id === 'trainA') { await B(async () => { const r = await import('/js/island/train/route.js'), p = r.at(r.S_A - 8), q = r.at(r.S_A), tp = r.YA + r.PLAT_H, P = lat => [p.x - p.tz * lat, p.z + p.tx * lat], c = P(-36), l = [q.x - q.tz * -19, q.z + q.tx * -19];
    window.__cam = { cam: [c[0], tp + 2.4, c[1]], look: [l[0], tp + 4.5, l[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'zen') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const l = await import('/js/island/layout.js'), [TX, TZ] = l.TEMPLE_C, R = Math.PI / 4, C = Math.cos(R), S = Math.sin(R), W = (u, v) => [TX + u * C + v * S, TZ - u * S + v * C], y = __island.terrain.heightAt(TX, TZ), p0 = W(5.6, 3.8), p1 = W(14.8, -6.4);
    window.__cam = { cam: [p0[0], y + 3.2, p0[1]], look: [p1[0], y + 1.5, p1[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'destiny') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const P = await import('/js/island/destiny-plan.js'), [OX, OZ] = P.O, y = __island.terrain.heightAt(OX, OZ);
    window.__cam = { cam: [OX - 5, y + 5.2, OZ + 23], look: [OX - 3, y + 6.0, OZ - 16] }; }); await page.waitForTimeout(2500); }
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-ground.jpg`, type: 'jpeg', quality: 72 });
  await B(([x, z, id]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0);
    if (id === 'zen') { c.setQuality && c.setQuality(0, true); window.__cam = { cam: [x + 36, y + 44, z + 36], look: [x - 1, y + 1, z - 1] }; }
    else if (id === 'destiny') { c.setQuality && c.setQuality(0, true); window.__cam = { cam: [x - 12, y + 94, z + 32], look: [x + 1, y + 4, z - 5] }; }
    else window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; }, [m.x, m.z, a.id]);
  await clear(); await page.waitForTimeout(2500);
  const t = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-top.jpg`, type: 'jpeg', quality: 72 });
  res.push({ id: a.id, n: a.n, ground: g, top: t }); console.log(a.id, JSON.stringify(g), JSON.stringify(t));
}
fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify({ res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
