// tools/unify-shots.mjs — KIỂM KÊ PHONG CÁCH: chụp mọi khu từ trên cao (chéo 55 m) + mặt đất (camera người chơi)
// và đo draw call / tam giác ở mỗi khu. Ảnh: <out>/<id>-top.jpg · <id>-ground.jpg; số liệu: <out>/shots.json
// Chạy: node server/index.js &  rồi  node tools/unify-shots.mjs [--out=docs/shots/unify/before] [--only=id1,id2] [--mobile]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/unify/before', ONLY = arg('only') ? arg('only').split(',') : null, MOBILE = process.argv.includes('--mobile');
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ mobile: MOBILE, w: 1024, h: 640, hour: +(arg('hour') || 10), url: arg('url') || 'http://localhost:3000/ocean.html' });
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
  if (a.id === 'F') { await B(() => { __island.player.teleport(8.5, 236); window.__cam = { cam: [7.5, 4.4, 245], look: [20, 2.2, 196] }; }); await clear(); await page.waitForTimeout(2500); }
  if (a.id === 'H') { await B(() => { __island.player.teleport(-233, 6); window.__cam = { cam: [-246, 10.2, 14.5], look: [-194, 2.8, -11.5] }; }); await clear(); await page.waitForTimeout(2500); }
  if (a.id === 'G') { await B(([x, z]) => { __island.setQuality(0, true); const fz = z - 8, y = __island.terrain.heightAt(x, fz); __island.player.teleport(x + 1.0, fz + 7.2);
    window.__cam = { cam: [x - 8.2, y + 4.7, fz + 9.0], look: [x + 8.5, y + 1.9, fz - 3.2] }; }, [m.x, m.z]); await page.waitForTimeout(2500); }
  if (a.id === 'I') { await B(async () => { __island.setQuality(0, true); const { TF } = await import('/js/island/detail/kit-n2.js'), [px, pz] = TF.W(0.2, 6.2), [cx, cz] = TF.W(-14.6, 9.6), [lx, lz] = TF.W(2.0, -3.2);
    __island.player.teleport(px, pz); const cy = __island.terrain.heightAt(cx, cz), ly = __island.terrain.heightAt(lx, lz);
    window.__cam = { cam: [cx, cy + 5.0, cz], look: [lx, ly + 1.9, lz] }; }); await page.waitForTimeout(2500); }
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-ground.jpg`, type: 'jpeg', quality: 72 });
  if (a.id === 'mp:Hải đăng Mũi Sóng') await B(async () => { const lp = await import('/js/island/lighthouse/plan.js'), p = lp.toWorld(16, 4); __island.player.teleport(p[0], p[1]); });
  if (a.id === 'G') await B(([x, z]) => { const y = __island.terrain.heightAt(x, z); window.__cam = { cam: [x + 24, y + 47, z + 40], look: [x - 12, y, z + 2] }; }, [m.x, m.z]);
  else if (a.id === 'I') await B(async () => { const { TF } = await import('/js/island/detail/kit-n2.js'), [cx, cz] = TF.W(0, 56), [lx, lz] = TF.W(0, -4), ly = __island.terrain.heightAt(lx, lz);
    window.__cam = { cam: [cx, ly + 42, cz], look: [lx, ly, lz] }; });
  else await B(([x, z, id]) => {
    const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0);
    if (id === 'D') window.__cam = { cam: [x + 43, y + 56, z + 46], look: [x - 3, y + 1, z - 1] };
    else if (id === 'F') window.__cam = { cam: [42, y + 48, 268], look: [-4, y, 218] };
    else if (id === 'H') window.__cam = { cam: [-176, y + 55, 48], look: [-228, y, -2] };
    else window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] };
  }, [m.x, m.z, a.id]);
  await clear(); await page.waitForTimeout(2500);
  const t = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-top.jpg`, type: 'jpeg', quality: 72 });
  res.push({ id: a.id, n: a.n, ground: g, top: t }); console.log(a.id, JSON.stringify(g), JSON.stringify(t));
}
fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify({ res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
