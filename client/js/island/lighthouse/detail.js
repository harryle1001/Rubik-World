// lighthouse/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Hải đăng Mũi Sóng (concept: antigravity-viec/ket-qua/…-nhom-n/mp_Hải_đăng_Mũi_Sóng).
// Thềm cỏ nhiều màu, hàng rào gỗ, luống hoa & bụi dày, cây nhỏ sườn đồi, cờ dây + khói nhà ông Bảy, đá ven bờ + viền bọt trắng quanh đảo & SKERRIES.
import { Detail, COL, TAU } from '../detail/kit-n3.js';
import { isleH, edgeR, PIER, STAIR, CRAG, Y0, T, rIn, stepAngle, toWorld } from './plan.js';
import { HOUSE, GARDEN, LINE, SKERRIES } from './build.js';

export function buildDetail(ctx, root) {
  const k = new Detail('hai-dang', 20261208), rnd = k.rnd, gy = (e, n) => isleH(e, n);
  const taken = [[0, 0, 6.4], [HOUSE.e, HOUSE.n, 6.5], [GARDEN.e, GARDEN.n, 4.6], [(LINE.e0 + LINE.e1) / 2, LINE.n, 3.8], [9.4, 3.6, 1.3], [9.5, -2.6, 1.1], [7.5, 1.2, 1.3], [CRAG.e, CRAG.n, CRAG.r + 1.5]];
  const free = (e, n, r) => taken.every(t => Math.hypot(t[0] - e, t[1] - n) > t[2] + r) && !(e > 5.0 && e < 47 && Math.abs(n) < 2.6 + r) && !(e > 14.0 && Math.abs(n) < 4.0);
  const take = (e, n, r) => taken.push([e, n, r]);
  const addCol = (e, n, r) => { if (ctx && ctx.colliders) { const [x, z] = toWorld(e, n); ctx.colliders.push({ x, z, r }); } };
  const out = (e, n) => Math.PI / 2 - Math.atan2(n, e);

  // 0 · thềm cỏ nhiều màu (cỏ tươi, đồng cỏ vàng nắng, cỏ đậm) phủ sườn đá xám + khoảng sân cát quanh bậc đá + sàn gỗ sảnh tháp
  const patches = [
    [-10.5, -7.5, 6.4, 5.0, COL.grassL], [-11, -1, 5.8, 4.8, COL.grass], [-6, -15, 7.2, 5.0, COL.meadow],
    [8, 12, 7.2, 5.0, COL.grassL], [13, -10, 6.0, 4.8, COL.leaf], [0, 14, 6.8, 5.0, COL.meadow],
    [-16, -12, 6.5, 5.2, COL.meadow], [-4, 19, 6.5, 4.5, COL.grass], [11, 16, 5.8, 4.2, COL.meadow],
    [-19, -9, 6.0, 5.0, COL.grassL], [2, -19, 6.2, 4.5, COL.grass], [16, 9, 5.2, 4.2, COL.meadow],
    [-12, 16, 6.2, 4.8, COL.leaf], [18, -7, 4.8, 4.0, COL.grassL],
    [-6, 11, 5.5, 4.5, COL.grass], [-1, 19, 6.0, 4.5, COL.leaf], [5, 19, 5.5, 4.2, COL.meadow],
    [13, 14, 5.2, 4.0, COL.grassL], [-12, -16, 5.8, 4.5, COL.leaf], [-16, -5, 5.5, 4.2, COL.meadow],
    [8.8, 6.2, 4.4, 3.8, COL.meadow], [-15, 7, 5.5, 4.5, COL.meadow],
    [-14, -15, 6.2, 4.8, COL.grassL], [14, 15, 5.8, 4.4, COL.meadow], [-18, 2, 5.2, 4.5, COL.grass], [3, 19, 5.8, 4.4, COL.grassL],
  ];
  patches.forEach(([e, n, rx, rz, c]) => k.patch(e, n, rx * 1.12, rz * 1.12, c, gy, 10, rnd() * TAU, 0.045));
  k.patch(10.5, 0, 4.6, 2.0, COL.stoneL, gy, 10, 0, 0.015);
  k.patch(5.6, -8.5, 4.2, 3.2, COL.path, gy, 10, 0, 0.016);
  // sàn đá nhẵn hình vành khăn (r = 2.08..4.52, né thảm đỏ r <= 2.1) phủ che cỏ Z-fighting của isleGeo + ván gỗ ấm tới ngưỡng cửa
  k.in('ground', () => {
    for (let i = 0; i < 24; i++) {
      const a0 = i / 24 * TAU, a1 = (i + 1) / 24 * TAU, r0 = 2.08, r1 = 4.52, yy = Y0 + 0.012;
      k.quad([Math.cos(a0) * r0, yy, Math.sin(a0) * r0], [Math.cos(a1) * r0, yy, Math.sin(a1) * r0], [Math.cos(a1) * r1, yy, Math.sin(a1) * r1], [Math.cos(a0) * r1, yy, Math.sin(a0) * r1], COL.stoneL);
    }
    for (let i = -7; i <= 7; i++) {
      k.box(3.1, Y0 + 0.018, i * 0.36, 3.3, 0.016, 0.3, i % 2 ? COL.wood : COL.woodL);
    }
    k.box(4.78, Y0 + 0.022, 0, 0.45, 0.024, T.DOOR_W + 0.12, COL.stone);
  });

  // 0b · nội thất tầng trệt tháp hải đăng (khung cửa gỗ to + bản lề sắt, đèn bão, 4 khung tranh hải đồ, bàn gỗ, tủ gỗ, ghế, mô hình thuyền, sách)
  k.in('soft', () => {
    const hw = T.DOOR_W / 2, jx = T.R0 - T.WALL - 0.05;
    // khung cửa gỗ dày + cánh cửa gỗ mở vào trong có bản lề sắt & tay nắm vòng
    for (const s of [-1, 1]) k.box(jx + 0.25, Y0 + T.DOOR_H / 2, s * (hw + 0.14), 0.56, T.DOOR_H + 0.1, 0.22, COL.woodD);
    k.box(jx + 0.25, Y0 + T.DOOR_H + 0.14, 0, 0.62, 0.24, T.DOOR_W + 0.56, COL.woodD);
    k.frame(jx - 0.55, Y0, -hw - 0.42, 1.25, () => {
      for (let i = -2; i <= 2; i++) k.box(0, (T.DOOR_H - 0.08) / 2, i * 0.27, 0.13, T.DOOR_H - 0.08, 0.24, i % 2 ? COL.wood : COL.woodL);
      for (const hy of [0.58, 1.98]) {
        for (const sx of [-0.08, 0.08]) {
          k.box(sx, hy, -0.1, 0.04, 0.16, 1.05, COL.ironD);
          for (let b = -1; b <= 1; b++) k.ball(sx * 1.25, hy, -0.1 + b * 0.36, 0.032, COL.ironL, 1, 1, 1, 4);
        }
      }
      for (const sx of [-0.1, 0.1]) k.ring(sx, 1.28, 0.44, 0.11, 0.03, COL.ironD, 8, 0, 0, Math.PI / 2);
    });
    // chổi gỗ dựng cạnh khung cửa phải
    k.frame(4.05, Y0, 1.05, 0.2, () => {
      k.cyl(0, 0.12, 0, 0.03, 1.45, COL.wood, 5, 0.025, 0, 0, 0.08);
      k.cone(0, 0, 0, 0.16, 0.34, COL.straw, 6);
    });
    // 2 đèn bão treo tường (trái cửa + trên tranh hải đồ bên phải, ánh vàng ấm rõ)
    const wallLantern = (ang, yh) => {
      const r = rIn(yh) - 0.16, lx = Math.cos(ang) * r, lz = Math.sin(ang) * r;
      k.frame(lx, Y0 + yh, lz, -ang - Math.PI / 2, () => {
        k.box(0, 0.04, -0.06, 0.2, 0.32, 0.06, COL.woodD);
        k.bar([0, 0.14, -0.04], [0, 0.14, 0.18], 0.045, COL.ironD);
        k.cyl(0, -0.22, 0.18, 0.11, 0.05, COL.ironD, 6);
        k.cone(0, 0.05, 0.18, 0.15, 0.11, COL.ironD, 6);
        k.in('glow', () => {
          k.cyl(0, -0.17, 0.18, 0.085, 0.22, COL.orange, 6, 0.095);
          k.ball(0, -0.06, 0.18, 0.08, COL.glow, 1, 1.2, 1, 5);
        });
      });
    };
    wallLantern(-0.56, 2.15);
    wallLantern(stepAngle(1), 3.35);
    // 4 khung tranh hải đồ treo ngay phía trên bảng số 1, 2, 3, 5 (mô tả hải đăng, đảo, sóng biển)
    [
      [1, COL.teal, COL.red],
      [2, COL.blue, COL.grass],
      [3, COL.tealD, COL.yellow],
      [5, COL.cream, COL.orange],
    ].forEach(([n, bg, acc], idx) => {
      const a = stepAngle(n - 1), yh = n * T.RISE + 2.38, r = rIn(yh) - 0.07;
      k.frame(Math.cos(a) * r, Y0 + yh, Math.sin(a) * r, -a - Math.PI / 2, () => {
        k.box(0, 0, 0, 0.68, 0.82, 0.06, COL.woodD);
        k.box(0, 0, 0.03, 0.54, 0.68, 0.03, bg);
        if (idx === 0 || idx === 2) {
          k.box(0, -0.1, 0.048, 0.44, 0.12, 0.02, COL.blue);
          k.cyl(0, -0.05, 0.055, 0.1, 0.28, COL.white, 6, 0.07);
          k.cyl(0, 0.04, 0.058, 0.09, 0.09, acc, 6, 0.08);
          k.cone(0, 0.23, 0.055, 0.09, 0.1, acc, 6);
        } else {
          k.box(0, -0.1, 0.048, 0.44, 0.14, 0.02, COL.teal);
          k.box(-0.06, 0.04, 0.05, 0.26, 0.18, 0.02, acc);
          k.box(0.08, -0.02, 0.052, 0.22, 0.12, 0.02, COL.sand);
          k.ball(0.14, 0.18, 0.05, 0.06, COL.yellow, 1, 1, 0.4, 5);
        }
        k.box(0, -0.24, 0.05, 0.36, 0.045, 0.02, COL.creamL);
      });
    });
    // bàn gỗ + ghế đẩu + sách + la bàn (dưới tranh 1-2, vòng trong r=2.75 không chắn cầu thang)
    const tblA = 0.50, tblR = 2.75;
    k.frame(Math.cos(tblA) * tblR, Y0, Math.sin(tblA) * tblR, -tblA - Math.PI / 2, () => {
      k.box(0, 0.78, 0, 1.24, 0.08, 0.68, COL.wood);
      for (const sx of [-0.52, 0.52]) for (const sz of [-0.26, 0.26]) k.box(sx, 0.38, sz, 0.09, 0.76, 0.09, COL.woodD);
      k.box(0, 0.64, 0, 1.12, 0.1, 0.58, COL.woodD);
      // chồng sách nhiều màu + hộp la bàn đồng
      k.box(-0.34, 0.87, 0.04, 0.28, 0.09, 0.2, COL.red);
      k.box(-0.32, 0.95, 0.02, 0.24, 0.07, 0.18, COL.blue);
      k.box(-0.35, 1.02, 0.05, 0.2, 0.07, 0.16, COL.grass);
      k.cyl(0.28, 0.82, 0.02, 0.14, 0.08, COL.brass, 8);
      k.cyl(0.28, 0.9, 0.02, 0.03, 0.24, COL.woodD, 5);
      k.ring(0.28, 1.16, 0.02, 0.12, 0.025, COL.brass, 8, 0, Math.PI / 2, 0);
      // ghế đẩu gỗ nhỏ + 2 quyển sách
      k.frame(0.05, 0, 0.58, 0.15, () => {
        k.box(0, 0.44, 0, 0.46, 0.06, 0.38, COL.wood);
        for (const sx of [-0.17, 0.17]) for (const sz of [-0.13, 0.13]) k.box(sx, 0.22, sz, 0.07, 0.44, 0.07, COL.woodD);
        k.box(0, 0.5, 0, 0.26, 0.06, 0.18, COL.red);
      });
    });
    // tủ gỗ dài + ghế băng + đèn bão đặt bàn + mô hình thuyền buồm + sổ nhật ký (dưới tranh 3-5)
    const cabA = 0.92, cabR = 2.75;
    k.frame(Math.cos(cabA) * cabR, Y0, Math.sin(cabA) * cabR, -cabA - Math.PI / 2, () => {
      k.box(0, 0.48, 0, 1.48, 0.96, 0.68, COL.woodD);
      k.box(0, 0.99, 0, 1.56, 0.08, 0.74, COL.wood);
      for (let p = -2; p <= 2; p++) k.box(p * 0.28, 0.48, 0.35, 0.22, 0.78, 0.03, COL.woodL);
      // đèn bão trên tủ
      k.cyl(-0.46, 1.03, 0.06, 0.14, 0.07, COL.brass, 8);
      k.in('glow', () => k.cyl(-0.46, 1.1, 0.06, 0.12, 0.24, COL.glow, 8, 0.13));
      k.cone(-0.46, 1.34, 0.06, 0.17, 0.12, COL.ironD, 8);
      // mô hình thuyền buồm gỗ
      k.box(0.06, 1.12, -0.02, 0.58, 0.14, 0.22, COL.woodD);
      k.cyl(0.06, 1.19, -0.02, 0.025, 0.52, COL.wood, 5);
      k.in('cloth', () => {
        k.tri3([0.06, 1.24, 0], [0.06, 1.66, 0], [0.28, 1.24, 0], COL.white);
        k.tri3([0.04, 1.24, 0], [0.04, 1.56, 0], [-0.18, 1.24, 0], COL.creamL);
      });
      // sổ nhật ký mở
      k.box(0.5, 1.06, 0.08, 0.32, 0.04, 0.24, COL.creamL, 0.2);
      // ghế băng gỗ phía trước tủ
      k.frame(0, 0, 0.68, 0, () => {
        k.box(0, 0.4, 0, 1.32, 0.07, 0.38, COL.wood);
        for (const sx of [-0.52, 0.52]) k.box(sx, 0.2, 0, 0.09, 0.4, 0.32, COL.woodD);
      });
    });
    // tay vịn gỗ & dây cờ ngoài cửa tháp (nhìn thấy qua cửa mở giống concept)
    k.bar([15.6, Y0 + 0.9, 1.45], [24.8, PIER.y + 0.9, 1.45], 0.08, COL.wood);
    for (let i = 0; i <= 4; i++) {
      const ex = 15.6 + i * 2.3, ey = Y0 + (PIER.y - Y0) * (i / 4);
      k.cyl(ex, ey - 0.1, 1.45, 0.06, 1.05, COL.woodD, 5);
    }
    k.bar([6.2, Y0 + 0.85, 1.42], [14.8, Y0 + 0.85, 1.42], 0.075, COL.wood);
    for (const ex of [6.4, 9.2, 12.0, 14.8]) k.cyl(ex, Y0 - 0.05, 1.42, 0.055, 0.96, COL.woodD, 5);
    k.bunting([12.2, Y0 + 3.15, -1.6], [14.6, Y0 + 2.85, 1.5], 0.32, 8, [COL.red, COL.yellow, COL.blue, COL.orange]);
    // áo mặt tiền nhà ông Bảy (mái hiên gỗ trước cửa, bậu hoa, khung cửa sổ hai bên, gờ nóc & ống khói)
    k.frame(HOUSE.e, Y0, HOUSE.n, HOUSE.ry, () => {
      k.box(0, 2.35, 2.45, 2.2, 0.12, 0.9, COL.roofD, 0, 0.22, 0);
      for (const sx of [-0.95, 0.95]) k.cyl(sx, 0, 2.75, 0.06, 2.25, COL.woodD, 5);
      for (const sx of [-1.45, 1.45]) {
        k.box(sx, 1.75, 2.08, 0.78, 0.85, 0.08, COL.woodD);
        k.box(sx, 1.75, 2.13, 0.58, 0.65, 0.05, COL.glass);
        k.box(sx, 1.25, 2.22, 0.82, 0.14, 0.22, COL.wood);
        for (let j = -1; j <= 1; j++) k.ball(sx + j * 0.2, 1.38, 2.24, 0.09, [COL.redF, COL.yellowF, COL.pink][j + 1], 1, 0.85, 1, 5);
      }
      for (const sx of [-2.42, 2.42]) {
        k.box(sx, 1.75, 0, 0.08, 0.82, 0.82, COL.woodD);
        k.box(sx + (sx > 0 ? 0.03 : -0.03), 1.75, 0, 0.05, 0.62, 0.62, COL.glass);
      }
      k.box(0, 4.35, 0, 4.9, 0.16, 0.26, COL.roofD);
    });
  });

  // 1 · cột đèn hải cảng (8): dọc lối đá bước dặm (4) và cầu tàu (4)
  const POLE = COL.ironD;
  for (const [e, n] of [[11.4, 2.3], [11.4, -2.3], [14.1, 2.3], [14.1, -2.3]]) { k.lamp(e, gy(e, n), n, 2.8, { pole: POLE, cap: COL.iron }); take(e, n, 0.4); addCol(e, n, 0.35); }
  for (const [e, n] of [[28.1, 1.4], [28.1, -1.4], [38.1, 1.4], [38.1, -1.4]]) k.lamp(e, PIER.y, n, 2.8, { pole: POLE, cap: COL.iron });

  // 2 · chậu hoa cẩm tú cầu (8) + luống hoa nhiều màu quanh tháp, nhà ông Bảy, sân trước
  const hyd = [COL.blue, COL.white, COL.green], hyd2 = [COL.purple, COL.blue, COL.green];
  [[5.95, 1.65], [5.95, -1.65], [6.15, 2.8], [6.15, -2.8]].forEach(([e, n], i) => { k.planter(e, gy(e, n), n, rnd() * TAU, 0.72, i % 2 ? hyd2 : hyd, rnd); take(e, n, 0.55); });
  [[2.9, -7.7], [4.5, -7.6], [6.9, -7.6], [8.4, -7.8]].forEach(([e, n], i) => { k.planter(e, Y0, n, rnd() * TAU, 0.66, i % 2 ? hyd : hyd2, rnd); take(e, n, 0.55); });
  for (const [e, n, rx, rz] of [[11.2, 4.5, 2.4, 1.6], [11.2, -4.5, 2.4, 1.6], [-7.5, -5.5, 2.6, 1.8], [-6.5, 6.2, 2.4, 1.8], [1.5, 7.2, 2.2, 1.6], [10.5, -13.5, 2.0, 1.4], [-1.5, -13.5, 2.2, 1.5], [15.5, 6.5, 2.0, 1.5]]) {
    k.flowerBed(e, n, rx, rz, gy, [COL.yellowF, COL.redF, COL.pink, COL.whiteF, COL.blue], 14);
  }

  // 3 · hàng rào gỗ thấp dọc mép sân nhìn ra biển & quanh sân nhà ông Bảy (soft ven vách, chừa lối đi ≥ 2,8 m)
  k.fence(7.6, 2.35, 14.8, 2.35, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(7.6, -2.35, 14.8, -2.35, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(14.8, 2.35, 16.5, 8.2, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(14.8, -2.35, 13.5, -7.6, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(1.2, -7.6, 1.2, -14.8, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(1.2, -14.8, 10.6, -14.8, gy, 0.8, COL.wood, COL.woodD, 1.8, true);
  k.fence(10.6, -14.8, 10.6, -8.0, gy, 0.8, COL.wood, COL.woodD, 1.8, true);

  // 4 · ghế gỗ nghỉ chân (4) + bảng gỗ chỉ đường (2)
  [[-14.5, -8.5], [-4.2, -17], [14.8, -12.4], [15.6, 7.2]].forEach(([e, n]) => { const y = gy(e, n); take(e, n, 1.2); addCol(e, n, 0.65); k.frame(e, y - 0.02, n, out(e, n), () => k.bench(0, 0, 0, 0, 1.7, COL.wood, COL.woodD)); });
  k.signpost(14.6, Y0, 2.75, Math.PI / 2, 1.0, 2.1, COL.blue, COL.yellow); addCol(14.6, 2.75, 0.45);
  k.signpost(26.9, PIER.y, 1.95, Math.PI / 2, 1.0, 2.1, COL.blue, COL.yellow);

  // 5 · thùng dầu & cuộn dây + nhà ông Bảy (mái hiên gỗ, khói ống khói) + cọc neo cầu tàu + 2 thuyền neo
  const oil = (e, n, y) => { k.barrel(e, y, n, 0.34, 0.86, COL.red, COL.white); k.cyl(e, y + 0.86, n, 0.3, 0.05, COL.iron, 8); };
  oil(33.4, 1.0, PIER.y); oil(41.8, -1.0, PIER.y); oil(9.6, -8.4, Y0); oil(1.8, -8.6, Y0); oil(9.8, -9.5, Y0);
  const coil = (e, n, y) => { k.count('cuon-day'); for (let i = 0; i < 3; i++) k.cyl(e, y + i * 0.1, n, 0.38 - i * 0.03, 0.1, COL.rope, 10); k.cyl(e, y + 0.3, n, 0.13, 0.06, COL.rope, 8); };
  coil(31.4, -1.0, PIER.y); coil(43.8, 1.0, PIER.y);
  k.crate(36.6, PIER.y, 1.0, 0.3, 0.55); k.crate(10.2, Y0, -8.6, 0.5, 0.6); k.crate(2.1, Y0, -9.8, 0.2, 0.55);
  k.in('soft', () => {
    for (let i = 0; i < 5; i++) k.ico(HOUSE.e + 1.8 + i * 0.32, Y0 + 6.3 + i * 0.72, HOUSE.n - 0.6 - i * 0.18, 0.34 + i * 0.12, COL.white, 1.1, 0.85, 1.1, i);
  });
  for (const s of [-1, 1]) {
    const pts = []; for (let e = 27.5; e <= 44.5; e += 4.2) { k.bollard(e, PIER.y, s * 1.35, 0.72); pts.push([e, PIER.y + 0.56, s * 1.35]); }
    for (let i = 0; i < pts.length - 1; i++) k.rope(pts[i], pts[i + 1], 0.14, 5, 0.03, COL.rope);
  }
  k.frame(36.5, -0.05, 2.75, 0.28, () => { k.box(0, 0.08, 0, 0.9, 0.26, 2.3, COL.wood); k.box(0, 0.22, 0, 0.74, 0.06, 1.6, COL.woodL); k.box(0, 0.26, 0, 0.76, 0.06, 0.26, COL.woodD); });
  k.sailboat(33.5, -0.08, -4.4, 0.4, 3.2, COL.white, COL.red, COL.creamL);
  k.kayak(29.0, -0.02, 3.0, 0.6, COL.orange, COL.yellow);

  // 6 · tảng đá rêu ven biển (28) + đá bồi quanh 8 mỏm SKERRIES + viền bọt sóng trắng quanh đảo & mỏm đá
  { let n = 0, g = 0; while (n < 28 && g++ < 1100) { const a = rnd() * TAU, r = edgeR(a) - 3.2 + rnd() * 4.5, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 0.2 || y > 5.6 || !free(e, z, 1.4) || (e > 12 && Math.abs(z) < 5)) continue; take(e, z, 1.1); const sc = 0.85 + rnd() * 0.95; if (y > 1.0 && sc >= 0.7) addCol(e, z, sc * 0.68); k.rock(e, y - 0.14, z, sc, rnd() < 0.45 ? COL.rockM : COL.rock, rnd() < 0.8); n++; } }
  for (let i = 0; i < 3; i++) { const a = 0.8 + i * 2.1, e = Math.cos(a) * 5.9, z = Math.sin(a) * 5.9; if (free(e, z, 0.8)) { k.rock(e, Y0 - 0.1, z, 0.62 + 0.15 * i, COL.rockL, true); addCol(e, z, 0.55); } }
  SKERRIES.forEach(([e, n, s], i) => {
    k.rock(e + 0.8 * s, -0.25, n - 0.5 * s, 0.95 * s, COL.rockM, false);
    k.foamRing(e, n, () => 2.25 * s, 16, 1.35, 0.16);
    k.foamRing(e, n, () => 3.3 * s, 16, 0.55, 0.15);
  });
  k.foamRing(0, 0, a => { let r = edgeR(a) + 5; const ca = Math.cos(a), sa = Math.sin(a); while (r > 8 && gy(ca * r, sa * r) < 0.05) r -= 0.4; return r + 0.45; }, 44, 1.65, 0.12);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.25, rad = 28 + (i % 3) * 3.5; k.foamArc(0, 0, rad, rad * 0.94, a, a + 0.34, 0.9, 6, 0.12); }

  // 7 · cây nhỏ triền đồi (16) + 165 bụi cây InstancedMesh dày (tỉ lệ màu concept: 53% sáng, 24% vừa, 14% vàng cỏ, 9% đậm) + 56 cỏ hoa dại + 8 hải âu
  { let n = 0, g = 0; while (n < 16 && g++ < 900) { const a = rnd() * TAU, r = 9 + rnd() * 15, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 2.4 || !free(e, z, 2.0) || Math.hypot(e - CRAG.e, z - CRAG.n) < CRAG.r + 1.0 || (e > 4 && e < 20 && Math.abs(z) < 5)) continue;
      take(e, z, 1.5); addCol(e, z, 0.45); const s = 0.8 + rnd() * 0.45;
      k.cyl(e, y - 0.08, z, 0.22 * s, 1.9 * s, COL.woodD, 6, 0.15 * s);
      k.in('canopy', () => { k.ico(e, y + 2.3 * s, z, 1.25 * s, n % 3 === 0 ? COL.grassL : n % 2 ? COL.grass : COL.leaf, 1.1, 0.85, 1.1, rnd() * 3); k.ico(e + 0.4 * s, y + 1.9 * s, z - 0.3 * s, 0.85 * s, n % 4 === 0 ? COL.leafD : COL.leaf, 1, 0.85, 1, rnd() * 3); }); n++; } }
  { let n = 0, g = 0; while (n < 56 && g++ < 900) { const a = rnd() * TAU, r = 6.5 + rnd() * 19, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 2.2 || !free(e, z, 0.7)) continue; take(e, z, 0.65); k.tuft(e, y - 0.03, z, 0.85 + rnd() * 0.48, [COL.yellowF, COL.whiteF, COL.pink, COL.redF]); n++; } }
  { let n = 0, g = 0; while (n < 165 && g++ < 1800) { const a = rnd() * TAU, r = 6.2 + rnd() * 20.5, e = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(e, z); if (y < 1.8 || !free(e, z, 0.85) || (e > 4.5 && e < 17 && Math.abs(z) < 3.5)) continue; const mc = n % 10 === 0 ? COL.leafD : n % 7 === 0 ? COL.meadow : n % 3 === 0 ? COL.leaf : COL.grassL; k.bush(e, y - 0.05, z, 0.9 + rnd() * 0.82, rnd() * TAU, mc); n++; } }
  for (const [e, n] of [[15.5, 3.2], [18.5, 3.4], [21.5, 3.2], [15.5, -3.2], [18.5, -3.4], [21.5, -3.2]]) { const y = gy(e, n); if (y > 1.0) k.bush(e, y - 0.05, n, 1.05 + rnd() * 0.4, rnd() * TAU, COL.grassL); }
  k.in('soft', () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, gx = Math.cos(a) * (15 + (i % 3) * 5), gz = Math.sin(a) * (15 + (i % 2) * 6), gy2 = 14 + (i % 4) * 2.5;
    k.tri3([gx, gy2, gz], [gx - 0.6, gy2 + 0.22, gz - 0.2], [gx - 0.2, gy2 + 0.04, gz + 0.25], COL.white);
    k.tri3([gx, gy2, gz], [gx + 0.6, gy2 + 0.22, gz - 0.2], [gx + 0.2, gy2 + 0.04, gz + 0.25], COL.white); } });

  // 8 · 3 dây cờ hội nối tháp – nhà ông Bảy – đầu bậc đá – vườn hoa
  { const A = [3.2, Y0 + 4.9, -6.9], B = [9.9, Y0 + 3.6, -6.8], C2 = [14.6, Y0 + 3.0, -2.5], D2 = [5.2, Y0 + 4.2, 1.9], E2 = [6.4, Y0 + 3.2, 8.2];
    k.cyl(A[0], Y0, A[2], 0.07, 4.9, COL.woodD, 5); k.cyl(B[0], Y0, B[2], 0.07, 3.6, COL.woodD, 5); k.cyl(E2[0], Y0, E2[2], 0.07, 3.2, COL.woodD, 5);
    k.bunting(A, B, 0.75, 12, [COL.red, COL.yellow, COL.blue, COL.green, COL.orange]);
    k.bunting(B, C2, 0.65, 10, [COL.yellow, COL.red, COL.blue, COL.orange]);
    k.bunting(D2, E2, 0.65, 10, [COL.red, COL.yellow, COL.blue, COL.green]); }
  return k.finish(root, { khu: 'hai-dang' });
}
void STAIR;
