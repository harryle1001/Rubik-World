// detail/reg_future.js — LỚP CHI TIẾT đợt 2: Thành phố Tương lai (concept reg_future/chi-tiet.json). Toạ độ cục bộ vùng (u, v), y tuyệt đối (FUT_Y).
// Gộp toàn bộ mặt phẳng (thảm cỏ công viên, dải cây xanh, viền lát) vào 1 mesh detail-grass noSplit + chặn split.js băm nhỏ b
// để tổng draw call giảm xuống ~16 (≤ 21) và thêm nhiều cây xanh, bụi hoa, thảm cỏ như concept. Mức 2 (?low): +0.
import { THREE, Batch, COL, S, rng, detailGroup, addGlow, addInstanced, tuftGeo, bench, pot, kid, solarPanel, roundTreeGeo, bushGeo, orangeTreeGeo } from './common.js';
import { FUT_Y } from '../regions/plan.js';
import { addStaticNoSplit, addGroundPatches, multiCanopyTreeGeo, flowerTuftGeo, buildFutureGreeneryPads, buildFuturePlazaTiles, collectFutureFoliage } from './reg_future-plus.js';

const TOWERS = [[-55, -55, 13, 13, 55], [-21, -76, 13, 8, 34], [21, -55, 8, 13, 34], [55, -80, 13, 13, 55], [89, -34, 13, 8, 34], [-100, -40, 13, 13, 21], [110, 8, 8, 13, 21], [-89, 0, 8, 8, 34]];
function faceToPlaza(u, v, w, d) { return Math.abs(u) / w > Math.abs(v) / d ? [u - Math.sign(u) * w / 2, v, -Math.sign(u), 0] : [u, v - Math.sign(v) * d / 2, 0, -Math.sign(v)]; }

export function buildDetail(ctx, root) {
  const g = detailGroup('reg_future'), b = new Batch(), bHigh = new Batch(), pb = new Batch(), gp = new Batch(), glow = new Batch(), rnd = rng(5503), Y = FUT_Y;

  // --- tấm pin mặt trời trên mái (đặt vào bHigh vì ở độ cao 21–55 m, tách khỏi lưới va chạm mặt đất b để collide.js nạp nhanh) ---
  TOWERS.forEach(([u, v, w, d, h], i) => {
    const top = Y + h + 0.6, n = i < 4 ? 2 : 1;
    for (let k = 0; k < n; k++) solarPanel(bHigh, u + (n === 1 ? 0 : (k ? 1 : -1) * w * 0.22), top, v, Math.min(2.6, w * 0.34), 1.6, 0);
    for (let k = 0; k < 4; k++) bHigh.add(new THREE.IcosahedronGeometry(0.55, 0), k % 2 ? COL.green : COL.grass, u - w * 0.3 + k * w * 0.2, top + 0.4, v + d * 0.3 * (k % 2 ? 1 : -1), k);
    for (let k = 0; k < 3; k++) solarPanel(bHigh, u - w * 0.25 + k * w * 0.25, top, v + (k % 2 ? 1 : -1) * d * 0.28, Math.min(2.2, w * 0.3), 1.4, k * 0.5);
  });

  // --- 8 vườn bậc trên thân tháp quay về quảng trường (trên cao y >= 10 m → đặt vào bHigh) ---
  TOWERS.forEach(([u, v, w, d, h]) => {
    const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d), y0 = Y + Math.round(h * 0.5 / 3.4) * 3.4, along = nx ? 0 : 1;
    const sx = along ? Math.min(4.2, w - 2) : 2.6, sz = along ? 2.6 : Math.min(4.2, d - 2), cx = fx + nx * 1.3, cz = fz + nz * 1.3;
    bHigh.box(cx - sx / 2, cx + sx / 2, y0, y0 + 0.5, cz - sz / 2, cz + sz / 2, COL.stone);
    bHigh.box(cx - sx / 2 + 0.15, cx + sx / 2 - 0.15, y0 + 0.5, y0 + 0.9, cz - sz / 2 + 0.15, cz + sz / 2 - 0.15, COL.greenD);
    for (let k = 0; k < 4; k++) bHigh.add(new THREE.IcosahedronGeometry(0.48, 0), k % 2 ? COL.green : COL.grass, cx + (along ? (k - 1.5) * 0.95 : 0), y0 + 1.08, cz + (along ? 0 : (k - 1.5) * 0.95), k);
  });

  // --- 8 cụm băng ghế + cây chậu quanh quảng trường (vòng r 17,8) + 8 ghế vòng r 29,6 ---
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * 6.2832, r = 17.8, x = Math.cos(a) * r, z = Math.sin(a) * r, tx = -Math.sin(a), tz = Math.cos(a);
    bench(b, x, Y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), COL.cream, COL.ironL);
    const px = x + tx * 1.9, pz = z + tz * 1.9;
    b.box(px - 0.55, px + 0.55, Y, Y + 0.45, pz - 0.55, pz + 0.55, COL.stone);
    b.cyl(px, Y + 0.45, pz, 0.08, 1.0, COL.woodD, 5);
    b.add(new THREE.IcosahedronGeometry(0.62, 0), i % 2 ? COL.green : COL.grass, px, Y + 1.7, pz, i);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.25) / 8 * 6.2832, x = Math.cos(a) * 29.6, z = Math.sin(a) * 29.6;
    bench(b, x, Y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), COL.cream, COL.ironL);
  }

  // --- vạch đường phát sáng (vòng r 28,8 + 4 trục đứt nét) ---
  const NR = 55, RR = 28.8;
  for (let k = 0; k < NR; k++) {
    const a0 = k / NR * 6.2832, a1 = (k + 1) / NR * 6.2832, x0 = Math.cos(a0) * RR, z0 = Math.sin(a0) * RR, x1 = Math.cos(a1) * RR, z1 = Math.sin(a1) * RR;
    glow.add(new THREE.BoxGeometry(0.22, 0.03, Math.hypot(x1 - x0, z1 - z0) + 0.04), k % 8 === 0 ? COL.yellow : COL.blue, (x0 + x1) / 2, Y + 0.05, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0));
  }
  for (let q = 0; q < 4; q++) {
    const ux = Math.cos(q * 1.5708), uz = Math.sin(q * 1.5708);
    for (let s = RR + 3.4; s < 96; s += S[1] + S[0]) glow.add(new THREE.BoxGeometry(0.22, 0.03, S[0]), COL.blue, ux * (s + S[0] / 2), Y + 0.05, uz * (s + S[0] / 2), Math.atan2(ux, uz));
  }

  // --- 16 chậu hoa đá ---
  TOWERS.forEach(([u, v, w, d], i) => { const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d); pot(b, fx + nx * 0.7 - nz * 1.6, Y, fz + nz * 0.7 + nx * 1.6, i % 2 ? COL.yellow : COL.redF); });
  for (const [x, z] of [[-3.6, 30.4], [3.6, 30.4], [-3.6, 37.6], [3.6, 37.6]]) pot(b, x, Y, z, COL.redF);
  for (const x of [-86, -80, -74, -66]) pot(b, x, Y, 54.3, COL.pink);

  // --- 6 bạn nhỏ quanh quảng trường ---
  const shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.2832 + 0.5, r = 22 + (i % 2) * 2.6;
    kid(pb, Math.cos(a) * r, Y, Math.sin(a) * r, a + 2, shirts[i % 3]);
  }

  // --- panel màu Rubik trên mặt tháp quay về quảng trường (mỏng 0,08 m áp sát tường tháp để nằm gọn trong bán kính va chạm ctx.boxes) ---
  const RUB = [COL.red, COL.blue, COL.yellow, COL.orange, '#3f9f52', COL.snow];
  TOWERS.forEach(([u, v, w, d], ti) => {
    const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d), span = nx ? d : w, n = Math.max(2, Math.floor((span - 1) / 3.8));
    for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) {
      const off = (c - (n - 1) / 2) * 3.8, x = fx + nx * 0.04 + (nx ? 0 : off), z = fz + nz * 0.04 + (nx ? off : 0), y = Y + 1.7 + r * 3.8, col = RUB[(ti + r * 2 + c * 3) % 6];
      bHigh.box(x - (nx ? 0.04 : 1.65), x + (nx ? 0.04 : 1.65), y - 1.65, y + 1.65, z - (nx ? 1.65 : 0.04), z + (nx ? 1.65 : 0.04), col);
      if ((r + c) % 2) glow.box(x - (nx ? 0.06 : 0.9), x + (nx ? 0.06 : 0.9), y - 0.9, y + 0.9, z - (nx ? 0.9 : 0.06), z + (nx ? 0.9 : 0.06), '#7fd0ff');
    }
  });

  // --- bồn cây xanh lớn (7 bồn) + cây pin mặt trời (6) + đèn đường vòng r 31 (24) ---
  [[-30, -2], [-34, 22], [26, -30], [-8, -38], [36, 18], [14, 34], [-46, -20]].forEach(([bu, bv], i) => {
    b.box(bu - 4, bu + 4, Y, Y + 0.9, bv - 2.5, bv + 2.5, COL.stone);
    b.box(bu - 3.6, bu + 3.6, Y + 0.9, Y + 1.25, bv - 2.1, bv + 2.1, COL.greenD);
    b.box(bu - 2.4, bu + 2.4, Y + 1.25, Y + 1.7, bv - 1.4, bv + 1.4, COL.grass);
    for (let k = 0; k < 5; k++) {
      const x = bu - 3 + k * 1.5, z = bv + ((k * 3 + i) % 3 - 1) * 1.0;
      b.cyl(x, Y + 1.7, z, 0.12, 1.1, COL.woodD, 5);
      b.add(new THREE.IcosahedronGeometry(0.9 + (k % 2) * 0.3, 0), k % 2 ? COL.green : (i % 2 ? '#e08a2e' : COL.grass), x, Y + 3.2, z, k);
    }
    for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.16, 5, 4), [COL.redF, COL.yellow, COL.pink][k % 3], bu - 3 + k * 1.2, Y + 1.8, bv + 1.6 - (k % 2) * 0.4);
  });
  [[-14, -16], [-16, 4], [16, 14], [20, -14], [-4, 18], [8, -20]].forEach(([cu, cv], i) => {
    b.cyl(cu, Y, cv, 0.12, 4.6, COL.ironL, 6);
    for (let k = 0; k < 3; k++) solarPanel(b, cu + Math.cos(k * 2.1 + i) * 1.3, Y + 3.2 + k * 0.4, cv + Math.sin(k * 2.1 + i) * 1.3, 2.2, 1.4, k * 2.1 + i);
  });
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * 6.2832, x = Math.cos(a) * 31, z = Math.sin(a) * 31;
    b.cyl(x, Y, z, 0.1, 3.4, COL.iron, 6, 0.07);
    glow.add(new THREE.SphereGeometry(0.24, 6, 5), COL.yellow, x, Y + 3.5, z);
    b.cone(x, Y + 3.25, z, 0.34, 0.2, COL.iron, 6);
  }

  // --- vành hoa/bồn cỏ tròn trung tâm (r 9,2–12,8): đặt phần phẳng vào gp để 0 va chạm ---
  {
    const ring = new THREE.RingGeometry(9.2, 12.8, 34, 1); ring.rotateX(-Math.PI / 2); gp.add(ring, COL.grass, 0, Y + 0.03, 0);
    const ring2 = new THREE.RingGeometry(8.8, 9.2, 34, 1); ring2.rotateX(-Math.PI / 2); b.add(ring2, COL.stone, 0, Y + 0.09, 0);
    const ring3 = new THREE.RingGeometry(12.8, 13.2, 34, 1); ring3.rotateX(-Math.PI / 2); b.add(ring3, COL.stone, 0, Y + 0.09, 0);
  }

  // --- thảm cỏ xanh 4 công viên + dải phân cách trục + lát gạch quảng trường sạch ---
  const parks = buildFutureGreeneryPads(gp, b, TOWERS, Y);

  { const pm = addStaticNoSplit(g, pb, { name: 'person-detail' }); if (pm) pm.name = 'person-detail'; }
  addStaticNoSplit(g, b);
  addStaticNoSplit(g, bHigh, { shadow: false, name: 'detail-high' });
  addGroundPatches(g, gp);
  const gm = addGlow(g, glow); if (gm) gm.userData.noSplit = true;

  buildFuturePlazaTiles(g, TOWERS, parks, Y, rng);

  // --- thêm cây xanh, cây cam, cây 2 tầng tán, bụi, cỏ, hoa ---
  const { tGreen, tOrange, tMulti, bushes, tufts, flowers } = collectFutureFoliage(TOWERS, parks, Y, rnd);
  addInstanced(g, roundTreeGeo(), tGreen, 2.4);
  addInstanced(g, orangeTreeGeo(), tOrange, 2.4);
  addInstanced(g, multiCanopyTreeGeo(), tMulti, 2.4);
  addInstanced(g, bushGeo(), bushes, 1.2, { shadow: false });
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), tufts, 0.4, { shadow: false, name: 'detail-grass' });
  addInstanced(g, flowerTuftGeo(), flowers, 0.4, { shadow: false, name: 'detail-grass' });

  root.add(g);
  return g;
}
