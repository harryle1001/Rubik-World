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
  else { const L = await import('/js/island/layout.js'); [x, z] = L.SPAWN || [0, 0]; }
  const p = __island.player; p.vehicle = null; p.teleport(x, z); return [x, z];
}, AT);
await T(25000); for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await T(200); }
await page.evaluate(() => {
  const c = __island, p = c.player; const R = window.__jk = { f: [] }; let last = performance.now(), lp = p.pos.clone(), lc = c.camera.position.clone();
  (function f() { const n = performance.now(); R.f.push([n - last, p.pos.distanceTo(lp), c.camera.position.distanceTo(lc)]); last = n; lp.copy(p.pos); lc.copy(c.camera.position); if (!R.stop) requestAnimationFrame(f); })();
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
r.at = AT; r.start = pt; r.errors = errs.slice(0, 5);
if (arg('shot')) await page.screenshot({ path: arg('shot') });
console.log(JSON.stringify(r)); if (arg('json')) writeFileSync(arg('json'), JSON.stringify(r, null, 1));
await browser.close();
