// detail/acad-castle.js — Lớp chi tiết đợt 2 cho Lâu đài Học viện Pha Lê (acad-castle).
// Dựng trong hệ toạ độ cục bộ của group 'academy-castle' (x = v, y = y thế giới, z = u; mặt sân Y = 55).
// Ngân sách: ≤ 6 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 4 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { PLAT, CASTLE_L, TOWERS } from '../academy/plan.js';
import { buildCastlePlus, buildCastlePlusSteps } from './acad-castle-plus.js';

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

function bannerProto() {
  const b = new Batch();
  const cloth = shade('stoneCreamL', 1.08); // nhân với instanceColor → 5 sắc cờ nhà/Rubik
  // Cờ phướn treo tường 0,8 × 2,6 × 0,1 m, gốc ở thanh treo đỉnh
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 6), PAL.brass.color, 0, 0, 0.07, 0, 0, Math.PI / 2);
  b.box(-0.4, 0.4, -2.05, -0.02, 0.04, 0.1, cloth);
  // Đuôi cờ én nhọn 2 bên + viền vàng φ
  b.add(new THREE.ConeGeometry(0.22, 0.55, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, -0.2, -2.32, 0.07, 0, 0, 0, 1.0, 1.0, 0.25);
  b.add(new THREE.ConeGeometry(0.22, 0.55, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, 0.2, -2.32, 0.07, 0, 0, 0, 1.0, 1.0, 0.25);
  b.box(-0.42, 0.42, -0.1, 0.02, 0.03, 0.11, PAL.brass.color);
  return b.build();
}

function flowerBedProto() {
  const b = new Batch();
  // Luống hoa bậc 2,6 × 0,5 × 1,0 m
  b.box(-1.3, 1.3, 0, 0.26, -0.5, 0.5, PAL.stoneWarm.color);
  b.box(-1.34, 1.34, 0.22, 0.28, -0.54, 0.54, PAL.stoneCreamL.color);
  b.box(-1.12, 1.12, 0.26, 0.46, -0.34, 0.34, PAL.stoneCream.color);
  b.box(-1.22, 1.22, 0.24, 0.29, -0.44, 0.44, PAL.grass.color);
  b.box(-1.04, 1.04, 0.44, 0.49, -0.26, 0.26, PAL.leaf.color);
  const cols = [PAL.flowerRed.color, PAL.flowerYellow.color, PAL.flowerPink.color, PAL.flowerWhite.color];
  for (let i = 0; i < 8; i++) {
    const x = -0.98 + i * 0.28, z = (i % 2 ? 0.12 : -0.12);
    b.add(new THREE.DodecahedronGeometry(0.12, 0), PAL.leafD.color, x, 0.5, z, i * 0.7, 0, 0, 1.1, 0.65, 1.1);
    b.add(new THREE.OctahedronGeometry(0.085, 0), cols[i % cols.length], x, 0.58, z);
  }
  return b.build();
}

function planterProto() {
  const b = new Batch();
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.3, 0, 0, 1.15, 0.72, 1.15);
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

export function* buildDetailSteps(ctx, root) {
  const g = new THREE.Group();
  g.name = 'acad-castle-detail';
  g.userData.detail = true;

  let seed = 6765;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const st = new Batch(), gl = new Batch();

  // 1. Đài phun pha lê 4,2 × 2,6 × 4,2 m tại tâm đài phun Sân Đại Sảnh (u = -13, v = 0 → x = 0, z = -13)
  // Vành bát giác đá kem + đồng thau ôm ngoài thành hồ (r = 3,4 → 3,75 m), trụ pha lê trung tâm vươn cao 3,6 m
  const fx = 0, fz = -13;
  st.cyl(fx, Y, fz, 3.72, 0.62, PAL.stoneCream.color, 8, 3.78);
  st.cyl(fx, Y + 0.58, fz, 3.82, 0.12, PAL.stoneCreamL.color, 8, 3.84);
  st.cyl(fx, Y + 0.68, fz, 3.68, 0.06, PAL.brass.color, 8, 3.68);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8, rx = fx + Math.cos(a) * 3.55, rz = fz + Math.sin(a) * 3.55;
    st.cyl(rx, Y + 0.68, rz, 0.22, 0.34, PAL.stoneWarm.color, 6, 0.18);
    gl.add(new THREE.OctahedronGeometry(0.18, 0), k % 2 ? AMETHYST : AQUA_CRYSTAL, rx, Y + 1.18, rz, a, 0, 0, 0.85, 1.5, 0.85);
  }
  st.cyl(fx, Y + 0.45, fz, 1.05, 1.15, PAL.stoneWarm.color, 8, 0.82);
  st.cyl(fx, Y + 1.55, fz, 0.9, 0.12, PAL.brass.color, 8, 0.9);
  // Trụ tinh thể chính + 4 nhánh pha lê nghiêng nổi bật giữa sân + 4 cụm tinh thể góc sân trong
  gl.add(new THREE.OctahedronGeometry(0.84, 0), AQUA_CRYSTAL, fx, Y + 3.25, fz, 0.3, 0, 0, 0.95, 2.75, 0.95);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    gl.add(
      new THREE.OctahedronGeometry(0.45, 0),
      k % 2 ? AMETHYST : PAL.rubikB.color,
      fx + Math.cos(a) * 0.84, Y + 2.25, fz + Math.sin(a) * 0.84,
      a, 0.42, 0, 0.85, 2.05, 0.85,
    );
  }
  const cornerCrystals = [
    [-26.2, -52.2, AMETHYST],
    [26.2, -52.2, PAL.rubikB.color],
    [-26.2, 24.8, PAL.rubikR.color],
    [26.2, 24.8, AQUA_CRYSTAL],
  ];
  for (const [cx, cz, cc] of cornerCrystals) {
    st.box(cx - 0.55, cx + 0.55, Y, Y + 0.9, cz - 0.55, cz + 0.55, PAL.stoneWarm.color);
    st.box(cx - 0.62, cx + 0.62, Y + 0.85, Y + 1.02, cz - 0.62, cz + 0.62, PAL.stoneCreamL.color);
    gl.add(new THREE.OctahedronGeometry(0.46, 0), cc, cx, Y + 2.15, cz, 0.4, 0, 0, 0.95, 2.35, 0.95);
    gl.add(new THREE.OctahedronGeometry(0.24, 0), PAL.lampGlow.color, cx + 0.34, Y + 1.65, cz - 0.2, 0.1, 0.25, 0, 0.8, 1.7, 0.8);
  }
  yield;

  // 2. Tinh thể nổi trên chóp tháp phóng ×φ (nhô cao rõ rệt từ trên cao lẫn góc ground)
  const spireTips = [
    [-12, Y + 21 + 4.2 * PHI ** 3 + 2.2, 38, AMETHYST],
    [12, Y + 21 + 4.2 * PHI ** 3 + 2.2, 38, PAL.rubikB.color],
    [-36, Y + 13 + 5 + 7.9 + 2.0, -43, AMETHYST],
    [-36, Y + 13 + 5 + 7.9 + 2.0, -9, PAL.rubikB.color],
    [36, Y + 13 + 5 + 7.9 + 2.0, -9, PAL.rubikR.color],
    [36, Y + 13 + 5 + 7.9 + 2.0, -43, AMETHYST],
    [-11.2, Y + 23.6, -55, PAL.rubikB.color],
    [11.2, Y + 23.6, -55, PAL.rubikR.color],
    // 4 chóp tháp góc trên nóc sân Đại Sảnh + 4 tháp góc cao nhất
    [-34, Y + 34 + 2.6 * PHI ** 3 + 1.2, 30.5, AMETHYST],
    [34, Y + 34 + 2.6 * PHI ** 3 + 1.2, 30.5, PAL.rubikB.color],
    [-36, Y + 34 + 2.6 * PHI ** 3 + 1.2, -98.5, PAL.rubikR.color],
    [36, Y + 34 + 2.6 * PHI ** 3 + 1.2, -98.5, AMETHYST],
    [-116.5, Y + 55 + 6.5 * PHI ** 3 + 2.5, 38, AMETHYST],
    [116.5, Y + 55 + 6.5 * PHI ** 3 + 2.5, 38, PAL.rubikB.color],
    [116.5, Y + 55 + 6.5 * PHI ** 3 + 2.5, -106, PAL.rubikR.color],
    [-116.5, Y + 34 + 5.5 * PHI ** 3 + 2.2, -106, AQUA_CRYSTAL],
  ];
  const spireR = 0.42 * PHI, spireH = 1.9 * PHI, sparkR = 0.18 * PHI;
  for (const [tx, ty, tz, tc] of spireTips) {
    gl.add(new THREE.OctahedronGeometry(spireR, 0), tc, tx, ty, tz, 0.35, 0, 0, 1.15, spireH, 1.15);
    gl.add(new THREE.OctahedronGeometry(sparkR, 0), PAL.lampGlow.color, tx + 0.78, ty - 0.32, tz, 0.2, 0, -0.25, 0.9, 1.65, 0.9);
    gl.add(new THREE.OctahedronGeometry(sparkR * 0.85, 0), tc, tx - 0.68, ty - 0.42, tz + 0.32, -0.3, 0.25, 0.2, 0.85, 1.5, 0.85);
  }
  yield;

  // 3. Cờ phướn treo tường phóng √φ (~1.27×, treo gọn trên mảng tường hành lang để không che vòm ở góc ground nhưng vẫn rõ từ trên)
  const bannerCols = [PAL.rubikR.color, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikG.color, AMETHYST];
  const banners = [], BSC = Math.sqrt(PHI);
  const westZ = [-48, -36, -24, -14, 12, 22];
  westZ.forEach((u, i) => banners.push([-31.88, Y + 11.4, u, Math.PI / 2, BSC, bannerCols[i % bannerCols.length]]));
  westZ.forEach((u, i) => banners.push([31.88, Y + 11.4, u, -Math.PI / 2, BSC, bannerCols[(i + 2) % bannerCols.length]]));
  for (const [vx, uz, ry, ci] of [[-21, 29.88, Math.PI, 0], [21, 29.88, Math.PI, 1], [-7.5, -54.88, 0, 2], [7.5, -54.88, 0, 4]]) {
    banners.push([vx, Y + 12.0, uz, ry, BSC, bannerCols[ci]]);
  }
  // Cờ thêm tại Sân Luyện Đũa, Sân Thảo Mộc & mặt tiền ngoài
  [-42, -20, 4, 22].forEach((u, i) => {
    banners.push([-40.12, Y + 11.4, u, -Math.PI / 2, BSC, bannerCols[(i + 1) % bannerCols.length]]);
    banners.push([-108.38, Y + 11.8, u, Math.PI / 2, BSC, bannerCols[(i + 3) % bannerCols.length]]);
    banners.push([40.12, Y + 11.4, u, Math.PI / 2, BSC, bannerCols[(i + 2) % bannerCols.length]]);
    banners.push([108.38, Y + 11.8, u, -Math.PI / 2, BSC, bannerCols[i % bannerCols.length]]);
  });
  [-80, -52, -24, 24, 52, 80].forEach((vx, i) => {
    banners.push([vx, Y + 12.2, 38.12, 0, BSC, bannerCols[i % bannerCols.length]]);
  });
  yield;

  // 4. Sáu luống hoa bậc + 16 chậu hoa đá gộp thẳng vào khối tĩnh st (giữ tổng ≤ 4–5 lần vẽ và nướng AO được)
  const bedGeo = flowerBedProto();
  for (const [bx, by, bz, bry] of [
    [-13.4, Y, -28.0, Math.PI / 2],
    [-13.4, Y, -16.5, Math.PI / 2],
    [-13.4, Y, -5.0, Math.PI / 2],
    [13.4, Y, -28.0, -Math.PI / 2],
    [13.4, Y, -16.5, -Math.PI / 2],
    [13.4, Y, -5.0, -Math.PI / 2],
  ]) {
    const gb = bedGeo.clone(); gb.rotateY(bry); gb.translate(bx, by, bz); st.list.push(gb);
  }

  // 5. Mười sáu chậu hoa đá hai bên bậc cửa & góc thảm đá
  const plGeo = planterProto();
  for (const [px, py, pz, pry] of [
    [-4.2, Y, -53.6, 0.2], [4.2, Y, -53.6, 1.1],
    [-6.8, Y, 25.8, 0.5], [6.8, Y, 25.8, 1.9],
    [-27.2, Y, -6.8, 0.8], [-27.2, Y, 6.8, 2.3],
    [27.2, Y, -6.8, 1.4], [27.2, Y, 6.8, 2.9],
    [-11.2, Y, -33.6, 0.4], [11.2, Y, -33.6, 1.7],
    [-11.2, Y, -19.0, 2.1], [11.2, Y, -19.0, 0.6],
    [-11.2, Y, -6.0, 1.2], [11.2, Y, -6.0, 2.7],
    [-11.2, Y, 0.6, 0.9], [11.2, Y, 0.6, 2.2],
  ]) {
    const gp = plGeo.clone(); gp.rotateY(pry); gp.translate(px, py, pz); st.list.push(gp);
  }

  // 6. Bốn mươi cụm rêu + cỏ chân tường hành lang vòm & Đại Sảnh (noCollide)
  const moss = [];
  for (let i = 0; i < 14; i++) {
    const u = -50 + i * 5.6;
    if (Math.abs(u) < 6.8) continue;
    moss.push([-28.3, Y + 0.02, u, Math.PI / 2 + (rnd() - 0.5) * 0.3, 0.9 + rnd() * 0.25]);
    moss.push([28.3, Y + 0.02, u, -Math.PI / 2 + (rnd() - 0.5) * 0.3, 0.9 + rnd() * 0.25]);
  }
  while (moss.length < 40) {
    const vx = -26 + rnd() * 52;
    if (Math.abs(vx) < 7.2) continue;
    moss.push([vx, Y + 0.02, rnd() < 0.5 ? 26.3 : -54.7, rnd() * 0.4, 0.85 + rnd() * 0.3]);
  }

  yield;
  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-castle-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-castle-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  yield;
  g.add(mStatic, mGlow);
  yield;
  g.add(makeInst(bannerProto(), banners, 1.4, 'acad-castle-banners', true));
  yield;
  g.add(makeInst(mossProto(), moss, 0.45, 'acad-castle-moss', true));
  yield;
  yield* buildCastlePlusSteps(ctx, g);

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
export function buildDetail(ctx, root) { const it = buildDetailSteps(ctx, root); let r; while (!(r = it.next()).done); return r.value; }
