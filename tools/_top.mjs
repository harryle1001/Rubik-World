import { createRequire } from 'module'; const require = createRequire(process.cwd()+'/x.js');
const { chromium } = require('playwright');
const OUT=process.argv[2]; const cams=JSON.parse(process.argv[3]);
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{width:1280,height:800} }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('island.tut','1');localStorage.setItem('island.intro','1');localStorage.setItem('island.grade','3');localStorage.setItem('island.opening','0');});
await p.goto('http://localhost:3000/ocean.html');
await p.waitForFunction(()=>window.__island&&__island.school&&__island.school.ready&&__island.player.hero,null,{timeout:300000});
await p.locator('#accBox button[data-a="guest"]').first().click({timeout:60000}).catch(()=>{});
await p.waitForTimeout(500); await p.evaluate(()=>{document.getElementById('accBox')&&document.getElementById('accBox').remove(); setInterval(()=>{ if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}));},400); Object.defineProperty(__island.sky.state,'hour',{get:()=>10,set(){},configurable:true});});
await p.waitForTimeout(5000);
for (const [n,[pos,look]] of Object.entries(cams)) { await p.evaluate(([pos,look])=>{const c=__island;c.player.teleport(look[0],look[2]);c.freeCam=true;c.camera.position.set(...pos);c.camera.lookAt(...look);c.camera.updateMatrixWorld();},[pos,look]); await p.waitForTimeout(5000); await p.screenshot({path:OUT+'/'+n+'.png'}); console.log(n);}
console.log('errs',errs.slice(0,5)); await b.close();
