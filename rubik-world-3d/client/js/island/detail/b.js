// detail/b.js — Lớp chi tiết khu B "Đồi thông & Phố Đà Lạt" (đợt 2, concept Flow nhóm N1). Group 'B-detail', userData.detail = true.
// Thêm: cột đèn gang ×10 (cách 13 m), dây đèn tròn ×4, ban công con tiện ×8, thông tầng thấp ×24, ghế gỗ ×6, chậu hoa ×16,
// cỏ chân tường ×40 (InstancedMesh), học sinh ×6. KHÔNG làm: rêu decal, tàu/xe (động). Số đo φ, seed cố định.
import { Acc, PXM, px2w, rng, makePlacer, scan, finish, pot, lamp, stringLights, balcony, pine, bench, student, treeLayer, scatterTrees, flowerBed, umbrella, tileRect, grassPatches, vegBed } from './kit.js';
import { TOWN_Y } from '../layout.js';

export function buildDetail(ctx, root) {
  const CX = 0, CZ = -223, W = px2w(CX, CZ), R = rng(0xB0D1), A = new Acc(), H = (x, z) => Math.max(ctx.terrain.heightAt(x, z), TOWN_Y - 0.15);
  const el = (X, Y, rx, rz) => { const [x, z] = W(X, Y); return { x, z, rx: rx / PXM, rz: rz / PXM }; }, rc = (a, b, c, d) => { const [x0, z0] = W(a, b), [x1, z1] = W(c, d); return [x0, z0, x1, z1]; };
  // vùng cấm (đọc từ ảnh kiểm kê trên-xuống): 2 hồ, nông trại + kho, đá thác, sân lát trái, bệ gỗ tròn, khu picnic, dải phố nhà
  const P = makePlacer(ctx, [-64, -256, 64, -190], [el(615, 570, 205, 115), el(930, 565, 112, 75), rc(815, 105, 1275, 395), rc(540, 70, 700, 225), rc(0, 100, 570, 395), rc(35, 425, 240, 615), [-35.5, -209.5, -21, -200], rc(0, 690, 1330, 810)]);
  const Z = -190.6, houses = P.boxes.filter(b => b.z0 < -196 && b.z0 > -199 && b.z1 < -193 && b.x1 - b.x0 > 4).sort((a, b) => a.x0 - b.x0);   // 16 nhà mặt phố (hộp tường sau)
  // 1) cột đèn gang ×10 cách 13 m (Fibonacci) dọc vỉa hè + 4 dây đèn tròn giữa các cặp cột
  const LX = Array.from({ length: 10 }, (_, i) => (i - 4.5) * 13);
  LX.forEach(x => lamp(A, x, TOWN_Y, Z));
  for (const i of [0, 2, 5, 7]) stringLights(A, LX[i], Z, LX[i + 1], Z, 3.0, 9);
  // 2) ban công con tiện ×8 trên tầng 2 (mỗi nhà thứ hai), nhô ra mặt tiền
  houses.filter((_, i) => i % 2 === 0).slice(0, 8).forEach(b => balcony(A, (b.x0 + b.x1) / 2, TOWN_Y + 2.55, b.z1 + 0.35, 0, Math.min(2.6, b.x1 - b.x0 - 1.2)));
  // 3) chậu hoa ×16 + cỏ chân tường ×40: mặt tiền nhà phố (cạnh bậc cửa)
  const tl = []; let np = 0;
  houses.filter((_, i) => i % 2 === 1).forEach(b => { for (const x of [b.x0 + 0.7, b.x1 - 0.7]) if (np < 16) pot(A, x, TOWN_Y, b.z1 + 0.75, np++); });   // nhà không có ban công: 2 chậu hai bên bậc cửa
  for (let i = 0; i < 40; i++) { const b = houses[i % houses.length]; tl.push([b.x0 + 0.5 + R() * (b.x1 - b.x0 - 1), TOWN_Y - 0.02, b.z1 + 0.4 + R() * 0.3, 0.8 + R() * 0.7, R() * 6.28]); }
  // 4) ghế gỗ ×6: 3 dọc phố, 3 quanh hồ lớn (quay mặt vào hồ)
  [-39, 13, 52].forEach(x => bench(A, x, TOWN_Y, Z + 0.2, 0));
  const [hx, hz] = W(615, 570); let nb = 0;
  for (let k = 0; k < 14 && nb < 3; k++) { const a = Math.PI * 0.12 + k * Math.PI * 2 / 14 * 1.0, x = hx + Math.cos(a) * 22.4, z = hz + Math.sin(a) * 13.2; if (Math.abs(x) > 11 && P.take(x, z, 0.9)) { bench(A, x, H(x, z), z, Math.atan2(hx - x, hz - z)); nb++; } }
  for (const x of [-4, 0, 4, 8]) P.reserve(x, -224.4, 3.0);   // giữ trống lối giữa khu (sweep: lấn 0,2 m ở vòng 1)
  // 5) thông tầng thấp ×24 giữa thông cao (chỗ trống giữa các cây có sẵn)
  scan(P, R, rc(230, 395, 1280, 690), 24, 0.6, (x, z, i) => pine(A, x, H(x, z), z, 0.85 + R() * 0.3, i), 900);
  // 6) học sinh ×6 trên vỉa hè (ra khỏi lối đi: sát chân bồn đèn)
  [-52, -26, -2, 26, 39, 57].forEach((x, i) => student(A, x, TOWN_Y, Z + 0.55, R() * 6.28, i));
  // ===== vòng 2: cây dày, cỏ sáng, vỉa hè lát đá, bồn hoa, ô dù =====
  tileRect(A, P, [-62, -193.4, 62, -190.0], TOWN_Y, 1.6, 'stoneCreamL', 'stoneWarmL');   // vỉa hè lát đá cuội trước dãy nhà
  const ringB = (e, k, n, ms, f) => { let c = 0; for (let i = 0; i < n; i++) for (const m of ms) { const a = i / n * 6.283 + k, x = e.x + Math.cos(a) * e.rx * m, z = e.z + Math.sin(a) * e.rz * m; if (P.take2(x, z, f === 'bed' ? 1.9 : 1.5)) { f === 'bed' ? flowerBed(A, x, H(x, z), z, 1.2, i) : umbrella(A, x, H(x, z), z, i); c++; break; } } return c; };
  ringB(el(615, 570, 205, 115), 0.5, 14, [1.14, 1.24, 1.34], 'umb'); ringB(el(615, 570, 205, 115), 0.1, 10, [1.14, 1.24, 1.34], 'bed'); ringB(el(930, 565, 112, 75), 0.2, 8, [1.25, 1.4], 'umb'); ringB(el(930, 565, 112, 75), 0.6, 6, [1.25, 1.4], 'bed');
  // 7) 7 luống rau nổi thẳng hàng ở nông trại (đông chuồng đỏ x = 36,9..54,1; cách nhau 2,9 m → hở 1,52 m đi lại, tránh P.boxes & P.cols)
  for (let r = 0; r < 7; r++) {
    const bx = 45.5, bw = 17.2, bd = 1.38, bz = -251.5 + r * 2.9;
    const hitB = P.boxes.some(b => bx + bw / 2 > b.x0 - 0.5 && bx - bw / 2 < b.x1 + 0.5 && bz + bd / 2 > b.z0 - 0.5 && bz - bd / 2 < b.z1 + 0.5);
    const hitC = P.cols.some(c => c.x > bx - bw / 2 - c.r - 0.4 && c.x < bx + bw / 2 + c.r + 0.4 && Math.abs(c.z - bz) < bd / 2 + c.r + 0.4);
    if (!hitB && !hitC) vegBed(A, bx, TOWN_Y, bz, bw, bd, r);
  }
  grassPatches(A, P, R, [-62, -254, 62, -194], 40, H, 2.6, 5.2);
  const okB = (x, z) => !(x > -6 && x < 10 && z > -227.5 && z < -221.5) && z < -200.5;
  const T = [];
  for (const [e, n, ms] of [[el(615, 570, 205, 115), 24, [1.28, 1.42]], [el(930, 565, 112, 75), 14, [1.34, 1.5]]]) {
    for (let i = 0; i < n; i++) for (const m of ms) {
      const a = i / n * 6.283 + 0.25, x = e.x + Math.cos(a) * e.rx * m, z = e.z + Math.sin(a) * e.rz * m;
      if (okB(x, z) && P.take(x, z, 1.5)) { const ty = [2, 2, 2, 0, 1, 3, 4][i % 7]; T.push([x, H(x, z) - 0.03, z, 0.9 + R() * 0.5, R() * 6.28, ty]); break; }
    }
  }
  T.push(...scatterTrees(P, R, [-62, -254, 62, -226], 45, 1.55, [2, 2, 2, 2, 0, 1, 3, 3, 4], H, okB));
  T.push(...scatterTrees(P, R, [-62, -254, 62, -194], 65, 1.65, [2, 2, 2, 2, 0, 1, 3, 3, 3, 4, 6], H, okB));
  T.push(...scatterTrees(P, R, [-62, -254, 62, -194], 60, 0.85, [5], H, okB));
  return finish(root, 'B-detail', A, tl, treeLayer(T, 'B', ctx), ctx);
}
