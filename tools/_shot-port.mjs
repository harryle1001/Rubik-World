// tools/arch-school-shot.mjs — chụp ảnh kiến trúc khu Trường/Thị trấn/Quảng trường/Sân bay/Ga (docs/arch-school.md)
// Chạy: PORT=3000 node server/index.js &  rồi  node tools/arch-school-shot.mjs <thư-mục> <hậu-tố> [--mobile] [--only=a,b] [--stats]
// Mỗi cảnh: dịch chuyển tới (x, z, y), đặt góc camera, (tuỳ chọn) gọi hàm vào trong nhà, chờ dựng, chụp; --stats in draw call/tam giác.
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const A = process.argv.slice(2), OUT = A[0] || 'docs/shots/arch-school', SFX = A[1] && !A[1].startsWith('--') ? A[1] : 'sau';
const MOBILE = A.includes('--mobile'), ONLY = (A.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean), STATS = A.includes('--stats');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto('http://localhost:'+(process.env.P||3000)+'/ocean.html');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(6000);
await page.waitForFunction(() => !__island.player.frozen && !(__island.loading && __island.loading.veil), null, { timeout: 120000 }).catch(() => {});
await page.evaluate(() => { Object.defineProperty(__island.sky.state, 'hour', { get: () => 10, set() {}, configurable: true }); document.querySelectorAll('.toast,#toast').forEach(e => e.remove()); });
if (STATS) await page.evaluate(() => { const c = __island, R = c.renderer, P = window.__pg = { calls: 0, tris: 0, n: 0 }; R.info.autoReset = false;
  const r = c.post.render; c.post.render = function () { R.info.reset(); r.call(this); P.n++; P.calls = Math.max(P.calls, R.info.render.calls); P.tris = Math.max(P.tris, R.info.render.triangles); }; });
// cảnh: tên → { at: hàm trong trang trả [x,z,y?] hoặc gọi vào nhà, yaw, pitch, dist }
if (process.env.NOMSAA) await page.evaluate(() => { __island.post.setMSAA(0); });
const VIEWS = JSON.parse(fs.readFileSync(new URL('./arch-school-views.json', import.meta.url)));
const res = {};
for (const [name, v] of Object.entries(VIEWS)) {
  if (ONLY.length && !ONLY.some(o => name.startsWith(o))) continue;
  try {
    await page.evaluate(async v => {
      const c = __island, P = c.player; if (P.vehicle && P.exitVehicle) P.exitVehicle();
      if (c.indoorExit) c.indoorExit();
      if (c.schoolInterior && c.schoolInterior.floor >= 0) c.schoolInterior.exit();
      const r = v.go ? await (new Function('c', 'return (' + v.go + ')(c)'))(c) : null;
      const at = r && r.length ? r : v.at;
      if (at) P.teleport(at[0], at[1], at[2] ?? undefined);
      c.freeCam = false;
      if (v.cam) { const L = await (new Function('c', 'return (' + v.cam + ')(c)'))(c); c.freeCam = true; c.camera.position.set(...L[0]); c.camera.lookAt(...L[1]); c.camera.updateMatrixWorld(); return; }
      P.cam.yaw = v.yaw ?? P.cam.yaw; P.cam.pitch = v.pitch ?? P.cam.pitch; if (v.dist) P.cam.dist = v.dist; P.snapCamera && P.snapCamera();
    }, v);
    await page.waitForTimeout(v.wait || 3500);
    await page.evaluate(() => document.querySelectorAll('.toast,#toast,.offer').forEach(e => e.style && (e.style.display = 'none')));
    await page.screenshot({ path: `${OUT}/${name}-${SFX}${MOBILE ? '-mobile' : ''}.jpg`, type: 'jpeg', quality: 78 });
    if (STATS) { await page.evaluate(() => Object.assign(__pg, { calls: 0, tris: 0 })); for (const k of [0, 1, 2, 3]) { await page.evaluate(k => { __island.player.cam.yaw += Math.PI / 2; }, k); await page.waitForTimeout(700); }
      res[name] = await page.evaluate(() => ({ callsMax: __pg.calls, trisMaxK: Math.round(__pg.tris / 1000), pos: __island.player.pos.toArray().map(n => +n.toFixed(1)) })); }
  } catch (e) { res[name] = { err: String(e).slice(0, 200) }; }
}
console.log(JSON.stringify({ res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
