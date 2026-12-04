// v81b · chụp các khu có toà nhà (trước/sau nâng cấp kiến trúc).
// Dùng: URL=http://localhost:8762/ [CLK=600] [Z=1] node tools/art/v81b-shots.js <thư-mục-ra> [chỉ-tên]
//   CLK = phút trong ngày của đồng hồ game (600 = 10:00 nắng, 1260 = 21:00 đêm). Z = độ phóng camera.
// Cần máy chủ đang chạy. Chặn Firebase, nhân vật thử qua __dbg, ghim thời tiết nắng.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'shots'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[3] || '';
const URL = process.env.URL || 'http://localhost:8762/';
const CLK = +(process.env.CLK || 600), ZM = +(process.env.Z || 1);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
  await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
  const hh = String(Math.floor(CLK/60)).padStart(2, '0'), mm = String(CLK % 60).padStart(2, '0');
  await ctx.addInitScript(at => { const off = Date.parse(at) - Date.now(), D = Date;   // ghim giờ trong game (đồng hồ game chạy theo giờ máy)
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, '2026-12-04T' + hh + ':' + mm + ':00+07:00');
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 }); await sleep(4000);
  await page.evaluate(() => window.__dbg('PROF = newProfile("QA", Object.assign({}, PRESETS[0].look,{preset:PRESETS[0].n})); enterGame();'));
  await sleep(5000);
  for (let k = 0; k < 6; k++) { await page.evaluate(() => { [...document.querySelectorAll('button')].filter(b => /Bỏ qua|Đóng|Để sau|Không/.test(b.textContent) && b.offsetParent).forEach(b => b.click()); }); await page.keyboard.press('Escape'); await sleep(500); }
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, 'v81b-spots.json'), 'utf8')).filter(s => !ONLY || s.n === ONLY);
  await page.evaluate(() => window.__dbg('const __r0 = render; render = function(){ if(window.__L){ cam.x = window.__L[0]; cam.y = window.__L[1]; cam.z = window.__L[2]; } return __r0.apply(this, arguments); }; 1'));
  const fix = `try{ weather="nang"; clock=${CLK}; }catch(e){} try{ v78sSt().on = false; }catch(e){} try{ for(let i = 1; i <= 6; i++) v78wZoneColor(i, 1, true); }catch(e){} 1`;
  for (let i = 0; i < S.length; i++) { const s = S[i], z = s.z || ZM;
    await page.evaluate(f => window.__dbg(f), fix);
    await page.evaluate(([x, y, z]) => window.__dbg(`PLAYER.x=${x}+V46E; PLAYER.y=${y}; PLAYER.v46p=null; PLAYER._z=null; PLAYER.v46t=null; cam.x=${x}; cam.y=${y}; cam.z=${z}; try{cam.tz=${z};}catch(e){} 1`), [s.x, s.y, z]);
    await sleep(2600);
    await page.evaluate(([x, y, z]) => { window.__L = [x, y, z]; }, [s.x, s.y, z]); await page.evaluate(f => window.__dbg(f), fix); await sleep(1800);
    const du = await page.evaluate(() => document.getElementById('world').toDataURL('image/png'));
    fs.writeFileSync(path.join(OUT, `${s.n}.png`), Buffer.from(du.split(',')[1], 'base64'));
    console.log('shot', s.n); }
  console.log('errors', errs.length, errs.slice(0, 5)); await b.close();
})();
