// tools/n6-shots.mjs — chụp nhóm N6 (spawn Cổng trường, plaza Quảng trường): trời quang 10h, đo lần vẽ/tam giác.
// Chạy: node tools/n6-shots.mjs --out=docs/shots/nang-cap/N6 [--url=http://localhost:3646/ocean.html] [--low] [--season=xuan] [--extra]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1], has = k => process.argv.includes(`--${k}`);
const OUT = arg('out') || 'docs/shots/nang-cap/N6'; fs.mkdirSync(OUT, { recursive: true });
let url = arg('url') || 'http://localhost:3646/ocean.html'; if (has('low')) url += (url.includes('?') ? '&' : '?') + 'low';
const { browser, page, errors } = await boot({ w: 1024, h: 640, url });
const B = (fn, a) => page.evaluate(fn, a);
await B(() => { const c = __island, pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; };
  const r = c.renderer; r.info.autoReset = false; const pr = c.post.render.bind(c.post); c.post.render = function () { r.info.reset(); const o = pr(...arguments); window.__ri = { calls: r.info.render.calls, tris: r.info.render.triangles }; return o; }; });
await B(low => { __island.setQuality(low ? 2 : 0, true); }, has('low'));
if (has('nodetail')) await B(() => { const l = []; __island.scene.traverse(o => { if (o.userData && o.userData.detail) l.push(o); }); l.forEach(o => o.parent.remove(o)); __island.detailLayer.list.length = 0; });   // 'trước': gỡ lớp chi tiết
await B(s => { const c = __island; if (s) c.weather.setSeason(s); c.weather.set('clear'); c.sky.state.lock = 10; }, arg('season') || null);
const MK = { spawn: [-65.6, 9], plaza: [-88.6, 9] };
const V = [];
for (const [id, [x, z]] of Object.entries(MK)) V.push({ id, x, z, kind: 'ground' }, { id, x, z, kind: 'top' });
if (has('extra')) V.push(
  { id: 'plaza', name: 'ground2', x: -88.6, z: 9, cam: [-76, 4.2, 22], look: [-90, 2, 6] },
  { id: 'plaza', name: 'ground3', x: -88.6, z: 9, cam: [-104, 4, 9], look: [-84, 2.5, 9] },
  { id: 'plaza', name: 'stalls', x: -88.6, z: 9, cam: [-70, 9, -10], look: [-90, 0, 10] },
  { id: 'spawn', name: 'ground2', x: -65.6, z: 9, cam: [-76, 4, 32], look: [-60, 2.5, 18] },
  { id: 'spawn', name: 'ground3', x: -65.6, z: 9, cam: [-76, 3.5, -14], look: [-60, 2.5, -4] },
  { id: 'spawn', name: 'ground4', x: -65.6, z: 9, cam: [-72, 3.2, 9], look: [-58, 3, 9] });
const res = [];
for (const v of V) {
  const nm = `${v.id}-${v.name || v.kind}`;
  await B(([x, z]) => { window.__cam = null; const P = __island.player; P.frozen = false; P.teleport(x, z); }, [v.x, v.z]);
  if (v.cam) await B(c => { window.__cam = { cam: c.cam, look: c.look }; }, v);
  else if (v.kind === 'top') await B(([x, z]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0); window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; }, [v.x, v.z]);
  await page.waitForTimeout(v.kind === 'ground' ? 3500 : 2500);
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${nm}.jpg`, type: 'jpeg', quality: 80 });
  res.push({ id: nm, ...g, ql: await B(() => __island.qualityLevel) }); console.log(nm, JSON.stringify(g));
}
const det = await B(() => { const o = []; __island.scene.traverse(q => { if (q.userData && q.userData.detail) o.push({ n: q.name, vis: q.visible, tris: q.userData.tris, counts: q.userData.counts }); }); return o; });
fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify({ res, det, errors: errors.slice(0, 12) }, null, 1));
console.log(JSON.stringify(det), 'errors', errors.length);
await browser.close();
