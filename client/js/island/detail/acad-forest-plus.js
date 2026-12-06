// detail/acad-forest-plus.js — Lớp bổ sung mật độ đợt 2 cho Rừng Phép Thuật (acad-forest).
// Thêm vào cùng Group 'acad-forest-detail': tán cây kín (InstancedMesh), dương xỉ/hoa oải hương/nấm phát sáng dày,
// đá pha lê ven lối + ven hồ, mảng đất màu cỏ/rêu (polygonOffset), chậu hoa đá, khúc gỗ rêu, ghế ngắm hồ & 6 học sinh.
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { FOREST, CLIFF, lakeAt, forestDist, toWorld } from '../academy/plan.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const LAVENDER = PAL.flowerPink.color.clone().lerp(PAL.rubikB.color, 0.32);
const CYAN_CRYSTAL = PAL.glass.color.clone().lerp(PAL.rubikB.color, 0.45);
const SAGE = PAL.leaf.color.clone().lerp(PAL.stoneCream.color, 0.25);

function makeInst(geo, items, itemR, name, noCollide = false, mat = matV()) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const o = new THREE.Object3D();
  for (let i = 0; i < items.length; i++) {
    const [x, y, z, ry = 0, sc = 1, col = null] = items[i];
    o.position.set(x, y, z);
    o.rotation.set(0, ry, 0);
    o.scale.setScalar(sc);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    if (col) im.setColorAt(i, col);
  }
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.name = name;
  im.castShadow = false;
  im.receiveShadow = true;
  im.userData.itemR = itemR;
  if (noCollide) im.userData.noCollide = true;
  im.matrixAutoUpdate = false;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  return im;
}

function treeProto() {
  const b = new Batch();
  // Thân nâu đậm + tán lá đa tầng (màu gốc sáng để nhân instanceColor)
  const bark = PAL.woodD.color;
  const cTop = shade('stoneCreamL', 1.05);
  const cMid = shade('stoneCream', 0.96);
  b.cyl(0, 0, 0, 0.24, 2.25, bark, 6, 0.14);
  b.add(new THREE.DodecahedronGeometry(1.32, 0), cTop, 0, 2.85, 0, 0.3, 0, 0, 1.16, 0.88, 1.16);
  b.add(new THREE.DodecahedronGeometry(0.95, 0), cMid, 0.72, 3.32, -0.45, 1.1, 0, 0, 1.05, 0.84, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.88, 0), cTop, -0.66, 3.12, 0.52, 2.1, 0, 0, 1.05, 0.84, 1.05);
  return b.build();
}

function bushProto() {
  const b = new Batch();
  const c1 = shade('stoneCreamL', 1.02);
  const c2 = shade('stoneCream', 0.92);
  b.add(new THREE.DodecahedronGeometry(0.56, 0), c2, 0, 0.34, 0, 0.2, 0, 0, 1.24, 0.78, 1.18);
  b.add(new THREE.DodecahedronGeometry(0.4, 0), c1, 0.34, 0.28, 0.22, 0.9, 0, 0, 1.1, 0.75, 1.1);
  b.add(new THREE.DodecahedronGeometry(0.36, 0), c1, -0.32, 0.26, -0.24, 1.7, 0, 0, 1.05, 0.72, 1.05);
  return b.build();
}

function denseFernProto() {
  const b = new Batch();
  // 9 tàu lá dương xỉ toả rộng (0,9 × 0,55 × 0,9 m)
  for (let i = 0; i < 9; i++) {
    const a = i * (Math.PI * 2 / 9) + 0.15;
    const c = i % 3 === 0 ? PAL.grass.color : i % 3 === 1 ? PAL.leaf.color : PAL.grassD.color;
    const dx = Math.cos(a) * 0.24, dz = Math.sin(a) * 0.24;
    b.add(new THREE.ConeGeometry(0.12, 0.54, 4), c, dx, 0.21, dz, -a + Math.PI / 2, 0, -0.96, 0.52, 1.0, 1.0);
  }
  return b.build();
}

function lavenderFlowerProto() {
  const b = new Batch();
  const stem = PAL.grassD.color;
  const top = shade('stoneCreamL', 1.06);
  // Cụm hoa oải hương + hoa dại màu (nhân với instanceColor)
  for (let i = 0; i < 5; i++) {
    const a = i * (Math.PI * 2 / 5), r = i === 0 ? 0 : 0.16;
    const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    const h = 0.24 + (i % 2) * 0.1;
    b.cyl(dx, 0, dz, 0.025, h, stem, 4);
    b.add(new THREE.OctahedronGeometry(0.085, 0), top, dx, h + 0.06, dz, i * 0.7, 0, 0, 0.85, 1.45, 0.85);
  }
  return b.build();
}

function heroMushroomProto() {
  const b = new Batch();
  const cap = shade('stoneCreamL', 1.1);
  const stem = PAL.stoneCreamL.color;
  for (const [dx, dz, h, r, tilt] of [
    [0, 0, 0.44, 0.22, 0.06],
    [-0.17, 0.11, 0.28, 0.14, -0.14],
    [0.16, -0.1, 0.23, 0.12, 0.15],
  ]) {
    b.cyl(dx, 0, dz, r * 0.28, h, stem, 6, r * 0.2);
    b.add(new THREE.ConeGeometry(r, r * 0.88, 7), cap, dx, h + r * 0.32, dz, 0, tilt, 0);
  }
  return b.build();
}

function addKid(b, x, y, z, ry, robeCol, bagCol) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  b.cyl(x, y, z, 0.14, 0.65, PAL.iron.color, 6);
  b.cyl(x, y + 0.62, z, 0.2, 0.6, robeCol, 7, 0.15);
  b.add(new THREE.SphereGeometry(0.16, 7, 5), PAL.sand.color, x, y + 1.36, z);
  b.cone(x, y + 1.48, z, 0.24, 0.26, robeCol, 7); // mũ phù thuỷ nhỏ
  b.box(
    x - 0.13 + sn * -0.18, x + 0.13 + sn * -0.18,
    y + 0.7, y + 1.24,
    z - 0.08 - c * 0.18, z + 0.08 - c * 0.18,
    bagCol
  );
}

function addPlanter(b, x, y, z) {
  b.box(x - 0.28, x + 0.28, y, y + 0.28, z - 0.28, z + 0.28, PAL.stoneWarm.color);
  b.box(x - 0.31, x + 0.31, y + 0.24, y + 0.31, z - 0.31, z + 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, x, y + 0.38, z, 0.3, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, fc] of [[-0.11, 0.08, PAL.flowerRed.color], [0.11, -0.08, AMETHYST], [0.02, 0.11, PAL.flowerYellow.color]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), fc, x + dx, y + 0.48, z + dz);
  }
}

export function buildForestPlus(ctx, g, { H, pathPts, pathDist, lakeR, cliffD, treeSpots }) {
  let seed = 8191;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const FL = FOREST.lake;
  const [gu, gv] = FOREST.gate;

  const st = new Batch();
  const gl = new Batch();
  const ground = new Batch();

  // 1. Mảng mặt đất màu: thảm cỏ/rêu mượt dưới tán cây, ven đường mòn & bờ hồ (cao 2,5 cm, polygonOffset, noCollide)
  const addPatch = (u, v, rx, rz, col) => {
    const [x, z] = toWorld(u, v), y = H(u, v);
    if (y < 1.5) return;
    ground.add(new THREE.CylinderGeometry(1, 1, 0.024, 12), col, x, y + 0.018, z, rnd() * Math.PI, 0, 0, rx, 1, rz);
  };
  const patchCols = [PAL.forest.color, PAL.grassD.color, PAL.grass.color, PAL.meadow.color];
  for (let i = 2; i < pathPts.length - 2; i += 2) {
    const [pu, pv] = pathPts[i];
    const sd = i % 4 ? 1 : -1;
    addPatch(pu + sd * (4.0 + rnd() * 4.0), pv + (rnd() - 0.5) * 2.5, 3.0 + rnd() * 2.0, 2.2 + rnd() * 1.6, patchCols[i % 3]);
    addPatch(pu - sd * (4.6 + rnd() * 4.5), pv + (rnd() - 0.5) * 3.0, 3.2 + rnd() * 2.2, 2.4 + rnd() * 1.6, patchCols[(i + 1) % 3]);
  }
  for (let k = 0; k < 28; k++) {
    const a = k * (Math.PI * 2 / 28) + 0.1;
    const r = FL.ring + 5.2 + (k % 3) * 6.5;
    const [u, v] = lakeAt(a, r);
    if (cliffD(u, v) < CLIFF.cr + 4 || forestDist(u, v) > -10) continue;
    addPatch(u, v, 3.6 + rnd() * 2.4, 2.8 + rnd() * 1.8, patchCols[k % 4]);
  }

  // 2. Cây tán tím/hồng/xanh lam/lục/cam dày đặc lấp khoảng trống quanh lối đi và quanh hồ (58 cây InstancedMesh)
  const trees = [];
  const treeCols = [AMETHYST, LAVENDER, PAL.flowerPink.color, PAL.rubikB.color, PAL.leaf.color, PAL.shutter.color, PAL.rubikO.color];
  const placedUV = treeSpots.map(p => [...p]);
  const farEnough = (u, v, minD) => {
    for (const [pu, pv] of placedUV) if ((pu - u) ** 2 + (pv - v) ** 2 < minD * minD) return false;
    return true;
  };
  for (let k = 0; k < 360 && trees.length < 58; k++) {
    const a = rnd() * Math.PI * 2;
    const r = k < 160 ? (FL.ring + 6.5 + rnd() * 52) : (20 + rnd() * (FOREST.r - 36));
    const u = k < 160 ? FL.u + Math.cos(a) * r : -66 + rnd() * 62;
    const v = k < 160 ? FL.v + Math.sin(a) * r : -258 - rnd() * 145;
    if (forestDist(u, v) > -13 || pathDist(u, v) < 4.2 || lakeR(u, v) < FL.ring + 4.8 || cliffD(u, v) < CLIFF.cr + 5) continue;
    if (Math.hypot(u - gu, v - gv) < 8.5) continue;
    const y = H(u, v);
    if (y < 1.8 || !farEnough(u, v, 4.1)) continue;
    placedUV.push([u, v]);
    const [x, z] = toWorld(u, v);
    const sc = 0.85 + rnd() * 0.62;
    trees.push([x, y - 0.14, z, rnd() * Math.PI * 2, sc, treeCols[trees.length % treeCols.length]]);
  }

  // 3. Bụi cây màu sắc & bụi rậm tầng thấp (34 bụi InstancedMesh)
  const bushes = [];
  const bushCols = [PAL.leaf.color, PAL.leafD.color, AMETHYST, PAL.shutter.color, PAL.flowerPink.color];
  for (let k = 0; k < 160 && bushes.length < 34; k++) {
    const u = -66 + rnd() * 64, v = -258 - rnd() * 145;
    if (forestDist(u, v) > -11 || pathDist(u, v) < 3.4 || lakeR(u, v) < FL.ring + 3.8 || cliffD(u, v) < CLIFF.cr + 4) continue;
    const y = H(u, v);
    if (y < 1.7) continue;
    const [x, z] = toWorld(u, v);
    bushes.push([x, y - 0.04, z, rnd() * 6.28, 0.8 + rnd() * 0.55, bushCols[bushes.length % bushCols.length]]);
  }

  // 4. Dương xỉ rậm dày đặc (110 cụm, noCollide)
  const ferns = [];
  for (let k = 0; k < 280 && ferns.length < 110; k++) {
    let u, v;
    if (k < 120) {
      const [pu, pv] = pathPts[2 + (k % (pathPts.length - 4))];
      const sd = k % 2 ? 1 : -1;
      u = pu + sd * (2.5 + rnd() * 5.2);
      v = pv + (rnd() - 0.5) * 3.8;
    } else {
      const a = rnd() * 6.28, r = FL.ring + 3.2 + rnd() * 52;
      [u, v] = lakeAt(a, r);
    }
    if (forestDist(u, v) > -9 || pathDist(u, v) < 2.2 || lakeR(u, v) < FL.r + 1.8 || cliffD(u, v) < CLIFF.cr + 3.5) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    ferns.push([x, y - 0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.55]);
  }

  // 5. Cụm hoa oải hương tím + hoa rừng dọc lối mòn & quanh gốc cây (90 cụm, noCollide)
  const flowers = [];
  const flCols = [AMETHYST, LAVENDER, PAL.flowerPink.color, PAL.flowerYellow.color, PAL.flowerRed.color, PAL.rubikB.color];
  for (let k = 0; k < 220 && flowers.length < 90; k++) {
    let u, v;
    if (k < 110) {
      const [pu, pv] = pathPts[2 + (k % (pathPts.length - 4))];
      const sd = k % 2 ? 1 : -1;
      u = pu + sd * (2.1 + rnd() * 3.8);
      v = pv + (rnd() - 0.5) * 3.0;
    } else {
      const [tu, tv] = placedUV[k % placedUV.length];
      const a = rnd() * 6.28, r = 1.4 + rnd() * 2.4;
      u = tu + Math.cos(a) * r;
      v = tv + Math.sin(a) * r;
    }
    if (forestDist(u, v) > -9 || pathDist(u, v) < 1.9 || lakeR(u, v) < FL.r + 1.5 || cliffD(u, v) < CLIFF.cr + 3.5) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y - 0.01, z, rnd() * 6.28, 0.85 + rnd() * 0.5, flCols[flowers.length % flCols.length]]);
  }

  // 6. Nấm phát sáng cỡ lớn + vừa dày thêm quanh gốc cây & lối đi (60 cụm, noCollide)
  const mushCols = [AMETHYST, CYAN_CRYSTAL, PAL.rubikO.color, PAL.flowerPink.color, PAL.rubikB.color];
  const mushrooms = [];
  for (let k = 0; k < 140 && mushrooms.length < 60; k++) {
    let u, v;
    if (k < 70) {
      const [pu, pv] = pathPts[2 + (k % (pathPts.length - 4))];
      const sd = k % 2 ? 1 : -1;
      u = pu + sd * (2.6 + rnd() * 4.5);
      v = pv + (rnd() - 0.5) * 3.4;
    } else {
      const [tu, tv] = placedUV[k % placedUV.length];
      const a = rnd() * 6.28, r = 1.5 + rnd() * 2.6;
      u = tu + Math.cos(a) * r;
      v = tv + Math.sin(a) * r;
    }
    if (forestDist(u, v) > -9 || pathDist(u, v) < 2.3 || lakeR(u, v) < FL.r + 2.0 || cliffD(u, v) < CLIFF.cr + 3.5) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    mushrooms.push([x, y - 0.02, z, rnd() * 6.28, 0.9 + rnd() * 0.65, mushCols[mushrooms.length % mushCols.length]]);
  }

  // 7. Đá pha lê lớn phát sáng (18 cụm mới ven lối, quanh gốc cây & bờ hồ) + chậu hoa đá (8 thêm → 16) + khúc gỗ rêu + ghế + 6 học sinh
  const crysCols = [AMETHYST, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikR.color, CYAN_CRYSTAL];
  const extraCrystals = [
    [-24.2, -264], [-41.8, -278], [-22.5, -295], [-44.5, -308],
    [-24.0, -320], [-39.0, -329], [-24.5, -339], [-43.0, -342],
    [-31.2, -268], [-37.5, -290], [-30.0, -314], [-38.2, -335],
    lakeAt(-0.1, FL.ring + 3.6), lakeAt(0.65, FL.ring + 3.7),
    lakeAt(1.3, FL.ring + 3.6), lakeAt(2.1, FL.ring + 3.8),
    lakeAt(2.8, FL.ring + 3.6), lakeAt(-0.95, FL.ring + 3.7),
  ];
  extraCrystals.forEach(([u, v], i) => {
    const y = H(u, v);
    if (y < 1.5) return;
    const [x, z] = toWorld(u, v);
    const sc = 1.05 + (i % 3) * 0.25;
    const cMain = crysCols[i % crysCols.length], cSub = crysCols[(i + 2) % crysCols.length];
    st.add(new THREE.DodecahedronGeometry(0.42 * sc, 0), PAL.rockSea.color, x, y + 0.14 * sc, z, i * 0.8, 0, 0, 1.25, 0.62, 1.25);
    gl.add(new THREE.OctahedronGeometry(0.26 * sc, 0), cMain, x, y + 0.66 * sc, z, i * 0.6, 0.1, 0, 0.8, 2.15, 0.8);
    gl.add(new THREE.OctahedronGeometry(0.19 * sc, 0), cSub, x + 0.24 * sc, y + 0.45 * sc, z - 0.14 * sc, i + 1.1, 0, -0.34, 0.74, 1.7, 0.74);
    gl.add(new THREE.OctahedronGeometry(0.16 * sc, 0), cMain, x - 0.21 * sc, y + 0.4 * sc, z + 0.16 * sc, i + 2.2, -0.26, 0.3, 0.72, 1.55, 0.72);
  });

  // 8 chậu hoa đá thêm (cạnh đèn lồng đường mòn & lối ra hồ)
  for (let k = 0; k < 8; k++) {
    const [pu, pv] = pathPts[6 + k * 5];
    const sd = k % 2 ? -1 : 1;
    const u = pu + sd * 3.05, v = pv;
    const [x, z] = toWorld(u, v);
    addPlanter(st, x, H(u, v), z);
  }

  // 8 khúc gỗ mục phủ rêu & 4 ghế gỗ ngắm hồ
  for (let k = 0; k < 8; k++) {
    const [pu, pv] = pathPts[4 + k * 6];
    const sd = k % 2 ? 1 : -1;
    const u = pu + sd * (4.0 + rnd() * 2.5), v = pv + (rnd() - 0.5) * 2.0;
    const [x, z] = toWorld(u, v), y = H(u, v);
    if (y < 1.6 || pathDist(u, v) < 3.4) continue;
    const logG = new Batch();
    logG.add(new THREE.CylinderGeometry(0.2, 0.24, 1.8, 7).rotateZ(Math.PI / 2), PAL.woodD.color, 0, 0.18, 0);
    logG.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.forest.color, -0.3, 0.32, 0.05, 0.4, 0, 0, 1.4, 0.45, 0.8);
    logG.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0.35, 0.3, -0.04, 1.2, 0, 0, 1.2, 0.4, 0.75);
    const lg = logG.build(); lg.rotateY(rnd() * 3.14); lg.translate(x, y, z);
    st.list.push(lg);
  }
  for (const th of [0.15, 0.85, 1.75, -0.55]) {
    const [u, v] = lakeAt(th, FL.ring + 3.4);
    const [x, z] = toWorld(u, v), y = H(u, v);
    const ry = Math.atan2(FL.v - v, FL.u - u) + Math.PI / 2;
    const bg = new Batch();
    bg.box(-0.8, 0.8, 0.4, 0.46, -0.22, 0.22, PAL.wood.color);
    bg.box(-0.8, 0.8, 0.54, 0.86, -0.26, -0.2, PAL.wood.color);
    for (const sx of [-0.66, 0.66]) bg.box(sx - 0.04, sx + 0.04, 0, 0.86, -0.24, 0.2, PAL.woodD.color);
    const geo = bg.build(); geo.rotateY(ry); geo.translate(x, y, z);
    st.list.push(geo);
  }

  // 6 học sinh nhỏ rải dọc mép lối chính & đường dạo hồ (né tim đường ≥ 2,0 m)
  const kidCols = [
    [PAL.rubikR.color, PAL.rubikY.color],
    [PAL.rubikB.color, PAL.flowerPink.color],
    [PAL.shutter.color, PAL.rubikO.color],
    [AMETHYST, PAL.rubikB.color],
    [PAL.rubikY.color, PAL.rubikR.color],
    [PAL.rubikO.color, PAL.shutter.color],
  ];
  for (let k = 0; k < 6; k++) {
    const idx = 5 + k * 8;
    const [pu, pv] = pathPts[Math.min(pathPts.length - 2, idx)];
    const [pu1, pv1] = pathPts[Math.min(pathPts.length - 1, idx + 1)];
    const du = pu1 - pu, dv = pv1 - pv, L = Math.hypot(du, dv) || 1, sd = k % 2 ? 1 : -1;
    const u = pu - (dv / L) * 2.25 * sd, v = pv + (du / L) * 2.25 * sd;
    const [x, z] = toWorld(u, v);
    const ry = Math.atan2(dv, du) + (k % 2 ? 0.5 : -2.6);
    addKid(st, x, H(u, v), z, ry, kidCols[k][0], kidCols[k][1]);
  }

  // Gộp & add vào group g (tối đa 7 mesh mới)
  const groundMat = matV().clone();
  groundMat.polygonOffset = true;
  groundMat.polygonOffsetFactor = -1;
  groundMat.polygonOffsetUnits = -1;
  const mGround = new THREE.Mesh(ground.build(), groundMat);
  mGround.name = 'acad-forest-plus-grass-patches';
  mGround.receiveShadow = true;
  mGround.castShadow = false;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'acad-forest-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-forest-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  const mushMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const parts = [
    mGround,
    mStatic,
    mGlow,
    makeInst(treeProto(), trees, 1.6, 'acad-forest-plus-trees', false),
    makeInst(bushProto(), bushes, 0.65, 'acad-forest-plus-bushes', false),
    makeInst(denseFernProto(), ferns, 0.5, 'acad-forest-plus-ferns', true),
    makeInst(lavenderFlowerProto(), flowers, 0.4, 'acad-forest-plus-flowers', true),
    makeInst(heroMushroomProto(), mushrooms, 0.35, 'acad-forest-plus-flower-mushrooms', true, mushMat),
  ].filter(Boolean);
  g.add(...parts);
}
