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
if (CLEAR && !/[?&]low\b/.test(arg('url') || '')) await B(m => { if (__island.setQuality) __island.setQuality(m ? 1 : 0, true); }, MOBILE);
const clear = () => CLEAR && B(() => { const c = __island; if (c.weather) { c.weather.set('clear', true); Object.assign(c.weather.cur, { c: 0.05, r: 0, w: 0.1, f: 0, snow: 0, hail: 0, hot: 0, wet: 0, cov: 0 }); } if (c.sky && c.sky.state) { c.sky.state.lock = 10; c.sky.state.hour = 10; } });
const res = [];
for (const a of A) {
  const m = a;
  await B(([x, z]) => { window.__cam = null; const P = __island.player; P.frozen = false; P.teleport(x, z); }, [m.x, m.z]);
  await clear(); await page.waitForTimeout(3500);
  // trainA: camera người chơi kẹt trong tường nhà ga → đặt camera mặt đất từ phía phố (lat −34 m, cao 2,2 m) nhìn vào cửa ga
  if (a.id === 'trainA') { await B(async () => { const r = await import('/js/island/train/route.js'), p = r.at(r.S_A - 8), q = r.at(r.S_A), tp = r.YA + r.PLAT_H, P = lat => [p.x - p.tz * lat, p.z + p.tx * lat], c = P(-36), l = [q.x - q.tz * -19, q.z + q.tx * -19];
    window.__cam = { cam: [c[0], tp + 2.4, c[1]], look: [l[0], tp + 4.5, l[1]] }; }); await page.waitForTimeout(2500); }
  // nhóm N3: đặt góc mặt đất khớp khung concept (tránh kẹt trong vòm E, vách đá islet, và khớp góc nội thất Hải đăng / bãi biển Làng chài & San hô)
  if (a.id === 'E') { await B(async () => { const { EXTRA } = await import('/js/island/layout.js'), E = EXTRA.find(e => e.id === 'E');
    const [x0, z0, x1, z1] = E.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, l = Math.hypot(cx, cz), ux = -cx / l, uz = -cz / l, rx = -uz, rz = ux;
    const W = (a, f) => [cx + rx * a + ux * f, cz + rz * a + uz * f], c = W(18, 34), lk = W(-6, -10);
    window.__cam = { cam: [c[0], 9.5, c[1]], look: [lk[0], 2.0, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'islet') { await B(async () => { const r = await import('/js/island/train/route.js'), s0 = r.TUNNEL.s0, p = r.at(s0 - 44), q = r.at(s0 - 2);
    const c = [p.x - p.tz * -5.2, p.z + p.tx * -5.2], lk = [q.x - q.tz * 7.2, q.z + q.tx * 7.2];
    window.__cam = { cam: [c[0], p.y + 6.5, c[1]], look: [lk[0], q.y + 3.8, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'mp:Hải đăng Mũi Sóng') { await B(async () => { const lp = await import('/js/island/lighthouse/plan.js');
    const off = lp.toWorld(-3.2, -2.0); __island.player.teleport(off[0], off[1], lp.Y0);
    const c = lp.toWorld(-3.9, -0.12), lk = lp.toWorld(4.2, 0.55);
    window.__cam = { cam: [c[0], lp.Y0 + 1.72, c[1]], look: [lk[0], lp.Y0 + 1.48, lk[1]] }; }); await page.waitForTimeout(3500); }
  if (a.id === 'mp:Làng chài Vịnh Én') { await B(async () => { const s = await import('/js/island/sea/site.js'), H = __island.terrain.heightAt;
    const c = s.toW(-10.5, 4.5), lk = s.toW(12.0, -24.0);
    window.__cam = { cam: [c[0], Math.max(2, H(...c)) + 4.8, c[1]], look: [lk[0], 1.8, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'reg:coral') { await B(async () => { const { REGIONS } = await import('/js/island/regions/plan.js'), R = REGIONS.find(r => r.id === 'coral');
    const c = R.toWorld(-30.5, 11.0), lk = R.toWorld(-9.0, -44.0), y0 = Math.max(0.5, R.h(-30.5, 11.0));
    window.__cam = { cam: [c[0], y0 + 2.6, c[1]], look: [lk[0], 1.4, lk[1]] }; }); await page.waitForTimeout(2500); }
  await page.waitForFunction(() => !__island.veiled && (!__island.loading || !__island.loading.veil), null, { timeout: 10000 }).catch(() => {});
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-ground.jpg`, type: 'jpeg', quality: 72 });
  if (a.id === 'mp:Hải đăng Mũi Sóng') await B(async ([x, z]) => { const lp = await import('/js/island/lighthouse/plan.js'), p = lp.toWorld(16, 4);
    __island.player.teleport(p[0], p[1], lp.Y0);
    const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0);
    window.__cam = { cam: [x + 38, y + 48, z + 38], look: [x, y + 10, z] }; }, [m.x, m.z]);
  else if (a.id === 'islet') await B(async () => { const r = await import('/js/island/train/route.js'), s0 = r.TUNNEL.s0, p = r.at(s0 - 68), q = r.at(s0 - 4);
    const c = [p.x - p.tz * -16, p.z + p.tx * -16], lk = [q.x - q.tz * 6, q.z + q.tx * 6];
    window.__cam = { cam: [c[0], p.y + 38, c[1]], look: [lk[0], q.y + 10, lk[1]] }; });
  else if (a.id === 'mp:Làng chài Vịnh Én') await B(([x, z]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0); window.__cam = { cam: [x + 34, y + 40, z + 34], look: [x, y, z] }; }, [m.x, m.z]);
  else await B(([x, z]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0); window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; }, [m.x, m.z]);
  await clear(); await page.waitForTimeout(2500);
  await page.waitForFunction(() => !__island.veiled && (!__island.loading || !__island.loading.veil), null, { timeout: 10000 }).catch(() => {});
  const t = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-top.jpg`, type: 'jpeg', quality: 72 });
  res.push({ id: a.id, n: a.n, ground: g, top: t }); console.log(a.id, JSON.stringify(g), JSON.stringify(t));
}
fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify({ res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
