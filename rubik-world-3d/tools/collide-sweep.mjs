// tools/collide-sweep.mjs — BOT DÒ VA CHẠM TOÀN ĐẢO (gọi qua: node tools/collide-test.mjs <thư-mục> --sweep [...])
// Trọng tài độc lập với lưới collide.js: TIA RAYCAST vào chính mesh thật (tường, cây, hàng rào, ghế, cột, nội thất…).
//  · Điểm thử: lưới điểm trên mọi vùng đất (34 m, chọn rải đều) + bên trong toà nhà (Học viện 5 tầng, Toà học tập 3 tầng, hải đăng).
//  · Mỗi điểm: tia ngang 16 hướng tìm vật thật gần (1–16 m) → LAO THẲNG + LAO CHÉO 35° vào đó, mỗi chế độ: chạy, xe đạp, chổi bay thấp.
//    KHÔNG làm nóng lưới trước (dịch chuyển xong 0,4 s là lao) → bắt cả lỗi "vừa vào khu/vừa vào game chưa có va chạm".
//  · Mỗi khung: tia từ chỗ cũ → chỗ mới ở 0,45 m và 1,0 m trên chân: cắt mặt đứng của vật (cao hơn sàn tại đó > 0,32 m) = XUYÊN.
//    8 tia quanh thân dài 0,23 m (R − 0,12): chạm = LẤN SÂU (thân lún vào vật).
//  · Cửa: đi xuyên qua từng ô cửa (Học viện, Toà học tập, hải đăng) 2,5 m trước → 2,5 m sau; không tới trong 5 s = KẸT CỬA.
//  Máy thử không GPU chạy 4–8 khung/s → dt luôn bị kẹp 1/20 s = đúng tình huống "máy chậm" (bước dài nhất).
// Tuỳ chọn: --spots=N (điểm ngoài trời, mặc định 30) · --modes=run,bike,broom · --only=interior|outdoor|doors · --shots=N · --okshots=N (ảnh lần lao đạt đầu tiên mỗi điểm) · --at=x,z
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const arg = (k, d) => { const a = process.argv.find(s => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const MOBILE = process.argv.includes('--mobile'), OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/shots/collide-all';
const OKSHOT = +arg('okshots', 0), SPOTS = +arg('spots', 30), MODES = arg('modes', 'run,bike,broom').split(','), ONLY = arg('only', ''), MAXSHOT = +arg('shots', 12), sfx = MOBILE ? '-mobile' : '';
fs.mkdirSync(OUT, { recursive: true });
const errors = [], t0 = Date.now();
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })   // GPU=1: card thật;
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' } : { viewport: { width: 1280, height: 800 } });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.log('pageerror', e.message); });
page.on('console', m => { if (m.type() === 'error' && /sweep/.test(m.text())) console.log(m.text()); });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto(`http://localhost:${process.env.PORT || 3000}/ocean.html`);
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 400000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => setInterval(() => { if (document.getElementById('stSay') && document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(4000); await page.waitForFunction(() => !document.body.classList.contains('st-cut') && !__island.freeCam, null, { timeout: 60000 }).catch(() => {});
await page.waitForFunction(() => !__island.player.frozen && !__island.loading.veil, null, { timeout: 300000 }).catch(() => {});
const B = (fn, a) => page.evaluate(fn, a);
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000) | 0}s]`, ...a);

// ---------- trong trang ----------
await B(async () => {
  const THREE = window.THREE || (window.THREE = await import('three'));
  const c = __island, C = c.collide, P = c.player, V3 = THREE.Vector3;
  Object.defineProperty(c.sky.state, 'hour', { get: () => 10, set() {}, configurable: true });
  const sup = (x, z, y = 99) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, y) : -99);
  const T = window.__sw = { gt: 0, frames: 0, drive: null, sup };
  { const u = P.update; P.update = function (dt) { T.gt += dt; return u.call(this, dt); }; }
  // vật thật làm trọng tài: mesh tĩnh, đặc (không trong suốt/viền/bóng), không phải người/cỏ/hoa/nước/tán lá/bụi
  const SKIP = /^(ground|seafloor|ocean|sky|person)|water|grass|flower|fern|reed|vine|ivy|moss|kelp|seaweed|bush|berry|hedge-top|cloud|smoke|beam|ray|glow|halo|aura|shadow|fx-|spark|portal|rain|snow|leaf|leaves|canopy|crown|foliage/i;
  const solid = m => m && m.visible !== false && m.side !== THREE.BackSide && !(m.transparent && (m.depthWrite === false || m.opacity < 0.6)) && m.colorWrite !== false;
  T.cands = (x, z, R) => {
    const out = [], st = [c.scene], root = P.root, s = new THREE.Sphere();
    while (st.length) { const o = st.pop(); if (!o.visible || o === root || o.isBone || o.isSkinnedMesh || o.userData.outline || o.userData.noCollide || SKIP.test(o.name || '')) continue;
      for (const ch of o.children) st.push(ch);
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || (Array.isArray(o.material) ? !o.material.every(solid) : !solid(o.material))) continue;
      if (o.isInstancedMesh && !o.count) continue; const d = C.debugSrc(o); if (d.dead) continue;
      if (/^nature-/.test(o.name) && !o.castShadow) continue;   // cây/đá terrain: chỉ bản GẦN (bản xa/LOD là khối thô, đổi chỗ theo khoảng cách)   // vật động (người, xe chạy, chim…)
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere && o.computeBoundingSphere();
      s.copy(o.isInstancedMesh && o.boundingSphere ? o.boundingSphere : o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (Math.hypot(s.center.x - x, s.center.z - z) < s.radius + R) out.push({ o, c: s.center.clone(), r: s.radius }); }
    return out;
  };
  const rc = new THREE.Raycaster(), _o = new V3(), _d = new V3(), _n = new V3(), _m3 = new THREE.Matrix3();
  let near = [], all = [];
  T.setArea = (x, z) => { all = T.cands(x, z, 40); return all.length; };
  const nearAt = (x, z, r) => { near.length = 0; for (const q of all) if (Math.hypot(q.c.x - x, q.c.z - z) < q.r + r) near.push(q.o); return near; };
  // tia ngang: chạm mặt đứng của vật cao hơn sàn tại đó > 0,32 m (bậc thềm, mép sàn, cầu thang: không tính)
  T.ray = (x, y, z, dx, dz, far, list) => {
    _o.set(x, y, z); _d.set(dx, 0, dz).normalize(); rc.set(_o, _d); rc.near = 0; rc.far = far;
    const hits = rc.intersectObjects(list || nearAt(x, z, far + 1), false);
    for (const h of hits) { if (!h.face) continue; _n.copy(h.face.normal); if (h.instanceId != null) { const m = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, m); m.premultiply(h.object.matrixWorld); _m3.getNormalMatrix(m); } else _m3.getNormalMatrix(h.object.matrixWorld); _n.applyMatrix3(_m3).normalize();
      if (Math.abs(_n.y) > 0.7) continue; const px = h.point.x + _d.x * 0.06, pz = h.point.z + _d.z * 0.06; if (h.point.y - sup(px, pz, h.point.y + 0.2) < 0.32) continue;
      return { d: h.distance, x: h.point.x, y: h.point.y, z: h.point.z, name: h.object.name || h.object.type, par: (h.object.parent && h.object.parent.name) || '', inst: h.instanceId }; }
    return null;
  };
  const R0 = 0.35, DEEP = R0 - 0.12;
  T.overlap = (x, y, z) => { const L = nearAt(x, z, 1); if (!L.length) return null; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, h = T.ray(x, y + 0.6, z, Math.cos(a), Math.sin(a), DEEP, L); if (h) return h; } return null; };
  T.freeAt = (x, z, y) => { if (T.overlap(x, y, z) || C.blocked(x, z, y, y)) return false; for (let k = 0; k < 8; k++) if (C.blocked(x + Math.cos(k * 0.785) * 0.5, z + Math.sin(k * 0.785) * 0.5, y, y)) return false; return true; };
  // vòng điều khiển + trọng tài mỗi khung
  const loop = () => { try { step(); } catch (e) { T.err = String(e.stack || e).slice(0, 400); if (T.drive) T.drive.done = true; console.error('sweep loop', T.err); } requestAnimationFrame(loop); };
  const step = () => {
    T.frames++; const D = T.drive;
    if (D && !D.done) {
      const p = P.pos; if (D.g0 == null) { D.g0 = T.gt; D.w0 = performance.now(); D.lx = p.x; D.lz = p.z; D.ly = p.y; D.wasIn = !!T.overlap(p.x, p.y, p.z); } const t = T.gt - D.g0;
      // trọng tài: đoạn đi trong khung vừa rồi
      const dx = p.x - D.lx, dz = p.z - D.lz, L = Math.hypot(dx, dz);
      if (L > 1e-3) for (const h of [0.45, 1.0]) { const hit = T.ray(D.lx, Math.min(D.ly, p.y) + h, D.lz, dx, dz, L); if (hit) { if (h < 0.5 && !T.ray(D.lx, Math.min(D.ly, p.y) + 1.0, D.lz, dx, dz, L + 0.6)) { if (!D.low) D.low = { ...hit, at: [p.x, p.z, p.y] }; continue; }   // chỉ vướng ở 0,45 m, 1 m thông: bậc/gờ thấp chưa có mặt đỡ (việc của mặt đi), ghi riêng
        D.pen = { ...hit, from: [D.lx, D.lz, D.ly], to: [p.x, p.z, p.y], h, t, v: L / Math.max(1e-3, T.gt - (D.lt ?? D.g0)) }; break; } }
      if (!D.pen) { const ov = T.overlap(p.x, p.y, p.z); if (ov && !D.wasIn && !D.deep) D.deep = { ...ov, at: [p.x, p.z, p.y], t }; D.wasIn = !!ov; }
      D.lx = p.x; D.lz = p.z; D.ly = p.y; D.lt = T.gt; D.path.push([+p.x.toFixed(2), +p.z.toFixed(2)]);
      if (D.wx != null && Math.hypot(D.wx - p.x, D.wz - p.z) < 0.45) D.wx = null;
      let ux = (D.wx ?? D.gx) - p.x, uz = (D.wz ?? D.gz) - p.z; const l = D.wx != null ? 9 : Math.hypot(ux, uz) || 1, lu = Math.hypot(ux, uz) || 1; ux /= lu; uz /= lu;
      const y = P.cam.yaw, m = D.mag; P.input.x = (Math.cos(y) * ux - Math.sin(y) * uz) * m; P.input.z = (Math.sin(y) * ux + Math.cos(y) * uz) * m; P.input.run = D.run;
      if (D.pen || t > D.dur || performance.now() - D.w0 > D.dur * 15000 || (D.reach && l < D.reach)) { P.input.x = P.input.z = 0; P.input.run = false; D.done = true; D.end = [p.x, p.z, p.y]; D.L = l; }
    }
  };
  requestAnimationFrame(loop);
  // chế độ: lên/xuống phương tiện
  T.off = () => { if (c.vehicles.current) c.vehicles.forceOff(); P.input.x = P.input.z = 0; P.input.run = false; };
  T.mode = m => { T.off(); if (m === 'bike') c.vehicles.toggleBike(); else if (m === 'broom') { const v = c.brooms.make('broom'); v.group.position.copy(P.pos); v.group.rotation.set(0, P.rot, 0); c.vehicles.register(v); c.vehicles.mount(v); } return c.vehicles.riding || 'foot'; };
  T.speed = m => m === 'bike' ? 12 : m === 'broom' ? 13 : 6;
  T.zone = (x, z) => { try { return (c.zoneAt && c.zoneAt(x, z)) || ''; } catch (e) { return ''; } };
});
const lowRes = on => B(on => { const c = __island; c.__pr = c.__pr || c.renderer.getPixelRatio(); c.renderer.setPixelRatio(on ? 0.3 : c.__pr); c.post && c.post.setSize(innerWidth, innerHeight); }, on);
await lowRes(true);
const wait = gs => B(gs => new Promise(r => { const g0 = __sw.gt, w0 = performance.now(), f = () => __sw.gt - g0 >= gs || performance.now() - w0 > gs * 1000 * 12 ? r() : setTimeout(f, 50); f(); }), gs);

// ---------- điểm thử ----------
const spots = [];
if (ONLY !== 'interior' && ONLY !== 'doors' && ONLY !== 'campus') {
  const land = await B(() => { const c = __island, T = __sw, out = []; for (let x = -610; x <= 610; x += 34) for (let z = -610; z <= 610; z += 34) { const g = c.terrain.heightAt(x, z); if (g > 0.6) out.push([x, z, +g.toFixed(1), T.zone(x, z)]); } return out; });
  // cạnh toà nhà/tường (ctx.boxes): đứng cách mép 2,6 m — rải đều; xen kẽ với điểm lưới đất liền (rải đều). Điểm trống (không có vật trong 16 m) không tính.
  const bx = await B(() => (__island.boxes || []).filter(b => b.top - __sw.sup((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) > 1.5 && b.top < 900).map(b => [+(b.x1 + 2.6).toFixed(1), +((b.z0 + b.z1) / 2).toFixed(1), 0, __sw.zone(b.x1 + 2.6, (b.z0 + b.z1) / 2)]));
  const fps = (L, start) => { const out = [start], dm = L.map(p => Math.hypot(p[0] - start[0], p[1] - start[1])); while (out.length < L.length) { let bi = 0; for (let i = 1; i < L.length; i++) if (dm[i] > dm[bi]) bi = i; if (dm[bi] <= 0) break; const q = L[bi]; out.push(q); for (let i = 0; i < L.length; i++) dm[i] = Math.min(dm[i], Math.hypot(L[i][0] - q[0], L[i][1] - q[1])); } return out; };
  const pl = land.length ? fps(land, land.reduce((b, p) => Math.hypot(p[0], p[1]) < Math.hypot(b[0], b[1]) ? p : b)) : [], pb = bx.length ? fps(bx, bx[0]) : [];
  const pick = []; for (let i = 0; i < Math.max(pl.length, pb.length); i++) { if (pb[i]) pick.push(pb[i]); if (pl[i]) pick.push(pl[i]); }
  const AT = arg('at', ''); if (AT) { const [ax, az] = AT.split(',').map(Number); pick.sort((p, q) => Math.hypot(p[0] - ax, p[1] - az) - Math.hypot(q[0] - ax, q[1] - az)); pick.length = 1; }   // --at=x,z: chỉ thử điểm gần nhất
  for (const p of pick) spots.push({ kind: 'outdoor', name: p[3] || `(${p[0]}, ${p[1]})`, x: p[0], z: p[1] });
  log('đất liền:', land.length, 'điểm lưới 34 m ·', bx.length, 'điểm cạnh toà nhà');
}
if (ONLY !== 'outdoor' && ONLY !== 'doors') {
  const campusSpots = await B(async () => {
    const { CAMPUS_N, TOWN_Y, PI } = await import('/js/island/layout.js');
    const out = [], dA = (CAMPUS_N.a1 - CAMPUS_N.a0) / 13, rMid = (CAMPUS_N.r0 + CAMPUS_N.r1) / 2, yF = TOWN_Y + 0.30;
    for (const i of [1, 3, 5, 7, 9, 11]) {
      const a = CAMPUS_N.a0 + (i + 0.5) * dA;
      out.push({ kind: 'interior', name: `Trường ×5 phòng học nhịp ${i}`, campus: 1, x: +(76 * Math.cos(a)).toFixed(2), z: +(76 * Math.sin(a)).toFixed(2), y: yF });
    }
    CAMPUS_N.tholos.forEach((deg, idx) => {
      const a = deg * PI / 180;
      out.push({ kind: 'interior', name: `Trường ×5 tholos ${idx ? 'Thư viện' : 'Thể chất'}`, campus: 1, x: +(rMid * Math.cos(a)).toFixed(2), z: +(rMid * Math.sin(a)).toFixed(2), y: yF });
    });
    return out;
  });
  for (const cs of campusSpots) spots.push(cs);
  if (ONLY !== 'campus') {
    for (const k of [-1, 0, 1, 2, 3]) spots.push({ kind: 'interior', name: `Học viện tầng ${k}`, academy: k });
    for (const f of [0, 1, 2]) spots.push({ kind: 'interior', name: `Toà học tập tầng ${f}`, school: f });
    spots.push({ kind: 'interior', name: 'Hải đăng (trong tháp)', lighthouse: 1 });
  }
}
// vào chỗ: trả về {x, z, y} người đang đứng hoặc null
const goSpot = s => B(async s => {
  const c = __island, P = c.player, T = __sw, sleep = ms => new Promise(r => setTimeout(r, ms)); T.off();
  if (s.academy !== undefined) {
    const I = c.academy.interior; if (!c.academy.loaded) { const [x, z] = c.academy.toWorld(0, 0); P.teleport(x, z, T.sup(x, z)); await sleep(4000); }
    const a = I.anchors.find(q => q.k === s.academy && q.kind !== 'painting') || I.anchors.find(q => q.k === s.academy); if (!a) return null;
    if (!I.inside) { I.enter('hall'); await sleep(2500); }
    const [x, y, z] = I.toWorld(a.x, a.z, s.academy); P.teleport(x, z, Math.max(y, T.sup(x, z, y + 1))); await sleep(2500);
  } else if (s.school !== undefined) {
    const SI = c.schoolInterior; SI.enter(); await sleep(3000); const r = SI.ROOMS.find(q => q.f === s.school); if (!r || !SI.floors[s.school]) return P.pos.y > -50 ? { x: P.pos.x, z: P.pos.z, y: P.pos.y } : null;
    const F = SI.floors[s.school], gp = F.g ? F.g.position : F.position, x = gp.x + (r.x0 + r.x1) / 2, z = gp.z + (r.s === 'n' ? 4 : 14), y = gp.y; P.teleport(x, z, Math.max(y, T.sup(x, z, y + 1))); await sleep(1500);
  } else if (s.lighthouse) {
    const L = c.lighthouse; if (!L.loaded) { P.teleport(L.door[0], L.door[1], T.sup(L.door[0], L.door[1])); await sleep(4000); } const [x, z] = L.toWorld(1.2, 1.2); P.teleport(x, z, T.sup(x, z, L.Y0 + 1)); await sleep(1500);
  } else if (s.campus) {
    if (c.academy && c.academy.interior && c.academy.interior.inside && c.academy.interior.exit) { c.academy.interior.exit(); await sleep(1000); }
    P.teleport(s.x, s.z, Math.max(s.y, T.sup(s.x, s.z, s.y + 1))); await sleep(1200); c.collide.warm && c.collide.warm(200);
  } else { P.teleport(s.x, s.z, T.sup(s.x, s.z)); await sleep(400); }
  const p = P.pos; return { x: p.x, z: p.z, y: p.y, zone: T.zone(p.x, p.z) };
}, s);

const res = { spots: [], pens: [], deeps: [], doors: [], okShots: 0 }; let shots = 0;
const shot = async name => { if (shots >= MAXSHOT) return null; await lowRes(false); await page.waitForTimeout(700); const f = `${OUT}/${String(++shots).padStart(2, '0')}-${name.replace(/[^a-z0-9à-ỹ]+/gi, '-').slice(0, 40)}${sfx}.png`; await page.screenshot({ path: f }); await lowRes(true); return f.split('/').pop(); };

let tested = 0;
for (const s of spots) {
  if (s.kind === 'outdoor' && tested >= SPOTS) continue;
  const at = await goSpot(s).catch(e => ({ err: String(e) }));
  if (!at || at.err) { res.spots.push({ ...s, skip: at ? at.err : 'không vào được' }); log('bỏ', s.name, at && at.err); continue; }
  const n = await B(([x, z]) => __sw.setArea(x, z), [at.x, at.z]);
  // điểm xuất phát trống + vật đích (tia 16 hướng)
  const plan = await B(at => { const T = __sw, P = __island.player, out = [];
    let sx = at.x, sz = at.z, sy = at.y; if (!T.freeAt(sx, sz, sy)) { let ok = false; for (let r = 0.6; r < 6 && !ok; r += 0.6) for (let k = 0; k < 12 && !ok; k++) { const x = at.x + Math.cos(k * 0.52) * r, z = at.z + Math.sin(k * 0.52) * r, y = T.sup(x, z, at.y + 0.5); if (Math.abs(y - at.y) < 0.6 && T.freeAt(x, z, y)) { sx = x; sz = z; sy = y; ok = true; } } if (!ok) return null; }
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + 0.13, dx = Math.cos(a), dz = Math.sin(a); const h = T.ray(sx, sy + 0.6, sz, dx, dz, 16) || T.ray(sx, sy + 1.0, sz, dx, dz, 16); if (h && h.d > 1.0) out.push({ a, d: h.d, hit: h }); }
    out.sort((a, b) => a.d - b.d); const pick = []; for (const q of out) if (pick.every(p => Math.abs(Math.atan2(Math.sin(p.a - q.a), Math.cos(p.a - q.a))) > 0.7)) pick.push(q);
    return { sx, sz, sy, targets: pick.slice(0, 3) }; }, at);
  const S = { name: s.name, kind: s.kind, zone: at.zone, at: [+at.x.toFixed(1), +at.z.toFixed(1), +at.y.toFixed(1)], cands: n, dashes: 0, pen: 0, deep: 0 };
  if (!plan || !plan.targets.length) { S.skip = plan ? 'không có vật trong 16 m' : 'không có chỗ đứng trống'; if (s.kind !== 'outdoor') { res.spots.push(S); log('bỏ', s.name, S.skip); } continue; }
  for (const mode of MODES) for (const tg of plan.targets) for (const slant of [0, 0.61]) {
    const r = await B(async ([p, tg, slant, mode]) => { const c = __island, P = c.player, T = __sw;
      T.off(); P.teleport(p.sx, p.sz, p.sy); await new Promise(r => setTimeout(r, 150)); const got = T.mode(mode); if (mode !== 'run' && got === 'foot') return { skip: 'không lên được ' + mode };
      const a = tg.a + slant, d = tg.d, gx = p.sx + Math.cos(a) * (d + 4), gz = p.sz + Math.sin(a) * (d + 4);
      P.setRot(Math.atan2(Math.cos(a), Math.sin(a))); P.cam.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); P.snapCamera && P.snapCamera();
      T.drive = { gx, gz, dur: (d + 3) / T.speed(mode) + 1.2, mag: 1, run: true, path: [] };
      await new Promise(r => { const f = () => T.drive.done ? r() : setTimeout(f, 60); f(); });
      const D = T.drive; return { mode: got, pen: D.pen || null, deep: D.deep || null, low: D.low || null, end: D.end, path: D.pen ? D.path.slice(-6) : undefined };
    }, [plan, tg, slant, mode]);
    if (r.skip) { S.skipMode = r.skip; break; }
    S.dashes++;
    if (r.pen) { S.pen++; const e = { spot: s.name, zone: at.zone, mode, slant, target: tg.hit.name, ...r.pen, path: r.path }; e.shot = await shot(`xuyen-${mode}-${e.name}`); res.pens.push(e); log('  ✗ XUYÊN', mode, slant ? 'chéo' : 'thẳng', e.name, '/', e.par, e.from.map(v => +v.toFixed(2)), '→', e.to.map(v => +v.toFixed(2)), 'v=' + e.v.toFixed(1)); }
    if (!r.pen && OKSHOT && S.dashes === 1 && res.okShots < OKSHOT) { res.okShots++; await shot(`dung-${mode}-${(at.zone || s.name)}`); }   // ảnh ĐẠT: nhân vật dừng sát vật
    if (r.low && !r.pen) { res.lows = res.lows || []; res.lows.push({ spot: s.name, mode, ...r.low }); }
    if (r.pen) {} else if (r.deep) { S.deep++; res.deeps.push({ spot: s.name, zone: at.zone, mode, slant, ...r.deep }); log('  ~ lấn', mode, r.deep.name, r.deep.at.map(v => +v.toFixed(2))); }
  }
  await B(() => __sw.off()); if (s.kind === 'outdoor') tested++;
  res.spots.push(S); log(S.name, '|', S.zone, '| vật', n, '| lao', S.dashes, '| xuyên', S.pen, '| lấn', S.deep);
}

// ---------- cửa: đi xuyên qua ô cửa ----------
if (ONLY !== 'outdoor') {
  const doors = await B(async only => { const c = __island, I = c.academy.interior, out = [];
    const { CAMPUS_N, TOWN_Y } = await import('/js/island/layout.js');
    const dA = (CAMPUS_N.a1 - CAMPUS_N.a0) / 13, yF = TOWN_Y + 0.30;
    for (const i of [1, 3, 5, 7, 9, 11]) {
      const a = CAMPUS_N.a0 + (i + 0.5) * dA;
      out.push({ name: `Trường ×5 cửa phòng nhịp ${i}`, campus: 1, a: [70.7 * Math.cos(a), 70.7 * Math.sin(a), yF], b: [75.7 * Math.cos(a), 75.7 * Math.sin(a), yF] });
    }
    if (only !== 'campus') {
      const { FLOORS } = await import('/js/island/academy/interior/plan.js');
      for (const k of [-1, 0, 1, 2, 3]) for (const [x, z, ax, w] of (FLOORS[k] && FLOORS[k].doors) || []) {
        const A = ax === 'x' ? [x, z - 2.5] : [x - 2.5, z], Bp = ax === 'x' ? [x, z + 2.5] : [x + 2.5, z];
        const [ax0, y, az0] = I.toWorld(A[0], A[1], k), [bx, , bz] = I.toWorld(Bp[0], Bp[1], k); out.push({ name: `Học viện tầng ${k} cửa (${x}, ${z}) rộng ${w}`, k, a: [ax0, az0, y], b: [bx, bz, y] }); }
      const L = c.lighthouse; if (L.loaded) { const [ax, az] = L.toWorld(7.5, 0), [bx, bz] = L.toWorld(2.5, 0); out.push({ name: 'Hải đăng cửa tháp', a: [ax, az, L.Y0], b: [bx, bz, L.Y0], lh: 1 }); }
    }
    return out; }, ONLY);
  for (const d of doors) for (const dir of [0, 1]) {
    const r = await B(async ([d, dir]) => { const c = __island, P = c.player, T = __sw, I = c.academy.interior, L0 = 1; T.off();
      let A = dir ? d.b : d.a, Bp = dir ? d.a : d.b;
      // điểm đầu/cuối: chỗ đứng trống gần nhất cùng phía cửa (tránh đặt trúng giường, ghế, bàn ngay sau cửa)
      const mx = (d.a[0] + d.b[0]) / 2, mz = (d.a[1] + d.b[1]) / 2, free = q => { const ux = q[0] - mx, uz = q[1] - mz, L = Math.hypot(ux, uz); for (const sd of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) for (const r of [2.5, 1.8, 3.2, 1.2, 4]) { const x = mx + ux / L * r - uz / L * sd, z = mz + uz / L * r + ux / L * sd, y = T.sup(x, z, q[2] + 1); if (Math.abs(y - q[2]) < 1.2 && T.freeAt(x, z, y)) return [x, z, y]; } return null; };
      if (d.campus || d.lh) { if (I && I.inside && I.exit) { I.exit(); await new Promise(r => setTimeout(r, 1000)); } } else if (!I.inside) { I.enter('hall'); await new Promise(r => setTimeout(r, 2500)); }
      P.teleport(mx, mz, Math.max(d.a[2], T.sup(mx, mz, d.a[2] + 1))); await new Promise(r => setTimeout(r, 1200)); __island.collide.warm(200);   // tới tâm cửa trước: tầng dựng xong, lưới nạp xong rồi mới chọn chỗ đứng
      T.setArea(mx, mz); A = free(A); Bp = free(Bp); if (!A || !Bp) return { skip: 'không có chỗ đứng trống cạnh cửa (đồ kê sát)' };
      P.teleport(A[0], A[1], Math.max(A[2], T.sup(A[0], A[1], A[2] + 1))); await new Promise(r => setTimeout(r, 900)); if (Math.abs(P.pos.y - A[2]) > 2) return { skip: 'không đứng được ở đầu cửa', y: P.pos.y };
      P.cam.yaw = Math.atan2(-(Bp[0] - A[0]), -(Bp[1] - A[1])); T.drive = { gx: Bp[0], gz: Bp[1], wx: mx, wz: mz, dur: 7, mag: 0.85, run: false, reach: 0.6, path: [] };
      await new Promise(r => { const f = () => T.drive.done ? r() : setTimeout(f, 60); f(); });
      const e = T.drive.end, past = ((e[0] - mx) * (Bp[0] - mx) + (e[1] - mz) * (Bp[1] - mz)) / (Math.hypot(Bp[0] - mx, Bp[1] - mz) || 1);   // đã vượt tâm cửa bao xa về phía đích
      return { past: +past.toFixed(2), ok: (T.drive.L < 0.6 || past > 1.2) && T.drive.wx == null && !T.drive.pen, L: +T.drive.L.toFixed(2), end: T.drive.end.map(v => +v.toFixed(2)), pen: T.drive.pen ? T.drive.pen.name : null }; }, [d, dir]);
    const e = { name: d.name, dir, ...r }; res.doors.push(e);
    if (!r.skip && !r.ok) { e.shot = await shot('ket-cua-' + d.name); log('  ✗ KẸT CỬA', d.name, dir, r); }
  }
  log('cửa:', res.doors.filter(d => d.ok).length, '/', res.doors.filter(d => !d.skip).length, 'đi qua được', '| bỏ', res.doors.filter(d => d.skip).length);
}

const sum = { mobile: MOBILE, spots: res.spots.filter(s => !s.skip).length, skipped: res.spots.filter(s => s.skip).length, dashes: res.spots.reduce((a, s) => a + (s.dashes || 0), 0), pen: res.pens.length, deep: res.deeps.length, lowStep: (res.lows || []).length,
  doors: res.doors.filter(d => !d.skip).length, doorStuck: res.doors.filter(d => !d.skip && !d.ok).length, modes: MODES, minutes: +((Date.now() - t0) / 60000).toFixed(1), errors: errors.slice(0, 10) };
console.log('TÓM TẮT', JSON.stringify(sum));
fs.writeFileSync(`${OUT}/sweep${sfx}.json`, JSON.stringify({ sum, ...res }, null, 1));
await browser.close();
