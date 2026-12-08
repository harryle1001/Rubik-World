// tools/wear-lab-shots.mjs — chụp phòng thử đồ (client/wear-lab.html): mỗi bộ 3 góc (trước 3/4 · sau · nghiêng) ghép 1 ảnh
// Chạy: PORT=3100 node server/index.js &  rồi  GPU=1 node tools/wear-lab-shots.mjs [--out=docs/shots/wear] [--only=A]
import { createRequire } from 'module'; import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3100/', DIR = arg('out') || 'docs/shots/wear', ONLY = arg('only');
const SETS = { A: 'cape-do,hat-tim,shoe-do,bag-cam&glasses=round', B: 'cape-lam,hat-lam,shoe-lam,bag-xanh&glasses=square', C: 'cape-luc,hat-do,shoe-vang,bag-pha-le',
  D: 'cape-tim', E: 'cape-vang', F: 'cape-den', G: 'cape-hong', R: 'cape-lam,hat-do&anim=run', N: '', K: 'scarf-ran,hat-lam,shoe-lam', S: 'cape-do,scarf-fibo,hat-do,bag-cam&npc=student-male-a',
  T1: 'cape-ao-dai,hat-khan-dong,shoe-bata,glass-sao', T2: 'cape-chim-lac,hat-quai-thao,scarf-lei,bag-rubik,shoe-to-ong', T3: 'hat-mo-qua,scarf-co-xep,bag-phi-hanh,glass-lan&base=shibu',
  T4: 'cape-ao-dai,hat-quai-thao&base=hair-f', T5: 'cape-chim-lac,scarf-co-xep&base=dshibu' };
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 420, height: 600 } })).newPage(); const errs = [];
page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && !/favicon/.test(m.text()) && errs.push(m.text()));
for (const [k, q] of Object.entries(SETS)) {
  if (ONLY && !ONLY.split(',').includes(k)) continue;
  await page.goto(URL + 'wear-lab.html?ids=' + q); await page.waitForFunction(() => window.lab && lab.ready, null, { timeout: 120000 });
  const files = [];
  for (const [n, y] of [['a', 0.5], ['b', Math.PI + 0.4], ['c', Math.PI / 2 + 0.2]]) { await page.evaluate(y => lab.view(y), y); await page.waitForTimeout(400); const f = `${DIR}/lab-${k}-${n}.png`; await page.screenshot({ path: f }); files.push(f); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', 'hstack=inputs=3', `${DIR}/lab-${k}.png`]);
  console.log(k, JSON.stringify(await page.evaluate(() => lab.info())));
}
console.log(errs.length ? '❌ ' + errs.slice(0, 8).join('\n') : '✅ không lỗi');
await browser.close();
