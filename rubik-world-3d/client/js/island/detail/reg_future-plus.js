// detail/reg_future-plus.js — Lớp bổ sung kiến trúc, cây xanh & nền quảng trường chuẩn concept cho Thành phố Tương lai (reg_future).
import { THREE, Batch, COL, matV, addStatic, solarPanel } from './common.js';

let _patchMat = null;
export function patchMat() {
  if (_patchMat) return _patchMat;
  const m = matV().clone();
  m.polygonOffset = true;
  m.polygonOffsetFactor = -2;
  m.polygonOffsetUnits = -2;
  return (_patchMat = m);
}

/** Thêm mesh tĩnh không bị split.js chia ô */
export function addStaticNoSplit(g, b, { shadow = true, name = '' } = {}) {
  const m = addStatic(g, b, { shadow });
  if (m) {
    m.userData.noSplit = true;
    if (name) m.name = name;
  }
  return m;
}

/** Thêm mesh phẳng mặt đất (polygonOffset, không đổ bóng, không va chạm, không split) */
export function addGroundPatches(g, b) {
  if (!b.list.length) return null;
  const m = new THREE.Mesh(b.build(), patchMat());
  m.castShadow = false;
  m.receiveShadow = true;
  m.name = 'detail-grass';
  m.userData.noSplit = true;
  g.add(m);
  return m;
}

/** Cây 2 tầng tán xanh đa sắc (100% xanh tự nhiên 3 tông theo concept, không "kẹo mút" cam/đỏ) */
export function multiCanopyTreeGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.2, 1.9, COL.woodD, 7, 0.14);
  b.add(new THREE.IcosahedronGeometry(0.95, 0), COL.green, 0, 2.5, 0, 0.2, 0, 0, 1.15, 0.85, 1.15);
  b.add(new THREE.IcosahedronGeometry(0.68, 0), COL.grass, 0.32, 3.15, 0.18, 0.8);
  b.add(new THREE.IcosahedronGeometry(0.6, 0), COL.greenD, -0.32, 2.95, -0.22, 1.4);
  const g = b.build();
  g.userData.detailName = 'detail-foliage';
  return g;
}

/** Cây tán tròn 2 khối xanh nhẹ (giảm tam giác, gọn đẹp) */
export function greenTreeGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.18, 1.75, COL.woodD, 6, 0.13);
  b.add(new THREE.IcosahedronGeometry(0.85, 0), COL.green, 0, 2.4, 0, 0.4, 0, 0, 1.05, 0.9, 1.05);
  b.add(new THREE.IcosahedronGeometry(0.55, 0), COL.grass, -0.25, 2.85, 0.2, 1.1);
  const g = b.build();
  g.userData.detailName = 'detail-foliage';
  return g;
}

/** Khóm cỏ thấp (12 tam giác/khóm — nhẹ GPU/CPU trên điện thoại) */
export function lowTuftGeo() {
  const b = new Batch();
  b.cone(0, 0, 0, 0.15, 0.34, COL.grass, 3);
  b.cone(0.18, 0, 0.08, 0.12, 0.26, COL.greenD, 3);
  b.cone(-0.16, 0, -0.1, 0.12, 0.28, COL.green, 3);
  return b.build();
}

/** Áo mặt tiền cho 8 tháp: ốp khối màu xanh dương / xám đậm kiểu concept ground-sau-b, khung kính tối, cửa vào, 1 huy hiệu Rubik nhỏ, mái pin mặt trời & tuabin nóc */
export function dressFutureTowers(b, bHigh, glow, TOWERS, faceToPlaza, Y) {
  const RUB = [COL.red, COL.blue, COL.yellow, COL.orange, '#3f9f52', COL.snow];
  TOWERS.forEach(([u, v, w, d, h], ti) => {
    const isDark = ti === 2 || ti === 3 || ti === 6 || ti === 7;
    const bandCol = isDark ? COL.iron : COL.blue;
    const bandAlt = isDark ? COL.ironL : '#4f7396';
    const trimCol = isDark ? COL.stoneD : COL.stone;
    const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d);
    const floors = Math.floor(h / 3.4);

    // 1. Khối ốp mặt tiền bám 4 mặt tường (lồi 0,10 m để che dải trắng mỏng của greybox, vẫn nằm gọn quanh mép hộp)
    const tierH = Math.max(1, Math.floor(floors / 3));
    for (let fl = 0; fl < floors; fl++) {
      const y0 = Y + fl * 3.4, y1 = y0 + 3.4;
      const tier = Math.floor(fl / tierH);
      const col = isDark
        ? (tier % 2 === 0 ? '#3a4252' : '#4a5366')
        : (tier === 0 ? '#3d6fb0' : tier === 1 ? '#5c7896' : '#3a6fcc');
      // Tầng trệt (fl=0) ốp sát ±0,03 m để không lấn hộp va chạm; các tầng trên (fl>=1, trên đầu người) ±0,10 m che dải trắng gốc
      const pad = fl === 0 ? 0.03 : 0.10;
      bHigh.box(u - w / 2 - pad, u + w / 2 + pad, y0 + 0.02, y1 - (fl === 0 ? 0.24 : 0.12), v - d / 2 - pad, v + d / 2 + pad, col);
      // Gờ phân khu ở đầu mỗi khối 3-4 tầng
      if (fl % tierH === tierH - 1 || fl === floors - 1) {
        bHigh.box(u - w / 2 - 0.12, u + w / 2 + 0.12, y1 - 0.24, y1 + 0.02, v - d / 2 - 0.12, v + d / 2 + 0.12, trimCol);
      }
      // Cửa sổ kính có khung tối trên mặt quay về quảng trường
      if (fl >= 1) {
        const span = nx ? d : w;
        const winCount = Math.max(2, Math.floor((span - 2) / 3.2));
        for (let c = 0; c < winCount; c++) {
          const off = (c - (winCount - 1) / 2) * 3.0;
          const wx = fx + nx * 0.11 + (nx ? 0 : off), wz = fz + nz * 0.11 + (nx ? off : 0);
          bHigh.box(wx - (nx ? 0.04 : 0.95), wx + (nx ? 0.04 : 0.95), y0 + 1.45, y0 + 2.85, wz - (nx ? 0.95 : 0.04), wz + (nx ? 0.95 : 0.04), COL.iron);
          bHigh.box(wx - (nx ? 0.055 : 0.8), wx + (nx ? 0.055 : 0.8), y0 + 1.58, y0 + 2.72, wz - (nx ? 0.8 : 0.055), wz + (nx ? 0.8 : 0.055), COL.glass);
        }
      }
    }

    // 2. Cửa vào tầng trệt (sát tường 0,04 m để không lấn hộp va chạm) + mái hiên (trên cao 2,7 m) + 1 huy hiệu Rubik 3×2
    const ex = fx + nx * 0.04, ez = fz + nz * 0.04;
    b.box(ex - (nx ? 0.025 : 1.3), ex + (nx ? 0.025 : 1.3), Y, Y + 2.7, ez - (nx ? 1.3 : 0.025), ez + (nx ? 1.3 : 0.025), COL.iron);
    b.box(ex - (nx ? 0.035 : 1.05), ex + (nx ? 0.035 : 1.05), Y + 0.05, Y + 2.5, ez - (nx ? 1.05 : 0.035), ez + (nx ? 1.05 : 0.035), COL.glass);
    b.box(ex + nx * 0.45 - (nx ? 0.5 : 1.6), ex + nx * 0.45 + (nx ? 0.5 : 1.6), Y + 2.7, Y + 2.9, ez + nz * 0.45 - (nx ? 1.6 : 0.5), ez + nz * 0.45 + (nx ? 1.6 : 0.5), trimCol);

    const badgeOff = (nx ? d : w) * 0.28;
    const bx = fx + nx * 0.045 + (nx ? 0 : badgeOff), bz = fz + nz * 0.045 + (nx ? badgeOff : 0);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const o = (c - 1) * 0.58;
      const tx = bx + (nx ? 0 : o), tz = bz + (nx ? o : 0), ty = Y + 1.25 + r * 0.58;
      b.box(tx - (nx ? 0.025 : 0.25), tx + (nx ? 0.025 : 0.25), ty - 0.24, ty + 0.24, tz - (nx ? 0.25 : 0.025), tz + (nx ? 0.25 : 0.025), RUB[(ti + r * 3 + c) % 6]);
    }

    // 3. Mái vát + giàn pin mặt trời lớn + tuabin gió nhỏ / ăng-ten trên nóc (bHigh)
    const top = Y + h + 0.6;
    bHigh.box(u - w / 2 + 0.4, u + w / 2 - 0.4, top, top + 1.4, v - d / 2 + 0.4, v + d / 2 - 0.4, trimCol);
    bHigh.box(u - w / 2 + 0.9, u + w / 2 - 0.9, top + 1.4, top + 2.4, v - d / 2 + 0.9, v + d / 2 - 0.9, isDark ? COL.iron : COL.stoneD);
    const nPan = w >= 12 ? 3 : 2;
    for (let k = 0; k < nPan; k++) {
      const px = u + (k - (nPan - 1) / 2) * (w * 0.26);
      solarPanel(bHigh, px, top + 1.45, v + d * 0.18, Math.min(2.8, w * 0.26), 2.1, 0);
    }
    if (!isDark) {
      // 2 tuabin gió mini trên nóc tháp xanh
      for (const sx of [-w * 0.26, w * 0.26]) {
        const tx = u + sx, tz = v - d * 0.18, ty = top + 2.4;
        bHigh.cyl(tx, ty, tz, 0.12, 3.6, COL.snow, 6, 0.08);
        for (let bIdx = 0; bIdx < 3; bIdx++) {
          const ang = bIdx * 2.094 + ti;
          bHigh.add(new THREE.BoxGeometry(0.14, 1.5, 0.05), COL.snow, tx + Math.sin(ang) * 0.75, ty + 3.55 + Math.cos(ang) * 0.75, tz + 0.18, 0, 0, -ang);
        }
      }
    } else {
      // Cột ăng-ten + chảo vệ tinh trên tháp tối
      bHigh.cyl(u + w * 0.18, top + 2.4, v - d * 0.12, 0.1, 4.8, COL.ironL, 5, 0.05);
      bHigh.cyl(u - w * 0.2, top + 2.4, v + d * 0.1, 0.08, 3.0, COL.snow, 5);
      bHigh.add(new THREE.SphereGeometry(0.85, 8, 5, 0, 6.29, 0, 1.1), COL.snow, u - w * 0.2, top + 4.4, v + d * 0.1, 0, -0.6);
    }
  });
}

/** Nền quảng trường xám nhạt điềm tĩnh + các dải ô vàng/cát thưa theo trục + công viên giữa sạch sẽ kiểu ground-sau-b */
export function buildFuturePlazaBase(gp, b, TOWERS, Y) {
  // Phủ nền xám kem sạch sẽ lên toàn quảng trường & đại lộ (che ô cờ lộn xộn ở ground base, 0 va chạm, 1 draw call)
  gp.box(-56, 56, Y + 0.004, Y + 0.022, -56, 56, COL.stone);
  gp.box(-26, 26, Y + 0.008, Y + 0.026, -26, 26, '#dcd3c2');   // tâm quảng trường tĩnh lặng
  gp.box(-108, 108, Y + 0.003, Y + 0.018, -7, 7, '#d6ccbb');
  gp.box(-7, 7, Y + 0.003, Y + 0.018, -104, 108, '#d6ccbb');

  // Bậc viền đá nhạt quanh ô trung tâm (tương tự ô sân trước mặt nhân vật trong concept ground-sau-b)
  for (const s of [-1, 1]) {
    gp.box(-26, 26, Y + 0.02, Y + 0.036, s * 26 - 0.35, s * 26 + 0.35, '#bdb2a0');
    gp.box(s * 26 - 0.35, s * 26 + 0.35, Y + 0.02, Y + 0.036, -26, 26, '#bdb2a0');
  }

  // Các dải ô vàng nhạt / cát / kem dịu thưa đặt theo 2 băng vuông góc (giống concept ground-sau-b & top-sau-a)
  const TILES = ['#efe3c8', '#f3d6a8', '#e8d8be', '#e8c391', '#e8b85c'];
  let idx = 0;
  const putBand = (x0, x1, z0, z1, step = 3.2, density = 0.30) => {
    for (let x = x0; x <= x1; x += step) {
      for (let z = z0; z <= z1; z += step) {
        if (Math.abs(x) < 15 && Math.abs(z) < 15) continue;
        if (TOWERS.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + 2.5 && Math.abs(z - v) < d / 2 + 2.5)) continue;
        const h = ((Math.round(x * 7) * 31 + Math.round(z * 13) * 17) >>> 0) % 100;
        if (h > density * 100) continue;
        const col = TILES[(idx++ + h) % TILES.length];
        gp.box(x - 1.48, x + 1.48, Y + 0.02, Y + 0.032, z - 1.48, z + 1.48, col);
      }
    }
  };
  // Dải ngang phía bắc quảng trường và hai dải dọc
  putBand(-50, 50, -24, -15, 3.2, 0.34);
  putBand(-50, 50, 18, 25, 3.2, 0.24);
  putBand(-34, -25, -48, 48, 3.2, 0.28);
  putBand(25, 34, -48, 48, 3.2, 0.28);

  // Công viên trung tâm sạch giữa nhân vật và 3 tháp (u ∈ [-12, 12], v ∈ [-48, -32]): viền đá thấp + thảm cỏ xanh mịn
  b.box(-12.3, 12.3, Y, Y + 0.14, -48.3, -31.7, COL.stone);
  gp.box(-12, 12, Y + 0.02, Y + 0.05, -48, -32, COL.grass);
  gp.box(-8, 8, Y + 0.03, Y + 0.06, -45, -35, COL.green);

  // Tiểu đảo cỏ + kiốt pin mặt trời nhỏ phía trước công viên (u ∈ [-5, 5], v ∈ [-25, -20]) giống hệt concept ground-sau-b
  b.box(-5.2, 5.2, Y, Y + 0.12, -25.2, -19.8, COL.stone);
  gp.box(-5, 5, Y + 0.02, Y + 0.05, -25, -20, COL.grass);
  b.box(1.5, 3.1, Y + 0.05, Y + 1.35, -23.3, -21.9, COL.cream);
  b.box(1.7, 2.9, Y + 0.65, Y + 1.15, -21.92, -21.85, COL.blue);
  solarPanel(b, 2.3, Y + 1.35, -22.6, 1.8, 1.2, 0);

  // 2 công viên phụ hai bên rìa (-42, 34) & (42, 34) + thảm cỏ nền phụ (-21, 89) & (55, -34)
  for (const [gu, gv] of [[-42, 34], [42, 34]]) {
    b.box(gu - 7.3, gu + 7.3, Y, Y + 0.12, gv - 7.3, gv + 7.3, COL.stone);
    gp.box(gu - 7, gu + 7, Y + 0.02, Y + 0.048, gv - 7, gv + 7, COL.grass);
  }
  gp.box(-35, -7, Y + 0.01, Y + 0.035, 75, 103, COL.grass);
  gp.box(43, 67, Y + 0.01, Y + 0.035, -46, -22, COL.grass);

  // Thảm xanh dưới chân tháp
  for (const [u, v, w, d] of TOWERS) {
    gp.box(u - w / 2 - 1.3, u + w / 2 + 1.3, Y + 0.01, Y + 0.03, v - d / 2 - 1.3, v + d / 2 + 1.3, COL.stoneD);
  }
}

/** Cây xanh & bụi gọn gàng, 100% xanh tự nhiên (không cam/đỏ "kẹo mút"), không che mặt tiền quảng trường */
export function collectFutureFoliage(TOWERS, Y, rnd) {
  const tGreen = [], tMulti = [], bushes = [], tufts = [];

  // 1. Công viên trung tâm [-12..12, -48..-32] & tiểu đảo [-5..5, -25..-20]
  const midTrees = [
    [-8.5, -44.5, 0.85], [0, -45.5, 0.95], [8.5, -44.5, 0.85],
    [-9.0, -35.5, 0.8], [9.0, -35.5, 0.8], [-3.5, -39.5, 0.9], [4.0, -40.5, 0.85],
    [-3.0, -22.5, 0.65],
  ];
  midTrees.forEach(([x, z, sc], i) => {
    (i % 2 ? tMulti : tGreen).push([x, Y + 0.04, z, sc, i * 1.3]);
    bushes.push([x + 1.2, Y + 0.04, z + 0.7, 0.55, i]);
  });
  for (let i = 0; i < 18; i++) {
    tufts.push([-11 + rnd() * 22, Y + 0.04, -47 + rnd() * 14, 0.9 + rnd() * 0.4, rnd() * 6.28]);
  }
  for (let i = 0; i < 6; i++) {
    tufts.push([-4.2 + i * 1.4, Y + 0.04, -24 + (i % 2) * 2.5, 0.85, i]);
  }

  // 2. Hai công viên góc phía nam [-42, 34] & [42, 34]
  for (const [gu, gv] of [[-42, 34], [42, 34]]) {
    [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5], [0, 0]].forEach(([dx, dz], i) => {
      (i % 2 ? tMulti : tGreen).push([gu + dx, Y + 0.04, gv + dz, 0.85 + (i % 2) * 0.15, i]);
    });
    for (let k = 0; k < 6; k++) bushes.push([gu - 5 + k * 2, Y + 0.04, gv + (k % 2 ? 5.2 : -5.2), 0.65, k]);
  }

  // 3. Viền cây ngoài quảng trường & xa ven đảo (thưa thoáng như concept top-sau-a, không chặn tầm nhìn)
  const outerTrees = [
    [-72, -48], [-82, -26], [-72, 16], [-56, 56], [-28, 78], [-14, 96],
    [48, -38], [62, -28], [76, -10], [82, 24], [76, 62], [38, 86],
    [-40, -90], [10, -95], [42, -92],
  ];
  outerTrees.forEach(([x, z], i) => {
    (i % 3 === 0 ? tMulti : tGreen).push([x, Y, z, 0.95 + (i % 3) * 0.15, i * 0.9]);
    bushes.push([x + 1.5, Y, z - 1.1, 0.65, i]);
  });

  // 4. Cỏ nhỏ chân tháp & kiốt
  TOWERS.forEach(([u, v, w, d]) => {
    for (let k = 0; k < 3; k++) {
      tufts.push([u + (k - 1) * (w * 0.3), Y, v + d / 2 + 0.6, 0.9, k]);
    }
  });
  for (let i = 0; i < 16; i++) {
    tufts.push([-21 + Math.cos(i * 0.8) * 19.5, Y, 89 + Math.sin(i * 0.8) * 19.5, 0.95, i]);
  }

  return { tGreen, tMulti, bushes, tufts };
}
