// detail/k.js — Lớp chi tiết khu K "Sân bay Cánh Diều" (đợt 2). Group 'K-detail', userData.detail = true.
// Thêm: ống gió sọc ×2, đèn viền đường băng ×40 (cách ≈ 5,7 m), diều Rubik ×5 trên mái nhà ga, xe kéo hành lý ×3, chậu hoa ×16,
// cỏ chân tường ×40, học sinh ×6. KHÔNG làm: vạch sơn sân đỗ (decal nền, ghi báo cáo), rêu decal.
import { Acc, px2w, rng, makePlacer, scan, tryAt, wallDecor, finish, windsock, kite, tug, student, treeLayer, scatterTrees, flowerBed, umbrella, grassPatches } from './kit.js';
import { TOWN_Y } from '../layout.js';

export function buildDetail(ctx, root) {
  const CX = 157.7, CZ = 157.7, W = px2w(CX, CZ), R = rng(0xA1B5), A = new Acc(), Y = TOWN_Y;
  const rc = (a, b, c, d) => { const [x0, z0] = W(a, b), [x1, z1] = W(c, d); return [x0, z0, x1, z1]; };
  const RZ = 165.7, X0 = 103.7, X1 = 211.7;   // đường băng (aircraft.js RWY): z = AIR[3] − 13, rộng 12 m
  const P = makePlacer(ctx, [91, 131, 224, 184], [[100.5, 156.8, 214.5, 174.5], [98.5, 135.0, 180.5, 158.0], [178.0, 147.0, 190.0, 158.5], [182.5, 135.5, 209.0, 154.0]]);   // đường băng + toàn bộ sân đỗ, đường lăn, kho nhiên liệu, nhà ga
  // 1) đèn viền đường băng ×40: 20 mỗi mép, cách ≈ 5,7 m; 2 đèn đầu/cuối mỗi mép màu xanh Rubik
  const STEP = (X1 - X0 - 3) / 19;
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
  // ===== vòng 2: vạch vàng sân đỗ, bồn hoa + ô dù trước nhà ga, cỏ sáng, cây =====
  const H = (x, z) => Math.max(ctx.terrain.heightAt(x, z), TOWN_Y - 0.15);
  const [ax0, az0, ax1, az1] = rc(595, 262, 825, 330);
  for (const z of [az0, az1]) if (!P.cols.some(c => Math.abs(c.z - z) < c.r + 0.5)) A.pad((ax0 + ax1) / 2, Y, z, ax1 - ax0, 0.3, 'rubikY');
  for (let x = ax0; x <= ax1 + 0.1; x += 6.85) if (!P.boxes.some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3) && !P.cols.some(c => Math.abs(c.x - x) < c.r + 0.3)) A.pad(x, Y, (az0 + az1) / 2, 0.3, az1 - az0, 'rubikY');
  for (let x = ax0 + 3.4; x < ax1; x += 6.85) A.pad(x, Y + 0.01, az1 - 1.2, 0.5, 0.5, 'rubikW', 0.78);
  for (const [i, x] of [[0, 189.0], [1, 198.5], [2, 202.0]]) P.take2(x, 148.0, 1.4) && flowerBed(A, x, Y, 148.0, 1.15, i);
  [189.5, 199.5, 203.0, 210.0].forEach((x, i) => { P.take2(x, 152.2, 1.4) && umbrella(A, x, Y, 152.2, i); });
  grassPatches(A, P, R, [91, 131, 224, 184], 34, H, 2.6, 5);
  const okK = (x, z) => !(x > 178 && x < 216 && z > 144 && z < 161) && !(x > 99 && x < 216 && z > 176.2 && z < 179.5) && ctx.terrain.heightAt(x, z) >= 0.7;   // giữ trống lối nhà ga, bụi xén nam, trên đất liền
  const TR = scatterTrees(P, R, [91, 131, 224, 184], 60, 1.6, [2, 2, 0, 0, 1, 3, 4, 6], H, okK).concat(scatterTrees(P, R, [91, 131, 224, 184], 35, 0.85, [5], H, okK));
  return finish(root, 'K-detail', A, d.tufts, treeLayer(TR, 'K', ctx), ctx);
}
