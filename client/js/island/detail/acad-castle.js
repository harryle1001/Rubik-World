// detail/acad-castle.js — Lớp chi tiết đợt 2 cho Lâu đài Học viện Pha Lê (acad-castle).
// Dựng trong hệ toạ độ cục bộ của group 'academy-castle' (x = v, y = y thế giới, z = u; mặt sân Y = 55).
// Ngân sách: ≤ 6 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 4 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { PLAT, CASTLE_L, TOWERS } from '../academy/plan.js';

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

export function buildDetail(ctx, root) {
  const g = new THREE.Group();
  g.name = 'acad-castle-detail';
  g.userData.detail = true;

  let seed = 6765;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const st = new Batch(), gl = new Batch();

  // 1. Đài phun pha lê 4,2 × 2,6 × 4,2 m tại tâm đài phun Sân Đại Sảnh (u = -13, v = 0 → x = 0, z = -13)
  // Bọc vành bát giác đá kem + đồng thau quanh hồ có sẵn, nâng trụ pha lê trung tâm cao 2,6 m
  const fx = 0, fz = -13;
  st.cyl(fx, Y, fz, 2.1, 0.48, PAL.stoneCream.color, 8, 2.15);
  st.cyl(fx, Y + 0.44, fz, 2.18, 0.1, PAL.stoneCreamL.color, 8, 2.2);
  gl.cyl(fx, Y + 0.36, fz, 1.88, 0.08, AQUA_CRYSTAL, 8, 1.88);
  st.cyl(fx, Y + 0.38, fz, 0.72, 0.78, PAL.stoneWarm.color, 8, 0.56);
  st.cyl(fx, Y + 1.12, fz, 0.62, 0.09, PAL.brass.color, 8, 0.62);
  // Trụ tinh thể chính + 4 nhánh pha lê nghiêng
  gl.add(new THREE.OctahedronGeometry(0.46, 0), AQUA_CRYSTAL, fx, Y + 1.92, fz, 0.3, 0, 0, 0.78, 1.85, 0.78);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    gl.add(
      new THREE.OctahedronGeometry(0.24, 0),
      k % 2 ? AMETHYST : PAL.rubikB.color,
      fx + Math.cos(a) * 0.46, Y + 1.42, fz + Math.sin(a) * 0.46,
      a, 0.38, 0, 0.68, 1.55, 0.68,
    );
  }

  // 2. Tám tinh thể nổi trên chóp tháp (0,8 × 1,6 × 0,8 m) ở các tháp/tháp nhọn quanh Sân Đại Sảnh
  const spireTips = [
    // 2 tháp cổng chính [u=38, v=±12, r=4.2, h=21]
    [-12, Y + 21 + 4.2 * PHI ** 3 + 1.5, 38, AMETHYST],
    [12, Y + 21 + 4.2 * PHI ** 3 + 1.5, 38, PAL.rubikB.color],
    // 2 tháp góc mặt tiền [u=30.5, v=±34, r=2.6, top=34]
    [-34, Y + 34 + 2.6 * PHI ** 3 + 1.4, 30.5, AMETHYST],
    [34, Y + 34 + 2.6 * PHI ** 3 + 1.4, 30.5, PAL.rubikR.color],
    // 2 tháp nhọn trên dãy ngăn tây (v = -36, u = -43 và -9 — nằm ngay đường chân trời góc chụp ground & top)
    [-36, Y + 13 + 5 + 7.9 + 1.3, -43, AMETHYST],
    [-36, Y + 13 + 5 + 7.9 + 1.3, -9, PAL.rubikB.color],
    // 2 tháp nhọn trên dãy ngăn đông & tháp góc sau
    [36, Y + 13 + 5 + 7.9 + 1.3, -9, PAL.rubikR.color],
    [-36, Y + 34 + 2.6 * PHI ** 3 + 1.4, -98.5, AMETHYST],
  ];
  for (const [tx, ty, tz, tc] of spireTips) {
    gl.add(new THREE.OctahedronGeometry(0.42, 0), tc, tx, ty, tz, 0.35, 0, 0, 0.95, 1.9, 0.95);
    gl.add(new THREE.OctahedronGeometry(0.18, 0), PAL.lampGlow.color, tx + 0.52, ty - 0.25, tz, 0, 0, 0, 0.8, 1.3, 0.8);
  }

  // 3. Mười sáu cờ phướn treo tường sân trong (0,8 × 2,6 × 0,1 m, trên mái hành lang vòm Y + 10,8)
  const bannerCols = [PAL.rubikR.color, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikG.color, AMETHYST];
  const banners = [];
  const westZ = [-48, -36, -24, -14, 12, 22];
  westZ.forEach((u, i) => banners.push([-31.88, Y + 11.2, u, Math.PI / 2, 1.0, bannerCols[i % bannerCols.length]]));
  westZ.forEach((u, i) => banners.push([31.88, Y + 11.2, u, -Math.PI / 2, 1.0, bannerCols[(i + 2) % bannerCols.length]]));
  for (const [vx, uz, ry, ci] of [[-21, 29.88, Math.PI, 0], [21, 29.88, Math.PI, 1], [-7.5, -54.88, 0, 2], [7.5, -54.88, 0, 4]]) {
    banners.push([vx, Y + 11.8, uz, ry, 1.0, bannerCols[ci]]);
  }

  // 4. Sáu luống hoa bậc quanh Sân Đại Sảnh (dọc mép hành lang vòm, cách xa mọi lối đi)
  const beds = [
    [-26.6, Y, -25.0, Math.PI / 2, 1.0],
    [-26.6, Y, -14.5, Math.PI / 2, 1.0],
    [-26.6, Y, 16.5, Math.PI / 2, 1.0],
    [26.6, Y, -25.0, -Math.PI / 2, 1.0],
    [26.6, Y, -14.5, -Math.PI / 2, 1.0],
    [26.6, Y, 16.5, -Math.PI / 2, 1.0],
  ];

  // 5. Mười sáu chậu hoa đá hai bên bậc cửa & góc thảm đá
  const planters = [
    [-4.2, Y, -53.6, 0.2, 1.0], [4.2, Y, -53.6, 1.1, 1.0],
    [-6.8, Y, 25.8, 0.5, 1.0], [6.8, Y, 25.8, 1.9, 1.0],
    [-27.2, Y, -6.8, 0.8, 1.0], [-27.2, Y, 6.8, 2.3, 1.0],
    [27.2, Y, -6.8, 1.4, 1.0], [27.2, Y, 6.8, 2.9, 1.0],
    [-11.2, Y, -33.6, 0.4, 1.0], [11.2, Y, -33.6, 1.7, 1.0],
    [-11.2, Y, -19.0, 2.1, 1.0], [11.2, Y, -19.0, 0.6, 1.0],
    [-11.2, Y, -6.0, 1.2, 1.0], [11.2, Y, -6.0, 2.7, 1.0],
    [-11.2, Y, 0.6, 0.9, 1.0], [11.2, Y, 0.6, 2.2, 1.0],
  ];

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

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'acad-castle-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'acad-castle-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mStatic,
    mGlow,
    makeInst(bannerProto(), banners, 1.4, 'acad-castle-banners', true),
    makeInst(flowerBedProto(), beds, 1.5, 'acad-castle-flowerbeds', false),
    makeInst(planterProto(), planters, 0.45, 'acad-castle-planters', false),
    makeInst(mossProto(), moss, 0.45, 'acad-castle-moss', true),
  );

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
