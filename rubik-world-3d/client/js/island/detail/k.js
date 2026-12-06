// detail/k.js — Lớp chi tiết khu K "Sân bay Cánh Diều" (đợt 2, vòng 2). Group 'K-detail', userData.detail = true.
// Thêm: ống gió sọc ×2, đèn viền đường băng ×40, diều Rubik ×5 trên mái nhà ga, xe kéo hành lý ×3 (né cánh máy bay),
// chậu hoa ×16, cỏ chân tường ×40, học sinh ×6 + mở rộng k-plus.js (áo tháp đồng hồ, hangar + biển chữ, mái ngói nhà ga, vạch số đường băng, cây tự nhiên).
import { Acc, rng, makePlacer, scan, tryAt, wallDecor, finish, windsock, kite, tug, student, umbrella } from './kit.js';
import { enhanceK } from './k-plus.js';
import { TOWN_Y } from '../layout.js';

export function buildDetail(ctx, root) {
  const R = rng(0xA1B5), A = new Acc(), Y = TOWN_Y;
  const RZ = 165.7, X0 = 103.7, X1 = 211.7;   // đường băng (aircraft.js RWY): z = AIR[3] − 13, rộng 12 m
  const P = makePlacer(ctx, [97.7, 136.7, 217.7, 178.7], [[X0 - 2, RZ - 8.5, X1 + 2, RZ + 8.5]]);
  // 1) đèn viền đường băng ×40: 20 mỗi mép, cách ≈ 5,7 m; 2 đèn đầu/cuối mỗi mép màu xanh Rubik
  const STEP = (X1 - X0 - 3) / 19;
  for (const sz of [-1, 1]) for (let i = 0; i < 20; i++) { const x = X0 + 1.5 + i * STEP, z = RZ + sz * 6.8, end = i < 2 || i > 17;
    A.box(x, Y + 0.02, z, 0.2, 0.2, 0.2, end ? 'rubikB' : 'lampGlow', 0, !end); }
  // 2) ống gió sọc ×2 ở mép đường băng phía bắc
  windsock(A, X0 + 6, Y, RZ - 8.4, 0); windsock(A, X1 - 8, Y, RZ - 8.4, 0);
  // 3) diều Rubik ×5 buộc trên mái nhà ga (thân nhà ga [183.7..203.7, 136.2..145.2], chân mái cao TOWN_Y + 5.6)
  const T = P.boxes.find(b => b.x0 > 180 && b.x0 < 190 && b.z0 > 134 && b.z0 < 138) || { x0: 183.7, x1: 203.7, z0: 136.2, z1: 145.2 };
  for (let i = 0; i < 5; i++) kite(A, T.x0 + 2 + i * ((T.x1 - T.x0 - 4) / 4), Y + 6.1, (T.z0 + T.z1) / 2 + (i % 2 ? 1.2 : -1.2), 0.3 + i * 0.4, i);
  // 4) xe kéo hành lý ×3 ở khoảng trống giữa các máy bay đỗ (tránh chạm cánh máy bay tại x = 117.7, 139.7, 161.7, 183.7)
  let nt = 0;
  for (const [x, z, ry] of [[128.8, 153.2, 0.2], [150.5, 152.6, -0.15], [173.0, 151.4, 0.1]]) {
    if (tryAt(P, 1.8, [[x, z], [x, z - 1.4], [x + 1.4, z]], (px, pz) => tug(A, px, Y, pz, ry, nt++))) { /* ok */ }
  }
  // 5) chậu hoa ×16 + cỏ chân tường ×40; 6) học sinh ×6 trước nhà ga và sân đỗ; ô dù hai bên sảnh (chừa lối cửa)
  const d = wallDecor(P, A, R, Y, 16, 40);
  scan(P, R, [150, 143, 215, 158], 6, 0.7, (x, z, i) => student(A, x, Y, z, R() * 6.28, i), 300);
  for (const [i, [ux, uz]] of [[0, [185.6, 148.2]], [1, [201.8, 148.2]]]) {
    tryAt(P, 1.4, [[ux, uz]], (x, z) => umbrella(A, x, Y, z, i));
  }
  // ===== vòng 2 nâng mật độ + áo mặt tiền + biển hangar (k-plus.js) =====
  const H = (x, z) => Math.max(ctx.terrain.heightAt(x, z), TOWN_Y - 0.15);
  const plus = enhanceK(ctx, A, P, R, Y, H);
  return finish(root, 'K-detail', A, d.tufts.concat(plus.tufts), plus.extra, ctx);
}
