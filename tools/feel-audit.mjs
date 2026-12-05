// tools/feel-audit.mjs — Đo "cảm giác chơi" (skill game-design, references/game-feel.md): trễ phím → chuyển động, gia tốc t80, dừng t90,
// quay 180°, nhảy (lên/xuống, nhảy thấp khi thả sớm), camera (độ lệch theo sau, FOV khi chạy), xe đạp, joystick (vùng chết + đường cong).
// Chạy: PORT=3000 node server/index.js &  rồi  node tools/feel-audit.mjs --out=docs/shots/gd-feel --tag=truoc [--url=http://localhost:3000/ocean.html]
// Không vẽ khi đo (SwiftShader chậm) — đo theo đồng hồ khung (performance.now) nên số không phụ thuộc tốc độ vẽ; mỗi phép đo lặp 3 lần lấy trung vị.
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/gd-feel', TAG = arg('tag') || 'now', URL = arg('url') || 'http://localhost:3000/ocean.html';
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ url: URL });
const ev = (f, a) => page.evaluate(f, a);
await ev(() => { const P = __island.post; P._r ??= P.render; P.render = () => {}; });

// chỗ thử: mặt bằng trống ≥ 21 m quanh điểm xuất phát
const spot = arg('x') ? { x: +arg('x'), z: +arg('z') } : { x: -78.72, z: -20.19 } || await ev(() => {   // chỗ cố định (bãi trống tây đảo) → so trước/sau cùng nơi
  // dò chỗ mới (để lại):
  const c = __island, gy = (x, z) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 400) : -99);
  const ok = (x, z) => gy(x, z) > 0.6 && !(c.collide && (c.collide.blocked(x, z, gy(x, z) + 0.2) || c.collide.blocked(x, z, gy(x, z) + 1.2)));
  const p0 = c.player.pos;
  for (let r = 0; r < 260; r += 8) for (let a = 0; a < 6.28; a += 0.39) {
    const x = p0.x + Math.cos(a) * r, z = p0.z + Math.sin(a) * r; let good = true;
    for (let s = -21; s <= 21 && good; s += 1) for (const [dx, dz] of [[s, 0], [0, s], [s * 0.7, s * 0.7]]) if (!ok(x + dx, z + dz) || Math.abs(gy(x + dx, z + dz) - gy(x, z)) > 0.6) { good = false; break; }
    if (good) return { x, z };
  }
  return { x: p0.x, z: p0.z };
});

// đo trong trang: nhấn phím (dispatch) rồi ghi mỗi khung
await ev(() => {
  const c = __island, p = c.player, cam = c.camera;
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  const frames = ms => new Promise(res => { const L = [], t0 = performance.now(); const f = () => { const t = performance.now(); L.push({ t: t - t0, sp: p.speed, rot: p.rot, x: p.pos.x, y: p.pos.y, z: p.pos.z, fov: cam.fov, cx: cam.position.x, cz: cam.position.z, g: p.grounded }); if (t - t0 < ms) requestAnimationFrame(f); else res(L); }; requestAnimationFrame(f); });
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const reset = (s) => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft', 'Space']) key(k, false); p.input.x = p.input.z = 0; p.teleport(s.x, s.z); p.setRot(0); p.cam.yaw = Math.PI; p.cam.drag = performance.now(); };
  window.__feel = {
    async move(s, run) {   // trễ · t80 · dừng t90 · FOV
      reset(s); await frames(700); const fov0 = cam.fov;
      const t0 = performance.now(); if (run) key('ShiftLeft', true); key('KeyW', true);
      const A = await frames(1600); const vmax = Math.max(...A.slice(-20).map(f => f.sp)), x0 = A[0].x, z0 = A[0].z;
      const lat = (A.find(f => Math.hypot(f.x - x0, f.z - z0) > 0.005) || {}).t; const t80 = (A.find(f => f.sp >= 0.8 * vmax) || {}).t;
      const fovRun = A[A.length - 1].fov, camLag = Math.hypot(A[A.length - 1].cx - A[A.length - 1].x, A[A.length - 1].cz - A[A.length - 1].z);
      key('KeyW', false); key('ShiftLeft', false); const B = await frames(900);
      const t90 = (B.find(f => f.sp <= 0.1 * vmax) || {}).t, slideM = Math.hypot(B[B.length - 1].x - B[0].x, B[B.length - 1].z - B[0].z);
      return { vmax, lat, t80, t90, slideM, fov0, fovRun, camLag, firstDt: A[1] ? A[1].t - A[0].t : 0, t0: A[0].t };
    },
    async turn(s) {   // đang đi thẳng → kéo ngược: thời gian quay ±10° hướng mới
      reset(s); key('KeyW', true); await frames(900); const r0 = p.rot; key('KeyW', false); key('KeyS', true);
      const A = await frames(900); key('KeyS', false); const tgt = r0 + Math.PI;
      const t = (A.find(f => Math.abs(wrap(f.rot - tgt)) < 0.175) || {}).t; await frames(400); return { t180: t };
    },
    async jump(s, holdMs) {   // giữ Space holdMs: lên đỉnh · rơi · cao
      reset(s); await frames(500); const y0 = p.pos.y; key('Space', true); setTimeout(() => key('Space', false), holdMs);
      const A = await frames(1400); let top = 0; A.forEach((f, i) => { if (f.y > A[top].y) top = i; });
      const land = A.findIndex((f, i) => i > top && f.y <= y0 + 0.01);
      return { h: A[top].y - y0, up: A[top].t - A[0].t, down: land > 0 ? A[land].t - A[top].t : null };
    },
    async bike(s) {
      reset(s); await frames(600); c.vehicles.toggleBike(); await frames(2400); if (!c.vehicles.riding) return { err: 'không lên được xe', grounded: p.grounded, frozen: p.frozen };
      p.teleport(s.x, s.z - 20); await frames(300); key('KeyW', true); const A = await frames(2600); key('KeyW', false); await frames(1500);   // làn trống 42 m: đạp 2,6 s (phanh/dốc/va: tools/bike-test.mjs)
      const vmax = Math.max(...A.map(f => f.sp)), t80 = (A.find(f => f.sp >= 0.8 * vmax) || {}).t, fov = Math.max(...A.map(f => f.fov)) - A[0].fov;
      c.vehicles.toggleBike(); await frames(1200); return { vmax, lat: (A.find(f => f.sp > 0.1) || {}).t, t80, fovAdd: fov };
    },
  };
});
const med = a => { const v = a.filter(x => x != null && Number.isFinite(+x)).map(Number).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; };
const rep = async (fn, n = 3) => { const R = []; for (let i = 0; i < n; i++) R.push(await fn()); const o = {}; for (const k of Object.keys(R[0])) o[k] = typeof R[0][k] === 'number' ? med(R.map(r => r[k])) : R[0][k]; return o; };
const res = { tag: TAG, spot };
res.walk = await rep(() => ev(s => __feel.move(s, false), spot));
res.run = await rep(() => ev(s => __feel.move(s, true), spot));
res.turn = await rep(() => ev(s => __feel.turn(s), spot));
res.jumpFull = await rep(() => ev(s => __feel.jump(s, 600), spot));
res.jumpTap = await rep(() => ev(s => __feel.jump(s, 60), spot));
res.bike = await ev(s => __feel.bike(s), spot).catch(e => ({ err: String(e).slice(0, 120) }));
// joystick: số đi theo độ kéo (đọc từ hàm trong player.js qua sự kiện chạm giả lập)
res.joy = await ev(async () => {
  const el = __island.renderer.domElement, p = __island.player, out = {}, x0 = 100, y0 = 500;
  const fire = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true }));
  fire('pointerdown', x0, y0);
  for (const m of [0.06, 0.1, 0.2, 0.4, 0.6, 0.8, 1]) { fire('pointermove', x0, y0 - 50 * m); out[m] = +Math.hypot(p.input.x, p.input.z).toFixed(3); }
  fire('pointerup', x0, y0); return out;
});
res.errors = errors.slice(0, 5);
fs.writeFileSync(`${OUT}/feel-${TAG}.json`, JSON.stringify(res, null, 1));
const f = v => v == null ? '—' : typeof v === 'number' ? (Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(0)) : v;
console.log(`== feel-audit ${TAG} ==`);
for (const k of ['walk', 'run']) { const r = res[k]; console.log(`${k}: vmax ${f(r.vmax)} m/s · trễ ${f(r.lat)} ms · t80 ${f(r.t80)} ms · dừng t90 ${f(r.t90)} ms (trượt ${f(r.slideM)} m) · FOV ${f(r.fov0)}→${f(r.fovRun)} · cam cách ${f(r.camLag)} m`); }
console.log(`quay 180°: ${f(res.turn.t180)} ms · nhảy giữ: cao ${f(res.jumpFull.h)} m lên ${f(res.jumpFull.up)} rơi ${f(res.jumpFull.down)} ms · nhảy chạm: cao ${f(res.jumpTap.h)} m`);
console.log('xe đạp:', JSON.stringify(res.bike)); console.log('joystick (kéo → ga):', JSON.stringify(res.joy)); if (errors.length) console.log('lỗi:', errors.slice(0, 3));
await browser.close();
