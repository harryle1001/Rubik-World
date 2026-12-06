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
  if (/^(acad-castle|acad-quay|alley)$/.test(a.id)) { await B(() => __island.setQuality && __island.setQuality(0, true)); await page.waitForFunction(() => !__island.zoneBusy, null, { timeout: 30000 }).catch(() => {}); }
  if (a.id === 'acad-castle') { await B(async () => { const { C, PLAT } = await import('/js/island/academy/plan.js'); __island.player.teleport(C[0] + 6, C[1] + 12, PLAT.y); window.__cam = { cam: [C[0] - 20, PLAT.y + 7.2, C[1] + 18], look: [C[0] + 10, PLAT.y + 4.8, C[1] - 26] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'acad-quay') { await B(async () => { const { C, QUAY } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] - 2.0, QUAY.y + 6.2, C[1] + 72.5], look: [C[0] + 14.5, QUAY.y + 2.5, C[1] + 58.0] }; }); await page.waitForTimeout(2500); }
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-ground.jpg`, type: 'jpeg', quality: 72 });
  await B(([x, z]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0); window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; }, [m.x, m.z]);
  if (a.id === 'acad-castle') await B(async () => { const { C, PLAT } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] - 40, PLAT.y + 54, C[1] + 26], look: [C[0] + 4, PLAT.y + 6, C[1] - 20] }; });
  if (a.id === 'acad-quay') await B(async () => { const { C, QUAY } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] - 16, QUAY.y + 22, C[1] + 82], look: [C[0] + 10, QUAY.y + 4.5, C[1] + 58] }; });
  if (a.id === 'alley') await B(async () => { const { C, PLAT } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] + 158, PLAT.y + 34, C[1] + 32], look: [C[0] + 124, PLAT.y + 5, C[1] - 26] }; });
  await clear(); await page.waitForTimeout(2500);
  const t = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-top.jpg`, type: 'jpeg', quality: 72 });
  res.push({ id: a.id, n: a.n, ground: g, top: t }); console.log(a.id, JSON.stringify(g), JSON.stringify(t));
}
fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify({ res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
