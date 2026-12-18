import { createRequire } from 'node:module';
const require = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json');
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
p.on('console',m=>{const t=m.text(); if(/v94|warn/i.test(t)||m.type()==='warning')console.log('C:',t.slice(0,200))});
await p.route(u=>!u.href.startsWith('http://localhost:8794'),r=>r.abort());
await p.goto('http://localhost:8794/',{waitUntil:'load'});
await p.waitForFunction(()=>typeof window.__dbg==='function'&&window.__dbg('typeof enterGame')==='function',null,{timeout:90000});
await p.waitForTimeout(2600);
await p.evaluate(()=>window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
await p.waitForTimeout(5000);
const d=(c)=>p.evaluate(c=>{try{return JSON.stringify(window.__dbg(c))}catch(e){return 'ERR '+e.message}},c);
console.log('plaza',await d('V94.pl'),'walk',await d('V94.walk(5600,5750)'), 'v46Walk',await d('v46Walk(5600,5750)'));
console.log('cam',await d('[cam.x,cam.y,cam.z]'),'pl',await d('v46Pos(PLAYER)'),'k0',await d('V94.khoi[0]'));

const u=await p.evaluate(()=>window.__dbg(`(()=>{const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),sc=N/3600,x0=12200-1800;g.setTransform(sc,0,0,sc,-x0*sc,-x0*sc);const pr=ctx,dk=V46T.deco;ctx=g;V46T.deco=[];try{v46Paint(g,x0,x0,3600,3600,2)}finally{ctx=pr;V46T.deco=dk}return c.toDataURL('image/png')})()`));
require('fs').writeFileSync('E:/CLAUDE CODE/Rubik-World-v94/rubik-school-2d/tools/build/v94-out/vua-khongdeco.png',Buffer.from(u.split(',')[1].replace(/"/g,''),'base64'));
await b.close();})();
