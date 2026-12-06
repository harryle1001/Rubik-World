// detail/plaza.js — Lớp chi tiết khu "Quảng trường" (bùng binh Rubik) đợt 2. Group 'plaza-detail', userData.detail = true.
// Thêm (theo dot2-concept-n6/plaza/chi-tiet.json): 3 vòng gạch hoa văn đồng tâm quanh bệ Rubik, đài phun nhỏ ×4 (2 bên mỗi trục), quầy hàng mái sọc ×8,
// dây cờ đuôi nheo giăng giữa 8 cột đèn, bồn cây ×10, băng ghế gỗ ×10, ki-ốt ×2, cột đèn ngoài ×8, học sinh ×16, cây/bụi InstancedMesh + mảng cỏ tươi 2,5 cm.
// KHÔNG đụng khối Rubik (xoay ngẫu nhiên), bệ, 8 đèn, 4 ghế đá, bảng "Thị trấn xây bằng Toán" (đều của sample/plaza.js). Số đo theo φ; seed 0x7A2A.
import { Acc, rng, makePlacer, lamp, bench, kid, tree, stall, kiosk, fountain, planter, bunting, flowerPatch, treeLayer, scatterTrees, grassPatches, finish } from './kit-n6.js';
import { roadDist, pathDist, meadowAt, lotAt, BODHI, LAGOON, ROAD_W, PATH_W } from '../layout.js';
import { PHI, GATE3, TOWN_Y, PLAZA_C, PLAZA_RO, PLAZA_RP } from '../layout.js';

const PI = Math.PI, TAU = 2 * PI;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return Math.abs(d); };

export function buildDetail(ctx, root) {
  const Y = TOWN_Y, R = rng(0x7A2A), A = new Acc(), [cx, cz] = PLAZA_C, RO = PLAZA_RO, RP = PLAZA_RP, gz = GATE3[1], xf = GATE3[0] - 3, hw = 10 / PHI;
  const R1 = RP / PHI, R2 = RP / PHI / PHI, yP = Y + 0.06, hg = (x, z) => ctx.terrain ? ctx.terrain.heightAt(x, z) : Y - 0.15;
  const at = (r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  const onFore = (x, z) => x > cx + RO * 0.78 && x < xf && Math.abs(z - gz) < hw;
  const gy = (x, z) => { const d = Math.hypot(x - cx, z - cz); return d < RP ? yP : d < RO ? Y + 0.05 : onFore(x, z) ? Y + 0.09 : Math.max(hg(x, z), Y - 0.15); };
  const face = (x, z) => Math.atan2(cx - x, cz - z);   // quay mặt (trục +v) về tâm bệ
  // vùng cấm: lối chính (trục cổng → bệ → cây bồ đề), bảng ở mép bắc, lòng bệ
  const avoid = (x, z, m) => Math.hypot(x - cx, z - cz) > RO + 0.3 && (roadDist(x, z) < ROAD_W / 2 + m + 0.3 || pathDist(x, z) < PATH_W / 2 + m + 0.3 || !!meadowAt(x, z, m) || !!lotAt(x, z, m + 0.5) || Math.hypot(x - BODHI.x, z - BODHI.z) < BODHI.r + m + 1.2 || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + m + 2);
  const P = makePlacer(ctx, [cx - 48, cz - 48, cx + 44, cz + 48], [[cx - 30, gz - 2.8, xf + 2, gz + 2.8], { x: cx, z: cz, rx: 5.3, rz: 5.3 }, [cx - 3.2, cz + 10.6, cx + 3.2, cz + 13.4]], avoid);

  // ===== 1) 3 VÒNG GẠCH HOA VĂN đồng tâm quanh bệ (đè lên lát sẵn, chừa hai nhánh xoắn ốc vàng) =====
  { const arms = [PI * 0.62, PI * 1.62], rr0 = R2 + 0.32;
    const nearArm = (r, a, m) => { for (const a0 of arms) { const t = PI / 2 * Math.log(r / rr0) / Math.log(PHI); if (t < -0.05 || t > 2.6) continue; if (angDiff(a, a0 + t) < (0.95 + m) / r) return true; } return false; };
    const ring = (rIn, rOut, n, cols, pat) => { const rm = (rIn + rOut) / 2, d = rOut - rIn;
      for (let i = 0; i < n; i++) { const a = TAU * (i + 0.5) / n, [x, z] = at(rm, a), w = TAU * rm / n * 0.96; if (nearArm(rm, a, w / 2)) continue;
        const c = cols[i % cols.length], ry = -(a + PI / 2), yy = yP + 0.016;
        if (pat === 'diamond') A.flat(x, yy, z, d * 0.95, d * 0.95, c, ry + PI / 4); else A.flat(x, yy, z, w, d * 0.96, c, ry);
        if (pat === 'frame') A.flat(x, yy + 0.004, z, w * 0.52, d * 0.52, cols[(i + 2) % cols.length], ry); } };
    ring(5.45, 6.2, 56, ['rubikY', 'rubikR', 'rubikB', 'rubikG'], 'diamond');
    ring(6.32, 7.02, 68, ['rubikB', 'stoneCreamL', 'rubikR', 'stoneCreamL', 'rubikG', 'stoneCreamL'], 'plain');
    ring(8.4, 9.35, 84, ['rubikO', 'rubikY', 'rubikB', 'rubikG', 'rubikR'], 'frame'); }

  // ===== 2) ĐÀI PHUN ×4: mỗi trục (cổng ↔ bồ đề) 2 đài kẹp lối, cách lối ≥ 2,2 m =====
  for (const a0 of [0, PI]) for (const s of [-1, 1]) { const [x, z] = at(6.3, a0 + s * 0.36); fountain(A, x, gy(x, z), z, a0 + s); P.reserve(x, z, 1.3); }
  const placed = { stall: 0, kiosk: 0, planter: 0, bench: 0, lamp: 0, kid: 0, tree: 0 };
  // ===== 3) QUẦY HÀNG MÁI SỌC ×8: 4 trong vòng sân (chéo), 4 ngoài bãi cỏ =====
  for (const [i, a] of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4].entries()) { const [x, z] = at(9.9, a); if (P.take(x, z, 1.55)) { stall(A, x, gy(x, z), z, face(x, z), i); placed.stall++; } }
  for (const [i, a] of [0.43, 2.72, 3.56, 5.85, 1.2, 5.1, 0.9, 2.2, 4.0, 5.4, 1.9, 4.4].entries()) { if (placed.stall >= 8) break; const [x, z] = at(19.6, a); if (P.take(x, z, 1.7)) { stall(A, x, gy(x, z), z, face(x, z), i + 4); placed.stall++; } }
  // ===== 4) KI-ỐT ×2 ở hai đầu (bắc, nam) =====
  for (const half of [0, 1]) for (let k = 0; k < 90 && placed.kiosk < 2 - (half ? 0 : 0); k++) { const a = (half ? 4.71 : 1.57) + (((k % 2) ? 1 : -1) * Math.floor(k / 6) * 0.16), r = 19.3 + (k % 3) * 2.2, [x, z] = at(r, a); if (placed.kiosk !== half) break; if (P.take(x, z, 2.0)) { kiosk(A, x, gy(x, z), z, face(x, z), placed.kiosk); placed.kiosk++; } }
  // ===== 5) BỒN CÂY ×10 (8 trong vòng sân sau quầy, 2 ngoài) =====
  for (const k of [1, 3, 5, 7]) for (const s of [-1, 1]) { const [x, z] = at(11.7, k * PI / 4 + s * 0.22); if (placed.planter < 10 && P.take(x, z, 1.05)) { planter(A, x, gy(x, z), z, placed.planter, face(x, z) + PI); placed.planter++; } }
  for (const a of [0.62, 5.66, 2.5, 3.8, 1.15, 2.0, 4.3, 5.15]) { const [x, z] = at(18.4, a); if (placed.planter < 10 && P.take(x, z, 0.95)) { planter(A, x, gy(x, z), z, placed.planter, face(x, z)); placed.planter++; } }
  // ===== 6) BĂNG GHẾ GỖ ×10 (vòng trong, quay vào bệ) =====
  for (const k of [1, 3, 5, 7]) for (const s of [-1, 1]) { const [x, z] = at(10.3, k * PI / 4 + s * 0.36); if (placed.bench < 10 && P.take(x, z, 0.95)) { bench(A, x, gy(x, z), z, face(x, z)); placed.bench++; } }
  for (const a of [PI / 2 + 0.28, PI / 2 - 0.3, 3 * PI / 2 + 0.28, 3 * PI / 2 - 0.3, 0.7, 5.6, 2.45, 3.85, 1.05, 5.2]) { const [x, z] = at(10.4, a); if (placed.bench < 10 && P.take(x, z, 0.95)) { bench(A, x, gy(x, z), z, face(x, z)); placed.bench++; } }
  for (let k = 0; k < 60 && placed.bench < 10; k++) { const a = 0.35 + k * 0.17, [x, z] = at(10.3 + (k % 2) * 0.5, a); if (angDiff(a, 0) < 0.35 || angDiff(a, PI) < 0.35) continue; if (P.take(x, z, 0.95)) { bench(A, x, gy(x, z), z, face(x, z)); placed.bench++; } }
  // ===== 7) CỘT ĐÈN NGOÀI ×8 (mép ngoài bùng binh) + CÂY TÁN TRÒN (bãi cỏ quanh) =====
  for (let k = 0; k < 48 && placed.lamp < 8; k++) { const a = (k % 8) * PI / 4 + PI / 8 + ((k >> 3) % 2 ? 1 : -1) * Math.ceil((k >> 3) / 2) * 0.16, [x, z] = at(RO + 1.45 + (k >> 3) * 0.25, a); if (!onFore(x, z) && P.take(x, z, 0.48)) { lamp(A, x, gy(x, z), z); placed.lamp++; } }
  for (let t = 0; t < 1200 && placed.tree < 8; t++) { const a = R() * TAU, r = 23 + R() * 12, [x, z] = at(r, a); if (P.take(x, z, 2.2)) { tree(A, x, gy(x, z), z, 0.85 + R() * 0.45, placed.tree + 3); placed.tree++; } }
  // cụm hoa bụi: viền ngoài bùng binh và trong sân
  { let n = 0;
    for (let k = 0; k < 64 && n < 10; k++) { const a = k * 0.4 + 0.1, r = 11.2 + (k % 2) * 0.4, [x, z] = at(r, a); if (angDiff(a, 0) < 0.3 || angDiff(a, PI) < 0.3) continue; if (P.take(x, z, 0.42)) { flowerPatch(A, x, gy(x, z), z, R, n++); } }
    for (let k = 0; k < 24 && n < 18; k++) { const a = k * PI / 12 + 0.13, [x, z] = at(RO + 2.0, a); if (angDiff(a, 0) < 0.32 || angDiff(a, PI) < 0.32) continue; if (!onFore(x, z) && P.take(x, z, 0.42)) { flowerPatch(A, x, gy(x, z), z, R, n++); } } }
  // ===== 8) DÂY CỜ ĐUÔI NHEO giăng giữa 8 cột đèn trong (r = R − 1, độ cao 3,45 m ngang đầu đèn) =====
  for (let k = 0; k < 8; k++) { const a0 = PI / 8 + k * PI / 4, a1 = a0 + PI / 4, [x0, z0] = at(RP - 1, a0), [x1, z1] = at(RP - 1, a1); bunting(A, x0, yP + 3.45, z0, x1, yP + 3.45, z1, 9, 0.42, k); }
  // ===== 9) HỌC SINH ×16: tụm quanh bệ và trước quầy =====
  for (let t = 0; t < 3000 && placed.kid < 16; t++) { const near = placed.kid < 8, a = R() * TAU, r = near ? 5.5 + R() * 1.7 : 8.2 + R() * 2.6, [x, z] = at(r, a);
    if (angDiff(a, 0) < 0.3 || angDiff(a, PI) < 0.3) continue; if (P.take(x, z, 0.55)) { kid(A, x, gy(x, z), z, face(x, z) + (R() - 0.5) * 1.4, placed.kid + 2, 0.85 + R() * 0.2); placed.kid++; } }
  // mảng cỏ tươi 2,5 cm + cây/bụi InstancedMesh lấp chỗ trống quanh bùng binh (nửa tây, tránh trùng spawn)
  const lawnReg = [cx - 46, cz - 46, cx + 4, cz + 46];
  const outOk = (x, z) => Math.hypot(x - cx, z - cz) > RO + 4.5 && !onFore(x, z);
  grassPatches(A, P, R, lawnReg, 28, hg, 2.0, 4.4, ['grass', 'meadow', 'grassD'], outOk);
  const instList = scatterTrees(P, R, lawnReg, 48, 1.5, [0, 0, 1, 1, 2, 3], hg, outOk)
    .concat(scatterTrees(P, R, lawnReg, 30, 0.85, [4], hg, outOk));
  // cỏ chân vật ngoài sân
  const tufts = []; for (let t = 0; t < 200 && tufts.length < 90; t++) { const a = R() * TAU, r = RO + 1.4 + R() * 22, [x, z] = at(r, a); if (P.free(x, z, 0.3)) tufts.push([x, hg(x, z) - 0.02, z, 0.8 + R() * 0.7, R() * TAU]); }
  const g = finish(root, 'plaza-detail', A, tufts, ctx, treeLayer(instList, 'plaza', ctx));
  g.userData.counts = Object.assign({}, A.n, placed, { instTrees: instList.length });
  return g;
}
