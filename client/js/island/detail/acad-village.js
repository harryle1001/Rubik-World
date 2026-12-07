// detail/acad-village.js — Lớp chi tiết đợt 2 cho Làng Học viện / Làng Phù Thuỷ Nhỏ (acad-village).
// Group 'academy-village' đặt tại gốc thế giới (0,0,0) → dùng toWorld(u, v).
// Tuyệt đối chừa trống Lô 0 của người chơi (u: 143..177, v: 34..54.4) và đường làng (u: 137.4..141.6).
// Ngân sách: ≤ 5 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 3 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade, roofRise } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { VILLAGE as V, toWorld, heightLocal } from '../academy/plan.js';
import { buildVillagePlusSteps } from './acad-village-plus.js';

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
  // Nhà gỗ ống khói 4,8 × 4,6 × 4,6 m — mặt tiền chi tiết: chân đá cao chống dốc, khung gỗ, cửa sổ kính tối + cửa chớp + hộp hoa
  const sub = new Batch(), gsub = new Batch();
  const hw = 2.4, hWall = 2.95, rh = roofRise(5.2) * 1.18;
  sub.box(-hw - 0.1, hw + 0.1, -0.9, 0.54, -hw - 0.1, hw + 0.1, PAL.stoneWarm.color);
  sub.box(-hw, hw, 0.54, hWall, -hw, hw, PAL.stoneCream.color);
  // Khung sườn gỗ góc, thanh chữ thập mặt tiền & giằng mái
  for (const sx of [-hw, hw]) for (const sz of [-hw, hw]) {
    sub.box(sx - 0.1, sx + 0.1, 0.54, hWall, sz - 0.1, sz + 0.1, PAL.woodD.color);
  }
  sub.box(-hw - 0.05, hw + 0.05, hWall - 0.16, hWall, -hw - 0.05, hw + 0.05, PAL.woodD.color);
  sub.box(-hw - 0.03, hw + 0.03, 1.65, 1.77, -hw - 0.03, hw + 0.03, PAL.woodD.color);
  // Cửa vòm gỗ mặt trước (+z) + khung đá + bậc thềm
  sub.box(-0.5, 0.5, 0.54, 2.34, hw - 0.02, hw + 0.09, PAL.woodD.color);
  sub.box(-0.42, 0.42, 0.54, 2.24, hw + 0.02, hw + 0.12, PAL.wood.color);
  sub.box(-0.62, 0.62, -0.2, 0.28, hw + 0.05, hw + 0.48, PAL.stoneWarm.color);
  // Mái hai dốc + viền diềm mái kem + ống khói gạch + 3 cụm khói trắng
  sub.gable(-hw - 0.36, hw + 0.36, -hw - 0.36, hw + 0.36, hWall, rh, roofCol);
  sub.box(-0.1, 0.1, hWall + rh - 0.06, hWall + rh + 0.08, -hw - 0.38, hw + 0.38, PAL.stoneCreamL.color);
  sub.box(1.05, 1.56, hWall + 0.2, hWall + rh + 0.78, -0.95, -0.44, PAL.roofD.color);
  sub.box(0.98, 1.63, hWall + rh + 0.72, hWall + rh + 0.86, -1.02, -0.37, PAL.stoneCreamL.color);
  for (let k = 0; k < 3; k++) {
    sub.add(new THREE.DodecahedronGeometry(0.18 + k * 0.07, 0), PAL.stoneCreamL.color, 1.3 + k * 0.12, hWall + rh + 1.06 + k * 0.34, -0.7);
  }
  // Cửa sổ khung gỗ + cửa chớp xanh + kính sáng dịu + hộp hoa
  const winSpots = [
    [-1.36, 1.38, hw + 0.03, 0],
    [1.36, 1.38, hw + 0.03, 0],
    [hw + 0.03, 1.38, -0.8, Math.PI / 2],
    [-hw - 0.03, 1.38, 0.8, -Math.PI / 2],
  ];
  for (let w = 0; w < winSpots.length; w++) {
    const [wx, wy, wz, wry] = winSpots[w];
    const wb = new Batch(), wgb = new Batch();
    wb.box(-0.42, 0.42, -0.04, 0.92, -0.05, 0.05, PAL.woodD.color);
    wb.box(-0.62, -0.42, 0, 0.88, 0.01, 0.06, PAL.shutter.color);
    wb.box(0.42, 0.62, 0, 0.88, 0.01, 0.06, PAL.shutter.color);
    wgb.box(-0.32, 0.32, 0.04, 0.82, -0.06, 0.06, PAL.lampGlow.color);
    if (w < winBoxCount) {
      wb.box(-0.44, 0.44, -0.28, -0.02, 0.02, 0.32, PAL.wood.color);
      wb.box(-0.38, 0.38, -0.04, 0.08, 0.05, 0.28, PAL.leaf.color);
      for (const [fx, fc] of [[-0.24, PAL.flowerRed.color], [0, PAL.flowerYellow.color], [0.24, PAL.flowerPink.color]]) {
        wb.add(new THREE.OctahedronGeometry(0.07, 0), fc, fx, 0.13, 0.17);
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

export function* buildDetailSteps(ctx, root) {
  const g = new THREE.Group();
  g.name = 'acad-village-detail';
  g.userData.detail = true;

  let seed = 9311;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hAt = (u, v) => { const [x, z] = toWorld(u, v); return heightLocal(u, v, x, z); };

  const st = new Batch(), gl = new Batch();

  // 1 & 2. Sáu nhà gỗ ống khói + hộp hoa cửa sổ trên thảm cỏ quanh làng (ngoài Lô 0..4 và đường làng)
  const cottages = [
    // Cụm sân vườn gạch đỏ ngay đối diện Lô 0 qua đường làng (u = 130,5, nhìn rõ từ ground-sau-a)
    [130.5, 42.0, 0, PAL.rubikR.color, 3],
    [130.5, 50.2, 0, shade('rubikB', 0.85).lerp(PAL.flowerPink.color, 0.45), 3],
    [130.5, 62.5, 0, PAL.rubikO.color, 3],
    // Dãy thảo nguyên tây (v = 26,5 < 34, độ cao ~7,2 m) quay mặt về +v
    [149.0, 26.5, Math.PI / 2, PAL.roof.color, 3],
    [161.5, 26.5, Math.PI / 2, PAL.rubikO.color, 3],
    // Dãy bãi cỏ phía đông bắc đường làng
    [130.5, 76.0, 0, PAL.roofL.color, 2],
  ];
  for (const [u, v, ry, rCol, nBoxes] of cottages) {
    const [x, z] = toWorld(u, v);
    buildCottage(st, gl, x, hAt(u, v), z, ry, rCol, nBoxes);
    yield;
  }

  // 3. Giếng đá giữa sân vườn trước nhà gỗ (u = 134,5, v = 54,0)
  {
    const [wx, wz] = toWorld(134.5, 54.0);
    buildWell(st, wx, hAt(134.5, 54.0), wz);
  }

  // 4. Bốn quầy chợ quanh sân giếng & ngõ giữa Lô 0 – Lô 1 (không lấn đường làng u = 137,4..141,6)
  yield;
  const stalls = [
    [134.4, 47.0, 0, PAL.rubikR.color],
    [134.4, 58.6, 0, PAL.rubikY.color],
    [146.5, 57.2, -Math.PI / 2, PAL.rubikB.color],
    [154.5, 57.2, -Math.PI / 2, PAL.rubikR.color],
  ];
  for (let si = 0; si < stalls.length; si++) {
    const [u, v, ry, col] = stalls[si];
    const [sx, sz] = toWorld(u, v);
    buildStall(st, sx, hAt(u, v), sz, ry, col);
    if (si % 2 === 1) yield;
  }

  // 5. Hai mươi tám đoạn hàng rào cọc trắng (2,6 × 0,8 × 0,1 m ≤ 30) bao sân cỏ & viền ngoài Lô 0 (chừa lối vào rộng)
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
  // Hàng rào bao vườn các nhà gỗ phía bắc & thảo nguyên tây
  for (const [u, v, ry] of [
    [135.8, 35.8, 0], [135.8, 42.6, 0], [135.8, 61.2, 0], [135.8, 68.0, 0], [135.8, 72.8, 0], [135.8, 79.2, 0],
    [144.2, 29.2, Math.PI / 2], [152.8, 29.2, Math.PI / 2], [155.4, 29.2, Math.PI / 2], [163.2, 29.2, Math.PI / 2],
    [166.0, 29.2, Math.PI / 2], [173.8, 29.2, Math.PI / 2], [142.3, 35.6, 0],
  ]) {
    const [x, z] = toWorld(u, v);
    fences.push([x, hAt(u, v), z, ry, 1.0]);
  }

  // 6. Mười sáu chậu hoa đá cạnh cửa nhà gỗ, bảng tin, giếng & đầu các lô
  yield;
  const planterUV = [
    [139.6, 29.6], [139.6, 32.8], // 2 bên bảng tin đầu làng
    [142.3, 34.4], [142.3, 53.8], [142.3, 60.4], [142.3, 79.8], // đầu Lô 0 & Lô 1
    [133.4, 49.8], [133.4, 53.8], // 2 bên giếng làng
    [147.2, 27.9], [149.8, 27.9], [157.7, 27.9], [160.3, 27.9],
    [133.7, 38.0], [133.7, 40.4], [133.7, 63.3], [133.7, 65.7],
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

  const mStatic = new THREE.Mesh(yield* st.buildSteps(), matV());
  mStatic.name = 'acad-village-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(), toon('#ffffff', { vertexColors: true, emissive: '#ffd27a', emissiveIntensity: 0.42 }));
  mGlow.name = 'acad-village-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mStatic,
    mGlow,
    makeInst(fenceProto(), fences.slice(0, 30), 1.35, 'acad-village-fences', false),
    makeInst(planterProto(), planters, 0.45, 'acad-village-planters', false),
    makeInst(mossProto(), moss, 0.45, 'acad-village-moss', true),
  );
  yield;
  yield* buildVillagePlusSteps(ctx, g, { hAt });

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
export function buildDetail(ctx, root) { let r; const gen = buildDetailSteps(ctx, root); for (;;) { const n = gen.next(); if (n.done) { r = n.value; break; } } return r; }
