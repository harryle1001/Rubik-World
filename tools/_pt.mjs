import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [X, Z] = process.argv.slice(2).map(Number);
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.addInitScript(() => { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); });
await p.goto('http://localhost:3005/ocean.html'); await p.waitForFunction(() => window.__island && __island.player && __island.player.hero, null, { timeout: 200000 });
await p.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {}); await p.waitForTimeout(4000);
const r = await p.evaluate(async ([X, Z]) => { const c = __island; c.player.teleport(X + 3, Z + 3); await new Promise(r => setTimeout(r, 3000)); c.collide.scan(); for (let k = 0; k < 6; k++) { c.collide.plan(); c.collide.work(300); }
  const N = c.grid.near(X, Z), y = c.player.pos.y, cells = []; for (let dx = -2; dx <= 2; dx += 0.5) for (let dz = -2; dz <= 2; dz += 0.5) if (c.collide.blocked(X + dx, Z + dz, y + 0.4, y)) cells.push([dx, dz]);
  return { y, cols: N.cols.filter(q => Math.hypot(q.x - X, q.z - Z) < q.r + 2).map(q => [+q.x.toFixed(1), +q.z.toFixed(1), q.r]), boxes: N.boxes.filter(B => X > B.x0 - 2 && X < B.x1 + 2 && Z > B.z0 - 2 && Z < B.z1 + 2).map(B => [B.x0, B.x1, B.z0, B.z1].map(v => +v.toFixed(1))), cells, src: c.collide.srcAt(X, Z).map(s => s[0]).slice(0, 8) }; }, [X, Z]);
console.log(JSON.stringify(r)); await b.close();
