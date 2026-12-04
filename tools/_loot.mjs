import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright'); import fs from 'fs';
const OUT = 'docs/shots/dong-bo'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 400)));
await p.addInitScript(() => { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); });
await p.goto('http://localhost:' + (process.env.P || 3005) + '/ocean.html');
await p.waitForFunction(() => window.__island && __island.player && __island.player.hero, null, { timeout: 200000 });
await p.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await p.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400)); await p.waitForTimeout(8000); await p.waitForFunction(() => !__island.player.frozen && !(__island.loading && __island.loading.veil), null, { timeout: 120000 }).catch(() => {});
await p.evaluate(() => document.querySelectorAll('.toast,#toast').forEach(e => e.remove()));
// dàn 17 món thành hàng trước mặt (dùng thẳng loot-art)
const n = await p.evaluate(async () => { const c = __island, P = c.player; const L = await import('/js/island/economy/loot-art.js');
  P.teleport(0, 30); await new Promise(r => setTimeout(r, 1500)); const g = new (await import('three')).Group(); g.name = 'lootShow'; c.scene.add(g);
  L.LOOT_IDS.forEach((id, i) => { const m = L.lootModel(id); m.scale.setScalar(1.272); m.position.set(P.pos.x - 4.2 + (i % 9) * 1.05, P.pos.y, P.pos.z - 2.5 - Math.floor(i / 9) * 1.3); g.add(m); });
  P.cam.yaw = 0; P.cam.pitch = 0.42; P.cam.dist = 7; P.snapCamera && P.snapCamera(); return L.LOOT_IDS.length; });
await p.waitForTimeout(3000); await p.screenshot({ path: `${OUT}/loot-models.jpg`, quality: 82, type: 'jpeg' });
// bảng biểu tượng chụp từ model
await p.evaluate(async () => { const L = await import('/js/island/economy/loot-art.js'); const d = document.createElement('div'); d.id = 'icSheet'; d.style.cssText = 'position:fixed;inset:60px;z-index:99999;background:#fff3d6;display:flex;flex-wrap:wrap;gap:13px;padding:21px;align-content:flex-start;font:700 13px system-ui';
  for (const id of L.LOOT_IDS) { const u = L.lootIcon(id, __island.renderer); d.insertAdjacentHTML('beforeend', `<div style="text-align:center;width:96px"><img src="${u}" width=96 height=96><br>${id}</div>`); } document.body.appendChild(d); });
await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/loot-icons.jpg`, quality: 82, type: 'jpeg' });
console.log('ok', n); await b.close();
