// tools/npc-gesture-test.mjs — chụp 5 cử chỉ NPC (chibi + VRM) ở /gesture-preview.html → <thư-mục>/gesture-<tên>.png
// node tools/npc-gesture-test.mjs docs/shots/npc-qa [--url=http://localhost:3400]
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.argv[2] || 'docs/shots/npc-qa', BASE = (process.argv.find(a => a.startsWith('--url=')) || '--url=http://localhost:3400').slice(6);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0;
pg.on('pageerror', e => { bad++; console.log('pageerror', e.message); });
for (const [g, t] of [['nod', 0.5], ['wave', 0.6], ['talk', 0.8], ['laugh', 0.5], ['lecture', 0.9], ['lecture', 2.5]]) {
  await pg.goto(`${BASE}/gesture-preview.html?g=${g}&t=${t}`); await pg.waitForFunction('window.ready', null, { timeout: 60000 });
  await pg.screenshot({ path: `${OUT}/gesture-${g}-${t}.jpg` }); console.log('ok', g, t, await pg.textContent('#info'));
}
await b.close(); process.exit(bad ? 1 : 0);
