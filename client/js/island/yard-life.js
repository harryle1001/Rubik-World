// yard-life.js — Học sinh chơi trò dân gian trên bãi cỏ trước cổng trường (ban ngày, trời không mưa):
//   nhảy dây (2 bạn quay dây, 1 bạn nhảy đúng nhịp dây chạm đất) · đá cầu (2 bạn đá qua lại, quả cầu bay đường parabol)
//   · nhóm 3 bạn đứng nói chuyện (khoát tay, gật, cười) · 3 bạn chơi đuổi bắt quanh vòng elip φ · 2 bạn ngồi ghế đá ăn trưa (11h–13h).
// Dùng nhân vật có sẵn (characters.js: loadHero) — chỉ gọi API, không sửa file nhân vật. Tắt viền để bớt draw call,
// chỉ cập nhật animation khi người chơi ở gần (≤ 55 m). Nhịp quay dây & khoảng cách theo φ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadHero, STUDENTS, setOutline, stepAnim, emote, lookAtTarget } from './characters.js';
import { PHI, SPAWN, roadDist, houseAt } from './layout.js';
import { CFG } from './config.js';

const NEAR = CFG.isMobile ? 34 : 55, KID_H = 1.45;
const ROPE_W = 2 * Math.PI / (PHI * 0.55);   // dây quay ~1,1 vòng/giây
const FACT = {
  rope: '🪢 Nhảy dây: chân đạp đất xuống thì đất đẩy ngược ta lên — lực và phản lực (định luật 3 Newton)!',
  cau: '🏸 Quả cầu luôn rơi chúc đế xuống: đế nặng ở dưới, chùm lông nhẹ phía trên cản gió nên cầu rơi chậm và thẳng.',
};

export function createYardLife(ctx, fact) {
  const { scene, terrain } = ctx;
  const groundY = (x, z) => Math.max(terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 5) : -99);
  // chọn chỗ trống trên bãi cỏ cạnh lối vào (tránh đường, nhà, vật cản)
  const free = (x, z) => roadDist(x, z) > 4.5 && !houseAt(x, z, 1) && !ctx.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2.4);
  const spot = (dx, dz) => { for (let k = 0; k < 13; k++) { const x = SPAWN[0] + dx - k * 1.3, z = SPAWN[1] + dz * (1 + k * 0.08); if (free(x, z)) return [x, z]; } return [SPAWN[0] + dx, SPAWN[1] + dz]; };
  const R = spot(-13, 8.5), C = spot(-13, -8.5);
  const ok2 = (x, z) => roadDist(x, z) > 3 && !houseAt(x, z, 1) && !ctx.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.8) && Math.abs(groundY(x, z) - groundY(SPAWN[0], SPAWN[1])) < 2.6;
  const roomy = (x, z, r) => ok2(x, z) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => ok2(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r));
  // dò lưới 1,6 m quanh sân trước cổng (≤ 34 m): chỗ trống đủ bán kính r, gần vị trí mong muốn nhất, không chồng hoạt động khác
  const used = [[R, 3], [C, 3]];
  const RING = []; for (let i = -21; i <= 21; i++) for (let j = -21; j <= 21; j++) RING.push([i * 1.6, j * 1.6]); RING.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]);   // gần trước → gặp chỗ đầu tiên là dừng
  const spotR = (dx, dz, r) => { const x0 = SPAWN[0] + dx, z0 = SPAWN[1] + dz;
    for (const [ox, oz] of RING) { const x = x0 + ox, z = z0 + oz;
      if (Math.hypot(x - SPAWN[0], z - SPAWN[1]) > 34 || used.some(([q, rr]) => Math.hypot(q[0] - x, q[1] - z) < rr + r + 1) || !roomy(x, z, r)) continue; used.push([[x, z], r]); return [x, z]; }
    return null; };
  const GC = spotR(-21, 3.4, 1.6), CH = spotR(-25, -4, 4.4), LB = spotR(-19, 13, 1.3);   // nhóm nói chuyện · vòng đuổi bắt · ghế ăn trưa
  const root = new THREE.Group(); root.name = 'yard-life'; scene.add(root);
  const kids = [];
  const add = (i, x, z, face, parent = root) => loadHero(STUDENTS[i % STUDENTS.length], KID_H).then(h => {
    if (!h) return; setOutline(h, false); h.model.position.set(x, groundY(x, z), z); h.model.rotation.y = face; h.y0 = h.model.position.y;
    h.model.traverse(o => { if (o.isMesh) o.castShadow = false; }); /* không đổ bóng: bớt 1 lượt vẽ mỗi bạn */ parent.add(h.model); h.anim.play(h.set.idle); kids.push(h); return h;
  });
  // ---- nhảy dây: trục dây theo hướng x', 2 bạn quay ở 2 đầu, 1 bạn nhảy ở giữa ----
  const ax = new THREE.Vector3(Math.cos(0.4), 0, Math.sin(0.4)), side = new THREE.Vector3(-ax.z, 0, ax.x), HALF = PHI;   // 2 đầu dây cách nhau 2φ ≈ 3,2 m
  const A = new THREE.Vector3(R[0], 0, R[1]).addScaledVector(ax, -HALF), B = new THREE.Vector3(R[0], 0, R[1]).addScaledVector(ax, HALF);
  const rope = { a: null, b: null, j: null, th: 0, rest: 0, n: 0 };
  const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  add(1, A.x, A.z, faceTo(A, B)).then(h => rope.a = h); add(4, B.x, B.z, faceTo(B, A)).then(h => rope.b = h);
  add(7, R[0], R[1], Math.atan2(side.x, side.z)).then(h => { rope.j = h; if (h) h.anim.play(h.set.jump); });
  for (const p of [A, B]) ctx.colliders.push({ x: p.x, z: p.z, r: 0.4 }); ctx.colliders.push({ x: R[0], z: R[1], r: 0.4 });
  const NP = 21, rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  const ropeLine = new THREE.Line(rg, new THREE.LineBasicMaterial({ color: '#d9542b' })); ropeLine.frustumCulled = false; root.add(ropeLine);
  // ---- đá cầu: 2 bạn cách nhau 3,4 m (≈ 2φ + 0,2), quả cầu bay qua lại ----
  const cx = new THREE.Vector3(1, 0, 0.3).normalize(), D = new THREE.Vector3(C[0], 0, C[1]).addScaledVector(cx, -1.7), E = new THREE.Vector3(C[0], 0, C[1]).addScaledVector(cx, 1.7);
  const cau = { d: null, e: null, t: 0, dir: 1, hits: 0 };
  add(2, D.x, D.z, faceTo(D, E)).then(h => cau.d = h); add(9, E.x, E.z, faceTo(E, D)).then(h => cau.e = h);
  for (const p of [D, E]) ctx.colliders.push({ x: p.x, z: p.z, r: 0.4 });
  const shuttle = (() => {   // đế tròn đỏ + chùm lông trắng (gộp 1 mesh, màu theo đỉnh)
    const col = (g, c) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const g = mergeGeometries([col(new THREE.ConeGeometry(0.09, 0.16, 6, 1, true).translate(0, 0.1, 0), '#ffffff'), col(new THREE.SphereGeometry(0.045, 6, 4), '#e8392f')]);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.scale.setScalar(PHI); root.add(m); return m;
  })();
  // ---- nhóm 3 bạn đứng nói chuyện: đứng vòng tròn bán kính 0,9 m quay vào giữa; lần lượt 1 bạn khoát tay/cười, bạn khác gật ----
  // 3 hoạt động mới: mỗi cái 1 nhóm riêng, NẠP LƯỜI (lần đầu người chơi tới ≤ 89 m) và chỉ hiện + cập nhật khi ≤ 55 m → không tốn CPU/GPU ở xa
  const sub = () => { const g = new THREE.Group(); g.visible = false; root.add(g); return g; }, gG = sub(), gC = sub(), gL = sub(), lazy = {};
  const group = { kids: [], t: 1.3, who: 0 };
  lazy.group = () => { if (GC) for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, x = GC[0] + Math.cos(a) * 0.9, z = GC[1] + Math.sin(a) * 0.9; add(3 + i * 2, x, z, Math.atan2(GC[0] - x, GC[1] - z), gG).then(h => { if (h) { h.st = {}; group.kids.push(h); } }); } };
  if (GC) ctx.colliders.push({ x: GC[0], z: GC[1], r: 1.4 });
  // ---- đuổi bắt: 3 bạn chạy quanh elip (bán trục 4,2 × 4,2/φ m); bạn "đuổi" nhanh hơn 1 chút, chạm được thì đổi vai, bạn bị bắt cười rồi đuổi lại ----
  const chase = { kids: [], it: 0, rest: 0 }, EA = 4.2, EB = 4.2 / PHI;
  const ell = th => [CH[0] + Math.cos(th) * EA, CH[1] + Math.sin(th) * EB];
  lazy.chase = () => { if (CH) for (let i = 0; i < 3; i++) { const th = i * 2.094, [x, z] = ell(th); add(6 + i * 3, x, z, 0, gC).then(h => { if (!h) return; h.th = th; h.sp = 0; h.st = {}; chase.kids.push(h); h.anim.play(h.set.run, 0); }); } };
  // ---- ghế đá ăn trưa: ghế 1,62 × 0,42 m (φ), 2 bạn ngồi, hộp cơm trên đùi (hiện 11h–13h) ----
  const lunch = { kids: [], boxes: [] };
  if (LB) {
    const yaw = 0.3, B = new THREE.Group(); B.position.set(LB[0], groundY(LB[0], LB[1]), LB[1]); B.rotation.y = yaw; root.add(B);
    const stone = new THREE.MeshLambertMaterial({ color: '#b9b3a6' }), seat = new THREE.Mesh(new THREE.BoxGeometry(PHI, 0.1, 0.42), stone); seat.position.y = 0.42; B.add(seat);
    for (const sx of [-0.62, 0.62]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.34), stone); leg.position.set(sx, 0.19, 0); B.add(leg); }
    ctx.colliders.push({ x: LB[0], z: LB[1], r: 0.9 });
    const boxG = new THREE.BoxGeometry(0.2, 0.07, 0.13), cols = ['#e0564a', '#3d7bd9'];
    const boxM = cols.map(c => new THREE.MeshLambertMaterial({ color: c }));
    lazy.lunch = () => [-0.4, 0.4].forEach((sx, i) => {
      const lx = LB[0] + Math.cos(yaw) * sx, lz = LB[1] - Math.sin(yaw) * sx;
      add(i ? 10 : 5, lx, lz, yaw, gL).then(h => { if (!h) return; h.model.position.y = B.position.y + 0.47; h.anim.play(h.set.sit, 0); h.st = {}; h.other = null; lunch.kids.push(h); if (lunch.kids.length === 2) { lunch.kids[0].other = lunch.kids[1]; lunch.kids[1].other = lunch.kids[0]; } });
      const bx = new THREE.Mesh(boxG, boxM[i]); bx.position.set(sx, 0.62, 0.3); B.add(bx); lunch.boxes.push(bx);
    });
  }
  // cử chỉ 1 lần (people-model.js GESTURES) rồi về đứng yên
  const gest = (k, name) => { emote(k, k.st, name); const o = k.st.oneShot; if (o) { k.backT = Math.max(0.1, (o.until - performance.now()) / 1000 + 0.1); k.back = k.set.idle; } };
  // reo hò 1 lần rồi quay về động tác cũ
  const cheer = (k, back) => { if (!k || !k.anim.play(k.set.cheer, 0.15, true)) return; k.backT = PHI; k.back = back; };
  const _p = new THREE.Vector3(), _q = new THREE.Vector3();
  let vis = false, farDt = 0;
  function update(dt, t, day, W) {
    const p = ctx.player.pos, h = ctx.sky.state.hour, d = Math.min(Math.hypot(R[0] - p.x, R[1] - p.z), Math.hypot(C[0] - p.x, C[1] - p.z)), dAll = Math.min(d, ...[GC, CH, LB].filter(Boolean).map(q => Math.hypot(q[0] - p.x, q[1] - p.z)));
    const want = day > 0.6 && h > 6.5 && h < 18 && W.r < 0.25 && dAll < (CFG.isMobile ? 55 : NEAR * 1.6) && (ctx.qualityLevel || 0) < 3;
    if (want !== vis) { vis = want; root.visible = want; farDt = 0; }
    if (!vis) return;
    if (CFG.isMobile && dAll > 21) { farDt += dt; if (farDt < 0.1) return; dt = farDt; farDt = 0; }
    const animate = dAll < NEAR;
    for (const k of kids) { if (!k.model.parent.visible) continue; if (animate) stepAnim(k.anim, k.an || (k.an = {}), Math.hypot(k.model.position.x - p.x, k.model.position.z - p.z), dt); if (k.backT > 0 && (k.backT -= dt) <= 0) k.anim.play(k.back || k.set.idle, 0.25); }

    // dây: góc th; dây chạm đất khi th = π → bạn ở giữa đang ở đỉnh cú nhảy
    if (rope.rest > 0) rope.rest -= dt;
    else { const prev = rope.th; rope.th = (rope.th + ROPE_W * dt) % (Math.PI * 2); if (rope.th < prev && ++rope.n % 21 === 0 && rope.j) { rope.rest = PHI * 1.5; cheer(rope.j, rope.j.set.jump); } }  // 21 lần nhảy (Fibonacci) → nghỉ, reo hò
    const th = rope.th, lift = rope.rest > 0 ? 0 : 0.34 * Math.pow(Math.max(0, -Math.cos(th)), 0.6);
    if (rope.j) rope.j.model.position.y = rope.j.y0 + lift;
    const hy = (rope.a ? rope.a.y0 : groundY(A.x, A.z)) + 0.82, arr = rg.attributes.position.array;
    for (let i = 0; i < NP; i++) {
      const s = i / (NP - 1), r = Math.sin(Math.PI * s) * 0.78, a = rope.rest > 0 ? Math.PI : th;
      _p.lerpVectors(A, B, s); _p.y = hy; _p.y += Math.cos(a) * r; _p.addScaledVector(side, Math.sin(a) * r);
      arr.set([_p.x, _p.y, _p.z], i * 3);
    }
    rg.attributes.position.needsUpdate = true;

    // đá cầu: bay parabol 1,25 s, đỉnh 2,6 m; tới chân bạn nào thì bạn đó nhún đá lại
    cau.t += dt / 1.25;
    if (cau.t >= 1) { cau.t -= 1; cau.dir *= -1; const k = cau.dir > 0 ? cau.d : cau.e; if (k) k.kick = 0.25; if (++cau.hits % 13 === 0) cheer(cau.dir > 0 ? cau.e : cau.d); }
    const from = cau.dir > 0 ? D : E, to = cau.dir > 0 ? E : D, s = cau.t, gy = (cau.d ? cau.d.y0 : groundY(C[0], C[1]));
    _q.lerpVectors(from, to, s); shuttle.position.set(_q.x, gy + 0.45 + 4 * 2.15 * s * (1 - s), _q.z);
    shuttle.rotation.set(0, 0, 0); shuttle.rotation.x = s < 0.5 ? Math.PI * (0.5 - s) * 0.6 : 0;   // lên thì nghiêng, rơi thì chúc đế xuống
    for (const k of [cau.d, cau.e]) if (k) { if (k.kick > 0) k.kick -= dt; k.model.position.y = k.y0 + Math.max(0, Math.sin(Math.max(0, k.kick) / 0.25 * Math.PI)) * 0.18; }

    const dg = GC ? Math.hypot(GC[0] - p.x, GC[1] - p.z) : 1e9, dc = CH ? Math.hypot(CH[0] - p.x, CH[1] - p.z) : 1e9, dl = LB ? Math.hypot(LB[0] - p.x, LB[1] - p.z) : 1e9;
    for (const [k, dd, g] of [['group', dg, gG], ['chase', dc, gC], ['lunch', dl, gL]]) { if (lazy[k] && dd < 89) { lazy[k](); lazy[k] = null; } g.visible = dd < NEAR; }
    // nhóm nói chuyện: mỗi 1,3–3,4 s 1 bạn làm cử chỉ, bạn kế bên gật/cười theo; xa > 34 m thì thôi (không ai thấy)
    if (group.kids.length === 3 && dg < 34 && (group.t -= dt) <= 0) {
      group.t = 1.3 + Math.random() * 2.1; const sp = group.kids[group.who = (group.who + 1 + (Math.random() < 0.3)) % 3], ls = group.kids[(group.who + 1) % 3];
      gest(sp, ['talk', 'talk', 'laugh', 'nod'][(Math.random() * 4) | 0]); if (Math.random() < 0.55) ls.gAt = t + 0.7;
    }
    for (const k of group.kids) if (k.gAt && t >= k.gAt) { k.gAt = 0; gest(k, Math.random() < 0.6 ? 'nod' : 'laugh'); }
    if (dg < 13) for (const k of group.kids) { const sp = group.kids[group.who]; lookAtTarget(k, k === sp ? (dg < 4 ? p : null) : sp.model.position, k.st, dt); }
    // người chơi vẫy / chào gần các bạn sân trường (≤ 8 m) → bạn gần nhất vẫy lại
    const pe = ctx.playerEmote; if (pe && pe.t > (group.pe || 0) && performance.now() - pe.t < 1500) { group.pe = pe.t; if (/wave|cheer|hello|hi|heart/.test(pe.name)) for (const k of group.kids) { const dk = Math.hypot(k.model.position.x - p.x, k.model.position.z - p.z); if (dk < 8) { k.model.rotation.y = Math.atan2(p.x - k.model.position.x, p.z - k.model.position.z); gest(k, 'wave'); } } }
    // đuổi bắt: góc chạy trên elip, tốc độ 3,2–3,6 m/s (bạn đuổi +8 %); bắt được → bạn bị bắt dừng cười 1,6 s rồi thành người đuổi
    if (chase.kids.length === 3 && dc < 55) {
      const it = chase.kids[chase.it];
      for (const k of chase.kids) {
        if (k.wait > 0) { k.wait -= dt; if (k.wait <= 0) k.anim.play(k.set.run, 0.2); continue; }
        const v = (k === it ? 3.6 : 3.2 + (chase.kids.indexOf(k) % 2) * 0.2) * (1 + 0.1 * Math.sin(t * 0.7 + k.th)), r = Math.hypot(Math.sin(k.th) * EA, Math.cos(k.th) * EB);
        k.th += v * dt / r; const [x, z] = ell(k.th), dx = -Math.sin(k.th) * EA, dz = Math.cos(k.th) * EB;
        k.model.position.set(x, groundY(x, z), z); k.model.rotation.y = Math.atan2(dx, dz); const ra = k.anim.actions[k.set.run]; if (ra) ra.timeScale = v / (1.65 * KID_H) * 1.2;
      }
      if (it.wait <= 0 || it.wait === undefined) for (const k of chase.kids) if (k !== it && !(k.wait > 0) && Math.abs(Math.atan2(Math.sin(k.th - it.th), Math.cos(k.th - it.th))) < 0.16) { k.wait = 1.6; emote(k, k.st, 'laugh'); chase.it = chase.kids.indexOf(k); it.th += 0.9; break; }
    }
    // ăn trưa: hộp cơm chỉ hiện 11h–13h; 2 bạn quay đầu nói chuyện với nhau
    if (lunch.boxes.length) { const on = h > 11 && h < 13; for (const b of lunch.boxes) b.visible = on; }
    if (dl < 13) for (const k of lunch.kids) lookAtTarget(k, k.other && Math.sin(t * 0.6) > -0.3 ? k.other.model.position : dl < 3 ? p : null, k.st, dt);
    if (d < 10) fact(Math.hypot(R[0] - p.x, R[1] - p.z) < Math.hypot(C[0] - p.x, C[1] - p.z) ? 'rope' : 'cau', Math.hypot(R[0] - p.x, R[1] - p.z) < Math.hypot(C[0] - p.x, C[1] - p.z) ? FACT.rope : FACT.cau);
  }
  return { update, root, spots: { rope: R, cau: C, group: GC, chase: CH, lunch: LB }, kids, group, chase, lunch };
}
