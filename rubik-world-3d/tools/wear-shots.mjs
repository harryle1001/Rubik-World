// tools/wear-shots.mjs — chụp kiểm tra ĐỒ MẶC mỗi món một kiểu (economy/wear-art.js): mặc từng bộ lên nhân vật VRM,
// chụp sau lưng (camera thường) + trước mặt (phòng thay đồ), rồi chụp cửa hàng (biểu tượng chụp từ model). Không lỗi console.
// Chạy: PORT=3100 node server/index.js &  rồi  GPU=1 node tools/wear-shots.mjs [--out=docs/shots/wear] [--mobile] [--only=A,B]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3100/', DIR = arg('out') || 'docs/shots/wear', MOBILE = process.argv.includes('--mobile'), ONLY = arg('only');
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 } })).newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND|404|socket/i.test(m.text())) errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
const ev = (f, a) => page.evaluate(f, a), T = MOBILE ? 'm' : 'd';
const name = 'ws' + Date.now().toString(36).slice(-6);   // tài khoản thử (giày/ba lô lưu trong hồ sơ)
const R = await (await fetch(URL + 'api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, pass: 'matkhau123' }) })).json();
await page.addInitScript(([t, n]) => { if (!sessionStorage.getItem('wsInit')) { sessionStorage.setItem('wsInit', '1'); localStorage.setItem('island.token', t); localStorage.setItem('island.tokenName', n); } }, [R.token, name]);
await page.goto(URL + '?test');
await page.waitForFunction(() => window.__island && __island.player && __island.player.hero && __island.player.hero.vrm && __island.wear && __island.account.profile, null, { timeout: 300000 });
await page.addStyleTag({ content: '#tut,#stSay,#accBox{display:none!important}' });
for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
await page.waitForTimeout(3000);
await ev(() => { __island.player.frozen = false; });

const SETS = {
  A: { cape: 'cape-do', hat: 'hat-tim', shoes: 'shoe-do', pack: 'bag-cam', glasses: 'round' },
  B: { cape: 'cape-lam', hat: 'hat-lam', shoes: 'shoe-lam', pack: 'bag-xanh', glasses: 'square' },
  C: { cape: 'cape-luc', hat: 'hat-do', shoes: 'shoe-vang', pack: 'bag-pha-le', glasses: 'none' },
  D: { cape: 'cape-tim', hat: null, shoes: null, pack: null, glasses: 'none' },
  E: { cape: 'cape-vang', hat: null, shoes: null, pack: null, glasses: 'none' },
  F: { cape: 'cape-den', hat: null, shoes: null, pack: null, glasses: 'none' },
  G: { cape: 'cape-hong', hat: null, shoes: null, pack: null, glasses: 'none' },
};
async function dress(S) {
  await ev(async S => {
    const c = __island, av = await import('/js/island/vrm/avatar.js'), L = av.loadAvatar(c);
    if ((L.glasses || 'none') !== S.glasses) { L.glasses = S.glasses; av.saveAvatar(c, L); c.onAvatar && c.onAvatar(L); }
    const wx = c.account.profile.wx = c.account.profile.wx || {}; wx.shoes = S.shoes; wx.pack = S.pack;
    c.wear.equip('cape', S.cape); c.wear.equip('hat', S.hat); c.wear.refreshArt();
  }, S);
  await page.waitForFunction(S => __island.wear.artKey.includes(S.cape), S, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1500);
}
const clip = MOBILE ? undefined : { x: 340, y: 40, width: 600, height: 660 };
for (const [k, S] of Object.entries(SETS)) {
  if (ONLY && !ONLY.split(',').includes(k)) continue;
  await dress(S);
  await page.screenshot({ path: `${DIR}/${T}-${k}-sau.png`, clip });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(1600);
  await page.screenshot({ path: `${DIR}/${T}-${k}-truoc.png` });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(600);
  const info = await ev(() => { const r = __island.renderer.info.render; return { calls: r.calls, tris: r.triangles, key: __island.wear.artKey }; });
  console.log(k, JSON.stringify(info));
}
// chạy: vạt áo bay ra sau
await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(1800);
await page.screenshot({ path: `${DIR}/${T}-chay.png`, clip }); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW');
// cửa hàng: biểu tượng chụp từ model
await page.keyboard.press('KeyB'); await page.waitForTimeout(500);
const sb = await page.$('#ecoBag .hd button[data-a=shop]'); if (sb) { await sb.click(); await page.waitForTimeout(800); }
await page.screenshot({ path: `${DIR}/${T}-shop-wear.png` });
const rb = await page.$('#ecoShop .tb button[data-t=ride]');
if (rb) { await rb.click(); await page.waitForTimeout(500); await ev(() => { const s = document.querySelector('#ecoShop .bd'), h = [...document.querySelectorAll('#ecoShop .sec')].find(x => /Chổi/.test(x.textContent)); if (s && h) s.scrollTop = h.offsetTop - 10; }); await page.waitForTimeout(400); await page.screenshot({ path: `${DIR}/${T}-shop-choi.png` }); }
console.log(errors.length ? '❌ lỗi console:\n' + errors.slice(0, 10).join('\n') : '✅ không lỗi console');
await browser.close();
