// tools/world-probe.mjs — Dò mesh nào tốn draw call / tam giác nhất ở 1 điểm (chế độ điện thoại, chất lượng 1, 13h).
// Chạy: node tools/world-probe.mjs <x> <z> [yaw] [--top=25] [--shot=a.jpg]   (máy chủ ở cổng 3000)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const num = process.argv.slice(2).filter(a => !a.startsWith('--')).map(Number);
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const [X, Z, YAW = 0.3] = num, TOP = +(arg('top') || 25);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch (e) {} });
await page.goto('http://localhost:3000/ocean.html' + (arg('q') ? '?' + arg('q') : ''));
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 120000 }).catch(() => {});
for (let k = 0; k < 20; k++) { const busy = await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click(); return !!g || __island.player.frozen; }); if (!busy) break; await page.waitForTimeout(700); }
await page.evaluate(([x, z, y]) => { const c = __island; c.setQuality(1, true); c.sky.state.lock = 13; c.player.vehicle = null; c.player.teleport(x, z); const p = c.player; p.cam.yaw = y; p.cam.pitch = 0.3; p.cam.dist = 11; p.snapCamera && p.snapCamera(); }, [X, Z, YAW]);
await page.waitForTimeout(9000);
const r = await page.evaluate(TOP => {
  const c = __island, R = c.renderer, cam = c.camera, T = window.THREE_ || null;
  const m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
  // tự dựng frustum (6 mặt) từ ma trận
  const e = m.elements, planes = [[e[3]-e[0],e[7]-e[4],e[11]-e[8],e[15]-e[12]],[e[3]+e[0],e[7]+e[4],e[11]+e[8],e[15]+e[12]],[e[3]+e[1],e[7]+e[5],e[11]+e[9],e[15]+e[13]],[e[3]-e[1],e[7]-e[5],e[11]-e[9],e[15]-e[13]],[e[3]-e[2],e[7]-e[6],e[11]-e[10],e[15]-e[14]],[e[3]+e[2],e[7]+e[6],e[11]+e[10],e[15]+e[14]]].map(p => { const l = Math.hypot(p[0], p[1], p[2]); return p.map(v => v / l); });
  const inF = (s, mw) => { if (!s) return true; const ce = s.center.clone().applyMatrix4(mw), rr = s.radius * mw.getMaxScaleOnAxis(); return planes.every(p => p[0] * ce.x + p[1] * ce.y + p[2] * ce.z + p[3] > -rr); };
  const by = new Map(); let calls = 0, tris = 0;
  c.scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine)) return;
    const g = o.geometry; if (!g) return;
    if (o.frustumCulled !== false) { if (o.isInstancedMesh) { if (o.count === 0) return; if (!o.boundingSphere) o.computeBoundingSphere(); if (!inF(o.boundingSphere, o.matrixWorld)) return; } else { if (!g.boundingSphere) g.computeBoundingSphere(); if (!inF(g.boundingSphere, o.matrixWorld)) return; } }
    const nm = Array.isArray(o.material) ? o.material.length : 1;
    const n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1) * (g.drawRange.count < Infinity ? Math.min(1, g.drawRange.count / (g.index ? g.index.count : g.attributes.position.count)) : 1);
    let k = o.name; if (!k) { let a = o.parent, d = 0; while (a && !a.name && d < 6) { a = a.parent; d++; } k = '~' + (a && a.name || '?') + ':' + (o.material && o.material.type || '') + (o.material && o.material.map ? ':tex' : ''); } k = k.replace(/[-_]?\d+$/, '');
    const q = by.get(k) || { calls: 0, tris: 0, sh: 0 }; q.calls += nm; q.tris += n; if (o.castShadow) q.sh += nm; by.set(k, q); calls += nm; tris += n;
  });
  const list = [...by.entries()].sort((a, b) => b[1].calls - a[1].calls).slice(0, TOP).map(([k, v]) => k + ' ' + v.calls + 'c ' + Math.round(v.tris / 1000) + 'k sh' + v.sh);
  const tl = [...by.entries()].sort((a, b) => b[1].tris - a[1].tris).slice(0, 12).map(([k, v]) => k + ' ' + Math.round(v.tris / 1000) + 'k ' + v.calls + 'c');
  R.info.autoReset = false; R.info.reset(); c.post.render(); const real = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true;
  return { est: { calls, tris: Math.round(tris / 1000) + 'k' }, real, list, tl };
}, TOP);
console.log(JSON.stringify(r.real), 'ước tính', JSON.stringify(r.est));
console.log('--- theo draw call:\n' + r.list.join('\n')); console.log('--- theo tam giác:\n' + r.tl.join('\n'));
if (arg('shot')) await page.screenshot({ path: arg('shot'), quality: 70 });
if (errs.length) console.log('LỖI:', errs.slice(0, 5).join(' | '));
await browser.close();
