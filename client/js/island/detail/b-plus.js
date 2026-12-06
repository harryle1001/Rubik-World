// detail/b-plus.js — Nâng mật độ khu B "Đồi thông & Phố Đà Lạt" (đợt 2).
// Sửa lỗi treeLayer (kit.js:323 bình luận nhầm out.push), thêm luống rau thẳng hàng ở nông trại,
// cây/bụi InstancedMesh (userData.itemR), mảng cỏ tươi 2,5 cm polygonOffset, bồn hoa, kiện nông sản.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../standard.js';
import { Acc, flowerBed } from './kit.js';

const TREE = [
  ['leaf', 'grass', 0], ['leafD', 'leaf', 0], ['forest', 'leafD', 1],
  ['rubikO', 'rubikY', 0], ['rubikY', 'flowerYellow', 0], ['grass', 'leaf', 2], ['roofL', 'rubikO', 0],
];

function treeGeo(t) {
  const [c1, c2, kind] = TREE[t], A = new Acc();
  if (kind === 2) {
    A.sph(0, 0.55, 0, 0.75, c1, false, 0.8);
    A.sph(0.55, 0.4, 0.2, 0.5, c2, false, 0.8);
  } else {
    A.cyl(0, 0, 0, 0.2, 2.2, 'woodD', 6);
    if (kind === 0) {
      A.sph(0, 3.7, 0, 1.5, c1);
      A.sph(0.55, 4.3, 0.25, 0.95, c2);
    } else {
      A.cone(0, 2.2, 0, 1.55, 2.0, c1);
      A.cone(0, 3.5, 0, 1.2, 1.8, c2);
      A.cone(0, 4.7, 0, 0.82, 1.6, c1);
    }
  }
  return A.merge(A.s);
}

/** Bản sao treeLayer đã sửa lỗi out.push(im) bị nằm trong comment ở kit.js:323; gắn userData.itemR + vòng va chạm thân cây. */
export function treeLayerFixed(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) (by[it[5]] = by[it[5]] || []).push(it);
  for (const t in by) {
    const L = by[t];
    const im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    const isBush = TREE[t][2] === 2;
    L.forEach(([x, y, z, s, ry], i) => {
      e.set(0, ry, 0); q.setFromEuler(e);
      im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      if (!isBush && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.4 * s });
    });
    im.instanceMatrix.needsUpdate = true;
    im.name = name + (isBush ? '-grass-bush-' : '-trees-') + t;
    im.castShadow = false;
    im.receiveShadow = false;
    im.userData.itemR = isBush ? 1.5 : 3;
    im.computeBoundingSphere();
    out.push(im);
  }
  return out;
}

let _lushMat = null;
function lushMat() {
  if (!_lushMat) {
    _lushMat = matV().clone();
    _lushMat.polygonOffset = true;
    _lushMat.polygonOffsetFactor = -3;
    _lushMat.polygonOffsetUnits = -3;
  }
  return _lushMat;
}

/** Kiểm tra điểm đặt cây/bụi/bồn hoa an toàn ở khu B (tránh nhà, hồ, nông trại, mặt đường, điểm spawn). */
function makeSafeCheck(P, H) {
  const placed = [];
  const inEll = (x, z, cx, cz, rx, rz, r) => ((x - cx) / (rx + r)) ** 2 + ((z - cz) / (rz + r)) ** 2 < 1;
  return {
    can(x, z, r = 0.9, trunkClear = 0.85, allowClearing = false) {
      const y = H(x, z);
      if (y < 1.05 || y > 12) return false;
      if (Math.hypot(x - 0, z + 223) < 3.8 + r) return false;
      if (z > -199.5 - r) return false;
      if (inEll(x, z, 0.4, -211.3, 19.5, 11.2, r)) return false;
      if (inEll(x, z, 31.1, -211.8, 11.0, 7.4, r)) return false;
      if (x > 18.0 - r && x < 63.5 + r && z > -256.5 - r && z < -229.0 + r) return false;
      if (x > -57.0 - r && x < -36.0 + r && z > -226.0 - r && z < -206.5 + r) return false;
      if (x > -4.5 - r && x < 16.0 + r && z > -258.5 - r && z < -241.0 + r) return false;
      if (!allowClearing && x > -34 && x < -14 && z > -249 && z < -234) return false;
      for (const b of P.boxes) {
        if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
      }
      for (const c of P.cols) {
        if (Math.hypot(x - c.x, z - c.z) < Math.min(c.r, 1.1) + trunkClear) return false;
      }
      for (const q of P.placed) {
        if (Math.hypot(x - q[0], z - q[1]) < q[2] + r * 0.7) return false;
      }
      for (const q of placed) {
        if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
      }
      return true;
    },
    take(x, z, r = 0.9, trunkClear = 0.85, allowClearing = false) {
      if (!this.can(x, z, r, trunkClear, allowClearing)) return false;
      placed.push([x, z, r]);
      return true;
    },
  };
}

function buildLushPads(S, R, H) {
  const geoBase = new THREE.CylinderGeometry(1, 1, 0.025, 10);
  geoBase.translate(0, 0.0125, 0);
  const parts = [], cols = ['grass', 'meadow', 'grass', 'forest'];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const c = new THREE.Color();
  const zones = [
    [-58, -256, -4, -228, 34],
    [-58, -228, 60, -199, 40],
    [8, -256, 30, -226, 16],
  ];
  let idx = 0;
  for (const [x0, z0, x1, z1, count] of zones) {
    let added = 0;
    for (let t = 0; t < count * 12 && added < count; t++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
      const r = 1.8 + R() * 2.6;
      if (!S.can(x, z, 0.4, 0.3, true)) continue;
      let y = H(x, z);
      for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
        y = Math.max(y, H(x + dx * 0.75, z + dz * 0.75));
      }
      if (y - H(x, z) > 0.55) continue;
      const g = geoBase.clone();
      e.set(0, R() * Math.PI, 0);
      q.setFromEuler(e);
      m.compose(p.set(x, y + 0.008 + (idx % 3) * 0.004, z), q, s.set(r, 1, r * (0.72 + R() * 0.3)));
      g.applyMatrix4(m);
      const colName = cols[idx % cols.length];
      c.copy(PAL[colName].color);
      const n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      parts.push(g);
      added++; idx++;
    }
  }
  geoBase.dispose();
  if (!parts.length) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, lushMat());
  mesh.name = 'B-detail-grass-lush';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 12;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return mesh;
}

/** Luống rau thẳng hàng ở 5 luống đất nông trại (x: 34.6..59.4, z: -248.5..-237.0): 2 InstancedMesh lá + củ/hoa. */
function buildFarmCrops(A, R) {
  const beds = [
    { z: -248.5, colLeaf: 'leaf', colTop: 'grass', mode: 'cabbage' },
    { z: -245.75, colLeaf: 'leafD', colTop: 'rubikO', mode: 'squash' },
    { z: -242.75, colLeaf: 'leaf', colTop: 'flowerWhite', mode: 'cauli' },
    { z: -239.75, colLeaf: 'leaf', colTop: 'flowerRed', mode: 'tomato' },
    { z: -237.0, colLeaf: 'meadow', colTop: 'flowerYellow', mode: 'corn' },
  ];
  const leafList = [], topList = [];
  const step = 0.84;
  for (let bi = 0; bi < beds.length; bi++) {
    const b = beds[bi];
    const yBase = 1.52;
    for (const dz of [-0.28, 0.28]) {
      for (let x = 34.7; x <= 59.5; x += step) {
        if (b.mode === 'squash' && Math.abs(dz) < 0.2) continue;
        const jx = (R() - 0.5) * 0.06, jz = (R() - 0.5) * 0.04;
        const s = 0.85 + R() * 0.3;
        leafList.push([x + jx, yBase, b.z + dz + jz, s, R() * 6.28, b.colLeaf]);
        if (b.mode !== 'squash' || (Math.round(x * 2) % 3 === 0)) {
          topList.push([x + jx, yBase + (b.mode === 'corn' ? 0.26 : 0.16) * s, b.z + dz + jz, s * (b.mode === 'corn' ? 0.85 : 0.7), R() * 6.28, b.colTop]);
        }
      }
    }
    for (const ex of [34.2, 59.9]) {
      A.cyl(ex, 1.22, b.z, 0.06, 0.48, 'woodD', 6);
    }
  }

  const leafParts = [];
  for (const [dx, dz, r, sy] of [[0, 0, 0.26, 0.8], [0.13, 0.08, 0.16, 0.72]]) {
    const g = new THREE.SphereGeometry(r, 5, 3);
    g.scale(1, sy, 1);
    g.translate(dx, r * sy * 0.85, dz);
    leafParts.push(g);
  }
  const leafGeo = mergeGeometries(leafParts, false);
  leafParts.forEach(g => g.dispose());

  const topParts = [];
  for (const [dx, dz, r] of [[0, 0, 0.12], [0.08, -0.06, 0.09]]) {
    const g = new THREE.SphereGeometry(r, 4, 3);
    g.translate(dx, r * 0.7, dz);
    topParts.push(g);
  }
  const topGeo = mergeGeometries(topParts, false);
  topParts.forEach(g => g.dispose());

  const makeInst = (geo, list, meshName) => {
    const im = new THREE.InstancedMesh(geo, matV(), list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    list.forEach(([x, y, z, s, ry, col], i) => {
      e.set(0, ry, 0); q.setFromEuler(e);
      im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      im.setColorAt(i, c.copy(PAL[col].color));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.name = meshName;
    im.castShadow = false;
    im.receiveShadow = true;
    im.userData.noSplit = true;
    im.userData.itemR = 0.45;
    im.computeBoundingSphere();
    return im;
  };

  for (const [cx, cz, col] of [[33.1, -248.4, 'rubikO'], [33.1, -242.8, 'flowerRed'], [33.1, -237.2, 'leaf']]) {
    A.box(cx, 1.2, cz, 0.72, 0.44, 0.52, 'woodD', 0.1);
    A.box(cx, 1.5, cz, 0.58, 0.2, 0.38, col, 0.1);
    A.solid(cx, cz, 0.78, 0.58, 0.1, 1.72);
  }
  for (const [hx, hz, ry] of [[32.6, -245.8, 0.4], [32.6, -239.8, -0.3]]) {
    A.cyl(hx, 1.56, hz, 0.4, 0.82, 'rubikY', 8, false, Math.PI / 2, ry);
    A.solid(hx, hz, 0.85, 0.85, ry, 2.0);
  }

  A.n.farmCrops = leafList.length;
  return [
    makeInst(leafGeo, leafList, 'B-detail-grass-crops-leaf'),
    makeInst(topGeo, topList, 'B-detail-grass-crops-fruit'),
  ];
}

export function buildBPlus(ctx, P, A, H, R, baseTrees) {
  P.reserve(0, -223, 3.6);
  const S = makeSafeCheck(P, H);

  const allTrees = [...baseTrees];
  const treeTypes = [2, 2, 2, 2, 0, 1, 3, 4, 6];

  // 1) Bãi trống & sườn đồi phía bắc-tây (khung -59..-4, -260..-228)
  let nwCount = 0;
  for (let t = 0; t < 2400 && nwCount < 42; t++) {
    const x = -59 + R() * 55, z = -260 + R() * 32;
    if (S.take(x, z, 1.25, 0.95, false)) {
      const ty = treeTypes[Math.floor(R() * treeTypes.length)];
      allTrees.push([x, H(x, z) - 0.03, z, 0.88 + R() * 0.5, R() * 6.28, ty]);
      nwCount++;
    }
  }

  // 2) Đồi thông quanh 2 hồ, rìa thác nước & phía nam nông trại
  let mainCount = 0;
  for (let t = 0; t < 2800 && mainCount < 48; t++) {
    const x = -58 + R() * 118, z = -255 + R() * 55;
    if (S.take(x, z, 1.25, 0.9, false)) {
      const ty = treeTypes[Math.floor(R() * treeTypes.length)];
      allTrees.push([x, H(x, z) - 0.03, z, 0.85 + R() * 0.5, R() * 6.28, ty]);
      mainCount++;
    }
  }

  // 3) Bụi thấp rải dày chân rừng & mép sân
  let bushCount = 0;
  for (let t = 0; t < 2000 && bushCount < 65; t++) {
    const x = -59 + R() * 119, z = -259 + R() * 59;
    if (S.take(x, z, 0.72, 0.55, false)) {
      allTrees.push([x, H(x, z) - 0.03, z, 0.78 + R() * 0.6, R() * 6.28, 5]);
      bushCount++;
    }
  }

  // 4) Bồn hoa điểm xuyết rìa bãi trống & đường dạo quanh hồ
  const bedSpots = [
    [-38, -246], [-22, -248], [-12, -238], [-38, -233],
    [14, -228], [26, -226], [42, -226], [-28, -200], [22, -200],
  ];
  bedSpots.forEach(([bx, bz], i) => {
    if (S.take(bx, bz, 1.3, 0.8, true)) flowerBed(A, bx, H(bx, bz), bz, 1.15, i);
  });

  const extraMeshes = treeLayerFixed(allTrees, 'B', ctx);
  const lush = buildLushPads(S, R, H);
  if (lush) extraMeshes.push(lush);
  extraMeshes.push(...buildFarmCrops(A, R));

  A.n.treesPlus = allTrees.length;
  return extraMeshes;
}
