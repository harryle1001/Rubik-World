// tools/detail-shot.mjs — chụp 1 khung từ camera tuỳ chọn (kiểm lớp chi tiết đợt 2).
// node tools/detail-shot.mjs --url=http://localhost:3644/ocean.html --at=x,z --cam=x,y,z --look=x,y,z --out=file.jpg [--hour=16] [--clear]
// --at: nơi dịch người chơi tới (để chunk khu được tải); cam/look: toạ độ thế giới. --clear: tắt mưa/mây.
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1], nums = s => s.split(',').map(Number);
const { browser, page, errors } = await boot({ w: 1280, h: 720, hour: +(arg('hour') || 16), url: arg('url') || 'http://localhost:3000/ocean.html' });
const at = nums(arg('at')), cam = nums(arg('cam')), look = nums(arg('look'));
await page.evaluate(() => { const c = __island, pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; }; });
await page.evaluate(([x, z]) => { const P = __island.player; P.frozen = false; P.teleport(x, z); }, at);
await page.waitForTimeout(5000);
if (process.argv.includes('--clear')) await page.evaluate(() => { const w = __island.weather; if (w) { try { w.cur.c = 0; w.cur.r = 0; w.cur.w = 0; } catch (e) {} } });
await page.evaluate(([c, l]) => { window.__cam = { cam: c, look: l }; document.querySelectorAll('#hud,.hud,#toast,.toast').forEach(e => e.style.display = 'none'); }, [cam, look]);
await page.waitForTimeout(2500);
await page.screenshot({ path: arg('out'), type: 'jpeg', quality: 80 });
console.log('errors', errors.length); await browser.close();
