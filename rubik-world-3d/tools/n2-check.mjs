// tools/n2-check.mjs — đo lớp chi tiết đợt 2 (nhóm N2): lần vẽ + tam giác của từng khu ở mức 0 (máy tính, lớp chi tiết hiện) và mức 2 (?low, lớp tắt) — cùng góc ground/top như unify-shots.
// Chạy: node tools/n2-check.mjs --url=http://localhost:3642/ocean.html?weather=clear [--only=F,G] [--json=out.json]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const ONLY = arg('only') ? arg('only').split(',') : ['F', 'G', 'H', 'I', 'zen', 'destiny'];
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html?weather=clear' });
const logs = []; page.on('console', m => { const t = m.text(); if (/\[detail/.test(t)) logs.push(t); });
const B = (fn, a) => page.evaluate(fn, a);
const MK = JSON.parse(fs.readFileSync('docs/shots/unify/walk-bot.json', 'utf8')).rows;
await B(() => { const c = __island, pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; };
  const r = c.renderer; r.info.autoReset = false; const pr = c.post.render.bind(c.post); c.post.render = function () { r.info.reset(); const o = pr(...arguments); window.__ri = { calls: r.info.render.calls, tris: r.info.render.triangles }; return o; }; });
const res = [], SHOTS = arg('shots'); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LOW = !!arg('low');
await B(low => { try { __island.weather.set('clear'); } catch (e) {} if (!low) __island.detailLayer.update = () => {}; else __island.qualityLevel = 2;   window.__setDet = v => { __island.scene.traverse(o => { if (o.userData && o.userData.detail) o.visible = v; }); }; }, LOW);
for (const id of ONLY) {
  const m = MK.find(r => r.id === id); if (!m) continue;
  const row = { id };
  for (const view of ['ground', 'top']) {
    await B(([x, z, v]) => { const P = __island.player; P.frozen = false; if (v === 'ground') { window.__cam = null; P.teleport(x, z); } else { const c = __island, y = Math.max(c.terrain.heightAt(x, z), 0); window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; } }, [m.x, m.z, view]);
    await page.waitForTimeout(view === 'ground' ? 3500 : 2200);
    if (SHOTS) { await B(() => { try { __island.weather.set('clear'); } catch (e) {} }); await page.waitForTimeout(1500); await page.screenshot({ path: `${SHOTS}/${id}-${view}.jpg`, type: 'jpeg', quality: 80 }); }
    if (LOW) { await page.waitForTimeout(700); row[`low-${view}`] = await B(() => ({ ...window.__ri })); continue; }
    for (const on of [true, false]) { await B(v => __setDet(v), on); await page.waitForTimeout(700); row[`${on ? 'sau' : 'truoc'}-${view}`] = await B(() => ({ ...window.__ri })); }
    await B(v => __setDet(v), true);
  }
  if (LOW) row.lowVisible = await B(() => { const v = []; __island.scene.traverse(o => { if (o.userData && o.userData.detail) v.push(o.visible); }); return v; });
  const det = await B(id => { const out = []; __island.scene.traverse(o => { if (o.userData && o.userData.detail && /detail$/.test(o.name)) { let calls = 0, tris = 0, n = 0; o.traverse(c => { if (c.isMesh) { n++; tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3 * (c.isInstancedMesh ? c.count : 1); } }); out.push({ name: o.name, meshes: n, tris: Math.round(tris), visible: o.visible }); } }); return out; }, id);
  row.detail = det.filter(d => d.name.startsWith(id === 'zen' ? 'zen' : id)); res.push(row); console.log(JSON.stringify(row));
}
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ res, logs, errors: errors.slice(0, 10) }, null, 1));
console.log(logs.join('\n')); await browser.close();
