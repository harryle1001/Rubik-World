// lighthouse/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Hải đăng Mũi Sóng (concept: antigravity-viec/ket-qua/…-nhom-n/mp_Hải_đăng_Mũi_Sóng).
// Chỉ phần NGOÀI TRỜI (ảnh top): cột đèn hải cảng, chậu cẩm tú cầu, ghế, biển chỉ đường, thùng dầu + cuộn dây, đá rêu ven biển, cỏ hoa dại, cờ hội.
// Bỏ (nội thất tháp, ảnh ground): lan can cầu thang trong, đèn bão treo tường; cửa sổ tháp/nhà gác đèn là mô hình có sẵn → không đụng.
// Hệ cục bộ của khu: x = e (hướng về đảo chính, cửa tháp, bến), z = n, y tuyệt đối (mặt bằng Y0 = 5). Group gắn vào isle.group → dỡ cùng đảo khi ở xa.
import { Detail, COL, TAU } from '../detail/lib.js';
import { isleH, edgeR, PIER, STAIR, CRAG, Y0 } from './plan.js';
import { HOUSE, GARDEN, LINE } from './build.js';

export function buildDetail(ctx, root) {
  const k = new Detail('hai-dang', 20261208), rnd = k.rnd, at = (e, n, y, ry, fn) => k.frame(e, y, n, ry, fn), gy = (e, n) => isleH(e, n);
  const taken = [[0, 0, 6.2], [HOUSE.e, HOUSE.n, 6.4], [GARDEN.e, GARDEN.n, 4.4], [(LINE.e0 + LINE.e1) / 2, LINE.n, 3.6], [9.4, 3.6, 1.2], [9.5, -2.6, 1.0], [7.5, 1.2, 1.2], [CRAG.e, CRAG.n, CRAG.r + 1.5]];
  const free = (e, n, r) => taken.every(t => Math.hypot(t[0] - e, t[1] - n) > t[2] + r) && !(e > 5.5 && e < 47 && Math.abs(n) < 2.2 + r) && !(e > 14.5 && Math.abs(n) < 4);
  const take = (e, n, r) => taken.push([e, n, r]);
  const out = (e, n) => Math.PI / 2 - Math.atan2(n, e);   // quay mặt ra ngoài (xa tâm tháp): +z cục bộ → (sin ry, cos ry) = hướng từ tâm ra

  // 1 · cột đèn hải cảng (8): dọc lối đá bước dặm (4) và cầu tàu (4); thân sắt sẫm, lồng đèn vàng
  const POLE = COL.ironD;
  for (const [e, n] of [[11.4, 2.15], [11.4, -2.15], [14.1, 2.15], [14.1, -2.15]]) { k.lamp(e, gy(e, n), n, 2.8, { pole: POLE, cap: COL.iron }); take(e, n, 0.3); }
  for (const [e, n] of [[28.1, 1.4], [28.1, -1.4], [38.1, 1.4], [38.1, -1.4]]) k.lamp(e, PIER.y, n, 2.8, { pole: POLE, cap: COL.iron });

  // 2 · chậu hoa cẩm tú cầu (8): 4 hai bên cửa tháp, 4 trước hiên nhà gác đèn
  const hyd = [COL.blue, COL.white, COL.green], hyd2 = [COL.purple, COL.blue, COL.green];
  [[5.95, 1.45], [5.95, -1.45], [6.15, 2.6], [6.15, -2.6]].forEach(([e, n], i) => { k.planter(e, gy(e, n), n, rnd() * TAU, 0.72, i % 2 ? hyd2 : hyd, rnd); take(e, n, 0.5); });
  [[2.9, -7.7], [4.5, -7.6], [6.9, -7.6], [8.4, -7.8]].forEach(([e, n], i) => { k.planter(e, Y0, n, rnd() * TAU, 0.66, i % 2 ? hyd : hyd2, rnd); take(e, n, 0.5); });

  // 3 · ghế gỗ nghỉ chân (4) ven mép cỏ nhìn ra mũi đá
  [[-14.5, -8.5], [-4.2, -17], [14.8, -12.4], [15.6, 7.2]].forEach(([e, n]) => { const y = gy(e, n); take(e, n, 1.2); k.frame(e, y - 0.02, n, out(e, n), () => k.bench(0, 0, 0, 0, 1.7, COL.wood, COL.woodD)); });

  // 4 · bảng gỗ chỉ đường (2): chân bậc đá (trên) và đầu cầu tàu — mặt bảng quay về phía người từ bến lên
  k.signpost(14.6, Y0, 2.5, Math.PI / 2, 1.0, 2.1, COL.blue, COL.yellow); k.signpost(26.9, PIER.y, 1.95, Math.PI / 2, 1.0, 2.1, COL.blue, COL.yellow);

  // 5 · thùng dầu & cuộn dây (8) + cọc neo & dây thừng cầu tàu + thuyền chèo nhỏ bên bến
  const oil = (e, n, y) => { k.barrel(e, y, n, 0.34, 0.86, COL.red, COL.white); k.cyl(e, y + 0.86, n, 0.3, 0.05, COL.iron, 8); };
  oil(33.4, 1.0, PIER.y); oil(41.8, -1.0, PIER.y); oil(9.6, -8.4, Y0); oil(1.4, -8.6, Y0);
  const coil = (e, n, y) => { k.count('cuon-day'); for (let i = 0; i < 3; i++) k.cyl(e, y + i * 0.1, n, 0.38 - i * 0.03, 0.1, COL.rope, 10); k.cyl(e, y + 0.3, n, 0.13, 0.06, COL.rope, 8); };
  coil(31.4, -1.0, PIER.y); coil(43.8, 1.0, PIER.y);
  k.crate(36.6, PIER.y, 1.0, 0.3, 0.55); k.crate(10.8, Y0, -8.6, 0.5, 0.6);
  for (const s of [-1, 1]) {
    const pts = []; for (let e = 27.5; e <= 44.5; e += 4.2) { k.bollard(e, PIER.y, s * 1.35, 0.72); pts.push([e, PIER.y + 0.56, s * 1.35]); }
    for (let i = 0; i < pts.length - 1; i++) k.rope(pts[i], pts[i + 1], 0.14, 5, 0.03, COL.rope);
  }
  k.frame(36.5, -0.05, 2.75, 0.28, () => { k.box(0, 0.08, 0, 0.9, 0.26, 2.3, COL.wood); k.box(0, 0.22, 0, 0.74, 0.06, 1.6, COL.woodL); k.box(0, 0.26, 0, 0.76, 0.06, 0.26, COL.woodD); });

  // 6 · tảng đá rêu ven biển (18): vành đảo + chân tháp, né lối bến/bậc đá và mỏm đá lớn
  { let n = 0, g = 0; while (n < 18 && g++ < 900) { const a = rnd() * TAU, r = edgeR(a) - 3.5 + rnd() * 4.5, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 0.6 || y > 5.6 || !free(e, z, 1.4) || (e > 12 && Math.abs(z) < 5)) continue; take(e, z, 1.1); k.rock(e, y - 0.12, z, 0.7 + rnd() * 0.75, rnd() < 0.4 ? COL.rockM : COL.rock, rnd() < 0.8); n++; } }
  for (let i = 0; i < 2; i++) { const a = 0.8 + i * 3.6, e = Math.cos(a) * 5.9, z = Math.sin(a) * 5.9; if (free(e, z, 0.7)) k.rock(e, Y0 - 0.1, z, 0.55 + 0.15 * i, COL.rockL, true); }

  // 7 · bụi cỏ hoa dại (32) + mảng mặt đất màu (cỏ tươi, cát sỏi) + 60 bụi cây InstancedMesh quanh tảng đá & triền đồi
  [[-9, -6, 6.2, 4.5, COL.grass], [-11, 5, 5.5, 4.2, COL.leaf], [7, 10, 6.5, 4.5, COL.grass], [13, -10, 5.2, 4.0, COL.leaf], [0, 12, 5.8, 4.2, COL.grass], [11, 0, 4.2, 2.4, COL.sand]].forEach(([e, n, rx, rz, c]) => k.patch(e, n, rx, rz, c, gy, 10, rnd() * TAU, 0.03));
  { let n = 0, g = 0; while (n < 32 && g++ < 700) { const a = rnd() * TAU, r = 8 + rnd() * 18, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 2.4 || !free(e, z, 0.8)) continue; take(e, z, 0.7); k.tuft(e, y - 0.03, z, 0.78 + rnd() * 0.45, [COL.yellow, COL.white, COL.pink]); n++; } }
  { let n = 0, g = 0; while (n < 64 && g++ < 900) { const a = rnd() * TAU, r = 6.5 + rnd() * 18, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 2.6 || !free(e, z, 0.9) || (e > 5 && e < 16 && Math.abs(z) < 4)) continue; k.bush(e, y - 0.05, z, 0.68 + rnd() * 0.62, rnd() * TAU, n % 3 === 0 ? COL.leafD : n % 2 ? COL.leaf : COL.grass); n++; } }

  // thêm: dây cờ hội (cloth) giăng từ 2 cột cờ trước hiên nhà gác đèn sang cột bên tháp — đúng concept (cờ sặc sỡ nối tháp và nhà)
  { const A = [3.2, Y0 + 4.9, -6.9], B = [9.9, Y0 + 3.6, -6.8]; k.cyl(A[0], Y0, A[2], 0.07, 4.9, COL.woodD, 5); k.cyl(B[0], Y0, B[2], 0.07, 3.6, COL.woodD, 5);
    k.bunting(A, B, 0.75, 12, [COL.red, COL.yellow, COL.blue, COL.green, COL.orange]); }
  return k.finish(root, { khu: 'hai-dang' });
}
void STAIR;
