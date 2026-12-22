import { createRequire } from 'node:module';
const require = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json');
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
for (const q of ['','?nov95']) for (const [id,z] of [['garden',2],['farm',2]]) {
  const p = await b.newPage({ viewport:{width:844,height:390} });
  await p.route(u=>!u.href.startsWith('http://localhost:8794'),r=>r.abort());
  await p.goto('http://localhost:8794/'+q);
  await p.waitForFunction(()=>typeof window.__dbg==='function'&&window.__dbg('typeof enterGame')==='function',null,{timeout:90000});
  await p.waitForTimeout(1500);
  await p.evaluate(()=>window.__dbg('PROF = newProfile("QA", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
  await p.waitForTimeout(2500); await p.mouse.click(673,44); await p.waitForTimeout(400);
  await p.evaluate(([id,z])=>window.__dbg(`(()=>{followCam=false;const n=V46.ZI.${id}.n;cam.x=(n.x0+n.x1)/2;cam.y=(n.y0+n.y1)/2;cam.z=${z};if(typeof V95==='object')V95.ema=10;1})()`),[id,z]);
  await p.waitForTimeout(2500);
  await p.screenshot({path:`c95-${id}${q?'-off':'-on'}.png`}); await p.close();
}
await b.close();
