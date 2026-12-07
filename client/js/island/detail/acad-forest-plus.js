// detail/acad-forest-plus.js — Lớp bổ sung mật độ đợt 2 (vòng 2) cho Rừng Phép Thuật (acad-forest).
// Tán cây low-poly đa tầng 2–3 tông đúng tỉ lệ màu concept (~45% xanh lục/xô thơm, 30% tím/oải hương, 15% hồng phấn, 10% lam/mơ ấm),
// nền cỏ nắng sáng nhiều lớp (không đĩa tối), cụm dương xỉ/hoa dại/oải hương/nấm dịu sáng, pha lê ven lối + ven hồ, ghế hồ & 6 học sinh.
import * as THREE from 'three';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { FOREST, CLIFF, lakeAt, forestDist, toWorld } from '../academy/plan.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const LAVENDER = PAL.flowerPink.color.clone().lerp(PAL.rubikB.color, 0.32);
const SAGE = PAL.leaf.color.clone().lerp(PAL.stoneCreamL.color, 0.34);
const ICE_BLUE = PAL.glass.color.clone().lerp(PAL.rubikB.color, 0.28);
const SOFT_ROSE = PAL.flowerPink.color.clone().lerp(PAL.stoneCreamL.color, 0.24);
const APRICOT = PAL.rubikO.color.clone().lerp(PAL.stoneCream.color, 0.28);
const CYAN_CRYSTAL = PAL.glass.color.clone().lerp(PAL.rubikB.color, 0.45);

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
  // Thân phân nhánh nhẹ + tán low-poly Icosahedron 3 tầng sáng-vừa-tối (nhân instanceColor, bỏ kiểu kẹo mút)
  const bark = PAL.woodD.color;
  const barkL = shade('wood', 0.9);
  const cTop = shade('stoneCreamL', 1.1);
  const cMid = shade('stoneCream', 0.98);
  const cLow = shade('stoneWarm', 0.84);
  b.cyl(0, 0, 0, 0.24, 2.55, bark, 6, 0.14);
  b.add(new THREE.CylinderGeometry(0.08, 0.12, 1.05, 5), barkL, 0.34, 2.15, -0.12, 0, 0, -0.58);
  b.add(new THREE.CylinderGeometry(0.07, 0.11, 0.95, 5), barkL, -0.32, 2.0, 0.18, 0.2, 0, 0.56);
  b.add(new THREE.IcosahedronGeometry(1.36, 0), cMid, 0, 3.15, 0, 0.25, 0.12, 0, 1.18, 0.84, 1.15);
  b.add(new THREE.IcosahedronGeometry(1.02, 0), cTop, 0.72, 3.62, -0.42, 1.1, 0, 0.18, 1.1, 0.82, 1.05);
  b.add(new THREE.IcosahedronGeometry(0.95, 0), cLow, -0.7, 2.88, 0.48, 2.1, -0.15, 0, 1.08, 0.78, 1.05);
  b.add(new THREE.IcosahedronGeometry(0.76, 0), cTop, -0.15, 3.92, 0.22, 0.7, 0, -0.1, 1.0, 0.76, 0.98);
  return b.build();
}

function bushProto() {
  const b = new Batch();
  const c1 = shade('stoneCreamL', 1.04);
  const c2 = shade('stoneCream', 0.9);
  b.add(new THREE.IcosahedronGeometry(0.54, 0), c2, 0, 0.34, 0, 0.2, 0, 0, 1.28, 0.74, 1.2);
  b.add(new THREE.IcosahedronGeometry(0.38, 0), c1, 0.34, 0.28, 0.22, 0.9, 0, 0, 1.1, 0.72, 1.08);
  b.add(new THREE.IcosahedronGeometry(0.34, 0), c1, -0.32, 0.26, -0.22, 1.7, 0, 0, 1.05, 0.68, 1.05);
  return b.build();
}

function denseFernProto() {
  const b = new Batch();
  for (let i = 0; i < 9; i++) {
    const a = i * (Math.PI * 2 / 9) + 0.15;
    const c = i % 3 === 0 ? PAL.grass.color : i % 3 === 1 ? PAL.leaf.color : PAL.grassD.color;
    const dx = Math.cos(a) * 0.24, dz = Math.sin(a) * 0.24;
    b.add(new THREE.ConeGeometry(0.12, 0.56, 4), c, dx, 0.21, dz, -a + Math.PI / 2, 0, -0.96, 0.52, 1.0, 1.0);
  }
  return b.build();
}

function wildflowerProto() {
  const b = new Batch();
  const stem = PAL.grassD.color;
  const top = shade('stoneCreamL', 1.06);
  // Cụm hoa đồng cỏ 5 bông cao vừa + lá xanh (nhân với instanceColor)
  b.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0, 0.08, 0, 0.4, 0, 0, 1.35, 0.45, 1.3);
  for (let i = 0; i < 5; i++) {
    const a = i * (Math.PI * 2 / 5), r = i === 0 ? 0.03 : 0.17;
    const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    const h = 0.2 + (i % 2) * 0.09;
    b.cyl(dx, 0, dz, 0.022, h, stem, 4);
    b.add(new THREE.OctahedronGeometry(0.08, 0), top, dx, h + 0.05, dz, i * 0.7, 0, 0, 0.9, 1.3, 0.9);
  }
  return b.build();
}

function heroMushroomProto() {
  const b = new Batch();
  const cap = shade('stoneCreamL', 1.08);
  const stem = PAL.stoneCreamL.color;
  for (const [dx, dz, h, r, tilt] of [
    [0, 0, 0.42, 0.21, 0.06],
    [-0.16, 0.11, 0.26, 0.13, -0.14],
    [0.15, -0.1, 0.22, 0.11, 0.15],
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
  b.cone(x, y + 1.48, z, 0.24, 0.26, robeCol, 7);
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

export function* buildForestPlusSteps(ctx, g, { H, pathPts, pathDist, lakeR, cliffD, treeSpots }) {
  let seed = 8191;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const FL = FOREST.lake;
  const [gu, gv] = FOREST.gate;

  const st = new Batch();
  const gl = new Batch();
  const ground = new Batch();

  // 1. Mảng cỏ nắng sáng & dải cát mịn ven lối mòn (cụm đĩa 10 cạnh đồng điệu, cao 2,4 cm, polygonOffset, noCollide)
  // Dùng sắc độ hài hoà (grass, meadow, shade nhẹ) để nền mượt tự nhiên, không lộ ranh đa giác gắt
  const addPatch = (u, v, rx, rz, col) => {
    const [x, z] = toWorld(u, v), y = H(u, v);
    if (y < 1.5) return;
    ground.add(new THREE.CylinderGeometry(1, 1, 0.02, 10), col, x, y + 0.014, z, rnd() * Math.PI, 0, 0, rx, 1, rz);
  };
  const brightCols = [PAL.grass.color, PAL.meadow.color, shade('grass', 1.08), PAL.grass.color.clone().lerp(PAL.meadow.color, 0.45)];
  for (let i = 1; i < pathPts.length - 1; i += 2) {
    const [pu, pv] = pathPts[i];
    const sd = i % 4 ? 1 : -1;
    addPatch(pu + sd * 2.2, pv + (rnd() - 0.5) * 1.4, 2.2 + rnd() * 1.2, 1.8 + rnd() * 1.0, PAL.path.color.clone().lerp(PAL.meadow.color, 0.65));
    addPatch(pu + sd * (5.2 + rnd() * 4.2), pv + (rnd() - 0.5) * 3.0, 3.8 + rnd() * 2.2, 3.0 + rnd() * 1.8, brightCols[i % brightCols.length]);
    addPatch(pu - sd * (5.8 + rnd() * 4.4), pv + (rnd() - 0.5) * 3.2, 4.0 + rnd() * 2.4, 3.1 + rnd() * 1.8, brightCols[(i + 1) % brightCols.length]);
  }
  for (let k = 0; k < 24; k++) {
    const a = k * (Math.PI * 2 / 24) + 0.1;
    const r = FL.ring + 5.5 + (k % 3) * 6.5;
    const [u, v] = lakeAt(a, r);
    if (cliffD(u, v) < CLIFF.cr + 4 || forestDist(u, v) > -10) continue;
    addPatch(u, v, 3.8 + rnd() * 2.2, 3.0 + rnd() * 1.8, brightCols[k % brightCols.length]);
  }
  yield;

  // 2. Cây tán low-poly đúng tỉ lệ màu concept (45% xanh/xô thơm, 30% tím/oải hương, 15% hồng phấn, 10% lam/mơ ấm)
  // Đặt cách đường mòn ≥ 5,5 m để giữ đường dạo thoáng sáng như ground-sau-a & top-sau-a
  const trees = [];
  const treeCols = [
    // 9 xanh/xô thơm (45%)
    PAL.leaf.color, PAL.leaf.color, PAL.grass.color, PAL.grass.color, SAGE, SAGE, PAL.shutter.color, PAL.leaf.color, SAGE,
    // 6 tím/oải hương (30%)
    AMETHYST, AMETHYST, LAVENDER, LAVENDER, AMETHYST, PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.55),
    // 3 hồng phấn (15%)
    PAL.flowerPink.color, PAL.flowerPink.color, SOFT_ROSE,
    // 2 lam băng / mơ ấm nhấn (10%)
    ICE_BLUE, APRICOT,
  ];
  const placedUV = treeSpots.map(p => [...p]);
  const farEnough = (u, v, minD) => {
    for (const [pu, pv] of placedUV) if ((pu - u) ** 2 + (pv - v) ** 2 < minD * minD) return false;
    return true;
  };
  // Cây lớn khung cảnh ven đường mòn (giống các cây lớn 2 bên khung hình ground-sau-a, tránh u=-33..-35,v=-296..-315 giữa lối)
  const heroSpots = [
    [-20, -276, 1.75, PAL.flowerPink.color],
    [-46, -278, 1.65, SAGE],
    [-21, -304, 1.6, AMETHYST],
    [-45, -306, 1.65, SOFT_ROSE],
    [-21, -334, 1.7, PAL.leaf.color],
    [-46, -338, 1.6, ICE_BLUE],
  ];
  for (const [u, v, sc, col] of heroSpots) {
    const y = H(u, v);
    if (y < 1.8) continue;
    placedUV.push([u, v]);
    const [x, z] = toWorld(u, v);
    trees.push([x, y - 0.14, z, rnd() * Math.PI * 2, sc, col]);
  }
  for (let k = 0; k < 340 && trees.length < 44; k++) {
    const a = rnd() * Math.PI * 2;
    const r = k < 150 ? (FL.ring + 7.5 + rnd() * 52) : (22 + rnd() * (FOREST.r - 36));
    const u = k < 150 ? FL.u + Math.cos(a) * r : -66 + rnd() * 62;
    const v = k < 150 ? FL.v + Math.sin(a) * r : -262 - rnd() * 145;
    if (forestDist(u, v) > -13 || pathDist(u, v) < 5.5 || lakeR(u, v) < FL.ring + 5.5 || cliffD(u, v) < CLIFF.cr + 5) continue;
    if (Math.hypot(u - gu, v - gv) < 9.0) continue;
    const y = H(u, v);
    if (y < 1.8 || !farEnough(u, v, 5.2)) continue;
    placedUV.push([u, v]);
    const [x, z] = toWorld(u, v);
    const sc = 0.92 + rnd() * 0.62;
    trees.push([x, y - 0.14, z, rnd() * Math.PI * 2, sc, treeCols[trees.length % treeCols.length]]);
  }
  yield;

  // 3. Bụi cây tán thấp (24 bụi InstancedMesh — màu xanh/tím dịu)
  const bushes = [];
  const bushCols = [PAL.leaf.color, PAL.grass.color, SAGE, AMETHYST, PAL.shutter.color];
  for (let k = 0; k < 140 && bushes.length < 24; k++) {
    const u = -64 + rnd() * 60, v = -262 - rnd() * 140;
    if (forestDist(u, v) > -11 || pathDist(u, v) < 3.6 || lakeR(u, v) < FL.ring + 4.0 || cliffD(u, v) < CLIFF.cr + 4) continue;
    const y = H(u, v);
    if (y < 1.7) continue;
    const [x, z] = toWorld(u, v);
    bushes.push([x, y - 0.04, z, rnd() * 6.28, 0.8 + rnd() * 0.5, bushCols[bushes.length % bushCols.length]]);
  }

  // 4. Dương xỉ xoè xanh dọc lối mòn & quanh gốc cây (80 cụm, noCollide)
  const ferns = [];
  for (let k = 0; k < 240 && ferns.length < 80; k++) {
    let u, v;
    if (k < 100) {
      const [pu, pv] = pathPts[2 + (k % (pathPts.length - 4))];
      const sd = k % 2 ? 1 : -1;
      u = pu + sd * (2.6 + rnd() * 5.0);
      v = pv + (rnd() - 0.5) * 3.6;
    } else {
      const a = rnd() * 6.28, r = FL.ring + 3.4 + rnd() * 50;
      [u, v] = lakeAt(a, r);
    }
    if (forestDist(u, v) > -9 || pathDist(u, v) < 2.2 || lakeR(u, v) < FL.r + 2.0 || cliffD(u, v) < CLIFF.cr + 3.5) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    ferns.push([x, y - 0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.5]);
  }

  // 5. Cụm hoa đồng cỏ đa sắc (oải hương, vàng, hồng, đỏ, lam — 90 cụm, noCollide)
  const flowers = [];
  const flCols = [AMETHYST, LAVENDER, PAL.flowerPink.color, PAL.flowerYellow.color, PAL.flowerRed.color, ICE_BLUE];
  for (let k = 0; k < 220 && flowers.length < 90; k++) {
    let u, v;
    if (k < 120) {
      const [pu, pv] = pathPts[2 + (k % (pathPts.length - 4))];
      const sd = k % 2 ? 1 : -1;
      u = pu + sd * (2.2 + rnd() * 4.2);
      v = pv + (rnd() - 0.5) * 3.2;
    } else {
      const [tu, tv] = placedUV[k % placedUV.length];
      const a = rnd() * 6.28, r = 1.6 + rnd() * 2.5;
      u = tu + Math.cos(a) * r;
      v = tv + Math.sin(a) * r;
    }
    if (forestDist(u, v) > -9 || pathDist(u, v) < 1.9 || lakeR(u, v) < FL.r + 1.5 || cliffD(u, v) < CLIFF.cr + 3.5) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y - 0.01, z, rnd() * 6.28, 0.85 + rnd() * 0.5, flCols[flowers.length % flCols.length]]);
  }
  yield;

  // 6. Nấm phát sáng dịu quanh gốc cây & mép đường (36 cụm, noCollide, dùng toon emissive dịu)
  const mushCols = [AMETHYST, CYAN_CRYSTAL, PAL.flowerPink.color, PAL.rubikB.color];
  const mushrooms = [];
  for (let k = 0; k < 100 && mushrooms.length < 36; k++) {
    let u, v;
    if (k < 48) {
      const [pu, pv] = pathPts[2 + (k % (pathPts.length - 4))];
      const sd = k % 2 ? 1 : -1;
      u = pu + sd * (2.6 + rnd() * 4.2);
      v = pv + (rnd() - 0.5) * 3.2;
    } else {
      const [tu, tv] = placedUV[k % placedUV.length];
      const a = rnd() * 6.28, r = 1.5 + rnd() * 2.4;
      u = tu + Math.cos(a) * r;
      v = tv + Math.sin(a) * r;
    }
    if (forestDist(u, v) > -9 || pathDist(u, v) < 2.4 || lakeR(u, v) < FL.r + 2.0 || cliffD(u, v) < CLIFF.cr + 3.5) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    mushrooms.push([x, y - 0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.55, mushCols[mushrooms.length % mushCols.length]]);
  }

  // 7. Cụm đá pha lê lớn đa sắc ven đường & bờ hồ (16 cụm nổi bật từ góc top như top-sau-a)
  const crysCols = [AMETHYST, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikR.color, CYAN_CRYSTAL];
  const extraCrystals = [
    [-24.2, -268], [-41.8, -280], [-22.5, -296], [-44.5, -310],
    [-24.0, -322], [-39.0, -330], [-24.5, -339], [-43.0, -342],
    [-31.2, -270], [-37.5, -292], [-30.0, -315], [-38.2, -336],
    [-16.0, -305], [-14.0, -325], [-18.0, -345], [-26.0, -352],
    lakeAt(-0.1, FL.ring + 3.6), lakeAt(0.65, FL.ring + 3.7),
    lakeAt(1.3, FL.ring + 3.6), lakeAt(2.1, FL.ring + 3.8),
  ];
  extraCrystals.forEach(([u, v], i) => {
    const y = H(u, v);
    if (y < 1.5) return;
    const [x, z] = toWorld(u, v);
    const sc = 1.35 + (i % 3) * 0.28;
    const cMain = crysCols[i % crysCols.length], cSub = crysCols[(i + 2) % crysCols.length];
    st.add(new THREE.DodecahedronGeometry(0.42 * sc, 0), PAL.rockSea.color, x, y + 0.14 * sc, z, i * 0.8, 0, 0, 1.25, 0.62, 1.25);
    gl.add(new THREE.OctahedronGeometry(0.27 * sc, 0), cMain, x, y + 0.68 * sc, z, i * 0.6, 0.1, 0, 0.8, 2.2, 0.8);
    gl.add(new THREE.OctahedronGeometry(0.2 * sc, 0), cSub, x + 0.25 * sc, y + 0.46 * sc, z - 0.14 * sc, i + 1.1, 0, -0.34, 0.74, 1.7, 0.74);
    gl.add(new THREE.OctahedronGeometry(0.17 * sc, 0), cMain, x - 0.21 * sc, y + 0.4 * sc, z + 0.16 * sc, i + 2.2, -0.26, 0.3, 0.72, 1.55, 0.72);
  });

  // 8 chậu hoa đá, 8 khúc gỗ rêu, 4 ghế hồ & 6 học sinh
  for (let k = 0; k < 8; k++) {
    const [pu, pv] = pathPts[6 + k * 5];
    const sd = k % 2 ? -1 : 1;
    const u = pu + sd * 3.05, v = pv;
    const [x, z] = toWorld(u, v);
    addPlanter(st, x, H(u, v), z);
  }
  for (let k = 0; k < 8; k++) {
    const [pu, pv] = pathPts[4 + k * 6];
    const sd = k % 2 ? 1 : -1;
    const u = pu + sd * (4.2 + rnd() * 2.5), v = pv + (rnd() - 0.5) * 2.0;
    const [x, z] = toWorld(u, v), y = H(u, v);
    if (y < 1.6 || pathDist(u, v) < 3.6) continue;
    const logG = new Batch();
    logG.add(new THREE.CylinderGeometry(0.2, 0.24, 1.8, 7).rotateZ(Math.PI / 2), PAL.woodD.color, 0, 0.18, 0);
    logG.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.grassD.color, -0.3, 0.32, 0.05, 0.4, 0, 0, 1.4, 0.45, 0.8);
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
  yield;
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

  const groundMat = matV().userData._patch || (matV().userData._patch = (() => {
    const m = matV().clone();
    m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
    m.userData.shared = true;
    return m;
  })());
  const mGround = new THREE.Mesh(yield* ground.buildSteps(180), groundMat);
  mGround.name = 'acad-forest-plus-grass-patches';
  mGround.receiveShadow = true;
  mGround.castShadow = false;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;
  yield;

  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-forest-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(180), toon('#ffffff', { vertexColors: true, emissive: '#765cc4', emissiveIntensity: 0.35 }));
  mGlow.name = 'acad-forest-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  yield;
  const mushMat = toon('#ffffff', { vertexColors: true, emissive: '#6448b8', emissiveIntensity: 0.3 });
  const parts = [mGround, mStatic, mGlow];
  for (const args of [
    [treeProto(), trees, 1.8, 'acad-forest-plus-trees', false],
    [bushProto(), bushes, 0.65, 'acad-forest-plus-bushes', false],
    [denseFernProto(), ferns, 0.5, 'acad-forest-plus-ferns', true],
    [wildflowerProto(), flowers, 0.4, 'acad-forest-plus-flowers', true],
    [heroMushroomProto(), mushrooms, 0.35, 'acad-forest-plus-flower-mushrooms', true, mushMat],
  ]) { const m = makeInst(...args); if (m) parts.push(m); yield; }
  g.add(...parts);
}
export function buildForestPlus(ctx, g, opt) { for (const _ of buildForestPlusSteps(ctx, g, opt)); }
