// detail/acad-quay-plus.js — Nâng mật độ đợt 2 (vòng 2) cho Bến thuyền Học viện Pha Lê (acad-quay).
// Gọi từ detail/acad-quay.js, add vào cùng group 'acad-quay-detail' (6 lần vẽ thêm → tổng 15 ≤ 21).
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
  b.box(-0.52, 0.16, 0, 0.56, -0.34, 0.34, wood);
  b.box(-0.54, 0.18, 0.52, 0.58, -0.36, 0.36, woodD);
  b.box(-0.44, 0.08, 0.58, 1.0, -0.26, 0.26, woodL);
  b.cyl(0.38, 0, -0.18, 0.22, 0.56, wood, 8, 0.2);
  b.cyl(0.38, 0.44, -0.18, 0.23, 0.045, iron, 8);
  b.add(new THREE.DodecahedronGeometry(0.24, 0), sack, 0.34, 0.22, 0.24, 0.2, 0, 0, 1.15, 0.9, 1.0);
  b.add(new THREE.DodecahedronGeometry(0.18, 0), sackD, 0.16, 0.44, 0.18, 0.6, 0, 0, 1.1, 0.78, 1.05);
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
  // Gờ đá rêu ăn sâu vào vách (-2,0..+0,55) + dây leo xanh rủ nhiều tầng (95% xanh 3 tông)
  b.box(-1.3, 1.3, -0.4, 0.08, -2.0, 0.55, PAL.rockSea.color);
  b.box(-1.34, 1.34, 0.04, 0.22, -2.02, 0.58, grass);
  for (const [dx, dy, sy, c] of [
    [-0.7, -0.75, 1.8, leafD],
    [0.05, -1.05, 2.2, leaf],
    [0.75, -0.68, 1.6, grass],
    [-0.32, -1.75, 1.4, leaf],
    [0.44, -1.55, 1.3, leafD],
  ]) {
    b.add(new THREE.DodecahedronGeometry(0.45, 0), c, dx, dy, 0.32, 0.3, 0, 0, 0.92, sy, 0.6);
  }
  b.add(new THREE.OctahedronGeometry(0.1, 0), PAL.flowerYellow.color, -0.25, -0.45, 0.56);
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

export function buildQuayPlus(ctx, g) {
  let seed = 4219;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const Q = QUAY, u0 = Q.u0, u1 = Q.u0 + Q.w, uEdge = u1 + 3; // u0=55, u1=63, uEdge=66
  const st = new Batch(), gl = new Batch(), gr = new Batch();
  const wood = PAL.wood.color, woodD = PAL.woodD.color, woodL = shade('wood', 1.15);
  const stoneL = PAL.stoneCreamL.color, stoneC = PAL.stoneCream.color, stoneW = PAL.stoneWarmL.color, stoneD = PAL.stoneWarm.color;
  const sand = PAL.sand.color, pathC = PAL.path.color, rope = PAL.sand.color;
  const terracotta = shade('roofL', 0.92);

  // Tìm toạ độ u bám sát mặt vách đá thật ở độ cao y (lùi vào trong vách 1,2 m để gờ đá không hở)
  const cliffU = (v, y) => {
    if (!ctx || !ctx.terrain) return u0 - 0.5;
    for (let u = u0 - 14; u <= u0 + 4; u += 0.5) {
      if (ctx.terrain.heightAt(C[0] + v, C[1] + u) <= y) return u - 1.2;
    }
    return u0 - 1.2;
  };

  // 1. Nền bến đá ấm hài hoà 2–3 tông (không caro gắt) + đường dẫn cát giữa bến + ván gỗ ấm trên dốc đá
  gr.box(0.25, 20.75, Q.y - 0.01, Q.y + 0.016, u0 + 0.25, uEdge - 0.25, PAL.stoneWarm.color);
  gr.box(6.6, 13.4, Q.y, Q.y + 0.02, u0 + 0.5, uEdge - 0.5, pathC);
  const paveTones = [pathC, stoneW, stoneD, PAL.sandWet.color, shade('stoneWarm', 0.92)];
  for (let v = 0.35; v < 20.6; v += 0.92) {
    for (let u = u0 + 0.35; u < uEdge - 0.35; u += 0.88) {
      const inCenter = v > 7.1 && v < 12.9 && u > u0 + 1.5 && u < uEdge - 1.4;
      if (inCenter && rnd() < 0.86) continue;
      const c = paveTones[Math.floor(rnd() * paveTones.length)];
      gr.box(v, v + 0.84, Q.y - 0.005, Q.y + 0.025, u, u + 0.8, c);
    }
  }
  // Ván gỗ ấm tự nhiên trên 2 nhánh dốc đá (không kẻ sọc sặc sỡ)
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

  // 2. Tường khối Rubik khổng lồ bên trái bến + bậc đá & cột ống rune bám sát chân vách (u0)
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

  // Trụ đá bậc & cột ống rune phép đặt trên bệ đá tại chân vách (u = u0 + 0,15) + hốc đá tinh thể bên phải
  st.box(10.2, 12.6, Q.y, Q.y + 0.9, u0 - 0.6, u0 + 0.8, stoneD);
  st.cyl(11.4, Q.y + 0.8, u0 - 0.1, 0.88, 21, PAL.stoneWarmD.color, 8, 0.8);
  for (const ry of [3.5, 8.2, 13.0, 17.8]) {
    st.cyl(11.4, Q.y + ry, u0 - 0.1, 1.02, 0.45, stoneL, 8, 1.02);
    gl.cyl(11.4, Q.y + ry + 0.55, u0 - 0.1, 0.92, 0.22, ry % 2 ? AMETHYST : CYAN_GLOW, 8, 0.92);
  }
  // Khối đá bậc che góc vách trơn bên phải (v = 13,5..21)
  st.box(13.8, 21.0, Q.y, Q.y + 10.5, u0 - 1.4, u0 + 0.55, PAL.rockSea.color);
  st.box(14.8, 20.0, Q.y + 1.8, Q.y + 7.4, u0 - 0.2, u0 + 0.72, stoneD);
  st.box(16.0, 18.8, Q.y + 0.2, Q.y + 4.5, u0 + 0.4, u0 + 0.82, PAL.woodD.color);
  gl.add(new THREE.OctahedronGeometry(0.45, 0), AMETHYST, 17.4, Q.y + 6.4, u0 + 0.78, 0.2, 0, 0, 0.85, 1.75, 0.85);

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

  for (const [cx, cy, czForce, cc, sc] of [
    [3.5, Q.y + 10.5, null, AMETHYST, 1.5],
    [11.4, Q.y + 22.2, u0 - 0.1, CYAN_GLOW, 1.5],
    [19.5, Q.y + 11.2, null, PAL.rubikG.color, 1.55],
    [25.0, Q.y + 7.5, null, PAL.rubikR.color, 1.45],
    [-16.0, Q.y + 16.5, null, PAL.rubikR.color, 1.75],
    [-38.0, Q.y + 24.0, null, AMETHYST, 1.85],
    [-58.0, Q.y + 30.0, null, CYAN_GLOW, 1.75],
  ]) {
    const cz = czForce ?? cliffU(cx, cy);
    st.add(new THREE.DodecahedronGeometry(0.95 * sc, 0), PAL.rockSea.color, cx, cy - 0.35 * sc, cz - 0.4 * sc, 0, 0, 0, 1.0, 1.0, 2.2);
    gl.add(new THREE.OctahedronGeometry(0.42 * sc, 0), cc, cx, cy + 0.65 * sc, cz + 0.1, 0.25, 0.2, 0, 0.78, 1.9, 0.78);
    gl.add(new THREE.OctahedronGeometry(0.28 * sc, 0), cc, cx + 0.38 * sc, cy + 0.35 * sc, cz + 0.25, 0.4, 0, -0.35, 0.72, 1.6, 0.72);
    gl.add(new THREE.OctahedronGeometry(0.24 * sc, 0), PAL.lampGlow.color, cx - 0.32 * sc, cy + 0.3 * sc, cz + 0.2, -0.3, 0, 0.3, 0.7, 1.5, 0.7);
  }

  // 6. Kiện hàng + bao tải dày dọc chân tường khối Rubik & góc phải bến (chừa lối đi giữa v = 6,5..13,5)
  const cargoSpots = [
    [1.8, Q.y, u0 + 0.95, 0.15, 1.05],
    [3.8, Q.y, u0 + 0.95, -0.25, 1.0],
    [5.6, Q.y, u0 + 0.9, 0.45, 0.95],
    [14.2, Q.y, u0 + 0.9, -0.35, 0.95],
    [16.6, Q.y, u0 + 0.95, 0.2, 1.05],
    [19.2, Q.y, u0 + 0.95, 2.9, 1.0],
    [1.2, Q.y, u0 + 2.6, 0.8, 0.92],
    [19.8, Q.y, u0 + 2.6, -0.8, 0.92],
    [0.85, Q.y, uEdge - 2.1, 1.55, 0.95],
    [20.15, Q.y, uEdge - 2.1, -1.55, 0.95],
    [3.2, 1.05, uEdge + 9.0, 0.4, 0.82],
    [16.8, 1.05, uEdge + 9.0, 2.5, 0.82],
  ];

  // 7. Bụi cây ven dốc & dây leo rủ vách đá 3 tông xanh (noCollide, thấy rõ từ camera top)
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
  for (const [v, yOff, sc] of [
    [-68, 38, 1.3], [-54, 34, 1.4], [-40, 28, 1.35], [-26, 24, 1.3], [-14, 19, 1.25], [-4, 14, 1.2],
    [-60, 46, 1.4], [-44, 42, 1.45], [-28, 36, 1.35], [-12, 30, 1.3], [2, 16, 1.25], [8, 18, 1.25],
    [15, 16, 1.3], [22, 13, 1.35], [26, 22, 1.4], [30, 16, 1.3], [20, 28, 1.4], [10, 34, 1.35],
    [18, 22, 1.3], [24, 32, 1.4], [28, 28, 1.35], [-18, 14, 1.2], [-34, 21, 1.3], [-48, 29, 1.35],
  ]) {
    const wy = Q.y + yOff, wu = cliffU(v, wy);
    vines.push([v, wy, wu, (rnd() - 0.5) * 0.25, sc]);
  }

  const mGround = new THREE.Mesh(
    gr.build(),
    toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  mGround.name = 'acad-quay-plus-paving-grass';
  mGround.castShadow = false;
  mGround.receiveShadow = true;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'acad-quay-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-quay-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mGround,
    mStatic,
    mGlow,
    makeInst(cargoStackProto(), cargoSpots, 0.65, 'acad-quay-plus-cargo', false),
    makeInst(shrubProto(), shrubs, 0.5, 'acad-quay-plus-shrubs-grass', true),
    makeInst(cliffVineProto(), vines, 1.4, 'acad-quay-plus-vines-grass', true),
  );
}
