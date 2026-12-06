// detail/k.js — Lớp chi tiết khu K "Sân bay Cánh Diều" (đợt 2). Group 'K-detail', userData.detail = true.
// Thêm: ống gió sọc ×2, đèn viền đường băng ×40 (cách ≈ 5,7 m), diều Rubik ×5 trên mái nhà ga, xe kéo hành lý ×3, chậu hoa ×16,
// cỏ chân tường ×40, học sinh ×6. KHÔNG làm: vạch sơn sân đỗ (decal nền, ghi báo cáo), rêu decal.
import { Acc, px2w, rng, makePlacer, scan, tryAt, wallDecor, finish, windsock, kite, tug, student } from './kit.js';
import { TOWN_Y } from '../layout.js';

export function buildDetail(ctx, root) {
  const CX = 157.7, CZ = 157.7, W = px2w(CX, CZ), R = rng(0xA1B5), A = new Acc(), Y = TOWN_Y;
  const rc = (a, b, c, d) => { const [x0, z0] = W(a, b), [x1, z1] = W(c, d); return [x0, z0, x1, z1]; };
  const RZ = 165.7, X0 = 103.7, X1 = 211.7;   // đường băng (aircraft.js RWY): z = AIR[3] − 13, rộng 12 m
  const P = makePlacer(ctx, [97.7, 136.7, 217.7, 178.7], [[X0 - 2, RZ - 8.5, X1 + 2, RZ + 8.5], rc(595, 262, 825, 330)]);   // đường băng + sân đỗ phía trên
  // 1) đèn viền đường băng ×40: 20 mỗi mép, cách ≈ 5,7 m; 2 đèn đầu/cuối mỗi mép màu xanh Rubik
  const STEP = (X1 - X0 - 3) / 19, glowBlue = [];
  for (const sz of [-1, 1]) for (let i = 0; i < 20; i++) { const x = X0 + 1.5 + i * STEP, z = RZ + sz * 6.8, end = i < 2 || i > 17;
    A.box(x, Y + 0.02, z, 0.2, 0.2, 0.2, end ? 'rubikB' : 'lampGlow', 0, !end); }
  // 2) ống gió sọc ×2 ở mép đường băng phía bắc
  windsock(A, X0 + 6, Y, RZ - 8.4, 0); windsock(A, X1 - 8, Y, RZ - 8.4, 0);
  // 3) diều Rubik ×5 buộc trên mái nhà ga (hộp [183.7,136.2,203.7,145.2], mái cao 9,2)
  const T = P.boxes.find(b => b.x0 > 180 && b.x0 < 190 && b.z0 > 134 && b.z0 < 138) || { x0: 183.7, x1: 203.7, z0: 136.2, z1: 145.2, top: 9.2 };
  for (let i = 0; i < 5; i++) kite(A, T.x0 + 2 + i * ((T.x1 - T.x0 - 4) / 4), T.top, (T.z0 + T.z1) / 2 + (i % 2 ? 1.2 : -1.2), 0.3 + i * 0.4, i);
  // 4) xe kéo hành lý ×3 ở sân đỗ (phần phía nam, cạnh đường lăn)
  let nt = 0; for (const [x, z, ry] of [[160, 153.6, 0.2], [166.5, 154.4, -0.15], [172.5, 153.2, 0.1]]) if (tryAt(P, 2.0, [[x, z], [x, z - 1.6], [x + 1.6, z]], (px, pz) => tug(A, px, Y, pz, ry, nt++))) { /* ok */ }
  // 5) chậu hoa ×16 + cỏ chân tường ×40; 6) học sinh ×6 trước nhà ga và sân đỗ
  const d = wallDecor(P, A, R, Y, 16, 40);
  scan(P, R, [150, 143, 215, 158], 6, 0.7, (x, z, i) => student(A, x, Y, z, R() * 6.28, i), 300);
  return finish(root, 'K-detail', A, d.tufts, [], ctx);
}
