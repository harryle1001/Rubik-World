// chụp thử v94 (lõi Claude): node chup-v94.mjs [--q "?nov94"]
import { createRequire } from 'node:module';
const require = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json');
const { chromium } = require('playwright');
const q = process.argv.includes('--q') ? process.argv[process.argv.indexOf('--q')+1] : '';
const OUT = 'E:/CLAUDE CODE/Rubik-World-v94/rubik-school-2d/tools/build/v94-out/';
(async()=>{
 const b = await chromium.launch({args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 const p = await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const err=[]; p.on('pageerror',e=>err.push(String(e.message).slice(0,200))); p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,160))});
 await p.route(u=>!u.href.startsWith('http://localhost:8794'),r=>r.abort());
 await p.goto('http://localhost:8794/'+q,{waitUntil:'load'});
 await p.waitForFunction(()=>typeof window.__dbg==='function'&&window.__dbg('typeof enterGame')==='function',null,{timeout:90000});
 console.log('dbg ok');
 await p.waitForTimeout(2600);
 await p.evaluate(()=>window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
 await p.addStyleTag({content:'#v70sDlg,#v78sCard,#toast,#mentor,[role=dialog],.v70eCard,#v70ePanel{display:none!important}'});
 await p.waitForTimeout(5000); await p.evaluate(()=>{document.querySelectorAll('[role=dialog]').forEach(e=>{let n=e;while(n.parentElement&&n.parentElement!==document.body)n=n.parentElement;n.style.display='none';});});
 const info = await p.evaluate(()=>({v46on:window.__dbg('V46.on'),v94:typeof V94==='object'?{on:V94.on,ready:V94.ready,k:V94.khoi&&V94.khoi.length,c:V94.cau&&V94.cau.length,stat:V94.stat}:null, x:1}));
 console.log(JSON.stringify(info)); console.log('ERR',err.slice(0,5));
 await p.screenshot({path:OUT+'tai-cong'+(q?'-tat':'')+'.png'});
 const W=[12200,12200];
 for(const [n,dx,dy,zm] of [['bien',-600,-1100,.5],['xa',0,0,.2],['gan',0,350,1]]){ await p.evaluate(a=>{clearInterval(window.__ci);window.__ci=setInterval(()=>window.__dbg('cam.x='+a[0]+';cam.y='+a[1]+';cam.z='+a[2]+';1'),30)},[W[0]+dx,W[1]+dy,zm]); await p.waitForTimeout(4000); await p.screenshot({path:OUT+n+(q?'-tat':'')+'.png'}); }
 for(const [n,cx,cy,sp] of [['rong',12200,12200,9000],['vua',12200,12200,3600]]){
  const u=await p.evaluate(a=>window.__dbg(`(()=>{const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),sc=N/${a[2]};g.setTransform(sc,0,0,sc,-(${a[0]}-${a[2]}/2)*sc,-(${a[1]}-${a[2]}/2)*sc);const pr=ctx;ctx=g;try{v46Paint(g,${a[0]}-${a[2]}/2,${a[1]}-${a[2]}/2,${a[2]},${a[2]},2)}finally{ctx=pr}return c.toDataURL('image/png')})()`),[cx,cy,sp]);
  require('fs').writeFileSync(OUT+n+(q?'-tat':'')+'.png',Buffer.from(u.split(',')[1].replace(/"/g,''),'base64')); }
 await b.close();
})();
