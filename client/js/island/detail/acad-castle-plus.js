// detail/acad-castle-plus.js — Nâng mật độ đợt 2 cho Lâu đài Học viện Pha Lê (acad-castle).
// Gọi từ detail/acad-castle.js, add vào cùng group 'acad-castle-detail' (6 lần vẽ thêm → tổng 10 ≤ 21).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { PLAT, CASTLE_L, TOWERS, WATCH } from '../academy/plan.js';

const Y = PLAT.y;
const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const AQUA_CRYSTAL = PAL.glass.color.clone().lerp(PAL.rubikB.color, 0.35);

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
  // Thân cây cao 2,4 m + rễ xòe + 3 cụm tán lá xanh nhiều tầng (cao tổng ~5,2 m, thấy rõ từ trên cao)
  b.cyl(0, 0, 0, 0.34, 0.45, woodD, 6, 0.24);
  b.cyl(0, 0.4, 0, 0.24, 2.1, wood, 6, 0.16);
  b.add(new THREE.DodecahedronGeometry(1.45, 0), leafD, 0, 3.15, 0, 0.2, 0, 0, 1.15, 0.85, 1.15);
  b.add(new THREE.DodecahedronGeometry(1.18, 0), leaf, -0.62, 3.75, 0.42, 0.9, 0, 0, 1.05, 0.82, 1.05);
  b.add(new THREE.DodecahedronGeometry(1.05, 0), grass, 0.58, 3.85, -0.38, 1.8, 0, 0, 1.0, 0.85, 1.0);
  b.add(new THREE.DodecahedronGeometry(0.88, 0), leaf, 0, 4.55, 0.1, 2.4, 0, 0, 1.05, 0.78, 1.05);
  return b.build();
}

function bushProto() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.5, 0), PAL.leafD.color, 0, 0.3, 0, 0.4, 0, 0, 1.2, 0.72, 1.15);
  b.add(new THREE.DodecahedronGeometry(0.38, 0), PAL.leaf.color, -0.25, 0.42, 0.14, 1.1, 0, 0, 1.05, 0.78, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.32, 0), PAL.grass.color, 0.26, 0.38, -0.1, 2.1, 0, 0, 1.0, 0.75, 1.0);
  for (const [dx, dy, dz, c] of [
    [-0.22, 0.68, 0.18, PAL.flowerRed.color],
    [0.18, 0.65, -0.12, PAL.flowerYellow.color],
    [0.02, 0.72, 0.12, PAL.flowerPink.color],
  ]) b.add(new THREE.OctahedronGeometry(0.11, 0), c, dx, dy, dz);
  return b.build();
}

function bigBannerProto() {
  const b = new Batch();
  const cloth = shade('stoneCreamL', 1.08);
  const w = 0.8 * PHI, h = 2.6 * PHI; // ×φ cỡ để thấy rõ từ trên cao
  b.add(new THREE.CylinderGeometry(0.055, 0.055, w + 0.24, 6), PAL.brass.color, 0, 0, 0.12, 0, 0, Math.PI / 2);
  b.box(-w / 2, w / 2, -h * 0.78, -0.02, 0.06, 0.16, cloth);
  b.add(new THREE.ConeGeometry(w * 0.28, h * 0.24, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, -w * 0.25, -h * 0.88, 0.11, 0, 0, 0, 1.0, 1.0, 0.25);
  b.add(new THREE.ConeGeometry(w * 0.28, h * 0.24, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, w * 0.25, -h * 0.88, 0.11, 0, 0, 0, 1.0, 1.0, 0.25);
  b.box(-w / 2 - 0.04, w / 2 + 0.04, -0.14, 0.04, 0.04, 0.18, PAL.brass.color);
  return b.build();
}

function addTieredFlowerBed(b, cx, cz) {
  // Luống hoa bậc 2 tầng (2,6 × 1,0 × 2,6 m — khớp concept ground-sau-b.png)
  const cols = [PAL.flowerRed.color, PAL.flowerYellow.color, PAL.flowerPink.color, PAL.flowerWhite.color];
  b.box(cx - 1.35, cx + 1.35, Y, Y + 0.34, cz - 1.35, cz + 1.35, PAL.stoneWarm.color);
  b.box(cx - 1.25, cx + 1.25, Y + 0.32, Y + 0.38, cz - 1.25, cz + 1.25, PAL.leafD.color);
  b.box(cx - 0.85, cx + 0.85, Y + 0.36, Y + 0.72, cz - 0.85, cz + 0.85, PAL.roofL.color);
  b.box(cx - 0.76, cx + 0.76, Y + 0.7, Y + 0.76, cz - 0.76, cz + 0.76, PAL.leaf.color);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, rx = cx + Math.cos(a) * 1.02, rz = cz + Math.sin(a) * 1.02;
    b.add(new THREE.OctahedronGeometry(0.11, 0), cols[i % cols.length], rx, Y + 0.45, rz);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, rx = cx + Math.cos(a) * 0.44, rz = cz + Math.sin(a) * 0.44;
    b.add(new THREE.OctahedronGeometry(0.12, 0), cols[(i + 1) % cols.length], rx, Y + 0.86, rz);
  }
}

function addCrystalCluster(gl, x, y, z, col, sc) {
  gl.add(new THREE.OctahedronGeometry(0.65 * sc, 0), col, x, y + 0.85 * sc, z, 0.25, 0.1, 0.08, 0.82, 2.05, 0.82);
  gl.add(new THREE.OctahedronGeometry(0.42 * sc, 0), col, x + 0.52 * sc, y + 0.45 * sc, z + 0.22 * sc, 0.4, 0.35, -0.45, 0.75, 1.7, 0.75);
  gl.add(new THREE.OctahedronGeometry(0.38 * sc, 0), PAL.lampGlow.color, x - 0.48 * sc, y + 0.42 * sc, z - 0.2 * sc, -0.35, -0.2, 0.42, 0.72, 1.6, 0.72);
}

export function buildCastlePlus(ctx, g) {
  let seed = 6899;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const gr = new Batch(), st = new Batch(), gl = new Batch();
  const grass = PAL.grass.color, grassD = PAL.grassD.color, meadow = PAL.meadow.color;
  const stoneL = PAL.stoneCreamL.color, stoneW = PAL.stoneWarmL.color, stoneD = PAL.stoneWarmD.color;

  // 1. Mảng mặt đất màu (cao 2,5 cm, polygonOffset, noCollide, tên chứa 'grass'):
  //    Thảm cỏ sân trong ở cả 3 sân (Đại Sảnh · Luyện Đũa · Thảo Mộc) + bó vỉa đá + gạch Rubik điểm nhấn
  const lawns = [
    // Sân Đại Sảnh — 4 thảm cỏ trung tâm gần lối đi (chừa |v|<6, lối ngang và chậu ở ±11,2) + 8 thảm cỏ ngoài
    [-10.5, -6.2, 6.0, 22.0, grass],
    [6.2, 10.5, 6.0, 22.0, grass],
    [-10.5, -6.2, -45.0, -27.0, grassD],
    [6.2, 10.5, -45.0, -27.0, grassD],
    [-25.5, -15.2, 6.2, 23.0, grass],
    [15.2, 25.5, 6.2, 23.0, grass],
    [-25.5, -15.2, -26.5, -6.5, grassD],
    [15.2, 25.5, -26.5, -6.5, grassD],
    [-25.5, -15.2, -49.5, -31.5, grass],
    [15.2, 25.5, -49.5, -31.5, grass],
    [-25.5, -14.5, -88.0, -57.0, meadow],
    [14.5, 25.5, -88.0, -57.0, meadow],
    // Sân Luyện Đũa (tây: v ∈ [-108, -40], chừa vòng tròn luyện đũa u=-8, v=-74, r=21 và lối cầu u=-55)
    [-103.0, -83.0, 8.5, 23.5, grass],
    [-64.5, -44.5, 8.5, 23.5, grassD],
    [-103.0, -85.0, -47.0, -31.0, meadow],
    [-64.5, -44.5, -91.0, -68.0, grass],
    // Sân Thảo Mộc (đông: v ∈ [40, 108], chừa nhà kính u∈[-21,0], v∈[68,81] và thư viện u∈[-98,-85], v∈[55,89])
    [45.5, 63.0, 6.5, 23.5, grass],
    [85.0, 102.5, 6.5, 23.5, grass],
    [45.5, 63.0, -78.0, -29.0, grassD],
    [85.0, 102.5, -78.0, -29.0, grassD],
  ];
  for (const [v0, v1, u0, u1, col] of lawns) {
    gr.box(v0 - 0.35, v1 + 0.35, Y, Y + 0.022, u0 - 0.35, u1 + 0.35, stoneD);
    gr.box(v0, v1, Y + 0.005, Y + 0.028, u0, u1, col);
  }
  // Vành lát đá màu quanh đài phun trung tâm (v=0, u=-13, r=4,6..6,8) + ô màu Rubik dọc lối chính
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, rx = Math.cos(a) * 5.4, rz = -13 + Math.sin(a) * 5.4;
    gr.add(new THREE.BoxGeometry(1.1, 0.025, 0.65), k % 2 ? stoneW : stoneL, rx, Y + 0.012, rz, -a);
  }
  const rubikCols = [PAL.rubikR.color, PAL.rubikY.color, PAL.rubikB.color, PAL.rubikG.color];
  for (const [v, u] of [[-4.2, 16], [4.2, 16], [-4.2, 4], [4.2, 4], [-4.2, -32], [4.2, -32], [-4.2, -46], [4.2, -46]]) {
    for (let k = 0; k < 3; k++) {
      gr.box(v - 0.45, v + 0.45, Y, Y + 0.025, u + k * 1.1 - 0.45, u + k * 1.1 + 0.45, rubikCols[(k + Math.abs(v | 0)) % 4]);
    }
  }

  // 2. Luống hoa bậc 2 tầng + ghế gỗ dọc sân trong (chừa thông thuỷ lối đi ≥ 4 m)
  for (const [bx, bz] of [
    [-9.0, -4.5], [9.0, -4.5], [-9.0, -21.5], [9.0, -21.5],
    [54.2, -13.0], [93.8, -13.0],
  ]) addTieredFlowerBed(st, bx, bz);

  for (const [bx, bz, ry] of [
    [-14.2, 11.5, Math.PI / 2], [14.2, 11.5, -Math.PI / 2],
    [-14.2, 18.5, Math.PI / 2], [14.2, 18.5, -Math.PI / 2],
    [-6.8, -13.0, Math.PI / 2], [6.8, -13.0, -Math.PI / 2],
  ]) {
    const bb = new Batch();
    bb.box(-1.0, 1.0, 0.42, 0.52, -0.28, 0.28, PAL.wood.color);
    bb.box(-0.95, 0.95, 0.52, 0.95, -0.28, -0.18, PAL.woodD.color);
    bb.box(-0.88, -0.74, 0, 0.42, -0.24, 0.24, PAL.iron.color);
    bb.box(0.74, 0.88, 0, 0.42, -0.24, 0.24, PAL.iron.color);
    const bg = bb.build(); bg.rotateY(ry); bg.translate(bx, Y, bz); st.list.push(bg);
  }

  // 3. Tinh thể ×φ cỡ trên chóp TẤT CẢ các tháp, chòi mái & lơ lửng trên sân để thấy rõ từ trên cao 55 m
  const towerCols = [AMETHYST, AQUA_CRYSTAL, PAL.rubikB.color, PAL.rubikR.color, PAL.rubikY.color];
  TOWERS.forEach(([u, v, r, h, rh], i) => {
    addCrystalCluster(gl, v, Y + h + rh + 0.2, u, towerCols[i % towerCols.length], 1.85 * PHI * 0.72);
  });
  CASTLE_L.turrets.forEach(([u, v, r, top], i) => {
    addCrystalCluster(gl, v, Y + top + r * PHI ** 3 - 0.1, u, towerCols[(i + 2) % towerCols.length], 1.35 * PHI * 0.72);
  });
  CASTLE_L.masses.forEach(([u0, u1, v0, v1, top, rh], i) => {
    const alongV = v1 - v0 > u1 - u0, a0 = alongV ? v0 : u0, a1 = alongV ? v1 : u1;
    for (const a of [a0 + 1.2, a1 - 1.2]) {
      const [vx, uz] = alongV ? [a, (u0 + u1) / 2] : [(v0 + v1) / 2, a];
      addCrystalCluster(gl, vx, Y + top + rh + 5.6, uz, towerCols[(i + 1) % towerCols.length], 1.35);
    }
  });
  // Tháp thiên văn + Tháp Gió + các khối nóc cao + 8 tháp canh
  const A = CASTLE_L.astro;
  addCrystalCluster(gl, A.v, Y + A.h + A.roof - 0.2, A.u, AMETHYST, 2.2);
  const [bu, bv, br] = CASTLE_L.bridge.tower;
  addCrystalCluster(gl, bv, Y + 21 + br * PHI ** 3 - 0.2, bu, AQUA_CRYSTAL, 1.8);
  WATCH.at.forEach(([wu, wv], i) => {
    addCrystalCluster(gl, wv, Y + WATCH.h + 1.2, wu, towerCols[(i + 1) % towerCols.length], 1.15);
  });
  // Tinh thể lơ lửng ×φ trên 3 sân (cao 9–13 m, không chạm người)
  for (const [cx, cy, cz, cc, sc] of [
    [0, Y + 8.5, -13, AQUA_CRYSTAL, 1.55],
    [-19.5, Y + 9.2, -16, AMETHYST, 1.3],
    [19.5, Y + 9.2, -16, PAL.rubikR.color, 1.3],
    [-74, Y + 11.0, -8, PAL.rubikB.color, 1.45],
    [74, Y + 10.5, -45, PAL.rubikG.color, 1.4],
  ]) addCrystalCluster(gl, cx, cy, cz, cc, sc);

  // 4. Cờ phướn ×φ cỡ trên tầng trên tường sân, cổng & các cánh (thấy rõ từ trên cao)
  const bannerCols = [PAL.rubikR.color, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikG.color, AMETHYST];
  const bigBanners = [];
  for (let i = 0, u = -92; u <= 22; i++, u += 19) {
    bigBanners.push([-31.85, Y + 18.8, u, Math.PI / 2, 1.0, bannerCols[i % 5]]);
    bigBanners.push([31.85, Y + 18.8, u, -Math.PI / 2, 1.0, bannerCols[(i + 2) % 5]]);
    bigBanners.push([-40.15, Y + 18.8, u, -Math.PI / 2, 1.0, bannerCols[(i + 1) % 5]]);
    bigBanners.push([40.15, Y + 18.8, u, Math.PI / 2, 1.0, bannerCols[(i + 3) % 5]]);
  }
  for (const [vx, uy, uz, ry, ci] of [
    [-16, Y + 21.5, 29.85, Math.PI, 0], [16, Y + 21.5, 29.85, Math.PI, 1],
    [-9.5, Y + 21.5, -54.85, 0, 2], [9.5, Y + 21.5, -54.85, 0, 4],
    [-74, Y + 21.5, 29.85, Math.PI, 3], [74, Y + 21.5, 29.85, Math.PI, 0],
    [-108.35, Y + 20.5, -32, Math.PI / 2, 1], [108.35, Y + 20.5, -32, -Math.PI / 2, 2],
  ]) bigBanners.push([vx, uy, uz, ry, 1.0, bannerCols[ci]]);

  // 5. Cây xanh & bụi hoa trong thảm cỏ 3 sân (InstancedMesh có itemR — đặt giữa thảm cỏ, cách lối ≥ 2 m)
  const trees = [
    [-8.4, Y, 14.0, 0.8, 0.92], [8.4, Y, 14.0, 2.7, 0.92],
    [-8.4, Y, -36.0, 1.5, 0.95], [8.4, Y, -36.0, 3.3, 0.95],
    [-20.5, Y, 14.5, 0.2, 1.05], [20.5, Y, 14.5, 2.4, 1.05],
    [-20.5, Y, -16.5, 1.1, 1.0], [20.5, Y, -16.5, 3.8, 1.0],
    [-20.5, Y, -40.5, 0.7, 1.1], [20.5, Y, -40.5, 2.9, 1.1],
    [-20.0, Y, -72.5, 1.9, 1.05], [20.0, Y, -72.5, 4.4, 1.05],
    [-93.0, Y, 16.0, 0.5, 1.1], [-54.5, Y, 16.0, 2.1, 1.05],
    [-94.0, Y, -39.0, 1.4, 1.0], [-54.5, Y, -79.5, 3.2, 1.05],
    [54.2, Y, 15.0, 0.9, 1.05], [93.8, Y, 15.0, 2.6, 1.05],
    [54.2, Y, -42.0, 1.7, 1.1], [93.8, Y, -42.0, 4.1, 1.1],
    [54.2, Y, -66.0, 0.3, 1.05], [93.8, Y, -66.0, 3.5, 1.05],
  ];

  const bushes = [];
  for (const [v0, v1, u0, u1] of lawns) {
    const edgeV = v1 < -40 ? v1 - 0.85 : (v0 > 40 ? (v0 < 70 ? v1 - 0.85 : v0 + 0.85) : (v0 < 0 ? v1 - 0.75 : v0 + 0.75));
    for (let u = u0 + 2.2; u <= u1 - 2.0; u += 6.2) {
      bushes.push([edgeV, Y, u, rnd() * 6.28, 0.85 + rnd() * 0.3]);
    }
  }

  const mGround = new THREE.Mesh(
    gr.build(),
    toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  mGround.name = 'acad-castle-plus-ground-grass';
  mGround.castShadow = false;
  mGround.receiveShadow = true;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'acad-castle-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-castle-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mGround,
    mStatic,
    mGlow,
    makeInst(bigBannerProto(), bigBanners, 2.0, 'acad-castle-plus-banners', true),
    makeInst(treeProto(), trees, 0.65, 'acad-castle-plus-trees', false),
    makeInst(bushProto(), bushes, 0.45, 'acad-castle-plus-bushes-grass', true),
  );
}
