// detail/acad-village-plus.js — Lớp bổ sung mật độ đợt 2 (vòng 2) cho Làng Phù Thuỷ Nhỏ (acad-village).
// Tuyệt đối giữ trống Lô 0 (u: 143..177, v: 34..54.4) và đường làng (u: 137.4..141.6).
// Bổ sung theo concept ground-sau-a & top-sau-a:
//  - Sân vườn tường gạch đỏ + cổng cọc gỗ ngay bắc Lô 0 (chợ, giếng, nhà ống khói, luống hoa, đá lát)
//  - Cọc biển chỉ dẫn pha lê ngay góc Lô 0 + cụm hoa dại/đá xám trên thảm cỏ
//  - Bãi tập/vườn rào gỗ (hình nộm tập phép, lều sọc, luống rau, đường đất nối lô), thêm 3 nhà gỗ mái đỏ/cam/tím + mặt tiền chi tiết
//  - Rừng thông sườn bắc + cây tán đa khối đúng tỉ lệ màu concept (~58% xanh, 22% cam thu, 14% tím, 6% vàng-lục)
import * as THREE from 'three';
import { PAL, matV, shade, roofRise, glassMatV } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { VILLAGE as V, toWorld } from '../academy/plan.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const LAVENDER = PAL.flowerPink.color.clone().lerp(PAL.rubikB.color, 0.32);
const AUTUMN_O = PAL.rubikO.color.clone().lerp(PAL.roofL.color, 0.35);
const CYAN_CRYSTAL = PAL.glass.color.clone().lerp(PAL.rubikB.color, 0.45);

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
  const cTop = shade('stoneCreamL', 1.1);
  const cMid = shade('stoneCream', 0.96);
  const cLow = shade('stoneWarm', 0.84);
  b.cyl(0, 0, 0, 0.22, 2.15, PAL.woodD.color, 6, 0.14);
  b.add(new THREE.CylinderGeometry(0.07, 0.1, 0.85, 5), PAL.wood.color, 0.28, 1.85, -0.1, 0, 0, -0.55);
  b.add(new THREE.IcosahedronGeometry(1.22, 0), cMid, 0, 2.75, 0, 0.3, 0, 0, 1.14, 0.86, 1.14);
  b.add(new THREE.IcosahedronGeometry(0.88, 0), cTop, 0.64, 3.18, -0.38, 1.1, 0, 0.16, 1.06, 0.82, 1.05);
  b.add(new THREE.IcosahedronGeometry(0.82, 0), cLow, -0.6, 2.55, 0.42, 2.1, -0.12, 0, 1.02, 0.8, 1.02);
  return b.build();
}

function pineProto() {
  const b = new Batch();
  // Cây thông 3 tầng nón sẫm (sườn đồi bắc-tây giống ground-sau-a & rìa đảo top-sau-a)
  b.cyl(0, 0, 0, 0.2, 1.6, PAL.woodD.color, 6, 0.14);
  b.cone(0, 1.25, 0, 1.25, 1.85, PAL.leafD.color, 7);
  b.cone(0, 2.35, 0, 0.98, 1.65, PAL.shutterD.color, 7);
  b.cone(0, 3.35, 0, 0.68, 1.45, PAL.leafD.color, 7);
  return b.build();
}

function bushProto() {
  const b = new Batch();
  const c1 = shade('stoneCreamL', 1.02);
  const c2 = shade('stoneCream', 0.9);
  b.add(new THREE.IcosahedronGeometry(0.5, 0), c2, 0, 0.3, 0, 0.2, 0, 0, 1.2, 0.78, 1.15);
  b.add(new THREE.IcosahedronGeometry(0.36, 0), c1, 0.3, 0.24, 0.18, 0.9, 0, 0, 1.1, 0.72, 1.05);
  b.add(new THREE.IcosahedronGeometry(0.32, 0), c1, -0.28, 0.22, -0.2, 1.7, 0, 0, 1.05, 0.7, 1.05);
  return b.build();
}

function flowerStoneProto() {
  const b = new Batch();
  // Cụm hoa dại + đá cuội xám rõ nét (giống tiền cảnh Lô 0 trong ground-sau-a)
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.stoneWarm.color, -0.18, 0.09, 0.1, 0.3, 0.2, 0, 1.35, 0.65, 1.15);
  b.add(new THREE.DodecahedronGeometry(0.16, 0), PAL.stoneWarmD.color, 0.22, 0.06, -0.14, 0.9, 0, 0.2, 1.2, 0.6, 1.1);
  b.add(new THREE.DodecahedronGeometry(0.26, 0), PAL.leaf.color, 0.06, 0.12, 0.02, 0.8, 0, 0, 1.3, 0.55, 1.2);
  const fCols = [PAL.flowerRed.color, PAL.flowerYellow.color, PAL.flowerPink.color, AMETHYST, PAL.flowerWhite.color];
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI * 2 / 6);
    b.cyl(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, 0.022, 0.26, PAL.grassD.color, 4);
    b.add(new THREE.OctahedronGeometry(0.085, 0), fCols[i % fCols.length], Math.cos(a) * 0.2, 0.29, Math.sin(a) * 0.2);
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
  b.box(-0.42, 0.22, 0, 0.62, -0.32, 0.32, PAL.wood.color);
  b.box(-0.44, 0.24, 0.26, 0.34, -0.34, 0.34, PAL.woodD.color);
  b.cyl(0.42, 0, 0.06, 0.28, 0.72, PAL.woodD.color, 8, 0.25);
  b.cyl(0.42, 0.2, 0.06, 0.295, 0.05, PAL.iron.color, 8);
  b.cyl(0.42, 0.52, 0.06, 0.295, 0.05, PAL.iron.color, 8);
  return b.build();
}

function addBrickWallSeg(st, x, y, z, ry, len = 2.6) {
  // Tường gạch đỏ thấp 0,92 m + mũ đá kem (giống tường rào sân làng trong ground-sau-a)
  const wb = new Batch();
  wb.box(-len / 2, len / 2, -0.4, 0.78, -0.18, 0.18, PAL.roof.color);
  wb.box(-len / 2 - 0.02, len / 2 + 0.02, 0.78, 0.92, -0.22, 0.22, PAL.stoneWarmL.color);
  wb.box(-len / 2 - 0.04, -len / 2 + 0.24, -0.4, 1.05, -0.24, 0.24, PAL.roofD.color);
  wb.box(-len / 2 - 0.06, -len / 2 + 0.26, 1.05, 1.14, -0.26, 0.26, PAL.stoneCreamL.color);
  const g = wb.build(); g.rotateY(ry); g.translate(x, y, z);
  st.list.push(g);
}

function addGardenBed(st, x, y, z, w, d, ry = 0) {
  const sub = new Batch();
  sub.box(-w / 2 - 0.14, w / 2 + 0.14, -0.4, 0.32, -d / 2 - 0.14, d / 2 + 0.14, PAL.woodD.color);
  sub.box(-w / 2, w / 2, 0.26, 0.36, -d / 2, d / 2, PAL.soil.color);
  const nx = Math.max(2, Math.round(w / 0.72)), nz = Math.max(2, Math.round(d / 0.68));
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const px = -w / 2 + 0.36 + ix * ((w - 0.72) / Math.max(1, nx - 1));
      const pz = -d / 2 + 0.34 + iz * ((d - 0.68) / Math.max(1, nz - 1));
      const leafC = (ix + iz) % 2 ? PAL.leaf.color : PAL.grass.color;
      sub.add(new THREE.DodecahedronGeometry(0.19, 0), leafC, px, 0.46, pz, ix + iz, 0, 0, 1.1, 0.75, 1.1);
      if ((ix + iz) % 3 === 0) {
        const accent = (ix % 2 ? PAL.rubikO.color : PAL.flowerRed.color);
        sub.add(new THREE.OctahedronGeometry(0.1, 0), accent, px, 0.56, pz);
      } else if ((ix + iz) % 3 === 1) {
        sub.add(new THREE.OctahedronGeometry(0.085, 0), PAL.flowerYellow.color, px + 0.05, 0.58, pz);
      }
    }
  }
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z);
  st.list.push(geo);
}

function addDetailedHouse(st, gl, glassB, x, y, z, ry, roofCol) {
  // Nhà làng lớn 5,6 × 4,8 m: chân đá, khung gỗ, cửa chính, cửa sổ kính (glassMatV) + cửa chớp + bậu hoa, mái dốc + ống khói + khói
  const sub = new Batch(), gsub = new Batch(), winB = new Batch();
  const hw = 2.8, hd = 2.4, hWall = 3.2, rh = roofRise(hd * 2 + 0.6) * 1.18;
  sub.box(-hw - 0.12, hw + 0.12, -0.9, 0.55, -hd - 0.12, hd + 0.12, PAL.stoneWarm.color);
  sub.box(-hw, hw, 0.55, hWall, -hd, hd, PAL.stoneCream.color);
  for (const sx of [-hw, 0, hw]) for (const sz of [-hd, hd]) {
    sub.box(sx - 0.1, sx + 0.1, 0.55, hWall, sz - 0.1, sz + 0.1, PAL.woodD.color);
  }
  sub.box(-hw - 0.04, hw + 0.04, hWall - 0.16, hWall, -hd - 0.04, hd + 0.04, PAL.woodD.color);
  sub.box(-hw - 0.03, hw + 0.03, 1.75, 1.88, -hd - 0.03, hd + 0.03, PAL.woodD.color);
  // Cửa chính + bậc thềm
  sub.box(-0.52, 0.52, 0.55, 2.45, hd - 0.02, hd + 0.1, PAL.woodD.color);
  sub.box(-0.44, 0.44, 0.55, 2.35, hd + 0.02, hd + 0.13, PAL.wood.color);
  sub.box(-0.68, 0.68, -0.2, 0.28, hd + 0.06, hd + 0.52, PAL.stoneWarm.color);
  // Mái dốc rộng + viền kem + ống khói + khói
  sub.gable(-hw - 0.36, hw + 0.36, -hd - 0.38, hd + 0.38, hWall, rh, roofCol);
  sub.box(-hw - 0.38, hw + 0.38, hWall + rh - 0.06, hWall + rh + 0.08, -0.1, 0.1, PAL.stoneCreamL.color);
  sub.box(1.3, 1.85, hWall + 0.2, hWall + rh + 0.85, -1.1, -0.55, PAL.roofD.color);
  sub.box(1.22, 1.93, hWall + rh + 0.78, hWall + rh + 0.92, -1.18, -0.47, PAL.stoneCreamL.color);
  for (let k = 0; k < 3; k++) {
    sub.add(new THREE.DodecahedronGeometry(0.2 + k * 0.07, 0), PAL.stoneCreamL.color, 1.56 + k * 0.14, hWall + rh + 1.14 + k * 0.35, -0.82);
  }
  // Cửa sổ trước + 2 bên + hộp hoa
  for (const [wx, wy, wz, wry] of [
    [-1.55, 1.45, hd + 0.03, 0], [1.55, 1.45, hd + 0.03, 0],
    [hw + 0.03, 1.45, 0, Math.PI / 2], [-hw - 0.03, 1.45, 0, -Math.PI / 2],
  ]) {
    const wb = new Batch(), wgb = new Batch();
    wb.box(-0.44, 0.44, -0.04, 0.95, -0.05, 0.05, PAL.woodD.color);
    wb.box(-0.66, -0.44, 0, 0.9, 0.01, 0.06, PAL.shutter.color);
    wb.box(0.44, 0.66, 0, 0.9, 0.01, 0.06, PAL.shutter.color);
    wgb.box(-0.34, 0.34, 0.04, 0.85, -0.06, 0.06, PAL.glass.color);
    wb.box(-0.46, 0.46, -0.28, -0.02, 0.02, 0.32, PAL.wood.color);
    wb.box(-0.4, 0.4, -0.04, 0.08, 0.05, 0.28, PAL.leaf.color);
    for (const [fx, fc] of [[-0.25, PAL.flowerRed.color], [0, PAL.flowerYellow.color], [0.25, PAL.flowerPink.color]]) {
      wb.add(new THREE.OctahedronGeometry(0.075, 0), fc, fx, 0.13, 0.17);
    }
    const g1 = wb.build(); g1.rotateY(wry); g1.translate(wx, wy, wz); sub.list.push(g1);
    const g2 = wgb.build(); g2.rotateY(wry); g2.translate(wx, wy, wz); winB.list.push(g2);
  }
  const geoS = sub.build(); geoS.rotateY(ry); geoS.translate(x, y, z); st.list.push(geoS);
  const geoW = winB.build(); geoW.rotateY(ry); geoW.translate(x, y, z); glassB.list.push(geoW);
  void gsub;
}

function addMarketStall(st, x, y, z, ry, stripeCol) {
  const sub = new Batch();
  sub.box(-1.3, 1.3, -0.4, 0.86, -0.68, 0.68, PAL.woodD.color);
  sub.box(-1.36, 1.36, 0.86, 0.94, -0.74, 0.74, PAL.wood.color);
  for (const sx of [-1.22, 1.22]) for (const sz of [-0.62, 0.62]) {
    sub.box(sx - 0.05, sx + 0.05, 0.94, 2.22, sz - 0.05, sz + 0.05, PAL.woodD.color);
  }
  for (let i = 0; i < 5; i++) {
    const sx = -1.08 + i * 0.54, c = i % 2 ? PAL.stoneCreamL.color : stripeCol;
    sub.add(new THREE.BoxGeometry(0.55, 0.07, 1.76), c, sx, 2.3, 0.04, 0, 0.16, 0);
  }
  for (const [bx, bz, fc] of [[-0.78, 0.1, PAL.rubikR.color], [0, 0.12, PAL.rubikY.color], [0.78, 0.08, PAL.rubikG.color]]) {
    sub.box(bx - 0.28, bx + 0.28, 0.94, 1.12, bz - 0.22, bz + 0.22, PAL.wood.color);
    sub.add(new THREE.DodecahedronGeometry(0.14, 0), fc, bx, 1.16, bz, 0.3, 0, 0, 1.2, 0.7, 1.0);
  }
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z);
  st.list.push(geo);
}

function addLanternPost(st, gl, x, y, z, armAngle = 0) {
  const ax = Math.sin(armAngle) * 0.42, az = Math.cos(armAngle) * 0.42;
  st.box(x - 0.14, x + 0.14, y - 0.2, y + 0.24, z - 0.14, z + 0.14, PAL.stoneWarm.color);
  st.cyl(x, y + 0.2, z, 0.07, 2.4, PAL.iron.color, 6, 0.055);
  st.add(new THREE.BoxGeometry(0.07, 0.07, 0.56), PAL.iron.color, x + ax * 0.5, y + 2.52, z + az * 0.5, armAngle);
  st.cone(x + ax, y + 2.34, z + az, 0.17, 0.14, PAL.brass.color, 6);
  gl.cyl(x + ax, y + 2.04, z + az, 0.11, 0.28, PAL.lampGlow.color, 6);
}

function addDummy(st, x, y, z, ry) {
  // Hình nộm rơm tập phép trong bãi rào gỗ (khớp top-sau-a)
  const b = new Batch();
  b.cyl(0, -0.2, 0, 0.08, 1.55, PAL.woodD.color, 6);
  b.box(-0.55, 0.55, 1.05, 1.17, -0.06, 0.06, PAL.wood.color);
  b.cyl(0, 0.65, 0, 0.22, 0.62, PAL.path.color, 7, 0.18);
  b.add(new THREE.SphereGeometry(0.18, 7, 5), PAL.sand.color, 0, 1.48, 0);
  b.cone(0, 1.64, 0, 0.26, 0.3, PAL.rubikO.color, 7);
  const g = b.build(); g.rotateY(ry); g.translate(x, y, z);
  st.list.push(g);
}

function addTent(st, x, y, z, ry) {
  // Lều vải sọc rực rỡ góc bãi tập (khớp top-sau-a)
  const b = new Batch();
  b.cyl(0, -0.2, 0, 1.65, 1.75, PAL.stoneCream.color, 8);
  for (let i = 0; i < 8; i++) {
    const a = i * (Math.PI / 4);
    const col = i % 2 ? PAL.rubikY.color : PAL.rubikR.color;
    b.add(new THREE.ConeGeometry(0.62, 1.45, 3), col, Math.cos(a) * 0.7, 2.35, Math.sin(a) * 0.7, 0, a, 0);
  }
  b.cone(0, 1.75, 0, 1.82, 1.45, AMETHYST, 8);
  b.cyl(0, 3.1, 0, 0.05, 0.6, PAL.brass.color, 6);
  b.box(0, 0.6, 3.35, 3.68, -0.03, 0.03, PAL.rubikR.color);
  const g = b.build(); g.rotateY(ry); g.translate(x, y, z);
  st.list.push(g);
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

export function* buildVillagePlusSteps(ctx, g, { hAt }) {
  let seed = 4397;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const st = new Batch();
  const gl = new Batch();
  const glassB = new Batch();
  const ground = new Batch();

  // 1. Mảng mặt đất màu: đá lát sân giếng & chợ, đường đất nối các khu & lô, thảm cỏ tươi/hoa (noCollide, polygonOffset)
  {
    const [wx, wz] = toWorld(134.5, 54.0), wy = hAt(134.5, 54.0);
    ground.add(new THREE.CylinderGeometry(8.2, 8.2, 0.03, 10), PAL.path.color, wx, wy + 0.025, wz, 0, 0, 0, 1.45, 1, 0.85);
    ground.add(new THREE.CylinderGeometry(6.0, 6.0, 0.032, 10), PAL.stoneWarmL.color, wx, wy + 0.027, wz, 0, 0, 0, 1.3, 1, 0.75);
  }
  // Phiến đá lát sân nhỏ quanh giếng & đường làng
  for (let i = 0; i < 18; i++) {
    const u = 132 + (i % 3) * 1.9 + rnd() * 0.4, v = 46 + Math.floor(i / 3) * 2.6 + rnd() * 0.5;
    const [x, z] = toWorld(u, v), y = hAt(u, v);
    const col = i % 3 === 0 ? PAL.stoneCreamD.color : PAL.stoneWarmL.color;
    ground.add(new THREE.CylinderGeometry(0.65, 0.65, 0.034, 6), col, x, y + 0.028, z, i * 0.7, 0, 0, 1.2, 1, 0.9);
  }
  // Đường đất nối các nhà gỗ, bãi tập, chợ & ngõ giữa các lô (đọc rõ trên top-sau-a)
  for (const [u0, v0, u1, v1, col] of [
    [136.0, 26.0, 174.0, 31.0, PAL.path.color],
    [132.0, 36.0, 137.4, 78.0, PAL.path.color],
    [135.5, 82.0, 137.4, 158.0, PAL.path.color],
    [143.0, 55.6, 176.0, 58.8, PAL.stoneWarmL.color],
    [143.0, 81.6, 176.0, 84.8, PAL.stoneWarmL.color],
    [143.0, 107.6, 176.0, 110.8, PAL.path.color],
    [143.0, 133.6, 176.0, 136.8, PAL.path.color],
    [177.8, 36.0, 181.2, 156.0, PAL.path.color],
  ]) {
    const [x0, z0] = toWorld(u0, v0), [x1, z1] = toWorld(u1, v1);
    const ym = hAt((u0 + u1) / 2, (v0 + v1) / 2);
    ground.box(Math.min(x0, x1), Math.max(x0, x1), ym + 0.012, ym + 0.034, Math.min(z0, z1), Math.max(z0, z1), col);
  }
  // Thảm cỏ nắng nhiều lớp (tránh Lô 0)
  for (const [u, v, rx, rz, col] of [
    [152, 21, 6.2, 5.2, PAL.grass.color],
    [168, 22, 5.8, 5.0, PAL.meadow.color],
    [127, 46, 6.4, 4.8, PAL.grass.color],
    [127, 72, 6.8, 5.2, PAL.meadow.color],
    [127, 102, 7.2, 5.5, PAL.grass.color],
    [127, 136, 7.0, 5.2, PAL.meadow.color],
    [183, 48, 7.0, 4.5, PAL.grass.color],
    [183, 86, 7.2, 4.8, PAL.meadow.color],
    [183, 126, 7.2, 4.8, PAL.grass.color],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    ground.add(new THREE.CylinderGeometry(1, 1, 0.025, 7), col, x, y + 0.02, z, rnd() * 3.14, 0, 0, rx, 1, rz);
  }
  yield;

  // 2. Tường gạch đỏ thấp + mũ đá kem bao cụm chợ-giếng-nhà ngay đối diện Lô 0 + cổng cọc gỗ mở
  for (let k = 0; k < 12; k++) {
    const v = 37.5 + k * 2.8, u = 136.9;
    const [x, z] = toWorld(u, v);
    if (k === 5 || k === 6) {
      // Cổng cọc gỗ thấp hai bên lối vào sân
      const y = hAt(u, v);
      st.box(x - 0.12, x + 0.12, y - 0.2, y + 1.05, z - 0.12, z + 0.12, PAL.woodD.color);
      continue;
    }
    addBrickWallSeg(st, x, hAt(u, v), z, Math.PI / 2, 2.75);
  }
  for (const u of [134.5, 131.8, 129.1]) {
    const [x1, z1] = toWorld(u, 36.2); addBrickWallSeg(st, x1, hAt(u, 36.2), z1, 0, 2.65);
    const [x2, z2] = toWorld(u, 69.2); addBrickWallSeg(st, x2, hAt(u, 69.2), z2, 0, 2.65);
  }

  // 3. Biển chỉ dẫn pha lê ngay mép ngoài Lô 0 (khớp ground-sau-a bên trái) + 2 cụm pha lê trang trí góc bãi tập (khớp top-sau-a)
  {
    const [sx, sz] = toWorld(158.0, 33.0), sy = hAt(158.0, 33.0);
    st.cyl(sx, sy, sz, 0.14, 2.1, PAL.woodD.color, 6);
    st.box(sx - 0.72, sx + 0.72, sy + 1.45, sy + 2.05, sz - 0.08, sz + 0.08, PAL.wood.color);
    st.box(sx - 0.76, sx + 0.76, sy + 1.42, sy + 2.08, sz - 0.06, sz + 0.06, PAL.woodD.color);
    gl.add(new THREE.OctahedronGeometry(0.28, 0), CYAN_CRYSTAL, sx - 0.45, sy + 0.45, sz + 0.35, 0.2, 0, 0.2, 0.8, 1.9, 0.8);
    gl.add(new THREE.OctahedronGeometry(0.24, 0), AMETHYST, sx + 0.45, sy + 0.38, sz - 0.25, -0.2, 0, -0.2, 0.8, 1.7, 0.8);
    gl.add(new THREE.OctahedronGeometry(0.16, 0), PAL.flowerPink.color, sx, sy + 2.35, sz, 0, 0, 0, 0.8, 1.5, 0.8);
  }
  for (const [cu, cv, cc] of [[126.5, 118.0, CYAN_CRYSTAL], [174.0, 168.0, AMETHYST]]) {
    const cy = hAt(cu, cv);
    if (cy < 2.5) continue;
    const [cx, cz] = toWorld(cu, cv);
    st.add(new THREE.DodecahedronGeometry(0.55, 0), PAL.rockSea.color, cx, cy + 0.2, cz, 0.4, 0, 0, 1.2, 0.6, 1.2);
    gl.add(new THREE.OctahedronGeometry(0.45, 0), cc, cx, cy + 1.15, cz, 0.2, 0, 0.1, 0.8, 2.2, 0.8);
    gl.add(new THREE.OctahedronGeometry(0.28, 0), LAVENDER, cx + 0.4, cy + 0.75, cz - 0.25, 0.8, 0, -0.3, 0.75, 1.7, 0.75);
  }
  yield;

  // 4. Thêm 6 nhà làng lớn chi tiết mặt tiền (mái đỏ, cam, tím — khớp top-sau-a cụm nhà làng bên phải) + 1 lều sọc + 3 hình nộm tập phép
  const extraHouses = [
    [131.5, 134.0, 0, PAL.rubikR.color],
    [131.5, 150.0, 0, AUTUMN_O],
    [182.5, 116.0, Math.PI, AMETHYST],
    [168.0, 166.5, -Math.PI / 2, PAL.rubikR.color],
    [182.5, 72.0, Math.PI, PAL.rubikR.color],
    [182.5, 96.0, Math.PI, AUTUMN_O],
  ];
  for (let hi = 0; hi < extraHouses.length; hi++) {
    const [u, v, ry, col] = extraHouses[hi];
    const y = hAt(u, v);
    if (y >= 2.8) { const [x, z] = toWorld(u, v); addDetailedHouse(st, gl, glassB, x, y, z, ry, col); }
    yield;
  }
  {
    const ty = hAt(128.0, 26.0);
    if (ty > 2.5) { const [tx, tz] = toWorld(128.0, 26.0); addTent(st, tx, ty, tz, 0.4); }
  }
  for (const [du, dv, ry] of [[128.5, 92.0, 0.1], [128.5, 96.5, -0.1], [128.5, 101.0, 0.2]]) {
    const dy = hAt(du, dv);
    if (dy > 2.5) { const [dx, dz] = toWorld(du, dv); addDummy(st, dx, dy, dz, ry); }
  }
  yield;

  // 5. Thêm 5 quầy chợ (cộng 4 quầy cũ = 9 quầy sặc sỡ quanh sân chợ & ngõ làng)
  const extraStalls = [
    [134.2, 41.2, 0, PAL.rubikB.color],
    [134.2, 64.0, 0, PAL.shutter.color],
    [162.0, 57.2, -Math.PI / 2, PAL.rubikY.color],
    [149.0, 83.2, -Math.PI / 2, PAL.rubikR.color],
    [162.0, 109.2, -Math.PI / 2, AMETHYST],
  ];
  for (const [u, v, ry, col] of extraStalls) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    addMarketStall(st, x, y, z, ry, col);
  }
  yield;

  // 6. Mười bốn luống vườn rau & hoa gỗ (dọc sân gạch đỏ, thảo nguyên tây, sau các lô & cạnh nhà)
  const gardenSpots = [
    [134.6, 39.2, 2.8, 1.5, Math.PI / 2],
    [149.0, 21.2, 3.0, 1.6, Math.PI / 2],
    [161.5, 21.2, 3.0, 1.6, Math.PI / 2],
    [146.5, 30.8, 2.6, 1.3, Math.PI / 2],
    [158.5, 30.8, 2.6, 1.3, Math.PI / 2],
    [169.5, 30.8, 2.6, 1.3, Math.PI / 2],
    [125.5, 42.0, 3.2, 1.6, 0],
    [125.5, 62.5, 3.2, 1.6, 0],
    [125.5, 76.0, 3.2, 1.6, 0],
    [182.5, 44.0, 3.4, 1.6, 0],
    [182.5, 68.0, 3.4, 1.6, 0],
    [182.5, 92.0, 3.4, 1.6, 0],
    [182.5, 138.0, 3.4, 1.6, 0],
    [125.5, 142.0, 3.2, 1.6, 0],
  ];
  let tsG = performance.now();
  for (const [u, v, w, d, ry] of gardenSpots) {
    const y = hAt(u, v);
    if (y < 2.8) continue;
    const [x, z] = toWorld(u, v);
    addGardenBed(st, x, y, z, w, d, ry);
    if (performance.now() - tsG > 2.5) { yield; tsG = performance.now(); }
  }
  yield;

  // 7. Mười cột đèn lồng + 8 học sinh / cư dân đứng dạo
  for (const [u, v, ang] of [
    [136.8, 32.0, 0], [136.8, 44.0, 0], [136.8, 56.0, 0], [136.8, 68.0, 0], [136.8, 86.0, 0],
    [142.2, 31.5, Math.PI], [142.2, 56.8, Math.PI], [142.2, 83.2, Math.PI],
    [131.8, 52.0, Math.PI / 2], [131.8, 56.2, -Math.PI / 2],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    addLanternPost(st, gl, x, y, z, ang);
  }
  const kidSpots = [
    [135.2, 52.2, Math.PI, PAL.rubikR.color, PAL.rubikY.color],
    [134.8, 48.8, 0.4, PAL.rubikB.color, PAL.rubikR.color],
    [136.2, 37.8, 0.1, PAL.shutter.color, PAL.rubikO.color],
    [144.8, 56.2, -1.2, AMETHYST, PAL.rubikY.color],
    [151.0, 56.2, -1.6, PAL.rubikO.color, PAL.rubikB.color],
    [142.4, 29.8, 1.4, PAL.rubikY.color, PAL.rubikR.color],
    [135.6, 138.0, 0.5, PAL.rubikB.color, PAL.flowerPink.color],
    [164.0, 162.5, -1.5, PAL.rubikR.color, PAL.rubikY.color],
  ];
  for (const [u, v, ry, rc, bc] of kidSpots) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    addKid(st, x, y, z, ry, rc, bc);
  }
  yield;

  // 8. Ghế gỗ (10) & Thùng hàng/rượu (16)
  const benches = [];
  for (const [u, v, ry] of [
    [131.6, 54.0, 0], [135.6, 51.2, Math.PI], [135.6, 56.8, Math.PI],
    [136.6, 35.0, Math.PI], [136.6, 61.5, Math.PI], [136.6, 73.5, Math.PI],
    [142.4, 36.2, -Math.PI / 2], [142.4, 62.5, -Math.PI / 2],
    [149.0, 29.2, Math.PI / 2], [161.5, 29.2, Math.PI / 2],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    benches.push([x, y, z, ry, 1.0]);
  }
  const crates = [];
  for (const [u, v, ry] of [
    [133.2, 45.2, 0.2], [133.2, 59.8, -0.3], [133.0, 65.5, 0.5], [133.0, 40.0, -0.2],
    [145.0, 55.6, 0.1], [156.0, 58.6, 0.8], [163.5, 55.8, -0.4], [147.5, 81.8, 0.3],
    [146.5, 28.0, 0], [159.0, 28.0, 0.4], [132.4, 43.8, 0.6], [132.4, 64.2, -0.5],
    [132.4, 78.0, 0.1], [133.2, 136.2, 0.3], [133.2, 152.2, -0.2], [166.2, 164.0, 0.4],
  ]) {
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    crates.push([x, y, z, ry, 1.0]);
  }
  yield;

  // 9. Cây tán nhiều khối (58% xanh, 22% cam thu, 14% tím, 6% vàng-lục) + Rừng thông sườn đồi bắc-tây
  const trees = [];
  const treeCols = [
    PAL.leaf.color, PAL.leaf.color, PAL.grass.color, PAL.leaf.color, PAL.grass.color,
    PAL.leaf.color, PAL.grass.color, PAL.leaf.color, PAL.grass.color, PAL.leaf.color,
    AUTUMN_O, AUTUMN_O, AUTUMN_O, AUTUMN_O,
    AMETHYST, LAVENDER, AMETHYST,
    PAL.meadow.color,
  ];
  const treeSpots = [
    [144, 18], [154, 18], [164, 18], [176, 19], [183, 24],
    [125, 32], [123, 44], [123, 56], [123, 68], [124, 82],
    [125, 114], [125, 126], [126, 160], [186, 36], [186, 54],
    [186, 72], [186, 98], [186, 124], [184, 148], [174, 174],
    [156, 172], [138, 168], [185, 62], [185, 84],
  ];
  treeSpots.forEach(([u, v], i) => {
    const y = hAt(u, v);
    if (y < 2.0) return;
    const [x, z] = toWorld(u, v);
    trees.push([x, y - 0.14, z, rnd() * 6.28, 0.9 + (i % 3) * 0.2, treeCols[i % treeCols.length]]);
  });
  yield;

  // 20 cây thông sườn đồi bắc & đông (tạo rừng thông nền sau giống ground-sau-a & rìa đảo top-sau-a)
  yield;
  const pines = [];
  for (const [u, v, sc] of [
    [123, 72, 1.2], [122, 78, 1.35], [124, 85, 1.15], [121, 92, 1.4], [123, 98, 1.25],
    [122, 106, 1.3], [121, 114, 1.45], [122, 122, 1.25], [123, 130, 1.35], [122, 140, 1.4],
    [124, 148, 1.2], [126, 156, 1.3], [132, 166, 1.35], [142, 174, 1.25], [150, 176, 1.3],
    [184, 28, 1.15], [187, 42, 1.2], [187, 108, 1.25], [186, 136, 1.2], [179, 164, 1.3],
  ]) {
    const y = hAt(u, v);
    if (y < 2.0) continue;
    const [x, z] = toWorld(u, v);
    pines.push([x, y - 0.14, z, rnd() * 6.28, sc]);
  }

  // 10. Bụi cây (28) & Cụm hoa dại + đá cuội xám (72 cụm, gồm cả trong mép cỏ Lô 0 ngoài vùng xây để giống tiền cảnh ground-sau-a)
  const bushes = [];
  const bushCols = [PAL.leaf.color, PAL.leafD.color, PAL.grass.color, AMETHYST, AUTUMN_O];
  for (let k = 0; k < 28; k++) {
    const [tu, tv] = treeSpots[k % treeSpots.length];
    const u = tu + (rnd() - 0.5) * 4.5, v = tv + (rnd() - 0.5) * 4.5;
    if (u > V.u0 - 1 && u < V.u1 + 1 && v > V.v0 - 1 && v < V.v1 + 1) continue;
    const y = hAt(u, v);
    if (y < 2.0) continue;
    const [x, z] = toWorld(u, v);
    bushes.push([x, y - 0.03, z, rnd() * 6.28, 0.78 + rnd() * 0.42, bushCols[k % bushCols.length]]);
  }
  const flowers = [];
  for (let i = 0; i < 14; i++) {
    const u = V.u0 + 1.5 + i * 2.5, v = V.v0 - 2.1 - rnd() * 2.4;
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y, z, rnd() * 6.28, 0.9 + rnd() * 0.4]);
  }
  for (let i = 0; i < 24; i++) {
    const v = 28 + i * 4.4, u = i % 2 ? 136.4 : 142.3;
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y, z, rnd() * 6.28, 0.85 + rnd() * 0.35]);
  }
  for (let i = 0; i < 34; i++) {
    const u = 124 + rnd() * 60, v = 20 + rnd() * 14;
    if (u > 136 && u < 142.5 && v > 29) continue;
    const y = hAt(u, v);
    if (y < 2.5) continue;
    const [x, z] = toWorld(u, v);
    flowers.push([x, y, z, rnd() * 6.28, 0.8 + rnd() * 0.45]);
  }
  yield;

  const groundMat = matV().userData._patch || (matV().userData._patch = (() => {
    const m = matV().clone();
    m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
    m.userData.shared = true;
    return m;
  })());
  const mGround = new THREE.Mesh(yield* ground.buildSteps(180), groundMat);
  mGround.name = 'acad-village-plus-grass-patches';
  mGround.receiveShadow = true;
  mGround.castShadow = false;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;
  yield;

  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-village-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(180), toon('#ffffff', { vertexColors: true, emissive: '#ffd27a', emissiveIntensity: 0.42 }));
  mGlow.name = 'acad-village-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  yield;
  const mGlass = new THREE.Mesh(yield* glassB.buildSteps(), glassMatV());
  mGlass.name = 'acad-village-plus-glass';
  mGlass.castShadow = false;
  mGlass.userData.noCollide = true;
  mGlass.matrixAutoUpdate = false;
  yield;

  const inst = [];
  for (const args of [
    [benchProto(), benches, 0.85, 'acad-village-plus-benches', false],
    [crateBarrelProto(), crates, 0.55, 'acad-village-plus-crates', false],
    [treeProto(), trees, 1.6, 'acad-village-plus-trees', false],
    [pineProto(), pines, 1.5, 'acad-village-plus-pines', false],
    [bushProto(), bushes, 0.6, 'acad-village-plus-bushes', false],
    [flowerStoneProto(), flowers, 0.4, 'acad-village-plus-flowers', true],
  ]) { const m = makeInst(...args); if (m) inst.push(m); yield; }
  g.add(mGround, mStatic, mGlow, mGlass, ...inst);
}
export function buildVillagePlus(ctx, g, opt) { for (const _ of buildVillagePlusSteps(ctx, g, opt)); }
