import { createRequire } from 'node:module';
const require = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json');
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
for (const q of ['', '?nov95']) {
  const p = await b.newPage({ viewport:{width:844,height:390} });
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost:8794'),r=>r.abort());
  await p.goto('http://localhost:8794/'+q);
  await p.waitForFunction(()=>typeof window.__dbg==='function'&&window.__dbg('typeof enterGame')==='function',null,{timeout:90000});
  await p.waitForTimeout(2000);
  await p.evaluate(()=>window.__dbg('PROF = newProfile("QA", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
  await p.waitForTimeout(4000);
  const r = await p.evaluate(()=>new Promise(res=>{let n=0,t0=performance.now(),mx=0,l=t0;const f=()=>{const t=performance.now();mx=Math.max(mx,t-l);l=t;if(++n<180)requestAnimationFrame(f);else res({fps:Math.round(n/((t-t0)/1000)*10)/10,mx:Math.round(mx),stat:window.__dbg('JSON.stringify(typeof V95==="object"?{ok:V95.ok,q:V95.q,s:V95.stat,w:V95.nuoc.length}:0)')})};requestAnimationFrame(f)}));
  console.log(q||'v95', JSON.stringify(r), errs.slice(0,3));
  if(!q) await p.screenshot({path:'v95-out.png'});
  await p.close();
}
await b.close();
