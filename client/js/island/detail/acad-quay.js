// detail/acad-quay.js — Lớp chi tiết đợt 2 cho Bến thuyền Học viện Pha Lê (acad-quay).
// Dựng trong hệ toạ độ cục bộ của group 'academy' (x = v, y = y thế giới, z = u).
// Ngân sách: ≤ 6 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 4 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { QUAY, quayY } from '../academy/plan.js';
import { buildQuayPlus, buildQuayPlusSteps } from './acad-quay-plus.js';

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

function boatProto() {
  const b = new Batch();
  const hull = shade('stoneCreamL', 1.08); // nhân với instanceColor → đỏ / vàng / lam
  const wood = PAL.wood.color, woodD = PAL.woodD.color, brass = PAL.brass.color, iron = PAL.iron.color;
  // Thân thuyền chèo 1,2 × 0,8 × 3,0 m (mũi/lái thuôn)
  b.box(-0.52, 0.52, 0, 0.22, -1.05, 1.05, woodD);
  b.box(-0.6, -0.46, 0.16, 0.56, -1.05, 1.05, hull);
  b.box(0.46, 0.6, 0.16, 0.56, -1.05, 1.05, hull);
  // Mũi và lái nhọn
  b.add(new THREE.ConeGeometry(0.58, 0.62, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), hull, 0, 0.36, 1.32, 0, 0, 0, 1.0, 0.62, 1.0);
  b.add(new THREE.ConeGeometry(0.54, 0.56, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), hull, 0, 0.36, -1.28, 0, 0, 0, 1.0, 0.62, 1.0);
  // Ván ngồi + mái chèo + cột treo đèn mũi thuyền
  for (const z of [-0.48, 0.38]) b.box(-0.5, 0.5, 0.34, 0.42, z - 0.14, z + 0.14, wood);
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.08, 0.05, 1.62), wood, s * 0.66, 0.48, -0.1, s * 0.28, 0.18, 0);
  b.cyl(0, 0.42, 1.18, 0.035, 0.62, iron, 5);
  b.box(-0.02, 0.02, 0.98, 1.04, 1.18, 1.38, iron);
  b.cyl(0, 0.78, 1.36, 0.09, 0.2, brass, 6);
  return b.build();
}

function barrelRopeProto() {
  const b = new Batch();
  const wood = PAL.wood.color, woodD = PAL.woodD.color, iron = PAL.iron.color, rope = PAL.sand.color;
  // Thùng gỗ đai sắt + kiện nhỏ + cuộn dây thừng (0,6 × 0,6 × 0,6 m)
  b.cyl(-0.12, 0, -0.06, 0.22, 0.56, wood, 8, 0.2);
  for (const y of [0.1, 0.44]) b.cyl(-0.12, y, -0.06, 0.23, 0.045, iron, 8);
  b.box(0.08, 0.34, 0, 0.32, -0.26, 0.02, woodD);
  b.add(new THREE.TorusGeometry(0.15, 0.048, 5, 10).rotateX(Math.PI / 2), rope, 0.14, 0.05, 0.18);
  b.add(new THREE.TorusGeometry(0.12, 0.042, 5, 10).rotateX(Math.PI / 2), PAL.rubikY.color, 0.14, 0.13, 0.18);
  return b.build();
}

function planterProto() {
  const b = new Batch();
  // Chậu hoa đá 0,6 × 0,5 × 0,6 m
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.box(-0.24, 0.24, 0.26, 0.31, -0.24, 0.24, PAL.soil.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.4, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, c] of [[-0.12, 0.08, PAL.flowerRed.color], [0.11, -0.09, PAL.flowerYellow.color], [0.04, 0.12, PAL.flowerPink.color]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), c, dx, 0.48, dz);
  }
  return b.build();
}

function mossProto() {
  const b = new Batch();
  // Đệm rêu + bụi cỏ chân tường 0,8 × 0,15 × 0,3 m
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.grassD.color, -0.16, 0.04, 0, 0.2, 0, 0, 1.45, 0.38, 0.65);
  b.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0.18, 0.04, 0.03, 1.1, 0, 0, 1.25, 0.35, 0.6);
  b.cone(-0.04, 0.04, -0.02, 0.06, 0.16, PAL.grass.color, 4);
  b.cone(0.08, 0.04, 0.04, 0.05, 0.14, PAL.leafD.color, 4);
  return b.build();
}

export function* buildDetailSteps(ctx, root) {
  const g = new THREE.Group();
  g.name = 'acad-quay-detail';
  g.userData.detail = true;

  let seed = 4099;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const Q = QUAY, u0 = Q.u0, u1 = Q.u0 + Q.w, uEdge = u1 + 3; // u0=55, u1=63, uEdge=66
  const st = new Batch(), gl = new Batch();
  const wood = PAL.wood.color, woodL = shade('wood', 1.14), woodD = PAL.woodD.color;
  const stoneL = PAL.stoneCreamL.color, stoneW = PAL.stoneWarm.color, iron = PAL.iron.color, brass = PAL.brass.color;

  // 1. Hai cầu tàu gỗ 2,6 × 0,4 × 10 m nhô ra mặt nước (chừa trống x = 4,5..15,5 cho phà ở x = 10)
  const pierXs = [3.2, 16.8];
  for (const px of pierXs) {
    const zStart = uEdge - 0.15, zEnd = uEdge + 9.85, py = 1.05;
    // Bậc nối từ bến đá (y = 1,6) qua gờ xuống mặt cầu tàu (y = 1,05) — ngoài lối phà
    st.box(px - 1.1, px + 1.1, py, Q.y + 0.12, uEdge - 0.75, uEdge + 0.35, woodD);
    // Dầm dọc
    for (const s of [-1.08, 1.08]) st.box(px + s - 0.1, px + s + 0.1, py - 0.28, py - 0.04, zStart, zEnd, woodD);
    // Mặt ván ngang theo nhịp 0,62 m
    for (let z = zStart + 0.3, k = 0; z < zEnd; z += 0.62, k++) {
      st.box(px - 1.3, px + 1.3, py - 0.06, py + 0.06, z - 0.26, z + 0.26, k % 2 ? wood : woodL);
    }
    // Cọc gỗ cắm xuống đáy hồ + bích buộc thuyền
    for (const z of [zStart + 0.8, zStart + 3.8, zStart + 6.8, zEnd - 0.5]) {
      for (const s of [-1.22, 1.22]) st.cyl(px + s, -2.8, z, 0.14, py + 2.8 + 0.55, woodD, 6);
    }
  }
  yield;

  // 2. Sáu cột đèn pha lê 0,3 × 3 × 0,3 m dọc mép bến & đầu cầu tàu
  const lampSpots = [
    [3.2, Q.y, uEdge - 0.55, AMETHYST],
    [16.8, Q.y, uEdge - 0.55, CYAN_GLOW],
    [3.2, 1.05, uEdge + 9.4, AMETHYST],
    [16.8, 1.05, uEdge + 9.4, PAL.flowerPink.color],
    [1.3, Q.y, u0 + 0.65, AMETHYST],
    [18.2, Q.y, u0 + 0.65, CYAN_GLOW],
  ];
  for (const [lx, ly, lz, cCol] of lampSpots) {
    st.box(lx - 0.18, lx + 0.18, ly, ly + 0.35, lz - 0.18, lz + 0.18, stoneL);
    st.cyl(lx, ly + 0.35, lz, 0.08, 2.05, iron, 6, 0.065);
    st.cyl(lx, ly + 2.36, lz, 0.16, 0.1, brass, 6, 0.12);
    gl.add(new THREE.OctahedronGeometry(0.22, 0), cCol, lx, ly + 2.74, lz, 0.4, 0, 0, 0.85, 1.55, 0.85);
  }

  // Cụm tinh thể vách đá + dây leo rủ vách đá & gờ dốc (tĩnh, gộp chung batch)
  const cliffCrystals = [
    [5.5, Q.y + 4.2, u0 - 0.3, PAL.rubikG.color, 1.35],
    [15.2, Q.y + 6.8, u0 - 0.3, AMETHYST, 1.55],
    [20.2, Q.y + 3.4, u0 + 1.2, PAL.rubikR.color, 1.2],
    [-8.5, Q.y + 11.0, u0 - 0.4, AMETHYST, 1.65],
    [-22.0, Q.y + 14.5, u0 - 0.4, PAL.rubikG.color, 1.45],
    [-35.0, Q.y + 19.0, u0 - 0.4, CYAN_GLOW, 1.5],
    [12.8, Q.y + 16.5, u0 - 0.3, PAL.rubikR.color, 1.3],
  ];
  for (const [cx, cy, cz, cc, sc] of cliffCrystals) {
    st.add(new THREE.DodecahedronGeometry(0.55 * sc, 0), PAL.rockSea.color, cx, cy - 0.25, cz);
    gl.add(new THREE.OctahedronGeometry(0.36 * sc, 0), cc, cx, cy + 0.5 * sc, cz, 0.2, 0.15, 0, 0.8, 1.95, 0.8);
    gl.add(new THREE.OctahedronGeometry(0.24 * sc, 0), cc, cx + 0.3 * sc, cy + 0.28 * sc, cz + 0.12, 0.5, 0, -0.35, 0.72, 1.6, 0.72);
  }
  // Dây leo & bụi rủ dọc vách đá phía sau bến thuyền & đường dốc (u ≈ 54,6)
  for (let i = 0; i < 18; i++) {
    const vx = -44 + i * 4.0 + (i % 2 ? 0.6 : -0.6);
    const ry = quayY(u0 + 0.5, vx);
    const baseY = (ry !== null ? ry : Q.y) + 2.6 + (i % 4) * 3.8;
    const len = 3.2 + (i % 3) * 2.1;
    const cz = u0 - 0.25;
    st.add(new THREE.DodecahedronGeometry(0.75, 0), PAL.leaf.color, vx, baseY + 0.3, cz, i * 0.7, 0, 0, 1.4, 0.85, 0.8);
    st.add(new THREE.DodecahedronGeometry(0.58, 0), PAL.grassD.color, vx + 0.5, baseY + 0.1, cz + 0.1, i * 1.1, 0, 0, 1.2, 0.75, 0.75);
    for (let k = 0; k < 4; k++) {
      const drop = k * (len / 4);
      const col = k % 2 ? PAL.leafD.color : PAL.leaf.color;
      st.add(new THREE.DodecahedronGeometry(0.36 - k * 0.05, 0), col, vx + Math.sin(i + k) * 0.22, baseY - drop, cz + 0.16, k * 0.6, 0, 0, 1.0, 1.25, 0.55);
    }
    if (i % 6 === 5) yield;
  }
  yield;

  // 3. Sáu thuyền chèo có đèn lồng buộc dọc hai cầu tàu
  const boatColors = [PAL.rubikR.color, PAL.rubikY.color, PAL.rubikB.color];
  const boatPlacements = [
    [1.05, 0.06, uEdge + 3.4, 0.06, 1.0, boatColors[0]],
    [1.05, 0.06, uEdge + 7.6, -0.08, 0.98, boatColors[1]],
    [5.35, 0.06, uEdge + 5.5, Math.PI + 0.05, 1.0, boatColors[2]],
    [14.65, 0.06, uEdge + 4.8, 0.08, 1.0, boatColors[1]],
    [18.95, 0.06, uEdge + 3.2, Math.PI - 0.06, 0.98, boatColors[0]],
    [18.95, 0.06, uEdge + 7.6, Math.PI + 0.07, 1.02, boatColors[2]],
  ];
  for (const [bx, by, bz, bry, bsc] of boatPlacements) {
    const lx = bx + Math.sin(bry) * 1.36 * bsc, lz = bz + Math.cos(bry) * 1.36 * bsc;
    gl.cyl(lx, by + 0.8 * bsc, lz, 0.075, 0.16, PAL.lampGlow.color, 6);
  }

  // 4. Mười hai cụm thùng gỗ + cuộn dây sát chân vách & góc cầu tàu (ngoài lối đi chính)
  const barrelSpots = [
    [1.8, Q.y, u0 + 0.55, 0.3, 1.0],
    [4.4, Q.y, u0 + 0.58, 1.4, 1.05],
    [7.0, Q.y, u0 + 0.52, 2.5, 0.96],
    [13.2, Q.y, u0 + 0.56, 0.8, 1.02],
    [15.8, Q.y, u0 + 0.54, 2.1, 0.98],
    [19.6, Q.y, u0 + 0.62, 3.6, 1.06],
    [0.9, Q.y, uEdge - 0.95, 1.1, 1.0],
    [20.1, Q.y, uEdge - 0.95, 4.2, 1.0],
    [2.35, 1.05, uEdge + 1.8, 0.5, 0.95],
    [4.05, 1.05, uEdge + 8.3, 2.8, 0.95],
    [15.95, 1.05, uEdge + 2.1, 1.9, 0.95],
    [17.65, 1.05, uEdge + 8.1, 3.9, 0.95],
  ];

  // 5. Mười hai chậu hoa đá hai bên đầu dốc & chân vách (≤ 16)
  const planterSpots = [
    [0.5, Q.y, u0 + 0.55, 0, 1.0],
    [0.5, Q.y, u1 - 0.55, 0.8, 1.0],
    [8.4, Q.y, u0 + 0.55, 1.6, 1.0],
    [11.6, Q.y, u0 + 0.55, 2.4, 1.0],
    [17.4, Q.y, u0 + 0.55, 0.5, 1.0],
    [20.3, Q.y, u0 + 0.55, 1.9, 1.0],
  ];
  for (const v of [-11, -24, -37, -50, -63, -76]) {
    const ry = quayY(u0 + 0.6, v);
    if (ry !== null) planterSpots.push([v, ry, u0 + 0.48, rnd() * 6.28, 0.95]);
  }

  // 6. Ba mươi sáu cụm rêu + cỏ chân tường (≤ 40, noCollide)
  const mossSpots = [];
  for (let i = 0; i < 16; i++) {
    const v = 0.6 + i * 1.28;
    mossSpots.push([v, Q.y + 0.01, u0 + 0.22, rnd() * 0.4, 0.9 + rnd() * 0.3]);
  }
  for (let i = 0; i < 10; i++) {
    const v = 1.0 + i * 1.95;
    mossSpots.push([v, Q.y + 0.01, uEdge - 0.35, rnd() * 0.4, 0.85 + rnd() * 0.25]);
  }
  for (let i = 0; i < 10; i++) {
    const v = -6 - i * 7.8, ry = quayY(u0 + 0.4, v);
    if (ry !== null) mossSpots.push([v, ry + 0.02, u0 + 0.2, rnd() * 0.3, 0.95]);
  }

  yield;
  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-quay-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-quay-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  yield;
  g.add(mStatic, mGlow);
  yield;
  for (const args of [
    [boatProto(), boatPlacements, 1.8, 'acad-quay-water-boats', true],
    [barrelRopeProto(), barrelSpots, 0.55, 'acad-quay-barrels', false],
    [planterProto(), planterSpots, 0.45, 'acad-quay-planters', false],
    [mossProto(), mossSpots, 0.45, 'acad-quay-moss', true],
  ]) { const m = makeInst(...args); if (m) g.add(m); yield; }
  yield;
  yield* buildQuayPlusSteps(ctx, g);

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
export function buildDetail(ctx, root) { const it = buildDetailSteps(ctx, root); let r; while (!(r = it.next()).done); return r.value; }
