// school-campus.js — GĐ 2: HỌC VIỆN VÒNG CUNG CỔ ĐIỂN CHÂU ÂU MỞ (docs/gd2-truong-x5.md bản 3).
// Gồm: Dinh thự vòng cung (exedra r 68..81, θ −120°..−60°, 13 nhịp hành lang vòm, 6 phòng học có cửa mở được,
// ban công tầng 2, tầng áp mái oculus), Khải hoàn môn + mái vòm trung tâm (k=0), 2 tholos 13 cột (Nhà thể chất mở,
// Thư viện mở), Sân danh dự + đài phun nước + cột cờ + 4 vườn hoa parterre + 2 vườn rừng bosquet.
// Tối ưu: Batch (academy/geo.js) + matV() + InstancedMesh (cột, lan can, bình hoa, đèn); kiến trúc ≤ 10 draw call, ≤ 80k tam giác.
import * as THREE from 'three';
import { PHI, PI, TOWN_Y, CAMPUS_N, campusDist, BLOCKS } from './layout.js';
import { MOD, floorY, roofRise, PAL, matV, glassMatV, shade } from './standard.js';
import { Batch } from './academy/geo.js';
import { scatterModel } from './models.js';
import { applyBaked } from './baked.js';
import { toon } from './style.js';

const DEG = PI / 180;
const Y = TOWN_Y, Y_FLOOR = Y + 0.30;
const H1 = 3.4 * PHI, H2 = PHI ** 3, H3 = 3.4;   // 5,50 m · 4,24 m · 3,4 m
const C = {
  wall: PAL.stoneCream.hex, trim: PAL.stoneCreamL.hex, dark: PAL.stoneCreamD.hex,
  stone: PAL.stoneWarm.hex, pave: PAL.stoneWarmL.hex, curb: PAL.stoneWarmD.hex,
  roof: PAL.roof.hex, roofL: PAL.roofL.hex, roofD: PAL.roofD.hex,
  wood: PAL.wood.hex, woodD: PAL.woodD.hex, iron: PAL.iron.hex,
  gold: PAL.brass.hex, glow: PAL.lampGlow.hex, glass: PAL.glass.hex,
  grass: PAL.grass.hex, leaf: PAL.leaf.hex, leafD: PAL.leafD.hex,
  path: PAL.path.hex, plaster: PAL.plaster.hex,
  fl: [PAL.flowerRed.hex, PAL.flowerPink.hex, PAL.flowerYellow.hex, PAL.flowerWhite.hex],
  flagR: PAL.rubikR.hex, flagY: PAL.rubikY.hex,
  water: '#' + shade('glass', 1.236).getHexString(),
};

// ---------- Hình học cong chuẩn (không dùng BoxGeometry cho thân nhà) ----------
const pt = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)];
function pushTri(P, a, b, c) { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
function pushQuad(P, a, b, c, d) { pushTri(P, a, b, c); pushTri(P, a, c, d); }
function addTris(batch, P, col) {
  if (!P.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  batch.add(g, col);
}

/** Khối vòng cung kín [r0, r1] × [y0, y1] × [a0, a1] (tự chia nhỏ theo bán kính nếu tường cao để collide.js nhận đủ ô) */
function arcPrism(batch, r0, r1, y0, y1, a0, a1, col, seg = 6, cap0 = true, cap1 = true) {
  const P = [], rSeg = (y1 - y0 > 1.0 && Math.abs(r1 - r0) > 2.4) ? Math.ceil(Math.abs(r1 - r0) / 2.2) : 1;
  for (let j = 0; j < rSeg; j++) {
    const rr0 = r0 + (r1 - r0) * j / rSeg, rr1 = r0 + (r1 - r0) * (j + 1) / rSeg;
    for (let i = 0; i < seg; i++) {
      const u0 = a0 + (a1 - a0) * i / seg, u1 = a0 + (a1 - a0) * (i + 1) / seg;
      const A0 = pt(rr0, y0, u0), B0 = pt(rr1, y0, u0), C0 = pt(rr1, y0, u1), D0 = pt(rr0, y0, u1);
      const A1 = pt(rr0, y1, u0), B1 = pt(rr1, y1, u0), C1 = pt(rr1, y1, u1), D1 = pt(rr0, y1, u1);
      pushQuad(P, A1, D1, C1, B1);   // mặt trên (+Y)
      pushQuad(P, A0, B0, C0, D0);   // mặt dưới (-Y)
      if (j === rSeg - 1) pushQuad(P, B0, B1, C1, C0);   // mặt ngoài (+r)
      if (j === 0) pushQuad(P, A0, D0, D1, A1);          // mặt trong (-r)
    }
    if (cap0) pushQuad(P, pt(rr0, y0, a0), pt(rr0, y1, a0), pt(rr1, y1, a0), pt(rr1, y0, a0));
    if (cap1) pushQuad(P, pt(rr0, y0, a1), pt(rr1, y0, a1), pt(rr1, y1, a1), pt(rr0, y1, a1));
  }
  addTris(batch, P, col);
}

/** Nhịp tường cong có cửa vòm (hành lang, cửa phòng học, cửa sổ vòm) */
function arcArchBay(batch, glassB, r0, r1, yBot, yTop, a0, a1, openFrac, ySill, ySpring, yCrown, col, trimCol, addGlass = false, yGlassBot = ySill) {
  const aMid = (a0 + a1) / 2, half = (a1 - a0) * openFrac / 2;
  const al = aMid - half, ar = aMid + half;
  arcPrism(batch, r0, r1, yBot, yTop, a0, al, col, 2, true, true);
  arcPrism(batch, r0, r1, yBot, yTop, ar, a1, col, 2, true, true);
  if (ySill > yBot + 0.01) arcPrism(batch, r0, r1, yBot, ySill, al, ar, col, 3, false, false);
  // Mảng tường trên vòm (spandrel) + gờ vòm + vòm lót lòng
  const P = [], T = [], G = [], n = 6, rm = (r0 + r1) / 2;
  for (let i = 0; i < n; i++) {
    const p0 = PI * i / n, p1 = PI * (i + 1) / n;
    const u0 = aMid - half * Math.cos(p0), u1 = aMid - half * Math.cos(p1);
    const ya0 = ySpring + (yCrown - ySpring) * Math.sin(p0), ya1 = ySpring + (yCrown - ySpring) * Math.sin(p1);
    const A0 = pt(r0, ya0, u0), B0 = pt(r1, ya0, u0), C0 = pt(r1, ya1, u1), D0 = pt(r0, ya1, u1);
    const A1 = pt(r0, yTop, u0), B1 = pt(r1, yTop, u0), C1 = pt(r1, yTop, u1), D1 = pt(r0, yTop, u1);
    pushQuad(P, A1, D1, C1, B1);   // đỉnh
    pushQuad(P, A0, B0, C0, D0);   // vòm dưới (mặt cong lộ ra)
    pushQuad(P, B0, B1, C1, C0);   // mặt ngoài
    pushQuad(P, A0, D0, D1, A1);   // mặt trong
    // phào vòm nhô ở mặt trong r0
    const yt0 = ya0 + 0.14, yt1 = ya1 + 0.14;
    pushQuad(T, pt(r0 - 0.07, ya0, u0), pt(r0 - 0.07, ya1, u1), pt(r0 - 0.07, yt1, u1), pt(r0 - 0.07, yt0, u0));
    pushQuad(T, pt(r0 - 0.07, yt0, u0), pt(r0 - 0.07, yt1, u1), pt(r0, yt1, u1), pt(r0, yt0, u0));
    pushQuad(T, pt(r0 - 0.07, ya0, u0), pt(r0, ya0, u0), pt(r0, ya1, u1), pt(r0 - 0.07, ya1, u1));
    if (addGlass && glassB) {
      pushQuad(G, pt(rm, yGlassBot, u0), pt(rm, yGlassBot, u1), pt(rm, ya1, u1), pt(rm, ya0, u0));
      pushQuad(G, pt(rm, yGlassBot, u0), pt(rm, ya0, u0), pt(rm, ya1, u1), pt(rm, yGlassBot, u1));
    }
  }
  addTris(batch, P, col);
  addTris(batch, T, trimCol);
  if (addGlass && glassB) addTris(glassB, G, C.glass);
  if (ySill > yBot + 0.01) {
    // Bậu cửa sổ + đá khoá đỉnh vòm (giữ trong r <= 81)
    arcPrism(batch, r0 - 0.1, Math.min(r1 + 0.06, 81), ySill - 0.08, ySill + 0.04, al - 0.003, ar + 0.003, trimCol, 3);
  }
  arcPrism(batch, r0 - 0.1, r0 + 0.06, yCrown - 0.12, yCrown + 0.22, aMid - 0.003, aMid + 0.003, trimCol, 1);
}

/** Nhịp tường cong tầng áp mái có cửa sổ tròn (oculus) */
function arcOculusBay(batch, glassB, r0, r1, yBot, yTop, a0, a1, rad, col, trimCol) {
  const aMid = (a0 + a1) / 2, rMid = (r0 + r1) / 2, yc = (yBot + yTop) / 2;
  const half = rad / rMid;
  arcPrism(batch, r0, r1, yBot, yTop, a0, aMid - half, col, 2);
  arcPrism(batch, r0, r1, yBot, yTop, aMid + half, a1, col, 2);
  const P = [], T = [], G = [], n = 6;
  for (let i = 0; i < n; i++) {
    const p0 = PI * i / n, p1 = PI * (i + 1) / n;
    const u0 = aMid - half * Math.cos(p0), u1 = aMid - half * Math.cos(p1);
    const dy0 = rad * Math.sin(p0), dy1 = rad * Math.sin(p1);
    // nửa trên vòng tròn -> yTop
    pushQuad(P, pt(r0, yTop, u0), pt(r0, yTop, u1), pt(r1, yTop, u1), pt(r1, yTop, u0));
    pushQuad(P, pt(r0, yc + dy0, u0), pt(r1, yc + dy0, u0), pt(r1, yc + dy1, u1), pt(r0, yc + dy1, u1));
    pushQuad(P, pt(r1, yc + dy0, u0), pt(r1, yTop, u0), pt(r1, yTop, u1), pt(r1, yc + dy1, u1));
    pushQuad(P, pt(r0, yc + dy0, u0), pt(r0, yc + dy1, u1), pt(r0, yTop, u1), pt(r0, yTop, u0));
    // yBot -> nửa dưới vòng tròn
    pushQuad(P, pt(r0, yBot, u0), pt(r1, yBot, u0), pt(r1, yBot, u1), pt(r0, yBot, u1));
    pushQuad(P, pt(r0, yc - dy0, u0), pt(r0, yc - dy1, u1), pt(r1, yc - dy1, u1), pt(r1, yc - dy0, u0));
    pushQuad(P, pt(r1, yBot, u0), pt(r1, yc - dy0, u0), pt(r1, yc - dy1, u1), pt(r1, yBot, u1));
    pushQuad(P, pt(r0, yBot, u0), pt(r0, yBot, u1), pt(r0, yc - dy1, u1), pt(r0, yc - dy0, u0));
    // kính tròn hai mặt + viền đá
    if (glassB) {
      pushQuad(G, pt(rMid, yc - dy0, u0), pt(rMid, yc - dy1, u1), pt(rMid, yc + dy1, u1), pt(rMid, yc + dy0, u0));
      pushQuad(G, pt(rMid, yc - dy0, u0), pt(rMid, yc + dy0, u0), pt(rMid, yc + dy1, u1), pt(rMid, yc - dy1, u1));
    }
    const R2 = rad + 0.14, v0 = aMid - (R2 / rMid) * Math.cos(p0), v1 = aMid - (R2 / rMid) * Math.cos(p1);
    pushQuad(T, pt(r0 - 0.06, yc + dy0, u0), pt(r0 - 0.06, yc + dy1, u1), pt(r0 - 0.06, yc + R2 * Math.sin(p1), v1), pt(r0 - 0.06, yc + R2 * Math.sin(p0), v0));
    pushQuad(T, pt(r0 - 0.06, yc - dy0, u0), pt(r0 - 0.06, yc - R2 * Math.sin(p0), v0), pt(r0 - 0.06, yc - R2 * Math.sin(p1), v1), pt(r0 - 0.06, yc - dy1, u1));
  }
  addTris(batch, P, col);
  addTris(batch, T, trimCol);
  if (glassB) addTris(glassB, G, C.glass);
}

/** Tạo hình học mẫu dùng lại cho InstancedMesh (tô màu đỉnh bằng Batch) */
function addColumn(b, x, y0, z, h, rBase = 0.34, corinth = false) {
  b.cyl(x, y0, z, rBase * 1.45, 0.28, C.stone, 6, rBase * 1.35);
  b.cyl(x, y0 + 0.28, z, rBase * 1.3, 0.16, C.trim, 6, rBase * 1.15);
  const sh = h - 0.88;
  b.cyl(x, y0 + 0.44, z, rBase, sh, C.wall, 6, rBase * 0.84);
  b.cyl(x, y0 + h - 0.44, z, rBase * 0.85, 0.28, corinth ? C.gold : C.trim, 6, rBase * 1.25);
  b.add(new THREE.CylinderGeometry(rBase * 1.4, rBase * 1.4, 0.16, 4), C.trim, x, y0 + h - 0.08, z, PI / 4);
}
function makeColumnGeo(h, rBase = 0.34, corinth = false) {
  const b = new Batch();
  addColumn(b, 0, 0, 0, h, rBase, corinth);
  return b.build();
}
function makeBalusterGeo() {
  const pts = [new THREE.Vector2(0.08, 0), new THREE.Vector2(0.08, 0.12), new THREE.Vector2(0.04, 0.22), new THREE.Vector2(0.075, 0.42), new THREE.Vector2(0.038, 0.68), new THREE.Vector2(0.07, 0.78)];
  const b = new Batch();
  b.add(new THREE.LatheGeometry(pts, 4), C.trim, 0, 0, 0);
  return b.build();
}
function makeUrnGeo() {
  const pts = [new THREE.Vector2(0.24, 0), new THREE.Vector2(0.24, 0.14), new THREE.Vector2(0.12, 0.26), new THREE.Vector2(0.32, 0.56), new THREE.Vector2(0.22, 0.82), new THREE.Vector2(0.28, 0.92), new THREE.Vector2(0.16, 0.92)];
  const b = new Batch();
  b.add(new THREE.LatheGeometry(pts, 5), C.stone, 0, 0, 0);
  b.add(new THREE.IcosahedronGeometry(0.26, 0), C.leaf, 0, 1.05, 0, 0, 0, 0, 1, 0.85, 1);
  b.add(new THREE.IcosahedronGeometry(0.11, 0), C.fl[0], 0.12, 1.22, 0.08);
  b.add(new THREE.IcosahedronGeometry(0.11, 0), C.fl[2], -0.1, 1.20, -0.09);
  return b.build();
}
function makeLampGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.22, 0.34, C.stone, 5);
  b.cyl(0, 0.34, 0, 0.07, 3.1, C.iron, 5, 0.055);
  b.cyl(0, 3.44, 0, 0.20, 0.08, C.iron, 5, 0.12);
  b.cyl(0, 3.52, 0, 0.15, 0.44, C.glow, 5, 0.19);
  b.cone(0, 3.96, 0, 0.27, 0.28, C.iron, 5);
  b.add(new THREE.SphereGeometry(0.06, 5, 4), C.gold, 0, 4.26, 0);
  return b.build();
}

/** Xoay + tịnh tiến thành 1 InstancedMesh gộp */
function addInst(group, geo, list, name, castShadow = true, itemR = 0) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, matV(), list.length);
  const o = new THREE.Object3D();
  list.forEach(([x, y, z, ry = 0, s = 1], i) => {
    o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.castShadow = castShadow; im.receiveShadow = true;
  im.name = name;
  if (itemR > 0) im.userData.itemR = itemR;
  group.add(im);
  return im;
}

/** Diện tích chính xác (tích phân lưới 0,25 m) phục vụ kiểm tra & báo cáo */
const YARD_OLD_M2 = 337;   // sân trường cũ trong lõi khối A (docs/gd2-truong-x5.md mục Khối A)
export function measureCampusAreas() {
  const [ax0, az0, ax1, az1] = BLOCKS[0].r, TRIM = 15, aOld = (ax1 - (ax0 + TRIM)) * ((az1 - TRIM) - az0);   // ≈ 8 114 m² phần trong khối A; TRIM = sân đón tây 15 m và dải biển nam 15 m (docs/gd2-truong-x5.md)
  let aNorth = 0, aCourt = 0, aExedra = 0;
  for (let x = -82; x <= 82; x += 0.25) for (let z = -82; z < CAMPUS_N.zEdge; z += 0.25) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    if (r <= CAMPUS_N.rMax) aNorth += 0.0625;
    if (r <= CAMPUS_N.rCourt && a >= -3 * PI / 4 && a <= -PI / 4) {
      if (Math.abs(x + z) / Math.SQRT2 >= 2.5 && Math.abs(x - z) / Math.SQRT2 >= 2.5) aCourt += 0.0625;
    }
    if (r >= CAMPUS_N.r0 && r <= CAMPUS_N.r1 && a >= CAMPUS_N.a0 && a <= CAMPUS_N.a1) aExedra += 0.0625;
  }
  return {
    campusM2: Math.round(aOld + aNorth),
    northM2: Math.round(aNorth),
    courtM2: Math.round(aCourt),
    totalYardM2: Math.round(aCourt + YARD_OLD_M2),
    exedraFloorM2: Math.round(aExedra),
  };
}

export function createSchoolCampus(ctx) {
  const { scene } = ctx;
  const group = new THREE.Group(); group.name = 'school-campus'; scene.add(group);
  const interiorGroup = new THREE.Group(); interiorGroup.name = 'school-campus-interior'; group.add(interiorGroup);
  const outdoorGroup = new THREE.Group(); outdoorGroup.name = 'school-campus-outdoor'; group.add(outdoorGroup);

  const { r0, r1, rCourt, rMax, zEdge, a0, a1, tholos, tholosR } = CAMPUS_N;
  const rMid = (r0 + r1) / 2, rLoggia = 73.0;   // rLoggia: mặt ngoài hành lang vòm / mặt tiền phòng học
  const BAYS = 13, dA = (a1 - a0) / BAYS;
  const bay0 = i => a0 + i * dA, bay1 = i => a0 + (i + 1) * dA;
  const thCs = tholos.map(deg => { const a = deg * DEG; return { a, x: rMid * Math.cos(a), z: rMid * Math.sin(a) }; });

  // ---------- 1. Mặt đi thêm & tiếng bước chân ----------
  const prevExtra = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    let h = prevExtra ? prevExtra(x, z, y) : -99;
    if (campusDist(x, z) > 0.8) return h;
    h = Math.max(h, Y);
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    // Lối thông trung tâm (|x| <= 2,75) đi thẳng qua khải hoàn môn ở cao độ Y = 1,2
    if (Math.abs(x) <= 2.75 && r >= 67 && r <= rMax) return h;
    // Bậc thềm & nền dinh thự vòng cung (2 cánh, chỉ tránh khối trụ Khải hoàn môn |x| ≤ 3,85 · r ≤ 79,3 — sau trụ vẫn là sàn phòng)
    if (!(Math.abs(x) <= 3.85 && r <= 79.3) && a >= a0 - 0.005 && a <= a1 + 0.005 && (a <= bay0(6) + 0.002 || a >= bay1(6) - 0.002)) {
      if (r >= r0 && r <= r1) h = Math.max(h, Y_FLOOR);
      else if (r >= r0 - 0.39 && r < r0) h = Math.max(h, Y + 0.15);
      else if (r >= r0 - 0.78 && r < r0 - 0.39) h = Math.max(h, Y);
    }
    // Bậc thềm & nền 2 điện tròn tholos (ngoài nối liền với cung)
    for (const tc of thCs) {
      const d = Math.hypot(x - tc.x, z - tc.z);
      if (d <= tholosR - 0.4) h = Math.max(h, Y_FLOOR);
      else if (d <= tholosR) h = Math.max(h, Y + 0.15);
    }
    // Nhịp hiên nối đầu cung ↔ tholos
    if (r >= r0 && r <= rLoggia && ((a >= thCs[0].a && a <= a0) || (a >= a1 && a <= thCs[1].a))) h = Math.max(h, Y_FLOOR);
    return h;
  };
  const prevSurf = ctx.surfaceAt;
  ctx.surfaceAt = (x, z, y) => {
    if (campusDist(x, z) <= 0.1 && (y == null || y > Y - 0.3)) {
      const r = Math.hypot(x, z), a = Math.atan2(z, x);
      if (r >= rLoggia && r <= r1 && a >= a0 && a <= a1) return 'wood';
      if (thCs.some(tc => Math.hypot(x - tc.x, z - tc.z) <= tholosR - 0.5)) return 'wood';
      if (a >= -3 * PI / 4 && a <= -PI / 4) return 'stone';
      return 'grass';
    }
    return prevSurf ? prevSurf(x, z, y) : 'grass';
  };

  // ---------- 2. Dựng kiến trúc gộp Batch + InstancedMesh ----------
  const bEx = new Batch(), bArch = new Batch(), bTho = new Batch(), bCrt = new Batch(), bGlass = new Batch();
  const colsIonic = [], balusters = [], urns = [], lamps = [];
  const doors = [], kits = {};
  const kit = (n, x, y, z, s = 1, ry = 0) => (kits[n] ||= []).push([x, y, z, s, ry]);

  // === A. DINH THỰ VÒNG CUNG (EXEDRA) ===
  const Htot = H1 + H2 + H3;
  // Nền + 2 bậc thềm mỗi cánh (chừa nhịp 6 ở giữa cho đường k=0)
  for (const [wa0, wa1] of [[a0, bay0(6)], [bay1(6), a1]]) {
    arcPrism(bEx, r0, r1, Y, Y_FLOOR, wa0, wa1, C.stone, 10);
    arcPrism(bEx, r0 - 0.39, r0, Y, Y + 0.15, wa0, wa1, C.pave, 10);
    arcPrism(bEx, r0 - 0.78, r0 - 0.39, Y, Y + 0.04, wa0, wa1, C.curb, 10);
    // Sàn gỗ phòng học + sàn tầng 2, tầng 3, mái bằng
    arcPrism(bEx, rLoggia, r1 - 0.1, Y_FLOOR, Y_FLOOR + 0.04, wa0, wa1, C.wood, 10);
    arcPrism(bEx, r0, r1, Y_FLOOR + H1 - 0.22, Y_FLOOR + H1, wa0, wa1, C.trim, 12);
    arcPrism(bEx, r0, r1, Y_FLOOR + H1 + H2 - 0.20, Y_FLOOR + H1 + H2, wa0, wa1, C.trim, 12);
    arcPrism(bEx, r0 - 0.35, r1, Y_FLOOR + Htot - 0.24, Y_FLOOR + Htot, wa0, wa1, C.roof, 12);
    // Phào chỉ + lan can ban công tầng 2 (r 66,8..68,0)
    arcPrism(bEx, r0 - 1.2, r0, Y_FLOOR + H1 - 0.24, Y_FLOOR + H1, wa0, wa1, C.stone, 12);
    arcPrism(bEx, r0 - 1.24, r0 - 0.96, Y_FLOOR + H1 + MOD.rail - 0.1, Y_FLOOR + H1 + MOD.rail, wa0, wa1, C.trim, 12);
    // Phào mái + tay vịn lan can mái
    arcPrism(bEx, r0 - 0.5, r0 + 0.1, Y_FLOOR + Htot - 0.08, Y_FLOOR + Htot + 0.06, wa0, wa1, C.trim, 12);
    arcPrism(bEx, r0 - 0.46, r0 - 0.18, Y_FLOOR + Htot + MOD.rail - 0.08, Y_FLOOR + Htot + MOD.rail + 0.02, wa0, wa1, C.trim, 12);
    arcPrism(bEx, r1 - 0.45, r1, Y_FLOOR + Htot, Y_FLOOR + Htot + 0.45, wa0, wa1, C.trim, 12);
  }

  // Tường vách ngăn 6 phòng học + 2 đầu hồi (chia đốt theo r & 3 tầng cao để collide.js kín ở mọi ô)
  for (const bi of [0, 2, 4, 6, 7, 9, 11, 13]) {
    const ba = bay0(bi), end = bi === 0 || bi === 6 || bi === 7 || bi === 13;
    const ra = end && bi !== 0 && bi !== 13 ? r0 : rLoggia;   // đầu hồi 0/13: tầng trệt thông hành lang vòm → hiên nối tholos
    const nR = Math.ceil((r1 - ra) / 0.65);
    for (let j = 0; j < nR; j++) {
      const rr0 = ra + (r1 - ra) * j / nR, rr1 = ra + (r1 - ra) * (j + 1) / nR;
      for (const [ya, yb] of [[Y_FLOOR, Y_FLOOR + 1.8], [Y_FLOOR + 1.8, Y_FLOOR + 3.6], [Y_FLOOR + 3.6, Y_FLOOR + H1]]) {
        arcPrism(bEx, rr0, rr1, ya, yb, ba - 0.0032, ba + 0.0032, C.wall, 1);
      }
    }
    if (end) arcPrism(bEx, ra, r1, Y_FLOOR + H1, Y_FLOOR + Htot, ba - 0.0025, ba + 0.0025, C.wall, 1);
    if (end && (bi === 0 || bi === 13)) {
      // Cửa sổ đầu hồi hướng tholos ở tầng 2-3; tầng trệt để thông cho hiên nối
      arcPrism(bEx, r0, rLoggia, Y_FLOOR + H1, Y_FLOOR + Htot, ba - 0.003, ba + 0.003, C.wall, 1);
    }
  }

  // 13 nhịp (bays 0..5 tây, 6 khải hoàn môn, 7..12 đông)
  for (let i = 0; i < BAYS; i++) {
    const ba = bay0(i), bb = bay1(i), aMid = (ba + bb) / 2;
    if (i === 6) continue;
    // Tầng trệt: hành lang vòm mở mặt trước (r 68..68,55), cột Ionic mỗi trụ
    arcArchBay(bEx, null, r0, r0 + 0.55, Y_FLOOR, Y_FLOOR + H1 - 0.22, ba, bb, 0.62, Y_FLOOR, Y_FLOOR + 3.47, Y_FLOOR + 5.02, C.wall, C.trim, false);
    // Tầng trệt: tường phòng học (r 73..73,45): nhịp lẻ gần trục có cửa mở được, nhịp chẵn có cửa sổ vòm
    const isDoorBay = (i < 6 && i % 2 === 1) || (i > 6 && i % 2 === 1);
    if (isDoorBay) {
      const doorOpenFrac = (PHI + 0.58) / (rLoggia * dA);
      arcArchBay(bEx, bGlass, rLoggia, rLoggia + 0.45, Y_FLOOR, Y_FLOOR + H1 - 0.22, ba, bb, doorOpenFrac, Y_FLOOR, Y_FLOOR + PHI * PHI, Y_FLOOR + 3.65, C.wall, C.trim, true, Y_FLOOR + PHI * PHI);
      const halfO = dA * doorOpenFrac / 2;
      for (const sd of [-1, 1]) arcPrism(bEx, rLoggia - 0.04, rLoggia + 0.49, Y_FLOOR, Y_FLOOR + PHI * PHI + 0.04, aMid + sd * (halfO - 0.001), aMid + sd * halfO, C.trim, 1);
      const rD = rLoggia + 0.22, dx = rD * Math.cos(aMid), dz = rD * Math.sin(aMid);
      const ry = -PI / 2 - aMid;
      doors.push(ctx.doors.add({ x: dx, y: Y_FLOOR, z: dz, ry, w: PHI + 0.36, h: PHI * PHI, double: true, parent: group, name: 'school-campus-door' }));
    } else {
      arcArchBay(bEx, bGlass, rLoggia, rLoggia + 0.45, Y_FLOOR, Y_FLOOR + H1 - 0.22, ba, bb, 0.46, Y_FLOOR + 0.9, Y_FLOOR + 2.6, Y_FLOOR + 3.6, C.wall, C.trim, true);
    }
    // Tầng 2 (r 68..68,5) & Tầng 3 áp mái (r 68,2..68,65) mặt sân + mặt sau (r 80,55..81)
    arcArchBay(bEx, bGlass, r0, r0 + 0.48, Y_FLOOR + H1, Y_FLOOR + H1 + H2 - 0.2, ba, bb, 0.42, Y_FLOOR + H1 + 0.5, Y_FLOOR + H1 + 2.4, Y_FLOOR + H1 + 3.45, C.wall, C.trim, true);
    arcOculusBay(bEx, bGlass, r0 + 0.15, r0 + 0.6, Y_FLOOR + H1 + H2, Y_FLOOR + Htot - 0.24, ba, bb, 0.72, C.wall, C.trim);
    // Mặt sau nhìn ra đường vòng: 3 tầng cửa sổ vòm/tròn (không cửa ra đường)
    arcArchBay(bEx, bGlass, r1 - 0.45, r1, Y_FLOOR, Y_FLOOR + H1 - 0.22, ba, bb, 0.38, Y_FLOOR + 1.0, Y_FLOOR + 2.7, Y_FLOOR + 3.6, C.dark, C.trim, true);
    arcArchBay(bEx, bGlass, r1 - 0.45, r1, Y_FLOOR + H1, Y_FLOOR + H1 + H2 - 0.2, ba, bb, 0.38, Y_FLOOR + H1 + 0.9, Y_FLOOR + H1 + 2.4, Y_FLOOR + H1 + 3.3, C.dark, C.trim, true);
    arcOculusBay(bEx, bGlass, r1 - 0.45, r1, Y_FLOOR + H1 + H2, Y_FLOOR + Htot - 0.24, ba, bb, 0.65, C.dark, C.trim);

    // Con tiện lan can (tầng 2 + mái) & bình hoa mái
    for (let k = 1; k <= 4; k++) {
      const ak = ba + (bb - ba) * k / 5;
      balusters.push([(r0 - 1.1) * Math.cos(ak), Y_FLOOR + H1, (r0 - 1.1) * Math.sin(ak), 0, 1]);
      balusters.push([(r0 - 0.32) * Math.cos(ak), Y_FLOOR + Htot, (r0 - 0.32) * Math.sin(ak), 0, 1]);
    }
    urns.push([(r0 - 0.32) * Math.cos(ba), Y_FLOOR + Htot + MOD.rail, (r0 - 0.32) * Math.sin(ba), 0, 1]);
    colsIonic.push([(r0 - 0.35) * Math.cos(ba), Y_FLOOR, (r0 - 0.35) * Math.sin(ba), 0, 1]);
    if (i === 5 || i === 12) {
      colsIonic.push([(r0 - 0.35) * Math.cos(bb), Y_FLOOR, (r0 - 0.35) * Math.sin(bb), 0, 1]);
      urns.push([(r0 - 0.32) * Math.cos(bb), Y_FLOOR + Htot + MOD.rail, (r0 - 0.32) * Math.sin(bb), 0, 1]);
    }

    // Đồ trong 6 phòng học (chừa trống nhịp cửa ≥ 2,4 m)
    const roomIdx = i < 6 ? Math.floor(i / 2) : Math.floor((i - 7) / 2) + 3;
    const isWindowBay = !isDoorBay;
    if (isWindowBay) {
      for (const rr of [76.2, 78.4]) {
        const kx = rr * Math.cos(aMid), kz = rr * Math.sin(aMid), dry = -PI / 2 - aMid + (i < 6 ? PI / 2 : -PI / 2);
        kit('school_desk', kx, Y_FLOOR + 0.04, kz, 0.95, dry);
        const cx = (rr + 0.72) * Math.cos(aMid), cz = (rr + 0.72) * Math.sin(aMid);
        kit('school_chair', cx, Y_FLOOR + 0.04, cz, 0.95, dry);
      }
      const wallA = i < 6 ? bay0(roomIdx * 2) + 0.009 : bay1(8 + (roomIdx - 3) * 2) - 0.009;
      kit('school_chalkboard', 77.2 * Math.cos(wallA), Y_FLOOR + 1.0, 77.2 * Math.sin(wallA), 0.95, -PI / 2 - wallA + (i < 6 ? PI / 2 : -PI / 2));
    }
  }

  // === B. KHẢI HOÀN MÔN + MÁI VÒM TRUNG TÂM (k=0, x=0, ±3,85 m để không chắn cửa bay 5 & 7, r ≤ 80,5) ===
  {
    const cx = 0, cz = -73.2, wArch = 5.0, hArch = 5.0 * PHI, rArch = wArch / 2, ySpring = hArch - rArch;
    const archDepth = 12.0, halfW = 3.85;   // z từ -79,2 tới -67,2; halfW = 3,85 < 5,06 (mép cửa bay 5/7)
    // Trụ cổng dưới vòm chia 3 tầng & 24 đốt (0,5 m) để collide.js kín ở mọi ô (0 xuyên kể cả lúc nhảy)
    for (const s of [-1, 1]) {
      const xA = s < 0 ? -halfW : rArch, xB = s < 0 ? -rArch : halfW;
      for (const [ya, yb] of [[0, 1.8], [1.8, 3.6], [3.6, ySpring]]) {
        const pSh = new THREE.Shape();
        pSh.moveTo(xA, ya); pSh.lineTo(xB, ya); pSh.lineTo(xB, yb); pSh.lineTo(xA, yb); pSh.closePath();
        const sd = archDepth / 24, pGeo = new THREE.ExtrudeGeometry(pSh, { depth: sd, bevelEnabled: false }).translate(0, 0, -sd / 2);
        for (let k = 0; k < 24; k++) bArch.add(pGeo, C.wall, cx, Y, cz - archDepth / 2 + (k + 0.5) * sd);
      }
    }
    const sh = new THREE.Shape();
    sh.moveTo(-halfW, ySpring); sh.lineTo(-rArch, ySpring);
    sh.absarc(0, ySpring, rArch, PI, 0, true);
    sh.lineTo(halfW, ySpring); sh.lineTo(halfW, Htot + 0.4); sh.lineTo(-halfW, Htot + 0.4); sh.closePath();
    const sliceD = archDepth / 6, topGeo = new THREE.ExtrudeGeometry(sh, { depth: sliceD, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -sliceD / 2);
    for (let k = 0; k < 6; k++) bArch.add(topGeo, C.wall, cx, Y, cz - archDepth / 2 + (k + 0.5) * sliceD);
    // Chân đá hai trụ cổng (5 đốt đỡ luôn cả cột Corinth trước/sau, giữ r ≤ 80,9) + 4 cột Corinth mỗi mặt
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        bArch.add(new THREE.CylinderGeometry(1.15, 1.15, 0.55, 8).scale(0.6, 1, 1.4), C.stone, s * 3.25, Y + 0.275, cz - 6.0 + k * 3.0);
      }
      for (const u of [s * 2.9, s * 3.65]) {
        addColumn(bArch, u, Y + 0.55, cz + archDepth / 2 + 0.42, Htot - 1.2, 0.34, true);
        addColumn(bArch, u, Y + 0.55, cz - archDepth / 2 - 0.42, Htot - 1.2, 0.34, true);
      }
    }
    for (const sz of [1, -1]) {
      const fz = cz + sz * (archDepth / 2 + 0.05);
      bArch.add(new THREE.TorusGeometry(rArch + 0.16, 0.16, 5, 14, PI), C.trim, cx, Y + ySpring, fz);
      bArch.add(new THREE.CylinderGeometry(0.42, 0.34, 0.65, 6), C.gold, cx, Y + hArch + 0.2, fz);
      // Trán tường tam giác (pediment) theo dốc mái roofRise
      const pw = 8.4, ph = roofRise(pw), pd = 0.7;
      const tri = new THREE.Shape(); tri.moveTo(-pw / 2, 0); tri.lineTo(pw / 2, 0); tri.lineTo(0, ph); tri.closePath();
      bArch.add(new THREE.ExtrudeGeometry(tri, { depth: pd, bevelEnabled: false }).translate(0, 0, -pd / 2), C.trim, cx, Y + Htot + 0.4, fz);
      bArch.add(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12).rotateX(PI / 2), C.gold, cx, Y + Htot + 0.4 + ph * 0.42, fz + sz * (pd / 2 + 0.06));
    }
    // Trống tròn + Mái vòm (dome r = φ^3,5 ≈ 5,39 m: lùi sau trán tường — φ⁴ = 6,85 m vượt mặt cổng ±6,05 m, nuốt trán tường + huy hiệu) + đèn lồng đỉnh
    const R_DOME = PHI ** 3.5, yDrum = Y + Htot + 0.6, hDrum = 3.2;
    bArch.cyl(cx, yDrum, cz, R_DOME * 1.03, 0.35, C.trim, 18);
    bArch.cyl(cx, yDrum + 0.35, cz, R_DOME, hDrum, C.wall, 18);
    bArch.cyl(cx, yDrum + hDrum + 0.35, cz, R_DOME * 1.05, 0.38, C.trim, 18);
    const yDome = yDrum + hDrum + 0.73, hDome = R_DOME / PHI * 1.15;
    const domePts = [];
    for (let i = 0; i <= 7; i++) { const t = i / 7 * PI / 2; domePts.push(new THREE.Vector2(Math.max(1.2, R_DOME * Math.cos(t)), hDome * Math.sin(t))); }
    bArch.add(new THREE.LatheGeometry(domePts, 14), C.roof, cx, yDome, cz);
    for (let k = 0; k < 4; k++) bArch.add(new THREE.TorusGeometry(R_DOME, 0.14, 4, 14, PI).scale(1, hDome / R_DOME, 1), C.roofD, cx, yDome, cz, k * PI / 4);
    // Đèn lồng đỉnh + chóp vàng
    const yLan = yDome + hDome;
    bArch.cyl(cx, yLan, cz, 1.35, 0.25, C.trim, 12);
    bArch.cyl(cx, yLan + 0.25, cz, 1.0, 1.6, C.wall, 12);
    bArch.cone(cx, yLan + 1.85, cz, 1.3, 1.1, C.roof, 12);
    bArch.add(new THREE.SphereGeometry(0.32, 10, 8), C.gold, cx, yLan + 3.1, cz);
    bArch.cyl(cx, yLan + 3.3, cz, 0.05, 0.9, C.gold, 6, 0.01);
  }

  // === C. 2 ĐIỆN TRÒN ĐẦU CUNG (THOLOS: Tây = Thể chất mở, Đông = Thư viện mở) ===
  thCs.forEach((tc, idx) => {
    const isGym = idx === 0, rCol = 5.65, rRoof = 6.35;
    bTho.cyl(tc.x, Y, tc.z, tholosR, 0.15, C.pave, 20);
    bTho.cyl(tc.x, Y + 0.15, tc.z, tholosR - 0.4, 0.15, C.stone, 20);
    bTho.cyl(tc.x, Y_FLOOR, tc.z, rCol - 0.15, 0.04, C.wood, 18);
    // 13 cột tròn (không tường)
    for (let k = 0; k < 13; k++) {
      const ca = k * PI * 2 / 13;
      colsIonic.push([tc.x + Math.cos(ca) * rCol, Y_FLOOR, tc.z + Math.sin(ca) * rCol, 0, 1]);
    }
    // Vòng dầm + mái vòm thấp + chóp vàng
    const yEnt = Y_FLOOR + H1;
    bTho.add(new THREE.RingGeometry(rCol - 0.65, rRoof, 20).rotateX(PI / 2), C.plaster, tc.x, yEnt, tc.z);
    bTho.cyl(tc.x, yEnt, tc.z, rRoof, 0.42, C.trim, 20);
    bTho.cyl(tc.x, yEnt + 0.42, tc.z, rRoof + 0.15, 0.18, C.trim, 20);
    const thPts = []; const thH = rRoof / (PHI * PHI);
    for (let i = 0; i <= 6; i++) { const t = i / 6 * PI / 2; thPts.push(new THREE.Vector2(Math.max(0.45, rRoof * Math.cos(t)), thH * Math.sin(t))); }
    bTho.add(new THREE.LatheGeometry(thPts, 18), C.roof, tc.x, yEnt + 0.6, tc.z);
    bTho.add(new THREE.SphereGeometry(0.24, 8, 6), C.gold, tc.x, yEnt + 0.6 + thH + 0.2, tc.z);
    // 1 nhịp hiên cột nối đầu cung ↔ tholos
    const endA = isGym ? a0 : a1, midConn = (endA + tc.a) / 2;
    arcPrism(bTho, r0, rLoggia, Y, Y_FLOOR, Math.min(endA, tc.a), Math.max(endA, tc.a), C.stone, 4);
    arcPrism(bTho, r0 - 0.3, rLoggia + 0.3, yEnt, yEnt + 0.48, Math.min(endA, tc.a), Math.max(endA, tc.a), C.trim, 4);
    arcPrism(bTho, r0 - 0.4, rLoggia + 0.4, yEnt + 0.48, yEnt + 0.65, Math.min(endA, tc.a), Math.max(endA, tc.a), C.roof, 4);
    colsIonic.push([(r0 - 0.2) * Math.cos(midConn), Y_FLOOR, (r0 - 0.2) * Math.sin(midConn), 0, 1]);

    // Nội thất mở bên trong (ẩn > 55 m)
    if (isGym) {
      kit('sport_pingpong', tc.x - 1.4, Y_FLOOR + 0.04, tc.z, 0.72, 0.4);
      kit('sport_hoop', tc.x + 2.8, Y_FLOOR + 0.04, tc.z - 1.2, 0.85, -PI / 2);
      kit('sport_bench', tc.x + 0.6, Y_FLOOR + 0.04, tc.z + 3.1, 0.72, PI);
      kit('sport_ball_basket', tc.x + 1.8, Y_FLOOR + 0.04, tc.z - 0.6, 1.0, 0);
      kit('sport_ball_soccer', tc.x - 0.5, Y_FLOOR + 0.04, tc.z + 1.5, 1.0, 0);
    } else {
      for (const bk of [1, 4, 7, 10]) {
        const ka = bk * PI * 2 / 13;
        kit('furn_bookshelf_full', tc.x + Math.cos(ka) * 4.2, Y_FLOOR + 0.04, tc.z + Math.sin(ka) * 4.2, 1.9, -ka - PI / 2);
      }
      const tx = tc.x + Math.cos(tc.a) * 1.8, tz = tc.z + Math.sin(tc.a) * 1.8;
      kit('furn_table_round', tx, Y_FLOOR + 0.04, tz, 0.75, 0);
      for (let k = 0; k < 3; k++) {
        const ka = tc.a + (k - 1) * 1.15;
        kit('furn_armchair', tx + Math.cos(ka) * 1.45, Y_FLOOR + 0.04, tz + Math.sin(ka) * 1.45, 0.85, -ka - PI / 2);
      }
    }
  });

  // === D. SÂN DANH DỰ + ĐÀI PHUN NƯỚC + CỘT CỜ + 4 VƯỜN PARTERRE + 2 BOSQUET ===
  // 1) Lát nền Sân danh dự (z <= -39, r <= 68, giữa -135°..-45°, chừa lề 2 đường chéo 2,5 m)
  {
    const P = [], seg = 24;
    const minAng = -3 * PI / 4, maxAng = -PI / 4;
    const clipA = (r, u) => Math.min(maxAng - 2.6 / r, Math.max(minAng + 2.6 / r, u));
    for (let i = 0; i < seg; i++) {
      const u0 = minAng + (maxAng - minAng) * i / seg, u1 = minAng + (maxAng - minAng) * (i + 1) / seg;
      const aA = clipA(rCourt, u0), aB = clipA(rCourt, u1);
      if (aB <= aA + 1e-4) continue;
      const r0A = Math.abs(zEdge / Math.sin(aA)), r0B = Math.abs(zEdge / Math.sin(aB));
      if (r0A >= rCourt || r0B >= rCourt) continue;
      pushQuad(P, pt(r0A, Y + 0.06, aA), pt(r0B, Y + 0.06, aB), pt(rCourt, Y + 0.06, aB), pt(rCourt, Y + 0.06, aA));
    }
    addTris(bCrt, P, C.pave);
    // Trục lễ tân giữa (k=0, x = -2,5..2,5) + quảng trường tròn quanh đài phun nước (z = -56,9)
    bCrt.add(new THREE.RingGeometry(0.1, 6.4, 24).rotateX(-PI / 2), C.trim, 0, Y + 0.082, -56.9);
    const axisLen = 41.5, axSh = new THREE.Shape();
    axSh.moveTo(-2.5, 0); axSh.lineTo(2.5, 0); axSh.lineTo(2.5, axisLen); axSh.lineTo(-2.5, axisLen); axSh.closePath();
    bCrt.add(new THREE.ExtrudeGeometry(axSh, { depth: 0.08, bevelEnabled: false }).rotateX(-PI / 2), C.trim, 0, Y, -39);
    // Vạch xếp hàng chào cờ (trái/phải trục giữa: |x| = 8..16,4 · z = -53..-41)
    for (const sx of [-1, 1]) for (let row = 0; row < 5; row++) {
      const lx = sx * (8 + row * 2.1);
      const lSh = new THREE.Shape(); lSh.moveTo(-0.07, 0); lSh.lineTo(0.07, 0); lSh.lineTo(0.07, 12); lSh.lineTo(-0.07, 12); lSh.closePath();
      bCrt.add(new THREE.ExtrudeGeometry(lSh, { depth: 0.02, bevelEnabled: false }).rotateX(-PI / 2), C.curb, lx, Y + 0.06, -41);
    }
  }

  // 2) Đài phun nước tròn tại z = −39 − 0,618·(68 − 39) = −56,9
  const Z_FT = -56.9, R_FT = 2.6;
  {
    bCrt.cyl(0, Y + 0.08, Z_FT, R_FT + 0.25, 0.42, C.stone, 16);
    bCrt.cyl(0, Y + 0.50, Z_FT, R_FT + 0.35, 0.10, C.trim, 16);
    bCrt.cyl(0, Y + 0.50, Z_FT, R_FT, 0.04, C.glass, 16);
    bCrt.cyl(0, Y + 0.50, Z_FT, 0.48, 1.25, C.trim, 10, 0.34);
    bCrt.cyl(0, Y + 1.65, Z_FT, 1.15, 0.24, C.trim, 12, 0.45);
    bCrt.cyl(0, Y + 1.88, Z_FT, 1.05, 0.04, C.glass, 12);
    bCrt.cyl(0, Y + 1.88, Z_FT, 0.24, 0.72, C.trim, 8, 0.16);
    bCrt.add(new THREE.SphereGeometry(0.22, 8, 6), C.gold, 0, Y + 2.74, Z_FT);
    for (let k = 0; k < 8; k++) {
      const a = k * PI / 4;
      for (let j = 1; j <= 4; j++) {
        const t = j / 5, rr = 0.7 + t * (R_FT - 1.1);
        bCrt.add(new THREE.IcosahedronGeometry(0.08, 0), C.water, Math.cos(a) * rr, Y + 1.85 + Math.sin(t * PI) * 0.55 - t * 1.15, Z_FT + Math.sin(a) * rr);
      }
    }
  }

  // 3) Cột cờ trước vòm trung tâm (x = 0, z = −64)
  let flagMesh = null;
  {
    const zF = -64;
    bCrt.cyl(0, Y + 0.08, zF, 1.25, 0.20, C.curb, 8);
    bCrt.cyl(0, Y + 0.28, zF, 0.90, 0.20, C.stone, 8);
    bCrt.cyl(0, Y + 0.48, zF, 0.55, 0.20, C.trim, 8);
    bCrt.cyl(0, Y + 0.68, zF, 0.06, 8.2, C.trim, 8, 0.045);
    bCrt.add(new THREE.SphereGeometry(0.14, 8, 6), C.gold, 0, Y + 8.95, zF);
    // Lá cờ đỏ sao vàng vẫy trong update()
    const fc = document.createElement('canvas'); fc.width = 96; fc.height = 64;
    const fk = fc.getContext('2d'); fk.fillStyle = C.flagR; fk.fillRect(0, 0, 96, 64); fk.fillStyle = C.flagY;
    fk.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 9 : 22, a = -PI / 2 + i * PI / 5; fk.lineTo(48 + Math.cos(a) * rr, 34 + Math.sin(a) * rr); } fk.fill();
    const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.PlaneGeometry(1.9, 1.25, 8, 2).translate(0.95, 0, 0);
    flagMesh = new THREE.Mesh(fg, new THREE.MeshToonMaterial({ map: ftex, side: THREE.DoubleSide }));
    flagMesh.position.set(0.05, Y + 8.15, zF); flagMesh.name = 'school-campus-flag'; flagMesh.userData.noCollide = true;
    group.add(flagMesh);
  }

  // 4) 4 vườn hoa kiểu Pháp (parterre xoắn ốc vàng, đối xứng 2 bên cánh ngoài sân)
  for (const [px, pz, sgn] of [[-22, -47, 1], [22, -47, -1], [-26, -57, 1], [26, -57, -1]]) {
    bCrt.add(new THREE.RingGeometry(3.5, 3.85, 16).rotateX(-PI / 2), C.curb, px, Y + 0.075, pz);
    bCrt.add(new THREE.CircleGeometry(3.5, 16).rotateX(-PI / 2), C.grass, px, Y + 0.07, pz);
    // Vòng hoa + xoắn ốc vàng (thấp ≤ 0,25 m để không cản tầm nhìn và đi qua nhẹ nhàng)
    for (let k = 0; k < 13; k++) {
      const a = sgn * k * 0.55, rr = 0.45 + k * 0.22;
      bCrt.cyl(px + Math.cos(a) * rr, Y + 0.07, pz + Math.sin(a) * rr, 0.24, 0.22, k % 2 ? C.leaf : C.leafD, 5);
      bCrt.add(new THREE.IcosahedronGeometry(0.14, 0), C.fl[k % 4], px + Math.cos(a + 0.25) * rr, Y + 0.24, pz + Math.sin(a + 0.25) * rr);
    }
    urns.push([px, Y + 0.07, pz, 0, 0.72]);
  }

  // 5) Đèn cổ điển & bụi cây dọc 2 đại lộ chéo (k=1, k=7) mỗi 5 m (Fibonacci), giữ r ≤ 80
  for (const deg of [-135, -45]) {
    const a = deg * DEG, cx = Math.cos(a), cz = Math.sin(a), nx = -cz, nz = cx;
    for (let t = 56; t <= 80; t += 5) {
      for (const sd of [-1, 1]) {
        const px = cx * t + nx * sd * 3.8, pz = cz * t + nz * sd * 3.8;
        if (Math.hypot(px, pz) > 80.5 || pz > -40.5) continue;
        lamps.push([px, Y, pz, 0, 1]);
        if (t % 10 === 1) kit('qn_bush_a', px + nx * sd * 1.1, Y, pz + nz * sd * 1.1, 0.85, a);
      }
    }
  }
  // Đèn quanh Sân danh dự trước vòm
  for (const sx of [-1, 1]) for (const pz of [-46, -54, -62]) lamps.push([sx * 5.2, Y + 0.06, pz, 0, 1]);

  // 6) 2 vườn rừng nhỏ (bosquet) ngoài 2 đại lộ chéo (z <= -39, r <= 81)
  for (const [degC, idx] of [[-140.5, 0], [-39.5, 1]]) {
    const ca = degC * DEG, bx = 73.5 * Math.cos(ca), bz = 73.5 * Math.sin(ca);
    bCrt.add(new THREE.CircleGeometry(4.2, 16).rotateX(-PI / 2), C.path, bx, Y + 0.03, bz);
    bCrt.cyl(bx, Y, bz, 0.9, 0.75, C.stone, 8);
    kit('prop_statue', bx, Y + 0.75, bz, 1.75, -PI / 2 - ca + PI);
    for (let k = 0; k < 3; k++) {
      const ba = ca + (k - 1) * 0.72, rx = bx + Math.cos(ba) * 3.1, rz = bz + Math.sin(ba) * 3.1;
      if (Math.hypot(rx, rz) <= 79 && rz <= -41.5) kit('prop_bench', rx, Y + 0.03, rz, 1.25, -ba - PI / 2);
    }
    for (let k = 0; k < 5; k++) {
      const ta = (degC + (idx ? 1 : -1) * 2.5) * DEG + (k - 2) * 0.055, tr = 65 + (k % 2) * 11;
      const tx = tr * Math.cos(ta), tz = tr * Math.sin(ta);
      const diag = Math.min(Math.abs(tx + tz), Math.abs(tx - tz)) / Math.SQRT2;   // cách tim 2 đại lộ chéo k=1/k=7
      if (Math.hypot(tx, tz) <= 78 && tz <= -42.5 && diag >= 2.5 + PHI) {   // nửa mặt đường 2,5 m + lề φ
        kit(k % 2 ? 'qn_tree_a' : 'qn_tree_c', tx, Y, tz, 1.6 + (k % 3) * 0.2, k * 1.1);
        kit('qn_flowers', tx + 0.9, Y, tz - 0.8, 0.95, k);
      }
    }
  }

  // ---------- 3. Xuất lưới + Instancing + Nướng sáng ----------
  const addMesh = (batch, name, shadow = true, m = matV()) => {
    const g = batch.build(); if (!g.attributes.position || !g.attributes.position.count) return null;
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name; mesh.castShadow = shadow; mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  };
  addMesh(bEx, 'school-campus-exedra', true);
  addMesh(bArch, 'school-campus-arch', true);
  addMesh(bTho, 'school-campus-tholos', true);
  addMesh(bCrt, 'school-campus-court', false);
  const gm = addMesh(bGlass, 'school-campus-glass', false, glassMatV()); if (gm) gm.userData.noCollide = true;

  addInst(group, makeColumnGeo(H1, 0.34, false), colsIonic, 'school-campus-cols-ionic', true, 2.8);
  addInst(group, makeBalusterGeo(), balusters, 'school-campus-balusters', false, 0.45);
  addInst(group, makeUrnGeo(), urns, 'school-campus-urns', false, 0.7);
  addInst(group, makeLampGeo(), lamps, 'school-campus-lamps', false, 2.2);

  // Nạp kit props & baked AO sau khi vào chơi (hoặc khi lại gần < 89 m) để giảm request/transfer lúc khởi động
  const IN_SET = new Set(['school_desk', 'school_chair', 'school_chalkboard', 'sport_pingpong', 'sport_hoop', 'sport_bench', 'sport_ball_basket', 'sport_ball_soccer', 'furn_bookshelf_full', 'furn_table_round', 'furn_armchair']);
  let outLoaded = false, inLoaded = false, bakedLoaded = false;
  function loadOutdoor() {
    if (outLoaded) return; outLoaded = true;
    for (const [name, list] of Object.entries(kits)) if (!IN_SET.has(name)) {
      scatterModel(outdoorGroup, 'kit/' + name, list, 0).then(ms => ms.forEach(m => {
        m.name = 'school-campus-kit-' + name;
        if (/flower|bush/.test(name)) m.castShadow = false;
      }));
    }
    if (!bakedLoaded) { bakedLoaded = true; applyBaked('school-campus', group); }
  }
  function loadInterior() {
    if (inLoaded) return; inLoaded = true;
    for (const [name, list] of Object.entries(kits)) if (IN_SET.has(name)) {
      scatterModel(interiorGroup, 'kit/' + name, list, 0).then(ms => ms.forEach(m => {
        m.name = 'school-campus-kit-' + name;
      }));
    }
  }
  function loadDeferred() { loadOutdoor(); loadInterior(); }

  // ---------- 4. Bản đồ M + Biển chỉ đường ----------
  (ctx.mapPlaces = ctx.mapPlaces || []).push(
    { n: 'Học viện vòng cung', x: 0, z: -74.5, ic: '🏛️' },
    { n: 'Sân danh dự', x: 0, z: -53, ic: '⛲' },
    { n: 'Nhà thể chất mở', x: thCs[0].x, z: thCs[0].z, ic: '🏀' },
    { n: 'Thư viện mở', x: thCs[1].x, z: thCs[1].z, ic: '📖' },
  );
  let wmDone = false;
  function bindWaymarks() {
    if (wmDone || !ctx.waymarks) return;
    wmDone = true;
    const wm = ctx.waymarks;
    wm.place('campus-exedra', 'Học viện vòng cung', '🏛️', 0, -74.5);
    wm.place('campus-court', 'Sân danh dự', '⛲', 0, -53);
    wm.place('campus-gym', 'Nhà thể chất mở', '🏀', thCs[0].x, thCs[0].z);
    wm.place('campus-lib', 'Thư viện mở', '📖', thCs[1].x, thCs[1].z);
    wm.sign(-33.5, -42, ['campus-court', 'campus-gym', 'campus-exedra', 'I']);
    wm.sign(33.5, -42, ['campus-court', 'campus-lib', 'campus-exedra', 'C']);
    wm.sign(-4.2, -65, ['campus-exedra', 'campus-gym', 'campus-lib', 'B']);
  }

  // ---------- 5. Cập nhật mỗi khung (không cấp phát) ----------
  const fPos = flagMesh ? flagMesh.geometry.attributes.position : null;
  let lastT = 0;
  function update(dt, t = 0) {
    if (!wmDone && ctx.waymarks) bindWaymarks();
    const p = ctx.player && ctx.player.pos;
    if (p) {
      const dist = Math.hypot(p.x, p.z + 65);
      if (ctx.warmed && dist < 89) loadDeferred();
      interiorGroup.visible = dist < 55;
      outdoorGroup.visible = dist < 340;   // kiến trúc luôn hiện (bóng dáng xa), chỉ ẩn đồ ngoài trời
    }
    if (fPos && outdoorGroup.visible && t - lastT > 0.04) {   // cờ chỉ lắc khi khu đang hiện
      lastT = t;
      for (let i = 0; i < fPos.count; i++) {
        const x = fPos.getX(i);
        fPos.setZ(i, Math.sin(t * 5.2 - x * 2.4) * (x / 1.9) * 0.14);
      }
      fPos.needsUpdate = true;
    }
  }

  let metrics = null;   // tính lười (≈ 113 000 vòng lặp) — chỉ khi kiểm thử/báo cáo đọc tới
  return { group, interiorGroup, outdoorGroup, doors, bindWaymarks, loadDeferred, update, get metrics() { return metrics || (metrics = measureCampusAreas()); } };
}
