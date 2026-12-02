// tools/move-test.mjs — Đo ĐỘ MƯỢT DI CHUYỂN (player.js, characters.js, cam-occlude.js): 6 kịch bản điều khiển bằng "joystick ảo"
// (ghi player.input như ngón tay) + 1 kịch bản chạm thật (CDP): đi→chạy→dừng, quay đầu 180°, chạy dốc, bậc đá hải đăng,
// trượt dọc tường, đa chạm/nhả ngón. Mỗi khung ghi dt, vị trí, camera, tốc độ, trọng số animation → tính chỉ số mượt.
// Chạy: node server/index.js &  rồi  node tools/move-test.mjs <thư-mục-ảnh> [--desk] [--label=truoc|sau] [--cpu=4] [--only=walk,slope,stairs,wall,touch] [--url=http://localhost:3001]
// In JSON + ghi <thư-mục>/<label>.json; ảnh <thư-mục>/<label>-<ca>.png (ảnh dải 5 khung cho đi→chạy).
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/shots/move', DESK = process.argv.includes('--desk');
const LABEL = arg('label', 'sau'), CPU = +arg('cpu', 0), ONLY = arg('only', ''), want = k => !ONLY || ONLY.split(',').includes(k);
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(DESK ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto(arg('url', 'http://localhost:3000') + '/ocean.html');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 300000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => setInterval(() => { if (document.getElementById('stSay') && document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(9000);
await page.waitForFunction(() => !document.body.classList.contains('st-cut') && !__island.freeCam, null, { timeout: 20000 }).catch(() => {});
await page.waitForFunction(() => !__island.player.frozen && !__island.loading.veil, null, { timeout: 300000 }).catch(() => {});
await page.evaluate(() => Object.defineProperty(__island.sky.state, 'hour', { get: () => 10, set() {}, configurable: true }));
// chờ nhân vật VRM (nếu có) nạp xong để đo đúng nhân vật người chơi thật
await page.waitForFunction(() => __island.player.hero && (__island.player.hero.isVrm || performance.now() > 60000), null, { timeout: 90000 }).catch(() => {});
const B = (fn, a) => page.evaluate(fn, a), T = ms => page.waitForTimeout(ms);
const cdp = await page.context().newCDPSession(page);
if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });

// ---------- trong trang: ghi khung hình + lái bằng joystick ảo ----------
await B(() => {
  const c = __island, P = c.player;
  const sup = (x, z, y) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, y) : -99);
  const M = window.__mv = { rec: null, drive: null };
  let lt = performance.now();
  const tick = () => {
    const now = performance.now(), dt = (now - lt) / 1000; lt = now;
    const D = M.drive; if (D) {   // joystick ảo: hướng thế giới (mx,mz) → toạ độ joystick theo yaw camera
      let mx = D.dir[0], mz = D.dir[1];
      if (D.to) { const dx = D.to[0] - P.pos.x, dz = D.to[1] - P.pos.z, d = Math.hypot(dx, dz); if (d < (D.near || 0.6)) { D.done = true; mx = mz = 0; } else { mx = dx / d; mz = dz / d; } }
      const y = P.cam.yaw, m = D.done ? 0 : D.mag; P.input.x = (Math.cos(y) * mx - Math.sin(y) * mz) * m; P.input.z = (Math.sin(y) * mx + Math.cos(y) * mz) * m;
    }
    const R = M.rec; if (R) {
      const C = c.camera, h = P.hero, A = h && h.anim; let wsum = 0, nact = 0;
      if (A && A.mixer) for (const a of A.mixer._actions.slice(0, A.mixer._nActiveActions)) { wsum += a.getEffectiveWeight(); nact++; }
      const cur = A && A.current ? A.current.getClip().name : '';
      R.f.push([dt, P.pos.x, P.pos.y, P.pos.z, C.position.x, C.position.y, C.position.z, P.speed, P.rot, P.grounded ? 1 : 0, P.root.position.y - P.pos.y, wsum, nact, cur, sup(P.pos.x, P.pos.z, P.pos.y)]);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
const drive = (o) => B(o => { __mv.drive = o; if (!o) { __island.player.input.x = __island.player.input.z = 0; } }, o);
const recStart = () => B(() => { __mv.rec = { f: [] }; });
const recStop = () => B(() => { const r = __mv.rec; __mv.rec = null; return r.f; });
const put = (x, z, yaw) => B(([x, z, yaw]) => { const P = __island.player; P.teleport(x, z); P.vel.set(0, 0, 0); if (yaw != null) P.cam.yaw = yaw; P.snapCamera(); }, [x, z, yaw]);

// chỉ số từ chuỗi khung
function stats(f, extra = {}) {
  const dts = f.map(r => r[0]).slice(2), n = dts.length, sorted = [...dts].sort((a, b) => a - b);
  // camera: gia tốc (sai phân bậc 2 / dt²) theo trục đứng và ngang — lớn = giật
  const acc = (k) => { const a = []; for (let i = 2; i < f.length; i++) { const d = (f[i][0] + f[i - 1][0]) / 2; if (d <= 0) continue; a.push(((f[i][k] - f[i - 1][k]) / f[i][0] - (f[i - 1][k] - f[i - 2][k]) / f[i - 1][0]) / d); } return a; };
  const rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / Math.max(1, a.length)), p95 = a => { const s = a.map(Math.abs).sort((x, y) => x - y); return s[Math.floor(s.length * 0.95)] || 0; };
  const ay = acc(5), ax = acc(4), az = acc(6), ah = ax.map((v, i) => Math.hypot(v, az[i]));
  const rotV = []; for (let i = 1; i < f.length; i++) { let d = f[i][8] - f[i - 1][8]; d = Math.atan2(Math.sin(d), Math.cos(d)); if (f[i][0] > 0) rotV.push(Math.abs(d / f[i][0])); }
  const spd = f.map(r => r[7]), wmin = Math.min(...f.filter(r => r[12] > 0).map(r => r[11])), sw = new Set();
  let switches = 0; for (let i = 1; i < f.length; i++) if (f[i][13] !== f[i - 1][13]) { switches++; sw.add(f[i - 1][13] + '→' + f[i][13]); }
  const float = Math.max(0, ...f.filter(r => r[9]).map(r => r[10])), sink = Math.min(0, ...f.filter(r => r[9]).map(r => r[2] + r[10] - r[14]));
  return { frames: n, dtMax: +(sorted[n - 1] * 1000).toFixed(0), dtP95: +(sorted[Math.floor(n * 0.95)] * 1000).toFixed(0), hitch50: dts.filter(d => d > 0.05).length,
    camAccY_rms: +rms(ay).toFixed(2), camAccY_p95: +p95(ay).toFixed(2), camAccH_rms: +rms(ah).toFixed(2), camAccH_p95: +p95(ah).toFixed(2),
    rotVmax: +Math.max(0, ...rotV).toFixed(2), speedMax: +Math.max(...spd).toFixed(2), speedEnd: +spd[spd.length - 1].toFixed(2),
    animWeightMin: +wmin.toFixed(3), animSwitches: switches, animPairs: [...sw].slice(0, 6), visFloatMax: +float.toFixed(3), visSinkMin: +sink.toFixed(3), ...extra };
}
const res = { label: LABEL, mobile: !DESK, cpu: CPU || 1, cases: {} };
const shot = async name => { await page.screenshot({ path: `${OUT}/${LABEL}-${name}.jpg`, type: 'jpeg', quality: 70 }); };

// tìm đường thẳng trống ≥ L m (không vật cản, không nước, dốc < 30°) quanh điểm gốc; prefer: 'flat' | 'slope'
const findPath = (o) => B(({ L, prefer, R }) => {
  const c = __island, P = c.player, W = (c.CFG ? c.CFG.island.waterLevel : 0), sup = (x, z, y) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, y) : -99);
  let best = null;
  for (let k = 0; k < 400; k++) {
    const ox = P.pos.x + (Math.random() - 0.5) * 2 * R, oz = P.pos.z + (Math.random() - 0.5) * 2 * R, a = Math.random() * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
    let y = sup(ox, oz, 99), ok = y > W + 0.5, rise = 0, maxS = 0, x = ox, z = oz;
    for (let s = 1; ok && s <= L; s++) {
      const nx = ox + dx * s, nz = oz + dz * s, ny = sup(nx, nz, y + 1.1); if (ny < W + 0.5 || Math.abs(ny - y) > 0.55) { ok = false; break; }
      if (c.collide) { const r = c.collide.resolve(x, z, nx, nz, y, 0.6, sup); if (r.hit) { ok = false; break; } }
      if (c.grid) { const N = c.grid.near(nx, nz); for (const q of N.cols) if (Math.hypot(nx - q.x, nz - q.z) < q.r + 0.8) ok = false; for (const b of N.boxes) if (nx > b.x0 - 0.8 && nx < b.x1 + 0.8 && nz > b.z0 - 0.8 && nz < b.z1 + 0.8 && b.top > ny + 0.3) ok = false; }
      rise += Math.abs(ny - y); maxS = Math.max(maxS, Math.abs(ny - y)); y = ny; x = nx; z = nz;
    }
    if (!ok) continue;
    const score = prefer === 'slope' ? rise : -rise;
    if (!best || score > best.score) best = { score, o: [ox, oz], dir: [dx, dz], rise: +rise.toFixed(1), maxStep: +maxS.toFixed(2) };
  }
  return best;
}, o);

// ---- 1. Đi → chạy → dừng (đường bằng) ----
let pth = await findPath({ L: 60, prefer: 'flat', R: 120 });
if (pth && want('walk')) {
  await put(pth.o[0], pth.o[1], Math.atan2(-pth.dir[0], -pth.dir[1])); await T(1200);
  await recStart();
  await drive({ dir: pth.dir, mag: 0.85 }); await T(2200);   // đi
  await drive({ dir: pth.dir, mag: 1 }); await T(2200);      // chạy
  await drive({ dir: pth.dir, mag: 0 }); await T(1500);      // dừng
  const f = await recStop(); await drive(null);
  // thời gian đạt 90 % tốc độ đi, thời gian dừng hẳn
  const t90 = (() => { let t = 0; for (const r of f) { t += r[0]; if (r[7] > 0.9 * 0.85 * 5.5) return +t.toFixed(2); } return null; })();
  res.cases.walkRunStop = stats(f, { t90walk: t90, path: pth.rise });
  await shot('di-chay-dung');
  // ảnh dải: đi → chạy (5 khung)
  await put(pth.o[0], pth.o[1], Math.atan2(-pth.dir[0], -pth.dir[1])); await T(800);
  await drive({ dir: pth.dir, mag: 0.6 }); await T(900);
  for (let i = 0; i < 5; i++) { await drive({ dir: pth.dir, mag: 0.6 + i * 0.1 }); await T(350); await page.screenshot({ path: `${OUT}/${LABEL}-blend-${i}.png`, clip: DESK ? { x: 440, y: 250, width: 400, height: 400 } : { x: 45, y: 330, width: 300, height: 330 } }); }
  await drive(null);
  // ---- 2. Quay đầu 180° khi chạy ----
  await put(pth.o[0] + pth.dir[0] * 20, pth.o[1] + pth.dir[1] * 20, Math.atan2(-pth.dir[0], -pth.dir[1])); await T(1000);
  await drive({ dir: pth.dir, mag: 1 }); await T(1200); await recStart();
  await drive({ dir: [-pth.dir[0], -pth.dir[1]], mag: 1 }); await T(1500);
  let f2 = await recStop(); await drive(null);
  const turnT = (() => { let t = 0; const r0 = Math.atan2(-pth.dir[0], -pth.dir[1]); for (const r of f2) { t += r[0]; let d = r[8] - r0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 0.2) return +t.toFixed(2); } return null; })();
  res.cases.turn180 = stats(f2, { turnTime: turnT });
}
// ---- 3. Chạy lên/xuống dốc ----
pth = await findPath({ L: 40, prefer: 'slope', R: 220 });
if (pth && want('slope')) {
  await put(pth.o[0], pth.o[1], Math.atan2(-pth.dir[0], -pth.dir[1])); await T(1500);
  await recStart(); await drive({ dir: pth.dir, mag: 1 }); await T(3000);
  await drive({ dir: [-pth.dir[0], -pth.dir[1]], mag: 1 }); await T(3000);
  const f = await recStop(); await drive(null); res.cases.slope = stats(f, { rise: pth.rise, maxStep: pth.maxStep }); await shot('doc');
  if (process.argv.includes('--dump')) { const i = f.findIndex(r => r[10] > 0.05); console.log(JSON.stringify(f.slice(Math.max(0, i - 4), i + 12).map(r => [r[0], r[2], r[7], r[9], r[10], r[14]].map(v => +v.toFixed(3))))); }
}
// ---- 4. Bậc đá + cầu tàu hải đăng (21 bậc) ----
if (want('stairs')) {
const LH = await B(async () => { const pl = await import('/js/island/lighthouse/plan.js'); return { a: pl.toWorld(42, 0), pts: [32, 24, 16, 11].map(e => pl.toWorld(e, 0)), C: pl.C }; });
await put(LH.a[0], LH.a[1]); await T(6000);
await B(pts => { const P = __island.player, dx = pts[0][0] - P.pos.x, dz = pts[0][1] - P.pos.z; P.cam.yaw = Math.atan2(-dx, -dz); P.snapCamera(); }, LH.pts);
await T(800); await recStart();
for (const p of LH.pts) { await drive({ to: p, mag: 0.85, dir: [0, 0], near: 0.8 }); for (let i = 0; i < 40 && !(await B(() => __mv.drive.done)); i++) await T(250); }
let fS = await recStop(); await drive(null);
const yS = await B(() => __island.player.pos.y);
res.cases.stairs = stats(fS, { yEnd: +yS.toFixed(2), rise: +(Math.max(...fS.map(r => r[2])) - Math.min(...fS.map(r => r[2]))).toFixed(2) }); await shot('bac-hai-dang');
if (process.argv.includes('--dump')) console.log(JSON.stringify(fS.filter(r => r[10] > 0.05).slice(0, 30).map(r => r.slice(0, 4).concat([r[9], r[10], r[14]]).map(v => typeof v === 'number' ? +v.toFixed(2) : v))));
}
// ---- 5. Trượt dọc tường (chạy chéo 45° vào tường nhà dài) ----
const wall = await B(() => {
  const c = __island, P = c.player, sup = (x, z, y) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, y) : -99), W = (c.CFG ? c.CFG.island.waterLevel : 0);
  const bs = (c.boxes || []).filter(b => b.x1 - b.x0 > 9 && b.z1 - b.z0 > 3 && b.top - sup((b.x0 + b.x1) / 2, b.z0 - 3, 99) > 2.5);
  for (const b of bs.sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - 0, a.z0) - Math.hypot((b.x0 + b.x1) / 2, b.z0))) {
    const x = (b.x0 + b.x1) / 2 - 3, z = b.z0 - 2.2, y = sup(x, z, 99); if (y < W + 0.5) continue;
    let ok = true; for (let s = 0; s <= 8; s++) { const yy = sup(x + s * 0.8 - 1, z - 0.6, y + 1); if (Math.abs(yy - y) > 0.5) ok = false; }
    if (ok) return { x, z, b };
  } return null;
});
if (wall && want('wall')) {
  await put(wall.x, wall.z, Math.PI); await T(1200);
  await recStart(); await drive({ dir: [Math.SQRT1_2, Math.SQRT1_2], mag: 1 }); await T(2000);
  const f = await recStop(); await drive(null);
  const g = f.slice(Math.floor(f.length / 2)); let dist = 0, t = 0; for (let i = 1; i < g.length; i++) { dist += Math.hypot(g[i][1] - g[i - 1][1], g[i][3] - g[i - 1][3]); t += g[i][0]; }
  res.cases.wallSlide = stats(f, { slideSpeed: +(dist / t).toFixed(2), expect: +(9.5 * Math.SQRT1_2).toFixed(2), zEnd: +(f[f.length - 1][3] - wall.b.z0).toFixed(2) }); await shot('truot-tuong');
}
// ---- 6. Chạm thật (CDP): vùng chết, đa chạm, nhả ngón ----
if (!DESK && want('touch')) {
  const fp = await findPath({ L: 30, prefer: 'flat', R: 60 }); if (fp) { await put(fp.o[0], fp.o[1], Math.atan2(-fp.dir[0], -fp.dir[1])); await T(1000); }
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const S = () => B(() => ({ x: +__island.player.input.x.toFixed(3), z: +__island.player.input.z.toFixed(3), sp: +__island.player.speed.toFixed(2) }));
  const out = {};
  await touch('touchStart', [{ x: 90, y: 650, id: 1 }]); await touch('touchMove', [{ x: 93, y: 646, id: 1 }]); await T(500); out.deadZone = await S();       // rung ngón nhẹ 5 px
  await touch('touchMove', [{ x: 90, y: 625, id: 1 }]); await T(700); out.half = await S();                                                                // nửa vòng → đi chậm
  await touch('touchMove', [{ x: 90, y: 590, id: 1 }]); await T(700); out.full = await S();                                                                // hết cỡ → chạy
  await touch('touchMove', [{ x: 90, y: 590, id: 1 }, { x: 300, y: 500, id: 2 }]);                                                                        // ngón 2 xoay camera
  for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: 90, y: 590, id: 1 }, { x: 300 - i * 15, y: 500, id: 2 }]); await T(30); }
  out.twoFinger = await S();
  await touch('touchMove', [{ x: 90, y: 590, id: 1 }]); await T(200); out.afterLift2 = await S();     // nhả ngón 2: joystick vẫn giữ
  await touch('touchEnd', []); await T(900); out.released = await S();                                                                                     // nhả hết → dừng hẳn
  // ngón kéo xa vượt vòng rồi đổi hướng ngược: joystick nổi đi theo ngón → đổi hướng tức thì
  await touch('touchStart', [{ x: 90, y: 650, id: 3 }]); await touch('touchMove', [{ x: 90, y: 560, id: 3 }]); await T(300);
  await touch('touchMove', [{ x: 90, y: 640, id: 3 }]); await T(300); out.joyTop = await B(() => document.getElementById('joy').style.top); out.reverseAfterOvershoot = await S();
  await touch('touchEnd', []); await T(300);
  res.cases.touch = out;
}
res.errors = errors.slice(0, 8);
fs.writeFileSync(`${OUT}/${LABEL}.json`, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
await browser.close();
