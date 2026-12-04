// tools/walk-jank.mjs — đo "đi giật": vào game (khách), dịch chuyển tới 1 điểm, giữ W đi 8 s, ghi từng khung:
// thời gian khung, quãng người chơi đi, quãng camera đi → báo khung dài, khung đứng hình, tốc độ lệch trung vị.
//   GPU=1 node tools/walk-jank.mjs [--url=http://localhost:3721] [--at=academy|town] [--json=out.json] [--shot=a.png]
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const URL = arg('url') || 'http://localhost:3721', AT = arg('at') || 'academy', T = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await page.goto(URL + '/ocean.html');
await page.waitForSelector('#accBox:not([hidden]) [data-a="guest"]', { timeout: 60000 }); await page.click('#accBox [data-a="guest"]');
await page.waitForFunction(() => window.__island && __island.warmed, null, { timeout: 120000 });
for (let i = 0; i < 20; i++) { await page.keyboard.press('Escape'); await T(300); if (await page.evaluate(() => document.getElementById('intro'))) await page.click('#intro .sk').catch(() => {}); }
const pt = await page.evaluate(async at => {
  let x = 0, z = 0;
  if (at === 'academy') { const P = await import('/js/island/academy/plan.js'); [x, z] = P.toWorld(-21, -21); }
  else if (/^-?[\d.]+,-?[\d.]+$/.test(at)) { const P = await import('/js/island/academy/plan.js'); [x, z] = P.toWorld(...at.split(',').map(Number)); }
  else { const L = await import('/js/island/layout.js'); [x, z] = L.SPAWN || [0, 0]; }
  const p = __island.player; p.vehicle = null; p.teleport(x, z); return [x, z];
}, AT);
await T(25000); for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await T(200); }
await page.evaluate(() => {
  const c = __island, p = c.player; const R = window.__jk = { f: [] }; let last = performance.now(), lp = p.pos.clone(), lc = c.camera.position.clone();
  (function f() { const n = performance.now(); R.f.push([n - last, p.pos.distanceTo(lp), c.camera.position.distanceTo(lc)]); last = n; lp.copy(p.pos); lc.copy(c.camera.position); if (!R.stop) requestAnimationFrame(f); })();
});
if (process.argv.includes('--prof')) await page.evaluate(() => {
  const c = __island, r = c.renderer, P = window.__pf = { upd: {}, render: 0, calls: 0, tris: 0, n: 0 };
  r.info.autoReset = false; const pr = c.post.render.bind(c.post); c.post.render = function () { r.info.reset(); const t = performance.now(); pr(); P.render += performance.now() - t; P.calls += r.info.render.calls; P.tris += r.info.render.triangles; P.n++; };
  for (const [k, o] of Object.entries(c)) if (o && typeof o === 'object' && typeof o.update === 'function' && !o.isObject3D) { const u = o.update.bind(o); o.update = function () { const t = performance.now(); const v = u.apply(null, arguments); P.upd[k] = (P.upd[k] || 0) + performance.now() - t; return v; }; }
});
await page.keyboard.down('KeyW'); await T(8000); await page.keyboard.up('KeyW');
const r = await page.evaluate(() => {
  const R = window.__jk; R.stop = 1; const f = R.f.slice(5), dt = f.map(a => a[0]).sort((a, b) => a - b), q = p => dt[Math.min(dt.length - 1, Math.floor(dt.length * p))];
  const sp = f.filter(a => a[1] > 1e-4).map(a => a[1] / (a[0] / 1000)), s = [...sp].sort((a, b) => a - b), med = s[s.length >> 1] || 0;
  const cs = f.filter(a => a[2] > 1e-4).map(a => a[2] / (a[0] / 1000)), cS = [...cs].sort((a, b) => a - b), cmed = cS[cS.length >> 1] || 0;
  const c = __island; return { frames: f.length, fps: +(f.length / (f.reduce((a, b) => a + b[0], 0) / 1000)).toFixed(1), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: Math.round(dt[dt.length - 1]),
    long50: dt.filter(x => x > 50).length, still: f.filter(a => a[1] < 1e-4).length, speedMed: +med.toFixed(2), speedOff: sp.filter(x => Math.abs(x - med) > 0.35 * med).length, camOff: cs.filter(x => Math.abs(x - cmed) > 0.35 * cmed).length,
    pr: +c.renderer.getPixelRatio().toFixed(2), pos: [c.player.pos.x, c.player.pos.y, c.player.pos.z].map(v => +v.toFixed(1)) };
});
r.prof = await page.evaluate(() => { const P = window.__pf; if (!P) return null; const n = P.n || 1; return { renderMs: +(P.render / n).toFixed(1), calls: Math.round(P.calls / n), tris: Math.round(P.tris / n), upd: Object.entries(P.upd).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + (v / n).toFixed(2)) }; });
if (process.argv.includes('--prof')) r.groups = await page.evaluate(async () => { const T3 = await import('three'), cm = __island.camera; const FR = new T3.Frustum().setFromProjectionMatrix(new T3.Matrix4().multiplyMatrices(cm.projectionMatrix, cm.matrixWorldInverse)), SP = new T3.Sphere(); const c = __island, cam = c.camera, fr = new c.camera.constructor().constructor; const THREE = c.scene.constructor; const out = {};
  for (const g of c.scene.children) { if (!g.visible) continue; let tris = 0, meshes = 0, shadow = 0; g.traverseVisible(o => { if (!o.isMesh && !o.isInstancedMesh) return; const geo = o.geometry; if (!geo || !geo.attributes.position) return; if (o.frustumCulled !== false) { if (!geo.boundingSphere) geo.computeBoundingSphere(); if (!FR.intersectsSphere(SP.copy(geo.boundingSphere).applyMatrix4(o.matrixWorld))) return; } const n = (geo.index ? geo.index.count : (geo.attributes.position ? geo.attributes.position.count : 0)) / 3 * (o.isInstancedMesh ? o.count : 1); tris += n; meshes++; if (o.castShadow) shadow += n; });
    if (tris > 3000) out[(g.name || g.type) + '#' + g.id] = [Math.round(tris / 1000) + 'k', meshes, Math.round(shadow / 1000) + 'k sh']; }
  return Object.fromEntries(Object.entries(out).sort((a, b) => parseInt(b[1][0]) - parseInt(a[1][0])).slice(0, 18)); });
if (process.argv.includes('--prof')) r.scene = await page.evaluate(() => { const c = __island, r = c.renderer; let L = { point: 0, spot: 0, dir: 0, shadow: 0, pointVis: 0 }, mats = new Set(), progs = r.info.programs ? r.info.programs.length : 0;
  c.scene.traverse(o => { if (o.isPointLight) { L.point++; if (o.visible) L.pointVis++; } if (o.isSpotLight) L.spot++; if (o.isDirectionalLight) L.dir++; if (o.isLight && o.castShadow) L.shadow++; if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m)); });
  const passes = c.post && c.post.composer ? c.post.composer.passes.filter(p => p.enabled).map(p => p.constructor.name) : null;
  const t0 = performance.now(); for (let i = 0; i < 10; i++) r.render(c.scene, c.camera); const scene10 = (performance.now() - t0) / 10;
  r.shadowMap.autoUpdate = false; const t1 = performance.now(); for (let i = 0; i < 10; i++) r.render(c.scene, c.camera); const noShadow = (performance.now() - t1) / 10; r.shadowMap.autoUpdate = true;
  let objs = 0, auto = 0, vis = 0, meshes = 0; const byTop = {}; for (const g of c.scene.children) { let n = 0, a = 0; g.traverse(o => { n++; if (o.matrixAutoUpdate) a++; }); objs += n; auto += a; if (n > 300) byTop[(g.name || g.type) + '#' + g.id] = [n, a, g.visible]; }
  c.scene.traverseVisible(o => { vis++; if (o.isMesh) meshes++; });
  const t2 = performance.now(); for (let i = 0; i < 10; i++) c.scene.updateMatrixWorld(); const mw = (performance.now() - t2) / 10;
  return { objs, auto, vis, meshes, mwMs: +mw.toFixed(1), byTop: Object.fromEntries(Object.entries(byTop).sort((a, b) => b[1][0] - a[1][0]).slice(0, 14)), L, mats: mats.size, progs, passes, sceneMs: +scene10.toFixed(1), sceneNoShadowMs: +noShadow.toFixed(1), shadowSize: c.renderer.shadowMap.enabled };
});
r.at = AT; r.start = pt; r.errors = errs.slice(0, 5);
if (arg('shot')) await page.screenshot({ path: arg('shot') });
console.log(JSON.stringify(r)); if (arg('json')) writeFileSync(arg('json'), JSON.stringify(r, null, 1));
await browser.close();
