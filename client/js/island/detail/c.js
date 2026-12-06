// detail/c.js — Lớp chi tiết khu C "Thư viện & Phố mua sắm" (đợt 2). Group 'C-detail', userData.detail = true.
// Thêm: quầy hàng mái bạt ×6, biển hiệu treo ×8, kệ sách ngoài trời ×3, bồn cây tròn có ghế ×4, chậu hoa ×16, cỏ chân tường ×40,
// học sinh ×6. KHÔNG làm: "lối lát đá" (vật liệu nền, ghi báo cáo), rêu decal.
import { Acc, PXM, px2w, rng, makePlacer, scan, tryAt, wallDecor, finish, stall, hangSign, bookshelf, planter, student, treeLayer, scatterTrees, flowerBed, umbrella, tileRect, grassPatches } from './kit.js';
import { TOWN_Y } from '../layout.js';
import { PAL } from '../sample/palette.js';

export function buildDetail(ctx, root) {
  const CX = 157.7, CZ = -157.7, W = px2w(CX, CZ), R = rng(0xC0DE), A = new Acc(), Y = TOWN_Y;
  const rc = (a, b, c, d) => { const [x0, z0] = W(a, b), [x1, z1] = W(c, d); return [x0, z0, x1, z1]; };
  // vùng cấm: đường ngang bắc/nam, 2 đường dọc giữa, sân vận động + đường chạy, sân khấu tròn, nhà vòm
  const P = makePlacer(ctx, [92.7, -190.7, 222.7, -124.7], [rc(0, 380, 1330, 442), rc(0, 736, 1330, 792), rc(488, 430, 568, 745), rc(812, 430, 868, 745), rc(860, 478, 1275, 700), rc(40, 480, 430, 740), rc(545, 440, 830, 745)]);
  // 1) quầy hàng mái bạt ×6 trên sân lát trước dãy cửa hàng (mặt quầy quay ra đường)
  const SZ = -171.0; let ns = 0;
  for (const x0 of [139.5, 146.3, 153.8, 162.8, 170.4, 177.0]) if (tryAt(P, 1.9, [[x0, SZ], [x0 + 1.7, SZ - 0.6], [x0 - 1.7, SZ - 0.6], [x0, SZ + 1.6]], (x, z) => { stall(A, x, Y, z, 0, ns); ns++; })) { /* ok */ }
  // 2) biển hiệu treo ×8: đầu hồi dãy cửa hàng (mặt tiền z = -179,4), thư viện, nhà arcade
  let nh = 0;
  for (const [x, z] of [[139.2, -179.2], [145.6, -179.2], [152.4, -179.2], [159.6, -179.2], [166.6, -179.2], [173.4, -179.2], [115.4, -172.1], [200.6, -173.8]]) { hangSign(A, x, Y + 2.35, z, 0, nh++); P.reserve(x, z + 0.5, 0.4); }
  // 3) kệ sách ngoài trời ×3: sân trước thư viện (quay mặt ra đường)
  scan(P, R, [96, -171.6, 126, -163.5], 3, 1.5, (x, z) => bookshelf(A, x, Y, z, 0), 300);
  // 4) bồn cây tròn có ghế ×4: sân lát nhà arcade + cạnh quầy hàng
  scan(P, R, [183, -179, 221, -166], 4, 2.2, (x, z, i) => planter(A, x, Y, z, i), 400);
  // 5) chậu hoa ×16 + cỏ chân tường ×40 theo mặt nhà; 6) học sinh ×6 trên sân lát và vỉa hè
  const d = wallDecor(P, A, R, Y, 16, 40);
  scan(P, R, [100, -172, 218, -166], 6, 0.7, (x, z, i) => student(A, x, Y + 0.08, z, R() * 6.28, i), 300);
  // ===== vòng 2: quảng trường gạch đỏ 2 tông trầm + viền kem, bồn hoa, ô dù, cỏ sáng, cây dày =====
  const H = (x, z) => Math.max(ctx.terrain.heightAt(x, z), TOWN_Y - 0.15);
  tileRect(A, P, [96, -178.8, 220, -164.7], Y + 0.05, 2.0, PAL.roof.color.clone().lerp(PAL.stoneWarm.color, 0.382), PAL.roofD.color.clone().lerp(PAL.stoneWarm.color, 0.382), 'stoneCream', 0.45);
  [104, 118, 132, 146, 160, 174, 188, 202, 214].forEach((x, i) => { P.take2(x, -166.9, 1.3) && flowerBed(A, x, Y + 0.09, -166.9, 1.0, i); });
  for (let i = 0; i < 10; i++) tryAt(P, 1.6, [[134 + i * 8.6, -168.4], [134 + i * 8.6, -175.4]], (x, z) => umbrella(A, x, Y + 0.08, z, i));
  grassPatches(A, P, R, [92.7, -190.7, 222.7, -124.7], 40, H, 2.8, 5.4);
  const okC = (x, z) => !(x > 94 && x < 222 && z > -180 && z < -164);   // quảng trường lát gạch: giữ trống lối đi
  const T = scatterTrees(P, R, [92.7, -190.7, 105, -125], 22, 1.45, [2, 2, 0, 0, 1, 3, 4, 4, 6], H, okC)
    .concat(scatterTrees(P, R, [138, -160, 222.7, -125], 28, 1.45, [2, 2, 0, 0, 1, 3, 4, 4, 6], H, okC))
    .concat(scatterTrees(P, R, [92.7, -190.7, 222.7, -179], 20, 1.45, [2, 2, 0, 0, 1, 3, 4, 4, 6], H, okC))
    .concat(scatterTrees(P, R, [92.7, -190.7, 222.7, -124.7], 25, 1.6, [2, 2, 0, 0, 1, 3, 4, 4, 6], H, okC))
    .concat(scatterTrees(P, R, [92.7, -190.7, 222.7, -124.7], 55, 0.85, [5], H, okC));
  return finish(root, 'C-detail', A, d.tufts, treeLayer(T, 'C', ctx), ctx);
}
