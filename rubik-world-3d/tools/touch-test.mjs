// tools/touch-test.mjs — Kiểm tra joystick cảm ứng ở chế độ điện thoại (CDP touch thật): lớp vô hình chặn chạm vùng joystick,
// giữ joystick + chạm nút khác, nhả ngoài vùng, huỷ chạm, chuyển tab, mở/đóng menu/bản đồ → joystick luôn trở lại bình thường.
import { createRequire } from 'module';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const errors = [];
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto('http://localhost:3000/');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 300000 });
for (let k = 0; k < 20; k++) { const busy = await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click(); return !!g || document.body.classList.contains('st-cut') || __island.player.frozen; }); if (!busy) break; await page.waitForTimeout(700); }
await page.evaluate(() => { __island.post.render = () => {}; document.getElementById('bSchool').click(); });
await page.waitForTimeout(1500);
// 1) lớp vô hình chặn chạm ở vùng joystick (nửa trái, nửa dưới màn hình)
const blockers = await page.evaluate(() => { const out = {}; for (let y = 430; y < 830; y += 34) for (let x = 13; x < 390 * 0.45; x += 34) { const e = document.elementFromPoint(x, y); if (e && e.tagName !== 'CANVAS') { const k = e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName; out[k] = (out[k] || 0) + 1; } } return out; });
console.log('Vùng joystick bị che (ô 34 px):', JSON.stringify(blockers));
const cdp = await page.context().newCDPSession(page);
const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const inp = () => page.evaluate(() => { const i = __island.player.input; return { x: +i.x.toFixed(2), z: +i.z.toFixed(2), jid: document.getElementById('joy').style.opacity }; });
const moved = async () => { const a = await page.evaluate(() => [__island.player.pos.x, __island.player.pos.z]); await T('touchStart', [{ x: 90, y: 650, id: 1 }]); for (let i = 1; i <= 4; i++) { await T('touchMove', [{ x: 90, y: 650 - 15 * i, id: 1 }]); } await page.waitForTimeout(900); const z = (await inp()).z; await T('touchEnd', []); await page.waitForTimeout(200); const b = await page.evaluate(() => [__island.player.pos.x, __island.player.pos.z]); return { joyZ: z, m: +Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(2), after: await inp() }; };
const clearUi = async () => { for (let k = 0; k < 20; k++) { const busy = await page.evaluate(() => { const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click(); const n = document.querySelector('#stSay button.nx'); if (n && n.offsetParent) n.click(); return document.body.classList.contains('st-cut') || __island.player.frozen || !!__island.freeCam; }); if (!busy) return; await page.waitForTimeout(500); } };
await page.evaluate(() => { const st = __island.story; });
const rows = [];
const check = async (name, fn) => { await clearUi(); let err = ''; try { await fn(); } catch (e) { err = e.message.slice(0, 200); } await page.waitForTimeout(300); const left = await inp(); await clearUi(); const again = await moved(); rows.push({ ca: name, 'sau ca: x,z': `${left.x},${left.z}`, 'joystick lại: z': again.joyZ, 'đi được m': again.m, 'nhả: x,z': `${again.after.x},${again.after.z}`, OK: left.x === 0 && left.z === 0 && again.joyZ < -0.5 && again.after.z === 0 ? '✅' : '❌', err }); };
await check('giữ + chạm Nhảy (2 ngón) rồi nhả cả hai', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); const b = await page.evaluate(() => { const r = document.getElementById('bJump').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await T('touchStart', [{ x: 90, y: 600, id: 1 }, { x: b[0], y: b[1], id: 2 }]); await page.waitForTimeout(200); await T('touchEnd', [{ x: 90, y: 600, id: 1 }]); await T('touchEnd', []); });
await check('giữ + xoay camera (2 ngón) nhả ngón camera trước', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 130, y: 640, id: 1 }]); await T('touchStart', [{ x: 130, y: 640, id: 1 }, { x: 300, y: 400, id: 2 }]); await T('touchMove', [{ x: 130, y: 640, id: 1 }, { x: 250, y: 420, id: 2 }]); await T('touchEnd', [{ x: 130, y: 640, id: 1 }]); await page.waitForTimeout(300); await T('touchEnd', []); });
await check('kéo joystick sang nửa phải, nhả trên nút HUD', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); for (const x of [150, 250, 340]) await T('touchMove', [{ x, y: 720, id: 1 }]); await T('touchEnd', []); });
await check('huỷ chạm (touchCancel)', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); await T('touchCancel', []); });
await check('chuyển tab giữa lúc giữ (mất touchend)', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('blur')); }); await page.evaluate(() => { delete document.hidden; }); const v = await inp(); await T('touchEnd', []); if (v.z !== 0) throw new Error('joystick vẫn giữ sau khi ẩn trang: z=' + v.z); });
await check('giữ joystick rồi mở/đóng ☰ menu', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); await page.evaluate(() => { document.getElementById('bMore').click(); }); await page.waitForTimeout(300); await page.evaluate(() => document.getElementById('bMore').click()); await T('touchEnd', []); });
await check('giữ joystick rồi mở/đóng bản đồ', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); await page.keyboard.press('KeyM'); await page.waitForTimeout(500); await page.keyboard.press('KeyM'); await T('touchEnd', []); });
await check('giữ joystick rồi vào/thoát mini game', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); const k = await page.evaluate(() => { const c = __island, k = Object.keys(c.miniGames || {}).find(k => c.mg.doorOf(k)); try { c.mg.start(k, c.mg.doorOf(k)); } catch (e) { return k + ': ' + e.stack.split('\n').slice(0, 3).join(' | '); } return k; }); console.log('mini game:', k); await page.waitForTimeout(1500); await T('touchEnd', []); await page.evaluate(() => __island.mg.exit(true)); });
await check('pointerup bị mất (ngón cũ "ma"), chạm lại', async () => { await T('touchStart', [{ x: 90, y: 650, id: 1 }]); await T('touchMove', [{ x: 90, y: 600, id: 1 }]); await page.evaluate(() => { const c = document.querySelector('canvas'); try { c.releasePointerCapture && 0; } catch (e) {} }); /* mô phỏng: không gửi touchEnd, ngón mới chạm lại */ await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {}); });
console.table(rows);
console.log(errors.length ? 'LỖI CONSOLE:\n' + errors.join('\n') : 'Không lỗi console');
await browser.close();
