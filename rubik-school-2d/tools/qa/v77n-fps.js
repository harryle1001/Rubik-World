// v77n · FPS khi có N bạn online đi quanh (transport giả, 1 trình duyệt) – tách khỏi việc máy thử chạy 8 trình duyệt cùng lúc.
// Dùng: N=7 node tools/qa/v77n-fps.js   (cần serve.js cổng 8754)
const {chromium} = require('playwright');
const N = process.env.N != null ? +process.env.N : 7, URL = process.env.QA_URL || 'http://localhost:8754/index.html';
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({viewport:{width:900, height:600}});
  await ctx.addInitScript(n => { const fns = [], peers = [{peer:'me', sameTab:true, kind:'viewer', presence:{}}];
    for(let i = 0; i < n; i++) peers.push({peer:'f' + i, sameTab:false, kind:'viewer', presence:{n:'Bạn ' + i, l:3, lk:{s:i % 5, hs:'short', hc:i, sh:'#3d7bff', p:'#24356b', a:[], aC:{}}, x:900, y:600, t:Date.now(), d:1}});
    const room = {kind:'rtdb', presence:async p => { peers[0].presence = p; }, onPeers:f => { fns.push(f); setTimeout(() => f({peers, left:[]}), 0); }, emit:async () => {}, on:() => {}};
    window.claude = {use:async k => k === 'room' ? room : null};
    setInterval(() => { const t = Date.now(); peers.slice(1).forEach((p, i) => { p.presence.x = 900 + Math.sin(t/2000 + i)*160; p.presence.y = 560 + i*14; p.presence.t = t; p.presence.d = Math.cos(t/2000 + i) > 0 ? 1 : -1; }); }, 333);
  }, N);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof window.__dbg === 'function', null, {timeout:60000}); await p.waitForTimeout(1500);
  await p.fill('#lgName', 'fps' + Date.now() % 1e5); await p.fill('#lgPass', 'qa12345'); await p.click('#lgNew'); await p.waitForTimeout(2500);
  const go = p.getByText('Vào game', {exact:true}); if(await go.isVisible().catch(() => false)){ await go.click(); await p.waitForTimeout(1500); }
  for(let k = 0; k < 4; k++) await p.evaluate(() => window.__dbg("try{ if(openModal) closeModal(openModal) }catch(e){}"));
  await p.evaluate(() => window.__dbg("onlineHello(); PLAYER.x = 900; PLAYER.y = 640; 1")); await p.waitForTimeout(3000);
  for(let k = 0; k < 6; k++){ await p.evaluate(() => window.__dbg("try{ if(openModal) closeModal(openModal); hideModal && hideModal() }catch(e){}")); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  for(let k = 0; k < 3; k++){ const sk = p.getByText('Bỏ qua'); if(await sk.isVisible().catch(() => false)) await sk.click().catch(() => {}); await p.waitForTimeout(400); }
  for(let k = 0; k < 3; k++){ const x = p.locator('button:visible', {hasText:/^[×✕✖]$/}).first(); if(await x.count()) await x.click().catch(() => {}); await p.waitForTimeout(400); }
  await p.evaluate(() => window.__dbg('PLAYER.x = 900; PLAYER.y = 640; 1'));
  await p.waitForTimeout(2500);
  const fps = () => p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if(performance.now() - t < 4000) requestAnimationFrame(f); else r(n/4); }; requestAnimationFrame(f); }));
  const seen = await p.evaluate(() => window.__dbg('(ONLINE.peers||[]).length'));
  console.log(`FPS với ${seen} bạn trên màn: ${(await fps()).toFixed(0)} · lỗi: ${errs.length}`, errs.slice(0, 3));
  await p.screenshot({path:process.env.SHOT || '/tmp/v77n-fps.png'}); await b.close();
})();
