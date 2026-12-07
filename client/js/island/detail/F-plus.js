// detail/F-plus.js — Lớp nâng cấp mật độ khu F (Công viên Safari):
//  1) Phủ nền thảo nguyên vàng khô/nâu đất (F-plus-grass, polygonOffset, tên có 'grass') + đường đất jeep có vệt bánh xe.
//  2) Cây keo tán dẹt 3 tầng (xanh ô-liu / cỏ khô, không kẹo mút), đá tảng xám ấm (bỏ đá tím), cành gỗ khô, hoa súng + lau sậy hồ voi.
//  3) Bụi, cụm cỏ xavan vàng-ô-liu tự nhiên & dương xỉ InstancedMesh gộp (userData.itemR = 4.24 m), giữ <= 8 draw calls ở mức 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../standard.js';
import { C, PHI, mulberry32, fernGeo, palmTree } from './kit-n2.js';

const P2 = PHI * PHI;
const cachedGeo = new Map();
const getGeo = (k, fn) => { if (!cachedGeo.has(k)) cachedGeo.set(k, fn()); return cachedGeo.get(k); };

// Đá tảng xám ấm vát góc (thay hoàn toàn tông tím rockSea)
export function warmRock(b, x, y, z, s, col = PAL.stoneWarm.hex, ry = 0) {
  b.push(new THREE.DodecahedronGeometry(1, 0), col, x, y + 0.42 * s, z, ry, 0.14, 0, s * 1.18, s * 0.76, s * 0.96);
}

// Rào gỗ safari chắc chắn + collider đồng bộ tránh xuyên ở tốc độ cao
export function savannaFence(b, x, y, z, ry, len = 2.55, ctx = null) {
  b.group(x, y, z, ry, () => {
    for (const s of [-1, 1]) b.box(0.14, 1.0, 0.14, s * len / 2, 0, 0, C.woodD);
    for (const h of [0.4, 0.78]) b.box(len, 0.1, 0.12, 0, h, 0, C.wood);
  });
  if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) {
    const cx = Math.cos(ry), cz = -Math.sin(ry);
    for (const o of [-len * 0.36, 0, len * 0.36]) {
      ctx.colliders.push({ x: x + cx * o, z: z + cz * o, r: 0.42 });
    }
  }
}

// Cây keo tán dẹt 3 tầng phong cách xavan (thân chạc nâu + tán đa tầng xanh ô-liu / cỏ khô)
export function savannaAcacia(b, x, y, z, s, cols, ry = 0) {
  const [cDark, cMid, cTop] = cols;
  b.group(x, y, z, ry, () => {
    b.cyl(0.11 * s, 0.19 * s, 2.35 * s, 0, 0, 0, C.woodD, 6, 0, 0.08);
    b.cyl(0.08 * s, 0.12 * s, 1.35 * s, 0.48 * s, 1.85 * s, 0.08 * s, C.wood, 5, 0, 0, -0.78);
    b.cyl(0.07 * s, 0.11 * s, 1.25 * s, -0.42 * s, 1.92 * s, 0.18 * s, C.wood, 5, 0, 0.25, 0.68);
    b.cyl(0.06 * s, 0.09 * s, 1.05 * s, -0.08 * s, 2.05 * s, -0.42 * s, C.woodD, 5, -0.55, 0, 0.1);
    b.push(new THREE.CylinderGeometry(1.75 * s, 2.15 * s, 0.36 * s, 7), cDark, 0.15 * s, 2.95 * s, 0.08 * s, 0.2);
    b.push(new THREE.CylinderGeometry(1.45 * s, 1.85 * s, 0.32 * s, 7), cMid, -0.25 * s, 3.28 * s, 0.18 * s, 1.1);
    b.push(new THREE.CylinderGeometry(1.05 * s, 1.35 * s, 0.28 * s, 7), cTop, 0.32 * s, 3.56 * s, -0.15 * s, 2.0);
  });
}

// Bụi xavan thấp tán rộng (~1,0 m × 0,6 m)
const shrubGeo = () => getGeo('f-shrub', () => {
  const parts = [
    new THREE.DodecahedronGeometry(0.42, 0).scale(1.25, 0.68, 1.15).translate(0, 0.24, 0),
    new THREE.DodecahedronGeometry(0.3, 0).scale(1.1, 0.72, 1.0).translate(0.32, 0.19, 0.14),
    new THREE.DodecahedronGeometry(0.26, 0).scale(1.0, 0.7, 1.1).translate(-0.28, 0.18, -0.16),
  ];
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
});

// Khóm cỏ xavan mảnh xoè tự nhiên (9 lá hẹp — không thành khối chóp cam)
const savannaTuftGeo = () => getGeo('f-savanna-tuft', () => {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.22;
    const h = 0.42 + (i % 3) * 0.14;
    const tilt = 0.24 + (i % 3) * 0.14;
    const g = new THREE.ConeGeometry(0.055, h, 3)
      .translate(0, h / 2, 0)
      .rotateZ(tilt)
      .translate(0.08 + (i % 2) * 0.05, 0, 0)
      .rotateY(a);
    parts.push(g.toNonIndexed());
  }
  return mergeGeometries(parts);
});

// Bộ dựng mảng mặt đất xavan + đường đất jeep (1 draw call F-plus-grass, polygonOffset)
function buildSavannaSurface(group, cfg) {
  const { R, GY, trail, creek, pond, camp } = cfg;
  const [x0, z0, x1, z1] = R;
  const distTo = (pts, x, z) => { let m = 1e9; for (const [ax, az] of pts) m = Math.min(m, Math.hypot(ax - x, az - z)); return m; };
  const inPond = (x, z) => Math.hypot((x - pond[0]) / 11.4, (z - pond[1]) / 8.4) < 1;

  // Bảng màu xavan pha trực tiếp từ PAL (vàng cỏ khô/cát ấm sát concept F, không dùng hex lạ)
  const cBase = PAL.meadow.color.clone().lerp(PAL.sand.color, 0.44).lerp(PAL.flowerYellow.color, 0.12); // vàng cỏ khô ấm chủ đạo
  const cWarm = PAL.sandWet.color.clone().lerp(PAL.flowerYellow.color, 0.18); // cát đất vàng ấm
  const cOlive = PAL.meadow.color.clone().lerp(PAL.grass.color, 0.22);      // ô-liu quanh suối/cây
  const cEarth = PAL.path.color.clone().lerp(PAL.soil.color, 0.38);         // đất khô nâu nhạt
  const cRoad = PAL.path.color.clone().lerp(PAL.soil.color, 0.32);          // mặt đường đất đỏ/nâu
  const cTrack = PAL.soil.color.clone().multiplyScalar(0.84);               // vệt bánh xe sẫm

  const pos = [];
  const col = [];
  const _c = new THREE.Color();

  const colorAt = (x, z) => {
    const n = Math.sin(x * 0.13 + z * 0.09) * 0.5 + Math.cos(x * 0.07 - z * 0.11) * 0.5;
    _c.copy(cBase);
    if (n > 0.2) _c.lerp(cWarm, (n - 0.2) * 0.65);
    else if (n < -0.25) _c.lerp(cEarth, (-n - 0.25) * 0.55);
    // Quanh suối và hồ voi chuyển mềm sang cỏ ô-liu
    const dc = distTo(creek, x, z);
    if (dc < 9) _c.lerp(cOlive, Math.max(0, 1 - dc / 9) * 0.55);
    const dp = Math.hypot((x - pond[0]) / 16, (z - pond[1]) / 12);
    if (dp < 1.35) _c.lerp(cOlive, Math.max(0, 1 - dp / 1.35) * 0.45);
    // Sân trại quanh 3 chòi lá & sân lửa trại nam sáng cát hơn (khớp top-sau-a.png)
    const dCamp = Math.hypot(x - camp[0], z - camp[1]);
    if (dCamp < 11.5) _c.lerp(PAL.sandWet.color, Math.max(0, 1 - dCamp / 11.5) * 0.78);
    const dSouth = Math.hypot(x - (camp[0] + 35), z - (camp[1] + 40));
    if (dSouth < 9.5) _c.lerp(PAL.sandWet.color, Math.max(0, 1 - dSouth / 9.5) * 0.72);
    return _c;
  };

  const pushTri = (ax, ay, az, ca, bx, by, bz, cb, cx2, cy2, cz2, cc) => {
    pos.push(ax, ay, az, bx, by, bz, cx2, cy2, cz2);
    col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  };
  const pushQuad = (ax, az, bx, bz, cx2, cz2, dx, dz, y, color) => {
    pushTri(ax, y, az, color, bx, y, bz, color, cx2, y, cz2, color);
    pushTri(ax, y, az, color, cx2, y, cz2, color, dx, y, dz, color);
  };

  // 1) Lưới phủ nền thảo nguyên vàng khô (bước 2.6 m, chừa suối/hồ; nằm dưới đường mòn & suối)
  const step = 2.6;
  const ySavanna = GY(camp[0], camp[1]) + 0.015;
  for (let x = x0 + 2.0; x < x1 - 2.0; x += step) {
    for (let z = z0 + 2.0; z < z1 - 2.0; z += step) {
      const mx = x + step * 0.5, mz = z + step * 0.5;
      if (distTo(creek, mx, mz) < 2.3 || inPond(mx, mz)) continue;
      // Nằm ở y = 1.215 > đĩa xanh G0 (1.212), < đường trail (1.22/1.235) và suối (1.225)
      const c00 = colorAt(x, z).clone();
      const c10 = colorAt(x + step, z).clone();
      const c11 = colorAt(x + step, z + step).clone();
      const c01 = colorAt(x, z + step).clone();
      pushTri(x, ySavanna, z, c00, x, ySavanna, z + step, c01, x + step, ySavanna, z + step, c11);
      pushTri(x, ySavanna, z, c00, x + step, ySavanna, z + step, c11, x + step, ySavanna, z, c10);
    }
  }

  // 2) Phủ mặt đường đất đỏ + 2 vệt bánh xe rõ nét dọc đường jeep (nằm trên trail G0 1.235)
  const yRoad = ySavanna + 0.024;
  const yTrack = yRoad + 0.004;
  for (let i = 1; i < trail.length - 1; i++) {
    const [tx, tz] = trail[i], [ux, uz] = trail[i + 1];
    const l = Math.hypot(ux - tx, uz - tz) || 1;
    const nx = -(uz - tz) / l, nz = (ux - tx) / l;
    const [px0, pz0] = trail[i - 1];
    const l0 = Math.hypot(tx - px0, tz - pz0) || 1;
    const nx0 = -(tz - pz0) / l0, nz0 = (tx - px0) / l0;

    // Dải nền đường đất nâu ấm rộng 3.1 m
    const hw = 1.55;
    pushQuad(
      tx - nx0 * hw, tz - nz0 * hw,
      tx + nx0 * hw, tz + nz0 * hw,
      ux + nx * hw, uz + nz * hw,
      ux - nx * hw, uz - nz * hw,
      yRoad, cRoad
    );
    // Hai vệt bánh xe sẫm tại ±0.85 m
    for (const s of [-1, 1]) {
      const o = s * 0.85, tw = 0.21;
      pushQuad(
        tx + nx0 * (o - tw), tz + nz0 * (o - tw),
        tx + nx0 * (o + tw), tz + nz0 * (o + tw),
        ux + nx * (o + tw), uz + nz * (o + tw),
        ux + nx * (o - tw), uz + nz * (o - tw),
        yTrack, cTrack
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = matV().clone();
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'F-plus-grass';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noCollide = true;
  group.add(mesh);
  return mesh;
}

// Cụm đá tảng đa khối màu xám ấm (khớp cụm đá bên trái trong concept ground-sau-a.png)
function rockCluster(b, x, y, z, s, ry) {
  warmRock(b, x, y - 0.08, z, s * 1.18, PAL.stoneWarm.hex, ry);
  warmRock(b, x + Math.cos(ry) * s * 0.92, y - 0.1, z + Math.sin(ry) * s * 0.92, s * 0.78, PAL.rock.hex, ry + 1.2);
  warmRock(b, x - Math.sin(ry) * s * 0.85, y - 0.12, z + Math.cos(ry) * s * 0.85, s * 0.62, PAL.stoneWarmD.hex, ry + 2.4);
}

// Biển chỉ dẫn gỗ cạnh đường jeep
function trailSign(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.cyl(0.08, 0.1, 2.2, 0, 0, 0, C.woodD, 6);
    b.box(1.15, 0.34, 0.09, 0.2, 1.55, 0, C.wood, 0.06);
    b.box(0.95, 0.28, 0.09, -0.15, 1.12, 0.04, PAL.roof.hex, -0.05);
    b.ball(0.1, 0, 2.24, 0, C.brass);
  });
}

// Thùng gỗ & chum trại cạnh chòi
function campProps(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.box(0.68, 0.62, 0.68, 0, 0, 0, C.wood);
    b.box(0.72, 0.08, 0.72, 0, 0.54, 0, C.woodD);
    b.cyl(0.24, 0.2, 0.64, 0.62, 0, 0.18, C.woodD, 8);
    b.cyl(0.26, 0.26, 0.08, 0.62, 0.45, 0.18, C.iron, 8);
  });
}

// Cành cây khô nằm sát mặt đất xavan (tạo cảm giác hoang dã như concept)
function dryBranch(b, x, y, z, s, ry) {
  b.group(x, y, z, ry, () => {
    b.cyl(0.05 * s, 0.09 * s, 2.2 * s, 0, 0.07 * s, 0, C.woodD, 5, 0, Math.PI / 2);
    b.cyl(0.035 * s, 0.05 * s, 0.9 * s, 0.45 * s, 0.07 * s, 0.3 * s, C.wood, 4, 0.65, Math.PI / 2);
  });
}

export function addFPlus(ctx, d, cfg) {
  const { P, GY, trail, creek, pond, camp, huts } = cfg;
  const { b } = d;
  const rnd = mulberry32(202612069);
  const r2 = (a, c) => a + (c - a) * rnd();

  // ---------- 1. Mặt đất xavan vàng khô & đường đất có vệt bánh xe ----------
  buildSavannaSurface(d.group, cfg);

  // ---------- 2. Vật đặc trưng bổ sung vào Batch tĩnh (+0 draw call) ----------
  // Hoa súng & sen trên mặt hồ voi
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r2(-0.18, 0.18);
    const rr = r2(0.32, 0.78);
    const lx = pond[0] + Math.cos(a) * 8.2 * rr, lz = pond[1] + Math.sin(a) * 5.6 * rr;
    const ly = GY(pond[0], pond[1]) + 0.052;
    b.cyl(0.42, 0.42, 0.03, lx, ly, lz, i % 2 ? PAL.leaf.hex : PAL.grass.hex, 7);
    if (i % 3 === 0) b.ball(0.14, lx + 0.06, ly + 0.06, lz, i % 2 ? PAL.flowerPink.hex : PAL.flowerWhite.hex, 1, 0.7, 1);
  }
  // Lau sậy thêm quanh mép hồ voi
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.25;
    const x = pond[0] + Math.cos(a) * 9.8, z = pond[1] + Math.sin(a) * 7.0;
    const y = GY(x, z);
    for (let k = 0; k < 3; k++) {
      const kx = x + (k - 1) * 0.14, h = r2(1.15, 1.75);
      b.cyl(0.025, 0.035, h, kx, y, z + (k % 2) * 0.12, PAL.grass.hex, 4, 0, 0.07 * (k - 1), 0);
      b.cyl(0.065, 0.065, 0.26, kx, y + h - 0.08, z + (k % 2) * 0.12, C.woodD, 5);
    }
  }

  // Cây keo tán dẹt đa tầng (xanh ô-liu / cỏ khô, đúng tỉ lệ concept, bỏ kẹo mút) + dừa bổ sung
  const acaciaSets = [
    [PAL.leafD.hex, PAL.leaf.hex, PAL.meadow.hex],
    [PAL.leaf.hex, PAL.grass.hex, PAL.meadow.hex],
    [PAL.leafD.hex, PAL.meadow.hex, PAL.grass.hex],
  ];
  const acaciaAnchors = [
    [-38, -28], [-12, -32], [25, 2], [40, -10], [42, 10], [-44, 18], [4, 34], [-34, 42], [28, 36], [-6, -12],
  ];
  for (let i = 0; i < acaciaAnchors.length; i++) {
    const [ax, az] = acaciaAnchors[i];
    const p = d.spot(3.0, () => P(ax + r2(-3, 3), az + r2(-3, 3)), 30)
      || d.spot(3.0, () => P(r2(-48, 48), r2(-43, 43)), 40);
    if (p) {
      savannaAcacia(b, p[0], GY(p[0], p[1]) - 0.04, p[1], r2(0.95, 1.28), acaciaSets[i % acaciaSets.length], r2(0, 6.28));
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: 0.45 });
    }
  }
  for (let i = 0; i < 6; i++) {
    const p = d.spot(2.2, () => P(r2(-46, 46), r2(-42, 42)), 50);
    if (p) {
      palmTree(b, p[0], GY(p[0], p[1]) - 0.06, p[1], r2(0.85, 1.12), r2(0, 6.28));
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: 0.45 });
    }
  }

  // Cụm đá tảng xám ấm đa khối (kể cả cụm đá lớn bên trái đường jeep trong góc ground)
  const fgRock = d.spot(1.15, () => P(r2(1.5, 7.5), r2(2.0, 9.5)), 60);
  if (fgRock) {
    rockCluster(b, fgRock[0], GY(fgRock[0], fgRock[1]), fgRock[1], 1.48, 0.45);
    if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: fgRock[0], z: fgRock[1], r: 1.95 });
  }
  const rockSpots = [[24, -38, 1.15], [44, -22, 1.15], [-44, -10, 1.05], [-32, 38, 1.25], [-22, 26, 1.05], [30, 18, 0.95]];
  for (let i = 0; i < rockSpots.length; i++) {
    const [rx, rz, sc] = rockSpots[i];
    const p = d.spot(1.6 * sc, () => P(rx + r2(-1.5, 1.5), rz + r2(-1.5, 1.5)), 30);
    if (p) {
      const s = sc * r2(0.95, 1.12);
      rockCluster(b, p[0], GY(p[0], p[1]), p[1], s, r2(0, 6.28));
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: s * 1.45 });
    }
  }

  // Cành gỗ khô rải rác cạnh đá & đồng cỏ (gồm 2 cành tiền cảnh trái như concept ground-sau-a.png)
  for (const [bx, bz, ry] of [[6.2, 10.5, 0.5], [2.8, 12.2, -0.4]]) {
    const p = P(bx, bz);
    if (d.free(p[0], p[1], 0.7)) { d.claim(p[0], p[1], 0.7); dryBranch(b, p[0], GY(p[0], p[1]), p[1], 1.08, ry); }
  }
  for (let i = 0; i < 6; i++) {
    const p = d.spot(1.2, () => P(r2(-40, 42), r2(-36, 36)), 20);
    if (p) dryBranch(b, p[0], GY(p[0], p[1]), p[1], r2(0.85, 1.2), r2(0, 6.28));
  }

  // Hàng rào gỗ thấp bao vòng ngoài cụm 3 chòi lá (chừa 3 cổng rộng > 4 m, khớp top-sau-a.png)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    if ((a < 0.55 || a > 5.75) || (a > 2.25 && a < 2.95) || (a > 4.2 && a < 5.05)) continue;
    const fx = camp[0] + Math.cos(a) * 10.2, fz = camp[1] + Math.sin(a) * 10.2;
    if (d.free(fx, fz, 0.55, true)) {
      savannaFence(b, fx, GY(fx, fz) - 0.03, fz, -a + Math.PI / 2, 2.25, ctx);
    }
  }

  // Bếp lửa trại phụ phía nam (vòng đá xám ấm + củi + ghế khúc gỗ)
  const [scx, scz] = P(16, 40);
  if (d.free(scx, scz, 2.4)) {
    d.claim(scx, scz, 2.4);
    const fy = GY(scx, scz);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      warmRock(b, scx + Math.cos(a) * 1.15, fy - 0.06, scz + Math.sin(a) * 1.15, 0.34, PAL.stoneWarmD.hex, a);
    }
    b.cone(0.38, 0.75, scx, fy + 0.05, scz, PAL.rubikO.hex, 5);
    b.cone(0.24, 0.55, scx + 0.14, fy + 0.05, scz - 0.1, PAL.flowerYellow.hex, 5);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      b.cyl(0.2, 0.22, 1.7, scx + Math.cos(a) * 2.5, fy + 0.18, scz + Math.sin(a) * 2.5, C.woodD, 6, a + Math.PI / 2, Math.PI / 2);
    }
  }

  // Hòm gỗ, chum nước quanh chòi trại (không chắn cửa)
  for (let i = 0; i < huts.length; i++) {
    const [hx, hz, hr] = huts[i];
    const a = Math.atan2(hz - camp[1], hx - camp[0]) + 1.1;
    const px = hx + Math.cos(a) * (hr + 0.85), pz = hz + Math.sin(a) * (hr + 0.85);
    if (d.free(px, pz, 0.85)) {
      d.claim(px, pz, 0.85);
      campProps(b, px, GY(px, pz), pz, a + Math.PI / 2);
    }
  }

  // Biển chỉ đường dọc đường jeep
  for (const idx of [8, 22, 46, 68]) {
    if (idx >= trail.length - 1) continue;
    const [tx, tz] = trail[idx], [ux, uz] = trail[idx + 1];
    const l = Math.hypot(ux - tx, uz - tz) || 1;
    const nx = -(uz - tz) / l, nz = (ux - tx) / l;
    const sx = tx - nx * 3.1, sz = tz - nz * 3.1;
    if (d.free(sx, sz, 0.7)) {
      d.claim(sx, sz, 0.7);
      trailSign(b, sx, GY(sx, sz) - 0.02, sz, Math.atan2(nx, nz));
    }
  }

  // ---------- 3. Bụi/cỏ/dương xỉ InstancedMesh gộp (3 draw call, userData.itemR < SMALL_R để perf.js cắt xa) ----------
  const shrubs = [], tufts = [], ferns = [];
  const dryGold = PAL.meadow.color.clone().lerp(PAL.flowerYellow.color, 0.35).getStyle();
  const warmStraw = PAL.path.color.clone().lerp(PAL.flowerYellow.color, 0.38).getStyle();
  const dryOchre = PAL.soil.color.clone().lerp(PAL.rubikO.color, 0.38).getStyle();
  const shrubCols = [PAL.leaf.hex, PAL.meadow.hex, PAL.leafD.hex, PAL.grassD.hex];
  // Tỉ lệ màu cỏ xavan theo concept F: ~55% xanh ô-liu/cỏ · ~30% vàng cỏ khô · ~15% vàng cam khô
  const tuftCols = [
    PAL.leaf.hex, PAL.grassD.hex, PAL.meadow.hex, PAL.leaf.hex, PAL.grassD.hex, PAL.meadow.hex,
    dryGold, warmStraw, dryGold,
    dryOchre,
  ];

  for (let i = 0; i < 240 && shrubs.length < 56; i++) {
    const p = d.spot(0.85, () => P(r2(-51, 51), r2(-46, 46)), 1);
    if (p) shrubs.push({ x: p[0], y: GY(p[0], p[1]) - 0.02, z: p[1], s: r2(0.75, 1.25), ry: r2(0, 6.28), col: shrubCols[shrubs.length % shrubCols.length] });
  }
  for (let i = 0; i < 2000 && tufts.length < 1050; i++) {
    const nearSouthOrCreek = i < 180;
    const nearFg = i >= 180 && i < 320;
    const p = d.spot(0.34, nearSouthOrCreek
      ? () => P(i < 90 ? r2(8, 28) : r2(-48, -28), i < 90 ? r2(31, 45) : r2(20, 34))
      : nearFg
        ? () => P(r2(-5, 11), r2(3, 21))
        : () => P(r2(-52, 52), r2(-47, 47)), 1);
    if (p && Math.hypot(p[0] - camp[0], p[1] - camp[1]) > 8.5) {
      const col = nearSouthOrCreek ? (i % 3 ? dryGold : warmStraw) : tuftCols[tufts.length % tuftCols.length];
      tufts.push({ x: p[0], y: GY(p[0], p[1]) - 0.01, z: p[1], s: r2(1.05, 1.65), ry: r2(0, 6.28), col });
    }
  }
  for (let i = 0; i < 240 && ferns.length < 72; i++) {
    const nearPond = i < 24;
    const p = d.spot(0.42, nearPond
      ? () => { const a = r2(0, 6.28); return [pond[0] + Math.cos(a) * r2(10.5, 14.5), pond[1] + Math.sin(a) * r2(7.8, 11.2)]; }
      : () => P(r2(-50, 50), r2(-45, 45)), 1);
    if (p) ferns.push({ x: p[0], y: GY(p[0], p[1]) - 0.01, z: p[1], s: r2(1.05, 1.45), ry: r2(0, 6.28), col: i % 2 ? PAL.leaf.hex : PAL.grassD.hex });
  }

  const mShrub = d.inst(shrubGeo(), shrubs, 1.35);
  if (mShrub) mShrub.name = 'F-plus-bush-grass';
  const mTuft = d.inst(savannaTuftGeo(), tufts, 1.15);
  if (mTuft) mTuft.name = 'F-plus-tuft-grass';
  const mFern = d.inst(fernGeo(), ferns, 1.15);
  if (mFern) mFern.name = 'F-plus-fern-grass';
}
