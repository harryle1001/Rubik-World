// detail/plaza.js — Lớp chi tiết khu "Quảng trường" (bùng binh Rubik) đợt 2. Group 'plaza-detail', userData.detail = true.
// Thêm (theo dot2-concept-n6/plaza/chi-tiet.json): 3 vòng gạch hoa văn đồng tâm quanh bệ Rubik, đài phun nhỏ ×4 (2 bên mỗi trục), quầy hàng mái sọc ×8,
// dây cờ đuôi nheo giăng giữa 8 cột đèn, bồn cây ×10, băng ghế gỗ ×10, ki-ốt ×2, cột đèn ngoài ×8, học sinh ×16, cây/bụi InstancedMesh + mảng cỏ tươi 2,5 cm.
// KHÔNG đụng khối Rubik (xoay ngẫu nhiên), bệ, 8 đèn, 4 ghế đá, bảng "Thị trấn xây bằng Toán" (đều của sample/plaza.js). Số đo theo φ; seed 0x7A2A.
import { Acc, rng, makePlacer, mutedCol, lamp, bench, kid, stall, umbrellaStand, kiosk, planter, bunting, flowerPatch, treeLayer, scatterTrees, grassPatches, finish } from './kit-n6.js';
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
  // giữ tượng Rubik quảng trường luôn hiển thị ở cả góc cam từ trên cao (81 m)
  for (const nm of ['plaza-rubik', 'plaza-rubik-stickers']) { const m = ctx.scene && ctx.scene.getObjectByName(nm); if (m) m.userData.itemR = 10; }
  // vùng cấm: lối chính (trục cổng → bệ → cây bồ đề), bảng ở mép bắc, lòng bệ + đài phun
  const avoid = (x, z, m) => onFore(x, z) || (Math.hypot(x - cx, z - cz) > RO + 0.3 && (roadDist(x, z) < ROAD_W / 2 + m + 0.3 || pathDist(x, z) < PATH_W / 2 + m + 0.3 || !!meadowAt(x, z, m) || !!lotAt(x, z, m + 0.5) || Math.hypot(x - BODHI.x, z - BODHI.z) < BODHI.r + m + 1.2 || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + m + 2));
  const P = makePlacer(ctx, [cx - 48, cz - 48, cx + 44, cz + 48], [[cx - 30, gz - 2.8, xf + 2, gz + 2.8], { x: cx, z: cz, rx: 6.45, rz: 6.45 }, [cx - 3.2, cz + 10.6, cx + 3.2, cz + 13.4]], avoid);

  // ===== 1) ĐÀI PHUN NƯỚC QUANH BỆ RUBIK (r = 4,86 → 6,24 m): nước xanh dịu + viền đá + 8 tia phun trắng =====
  { const N = 36, rIn = 4.86, rW = 5.98, rRim = 6.24, yW = yP + 0.14;
    const waterCol = mutedCol('rubikB', 'glass', 0.42);
    for (let i = 0; i < N; i++) {
      const a = TAU * (i + 0.5) / N, ry = -(a + PI / 2);
      const [wx, wz] = at((rIn + rW) / 2, a), ww = TAU * ((rIn + rW) / 2) / N * 1.05;
      A.flat(wx, yW, wz, ww, rW - rIn + 0.08, i % 4 === 0 ? 'flowerWhite' : waterCol, ry);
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

  // ===== 2) VÒNG GẠCH HOA VĂN GIẢM BÃO HOÀ (−28 %) QUANH ĐÀI PHUN + 4 THẢM GẠCH CHỮ NHẬT =====
  { const tileY = mutedCol('rubikY', 'stoneCream', 0.30), tileR = mutedCol('rubikR', 'stoneCream', 0.30),
      tileB = mutedCol('rubikB', 'stoneCream', 0.30), tileG = mutedCol('rubikG', 'stoneCream', 0.30),
      tileO = mutedCol('rubikO', 'stoneCream', 0.30);
    const ring = (rIn, rOut, n, cols, off = 0, yy = yP + 0.014) => {
      const rm = (rIn + rOut) / 2, d = rOut - rIn;
      for (let i = 0; i < n; i++) {
        const a = TAU * (i + 0.5 + off) / n, [x, z] = at(rm, a), w = TAU * rm / n * 0.94, ry = -(a + PI / 2);
        A.flat(x, yy, z, w, d, cols[i % cols.length], ry);
      }
    };
    ring(6.26, 6.40, 48, ['stoneCreamD', 'brass'], 0, yP + 0.012);
    ring(6.40, 6.92, 72, [tileY, tileR, tileB, tileG, tileO, 'stoneCreamL'], 0, yP + 0.015);
    ring(7.62, 8.26, 88, [tileB, 'stoneCreamL', tileR, tileY, tileG, tileO], 0.5, yP + 0.015);
    ring(8.26, 8.40, 56, ['stoneCreamD', 'brass'], 0, yP + 0.012);
    for (const a of [PI * 0.25, PI * 0.75, PI * 1.25, PI * 1.75]) {
      const [rx, rz] = at(10.6, a), ry = -(a + PI / 2);
      A.flat(rx, yP + 0.013, rz, 2.8, 1.35, 'stoneCreamD', ry);
      A.flat(rx, yP + 0.016, rz, 2.55, 1.1, tileO, ry);
      A.flat(rx, yP + 0.019, rz, 2.1, 0.72, tileB, ry);
      A.flat(rx, yP + 0.022, rz, 1.45, 0.42, tileY, ry);
    }
  }

  const placed = { stall: 0, umbrella: 0, kiosk: 0, planter: 0, bench: 0, lamp: 0, kid: 0, tree: 0 };
  // ===== 3) KI-ỐT ×2 ở hai đầu (bắc, nam) =====
  for (const half of [0, 1]) for (let k = 0; k < 120; k++) {
    if (placed.kiosk !== half) break;
    const a = (half ? 4.71 : 1.57) + (((k % 2) ? 1 : -1) * Math.floor(k / 6) * 0.16), r = 18.4 + (k % 5) * 1.9, [x, z] = at(r, a);
    if (P.take(x, z, 1.75)) { kiosk(A, x, gy(x, z), z, face(x, z), placed.kiosk); placed.kiosk++; }
  }
  // ===== 4) DÃY QUẦY CHỢ MÁI SỌC + DÙ SỌC GÓC TRÁI QUẢNG TRƯỜNG & MÉP BẮC (8–10 quầy + xe dù sọc) =====
  // Quầy góc trái (tây / tây-bắc) nằm trong khung cam plaza-ground: quầy đỏ-trắng, 2 quầy có dù sọc + xe dù sọc tiền cảnh trái
  const leftSpots = [
    [cx - 18.2, cz - 3.6, face(cx - 18.2, cz - 3.6), 0, false],    // quầy đỏ-trắng rìa trái (rõ nét ở plaza-ground)
    [cx - 15.8, cz - 14.2, face(cx - 15.8, cz - 14.2), 1, true],   // quầy xanh-trắng + dù sọc
    [cx - 11.8, cz - 16.5, face(cx - 11.8, cz - 16.5), 3, false],  // quầy vàng-trắng
    [cx + 1.5, cz - 21.2, face(cx + 1.5, cz - 21.2), 2, true],     // quầy xanh lá + dù sọc phía bắc
    [cx + 6.2, cz - 21.2, face(cx + 6.2, cz - 21.2), 0, false],    // quầy đỏ-trắng phía bắc
    [cx - 18.8, cz + 11.5, face(cx - 18.8, cz + 11.5), 1, false],
    [cx - 22.5, cz + 14.5, face(cx - 22.5, cz + 14.5), 2, false],
  ];
  for (const [x, z, ry, k, umb] of leftSpots) {
    if (placed.stall < 8 && P.take(x, z, 1.45)) { stall(A, x, gy(x, z), z, ry, k, umb); placed.stall++; }
  }
  // Xe đẩy dù sọc xanh-vàng + băng ghế + bồn hoa ngay góc trái rìa quảng trường (như concept plaza-ground)
  for (const [ux, uz] of [[cx - 16.8, cz + 4.8], [cx - 18.0, cz - 4.8], [cx - 15.8, cz + 8.6], [cx - 14.5, cz - 11.5]]) {
    if (placed.umbrella < 2 && P.take(ux, uz, 0.8)) { umbrellaStand(A, ux, gy(ux, uz), uz, face(ux, uz), placed.umbrella); placed.umbrella++; }
  }
  for (const [bx, bz] of [[cx - 17.4, cz - 4.2], [cx - 17.6, cz + 6.8]]) {
    if (P.take(bx, bz, 0.82)) { bench(A, bx, gy(bx, bz), bz, face(bx, bz)); placed.bench++; }
  }
  for (const [px, pz] of [[cx - 17.8, cz + 3.8], [cx - 17.4, cz - 6.8], [cx - 14.5, cz + 10.5]]) {
    if (P.take(px, pz, 0.78)) { planter(A, px, gy(px, pz), pz, placed.planter, face(px, pz)); placed.planter++; }
  }
  for (const r of [18.8, 21.0, 23.4]) {
    for (let k = 0; k < 28 && placed.stall < 9; k++) {
      const a = 3.6 + (k % 2 ? -1 : 1) * Math.floor(k / 2) * 0.16;
      const [x, z] = at(r, a);
      if (P.take(x, z, 1.55)) { stall(A, x, gy(x, z), z, face(x, z), placed.stall, placed.stall % 3 === 0); placed.stall++; }
    }
  }
  // ===== 5) BĂNG GHẾ GỖ ×10 + BỒN CÂY ×10 QUANH VÒNG TRONG & RÌA TRÁI (r = 11,4..14,8 m, quay vào bệ) =====
  for (const a of [PI * 0.72, PI * 1.18, PI * 0.42, PI * 1.58, PI * 0.18, PI * 1.82, PI * 0.58, PI * 1.42, PI * 0.85, PI * 1.32, PI * 0.28, PI * 1.72]) {
    if (placed.bench >= 10) break;
    const [x, z] = at(11.35, a);
    if (P.take(x, z, 0.85)) { bench(A, x, gy(x, z), z, face(x, z)); placed.bench++; }
  }
  for (const a of [PI * 0.65, PI * 0.82, PI * 1.15, PI * 1.32, PI * 0.32, PI * 1.68, PI * 0.14, PI * 1.86, PI * 0.48, PI * 1.48, PI * 0.92, PI * 1.08]) {
    if (placed.planter >= 10) break;
    const [x, z] = at(12.25, a);
    if (P.take(x, z, 0.8)) { planter(A, x, gy(x, z), z, placed.planter, face(x, z)); placed.planter++; }
  }
  for (const r of [17.8, 19.2]) {
    for (let k = 0; k < 32 && placed.planter < 10; k++) {
      const a = 0.6 + k * 0.19, [x, z] = at(r, a);
      if (angDiff(a, 0) < 0.55 || angDiff(a, PI) < 0.35) continue;
      if (P.take(x, z, 0.8)) { planter(A, x, gy(x, z), z, placed.planter, face(x, z)); placed.planter++; }
    }
  }
  // ===== 6) CỘT ĐÈN NGOÀI ×8 (mép ngoài bùng binh) + CỤM HOA BỤI =====
  for (let k = 0; k < 64 && placed.lamp < 8; k++) {
    const a = (k % 8) * PI / 4 + PI / 8 + ((k >> 3) % 2 ? 1 : -1) * Math.ceil((k >> 3) / 2) * 0.14;
    const [x, z] = at(RO + 1.35 + (k >> 3) * 0.25, a);
    if (!onFore(x, z) && P.take(x, z, 0.45)) { lamp(A, x, gy(x, z), z); placed.lamp++; }
  }
  // cụm hoa bụi: viền ngoài bùng binh và trong sân (không viền/bóng)
  { let n = 0;
    for (let k = 0; k < 64 && n < 12; k++) { const a = k * 0.4 + 0.1, r = 11.8 + (k % 2) * 0.4, [x, z] = at(r, a); if (angDiff(a, 0) < 0.3 || angDiff(a, PI) < 0.3) continue; if (P.take(x, z, 0.42)) { flowerPatch(A, x, gy(x, z), z, R, n++); } }
    for (let k = 0; k < 24 && n < 20; k++) { const a = k * PI / 12 + 0.13, [x, z] = at(RO + 2.0, a); if (angDiff(a, 0) < 0.32 || angDiff(a, PI) < 0.32) continue; if (!onFore(x, z) && P.take(x, z, 0.42)) { flowerPatch(A, x, gy(x, z), z, R, n++); } } }
  // ===== 7) DÂY CỜ ĐUÔI NHEO giăng giữa 8 cột đèn trong (độ cao 3,45 m) + 4 dây ngoài =====
  for (let k = 0; k < 8; k++) { const a0 = PI / 8 + k * PI / 4, a1 = a0 + PI / 4, [x0, z0] = at(RP - 1, a0), [x1, z1] = at(RP - 1, a1); bunting(A, x0, yP + 3.45, z0, x1, yP + 3.45, z1, 9, 0.42, k); }
  for (const k of [2, 3, 4, 5]) { const a0 = PI / 8 + k * PI / 4, a1 = a0 + PI / 4, [x0, z0] = at(RO + 1.35, a0), [x1, z1] = at(RO + 1.35, a1); bunting(A, x0, Y + 3.45, z0, x1, Y + 3.45, z1, 11, 0.55, k + 2); }
  // ===== 8) HỌC SINH ×16: tụm quanh đài phun, vòng ghế và dãy quầy trái =====
  for (let t = 0; t < 3000 && placed.kid < 16; t++) {
    const zone = placed.kid < 6 ? 0 : placed.kid < 11 ? 1 : 2;
    const a = zone === 2 ? PI * (0.72 + R() * 0.55) : R() * TAU;
    const r = zone === 0 ? 6.6 + R() * 1.4 : zone === 1 ? 9.2 + R() * 2.0 : 17.2 + R() * 3.8;
    const [x, z] = at(r, a);
    if (angDiff(a, 0) < 0.3 || angDiff(a, PI) < 0.3) continue;
    if (P.take(x, z, 0.55)) { kid(A, x, gy(x, z), z, face(x, z) + (R() - 0.5) * 1.4, placed.kid + 2, 0.85 + R() * 0.2); placed.kid++; }
  }
  // mảng cỏ tươi 2,5 cm + cây/bụi InstancedMesh theo đúng tỉ lệ concept (~78 % xanh nhiều tông, ~15 % vàng-lục dịu, ~7 % thu dịu)
  const lawnReg = [cx - 46, cz - 46, cx + 4, cz + 46];
  const outOk = (x, z) => Math.hypot(x - cx, z - cz) > RO + 4.8 && !onFore(x, z) && !(x > cx - 24 && x < cx + 10 && z > cz - 24 && z < cz + 14);
  grassPatches(A, P, R, lawnReg, 26, hg, 2.0, 4.4, ['grass', 'meadow', 'grassD'], (x, z) => Math.hypot(x - cx, z - cz) > RO + 4.8 && !onFore(x, z));
  // 24 cây xanh nhiều khối + điểm nhấn vàng dịu rải hợp lý, 100 % InstancedMesh (không kẹo mút, không chắn quầy trái)
  const instList = scatterTrees(P, R, lawnReg, 48, 2.1, [0, 0, 0, 0, 1, 1, 1, 2, 3, 3, 5], hg, outOk)
    .concat(scatterTrees(P, R, lawnReg, 28, 0.9, [4], hg, outOk));
  placed.tree = instList.filter(t => t[5] !== 4).length;
  // cỏ chân vật ngoài sân
  const tufts = []; for (let t = 0; t < 180 && tufts.length < 85; t++) { const a = R() * TAU, r = RO + 1.4 + R() * 22, [x, z] = at(r, a); if (P.free(x, z, 0.3)) tufts.push([x, hg(x, z) - 0.02, z, 0.8 + R() * 0.7, R() * TAU]); }
  const g = finish(root, 'plaza-detail', A, tufts, ctx, treeLayer(instList, 'plaza', ctx));
  g.userData.counts = Object.assign({}, A.n, placed, { instTrees: instList.length });
  return g;
}
