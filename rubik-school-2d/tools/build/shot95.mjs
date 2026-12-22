import { createRequire } from 'node:module';
const require = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json');
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{width:844,height:390} });
await p.route(u=>!u.href.startsWith('http://localhost:8794'),r=>r.abort());
await p.goto('http://localhost:8794/');
await p.waitForFunction(()=>typeof window.__dbg==='function'&&window.__dbg('typeof enterGame')==='function',null,{timeout:90000});
await p.waitForTimeout(2000);
await p.evaluate(()=>window.__dbg('PROF = newProfile("QA", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
await p.waitForTimeout(3000);
await p.mouse.click(673,44); await p.waitForTimeout(500); await p.evaluate(()=>window.__dbg('followCam=false;1'));
const out=[];
for (const [id,dx,dy] of [['lake',0,0],['garden',0,0],['farm',0,0]]) {
  await p.evaluate(([id,dx,dy])=>window.__dbg(`(()=>{const n=V46.ZI.${id}.n;cam.x=(n.x0+n.x1)/2+${dx};cam.y=(n.y0+n.y1)/2+${dy};cam.z=1;1})()`),[id,dx,dy]);
  await p.waitForTimeout(2500);
  await p.screenshot({path:`v95-${id}.png`});
  out.push(await p.evaluate(()=>window.__dbg('JSON.stringify([V95.q,V95.stat])')));
}
console.log(out);
await b.close();
