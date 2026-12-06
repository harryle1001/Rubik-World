// detail/acad-village.js — Lớp chi tiết đợt 2 cho Làng Học viện / Làng Phù Thuỷ Nhỏ (acad-village).
// Group 'academy-village' đặt tại gốc thế giới (0,0,0) → dùng toWorld(u, v).
// Tuyệt đối chừa trống Lô 0 của người chơi (u: 143..177, v: 34..54.4) và đường làng (u: 137.4..141.6).
// Ngân sách: ≤ 5 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 3 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade, roofRise } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { VILLAGE as V, toWorld, heightLocal } from '../academy/plan.js';

function makeInst(geo, items, itemR, name, noCollide = false) {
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

function fenceProto() {
  const b = new Batch();
  const white = PAL.stoneCreamL.color;
  // Hàng rào cọc trắng 2,6 × 0,8 × 0,1 m (dọc trục X cục bộ)
  b.box(-1.3, 1.3, 0.22, 0.28, -0.035, 0.035, white);
  b.box(-1.3, 1.3, 0.56, 0.62, -0.035, 0.035, white);
  for (let i = 0; i < 9; i++) {
    const x = -1.2 + i * 0.3;
    b.box(x - 0.045, x + 0.045, 0, 0.72, -0.045, 0.045, white);
    b.cone(x, 0.72, 0, 0.06, 0.1, white, 4);
  }
  return b.build();
}

function planterProto() {
  const b = new Batch();
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.4, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, c] of [[-0.12, 0.08, PAL.flowerRed.color], [0.11, -0.09, PAL.flowerYellow.color], [0.03, 0.12, PAL.flowerPink.color]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), c, dx, 0.48, dz);
  }
  return b.build();
}

function mossProto() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.grassD.color, -0.16, 0.04, 0, 0.3, 0, 0, 1.45, 0.36, 0.62);
  b.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0.18, 0.04, 0.03, 1.2, 0, 0, 1.25, 0.34, 0.58);
  b.cone(-0.04, 0.04, -0.02, 0.055, 0.15, PAL.grass.color, 4);
  return b.build();
}

function buildCottage(st, gl, x, y, z, ry, roofCol, winBoxCount) {
  // Nhà gỗ ống khói 4,2 × 4,2 × 4,2 m + hộp hoa cửa sổ (0,8 × 0,3 × 0,3 m)
  const sub = new Batch(), gsub = new Batch();
  const hw = 2.1, hWall = 2.75, rh = roofRise(4.6) * 1.15;
  sub.box(-hw - 0.08, hw + 0.08, -1.1, 0.52, -hw - 0.08, hw + 0.08, PAL.stoneWarm.color);
  sub.box(-hw, hw, 0.52, hWall, -hw, hw, PAL.stoneCream.color);
  // Khung sườn gỗ góc & giằng ngang
  for (const sx of [-hw, hw]) for (const sz of [-hw, hw]) {
    sub.box(sx - 0.09, sx + 0.09, 0.52, hWall, sz - 0.09, sz + 0.09, PAL.woodD.color);
  }
  sub.box(-hw - 0.04, hw + 0.04, hWall - 0.14, hWall, -hw - 0.04, hw + 0.04, PAL.woodD.color);
  // Cửa gỗ mặt trước (+z) + bậc thềm đá
  sub.box(-0.42, 0.42, 0.52, 2.22, hw - 0.02, hw + 0.08, PAL.wood.color);
  sub.box(-0.56, 0.56, 0, 0.26, hw + 0.05, hw + 0.44, PAL.stoneWarm.color);
  // Mái hai dốc + ống khói gạch + cụm khói trắng
  sub.gable(-hw - 0.32, hw + 0.32, -hw - 0.32, hw + 0.32, hWall, rh, roofCol);
  sub.box(0.95, 1.42, hWall + 0.2, hWall + rh + 0.65, -0.85, -0.38, PAL.roofD.color);
  sub.box(0.9, 1.47, hWall + rh + 0.6, hWall + rh + 0.72, -0.9, -0.33, PAL.stoneCreamL.color);
  for (let k = 0; k < 2; k++) {
    sub.add(new THREE.DodecahedronGeometry(0.16 + k * 0.06, 0), PAL.stoneCreamL.color, 1.18 + k * 0.1, hWall + rh + 0.94 + k * 0.3, -0.62);
  }
  // Cửa sổ phát sáng ấm + hộp hoa cửa sổ (2 mặt trước + 1 mặt bên)
  const winSpots = [
    [-1.18, 1.35, hw + 0.03, 0],
    [1.18, 1.35, hw + 0.03, 0],
    [hw + 0.03, 1.35, 0, Math.PI / 2],
  ];
  for (let w = 0; w < winSpots.length; w++) {
    const [wx, wy, wz, wry] = winSpots[w];
    const wb = new Batch(), wgb = new Batch();
    wb.box(-0.38, 0.38, -0.04, 0.86, -0.05, 0.05, PAL.woodD.color);
    wgb.box(-0.3, 0.3, 0.04, 0.78, -0.06, 0.06, PAL.lampGlow.color);
    if (w < winBoxCount) {
      // Hộp hoa cửa sổ 0,8 × 0,3 × 0,3 m
      wb.box(-0.4, 0.4, -0.26, -0.02, 0.02, 0.3, PAL.wood.color);
      wb.box(-0.36, 0.36, -0.04, 0.06, 0.05, 0.26, PAL.leaf.color);
      for (const [fx, fc] of [[-0.22, PAL.flowerRed.color], [0, PAL.flowerYellow.color], [0.22, PAL.flowerPink.color]]) {
        wb.add(new THREE.OctahedronGeometry(0.065, 0), fc, fx, 0.11, 0.16);
      }
    }
    const g1 = wb.build(); g1.rotateY(wry); g1.translate(wx, wy, wz); sub.list.push(g1);
    const g2 = wgb.build(); g2.rotateY(wry); g2.translate(wx, wy, wz); gsub.list.push(g2);
  }
  const geoS = sub.build(); geoS.rotateY(ry); geoS.translate(x, y, z); st.list.push(geoS);
  const geoG = gsub.build(); geoG.rotateY(ry); geoG.translate(x, y, z); gl.list.push(geoG);
}

function buildWell(st, x, y, z) {
  // Giếng đá giữa làng 1,6 × 1,6 × 1,6 m
  const sub = new Batch();
  sub.cyl(0, -0.2, 0, 0.82, 0.92, PAL.stoneCreamD.color, 10, 0.78);
  sub.cyl(0, 0.68, 0, 0.86, 0.1, PAL.stoneCreamL.color, 10, 0.86);
  sub.cyl(0, 0.56, 0, 0.64, 0.06, PAL.glass.color, 10, 0.64);
  for (const sx of [-0.66, 0.66]) sub.box(sx - 0.06, sx + 0.06, 0.72, 1.85, -0.06, 0.06, PAL.woodD.color);
  sub.add(new THREE.CylinderGeometry(0.06, 0.06, 1.28, 6), PAL.wood.color, 0, 1.52, 0, 0, 0, Math.PI / 2);
  sub.cyl(0, 1.05, 0, 0.13, 0.22, PAL.wood.color, 7, 0.15);
  sub.gable(-0.92, 0.92, -0.78, 0.78, 1.82, 0.52, PAL.roof.color);
  const geo = sub.build(); geo.translate(x, y, z); st.list.push(geo);
}

function buildStall(st, x, y, z, ry, stripeCol) {
  // Quầy chợ 2,6 × 2,4 × 1,6 m
  const sub = new Batch();
  sub.box(-1.3, 1.3, 0, 0.86, -0.68, 0.68, PAL.woodD.color);
  sub.box(-1.36, 1.36, 0.86, 0.94, -0.74, 0.74, PAL.wood.color);
  for (const sx of [-1.22, 1.22]) for (const sz of [-0.62, 0.62]) {
    sub.box(sx - 0.05, sx + 0.05, 0.94, 2.18, sz - 0.05, sz + 0.05, PAL.woodD.color);
  }
  // Mái bạt sọc 5 dải
  for (let i = 0; i < 5; i++) {
    const sx = -1.08 + i * 0.54, c = i % 2 ? PAL.stoneCreamL.color : stripeCol;
    sub.add(new THREE.BoxGeometry(0.55, 0.07, 1.72), c, sx, 2.28, 0.04, 0, 0.16, 0);
  }
  // Kiện trái cây & nông sản trên mặt quầy
  for (const [bx, bz, fc] of [[-0.78, 0.1, PAL.rubikR.color], [0, 0.12, PAL.rubikY.color], [0.78, 0.08, PAL.rubikG.color]]) {
    sub.box(bx - 0.28, bx + 0.28, 0.94, 1.12, bz - 0.22, bz + 0.22, PAL.wood.color);
    sub.add(new THREE.DodecahedronGeometry(0.14, 0), fc, bx, 1.16, bz, 0.3, 0, 0, 1.2, 0.7, 1.0);
  }
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z); st.list.push(geo);
}

function buildGarden(st, x, y, z, ry, w = 4.6, len = 5.4) {
  // Vườn rau hàng rào gỗ bao quanh + 4 luống rau màu xanh/vàng/đỏ/cam
  const sub = new Batch(), hw = w / 2, hl = len / 2;
  const wood = PAL.wood.color, woodD = PAL.woodD.color, soil = PAL.soil.color;
  // Nền đất + viền gỗ thấp (chân âm -0.7 m tránh hở khi đất hơi nghiêng)
  sub.box(-hw, hw, -0.7, 0.08, -hl, hl, soil);
  // Cọc & thanh rào gỗ quanh chu vi (chừa cửa 1,2 m ở cạnh +z)
  const post = (px, pz) => sub.box(px - 0.07, px + 0.07, -0.5, 0.72, pz - 0.07, pz + 0.07, woodD);
  const railX = (x0, x1, pz) => {
    sub.box(x0, x1, 0.24, 0.31, pz - 0.03, pz + 0.03, wood);
    sub.box(x0, x1, 0.52, 0.59, pz - 0.03, pz + 0.03, wood);
  };
  const railZ = (px, z0, z1) => {
    sub.box(px - 0.03, px + 0.03, 0.24, 0.31, z0, z1, wood);
    sub.box(px - 0.03, px + 0.03, 0.52, 0.59, z0, z1, wood);
  };
  for (let i = 0; i <= 3; i++) {
    const px = -hw + (i / 3) * w, pz = -hl + (i / 3) * len;
    post(px, -hl); post(-hw, pz); post(hw, pz);
  }
  post(-hw, hl); post(-0.65, hl); post(0.65, hl); post(hw, hl);
  railX(-hw, hw, -hl); railX(-hw, -0.65, hl); railX(0.65, hw, hl);
  railZ(-hw, -hl, hl); railZ(hw, -hl, hl);
  // 4 luống đất nâng + rau củ nhiều màu (xanh, cam, vàng, đỏ)
  const cropCols = [PAL.leaf.color, PAL.rubikO.color, PAL.rubikY.color, PAL.rubikR.color];
  for (let r = 0; r < 4; r++) {
    const bx = -hw + 0.72 + r * ((w - 1.44) / 3), col = cropCols[r % 4];
    sub.box(bx - 0.32, bx + 0.32, 0.08, 0.22, -hl + 0.45, hl - 0.55, PAL.stoneWarmD.color);
    for (let k = 0; k < 5; k++) {
      const bz = -hl + 0.75 + k * ((len - 1.65) / 4);
      sub.add(new THREE.IcosahedronGeometry(0.16, 0), PAL.leafD.color, bx, 0.28, bz, k * 0.5, 0, 0, 1.1, 0.7, 1.1);
      sub.add(new THREE.DodecahedronGeometry(0.14, 0), col, bx + (k % 2 ? 0.05 : -0.05), 0.38, bz, k * 0.8, 0, 0, 1.0, 0.85, 1.0);
    }
  }
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z); st.list.push(geo);
}

function buildTableSet(st, x, y, z, ry) {
  // Bàn gỗ + 2 ghế băng + bình nhỏ
  const sub = new Batch(), wood = PAL.wood.color, woodD = PAL.woodD.color;
  sub.box(-0.72, 0.72, 0.68, 0.76, -0.42, 0.42, wood);
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.32, 0.32]) sub.box(sx - 0.05, sx + 0.05, -0.3, 0.68, sz - 0.05, sz + 0.05, woodD);
  for (const bz of [-0.72, 0.72]) {
    sub.box(-0.68, 0.68, 0.38, 0.44, bz - 0.16, bz + 0.16, wood);
    for (const sx of [-0.52, 0.52]) sub.box(sx - 0.04, sx + 0.04, -0.3, 0.38, bz - 0.14, bz + 0.14, woodD);
  }
  sub.cyl(0.15, 0.76, 0.05, 0.09, 0.22, PAL.rubikR.color, 6, 0.07);
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z); st.list.push(geo);
}

function buildCrateCluster(st, x, y, z, ry) {
  // Cụm thùng gỗ + thùng rượu đai sắt (1,4 × 0,9 × 1,2 m)
  const sub = new Batch();
  sub.cyl(-0.34, -0.25, -0.18, 0.28, 1.02, PAL.wood.color, 8, 0.25);
  sub.cyl(-0.34, 0.05, -0.18, 0.29, 0.06, PAL.iron.color, 8);
  sub.cyl(-0.34, 0.48, -0.18, 0.29, 0.06, PAL.iron.color, 8);
  sub.box(0.06, 0.62, -0.25, 0.52, -0.32, 0.24, PAL.wood.color);
  sub.box(0.04, 0.64, 0.22, 0.3, -0.34, 0.26, PAL.woodD.color);
  sub.box(-0.22, 0.24, -0.25, 0.38, 0.16, 0.62, PAL.woodD.color);
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z); st.list.push(geo);
}

function buildSignpost(st, x, y, z, ry) {
  // Biển chỉ đường gỗ nhỏ 0,9 × 2,0 × 0,2 m
  const sub = new Batch();
  sub.cyl(0, -0.3, 0, 0.08, 2.05, PAL.woodD.color, 6);
  sub.cyl(0, 1.75, 0, 0.11, 0.1, PAL.brass.color, 6);
  sub.box(-0.04, 0.68, 1.24, 1.54, -0.04, 0.04, PAL.wood.color);
  sub.box(-0.62, 0.04, 0.92, 1.2, -0.04, 0.04, PAL.stoneCreamL.color);
  const geo = sub.build(); geo.rotateY(ry); geo.translate(x, y, z); st.list.push(geo);
}

function buildStringLights(st, gl, a, b, sag, cols, bulbs = 7) {
  const n = 10; let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, p = [x, y, z];
    if (prev) {
      const dx = p[0] - prev[0], dy = p[1] - prev[1], dz = p[2] - prev[2], L = Math.hypot(dx, dy, dz) || 1;
      st.add(new THREE.BoxGeometry(0.04, 0.04, L), PAL.iron.color, (p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2, (p[2] + prev[2]) / 2, Math.atan2(dx, dz), -Math.asin(dy / L), 0);
    }
    prev = p;
  }
  for (let i = 0; i < bulbs; i++) {
    const t = (i + 0.5) / bulbs, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag - 0.14;
    gl.add(new THREE.OctahedronGeometry(0.13, 0), cols[i % cols.length], a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t);
  }
}

export function buildDetail(ctx, root) {
  const g = new THREE.Group();
  g.name = 'acad-village-detail';
  g.userData.detail = true;

  let seed = 9311;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hAt = (u, v) => { const [x, z] = toWorld(u, v); return heightLocal(u, v, x, z); };

  const st = new Batch(), gl = new Batch();

  // 1 & 2. Mười sáu nhà gỗ ống khói trên thảm cỏ phía bắc / tây / nam / đông quanh các lô (KHÔNG chạm Lô 0 & đường làng)
  const cottages = [
    // Dãy thảo nguyên phía tây Lô 0 (v = 25,2 < 34), quay mặt về +v
    [148.5, 25.2, Math.PI / 2, PAL.roof.color, 3],
    [159.0, 25.2, Math.PI / 2, PAL.roofL.color, 3],
    [169.5, 25.2, Math.PI / 2, PAL.shutter.color, 2],
    // Dãy bãi cỏ phía bắc đường làng (u = 131,0 < 137,4), quay mặt về +u
    [131.0, 39.2, 0, PAL.roof.color, 3],
    [131.0, 64.5, 0, PAL.roofD.color, 3],
    [131.0, 76.0, 0, PAL.roofL.color, 2],
    [131.0, 92.0, 0, PAL.shutter.color, 3],
    [131.0, 108.0, 0, PAL.roof.color, 2],
    [131.0, 124.0, 0, PAL.roofL.color, 3],
    [132.0, 146.0, 0, PAL.roofD.color, 2],
    // Dãy bãi cỏ phía nam sau các lô (u = 181,5 > 177), quay mặt về -u
    [181.5, 44.0, Math.PI, PAL.roofL.color, 3],
    [181.5, 70.0, Math.PI, PAL.roof.color, 3],
    [181.5, 96.0, Math.PI, PAL.shutter.color, 2],
    [181.5, 122.0, Math.PI, PAL.roofD.color, 3],
    [181.5, 148.0, Math.PI, PAL.roof.color, 2],
    // Bãi cỏ phía đông sau Lô 4 (v = 162,5 > 158,4), quay mặt về -v
    [148.5, 162.5, -Math.PI / 2, PAL.roofL.color, 3],
    [163.5, 162.5, -Math.PI / 2, PAL.shutter.color, 2],
  ];
  for (const [u, v, ry, rCol, nBoxes] of cottages) {
    const [x, z] = toWorld(u, v);
    buildCottage(st, gl, x, hAt(u, v), z, ry, rCol, nBoxes);
  }

  // 2b. Chín vườn rau hàng rào gỗ nhiều màu (xanh, cam, vàng, đỏ) xen kẽ các nhà gỗ
  const gardens = [
    [131.4, 46.8, 0, 4.4, 5.2],
    [131.4, 84.0, 0, 4.6, 5.4],
    [131.4, 116.0, 0, 4.6, 5.4],
    [131.6, 136.0, 0, 4.6, 5.4],
    [182.0, 57.5, Math.PI, 4.4, 5.0],
    [182.0, 83.5, Math.PI, 4.4, 5.0],
    [182.0, 109.5, Math.PI, 4.4, 5.0],
    [182.0, 135.5, Math.PI, 4.4, 5.0],
    [156.0, 162.8, -Math.PI / 2, 4.4, 5.2],
  ];
  for (const [u, v, ry, w, l] of gardens) {
    const [gx, gz] = toWorld(u, v);
    buildGarden(st, gx, hAt(u, v), gz, ry, w, l);
  }

  // 3. Một giếng đá giữa sân làng (u = 133,4, v = 51,8 — nhìn rõ cả ở góc top lẫn ground)
  {
    const [wx, wz] = toWorld(133.4, 51.8);
    buildWell(st, wx, hAt(133.4, 51.8), wz);
  }

  // 4. Tám quầy chợ mái bạt sọc quanh sân giếng & dọc rìa bắc đường làng (không lấn đường làng u = 137,4..141,6)
  const stalls = [
    [134.8, 46.2, 0, PAL.rubikR.color],
    [134.8, 57.4, 0, PAL.rubikB.color],
    [146.5, 57.2, -Math.PI / 2, PAL.rubikY.color],
    [153.5, 57.2, -Math.PI / 2, PAL.rubikR.color],
    [134.8, 70.2, 0, PAL.rubikG.color],
    [134.8, 100.0, 0, PAL.rubikO.color],
    [134.8, 130.0, 0, PAL.rubikY.color],
    [134.8, 152.5, 0, PAL.rubikB.color],
  ];
  for (const [u, v, ry, col] of stalls) {
    const [sx, sz] = toWorld(u, v);
    buildStall(st, sx, hAt(u, v), sz, ry, col);
  }

  // 4b. Bàn ghế ngoài trời, cụm thùng gỗ, biển chỉ đường & giàn đèn hội làng
  for (const [u, v, ry] of [
    [135.2, 51.8, 0], [134.2, 60.8, 0.3], [134.2, 88.2, -0.2], [134.2, 119.8, 0.15], [179.4, 62.5, 0], [179.4, 115.0, 0.4],
  ]) {
    const [tx, tz] = toWorld(u, v);
    buildTableSet(st, tx, hAt(u, v), tz, ry);
  }
  for (const [u, v, ry] of [
    [134.5, 42.6, 0.4], [134.5, 67.2, 1.2], [134.5, 95.8, 2.1], [134.5, 127.2, 0.7], [134.5, 149.2, 1.9],
    [144.8, 28.0, 0.5], [165.0, 28.0, 2.4], [179.5, 47.5, 1.1], [179.5, 99.5, 0.2], [152.0, 160.2, 1.6],
  ]) {
    const [cx, cz] = toWorld(u, v);
    buildCrateCluster(st, cx, hAt(u, v), cz, ry);
  }
  for (const [u, v, ry] of [
    [136.5, 32.8, 0.3], [136.5, 55.2, 0], [136.5, 83.2, 0], [136.5, 109.2, 0], [136.5, 135.2, 0],
  ]) {
    const [sx, sz] = toWorld(u, v);
    buildSignpost(st, sx, hAt(u, v), sz, ry);
  }
  const festoonCols = [PAL.lampGlow.color, PAL.rubikO.color, PAL.flowerPink.color, PAL.rubikY.color];
  for (const [u0, v0, u1, v1] of [
    [131.5, 45.0, 136.2, 57.5],
    [131.5, 59.0, 136.2, 70.5],
    [131.5, 92.5, 136.2, 104.5],
    [131.5, 124.5, 136.2, 135.5],
    [143.5, 55.8, 154.5, 58.6],
  ]) {
    const [x0, z0] = toWorld(u0, v0), [x1, z1] = toWorld(u1, v1);
    const y0 = hAt(u0, v0) + 3.6, y1 = hAt(u1, v1) + 3.6;
    buildStringLights(st, gl, [x0, y0, z0], [x1, y1, z1], 0.45, festoonCols, 7);
  }

  // 5. Hàng rào cọc trắng (≤ 46 đoạn) bao sân cỏ & viền ngoài Lô 0 (chừa lối vào rộng)
  const fences = [];
  // Dọc mép tây ngoài Lô 0 (v = 33,2, u chạy dọc z → xoay π/2)
  for (let k = 0; k < 10; k++) {
    if (k === 4 || k === 5) continue; // chừa cổng sang thảo nguyên tây
    const u = V.u0 + 1.8 + k * 3.35, v = V.v0 - 0.75;
    const [x, z] = toWorld(u, v);
    fences.push([x, V.y, z, Math.PI / 2, 1.0]);
  }
  // Mép nam ngoài Lô 0 (u = V.u1 + 0,75, v chạy dọc x → ry = 0)
  for (let k = 0; k < 7; k++) {
    const u = V.u1 + 0.75, v = V.v0 + 1.5 + k * 2.9;
    const [x, z] = toWorld(u, v);
    fences.push([x, V.y, z, 0, 1.0]);
  }
  // Hàng rào bao vườn các nhà gỗ phía bắc, nam & thảo nguyên tây
  for (const [u, v, ry] of [
    [135.8, 35.8, 0], [135.8, 42.6, 0], [135.8, 61.2, 0], [135.8, 68.0, 0], [135.8, 72.8, 0], [135.8, 79.2, 0],
    [135.8, 88.8, 0], [135.8, 95.2, 0], [135.8, 104.8, 0], [135.8, 111.2, 0], [135.8, 120.8, 0], [135.8, 127.2, 0],
    [144.2, 29.2, Math.PI / 2], [152.8, 29.2, Math.PI / 2], [155.4, 29.2, Math.PI / 2], [163.2, 29.2, Math.PI / 2],
    [166.0, 29.2, Math.PI / 2], [173.8, 29.2, Math.PI / 2], [142.3, 35.6, 0],
    [178.4, 67.0, 0], [178.4, 73.0, 0], [178.4, 93.0, 0], [178.4, 99.0, 0], [178.4, 119.0, 0], [178.4, 125.0, 0],
  ]) {
    const [x, z] = toWorld(u, v);
    fences.push([x, hAt(u, v), z, ry, 1.0]);
  }

  // 6. Hai mươi tư chậu hoa đá cạnh cửa nhà gỗ, bảng tin, giếng & đầu các lô
  const planterUV = [
    [139.6, 29.6], [139.6, 32.8], // 2 bên bảng tin đầu làng
    [142.3, 34.4], [142.3, 53.8], [142.3, 60.4], [142.3, 79.8], // đầu Lô 0 & Lô 1
    [142.3, 86.4], [142.3, 105.8], [142.3, 112.4], [142.3, 131.8], // đầu Lô 2 & Lô 3
    [133.4, 49.8], [133.4, 53.8], // 2 bên giếng làng
    [147.2, 27.9], [149.8, 27.9], [157.7, 27.9], [160.3, 27.9],
    [133.7, 38.0], [133.7, 40.4], [133.7, 63.3], [133.7, 65.7],
    [133.7, 90.8], [133.7, 93.2], [133.7, 106.8], [133.7, 109.2],
  ];
  const planters = planterUV.map(([u, v], i) => {
    const [x, z] = toWorld(u, v);
    return [x, hAt(u, v), z, i * 0.9, 1.0];
  });

  // 7. Bốn mươi cụm rêu + cỏ dọc bó vỉa đá các lô & chân rào (noCollide)
  const moss = [];
  for (let i = 0; i < 20; i++) {
    const u = V.u0 + 1.2 + i * 1.65, v = i % 2 ? V.v0 - 0.42 : V.v0 + V.lw + 0.42;
    const [x, z] = toWorld(u, v);
    moss.push([x, V.y + 0.02, z, rnd() * 6.28, 0.9 + rnd() * 0.25]);
  }
  for (let i = 0; i < 20; i++) {
    const v = 32 + i * 2.6, u = i % 2 ? 137.2 : 142.6;
    const [x, z] = toWorld(u, v);
    moss.push([x, hAt(u, v) + 0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.3]);
  }

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'acad-village-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-village-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mStatic,
    mGlow,
    makeInst(fenceProto(), fences.slice(0, 46), 1.35, 'acad-village-fences', false),
    makeInst(planterProto(), planters, 0.45, 'acad-village-planters', false),
    makeInst(mossProto(), moss, 0.45, 'acad-village-moss', true),
  );

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
