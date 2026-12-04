// tools/world-shot.mjs — Chụp cảnh toàn thế giới theo góc máy cố định (so sánh trước/sau đồ hoạ), 1280×720 hoặc --mobile.
// Chạy: node tools/world-shot.mjs <thư-mục-ra> <views.json> [--hour=10] [--mobile]   views: [{ name, cam:[x,y,z], look:[x,y,z] }]
// Camera ghi đè ngay trước mỗi lần vẽ (không phụ thuộc player/camera follow); in draw call / tam giác mỗi ảnh.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [, , OUT, VIEWS] = process.argv, MOBILE = process.argv.includes('--mobile');
const arg = k => { const a = process.argv.find(a => a.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };   // giữ cả dấu = trong giá trị (--q=weather=clear)
const HOUR = +(arg('hour') || 10), views = JSON.parse(fs.readFileSync(VIEWS, 'utf8')).filter(v => !arg('only') || arg('only').split(',').includes(v.name));
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: 1280, height: 720 } });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch (e) {} });
await page.goto('http://localhost:' + (arg('port') || 3000) + '/ocean.html' + (arg('q') ? '?' + arg('q') : ''));
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 120000 }).catch(() => {});
for (let k = 0; k < 20; k++) { const busy = await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click(); return !!g || __island.player.frozen; }); if (!busy) break; await page.waitForTimeout(700); }
await page.addStyleTag({ content: 'body > *:not(canvas):not(#app):not(#game){visibility:hidden!important} canvas{visibility:visible!important}' }).catch(() => {});
await page.evaluate(H => {
  const c = __island; c.sky.state.lock = H; c.renderer.info.autoReset = false;
  const r = c.post.render; c.post.render = function () { const v = window.__cam; if (v) { c.camera.position.set(...v.cam); c.camera.lookAt(...v.look); c.camera.updateMatrixWorld(); } c.renderer.info.reset(); r.call(this); window.__ri = { calls: c.renderer.info.render.calls, tris: c.renderer.info.render.triangles }; };
}, HOUR);
const rows = [];
for (const v of views) {
  await page.evaluate(v => { const c = __island; for (let i = 0; i < 6; i++) { const b = document.querySelector('[data-s]'); if (!b) break; b.click(); } c.player.vehicle = null; c.player.teleport(v.look[0], v.look[2]); if (v.rel) { const h = Math.max(c.terrain.heightAt(v.look[0], v.look[2]), 0.4), hc = Math.max(c.terrain.heightAt(v.cam[0], v.cam[2]), h); v = { ...v, cam: [v.cam[0], v.cam[1] + hc, v.cam[2]], look: [v.look[0], v.look[1] + h, v.look[2]] }; } window.__cam = v;
    const p = c.player, dx = v.cam[0] - v.look[0], dz = v.cam[2] - v.look[2]; p.cam.yaw = Math.atan2(dx, dz); }, v);
  await page.waitForTimeout(+(arg('wait') || 6000));
  const ri = await page.evaluate(() => window.__ri);
  await page.screenshot({ path: `${OUT}/${v.name}.jpg`, quality: 80 });
  rows.push({ name: v.name, ...ri }); console.log(v.name, JSON.stringify(ri));
}
fs.writeFileSync(`${OUT}/info.json`, JSON.stringify({ rows, errors }, null, 1));
if (errors.length) console.log('LỖI console:\n - ' + [...new Set(errors)].slice(0, 10).join('\n - '));
await browser.close();
