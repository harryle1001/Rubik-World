// detail/c-plus.js — Nâng mật độ khu C "Thư viện & Phố mua sắm" (đợt 2).
// Sửa lỗi treeLayer (kit.js:323), thay quảng trường ô đỏ-trắng chói thành gạch đỏ 2 tông trầm + viền kem (tấm phẳng 2,5 cm polygonOffset),
// bổ sung cây/bụi InstancedMesh (userData.itemR) ở vườn Nhật, quanh thư viện, phố mua sắm & nhà vòm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../standard.js';
import { Acc, PHI, scatterTrees, flowerBed, bench } from './kit.js';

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

let _padMat = null;
function padMat() {
  if (!_padMat) {
    _padMat = matV().clone();
    _padMat.polygonOffset = true;
    _padMat.polygonOffsetFactor = -3;
    _padMat.polygonOffsetUnits = -3;
  }
  return _padMat;
}

function pushColoredBox(list, baseBox, x, y, z, w, d, color) {
  const g = baseBox.clone();
  g.scale(w, 1, d);
  g.translate(x, y, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = color.r; a[i * 3 + 1] = color.g; a[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  list.push(g);
}

/** Quảng trường phố mua sắm: gạch đỏ 2 tông trầm + viền kem (tấm phẳng 2,5 cm, polygonOffset, tên có 'grass'). */
function buildPlazaPavers(P, Y) {
  const reg = [96, -178.8, 220, -164.7];
  const s = 1.618;   // bước lát φ
  const brick1 = PAL.roof.color.clone().lerp(PAL.stoneWarm.color, 1 / (PHI * PHI));
  const brick2 = PAL.roofD.color.clone().lerp(PAL.stoneWarm.color, 1 / (PHI * PHI));
  const cream1 = PAL.stoneCream.color;
  const cream2 = PAL.stoneCreamD.color;

  const baseBox = new THREE.BoxGeometry(1, 0.025, 1);
  baseBox.translate(0, 0.0125, 0);
  const parts = [];
  const yPad = Y + 0.015;

  const nx = Math.floor((reg[2] - reg[0]) / s);
  const nz = Math.floor((reg[3] - reg[1]) / s);
  let count = 0;
  for (let i = 0; i < nx; i++) {
    const x = reg[0] + (i + 0.5) * s;
    for (let j = 0; j < nz; j++) {
      const z = reg[1] + (j + 0.5) * s;
      let hitBox = false;
      for (const b of P.boxes) {
        if (b.top > Y + 1.0 && x > b.x0 - s * 0.45 && x < b.x1 + s * 0.45 && z > b.z0 - s * 0.45 && z < b.z1 + s * 0.45) {
          hitBox = true; break;
        }
      }
      if (hitBox) continue;
      const isBorder = i === 0 || i === nx - 1 || j === 0 || j === nz - 1;
      const col = isBorder
        ? ((i + j) % 2 ? cream1 : cream2)
        : ((i + j) % 2 ? brick1 : brick2);
      pushColoredBox(parts, baseBox, x, yPad, z, s - 0.06, s - 0.06, col);
      count++;
    }
  }
  baseBox.dispose();
  if (!parts.length) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, padMat());
  mesh.name = 'C-detail-grass-plaza';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 60;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return { mesh, count };
}

function buildLushPads(P, R, H) {
  const geoBase = new THREE.CylinderGeometry(1, 1, 0.025, 10);
  geoBase.translate(0, 0.0125, 0);
  const parts = [], cols = ['grass', 'meadow', 'grass', 'forest'];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const c = new THREE.Color();
  const zones = [
    [93, -158, 152, -130, 26],    // thảm cỏ vườn Nhật
    [93, -190, 221, -179, 16],    // dải cỏ sau phố mua sắm & thư viện
    [179, -178, 221, -125, 14],   // quanh nhà game & khán đài
  ];
  let idx = 0;
  for (const [x0, z0, x1, z1, count] of zones) {
    let added = 0;
    for (let t = 0; t < count * 10 && added < count; t++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
      // Tránh sân cát vườn Nhật & mặt đường
      if (z > -165 && z < -158) continue;
      if (x > 148 && x < 166 && z > -159 && z < -146) continue;
      const r = 1.6 + R() * 2.4;
      let y = H(x, z);
      if (y < 1.05) continue;
      const g = geoBase.clone();
      e.set(0, R() * Math.PI, 0);
      q.setFromEuler(e);
      m.compose(p.set(x, y + 0.008 + (idx % 3) * 0.004, z), q, s.set(r, 1, r * (0.75 + R() * 0.28)));
      g.applyMatrix4(m);
      c.copy(PAL[cols[idx % cols.length]].color);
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
  const mesh = new THREE.Mesh(merged, padMat());
  mesh.name = 'C-detail-grass-lush';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 20;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return mesh;
}

export function buildCPlus(ctx, P, A, H, R, baseTrees, Y = 1.2) {
  // Giữ trống điểm spawn của unify-shots (157.7, -157.7)
  P.reserve(157.7, -157.7, 3.0);

  const plaza = buildPlazaPavers(P, Y);
  if (plaza) A.n.plazaTiles = plaza.count;

  // Kiểm tra vùng an toàn không đè đường, sân cát thiền, ao/cầu vườn Nhật, nhà
  const inRoadOrWater = (x, z) => {
    if (H(x, z) < 1.05) return true;
    if (z > -165.0 && z < -158.0) return true;   // đường ngang chính
    if (z > -130.5 && z < -124.0) return true;   // đường nam
    if (x > 145.2 && x < 154.0 && z > -160 && z < -128) return true;   // lối dọc giữa
    if (x > 176.8 && x < 183.2 && z > -160 && z < -128) return true;   // lối dọc đông
    if (x > 151.0 && x < 166.5 && z > -159.5 && z < -146.5) return true; // sân cát thiền
    if (x > 147.0 && x < 164.0 && z > -141.0 && z < -130.5) return true; // hồ & cầu vườn Nhật
    if (x > 158.0 && x < 170.0 && z > -147.5 && z < -138.0) return true; // đình vườn Nhật
    return false;
  };

  // Bổ sung cây xanh & cây lá thu (0,1,2,3,4,6) trong vườn Nhật (x: 138..178, z: -158..-130) và quanh bảo tàng mái vòm xanh
  const extraTrees = [];
  const gardenTypes = [2, 2, 0, 1, 6, 3, 4];
  for (let t = 0; t < 1600 && extraTrees.length < 34; t++) {
    const x = 100 + R() * 78, z = -157.5 + R() * 26.5;
    if (inRoadOrWater(x, z)) continue;
    if (P.take2(x, z, 1.35)) {
      const ty = gardenTypes[Math.floor(R() * gardenTypes.length)];
      extraTrees.push([x, H(x, z) - 0.03, z, 0.85 + R() * 0.45, R() * 6.28, ty]);
    }
  }

  // Cây sau phố mua sắm, quanh thư viện và rìa đông (gần nhà game / bờ biển)
  const backTrees = scatterTrees(P, R, [93, -193.5, 222, -165], 34, 1.35, [0, 1, 2, 2, 3, 4, 6], H, (x, z) => {
    if (inRoadOrWater(x, z)) return false;
    if (x > 96 && x < 219 && z > -179 && z < -164) return false;
    return true;
  }, 1800);

  // Bụi thấp rải vườn Nhật, chân tường thư viện & rìa quảng trường
  const extraBushes = [];
  for (let t = 0; t < 900 && extraBushes.length < 48; t++) {
    const x = 94 + R() * 126, z = -190 + R() * 64;
    if (inRoadOrWater(x, z)) continue;
    if (x > 98 && x < 216 && z > -177.5 && z < -165.5) continue;   // giữ thoáng giữa sân lát
    if (P.take2(x, z, 0.85)) {
      extraBushes.push([x, H(x, z) - 0.03, z, 0.78 + R() * 0.55, R() * 6.28, 5]);
    }
  }

  // Thêm ghế gỗ + bồn hoa dọc rìa quảng trường phải (gần nhà game) và trước thư viện
  for (const [bx, bz, ry] of [[186, -166.2, 0], [198, -166.2, 0], [122, -166.2, 0]]) {
    if (P.take2(bx, bz, 1.1)) bench(A, bx, Y, bz, ry);
  }
  for (const [fx, fz] of [[101, -166.8], [137, -166.8], [181, -166.8], [193, -166.8], [211, -166.8]]) {
    if (P.take2(fx, fz, 1.25)) flowerBed(A, fx, Y, fz, 0.95, Math.round(fx));
  }

  const allTrees = baseTrees.concat(extraTrees, backTrees, extraBushes);
  const extraMeshes = treeLayerFixed(allTrees, 'C', ctx);
  if (plaza) extraMeshes.push(plaza.mesh);
  const lush = buildLushPads(P, R, H);
  if (lush) extraMeshes.push(lush);

  A.n.treesPlus = allTrees.length;
  return extraMeshes;
}
