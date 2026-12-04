// v80 · chụp 8 điểm cố định trên đảo (trước/sau đổi nét vẽ). Dùng: node tools/art/v80-shots.js <thư-mục-ra> [list]
// Cần máy chủ 8761. Chặn Firebase, nhân vật thử qua __dbg, ghim giờ 10:00 nắng.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'shots'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8761/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
  await ctx.addInitScript(at => { const off = Date.parse(at) - Date.now(), D = Date;
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, process.env.AT || '2026-12-04T10:00:00+07:00');
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 }); await sleep(4000);
  await page.evaluate(() => window.__dbg('PROF = newProfile("QA", Object.assign({}, PRESETS[0].look,{preset:PRESETS[0].n})); enterGame();'));
  await sleep(5000);
  if (process.argv[3] === 'list') { console.log(await page.evaluate(() => window.__dbg('JSON.stringify({CX:V46L.CX,CY:V46L.CY,IS:V46L.ISLAND,GR:V46L.GRASS,season,weather,Z:V46.Z.map(z=>[z.id,Math.round((z.n.x0+z.n.x1)/2),Math.round((z.n.y0+z.n.y1)/2)])})'))); await b.close(); return; }
  for (let k = 0; k < 6; k++) { await page.evaluate(() => { [...document.querySelectorAll('button')].filter(b => /Bỏ qua|Đóng|Để sau|Không/.test(b.textContent) && b.offsetParent).forEach(b => b.click()); }); await page.keyboard.press('Escape'); await sleep(500); }
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, 'v80-spots.json'), 'utf8'));
  await page.evaluate(() => window.__dbg('const __r0 = render; render = function(){ if(window.__L){ cam.x = window.__L[0]; cam.y = window.__L[1]; cam.z = window.__L[2]; } return __r0.apply(this, arguments); }; 1'));
  await page.evaluate(() => window.__dbg('try{ weather="nang"; }catch(e){} try{ clock=600; }catch(e){} 1'));
  for (let i = 0; i < S.length; i++) { const s = S[i];
    await page.evaluate(() => window.__dbg('try{ weather="nang"; }catch(e){} try{ v78sSt().on = false; }catch(e){} try{ for(let i = 1; i <= 6; i++) v78wZoneColor(i, 1, true); }catch(e){} 1'));
    await page.evaluate(([x, y, z]) => window.__dbg(`PLAYER.x=${x}+V46E; PLAYER.y=${y}; PLAYER.v46p=null; PLAYER._z=null; PLAYER.v46t=null; cam.x=${x}; cam.y=${y}; cam.z=${z}; try{cam.tz=${z};}catch(e){} 1`), [s.x, s.y, s.z || 1]);
    await sleep(2600);
    await page.evaluate(([x, y, z]) => { window.__L = [x, y, z]; }, [s.x, s.y, s.z || 1]); await sleep(1800);
    const du = await page.evaluate(() => document.getElementById('world').toDataURL('image/png'));
    fs.writeFileSync(path.join(OUT, `${i + 1}-${s.n}.png`), Buffer.from(du.split(',')[1], 'base64'));
    console.log('shot', i + 1, s.n, await page.evaluate(() => window.__dbg('JSON.stringify([Math.round(cam.x),Math.round(cam.y),cam.z])'))); }
  console.log('errors', errs.length, errs.slice(0, 5)); await b.close();
})();
