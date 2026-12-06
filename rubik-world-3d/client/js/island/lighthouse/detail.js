// lighthouse/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Hải đăng Mũi Sóng (concept: antigravity-viec/ket-qua/…-nhom-n/mp_Hải_đăng_Mũi_Sóng).
// Thềm cỏ nhiều màu, hàng rào gỗ, luống hoa & bụi dày, cây nhỏ sườn đồi, cờ dây + khói nhà ông Bảy, đá ven bờ + viền bọt trắng quanh đảo & SKERRIES.
import { Detail, COL, TAU } from '../detail/kit-n3.js';
import { isleH, edgeR, PIER, STAIR, CRAG, Y0, toWorld } from './plan.js';
import { HOUSE, GARDEN, LINE, SKERRIES } from './build.js';

export function buildDetail(ctx, root) {
  const k = new Detail('hai-dang', 20261208), rnd = k.rnd, gy = (e, n) => isleH(e, n);
  const taken = [[0, 0, 6.4], [HOUSE.e, HOUSE.n, 6.5], [GARDEN.e, GARDEN.n, 4.6], [(LINE.e0 + LINE.e1) / 2, LINE.n, 3.8], [9.4, 3.6, 1.3], [9.5, -2.6, 1.1], [7.5, 1.2, 1.3], [CRAG.e, CRAG.n, CRAG.r + 1.5]];
  const free = (e, n, r) => taken.every(t => Math.hypot(t[0] - e, t[1] - n) > t[2] + r) && !(e > 5.0 && e < 47 && Math.abs(n) < 2.6 + r) && !(e > 14.0 && Math.abs(n) < 4.0);
  const take = (e, n, r) => taken.push([e, n, r]);
  const addCol = (e, n, r) => { if (ctx && ctx.colliders) { const [x, z] = toWorld(e, n); ctx.colliders.push({ x, z, r }); } };
  const out = (e, n) => Math.PI / 2 - Math.atan2(n, e);

  // 0 · thềm cỏ nhiều màu (cỏ tươi, đồng cỏ vàng nắng, cỏ đậm) phủ sườn đá xám + khoảng sân cát quanh bậc đá
  const patches = [
    [-10, -7, 7.5, 5.5, COL.grass], [-11, -1, 6.2, 4.8, COL.leaf], [-6, -15, 7.2, 5.0, COL.meadow],
    [8, 12, 7.2, 5.0, COL.grass], [13, -10, 6.0, 4.8, COL.leaf], [0, 14, 6.8, 5.0, COL.meadow],
    [-16, -12, 6.5, 5.2, COL.meadow], [-4, 19, 6.5, 4.5, COL.grassD], [11, 16, 5.8, 4.2, COL.meadow],
    [-19, -9, 6.0, 5.0, COL.grass], [2, -19, 6.2, 4.5, COL.grass], [16, 9, 5.2, 4.2, COL.meadow],
    [-12, 16, 6.2, 4.8, COL.leaf], [18, -7, 4.8, 4.0, COL.grass],
    [-6, 11, 5.5, 4.5, COL.grass], [-1, 19, 6.0, 4.5, COL.leaf], [5, 19, 5.5, 4.2, COL.meadow],
    [13, 14, 5.2, 4.0, COL.grass], [-12, -16, 5.8, 4.5, COL.leaf], [-16, -5, 5.5, 4.2, COL.meadow],
  ];
  patches.forEach(([e, n, rx, rz, c]) => k.patch(e, n, rx, rz, c, gy, 10, rnd() * TAU, 0.035));
  k.patch(10.5, 0, 4.8, 2.2, COL.sand, gy, 10, 0, 0.012);

  // 1 · cột đèn hải cảng (8): dọc lối đá bước dặm (4) và cầu tàu (4)
  const POLE = COL.ironD;
  for (const [e, n] of [[11.4, 2.3], [11.4, -2.3], [14.1, 2.3], [14.1, -2.3]]) { k.lamp(e, gy(e, n), n, 2.8, { pole: POLE, cap: COL.iron }); take(e, n, 0.4); addCol(e, n, 0.35); }
  for (const [e, n] of [[28.1, 1.4], [28.1, -1.4], [38.1, 1.4], [38.1, -1.4]]) k.lamp(e, PIER.y, n, 2.8, { pole: POLE, cap: COL.iron });

  // 2 · chậu hoa cẩm tú cầu (8) + luống hoa nhiều màu quanh tháp, nhà ông Bảy, sân trước
  const hyd = [COL.blue, COL.white, COL.green], hyd2 = [COL.purple, COL.blue, COL.green];
  [[5.95, 1.65], [5.95, -1.65], [6.15, 2.8], [6.15, -2.8]].forEach(([e, n], i) => { k.planter(e, gy(e, n), n, rnd() * TAU, 0.72, i % 2 ? hyd2 : hyd, rnd); take(e, n, 0.55); });
  [[2.9, -7.7], [4.5, -7.6], [6.9, -7.6], [8.4, -7.8]].forEach(([e, n], i) => { k.planter(e, Y0, n, rnd() * TAU, 0.66, i % 2 ? hyd : hyd2, rnd); take(e, n, 0.55); });
  for (const [e, n, rx, rz] of [[11.2, 4.5, 2.4, 1.6], [11.2, -4.5, 2.4, 1.6], [-7.5, -5.5, 2.6, 1.8], [-6.5, 6.2, 2.4, 1.8], [1.5, 7.2, 2.2, 1.6], [10.5, -13.5, 2.0, 1.4], [-1.5, -13.5, 2.2, 1.5], [15.5, 6.5, 2.0, 1.5]]) {
    k.flowerBed(e, n, rx, rz, gy, [COL.yellowF, COL.redF, COL.pink, COL.whiteF, COL.blue], 14);
  }

  // 3 · hàng rào gỗ thấp dọc mép sân nhìn ra biển & quanh sân nhà ông Bảy (soft ven vách, chừa lối đi ≥ 2,8 m)
  k.fence(7.6, 2.35, 14.8, 2.35, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(7.6, -2.35, 14.8, -2.35, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(14.8, 2.35, 16.5, 8.2, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(14.8, -2.35, 13.5, -7.6, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(1.2, -7.6, 1.2, -14.8, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(1.2, -14.8, 10.6, -14.8, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(10.6, -14.8, 10.6, -8.0, gy, 0.8, COL.wood, COL.woodD, 1.8, true);

  // 4 · ghế gỗ nghỉ chân (4) + bảng gỗ chỉ đường (2)
  [[-14.5, -8.5], [-4.2, -17], [14.8, -12.4], [15.6, 7.2]].forEach(([e, n]) => { const y = gy(e, n); take(e, n, 1.2); addCol(e, n, 0.65); k.frame(e, y - 0.02, n, out(e, n), () => k.bench(0, 0, 0, 0, 1.7, COL.wood, COL.woodD)); });
  k.signpost(14.6, Y0, 2.75, Math.PI / 2, 1.0, 2.1, COL.blue, COL.yellow); addCol(14.6, 2.75, 0.45);
  k.signpost(26.9, PIER.y, 1.95, Math.PI / 2, 1.0, 2.1, COL.blue, COL.yellow);

  // 5 · thùng dầu & cuộn dây + nhà ông Bảy (mái hiên gỗ, khói ống khói) + cọc neo cầu tàu + 2 thuyền neo
  const oil = (e, n, y) => { k.barrel(e, y, n, 0.34, 0.86, COL.red, COL.white); k.cyl(e, y + 0.86, n, 0.3, 0.05, COL.iron, 8); };
  oil(33.4, 1.0, PIER.y); oil(41.8, -1.0, PIER.y); oil(9.6, -8.4, Y0); oil(1.8, -8.6, Y0); oil(9.8, -9.5, Y0);
  const coil = (e, n, y) => { k.count('cuon-day'); for (let i = 0; i < 3; i++) k.cyl(e, y + i * 0.1, n, 0.38 - i * 0.03, 0.1, COL.rope, 10); k.cyl(e, y + 0.3, n, 0.13, 0.06, COL.rope, 8); };
  coil(31.4, -1.0, PIER.y); coil(43.8, 1.0, PIER.y);
  k.crate(36.6, PIER.y, 1.0, 0.3, 0.55); k.crate(10.2, Y0, -8.6, 0.5, 0.6); k.crate(2.1, Y0, -9.8, 0.2, 0.55);
  k.in('soft', () => {
    for (let i = 0; i < 5; i++) k.ico(HOUSE.e + 1.8 + i * 0.32, Y0 + 6.3 + i * 0.72, HOUSE.n - 0.6 - i * 0.18, 0.34 + i * 0.12, COL.white, 1.1, 0.85, 1.1, i);
  });
  for (const s of [-1, 1]) {
    const pts = []; for (let e = 27.5; e <= 44.5; e += 4.2) { k.bollard(e, PIER.y, s * 1.35, 0.72); pts.push([e, PIER.y + 0.56, s * 1.35]); }
    for (let i = 0; i < pts.length - 1; i++) k.rope(pts[i], pts[i + 1], 0.14, 5, 0.03, COL.rope);
  }
  k.frame(36.5, -0.05, 2.75, 0.28, () => { k.box(0, 0.08, 0, 0.9, 0.26, 2.3, COL.wood); k.box(0, 0.22, 0, 0.74, 0.06, 1.6, COL.woodL); k.box(0, 0.26, 0, 0.76, 0.06, 0.26, COL.woodD); });
  k.sailboat(33.5, -0.08, -4.4, 0.4, 3.2, COL.white, COL.red, COL.creamL);
  k.kayak(29.0, -0.02, 3.0, 0.6, COL.orange, COL.yellow);

  // 6 · tảng đá rêu ven biển (28) + đá bồi quanh 8 mỏm SKERRIES + viền bọt sóng trắng quanh đảo & mỏm đá
  { let n = 0, g = 0; while (n < 28 && g++ < 1100) { const a = rnd() * TAU, r = edgeR(a) - 3.2 + rnd() * 4.5, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 0.2 || y > 5.6 || !free(e, z, 1.4) || (e > 12 && Math.abs(z) < 5)) continue; take(e, z, 1.1); const sc = 0.85 + rnd() * 0.95; if (y > 1.0 && sc >= 0.7) addCol(e, z, sc * 0.68); k.rock(e, y - 0.14, z, sc, rnd() < 0.45 ? COL.rockM : COL.rock, rnd() < 0.8); n++; } }
  for (let i = 0; i < 3; i++) { const a = 0.8 + i * 2.1, e = Math.cos(a) * 5.9, z = Math.sin(a) * 5.9; if (free(e, z, 0.8)) { k.rock(e, Y0 - 0.1, z, 0.62 + 0.15 * i, COL.rockL, true); addCol(e, z, 0.55); } }
  SKERRIES.forEach(([e, n, s], i) => {
    k.rock(e + 0.8 * s, -0.25, n - 0.5 * s, 0.85 * s, COL.rockM, false);
    k.foamRing(e, n, () => 2.2 * s, 14, 0.95, 0.045);
  });
  k.foamRing(0, 0, a => { let r = edgeR(a) + 5; const ca = Math.cos(a), sa = Math.sin(a); while (r > 8 && gy(ca * r, sa * r) < 0.05) r -= 0.4; return r + 0.7; }, 44, 1.35, 0.045);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; k.foamArc(0, 0, 34, 34, a, a + 0.52, 0.85, 8, 0.04); }

  // 7 · cây nhỏ triền đồi (16) + 165 bụi cây InstancedMesh dày + 56 cỏ hoa dại + 8 hải âu bay trên cao
  { let n = 0, g = 0; while (n < 16 && g++ < 900) { const a = rnd() * TAU, r = 9 + rnd() * 15, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 2.4 || !free(e, z, 2.0) || Math.hypot(e - CRAG.e, z - CRAG.n) < CRAG.r + 1.0 || (e > 4 && e < 20 && Math.abs(z) < 5)) continue;
      take(e, z, 1.5); addCol(e, z, 0.45); const s = 0.8 + rnd() * 0.45;
      k.cyl(e, y - 0.08, z, 0.22 * s, 1.9 * s, COL.woodD, 6, 0.15 * s);
      k.in('canopy', () => { k.ico(e, y + 2.3 * s, z, 1.25 * s, n % 2 ? COL.leaf : COL.grass, 1.1, 0.85, 1.1, rnd() * 3); k.ico(e + 0.4 * s, y + 1.9 * s, z - 0.3 * s, 0.85 * s, COL.leafD, 1, 0.85, 1, rnd() * 3); }); n++; } }
  { let n = 0, g = 0; while (n < 56 && g++ < 900) { const a = rnd() * TAU, r = 6.5 + rnd() * 19, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 2.2 || !free(e, z, 0.7)) continue; take(e, z, 0.65); k.tuft(e, y - 0.03, z, 0.85 + rnd() * 0.48, [COL.yellowF, COL.whiteF, COL.pink, COL.redF]); n++; } }
  { let n = 0, g = 0; while (n < 165 && g++ < 1800) { const a = rnd() * TAU, r = 6.2 + rnd() * 20.5, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 1.8 || !free(e, z, 0.85) || (e > 4.5 && e < 17 && Math.abs(z) < 3.5)) continue; k.bush(e, y - 0.05, z, 0.85 + rnd() * 0.75, rnd() * TAU, n % 3 === 0 ? COL.leafD : n % 2 ? COL.leaf : COL.grass); n++; } }
  k.in('soft', () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, gx = Math.cos(a) * (15 + (i % 3) * 5), gz = Math.sin(a) * (15 + (i % 2) * 6), gy2 = 14 + (i % 4) * 2.5;
    k.tri3([gx, gy2, gz], [gx - 0.6, gy2 + 0.22, gz - 0.2], [gx - 0.2, gy2 + 0.04, gz + 0.25], COL.white);
    k.tri3([gx, gy2, gz], [gx + 0.6, gy2 + 0.22, gz - 0.2], [gx + 0.2, gy2 + 0.04, gz + 0.25], COL.white); } });

  // 8 · 3 dây cờ hội nối tháp – nhà ông Bảy – đầu bậc đá – vườn hoa
  { const A = [3.2, Y0 + 4.9, -6.9], B = [9.9, Y0 + 3.6, -6.8], C2 = [14.6, Y0 + 3.0, -2.5], D2 = [5.2, Y0 + 4.2, 1.9], E2 = [6.4, Y0 + 3.2, 8.2];
    k.cyl(A[0], Y0, A[2], 0.07, 4.9, COL.woodD, 5); k.cyl(B[0], Y0, B[2], 0.07, 3.6, COL.woodD, 5); k.cyl(E2[0], Y0, E2[2], 0.07, 3.2, COL.woodD, 5);
    k.bunting(A, B, 0.75, 12, [COL.red, COL.yellow, COL.blue, COL.green, COL.orange]);
    k.bunting(B, C2, 0.65, 10, [COL.yellow, COL.red, COL.blue, COL.orange]);
    k.bunting(D2, E2, 0.65, 10, [COL.red, COL.yellow, COL.blue, COL.green]); }
  return k.finish(root, { khu: 'hai-dang' });
}
void STAIR;
