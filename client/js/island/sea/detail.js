// sea/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Làng chài Vịnh Én (concept: antigravity-viec/ket-qua/…-nhom-n/mp_Làng_chài_Vịnh_Én).
// Quầy bạt, thúng cá, xe đẩy, biển cổng, dây đèn + cột đèn bến, lưới phơi, ghế, chậu dừa, thuyền thúng, đá tảng, 28 dừa InstancedMesh, thuyền neo dọc cầu & bọt sóng.
import { Detail, COL, TAU } from '../detail/kit-n3.js';
import { toW, DECK_Y, PIER_V, PIER_U0, PIER_U1, HOUSES } from './site.js';

export function buildDetail(ctx, root, V) {
  const H = ctx.terrain.heightAt, k = new Detail('lang-chai', 20261207), rnd = k.rnd;
  const gy = (u, v) => Math.max(0.02, H(...toW(u, v))), su = V.shoreU;
  const at = (u, v, y, ry, fn) => k.frame(-v, y, u, ry, fn);
  const P = (u, v) => [-v, u];
  const taken = [];
  const free = (u, v, r) => taken.every(t => Math.hypot(t[0] - u, t[1] - v) > t[2] + r) && !(u > -35 && u < -16.0 && v > -28.0 && v < -4.0) && !(v > -19.5 && v < -12.5 && u > -9.5);
  const take = (u, v, r) => taken.push([u, v, r]);
  const addCol = (u, v, r) => { if (ctx && ctx.colliders) { const [wx, wz] = toW(u, v); ctx.colliders.push({ x: wx, z: wz, r }); } };

  // 0 · mảng cát vàng sáng dọc bãi biển (làm rõ ranh cát-cỏ như concept) + mảng cỏ tươi trên đồi
  const hf = (x, z) => gy(z, -x);
  for (const [v, du, rx, rz, c] of [
    [-56, -2.5, 11, 3.6, COL.sand], [-38, -2.8, 12, 3.8, COL.sand], [-22, -3.2, 10, 3.4, COL.sand], [-4, -3.0, 12, 3.8, COL.sand], [14, -2.8, 11, 3.6, COL.sand],
    [-55, -18, 9, 7, COL.grass], [-38, -24, 10, 8, COL.leaf], [-12, -18, 9, 7, COL.grass], [14, -20, 9, 7, COL.leaf], [-62, -10, 8, 6, COL.meadow], [20, -10, 8, 6, COL.meadow],
  ]) {
    const u = su(v) + du, [x, z] = P(u, v); k.patch(x, z, rx, rz, c, hf, 10, 0, 0.025);
  }

  // 1 · quầy hàng mái bạt màu (9): dọc triền cỏ sát mép cát, mặt quầy quay ra vịnh
  const stalls = [
    [-58, -5.5, 0], [-51, -4.5, 3], [-44.5, -3.6, 1], [-33, -3.4, 2], [-21.6, -4.6, 3],
    [-11, -3.5, 0], [5.6, -4.6, 1], [11.5, -4.2, 2], [17.6, -4.8, 3],
  ], AW = [[COL.red, COL.white], [COL.yellow, COL.white], [COL.blue, COL.white], [COL.orange, COL.white]];
  stalls.forEach(([v, du, ci]) => {
    const u = su(v) + du, y = gy(u, v) - 0.04, [c1, c2] = AW[ci]; take(u, v, 2.0); addCol(u, v, 1.05);
    at(u, v, y, 0, () => {
      for (const sx of [-1, 1]) { k.cyl(sx * 1.1, 0, -0.8, 0.05, 2.2, COL.woodD, 5); k.cyl(sx * 1.1, 0, 0.8, 0.05, 1.8, COL.woodD, 5); }
      k.box(0, 0.55, 0.62, 2.1, 0.07, 0.62, COL.wood); k.box(0, 0.27, 0.62, 2.0, 0.54, 0.56, COL.woodL); k.box(0, 0.62, 0.62, 2.1, 0.02, 0.62, COL.woodD);
      k.in('cloth', () => { const n = 6; for (let i = 0; i < n; i++) { const x0 = -1.3 + i * 2.6 / n, x1 = x0 + 2.6 / n, col = i % 2 ? c2 : c1; k.quad([x0, 2.2, -0.9], [x1, 2.2, -0.9], [x1, 1.82, 1.12], [x0, 1.82, 1.12], col); k.quad([x0, 1.82, 1.12], [x1, 1.82, 1.12], [x1, 1.6, 1.12], [x0, 1.6, 1.12], col); } });
      k.in('glow', () => k.ball(0, 1.62, 0.95, 0.1, COL.glow, 1, 1.3, 1, 5));
      k.box(-0.55, 0.66, 0.62, 0.5, 0.08, 0.36, COL.blue); k.box(0.45, 0.68, 0.64, 0.4, 0.1, 0.3, COL.stoneL);
    });
  });
  // xe đẩy gỗ chở cá trên bãi cát (2)
  for (const [v, du, ry] of [[-12.5, -1.6, 0.4], [-35.5, -1.8, -0.5]]) {
    const u = su(v) + du, y = gy(u, v) - 0.02; take(u, v, 1.4); addCol(u, v, 0.75);
    at(u, v, y, ry, () => {
      k.box(0, 0.58, 0, 1.1, 0.34, 1.5, COL.wood); k.box(0, 0.76, 0, 0.96, 0.1, 1.32, COL.blue);
      for (const s of [-0.62, 0.62]) { k.cyl(s, 0.3, 0, 0.3, 0.08, COL.woodD, 8, 0.3, 0, 0, Math.PI / 2); k.bar([s * 0.6, 0.55, -0.75], [s * 0.6, 0.68, -1.3], 0.06, COL.woodD); }
    });
  }

  // 2 · thúng tre đựng cá (22): 2 thúng trước mỗi quầy (18) + 4 trên sàn nhà sàn
  const basket = (u, v, y, col = COL.bamboo, fish = COL.blue) => {
    k.count('thung-tre'); at(u, v, y, rnd() * TAU, () => { k.cyl(0, 0, 0, 0.3, 0.3, col, 9, 0.38); k.cyl(0, 0.27, 0, 0.4, 0.05, COL.woodD, 9); k.in('soft', () => { k.ball(0, 0.32, 0, 0.28, fish, 1, 0.35, 1, 6); k.ball(0.1, 0.38, 0.06, 0.12, COL.orange, 1.6, 0.5, 0.8, 5); }); });
  };
  stalls.forEach(([v, du], i) => { const u = su(v) + du + 1.9; basket(u, v - 0.8, gy(u, v - 0.8), i % 2 ? COL.straw : COL.bamboo, i % 2 ? COL.orange : COL.blue); basket(u + 0.2, v + 0.7, gy(u + 0.2, v + 0.7), COL.bamboo, COL.blue); });
  V.hutPos.slice(0, 4).forEach((h, i) => { const hv = HOUSES[h.i].v + (i % 2 ? -2.7 : 2.7); basket(h.su + 2.2, hv, 1.3, COL.straw, COL.orange); });

  // 3 · biển hiệu làng chài (1) ở cổng đầu cầu tàu: 2 cột cao 3,1 m, bảng xanh viền vàng có neo + sóng (không chữ → không thêm texture)
  { const u = PIER_U0 - 3.4, v = PIER_V + 4.4, y = gy(u, v) - 0.05; take(u, v, 2.2);
    at(u, v, y, Math.PI, () => {
      for (const s of [-1, 1]) { k.cyl(s * 1.45, 0, 0, 0.12, 3.1, COL.woodD, 6, 0.1); k.ball(s * 1.45, 3.12, 0, 0.14, COL.brass, 1, 1, 1, 5); }
      k.box(0, 2.2, 0, 3.0, 1.35, 0.2, COL.wood); k.box(0, 2.2, -0.12, 2.74, 1.12, 0.06, COL.blue); k.box(0, 2.2, 0.12, 2.74, 1.12, 0.06, COL.blue);
      for (const z of [-0.16, 0.16]) { k.box(0, 2.86, z, 3.0, 0.1, 0.07, COL.yellow); k.box(0, 1.55, z, 3.0, 0.1, 0.07, COL.yellow);
        k.box(0, 2.3, z, 0.1, 0.8, 0.07, COL.yellow); k.box(0, 2.62, z, 0.5, 0.09, 0.07, COL.yellow); k.ring(0, 2.0, z, 0.2, 0.05, COL.yellow, 8, 0, Math.PI / 2, 0);
        for (let i = 0; i < 5; i++) { k.box(-1.0 + i * 0.5, 1.85 + (i % 2) * 0.1, z, 0.44, 0.08, 0.06, COL.white, 0, 0, i % 2 ? 0.35 : -0.35); } }
      k.box(0, 3.3, 0, 3.5, 0.08, 0.5, COL.woodD, 0, 0.18); k.box(0, 3.3, 0, 3.5, 0.08, 0.5, COL.woodD, 0, -0.18);
    }); }

  // 4 + 9 · cột đèn gỗ bến cá (10) dọc 2 bên cầu tàu + dây đèn lồng giăng giữa các cột (8 dây × ~5 m)
  { const poles = [5, 10, 15, 20, 25]; for (const sgn of [-1, 1]) {
      const pts = poles.map(u => { const v = PIER_V + sgn * 1.4; k.lamp(-v, DECK_Y - 0.05, u, 2.7, { pole: COL.wood, cap: COL.woodD }); return [-v, DECK_Y + 2.55, u]; });
      for (let i = 0; i < pts.length - 1; i++) { const P0 = k.rope(pts[i], pts[i + 1], 0.45, 8, 0.03, COL.iron);
        k.in('glow', () => { for (let j = 1; j < 8; j++) k.ball(P0[j][0], P0[j][1] - 0.16, P0[j][2], 0.15, [COL.yellow, COL.red, COL.orange][(j + i) % 3], 1, 1.3, 1, 5); });
        k.in('soft', () => { for (let j = 1; j < 8; j++) k.cyl(P0[j][0], P0[j][1] - 0.02, P0[j][2], 0.012, 0.1, COL.iron, 3); }); k.count('day-den'); } } }

  // 5 · cọc gỗ & lưới phơi (9) trên bãi cát + 6 · ghế gỗ (9)
  [[-44.2, 0.6], [-20.2, 0.2], [-9, 0.4], [5.8, 0.3], [17.8, 0.5], [-57.6, 0.8], [-53.5, -1.2], [-25.0, -0.4], [1.0, 0.2]].forEach(([v, du]) => {
    const u = su(v) + du, y = gy(u, v) - 0.04; take(u, v, 1.5);
    at(u, v, y, 0, () => {
      for (const s of [-1.1, 1.1]) k.cyl(s, 0, 0, 0.07, 1.9, COL.woodD, 5);
      k.bar([-1.15, 1.85, 0], [1.15, 1.85, 0], 0.07, COL.wood);
      k.in('cloth', () => { const n = 6; for (let i = 0; i < n; i++) { const a = -1.05 + i * 2.1 / n, b = a + 2.1 / n, s0 = Math.sin(i / n * Math.PI) * 0.22, s1 = Math.sin((i + 1) / n * Math.PI) * 0.22; k.quad([a, 1.84 - s0 * 0.2, 0], [b, 1.84 - s1 * 0.2, 0], [b, 0.55 + s1, 0.12], [a, 0.55 + s0, 0.12], i % 2 ? COL.teal : COL.tealD); } });
      for (let i = 0; i < 5; i++) k.ball(-0.9 + i * 0.45, 0.5 + (i % 2) * 0.05, 0.12, 0.09, i % 2 ? COL.orange : COL.white, 1, 1, 1, 5);
    });
  });

  [[-40.2, 0.8], [-28.6, -2.2], [-62, -2.5], [22.4, -5], [-2.8, -7.2], [10.6, -6.5], [-47, -2.5], [-19, -2.0], [15, -2.2]].forEach(([v, du]) => {
    const u = su(v) + du; take(u, v, 1.2); addCol(u, v, 0.65); k.frame(-v, gy(u, v) - 0.02, u, 0, () => k.bench(0, 0, 0, 0, 1.7, COL.wood, COL.woodD));
  });

  // 7 · chậu dừa kiểng (10): 4 ở cổng cầu tàu, 6 ở bậc lên nhà sàn
  const pot = (u, v, y, s = 1) => { k.count('chau-dua'); at(u, v, y, rnd() * TAU, () => { k.cyl(0, 0, 0, 0.35 * s, 0.55 * s, COL.roofL, 8, 0.27 * s); k.cyl(0, 0.52 * s, 0, 0.37 * s, 0.06, COL.roofD, 8); k.in('soft', () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.bar([0, 0.6 * s, 0], [Math.cos(a) * 0.62 * s, 1.02 * s, Math.sin(a) * 0.62 * s], 0.09, i % 2 ? COL.leaf : COL.leafD, 0.03); } k.bar([0, 0.6 * s, 0], [0, 1.3 * s, 0], 0.1, COL.leaf, 0.04); }); }); };
  for (const dv of [-2.4, 2.4]) { pot(PIER_U0 + 0.6, PIER_V + dv, gy(PIER_U0 + 0.6, PIER_V + dv)); pot(PIER_U0 + 2.6, PIER_V + dv * 0.62, DECK_Y, 0.9); }
  V.hutPos.forEach((h, i) => { pot(h.su + 1.7, HOUSES[h.i].v + 3.3, 1.3, 0.9); if (i % 2 === 0) pot(h.su + 1.7, HOUSES[h.i].v - 3.3, 1.3, 0.9); });

  // 8 · thuyền thúng & mái chèo (6) ở mép nước bãi cát gần nhà sàn
  [[-47.2, 0.3], [-35, -0.2], [-31.5, 0.4], [-1.7, -0.3], [4.4, 0.6], [16.5, 0.2]].forEach(([v, du], i) => {
    const u = su(v) + du, y = Math.max(-0.12, gy(u, v) - 0.15), col = [COL.woodL, COL.straw][i % 2]; take(u, v, 1.2);
    at(u, v, y, rnd() * TAU, () => {
      k.cyl(0, 0, 0, 0.8, 0.3, col, 12, 0.82); k.cyl(0, 0.27, 0, 0.84, 0.07, COL.woodD, 12); k.cyl(0, 0.05, 0, 0.7, 0.24, [COL.blue, COL.red, COL.orange][i % 3], 12, 0.7);
      k.bar([0.3, 0.45, 0.4], [-0.9, 0.12, -0.7], 0.06, COL.woodD); k.box(-0.95, 0.1, -0.76, 0.34, 0.03, 0.22, COL.woodL, 0.6);
    });
  });

  // 10 · 3 cụm đá tảng ven đồi + đá cuội & rêu bờ cát (36)
  for (const [v, du, cnt] of [[-56, -15, 5], [-46, -12, 4], [4, -12, 5], [18, -14, 4]]) {
    for (let i = 0; i < cnt; i++) {
      const vv = v + (rnd() - 0.5) * 6, uu = su(vv) + du + (rnd() - 0.5) * 5;
      if (!free(uu, vv, 1.4)) continue;
      const sc = 1.0 + rnd() * 0.85, [x, z] = P(uu, vv), y = gy(uu, vv);
      take(uu, vv, 1.2); addCol(uu, vv, sc * 0.65); k.rock(x, y - 0.15, z, sc, i % 2 ? COL.rock : COL.rockM, true);
    }
  }
  { let n = 0, g = 0; while (n < 22 && g++ < 400) { const v = -66 + rnd() * 92, u = su(v) + (rnd() < 0.5 ? -1.5 - rnd() * 3 : 0.4 + rnd() * 1.2); if (!free(u, v, 0.8) || (u > su(v) + 0.2 && Math.abs(v - PIER_V) < 3)) continue; take(u, v, 0.6); k.rock(...P(u, v).slice(0, 1), gy(u, v) - 0.08, P(u, v)[1], 0.55 + rnd() * 0.55, rnd() < 0.5 ? COL.rockM : COL.rock, rnd() < 0.7); n++; } }

  // 11 · 28 dừa InstancedMesh + 16 cây tán tầng ven đồi (đăng ký collider tức thời) + 120 bụi cây InstancedMesh + 56 cỏ hoa dại
  { let n = 0, g = 0; while (n < 16 && g++ < 600) { const v = -72 + rnd() * 104, u = su(v) - 18 - rnd() * 34, y = gy(u, v); if (y < 3 || !free(u, v, 3.2) || (u > -38 && u < -15 && v > -31 && v < -1)) continue; take(u, v, 3.2);
      const s = 0.88 + rnd() * 0.5, [x, z] = P(u, v); k.count('cay'); addCol(u, v, 0.48 * s);
      k.cyl(x, y - 0.1, z, 0.34 * s, 3.2 * s, COL.wood, 6, 0.22 * s);
      k.in('canopy', () => { for (const [dy, r, c] of [[2.4, 1.9, COL.leafD], [3.5, 1.55, COL.leaf], [4.5, 1.1, COL.grass]]) k.ico(x + (rnd() - 0.5) * 0.3, y + dy * s, z + (rnd() - 0.5) * 0.3, r * s, c, 1, 0.82, 1, rnd() * 3); }); n++; } }
  { let n = 0, g = 0; while (n < 34 && g++ < 1200) { const v = -70 + rnd() * 100, u = su(v) - 6 - rnd() * 35, y = gy(u, v); if (y < 1.3 || !free(u, v, 2.1) || (u > -38 && u < -14 && v > -31 && v < -1)) continue; take(u, v, 2.0);
      const s = 0.94 + rnd() * 0.48, [x, z] = P(u, v); addCol(u, v, 0.45 * s); k.palmInst(x, y - 0.1, z, s, rnd() * TAU, n % 3 === 0 ? COL.leafD : n % 2 ? COL.leaf : COL.grass); n++; } }
  { let n = 0, g = 0; while (n < 140 && g++ < 1700) { const v = -72 + rnd() * 102, u = su(v) - 6 - rnd() * 38, y = gy(u, v); if (y < 1.4 || !free(u, v, 1.0) || (u > -38 && u < -14 && v > -31 && v < -1)) continue;
      const [x, z] = P(u, v); k.bush(x, y - 0.05, z, 0.88 + rnd() * 0.78, rnd() * TAU, n % 3 === 0 ? COL.leafD : n % 2 ? COL.leaf : COL.grass); n++; } }
  { let n = 0, g = 0; while (n < 56 && g++ < 700) { const v = -70 + rnd() * 100, u = su(v) - 4 - rnd() * 26, y = gy(u, v); if (y < 1.2 || !free(u, v, 0.8)) continue; k.tuft(...P(u, v).slice(0, 1), y - 0.03, P(u, v)[1], 0.82 + rnd() * 0.38, [COL.yellowF, COL.whiteF, COL.pink]); n++; } }

  // 12 · 6 thuyền cá & xuồng neo dọc hai bên cầu tàu + viền bọt sóng trắng dọc bờ vịnh
  [
    [10, PIER_V - 4.2, 0.12, 4.8, COL.blue, COL.creamL, COL.red],
    [21, PIER_V + 4.4, -0.15, 5.2, COL.red, COL.white, COL.yellow],
    [29, PIER_V - 4.5, 0.08, 4.4, COL.teal, COL.creamL, COL.orange],
    [33, PIER_V + 4.8, 0.2, 4.6, COL.blue, COL.white, COL.red],
  ].forEach(([u, v, ry, len, h, cb, ac]) => k.fishingBoat(-v, -0.05, u, ry, len, h, cb, ac));
  [[15, PIER_V + 3.6, 0.25, COL.wood, COL.red], [25, PIER_V - 3.6, -0.2, COL.woodL, COL.blue]].forEach(([u, v, ry, h, ac]) => {
    at(u, v, -0.04, ry, () => k.in('soft', () => { k.box(0, 0.08, 0, 1.0, 0.3, 2.8, h); k.box(0, 0.24, 0, 0.84, 0.06, 2.0, COL.woodL); k.box(0, 0.28, 0, 0.88, 0.06, 0.3, ac); }));
  });
  for (let v = -64; v <= 22; v += 14) {
    const u = su(v) + 1.2, [x, z] = P(u, v);
    k.foamArc(x, z, 6.5, 1.4, -0.5, 0.5, 0.8, 8, 0.045);
  }
  k.count('khu', 0);
  return k.finish(root, { khu: 'lang-chai' });
}
