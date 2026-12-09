import { createRequire } from 'module'; const require = createRequire(import.meta.url);
import { launchArgs } from './lib/launch-args.mjs';
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
page.on('console', m => console.log('[c]', m.type(), m.text().slice(0, 200)));
page.on('pageerror', e => console.log('[pe]', e.message.slice(0, 300)));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto('http://localhost:3646/ocean.html');
for (let i = 0; i < 20; i++) { await page.waitForTimeout(3000); const s = await Promise.race([page.evaluate(() => window.__island ? ({ ready: !!(__island.school && __island.school.ready), det: (() => { const o = []; __island.scene.traverse(q => { if (q.userData && q.userData.detail) o.push(q.name); }); return o; })() }) : 'noisland'), new Promise(r => setTimeout(() => r('HANG'), 5000))]); console.log(i, JSON.stringify(s)); if (s === 'HANG') break; if (s.det && s.det.length > 1) break; }
await browser.close(); process.exit(0);
