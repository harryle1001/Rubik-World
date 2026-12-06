// detail/d-plus.js — Mở rộng lớp chi tiết khu D (vòng 2): áo mặt tiền 8 nhà phố, cọc lốp chồng màu Rubik,
// cờ caro đường đua, nền lát 2 tông + đá bước dạo + đá cuội, bồn hoa, mảng cỏ lọc, cây tán nhiều khối theo concept.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Acc, PHI, PAL, bench } from './kit.js';
import { matV } from '../standard.js';

// Cây 5 loại (không dùng kẹo mút đỏ/cam): 0 xanh tươi · 1 thông nhiều tầng · 2 xanh ô-liu nắng · 3 hoa hồng (chỉ 2-3 cây điểm góc) · 4 bụi thấp
const TREE = [
  ['leaf', 'grass', 'leafD', 0],
  ['forest', 'leafD', 'leaf', 1],
  ['meadow', 'grass', 'leaf', 0],
  ['flowerPink', 'leaf', 'grass', 0],
  ['grass', 'leaf', 'leafD', 2],
];
const _lowSph = new THREE.SphereGeometry(1, 5, 3);
const _treeGeo = new Map();
function addLowSph(A, x, y, z, r, col, sy = 1) {
  const g = _lowSph.clone();
  g.scale(r, r * sy, r);
  g.translate(x, y - r * sy, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = PAL[col].color;
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  A.s.push(g);
}
function treeGeo(t) {
  if (_treeGeo.has(t)) return _treeGeo.get(t);
  const [c1, c2, c3, kind] = TREE[t], A = new Acc();
  if (kind === 2) {
    addLowSph(A, 0, 0.50, 0, 0.72, c1, 0.8);
    addLowSph(A, 0.52, 0.38, 0.22, 0.52, c2, 0.8);
    addLowSph(A, -0.42, 0.34, -0.26, 0.44, c3, 0.8);
  } else {
    A.cyl(0, 0, 0, 0.20, 2.3, 'woodD', 5);
    A.cyl(0.22, 1.5, 0.08, 0.08, 0.9, 'woodD', 5, false, -0.55, 0.3);
    if (kind === 0) {
      addLowSph(A, 0, 3.6, 0, 1.38, c1);
      addLowSph(A, 0.75, 3.3, 0.45, 0.95, c2);
      addLowSph(A, -0.68, 3.4, -0.35, 0.88, c3);
      addLowSph(A, 0.18, 4.45, -0.15, 0.85, c2);
    } else {
      A.cone(0, 2.1, 0, 1.48, 1.9, c1, 5);
      A.cone(0.08, 3.35, -0.05, 1.15, 1.7, c2, 5);
      A.cone(-0.04, 4.5, 0.06, 0.78, 1.5, c3, 5);
    }
  }
  const g = A.merge(A.s);
  _treeGeo.set(t, g);
  return g;
}

/** Tạo các InstancedMesh cây/bụi, gắn userData.itemR = 3 và collider thân cây. */
export function treeLayerPlus(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) (by[it[5]] = by[it[5]] || []).push(it);
  for (const t in by) {
    const L = by[t], im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const sc = new THREE.Vector3(), p = new THREE.Vector3(), isBush = TREE[t][3] === 2;
    L.forEach(([x, y, z, s, ry], i) => {
      e.set(0, ry, 0); q.setFromEuler(e);
      im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      if (!isBush && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.4 * s });
    });
    im.instanceMatrix.needsUpdate = true;
    im.name = name + (isBush ? '-grass-bush-' : '-trees-') + t;
    im.castShadow = false;
    im.receiveShadow = false;
    im.userData.itemR = 3;
    im.computeBoundingSphere();
    out.push(im);
  }
  return out;
}

const FLOWERS = ['flowerRed', 'flowerYellow', 'flowerPink', 'flowerWhite', 'rubikB', 'rubikO'];
const TIRE_COLS = ['rubikR', 'rubikY', 'rubikB', 'rubikG', 'iron'];

/** Cọc lốp xe chồng màu Rubik (3-4 lốp chồng, viền trắng xen kẽ màu Rubik). */
export function rubikTires(A, x, y, z, n = 3, k = 0) {
  A.n.tires = (A.n.tires || 0) + 1;
  for (let i = 0; i < n; i++) {
    const col = TIRE_COLS[(k + i) % TIRE_COLS.length];
    A.cyl(x, y + i * 0.30, z, 0.32, 0.29, col, 8);
    A.cyl(x, y + 0.11 + i * 0.30, z, 0.326, 0.06, i % 2 ? 'flowerWhite' : 'iron', 8);
  }
  A.solid(x, z, 0.66, 0.66, 0, y + 0.30 * n);
}

/** Cờ caro đua xe (cột sắt + lá cờ ô vuông đen trắng 3×2). */
function checkeredFlag(A, x, y, z, ry = 0) {
  A.n.flag = (A.n.flag || 0) + 1;
  A.cyl(x, y, z, 0.045, 3.2, 'iron', 6);
  A.cyl(x, y + 3.2, z, 0.08, 0.12, 'brass', 6);
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let ix = 0; ix < 3; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      const u = 0.20 + ix * 0.24, fy = y + 2.55 + iy * 0.24;
      A.box(x + u * c, fy, z - u * s, 0.24, 0.24, 0.05, (ix + iy) % 2 ? 'rubikW' : 'iron', ry);
    }
  }
  A.solid(x, z, 0.2, 0.2, 0, y + 3.2);
}

/** Tạo InstancedMesh hoa nhỏ (không viền, không bóng, userData.itemR = 0.4 → tự ẩn ở xa trên điện thoại). */
function flowerInstMesh(list, name) {
  if (!list.length) return null;
  const g1 = new THREE.BoxGeometry(0.28, 0.09, 0.28);
  g1.translate(0, 0.045, 0);
  const g2 = new THREE.BoxGeometry(0.20, 0.09, 0.20);
  g2.translate(0, 0.135, 0);
  const n1 = g1.attributes.position.count, n2 = g2.attributes.position.count;
  const a1 = new Float32Array(n1 * 3), a2 = new Float32Array(n2 * 3);
  const cLeaf = PAL.leaf.color;
  for (let i = 0; i < n1; i++) { a1[i * 3] = cLeaf.r; a1[i * 3 + 1] = cLeaf.g; a1[i * 3 + 2] = cLeaf.b; }
  a2.fill(1);
  g1.setAttribute('color', new THREE.BufferAttribute(a1, 3));
  g2.setAttribute('color', new THREE.BufferAttribute(a2, 3));
  const geo = mergeGeometries([g1, g2], false);
  g1.dispose(); g2.dispose();
  const im = new THREE.InstancedMesh(geo, matV(), list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const white = new THREE.Color(1, 1, 1);
  list.forEach(([x, y, z, s, ry, col], i) => {
    e.set(0, ry, 0); q.setFromEuler(e);
    im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
    im.setColorAt(i, PAL[col] ? PAL[col].color : white);
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.name = name + '-grass-flowers';
  im.castShadow = false;
  im.receiveShadow = false;
  im.userData.itemR = 0.4;
  im.computeBoundingSphere();
  return im;
}

/** Áo mặt tiền cho 8 nhà pstreet: trụ góc gỗ/đá, khung gỗ tầng 2, cửa sổ chia ô + cửa chớp + bậu hoa, gân mái ngói, mái hiên sọc. */
function coatHouse(A, cx, fz, w, dd, h, i, Y) {
  const isTall = h > 4.0, isBlueRoof = i === 1 || i === 7, isFront = i >= 4, zBack = fz - dd;
  const hw = w / 2, xL = cx - hw, xR = cx + hw;
  // 1) Trụ góc: nhà 2 tầng dùng cột gỗ; nhà mái vòm dùng khối đá/gạch góc (chỉ mặt trước & góc lộ rõ)
  if (isTall) {
    for (const px of [xL - 0.02, xR + 0.02]) A.box(px, Y, fz + 0.02, 0.28, h, 0.28, 'woodD');
    A.box(cx, Y + 2.55, fz + 0.04, w + 0.14, 0.18, 0.14, 'woodD');
    A.box(cx, Y + h - 0.18, fz + 0.04, w + 0.16, 0.18, 0.14, 'woodD');
    for (const sx of [-1, 1]) {
      A.box(cx + sx * hw, Y + 2.55, fz - dd / 2, 0.14, 0.18, dd + 0.12, 'woodD');
      A.box(cx + sx * 1.15, Y + 2.65, fz + 0.04, 0.15, h - 2.75, 0.12, 'wood');
    }
    const rCol = isBlueRoof ? 'rubikB' : 'roofD';
    const ridgeCol = isBlueRoof ? 'stoneCreamL' : 'roofD';
    const rArch = dd / 2 + 0.36;
    for (let k = -2; k <= 2; k += 2) {
      const rx = cx + k * (w * 0.20);
      for (let s = -2; s <= 2; s += 2) {
        const a = s * 0.42;
        A.box(rx, Y + h + 0.08 + Math.cos(a) * 1.98, fz - dd / 2 + Math.sin(a) * rArch, 0.10, 0.08, 1.15, rCol, 0, false, a);
      }
    }
    A.box(cx, Y + h + 2.04, fz - dd / 2, w + 0.72, 0.14, 0.20, ridgeCol);
    for (const sx of [-1, 1]) {
      A.cyl(cx + sx * (hw + 0.34), Y + h + 0.72, fz - dd / 2, 0.42, 0.10, 'stoneCreamL', 6, false, Math.PI / 2);
      A.cyl(cx + sx * (hw + 0.36), Y + h + 0.72, fz - dd / 2, 0.28, 0.12, 'glass', 6, false, Math.PI / 2);
    }
    A.box(cx, Y + 3.4, fz + 0.07, 1.12, 0.08, 0.12, 'woodD');
    A.box(cx, Y + 3.4, fz + 0.08, 0.06, 0.92, 0.10, 'woodD');
    A.box(cx, Y + 3.16, fz + 0.16, 0.95, 0.20, 0.22, 'wood');
    A.box(cx, Y + 3.36, fz + 0.16, 0.85, 0.10, 0.16, 'leaf');
  } else {
    for (const px of [xL - 0.03, xR + 0.03]) {
      for (let q = 0; q < 4; q++) A.box(px, Y + 0.35 + q * 0.72, fz + 0.03, 0.34, 0.34, 0.34, q % 2 ? 'roofL' : 'stoneCreamD');
    }
    A.box(cx, Y + h - 0.12, fz - dd / 2, w + 0.44, 0.22, dd + 0.44, 'stoneCreamL');
    const domeCol = i === 4 ? 'shutterD' : 'roofD';
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + 0.4;
      const dx = Math.cos(ang), dz = Math.sin(ang);
      for (let s = 1; s <= 2; s++) {
        const u = s / 2.6;
        const px = cx + dx * (w * 0.38 * u), pz = fz - dd / 2 + dz * (dd * 0.38 * u);
        const py = Y + h + 0.1 + Math.sqrt(Math.max(0.05, 1 - u * u)) * 2.0;
        A.box(px, py, pz, 0.16, 0.12, 0.95, domeCol, -ang + Math.PI / 2, false, 0.45 * u);
      }
    }
    A.cyl(cx, Y + h + 2.02, fz - dd / 2, 0.32, 0.24, domeCol, 6);
  }

  // 2) Hai cửa sổ tầng trệt: nan gỗ + cửa chớp + bậu hoa
  const shCol = isTall ? 'wood' : 'shutter';
  for (const sx of [-1, 1]) {
    const wx = cx + sx * w * 0.30, wz = fz + 0.07;
    A.box(wx, Y + 1.4, wz, 0.06, 1.12, 0.10, 'stoneCreamL');
    A.box(wx, Y + 1.95, wz, 1.02, 0.06, 0.10, 'stoneCreamL');
    for (const ss of [-1, 1]) A.box(wx + ss * 0.64, Y + 1.4, wz, 0.26, 1.14, 0.07, shCol);
    A.box(wx, Y + 1.14, fz + 0.18, 0.98, 0.22, 0.24, 'wood');
    A.box(wx, Y + 1.36, fz + 0.18, 0.88, 0.10, 0.18, 'leaf');
    if (isFront) A.box(wx, Y + 1.44, fz + 0.18, 0.65, 0.10, 0.14, FLOWERS[(i + (sx > 0 ? 1 : 0)) % 4]);
  }

  // 3) Cửa sổ hông nhà (chỉ cho hàng mặt tiền để giữ tam giác gọn)
  if (isFront) {
    for (const sx of [-1, 1]) {
      const xSide = cx + sx * (hw + 0.04), zMid = fz - dd * 0.48;
      A.box(xSide, Y + 1.35, zMid, 0.10, 1.16, 1.04, 'stoneCreamL');
      A.box(xSide + sx * 0.03, Y + 1.44, zMid, 0.08, 0.96, 0.82, 'glass');
      A.box(xSide + sx * 0.12, Y + 1.15, zMid, 0.22, 0.20, 0.92, 'wood');
    }
  }

  // 4) Hàng nhà mặt tiền (i = 4..7): mái hiên sọc cửa tiệm, dây đèn ấm, bảng gỗ, đá bước dạo
  if (i >= 4) {
    // Đá bước dạo từ vỉa hè tới cửa
    for (let s = 0; s < 3; s++) A.pad(cx + (s % 2 ? 0.16 : -0.16), Y + 0.02, fz + 0.55 + s * 0.55, 0.72, 0.42, 'stoneWarmL', 0, true);
    // Dây đèn tròn dưới diềm mái (tổng cộng chỉ 1 mesh phát sáng trong Acc)
    for (let b = -3; b <= 3; b++) A.box(cx + b * (w * 0.12), Y + h - 0.14, fz + 0.14, 0.11, 0.11, 0.11, 'lampGlow', 0, true);
    if (i === 6) {
      // Cửa tiệm giữa (mái vòm đỏ): 2 mái hiên sọc đỏ-trắng trên 2 cửa sổ + bảng thực đơn gỗ + 2 ghế gỗ sát tường
      for (const sx of [-1, 1]) {
        const ax = cx + sx * w * 0.30;
        for (let s = 0; s < 5; s++) A.box(ax - 0.56 + s * 0.28, Y + 2.55, fz + 0.48, 0.27, 0.07, 0.95, s % 2 ? 'flowerWhite' : 'rubikR', 0, false, 0.30);
        bench(A, ax, Y, fz + 0.45, 0, 1.35);
      }
      A.box(cx + 0.95, Y, fz + 0.45, 0.52, 0.78, 0.36, 'woodD', -0.2);
      A.box(cx + 0.95, Y + 0.14, fz + 0.47, 0.42, 0.54, 0.38, 'plaster', -0.2);
      A.solid(cx + 0.95, fz + 0.45, 0.56, 0.42, -0.2, Y + 0.85);
    } else if (i === 5) {
      // Nhà 2 tầng đầu góc (mái cam): mái hiên cửa ngói nhỏ + hàng rào gỗ thấp cạnh vườn (chừa lối cửa)
      for (let s = 0; s < 5; s++) A.box(cx - 0.6 + s * 0.3, Y + 2.66, fz + 0.45, 0.28, 0.10, 0.95, s % 2 ? 'roof' : 'roofL', 0, false, 0.32);
      for (let k = 0; k < 4; k++) A.box(xL - 0.4 + k * 0.55, Y, fz + 1.15, 0.10, 0.55, 0.10, 'wood');
      A.box(xL + 0.42, Y + 0.38, fz + 1.15, 1.85, 0.08, 0.08, 'wood');
      A.solid(xL + 0.42, fz + 1.15, 1.90, 0.24, 0, Y + 0.65);
    } else if (i === 7) {
      // Nhà xanh dương cuối phố: ban công tầng 2 gọn + dây leo tường
      A.box(cx, Y + 2.75, fz + 0.38, 1.9, 0.12, 0.65, 'stoneCreamL');
      A.box(cx, Y + 3.45, fz + 0.68, 1.9, 0.07, 0.07, 'woodD');
      for (let k = -3; k <= 3; k++) A.box(cx + k * 0.28, Y + 2.85, fz + 0.68, 0.05, 0.60, 0.05, 'woodD');
    }
  }
}

/** Bồn hoa tròn thấp (cao tổng ≤ 0,24 m; hoa đưa vào InstancedMesh). */
export function flowerBedPlus(A, x, y, z, r, k = 0, flowersOut = null) {
  A.n.bed = (A.n.bed || 0) + 1;
  A.pad(x, y + 0.015, z, r * 2 + 0.65, r * 2 + 0.65, 'stoneCreamD', 0, true);
  A.pad(x, y + 0.035, z, r * 2, r * 2, 'grassD', 0, true);
  const n = Math.round(r * 5 + 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.82 * Math.sqrt((i + 0.5) / n);
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, col = FLOWERS[(i + k) % FLOWERS.length];
    if (flowersOut) flowersOut.push([fx, y + 0.04, fz, 1.05, a, col]);
    else A.box(fx, y + 0.08, fz, 0.28, 0.14, 0.28, col, a);
  }
}

/** Luống hoa dài theo hướng ry (cao ≤ 0,24 m; hoa đưa vào InstancedMesh). */
export function flowerStrip(A, x, y, z, w, d, ry = 0, k = 0, flowersOut = null) {
  A.n.strip = (A.n.strip || 0) + 1;
  A.pad(x, y + 0.015, z, w + 0.36, d + 0.36, 'stoneCreamD', ry);
  A.pad(x, y + 0.035, z, w, d, 'grassD', ry);
  const c = Math.cos(ry), s = Math.sin(ry);
  const nx = Math.max(3, Math.round(w / 0.72)), nz = Math.max(1, Math.round(d / 0.58));
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const u = -w * 0.42 + (w * 0.84) * (nx > 1 ? ix / (nx - 1) : 0.5);
      const v = nz > 1 ? -d * 0.32 + (d * 0.64) * (iz / (nz - 1)) : 0;
      const px = x + u * c + v * s, pz = z - u * s + v * c, col = FLOWERS[(ix * 3 + iz + k) % FLOWERS.length];
      if (flowersOut) flowersOut.push([px, y + 0.04, pz, 0.95, ry + ix * 0.3, col]);
      else A.box(px, y + 0.08, pz, 0.24, 0.14, 0.24, col, ry + ix * 0.3);
    }
  }
}

/** Cụm hoa dại + đá nhỏ ven đường. */
function wildFlowers(A, x, y, z, r, k = 0, flowersOut = null) {
  A.pad(x, y + 0.01, z, r * 2, r * 1.6, 'grassD', k * 0.7, true);
  const n = Math.round(r * 3.5 + 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.75 * Math.sqrt((i + 0.4) / n), col = FLOWERS[(i + k) % FLOWERS.length];
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
    if (flowersOut) flowersOut.push([fx, y + 0.02, fz, 0.9, a, col]);
    else A.box(fx, y + 0.06, fz, 0.24, 0.13, 0.24, col, a);
  }
  if (k % 3 === 0) A.box(x + r * 0.45, y + 0.02, z - r * 0.3, 0.36, 0.24, 0.32, 'rock', k);
}

function freeExt(P, x, z, r = 0.5) {
  for (const b of P.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
  for (const c of P.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
  for (const q of P.placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
  return true;
}

function grassPatchesGuarded(A, P, R, reg, n, H, rMin, rMax, ok, cols = ['grass', 'meadow', 'grass']) {
  let c = 0;
  for (let t = 0; t < n * 16 && c < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]);
    const r = rMin + R() * (rMax - rMin);
    if (!ok(x, z, r) || !freeExt(P, x, z, r * 0.45)) continue;
    let y = H(x, z), yMin = y;
    for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
      const hy = H(x + dx * 0.8, z + dz * 0.8);
      if (hy > y) y = hy;
      if (hy < yMin) yMin = hy;
    }
    if (y - yMin > 0.45) continue;
    A.pad(x, y + 0.02 + (c % 3) * 0.01, z, r * 2, r * 2 * (0.7 + R() * 0.3), cols[c % cols.length], R() * 3, true);
    c++;
  }
  A.n.grass = (A.n.grass || 0) + c;
  return c;
}

function placeTreesD(P, R, H, track, extraTufts) {
  const { TCX, TCZ, HA, HB, rr } = track;
  const sdTrack = (x, z) => {
    const qx = Math.abs(x - TCX) - (HA - rr), qz = Math.abs(z - TCZ) - (HB - rr);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
  };
  const isRoad = (x, z) => (z > -7.8 && z < -1.2 && x > 154 && x < 296) || (z > -4.2 && z < 4.2 && x < 166);
  const isSports = (x, z) => x > 162 && x < 221.5 && z > -30.5 && z < 29.5;
  const isHouses = (x, z) => x > 205 && x < 286 && z > -28 && z < -7.5;
  const flatSlope = (x, z) => Math.abs(H(x + 1.2, z) - H(x - 1.2, z)) < 0.9 && Math.abs(H(x, z + 1.2) - H(x, z - 1.2)) < 0.9;
  const okTree = (x, z) => {
    const sd = sdTrack(x, z);
    if (sd > -6.3 && sd < 2.4) return false;
    if (isRoad(x, z) || isSports(x, z) || isHouses(x, z)) return false;
    return flatSlope(x, z);
  };
  const okBush = (x, z) => {
    const sd = sdTrack(x, z);
    if (sd > -6.0 && sd < 1.8) return false;
    if (isRoad(x, z) || isSports(x, z)) return false;
    if (Math.hypot(x - 223, z) < 4.5) return false;
    return flatSlope(x, z);
  };

  const placedTrees = [];
  const freeTree = (x, z, r) => {
    if (x >= 159 && x <= 287 && z >= -32 && z <= 35) {
      if (!P.free(x, z, r)) return false;
    } else {
      for (const b of P.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
      for (const c of P.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
      for (const q of P.placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
    }
    for (const pt of placedTrees) if (Math.hypot(x - pt[0], z - pt[1]) < pt[2] + r) return false;
    return true;
  };
  const addTree = (x, z, r, ty, s) => {
    placedTrees.push([x, z, r]);
    P.reserve(x, z, r * 0.7);
    const y = H(x, z) - 0.04;
    extraTufts.push([x + (R() - 0.5) * 0.9, y + 0.02, z + (R() - 0.5) * 0.9, 0.9 + R() * 0.5, R() * 6.28]);
    return [x, y, z, s, R() * 6.28, ty];
  };

  const list = [];
  // Tỷ lệ tán theo concept: ~75% xanh (0, 1), ~22% xanh ô-liu nắng (2), ~3% hoa hồng điểm góc
  const TREE_TYPES = [0, 0, 0, 0, 0, 1, 1, 1, 2, 2];
  const rings = [
    [152, -42, 296, -27, 36],
    [285, -28, 300, 39, 30],
    [152, 30.5, 296, 42, 32],
    [146, -28, 162, 30, 20],
  ];
  for (const [rx0, rz0, rx1, rz1, target] of rings) {
    let cnt = 0;
    for (let t = 0; t < 450 && cnt < target; t++) {
      const cx = rx0 + R() * (rx1 - rx0), cz = rz0 + R() * (rz1 - rz0);
      if (!okTree(cx, cz) || !freeTree(cx, cz, 1.5)) continue;
      const ty = TREE_TYPES[Math.floor(R() * TREE_TYPES.length)];
      list.push(addTree(cx, cz, 1.45, ty, 0.92 + R() * 0.42));
      cnt++;
      if (cnt < target && R() < 0.5) {
        const a = R() * 6.28, d = 2.4 + R() * 0.9;
        const bx = cx + Math.cos(a) * d, bz = cz + Math.sin(a) * d;
        if (bx >= rx0 && bx <= rx1 && bz >= rz0 && bz <= rz1 && okTree(bx, bz) && freeTree(bx, bz, 1.35)) {
          const ty2 = TREE_TYPES[Math.floor(R() * TREE_TYPES.length)];
          list.push(addTree(bx, bz, 1.35, ty2, 0.78 + R() * 0.4));
          cnt++;
        }
      }
    }
  }
  // 2-3 cây hoa hồng điểm nhẹ ở rìa ngoài góc như concept D/top-sau-a.png
  for (const [ax, az] of [[218, 35.5], [289, -24], [156, 33]]) {
    if (okTree(ax, az) && freeTree(ax, az, 1.4)) list.push(addTree(ax, az, 1.4, 3, 0.95));
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (const [dx, dz] of [[2.8, 2.8], [6.5, 1.5]]) {
      const x = TCX + sx * (HA - rr + dx), z = TCZ + sz * (HB - rr + dz);
      if (okTree(x, z) && freeTree(x, z, 1.35)) {
        list.push(addTree(x, z, 1.35, TREE_TYPES[Math.floor(R() * TREE_TYPES.length)], 0.88 + R() * 0.32));
      }
    }
  }
  for (const [ix, iz] of [[TCX - 8, TCZ + 8.5], [TCX + 22, TCZ + 5.5], [TCX + 21, TCZ - 5.5]]) {
    if (okTree(ix, iz) && freeTree(ix, iz, 1.3)) {
      list.push(addTree(ix, iz, 1.3, R() < 0.5 ? 0 : 2, 0.80 + R() * 0.25));
    }
  }

  let nb = 0;
  for (let t = 0; t < 700 && nb < 58; t++) {
    const x = 148 + R() * 150, z = -40 + R() * 80;
    if (!okBush(x, z) || !freeTree(x, z, 0.85)) continue;
    placedTrees.push([x, z, 0.85]);
    list.push([x, H(x, z) - 0.03, z, 0.8 + R() * 0.65, R() * 6.28, 4]);
    nb++;
  }
  return list;
}

/** Nâng cấp mật độ khu D (vòng 2): áo mặt tiền 8 nhà phố, cọc lốp chồng màu, cờ caro, lát đường 2 tông, cây tự nhiên. */
export function enhanceD(ctx, A, P, R, Y, H, track, nfStart = 0) {
  const { TCX, TCZ, HA, HB, rr, off } = track;
  const sdTrack = (x, z) => {
    const qx = Math.abs(x - TCX) - (HA - rr), qz = Math.abs(z - TCZ) - (HB - rr);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
  };
  const extraTufts = [], flowersOut = [];

  // 0) Áo mặt tiền 8 nhà pstreet (không đổi khối gốc)
  const XS = [210.875, 221.625, 232.375, 243.125];
  for (let i = 0; i < 8; i++) {
    const cx = XS[i % 4], fz = i < 4 ? -21.0 : -9.25;
    const w = 6.2 + (i % 3) * 0.6, dd = w / PHI, h = 3.4 + (i % 2) * 1.3;
    coatHouse(A, cx, fz, w, dd, h, i, Y);
  }

  // 0b) Mặt đường phố lát đá 2 tông + bó vỉa gạch (dải z = -7.3..-3.1)
  for (let x = 201; x <= 284; x += 2.4) {
    A.pad(x, Y + 0.025, -5.2, 1.8, 3.6, (Math.round(x) % 2) ? 'stoneWarmL' : 'stoneCreamD', 0);
    A.pad(x, Y + 0.03, -7.25, 1.9, 0.22, 'roofL');
    A.pad(x, Y + 0.03, -2.95, 1.9, 0.22, 'roofL');
  }

  // 1) Bồn hoa dài quanh mép ngoài đường đua
  let nf = nfStart;
  for (const x of [231, 241, 251, 261, 271]) {
    const z = TCZ - HB - 1.25;
    if (freeExt(P, x, z, 0.55)) { flowerStrip(A, x, Y, z, 4.2, 0.85, 0, nf++, flowersOut); P.reserve(x, z, 0.9); }
  }
  for (const x of [235, 258, 270]) {
    const z = TCZ + HB + 1.75;
    if (freeExt(P, x, z, 0.85)) { flowerStrip(A, x, Y, z, 4.4, 1.0, 0, nf++, flowersOut); P.reserve(x, z, 1.0); }
  }
  for (const z of [TCZ - 3.5, TCZ + 3.5]) {
    const xe = TCX + HA + 1.9;
    if (freeExt(P, xe, z, 0.85)) { flowerStrip(A, xe, Y, z, 4.2, 1.1, Math.PI / 2, nf++, flowersOut); P.reserve(xe, z, 1.1); }
    const xw = TCX - HA - 1.9;
    if (freeExt(P, xw, z, 0.85)) { flowerStrip(A, xw, Y, z, 3.8, 1.0, Math.PI / 2, nf++, flowersOut); P.reserve(xw, z, 1.0); }
  }

  // 2) Bồn hoa tròn bên trong sân giữa + các góc ngoài + dải hoa trước đường phố
  const cornerSpots = [
    [231.0, 14.5], [231.0, 21.2], [275.8, 13.5], [275.8, 20.5],
    [243.5, 21.8], [257.5, 21.8], [267.5, 21.8], [239.0, 12.6],
    [287.5, 3.5], [287.5, 26.5], [283.5, 32.5], [226.5, 32.5],
  ];
  for (const [bx, bz] of cornerSpots) {
    if (freeExt(P, bx, bz, 1.45)) { flowerBedPlus(A, bx, Y, bz, 1.45, nf++, flowersOut); P.reserve(bx, bz, 1.6); }
  }

  // 3) Cụm hoa dại + đá cuội dọc lối đi & khúc cua đường đua
  for (let i = 0; i < 24; i++) {
    const [fx, fz] = off(2.0 + (i % 3) * 0.85, (i + 0.35) / 24);
    if (fx > 160 && fx < 287 && fz > -31 && fz < 31 && !(fz > -7.8 && fz < -2.3) && Math.hypot(fx - 223, fz) > 4.0 && freeExt(P, fx, fz, 0.6)) {
      wildFlowers(A, fx, Y, fz, 0.9 + (i % 2) * 0.35, nf++, flowersOut);
      extraTufts.push([fx + (R() - 0.5) * 1.2, Y, fz + (R() - 0.5) * 1.2, 0.9 + R() * 0.45, R() * 6.28]);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = TCX - 20 + R() * 40, z = TCZ - 7 + R() * 14;
    if (sdTrack(x, z) < -6.3 && P.free(x, z, 0.8)) {
      wildFlowers(A, x, Y, z, 1.0, nf++, flowersOut);
      extraTufts.push([x, Y, z, 1.0 + R() * 0.4, R() * 6.28]);
    }
  }

  // 4) Ghế băng gỗ dọc mép đường đua
  for (const [bx, bz, ry] of [
    [234, TCZ + HB + 2.2, Math.PI], [266, TCZ + HB + 2.2, Math.PI],
    [TCX + HA + 2.4, TCZ, -Math.PI / 2],
    [251, TCZ + 3.5, Math.PI],
  ]) {
    if (freeExt(P, bx, bz, 1.1)) { bench(A, bx, Y, bz, ry, 1.6); P.reserve(bx, bz, 1.1); }
  }

  // 5) Lốp xe chồng màu Rubik (khúc cua trong + rìa ngoài cua tây bắc nhìn thấy ngay từ camera mặt đất) + cờ caro
  let kt = 0;
  for (const [tx, tz] of [
    [TCX - HA + rr + 0.6, TCZ - HB + rr + 0.6],
    [TCX - HA + rr - 0.6, TCZ - HB + rr + 1.8],
    [TCX - HA + rr + 1.8, TCZ - HB + rr - 0.6],
    [TCX + HA - rr - 0.6, TCZ - HB + rr + 0.6],
    [TCX + HA - rr - 0.6, TCZ + HB - rr - 0.6],
    [TCX - HA + rr + 0.6, TCZ + HB - rr - 0.6],
    [224.2, 2.2], [225.2, 0.2], [227.2, -1.3],
  ]) {
    if (P.take2(tx, tz, 0.65)) { rubikTires(A, tx, Y, tz, 3 + (kt % 2), kt + 1); kt++; }
  }
  for (const [fx, fz, ry] of [
    [224.6, 5.2, 0.3], [229.6, -2.1, 0.1], [233.5, 29.5, -0.2], [276.5, 29.5, 0.4],
  ]) {
    if (freeExt(P, fx, fz, 0.35)) { checkeredFlag(A, fx, Y, fz, ry); P.reserve(fx, fz, 0.4); }
  }

  // 6) Mảng cỏ sáng & đồng cỏ/đất (tránh tuyệt đối sân tennis, hồ bơi, đường nhựa, đường đua)
  const okGrass = (x, z, r) => {
    const sd = sdTrack(x, z);
    if (sd > -6.0 - r * 0.4 && sd < 0.8 + r * 0.4) return false;
    if (x > 162 - r && x < 222 + r && z > -31 - r && z < 30 + r) return false;
    if (z > -8.5 - r && z < -1.0 + r && x > 154 && x < 292) return false;
    return true;
  };
  grassPatchesGuarded(A, P, R, [152, -38, 294, 38], 34, H, 2.6, 5.2, okGrass, ['grass', 'meadow', 'grassD']);

  // 7) Cây + bụi InstancedMesh quanh viền & góc khu D
  const T = placeTreesD(P, R, H, track, extraTufts);
  const trees = treeLayerPlus(T, 'D', ctx);
  const fl = flowerInstMesh(flowersOut, 'D');
  if (fl) trees.push(fl);
  return { tufts: extraTufts, trees };
}
