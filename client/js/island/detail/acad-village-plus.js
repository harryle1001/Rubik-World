// detail/acad-village-plus.js — Lớp bổ sung mật độ đợt 2 cho Làng Phù Thuỷ Nhỏ (acad-village).
// Tuyệt đối giữ trống Lô 0 (u: 143..177, v: 34..54.4) và đường làng (u: 137.4..141.6).
// Thêm vào cùng Group 'acad-village-detail': sân lát đá quanh giếng & chợ, luống vườn rau/hoa, thêm quầy chợ,
// đèn lồng đường làng, ghế gỗ, thùng/kiện hàng, cây/bụi/hoa rực rỡ, học sinh/dân làng.
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade, roofRise } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { VILLAGE as V, toWorld } from '../academy/plan.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);

function makeInst(geo, items, itemR, name, noCollide = false) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, matV(), items.length);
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
  const cTop = shade('stoneCreamL', 1.05);
  const cMid = shade('stoneCream', 0.94);
  b.cyl(0, 0, 0, 0.22, 2.0, PAL.woodD.color, 6, 0.14);
  b.add(new THREE.DodecahedronGeometry(1.18, 0), cTop, 0, 2.55, 0, 0.3, 0, 0, 1.12, 0.9, 1.12);
  b.add(new THREE.DodecahedronGeometry(0.84, 0), cMid, 0.62, 2.95, -0.38, 1.1, 0, 0, 1.05, 0.85, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.78, 0), cTop, -0.58, 2.8, 0.42, 2.1, 0, 0, 1.0, 0.85, 1.0);
  return b.build();
}

function bushProto() {
  const b = new Batch();
  const c1 = shade('stoneCreamL', 1.02);
  const c2 = shade('stoneCream', 0.9);
  b.add(new THREE.DodecahedronGeometry(0.5, 0), c2, 0, 0.3, 0, 0.2, 0, 0, 1.2, 0.78, 1.15);
  b.add(new THREE.DodecahedronGeometry(0.36, 0), c1, 0.3, 0.24, 0.18, 0.9, 0, 0, 1.1, 0.72, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.32, 0), c1, -0.28, 0.22, -0.2, 1.7, 0, 0, 1.05, 0.7, 1.05);
  return b.build();
}

function flowerStoneProto() {
  const b = new Batch();
  // Cụm hoa dại + đá cuội nhỏ (noCollide)
  b.add(new THREE.DodecahedronGeometry(0.18, 0), PAL.stoneWarm.color, -0.14, 0.06, 0.08, 0.3, 0, 0, 1.2, 0.65, 1.1);
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.leaf.color, 0.08, 0.12, -0.02, 0.8, 0, 0, 1.25, 0.55, 1.15);
  const fCols = [PAL.flowerRed.color, PAL.flowerYellow.color, PAL.flowerPink.color, AMETHYST, PAL.flowerWhite.color];
  for (let i = 0; i < 5; i++) {
    const a = i * (Math.PI * 2 / 5);
    b.cyl(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18, 0.02, 0.24, PAL.grassD.color, 4);
    b.add(new THREE.OctahedronGeometry(0.075, 0), fCols[i], Math.cos(a) * 0.18, 0.26, Math.sin(a) * 0.18);
  }
  return b.build();
}

function benchProto() {
  const b = new Batch();
  b.box(-0.8, 0.8, 0.4, 0.46, -0.22, 0.22, PAL.wood.color);
  b.box(-0.8, 0.8, 0.54, 0.86, -0.26, -0.2, PAL.wood.color);
  for (const sx of [-0.66, 0.66]) {
    b.box(sx - 0.04, sx + 0.04, 0, 0.86, -0.24, 0.2, PAL.woodD.color);
  }
  return b.build();
}

function crateBarrelProto() {
  const b = new Batch();
  // Thùng gỗ + thùng rượu đai sắt ghép nhóm gọn
  b.box(-0.42, 0.22, 0, 0.62, -0.32, 0.32, PAL.wood.color);
  b.box(-0.44, 0.24, 0.26, 0.34, -0.34, 0.34, PAL.woodD.color);
  b.cyl(0.42, 0, 0.06, 0.28, 0.72, PAL.woodD.color, 8, 0.25);
  b.cyl(0.42, 0.2, 0.06, 0.295, 0.05, PAL.iron.color, 8);
  b.cyl(0.42, 0.52, 0.06, 0.295, 0.05, PAL.iron.color, 8);
  return b.build();
}

function addGardenBed(st, x, y, z, w, d, ry = 0) {
  const sub = new Batch();
  sub.box(-w / 2 - 0.12, w / 2 + 0.12, 0, 0.28, -d / 2 - 0.12, d / 2 + 0.12, PAL.woodD.color);
  sub.box(-w / 2, w / 2, 0.24, 0.32, -d / 2, d / 2, PAL.soil.color);
  const nx = Math.max(2, Math.round(w / 0.75)), nz = Math.max(2, Math.round(d / 0.7));
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const px = -w / 2 + 0.38 + ix * ((w - 0.76) / Math.max(1, nx - 1));
      const pz = -d / 2 + 0.35 + iz * ((d - 0.7) / Math.max(1, nz - 1));
      const leafC = (ix + iz) % 2 ? PAL.leaf.color : PAL.grass.color;
      sub.add(new THREE.DodecahedronGeometry(0.18, 0), leafC, px, 0.42, pz, ix + iz, 0, 0, 1.1, 0.75, 1.1);
      if ((ix + iz) % 3 === 0) {
        const accent = (ix % 2 ? PAL.rubikO.color : PAL.flowerRed.color);
        sub.add(new THREE.OctahedronGeometry(0.1, 0), accent, px, 0.52, pz);
      } else if ((ix + iz) % 3 === 1) {
        sub.add(new THREE.OctahedronGeometry(0.08, 0), PAL.flowerYellow.color, px + 0.05, 0.55, pz);
      }
    }
  }
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z);
  st.list.push(geo);
}

function addMarketStall(st, x, y, z, ry, stripeCol) {
  const sub = new Batch();
  sub.box(-1.3, 1.3, 0, 0.86, -0.68, 0.68, PAL.woodD.color);
  sub.box(-1.36, 1.36, 0.86, 0.94, -0.74, 0.74, PAL.wood.color);
  for (const sx of [-1.22, 1.22]) for (const sz of [-0.62, 0.62]) {
    sub.box(sx - 0.05, sx + 0.05, 0.94, 2.18, sz - 0.05, sz + 0.05, PAL.woodD.color);
  }
  for (let i = 0; i < 5; i++) {
    const sx = -1.08 + i * 0.54, c = i % 2 ? PAL.stoneCreamL.color : stripeCol;
    sub.add(new THREE.BoxGeometry(0.55, 0.07, 1.72), c, sx, 2.28, 0.04, 0, 0.16, 0);
  }
  for (const [bx, bz, fc] of [[-0.78, 0.1, PAL.rubikR.color], [0, 0.12, PAL.rubikY.color], [0.78, 0.08, PAL.rubikO.color]]) {
    sub.box(bx - 0.28, bx + 0.28, 0.94, 1.12, bz - 0.22, bz + 0.22, PAL.wood.color);
    sub.add(new THREE.DodecahedronGeometry(0.14, 0), fc, bx, 1.16, bz, 0.3, 0, 0, 1.2, 0.7, 1.0);
  }
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z);
  st.list.push(geo);
}

function addLanternPost(st, gl, x, y, z, armAngle = 0) {
  const ax = Math.sin(armAngle) * 0.42, az = Math.cos(armAngle) * 0.42;
  st.box(x - 0.14, x + 0.14, y - 0.05, y + 0.24, z - 0.14, z + 0.14, PAL.stoneWarm.color);
  st.cyl(x, y + 0.2, z, 0.07, 2.4, PAL.iron.color, 6, 0.055);
  st.add(new THREE.BoxGeometry(0.07, 0.07, 0.56), PAL.iron.color, x + ax * 0.5, y + 2.52, z + az * 0.5, armAngle);
  st.cone(x + ax, y + 2.34, z + az, 0.17, 0.14, PAL.brass.color, 6);
  gl.cyl(x + ax, y + 2.04, z + az, 0.11, 0.28, PAL.lampGlow.color, 6);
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

export function buildVillagePlus(ctx, g, { hAt }) {
  let seed = 4397;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const st = new Batch();
  const gl = new Batch();
  const ground = new Batch();

  // 1. Mảng mặt đất màu (noCollide, cao 2,5 cm, polygonOffset):
  //    - Sân lát đá quanh giếng (133,4, 51,8) & cụm quầy chợ phía bắc đường làng
  //    - Lối lát đá cuội dẫn tới 3 nhà gỗ phía tây (v = 25,2) và phía bắc (u = 131)
  //    - Thảm cỏ xanh tươi/hoa quanh rìa thảo nguyên tây & bờ bắc
  {
    const [wx, wz] = toWorld(133.4, 51.8), wy = hAt(133.4, 51.8);
    ground.add(new THREE.CylinderGeometry(7.2, 7.2, 0.03, 12), PAL.path.color, wx, wy + 0.025, wz, 0, 0, 0, 1.35, 1, 0.75);
    ground.add(new THREE.CylinderGeometry(5.6, 5.6, 0.032, 12), PAL.stoneWarmL.color, wx, wy + 0.027, wz, 0, 0, 0, 1.2, 1, 0.68);
  }
  // Lối đá nối mặt đường tới các nhà gỗ thảo nguyên tây & bắc
  for (const [u0, v0, u1, v1, col] of [
    [139.5, 29.0, 171.5, 31.8, PAL.path.color],
    [131.5, 36.5, 137.4, 41.5, PAL.path.color],
    [131.5, 62.0, 137.4, 78.5, PAL.path.color],
    [143.0, 55.6, 173.0, 58.8, PAL.stoneWarmL.color], // ngõ lát đá giữa Lô 0 - Lô 1
    [143.0, 81.6, 173.0, 84.8, PAL.stoneWarmL.color], // ngõ giữa Lô 1 - Lô 2
  ]) {
    const [x0, z0] = toWorld(u0, v0), [x1, z1] = toWorld(u1, v1);
    const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, ym = hAt((u0 + u1) / 2, (v0 + v1) / 2);
    ground.box(Math.min(x0, x1), Math.max(x0, x1), ym + 0.01, ym + 0.032, Math.min(z0, z1), Math.max(z0, z1), col);
  }
  // Mảng cỏ tươi & cỏ thảo nguyên (tránh Lô 0)
  for (const [u, v, rx, rz, col] of [
    [152, 19, 6.2, 5.5, PAL.grass.color],
    [168, 21, 5.8, 5.2, PAL.meadow.color],
    [131, 27, 5.5, 5.0, PAL.grass.color],
    [127, 46, 6.0, 4.5, PAL.grassD.color],
    [127, 68, 6.5, 5.0, PAL.grass.color],
    [181, 44, 6.8, 4.2, PAL.grass.color],
    [181, 68, 7.2, 4.5, PAL.meadow.color],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    ground.add(new THREE.CylinderGeometry(1, 1, 0.025, 8), col, x, y + 0.02, z, rnd() * 3.14, 0, 0, rx, 1, rz);
  }

  // 2. Thêm 4 quầy chợ (kết hợp 4 quầy cũ → 8 quầy chợ nhộn nhịp như concept)
  const extraStalls = [
    [134.2, 61.5, 0, PAL.rubikY.color],
    [134.2, 41.8, 0, PAL.shutter.color],
    [161.2, 57.2, -Math.PI / 2, PAL.rubikB.color],
    [148.5, 83.2, -Math.PI / 2, PAL.rubikR.color],
  ];
  for (const [u, v, ry, col] of extraStalls) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    addMarketStall(st, x, y, z, ry, col);
  }

  // 3. Mười hai luống vườn rau & hoa gỗ cạnh các nhà gỗ, ven thảo nguyên tây & sau các lô
  const gardenSpots = [
    [148.5, 20.4, 2.8, 1.5, Math.PI / 2],
    [159.0, 20.4, 2.8, 1.5, Math.PI / 2],
    [169.5, 20.4, 2.8, 1.5, Math.PI / 2],
    [146.5, 30.8, 2.6, 1.3, Math.PI / 2],
    [156.5, 30.8, 2.6, 1.3, Math.PI / 2],
    [166.5, 30.8, 2.6, 1.3, Math.PI / 2],
    [126.2, 39.2, 3.0, 1.5, 0],
    [126.2, 64.5, 3.0, 1.5, 0],
    [126.2, 76.0, 3.0, 1.5, 0],
    [180.5, 42.0, 3.4, 1.6, 0],
    [180.5, 68.0, 3.4, 1.6, 0],
    [180.5, 55.0, 3.0, 1.5, 0],
  ];
  for (const [u, v, w, d, ry] of gardenSpots) {
    const y = hAt(u, v);
    if (y < 2.8) continue;
    const [x, z] = toWorld(u, v);
    addGardenBed(st, x, y, z, w, d, ry);
  }

  // 4. Mười cột đèn lồng dọc đường làng, quanh sân giếng & đầu ngõ
  for (const [u, v, ang] of [
    [136.8, 32.0, 0], [136.8, 44.0, 0], [136.8, 56.0, 0], [136.8, 68.0, 0], [136.8, 82.0, 0],
    [142.2, 31.5, Math.PI], [142.2, 56.8, Math.PI], [142.2, 83.2, Math.PI],
    [131.5, 49.0, Math.PI / 2], [131.5, 54.6, -Math.PI / 2],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    addLanternPost(st, gl, x, y, z, ang);
  }

  // 5. Sáu học sinh / cư dân nhỏ đứng rải quanh giếng, quầy chợ & đường làng (né tim đường & Lô 0)
  const kidSpots = [
    [135.2, 51.8, Math.PI, PAL.rubikR.color, PAL.rubikY.color],
    [134.8, 48.2, 0.4, PAL.rubikB.color, PAL.rubikR.color],
    [136.4, 37.5, 0.1, PAL.shutter.color, PAL.rubikO.color],
    [144.8, 56.2, -1.2, AMETHYST, PAL.rubikY.color],
    [151.0, 56.2, -1.6, PAL.rubikO.color, PAL.rubikB.color],
    [142.4, 29.8, 1.4, PAL.rubikY.color, PAL.rubikR.color],
  ];
  for (const [u, v, ry, rc, bc] of kidSpots) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    addKid(st, x, y, z, ry, rc, bc);
  }

  // 6. Ghế gỗ (10 ghế InstancedMesh quanh giếng, ven đường & thảo nguyên tây)
  const benches = [];
  for (const [u, v, ry] of [
    [131.2, 51.8, 0], [135.5, 49.4, Math.PI], [135.5, 54.2, Math.PI],
    [136.6, 35.0, Math.PI], [136.6, 59.5, Math.PI], [136.6, 71.5, Math.PI],
    [142.4, 36.2, -Math.PI / 2], [142.4, 62.5, -Math.PI / 2],
    [148.5, 28.4, Math.PI / 2], [169.5, 28.4, Math.PI / 2],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    benches.push([x, y, z, ry, 1.0]);
  }

  // 7. Thùng gỗ & thùng rượu (14 cụm cạnh quầy chợ & hiên nhà gỗ)
  const crates = [];
  for (const [u, v, ry] of [
    [133.2, 45.2, 0.2], [133.2, 58.6, -0.3], [133.0, 62.8, 0.5], [133.0, 40.6, -0.2],
    [145.0, 55.6, 0.1], [155.0, 58.6, 0.8], [162.8, 55.8, -0.4], [147.2, 81.8, 0.3],
    [146.2, 26.8, 0], [156.8, 26.8, 0.4], [167.2, 26.8, -0.2], [132.4, 37.2, 0.6],
    [132.4, 66.5, -0.5], [132.4, 78.0, 0.1],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    crates.push([x, y, z, ry, 1.0]);
  }

  // 8. Cây tán màu quanh rìa làng (26 cây InstancedMesh — ngoài Lô 0..4 & đường)
  const trees = [];
  const treeCols = [PAL.leaf.color, PAL.rubikO.color, AMETHYST, PAL.grass.color, PAL.shutter.color, PAL.flowerPink.color];
  const treeSpots = [
    [143, 18], [153, 17], [163, 17], [174, 18], [181, 23],
    [136, 22], [128, 26], [124, 34], [123, 45], [123, 56],
    [123, 70], [124, 83], [126, 94], [183, 35], [184, 52],
    [183, 62], [184, 78], [183, 92], [184, 108], [183, 124],
    [130, 105], [130, 120], [130, 136], [146, 163], [164, 163], [178, 160],
  ];
  treeSpots.forEach(([u, v], i) => {
    const y = hAt(u, v);
    if (y < 2.0) return;
    const [x, z] = toWorld(u, v);
    trees.push([x, y - 0.12, z, rnd() * 6.28, 0.85 + (i % 3) * 0.18, treeCols[i % treeCols.length]]);
  });

  // 9. Bụi cây ven rào & mép đất (28 bụi InstancedMesh)
  const bushes = [];
  const bushCols = [PAL.leaf.color, PAL.leafD.color, PAL.grass.color, AMETHYST];
  for (let k = 0; k < 28; k++) {
    const [tu, tv] = treeSpots[k % treeSpots.length];
    const u = tu + (rnd() - 0.5) * 4.5, v = tv + (rnd() - 0.5) * 4.5;
    if (u > V.u0 - 1 && u < V.u1 + 1 && v > V.v0 - 1 && v < V.v1 + 1) continue;
    const y = hAt(u, v);
    if (y < 2.0) continue;
    const [x, z] = toWorld(u, v);
    bushes.push([x, y - 0.03, z, rnd() * 6.28, 0.78 + rnd() * 0.42, bushCols[k % bushCols.length]]);
  }

  // 10. Cụm hoa dại + đá cuội (64 cụm, noCollide) quanh mặt tiền Lô 0, dọc hàng rào, ven đường & thảo nguyên tây
  const flowers = [];
  for (let i = 0; i < 12; i++) {
    const u = V.u0 + 2 + i * 2.9, v = V.v0 - 2.1 - rnd() * 2.5; // mép tây ngoài Lô 0
    const [x, z] = toWorld(u, v);
    flowers.push([x, hAt(u, v), z, rnd() * 6.28, 0.9 + rnd() * 0.4]);
  }
  for (let i = 0; i < 20; i++) {
    const v = 26 + i * 4.2, u = i % 2 ? 136.4 : 142.3; // ven đường làng (tránh giữa Lô 0..1 cửa)
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y, z, rnd() * 6.28, 0.85 + rnd() * 0.35]);
  }
  for (let i = 0; i < 32; i++) {
    const u = 124 + rnd() * 56, v = 18 + rnd() * 14; // thảo nguyên tây & bắc
    if (u > 136 && u < 142.5 && v > 29) continue;
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y, z, rnd() * 6.28, 0.8 + rnd() * 0.45]);
  }

  const groundMat = matV().clone();
  groundMat.polygonOffset = true;
  groundMat.polygonOffsetFactor = -1;
  groundMat.polygonOffsetUnits = -1;
  const mGround = new THREE.Mesh(ground.build(), groundMat);
  mGround.name = 'acad-village-plus-grass-patches';
  mGround.receiveShadow = true;
  mGround.castShadow = false;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'acad-village-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-village-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  const parts = [
    mGround,
    mStatic,
    mGlow,
    makeInst(benchProto(), benches, 0.85, 'acad-village-plus-benches', false),
    makeInst(crateBarrelProto(), crates, 0.55, 'acad-village-plus-crates', false),
    makeInst(treeProto(), trees, 1.5, 'acad-village-plus-trees', false),
    makeInst(bushProto(), bushes, 0.6, 'acad-village-plus-bushes', false),
    makeInst(flowerStoneProto(), flowers, 0.38, 'acad-village-plus-flowers', true),
  ].filter(Boolean);
  g.add(...parts);
}
