// detail/acad-quay-plus.js — Nâng mật độ đợt 2 (vòng 2) cho Bến thuyền Học viện Pha Lê (acad-quay).
// Gọi từ detail/acad-quay.js, add vào cùng group 'acad-quay-detail' (6 lần vẽ thêm → tổng 12 ≤ 21).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { C, QUAY, quayY } from '../academy/plan.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const CYAN_GLOW = PAL.glass.color.clone().lerp(PAL.lampGlow.color, 0.382);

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

function cargoStackProto() {
  const b = new Batch();
  const wood = PAL.wood.color, woodD = PAL.woodD.color, woodL = shade('wood', 1.16);
  const sack = PAL.sand.color, sackD = PAL.sandWet.color, iron = PAL.iron.color;
  b.box(-0.56, 0.16, 0, 0.62, -0.36, 0.36, wood);
  b.box(-0.58, 0.18, 0.56, 0.64, -0.38, 0.38, woodD);
  b.box(-0.46, 0.08, 0.64, 1.12, -0.28, 0.28, woodL);
  b.cyl(0.4, 0, -0.18, 0.24, 0.6, wood, 8, 0.22);
  b.cyl(0.4, 0.46, -0.18, 0.25, 0.045, iron, 8);
  b.add(new THREE.DodecahedronGeometry(0.25, 0), sack, 0.36, 0.23, 0.26, 0.2, 0, 0, 1.15, 0.9, 1.0);
  b.add(new THREE.DodecahedronGeometry(0.19, 0), sackD, 0.16, 0.46, 0.2, 0.6, 0, 0, 1.1, 0.78, 1.05);
  return b.build();
}

function shrubProto() {
  const b = new Batch();
  const leaf = PAL.leaf.color, leafD = PAL.leafD.color, grass = PAL.grass.color;
  b.add(new THREE.DodecahedronGeometry(0.46, 0), leafD, 0, 0.26, 0, 0.3, 0, 0, 1.3, 0.76, 1.15);
  b.add(new THREE.DodecahedronGeometry(0.36, 0), leaf, -0.28, 0.38, 0.14, 1.1, 0, 0, 1.12, 0.85, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.3, 0), grass, 0.26, 0.36, -0.12, 2.0, 0, 0, 1.05, 0.82, 1.0);
  b.add(new THREE.OctahedronGeometry(0.085, 0), PAL.flowerYellow.color, -0.18, 0.6, 0.16);
  b.add(new THREE.OctahedronGeometry(0.08, 0), PAL.flowerPink.color, 0.22, 0.54, -0.05);
  return b.build();
}

function cliffVineProto() {
  const b = new Batch();
  const leaf = PAL.leaf.color, leafD = PAL.leafD.color, grass = PAL.grass.color;
  // Cụm rêu đá bám sát mặt vách (-5,5..+0,15) + dây leo xanh rủ tự nhiên (không lơ lửng)
  b.add(new THREE.DodecahedronGeometry(1.15, 0), leafD, 0, 0.05, -0.35, 0.2, 0.4, 0, 1.35, 0.36, 1.1);
  b.add(new THREE.DodecahedronGeometry(0.95, 0), grass, -0.45, 0.12, -0.15, 0.9, 0.1, 0, 1.15, 0.32, 0.85);
  for (const [dx, dy, sy, c] of [
    [-0.82, -0.8, 2.0, leafD],
    [0.05, -1.2, 2.5, leaf],
    [0.85, -0.72, 1.8, grass],
    [-0.38, -1.9, 1.6, leaf],
    [0.5, -1.7, 1.5, leafD],
  ]) {
    b.add(new THREE.DodecahedronGeometry(0.46, 0), c, dx, dy, 0.12, 0.3, 0, 0, 0.94, sy, 0.58);
  }
  b.add(new THREE.OctahedronGeometry(0.1, 0), PAL.flowerYellow.color, -0.25, -0.45, 0.36);
  return b.build();
}

function addNetGrid(b, x0, x1, y0, y1, z0, z1, rows, cols, col) {
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, y = y0 + (y1 - y0) * t;
    b.add(new THREE.BoxGeometry(Math.max(0.03, Math.abs(x1 - x0)), 0.025, Math.max(0.03, Math.abs(z1 - z0))), col, (x0 + x1) / 2, y, (z0 + z1) / 2);
  }
  for (let j = 0; j <= cols; j++) {
    const t = j / cols, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    b.add(new THREE.BoxGeometry(0.025, y1 - y0, 0.025), col, x, (y0 + y1) / 2, z);
  }
}

export function* buildQuayPlusSteps(ctx, g) {
  let seed = 4219;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const Q = QUAY, u0 = Q.u0, u1 = Q.u0 + Q.w, uEdge = u1 + 3; // u0=55, u1=63, uEdge=66
  const st = new Batch(), gl = new Batch(), gr = new Batch();
  const wood = PAL.wood.color, woodD = PAL.woodD.color, woodL = shade('wood', 1.15);
  const stoneL = PAL.stoneCreamL.color, stoneC = PAL.stoneCream.color, stoneW = PAL.stoneWarmL.color, stoneD = PAL.stoneWarm.color;
  const sand = PAL.sand.color, pathC = PAL.path.color, rope = PAL.sand.color;
  const terracotta = shade('roofL', 0.88);

  // Tìm toạ độ u bám sát mặt vách đá thật ở độ cao y (lùi vào trong vách 0,6 m để trụ/gờ đá cắm chắc)
  const cliffU = (v, y) => {
    if (!ctx || !ctx.terrain) return u0 - 0.5;
    for (let u = u0 - 16; u <= u0 + 4; u += 0.5) {
      if (ctx.terrain.heightAt(C[0] + v, C[1] + u) <= y) return u - 0.6;
    }
    return u0 - 0.6;
  };

  // 1. Nền bến đá ấm hài hoà (lối cát giữa v=7,4..12,6 + phiến đá chữ nhật so le 2 bên) + ván gỗ ấm trên dốc
  gr.box(0.25, 20.75, Q.y - 0.01, Q.y + 0.015, u0 + 0.25, uEdge - 0.25, PAL.stoneWarm.color);
  gr.box(7.4, 12.6, Q.y, Q.y + 0.02, u0 + 0.4, uEdge - 0.4, pathC);
  const paveTones = [stoneW, stoneD, terracotta, pathC, shade('stoneWarm', 0.92)];
  const layApron = (vStart, vEnd) => {
    for (let row = 0, u = u0 + 0.35; u < uEdge - 0.4; row++, u += 0.78) {
      const stepV = 1.18, off = (row % 2) * (stepV * 0.45);
      for (let v = vStart - off; v < vEnd - 0.1; v += stepV) {
        const va = Math.max(vStart, v + 0.04), vb = Math.min(vEnd, v + stepV - 0.04);
        const ua = u + 0.04, ub = Math.min(uEdge - 0.35, u + 0.74);
        if (vb - va < 0.3) continue;
        const c = paveTones[Math.floor(rnd() * paveTones.length)];
        gr.box(va, vb, Q.y - 0.005, Q.y + 0.024, ua, ub, c);
      }
    }
  };
  layApron(0.35, 7.4);
  yield;
  layApron(12.6, 20.65);
  yield;

  // Ván gỗ ấm tự nhiên trên 2 nhánh dốc đá
  const plankCols = [wood, woodL, shade('wood', 0.92), sand, pathC];
  const ang1 = Math.atan((Q.ymid - Q.y) / Q.v0);
  for (let i = 0, v = -2.0; v >= Q.v0 + 1.5; i++, v -= 1.05) {
    const ry = quayY(u0 + 1, v);
    if (ry === null) continue;
    gr.add(new THREE.BoxGeometry(0.92, 0.03, Q.w - 1.1), plankCols[i % plankCols.length], v, ry + 0.018, (u0 + u1) / 2 - 0.1, 0, 0, ang1);
  }
  const ang2 = Math.atan((Q.y_top - Q.ymid) / (Q.v2 - Q.v0));
  for (let i = 0, v = Q.v0 + 2.0; v <= Q.v2 - 1.5; i++, v += 1.05) {
    const ry = quayY(u0 - 1, v);
    if (ry === null) continue;
    gr.add(new THREE.BoxGeometry(0.92, 0.03, Q.w - 1.1), plankCols[(i + 2) % plankCols.length], v, ry + 0.018, u0 - Q.w / 2, 0, 0, ang2);
  }
  // Dải rêu xanh chân vách & mép dốc
  for (let i = 0, v = -18; v <= 20.5; i++, v += 1.8) {
    const ry = v >= 0 ? Q.y : quayY(u0 + 0.5, v);
    if (ry === null) continue;
    gr.box(v - 0.85, v + 0.85, ry, ry + 0.028, u0 + 0.05, u0 + 0.52, i % 2 ? PAL.grassD.color : PAL.grass.color);
  }

  // 2. Tường khối Rubik khổng lồ bên trái bến + cột ống rune phép + cụm tháp cổng vách đá bên phải (khớp concept ground-sau-a.png)
  const rubikWall = [
    [0.6, 3.6, Q.y, Q.y + 1.4, u0 - 0.5, u0 + 0.55, PAL.rubikR.color],
    [3.6, 6.4, Q.y, Q.y + 1.4, u0 - 0.5, u0 + 0.5, PAL.rubikB.color],
    [0.6, 3.2, Q.y + 1.4, Q.y + 3.5, u0 - 0.6, u0 + 0.58, PAL.rubikY.color],
    [3.2, 4.9, Q.y + 1.4, Q.y + 2.6, u0 - 0.6, u0 + 0.52, PAL.rubikO.color],
    [4.9, 6.4, Q.y + 1.4, Q.y + 2.7, u0 - 0.6, u0 + 0.5, PAL.rubikB.color],
    [0.6, 3.3, Q.y + 3.5, Q.y + 5.2, u0 - 0.7, u0 + 0.52, PAL.rubikG.color],
    [3.3, 5.6, Q.y + 2.7, Q.y + 5.3, u0 - 0.7, u0 + 0.58, PAL.rubikB.color],
    [5.6, 8.0, Q.y + 2.7, Q.y + 5.3, u0 - 0.7, u0 + 0.54, PAL.rubikG.color],
    [0.6, 4.4, Q.y + 5.3, Q.y + 8.6, u0 - 0.8, u0 + 0.6, PAL.rubikR.color],
    [4.4, 7.2, Q.y + 5.3, Q.y + 7.0, u0 - 0.8, u0 + 0.54, PAL.rubikY.color],
  ];
  for (const [x0, x1, y0, y1, z0, z1, col] of rubikWall) st.box(x0, x1, y0, y1, z0, z1, col);

  // Cột ống rune phép đặt trên bệ đá tại chân vách
  st.box(10.2, 12.6, Q.y, Q.y + 0.9, u0 - 0.6, u0 + 0.8, stoneD);
  st.cyl(11.4, Q.y + 0.8, u0 - 0.1, 0.88, 21, PAL.stoneWarmD.color, 8, 0.8);
  for (const ry of [3.5, 8.2, 13.0, 17.8]) {
    st.cyl(11.4, Q.y + ry, u0 - 0.1, 1.02, 0.45, stoneL, 8, 1.02);
    gl.cyl(11.4, Q.y + ry + 0.55, u0 - 0.1, 0.92, 0.22, ry % 2 ? AMETHYST : CYAN_GLOW, 8, 0.92);
  }

  // Cụm tháp đá bậc + cầu cổng bên phải bến (v = 13,5..22) che vách trơn
  const cliffRock = shade('stoneWarm', 0.65);
  st.box(13.6, 22.0, Q.y, Q.y + 9.5, u0 - 3.5, u0 + 0.55, cliffRock);
  st.box(14.6, 20.4, Q.y + 0.2, Q.y + 8.6, u0 - 0.4, u0 + 0.85, stoneC);
  st.box(15.6, 19.4, Q.y + 8.6, Q.y + 11.2, u0 - 0.5, u0 + 0.72, stoneD);
  st.box(16.3, 18.7, Q.y + 0.2, Q.y + 4.4, u0 + 0.55, u0 + 0.92, PAL.woodD.color);
  gl.add(new THREE.OctahedronGeometry(0.45, 0), AMETHYST, 17.5, Q.y + 6.8, u0 + 0.95, 0.2, 0, 0, 0.85, 1.85, 0.85);
  gl.add(new THREE.OctahedronGeometry(0.32, 0), PAL.rubikO.color, 15.1, Q.y + 5.2, u0 + 0.92, -0.2, 0, 0, 0.8, 1.6, 0.8);
  gl.add(new THREE.OctahedronGeometry(0.55, 0), AMETHYST, 17.5, Q.y + 12.2, u0 + 0.2, 0.15, 0.2, 0, 0.8, 1.9, 0.8);
  // Mỏm đá tự nhiên + rêu xanh cắm vào vách đá (cùng tông nâu xám island.js, tránh đè khối Rubik)
  yield;
  for (const [bx, by, br, bh] of [
    [-22, Q.y + 15.5, 3.2, 10], [-10, Q.y + 12.5, 2.8, 8], [2, Q.y + 12.2, 2.6, 6.5],
    [24, Q.y + 10.0, 3.4, 9], [28, Q.y + 19.5, 3.2, 11],
    [-16, Q.y + 25.0, 3.1, 10], [-4, Q.y + 21.5, 2.9, 9], [9, Q.y + 23.5, 3.0, 9],
  ]) {
    const cz = cliffU(bx, by);
    st.add(new THREE.DodecahedronGeometry(br, 0), cliffRock, bx, by - bh * 0.4, cz - 1.1, 0.15, 0.4, 0, 1.15, bh / (br * 1.4), 1.35);
    st.add(new THREE.DodecahedronGeometry(br * 0.82, 0), PAL.grassD.color, bx, by + 0.05, cz - 0.75, 0.2, 0.9, 0, 1.1, 0.24, 1.1);
  }
  yield;

  // 3. Lưới đánh cá phơi trên khung gỗ + lưới vắt mép cầu tàu
  for (const [vx, uz, ry] of [
    [1.15, uEdge - 0.55, 0.12],
    [19.1, uEdge - 0.55, -0.15],
  ]) {
    const nb = new Batch();
    nb.cyl(-0.85, 0, 0, 0.055, 1.35, woodD, 6);
    nb.cyl(0.85, 0, 0, 0.055, 1.35, woodD, 6);
    nb.box(-0.92, 0.92, 1.22, 1.3, -0.05, 0.05, wood);
    addNetGrid(nb, -0.8, 0.8, 0.25, 1.22, 0, 0, 5, 8, rope);
    for (const px of [-0.55, 0, 0.55]) nb.cyl(px, 0.2, 0, 0.05, 0.12, PAL.rubikR.color, 6);
    const ng = nb.build(); ng.rotateY(ry); ng.translate(vx, Q.y, uz); st.list.push(ng);
  }
  for (const px of [3.2, 16.8]) {
    for (const s of [-1.24, 1.24]) addNetGrid(st, px + s, px + s, 0.42, 1.02, uEdge + 1.4, uEdge + 8.4, 4, 10, rope);
    st.add(new THREE.TorusGeometry(0.28, 0.09, 5, 10).rotateX(Math.PI / 2), rope, px - 0.65, 1.12, uEdge + 4.9);
    st.add(new THREE.TorusGeometry(0.22, 0.08, 5, 10).rotateX(Math.PI / 2), PAL.sandWet.color, px - 0.62, 1.22, uEdge + 4.9);
  }

  // Cuộn dây thừng lớn trên mặt bến (như concept ground-sau-a.png)
  for (const [rx, rz] of [[2.2, uEdge - 1.4], [14.2, uEdge - 1.2], [18.2, uEdge - 1.4]]) {
    st.add(new THREE.TorusGeometry(0.32, 0.09, 5, 12).rotateX(Math.PI / 2), rope, rx, Q.y + 0.09, rz);
    st.add(new THREE.TorusGeometry(0.22, 0.08, 5, 12).rotateX(Math.PI / 2), PAL.sandWet.color, rx, Q.y + 0.21, rz);
  }

  // 4. Thuyền buồm ngoài mặt nước (nhìn rõ từ camera top)
  for (const [sx, sz, sry, sc, hullC] of [
    [-16.5, uEdge + 13.5, 0.72, 1.35, PAL.wood.color],
    [-26.0, uEdge + 22.0, 0.95, 1.25, PAL.rubikR.color],
    [28.5, uEdge + 11.0, -0.58, 1.2, PAL.rubikB.color],
  ]) {
    const sb = new Batch();
    sb.box(-0.72, 0.72, 0.02, 0.52, -1.65, 1.65, woodD);
    sb.box(-0.82, 0.82, 0.32, 0.68, -1.65, 1.65, hullC);
    sb.add(new THREE.ConeGeometry(0.84, 1.05, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), hullC, 0, 0.44, 2.15, 0, 0, 0, 1.0, 0.65, 1.0);
    sb.add(new THREE.ConeGeometry(0.74, 0.85, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), hullC, 0, 0.44, -2.05, 0, 0, 0, 1.0, 0.65, 1.0);
    sb.cyl(0, 0.52, 0.1, 0.075, 4.1, woodD, 6);
    sb.box(-0.04, 0.04, 1.25, 1.33, -1.55, 0.1, wood);
    sb.add(new THREE.ConeGeometry(1.15, 2.95, 3).rotateY(Math.PI / 2), stoneL, 0, 2.75, -0.78, 0, 0, 0, 0.14, 1.0, 1.38);
    sb.cyl(0, 0.68, -1.68, 0.04, 0.45, PAL.iron.color, 5);
    const sg = sb.build(); sg.scale(sc, sc, sc); sg.rotateY(sry); sg.translate(sx, 0.04, sz); st.list.push(sg);
    const lx = sx - Math.sin(sry) * 1.68 * sc, lz = sz - Math.cos(sry) * 1.68 * sc;
    gl.cyl(lx, 1.12 * sc, lz, 0.09, 0.2, PAL.lampGlow.color, 6);
  }
  yield;

  // 5. Đèn bến bổ sung + tinh thể cỡ ×φ cắm trên các bậc vách đá
  const extraLamps = [
    [1.1, Q.y, uEdge - 0.55, AMETHYST],
    [20.2, Q.y, uEdge - 0.55, CYAN_GLOW],
  ];
  for (const [v, uOff, col] of [[-12, u1 - 0.6, AMETHYST], [-34, u1 - 0.6, CYAN_GLOW], [-58, u1 - 0.6, AMETHYST], [-82, u1 - 0.6, PAL.flowerPink.color]]) {
    const ry = quayY(u0 + 1, v);
    if (ry !== null) extraLamps.push([v, ry, uOff, col]);
  }
  for (const [lx, ly, lz, cCol] of extraLamps) {
    st.box(lx - 0.16, lx + 0.16, ly, ly + 0.3, lz - 0.16, lz + 0.16, stoneL);
    st.cyl(lx, ly + 0.3, lz, 0.075, 2.0, PAL.iron.color, 6, 0.06);
    st.cyl(lx, ly + 2.28, lz, 0.15, 0.09, PAL.brass.color, 6, 0.11);
    gl.add(new THREE.OctahedronGeometry(0.24, 0), cCol, lx, ly + 2.68, lz, 0.35, 0, 0, 0.85, 1.6, 0.85);
  }

  yield;
  for (const [cx, cy, czForce, cc, sc] of [
    [-10.0, Q.y + 12.2, null, AMETHYST, 1.5],
    [2.0, Q.y + 9.2, null, PAL.rubikG.color, 1.45],
    [11.4, Q.y + 22.2, u0 - 0.1, CYAN_GLOW, 1.5],
    [16.0, Q.y + 15.2, null, PAL.rubikG.color, 1.65],
    [24.0, Q.y + 10.2, null, PAL.rubikR.color, 1.55],
    [28.0, Q.y + 20.2, null, AMETHYST, 1.65],
    [-22.0, Q.y + 16.2, null, PAL.rubikR.color, 1.65],
    [-4.0, Q.y + 22.2, null, CYAN_GLOW, 1.6],
  ]) {
    const cz = czForce ?? cliffU(cx, cy) + 0.5;
    gl.add(new THREE.OctahedronGeometry(0.42 * sc, 0), cc, cx, cy + 0.65 * sc, cz + 0.1, 0.25, 0.2, 0, 0.78, 1.9, 0.78);
    gl.add(new THREE.OctahedronGeometry(0.28 * sc, 0), cc, cx + 0.38 * sc, cy + 0.35 * sc, cz + 0.25, 0.4, 0, -0.35, 0.72, 1.6, 0.72);
    gl.add(new THREE.OctahedronGeometry(0.24 * sc, 0), PAL.lampGlow.color, cx - 0.32 * sc, cy + 0.3 * sc, cz + 0.2, -0.3, 0, 0.3, 0.7, 1.5, 0.7);
  }

  // 6. Kiện hàng + bao tải dày dọc chân tường khối Rubik & góc phải bến (chừa thông thuỷ lối giữa v = 6,5..13,5 và lối cầu tàu)
  const cargoSpots = [
    [1.6, Q.y, u0 + 1.05, 0.12, 1.15],
    [3.3, Q.y, u0 + 1.05, -0.22, 1.1],
    [5.2, Q.y, u0 + 1.0, 0.35, 1.08],
    [14.2, Q.y, u0 + 1.0, -0.35, 1.05],
    [16.2, Q.y, u0 + 1.05, 0.18, 1.12],
    [18.8, Q.y, u0 + 1.05, 2.85, 1.1],
    [1.3, Q.y, u0 + 2.4, 0.85, 0.96],
    [4.4, Q.y, u0 + 2.2, -0.45, 0.92],
    [15.0, Q.y, u0 + 2.2, 0.65, 0.92],
    [19.5, Q.y, u0 + 2.4, -0.8, 0.96],
    [0.95, Q.y, uEdge - 2.3, 1.55, 0.95],
    [20.05, Q.y, uEdge - 2.3, -1.55, 0.95],
    [3.2, 1.05, uEdge + 9.0, 0.4, 0.82],
    [16.8, 1.05, uEdge + 9.0, 2.5, 0.82],
  ];
  yield;

  // 7. Bụi cây ven dốc & dây leo rủ vách đá bám sát bậc đá (không lơ lửng)
  const shrubs = [];
  for (let i = 0; i < 16; i++) {
    const v = -6 - i * 5.0, ry = quayY(u0 + 0.5, v);
    if (ry !== null) shrubs.push([v, ry, u1 - 0.38, rnd() * 6.28, 0.72 + rnd() * 0.25]);
  }
  for (let i = 0; i < 12; i++) {
    const v = -28 - i * 5.2, ry = quayY(u0 - 1, v);
    if (ry !== null) shrubs.push([v, ry + 0.9, u0 - 0.2, rnd() * 6.28, 0.9 + rnd() * 0.35]);
  }
  for (const v of [0.8, 6.2, 13.8, 20.2]) shrubs.push([v, Q.y + 0.05, u0 + 0.45, rnd() * 6.28, 0.72]);

  const vines = [];
  yield;
  for (const [v, yOff, sc] of [
    [-22, 16, 1.25], [-16, 26, 1.3], [-10, 12, 1.2], [-4, 22, 1.3], [2, 9, 1.2], [9, 24, 1.3],
    [16, 15, 1.3], [24, 10, 1.35], [28, 20, 1.35],
    [-28, 14, 1.2], [-18, 19, 1.25], [-6, 15, 1.2], [6, 17, 1.25], [20, 13, 1.25],
    [12, 19, 1.25], [22, 23, 1.3], [-12, 20, 1.25], [-2, 15, 1.2],
  ]) {
    const wy = Q.y + yOff, wu = cliffU(v, wy) + 0.65;
    vines.push([v, wy, wu, (rnd() - 0.5) * 0.22, sc]);
  }

  const mGround = new THREE.Mesh(
    yield* gr.buildSteps(180),
    matV().userData._patch || (matV().userData._patch = (() => {
      const m = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      m.userData.shared = true;
      return m;
    })()),
  );
  mGround.name = 'acad-quay-plus-paving-grass';
  mGround.castShadow = false;
  mGround.receiveShadow = true;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;
  yield;

  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-quay-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(180), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-quay-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  yield;
  const inst = [];
  for (const args of [
    [cargoStackProto(), cargoSpots, 0.65, 'acad-quay-plus-cargo', false],
    [shrubProto(), shrubs, 0.5, 'acad-quay-plus-shrubs-grass', true],
    [cliffVineProto(), vines, 1.4, 'acad-quay-plus-vines-grass', true],
  ]) { const m = makeInst(...args); if (m) inst.push(m); yield; }
  g.add(mGround, mStatic, mGlow, ...inst);
}
export function buildQuayPlus(ctx, g) { for (const _ of buildQuayPlusSteps(ctx, g)); }
