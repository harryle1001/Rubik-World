// detail/acad-forest.js — Lớp chi tiết đợt 2 cho Rừng Phép Thuật (acad-forest).
// Group 'academy-forest' đặt tại gốc thế giới (0,0,0) → dùng toWorld(u, v) và ctx.terrain.heightAt.
// Ngân sách: ≤ 6 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 4 InstancedMesh có itemR).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { FOREST, CLIFF, lakeAt, forestDist, toWorld } from '../academy/plan.js';
import { GATE_PATH } from '../academy/forest.js';
import { buildForestPlus, buildForestPlusSteps } from './acad-forest-plus.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const LAVENDER = PAL.flowerPink.color.clone().lerp(PAL.rubikB.color, 0.32);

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

function mushroomProto() {
  const b = new Batch();
  const cap = shade('stoneCreamL', 1.08); // nhân với instanceColor → tím / lam / cam
  const stem = PAL.stoneCreamL.color;
  // Cụm 3 nấm phát sáng 0,4 × 0,5 × 0,4 m
  for (const [dx, dz, h, r, tilt] of [[0, 0, 0.34, 0.16, 0.08], [-0.13, 0.09, 0.22, 0.11, -0.14], [0.12, -0.08, 0.18, 0.095, 0.16]]) {
    b.cyl(dx, 0, dz, r * 0.28, h, stem, 6, r * 0.22);
    b.add(new THREE.ConeGeometry(r, r * 0.85, 7), cap, dx, h + r * 0.32, dz, 0, tilt, 0);
  }
  return b.build();
}

function fernProto() {
  const b = new Batch();
  // Cụm dương xỉ 0,8 × 0,5 × 0,8 m (7 tàu lá xoè vòng vàng)
  for (let i = 0; i < 7; i++) {
    const a = i * (Math.PI * 2 / 7) + 0.2, c = i % 2 ? PAL.leaf.color : PAL.grassD.color;
    const dx = Math.cos(a) * 0.22, dz = Math.sin(a) * 0.22;
    b.add(new THREE.ConeGeometry(0.11, 0.46, 4), c, dx, 0.18, dz, -a + Math.PI / 2, 0, -0.92, 0.55, 1.0, 1.0);
  }
  return b.build();
}

function planterProto() {
  const b = new Batch();
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.3, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, c] of [[-0.11, 0.08, PAL.flowerPink.color], [0.11, -0.08, AMETHYST], [0.02, 0.11, PAL.flowerYellow.color]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), c, dx, 0.48, dz);
  }
  return b.build();
}

function mossProto() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.forest.color, -0.15, 0.04, 0, 0.2, 0, 0, 1.45, 0.38, 0.65);
  b.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0.17, 0.04, 0.03, 1.1, 0, 0, 1.25, 0.35, 0.6);
  b.cone(0, 0.04, 0, 0.06, 0.16, PAL.grass.color, 4);
  return b.build();
}

export function* buildDetailSteps(ctx, root) {
  const g = new THREE.Group();
  g.name = 'acad-forest-detail';
  g.userData.detail = true;

  let seed = 5471;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const FL = FOREST.lake;
  const H = (u, v) => { const [x, z] = toWorld(u, v); return ctx.terrain.heightAt(x, z); };

  const curve = new THREE.CatmullRomCurve3(GATE_PATH.map(([u, v]) => new THREE.Vector3(v, 0, u)));
  const pathPts = curve.getSpacedPoints(55).map(p => [p.z, p.x]); // [u, v]
  const pathDist = (u, v) => {
    let d = 1e9;
    for (const [pu, pv] of pathPts) d = Math.min(d, (pu - u) ** 2 + (pv - v) ** 2);
    return Math.sqrt(d);
  };
  const [cu, cv] = lakeAt(CLIFF.th, CLIFF.r);
  const cliffD = (u, v) => Math.hypot(u - cu, v - cv);
  const lakeR = (u, v) => Math.hypot(u - FL.u, v - FL.v);

  const st = new Batch(), gl = new Batch();

  // 1. Tám cột đèn lồng gỗ 0,3 × 2,6 × 0,3 m dọc lối mòn rừng (cách tim đường 3,4 m, không chắn lối)
  for (let k = 0; k < 8; k++) {
    const idx = 4 + k * 6;
    const [u, v] = pathPts[Math.min(pathPts.length - 2, idx)];
    const [u1, v1] = pathPts[Math.min(pathPts.length - 1, idx + 1)];
    const du = u1 - u, dv = v1 - v, L = Math.hypot(du, dv) || 1, sd = k % 2 ? 1 : -1;
    const lu = u - (dv / L) * 3.35 * sd, lv = v + (du / L) * 3.35 * sd;
    const [x, z] = toWorld(lu, lv), y = H(lu, lv);
    const armX = (x - toWorld(u, v)[0]) * -0.18, armZ = (z - toWorld(u, v)[1]) * -0.18;
    st.box(x - 0.14, x + 0.14, y - 0.1, y + 0.25, z - 0.14, z + 0.14, PAL.stoneWarm.color);
    st.cyl(x, y + 0.2, z, 0.075, 2.35, PAL.woodD.color, 6, 0.06);
    st.add(new THREE.BoxGeometry(0.08, 0.08, 0.68), PAL.wood.color, x + armX * 0.5, y + 2.48, z + armZ * 0.5, Math.atan2(armX, armZ));
    st.cone(x + armX, y + 2.28, z + armZ, 0.18, 0.14, PAL.brass.color, 6);
    gl.cyl(x + armX, y + 1.98, z + armZ, 0.11, 0.28, PAL.lampGlow.color, 6);
  }

  // 2. Cây hoa tím/hồng/xanh xẻ tán nhiều khối 2–3 tông (bỏ dạng kẹo mút tròn, tránh sát đường mòn)
  const treeSpots = [
    [-20, -284], [-47, -288], [-18, -304], [-51, -312], [-20, -324],
    [-48, -331], [-17, -342], [-50, -347], [-14, -366], [-54, -368],
  ];
  treeSpots.forEach(([u, v], i) => {
    if (pathDist(u, v) < 5.8 || lakeR(u, v) < FL.ring + 5.5) return;
    const [x, z] = toWorld(u, v), y = H(u, v) - 0.15;
    const sc = 1.0 + (i % 3) * 0.16;
    const crownA = i % 2 ? PAL.flowerPink.color : AMETHYST;
    const crownB = i % 2 ? PAL.flowerPink.color.clone().lerp(PAL.stoneCreamL.color, 0.25) : LAVENDER;
    const crownC = crownA.clone().multiplyScalar(0.84);
    st.cyl(x, y, z, 0.24 * sc, 2.35 * sc, PAL.woodD.color, 6, 0.15 * sc);
    st.add(new THREE.IcosahedronGeometry(1.32 * sc, 0), crownA, x, y + 2.95 * sc, z, i * 0.8, 0.2, 0, 1.18, 0.85, 1.18);
    st.add(new THREE.IcosahedronGeometry(0.96 * sc, 0), crownB, x + 0.72 * sc, y + 3.4 * sc, z - 0.45 * sc, i * 1.3, 0, 0.15, 1.08, 0.82, 1.08);
    st.add(new THREE.IcosahedronGeometry(0.88 * sc, 0), crownC, x - 0.68 * sc, y + 2.75 * sc, z + 0.5 * sc, i * 2.1, -0.15, 0, 1.05, 0.8, 1.05);
  });
  yield;

  // 3. Mười hai cụm đá pha lê 0,6 × 1,0 × 0,6 m ven lối đi + bờ nước
  const crystalSpots = [
    [-25.5, -272], [-43.5, -296], [-26.2, -311], [-40.8, -318],
    [-25.8, -327], [-39.5, -337], [-26.5, -346], [-42.2, -348],
    lakeAt(0.35, FL.ring + 3.8), lakeAt(0.95, FL.ring + 3.8),
    lakeAt(1.65, FL.ring + 4.0), lakeAt(-0.45, FL.ring + 3.8),
  ];
  const crysCols = [AMETHYST, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikR.color];
  crystalSpots.forEach(([u, v], i) => {
    const [x, z] = toWorld(u, v), y = H(u, v) - 0.06;
    const cMain = crysCols[i % 2], cSub = crysCols[(i + 2) % 4];
    st.add(new THREE.DodecahedronGeometry(0.34, 0), PAL.rockSea.color, x, y + 0.16, z, i * 0.9, 0, 0, 1.2, 0.65, 1.2);
    gl.add(new THREE.OctahedronGeometry(0.22, 0), cMain, x, y + 0.58, z, i * 0.7, 0.12, 0, 0.78, 2.05, 0.78);
    gl.add(new THREE.OctahedronGeometry(0.16, 0), cSub, x + 0.2, y + 0.4, z - 0.12, i + 1.1, 0, -0.32, 0.72, 1.65, 0.72);
    gl.add(new THREE.OctahedronGeometry(0.14, 0), cMain, x - 0.18, y + 0.36, z + 0.14, i + 2.2, -0.25, 0.28, 0.7, 1.5, 0.7);
  });

  // 4. Ba mươi cụm nấm phát sáng 0,4 × 0,5 × 0,4 m quanh gốc cây & dọc lối đi
  const mushCols = [AMETHYST, PAL.rubikB.color, PAL.rubikO.color];
  const mushrooms = [];
  for (let i = 0; i < 30; i++) {
    let u, v;
    if (i < 18) {
      const [pu, pv] = pathPts[3 + ((i * 3) % (pathPts.length - 6))];
      const sd = i % 2 ? 1 : -1;
      u = pu + sd * (3.1 + rnd() * 4.5);
      v = pv + (rnd() - 0.5) * 4.2;
    } else {
      const [tu, tv] = treeSpots[i % treeSpots.length];
      const a = rnd() * 6.28, r = 1.6 + rnd() * 2.6;
      u = tu + Math.cos(a) * r;
      v = tv + Math.sin(a) * r;
    }
    if (pathDist(u, v) < 2.8 || lakeR(u, v) < FL.r + 2) continue;
    const [x, z] = toWorld(u, v), y = H(u, v) - 0.02;
    mushrooms.push([x, y, z, rnd() * 6.28, 0.9 + rnd() * 0.35, mushCols[i % 3]]);
  }

  // 5. Bốn mươi cụm dương xỉ 0,8 × 0,5 × 0,8 m trên nền rừng
  const ferns = [];
  for (let k = 0; k < 120 && ferns.length < 40; k++) {
    const u = -68 + rnd() * 68, v = -262 - rnd() * 140;
    if (forestDist(u, v) > -10 || pathDist(u, v) < 3.0 || lakeR(u, v) < FL.ring + 3.2 || cliffD(u, v) < CLIFF.cr + 4) continue;
    const y = H(u, v);
    if (y < 1.6) continue;
    const [x, z] = toWorld(u, v);
    ferns.push([x, y - 0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.4]);
  }

  // 6. Tám chậu hoa đá hai bên cổng đá cổ & đầu đường dạo hồ (≤ 16)
  const [gu, gv] = FOREST.gate;
  const planters = [];
  for (const [u, v] of [[gu - 5.5, gv + 1.4], [gu + 5.5, gv + 1.4], [gu - 5.5, gv - 1.4], [gu + 5.5, gv - 1.4], [-37.6, -349], [-30.4, -349], [-38.2, -316], [-29.8, -316]]) {
    const [x, z] = toWorld(u, v);
    planters.push([x, H(u, v), z, rnd() * 6.28, 1.0]);
  }

  // 7. Ba mươi sáu cụm rêu + cỏ chân cổng đá & mép lối mòn (≤ 40, noCollide)
  const moss = [];
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const u = gu + sd * (3.6 + k * 0.55), v = gv + (k % 2 ? 0.9 : -0.9);
      const [x, z] = toWorld(u, v);
      moss.push([x, H(u, v) + 0.02, z, rnd() * 6.28, 1.0]);
    }
  }
  for (let i = 2; i < pathPts.length - 2 && moss.length < 36; i += 2) {
    const [pu, pv] = pathPts[i], sd = i % 4 ? 1 : -1;
    const u = pu + sd * 2.65, v = pv + (rnd() - 0.5) * 0.8;
    const [x, z] = toWorld(u, v);
    moss.push([x, H(u, v) + 0.02, z, rnd() * 6.28, 0.85 + rnd() * 0.3]);
  }

  yield;
  const mStatic = new THREE.Mesh(yield* st.buildSteps(180), matV());
  mStatic.name = 'acad-forest-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;
  yield;

  const mGlow = new THREE.Mesh(yield* gl.buildSteps(180), toon('#ffffff', { vertexColors: true, emissive: '#6e52b8', emissiveIntensity: 0.34 }));
  mGlow.name = 'acad-forest-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  const mushMat = toon('#ffffff', { vertexColors: true, emissive: '#6048b0', emissiveIntensity: 0.32 });
  g.add(
    mStatic,
    mGlow,
    makeInst(mushroomProto(), mushrooms, 0.35, 'acad-forest-flower-mushrooms', true, mushMat),
    makeInst(fernProto(), ferns, 0.5, 'acad-forest-ferns', true),
    makeInst(planterProto(), planters, 0.45, 'acad-forest-planters', false),
    makeInst(mossProto(), moss, 0.45, 'acad-forest-moss', true),
  );
  yield;
  yield* buildForestPlusSteps(ctx, g, { H, pathPts, pathDist, lakeR, cliffD, treeSpots });

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
export function buildDetail(ctx, root) { const it = buildDetailSteps(ctx, root); let r; while (!(r = it.next()).done); return r.value; }
