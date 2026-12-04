import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 800, height: 500 } });
p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 600)));
await p.addInitScript(() => { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); });
await p.goto('http://localhost:3005/ocean.html'); await p.waitForFunction(() => window.__island && __island.player && __island.player.hero, null, { timeout: 200000 }); await p.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(e=>console.log('noguest')); await p.waitForTimeout(25000); console.log(await p.evaluate(() => __island.pickups ? __island.pickups.active : 'no pickups')); await b.close();
