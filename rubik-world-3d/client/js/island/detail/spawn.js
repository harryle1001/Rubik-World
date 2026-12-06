// detail/spawn.js — Lớp chi tiết khu "Cổng trường" (spawn) đợt 2. Group 'spawn-detail', userData.detail = true.
// Thêm (theo concept dot2-concept-n6/spawn/chi-tiet.json): dải gạch màu lối chính sân đón + lối gạch trước 2 cánh trường, luống hoa ×12 có hàng rào cây ×16,
// băng rôn ×8 (cổng + 2 lầu tháp) + dây cờ đuôi nheo dọc 2 cánh, cột đèn ×10 (cách 11 m), băng ghế ×8, giá xe đạp ×2 (6 xe), bảng tin ×2,
// cây tán tròn ×10 + cây/bụi InstancedMesh lấp chỗ trống + mảng cỏ tươi 2,5 cm (polygonOffset), học sinh ×12, chậu hoa ×10, cỏ. Số đo theo φ; seed 0x516A.
import { Acc, rng, makePlacer, lamp, bench, kid, tree, board, bikeRack, banner, bunting, flowerBed, flowerPatch, hedge, pot, treeLayer, scatterTrees, grassPatches, finish } from './kit-n6.js';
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

  // ===== 1) SÂN GẠCH LÁT HOA VĂN TRƯỚC CỔNG + LỐI GẠCH NUNG HAI CÁNH =====
  // Hai dải gạch nung ấm phủ hai bên sân đón (từ mép đường tới cổng) + lối đá xám kem khảm thoi cam/vàng ở giữa
  { const x0 = FORE_X0 + 0.8, x1 = xf - 0.15, yy = Y + 0.094;
    const brickFore = (za, zb) => {
      const pw = 0.62, ph = 0.31, cl = ['roofL', 'sandWet', 'stoneWarmL', 'roof', 'roofL'];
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
    // Lối chính: đá xám/kem xếp so le + viền đá + thoi hoa văn cam/vàng giữa lối
    const cw = 0.85, ch = 0.68, stoneCl = ['stoneCreamL', 'stoneCream', 'stoneWarmL', 'stoneCreamD'];
    for (const s of [-1, 1]) A.flat((x0 + x1) / 2, yy + 0.002, gz + s * 2.18, x1 - x0, 0.22, 'stoneWarmD');
    let col = 0;
    for (let x = x0; x < x1 - 0.2; x += cw, col++) {
      const w = Math.min(cw - 0.05, x1 - x - 0.02);
      for (let j = -2; j <= 2; j++) {
        const z = gz + j * ch + (col % 2 ? 0.16 : -0.16);
        if (Math.abs(z - gz) > 1.85) continue;
        A.flat(x + w / 2, yy + 0.003, z, w, ch - 0.06, stoneCl[(col + j + 4) % stoneCl.length]);
      }
      if (col % 2 === 0 && x + cw / 2 < x1 - 0.6) {
        A.flat(x + cw / 2, yy + 0.006, gz, 0.46, 0.46, 'rubikO', Math.PI / 4);
        A.flat(x + cw / 2, yy + 0.008, gz, 0.24, 0.24, 'rubikY', Math.PI / 4);
      }
    }
  }
  // lối gạch nung trước hai cánh: viên 0,62 × 0,31 xếp so le
  const brick = (z0, z1, xa, xb) => { const pw = 0.62, ph = 0.31, cl = ['roofL', 'roof', 'stoneWarmL', 'roofL', 'stoneWarm', 'roofD']; let row = 0;
    for (let z = z0; z < z1 - 0.01; z += ph, row++) for (let x = xa + (row % 2) * pw / 2; x < xb - 0.05; x += pw) { const w = Math.min(pw - 0.04, xb - x - 0.02); if (w < 0.2) continue; A.flat(x + w / 2, hg(x, z) + 0.03, z + ph / 2, w, ph - 0.04, cl[Math.floor(R() * cl.length)]); } };
  brick(FRONT.wings[0].z - L / 2, gz - hw + 0.2, xf - 3.1, xf - 0.1);   // cánh bắc
  brick(gz + hw - 0.2, wings[1].z + L / 2, xf - 3.1, xf - 0.1);           // cánh nam
  // ===== 2) CỘT ĐÈN ×10 (cách 11 m dọc lối) =====
  let nl = 0; const L1 = (x, z) => { if (P.take(x, z, 0.5)) { lamp(A, x, gy(x, z), z); nl++; } };
  for (const n of [-3, -2, -1, 1, 2, 3]) L1(xf - 1.0, gz + 11 * n);
  for (const x of [xf - 8.6, xf - 5.2]) for (const s of [-1, 1]) L1(x, gz + s * (hw - 0.3));
  // ===== 3) BĂNG RÔN ×8: 4 trên cổng (2 mỗi bên), 4 trên 2 lầu tháp (mỗi tháp 2) =====
  const GATE_FRONT = xf - 0.12;
  for (const s of [-1, 1]) for (const u of [3.5, 6.0]) banner(A, GATE_FRONT, 2.2, gz + s * u, -Math.PI / 2, (s > 0 ? 1 : 0) + (u > 4 ? 1 : 0), 0.8, 2.6);
  for (const w of wings) for (const s of [-1, 1]) banner(A, w.tx - FRONT.A / 2 - 0.2, 3.7, w.tz + s * 2.25, -Math.PI / 2, w.s + s + 2, 0.7, 2.6);
  // dây cờ đuôi nheo dọc mặt 2 cánh (dưới gờ ban công, mỗi nhịp 1 dây)
  for (const w of wings) for (let i = 0; i < 8; i++) { const za = w.z - L / 2 + i * BAY, zb = za + BAY; bunting(A, xs, 4.75, za + 0.1, xs, 4.75, zb - 0.1, 7, 0.28, i + (w.s > 0 ? 2 : 0)); }
  // ===== 4) GIÁ XE ĐẠP ×2 (cạnh cổng, trước hành lang), BẢNG TIN ×2 trước cổng =====
  const RC = (x, z, hx, hz) => P.takeRect(x - hx, z - hz, x + hx, z + hz);
  for (const [z, k] of [[gz - hw - 8.0, 0], [gz + hw + 8.0, 3]]) { const x = xf - 1.5; if (RC(x, z, 0.5, 2.1)) bikeRack(A, x, gy(x, z), z, Math.PI / 2, k); }
  let nbd = 0;
  for (const [x, z, ry] of [[xf - 3.6, gz - 5.45, 0], [xf - 3.6, gz + 5.45, Math.PI], [xf - 6.8, gz - 5.45, 0], [xf - 6.8, gz + 5.45, Math.PI]]) if (nbd < 2 && RC(x, z, 0.9, 0.28)) { board(A, x, gy(x, z), z, ry, 0); nbd++; }
  // ===== 5) BĂNG GHẾ ×8 (quay ra lối, lưng tựa luống) =====
  let nbn = 0;
  for (const z of [-17.5, -9.8, -4.7, -0.3, 37.0, 28.5, 22.8, 18.3, -14.5, -7.5, -19.5, 34.0, 25.5, 20.5, 30.5, -2.5]) { const x = xf - 2.3; if (nbn < 8 && RC(x, z, 0.3, 0.85)) { bench(A, x, gy(x, z), z, Math.PI / 2); nbn++; } }
  // ===== 6) LUỐNG HOA ĐỎ/HỒNG/VÀNG DÀY TRƯỚC CỔNG TRƯỜNG + DỌC HAI CÁNH (≥ 12 luống) + HÀNG RÀO CÂY (≥ 16) =====
  let nb = 0, nh = 0;
  // 4 luống hoa dày ngay hai bên lối chính sân đón (x chạy dọc lối, kẹp hàng rào cây phía ngoài)
  for (const fx of [FORE_X0 + 3.8, xf - 5.0]) for (const s of [-1, 1]) {
    const z = gz + s * 3.35;
    if (RC(fx, z, 2.0, 0.6)) {
      flowerBed(A, fx, gy(fx, z), z, 0, R, 4.0, nb + 1); nb++;
      if (RC(fx, z + s * 1.05, 1.95, 0.42)) { hedge(A, fx, gy(fx, z), z + s * 1.05, 0, 3.9, nh); nh++; }
    }
  }
  const strip = (z0, k, x = xf - 4.6) => { for (const dz of [0, 0.9, -0.9, 1.8, -1.8]) { const z = z0 + dz;
      if (!RC(x, z, 1.45, 2.2)) continue;
      flowerBed(A, x, gy(x, z), z, Math.PI / 2, R, 4.2, k); nb++;
      for (const sx of [-1, 1]) { hedge(A, x + sx * 0.95, gy(x, z), z, Math.PI / 2, 4.0, k + sx); nh++; }
      return true; } return false; };
  [-0.2, -6.0, -11.8, -17.6].forEach((z, i) => strip(z, i));
  [18.2, 24.0, 29.8, 35.6].forEach((z, i) => strip(z, i + 1));
  // cụm hoa bụi dọc mép ngoài sân đón
  { let n = 0; for (const s of [-1, 1]) for (let x = FORE_X0 + 1.8; x < xf - 2.6 && n < 40; x += 2.1) { const z = gz + s * (hw - 0.65); if (P.take(x, z, 0.42)) flowerPatch(A, x, gy(x, z), z, R, n++); } }
  for (let t = 0; t < 500 && nb < 12; t++) { const x = xf - 7 - R() * 15, z = gz + (R() * 2 - 1) * 34, ry = R() < 0.5 ? 0 : Math.PI / 2, hx = ry ? 1.45 : 2.2, hz = ry ? 2.2 : 1.45;
    if (!RC(x, z, hx, hz)) continue; flowerBed(A, x, gy(x, z), z, ry, R, 4.2, nb++);
    for (const sx of [-1, 1]) if (nh < 16) { hedge(A, ry ? x + sx * 0.95 : x, gy(x, z), ry ? z : z + sx * 0.95, ry, 4.0, nb + sx); nh++; } }
  // ===== 7) CÂY TÁN TRÒN (ĐIỂM NHẤN TÁN VÀNG/CAM NHƯ CONCEPT), HỌC SINH ×12, CHẬU HOA ×10 =====
  let nt = 0;
  // 4 cây điểm nhấn vàng/cam quanh hai bên sân trước cổng (thấy rõ ở cả ground & top)
  for (const [tx, tz, pal] of [[xf - 8.5, gz - 10.5, 'gold'], [xf - 8.5, gz + 10.5, 'orange'], [xf - 13.5, gz - 14.5, 'orange'], [xf - 13.5, gz + 14.5, 'gold'], [xf - 11.0, gz - 24.0, 'gold'], [xf - 11.0, gz + 25.0, 'orange']]) {
    if (P.take(tx, tz, 2.0)) { tree(A, tx, gy(tx, tz), tz, 0.95 + R() * 0.25, nt, pal); nt++; }
  }
  for (let t = 0; t < 900 && nt < 12; t++) {
    const x = xf - 8.5 - R() * 14, z = gz + (R() * 2 - 1) * 46;
    if (P.take(x, z, 2.0)) { const pal = nt % 3 === 0 ? 'gold' : nt % 3 === 1 ? 'orange' : null; tree(A, x, gy(x, z), z, 0.85 + R() * 0.4, nt, pal); nt++; }
  }
  let nk = 0; for (let t = 0; t < 1200 && nk < 12; t++) { const x = xf - 1.8 - R() * 9.5, z = gz + (R() * 2 - 1) * (hw + 5); if (Math.abs(z - gz) < 2.2) continue;
    if (P.take(x, z, 0.55)) { kid(A, x, gy(x, z), z, R() * 6.28, nk++, 0.85 + R() * 0.2); } }
  let np = 0; for (const s of [-1, 1]) for (const u of [3.0, 4.6, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4, 16.0, 17.6, 19.2, 20.8]) { const x = xf - 0.7, z = gz + s * u; if (np < 10 && P.take(x, z, 0.35)) { pot(A, x, gy(x, z), z, np++); } }
  // mảng cỏ tươi dày 2,5 cm + cây/bụi InstancedMesh (gồm cây tán vàng/cam) lấp chỗ trống quanh hai bên sân trường
  const lawnReg = [cx + 4, gz - 50, xf - 2, gz + 52];
  const lawnOk = (x, z) => !onFore(x, z) && Math.hypot(x - cx, z - cz) > PLAZA_RO + 6.5;
  grassPatches(A, P, R, lawnReg, 28, hg, 2.0, 4.4, ['grass', 'meadow', 'grassD'], lawnOk);
  const instList = scatterTrees(P, R, lawnReg, 50, 1.5, [0, 0, 1, 2, 3, 3, 5], hg, lawnOk)
    .concat(scatterTrees(P, R, lawnReg, 28, 0.85, [4], hg, lawnOk));
  // cỏ chân hàng rào (cụm nhỏ)
  const tufts = []; for (let t = 0; t < 160 && tufts.length < 80; t++) { const x = xf - 4.6 - R() * 13, z = gz + (R() * 2 - 1) * 42; if (P.free(x, z, 0.3)) tufts.push([x, hg(x, z) - 0.02, z, 0.8 + R() * 0.7, R() * 6.28]); }
  const g = finish(root, 'spawn-detail', A, tufts, ctx, treeLayer(instList, 'spawn', ctx));
  g.userData.counts = Object.assign({}, A.n, { lamp: nl, board: nbd, bed: nb, hedge: nh, tree: nt, kid: nk, pot: np, bench: nbn, instTrees: instList.length });
  return g;
}
