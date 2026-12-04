// tools/arch-shot.mjs — Chụp ảnh kiến trúc Học viện Pha Lê (ngoài + trong) cho báo cáo trước/sau (docs/arch-academy.md).
// Chạy: PORT=3400 node server/index.js &  rồi  node tools/arch-shot.mjs <thư-mục> [--mobile] [--only=a,b] [--port=3400] [--views=tools/arch-views.json]
// views: { name, cam:[u,v,y], look:[u,v,y] } toạ độ đảo học viện (academy/plan.js: u nam, v đông)
//      | { name, k, cam:[x,z,h], look:[x,z,h] } toạ độ mặt bằng nội thất (interior/plan.js), h = cao trên sàn tầng k
//      | { name, alley:true, cam:[x,y,z], look:[x,y,z] } toạ độ thế giới tuyệt đối
// In draw call / tam giác mỗi ảnh → <thư-mục>/info.json
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = process.argv[2];
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const MOBILE = process.argv.includes('--mobile'), ONLY = arg('only') ? arg('only').split(',') : null;
const views = JSON.parse(fs.readFileSync(arg('views') || 'tools/arch-views.json', 'utf8')).filter(v => !ONLY || ONLY.includes(v.name));
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); } catch (e) {} });
await page.goto(`http://localhost:${arg('port') || 3400}/ocean.html`);
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
{ const g = page.locator('button[data-a="guest"]'); await g.first().click({ timeout: 8000 }).catch(() => {}); }
for (let i = 0; i < 20; i++) { const g = page.getByText('Chơi khách', { exact: true }); if (await g.count() && await g.first().isVisible()) { await g.first().click().catch(() => {}); break; } await page.waitForTimeout(500); }
await page.waitForFunction(() => !__island.player.frozen, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1500); { const k = page.getByText('Bỏ qua', { exact: true }); if (await k.count()) await k.first().click({ timeout: 3000 }).catch(() => {}); }
async function clear(max = 30) {   // bấm qua clip mở đầu / thoại (Tiếp, Bỏ qua)
  for (let k = 0; k < max; k++) {
    const sel = await page.evaluate(() => { const v = s => { const e = document.querySelector(s); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' ? s : null; };
      const b = [...document.querySelectorAll('button')].find(e => e.getClientRects().length && /^(Bỏ qua|Tiếp|Đóng|✕)/.test(e.textContent.trim()));
      if (b && !b.id) b.id = '__as' + Math.random().toString(36).slice(2, 7);
      return v('#intro .sk') || v('#stSay button.nx') || v('[data-s]') || (b ? '#' + b.id : null); });
    if (!sel) return; await page.click(sel, { force: true, timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500);
  }
}
await clear(40);
await page.evaluate(h => { window.__HOUR = h; }, +(arg('hour') || 9.5));
await page.evaluate(() => {
  const c = __island; c.quality = () => {}; c.toast = () => {}; c.renderer.info.autoReset = false;
  Object.defineProperty(c.sky.state, 'hour', { get: () => (window.__HOUR || 9.5), set() {}, configurable: true });
  const r = c.post.render; c.post.render = function () { c.renderer.info.reset(); r.call(this); window.__ri = { calls: c.renderer.info.render.calls, tris: c.renderer.info.render.triangles }; };
  const pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; };
  document.body.classList.add('shot');
});
const rows = [];
for (const v of views) {
  const ok = await page.evaluate(async v => {
    const c = __island, g = await import('/js/island/academy/plan.js');
    if (v.shop) {   // trong cửa hiệu (shop-rooms.js): cam/look = [x, z, h] toạ độ phòng (x ±6,5, z 0..8 vào trong)
      const S = c.shopRooms; if (!S) return false;
      if (c.academy && c.academy.interior && c.academy.interior.inside) { c.academy.interior.leave('hall'); await new Promise(r => setTimeout(r, 600)); }
      if (S.inside) { S.leave(); await new Promise(r => setTimeout(r, 800)); }
      const [ax, az] = g.toWorld(v.near ? v.near[0] : 0, v.near ? v.near[1] : 128); c.player.teleport(ax, az); await new Promise(r => setTimeout(r, 5000));
      const d = S.doors().find(q => q.id === v.shop || q.name.includes(v.shop)); if (!d) return false;
      S.enter(d); await new Promise(r => setTimeout(r, 1500));
      const F = S.room.F, W = (x, z) => [F.o.x + x * F.c + z * F.s, F.o.z - x * F.s + z * F.c];
      const a = W(v.cam[0], v.cam[1]), b = W(v.look[0], v.look[1]);
      window.__cam = { cam: [a[0], F.o.y + v.cam[2], a[1]], look: [b[0], F.o.y + v.look[2], b[1]] };
    } else if (v.k !== undefined) {
      const I = c.academy && c.academy.interior; if (!I) return false;
      if (!I.inside) { const [x, z] = g.toWorld(-60, 0); c.player.teleport(x, z); await new Promise(r => setTimeout(r, 2500)); I.enter('hall'); await new Promise(r => setTimeout(r, 900)); }
      const a = I.toWorld(v.cam[0], v.cam[1], v.k), b = I.toWorld(v.look[0], v.look[1], v.k);
      c.player.teleport(a[0], a[2], a[1] + 0.1);
      window.__cam = { cam: [a[0], a[1] + v.cam[2], a[2]], look: [b[0], b[1] + v.look[2], b[2]] };
    } else if (v.alley) {
      if (c.academy && c.academy.interior && c.academy.interior.inside) c.academy.interior.leave('hall');
      await new Promise(r => setTimeout(r, 600)); c.player.teleport(v.look[0], v.look[2]); window.__cam = { cam: v.cam, look: v.look };
    } else {
      if (c.academy && c.academy.interior && c.academy.interior.inside) { c.academy.interior.leave('hall'); await new Promise(r => setTimeout(r, 600)); }
      const [x0, z0] = g.toWorld(v.cam[0], v.cam[1]), [x1, z1] = g.toWorld(v.look[0], v.look[1]);
      c.player.teleport(x1, z1); window.__cam = { cam: [x0, v.cam[2], z0], look: [x1, v.look[2], z1] };
    }
    return true;
  }, v);
  if (!ok) { console.log('bỏ qua', v.name); continue; }
  await page.waitForTimeout(+(arg('wait') || 4000)); await clear(8); await page.waitForTimeout(400);
  const ri = await page.evaluate(() => window.__ri);
  const name = `${v.name}${MOBILE ? '-dt' : ''}.png`;
  await page.screenshot({ path: `${OUT}/${name}` });
  rows.push({ name, ...ri }); console.log(name, JSON.stringify(ri));
}
fs.writeFileSync(`${OUT}/info${MOBILE ? '-dt' : ''}.json`, JSON.stringify({ rows, errors }, null, 1));
if (errors.length) console.log('LỖI console:\n - ' + [...new Set(errors)].slice(0, 20).join('\n - '));
await browser.close();
