// detail/acad-quay-plus.js — Nâng mật độ đợt 2 cho Bến thuyền Học viện Pha Lê (acad-quay).
// Gọi từ detail/acad-quay.js, add vào cùng group 'acad-quay-detail' (≤ 5 lần vẽ thêm → tổng ≤ 11 ≤ 21).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { QUAY, quayY } from '../academy/plan.js';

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
  // Kiện gỗ lớn 0,68 × 0,58 × 0,68 m + kiện nhỏ chồng lên + bao tải buộc dây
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
  b.add(new THREE.DodecahedronGeometry(0.42, 0), leafD, 0, 0.24, 0, 0.3, 0, 0, 1.25, 0.75, 1.15);
  b.add(new THREE.DodecahedronGeometry(0.32, 0), leaf, -0.26, 0.36, 0.14, 1.1, 0, 0, 1.1, 0.85, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.28, 0), grass, 0.24, 0.34, -0.12, 2.0, 0, 0, 1.0, 0.8, 1.0);
  b.add(new THREE.OctahedronGeometry(0.09, 0), PAL.flowerYellow.color, -0.18, 0.58, 0.16);
  b.add(new THREE.OctahedronGeometry(0.085, 0), PAL.flowerPink.color, 0.22, 0.52, -0.05);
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
  const stoneL = PAL.stoneCreamL.color, stoneW = PAL.stoneWarm.color, stoneD = PAL.stoneWarmD.color;
  const roofL = PAL.roofL.color, roofD = PAL.roofD.color, rope = PAL.sand.color;

  // 1. Mảng mặt đất màu (cao 2,5 cm, polygonOffset, noCollide, tên chứa 'grass'):
  //    Đá lát nhiều tông viền lối đi chính tới bến phà (v ∈ [6..14]) & hai đầu cầu tàu + dải rêu cỏ chân vách
  const tileCols = [stoneL, stoneW, stoneD, roofD, roofL, PAL.sand.color];
  for (let v = 1.2; v <= 19.8; v += 1.45) {
    for (let u = u0 + 0.8; u <= uEdge - 0.6; u += 1.35) {
      const inCenter = v > 6.5 && v < 13.5 && u > u0 + 1.2 && u < uEdge - 1.2;
      if (inCenter && rnd() < 0.72) continue; // giữ giữa lối thoáng, viền gạch dày ở hai bên như concept ground
      const c = tileCols[Math.floor(rnd() * tileCols.length)];
      const pw = 0.55 + rnd() * 0.45, pd = 0.48 + rnd() * 0.42;
      gr.box(v - pw / 2, v + pw / 2, Q.y, Q.y + 0.025, u - pd / 2, u + pd / 2, c);
    }
  }
  // Viền đá sáng dọc hành lang bến phà (v = 6,6 và v = 13,4)
  for (const bv of [6.4, 13.6]) {
    for (let u = u0 + 0.6; u < uEdge - 0.5; u += 1.25) {
      gr.box(bv - 0.34, bv + 0.34, Q.y, Q.y + 0.026, u, u + 0.95, roofD);
    }
  }
  // Thảm cỏ/rêu xanh ở chân vách & gờ đất bến (dưới 3 cm)
  for (let i = 0, v = -18; v <= 20.5; i++, v += 1.9) {
    const ry = v >= 0 ? Q.y : quayY(u0 + 0.5, v);
    if (ry === null) continue;
    gr.box(v - 0.85, v + 0.85, ry, ry + 0.028, u0 + 0.05, u0 + 0.52, i % 2 ? PAL.grassD.color : PAL.grass.color);
  }

  // 2. Lưới đánh cá phơi trên khung gỗ + lưới vắt mép cầu tàu (nhấn đúng mục thiếu: "lưới")
  for (const [vx, uz, ry] of [
    [1.15, uEdge - 0.55, 0.12],
    [19.1, uEdge - 0.55, -0.15],
  ]) {
    const nb = new Batch();
    nb.cyl(-0.85, 0, 0, 0.055, 1.35, woodD, 6);
    nb.cyl(0.85, 0, 0, 0.055, 1.35, woodD, 6);
    nb.box(-0.92, 0.92, 1.22, 1.3, -0.05, 0.05, wood);
    addNetGrid(nb, -0.8, 0.8, 0.25, 1.22, 0, 0, 5, 8, rope);
    // Phao gỗ/đỏ dọc mép lưới
    for (const px of [-0.55, 0, 0.55]) nb.cyl(px, 0.2, 0, 0.05, 0.12, PAL.rubikR.color, 6);
    const ng = nb.build();
    ng.rotateY(ry);
    ng.translate(vx, Q.y, uz);
    st.list.push(ng);
  }
  // Lưới treo dọc mạn ngoài 2 cầu tàu + bó lưới cuộn trên ván cầu tàu
  for (const px of [3.2, 16.8]) {
    for (const s of [-1.24, 1.24]) {
      addNetGrid(st, px + s, px + s, 0.42, 1.02, uEdge + 1.4, uEdge + 8.4, 4, 10, rope);
    }
    st.add(new THREE.TorusGeometry(0.28, 0.09, 5, 10).rotateX(Math.PI / 2), rope, px - 0.65, 1.12, uEdge + 4.9);
    st.add(new THREE.TorusGeometry(0.22, 0.08, 5, 10).rotateX(Math.PI / 2), PAL.sandWet.color, px - 0.62, 1.22, uEdge + 4.9);
  }

  // 3. Thuyền buồm nhỏ ngoài mặt nước (nhìn rõ từ camera trên cao như concept top-sau-a/b.png)
  for (const [sx, sz, sry, sc, hullC] of [
    [-16.5, uEdge + 13.5, 0.72, 1.35, PAL.wood.color],
    [28.5, uEdge + 11.0, -0.58, 1.2, PAL.rubikB.color],
  ]) {
    const sb = new Batch();
    sb.box(-0.72, 0.72, 0.02, 0.52, -1.65, 1.65, woodD);
    sb.box(-0.82, 0.82, 0.32, 0.68, -1.65, 1.65, hullC);
    sb.add(new THREE.ConeGeometry(0.84, 1.05, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), hullC, 0, 0.44, 2.15, 0, 0, 0, 1.0, 0.65, 1.0);
    sb.add(new THREE.ConeGeometry(0.74, 0.85, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), hullC, 0, 0.44, -2.05, 0, 0, 0, 1.0, 0.65, 1.0);
    sb.cyl(0, 0.52, 0.1, 0.075, 4.1, woodD, 6);
    sb.box(-0.04, 0.04, 1.25, 1.33, -1.55, 0.1, wood);
    // Cánh buồm tam giác màu kem/vàng nhạt nổi bật trên nền nước xanh
    sb.add(new THREE.ConeGeometry(1.15, 2.95, 3).rotateY(Math.PI / 2), stoneL, 0, 2.75, -0.78, 0, 0, 0, 0.14, 1.0, 1.38);
    sb.cyl(0, 0.68, -1.68, 0.04, 0.45, PAL.iron.color, 5);
    const sg = sb.build();
    sg.scale(sc, sc, sc);
    sg.rotateY(sry);
    sg.translate(sx, 0.04, sz);
    st.list.push(sg);
    const lx = sx - Math.sin(sry) * 1.68 * sc, lz = sz - Math.cos(sry) * 1.68 * sc;
    gl.cyl(lx, 1.12 * sc, lz, 0.09, 0.2, PAL.lampGlow.color, 6);
  }

  // 4. Đèn bến bổ sung dọc dốc đá lên lâu đài + góc bến (khớp "đèn bến")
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

  // 5. Cụm tinh thể cỡ ×φ cắm sâu vào sườn vách đá phía sau bến (khớp độ dốc vách, không lơ lửng)
  for (const [cx, cy, cz, cc, sc] of [
    [3.5, Q.y + 5.2, u0 - 2.6, AMETHYST, 1.6],
    [11.2, Q.y + 7.4, u0 - 3.2, CYAN_GLOW, 1.75],
    [19.5, Q.y + 4.8, u0 - 2.4, PAL.rubikG.color, 1.55],
    [-16.0, Q.y + 14.5, u0 - 3.8, PAL.rubikR.color, 1.85],
    [-38.0, Q.y + 20.0, u0 - 4.2, AMETHYST, 2.0],
  ]) {
    st.add(new THREE.DodecahedronGeometry(0.95 * sc, 0), PAL.rockSea.color, cx, cy - 0.35 * sc, cz - 0.5 * sc, 0, 0, 0, 1.0, 1.0, 2.4);
    gl.add(new THREE.OctahedronGeometry(0.42 * sc, 0), cc, cx, cy + 0.65 * sc, cz + 0.1, 0.25, 0.2, 0, 0.78, 1.9, 0.78);
    gl.add(new THREE.OctahedronGeometry(0.28 * sc, 0), cc, cx + 0.38 * sc, cy + 0.35 * sc, cz + 0.25, 0.4, 0, -0.35, 0.72, 1.6, 0.72);
    gl.add(new THREE.OctahedronGeometry(0.24 * sc, 0), PAL.lampGlow.color, cx - 0.32 * sc, cy + 0.3 * sc, cz + 0.2, -0.3, 0, 0.3, 0.7, 1.5, 0.7);
  }

  // 6. Các cụm kiện hàng + bao tải lớn (InstancedMesh có itemR) dọc chân vách & góc bến (chừa lối phà v = 6..14)
  const cargoSpots = [
    [1.6, Q.y, u0 + 0.78, 0.15, 1.05],
    [3.8, Q.y, u0 + 0.78, -0.25, 1.0],
    [5.4, Q.y, u0 + 0.75, 0.45, 0.95],
    [14.6, Q.y, u0 + 0.75, -0.35, 0.95],
    [16.8, Q.y, u0 + 0.78, 0.2, 1.05],
    [19.2, Q.y, u0 + 0.78, 2.9, 1.0],
    [0.85, Q.y, uEdge - 2.1, 1.55, 0.95],
    [20.15, Q.y, uEdge - 2.1, -1.55, 0.95],
    [3.2, 1.05, uEdge + 9.0, 0.4, 0.82],
    [16.8, 1.05, uEdge + 9.0, 2.5, 0.82],
  ];

  // 7. Bụi cây / dây leo xanh đón nắng dọc mép dốc đá, góc bến & gờ vách (InstancedMesh có itemR, noCollide)
  const shrubs = [];
  for (let i = 0; i < 16; i++) {
    const v = -6 - i * 5.0, ry = quayY(u0 + 0.5, v);
    if (ry !== null) shrubs.push([v, ry, u1 - 0.38, rnd() * 6.28, 0.68 + rnd() * 0.24]);
  }
  for (let i = 0; i < 12; i++) {
    const v = -28 - i * 5.2, ry = quayY(u0 - 1, v);
    if (ry !== null) shrubs.push([v, ry + 0.9, u0 - 0.2, rnd() * 6.28, 0.85 + rnd() * 0.35]);
  }
  for (const v of [0.8, 6.2, 13.8, 20.2]) shrubs.push([v, Q.y + 0.05, u0 + 0.25, rnd() * 6.28, 0.72]);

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
  );
}
