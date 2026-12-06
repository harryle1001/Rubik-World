// detail/plaza.js — Lớp chi tiết khu "Quảng trường" (bùng binh Rubik) đợt 2. Group 'plaza-detail', userData.detail = true.
// Thêm (theo dot2-concept-n6/plaza/chi-tiet.json): 3 vòng gạch hoa văn đồng tâm quanh bệ Rubik, đài phun nhỏ ×4 (2 bên mỗi trục), quầy hàng mái sọc ×8,
// dây cờ đuôi nheo giăng giữa 8 cột đèn, bồn cây ×10, băng ghế gỗ ×10, ki-ốt ×2, cột đèn ngoài ×8, học sinh ×16, cây/bụi InstancedMesh + mảng cỏ tươi 2,5 cm.
// KHÔNG đụng khối Rubik (xoay ngẫu nhiên), bệ, 8 đèn, 4 ghế đá, bảng "Thị trấn xây bằng Toán" (đều của sample/plaza.js). Số đo theo φ; seed 0x7A2A.
import { Acc, rng, makePlacer, lamp, bench, kid, tree, stall, kiosk, planter, bunting, flowerPatch, treeLayer, scatterTrees, grassPatches, finish } from './kit-n6.js';
import { roadDist, pathDist, meadowAt, lotAt, BODHI, LAGOON, ROAD_W, PATH_W } from '../layout.js';
import { PHI, GATE3, TOWN_Y, PLAZA_C, PLAZA_RO, PLAZA_RP } from '../layout.js';

const PI = Math.PI, TAU = 2 * PI;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return Math.abs(d); };

export function buildDetail(ctx, root) {
  const Y = TOWN_Y, R = rng(0x7A2A), A = new Acc(), [cx, cz] = PLAZA_C, RO = PLAZA_RO, RP = PLAZA_RP, gz = GATE3[1], xf = GATE3[0] - 3, hw = 10 / PHI;
  const yP = Y + 0.06, hg = (x, z) => ctx.terrain ? ctx.terrain.heightAt(x, z) : Y - 0.15;
  const at = (r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  const onFore = (x, z) => x > cx + RO * 0.78 && x < xf && Math.abs(z - gz) < hw;
  const gy = (x, z) => { const d = Math.hypot(x - cx, z - cz); return d < RP ? yP : d < RO ? Y + 0.05 : onFore(x, z) ? Y + 0.09 : Math.max(hg(x, z), Y - 0.15); };
  const face = (x, z) => Math.atan2(cx - x, cz - z);   // quay mặt (trục +v) về tâm bệ
  // vùng cấm: lối chính (trục cổng → bệ → cây bồ đề), bảng ở mép bắc, lòng bệ + đài phun
  const avoid = (x, z, m) => Math.hypot(x - cx, z - cz) > RO + 0.3 && (roadDist(x, z) < ROAD_W / 2 + m + 0.3 || pathDist(x, z) < PATH_W / 2 + m + 0.3 || !!meadowAt(x, z, m) || !!lotAt(x, z, m + 0.5) || Math.hypot(x - BODHI.x, z - BODHI.z) < BODHI.r + m + 1.2 || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + m + 2);
  const P = makePlacer(ctx, [cx - 48, cz - 48, cx + 44, cz + 48], [[cx - 30, gz - 2.8, xf + 2, gz + 2.8], { x: cx, z: cz, rx: 6.45, rz: 6.45 }, [cx - 3.2, cz + 10.6, cx + 3.2, cz + 13.4]], avoid);

  // ===== 1) ĐÀI PHUN NƯỚC QUANH BỆ RUBIK (r = 4,86 → 6,24 m): nước xanh + viền đá + 8 tia phun trắng =====
  { const N = 36, rIn = 4.86, rW = 5.98, rRim = 6.24, yW = yP + 0.14;
    for (let i = 0; i < N; i++) {
      const a = TAU * (i + 0.5) / N, ry = -(a + PI / 2);
      const [wx, wz] = at((rIn + rW) / 2, a), ww = TAU * ((rIn + rW) / 2) / N * 1.05;
      A.flat(wx, yW, wz, ww, rW - rIn + 0.08, i % 4 === 0 ? 'flowerWhite' : 'rubikB', ry);
      const [rx, rz] = at((rW + rRim) / 2, a), rw = TAU * ((rW + rRim) / 2) / N * 1.06;
      A.box(rx, yP, rz, rw, 0.28, rRim - rW, i % 2 ? 'stoneCreamL' : 'stoneCream', ry);
      A.box(rx, yP + 0.28, rz, rw * 1.02, 0.05, rRim - rW + 0.06, 'stoneCreamD', ry);
    }
    for (let k = 0; k < 8; k++) {
      const a = PI / 8 + k * PI / 4, [fx, fz] = at(5.46, a);
      A.cone(fx, yW + 0.02, fz, 0.14, 1.15, 'flowerWhite', 6);
      A.sph(fx, yW + 1.24, fz, 0.11, 'flowerWhite');
      for (let j = 0; j < 4; j++) { const ja = a + j * PI / 2; A.sph(fx + Math.cos(ja) * 0.22, yW + 0.65 - (j % 2) * 0.22, fz + Math.sin(ja) * 0.22, 0.06, 'flowerWhite'); }
    }
    ctx.colliders = ctx.colliders || [];
    ctx.colliders.push({ x: cx, z: cz, r: 6.32 });
  }

  // ===== 2) VÒNG GẠCH HOA VĂN NHIỀU MÀU QUANH ĐÀI PHUN + 4 THẢM GẠCH CHỮ NHẬT =====
  { const ring = (rIn, rOut, n, cols, off = 0, yy = yP + 0.014) => {
      const rm = (rIn + rOut) / 2, d = rOut - rIn;
      for (let i = 0; i < n; i++) {
        const a = TAU * (i + 0.5 + off) / n, [x, z] = at(rm, a), w = TAU * rm / n * 1.04, ry = -(a + PI / 2);
        A.flat(x, yy, z, w, d, cols[i % cols.length], ry);
      }
    };
    ring(6.26, 6.40, 48, ['stoneCreamD', 'brass'], 0, yP + 0.012);
    ring(6.40, 6.92, 72, ['rubikY', 'rubikR', 'rubikB', 'rubikG', 'rubikO', 'flowerWhite'], 0, yP + 0.015);
    ring(7.62, 8.30, 88, ['rubikB', 'stoneCreamL', 'rubikR', 'rubikY', 'rubikG', 'rubikO'], 0.5, yP + 0.015);
    ring(8.30, 8.44, 56, ['brass', 'stoneCreamD'], 0, yP + 0.012);
    for (const a of [PI * 0.25, PI * 0.75, PI * 1.25, PI * 1.75]) {
      const [rx, rz] = at(10.6, a), ry = -(a + PI / 2);
      A.flat(rx, yP + 0.013, rz, 2.8, 1.35, 'stoneCreamD', ry);
      A.flat(rx, yP + 0.016, rz, 2.55, 1.1, 'rubikO', ry);
      A.flat(rx, yP + 0.019, rz, 2.1, 0.72, 'rubikB', ry);
      A.flat(rx, yP + 0.022, rz, 1.45, 0.42, 'rubikY', ry);
    }
  }

  const placed = { stall: 0, kiosk: 0, planter: 0, bench: 0, lamp: 0, kid: 0, tree: 0 };
  // ===== 3) KI-ỐT ×2 ở hai đầu (bắc, nam) =====
  for (const half of [0, 1]) for (let k = 0; k < 120; k++) {
    if (placed.kiosk !== half) break;
    const a = (half ? 4.71 : 1.57) + (((k % 2) ? 1 : -1) * Math.floor(k / 6) * 0.16), r = 18.4 + (k % 5) * 1.9, [x, z] = at(r, a);
    if (P.take(x, z, 1.75)) { kiosk(A, x, gy(x, z), z, face(x, z), placed.kiosk); placed.kiosk++; }
  }
  // ===== 4) DÃY QUẦY CHỢ MÁI BẠT SỌC MÀU BÊN TRÁI QUẢNG TRƯỜNG + MÉP BẮC (10 quầy) =====
  // Dãy trái (tây-bắc cạnh nhà xanh & tây-nam ven quảng trường): quay mặt về quảng trường / lối đi
  const leftStalls = [
    [cx - 17.8, cz - 16.5, face(cx - 17.8, cz - 16.5)],
    [cx - 21.2, cz - 16.8, face(cx - 21.2, cz - 16.8)],
    [cx - 24.6, cz - 17.0, face(cx - 24.6, cz - 17.0)],
    [cx - 28.0, cz - 17.2, face(cx - 28.0, cz - 17.2)],
    [cx - 19.0, cz + 11.5, face(cx - 19.0, cz + 11.5)],
    [cx - 22.5, cz + 14.5, face(cx - 22.5, cz + 14.5)],
  ];
  for (const [x, z, ry] of leftStalls) {
    if (placed.stall < 6 && P.take(x, z, 1.45)) { stall(A, x, gy(x, z), z, ry, placed.stall); placed.stall++; }
  }
  // Hàng quầy mép bắc / tây + dự phòng quanh vòng ngoài (quét cả r = 18,4..25 m để đủ 10/10 quầy)
  for (const r of [18.6, 20.5, 22.8, 25.0]) {
    for (let k = 0; k < 28 && placed.stall < 10; k++) {
      const a = 3.55 + (k % 2 ? -1 : 1) * Math.floor(k / 2) * 0.16 + (k < 8 ? 1.1 : 0);
      const [x, z] = at(r, a);
      if (P.take(x, z, 1.55)) { stall(A, x, gy(x, z), z, face(x, z), placed.stall); placed.stall++; }
    }
  }
  // ===== 5) BĂNG GHẾ GỖ ×10 + BỒN CÂY ×10 QUANH VÒNG TRONG (r = 11,4..12,2 m, quay vào bệ) =====
  for (let k = 0; k < 12 && placed.bench < 10; k++) {
    const a = k * TAU / 12 + 0.26;
    if (angDiff(a, 0) < 0.34 || angDiff(a, PI) < 0.34 || angDiff(a, PI / 2) < 0.38 || angDiff(a, 3 * PI / 2) < 0.3) continue;
    const [x, z] = at(11.35, a);
    if (P.take(x, z, 0.92)) { bench(A, x, gy(x, z), z, face(x, z)); placed.bench++; }
  }
  for (let k = 0; k < 24 && placed.bench < 10; k++) {
    const a = 0.35 + k * 0.24, [x, z] = at(11.4, a);
    if (angDiff(a, 0) < 0.34 || angDiff(a, PI) < 0.34 || angDiff(a, PI / 2) < 0.38) continue;
    if (P.take(x, z, 0.92)) { bench(A, x, gy(x, z), z, face(x, z)); placed.bench++; }
  }
  for (let k = 0; k < 24 && placed.planter < 10; k++) {
    const a = k * TAU / 24 + 0.13;
    if (angDiff(a, 0) < 0.26 || angDiff(a, PI) < 0.26 || angDiff(a, PI / 2) < 0.32) continue;
    const [x, z] = at(12.25, a);
    if (P.take(x, z, 0.85)) { planter(A, x, gy(x, z), z, placed.planter, face(x, z)); placed.planter++; }
  }
  for (const r of [17.8, 19.4, 21.0]) {
    for (let k = 0; k < 32 && placed.planter < 10; k++) {
      const a = 0.35 + k * 0.19, [x, z] = at(r, a);
      if (angDiff(a, 0) < 0.28 || angDiff(a, PI) < 0.28) continue;
      if (P.take(x, z, 0.85)) { planter(A, x, gy(x, z), z, placed.planter, face(x, z)); placed.planter++; }
    }
  }
  // ===== 6) CỘT ĐÈN NGOÀI ×8 (mép ngoài bùng binh) + CÂY TÁN TRÒN (gồm tán vàng/cam điểm nhấn) =====
  for (let k = 0; k < 64 && placed.lamp < 8; k++) {
    const a = (k % 8) * PI / 4 + PI / 8 + ((k >> 3) % 2 ? 1 : -1) * Math.ceil((k >> 3) / 2) * 0.14;
    const [x, z] = at(RO + 1.35 + (k >> 3) * 0.25, a);
    if (!onFore(x, z) && P.take(x, z, 0.45)) { lamp(A, x, gy(x, z), z); placed.lamp++; }
  }
  for (let t = 0; t < 1200 && placed.tree < 8; t++) {
    const a = R() * TAU, r = 22 + R() * 14, [x, z] = at(r, a);
    if (P.take(x, z, 2.2)) {
      const pal = placed.tree % 3 === 0 ? 'gold' : placed.tree % 3 === 1 ? 'orange' : null;
      tree(A, x, gy(x, z), z, 0.88 + R() * 0.42, placed.tree + 3, pal);
      placed.tree++;
    }
  }
  // cụm hoa bụi: viền ngoài bùng binh và trong sân
  { let n = 0;
    for (let k = 0; k < 64 && n < 10; k++) { const a = k * 0.4 + 0.1, r = 11.8 + (k % 2) * 0.4, [x, z] = at(r, a); if (angDiff(a, 0) < 0.3 || angDiff(a, PI) < 0.3) continue; if (P.take(x, z, 0.42)) { flowerPatch(A, x, gy(x, z), z, R, n++); } }
    for (let k = 0; k < 24 && n < 18; k++) { const a = k * PI / 12 + 0.13, [x, z] = at(RO + 2.0, a); if (angDiff(a, 0) < 0.32 || angDiff(a, PI) < 0.32) continue; if (!onFore(x, z) && P.take(x, z, 0.42)) { flowerPatch(A, x, gy(x, z), z, R, n++); } } }
  // ===== 7) DÂY CỜ ĐUÔI NHEO giăng giữa 8 cột đèn trong (r = R − 1, độ cao 3,45 m ngang đầu đèn) + 4 dây ngoài =====
  for (let k = 0; k < 8; k++) { const a0 = PI / 8 + k * PI / 4, a1 = a0 + PI / 4, [x0, z0] = at(RP - 1, a0), [x1, z1] = at(RP - 1, a1); bunting(A, x0, yP + 3.45, z0, x1, yP + 3.45, z1, 9, 0.42, k); }
  for (const k of [2, 3, 4, 5]) { const a0 = PI / 8 + k * PI / 4, a1 = a0 + PI / 4, [x0, z0] = at(RO + 1.35, a0), [x1, z1] = at(RO + 1.35, a1); bunting(A, x0, Y + 3.45, z0, x1, Y + 3.45, z1, 11, 0.55, k + 2); }
  // ===== 8) HỌC SINH ×16: tụm quanh đài phun, vòng ghế và dãy quầy trái =====
  for (let t = 0; t < 3000 && placed.kid < 16; t++) {
    const zone = placed.kid < 6 ? 0 : placed.kid < 11 ? 1 : 2;
    const a = zone === 2 ? PI * (0.65 + R() * 0.7) : R() * TAU;
    const r = zone === 0 ? 6.6 + R() * 1.4 : zone === 1 ? 9.0 + R() * 2.2 : 17.2 + R() * 3.8;
    const [x, z] = at(r, a);
    if (angDiff(a, 0) < 0.3 || angDiff(a, PI) < 0.3) continue;
    if (P.take(x, z, 0.55)) { kid(A, x, gy(x, z), z, face(x, z) + (R() - 0.5) * 1.4, placed.kid + 2, 0.85 + R() * 0.2); placed.kid++; }
  }
  // mảng cỏ tươi 2,5 cm + cây/bụi InstancedMesh (gồm cây tán vàng/cam) lấp chỗ trống quanh bùng binh
  const lawnReg = [cx - 46, cz - 46, cx + 4, cz + 46];
  const outOk = (x, z) => Math.hypot(x - cx, z - cz) > RO + 4.5 && !onFore(x, z);
  grassPatches(A, P, R, lawnReg, 28, hg, 2.0, 4.4, ['grass', 'meadow', 'grassD'], outOk);
  const instList = scatterTrees(P, R, lawnReg, 50, 1.5, [0, 0, 1, 2, 3, 3, 5], hg, outOk)
    .concat(scatterTrees(P, R, lawnReg, 30, 0.85, [4], hg, outOk));
  // cỏ chân vật ngoài sân
  const tufts = []; for (let t = 0; t < 200 && tufts.length < 90; t++) { const a = R() * TAU, r = RO + 1.4 + R() * 22, [x, z] = at(r, a); if (P.free(x, z, 0.3)) tufts.push([x, hg(x, z) - 0.02, z, 0.8 + R() * 0.7, R() * TAU]); }
  const g = finish(root, 'plaza-detail', A, tufts, ctx, treeLayer(instList, 'plaza', ctx));
  g.userData.counts = Object.assign({}, A.n, placed, { instTrees: instList.length });
  return g;
}
