// detail/destiny.js — Rừng Thiên Định: lớp chi tiết đợt 2 (concept destiny/chi-tiet.json). Mốc từ destiny-plan.js: tâm thung lũng O, cây Thiên Định tại O, hồ gương LAKE, lối mòn TRAIL.
// Thêm: 24 nấm phát sáng + 8 đá tiên phát sáng (1 mesh tự sáng) · 10 chuông gió treo tán cây ước · 14 ruy băng dài dưới tán · 8 chậu hoa đá · dương xỉ/rêu ×40 (Instanced).
// Bỏ: cầu treo dây (đã có cầu khỉ BRIDGE nối 2 mỏm đá), học sinh nhỏ (khu rừng ẩn, không hợp). Cây ước nguyện đã có sẵn (chỉ thêm ruy băng + chuông).
import * as THREE from 'three';
import * as P from '../destiny-plan.js';
<<<<<<< HEAD
import { createDetail, C, fernGeo, tuftGeo, pot, roundTree, pineTree, bushCluster, grassPatches, wildflowerPatch } from './kit-n2.js';
=======
import { createDetail, C, fernGeo, pot } from './kit-n2.js';
import { addDestinyPlus } from './destiny-plus.js';
>>>>>>> antigravity/20261206-204757-thi-cong-rubik-3d-dot2-mat-do-zd-gpu

const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const trailD = (x, z) => { let m = 1e9; for (let i = 1; i < P.TRAIL.length; i++) m = Math.min(m, segD(x, z, P.TRAIL[i - 1], P.TRAIL[i])); return m; };

export function buildDetail(ctx, root) {
  const [OX, OZ] = P.O, ty = ctx.terrain.heightAt(OX, OZ);
  const inBowl = (x, z, r) => Math.hypot(x - OX, z - OZ) < 33 - r;
  const avoid = (x, z, r) => Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.r + 1.5 + r || Math.hypot(x - OX, z - OZ) < 2.6 + r || Math.hypot(x - (OX + 5.4), z - (OZ - 0.9)) < 1.8 + r || trailD(x, z) < 1.4 + r || P.WALLS.some(w => segD(x, z, [w[0], w[1]], [w[2], w[3]]) < 0.7 + r);
  const d = createDetail(ctx, 'destiny', 20261211, { avoid }), { b, glow, rnd, H } = d;
  const hOK = (x, z) => H(x, z) > 3.2;   // trên sàn thung lũng / cao nguyên, không rơi xuống biển
  const safeTree = (x, z) => hOK(x, z) && trailD(x, z) > 4.6 && Math.hypot(x - P.LAKE.x, z - P.LAKE.z) > P.LAKE.r + 2.8 && Math.hypot(x - P.FALL.x, z - P.FALL.z) > 5.0 && Math.hypot(x - P.CAVE.x1, z - P.CAVE.z) > 4.8 && Math.hypot(x - P.BRIDGE[0][0], z - P.BRIDGE[0][1]) > 4.0 && Math.hypot(x - P.BRIDGE[1][0], z - P.BRIDGE[1][1]) > 4.0;
  const sampleAny = () => rnd() < 0.65 ? [OX + Math.cos(rnd() * Math.PI * 2) * d.r2(4, 32), OZ + Math.sin(rnd() * Math.PI * 2) * d.r2(4, 32)] : [d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3), d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3)];
  const inArea = (x, z, r = 0.5) => inBowl(x, z, r) || P.onPlateau(x, z, -1.5);

  // 1) nấm phát sáng ×24 (tím/lam/cam, cao ~0,5 m): quanh gốc cây ước (r 5–14) và chân vách (r 24–31)
  { const cols = ['#b06bff', '#3d7bff', '#ff8a2b'], capG = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0, n = 0; n < 24 && i < 400; i++) {
      const a = rnd() * Math.PI * 2, r = i % 3 ? d.r2(5, 14) : d.r2(24, 31), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
      if (!hOK(x, z) || !inBowl(x, z, 0.5) || !d.free(x, z, 0.5)) continue; d.claim(x, z, 0.5); n++;
      const y = H(x, z) - 0.03, s = d.r2(0.8, 1.35), col = cols[n % 3];
      for (let k = 0; k < (n % 3 === 0 ? 3 : 2); k++) { const kx = x + Math.cos(k * 2.3) * 0.22 * s, kz = z + Math.sin(k * 2.3) * 0.22 * s, ks = s * (1 - k * 0.22);
        glow.cyl(0.05 * ks, 0.07 * ks, 0.3 * ks, kx, y, kz, '#f4efe0', 5); glow.push(capG.clone(), col, kx, y + 0.3 * ks, kz, 0, 0, 0, 0.2 * ks, 0.15 * ks, 0.2 * ks); glow.ball(0.035 * ks, kx + 0.07 * ks, y + 0.4 * ks, kz, '#ffffff'); }
    }
  }
  // 2) đá tiên phát sáng ×8 (0,4 × 0,6 × 0,4) quanh cây ước nguyện, vòng 4,2 / 6,8 m: thân đá + ký hiệu sáng
  for (let i = 0, n = 0; n < 8 && i < 60; i++) {
    const a = n / 8 * Math.PI * 2 + 0.4 + (i > 8 ? rnd() : 0), r = n % 2 ? 6.8 : 4.2, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (!d.free(x, z, 0.6)) continue; d.claim(x, z, 0.6); n++;
    const y = H(x, z) - 0.05, col = n % 2 ? '#b06bff' : '#3d7bff';
    b.push(new THREE.DodecahedronGeometry(1, 0), '#7d7886', x, y + 0.32, z, a * 3, 0.1, 0, 0.26, 0.4, 0.22);
    glow.box(0.16, 0.2, 0.05, x - Math.cos(a) * 0.2, y + 0.38, z - Math.sin(a) * 0.2, col, -a + Math.PI / 2); glow.ball(0.07, x, y + 0.72, z, col);
    ctx.colliders && ctx.colliders.push({ x, z, r: 0.55, dst: 1 });
  }
  // 3) chuông gió ×10 treo tán cây ước (cách gốc 3–7 m, cao 6,2 m): dây + nắp + 3 ống vàng/trắng + cánh gió
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39996 + 0.7, r = 3 + (i % 4) * 1.15, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 6.0 + (i % 3) * 0.28;
    b.cyl(0.012, 0.012, 0.9, x, y + 0.2, z, C.woodD, 3); b.cone(0.16, 0.12, x, y, z, C.brass, 6);
    for (let k = 0; k < 3; k++) { const aa = k * 2.1, tx = x + Math.cos(aa) * 0.1, tz = z + Math.sin(aa) * 0.1; b.cyl(0.03, 0.03, 0.55 - k * 0.1, tx, y - 0.58 + k * 0.1, tz, k % 2 ? C.white : C.yellow, 5); }
    b.box(0.1, 0.14, 0.01, x, y - 0.72, z, C.red);
  }
  // 4) ruy băng dài ×14 dưới tán cây ước (đỏ/vàng/lam/xanh), dài 1,6 m, xoay theo từng dải
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996 + 0.2, r = 2.4 + 4.6 * Math.sqrt((i + 0.5) / 14), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, col = [C.red, C.yellow, C.blue, C.rubikG][i % 4];
    b.box(0.13, 1.6, 0.02, x, ty + 5.7 - (i % 3) * 0.25, z, col, a); b.box(0.13, 0.12, 0.02, x, ty + 5.58 - (i % 3) * 0.25, z, C.white, a);
  }
  // 5) chậu hoa đá ×8: quanh bệ lời ước và bia danh ngôn
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    for (let i = 0; i < 40 && n < 8; i++) { const a = rnd() * Math.PI * 2, r = d.r2(4, 12), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (!d.free(x, z, 0.4)) continue; d.claim(x, z, 0.4); pot(b, x, H(x, z) - 0.02, z, cols[n++ % 4]); ctx.colliders && ctx.colliders.push({ x, z, r: 0.45, dst: 1 }); } }
  // 6) dương xỉ/rêu ×40 (Instanced) ở gốc cây và mép lối mòn thung lũng
<<<<<<< HEAD
  { const items = []; for (let i = 0; i < 300 && items.length < 40; i++) { const a = rnd() * Math.PI * 2, r = d.r2(3, 30), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (hOK(x, z) && d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.2, 1.8), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } }
    d.inst(fernGeo(), items, 1.8); }
  // ===== VÒNG 2: mật độ =====
  // nấm sáng thêm ×30 (tới 54), đá tiên +6
  { const cols = ['#b06bff', '#3d7bff', '#ff8a2b'], capG = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0, n = 0; n < 30 && i < 500; i++) { const a = rnd() * Math.PI * 2, r = d.r2(4, 31), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
      if (!hOK(x, z) || !inBowl(x, z, 0.5) || !d.free(x, z, 0.5)) continue; d.claim(x, z, 0.5); n++;
      const y = H(x, z) - 0.03, s = d.r2(1.0, 1.7), col = cols[n % 3]; for (let k = 0; k < 3; k++) { const kx = x + Math.cos(k * 2.3) * 0.25 * s, kz = z + Math.sin(k * 2.3) * 0.25 * s, ks = s * (1 - k * 0.2);
        glow.cyl(0.05 * ks, 0.07 * ks, 0.3 * ks, kx, y, kz, '#f4efe0', 5); glow.push(capG.clone(), col, kx, y + 0.3 * ks, kz, 0, 0, 0, 0.22 * ks, 0.16 * ks, 0.22 * ks); } } }
  for (let i = 0, n = 0; n < 6 && i < 80; i++) { const a = rnd() * Math.PI * 2, r = d.r2(8, 28), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (!hOK(x, z) || !d.free(x, z, 0.6)) continue; d.claim(x, z, 0.6); n++; const y = H(x, z) - 0.05, col = n % 2 ? '#b06bff' : '#3d7bff';
    b.push(new THREE.DodecahedronGeometry(1, 0), '#7d7886', x, y + 0.32, z, a * 3, 0.1, 0, 0.26, 0.4, 0.22); glow.box(0.16, 0.2, 0.05, x, y + 0.4, z - 0.2, col); glow.ball(0.07, x, y + 0.72, z, col); }
  // ===== VÒNG 3: cây tán lớn, nấm lớn phát sáng, ruy băng/đèn tán cây & lối vào, thảm rêu/dương xỉ nhìn rõ từ trên cao =====
  // thêm 14 ruy băng ngoài tán cây ước + 10 đèn lồng phát sáng treo tán và 2 bên lối vào hang / khe đá
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996 + 1.1, r = 5.2 + 3.6 * Math.sqrt((i + 0.5) / 14), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, col = [C.red, C.yellow, C.blue, C.rubikG, C.orange, '#b06bff'][i % 6];
    b.box(0.16, 1.9, 0.03, x, ty + 5.6 - (i % 3) * 0.28, z, col, a); b.box(0.16, 0.14, 0.03, x, ty + 5.45 - (i % 3) * 0.28, z, C.white, a);
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.35, r = 5.8 + (i % 2) * 1.4, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 4.9 + (i % 3) * 0.35;
    b.cyl(0.018, 0.018, 1.1, x, y, z, C.woodD, 4); glow.ball(0.22, x, y - 0.12, z, '#ffe3a0');
  }
  for (const [lx, lz] of [[P.CAVE.x1 - 2.2, P.CAVE.z - 4.4], [P.CAVE.x1 - 2.2, P.CAVE.z + 4.4], [P.RAMP.x - 4.0, P.RAMP.z0 - 1.8], [P.RAMP.x + 4.0, P.RAMP.z0 - 1.8]]) {
    const y = H(lx, lz); if (y > 0.5) { b.cyl(0.08, 0.11, 2.6, lx, y - 0.05, lz, C.woodD, 6); b.box(0.45, 0.08, 0.08, lx, y + 2.45, lz, C.woodD); glow.ball(0.24, lx, y + 2.22, lz, '#ffe3a0'); }
  }
  // 14 cụm nấm lớn phát sáng (tán 0,45–0,72 m, cam/tím/lam) quanh bờ hồ, gốc cây và miệng hang
  { const cols = ['#ff8a2b', '#b06bff', '#3d7bff', '#ff5ea8'], capG = new THREE.SphereGeometry(1, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0, n = 0; n < 14 && i < 240; i++) {
      const [x, z] = sampleAny();
      if (!hOK(x, z) || !inArea(x, z, 1.2) || trailD(x, z) < 2.0 || !d.free(x, z, 1.0)) continue;
      d.claim(x, z, 1.0); n++;
      const y = H(x, z) - 0.04, s = d.r2(1.2, 1.75), col = cols[n % 4];
      for (let k = 0; k < 2; k++) {
        const kx = x + (k ? 0.52 * s : 0), kz = z + (k ? 0.34 * s : 0), ks = k ? s * 0.68 : s;
        b.cyl(0.11 * ks, 0.15 * ks, 0.65 * ks, kx, y, kz, '#f4efe0', 6);
        glow.push(capG.clone(), col, kx, y + 0.62 * ks, kz, 0, 0, 0, 0.44 * ks, 0.28 * ks, 0.44 * ks);
        glow.ball(0.08 * ks, kx + 0.15 * ks, y + 0.8 * ks, kz, '#ffffff');
      }
    }
  }
  // mảng rêu/cỏ rừng lớn (pads) + thảm hoa tiên ×8
  grassPatches(d, () => { const p = sampleAny(); return inArea(p[0], p[1], 2.5) && hOK(p[0], p[1]) && trailD(p[0], p[1]) > 2.2 ? p : null; }, 22, 2.4, 4.3, [C.forest, C.green, C.greenL, '#5aa878']);
  for (let i = 0, n = 0; i < 140 && n < 8; i++) {
    const [x, z] = sampleAny();
    if (hOK(x, z) && inArea(x, z, 2.0) && trailD(x, z) > 2.4 && d.free(x, z, 1.8)) {
      d.claim(x, z, 1.8); wildflowerPatch(d, x, z, d.r2(1.4, 2.0), ['#b06bff', C.white, C.yellow, C.flowerPink]); n++;
    }
  }
  // cây tán lớn (xanh đậm, bạc hà, vàng thu) ×10 + thông ×8 đặt ở vành ngoài (r 24–33 m) và cao nguyên, chừa hướng camera đông nam để không che hồ gương & cây ước
  { const treeCols = [C.greenD, '#9fe0b8', C.yellow, C.forest];
    const rimSpot = () => rnd() < 0.7 ? [OX + Math.cos(rnd() * Math.PI * 2) * d.r2(24, 32), OZ + Math.sin(rnd() * Math.PI * 2) * d.r2(24, 32)] : [d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3), d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3)];
    const camClear = (x, z) => !(x > OX + 2 && z > OZ + 2 && Math.hypot(x - OX, z - OZ) < 34);
    for (let i = 0, n = 0; i < 240 && n < 10; i++) {
      const [x, z] = rimSpot();
      if (inArea(x, z, 2.2) && camClear(x, z) && safeTree(x, z) && d.free(x, z, 2.5)) {
        d.claim(x, z, 2.5); const c1 = treeCols[n % 4];
        roundTree(b, x, H(x, z) - 0.1, z, d.r2(0.75, 1.0), c1, n % 2 ? c1 : C.greenL); n++;
      }
    }
    for (let i = 0, n = 0; i < 240 && n < 8; i++) {
      const [x, z] = rimSpot();
      if (inArea(x, z, 2.0) && camClear(x, z) && safeTree(x, z) && d.free(x, z, 2.3)) {
        d.claim(x, z, 2.3); pineTree(b, x, H(x, z) - 0.1, z, d.r2(0.75, 1.0), n % 2 ? C.greenD : C.forest, C.green); n++;
      }
    }
    for (let i = 0, n = 0; i < 200 && n < 10; i++) {
      const [x, z] = sampleAny();
      if (inArea(x, z, 1.5) && hOK(x, z) && trailD(x, z) > 2.2 && d.free(x, z, 1.4)) {
        d.claim(x, z, 1.4); bushCluster(b, x, H(x, z) - 0.05, z, d.r2(0.85, 1.2), n % 2 ? C.greenD : C.green, '#9fe0b8', n % 3 === 0 ? '#b06bff' : null); n++;
      }
    }
  }
  // dương xỉ & hoa dại phát sắc dày (itemR = 1.8)
  { const items = []; for (let i = 0; i < 900 && items.length < 180; i++) { const [x, z] = sampleAny(); if (hOK(x, z) && inArea(x, z, 0.5) && d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.4, 2.2), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } } d.inst(fernGeo(), items, 1.8);
    const fl = []; for (let i = 0; i < 600 && fl.length < 90; i++) { const [x, z] = sampleAny(); if (hOK(x, z) && inArea(x, z, 0.4) && d.free(x, z, 0.35)) { d.claim(x, z, 0.35); fl.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.3, 2.0), ry: rnd() * 6.28, col: [C.greenL, '#7dffd0', '#c9a3ff', C.yellow][fl.length % 4] }); } } d.inst(tuftGeo(), fl, 1.8); }
=======
  { const items = []; for (let i = 0; i < 300 && items.length < 40; i++) { const a = rnd() * Math.PI * 2, r = d.r2(3, 30), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (hOK(x, z) && d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.8, 1.4), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } }
    d.inst(fernGeo(), items, 0.55); }
  addDestinyPlus(ctx, d, { P, segD, trailD });
>>>>>>> antigravity/20261206-204757-thi-cong-rubik-3d-dot2-mat-do-zd-gpu
  return d.finish(root);
}
