// tools/bike-test.mjs — Kiểm thử xe đạp chạy như thật: đường bằng, dốc lên/xuống, cầu, đường cong, va cây/tường, mép biển, phanh, lên/xuống xe, điện thoại.
// Chạy: PORT=3400 node server/index.js &   rồi   node tools/bike-test.mjs docs/shots/bike [--size=desk|port|land] [--only=flat,slope] [--url=http://localhost:3400]
// Mỗi ca ghi số đo (tốc độ, độ dốc, góc nghiêng, bánh lăn/quãng đường, nhịp đạp…) + ảnh; in bảng PASS/FAIL, lưu <thư-mục>/<size>-bike.json.
import { createRequire } from 'module';
import fs from 'fs';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/shots/bike', SIZE = arg('size') || 'desk', BASE = arg('url') || 'http://localhost:3400';
const ONLY = arg('only') ? arg('only').split(',') : null;
const VIEW = { desk: [1280, 720], port: [390, 844], land: [844, 390] }[SIZE], TOUCH = SIZE !== 'desk';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: launchArgs() });
const bctx = await browser.newContext(TOUCH ? { viewport: { width: VIEW[0], height: VIEW[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: VIEW[0], height: VIEW[1] } });
const page = await bctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem('island.intro', '1'); localStorage.setItem('island.tut', '1'); } catch (e) {} });   // đã xem clip mở đầu + hướng dẫn
const errs = []; let step = 'tải';
page.on('pageerror', e => errs.push(`[${step}] ${e.message.slice(0, 200)}`));
page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_/.test(m.text())) errs.push(`[${step}] ${m.text().slice(0, 200)}`); });
const T = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
const cdp = TOUCH ? await bctx.newCDPSession(page) : null;
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
// không vẽ khi đang lái (nếu SWIFTSHADER=1 vẽ rất chậm → mô phỏng chậm theo); bật vẽ lại khi chụp ảnh
const draw = on => ev(on => { const P = __island.post; P._r ??= P.render; P.render = on ? P._r : () => {}; }, on);
const shot = async n => { const f = `${OUT}/${SIZE}-${n}.jpg`; await draw(true); await T(450); await page.screenshot({ path: f, type: 'jpeg', quality: 78 }); await draw(false); return f; };

await page.goto(BASE + '/');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 400000 });
// bỏ qua intro / hướng dẫn / thoại như người chơi
for (let k = 0; k < 40; k++) {
  const busy = await ev(() => { const v = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (v(g)) { g.click(); return 1; }
    for (const s of ['#intro .sk', '#stSay button.nx', '[data-s]']) { const e = document.querySelector(s); if (v(e)) { e.click(); return 1; } }
    const b = [...document.querySelectorAll('button')].find(e => v(e) && /^(Bỏ qua|Tiếp|Đã hiểu|OK|Bắt đầu)/.test(e.textContent.trim())); if (b) { b.click(); return 1; }
    return document.body.classList.contains('st-cut') || __island.player.frozen ? 1 : 0; });
  if (!busy) break; await T(600);
}
await ev(() => { try { localStorage.setItem('island.tut', '1'); } catch (e) {} const t = __island.toast; window.__toasts = []; __island.toast = (m, ...a) => { __toasts.push(String(m).replace(/<[^>]+>/g, '')); return t(m, ...a); };
  if (__island.tutorial && __island.tutorial.done) try { __island.tutorial.done(); } catch (e) {} });
// lái bằng hướng thế giới (ux,uz) → đổi sang input theo camera mỗi khung (giống joystick) · ghi mẫu mỗi khung
await ev(() => {
  const c = __island, p = c.player; window.__drive = { dir: null, run: false, log: [] };
  const loop = () => { const D = __drive, y = p.cam.yaw;
    if (D.dir) { const [ux, uz] = D.dir, ix = ux * Math.cos(y) - uz * Math.sin(y), iz = -(ux * -Math.sin(y) + uz * -Math.cos(y)); p.input.x = ix; p.input.z = iz; p.input.run = D.run; }
    else if (D.was) { p.input.x = p.input.z = 0; p.input.run = false; }
    D.was = !!D.dir; const V = c.vehicles, B = V.current, S = V.bikeState || {};
    if (B && B.type === 'bike') D.log.push({ t: performance.now(), x: p.pos.x, y: p.pos.y, z: p.pos.z, rot: p.rot, sp: p.speed, w: B.wheels[0].m.rotation.x, r: B.wheels[0].r, cr: B.crank.rotation.x, ...S });
    if (D.log.length > 4000) D.log.splice(0, 1000);
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});

await draw(false);
const L = await ev(async () => { const l = await import('/js/island/layout.js'); return { spawn: l.SPAWN, W: __island.CFG ? __island.CFG.island.waterLevel : 0 }; });
// tìm chỗ thử trên bản đồ (trong trang): mặt bằng trống, dốc, cầu, cây, tường, mép nước
const SPOTS = await ev(W0 => {
  const c = __island, W = W0 ?? 0, gy = (x, z, y = 400) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, y) : -99);
  const planes = (c.aircraft && c.aircraft.planes ? c.aircraft.planes : []).filter(p => p.parked).map(p => ({ x: p.group.position.x, z: p.group.position.z, r: 8.5 }));
  const B = c.boxes || [], inBox = (x, z, m = 1.2) => B.some(b => b && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && b.top > gy(x, z) + 0.45);
  const colHit = (x, z, pad = 1.0) => c.colliders.some(q => Math.hypot(q.x - x, q.z - z) < q.r + pad) || planes.some(q => Math.hypot(q.x - x, q.z - z) < q.r + pad);
  const gridHit = (x, z, h) => c.collide && (c.collide.blocked(x, z, h - 0.15, h - 0.15) || c.collide.blocked(x, z, h + 0.1) || c.collide.blocked(x, z, h + 0.8) || c.collide.blocked(x, z, h + 1.5));
  const free = (x, z) => { const h = gy(x, z); return h > W + 0.4 && !inBox(x, z) && !colHit(x, z, 1.0) && ![[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => gridHit(x + a, z + b, h)); };
  const lane = (x, z, ux, uz, len, ok = free) => { for (let s = 0; s <= len; s += 1) if (!ok(x + ux * s, z + uz * s)) return false;   // làn rộng 1,6 m, dò mỗi 0,5 m ở nhiều độ cao
    for (let s = 0; s <= len; s += 0.5) for (const o of [-0.8, -0.4, 0, 0.4, 0.8]) { const qx = x + ux * s - uz * o, qz = z + uz * s + ux * o, h = gy(qx, qz); if (h < W - 0.25 || inBox(qx, qz, 0.6) || colHit(qx, qz, 0.8) || gridHit(qx, qz, h)) return false;
      if (s % 1 === 0 && o === 0 && c.grid && c.grid.near(qx, qz).cols.some(q => Math.hypot(q.x - qx, q.z - qz) < q.r + 1.3)) return false; } return true; };
  // collide.js chỉ dựng chunk trong 40 m quanh người chơi → trước khi chốt điểm xa, làm nóng tạm để chắc chắn không vướng ghế/cây/máy bay
  const P0 = c.player.pos.clone();
  const warmLane = (x, z, ux, uz, len) => {
    if (c.collide && c.collide.warm) {
      for (let d = 0; d <= len; d += 35) { const wx = x + ux * d, wz = z + uz * d; c.player.pos.set(wx, gy(wx, wz), wz); c.collide.warm(220); }
    }
    return lane(x, z, ux, uz, len);
  };
  const out = {}, A = [];
  for (let k = 0; k < 16; k++) A.push(k * Math.PI / 8);
  // mặt bằng ≥ 70 m: tránh khu trường/quảng trường chật hẹp, xác minh lại bằng warmLane
  for (let r = 45; r < 700 && !out.flat; r += 6) for (let k = 0; k < 36 && !out.flat; k++) { const x = P0.x + Math.cos(k * 0.1745) * r, z = P0.z + Math.sin(k * 0.1745) * r;
    for (const a of A) { const ux = Math.sin(a), uz = Math.cos(a); if (lane(x, z, ux, uz, 70) && Math.abs(gy(x + ux * 35, z + uz * 35) - gy(x, z)) < 0.8 && Math.abs(gy(x + ux * 70, z + uz * 70) - gy(x, z)) < 1.2 && warmLane(x, z, ux, uz, 70)) { out.flat = { x, z, a }; break; } } }
  // bãi trống (chụp cận cảnh, cua, lên/xuống): mặt bằng, không vật cản trong bán kính 7 m quanh điểm đầu + làn 25 m
  const clear = (x, z, R) => { for (let r = 1; r <= R; r += 1.5) for (let k = 0; k < 12; k++) if (!free(x + Math.cos(k * 0.5236) * r, z + Math.sin(k * 0.5236) * r)) return false; return Math.abs(gy(x + R, z) - gy(x - R, z)) < 0.4 && Math.abs(gy(x, z + R) - gy(x, z - R)) < 0.4; };
  for (let r = 20; r < 500 && !out.open; r += 6) for (let k = 0; k < 40 && !out.open; k++) { const x = P0.x + Math.cos(k * 0.157) * r, z = P0.z + Math.sin(k * 0.157) * r;
    if (!clear(x, z, 7)) continue; for (const a of A) { const ux = Math.sin(a), uz = Math.cos(a); if (lane(x, z, ux, uz, 25) && Math.abs(gy(x + ux * 25, z + uz * 25) - gy(x, z)) < 0.8 && warmLane(x, z, ux, uz, 25) && clear(x, z, 7)) { out.open = { x, z, a }; break; } } }
  out.open ??= out.flat;
  // dốc địa hình: lên ≥ 3 m trong 30 m (độ dốc 10–35 %), mặt đất là địa hình (không phải sàn)
  for (let r = 10; r < 600 && !out.slope; r += 6) for (let k = 0; k < 36 && !out.slope; k++) { const x = Math.cos(k * 0.1745) * r, z = Math.sin(k * 0.1745) * r;
    for (const a of A) { const ux = Math.sin(a), uz = Math.cos(a); const h0 = gy(x, z), h1 = gy(x + ux * 30, z + uz * 30), g = (h1 - h0) / 30; let mono = true;
      for (let s = 3; s <= 30; s += 3) { const gs = (gy(x + ux * s, z + uz * s) - gy(x + ux * (s - 3), z + uz * (s - 3))) / 3; if (gs < 0.06 || gs > 0.5) mono = false; }
      if (g > 0.1 && g < 0.35 && mono && lane(x - ux * 8, z - uz * 8, ux, uz, 40) && warmLane(x - ux * 8, z - uz * 8, ux, uz, 40)) { out.slope = { x: x - ux * 8, z: z - uz * 8, a, g: +g.toFixed(3), top: [x + ux * 30, z + uz * 30] }; break; } } }
  // cầu: sàn cầu (ctx.decks) cao hơn mặt đất/nước bên dưới — chọn nhịp dài nhất, chạy dọc trục dài từ đầu cầu
  for (const d of c.decks || []) { const lx = d.x1 - d.x0, lz = d.z1 - d.z0, len = Math.max(lx, lz), cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    if (len < 6 || Math.min(lx, lz) < 1.2 || d.y - c.terrain.heightAt(cx, cz) < 0.4 || (out.bridge && out.bridge.len >= len)) continue;
    const a = lx > lz ? Math.PI / 2 : 0; out.bridge = { x: lx > lz ? d.x0 - 1.5 : cx, z: lx > lz ? cz : d.z0 - 1.5, a, len: +len.toFixed(1), y: d.y, under: +c.terrain.heightAt(cx, cz).toFixed(2) }; }
  out.decks = (c.decks || []).length;
  // cây: vật cản tròn (colliders) có làn trống 12 m phía trước
  for (const q of c.colliders) { if (out.tree) break; if (q.r < 0.25 || q.r > 1.2) continue; for (const a of A) { const ux = Math.sin(a), uz = Math.cos(a), x = q.x - ux * (q.r + 12), z = q.z - uz * (q.r + 12);
    if (Math.hypot(q.x - P0.x, q.z - P0.z) < 400 && lane(x, z, ux, uz, 10) && warmLane(x, z, ux, uz, 10)) { out.tree = { x, z, a, tx: q.x, tz: q.z, r: q.r }; break; } } }
  // tường: hộp nhà cao ≥ 2 m, làn trống 12 m vuông góc mặt tường (tránh máy bay/xe/chóp trước Hangar)
  for (const b of B) { if (out.wall || !b || b.top - gy((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 0) < 2 || b.x1 - b.x0 < 3) continue; const mx = (b.x0 + b.x1) / 2;
    for (const [z, uz] of [[b.z0 - 12.5, 1], [b.z1 + 12.5, -1]]) if (lane(mx, z, 0, uz, 11) && warmLane(mx, z, 0, uz, 11)) { out.wall = { x: mx, z, a: Math.atan2(0, uz), face: uz > 0 ? b.z0 : b.z1 }; break; } }
  // mép nước: đất bằng 10 m rồi tới nước sâu
  for (let r = 20; r < 500 && !out.water; r += 5) for (let k = 0; k < 48 && !out.water; k++) { const x = Math.cos(k * 0.131) * r, z = Math.sin(k * 0.131) * r;
    for (const a of A) { const ux = Math.sin(a), uz = Math.cos(a); if (lane(x, z, ux, uz, 9) && gy(x + ux * 16, z + uz * 16) < W - 1 && gy(x + ux * 13, z + uz * 13) < W - 0.5 && warmLane(x, z, ux, uz, 9)) { out.water = { x, z, a }; break; } } }
  c.player.pos.copy(P0);
  if (c.collide && c.collide.warm) c.collide.warm(150);
  return out;
}, L.W);
console.log('Chỗ thử:', JSON.stringify(SPOTS));

async function unfreeze(tag) {   // bảng/thoại tự bật (cốt truyện, câu hỏi…) → bấm qua như người chơi; ghi lại lý do
  for (let k = 0; k < 20; k++) {
    const why = await ev(() => { const p = __island.player, cl = document.body.classList; if (!p.frozen && !__island.freeCam && !cl.contains('rs-modal') && !cl.contains('st-cut')) return null; const v = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
      for (const s of ['[data-s]', '#stSay button.nx', '#intro .sk']) { const e = document.querySelector(s); if (v(e)) { e.click(); return s; } }
      const b = [...document.querySelectorAll('button')].find(e => v(e) && /^(Bỏ qua|Tiếp|Đã hiểu|OK|Đóng|✕|×)/.test(e.textContent.trim())); if (b) { const t = b.textContent.trim().slice(0, 20); b.click(); return t; }
      return 'frozen ' + document.body.className; });
    if (!why) return; if (k === 0) console.log(`  [${tag}] gỡ khoá: ${why}`); await T(500);
  }
}
// đặt người lên xe tại (x,z) quay hướng a, camera sau lưng
async function start(s, { side = false, style = 0 } = {}) {
  await ev(([x, z, a, st]) => { const c = __island, p = c.player, V = c.vehicles; __drive.dir = null; if (V.current) V.forceOff(); p.vehicle = null; p.teleport(x, z); p.setRot(a); p.cam.yaw = a + Math.PI; p.snapCamera && p.snapCamera();
    if (c.eco && !c.eco.owns('bike-' + st)) try { c.eco.grant ? c.eco.grant('bike-' + st) : 0; } catch (e) {} }, [s.x, s.z, s.a, style]);
  await T(900); await unfreeze('tp');
  await ev(st => __island.vehicles.toggleBike(), style); await T(1100);
  await ev(([a, side]) => { const p = __island.player; p.setRot(a); p.cam.yaw = a + Math.PI + (side ? Math.PI / 2 : 0); p.cam.drag = performance.now() + 1e6; }, [s.a, side]);
  await unfreeze('start'); if (!(await ev(() => __island.vehicles.riding === 'bike'))) throw new Error('không lên được xe');
}
const drive = async (a, run = false) => { if (a != null) await unfreeze('drive'); return ev(([a, run]) => { __drive.dir = a == null ? null : [Math.sin(a), Math.cos(a)]; __drive.run = run; }, [a, run]); };
const mark = () => ev(() => __drive.log.length);
const since = i => ev(i => __drive.log.slice(i), i);
const st = () => ev(() => { const p = __island.player; return { x: p.pos.x, y: p.pos.y, z: p.pos.z, sp: p.speed, veh: __island.vehicles.riding, ...(__island.vehicles.bikeState || {}) }; });
const f2 = v => +(+v).toFixed(2);
// ảnh cận cảnh: dừng mô phỏng người chơi (freeCam), đặt camera cạnh xe nhìn vào hông nhân vật (góc yo so với đầu xe, cách d m)
async function closeup(name, yo, d = 2.6, h = 0.9) {
  await ev(([yo, d, h]) => { const c = __island, p = c.player, a = p.rot + yo; c.freeCam = true; const t = p.pos.clone(); t.y += h;
    c.camera.position.set(t.x + Math.sin(a) * d, t.y + 0.35, t.z + Math.cos(a) * d); c.camera.lookAt(t); c.camera.updateMatrixWorld(); }, [yo, d, h]);
  const f = await shot(name); await ev(() => { __island.freeCam = false; }); return f;
}
const rows = [];
async function run(id, name, fn) {
  if (ONLY && !ONLY.includes(id)) return; step = id; const e0 = errs.length, row = { id, name, ok: true, note: '' };
  try { const r = await fn(row); if (r === false) row.ok = false; } catch (e) { row.ok = false; row.note += ' LỖI: ' + e.message; await shot('FAIL-' + id).catch(() => {}); }
  await drive(null); await ev(() => { __island.vehicles.held.brake = false; });
  if (errs.length > e0) { row.ok = false; row.note += ' console: ' + errs.slice(e0).join(' | '); }
  rows.push(row); console.log(row.ok ? 'PASS' : 'FAIL', id, row.note);
}
// bánh lăn khớp quãng đường (Δgóc·r ≈ quãng đường) · nhịp đạp
function rolling(lg) { if (lg.length < 3) return { dist: 0, roll: 0 }; let d = 0, w = 0; for (let i = 1; i < lg.length; i++) { const a = lg[i - 1], b = lg[i]; d += (b.x - a.x) * Math.sin(b.rot) + (b.z - a.z) * Math.cos(b.rot); w += (b.w - a.w) * b.r; } return { dist: f2(d), roll: f2(w) }; }
const maxOf = (lg, k) => lg.reduce((m, s) => Math.max(m, Math.abs(s[k] || 0)), 0);

await run('flat', 'Đường bằng: tăng tốc, bánh lăn đúng quãng đường, đạp theo tốc độ', async row => {
  const s = SPOTS.flat; if (!s) throw new Error('không tìm thấy mặt bằng');
  await start(s); await shot('mount-0'); const i0 = await mark(); await drive(s.a); await T(500); await shot('flat-start'); await T(1500);
  const lg = await since(i0), R = rolling(lg), v = lg.slice(-5).reduce((m, q) => m + q.sp, 0) / 5, cad = lg.slice(-5).reduce((m, q) => m + q.cad, 0) / 5;
  await closeup('flat-side', -Math.PI / 2, 3);
  row.note = `v=${f2(v)} m/s · quãng ${R.dist} m · bánh lăn ${R.roll} m · nhịp đạp ${f2(cad)} vòng/s`;
  if (v < 3 || Math.abs(R.roll - R.dist) > Math.max(0.3, R.dist * 0.05) || cad < 0.3) return false;
});
await run('coast-brake', 'Quán tính & phanh: thả ga xe lăn tiếp, bấm phanh dừng nhanh, dừng thì chống chân', async row => {
  const s = SPOTS.flat; await start(s); await drive(s.a, true); await T(1600); await drive(null);
  const a0 = await st(); await T(500); const a1 = await st(); const coastD = Math.hypot(a1.x - a0.x, a1.z - a0.z);
  await drive(s.a, true); await T(900); await drive(null); const b0 = await st();
  if (TOUCH) { const r = await ev(() => { const e = document.getElementById('bBrake'); if (!e || e.hidden) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); if (!r) throw new Error('không thấy nút 🛑 Phanh'); await touch('touchStart', [{ x: r[0], y: r[1], id: 7 }]); }
  else await page.keyboard.down('Space');
  const tb = Date.now(), ib = await mark(); let b1; for (let k = 0; k < 40; k++) { await T(100); b1 = await st(); if (b1.sp < 0.2) break; }
  const blg = await since(ib), tStopSim = blg.length > 1 ? (blg.find(q => q.sp < 0.2) || blg.at(-1)).t - blg[0].t : 0; console.log('  phanh:', blg.filter((q, i) => i % 3 == 0).map(q => f2(q.sp) + (q.brake ? 'B' : '')).join(' '));
  const tStop = (Date.now() - tb) / 1000; await shot('brake');
  if (TOUCH) await touch('touchEnd', []); else await page.keyboard.up('Space');
  await T(1500); const d = await st(); await closeup('stop-foot-down', -Math.PI / 2 + 0.3, 2.8);
  const brakeD = Math.hypot(b1.x - b0.x, b1.z - b0.z);
  row.note = `thả ga ${f2(a0.sp)}→${f2(a1.sp)} m/s, lăn ${f2(coastD)} m/0,8 s · phanh từ ${f2(b0.sp)} m/s: dừng sau ${f2(brakeD)} m / ${f2(tStop)} s · chống chân ${f2(d.downW)}`;
  if (a0.sp < 3 || a1.sp < a0.sp * 0.7 || b0.sp < 2 || brakeD > 6 || d.downW < 0.6) return false;
});
await run('slope', 'Dốc: lên chậm + đứng đạp, xuống nhanh (thả ga vẫn lăn), 2 bánh bám mặt dốc', async row => {
  const s = SPOTS.slope; if (!s) throw new Error('không tìm thấy dốc');
  const along = q => (q.x - s.x) * Math.sin(s.a) + (q.z - s.z) * Math.cos(s.a);
  await start(s); await drive(s.a); let i0 = await mark(), lg = [];
  for (let k = 0; k < 60; k++) { await T(400); lg = await since(i0); if (lg.length && along(lg.at(-1)) > 22) break; }
  const fl = lg.filter(q => along(q) > 2 && along(q) < 7.5), flatV = fl.length ? Math.max(...fl.map(q => q.sp)) : 0;
  const up = lg.filter(q => q.grade > 0.08 && along(q) > 13 && along(q) < 22), vUp = up.length ? up.reduce((m, q) => m + q.sp, 0) / up.length : 0, standMax = maxOf(lg, 'stand'), gMax = maxOf(lg, 'grade');
  await closeup('slope-up-stand', -Math.PI / 2, 3.2);
  // xe chúc/ngóc khớp mặt dốc: |pitch + atan(grade)| nhỏ
  const pe = up.length ? up.reduce((m, q) => m + Math.abs(q.pitch + Math.atan(q.grade)), 0) / up.length : 9;
  await drive(null); await ev(() => { __island.vehicles.held.brake = true; }); await T(1500); await ev(() => { __island.vehicles.held.brake = false; });
  // quay đầu xuống dốc: đạp 1 nhịp rồi thả ga, để trọng lực kéo
  await ev(([a]) => { const p = __island.player; p.setRot(a + Math.PI); p.cam.yaw = a; p.cam.dist = 6; }, [s.a]); await T(300);
  i0 = await mark(); await drive(s.a + Math.PI); await T(600); await drive(null);
  for (let k = 0; k < 50; k++) { await T(400); lg = await since(i0); if (lg.length && along(lg.at(-1)) < 4) break; }
  const dn = lg.filter(q => q.grade < -0.08), vDn = dn.length ? Math.max(...dn.map(q => q.sp)) : 0;
  await shot('slope-down');
  row.note = `dốc ${s.g} · bằng ${f2(flatV)} m/s · lên ${f2(vUp)} m/s (đứng đạp ${f2(standMax)}) · xuống thả ga tới ${f2(vDn)} m/s · lệch chúc xe/dốc ${f2(pe)} rad · dốc đo ${f2(gMax)}`;
  if (!(vUp < flatV * 0.85) || standMax < 0.5 || !(vDn > vUp) || pe > 0.08) return false;
});
await run('bridge', 'Cầu: chạy qua cầu không rơi xuống nước', async row => {
  const s = SPOTS.bridge; if (!s) { row.note = 'không có cầu trên bản đồ — bỏ qua'; return; }
  await start(s); const i0 = await mark(); await drive(s.a); await T(Math.min(6000, 600 + s.len / 5 * 1000)); await shot('bridge');
  const lg = await since(i0), W = L.W, on = lg.filter(q => Math.abs(q.y - s.y) < 0.35), wet = lg.filter(q => q.y < Math.max(W, s.under) + 0.1).length, d = Math.hypot(lg.at(-1).x - lg[0].x, lg.at(-1).z - lg[0].z);
  row.note = `cầu ${s.len} m (mặt cầu y=${f2(s.y)}, bên dưới ${s.under}) · đi ${f2(d)} m · khung trên mặt cầu ${on.length}/${lg.length} · rơi xuống dưới: ${wet}`; if (wet || d < Math.min(6, s.len * 0.6) || on.length < 3) return false;
});
await run('curve', 'Đường cong: ghi đông bẻ theo lái, xe nghiêng vào cua theo tốc độ', async row => {
  const s = SPOTS.open; await start(s); await drive(s.a, true); await T(1500);
  const i0 = await mark(); for (let k = 0; k < 14; k++) { await drive(s.a + 0.35 * (k + 1)); await T(150); }
  const lg = await since(i0); await shot('curve');
  const lm = maxOf(lg, 'lean'), sm = maxOf(lg, 'steer'), sgn = lg.filter(q => Math.abs(q.lean) > 0.05).every(q => Math.sign(q.lean) === Math.sign(lg.at(-1).lean || q.lean));
  // lý thuyết: tan θ = v·ω/g
  const mid = lg[Math.floor(lg.length / 2)], prev = lg[Math.floor(lg.length / 2) - 3] || mid, w = (mid.rot - prev.rot) / Math.max(1e-3, (mid.t - prev.t) / 1000), th = Math.atan(mid.sp * Math.abs(w) / 9.8);
  row.note = `nghiêng tối đa ${f2(lm)} rad (lý thuyết ≈ ${f2(th)}) · ghi đông ${f2(sm)} rad · cùng phía: ${sgn}`;
  if (lm < 0.08 || sm < 0.05 || lm > 0.55) return false;
});
for (const [id, k, nm] of [['tree', 'tree', 'Va cây'], ['wall', 'wall', 'Va tường']]) await run(id, nm + ': dừng/nảy nhẹ, không xuyên', async row => {
  const s = SPOTS[k]; if (!s) throw new Error('không tìm thấy chỗ ' + nm);
  await start(s); const i0 = await mark(); await drive(s.a, true); let still = 0; for (let k = 0; k < 40 && still < 3; k++) { await T(400); still = (await st()).sp < 0.6 ? still + 1 : 0; } await shot(id + '-hit');
  const lg = await since(i0), bump = lg.some(q => q.bumpT > 0), p = lg.at(-1);
  const pen = k === 'tree' ? Math.hypot(p.x - s.tx, p.z - s.tz) - s.r : (s.a === 0 ? s.face - p.z : p.z - s.face);
  row.note = `${bump ? 'nảy lùi ✓' : 'không nảy'} · cách vật ${f2(pen)} m · tốc độ cuối ${f2(p.sp)} m/s`;
  if (pen < 0.15 || !bump) return false;
});
await run('water', 'Mép biển: xe dừng ở mép, không chạy xuống nước', async row => {
  const s = SPOTS.water; if (!s) throw new Error('không tìm thấy mép nước');
  await start(s); const i0 = await mark(); await drive(s.a, true); let still = 0; for (let k = 0; k < 40 && still < 4; k++) { await T(400); still = (await st()).sp < 0.5 ? still + 1 : 0; } await shot('water-edge');
  const lg = await since(i0), wet = lg.filter(q => q.y < L.W - 0.25).length, toast = await ev(() => __toasts.slice(-3).join(' | '));
  const dW = await ev(([x, z, a, W]) => { const c = __island, p = c.player; for (let s = 0; s < 6; s += 0.25) { const qx = p.pos.x + Math.sin(p.rot) * s, qz = p.pos.z + Math.cos(p.rot) * s; if (Math.max(c.terrain.heightAt(qx, qz), c.groundExtra ? c.groundExtra(qx, qz, p.pos.y) : -99) < W - 0.29) return s; } return 9; }, [s.x, s.z, s.a, L.W]);
  row.note = `khung dưới nước: ${wet} · y cuối ${f2(lg.at(-1).y)} · cách nước ${f2(dW)} m · ${/nước/.test(toast) ? 'có nhắc 🌊' : 'không nhắc'}`;
  if (wet || dW > 2) return false;
});
await run('mount', 'Lên/xuống xe có hoạt ảnh, chân chống dựng/gập, chuông 🔔', async row => {
  const s = SPOTS.open; await ev(([x, z, a]) => { const c = __island, p = c.player; if (c.vehicles.current) c.vehicles.forceOff(); p.teleport(x, z); p.setRot(a); p.cam.yaw = a + Math.PI; p.cam.dist = 6; }, [s.x, s.z, s.a]); await T(800); await unfreeze('mount');
  await ev(() => __island.vehicles.toggleBike()); await T(120); const m1 = await st(); await closeup('mount-1', -Math.PI / 2, 2.8); await T(150); await closeup('mount-2', -Math.PI / 2, 2.8); await T(700); const m2 = await st();
  const bell = await ev(() => { let n = 0; const f = __island.sfx; __island.sfx = (k, ...a) => { if (k === 'bell') n++; return f(k, ...a); }; return new Promise(r => { if (__island.vehicles.riding) document.getElementById('bBell').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); setTimeout(() => { __island.sfx = f; r(n); }, 300); }); });
  await ev(() => __island.vehicles.toggleBike()); await T(150); const d1 = await ev(() => ({ veh: __island.vehicles.riding, mA: (__island.vehicles.bikeState || {}).mA })); await closeup('dismount-1', -Math.PI / 2, 2.8); await T(900);
  const d2 = await ev(() => { const V = __island.vehicles, b = V.all.filter(v => v.type === 'bike' && v.group.parent === __island.scene).sort((a, b) => a.group.position.distanceTo(__island.player.pos) - b.group.position.distanceTo(__island.player.pos))[0]; return { veh: V.riding, stand: b && b.stand ? +b.stand.rotation.x.toFixed(2) : null, tilt: b ? +b.group.rotation.z.toFixed(2) : null, d: b ? +b.group.position.distanceTo(__island.player.pos).toFixed(2) : null }; });
  await closeup('parked-kickstand', -Math.PI / 2 - 0.5, 3.2, 0.5);
  row.note = `lên: mA ${f2(m1.mA)}→${f2(m2.mA)} · chuông ${bell} lần · xuống: đang ${d1.veh} mA ${f2(d1.mA)} → ${d2.veh || 'đi bộ'} · chân chống ${d2.stand} rad, nghiêng ${d2.tilt}, cách người ${d2.d} m`;
  if (!(m1.mA < 0.9 && m2.mA >= 1 && bell > 0 && d1.veh === 'bike' && !d2.veh && d2.stand === 0)) return false;
});
if (TOUCH) await run('touch', 'Điện thoại: joystick lái + nút Phanh/Chuông hiện, không che nhau', async row => {
  const s = SPOTS.open; await start(s); const [jx, jy] = [VIEW[0] * 0.2, VIEW[1] * 0.78];
  const i0 = await mark(); await touch('touchStart', [{ x: jx, y: jy, id: 1 }]); await touch('touchMove', [{ x: jx, y: jy - 45, id: 1 }]); await T(1300); await shot('touch-ride'); await touch('touchEnd', []); const a = { sp: Math.max(0, ...(await since(i0)).map(q => q.sp)) };
  const ui = await ev(() => { const R = id => { const e = document.getElementById(id); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? [r.x, r.y, r.right, r.bottom] : null; };
    const ids = ['bBrake', 'bBell', 'bRun', 'bBike', 'bAct'], r = Object.fromEntries(ids.map(i => [i, R(i)])), over = [];
    for (const i of ids) for (const j of ids) if (i < j && r[i] && r[j] && r[i][0] < r[j][2] - 2 && r[j][0] < r[i][2] - 2 && r[i][1] < r[j][3] - 2 && r[j][1] < r[i][3] - 2) over.push(i + '×' + j);
    const off = ids.filter(i => r[i] && (r[i][0] < 0 || r[i][1] < 0 || r[i][2] > innerWidth || r[i][3] > innerHeight)); return { r, over, off }; });
  row.note = `joystick: tối đa ${f2(a.sp)} m/s · Phanh ${ui.r.bBrake ? '✓' : '✗'} · Chuông ${ui.r.bBell ? '✓' : '✗'} · chồng: ${ui.over.join(',') || 'không'} · tràn: ${ui.off.join(',') || 'không'}`;
  if (a.sp < 2 || !ui.r.bBrake || ui.over.length || ui.off.length) return false;
});
// khung hình VRM (anime) cận cảnh: ngồi yên, tay ghi đông, chân bàn đạp
await run('pose', 'Tư thế cận cảnh: tay nắm ghi đông, chân trên bàn đạp, mông trên yên', async row => {
  const s = SPOTS.open; await start(s); await drive(s.a); await T(1800);
  const g = await ev(() => { const c = __island, p = c.player, h = p.hero, B = c.vehicles.current, R = B.ride, V3 = p.pos.clone().constructor;
    const bone = n => h.isVrm ? h.vrm.humanoid.getRawBoneNode(n) : h.model.getObjectByName({ leftHand: 'wristl', rightHand: 'wristr', leftFoot: 'footl', rightFoot: 'footr', hips: 'hips' }[n]);
    const wp = o => o ? o.getWorldPosition(new V3()) : null, d = (a, b) => a && b ? +a.distanceTo(b).toFixed(3) : null;
    const gr = R.hands.map(v => R.hand.localToWorld(v.clone())), pd = R.feet.map(v => R.foot.localToWorld(v.clone()));
    const lh = wp(bone('leftHand')), rh = wp(bone('rightHand')), lf = wp(bone('leftFoot')), rf = wp(bone('rightFoot'));
    const hand = Math.max(Math.min(d(lh, gr[0]), d(lh, gr[1])), Math.min(d(rh, gr[0]), d(rh, gr[1]))), foot = Math.max(Math.min(d(lf, pd[0]), d(lf, pd[1])), Math.min(d(rf, pd[0]), d(rf, pd[1])));
    return { vrm: !!h.isVrm, hand, foot }; });
  for (const [n, yo, d] of [['pose-side', -Math.PI / 2, 2.4], ['pose-side-r', Math.PI / 2, 2.4], ['pose-front', 0.5, 2.8], ['pose-back', Math.PI - 0.4, 3]]) await closeup(n, yo, d);
  row.note = `${g.vrm ? 'VRM' : 'KayKit'} · tay–ghi đông ${g.hand} m · chân–bàn đạp ${g.foot} m`;
  if (g.hand > 0.13 || g.foot > 0.15) return false;   // cổ tay → điểm nắm (VRM tay ngắn, lòng bàn tay ~0,08 m)
});
console.table(rows.map(r => ({ ca: r.id, kq: r.ok ? 'PASS' : 'FAIL', ghi_chú: r.note.slice(0, 150) })));
fs.writeFileSync(`${OUT}/${SIZE}-bike.json`, JSON.stringify({ size: SIZE, spots: SPOTS, rows, errs }, null, 1));
console.log(errs.length ? 'Lỗi console:\n' + errs.join('\n') : 'Không lỗi console');
await browser.close();
