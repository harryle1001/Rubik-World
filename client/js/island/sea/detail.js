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

  // 0 · mảng cát ẩm mép nước + cát vàng sáng + dải chuyển meadow/cỏ tươi trên đồi
  const hf = (x, z) => gy(z, -x);
  for (const [v, du, rx, rz, c] of [
    [-56, -2.5, 11, 3.6, COL.sand], [-38, -2.8, 12, 3.8, COL.sand], [-22, -3.2, 10, 3.4, COL.sand], [-4, -3.0, 12, 3.8, COL.sand], [14, -2.8, 11, 3.6, COL.sand],
    [-46, 0.4, 10, 2.2, COL.sandWet], [-26, 0.2, 10, 2.2, COL.sandWet], [-6, 0.3, 10, 2.2, COL.sandWet], [12, 0.3, 9, 2.0, COL.sandWet],
    [-50, -5.2, 9, 2.8, COL.meadow], [-28, -5.5, 9, 2.8, COL.meadow], [-6, -5.5, 9, 2.8, COL.meadow], [12, -5.2, 8, 2.6, COL.meadow],
    [-55, -18, 9, 7, COL.grassL], [-38, -24, 10, 8, COL.grass], [-12, -18, 9, 7, COL.grassL], [14, -20, 9, 7, COL.leaf], [-62, -10, 8, 6, COL.meadow], [20, -10, 8, 6, COL.meadow],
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

  // 4 · cột đèn gỗ bến cá (10) dọc 2 bên cầu tàu + cọc dây thừng võng (sạch thoáng như concept)
  { const poles = [5, 10, 15, 20, 25]; for (const sgn of [-1, 1]) {
      const pts = poles.map(u => { const v = PIER_V + sgn * 1.4; k.lamp(-v, DECK_Y - 0.05, u, 2.7, { pole: COL.wood, cap: COL.woodD }); k.bollard(-v, DECK_Y, u - 2.2, 0.72); return [-v, DECK_Y + 0.54, u - 2.2]; });
      for (let i = 0; i < pts.length - 1; i++) { k.rope(pts[i], pts[i + 1], 0.22, 6, 0.035, COL.rope); k.count('day-thung'); }
    } }

  // 5 · giàn lưới phơi chữ A (9) trên bãi cát phẳng + thúng cá + đống kiện hàng & khúc gỗ trôi/cua biển + áo mặt tiền 5 nhà sàn
  [[-48.0, -1.6], [-42.0, -1.4], [-34.0, -1.4], [-22.0, -1.3], [-10.5, -1.6], [-3.5, -1.4], [4.5, -1.3], [11.5, -1.4], [17.5, -1.4]].forEach(([v, du], idx) => {
    const u = su(v) + du, y = gy(u, v) - 0.04; take(u, v, 1.6);
    at(u, v, y, idx % 2 ? 0.18 : -0.18, () => {
      // khung chữ A 3D hai chân chụm đỉnh
      for (const sx of [-1.05, 1.05]) {
        k.bar([sx, 0, -0.52], [sx, 1.52, 0], 0.08, COL.woodD);
        k.bar([sx, 0, 0.52], [sx, 1.52, 0], 0.08, COL.woodD);
      }
      k.bar([-1.15, 1.52, 0], [1.15, 1.52, 0], 0.09, COL.wood);
      k.bar([-1.05, 0.28, 0.44], [1.05, 0.28, 0.44], 0.06, COL.wood);
      k.in('cloth', () => {
        for (const sz of [-1, 1]) {
          k.quad([-0.98, 1.48, 0], [0.98, 1.48, 0], [0.98, 0.14, sz * 0.48], [-0.98, 0.14, sz * 0.48], sz > 0 ? COL.teal : COL.tealD);
        }
      });
      // phao lưới + 2 thúng cá đầy bên cạnh
      for (let i = 0; i < 4; i++) k.ball(-0.75 + i * 0.5, 1.56, 0, 0.07, i % 2 ? COL.orange : COL.white, 1, 1, 1, 5);
    });
    basket(u + 1.35, v - 0.35, gy(u + 1.35, v - 0.35), COL.bamboo, COL.blue);
  });
  // kiện hàng & thùng gỗ xếp cụm trên cát + khúc gỗ trôi & cua đỏ (né lối cầu tàu v ∈ [-18, -14])
  for (const [v, du] of [[-23.5, -1.8], [-27.5, -2.0], [-4.5, -1.6]]) {
    const u = su(v) + du, y = gy(u, v) - 0.02; take(u, v, 1.4); addCol(u, v, 0.85);
    at(u, v, y, 0.25, () => {
      k.box(0, 0.06, 0, 1.8, 0.12, 1.5, COL.woodL);
      k.crate(-0.42, 0.12, -0.25, 0.1, 0.56, COL.wood);
      k.crate(0.35, 0.12, 0.18, -0.2, 0.52, COL.woodL);
      k.barrel(-0.32, 0.12, 0.42, 0.26, 0.68, COL.wood, COL.iron);
      k.barrel(0.38, 0.12, -0.35, 0.26, 0.68, COL.woodD, COL.brass);
    });
  }
  { const u = su(-20.5) - 0.6, v = -20.5, y = gy(u, v) - 0.02;
    at(u, v, y, 0.4, () => {
      k.bar([-1.1, 0.12, 0], [1.1, 0.14, 0.15], 0.24, COL.woodD);
      k.bar([0.2, 0.12, 0.05], [0.7, 0.1, 0.5], 0.14, COL.wood);
      k.in('soft', () => {
        for (const [cx, cz] of [[-0.8, 0.6], [0.6, -0.5], [1.2, 0.4]]) {
          k.ball(cx, 0.08, cz, 0.14, COL.red, 1.2, 0.6, 1, 5);
          k.box(cx - 0.18, 0.07, cz, 0.12, 0.04, 0.06, COL.orange);
          k.box(cx + 0.18, 0.07, cz, 0.12, 0.04, 0.06, COL.orange);
        }
      });
    }); }
  // áo mặt tiền 5 nhà sàn (khung cửa sổ kính tối + bậu hoa + phao cứu sinh)
  V.hutPos.forEach((h, i) => {
    const hv = HOUSES[h.i].v + (i % 2 ? 0.9 : -0.9);
    at(h.u, hv, 1.3, Math.PI, () => {
      for (const s of [-1, 1]) {
        k.box(s * 1.45, 1.25, 1.92, 0.68, 0.72, 0.08, COL.woodD);
        k.box(s * 1.45, 1.25, 1.96, 0.5, 0.54, 0.05, COL.glass);
        k.box(s * 1.45, 0.85, 2.02, 0.72, 0.12, 0.18, COL.wood);
      }
      k.lifebuoy(2.15, 1.1, 1.4, Math.PI / 2, 0.28);
    });
  });

  [[-40.2, 0.8], [-28.6, -2.2], [-62, -2.5], [22.4, -5], [-2.8, -7.2], [10.6, -6.5], [-47, -2.5], [-19, -2.0], [15, -2.2]].forEach(([v, du]) => {
    const u = su(v) + du; take(u, v, 1.2); addCol(u, v, 0.65); k.frame(-v, gy(u, v) - 0.02, u, 0, () => k.bench(0, 0, 0, 0, 1.7, COL.wood, COL.woodD));
  });

  // 7 · chậu dừa kiểng (10): 4 ở cổng cầu tàu, 6 ở bậc lên nhà sàn
  const pot = (u, v, y, s = 1) => { k.count('chau-dua'); at(u, v, y, rnd() * TAU, () => { k.cyl(0, 0, 0, 0.35 * s, 0.55 * s, COL.roofL, 7, 0.27 * s); k.cyl(0, 0.52 * s, 0, 0.37 * s, 0.06, COL.roofD, 7); k.in('soft', () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.bar([0, 0.6 * s, 0], [Math.cos(a) * 0.55 * s, 0.96 * s, Math.sin(a) * 0.55 * s], 0.14, i % 2 ? COL.grassL : COL.leaf, 0.05); } k.ball(0, 0.82 * s, 0, 0.24 * s, COL.grassL, 1.1, 0.9, 1.1, 5); }); }); };
  for (const dv of [-2.4, 2.4]) { pot(PIER_U0 + 0.6, PIER_V + dv, gy(PIER_U0 + 0.6, PIER_V + dv)); pot(PIER_U0 + 2.6, PIER_V + dv * 0.62, DECK_Y, 0.9); }
  V.hutPos.forEach((h, i) => { pot(h.su + 1.7, HOUSES[h.i].v + 3.3, 1.3, 0.9); if (i % 2 === 0) pot(h.su + 1.7, HOUSES[h.i].v - 3.3, 1.3, 0.9); });

  // 8 · thuyền thúng đan nan nằm nghiêng trên cát sạch + mái chèo (6, né bụi cỏ có sẵn quanh v=4)
  [[-47.2, -0.4], [-35, -0.6], [-31.5, -0.2], [-28.0, -0.5], [-11.0, -0.5], [14.5, -0.4]].forEach(([v, du], i) => {
    const u = su(v) + du, y = Math.max(0.05, gy(u, v) - 0.04), col = [COL.bamboo, COL.straw][i % 2]; take(u, v, 1.2);
    at(u, v, y, rnd() * TAU, () => {
      k.frame(0, 0.04, 0, 0, () => {
        k.cyl(0, 0, 0, 0.65, 0.28, col, 12, 0.85);
        k.cyl(0, 0.26, 0, 0.87, 0.06, COL.woodD, 12);
        k.box(0, 0.2, 0, 1.5, 0.05, 0.22, COL.wood);
        k.bar([-0.6, 0.34, 0.2], [0.85, 0.16, -0.45], 0.055, COL.woodD);
        k.box(0.9, 0.14, -0.48, 0.32, 0.03, 0.2, COL.woodL, 0.4);
      });
    });
  });

  // 10 · 3 cụm đá tảng trên triền đồi cỏ + đá cuội sạch ven ranh cát-cỏ (không rải đá rêu xanh giữa bãi cát)
  for (const [v, du, cnt] of [[-56, -15, 5], [-46, -12, 4], [4, -12, 5], [18, -14, 4]]) {
    for (let i = 0; i < cnt; i++) {
      const vv = v + (rnd() - 0.5) * 6, uu = su(vv) + du + (rnd() - 0.5) * 5;
      if (!free(uu, vv, 2.2)) continue;
      const sc = 1.0 + rnd() * 0.85, [x, z] = P(uu, vv), y = gy(uu, vv);
      take(uu, vv, 1.8); addCol(uu, vv, sc * 0.65); k.rock(x, y - 0.15, z, sc, i % 2 ? COL.rock : COL.rockM, true);
    }
  }
  { let n = 0, g = 0; while (n < 18 && g++ < 400) { const v = -66 + rnd() * 92, u = su(v) - 3.2 - rnd() * 3.5; if (!free(u, v, 0.8)) continue; take(u, v, 0.6); k.rock(...P(u, v).slice(0, 1), gy(u, v) - 0.06, P(u, v)[1], 0.45 + rnd() * 0.4, rnd() < 0.5 ? COL.rockM : COL.rock, false); n++; } }

  // 11 · 44 dừa InstancedMesh tụ cụm quanh đồi + 6 cây tán tầng sáng + 120 bụi cây (tỉ lệ màu concept: 65% sáng, 18% vừa, 12% vàng cỏ, 5% đậm) + 56 cỏ hoa dại
  { let n = 0, g = 0; while (n < 6 && g++ < 400) { const v = -72 + rnd() * 104, u = su(v) - 22 - rnd() * 30, y = gy(u, v); if (y < 3 || !free(u, v, 3.2) || (u > -38 && u < -15 && v > -31 && v < -1)) continue; take(u, v, 3.2);
      const s = 0.88 + rnd() * 0.45, [x, z] = P(u, v); k.count('cay'); addCol(u, v, 0.48 * s);
      k.cyl(x, y - 0.1, z, 0.32 * s, 3.0 * s, COL.wood, 6, 0.2 * s);
      k.in('canopy', () => { for (const [dy, r, c] of [[2.3, 1.8, COL.grass], [3.4, 1.45, COL.grassL], [4.3, 1.0, COL.grassL]]) k.ico(x + (rnd() - 0.5) * 0.3, y + dy * s, z + (rnd() - 0.5) * 0.3, r * s, c, 1, 0.82, 1, rnd() * 3); }); n++; } }
  { let n = 0, g = 0; while (n < 44 && g++ < 1800) { const v = -70 + rnd() * 100, u = su(v) - 6.5 - rnd() * 34, y = gy(u, v); if (y < 1.3 || !free(u, v, 2.5) || (u > -38 && u < -14 && v > -31 && v < -1) || (v > 0 && v < 8 && u > su(v) - 14)) continue; take(u, v, 2.3);
      const s = 0.94 + rnd() * 0.46, [x, z] = P(u, v); addCol(u, v, 0.65 * s); k.palmInst(x, y - 0.1, z, s, rnd() * TAU, n % 10 === 0 ? COL.meadow : n % 4 === 0 ? COL.leaf : n % 2 ? COL.grass : COL.grassL); n++; } }
  { let n = 0, g = 0; while (n < 120 && g++ < 1700) { const v = -72 + rnd() * 102, u = su(v) - 7.5 - rnd() * 36, y = gy(u, v); if (y < 1.5 || !free(u, v, 1.0) || (u > -38 && u < -14 && v > -31 && v < -1)) continue;
      const [x, z] = P(u, v); k.bush(x, y - 0.05, z, 0.84 + rnd() * 0.68, rnd() * TAU, n % 12 === 0 ? COL.leafD : n % 5 === 0 ? COL.meadow : n % 2 ? COL.grassL : COL.grass); n++; } }
  { let n = 0, g = 0; while (n < 56 && g++ < 700) { const v = -70 + rnd() * 100, u = su(v) - 5.5 - rnd() * 25, y = gy(u, v); if (y < 1.4 || !free(u, v, 1.1) || Math.hypot(u + 10.5, v - 4.5) < 4.5) continue; k.tuft(...P(u, v).slice(0, 1), y - 0.03, P(u, v)[1], 0.78 + rnd() * 0.34, [COL.yellowF, COL.whiteF, COL.pink]); n++; } }

  // 12 · 6 thuyền cá & xuồng neo dọc hai bên cầu tàu + viền bọt sóng trắng dọc bờ vịnh & chân nhà sàn
  [
    [10, PIER_V - 4.2, 0.12, 5.4, COL.blue, COL.creamL, COL.red],
    [21, PIER_V + 4.4, -0.15, 5.8, COL.red, COL.white, COL.yellow],
    [29, PIER_V - 4.5, 0.08, 5.0, COL.teal, COL.creamL, COL.orange],
    [33, PIER_V + 4.8, 0.2, 5.2, COL.blue, COL.white, COL.red],
  ].forEach(([u, v, ry, len, h, cb, ac]) => k.fishingBoat(-v, -0.05, u, ry, len, h, cb, ac));
  [[15, PIER_V + 3.6, 0.25, COL.wood, COL.red], [25, PIER_V - 3.6, -0.2, COL.woodL, COL.blue]].forEach(([u, v, ry, h, ac]) => {
    at(u, v, -0.04, ry, () => k.in('soft', () => { k.box(0, 0.08, 0, 1.0, 0.3, 2.8, h); k.box(0, 0.24, 0, 0.84, 0.06, 2.0, COL.woodL); k.box(0, 0.28, 0, 0.88, 0.06, 0.3, ac); }));
  });
  for (let v = -64; v <= 22; v += 8) {
    const u = su(v) + 0.6, [x, z] = P(u, v);
    k.foamArc(x, z, 5.8, 1.3, -0.6, 0.6, 1.25, 7, 0.12);
  }
  V.hutPos.forEach(h => { const [x, z] = P(h.u, HOUSES[h.i].v); k.foamArc(x, z, 3.8, 3.8, -0.95, 0.95, 0.85, 6, 0.12); });
  k.count('khu', 0);
  return k.finish(root, { khu: 'lang-chai' });
}
