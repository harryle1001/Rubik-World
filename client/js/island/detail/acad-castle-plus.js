// detail/acad-castle-plus.js — Nâng mật độ đợt 2 (vòng 2) cho Lâu đài Học viện Pha Lê (acad-castle).
// Gọi từ detail/acad-castle.js, add vào cùng group 'acad-castle-detail' (7 lần vẽ thêm → tổng 11 ≤ 21).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { C, PLAT, CASTLE_L, TOWERS, WATCH } from '../academy/plan.js';

const Y = PLAT.y;
const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const AQUA_CRYSTAL = PAL.glass.color.clone().lerp(PAL.rubikB.color, 0.35);
const WATER_GLOW = PAL.glass.color.clone().lerp(PAL.lampGlow.color, 0.22);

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

function treeProto() {
  const b = new Batch();
  const woodD = PAL.woodD.color, wood = PAL.wood.color;
  const leaf = PAL.leaf.color, leafD = PAL.leafD.color, grass = PAL.grass.color;
  // Thân phân nhánh tự nhiên + 6 cụm tán 3 tông xanh (100% xanh tự nhiên, không kẹo mút)
  b.cyl(0, 0, 0, 0.32, 0.48, woodD, 6, 0.22);
  b.cyl(0, 0.42, 0, 0.22, 1.95, wood, 6, 0.14);
  b.add(new THREE.CylinderGeometry(0.08, 0.13, 1.25, 5), woodD, -0.32, 2.25, 0.18, 0.28, 0, 0.52);
  b.add(new THREE.CylinderGeometry(0.08, 0.12, 1.15, 5), woodD, 0.34, 2.35, -0.2, -0.24, 0, -0.48);
  b.add(new THREE.DodecahedronGeometry(1.22, 0), leafD, 0, 2.85, 0, 0.2, 0, 0, 1.18, 0.78, 1.12);
  b.add(new THREE.DodecahedronGeometry(1.02, 0), leaf, -0.78, 3.35, 0.42, 0.9, 0, 0, 1.05, 0.82, 0.98);
  b.add(new THREE.DodecahedronGeometry(0.95, 0), grass, 0.72, 3.45, -0.36, 1.7, 0, 0, 1.02, 0.8, 1.04);
  b.add(new THREE.DodecahedronGeometry(0.86, 0), leaf, 0.22, 3.85, 0.58, 2.3, 0, 0, 0.95, 0.76, 0.95);
  b.add(new THREE.DodecahedronGeometry(0.76, 0), leafD, -0.35, 4.05, -0.45, 0.6, 0, 0, 0.92, 0.74, 0.92);
  b.add(new THREE.DodecahedronGeometry(0.72, 0), grass, 0.05, 4.45, 0.05, 1.2, 0, 0, 1.0, 0.72, 1.0);
  return b.build();
}

function bushProto() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.46, 0), PAL.leafD.color, 0, 0.28, 0, 0.4, 0, 0, 1.25, 0.68, 1.15);
  b.add(new THREE.DodecahedronGeometry(0.36, 0), PAL.leaf.color, -0.26, 0.38, 0.12, 1.1, 0, 0, 1.05, 0.75, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.3, 0), PAL.grass.color, 0.25, 0.35, -0.1, 2.1, 0, 0, 1.0, 0.72, 1.0);
  for (const [dx, dy, dz, c] of [
    [-0.18, 0.62, 0.14, PAL.flowerRed.color],
    [0.16, 0.6, -0.1, PAL.flowerYellow.color],
  ]) b.add(new THREE.OctahedronGeometry(0.085, 0), c, dx, dy, dz);
  return b.build();
}

function wallBannerProto() {
  const b = new Batch();
  const cloth = shade('stoneCreamL', 1.08);
  const w = 0.85, h = 2.65;
  b.add(new THREE.CylinderGeometry(0.04, 0.04, w + 0.18, 6), PAL.brass.color, 0, 0, 0.09, 0, 0, Math.PI / 2);
  b.box(-w / 2, w / 2, -h * 0.78, -0.02, 0.04, 0.12, cloth);
  b.add(new THREE.ConeGeometry(w * 0.28, h * 0.24, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, -w * 0.24, -h * 0.88, 0.08, 0, 0, 0, 1.0, 1.0, 0.22);
  b.add(new THREE.ConeGeometry(w * 0.28, h * 0.24, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, w * 0.24, -h * 0.88, 0.08, 0, 0, 0, 1.0, 1.0, 0.22);
  b.box(-w / 2 - 0.03, w / 2 + 0.03, -0.1, 0.03, 0.03, 0.13, PAL.brass.color);
  return b.build();
}

function windowBoxProto() {
  const b = new Batch();
  b.box(-0.75, 0.75, 0, 0.28, -0.22, 0.22, PAL.woodD.color);
  b.box(-0.78, 0.78, 0.24, 0.3, -0.25, 0.25, PAL.wood.color);
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.leafD.color, -0.42, 0.38, 0, 0.3, 0, 0, 1.2, 0.68, 0.95);
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.leaf.color, 0, 0.4, 0.02, 1.1, 0, 0, 1.25, 0.72, 0.95);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.grass.color, 0.44, 0.38, -0.02, 2.0, 0, 0, 1.15, 0.68, 0.95);
  for (const [dx, c] of [[-0.5, PAL.flowerRed.color], [-0.16, PAL.flowerYellow.color], [0.18, PAL.flowerPink.color], [0.5, PAL.flowerWhite.color]]) {
    b.add(new THREE.OctahedronGeometry(0.085, 0), c, dx, 0.56, 0.06);
  }
  return b.build();
}

function addTieredFlowerBed(b, cx, cz, y0) {
  const cols = [PAL.flowerRed.color, PAL.flowerYellow.color, PAL.flowerPink.color, PAL.flowerWhite.color];
  b.box(cx - 1.35, cx + 1.35, y0, y0 + 0.34, cz - 1.35, cz + 1.35, PAL.stoneWarm.color);
  b.box(cx - 1.25, cx + 1.25, y0 + 0.32, y0 + 0.38, cz - 1.25, cz + 1.25, PAL.leafD.color);
  b.box(cx - 0.85, cx + 0.85, y0 + 0.36, y0 + 0.72, cz - 0.85, cz + 0.85, PAL.roofL.color);
  b.box(cx - 0.76, cx + 0.76, y0 + 0.7, y0 + 0.76, cz - 0.76, cz + 0.76, PAL.leaf.color);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, rx = cx + Math.cos(a) * 1.02, rz = cz + Math.sin(a) * 1.02;
    b.add(new THREE.OctahedronGeometry(0.11, 0), cols[i % cols.length], rx, y0 + 0.45, rz);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, rx = cx + Math.cos(a) * 0.44, rz = cz + Math.sin(a) * 0.44;
    b.add(new THREE.OctahedronGeometry(0.12, 0), cols[(i + 1) % cols.length], rx, y0 + 0.86, rz);
  }
}

function addCrystalCluster(gl, x, y, z, col, sc) {
  gl.add(new THREE.OctahedronGeometry(0.62 * sc, 0), col, x, y + 0.82 * sc, z, 0.25, 0.1, 0.08, 0.82, 2.05, 0.82);
  gl.add(new THREE.OctahedronGeometry(0.4 * sc, 0), col, x + 0.5 * sc, y + 0.45 * sc, z + 0.2 * sc, 0.4, 0.35, -0.45, 0.75, 1.7, 0.75);
  gl.add(new THREE.OctahedronGeometry(0.36 * sc, 0), PAL.lampGlow.color, x - 0.46 * sc, y + 0.4 * sc, z - 0.18 * sc, -0.35, -0.2, 0.42, 0.72, 1.6, 0.72);
}

export function* buildCastlePlusSteps(ctx, g) {
  let seed = 6899;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const surfY = (v, u) => (ctx && ctx.terrain ? Math.max(Y, ctx.terrain.heightAt(C[0] + v, C[1] + u)) : Y);

  const gr = new Batch(), st = new Batch(), gl = new Batch();
  const grass = PAL.grass.color, grassD = PAL.grassD.color, meadow = PAL.meadow.color;
  const sandWarm = PAL.sand.color.clone().lerp(PAL.path.color, 0.42);
  const sandSoft = PAL.path.color.clone().lerp(PAL.sandWet.color, 0.35);
  const stoneL = PAL.stoneCreamL.color, stoneC = PAL.stoneCream.color, stoneW = PAL.stoneWarmL.color, stoneD = PAL.stoneWarmD.color;

  // 1. Nền sân cát ấm sáng liền mạch (bỏ caro 4×4 gắt), điểm vài vệt mòn tự nhiên + lối đá cuội 2 tông viền quanh sân
  const addWarmSandPlane = (v0, v1, u0, u1) => {
    const ys = surfY((v0 + v1) * 0.5, (u0 + u1) * 0.5);
    gr.box(v0, v1, ys - 0.02, ys + 0.014, u0, u1, sandWarm);
  };
  // Sân Đại Sảnh: chừa lòng đài phun r 3,4 m quanh (0, -13)
  addWarmSandPlane(-28.4, -3.5, -51.4, 26.4);
  addWarmSandPlane(3.5, 28.4, -51.4, 26.4);
  addWarmSandPlane(-3.5, 3.5, -51.4, -16.5);
  addWarmSandPlane(-3.5, 3.5, -9.5, 26.4);
  // Sân Luyện Đũa & Sân Thảo Mộc
  addWarmSandPlane(-105.0, -43.0, -51.4, -29.0);
  addWarmSandPlane(-105.0, -43.0, 13.0, 26.4);
  addWarmSandPlane(-53.0, -43.0, -29.0, 13.0);
  addWarmSandPlane(-105.0, -95.0, -29.0, 13.0);
  addWarmSandPlane(43.0, 105.0, -51.4, 26.4);

  // Vệt mòn & đốm đất tự nhiên rải nhẹ (không lưới caro)
  for (const [vx, uz, rx, rz] of [
    [-12, 8, 2.2, 1.5], [14, -4, 2.4, 1.7], [-9, -26, 2.0, 1.4], [11, -35, 2.5, 1.6],
    [-16, -4, 1.8, 2.2], [17, 14, 1.9, 1.4], [-5, 19, 2.2, 1.3], [6, -42, 2.1, 1.5],
    [-58, 12, 2.6, 1.8], [-88, -18, 2.4, 1.9], [58, -12, 2.5, 1.8], [88, 10, 2.3, 1.7],
  ]) {
    const ys = surfY(vx, uz);
    gr.box(vx - rx, vx + rx, ys - 0.01, ys + 0.018, uz - rz, uz + rz, sandSoft);
  }

  // Lối đá cuội 2–3 tông tinh gọn viền quanh Sân Đại Sảnh (khớp concept ground-sau-a.png)
  const cobbleCols = [stoneL, stoneC, stoneW];
  const addCobbleStrip = (v0, v1, u0, u1) => {
    const stepV = 1.05, stepU = 0.95;
    for (let row = 0, u = u0; u < u1 - 0.1; row++, u += stepU) {
      const off = (row % 2) * (stepV * 0.45);
      for (let v = v0 - off; v < v1 - 0.1; v += stepV) {
        const va = Math.max(v0, v + 0.04), vb = Math.min(v1, v + stepV - 0.04);
        const ua = u + 0.04, ub = Math.min(u1, u + stepU - 0.04);
        if (vb - va < 0.25) continue;
        const ys = surfY((va + vb) * 0.5, (ua + ub) * 0.5);
        gr.box(va, vb, ys - 0.01, ys + 0.026, ua, ub, cobbleCols[Math.floor(rnd() * cobbleCols.length)]);
      }
    }
  };
  addCobbleStrip(-28.4, -23.6, -51.0, 26.0);
  addCobbleStrip(23.6, 28.4, -51.0, 26.0);
  yield;
  addCobbleStrip(-23.6, -5.8, 21.4, 26.0);
  addCobbleStrip(5.8, 23.6, 21.4, 26.0);
  yield;
  addCobbleStrip(-23.6, -5.8, -51.0, -46.4);
  addCobbleStrip(5.8, 23.6, -51.0, -46.4);
  yield;

  // Thảm cỏ 2 tông + bó vỉa đá ở góc sân (giữ Sân Đại Sảnh thoáng rộng như concept, tránh đè lối đi/thảm đá)
  const lawns = [
    [-23.2, -14.8, -46.0, -34.0, grassD],
    [14.8, 23.2, -46.0, -34.0, grassD],
    [-25.0, -14.5, -88.0, -57.0, meadow],
    [14.5, 25.0, -88.0, -57.0, meadow],
    [-103.0, -83.0, 8.5, 23.5, grass],
    [-64.5, -44.5, 8.5, 23.5, grassD],
    [-103.0, -85.0, -47.0, -31.0, meadow],
    [-64.5, -44.5, -91.0, -68.0, grass],
    [45.5, 63.0, 6.5, 23.5, grass],
    [85.0, 102.5, 6.5, 23.5, grass],
    [45.5, 63.0, -78.0, -29.0, grassD],
    [85.0, 102.5, -78.0, -29.0, grassD],
  ];
  for (const [v0, v1, u0, u1, col] of lawns) {
    const ys = surfY((v0 + v1) * 0.5, (u0 + u1) * 0.5);
    gr.box(v0 - 0.3, v1 + 0.3, ys - 0.01, ys + 0.03, u0 - 0.3, u1 + 0.3, stoneD);
    gr.box(v0, v1, ys + 0.005, ys + 0.036, u0, u1, col);
  }
  // Vành đá sáng quanh đài phun + gạch điểm nhấn Rubik gọn dọc mép lối lát (khớp concept ground-sau-a.png)
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, rx = Math.cos(a) * 4.85, rz = -13 + Math.sin(a) * 4.85;
    const ys = surfY(rx, rz);
    gr.add(new THREE.BoxGeometry(1.05, 0.03, 0.65), k % 2 ? stoneW : stoneL, rx, ys + 0.022, rz, -a);
  }
  const rubikCols = [PAL.rubikR.color, PAL.rubikY.color, PAL.rubikB.color, PAL.rubikG.color];
  for (const [v, u] of [[-12.5, 19.6], [12.5, 19.6], [-21.6, 15.0], [21.6, 15.0], [-21.6, -12.0], [21.6, -12.0]]) {
    const ys = surfY(v, u);
    for (let k = 0; k < 3; k++) {
      gr.box(v - 0.42, v + 0.42, ys, ys + 0.032, u + k * 0.98 - 0.42, u + k * 0.98 + 0.42, rubikCols[(k + Math.abs(v | 0)) % 4]);
    }
  }

  // 2. Đài phun cầu vồng + mặt nước phát sáng + mảnh pha lê nhỏ gọn quanh thành hồ (không chắn tầm mắt mặt đất)
  const fx = 0, fz = -13;
  gl.add(new THREE.CircleGeometry(3.45, 24).rotateX(-Math.PI / 2), WATER_GLOW, fx, Y + 0.56, fz);
  const bowCols = [PAL.rubikR.color, PAL.rubikO.color, PAL.rubikY.color, PAL.rubikG.color, PAL.rubikB.color];
  bowCols.forEach((bc, bi) => {
    gl.add(new THREE.TorusGeometry(2.55 + bi * 0.11, 0.055, 5, 22, Math.PI), bc, fx, Y + 0.62, fz, 0, Math.PI / 6, 0);
  });
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + 0.25, rx = fx + Math.cos(a) * 3.55, rz = fz + Math.sin(a) * 3.55;
    gl.add(new THREE.OctahedronGeometry(0.14, 0), k % 2 ? AMETHYST : AQUA_CRYSTAL, rx, Y + 0.78, rz, 0.2, a, 0.1, 0.85, 1.5, 0.85);
  }

  // 3. Luống hoa bậc 2 tầng dọc mép lối đi bên & ghế gỗ (né cờ bonus.js tại v=±21,5)
  for (const [bx, bz] of [
    [-24.2, 6.5], [24.2, 6.5], [-24.2, -24.5], [24.2, -24.5],
    [54.2, -13.0], [93.8, -13.0],
  ]) addTieredFlowerBed(st, bx, bz, surfY(bx, bz));
  yield;

  for (const [bx, bz, ry] of [
    [-24.0, 14.5, Math.PI / 2], [24.0, 14.5, -Math.PI / 2],
    [-24.0, -14.5, Math.PI / 2], [24.0, -14.5, -Math.PI / 2],
    [-13.5, 20.6, Math.PI], [13.5, 20.6, Math.PI],
  ]) {
    const ys = surfY(bx, bz);
    const bb = new Batch();
    bb.box(-1.0, 1.0, 0.42, 0.52, -0.28, 0.28, PAL.wood.color);
    bb.box(-0.95, 0.95, 0.52, 0.95, -0.28, -0.18, PAL.woodD.color);
    bb.box(-0.88, -0.74, 0, 0.42, -0.24, 0.24, PAL.iron.color);
    bb.box(0.74, 0.88, 0, 0.42, -0.24, 0.24, PAL.iron.color);
    const bg = bb.build(); bg.rotateY(ry); bg.translate(bx, ys, bz); st.list.push(bg);
  }

  // 4. Áo mặt tiền (bám mặt tường Đại Sảnh u=-55 và dãy trước u=30, không đổi khối gốc):
  //    Khung gỗ chữ thập, gờ đá sáng, mảng gạch Rubik màu & cửa sổ kính màu sáng ấm
  const addFacadePanel = (v, u, nZ, yBase) => {
    const z0 = u + nZ * 0.08, z1 = u + nZ * 0.24;
    const za = Math.min(z0, z1), zb = Math.max(z0, z1);
    st.box(v - 2.4, v + 2.4, yBase, yBase + 0.3, za, zb, stoneL);
    st.box(v - 2.3, v + 2.3, yBase + 4.4, yBase + 4.7, za, zb, PAL.woodD.color);
    for (const dx of [-2.1, 0, 2.1]) st.box(v + dx - 0.14, v + dx + 0.14, yBase + 0.3, yBase + 4.4, za, zb, PAL.wood.color);
    for (const [dx, wc] of [[-1.05, PAL.rubikY.color], [1.05, AQUA_CRYSTAL]]) {
      st.box(v + dx - 0.58, v + dx + 0.58, yBase + 1.1, yBase + 3.5, za, zb, stoneL);
      gl.box(v + dx - 0.42, v + dx + 0.42, yBase + 1.25, yBase + 3.35, Math.min(u + nZ * 0.12, u + nZ * 0.26), Math.max(u + nZ * 0.12, u + nZ * 0.26), wc);
    }
    for (let k = 0; k < 3; k++) {
      st.box(v - 1.5 + k * 1.1, v - 0.7 + k * 1.1, yBase + 0.45, yBase + 0.95, za, zb, rubikCols[(k + Math.abs(v | 0)) % 4]);
    }
  };
  for (const v of [-20, -14, 14, 20]) addFacadePanel(v, -54.9, 1, Y + 8.4);
  for (const v of [-22, -16, 16, 22]) addFacadePanel(v, 29.9, -1, Y + 8.4);
  // Mặt tiền Đại Sảnh (u = -54,9, v = -10..10): viền đá vòm cửa, 3 cửa sổ màu lớn, dải ô Rubik & khối Rubik 2 bên chân tường
  st.box(-4.2, -3.5, Y, Y + 8.4, -55.0, -54.7, stoneL);
  st.box(3.5, 4.2, Y, Y + 8.4, -55.0, -54.7, stoneL);
  st.box(-4.4, 4.4, Y + 8.1, Y + 8.7, -55.0, -54.65, stoneC);
  addFacadePanel(-6.8, -54.9, 1, Y + 12.0);
  addFacadePanel(6.8, -54.9, 1, Y + 12.0);
  for (const [vx, wc] of [[-2.2, PAL.rubikY.color], [0, PAL.rubikO.color], [2.2, AQUA_CRYSTAL]]) {
    st.box(vx - 0.85, vx + 0.85, Y + 12.2, Y + 16.0, -55.0, -54.68, PAL.woodD.color);
    gl.box(vx - 0.65, vx + 0.65, Y + 12.45, Y + 15.75, -54.92, -54.62, wc);
  }
  for (let k = -3; k <= 3; k++) {
    st.box(k * 1.15 - 0.45, k * 1.15 + 0.45, Y + 9.2, Y + 10.0, -55.0, -54.72, rubikCols[(k + 4) % 4]);
  }
  yield;
  // Khối Rubik màu hai bên cửa Đại Sảnh (khớp góc phải concept ground-sau-a.png)
  for (const [v0, v1, y0, y1, u0, u1, col] of [
    [-9.8, -7.8, Y, Y + 1.4, -54.8, -53.2, PAL.rubikB.color],
    [-7.8, -6.0, Y, Y + 1.4, -54.8, -53.2, PAL.rubikR.color],
    [-9.5, -7.5, Y + 1.4, Y + 2.8, -54.8, -53.4, PAL.rubikY.color],
    [6.0, 7.8, Y, Y + 1.4, -54.8, -53.2, PAL.rubikG.color],
    [7.8, 9.8, Y, Y + 1.4, -54.8, -53.2, PAL.rubikY.color],
    [7.5, 9.5, Y + 1.4, Y + 2.8, -54.8, -53.4, PAL.rubikR.color],
  ]) st.box(v0, v1, y0, y1, u0, u1, col);

  // 5. Tinh thể ×φ cỡ trên chóp TẤT CẢ các tháp, chòi mái & cụm tinh thể bay cao trên bầu trời sân
  const towerCols = [AMETHYST, AQUA_CRYSTAL, PAL.rubikB.color, PAL.rubikR.color, PAL.rubikY.color];
  TOWERS.forEach(([u, v, r, h, rh], i) => {
    addCrystalCluster(gl, v, Y + h + rh + 0.2, u, towerCols[i % towerCols.length], 1.75 * PHI * 0.72);
  });
  CASTLE_L.turrets.forEach(([u, v, r, top], i) => {
    addCrystalCluster(gl, v, Y + top + r * PHI ** 3 - 0.1, u, towerCols[(i + 2) % towerCols.length], 1.45 * PHI * 0.72);
  });
  CASTLE_L.masses.forEach(([u0, u1, v0, v1, top, rh], i) => {
    const alongV = v1 - v0 > u1 - u0, a0 = alongV ? v0 : u0, a1 = alongV ? v1 : u1;
    for (const a of [a0 + 1.2, a1 - 1.2]) {
      const [vx, uz] = alongV ? [a, (u0 + u1) / 2] : [(v0 + v1) / 2, a];
      addCrystalCluster(gl, vx, Y + top + rh + 5.6, uz, towerCols[(i + 1) % towerCols.length], 1.35);
    }
  });
  const A = CASTLE_L.astro;
  addCrystalCluster(gl, A.v, Y + A.h + A.roof - 0.2, A.u, AMETHYST, 2.2);
  const [bu, bv, br] = CASTLE_L.bridge.tower;
  addCrystalCluster(gl, bv, Y + 21 + br * PHI ** 3 - 0.2, bu, AQUA_CRYSTAL, 1.8);
  yield;
  WATCH.at.forEach(([wu, wv], i) => {
    addCrystalCluster(gl, wv, Y + WATCH.h + 1.2, wu, towerCols[(i + 1) % towerCols.length], 1.25);
  });
  // Đảo đá pha lê lơ lửng cao trên tường thành + tinh thể bay cao trên sân (như concept top-sau-a.png & ground-sau-a.png)
  for (const [cx, cy, cz, cc, sc] of [
    [-22, Y + 27.5, -55, AMETHYST, 1.25],
    [22, Y + 28.5, -55, AQUA_CRYSTAL, 1.25],
  ]) {
    st.add(new THREE.DodecahedronGeometry(1.15 * sc, 0), PAL.stoneWarmD.color, cx, cy - 0.6, cz, 0.2, 0.4, 0, 1.2, 0.55, 1.1);
    addCrystalCluster(gl, cx, cy, cz, cc, sc);
  }
  for (const [cx, cy, cz, cc, sc] of [
    [-12, Y + 21.5, -6, AMETHYST, 1.15],
    [13, Y + 22.0, -24, PAL.rubikO.color, 1.05],
    [6, Y + 23.0, 2, PAL.rubikY.color, 0.95],
  ]) addCrystalCluster(gl, cx, cy, cz, cc, sc);

  // 6. Cờ phướn treo tường bám đúng chiều cao tường & bậu hoa cửa sổ
  yield;
  const bannerCols = [PAL.rubikR.color, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikG.color, AMETHYST];
  const wallBanners = [];
  for (let i = 0, u = -92; u <= 22; i++, u += 14) {
    if (Math.abs(u) < 6.5) continue;
    wallBanners.push([-31.85, Y + 11.4, u, Math.PI / 2, 0.9, bannerCols[i % 5]]);
    wallBanners.push([31.85, Y + 11.4, u, -Math.PI / 2, 0.9, bannerCols[(i + 2) % 5]]);
    wallBanners.push([-40.15, Y + 11.4, u, -Math.PI / 2, 0.9, bannerCols[(i + 1) % 5]]);
    wallBanners.push([40.15, Y + 11.4, u, Math.PI / 2, 0.9, bannerCols[(i + 3) % 5]]);
  }
  for (const [vx, uy, uz, ry, ci] of [
    [-16, Y + 16.5, 29.85, Math.PI, 0], [16, Y + 16.5, 29.85, Math.PI, 1],
    [-9.5, Y + 16.5, -54.85, 0, 2], [9.5, Y + 16.5, -54.85, 0, 4],
    [-74, Y + 16.5, 29.85, Math.PI, 3], [74, Y + 16.5, 29.85, Math.PI, 0],
    [-108.4, Y + 16.5, -24, Math.PI / 2, 1], [108.4, Y + 16.5, -24, -Math.PI / 2, 2],
  ]) wallBanners.push([vx, uy, uz, ry, 1.0, bannerCols[ci]]);

  const wboxes = [];
  for (const u of [-46, -34, -22, -10, 4, 16]) {
    wboxes.push([-31.7, Y + 7.75, u, Math.PI / 2, 1.0]);
    wboxes.push([31.7, Y + 7.75, u, -Math.PI / 2, 1.0]);
  }
  for (const v of [-24, -18, 18, 24]) {
    wboxes.push([v, Y + 7.75, -54.7, 0, 1.0]);
    wboxes.push([v, Y + 7.75, 29.7, Math.PI, 1.0]);
  }
  yield;

  // 7. Cây xanh nhiều tán 3 tông xanh (InstancedMesh có itemR — trên thảm cỏ góc/cánh ngoài, không chắn giữa sân) & bụi hoa
  const trees = [
    [-19.2, surfY(-19.2, -40.0), -40.0, 0.7, 0.96], [19.2, surfY(19.2, -40.0), -40.0, 2.9, 0.96],
    [-25.2, surfY(-25.2, 22.0), 22.0, 0.3, 0.9], [25.2, surfY(25.2, 22.0), 22.0, 2.4, 0.9],
    [-19.5, surfY(-19.5, -72.5), -72.5, 1.9, 1.02], [19.5, surfY(19.5, -72.5), -72.5, 4.4, 1.02],
    [-93.0, surfY(-93.0, 16.0), 16.0, 0.5, 1.05], [-54.5, surfY(-54.5, 16.0), 16.0, 2.1, 1.0],
    [-94.0, surfY(-94.0, -39.0), -39.0, 1.4, 0.98], [-54.5, surfY(-54.5, -79.5), -79.5, 3.2, 1.02],
    [54.2, surfY(54.2, 15.0), 15.0, 0.9, 1.0], [93.8, surfY(93.8, 15.0), 15.0, 2.6, 1.0],
    [54.2, surfY(54.2, -42.0), -42.0, 1.7, 1.05], [93.8, surfY(93.8, -42.0), -42.0, 4.1, 1.05],
    [54.2, surfY(54.2, -66.0), -66.0, 0.3, 1.0], [93.8, surfY(93.8, -66.0), -66.0, 3.5, 1.0],
  ];

  const bushes = [];
  for (const [v0, v1, u0, u1] of lawns) {
    const edgeV = v1 < -40 ? v1 - 0.85 : (v0 > 40 ? (v0 < 70 ? v1 - 0.85 : v0 + 0.85) : (v0 < 0 ? v1 - 0.75 : v0 + 0.75));
    for (let u = u0 + 2.2; u <= u1 - 2.0; u += 6.2) {
      bushes.push([edgeV, surfY(edgeV, u), u, rnd() * 6.28, 0.85 + rnd() * 0.25]);
    }
  }
  // Bụi cây dọc mép lối đá cuội Sân Đại Sảnh (không chắn lối)
  for (const u of [-42, -32, -20, -8, 8, 18]) {
    bushes.push([-25.4, surfY(-25.4, u), u, rnd() * 6.28, 0.85]);
    bushes.push([25.4, surfY(25.4, u), u, rnd() * 6.28, 0.85]);
  }

  const mGround = new THREE.Mesh(
    yield* gr.buildSteps(180),
    matV().userData._patch || (matV().userData._patch = (() => {
      const m = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      m.userData.shared = true;
      return m;
    })()),
  );
  mGround.name = 'acad-castle-plus-ground-grass';
  mGround.castShadow = false;
  mGround.receiveShadow = true;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;
  yield;

  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-castle-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(180), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mGlow.name = 'acad-castle-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  yield;
  const inst = [];
  for (const args of [
    [wallBannerProto(), wallBanners, 1.5, 'acad-castle-plus-banners', true],
    [windowBoxProto(), wboxes, 0.8, 'acad-castle-plus-windowboxes', true],
    [treeProto(), trees, 0.65, 'acad-castle-plus-trees', false],
    [bushProto(), bushes, 0.45, 'acad-castle-plus-bushes-grass', true],
  ]) { const m = makeInst(...args); if (m) inst.push(m); yield; }
  g.add(mGround, mStatic, mGlow, ...inst);
}
export function buildCastlePlus(ctx, g) { for (const _ of buildCastlePlusSteps(ctx, g)); }
