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
  // vùng cấm: lối chính (trục cổng) + lối đi vào cổng + bùng binh + vùng bảng ở mép bắc plaza
  const KEEP = [[cx - 2, gz - 3.4, xf + 3, gz + 3.4], { x: cx, z: cz, rx: PLAZA_RO + 1.4, rz: PLAZA_RO + 1.4 }];
  const avoid = (x, z, m) => !onFore(x, z) && (roadDist(x, z) < ROAD_W / 2 + m + 0.3 || pathDist(x, z) < PATH_W / 2 + m + 0.3 || !!meadowAt(x, z, m) || !!lotAt(x, z, m + 0.5) || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + m + 2 || Math.hypot(x - BODHI.x, z - BODHI.z) < BODHI.r + m + 1);
  const P = makePlacer(ctx, [cx - 12, gz - 52, xf + 1, gz + 54], KEEP, avoid);
  const wings = FRONT.wings, L = FRONT.L, BAY = L / 8;

  // ===== 1) LÁT GẠCH: dải gạch màu lối chính (sân đón) =====
  { const x0 = FORE_X0 + 1.2, x1 = xf - 0.5, w = 0.9, yy = Y + 0.095, cols = ['rubikO', 'rubikY', 'rubikB', 'stoneCreamL'];
    const n = Math.floor((x1 - x0) / w);
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w + ((x1 - x0) - n * w) / 2;
      for (let j = -2; j <= 2; j++) A.flat(x, yy, gz + j * w, w * 0.94, w * 0.94, cols[(i + j + 3) % 4], Math.PI / 4 * ((i + j) % 2 ? 0 : 1));   // ô thoi / ô vuông xen kẽ
      for (const s of [-1, 1]) A.flat(x, yy, gz + s * (w * 3 + 0.02), w * 0.96, 0.22, i % 2 ? 'rubikR' : 'rubikG'); }
    A.flat((x0 + x1) / 2, yy, gz, x1 - x0, 0.1, 'brass'); }
  // lối gạch nung trước hai cánh: viên 0,62 × 0,31 xếp so le, 4 sắc (ngói nung, đá ấm)
  const brick = (z0, z1, xa, xb) => { const pw = 0.62, ph = 0.31, cl = ['roofL', 'roof', 'stoneWarmL', 'roofL', 'stoneWarm', 'roofD']; let row = 0;
    for (let z = z0; z < z1 - 0.01; z += ph, row++) for (let x = xa + (row % 2) * pw / 2; x < xb - 0.05; x += pw) { const w = Math.min(pw - 0.04, xb - x - 0.02); if (w < 0.2) continue; A.flat(x + w / 2, hg(x, z) + 0.03, z + ph / 2, w, ph - 0.04, cl[Math.floor(R() * cl.length)]); } };
  brick(FRONT.wings[0].z - L / 2, gz - hw + 0.2, xf - 2.7, xf - 0.1);   // cánh bắc
  brick(gz + hw - 0.2, wings[1].z + L / 2, xf - 2.7, xf - 0.1);           // cánh nam
  // vành gạch quanh gốc cổng: 2 bậc thềm sân (đá ấm) ở chân băng rôn
  // ===== 2) CỘT ĐÈN ×10 (cách 11 m dọc lối) =====
  let nl = 0; const L1 = (x, z) => { if (P.take(x, z, 0.5)) { lamp(A, x, gy(x, z), z); nl++; } };
  for (const n of [-3, -2, -1, 1, 2, 3]) L1(xf - 1.0, gz + 11 * n);
  // 4 cột còn lại nằm 2 bên sân đón (cách nhau 3,4 m), chiếu lối chính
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
  for (const [x, z, ry] of [[xf - 4.5, gz - 4.7, 0], [xf - 4.5, gz + 4.7, Math.PI]]) if (RC(x, z, 0.95, 0.3)) { board(A, x, gy(x, z), z, ry, 0); nbd++; }
  // ===== 5) BĂNG GHẾ ×8 (quay ra lối, lưng tựa luống) =====
  let nbn = 0;
  for (const z of [-17.5, -9.8, -4.7, -0.3, 37.0, 28.5, 22.8, 18.3, -14.5, -7.5, -19.5, 34.0, 25.5, 20.5, 30.5, -2.5]) { const x = xf - 2.3; if (nbn < 8 && RC(x, z, 0.3, 0.85)) { bench(A, x, gy(x, z), z, Math.PI / 2); nbn++; } }
  // ===== 6) LUỐNG HOA ×12 + HÀNG RÀO CÂY ×16 =====
  let nb = 0, nh = 0;
  const strip = (z0, k, x = xf - 4.6) => { for (const dz of [0, 0.9, -0.9, 1.8, -1.8]) { const z = z0 + dz;
      if (!RC(x, z, 1.45, 2.2)) continue;
      flowerBed(A, x, gy(x, z), z, Math.PI / 2, R, 4.2, k); nb++;
      for (const sx of [-1, 1]) { hedge(A, x + sx * 0.95, gy(x, z), z, Math.PI / 2, 4.0, k + sx); nh++; }
      return true; } return false; };
  [-0.2, -6.0, -11.8, -17.6].forEach((z, i) => strip(z, i));
  [18.2, 24.0, 29.8, 35.6].forEach((z, i) => strip(z, i + 1));
  // cụm hoa bụi dọc 2 mép sân đón và chân cột đèn
  { let n = 0; for (const s of [-1, 1]) for (let x = FORE_X0 + 2.2; x < xf - 1.5 && n < 40; x += 2.2) { const z = gz + s * (hw - 0.9); if (P.take(x, z, 0.45)) flowerPatch(A, x, gy(x, z), z, R, n++); } }
  // luống bù cho chỗ vướng vật cản (đến đủ 12), mỗi luống có 2 hàng rào dọc; quét bãi cỏ 2 bên đường vào cổng (seed cố định)
  for (let t = 0; t < 500 && nb < 12; t++) { const x = xf - 7 - R() * 15, z = gz + (R() * 2 - 1) * 34, ry = R() < 0.5 ? 0 : Math.PI / 2, hx = ry ? 1.45 : 2.2, hz = ry ? 2.2 : 1.45;
    if (!RC(x, z, hx, hz)) continue; flowerBed(A, x, gy(x, z), z, ry, R, 4.2, nb++);
    for (const sx of [-1, 1]) if (nh < 16) { hedge(A, ry ? x + sx * 0.95 : x, gy(x, z), ry ? z : z + sx * 0.95, ry, 4.0, nb + sx); nh++; } }
  // ===== 7) CÂY TÁN TRÒN ×10, HỌC SINH ×12, CHẬU HOA ×10 =====
  let nt = 0; for (let t = 0; t < 900 && nt < 10; t++) { const x = xf - 8.5 - R() * 12, z = gz + (R() * 2 - 1) * 46; if (P.take(x, z, 2.0)) { tree(A, x, gy(x, z), z, 0.85 + R() * 0.4, nt); nt++; } }
  let nk = 0; for (let t = 0; t < 1200 && nk < 12; t++) { const x = xf - 1.8 - R() * 9.5, z = gz + (R() * 2 - 1) * (hw + 5); if (Math.abs(z - gz) < 2.4) continue;
    if (P.take(x, z, 0.55)) { kid(A, x, gy(x, z), z, R() * 6.28, nk++, 0.85 + R() * 0.2); } }
  let np = 0; for (const s of [-1, 1]) for (const u of [3.0, 4.6, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4, 16.0, 17.6, 19.2, 20.8]) { const x = xf - 0.7, z = gz + s * u; if (np < 10 && P.take(x, z, 0.35)) { pot(A, x, gy(x, z), z, np++); } }
  // mảng cỏ tươi dày 2,5 cm + cây/bụi InstancedMesh lấp chỗ trống quanh hai bên sân trường (tránh vòng ngoài plaza)
  const lawnReg = [cx + 4, gz - 50, xf - 2, gz + 52];
  const lawnOk = (x, z) => !onFore(x, z) && Math.hypot(x - cx, z - cz) > PLAZA_RO + 6.5;
  grassPatches(A, P, R, lawnReg, 28, hg, 2.0, 4.4, ['grass', 'meadow', 'grassD'], lawnOk);
  const instList = scatterTrees(P, R, lawnReg, 48, 1.5, [0, 0, 1, 1, 2, 3], hg, lawnOk)
    .concat(scatterTrees(P, R, lawnReg, 28, 0.85, [4], hg, lawnOk));
  // cỏ chân hàng rào (cụm nhỏ)
  const tufts = []; for (let t = 0; t < 160 && tufts.length < 80; t++) { const x = xf - 4.6 - R() * 13, z = gz + (R() * 2 - 1) * 42; if (P.free(x, z, 0.3)) tufts.push([x, hg(x, z) - 0.02, z, 0.8 + R() * 0.7, R() * 6.28]); }
  const g = finish(root, 'spawn-detail', A, tufts, ctx, treeLayer(instList, 'spawn', ctx));
  g.userData.counts = Object.assign({}, A.n, { lamp: nl, board: nbd, bed: nb, hedge: nh, tree: nt, kid: nk, pot: np, bench: nbn, instTrees: instList.length });
  return g;
}
