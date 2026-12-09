// detail/spawn.js — Lớp chi tiết khu "Cổng trường" (spawn) đợt 2. Group 'spawn-detail', userData.detail = true.
// Thêm (theo concept dot2-concept-n6/spawn/chi-tiet.json): dải gạch màu lối chính sân đón + lối gạch trước 2 cánh trường, luống hoa ×12 có hàng rào cây ×16,
// băng rôn ×8 (cổng + 2 lầu tháp) + dây cờ đuôi nheo dọc 2 cánh, cột đèn ×10 (cách 11 m), băng ghế ×8, giá xe đạp ×2 (6 xe), bảng tin ×2,
// cây tán tròn ×10 + cây/bụi InstancedMesh lấp chỗ trống + mảng cỏ tươi 2,5 cm (polygonOffset), học sinh ×12, chậu hoa ×10, cỏ. Số đo theo φ; seed 0x516A.
import { Acc, rng, makePlacer, mutedCol, lamp, bench, kid, board, bikeRack, banner, bunting, flowerBed, flowerPatch, hedge, pot, treeLayer, scatterTrees, grassPatches, finish } from './kit-n6.js';
import { roadDist, pathDist, meadowAt, lotAt, BODHI, LAGOON, ROAD_W, PATH_W } from '../layout.js';
import { PHI, GATE3, TOWN_Y, PLAZA_C, PLAZA_RO } from '../layout.js';
import { FRONT } from '../school-front.js';

export function buildDetail(ctx, root) {
  const Y = TOWN_Y, R = rng(0x516A), A = new Acc(), gz = GATE3[1], xf = FRONT.xf, [cx, cz] = PLAZA_C;
  const hg = (x, z) => ctx.terrain ? ctx.terrain.heightAt(x, z) : Y - 0.15;
  const xs = xf - 0.35, FORE_X0 = cx + PLAZA_RO * 0.78, hw = 10 / PHI;   // sân đón: x ∈ [FORE_X0, xf), |z − gz| < hw
  const onFore = (x, z) => x > FORE_X0 && x < xf && Math.abs(z - gz) < hw;
  const gy = (x, z) => onFore(x, z) ? Y + 0.09 : Math.max(hg(x, z), Y - 0.15);
  // vùng cấm: lối đi chính rộng 5 m (|z - gz| < 2,5) + bùng binh + vùng bảng plaza
  const KEEP = [[cx - 2, gz - 2.5, xf + 3, gz + 2.5], { x: cx, z: cz, rx: PLAZA_RO + 1.4, rz: PLAZA_RO + 1.4 }];
  const avoid = (x, z, m) => !onFore(x, z) && (roadDist(x, z) < ROAD_W / 2 + m + 0.3 || pathDist(x, z) < PATH_W / 2 + m + 0.3 || !!meadowAt(x, z, m) || !!lotAt(x, z, m + 0.5) || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + m + 2 || Math.hypot(x - BODHI.x, z - BODHI.z) < BODHI.r + m + 1);
  const P = makePlacer(ctx, [cx - 12, gz - 52, xf + 1, gz + 54], KEEP, avoid);
  const wings = FRONT.wings, L = FRONT.L, BAY = L / 8;

  // ===== 1) SÂN GẠCH LÁT HOA VĂN SÁNG ẤM TRƯỚC CỔNG + LỐI GẠCH NUNG HAI CÁNH =====
  // Hai dải gạch đất nung sáng (pha cát ấm để vẫn tươi sáng trong bóng cổng) + lối đá kem sáng khảm thoi cam/vàng dịu
  { const x0 = FORE_X0 + 0.8, x1 = xf - 0.15, yy = Y + 0.094;
    const warmTerr = mutedCol('roofL', 'sand', 0.38), softO = mutedCol('rubikO', 'sand', 0.22), softY = mutedCol('rubikY', 'stoneCream', 0.22);
    const brickFore = (za, zb) => {
      const pw = 0.62, ph = 0.31, cl = ['sandWet', 'sand', warmTerr, 'stoneWarmL', 'sandWet'];
      let row = 0;
      for (let z = za; z < zb - 0.02; z += ph, row++) {
        for (let x = x0 + (row % 2) * pw / 2; x < x1 - 0.05; x += pw) {
          const w = Math.min(pw - 0.04, x1 - x - 0.02); if (w < 0.2) continue;
          A.flat(x + w / 2, yy, z + ph / 2, w, ph - 0.04, cl[Math.floor(R() * cl.length)]);
        }
      }
    };
    brickFore(gz - hw + 0.45, gz - 2.2);
    brickFore(gz + 2.2, gz + hw - 0.45);
    const cw = 0.85, ch = 0.68, stoneCl = ['stoneCreamL', 'stoneCream', 'stoneWarmL', 'stoneCreamL'];
    for (const s of [-1, 1]) A.flat((x0 + x1) / 2, yy + 0.002, gz + s * 2.18, x1 - x0, 0.22, 'stoneWarm');
    let col = 0;
    for (let x = x0; x < x1 - 0.2; x += cw, col++) {
      const w = Math.min(cw - 0.05, x1 - x - 0.02);
      for (let j = -2; j <= 2; j++) {
        const z = gz + j * ch + (col % 2 ? 0.16 : -0.16);
        if (Math.abs(z - gz) > 1.85) continue;
        A.flat(x + w / 2, yy + 0.003, z, w, ch - 0.06, stoneCl[(col + j + 4) % stoneCl.length]);
      }
      if (col % 2 === 0 && x + cw / 2 < x1 - 0.6) {
        A.flat(x + cw / 2, yy + 0.006, gz, 0.46, 0.46, softO, Math.PI / 4);
        A.flat(x + cw / 2, yy + 0.008, gz, 0.24, 0.24, softY, Math.PI / 4);
      }
    }
  }
  const brick = (z0, z1, xa, xb) => { const pw = 0.62, ph = 0.31, cl = ['roofL', 'sandWet', 'stoneWarmL', 'roofL', 'sand', 'roof']; let row = 0;
    for (let z = z0; z < z1 - 0.01; z += ph, row++) for (let x = xa + (row % 2) * pw / 2; x < xb - 0.05; x += pw) { const w = Math.min(pw - 0.04, xb - x - 0.02); if (w < 0.2) continue; A.flat(x + w / 2, hg(x, z) + 0.03, z + ph / 2, w, ph - 0.04, cl[Math.floor(R() * cl.length)]); } };
  brick(FRONT.wings[0].z - L / 2, gz - hw + 0.2, xf - 3.1, xf - 0.1);
  brick(gz + hw - 0.2, wings[1].z + L / 2, xf - 3.1, xf - 0.1);

  // ===== 2) CỘT ĐÈN ×10 (cách 11 m dọc lối) =====
  let nl = 0; const L1 = (x, z) => { if (P.take(x, z, 0.5)) { lamp(A, x, gy(x, z), z); nl++; } };
  for (const n of [-3, -2, -1, 1, 2, 3]) L1(xf - 1.0, gz + 11 * n);
  for (const x of [xf - 8.6, xf - 5.2]) for (const s of [-1, 1]) L1(x, gz + s * (hw - 0.3));

  // ===== 3) BĂNG RÔN ×8: 4 dải gọn trên tường cổng + 4 trên 2 lầu tháp + dây cờ đuôi nheo dọc 2 cánh =====
  const GATE_FRONT = xf - 0.12;
  for (const s of [-1, 1]) for (const u of [4.2, 6.4]) banner(A, GATE_FRONT, 4.35, gz + s * u, -Math.PI / 2, 0, 0.62, 1.85);
  for (const w of wings) for (const s of [-1, 1]) banner(A, w.tx - FRONT.A / 2 - 0.2, 3.7, w.tz + s * 2.25, -Math.PI / 2, w.s + s + 2, 0.7, 2.6);
  for (const w of wings) for (let i = 0; i < 8; i++) { const za = w.z - L / 2 + i * BAY, zb = za + BAY; bunting(A, xs, 4.75, za + 0.1, xs, 4.75, zb - 0.1, 7, 0.28, i + (w.s > 0 ? 2 : 0)); }

  // ===== 4) GIÁ XE ĐẠP ×2 (sát hành lang cánh bắc & tiền cảnh nam) + BẢNG TIN ×2 trước cổng =====
  const RC = (x, z, hx, hz) => P.takeRect(x - hx, z - hz, x + hx, z + hz);
  let nbk = 0;
  for (const [x, z, ry, k] of [[xf - 4.2, gz - hw - 1.35, 0, 0], [xf - 8.2, gz + hw + 0.6, Math.PI / 5, 3], [xf - 1.5, gz + hw + 8.0, Math.PI / 2, 3]]) {
    const hx = Math.abs(Math.sin(ry)) > 0.5 ? 0.5 : 2.1, hz = Math.abs(Math.sin(ry)) > 0.5 ? 2.1 : 0.5;
    if (nbk < 2 && RC(x, z, hx, hz)) { bikeRack(A, x, gy(x, z), z, ry, k); nbk++; }
  }
  let nbd = 0;
  for (const [x, z, ry] of [[xf - 3.6, gz - 5.25, -Math.PI * 0.28], [xf - 3.2, gz + 17.5, Math.PI / 2], [xf - 6.8, gz - 5.45, 0]]) {
    if (nbd < 2 && RC(x, z, 0.9, 0.5)) { board(A, x, gy(x, z), z, ry, 0); nbd++; }
  }

  // ===== 5) BĂNG GHẾ ×8 (dọc vườn bắc + hành lang cánh để thấy rõ từ cam spawn) =====
  let nbn = 0;
  for (const [x, z, ry] of [
    [xf - 7.2, gz - hw - 1.4, 0], [xf - 11.2, gz - hw - 1.4, 0],
    [xf - 2.3, gz - 11.5, Math.PI / 2], [xf - 2.3, gz - 17.5, Math.PI / 2],
    [xf - 2.3, gz + 22.8, Math.PI / 2], [xf - 2.3, gz + 28.5, Math.PI / 2],
    [xf - 2.3, gz + 37.0, Math.PI / 2], [xf - 2.3, gz - 4.7, Math.PI / 2],
    [xf - 2.3, gz + 18.3, Math.PI / 2], [xf - 2.3, gz + 34.0, Math.PI / 2],
    [xf - 2.3, gz - 14.5, Math.PI / 2], [xf - 2.3, gz - 7.5, Math.PI / 2],
    [xf - 2.3, gz + 25.5, Math.PI / 2], [xf - 2.3, gz + 31.0, Math.PI / 2],
  ]) {
    const hx = Math.abs(Math.sin(ry)) > 0.5 ? 0.35 : 0.85, hz = Math.abs(Math.sin(ry)) > 0.5 ? 0.85 : 0.35;
    if (nbn < 8 && RC(x, z, hx, hz)) { bench(A, x, gy(x, z), z, ry); nbn++; }
  }

  // ===== 6) LUỐNG HOA ĐỎ/HỒNG/VÀNG/CAM DÀY TRƯỚC CỔNG + VƯỜN HAI CÁNH (≥ 12 luống) + HÀNG RÀO CÂY GỌN (≥ 16) =====
  let nb = 0, nh = 0;
  // 4 luống hoa rực rỡ hai bên lối chính sân đón (chừa cột chỉ đường phía nam, không đặt rào chắn phía trước để khoe hoa như concept)
  for (const [fx, s, len] of [[FORE_X0 + 3.6, -1, 4.0], [xf - 4.9, -1, 4.0], [FORE_X0 + 3.6, 1, 4.0], [xf - 3.9, 1, 3.0]]) {
    const z = gz + s * 3.35;
    if (RC(fx, z, len / 2, 0.6)) { flowerBed(A, fx, gy(fx, z), z, 0, R, len, nb + 1); nb++; }
  }
  // hàng rào cây cắt tỉa viền ngoài vườn sân đón phía bắc & nam
  for (const fx of [FORE_X0 + 3.2, xf - 9.4, xf - 5.2]) {
    if (RC(fx, gz - hw + 0.3, 1.9, 0.42)) { hedge(A, fx, gy(fx, gz - hw + 0.3), gz - hw + 0.3, 0, 3.6, nh); nh++; }
  }
  const strip = (z0, k, x = xf - 4.6) => { for (const dz of [0, 0.9, -0.9, 1.8, -1.8]) { const z = z0 + dz;
      if (!RC(x, z, 1.45, 2.2)) continue;
      flowerBed(A, x, gy(x, z), z, Math.PI / 2, R, 4.2, k); nb++;
      for (const sx of [-1, 1]) { hedge(A, x + sx * 0.95, gy(x, z), z, Math.PI / 2, 4.0, k + sx); nh++; }
      return true; } return false; };
  [-0.2, -6.0, -11.8, -17.6].forEach((z, i) => strip(z, i));
  [18.2, 24.0, 29.8, 35.6].forEach((z, i) => strip(z, i + 1));
  { let n = 0; for (const s of [-1, 1]) for (let x = FORE_X0 + 1.8; x < xf - 2.6 && n < 32; x += 2.2) { const z = gz + s * (hw - 0.72); if (P.take(x, z, 0.42)) flowerPatch(A, x, gy(x, z), z, R, n++); } }
  for (let t = 0; t < 500 && nb < 12; t++) { const x = xf - 7 - R() * 15, z = gz + (R() * 2 - 1) * 34, ry = R() < 0.5 ? 0 : Math.PI / 2, hx = ry ? 1.45 : 2.2, hz = ry ? 2.2 : 1.45;
    if (!RC(x, z, hx, hz)) continue; flowerBed(A, x, gy(x, z), z, ry, R, 4.2, nb++);
    for (const sx of [-1, 1]) if (nh < 16) { hedge(A, ry ? x + sx * 0.95 : x, gy(x, z), ry ? z : z + sx * 0.95, ry, 4.0, nb + sx); nh++; } }

  // ===== 7) HỌC SINH ×12, CHẬU HOA ×10, CÂY TÁN NHIỀU KHỐI INSTANCED (ĐÚNG TỈ LỆ CONCEPT) =====
  let nk = 0;
  for (let t = 0; t < 1200 && nk < 12; t++) {
    const x = xf - 1.8 - R() * 11.5, z = gz + (R() * 2 - 1) * (hw + 3);
    if (Math.abs(z - gz) < 2.2 && x > xf - 3.5) continue;
    if (P.take(x, z, 0.55)) { kid(A, x, gy(x, z), z, R() * 6.28, nk++, 0.85 + R() * 0.2); }
  }
  let np = 0; for (const s of [-1, 1]) for (const u of [3.0, 4.6, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4, 16.0, 17.6, 19.2, 20.8]) { const x = xf - 0.7, z = gz + s * u; if (np < 10 && P.take(x, z, 0.35)) { pot(A, x, gy(x, z), z, np++); } }
  // 6 cây điểm nhấn hai bên sân đón (5 xanh nhiều tông + 1 vàng-lục dịu) + cây/bụi InstancedMesh lấp chỗ trống
  const heroInst = [];
  for (const [tx, tz, ty] of [[xf - 8.8, gz - 10.2, 0], [xf - 11.5, gz - 12.8, 3], [xf - 14.2, gz - 8.5, 1], [xf - 8.8, gz + 10.5, 0], [xf - 13.5, gz + 14.5, 3], [xf - 11.0, gz - 23.0, 0]]) {
    if (P.take(tx, tz, 2.0)) heroInst.push([tx, gy(tx, tz) - 0.03, tz, 0.95 + R() * 0.22, R() * 6.28, ty]);
  }
  const lawnReg = [cx + 4, gz - 50, xf - 2, gz + 52];
  const lawnOk = (x, z) => !onFore(x, z) && Math.hypot(x - cx, z - cz) > PLAZA_RO + 6.5;
  grassPatches(A, P, R, lawnReg, 26, hg, 2.0, 4.4, ['grass', 'meadow', 'grassD'], lawnOk);
  const instList = heroInst
    .concat(scatterTrees(P, R, lawnReg, 48, 1.9, [0, 0, 0, 0, 1, 1, 1, 2, 3, 3, 5], hg, lawnOk))
    .concat(scatterTrees(P, R, lawnReg, 28, 0.85, [4], hg, lawnOk));
  const nt = instList.filter(t => t[5] !== 4).length;
  const tufts = []; for (let t = 0; t < 160 && tufts.length < 80; t++) { const x = xf - 4.6 - R() * 13, z = gz + (R() * 2 - 1) * 42; if (P.free(x, z, 0.3)) tufts.push([x, hg(x, z) - 0.02, z, 0.8 + R() * 0.7, R() * 6.28]); }
  const g = finish(root, 'spawn-detail', A, tufts, ctx, treeLayer(instList, 'spawn', ctx));
  g.userData.counts = Object.assign({}, A.n, { lamp: nl, board: nbd, bikeRack: nbk, bed: nb, hedge: nh, tree: nt, kid: nk, pot: np, bench: nbn, instTrees: instList.length });
  return g;
}
