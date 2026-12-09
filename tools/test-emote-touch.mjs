import { createRequire } from 'node:module';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const browser = await chromium.launch({headless:true,args:launchArgs()});
const out = { errors: [], checks: {} };
try {
 const context = await browser.newContext({...devices['Pixel 7']});
 const page = await context.newPage();
 page.on('pageerror', e => out.errors.push(e.message));
 page.on('console', m => { if(m.type()==='error') out.errors.push(m.text()); });
 await page.addInitScript(() => { for (const [k,v] of Object.entries({'island.tut':'1','island.intro':'1','island.grade':'3'})) localStorage.setItem(k,v); });
 await page.goto(process.env.TEST_URL || 'http://127.0.0.1:38761/', {waitUntil:'domcontentloaded'});
 await page.waitForFunction(() => window.__island?.school?.ready && __island.warmed, null, {timeout:240000});
 for(let i=0;i<20;i++){ const busy=await page.evaluate(() => { document.querySelector('#accBox:not([hidden]) [data-a="guest"]')?.click(); document.querySelector('#intro .sk')?.click(); document.querySelector('#stSay button[data-s]')?.click(); document.querySelector('#stSay button.nx')?.click(); return document.body.classList.contains('st-cut') || __island.player.frozen; }); if(!busy) break; await page.waitForTimeout(350); }
 out.renderer=await page.evaluate(() => {let g=__island.renderer.getContext(), d=g.getExtension('WEBGL_debug_renderer_info');return d && g.getParameter(d.UNMASKED_RENDERER_WEBGL)});
 if(!/1080 Ti/i.test(out.renderer)) throw Error('GPU không phải GTX 1080 Ti: '+out.renderer);
 await page.evaluate(() => { const p=__island.player; p.teleport(56,664); p.cam.yaw=0; p.snapCamera?.(); });
 await page.waitForTimeout(1600);
 const cdp=await context.newCDPSession(page); const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
 const point={x:412*.2,y:915*.78,id:1}, moved={...point,y:point.y-44};
 await page.keyboard.press('KeyG');
 out.checks.open = await page.locator('#emoWheel').count() === 1;
 const start=await page.evaluate(()=>({x:__island.player.pos.x,z:__island.player.pos.z}));
 await T('touchStart',[point]); await T('touchMove',[moved]); await page.waitForTimeout(3000);
 const state=await page.evaluate(()=>({wheel:!!document.querySelector('#emoWheel'), input:{...__island.player.input},pos:{x:__island.player.pos.x,z:__island.player.pos.z}}));
 out.checks.touch = !state.wheel && Math.hypot(state.input.x,state.input.z)>0.12; out.touch=state; out.distance=Math.hypot(state.pos.x-start.x,state.pos.z-start.z);
 const PHI = 1.61803; out.checks.displacement = out.distance > 1 / PHI ** 5;
 for(let i=0;i<30;i++){ const busy=await page.evaluate(() => { document.querySelector('#intro .sk')?.click(); document.querySelector('#stSay button[data-s]')?.click(); document.querySelector('#stSay button.nx')?.click(); document.querySelector('[data-s]')?.click(); return document.body.classList.contains('st-cut') || __island.player.frozen; }); if(!busy) break; await page.waitForTimeout(350); }
 out.beforeMovingOpen = await page.evaluate(() => ({mag: __island.player.mag, frozen: __island.player.frozen, input: {...__island.player.input}, modal: document.body.className}));
 await page.evaluate(() => document.querySelector('#bEmo').click());
 out.immediatelyAfterOpen = await page.locator('#emoWheel').count();
 await page.waitForTimeout(500);
 out.afterMovingOpen = await page.evaluate(() => ({mag: __island.player.mag, frozen: __island.player.frozen, modal: document.body.className}));
 out.checks.openWhileMoving = await page.locator('#emoWheel').count() === 1;
 await T('touchEnd',[]); await page.waitForTimeout(600);
 await T('touchStart',[point]); await T('touchMove',[moved]); await page.waitForTimeout(500);
 out.checks.closeOnNewMove = await page.locator('#emoWheel').count() === 0;
 await T('touchEnd',[]);
 await page.screenshot({path:process.env.TEST_SHOT || 'emote-regression.png'});
 await context.close();
 if(out.errors.length || Object.values(out.checks).some(v=>!v)) throw Error('Kiểm tra hồi quy không đạt');
} catch(e) { out.failure=e.stack; process.exitCode=1; }
finally { await browser.close(); console.log(JSON.stringify(out,null,2)); }
