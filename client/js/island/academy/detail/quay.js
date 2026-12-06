// academy/detail/quay.js — lớp chi tiết BẾN HỌC VIỆN (acad-quay): 2 cầu tàu gỗ nhô ra nước, 6 thuyền chèo đèn lồng, thùng gỗ + cuộn dây,
// 6 cột đèn pha lê, chậu hoa đá, rêu cỏ men dốc đá, 6 học sinh nhỏ. Concept: ket-qua/…-n/acad-quay/top-sau-a.png.
// Không đụng bến cũ (island.js quayGeo) và đường thuyền phà (ferry.js: u 81 → 68, v 6 → 10 → thuyền cập ở v ≈ 10).
// Cầu tàu cách luồng phà ≥ φ³ ≈ 4,2 m. Hình/số đo theo φ (cầu tàu 2,6 × 10 m; thùng 0,6 m; cột đèn 3 m).
import * as THREE from 'three';
import { QUAY, quayY } from '../plan.js';
import { Detail, P, MAGIC, crystalGeo, tinted, potGeo, tuftGeo, kidBuilder, rng } from './kit.js';

const Y = QUAY.y, U_EDGE = QUAY.u0 + QUAY.w + 3, J_LEN = 10, J_W = 2.6;
// cầu tàu: [v0, v1] (u từ mép bến 66 ra 76)
export const JETTIES = [[0.6, 0.6 + J_W], [15.4, 15.4 + J_W]];
/** mặt đi thêm của 2 cầu tàu (cho ctx.groundExtra) — toạ độ cục bộ u, v; trả Y hoặc null */
export const jettyY = (u, v) => { if (u < U_EDGE - 0.2 || u > U_EDGE + J_LEN) return null; for (const [a, b] of JETTIES) if (v > a && v < b) return Y; return null; };

function boat(d, x, z, ry, hull, trim) {   // thuyền chèo 1,2 × 0,8 × 3 m, mũi nhọn, ghế, mái chèo, cột đèn lồng ở đuôi
  d.part(b => {
    b.box(-0.5, 0.5, -0.02, 0.14, -1.0, 1.0, P('woodD'));
    b.box(-0.6, 0.6, 0.14, 0.4, -1.0, 1.0, hull);
    b.add(new THREE.ConeGeometry(0.6, 0.9, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), hull, 0, 0.27, 1.45, 0, 0, 0, 1, 0.24, 1);        // mũi
    b.add(new THREE.ConeGeometry(0.6, 0.7, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), hull, 0, 0.27, -1.3, 0, 0, 0, 1, 0.24, 1);        // đuôi
    b.box(-0.62, -0.5, 0.4, 0.46, -1.0, 1.0, trim); b.box(0.5, 0.62, 0.4, 0.46, -1.0, 1.0, trim);                                         // gờ
    b.box(-0.45, 0.45, 0.3, 0.36, -0.2, 0.2, P('wood'));                                                                                     // ghế chèo
    b.add(new THREE.BoxGeometry(0.06, 0.06, 1.6), P('woodD'), 0.62, 0.55, 0.1, 0.5);                                                         // mái chèo gác
    b.cyl(0, 0.4, -1.15, 0.035, 1.1, P('iron'), 5);                                                                                          // cột đèn lồng đuôi
  }, x, 0.02, z, ry);
  d.part(b => b.add(new THREE.OctahedronGeometry(0.17, 0), MAGIC.gold, 0, 0, 0, 0, 0, 0, 1, 1.25, 1), x - Math.sin(ry) * 1.15, 1.6, z - Math.cos(ry) * 1.15, 0, true);   // đèn lồng
}
export function buildQuay(ctx, O) {
  const d = new Detail('acad-quay-detail', O[0], O[1]), r = rng(0x51a7);
  const wood = P('wood'), woodD = P('woodD'), U0 = U_EDGE;
  // ---------- 2 cầu tàu ----------
  for (const [v0, v1] of JETTIES) {
    d.part(b => {
      let k = 0;
      for (let u = 0; u < J_LEN - 0.01; u += 0.4, k++) b.box(v0, v1, Y - 0.16, Y, u, u + 0.37, k % 7 === 3 ? P('rubikO') : k % 2 ? wood : P('woodD'));   // ván: nâu xen cam
      for (const v of [v0 + 0.3, v1 - 0.3]) b.box(v - 0.1, v + 0.1, Y - 0.42, Y - 0.16, 0, J_LEN, woodD);                                              // dầm dọc
      for (let u = 0.3; u <= J_LEN; u += 2.5) for (const v of [v0 + 0.1, v1 - 0.1]) {
        b.cyl(v, -1.8, u, 0.14, Y + 0.95 + 1.8, woodD, 6);                                                                                              // cọc + trụ lan can
        b.cyl(v, Y + 0.95, u, 0.11, 0.07, P('iron'), 6);
      }
      for (const v of [v0 + 0.1, v1 - 0.1]) b.box(v - 0.03, v + 0.03, Y + 0.62, Y + 0.68, 0, J_LEN, P('soil'));                                          // dây thừng lan can
    }, 0, 0, U0, 0);
  }
  // ---------- 6 thuyền chèo đèn lồng, buộc dọc cầu tàu ----------
  const hulls = [P('rubikR'), P('rubikY'), P('rubikB')], trims = [P('stoneCreamL'), P('woodD'), P('stoneCreamL')];
  [[JETTIES[0][0] - 1.05, U0 + 3.1, 0.06], [JETTIES[0][0] - 1.05, U0 + 7.2, -0.04], [JETTIES[0][1] + 1.05, U0 + 3.6, 0.03],
   [JETTIES[0][1] + 1.05, U0 + 7.6, -0.07], [JETTIES[1][1] + 1.05, U0 + 3.4, 0.05], [JETTIES[1][1] + 1.05, U0 + 7.5, -0.05]]
    .forEach(([v, u, a], i) => boat(d, v, u, a, hulls[i % 3], trims[i % 3]));
  // ---------- thùng gỗ + cuộn dây (12): sát chân vách trên bến + 2 đầu cầu tàu ----------
  const crates = [[56.6, 3.0], [56.8, 5.0], [57.1, 8.6], [56.7, 12.2], [56.6, 14.2], [57.0, 18.4], [56.7, 20.0]];
  d.part(b => {
    crates.forEach(([u, v], i) => {
      const s = 0.6 - (i % 3) * 0.06;
      b.box(v - s / 2, v + s / 2, Y, Y + s, u - s / 2, u + s / 2, wood); b.box(v - s / 2 - 0.02, v + s / 2 + 0.02, Y + s * 0.42, Y + s * 0.58, u - s / 2 - 0.02, u + s / 2 + 0.02, woodD);
      if (i % 2 === 0) b.box(v - s * 0.35, v + s * 0.35, Y + s, Y + s * 1.55, u - s * 0.35, u + s * 0.35, wood);   // thùng chồng
    });
    for (const [u, v] of [[58.4, 6.6], [58.0, 16.2]]) b.add(new THREE.TorusGeometry(0.28, 0.1, 5, 10).rotateX(Math.PI / 2), P('soil'), v, Y + 0.1, u);   // cuộn dây
    for (const [u, v, h] of [[57.6, 10.4, 0.8], [57.7, 19.2, 0.75]]) { b.cyl(v, Y, u, 0.3, h, wood, 8, 0.28); b.cyl(v, Y + h * 0.3, u, 0.31, 0.06, P('iron'), 8); b.cyl(v, Y + h * 0.7, u, 0.31, 0.06, P('iron'), 8); }   // thùng tròn
    for (const [j, [v0, v1]] of JETTIES.entries()) {                    // đầu cầu tàu
      b.box(v0 + 0.2, v0 + 0.8, Y, Y + 0.55, U0 + 8.3, U0 + 8.9, wood); b.box(v1 - 0.8, v1 - 0.2, Y, Y + 0.5, U0 + 6.1, U0 + 6.65, woodD);
      b.add(new THREE.TorusGeometry(0.26, 0.09, 5, 10).rotateX(Math.PI / 2), P('soil'), (v0 + v1) / 2, Y + 0.09, U0 + 4.4 + j * 0.8);
    }
  }, 0, 0, 0);
  // ---------- 6 cột đèn pha lê ----------
  const crys = [MAGIC.violet, MAGIC.ice, MAGIC.red, MAGIC.violet, MAGIC.green, MAGIC.violet];
  [[U_EDGE - 0.4, 6.2, 0], [U_EDGE - 0.4, 12.9, 1], [U_EDGE - 0.4, 20.4, 2], [U0 + J_LEN - 0.3, JETTIES[0][0] + 0.2, 3], [U0 + J_LEN - 0.3, JETTIES[0][1] - 0.2, 4], [U0 + J_LEN - 0.3, JETTIES[1][0] + 0.2, 5]]
    .forEach(([u, v, i]) => {
      d.part(b => { b.cyl(0, 0, 0, 0.11, 3.0, P('woodD'), 6); b.cyl(0, 2.7, 0, 0.19, 0.12, P('iron'), 6); b.cyl(0, 3.0, 0, 0.16, 0.1, P('iron'), 6); }, v, Y, u);
      d.lit(crystalGeo(0.95, 0.17), crys[i], v, Y + 3.1, u);
    });
  // ---------- chậu hoa đá (16) ----------
  const pots = [];
  for (let k = 0; k < 9; k++) pots.push([1.1 + k * 2.3, 0]);                          // dọc chân vách trên bến (v)
  const potItems = [];
  for (const [v] of pots) potItems.push([v, Y, 55.5, 0, 0.95, null]);
  for (const [v0, v1] of JETTIES) potItems.push([v0 - 0.45, Y, U_EDGE - 0.5, 0, 1, null], [v1 + 0.45, Y, U_EDGE - 0.5, 0, 1, null]);
  [[-3, 59.2], [-9, 59.2], [-15, 59.2]].forEach(([v, u]) => potItems.push([v, quayY(u, v) ?? Y, u + 2.2, 0, 1, null]));   // dốc đá
  d.instanced(potGeo(), potItems.slice(0, 16), { itemR: 0.5 });
  // ---------- rêu + cỏ chân vách men dốc (40) ----------
  const tufts = [], greens = [P('leaf'), P('grass'), P('leafD'), P('grassD')];
  for (let i = 0; i < 20; i++) { const v = -3 - i * 4.2, u = QUAY.u0 + 0.35; tufts.push([v, (quayY(u, v) ?? Y) - 0.02, u, r() * 6.28, 0.9 + r() * 0.6, greens[i % 4]]); }
  for (let i = 0; i < 20; i++) { const v = -89 + 3 + i * 3.7, u = QUAY.u0 - QUAY.w + 0.35; tufts.push([v, (quayY(u, v) ?? Y) - 0.02, u, r() * 6.28, 0.9 + r() * 0.6, greens[(i + 1) % 4]]); }
  d.instanced(tuftGeo(), tufts, { itemR: 0.45 });
  // ---------- 6 học sinh nhỏ ----------
  [[58.6, 3.6, 2.4, P('rubikR')], [59.6, 14.4, 4.0, P('rubikB')], [58.2, 18.8, 3.3, P('rubikY')], [60.4, 8.2, 0.7, P('rubikB')],
   [59.2, -4.0, 1.5, P('rubikR')], [58.8, -11.5, 4.5, P('rubikY')]].forEach(([u, v, a, c]) => kidBuilder(d, v, u < 60 && v < 0 ? (quayY(u, v) ?? Y) : Y, u, a, c));
  return d.finish();
}
