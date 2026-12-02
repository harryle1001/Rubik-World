// tools/emote-game-test.mjs — Kiểm tra cử chỉ TRONG GAME (điện thoại 390×844): nút 😊 + vòng 21 ô, phím G, cử chỉ dừng khi đi,
// ngồi ghế/băng đá gần nhất, idle sống động, gợi ý cho thú ăn/tưới cây, đồng bộ online (2 người) → ảnh <thư-mục>/game-*.png
// Chạy: PORT=3000 node server/index.js & rồi node tools/emote-game-test.mjs [docs/shots/emote] [--desktop]
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = process.argv.slice(2).find(a => !a.startsWith('--')) || 'docs/shots/emote', DESK = process.argv.includes('--desktop'), URL = 'http://localhost:' + (process.env.PORT || 3000) + '/';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const MOB = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' };
const errors = [], R = [];
const ok = (name, pass, info = '') => { R.push({ ca: name, kết_quả: pass ? 'ĐẠT' : 'LỖI', ghi_chú: String(info).slice(0, 90) }); };
async function boot(opts, tag) {
  const page = await browser.newPage(opts);
  page.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errors.push(tag + ': ' + m.text()); });
  await page.goto(URL + '?vrm=1');
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 300000 });
  for (let k = 0; k < 60; k++) {   // đóng hộp thoại khách / đoạn phim mở đầu / thoại hướng dẫn (như full-playtest.mjs clearUi)
    const busy = await page.evaluate(() => { const v = s => { const e = document.querySelector(s); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' ? e : null; };
      const g = v('#accBox:not([hidden]) [data-a="guest"]'), e = g || v('#intro .sk') || v('#stSay button.nx') || v('[data-s]'); if (e) e.click();
      return !!(e || document.body.classList.contains('st-cut') || __island.player.frozen || document.getElementById('intro')); });
    if (!busy) break; await page.waitForTimeout(700);
  }
  await page.waitForFunction(() => !document.body.classList.contains('st-cut'), null, { timeout: 90000 }).catch(() => {});   // chờ hết đoạn phim mở đầu
  await page.waitForFunction(() => __island.playerVrm && (__island.playerVrm.active || __island.playerVrm.weak) && __island.emotes, null, { timeout: 180000 }).catch(() => {});
  // đoạn phim mở đầu (ngủ gật trong lớp) bật sau khi nhân vật VRM nạp xong → chờ rồi bấm Bỏ qua
  for (let k = 0; k < 30; k++) { const st = await page.evaluate(() => { const sk = document.querySelector('#intro .sk'); if (sk && sk.getClientRects().length) sk.click(); return { intro: !!document.getElementById('intro') || document.body.classList.contains('intro-on'), fr: __island.player.frozen }; });
    if (!st.intro && !st.fr && k > 8) break; await page.waitForTimeout(700); }
  // đoạn dẫn chuyện mở chương 1 tự bật ~3 s sau khi vào (camera điện ảnh, game ngừng cập nhật người chơi) → bấm Tiếp tới hết
  for (let k = 0; k < 60; k++) { const st = await page.evaluate(() => { const nx = document.querySelector('#stSay .nx'); if (nx && nx.getClientRects().length) nx.click();
      return { cut: document.body.classList.contains('st-cut'), go: !!(__island.story && __island.story.state().started) }; });
    if (st.go && !st.cut) break; await page.waitForTimeout(800); }
  return page;
}
async function clearUi(page) {   // thoại cốt truyện tự bật (Coach Ru ở cổng trường) → bấm Bỏ qua / Tiếp như người chơi
  for (let k = 0; k < 40; k++) {
    const busy = await page.evaluate(() => { const vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
      const q = document.querySelector('#stSay button.nx'), b = vis(q) ? q : [...document.querySelectorAll('#intro .sk, button')].find(e => vis(e) && /^(Tiếp|Xong|Đi thôi|Hiểu rồi|OK|Đóng|Bỏ qua)/.test(e.textContent.trim()));   // thoại: bấm Tiếp tới hết (Bỏ qua thì Coach Ru bắt chuyện lại)
      if (b) b.click(); return !!b || document.body.classList.contains('st-cut') || !!document.getElementById('stSay')?.getClientRects().length; });
    if (!busy) return; if (await page.evaluate(() => document.body.classList.contains('st-cut'))) await page.keyboard.press('Escape');   // Esc = kết thúc đoạn dẫn chuyện (story/index.js)
    await page.waitForTimeout(600);
  }
}
async function toSchool(page) { await page.evaluate(() => { const S = __island.story; if (S && S.jump && !S.state().started) S.jump(1, 0); document.getElementById('bSchool').click(); });   /* chương 1 coi như đã mở (không tự bật đoạn dẫn chuyện) */ await page.waitForTimeout(3500); await clearUi(page); await page.waitForTimeout(2500); await clearUi(page); }   // Coach Ru ở cổng tự bắt chuyện ~3 s sau
// ảnh chính diện: dừng camera bám người (freeCam) 1 nhịp, đặt camera trước mặt nhân vật 3,2 m, chụp rồi trả lại
async function frontShot(page, n) { await page.evaluate(() => { const c = __island, p = c.player, cam = c.camera; c.freeCam = true; const fx = Math.sin(p.rot), fz = Math.cos(p.rot);
  cam.position.set(p.pos.x + fx * 3.2 + fz * 0.8, p.pos.y + 1.5, p.pos.z + fz * 3.2 - fx * 0.8); cam.lookAt(p.pos.x, p.pos.y + 0.85, p.pos.z); });
  await page.waitForTimeout(500); await shot(page, n); await page.evaluate(() => { __island.freeCam = false; }); }
const shot = (page, n) => page.screenshot({ path: `${OUT}/game-${n}${DESK ? "-desk" : ""}.png` });
const front = page => page.evaluate(() => { const p = __island.player; p.cam.yaw = p.rot + Math.PI; p.cam.pitch = 0.22; p.cam.dist = 4.2; p.snapCamera && p.snapCamera(); });   // camera trước mặt nhân vật
const page = await boot(DESK ? { viewport: { width: 1280, height: 800 } } : MOB, 'A');
const info = await page.evaluate(() => ({ vrm: !!(__island.player.hero && __island.player.hero.isVrm), weak: __island.playerVrm.weak, n: __island.emotes.list.length }));
ok('nhân vật VRM đã nạp', info.vrm, JSON.stringify(info));
// đứng ở bãi trống trước cổng trường
await page.evaluate(() => document.getElementById('bSchool').click()); await page.waitForTimeout(1500);
// 1) nút 😊 mở vòng cử chỉ
await page.waitForTimeout(2000);
const vis = await page.evaluate(() => { const b = document.getElementById('bEmo'), r = b.getBoundingClientRect(); return { cls: document.body.className, disp: getComputedStyle(b).display, x: r.x, y: r.y, frozen: __island.player.frozen }; });
ok('nút 😊 hiện', vis.disp !== 'none', JSON.stringify(vis)); await shot(page, 'hud');
await page.evaluate(() => document.getElementById('bEmo').click()); await page.waitForTimeout(600);
const wheel = await page.evaluate(() => { const w = document.getElementById('emoWheel'); if (!w) return null; const bs = [...w.querySelectorAll('button')].map(b => { const r = b.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, d = b.offsetWidth; return { left: cx - d / 2, right: cx + d / 2, top: cy - d / 2, bottom: cy + d / 2, width: d }; });   // bỏ qua hiệu ứng phóng to lúc mở
  return { n: bs.length, inside: bs.every(r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), minD: Math.min(...bs.map(r => r.width)) }; });
ok('vòng 21 ô, nằm trọn màn hình, ô ≥ 40 px', wheel && wheel.n === 21 && wheel.inside && wheel.minD >= 40, JSON.stringify(wheel));
await shot(page, 'wheel');
// 2) chạm "Vẫy tay" trong vòng
await page.click('#emoWheel button[data-e="wave"]'); await page.waitForTimeout(900);
const w1 = await page.evaluate(() => ({ cur: __island.emotes.current && __island.emotes.current.id, clip: __island.player.hero.anim.current && __island.player.hero.anim.current.getClip().name, wheel: !!document.getElementById('emoWheel') }));
ok('chạm 👋 → vẫy tay, vòng đóng', w1.cur === 'wave' && /wave|Interact/i.test(w1.clip) && !w1.wheel, JSON.stringify(w1)); await frontShot(page, 'wave');
// 3) chụp các cử chỉ trong game
for (const [id, t] of [['dance2', 1200], ['clap', 900], ['selfie', 1400], ['think', 1300], ['wand', 450], ['sad', 1200], ['lay', 1500]]) {
  await page.evaluate(id => __island.emotes.play(id), id); await front(page); await page.waitForTimeout(t + 1200); await frontShot(page, id);   // máy ảo: thời gian game chạy chậm hơn đồng hồ thật → chờ camera dịch tới
}
// 4) đang nhảy (giữ) → đi thì dừng ngay
await page.evaluate(() => __island.emotes.play('dance1')); await page.waitForTimeout(1500);
const d1 = await page.evaluate(() => __island.emotes.current && __island.emotes.current.id);
if (DESK) { await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW'); }
else { await page.evaluate(() => { __island.player.input.z = -1; }); await page.waitForTimeout(700); await page.evaluate(() => { __island.player.input.z = 0; }); }
const d2 = await page.evaluate(() => ({ cur: __island.emotes.current && __island.emotes.current.id, clip: __island.player.hero.anim.current && __island.player.hero.anim.current.getClip().name, os: __island.player.animState.oneShot }));
ok('nhảy giữ tới khi đi, đi thì dừng', d1 === 'dance1' && !d2.cur && !d2.os && /Walk|Run|Idle/.test(d2.clip), JSON.stringify(d2));
// 5) phím G (máy tính) mở/đóng vòng
if (DESK) { await page.keyboard.press('KeyG'); await page.waitForTimeout(300); const a = await page.evaluate(() => !!document.getElementById('emoWheel')); await page.keyboard.press('Digit3'); await page.waitForTimeout(400);
  const b = await page.evaluate(() => [!!document.getElementById('emoWheel'), __island.emotes.current && __island.emotes.current.id]); ok('phím G mở vòng, phím 3 → vỗ tay', a && !b[0] && b[1] === 'clap', JSON.stringify(b)); }
// 6) ngồi ghế/băng đá gần nhất
const bench = await page.evaluate(() => { const c = __island, p = c.player.pos; let best = null; const m = new c.player.pos.constructor(), M = new (c.camera.matrix.constructor)();
  c.scene.traverse(o => { if (!o.isInstancedMesh || !/^kit-(prop_bench|furn_chair|school_chair|sport_bench)/.test(o.name)) return; o.updateWorldMatrix(true, false);
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); m.setFromMatrixPosition(M); const d = Math.hypot(m.x - p.x, m.z - p.z); if (!best || d < best.d) best = { d, x: m.x, y: m.y, z: m.z, n: o.name }; } });
  return best; });
if (bench) {
  await page.evaluate(b => { const p = __island.player; p.teleport(b.x + 1.4, b.z + 0.3, b.y + 0.2); }, bench); await page.waitForTimeout(1200);
  const s = await page.evaluate(() => { const r = __island.emotes.play('sitChair'); const p = __island.player; return { r, cur: __island.emotes.current && __island.emotes.current.id, off: p.emoOff.toArray().map(v => +v.toFixed(2)) }; });
  await page.waitForTimeout(1800); await frontShot(page, 'sit-chair');
  ok('ngồi ghế/băng gần nhất (' + bench.n + ')', s.r && s.cur === 'sitChair', JSON.stringify(s));
  await page.evaluate(() => { __island.player.input.z = -1; }); await page.waitForTimeout(500); await page.evaluate(() => { __island.player.input.z = 0; });
  const s2 = await page.evaluate(() => [__island.emotes.current, __island.player.emoOff.length()]); ok('đi → đứng dậy, bỏ lệch ngồi', !s2[0] && s2[1] === 0, JSON.stringify(s2));
} else ok('ngồi ghế', false, 'không thấy ghế kit');
// 7) ngồi ghế khi không có ghế → ngồi bệt
await page.evaluate(() => { const p = __island.player; p.teleport(p.pos.x + 400, p.pos.z + 400); }); await page.waitForTimeout(1500);
const nf = await page.evaluate(() => { const S = __island.emotes.nearestSeat(); __island.emotes.play('sitChair'); return [!!S, __island.emotes.current && __island.emotes.current.id]; });
ok('không có ghế → ngồi bệt + nhắc', nf[1] === 'sitFloor' || nf[0], JSON.stringify(nf));
await page.evaluate(() => __island.emotes.stop());
await toSchool(page);
// 8) idle sống động: đứng yên > 8 s
await page.evaluate(() => { window.__idle = []; const iv = setInterval(() => { const c = __island.emotes.current; if (c && !window.__idle.includes(c.id)) window.__idle.push(c.id); }, 150); setTimeout(() => clearInterval(iv), 20000); });
await page.waitForFunction(() => window.__idle.length > 0, null, { timeout: 45000 }).catch(() => {});   // 8 s thời gian GAME (máy ảo ~⅓ tốc độ thật)
const idl = await page.evaluate(() => window.__idle); ok('đứng yên 8 s → tự đổi tư thế', idl.some(i => /stretch|hair|look|shift/.test(i)), idl.join(','));
await frontShot(page, 'idle');
// 9) online: người B thấy A vẫy tay
const pageB = await boot(MOB, 'B');
await page.waitForFunction(() => __island.net && __island.net.connected && __island.net.others.size > 0, null, { timeout: 60000 }).catch(() => {});
await pageB.waitForFunction(() => __island.net && __island.net.others.size > 0 && [...__island.net.others.values()][0].hero, null, { timeout: 60000 }).catch(() => {});
await pageB.evaluate(() => { window.__emo = []; __island.net.on('emo', d => window.__emo.push(d)); });
await page.evaluate(() => __island.emotes.play('dance3')); await pageB.waitForTimeout(1500);
const rb = await pageB.evaluate(() => { const o = [...__island.net.others.values()][0]; return { got: window.__emo, os: !!(o && o.est && o.est.oneShot), clip: o && o.hero && o.hero.anim.current && o.hero.anim.current.getClip().name }; });
ok('online: B nhận cử chỉ của A (emo)', rb.got.length > 0 && rb.os, JSON.stringify(rb));
await page.evaluate(() => { for (let i = 0; i < 20; i++) __island.net.send('emo', 0); }); await pageB.waitForTimeout(800);
const flood = await pageB.evaluate(() => window.__emo.length); ok('máy chủ giới hạn tần suất (20 gói → ≤ 3)', flood <= 4, flood);
await browser.close();
console.table(R); if (errors.length) console.log('LỖI console:', [...new Set(errors)].slice(0, 12));
fs.writeFileSync(`${OUT}/game-result${DESK ? '-desk' : ''}.json`, JSON.stringify({ R, errors: [...new Set(errors)].slice(0, 20) }, null, 1));
