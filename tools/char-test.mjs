// tools/char-test.mjs — Kiểm tra nhân vật VRM (vrm-chars.html): 6 hoạt ảnh mới (vrm-emotes.js) chụp 3 khung/clip + biểu cảm mặt + mắt nhìn theo.
// Chạy: node server/index.js &  rồi  node tools/char-test.mjs docs/shots/char [--base=victoria] [--set=full]
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const OUT = process.argv[2] || 'docs/shots/char', arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const BASE = arg('base') || 'victoria', SET = arg('set') || 'full', URL0 = `http://localhost:${process.env.PORT || 3000}/vrm-chars.html`;
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 377, height: 610 } }), errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const res = [];
await p.goto(`${URL0}?base=${BASE}&set=${SET}&still=1&ui=0&cap=0&yaw=0.5`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 });
const YAW = arg('yaw') || 0.5; await p.goto(`${URL0}?base=${BASE}&set=${SET}&still=1&ui=0&cap=0&yaw=${YAW}`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 });
for (const n of (arg('only') ? arg('only').split(',') : ['Wave', 'Joy_Jump', 'Read', 'Cast', 'Celebrate', 'Bow', 'Sit_Chair'])) {
  const ok = await p.evaluate(n => { const h = heroes[0]; if (!h.anim.has(n)) return false; h.anim.play(n, 0); h.anim.update(0); return true; }, n);
  res.push([n, ok]); if (!ok) continue;
  const dur = await p.evaluate(n => heroes[0].anim.actions[n].getClip().duration, n);
  for (const f of [0.2, 0.45, 0.7]) {
    await p.evaluate(([n, t]) => { const h = heroes[0], a = h.anim.actions[n]; a.time = t; h.anim.update(0); step(1, 0); }, [n, dur * f]);
    await p.screenshot({ path: `${OUT}/anim-${BASE}-${n}-${Math.round(f * 100)}.jpg` });
  }
  // không NaN / không bay mất (hông trong 0..2 m)
  const hy = await p.evaluate(() => { const v = heroes[0].vrm.humanoid.getRawBoneNode('hips').getWorldPosition(new heroes[0].model.position.constructor()); return v.y; });
  res[res.length - 1].push(+hy.toFixed(3));
}
// biểu cảm: cận mặt
await p.goto(`${URL0}?base=${BASE}&set=${SET}&still=1&ui=0&cap=0&zoom=face&yaw=0.3`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 });
for (const f of ['happy', 'surprised', 'sad', 'none']) {
  await p.evaluate(f => { const h = heroes[0]; h.anim.play('Idle', 0); if (f !== 'none') h.feel(f, 5); step(13, 1 / 30); }, f);
  await p.screenshot({ path: `${OUT}/face-${BASE}-${f}.jpg` });
}
// mắt nhìn sang trái/phải
for (const [s, x] of [['trai', 1.2], ['phai', -1.2]]) {
  await p.evaluate(x => { const h = heroes[0]; h.eyeAt({ x, y: h.height * 0.9, z: 0.8 }); step(21, 1 / 30); }, x);
  await p.screenshot({ path: `${OUT}/eyes-${BASE}-${s}.jpg` });
}
console.log(JSON.stringify({ base: BASE, set: SET, clips: res, errors: errs.slice(0, 5) }, null, 1));
await b.close();
