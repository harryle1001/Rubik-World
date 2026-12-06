// tools/detail-perf.mjs — chi phí lớp chi tiết đợt 2: thời gian dựng buildDetail (ms) + khung hình dài nhất khi bay vào từng khu.
// node tools/detail-perf.mjs --url=http://localhost:3644/ocean.html
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
const ONLY = arg('only') ? arg('only').split(',') : null, MK = JSON.parse(fs.readFileSync('docs/shots/unify/walk-bot.json', 'utf8')).rows.filter(r => /^(reg:(snow|village|future)|trainA)$/.test(r.id) && (!ONLY || ONLY.includes(r.id)));
const build = await page.evaluate(async () => { const out = {}; for (const k of ['reg_snow', 'reg_village', 'reg_future', 'trainA']) { const m = await import(`/js/island/detail/${k}.js`), T = await import('three'), g = new T.Group(), t = performance.now(); m.buildDetail(null, g); out[k] = +(performance.now() - t).toFixed(1); } return out; });
console.log('dựng (ms):', JSON.stringify(build));
const res = [];
for (const m of MK) {
  await page.evaluate(() => { const P = __island.player; P.teleport(0, 0); });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__f = []; let t = performance.now(); (function f() { const n = performance.now(); window.__f.push(n - t); t = n; requestAnimationFrame(f); })(); });
  await page.evaluate(([x, z]) => { __island.player.teleport(x, z); }, [m.x, m.z]);
  await page.waitForTimeout(8000);
  const r = await page.evaluate(() => { const f = window.__f.slice(); window.__f = []; f.sort((a, b) => a - b); return { n: f.length, max: Math.round(f[f.length - 1]), p95: Math.round(f[Math.floor(f.length * 0.95)]), over100: f.filter(x => x > 100).length }; });
  res.push({ id: m.id, ...r }); console.log(m.id, JSON.stringify(r));
}
console.log('errors:', errors.length); if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify({ build, res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
