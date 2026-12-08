// v81c · chụp nhân vật trước/sau. Dùng: URL=http://localhost:8771/ node tools/art/v81c-shots.js <thư-mục-ra>
// Chặn Firebase, nhân vật thử qua __dbg (không tạo tài khoản), ghim 10:00 nắng. Ảnh canvas #world (không có giao diện).
//  1-dam-dong: sân trường zoom 2,6 · 2..5-di-*: người chơi đi 4 hướng (zoom 3,2, chụp lúc đang giữ phím) · 6-dem: 22:00 (buồn ngủ)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'shots'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8761/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
  await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
  await ctx.addInitScript(at => { const off = Date.parse(at) - Date.now(), D = Date;
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, '2026-12-04T10:00:00+07:00');
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/firebase|gstatic|googleapis|Failed to load resource/i.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 }); await sleep(4000);
  await page.evaluate(p => window.__dbg(`PROF = newProfile("QA", Object.assign({}, PRESETS[${p}].look, {preset:PRESETS[${p}].n})); enterGame();`), +(process.env.PRESET || 4));   // PRESET=5: mũ lưỡi trai + hoodie
  if (process.env.OUTFIT) await page.evaluate(o => window.__dbg(`PLAYER.style.outfit = '${o}'; PLAYER._v81L = null; 1`), process.env.OUTFIT);   // OUTFIT=suit: bộ vest tủ đồ
  await sleep(5000);
  for (let k = 0; k < 6; k++) { await page.evaluate(() => { [...document.querySelectorAll('button')].filter(b => /Bỏ qua|Đóng|Để sau|Không/.test(b.textContent) && b.offsetParent).forEach(b => b.click()); }); await page.keyboard.press('Escape'); await sleep(500); }
  const dbg = s => page.evaluate(s => window.__dbg(s), s);
  await dbg('const __r0 = render; render = function(){ if(window.__L){ const p = window.__L === 1 ? v46Pos(PLAYER) : window.__L; cam.x = p[0]; cam.y = p[1] - (window.__L === 1 ? 14 : 0); cam.z = window.__Z || 3; } return __r0.apply(this, arguments); }; 1');
  const snap = async n => { const du = await page.evaluate(() => document.getElementById('world').toDataURL('image/png')); fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(du.split(',')[1], 'base64')); };
  const day = () => dbg('try{ weather="nang"; clock=600; }catch(e){} try{ v78sSt().on = false; }catch(e){} 1');
  // 1. đám đông ở sân trường
  // chỗ có nhiều người nhất (toạ độ đảo) → đưa người chơi tới cạnh đó; camera theo người chơi
  await day();
  const spot = process.env.SPOT ? JSON.parse(process.env.SPOT) : JSON.parse(await dbg(`(() => { const P = agents.filter(a => a.visible && a !== PLAYER && !a.inSub).map(a => v46Pos(a)); let best = null, bn = -1;
    for(const p of P){ const n = P.filter(q => Math.abs(q[0] - p[0]) < 150 && Math.abs(q[1] - p[1]) < 95).length; if(n > bn){ bn = n; best = p; } } return JSON.stringify(best ? [Math.round(best[0]), Math.round(best[1]), bn] : [12200, 12650, 0]); })()`));
  console.log('đám đông:', spot);
  await dbg(`(() => { const o = v46ToOld(${spot[0] + 30}, ${spot[1] + 40}); PLAYER.x = o[0]; PLAYER.y = o[1]; PLAYER.v46p = null; PLAYER._z = null; PLAYER.v46t = null; PLAYER.path = []; return 1; })()`);
  await page.evaluate(() => { window.__L = 1; window.__Z = 2.6; }); await sleep(3000); await snap('1-dam-dong');
  // 2–5. người chơi đi 4 hướng
  await page.evaluate(() => { window.__L = 1; window.__Z = 3.2; });
  for (const [k, n] of [['KeyS', '2-di-xuong'], ['KeyW', '3-di-len'], ['KeyA', '4-di-trai'], ['KeyD', '5-di-phai']]) {
    await day(); await page.keyboard.down(k); await sleep(700); await snap(n); await page.keyboard.up(k); await sleep(400);
  }
  await sleep(900); await snap('5b-dung');
  // 6. ban đêm
  await dbg('try{ clock=1320; }catch(e){} 1'); await page.evaluate(() => { window.__L = 1; window.__Z = 3.2; }); await sleep(2500); await snap('6-dem');
  const st = await dbg('typeof V81C === "undefined" ? "không có v81c" : JSON.stringify({on:V81C.on, why:V81C.why, n:V81C.n, ms:Math.round(V81C.ms), cells:V81C.cells.size})');
  console.log('v81c:', st, '· lỗi:', errs.length, errs.slice(0, 5)); await b.close();
})();
