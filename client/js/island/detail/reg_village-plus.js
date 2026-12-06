// detail/reg_village-plus.js — Lớp bổ sung mật độ & chỉnh hình cho Làng Cổ Việt Nam (reg_village).
// Tách tấm phẳng mặt đất (lối đi, thảm cỏ, sân gạch mở rộng, ruộng lúa ngoài rìa) vào 1 mesh 'detail-grass' có polygonOffset
// để không z-fighting, không chặn va chạm (collide.js bỏ qua mesh tên chứa 'grass'), và không bị split.js băm nhỏ.
import { THREE, Batch, COL, rng, matV, addStatic, addGlow, addInstanced, crate, barrel, lantern } from './common.js';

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

/** Khóm hoa dại + cỏ thấp mọc sát đất (thay thế kiểu kẹo mút cao rời rạc) */
export function flowerTuftGeo() {
  const b = new Batch();
  const pts = [
    [0, 0, COL.pink], [0.28, 0.14, COL.yellow], [-0.24, 0.22, COL.redF],
    [0.14, -0.26, COL.snow], [-0.32, -0.14, COL.yellow],
  ];
  for (const [x, z, col] of pts) {
    b.cone(x, 0, z, 0.14, 0.24, COL.greenD, 4);
    b.add(new THREE.SphereGeometry(0.08, 4, 3), col, x, 0.24, z);
  }
  b.add(new THREE.SphereGeometry(0.26, 5, 3, 0, 6.29, 0, 1.3), COL.grass, 0, 0, 0, 0, 0, 0, 1.2, 0.35, 1.1);
  return b.build();
}

/** Thảm cỏ hình đĩa/elip mềm mại (thay thế ô vuông góc cạnh) */
export function grassQuad(gp, u, v, w, d, y, col, ry = 0) {
  gp.add(new THREE.CylinderGeometry(0.5, 0.5, 0.024, 14), col, u, y + 0.014, v, ry, 0, 0, w, 1, d);
}

/** Vẽ dải đường đất nện liền mạch + đá bước chân dọc theo polyline */
export function buildVillagePaths(gp, b, pts, width, rnd, Y, { stones = true } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.2) continue;
    const ang = Math.atan2(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(len / 2.6));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
      const w = width * (0.92 + rnd() * 0.16);
      gp.add(new THREE.BoxGeometry(w, 0.025, len / steps + 0.55), s % 2 ? '#cdb894' : '#c9a27a', cx, Y + 0.016, cz, ang);
      if (stones && s % 2 === 0) {
        const sx = cx + (rnd() - 0.5) * 0.55, sz = cz + (rnd() - 0.5) * 0.55;
        gp.add(new THREE.CylinderGeometry(0.32 + rnd() * 0.22, 0.38 + rnd() * 0.22, 0.03, 6), COL.stoneD, sx, Y + 0.026, sz);
      }
    }
  }
}

/** Ruộng lúa phẳng ngoài rìa làng (trong gp → không chặn đường, không z-fight) */
export function buildOuterFields(gp, Y) {
  // Đặt ngoài vùng trung tâm làng (u: -10..65, v: -45..45) để không đè bãi cỏ giữa làng và không cắt đường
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
    gp.box(fu - w / 2 - 0.45, fu + w / 2 + 0.45, Y + 0.005, Y + 0.032, fv - d / 2 - 0.45, fv + d / 2 + 0.45, '#8a6a3e');
    gp.box(fu - w / 2, fu + w / 2, Y + 0.02, Y + 0.042, fv - d / 2, fv + d / 2, FC[ty][0]);
    for (let k = 0; k < Math.floor(d / 1.8); k++) {
      gp.box(fu - w / 2 + 0.3, fu + w / 2 - 0.3, Y + 0.038, Y + 0.052, fv - d / 2 + 0.7 + k * 1.8, fv - d / 2 + 1.0 + k * 1.8, FC[ty][1]);
    }
  }
}

/** Điểm nhấn Làng Cổ: đèn lồng dọc đường, miếu thờ nhỏ góc sân, sạp trà dưới gốc đa, bến nước ao sen */
export function buildVillageAccents(b, gp, glow, Y, rnd) {
  // Đèn lồng treo cọc dọc lối chính từ cổng làng vào sân đình (tránh giữa lối đi)
  const lampPts = [
    [96, -18.5], [76, -17.5], [56, -17.5],
    [22, -12.5], [10, -2.5], [2, 6.5],
  ];
  for (const [lx, lz] of lampPts) {
    b.cyl(lx, Y, lz, 0.06, 2.5, COL.woodD, 5);
    b.box(lx - 0.05, lx + 0.55, Y + 2.35, Y + 2.45, lz - 0.05, lz + 0.05, COL.woodD);
    lantern(b, glow, lx + 0.48, Y + 2.15, lz, 0.68);
  }
  // Bàn thờ thiên / miếu nhỏ góc sân đình (bên trái sân, không chặn lối)
  {
    const mx = 23.5, mz = -22.5;
    b.box(mx - 0.55, mx + 0.55, Y, Y + 0.4, mz - 0.55, mz + 0.55, COL.stone);
    b.cyl(mx, Y + 0.4, mz, 0.16, 0.9, COL.red, 6);
    b.box(mx - 0.45, mx + 0.45, Y + 1.3, Y + 1.9, mz - 0.4, mz + 0.4, COL.red);
    b.gable(mx - 0.6, mx + 0.6, mz - 0.55, mz + 0.55, Y + 1.9, 0.42, COL.roof);
    b.cyl(mx, Y + 1.35, mz + 0.25, 0.07, 0.15, COL.yellow, 6);
  }
  // Quán trà nhỏ dưới gốc đa [13, -21] (đặt về phía [17, -16], không chắn đường tới đình)
  {
    const tx = 17.5, tz = -15.8;
    b.box(tx - 0.7, tx + 0.7, Y, Y + 0.55, tz - 0.45, tz + 0.45, COL.wood);
    b.cyl(tx - 0.2, Y + 0.55, tz, 0.14, 0.24, '#8a5a3a', 6);
    b.cyl(tx + 0.25, Y + 0.55, tz + 0.1, 0.07, 0.12, COL.cream, 5);
    crate(b, tx - 1.1, Y, tz + 0.2, 0.3, 0.75);
    barrel(b, tx + 1.0, Y, tz - 0.1, 0.7);
  }
  // Bến nước lát gỗ bậc thềm bên bờ bắc ao sen [34, 22] (cao độ vừa phải, không chặn lối)
  {
    const dx = 34, dz = 22.8;
    gp.box(dx - 1.5, dx + 1.5, Y + 0.005, Y + 0.04, dz - 1.1, dz + 0.9, COL.wood);
    for (let s = 0; s < 3; s++) {
      b.box(dx - 1.3, dx + 1.3, Y - s * 0.22 - 0.18, Y - s * 0.22, dz + 0.9 + s * 0.7, dz + 1.6 + s * 0.7, COL.woodD);
    }
  }
  // Đá mốc thấp ven lối đi chính (nhỏ ≤ 0,32 m)
  const markers = [
    [6.5, 4.2], [11.5, -0.5], [16.5, -5.2], [25.5, -13.8],
    [45, -18.5], [64, -18.5], [84, -19.5], [104, -21.5],
  ];
  for (const [mx, mz] of markers) {
    b.cyl(mx + (rnd() - 0.5) * 0.3, Y, mz + (rnd() - 0.5) * 0.3, 0.18, 0.3, COL.stoneD, 6, 0.13);
  }
}

/** Rải thêm cây cối / bụi / cỏ / hoa dày quanh làng (tránh đường, ao, đình, nhà) */
export function collectExtraFoliage(HUTS, EXTRA_HUTS, rnd) {
  const isBlockedSpot = (u, v) => {
    if (Math.hypot(u - 34, v - 34) < 13.5) return true;   // ao sen
    if (Math.hypot(u - 34, v + 27) < 16) return true;     // đình + sân đình
    if (Math.hypot(u - 13, v + 21) < 6) return true;      // cây đa
    if (Math.hypot(u - 13, v - 8) < 4.5) return true;     // giếng
    if (Math.hypot(u - 62, v - 10) < 5) return true;      // trống đồng
    if (Math.hypot(u - 48, v - 23) < 9.5) return true;    // vườn rau
    if (Math.hypot(u - 20, v + 9) < 5.5) return true;     // tam quan
    // tránh đường chính (cổng -> đình, đình -> giếng -> xóm nhà)
    if (v > -25 && v < -17 && u > 24 && u < 120) return true;
    if (u > -10 && u < 36 && Math.abs((v - 8) - (-0.75 * (u + 6))) < 3.5) return true;
    for (const [hu, hv] of [...HUTS, ...EXTRA_HUTS]) {
      if (Math.abs(u - hu) < 7.5 && Math.abs(v - hv) < 7.5) return true;
    }
    return false;
  };

  const extraTrees = [];
  for (let i = 0; extraTrees.length < 22 && i < 400; i++) {
    const u = -12 + rnd() * 116, v = -56 + rnd() * 136;
    if (Math.hypot(u, v) > 122 || isBlockedSpot(u, v)) continue;
    extraTrees.push([u, 1.6, v, 1.05 + rnd() * 0.45, rnd() * 6.28]);
  }

  const extraBushes = [];
  for (let i = 0; extraBushes.length < 28 && i < 500; i++) {
    const u = -10 + rnd() * 112, v = -50 + rnd() * 128;
    if (Math.hypot(u, v) > 120 || isBlockedSpot(u, v)) continue;
    extraBushes.push([u, 1.6, v, 0.75 + rnd() * 0.65, rnd() * 6.28]);
  }

  const extraSpecks = [];
  for (let i = 0; i < 160; i++) {
    const u = -8 + rnd() * 104, v = -48 + rnd() * 120;
    if (Math.hypot(u - 34, v - 34) < 12.5) continue;
    extraSpecks.push([u, 1.6, v, 0.85 + rnd() * 0.65, rnd() * 6.28]);
  }

  const extraTufts = [];
  for (let i = 0; i < 140; i++) {
    const u = -10 + rnd() * 108, v = -50 + rnd() * 126;
    if (Math.hypot(u - 34, v - 34) < 12.5) continue;
    extraTufts.push([u, 1.6, v, 1.0 + rnd() * 0.8, rnd() * 6.28]);
  }

  return { extraTrees, extraBushes, extraSpecks, extraTufts };
}
