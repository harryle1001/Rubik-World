// tools/n2-frames.mjs — khung hình (rAF) khi đứng/đi trong các khu N2, lớp chi tiết BẬT so với TẮT: số khung > 50 / > 100 ms, max, trung bình. node tools/n2-frames.mjs --url=...
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
const MK = JSON.parse(fs.readFileSync('docs/shots/unify/walk-bot.json', 'utf8')).rows;
await page.evaluate(() => { try { __island.weather.set('clear'); } catch (e) {} __island.detailLayer.update = () => {}; window.__setDet = v => __island.scene.traverse(o => { if (o.userData && o.userData.detail) o.visible = v; });
  window.__fr = () => new Promise(res => { const t = []; let last = performance.now(); const end = last + 5000; (function f(n) { t.push(n - last); last = n; if (n < end) requestAnimationFrame(f); else res(t); })(last); requestAnimationFrame(() => {}); requestAnimationFrame(n => { last = n; requestAnimationFrame(function g(m) { t.push(m - last); last = m; if (m < end) requestAnimationFrame(g); else res(t); }); }); }); });
const out = [];
for (const id of (arg('only') || 'F,G,H,I,destiny').split(',')) {
  const m = MK.find(r => r.id === id); await page.evaluate(([x, z]) => { const P = __island.player; P.frozen = false; P.teleport(x + 6, z + 6); }, [m.x, m.z]); await page.waitForTimeout(3500);
  const row = { id };
  for (const on of (arg('order') === 'bat' ? [true, false] : [false, true])) { await page.evaluate(v => __setDet(v), on);
    await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); });   // đi bộ trong khu
    const t = await page.evaluate(() => new Promise(res => { const a = []; let l = performance.now(); const e = l + 5000; const f = n => { a.push(n - l); l = n; if (n < e) requestAnimationFrame(f); else res(a); }; requestAnimationFrame(f); }));
    await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); });
    const s = t.slice(2); row[on ? 'bat' : 'tat'] = { n: s.length, tb: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1), max: +Math.max(...s).toFixed(1), g50: s.filter(x => x > 50).length, g100: s.filter(x => x > 100).length }; }
  out.push(row); console.log(JSON.stringify(row));
}
console.log('loi:', errors.filter(e => !/404|computeBounding|computeBoundingBox/.test(e)).join('|') || 'không'); await browser.close();
