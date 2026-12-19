import { createRequire } from 'node:module';
const require = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json');
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
for (const [t,q] of [['bat',''],['tat','?nov94']]) {
  const p = await b.newPage({ viewport:{width:844,height:390}, deviceScaleFactor:1, isMobile:true, hasTouch:true });
  const err=[]; p.on('pageerror',e=>err.push(e.message.slice(0,120)));
  await p.route(u=>!u.href.startsWith('http://localhost:8794'),r=>r.abort());
  await p.goto('http://localhost:8794/'+q);
  await p.waitForFunction(()=>typeof window.__dbg==='function'&&window.__dbg('typeof enterGame')==='function',null,{timeout:90000});
  await p.waitForTimeout(2600);
  await p.evaluate(()=>window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
  await p.waitForTimeout(5000);
  await p.addStyleTag({content:'[role=dialog]{display:none!important}'});
  await p.keyboard.down('ArrowRight');
  const r = await p.evaluate(()=>new Promise(res=>{let n=0,max=0,l=performance.now(),t0=l;(function f(){const t=performance.now();max=Math.max(max,t-l);l=t;n++;if(t-t0<6000)requestAnimationFrame(f);else res({fps:+(n/6).toFixed(1),maxMs:Math.round(max)})})()}));
  await p.keyboard.up('ArrowRight');
  console.log(t, JSON.stringify(r), err.length?err:'0 loi'); await p.close();
}
await b.close();
