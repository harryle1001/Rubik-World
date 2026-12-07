// detail/alley.js — Lớp chi tiết đợt 2 cho Phố Phép Thuật (alley).
// Group 'academy-alley' đặt tại gốc thế giới (0,0,0) → dùng toWorld(u, v) và heightLocal.
// Ngân sách: ≤ 6 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 4 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { toWorld, heightLocal } from '../academy/plan.js';
import { vc, hw } from '../academy/alley.js';
import { buildAlleyPlus, buildAlleyPlusSteps } from './alley-plus.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const PLAZA = -14;

function makeInst(geo, items, itemR, name, noCollide = false, mat = matV()) {
  const im = new THREE.InstancedMesh(geo, mat, items.length);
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

function awningProto() {
  const b = new Batch();
  const stripe = shade('stoneCreamL', 1.08); // nhân với instanceColor → đỏ/vàng/lam/lục
  const cream = PAL.stoneCream.color, woodD = PAL.woodD.color;
  // Mái hiên vải sọc 2,6 × 0,4 × 1,2 m nghiêng ra lối (+z cục bộ = hướng ra lòng đường)
  const nS = 7, sw = 2.6 / nS;
  for (let i = 0; i < nS; i++) {
    const x = -1.3 + (i + 0.5) * sw, c = i % 2 ? cream : stripe;
    b.add(new THREE.BoxGeometry(sw + 0.01, 0.06, 1.24), c, x, 0.18, 0.58, 0, 0.31, 0);
    b.box(x - sw / 2, x + sw / 2, -0.1, 0.02, 1.14, 1.2, c);
  }
  for (const s of [-1.22, 1.22]) {
    b.add(new THREE.BoxGeometry(0.06, 0.06, 1.22), woodD, s, -0.02, 0.58, 0, -0.22, 0);
  }
  return b.build();
}

function potionProto() {
  const b = new Batch();
  const liq = shade('stoneCreamL', 1.1); // nhân với instanceColor → tím / lục / lam phát sáng nhẹ
  // Chai thuốc phép 0,15 × 0,3 × 0,15 m (bầu thuỷ tinh + cổ chai + nút bần)
  b.add(new THREE.OctahedronGeometry(0.085, 0), liq, 0, 0.095, 0, 0.3, 0, 0, 1.0, 1.25, 1.0);
  b.cyl(0, 0.18, 0, 0.028, 0.075, PAL.glass.color, 6);
  b.cyl(0, 0.25, 0, 0.032, 0.04, PAL.wood.color, 6, 0.026);
  return b.build();
}

function planterProto() {
  const b = new Batch();
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.4, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, c] of [[-0.11, 0.08, PAL.flowerRed.color], [0.11, -0.08, PAL.flowerYellow.color], [0.02, 0.11, PAL.flowerPink.color]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), c, dx, 0.48, dz);
  }
  return b.build();
}

function mossProto() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.grassD.color, -0.16, 0.04, 0, 0.2, 0, 0, 1.45, 0.36, 0.62);
  b.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0.18, 0.04, 0.03, 1.1, 0, 0, 1.25, 0.34, 0.58);
  b.cone(0, 0.04, 0, 0.055, 0.15, PAL.grass.color, 4);
  return b.build();
}

export function* buildDetailSteps(ctx, root) {
  const g = new THREE.Group();
  g.name = 'alley-detail';
  g.userData.detail = true;

  let seed = 8191;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gy = (u, v) => { const [x, z] = toWorld(u, v); return heightLocal(u, v, x, z); };

  const st = new Batch(), gl = new Batch();
  // Cho phép gộp hình con giữ nguyên màu đỉnh
  const pushSub = (target, sub, x, y, z, ry = 0) => {
    const geo = sub.build();
    geo.rotateY(ry);
    geo.translate(x, y, z);
    target.list.push(geo);
  };

  // 1. Mười sáu mái hiên vải sọc (2,6 × 0,4 × 1,2 m, cao 2,95 m > đầu người) + 16 biển hiệu treo sắt rèn
  const shopSpots = [
    [25, 1], [22, -1], [15, 1], [11, -1], [8, 1], [3, -1], [-1, 1], [-5, -1],
    [-19, -1], [-26, 1], [-41, 1], [-45, -1], [-49, -1], [-55, 1], [-60, -1], [-68, 1],
  ];
  const awningCols = [PAL.rubikR.color, PAL.rubikY.color, PAL.rubikB.color, PAL.rubikG.color];
  const awnings = [];
  let ts = performance.now();
  for (let i = 0; i < shopSpots.length; i++) {
    const [u, side] = shopSpots[i];
    const fv = vc(u) + side * (hw(u) - 0.05);
    const [x, z] = toWorld(u, fv), y0 = gy(u, fv);
    const dv = vc(u + 0.5) - vc(u - 0.5);
    // Mặt quay vào tim đường: vector (-side, 0, side * dv) trong thế giới (x=v, z=u)
    const faceRy = Math.atan2(-side, side * dv);
    awnings.push([x, y0 + 2.95, z, faceRy, 1.0, awningCols[i % awningCols.length]]);

    // Biển hiệu treo ở đầu hồi (cao 4,4 m): tay treo sắt + bảng gỗ viền vàng φ
    const su = u + (i % 2 ? 1.5 : -1.5), sv = vc(su) + side * (hw(su) - 0.05);
    const [sx, sz] = toWorld(su, sv), sy = gy(su, sv) + 4.35;
    const sb = new Batch();
    sb.box(-0.04, 0.04, 0.28, 0.35, 0, 1.08, PAL.iron.color);
    sb.box(-0.05, 0.05, -0.3, 0.24, 0.08, 1.04, PAL.wood.color);
    sb.box(-0.06, 0.06, 0.2, 0.26, 0.06, 1.06, PAL.brass.color);
    sb.box(-0.06, 0.06, -0.32, -0.26, 0.06, 1.06, PAL.brass.color);
    sb.add(new THREE.OctahedronGeometry(0.14, 0), awningCols[(i + 1) % 4], 0, -0.03, 0.56, 0, 0, 0, 0.6, 1.0, 1.0);
    pushSub(st, sb, sx, sy, sz, faceRy);

    // Đèn lồng treo tường phát sáng dọc mặt tiền phố (cao 3,55 m)
    const lu = u + (i % 2 ? -1.4 : 1.4), lv = vc(lu) + side * (hw(lu) - 0.08);
    const [lx, lz] = toWorld(lu, lv), ly = gy(lu, lv) + 3.55;
    const lb = new Batch();
    lb.box(-0.03, 0.03, 0.16, 0.22, 0, 0.42, PAL.iron.color);
    lb.cone(0, 0.14, 0.38, 0.14, 0.1, PAL.iron.color, 6);
    pushSub(st, lb, lx, ly, lz, faceRy);
    gl.cyl(lx - side * 0.38, ly - 0.02, lz, 0.085, 0.22, PAL.lampGlow.color, 6);
    if (performance.now() - ts > 3.5) { yield; ts = performance.now(); }
  }

  // 2. Mười sáu ống khói gạch + làn khói bông trắng dày trên mái nhà (nổi bật ở góc top)
  const chimSpots = [
    [25, 1, 10.4], [21, -1, 10.6], [14, 1, 10.2], [10, -1, 13.0], [6, 1, 13.4], [1, -1, 10.8],
    [-2, 1, 10.6], [-7, -1, 13.6], [-18, -1, 10.5], [-28, 1, 10.4], [-39, 1, 13.5], [-47, -1, 10.6],
    [-53, 1, 10.8], [-58, -1, 13.2], [-66, 1, 10.5], [-72, -1, 13.0],
  ];
  for (let i = 0; i < chimSpots.length; i++) {
    const [u, side, hRoof] = chimSpots[i];
    const v = vc(u) + side * (hw(u) + 2.1);
    const [x, z] = toWorld(u, v), y = gy(u, v) + hRoof;
    st.box(x - 0.24, x + 0.24, y - 0.4, y + 0.95, z - 0.24, z + 0.24, PAL.roof.color);
    st.box(x - 0.3, x + 0.3, y + 0.9, y + 1.06, z - 0.3, z + 0.3, PAL.stoneCreamL.color);
    for (let k = 0; k < 4; k++) {
      const r = 0.18 + k * 0.08;
      st.add(new THREE.DodecahedronGeometry(r, 0), PAL.stoneCreamL.color, x + k * 0.16, y + 1.32 + k * 0.38, z - k * 0.11);
    }
    if (performance.now() - ts > 3.5) { yield; ts = performance.now(); }
  }

  // 3. Ba giá chổi bay 1,2 × 1,6 × 0,4 m nép sát tường/sạp (không chắn lối đi)
  const rackSpots = [
    [-13.1, vc(-13.1) + hw(-13.1) - 0.65, -Math.PI / 2], // khe giữa sạp đỏ và sạp xanh (khớp ngay ảnh concept ground)
    [-38.2, vc(-38.2) + hw(-38.2) - 0.32, -Math.PI / 2], // trước Xưởng Chổi Bay
    [18.2, vc(18.2) - hw(18.2) + 0.32, Math.PI / 2],     // cạnh Tiệm Đũa Pha Lê
  ];
  for (const [u, v, ry] of rackSpots) {
    const [x, z] = toWorld(u, v), y = gy(u, v);
    const rb = new Batch();
    for (const sx of [-0.52, 0.52]) {
      rb.box(sx - 0.04, sx + 0.04, 0, 1.42, -0.04, 0.04, PAL.woodD.color);
      rb.box(sx - 0.05, sx + 0.05, 0, 0.06, -0.18, 0.18, PAL.woodD.color);
    }
    rb.box(-0.58, 0.58, 0.38, 0.44, -0.05, 0.05, PAL.wood.color);
    rb.box(-0.58, 0.58, 1.06, 1.12, -0.05, 0.05, PAL.wood.color);
    for (const [bx, bc] of [[-0.34, PAL.rubikY.color], [0, PAL.sand.color], [0.34, PAL.rubikO.color]]) {
      rb.cyl(bx, 0.42, 0.02, 0.024, 1.18, PAL.woodD.color, 5);
      rb.cone(bx, 0.06, 0.02, 0.12, 0.4, bc, 6);
      rb.cyl(bx, 0.42, 0.02, 0.048, 0.05, PAL.brass.color, 6);
    }
    pushSub(st, rb, x, y, z, ry);
  }

  // 4. Mười hai dây đèn giăng ngang phố (cao ~4,9 m trên đầu người & sạp)
  const stringUs = [24, 19, 13, 6, 0, -7, -14, -22, -30, -44, -56, -68];
  for (const u of stringUs) {
    const vL = vc(u) - hw(u) - 0.15, vR = vc(u + 0.8) + hw(u + 0.8) + 0.15;
    const [x0, z0] = toWorld(u, vL), [x1, z1] = toWorld(u + 0.8, vR);
    const yTop = gy(u, vc(u)) + 4.9, segs = 8;
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs, t1 = (k + 1) / segs, tm = (t0 + t1) * 0.5;
      const ya = yTop - Math.sin(t0 * Math.PI) * 0.55, yb = yTop - Math.sin(t1 * Math.PI) * 0.55;
      const xa = x0 + (x1 - x0) * t0, za = z0 + (z1 - z0) * t0;
      const xb = x0 + (x1 - x0) * t1, zb = z0 + (z1 - z0) * t1;
      const len = Math.hypot(xb - xa, yb - ya, zb - za);
      st.add(new THREE.BoxGeometry(0.03, 0.03, len), PAL.iron.color, (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2, Math.atan2(xb - xa, zb - za), -Math.asin((yb - ya) / (len || 1)), 0);
      if (k > 0) {
        const bx = x0 + (x1 - x0) * t0, bz = z0 + (z1 - z0) * t0;
        const bulbCol = [PAL.lampGlow.color, PAL.rubikO.color, PAL.flowerPink.color, PAL.rubikY.color][k % 4];
        gl.add(new THREE.SphereGeometry(0.115, 8, 6), bulbCol, bx, ya - 0.11, bz);
      }
      void tm;
    }
    if (performance.now() - ts > 3.5) { yield; ts = performance.now(); }
  }
  yield;

  // 5. Ba mươi chai thuốc phép trên kệ sạp quảng trường & bệ tiệm (0,15 × 0,3 × 0,15 m)
  const potCols = [AMETHYST, PAL.rubikG.color, PAL.rubikB.color];
  const potions = [];
  for (const du of [-6.5, -1.5, 3.5]) {
    const su = PLAZA + du, sv = vc(su) + hw(su) - 1.4, sy = gy(su, sv) + 0.91;
    for (let k = 0; k < 6; k++) {
      const [px, pz] = toWorld(su - 0.75 + k * 0.3, sv - 0.32 + (k % 2) * 0.16);
      potions.push([px, sy, pz, rnd() * 6.28, 0.95 + rnd() * 0.2, potCols[(k + Math.abs(du | 0)) % 3]]);
    }
  }
  for (const [u, side] of [[20, -1], [14, 1], [-15, -1], [-27, 1]]) {
    const sv = vc(u) + side * (hw(u) - 0.18), sy = gy(u, sv) + 1.08;
    for (let k = 0; k < 3; k++) {
      const [px, pz] = toWorld(u - 0.3 + k * 0.3, sv);
      potions.push([px, sy, pz, rnd() * 6.28, 1.0, potCols[k % 3]]);
    }
  }

  // 6. Mười sáu chậu hoa đá hai bên bậc cửa & chân tường thành
  const planters = [];
  for (const [u, side] of [[25, -1], [25, 1], [16, -1], [10, 1], [0, -1], [-8, -1], [-12, -1], [-20, -1], [-24, 1], [-32, 1], [-44, 1], [-46, -1], [-56, -1], [-64, 1], [-72, -1], [-78, -1]]) {
    const v = vc(u) + side * (hw(u) - 0.25), [x, z] = toWorld(u, v);
    planters.push([x, gy(u, v), z, rnd() * 6.28, 0.95]);
  }

  // 7. Bốn mươi cụm rêu + cỏ chân tường (noCollide)
  const moss = [];
  for (let i = 0; i < 40; i++) {
    const u = 26 - i * 2.75, side = i % 2 ? 1 : -1;
    const isPlazaEast = side > 0 && u > PLAZA - 9 && u < PLAZA + 8;
    const v = isPlazaEast ? 134.8 : vc(u) + side * (hw(u) - 0.08);
    const [x, z] = toWorld(u, v);
    moss.push([x, gy(u, v) + 0.03, z, rnd() * 6.28, 0.85 + rnd() * 0.3]);
  }

  yield;
  const mStatic = new THREE.Mesh(yield* st.buildSteps(), matV());
  mStatic.name = 'alley-detail-merged';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'alley-detail-glow-merged';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  const potionMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  g.add(
    mStatic,
    mGlow,
    makeInst(awningProto(), awnings, 1.4, 'alley-detail-awnings', true),
    makeInst(potionProto(), potions.slice(0, 30), 0.25, 'alley-detail-potions', true, potionMat),
    makeInst(planterProto(), planters, 0.45, 'alley-detail-planters', false),
    makeInst(mossProto(), moss, 0.45, 'alley-detail-moss', true),
  );
  yield;
  yield;
  yield* buildAlleyPlusSteps(ctx, g);

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
export function buildDetail(ctx, root) { const it = buildDetailSteps(ctx, root); let r; while (!(r = it.next()).done); return r.value; }
