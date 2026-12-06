// detail/reg_village-plus.js — Lớp bổ sung kiến trúc, cây đa rễ, tường làng, mặt tiền nhà & tối ưu GPU cho Làng Cổ Việt Nam (reg_village).
import { THREE, Batch, COL, matV, addStatic, fence, lantern, crate, barrel } from './common.js';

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

/** Cây làng nhiều tầng tán 3 tông xanh (thay thế cây khối tròn đơn điệu to quá) */
export function multiVillageTreeGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.24, 2.0, COL.woodD, 7, 0.16);
  b.add(new THREE.IcosahedronGeometry(0.98, 0), COL.green, 0, 2.65, 0, 0.2, 0, 0, 1.18, 0.86, 1.18);
  b.add(new THREE.IcosahedronGeometry(0.72, 0), COL.grass, 0.38, 3.25, 0.22, 0.8);
  b.add(new THREE.IcosahedronGeometry(0.68, 0), COL.greenD, -0.38, 3.05, -0.25, 1.4);
  const g = b.build();
  g.userData.detailName = 'detail-foliage';
  return g;
}

/** Bụi cây 3 khối xanh nhẹ (~54 tam giác thay cho 260 tam giác của bushGeo) */
export function lowBushGeo() {
  const b = new Batch();
  b.add(new THREE.IcosahedronGeometry(0.82, 0), COL.green, 0, 0.55, 0, 0.3, 0, 0, 1.2, 0.85, 1.1);
  b.add(new THREE.IcosahedronGeometry(0.5, 0), COL.greenD, 0.42, 0.45, 0.2, 1.0);
  b.add(new THREE.IcosahedronGeometry(0.45, 0), COL.grass, -0.4, 0.42, -0.25, 2.0);
  const g = b.build();
  g.userData.detailName = 'detail-bush';
  return g;
}

/** Cỏ thấp nhẹ (12 tam giác/khóm) */
export function lowTuftGeo() {
  const b = new Batch();
  b.cone(0, 0, 0, 0.15, 0.34, COL.grass, 3);
  b.cone(0.18, 0, 0.08, 0.12, 0.26, COL.greenD, 3);
  b.cone(-0.16, 0, -0.1, 0.12, 0.28, COL.green, 3);
  return b.build();
}

/** Bụi tre xanh thanh thoát (ít tam giác, thân vút cao) */
export function sleekBambooGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.65, 0.42, '#8a6a3e', 6, 0.58);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.3, x = Math.cos(a) * 0.44, z = Math.sin(a) * 0.44, h = 5.4 + (i % 3) * 1.2;
    b.cyl(x, 0, z, 0.055, h, '#7fae4a', 4);
    b.add(new THREE.ConeGeometry(0.72, 1.4, 4), i % 2 ? COL.green : COL.greenD, x, h - 0.8, z, i, 0, 0, 1, 0.7, 1);
    b.add(new THREE.ConeGeometry(0.78, 1.7, 4), COL.grass, x, h + 0.4, z, 0, Math.PI, 0);
  }
  const g = b.build();
  g.userData.detailName = 'detail-foliage';
  return g;
}

/** Khóm cỏ + hoa dại mảnh sát đất (≤ 24 tam giác/khóm — bỏ kiểu kẹo mút) */
export function grassFlowerGeo() {
  const b = new Batch();
  b.cone(0, 0, 0, 0.14, 0.32, COL.grass, 3);
  b.cone(0.18, 0, 0.06, 0.11, 0.25, COL.greenD, 3);
  b.cone(-0.15, 0, -0.08, 0.11, 0.27, COL.green, 3);
  b.add(new THREE.OctahedronGeometry(0.055, 0), COL.snow, 0.12, 0.22, 0.12);
  b.add(new THREE.OctahedronGeometry(0.05, 0), COL.yellow, -0.1, 0.2, 0.14);
  return b.build();
}

/** Đĩa đất/cỏ mềm (không z-fighting) */
export function grassQuad(gp, u, v, w, d, y, col, ry = 0) {
  gp.add(new THREE.CylinderGeometry(0.5, 0.5, 0.022, 10), col, u, y + 0.012, v, ry, 0, 0, w, 1, d);
}

/** Dải đường đất nện mềm mại (dùng các đĩa elip chồng lên nhau + đá bước chân xám) */
export function buildVillagePaths(gp, bNoSh, pts, width, rnd, Y, { stones = true } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.2) continue;
    const ang = Math.atan2(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(len / 2.4));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const cx = x0 + (x1 - x0) * t + (rnd() - 0.5) * 0.25;
      const cz = z0 + (z1 - z0) * t + (rnd() - 0.5) * 0.25;
      const w = width * (0.9 + rnd() * 0.2);
      gp.add(new THREE.CylinderGeometry(0.5, 0.5, 0.024, 8), s % 2 ? '#cdb894' : '#c6a57c', cx, Y + 0.015, cz, ang, 0, 0, w, 1, len / steps + 1.4);
      if (stones && s % 2 === 0) {
        const sx = cx + (rnd() - 0.5) * 0.65, sz = cz + (rnd() - 0.5) * 0.65;
        gp.add(new THREE.CylinderGeometry(0.28 + rnd() * 0.2, 0.34 + rnd() * 0.2, 0.03, 5), COL.stoneD, sx, Y + 0.026, sz);
      }
    }
  }
}

/** Cây đa lớn với thân bạnh, rễ khí sinh buông rủ & tán nhiều tầng lá xanh (rõ cả từ trên cao lẫn mặt đất) */
export function buildHeroBanyan(b, gp, u, v, Y, scale = 1) {
  // Gò cỏ xanh dưới gốc đa
  grassQuad(gp, u, v, 11.5 * scale, 10.5 * scale, Y, COL.greenD, 0.2);
  grassQuad(gp, u + 0.5, v - 0.4, 8.5 * scale, 8.0 * scale, Y + 0.004, COL.grass, -0.3);

  // Thân chính + các rễ bạnh toả ra (nâng tán cao hơn một chút ở cây đa chính để lộ rõ thân rễ như concept)
  const lift = scale > 1.05 ? 1.15 * scale : 0;
  b.cyl(u, Y, v, 1.18 * scale, (4.4 + (lift ? 1.1 : 0)) * scale, COL.woodD, 8, 0.72 * scale);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.2, rx = u + Math.cos(a) * 1.2 * scale, rz = v + Math.sin(a) * 1.2 * scale;
    b.add(new THREE.CylinderGeometry(0.18 * scale, 0.48 * scale, 3.0 * scale, 5), COL.wood, rx, Y + 1.15 * scale, rz, 0, Math.sin(a) * 0.4, -Math.cos(a) * 0.4);
  }
  // Cành lớn toả ngang + rễ phụ thả xuống đất
  const branches = [
    [2.6, 4.8, 0.8, 2.2], [-2.5, 4.9, 1.1, 2.0], [0.9, 5.2, -2.5, 2.1],
    [-1.4, 4.7, -2.3, 1.9], [2.1, 4.5, -1.8, 1.8], [-0.4, 5.6, 2.6, 2.0],
  ];
  branches.forEach(([dx, dy, dz, cr], idx) => {
    const bx = u + dx * scale, bz = v + dz * scale, by = Y + dy * scale + lift;
    // cành nối từ thân
    const ang = Math.atan2(dx, dz), L = Math.hypot(dx, dz) * scale;
    b.add(new THREE.CylinderGeometry(0.24 * scale, 0.36 * scale, L, 5), COL.woodD, u + dx * scale * 0.5, Y + (dy - 0.8) * scale + lift * 0.8, v + dz * scale * 0.5, ang, 0.85, 0);
    // rễ khí sinh rủ xuống đất (trụ mảnh màu gỗ sáng)
    const rootX = u + dx * scale * 0.84, rootZ = v + dz * scale * 0.84;
    b.cyl(rootX, Y, rootZ, 0.09 * scale, (dy - 0.1) * scale + lift, COL.wood, 4, 0.15 * scale);
    if (idx % 2 === 0) {
      b.cyl(rootX + 0.45 * scale, Y + 1.1 * scale, rootZ - 0.35 * scale, 0.06 * scale, (dy - 1.1) * scale + lift, COL.wood, 4);
    }
    // cụm tán lá 2 tầng xanh tự nhiên (không dùng 1 khối cầu đơn điệu)
    b.add(new THREE.IcosahedronGeometry(cr * scale, 0), idx % 2 ? COL.green : COL.greenD, bx, by + 0.6 * scale, bz, idx * 0.7, 0, 0, 1.25, 0.78, 1.2);
    b.add(new THREE.IcosahedronGeometry(cr * 0.72 * scale, 0), COL.grass, bx + 0.4 * scale, by + 1.45 * scale, bz - 0.3 * scale, idx * 1.1, 0, 0, 1.2, 0.75, 1.15);
  });
  // Đỉnh tán trung tâm
  b.add(new THREE.IcosahedronGeometry(2.6 * scale, 0), COL.green, u, Y + 6.4 * scale + lift, v, 0.3, 0, 0, 1.3, 0.76, 1.25);
  b.add(new THREE.IcosahedronGeometry(1.9 * scale, 0), COL.grass, u - 0.5 * scale, Y + 7.4 * scale + lift, v + 0.3 * scale, 0.9, 0, 0, 1.25, 0.7, 1.2);
  // Lớp tán thấp bọc kín thân/tán phụ nếu bọc cây gốc
  if (scale < 1.05) {
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.4;
      b.add(new THREE.IcosahedronGeometry(1.7 * scale, 0), k % 2 ? COL.greenD : COL.green, u + Math.cos(a) * 1.3 * scale, Y + 3.4 * scale, v + Math.sin(a) * 1.3 * scale, a, 0, 0, 1.15, 0.9, 1.15);
    }
  }
}

/** Tường làng cổ bằng đất/đá + lan can đỉnh tường + cổng làng mở 4,4 m + đèn lồng (rõ nét từ góc top-sau-a) */
export function buildVillageWall(b, gp, glow, Y) {
  // Đoạn tường chạy chéo tây-bắc sân đình: từ [-2, -14] tới [18, -46], chừa cổng rộng 4,4 m tại [8, -30], rồi nối tiếp [18, -46] -> [30, -48]
  const addWallSeg = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 0.5) return;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ang = Math.atan2(x1 - x0, z1 - z0);
    // Chân tường đá khối + thân tường đất nện + mũ tường đá + lan can con tiện
    b.add(new THREE.BoxGeometry(0.95, 0.75, L), COL.stone, cx, Y + 0.37, cz, ang);
    b.add(new THREE.BoxGeometry(0.76, 1.55, L), '#9e744c', cx, Y + 1.5, cz, ang);
    b.add(new THREE.BoxGeometry(0.9, 0.22, L + 0.1), COL.stoneD, cx, Y + 2.38, cz, ang);
    b.add(new THREE.BoxGeometry(0.2, 0.1, L), COL.stone, cx, Y + 2.85, cz, ang);
    const nPosts = Math.max(2, Math.floor(L / 2.2));
    for (let i = 0; i <= nPosts; i++) {
      const t = i / nPosts;
      const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
      b.box(px - 0.14, px + 0.14, Y + 2.45, Y + 2.95, pz - 0.14, pz + 0.14, COL.stone);
      if (i < nPosts) {
        const tx = px + (x1 - x0) / nPosts * 0.5, tz = pz + (z1 - z0) / nPosts * 0.5;
        b.box(tx - 0.38, tx + 0.38, Y + 0.2, Y + 0.85, tz - 0.38, tz + 0.38, COL.cream);
      }
    }
  };
  addWallSeg(-2, -14, 6.2, -27.1);
  addWallSeg(9.8, -32.9, 18, -46);
  addWallSeg(18, -46, 30, -48);

  // Cổng tường làng tại [8, -30] (hai trụ đá, nền lát gạch đỏ, 2 đèn lồng)
  const gx = 8, gz = -30, ang = Math.atan2(20, -32);
  const nx = Math.cos(ang), nz = -Math.sin(ang);
  for (const s of [-2.4, 2.4]) {
    const px = gx + nx * s, pz = gz + nz * s;
    b.box(px - 0.5, px + 0.5, Y, Y + 3.4, pz - 0.5, pz + 0.5, COL.cream);
    b.box(px - 0.62, px + 0.62, Y + 3.4, Y + 3.85, pz - 0.62, pz + 0.62, COL.roof);
    b.add(new THREE.SphereGeometry(0.24, 6, 4), COL.yellow, px, Y + 4.05, pz);
    lantern(b, glow, px + Math.sin(ang) * 0.65, Y + 2.6, pz + Math.cos(ang) * 0.65, 0.72);
  }
  gp.add(new THREE.BoxGeometry(4.4, 0.03, 5.2), '#c8643c', gx, Y + 0.018, gz, ang);
}

/** Áo mặt tiền cho các nhà tranh: khung cửa sổ gỗ + chớp tối, hiên cột tre, bệ đá (trong hộp va chạm) */
export function dressVillageHuts(b, HUTS, EXTRA_HUTS, loc, Y) {
  [...HUTS.map(h => [...h, 4.0, 2.5, 2.6]), ...EXTRA_HUTS.map(h => [...h, 3.2, 2.2, 2.2])].forEach(([u, v, r, hw, hd, hh]) => {
    // Khung cửa ra vào + 2 cửa sổ chớp gỗ ở mặt trước
    const door = loc(u, v, r, 0, hd + 0.04);
    b.add(new THREE.BoxGeometry(1.45, hh * 0.74, 0.1), COL.woodD, door[0], Y + hh * 0.37, door[1], r);
    for (const sx of [-hw * 0.55, hw * 0.55]) {
      const wpos = loc(u, v, r, sx, hd + 0.04);
      b.add(new THREE.BoxGeometry(0.95, 0.85, 0.09), COL.woodD, wpos[0], Y + hh * 0.58, wpos[1], r);
      b.add(new THREE.BoxGeometry(0.75, 0.65, 0.11), COL.shutterD, wpos[0], Y + hh * 0.58, wpos[1], r);
    }
    // Thanh đòn nóc & cột hiên trước nhỏ gọn
    for (const sx of [-hw * 0.78, hw * 0.78]) {
      const cp = loc(u, v, r, sx, hd + 0.42);
      b.cyl(cp[0], Y, cp[1], 0.08, hh * 0.96, COL.wood, 5);
    }
  });
}

/** Ruộng lúa phẳng ngoài rìa làng (trong gp → không chặn đường, không z-fight) */
export function buildOuterFields(gp, Y) {
  const FIELD = [
    [-6, -54, 22, 14, 2],
    [60, -48, 16, 12, 0],
    [96, -34, 16, 12, 1],
    [94, 16, 18, 12, 0],
    [8, 86, 22, 14, 0],
    [-4, 64, 22, 14, 1],
    [-12, 38, 16, 12, 0],
  ];
  const FC = [['#5fae3a', '#86c840'], ['#e0a82e', '#f0c445'], ['#58b09c', '#8fd4b8']];
  for (const [fu, fv, w, d, ty] of FIELD) {
    gp.box(fu - w / 2 - 0.45, fu + w / 2 + 0.45, Y + 0.005, Y + 0.03, fv - d / 2 - 0.45, fv + d / 2 + 0.45, '#8a6a3e');
    gp.box(fu - w / 2, fu + w / 2, Y + 0.018, Y + 0.04, fv - d / 2, fv + d / 2, FC[ty][0]);
    for (let k = 0; k < Math.floor(d / 1.8); k++) {
      gp.box(fu - w / 2 + 0.3, fu + w / 2 - 0.3, Y + 0.036, Y + 0.048, fv - d / 2 + 0.7 + k * 1.8, fv - d / 2 + 1.0 + k * 1.8, FC[ty][1]);
    }
  }
}

/** Điểm nhấn Làng Cổ: hàng rào sân đình, miếu thờ đỏ giữa sân, quán trà, bến nước ao sen, đèn lồng & đá mốc */
export function buildVillageAccents(b, bNoSh, gp, glow, Y, rnd) {
  // Bờ tường gạch thấp quanh sân đình (cao 0,30 m, rộng 0,36 m — vừa đẹp kiểu sân đình vừa không kẹt rào mảnh)
  for (const [x0, z0, x1, z1] of [
    [25.8, -17.2, 31.6, -17.2], [36.4, -17.2, 42.2, -17.2],
    [25.8, -28.0, 25.8, -17.2], [42.2, -28.0, 42.2, -17.2],
  ]) {
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
    bNoSh.add(new THREE.BoxGeometry(0.36, 0.3, L), COL.roof, (x0 + x1) / 2, Y + 0.15, (z0 + z1) / 2, ang);
  }

  // Miếu thờ nhỏ màu đỏ giữa sân đất ấm (nhìn rõ từ top-sau-a)
  {
    const mx = 21.5, mz = -18.5;
    b.box(mx - 0.6, mx + 0.6, Y, Y + 0.38, mz - 0.6, mz + 0.6, COL.stone);
    b.cyl(mx, Y + 0.38, mz, 0.16, 0.9, COL.red, 6);
    b.box(mx - 0.48, mx + 0.48, Y + 1.28, Y + 1.92, mz - 0.42, mz + 0.42, COL.red);
    b.gable(mx - 0.65, mx + 0.65, mz - 0.58, mz + 0.58, Y + 1.92, 0.45, COL.roof);
    b.cyl(mx, Y + 1.35, mz + 0.25, 0.08, 0.16, COL.yellow, 6);
  }

  // Giếng cổ nhỏ bên cạnh gốc đa (gần [13.5, -34.5], rõ ở top-sau-a)
  {
    const wx = 13.5, wz = -34.5;
    b.cyl(wx, Y, wz, 1.05, 0.65, COL.stone, 10);
    bNoSh.cyl(wx, Y + 0.62, wz, 0.82, 0.04, '#2c6455', 10);
  }

  // Đèn lồng treo cọc dọc đường từ cổng làng vào sân đình
  for (const [lx, lz] of [[96, -18.5], [76, -17.5], [56, -17.5], [16, -9.5], [7, -1.5]]) {
    b.cyl(lx, Y, lz, 0.055, 2.4, COL.woodD, 5);
    b.box(lx - 0.05, lx + 0.52, Y + 2.25, Y + 2.35, lz - 0.05, lz + 0.05, COL.woodD);
    lantern(bNoSh, glow, lx + 0.46, Y + 2.05, lz, 0.65);
  }

  // Quán trà nhỏ dưới tán cây [19, -14]
  {
    const tx = 18.5, tz = -14.2;
    b.box(tx - 0.65, tx + 0.65, Y, Y + 0.52, tz - 0.42, tz + 0.42, COL.wood);
    bNoSh.cyl(tx - 0.18, Y + 0.52, tz, 0.13, 0.22, '#8a5a3a', 6);
    bNoSh.cyl(tx + 0.22, Y + 0.52, tz + 0.08, 0.07, 0.11, COL.cream, 5);
    crate(b, tx - 1.0, Y, tz + 0.2, 0.3, 0.7);
    barrel(b, tx + 0.95, Y, tz - 0.1, 0.65);
  }

  // Bến nước lát gỗ bậc thềm bên bờ bắc ao sen [34, 22.8]
  {
    const dx = 34, dz = 22.8;
    gp.box(dx - 1.5, dx + 1.5, Y + 0.005, Y + 0.04, dz - 1.1, dz + 0.9, COL.wood);
    for (let s = 0; s < 3; s++) {
      bNoSh.box(dx - 1.3, dx + 1.3, Y - s * 0.22 - 0.18, Y - s * 0.22, dz + 0.9 + s * 0.7, dz + 1.6 + s * 0.7, COL.woodD);
    }
  }

  // Đá mốc nhỏ ven lối đi chính
  for (const [mx, mz] of [[4.5, 4.5], [11.5, -1.5], [19.5, -9.5], [45, -18.5], [64, -18.5], [84, -19.5]]) {
    bNoSh.cyl(mx + (rnd() - 0.5) * 0.3, Y, mz + (rnd() - 0.5) * 0.3, 0.18, 0.28, COL.stoneD, 6, 0.12);
  }
}

/** Rải cây làng nhiều tầng tán (chừa trống tiền cảnh [u < 28, v > -12] để góc nhìn ground thoáng như concept) */
export function collectVillageFoliage(HUTS, EXTRA_HUTS, rnd) {
  const blocked = (u, v) => {
    if (u < 28 && v > -14) return true;                    // giữ tiền cảnh thoáng nhìn rõ đình, ruộng bậc thang & nhà tranh
    if (Math.hypot(u - 34, v - 34) < 13.5) return true;     // ao sen
    if (Math.hypot(u - 34, v + 26) < 16.5) return true;     // đình + sân đình
    if (Math.hypot(u - 19, v + 39) < 8.5) return true;      // cây đa lớn
    if (Math.hypot(u - 13, v + 21) < 5.5) return true;      // gốc đa phụ
    if (Math.hypot(u - 13, v - 8) < 4.5) return true;       // giếng
    if (Math.hypot(u - 62, v - 10) < 5) return true;        // trống đồng
    if (Math.hypot(u - 48, v - 23) < 9.5) return true;      // vườn rau
    if (v > -25 && v < -17 && u > 24 && u < 120) return true;
    for (const [hu, hv] of [...HUTS, ...EXTRA_HUTS]) {
      if (Math.abs(u - hu) < 7.5 && Math.abs(v - hv) < 7.5) return true;
    }
    return false;
  };

  const trees = [], bushes = [], grassFlowers = [];
  for (let i = 0; trees.length < 18 && i < 360; i++) {
    const u = -8 + rnd() * 112, v = -56 + rnd() * 136;
    if (Math.hypot(u, v) > 122 || blocked(u, v)) continue;
    trees.push([u, 1.6, v, 0.9 + rnd() * 0.38, rnd() * 6.28]);
  }
  for (let i = 0; bushes.length < 28 && i < 420; i++) {
    const u = -6 + rnd() * 108, v = -50 + rnd() * 124;
    if (Math.hypot(u, v) > 120 || blocked(u, v)) continue;
    bushes.push([u, 1.6, v, 0.7 + rnd() * 0.5, rnd() * 6.28]);
  }
  // Cỏ + hoa dại mảnh rải tự nhiên dọc bờ đường và bãi cỏ (120 cụm nhẹ, ~2.800 tris tổng)
  for (let i = 0; i < 120; i++) {
    const u = -4 + rnd() * 96, v = -42 + rnd() * 104;
    if (Math.hypot(u - 34, v - 34) < 12.5 || (Math.abs(u - 34) < 9 && v > -30 && v < -16)) continue;
    grassFlowers.push([u, 1.6, v, 0.85 + rnd() * 0.65, rnd() * 6.28]);
  }
  return { trees, bushes, grassFlowers };
}
