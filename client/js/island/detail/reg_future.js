// detail/reg_future.js — LỚP CHI TIẾT đợt 2 (vòng 2): Thành phố Tương lai (concept ground-sau-b + top-sau-a).
// Sửa theo nhận xét vòng 2:
//  · Nền quảng trường xám nhạt điềm tĩnh + các dải ô vàng/cát thưa theo trục (bỏ vòng cỏ/lưới hình thoi rối quanh nhân vật)
//  · Áo mặt tiền 8 tháp: ốp màu xanh/xám đậm, khung cửa sổ kính tối, cửa vào, 1 huy hiệu Rubik nhỏ, mái pin mặt trời & tuabin nóc
//  · Cây 100% xanh nhiều tầng tán theo concept (bỏ cây cam/đỏ "kẹo mút"), chỉ ~9 draw call mức 0, 0 ở mức 2 (?low).
import { THREE, Batch, COL, rng, detailGroup, addGlow, addInstanced, bench, pot, kid, solarPanel, bushGeo } from './common.js';
import { FUT_Y } from '../regions/plan.js';
import {
  addStaticNoSplit, addGroundPatches, multiCanopyTreeGeo, greenTreeGeo,
  lowTuftGeo, dressFutureTowers, buildFuturePlazaBase, collectFutureFoliage,
} from './reg_future-plus.js';

const TOWERS = [
  [-55, -55, 13, 13, 55], [-21, -76, 13, 8, 34], [21, -55, 8, 13, 34], [55, -80, 13, 13, 55],
  [89, -34, 13, 8, 34], [-100, -40, 13, 13, 21], [110, 8, 8, 13, 21], [-89, 0, 8, 8, 34],
];
function faceToPlaza(u, v, w, d) {
  return Math.abs(u) / w > Math.abs(v) / d
    ? [u - Math.sign(u) * w / 2, v, -Math.sign(u), 0]
    : [u, v - Math.sign(v) * d / 2, 0, -Math.sign(v)];
}

export function buildDetail(ctx, root) {
  const g = detailGroup('reg_future');
  const b = new Batch(), bHigh = new Batch(), pb = new Batch(), gp = new Batch(), glow = new Batch();
  const rnd = rng(5503), Y = FUT_Y;

  // 1. Áo mặt tiền, cửa sổ kính, cửa vào, vườn bậc & mái pin mặt trời + tuabin cho 8 tháp
  dressFutureTowers(b, bHigh, glow, TOWERS, faceToPlaza, Y);
  TOWERS.forEach(([u, v, w, d, h]) => {
    const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d);
    const y0 = Y + Math.round(h * 0.5 / 3.4) * 3.4, along = nx ? 0 : 1;
    const sx = along ? Math.min(4.2, w - 2) : 2.6, sz = along ? 2.6 : Math.min(4.2, d - 2);
    const cx = fx + nx * 1.3, cz = fz + nz * 1.3;
    bHigh.box(cx - sx / 2, cx + sx / 2, y0, y0 + 0.5, cz - sz / 2, cz + sz / 2, COL.stone);
    bHigh.box(cx - sx / 2 + 0.15, cx + sx / 2 - 0.15, y0 + 0.5, y0 + 0.85, cz - sz / 2 + 0.15, cz + sz / 2 - 0.15, COL.greenD);
    for (let k = 0; k < 3; k++) {
      bHigh.add(new THREE.IcosahedronGeometry(0.42, 0), k % 2 ? COL.green : COL.grass, cx + (along ? (k - 1) * 1.0 : 0), y0 + 1.0, cz + (along ? 0 : (k - 1) * 1.0), k);
    }
  });

  // 2. Pin mặt trời trên mái trạm năng lượng (-3..3, 31..37) & nhà máy tái chế (-89..-63, 55..68) (rõ từ top-sau-a)
  for (const [px, pz] of [[-1.5, 32.5], [1.5, 32.5], [0, 35.2]]) {
    solarPanel(bHigh, px, Y + 3.7, pz, 2.0, 1.3, 0);
  }
  gp.box(-5.5, 13.5, Y + 0.008, Y + 0.028, 28.5, 39.5, COL.stone);
  for (let k = 0; k < 3; k++) {
    solarPanel(bHigh, -82 + k * 6, Y + 8.4, 61.5, 3.0, 1.8, 0);
  }
  gp.box(-91.5, -60.5, Y + 0.008, Y + 0.028, 47, 70.5, COL.stone);

  // 3. Nền quảng trường xám nhạt sạch sẽ + dải ô vàng thưa + công viên trung tâm & tiểu đảo kiốt
  buildFuturePlazaBase(gp, b, TOWERS, Y);

  // 4. Băng ghế dọc quanh công viên trung tâm [-12..12, -48..-32] và mép quảng trường (gọn gàng như ground-sau-b)
  const benchPts = [
    [-6, -30.5, 0], [6, -30.5, 0], [-13.5, -40, 1.57], [13.5, -40, -1.57],
    [-22, -26, 0.78], [22, -26, -0.78], [-22, 26, 2.35], [22, 26, -2.35],
  ];
  benchPts.forEach(([bx, bz, ry]) => bench(b, bx, Y, bz, ry, COL.cream, COL.ironL));

  // 5. Đèn đường thanh mảnh tông xám sáng (không đổ bóng dài gây vệt chữ V trên top view)
  const bNoSh = new Batch();
  const lampPts = [
    [-18, -32], [18, -32], [-26, -12], [26, -12],
    [-26, 14], [26, 14], [-18, 28], [18, 28],
    [-46, -10], [46, -10], [-46, 10], [46, 10],
  ];
  for (const [lx, lz] of lampPts) {
    bNoSh.cyl(lx, Y, lz, 0.075, 3.3, COL.ironL, 6, 0.05);
    bNoSh.box(lx - 0.07, lx + 0.42, Y + 3.25, Y + 3.35, lz - 0.1, lz + 0.1, COL.stone);
    glow.box(lx + 0.1, lx + 0.38, Y + 3.18, Y + 3.26, lz - 0.07, lz + 0.07, COL.yellow);
  }

  // 6. 16 chậu hoa đá (chân tháp, trạm năng lượng, nhà máy tái chế)
  TOWERS.forEach(([u, v, w, d], i) => {
    const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d);
    pot(bNoSh, fx + nx * 0.7 - nz * 1.8, Y, fz + nz * 0.7 + nx * 1.8, i % 2 ? COL.yellow : COL.redF);
  });
  for (const [x, z] of [[-3.6, 30.4], [3.6, 30.4], [-3.6, 37.6], [3.6, 37.6]]) pot(bNoSh, x, Y, z, COL.redF);
  for (const x of [-86, -80, -74, -66]) pot(bNoSh, x, Y, 54.3, COL.pink);

  // 7. 6 bạn nhỏ dạo quanh quảng trường
  const shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.2832 + 0.65, r = 19 + (i % 2) * 3.5;
    kid(pb, Math.cos(a) * r, Y, Math.sin(a) * r, a + 2.1, shirts[i % 3]);
  }

  // Gộp tĩnh không bị split.js chia nhỏ
  { const pm = addStaticNoSplit(g, pb, { name: 'person-detail' }); if (pm) pm.name = 'person-detail'; }
  addStaticNoSplit(g, b);
  addStaticNoSplit(g, bNoSh, { shadow: false, name: 'detail-prop' });
  addStaticNoSplit(g, bHigh, { shadow: false, name: 'detail-high' });
  addGroundPatches(g, gp);
  const gm = addGlow(g, glow); if (gm) gm.userData.noSplit = true;

  // 8. Cây 100% xanh nhiều tông + bụi + cỏ nhẹ (có itemR để perf.js cắt xa)
  const { tGreen, tMulti, bushes, tufts } = collectFutureFoliage(TOWERS, Y, rnd);
  addInstanced(g, greenTreeGeo(), tGreen, 2.0);
  addInstanced(g, multiCanopyTreeGeo(), tMulti, 2.2);
  addInstanced(g, bushGeo(), bushes, 1.0, { shadow: false });
  addInstanced(g, lowTuftGeo(), tufts, 0.35, { shadow: false, name: 'detail-grass' });

  root.add(g);
  return g;
}
