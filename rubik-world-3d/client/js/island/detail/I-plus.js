// detail/I-plus.js — Lớp mật độ bổ sung cho khu I (Rừng & Đền Tri Thức): dương xỉ tán rộng dày theo khóm,
// đèn đá tōrō dọc lối mòn & sân đền, bia sách đứng + bia sách mở, mảng mặt đất rêu rừng (polygonOffset) và hoa/rêu InstancedMesh.
// Gọi từ detail/I.js trước d.finish(root) để gộp vào cùng group I-detail (ẩn ở mức 2 ?low -> +0 draw call).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { toon } from '../style.js';
import { PAL, matV } from '../sample/palette.js';
import { zenNoPlant } from '../zone-zen.js';
import { C, TF, roundTree, rock, cached } from './kit-n2.js';

const PATH = [
  [-5, 13], [-10, 13.5], [-15, 13], [-20, 16], [-26, 20], [-33, 19], [-36, 12], [-33, 4],
  [-30, -1], [-25, -8], [-19, -13], [-12, -18], [-5, -19], [0, -17.5], [6, -18], [13, -17],
  [19, -13], [22, -7], [21, -2], [20, 3], [16, 8], [10, 12], [5, 13],
];
const PATHP = new THREE.CatmullRomCurve3(PATH.map(([u, v]) => new THREE.Vector3(u, 0, v)), false, 'centripetal')
  .getSpacedPoints(120).map(p => [p.x, p.z]);
const SPUR_SEG = [[[13, 2.5], [14, 5], [16, 8]], [[13, -14.5], [13, -16.8]], [[13, -14], [13, 2]], [[25.5, -2], [22.5, -3], [19.5, -3.5], [17, -4]]];
const segDist = (pts, u, v) => {
  let m = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / l2));
    m = Math.min(m, Math.hypot(u - ax - dx * t, v - az - dz * t));
  }
  return m;
};
const dPath = (u, v) => {
  let m = 1e9;
  for (const [a, c] of PATHP) m = Math.min(m, Math.hypot(a - u, c - v));
  for (const seg of SPUR_SEG) m = Math.min(m, segDist(seg, u, v));
  return m;
};

// Dương xỉ tán rộng 7 lá to rõ nét nhìn từ cả trên cao (65 m) và mặt đất (dùng với matV())
const broadFernGeo = () => cached('i-broad-fern-v2', () => {
  const parts = [], c = new THREE.Color();
  const add = (g, colHex) => {
    const t = g.toNonIndexed();
    for (const k of Object.keys(t.attributes)) if (k !== 'position' && k !== 'normal') t.deleteAttribute(k);
    c.set(colHex);
    const n = t.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    t.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(t);
  };
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + (i % 2) * 0.12;
    const len = 0.88 + (i % 2) * 0.16;
    const frond = new THREE.ConeGeometry(0.24, len, 3)
      .scale(1.0, 1.0, 0.25)
      .translate(0, len / 2, 0)
      .rotateZ(1.02)
      .translate(0.12, 0.04, 0)
      .rotateY(a);
    add(frond, i % 2 ? PAL.leaf.hex : PAL.grass.hex);
  }
  add(new THREE.IcosahedronGeometry(0.22, 0).scale(1.2, 0.55, 1.2).translate(0, 0.08, 0), PAL.leafD.hex);
  return mergeGeometries(parts);
});

// Cụm hoa/cỏ rừng tô màu đỉnh (lá xanh + hoa dại) cho InstancedMesh (dùng với matV())
const wildFlowerGeo = () => cached('i-wild-flower-v2', () => {
  const parts = [], c = new THREE.Color();
  const add = (g, colHex, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const t = g.toNonIndexed();
    for (const k of Object.keys(t.attributes)) if (k !== 'position' && k !== 'normal') t.deleteAttribute(k);
    t.rotateX(rx); t.rotateY(ry); t.rotateZ(rz); t.translate(x, y, z);
    c.set(colHex);
    const n = t.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    t.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(t);
  };
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + 0.3;
    add(new THREE.ConeGeometry(0.10, 0.42, 3), PAL.forest.hex, Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13, Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36);
  }
  add(new THREE.OctahedronGeometry(0.09, 0), PAL.flowerYellow.hex, 0.11, 0.40, 0.08);
  add(new THREE.OctahedronGeometry(0.085, 0), PAL.flowerPink.hex, -0.11, 0.38, -0.06);
  add(new THREE.OctahedronGeometry(0.08, 0), PAL.flowerWhite.hex, 0.0, 0.42, -0.13);
  return mergeGeometries(parts);
});

// Đèn đá tōrō bản vững (0,6 × 1,45 × 0,6 m): trụ đá dày hơn để va chạm ổn định
function stoneLampSolid(b, x, y, z, col = C.cream) {
  b.cyl(0.32, 0.36, 0.22, x, y, z, C.creamD, 6);
  b.cyl(0.18, 0.21, 0.56, x, y + 0.22, z, col, 6);
  b.cyl(0.32, 0.25, 0.12, x, y + 0.78, z, C.creamD, 6);
  b.box(0.42, 0.3, 0.42, x, y + 0.9, z, '#ffd36e', Math.PI / 4);
  b.cone(0.48, 0.32, x, y + 1.2, z, C.creamD, 6);
  b.ball(0.09, x, y + 1.56, z, col);
}

// Bia đá hình sách đứng (~1,2 × 2,45 × 0,6 m) có bệ rộng để dễ đọc từ trên cao và mặt đất
function bookStele(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.box(1.36, 0.24, 0.86, 0, 0, 0, C.stoneWD);
    b.box(1.06, 2.2, 0.34, 0, 0.24, 0, C.cream);
    b.box(1.16, 0.18, 0.42, 0, 2.4, 0, C.creamD);
    b.box(0.16, 1.8, 0.38, -0.45, 0.46, 0, C.woodD);
    for (let k = 0; k < 5; k++) b.box(0.58, 0.055, 0.03, 0.09, 0.74 + k * 0.3, 0.175, C.stone);
  });
}

// Bệ sách mở bằng đá (~1,45 × 1,05 × 1,0 m)
function openBookPedestal(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.box(1.24, 0.24, 0.96, 0, 0, 0, C.stoneWD);
    b.cyl(0.32, 0.38, 0.66, 0, 0.24, 0, C.creamD, 6);
    b.box(1.42, 0.14, 0.98, 0, 0.9, 0, C.woodD, 0, 0.26);
    b.box(0.64, 0.1, 0.84, -0.34, 0.98, 0, C.cream, 0, 0.26, -0.14);
    b.box(0.64, 0.1, 0.84, 0.34, 0.98, 0, C.cream, 0, 0.26, 0.14);
    for (let k = 0; k < 3; k++) {
      b.box(0.42, 0.03, 0.05, -0.34, 1.06, -0.18 + k * 0.18, C.stone, 0, 0.26, -0.14);
      b.box(0.42, 0.03, 0.05, 0.34, 1.06, -0.18 + k * 0.18, C.stone, 0, 0.26, 0.14);
    }
  });
}

export function addIPlus(ctx, d) {
  const { b, rnd, H } = d;
  const { W } = TF;

  const clearUV = (u, v, r) => {
    const [x, z] = W(u, v);
    if (zenNoPlant(x, z, r)) return false;
    if (dPath(u, v) < 1.45 + r) return false;
    if (Math.abs(u) < 6.05 + r && v > -9.1 - r && v < 3.05 + r) return false;
    if (Math.abs(u) < 2.1 + r && v > 2.8 && v < 22) return false;
    if ((u - 27) ** 2 + (v + 1.6) ** 2 < (3.0 + r) ** 2) return false;
    return d.free(x, z, r);
  };
  const placeUV = (u, v, r, fn) => {
    if (!clearUV(u, v, r)) return false;
    const [x, z] = W(u, v);
    d.claim(x, z, r);
    fn(x, z);
    return true;
  };

  // 1) Đèn đá tōrō dày hơn (+22 đèn): dọc lối đá, hai bên sân trước đền, vườn đá, hồ sen (thấy rõ ở cả ground & top)
  const lampSpots = [
    [-8, 15.6], [-16, 15.8], [-23, 21.6], [-32, 21.6], [-38.2, 12], [-32.5, 1.5],
    [-23, -11], [-14.5, -20.6], [0, -20.2], [11.5, -19.5], [21.2, -14.5], [24.6, -7],
    [22.4, 4.2], [14.2, 11.2], [-18.2, 4], [-7.6, 1.2], [7.6, -4],
    [7.4, 2.8], [9.2, 7.6], [-8.4, 7.6], [4.5, 20.5], [-4.5, 20.5],
  ];
  for (const [u, v] of lampSpots) {
    placeUV(u, v, 0.55, (x, z) => stoneLampSolid(b, x, H(x, z) - 0.04, z, C.cream));
  }

  // 2) Bia đá hình sách dày hơn (+10 bia đứng + 4 bệ sách mở: có vị trí ngay bên phải cổng/sân trong khung ground & bãi trước trong khung top)
  const steleSpots = [
    [8.2, 1.8, -0.55], [10.4, 5.2, -0.45], [7.8, 10.4, -0.35], [-8.2, 8.6, 0.45],
    [-17.8, 8.4, 0.7], [-18.5, -1.5, 1.1], [17.8, 10.8, -0.6], [19.2, -10.2, -1.0],
    [-4.8, -13.4, 3.0], [4.8, -13.4, 3.28], [-12.2, -8.2, 0.9], [10.2, 16.5, -0.3], [-8.8, 17.5, 0.3],
  ];
  let stelesPlaced = 0;
  for (const [u, v, dy] of steleSpots) {
    if (stelesPlaced >= 11) break;
    if (placeUV(u, v, 0.85, (x, z) => bookStele(b, x, H(x, z) - 0.05, z, TF.rot + dy))) stelesPlaced++;
  }
  for (const [u, v, dy] of [[6.9, 6.2, -0.45], [-7.4, 6.2, 0.45], [9.4, -11.6, -0.8], [13.2, 14.2, -0.35]]) {
    placeUV(u, v, 0.88, (x, z) => openBookPedestal(b, x, H(x, z) - 0.05, z, TF.rot + dy));
  }

  // 3) Cây lá thu thấp / cụm đá rêu ven rừng và bãi trước để nhìn rõ từ trên cao
  const autumnCols = [PAL.roofL.hex, PAL.rubikO.hex, PAL.flowerYellow.hex, PAL.leafD.hex];
  for (const [u, v] of [[-19, 24], [19, 20], [25, 13], [-24, -14], [24, -14], [-6, -24], [8, -24], [15, 22], [-15, 21]]) {
    placeUV(u, v, 1.9, (x, z) => {
      roundTree(b, x, H(x, z) - 0.06, z, d.r2(0.85, 1.1), autumnCols[Math.abs(u) % 4], autumnCols[(Math.abs(u) + 1) % 4]);
    });
  }
  for (let i = 0, n = 0; i < 60 && n < 6; i++) {
    const u = d.r2(-34, 32), v = d.r2(-22, 24);
    if (Math.hypot(u, v) < 13) continue;
    if (placeUV(u, v, 2.0, (x, z) => {
      roundTree(b, x, H(x, z) - 0.06, z, d.r2(0.78, 1.0), autumnCols[n % 4], autumnCols[(n + 1) % 4]);
    })) n++;
  }
  for (let i = 0, n = 0; i < 110 && n < 24; i++) {
    const u = d.r2(-30, 30), v = d.r2(-22, 26);
    if (placeUV(u, v, 0.62, (x, z) => {
      const s = d.r2(0.4, 0.7), y = H(x, z) - 0.04;
      rock(b, x, y, z, s, i % 2 ? PAL.rock.hex : PAL.rockSea.hex, rnd() * 6.28);
      b.ball(0.28 * s, x + 0.1 * s, y + 0.42 * s, z, PAL.forest.hex, 1.4, 0.6, 1.2);
    })) n++;
  }

  // 4) Mảng mặt đất màu: đo chiều cao min quanh bán kính r để mép không chìm dưới dốc, mặt trên nổi 2,5–3 cm (polygonOffset)
  const gBatch = new Batch('I-grass-ground');
  const patchDisc = (x, z, rx, rz, col, ry = 0, dy = 0) => {
    const hc = H(x, z), rMax = Math.max(rx, rz);
    const hMin = Math.min(hc, H(x + rMax, z), H(x - rMax, z), H(x, z + rMax), H(x, z - rMax));
    const hMax = Math.max(hc, H(x + rMax * 0.6, z), H(x - rMax * 0.6, z), H(x, z + rMax * 0.6), H(x, z - rMax * 0.6));
    const topY = Math.max(hc, (hc + hMax) * 0.5) + 0.025 + dy;
    const botY = hMin - 0.04;
    const h = Math.max(0.06, topY - botY);
    const g = new THREE.CylinderGeometry(1, 1.06, h, 10);
    gBatch.push(g, col, x, (topY + botY) * 0.5, z, ry, 0, 0, rx, 1, rz);
  };
  const mossIslandCols = [PAL.forest.hex, PAL.leafD.hex, PAL.grassD.hex];
  const fernCenters = [];
  for (const [u, v, r] of [
    [-6.9, 2.5, 2.3], [6.9, 2.5, 2.3], [-7.1, -3.5, 2.5], [7.1, -3.5, 2.5],
    [-6.2, -10.8, 2.4], [6.2, -10.8, 2.4], [-3.5, 5.0, 1.8], [3.5, 5.0, 1.8],
    [-11.5, 19.5, 3.4], [11.5, 19.5, 3.4], [-21, 12, 3.2], [18.5, 14.5, 3.6],
    [10.5, 23.5, 3.2], [-9.5, 24.5, 3.0], [22.5, 5.5, 3.2], [19.5, -8.5, 3.4],
    [-18.5, 4.5, 2.8], [-13.5, -8.5, 2.8], [7.5, -6.5, 2.5], [-24, -6, 3.2],
    [0, -21.5, 3.2], [15.5, -18.5, 3.0], [8.5, 8.2, 2.6], [-8.5, 12.2, 2.6],
  ]) {
    const [x, z] = W(u, v);
    if (H(x, z) > 0.4) {
      patchDisc(x, z, r, r * d.r2(0.78, 1.04), mossIslandCols[fernCenters.length % mossIslandCols.length], rnd() * 6.28);
      fernCenters.push([u, v, r]);
    }
  }
  for (let i = 0; i < 18; i++) {
    const u = d.r2(-34, 30), v = d.r2(-22, 26);
    if (dPath(u, v) < 1.7 || (Math.abs(u) < 6.4 && v > -9.5 && v < 3.2)) continue;
    const [x, z] = W(u, v);
    if (zenNoPlant(x, z, 1.5) || H(x, z) < 0.45) continue;
    const r = d.r2(2.0, 3.4);
    patchDisc(x, z, r, r * d.r2(0.75, 1.05), mossIslandCols[i % mossIslandCols.length], rnd() * 6.28);
    if (i < 10) fernCenters.push([u, v, r]);
  }
  for (const [u, v] of lampSpots.slice(0, 12)) {
    const [x, z] = W(u, v);
    patchDisc(x, z, 0.85, 0.85, PAL.soil.hex, 0, 0.004);
  }

  const groundMat = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const groundMesh = gBatch.mesh(groundMat, false);
  if (groundMesh) {
    groundMesh.name = 'I-detail-grass-ground';
    groundMesh.userData.noCollide = true;
    d.group.add(groundMesh);
  }

  // 5) Dương xỉ tán rộng dày theo khóm (260 cụm) + hoa/rêu rừng (140 cụm) — dùng matV() giữ màu đỉnh
  const fernItems = [], flowerItems = [];
  for (const [cu, cv, cr] of fernCenters) {
    const count = 5 + Math.floor(rnd() * 4);
    for (let k = 0; k < count && fernItems.length < 260; k++) {
      const a = rnd() * 6.28, dist = rnd() * cr * 0.88;
      const u = cu + Math.cos(a) * dist, v = cv + Math.sin(a) * dist;
      if (clearUV(u, v, 0.2)) {
        const [x, z] = W(u, v);
        d.claim(x, z, 0.22);
        fernItems.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.95, 1.55), ry: rnd() * 6.28, col: '#ffffff' });
      }
    }
  }
  for (let i = 0; i < 450 && fernItems.length < 260; i++) {
    const u = d.r2(-35, 31), v = d.r2(-23, 27);
    if (clearUV(u, v, 0.22)) {
      const [x, z] = W(u, v);
      d.claim(x, z, 0.22);
      fernItems.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.85, 1.45), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const fIm = d.inst(broadFernGeo(), fernItems, 1.9, { mat: matV() });
  if (fIm) fIm.name = 'I-detail-fern-inst';

  for (let i = 0; i < 450 && flowerItems.length < 140; i++) {
    const u = d.r2(-34, 30), v = d.r2(-22, 26);
    if (clearUV(u, v, 0.18)) {
      const [x, z] = W(u, v);
      flowerItems.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.85, 1.35), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const mIm = d.inst(wildFlowerGeo(), flowerItems, 1.2, { mat: matV() });
  if (mIm) mIm.name = 'I-detail-moss-flower';
}
