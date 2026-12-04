// tools/traverse-test.mjs — Kiểm thử KIỂU DI CHUYỂN MỚI (client/js/island/traverse/): node server/index.js & rồi
//   node tools/traverse-test.mjs [thư-mục-ảnh=docs/shots/traverse] [--mobile]
// Ca: leo mép 0,6/1,0/1,6 m (2,2 m không leo) · nhảy rào thấp (tường 1,5 m không) · thang lên/xuống · rón rén · trượt dốc ·
//     bơi vào cầu tàu tự trèo lên · lội nước chậm · chạy ra biển giữ Q không tự lặn · đứng trên phà đang chạy (không trượt) ·
//     thang trong thế giới · nút điện thoại theo ngữ cảnh (≤ 2 nút). In bảng ĐẠT/TRƯỢT + lỗi console; ảnh .jpg.
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const SKIP = (process.argv.find(a => a.startsWith('--skip=')) || '').slice(7);   // --skip=ABC: bỏ qua nhóm ca (gỡ lỗi)
const MOBILE = process.argv.includes('--mobile'), OUT = process.argv.slice(2).find(a => !a.startsWith('--')) || 'docs/shots/traverse', sfx = MOBILE ? '-dt' : '';
fs.mkdirSync(OUT, { recursive: true });
const errors = [], res = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' } : { viewport: { width: 1280, height: 720 } });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto('http://localhost:3000/ocean.html?test');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero && __island.traverse, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => setInterval(() => { if (document.getElementById('stSay') && document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(6000);
await page.waitForFunction(() => !__island.player.frozen && !__island.loading.veil, null, { timeout: 60000 }).catch(() => {});
await page.evaluate(() => { Object.defineProperty(__island.sky.state, 'hour', { get: () => 10, set() {}, configurable: true }); __island.scene.traverse(o => { if (o.renderOrder === 9 && o.material && o.material.depthTest === false) o.material.visible = false; }); });   // ẩn mũi tên dẫn đường khi chụp

// ---------- tiện ích ----------
const E = fn => page.evaluate(fn), EA = (fn, a) => page.evaluate(fn, a), wait = ms => page.waitForTimeout(ms);
const st = () => E(() => { const c = __island, P = c.player.pos, D = c.dive, T = c.traverse; return { frozen: c.player.frozen, modal: document.body.className, veh: !!c.player.vehicle, x: P.x, y: P.y, z: P.z, act: T.act && T.act.name, k: T.act && T.act.k, swim: !!(D && D.swimming), dive: !!(D && D.diving), mul: T.speedMul, sp: c.player.speed, crouch: !!c.player.crouch, onDeck: T.onDeck, stat: { ...T.stat }, btn: [...document.querySelectorAll('#trBtns button')].filter(b => !b.hidden).map(b => b.textContent) }; });
const ok = (name, pass, info = '') => { res.push({ name, pass: !!pass, info }); console.log(pass ? '✅' : '❌', name, info); if (!pass) st().then(s => console.log('   ↳', JSON.stringify({ fr: s.frozen, modal: s.modal, veh: s.veh, act: s.act, swim: s.swim, dive: s.dive, crouch: s.crouch }))); };
// máy kiểm thử không có GPU (SwiftShader): hạ độ phân giải khi chạy, trả lại lúc chụp → nhanh gấp nhiều lần
const lowRes = on => EA(on => { const c = __island; c.__pr = c.__pr || c.renderer.getPixelRatio(); c.renderer.setPixelRatio(on ? 0.35 : c.__pr); c.post.setSize(innerWidth, innerHeight); }, on);
const shot = async (n, w = 0, h = 0) => {   // w, h: chụp cận quanh nhân vật
  await lowRes(false); await wait(400); try { await shot0(n, w, h); } finally { await lowRes(true); }
};
const shot0 = async (n, w = 0, h = 0) => {
  const path = `${OUT}/${n}${sfx}.jpg`;
  if (!w) return page.screenshot({ path, type: 'jpeg', quality: 80 });
  const r = await E(() => { const c = __island, v = c.player.root.position.clone(); v.y += 0.9; c.camera.updateMatrixWorld(); v.project(c.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, innerWidth, innerHeight]; });
  const W = Math.min(w, r[2]), H = Math.min(h, r[3]);
  return page.screenshot({ path, type: 'jpeg', quality: 82, clip: { x: Math.max(0, Math.min(r[2] - W, r[0] - W / 2)), y: Math.max(0, Math.min(r[3] - H, r[1] - H / 2)), width: W, height: H } });
};
// đi theo hướng thế giới (dx, dz), camera yaw cố định (không tự quay)
const walk = (dx, dz, yaw, run = false) => EA(([dx, dz, y, r]) => { const p = __island.player, L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; p.cam.yaw = y; p.cam.drag = 1e15; p.input.x = Math.cos(y) * dx - Math.sin(y) * dz; p.input.z = Math.sin(y) * dx + Math.cos(y) * dz; p.input.run = r; }, [dx, dz, yaw, run]);
const stop = () => E(() => { const p = __island.player; p.input.x = p.input.z = 0; p.input.run = false; p.cam.drag = 0; });
const cam = (yaw, dist, pitch) => EA(([y, d, p]) => { const c = __island.player.cam; c.yaw = y; c.dist = d; c.pitch = p; __island.player.snapCamera(); }, [yaw, dist, pitch]);
// chờ hành động act tới tiến độ k rồi dừng hình (ts = 0) để chụp
async function freezeAt(k, timeout = 6000) { await page.waitForFunction(k => { const a = __island.traverse.act; return a && a.k >= k; }, k, { timeout }).catch(() => {}); await E(() => { __island.traverse.ts = 0; }); await wait(300); }
const resume = () => E(() => { __island.traverse.ts = 1; });
async function until(fn, ms = 30000) { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(); if (fn(s)) return s; await wait(80); } return s; }

await lowRes(true);
// kết thúc hành động → thả joystick NGAY trong trang (máy kiểm thử chậm: chờ vòng hỏi trạng thái thì người đã đi quá, rơi khỏi khối)
await E(() => { const T = __island.traverse, e = T.end; T.end = (a, o) => { e(a, o); if (window.__stopOnEnd) { const p = __island.player; p.input.x = p.input.z = 0; p.input.run = false; } }; });
const stopOnEnd = on => EA(on => { window.__stopOnEnd = on; }, on);
// ---------- A. bãi tập greybox: leo mép, nhảy rào ----------
const lane = await E(() => { const c = __island; c.player.teleport(-72, 68); return null; }); void lane; await wait(2500);
const L = await E(async () => { const c = __island;   // làn trống 46 × 7 m gần trường
  const lane = (X, Z, st) => { let ok = true; const h0 = c.traverse.ledge.supAt(X, Z, 9);
    for (let dx = -5; dx <= 42 && ok; dx += st) for (let dz = -3.5; dz <= 3.5 && ok; dz += st) { const x = X + dx, z = Z + dz, h = c.traverse.ledge.supAt(x, z, 9); if (Math.abs(h - h0) > 0.06 || c.collide.blocked(x, z, h, h)) ok = false; } return ok; };
  for (let r = 0; r < 400; r += 3) for (let a = 0; a < 6.28; a += 0.5) { const X = -72 + Math.cos(a) * r, Z = 68 + Math.sin(a) * r; let ok = true, h0 = c.traverse.ledge.supAt(X, Z, 9);
    for (let dx = -5; dx <= 42 && ok; dx += 1) for (let dz = -3.5; dz <= 3.5 && ok; dz += 1) { const x = X + dx, z = Z + dz, N = c.grid.near(x, z), h = c.traverse.ledge.supAt(x, z, 9);
      if (Math.abs(h - h0) > 0.06 || N.cols.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.6) || N.boxes.some(b => x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6) || c.collide.blocked(x, z, h, h)) ok = false; }
    if (ok) { c.player.teleport(X + 18, Z); c.collide.warm(800); await new Promise(r => setTimeout(r, 300)); c.collide.warm(800); if (!lane(X, Z, 0.5)) continue;   /* lưới va chạm chỉ dựng quanh người chơi: tới tận nơi, dựng lưới rồi dò lại dày (hàng pha lê, hoa… giữa các mẫu 1 m) */
      const C = c.traverse.buildCourse(X, Z); return { X, Z, y0: C.y0 }; } } return null; });
ok('bãi tập greybox dựng được', L, L ? `(${L.X.toFixed(1)}, ${L.Z.toFixed(1)}) y ${L.y0.toFixed(2)}` : '');
async function lanePass(name, x0, run, expect) {
  await EA(([x, Z, y]) => { const c = __island; c.player.teleport(x, Z, y + 0.05); c.player.setRot(Math.PI / 2); }, [L.X + x0, L.Z, L.y0]);
  await cam(0.35, 6.5, 0.3); await wait(1800);
  await stopOnEnd(!expect.keep); const s0 = await st(); await walk(1, 0, 0.35, run); if (process.argv.includes('--debug')) for (let i = 0; i < 12; i++) { await wait(150); const q = await st(); console.log('   ·', (q.x - L.X).toFixed(2), (q.z - L.Z).toFixed(2), q.y.toFixed(2), q.act, q.sp.toFixed(1)); }
  const s1 = await until(s => s.act, expect.wait || 12000); let frames = 0;
  if (s1.act && expect.shot) { for (const k of expect.shot) { await freezeAt(k); await shot(`${expect.file}-${Math.round(k * 100)}`, 300, 340); await E(() => { __island.traverse.ts = 0.35; }); frames++; } await resume(); }
  await until(s => !s.act, 20000); await stop(); await stopOnEnd(false); await wait(600);
  const s2 = await st(), d = k => (s2.stat[k] || 0) - (s0.stat[k] || 0);
  return { s1, s2, d };
}
if (L && !SKIP.includes('A')) {
  for (const [h, x0] of [[0.6, 0.6], [1.0, 5.6], [1.6, 10.6]]) {
    const r = await lanePass('mép', x0, false, h === 1.6 ? { shot: [0.15, 0.4, 0.65, 0.9], file: '01-leo-mep' } : {});
    ok(`leo mép ${h} m`, r.d('mantle') === 1 && Math.abs(r.s2.y - (L.y0 + h)) < 0.1, `y ${r.s2.y.toFixed(2)} (nóc ${(L.y0 + h).toFixed(2)}) · leo ${r.d('mantle')} · x ${(r.s2.x - L.X).toFixed(1)}`);
  }
  { const r = await lanePass('cao', 15.6, false, {}); ok('mép 2,2 m: không leo (phải dùng thang)', r.d('mantle') === 0 && r.s2.y < L.y0 + 0.3, `y ${r.s2.y.toFixed(2)}`); }
  { const r = await lanePass('rào', 21.6, true, { shot: [0.2, 0.5, 0.8], file: '02-nhay-rao', keep: true }); ok('nhảy rào 0,9 m', r.d('vault') === 1 && r.s2.x > L.X + 24.3, `x ${(r.s2.x - L.X).toFixed(2)} (rào ở 24)`); }
  { // tường 1,5 m ở x = 29: chạy thẳng vào 4 s — không được nhảy/leo qua (chỉ trượt dọc tường); ghi lại nếu xuyên qua tường
    await EA(([x, Z, y]) => { const c = __island; c.player.teleport(x, Z, y + 0.05); c.player.setRot(Math.PI / 2); }, [L.X + 27, L.Z, L.y0]); await cam(0.35, 6.5, 0.3); await wait(1500);
    const s0 = await st(); await walk(1, 0, 0.35, true); let through = false, minX = 99;
    for (let i = 0; i < 25; i++) { await wait(160); const q = await st(); if (q.x - L.X > 29.3 && Math.abs(q.z - L.Z) < 1.4) through = true; if (q.act && q.x - L.X < 29.6) through = true; minX = Math.min(minX, Math.abs(q.z - L.Z)); }
    await stop(); const s2 = await st();
    ok('tường 1,5 m: không nhảy/leo qua (trượt dọc tường)', !through, `x ${(s2.x - L.X).toFixed(1)} z ${(s2.z - L.Z).toFixed(1)}`); }
  // ---------- B. thang (tháp 5 m) ----------
  await EA(([x, Z, y]) => { const c = __island; c.player.teleport(x, Z, y + 0.05); c.player.setRot(Math.PI / 2); }, [L.X + 31.5, L.Z, L.y0]);
  await cam(Math.PI / 2 + 1.2, 8, 0.25); await wait(1500); await stopOnEnd(true); await walk(1, 0, Math.PI / 2 + 1.2);
  let s = await until(s => s.act === 'ladder', 20000); const grab = s.act === 'ladder';
  s = await until(s => s.act === 'ladder' && s.k > 0.5, 8000); if (s.act) { await E(() => { __island.traverse.ts = 0; }); await wait(300); await shot('03-thang-leo', 340, 420); await resume(); }
  s = await until(s => !s.act, 30000); await stop(); await stopOnEnd(false); await wait(400); s = await st();
  ok('thang: bám → leo → bước lên đỉnh tháp', grab && Math.abs(s.y - (L.y0 + 5)) < 0.1, `y ${s.y.toFixed(2)}`);
  if (MOBILE) { await stop(); await wait(500); s = await st(); ok('điện thoại: nút 🪜 Xuống thang hiện ở đỉnh', s.btn.some(b => b.includes('Xuống thang')), s.btn.join(' | ')); }
  await walk(-1, 0, Math.PI / 2 + 1.2); s = await until(s => s.act === 'ladder', 20000);
  if (MOBILE) { await wait(500); const b = (await st()).btn; ok('điện thoại: trên thang có ⬆ ⬇ (≤ 2 nút)', b.length <= 2 && b.some(x => x.includes('Lên')), b.join(' | ')); await shot('03-nut-thang', 390, 844); }
  s = await until(s => !s.act, 12000); await stop(); await wait(500); s = await st();
  ok('thang: leo xuống tới đất', Math.abs(s.y - L.y0) < 0.2 && !s.act, `y ${s.y.toFixed(2)}`);
  // ---------- C. rón rén ----------
  await EA(([x, Z, y]) => { const c = __island; c.player.teleport(x, Z + 2.5, y + 0.05); c.player.setRot(Math.PI / 2); }, [L.X + 2, L.Z, L.y0]);
  await cam(Math.PI / 2 + 1.35, 6.5, 0.32); await wait(1500);
  if (MOBILE) await E(() => { const c = __island; c.traverse.crouchMod && null; });
  await page.keyboard.press('KeyC'); await wait(1200); s = await st(); await shot('04-ron-ren', 300, 340);
  await walk(1, 0, Math.PI / 2 + 1.35); await wait(1600); const sc = await st(); await stop();
  ok('rón rén: thấp người, đi chậm ≤ 3,5 m/s, nút Đứng', s.crouch && sc.sp < 3.5 && sc.sp > 1 && s.btn.some(b => b.includes('Đứng')), `tốc độ ${sc.sp.toFixed(2)} · nút ${s.btn.join(' | ')}`);
  await page.keyboard.press('KeyC'); await wait(400); ok('rón rén: bấm lại C đứng dậy', !(await st()).crouch);
}
// ---------- D. trượt dốc cỏ ----------
if (!SKIP.includes('D')) {
  const S = await E(() => { const c = __island, t = c.terrain; for (let r = 80; r < 400; r += 7) for (let a = 0; a < 6.28; a += 0.13) { const x = Math.cos(a) * r, z = Math.sin(a) * r, e = 0.35;
    const gx = (t.heightAt(x + e, z) - t.heightAt(x - e, z)) / (2 * e), gz = (t.heightAt(x, z + e) - t.heightAt(x, z - e)) / (2 * e), gm = Math.hypot(gx, gz); if (gm < 0.45 || gm > 0.9) continue;
    if (c.surfaceAt(x, z, t.heightAt(x, z)) !== 'grass' || c.groundExtra(x, z, 99) > -50) continue; const dx = -gx / gm, dz = -gz / gm; let ok = true;
    for (let s = -5; s < 14 && ok; s += 1) { const px = x + dx * s, pz = z + dz * s; if (c.grid.near(px, pz).cols.some(q => Math.hypot(q.x - px, q.z - pz) < q.r + 1.2) || c.collide.blocked(px, pz, t.heightAt(px, pz), t.heightAt(px, pz)) || t.heightAt(px, pz) < 0.5) ok = false; }
    if (ok) return { x, z, dx, dz, gm }; } return null; });
  if (S) {
    await EA(S => { __island.player.teleport(S.x - S.dx * 5, S.z - S.dz * 5); }, S); await wait(2500);
    const yaw = Math.atan2(-S.dx, -S.dz) + 0.8; await cam(yaw, 7, 0.3); await walk(S.dx, S.dz, yaw, true);
    let s = await until(s => s.btn.some(b => b.includes('Trượt')), 4000); const btn = s.btn.some(b => b.includes('Trượt'));
    const y0 = s.y; await page.keyboard.press('KeyC'); s = await until(s => s.act === 'slide', 2000); const on = s.act === 'slide';
    await wait(500); await shot('05-truot-doc', 340, 340);
    s = await until(s => !s.act, 9000); await stop(); await wait(300); s = await st();
    ok('trượt dốc cỏ: nút 🛝 hiện khi xuống dốc, trượt xuống thấp hơn', btn && on && s.y < y0 - 1, `nút ${btn} · trượt ${on} · dốc ${(Math.atan(S.gm) * 180 / Math.PI).toFixed(0)}° · ${y0.toFixed(1)} → ${s.y.toFixed(1)} m`);
  } else ok('trượt dốc cỏ: tìm được dốc', false);
}
// ---------- E. bơi vào cầu tàu làng chài → tự trèo lên; F. lội nước ----------
{
  const P = await E(async () => { const S = await import('./js/island/sea/site.js'), c = __island;   // đoạn cầu tàu không có ghe đậu cạnh, xa thang (u = 20), nước đủ sâu để bơi
    for (const u of [12, 8, 16, 26, 30, 4]) { const [x, z] = S.toW(u, S.PIER_V + 1.5 + 6), [px, pz] = S.toW(u, S.PIER_V);
      if (c.sea.fleet.vessels.some(v => Math.hypot(v.x - (x + px) / 2, v.z - (z + pz) / 2) < 9) || c.traverse.ledge.supAt(x, z, 0) > -1.2) continue; return { x, z, tx: px - x, tz: pz - z, u }; }
    const [x, z] = S.toW(12, S.PIER_V + 1.5 + 6), [px, pz] = S.toW(12, S.PIER_V); return { x, z, tx: px - x, tz: pz - z, u: 12 }; });
  await EA(P => { __island.player.teleport(P.x, P.z, -0.5); }, P); await wait(2500);
  let s = await st(); const sw = s.swim; if (process.argv.includes('--debug')) console.log('   cầu tàu u', P.u, s); const yaw = Math.atan2(-P.tx, -P.tz) + 0.9; await cam(yaw, 7, 0.3); await walk(P.tx, P.tz, yaw); await wait(500); await shot('06-boi-sai', 340, 300);
  s = await until(s => s.act === 'mantle', 30000); if (s.act) { await freezeAt(0.45); await shot('07-boi-leo-len-ben', 340, 340); await resume(); }
  s = await until(s => !s.act, 5000); await wait(600); await stop(); s = await st();
  ok('bơi tới cầu tàu → tự bám mép trèo lên (cầu 1,1 m hoặc ghe đậu cạnh cầu)', sw && s.y > 0.2 && !s.swim && s.stat.mantle > 0, `y ${s.y.toFixed(2)}${s.onDeck ? ' · trên ' + s.onDeck : ''}`);
  // bơi tới thang cầu tàu (u = 20) → bám thang leo lên
  { const Q = await E(async () => { const S = await import('./js/island/sea/site.js'); const [x, z] = S.toW(20, S.PIER_V + 1.5 + 5), [px, pz] = S.toW(20, S.PIER_V); return { x, z, tx: px - x, tz: pz - z }; });
    await EA(P => { __island.player.teleport(P.x, P.z, -0.5); }, Q); await wait(2000); const yaw = Math.atan2(-Q.tx, -Q.tz) + 1.2; await cam(yaw, 8, 0.25); await walk(Q.tx, Q.tz, yaw);
    let s = await until(s => s.act === 'ladder', 20000); const grab = s.act === 'ladder'; s = await until(s => s.act === 'ladder' && s.k > 0.45, 20000); if (s.act) { await E(() => { __island.traverse.ts = 0; }); await wait(300); await shot('07b-thang-cau-tau', 360, 420); await resume(); }
    s = await until(s => !s.act, 20000); await stop(); await wait(500); s = await st();
    ok('bơi tới thang cầu tàu → leo lên mặt cầu', grab && Math.abs(s.y - 1.1) < 0.1, `y ${s.y.toFixed(2)}`); }
  const wd = await E(async () => { const c = __island, S = await import('./js/island/sea/site.js'); for (let u = -30; u < 40; u += 1) for (let v = -60; v < 30; v += 3) { const [x, z] = S.toW(u, v), g = c.traverse.ledge.supAt(x, z, 5); if (g < -0.45 && g > -0.6) for (let a = 0; a < 6.28; a += 0.4) { const dx = Math.cos(a), dz = Math.sin(a), g2 = c.traverse.ledge.supAt(x + dx * 3, z + dz * 3, 5); if (g2 > -0.5 && g2 < -0.3) return { x, z, g, dx, dz }; } } return null; });   // lội về phía nông dần (không ra chỗ sâu phải bơi)
  if (wd) { await EA(w => { __island.player.teleport(w.x, w.z, w.g); }, wd); await wait(1500); await walk(wd.dx, wd.dz, Math.atan2(-wd.dx, -wd.dz) + 0.6); await wait(900); s = await st(); await shot('06b-loi-nuoc', 300, 340); await stop();
    ok('lội nước sâu ~0,5 m: chậm lại', s.mul < 0.85 && !s.swim, `hệ số ${s.mul.toFixed(2)} · bơi ${s.swim} · y ${s.y.toFixed(2)}`); }
  // chạy ra biển giữ Q: không tự lặn
  const B = await E(() => { const c = __island, p = { x: 195, z: 197 }; for (let r = 0; r < 300; r += 2) for (let a = 0; a < 6.28; a += 0.2) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, g = c.groundExtra(x, z, 9) > -50 ? -99 : c.terrain.heightAt(x, z), x2 = x + Math.cos(a) * 14, z2 = z + Math.sin(a) * 14; if (!(g > 0.3 && g < 1 && c.traverse.ledge.supAt(x2, z2, 5) < -3)) continue;
    let clear = true; for (let k = 0; k <= 14 && clear; k++) { const px = x + Math.cos(a) * k, pz = z + Math.sin(a) * k; if (c.groundExtra(px, pz, 9) > -50 || c.grid.near(px, pz).cols.some(q => Math.hypot(q.x - px, q.z - pz) < q.r + 0.8) || c.collide.blocked(px, pz, c.terrain.heightAt(px, pz), c.terrain.heightAt(px, pz))) clear = false; }   // đường chạy ra biển trống (không cầu/bến/vật cản)
    if (clear) return { x, z, dx: Math.cos(a), dz: Math.sin(a) }; } return null; });
  if (B) { await EA(B => { __island.player.teleport(B.x, B.z); }, B); await wait(1500); await until(s => !s.swim && !s.dive, 8000); await EA(B => { __island.player.teleport(B.x, B.z); }, B); await wait(600);   // dịch chuyển 2 lần: lần đầu có thể bị khu vực/phao an toàn kéo về
    await page.keyboard.down('KeyQ'); await walk(B.dx, B.dz, Math.atan2(-B.dx, -B.dz), true);
    s = await until(s => s.swim, 30000); const s1 = s; await wait(1200); s = await st(); await page.keyboard.up('KeyQ'); await stop(); console.log('   Q:', s1.swim, s1.dive, '→', s.swim, s.dive, s.y.toFixed(2), s.act);
    ok('chạy ra biển giữ Q: bơi trên mặt, không tự lặn', s.swim && !s.dive, `bơi ${s.swim} · lặn ${s.dive}`); }
}
// ---------- G. đứng trên phà đang chạy ----------
if (!SKIP.includes('G')) {
  await E(() => { const c = __island, F = c.sea.fleet.ferry; F.state = 'dock'; F.dwell = 8; const s = F.at || F.stops[F.k].stop; c.player.teleport(s.land[0], s.land[1]); }); await wait(2500);
  await E(() => __island.sea.pilot.board()); await wait(1500);
  const loc = () => E(() => { const c = __island, F = c.sea.fleet.ferry, l = c.player.pos.clone().applyMatrix4(F.mat.clone().invert()); return { l: [l.x, l.y, l.z], on: c.traverse.onDeck, sp: F.sp, h: F.h }; });
  await E(() => { __island.sea.fleet.ferry.dwell = 0; }); await wait(4000); const a = await loc(); await wait(3000); const b = await loc();
  const drift = Math.hypot(a.l[0] - b.l[0], a.l[2] - b.l[2]);
  await cam(b.h + 2.2, 21, 0.72); await wait(800); await shot('08-dung-tren-pha');
  ok('phà đang chạy: đứng yên trên boong không trượt', a.on === 'ferry' && b.on === 'ferry' && b.sp > 4 && drift < 0.05, `trôi ${drift.toFixed(3)} m · phà ${b.sp.toFixed(1)} m/s`);
  await walk(Math.sin(b.h), Math.cos(b.h), b.h + Math.PI + 0.5); await wait(1500); await stop(); await until(s => !s.act, 8000); await wait(400); const c2 = await loc();
  ok('phà: đi dạo trên boong (vẫn ở trên phà)', c2.on === 'ferry' && Math.hypot(c2.l[0] - b.l[0], c2.l[2] - b.l[2]) > 0.8, `đi ${Math.hypot(c2.l[0] - b.l[0], c2.l[2] - b.l[2]).toFixed(2)} m`);
}
// ---------- H. thang trong thế giới ----------
{
  const Ls = await E(() => __island.traverse.ladders.filter(L => L.name).map(L => ({ n: L.name, sx: L.sx, sz: L.sz, fx: L.fx, fz: L.fz, y0: L.y0, y1: L.y1 })));
  ok('thang trong thế giới (làng chài, hải đăng, chòi cây…)', ['village', 'lighthouse', 'treehouse'].every(n => Ls.some(L => L.n === n)), Ls.map(L => `${L.n} ${L.y0.toFixed(1)}→${L.y1.toFixed(1)} m`).join(' · '));
  const T = Ls.find(L => L.n === 'treehouse');
  if (T) { await EA(T => { const c = __island; c.player.teleport(T.sx - T.fx * 2, T.sz - T.fz * 2); }, T); await wait(3000); const yaw = Math.atan2(-T.fx, -T.fz) + 0.45; await cam(yaw, 8, 0.32); await walk(T.fx, T.fz, yaw);
    let s = await until(s => s.act === 'ladder' && s.k > 0.6, 9000); if (s.act) { await E(() => { __island.traverse.ts = 0; }); await wait(300); await shot('09-choi-cay-thang-day'); await resume(); }
    s = await until(s => !s.act, 9000); await wait(500); await stop(); s = await st();
    ok('chòi cây: leo thang dây lên sàn 5 m', Math.abs(s.y - T.y1) < 0.15, `y ${s.y.toFixed(2)} / ${T.y1.toFixed(2)}`); }
}
console.log('\nLỗi console:', errors.length ? errors.slice(0, 8) : 'không');
const n = res.filter(r => r.pass).length; console.log(`\nKẾT QUẢ ${MOBILE ? 'điện thoại' : 'máy tính'}: ${n}/${res.length} đạt`);
fs.writeFileSync(`${OUT}/ket-qua${sfx}.json`, JSON.stringify({ res, errors: errors.slice(0, 20) }, null, 1));
await browser.close();
