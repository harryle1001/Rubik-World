// detail/I-plus.js — Lớp mật độ bổ sung cho khu I (Rừng & Đền Tri Thức):
//  1) Cây nhiều khối InstancedMesh khớp tỉ lệ màu concept I/top (~58% xanh thông/rừng, ~18% vàng, ~15% cam, ~9% đỏ đất; bỏ tán đỏ gắt)
//  2) Đèn đá tōrō rải thoáng dọc lối mòn rừng & bậc thang cổng vào (không chồng chéo sân đền)
//  3) Bia sách đứng + bệ sách mở quanh đền & bãi cỏ trước (nhìn rõ từ ground & top)
//  4) Bậc thang đá lối vào phía dưới (v = 22..28) + mảng đảo rêu rừng (polygonOffset, noCollide, không outline)
//  5) Hợp nhất 1 InstancedMesh dương xỉ tán rộng (broadFernGeo) + 1 InstancedMesh hoa/cỏ dại (wildFlowerGeo) có itemR (tổng nhóm ≤ 9 lần vẽ)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { toon } from '../style.js';
import { PAL, matV } from '../sample/palette.js';
import { zenNoPlant } from '../zone-zen.js';
import { C, TF, rock, cached } from './kit-n2.js';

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

function makeColoredGeo(partsSpec) {
  const parts = [], c = new THREE.Color();
  for (const [g, colHex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of partsSpec) {
    const t = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(t.attributes)) if (k !== 'position' && k !== 'normal') t.deleteAttribute(k);
    t.scale(sx, sy, sz);
    if (rx) t.rotateX(rx);
    if (ry) t.rotateY(ry);
    if (rz) t.rotateZ(rz);
    t.translate(x, y, z);
    c.set(colHex);
    const n = t.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    t.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(t);
  }
  return mergeGeometries(parts);
}

// Thân cây rừng (InstancedMesh)
const forestTrunkGeo = () => cached('i-trunk-v2', () => makeColoredGeo([
  [new THREE.CylinderGeometry(0.16, 0.27, 2.4, 5), PAL.woodD.hex, 0, 1.2, 0],
  [new THREE.CylinderGeometry(0.08, 0.13, 1.25, 5), PAL.woodD.hex, 0.36, 2.35, 0.1, 0, 0, -0.45],
  [new THREE.CylinderGeometry(0.08, 0.13, 1.2, 5), PAL.wood.hex, -0.34, 2.35, -0.2, 0.25, 0, 0.42],
]));

// Tán lá thu / cây tròn 4 khối nhiều tầng (màu đỉnh trắng để nhân với palette xanh/vàng/cam/đỏ đất)
const layeredCanopyGeo = () => cached('i-canopy-round-v2', () => makeColoredGeo([
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', 0, 3.35, 0, 0, 0, 0, 1.72, 1.16, 1.68],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', 1.05, 2.9, 0.45, 0, 0.6, 0, 1.18, 0.92, 1.14],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', -0.88, 3.78, -0.45, 0, 1.3, 0, 1.08, 0.88, 1.04],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', -0.45, 2.85, 0.92, 0, 2.1, 0, 1.0, 0.82, 0.98],
]));

// Tán thông 3 tầng (InstancedMesh)
const pineCanopyGeo = () => cached('i-canopy-pine-v1', () => makeColoredGeo([
  [new THREE.ConeGeometry(1.45, 2.1, 7), '#ffffff', 0, 2.45, 0],
  [new THREE.ConeGeometry(1.12, 1.85, 7), '#ffffff', 0, 3.55, 0],
  [new THREE.ConeGeometry(0.75, 1.55, 7), '#ffffff', 0, 4.60, 0],
]));

// Dương xỉ tán rộng 7 lá to rõ nét nhìn từ cả trên cao và mặt đất (matV())
const broadFernGeo = () => cached('i-broad-fern-v2', () => {
  const parts = [], c = new THREE.Color();
  const add = (g, colHex) => {
    const t = g.index ? g.toNonIndexed() : g;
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

// Cụm hoa/cỏ rừng tô màu đỉnh (lá xanh + hoa dại) cho InstancedMesh (matV())
const wildFlowerGeo = () => cached('i-wild-flower-v2', () => makeColoredGeo([
  [new THREE.ConeGeometry(0.10, 0.42, 3), PAL.forest.hex, 0.13, 0.21, 0, 0.36, 0, 0],
  [new THREE.ConeGeometry(0.10, 0.42, 3), PAL.forest.hex, 0, 0.21, 0.13, 0, 0, 0.36],
  [new THREE.ConeGeometry(0.10, 0.42, 3), PAL.forest.hex, -0.13, 0.21, 0, -0.36, 0, 0],
  [new THREE.ConeGeometry(0.10, 0.42, 3), PAL.forest.hex, 0, 0.21, -0.13, 0, 0, -0.36],
  [new THREE.OctahedronGeometry(0.09, 0), PAL.flowerYellow.hex, 0.11, 0.40, 0.08],
  [new THREE.OctahedronGeometry(0.085, 0), PAL.flowerPink.hex, -0.11, 0.38, -0.06],
  [new THREE.OctahedronGeometry(0.08, 0), PAL.flowerWhite.hex, 0.0, 0.42, -0.13],
]));

function stoneLampSolid(b, x, y, z, col = C.cream) {
  b.cyl(0.32, 0.36, 0.22, x, y, z, C.creamD, 6);
  b.cyl(0.18, 0.21, 0.56, x, y + 0.22, z, col, 6);
  b.cyl(0.32, 0.25, 0.12, x, y + 0.78, z, C.creamD, 6);
  b.box(0.42, 0.3, 0.42, x, y + 0.9, z, PAL.lampGlow.hex, Math.PI / 4);
  b.cone(0.48, 0.32, x, y + 1.2, z, C.creamD, 6);
  b.ball(0.09, x, y + 1.56, z, col);
}

function bookStele(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.box(1.36, 0.24, 0.86, 0, 0, 0, C.stoneWD);
    b.box(1.06, 2.2, 0.34, 0, 0.24, 0, C.cream);
    b.box(1.16, 0.18, 0.42, 0, 2.4, 0, C.creamD);
    b.box(0.16, 1.8, 0.38, -0.45, 0.46, 0, C.woodD);
    for (let k = 0; k < 5; k++) b.box(0.58, 0.055, 0.03, 0.09, 0.74 + k * 0.3, 0.175, C.stone);
  });
}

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
    if (dPath(u, v) < 1.35 + r) return false;
    if (Math.abs(u) < 6.05 + r && v > -9.2 - r && v < 3.05 + r) return false;
    if (Math.abs(u) < 1.9 + r && v > 2.8 && v < 29) return false;
    if ((u - 27) ** 2 + (v + 1.6) ** 2 < (2.6 + r) ** 2) return false;
    return d.free(x, z, r);
  };
  const placeUV = (u, v, r, fn) => {
    if (!clearUV(u, v, r)) return false;
    const [x, z] = W(u, v);
    d.claim(x, z, r);
    fn(x, z);
    return true;
  };

  // 1) Đèn đá tōrō rải thoáng theo lối mòn rừng & cặp đèn đầu cầu thang (không nhồi ở sân đền)
  const lampSpots = [
    [-8.5, 15.8], [-16.5, 15.6], [-23, 21.6], [-32, 21.6], [-38.2, 12], [-32.5, 1.5],
    [-23, -11], [-14.5, -20.6], [0, -20.2], [11.5, -19.5], [21.2, -14.5], [24.6, -7],
    [22.4, 4.2], [14.2, 11.4], [-3.5, 22.8], [3.5, 22.8],
  ];
  for (const [u, v] of lampSpots) {
    placeUV(u, v, 0.55, (x, z) => {
      stoneLampSolid(b, x, H(x, z) - 0.04, z, C.cream);
      ctx.colliders.push({ x, z, r: 0.45 });
    });
  }

  // 2) Bia đá hình sách đứng + bệ sách mở (bố cục thoáng, dễ đọc ở cả ground & top)
  const steleSpots = [
    [-8.6, 6.2, 0.5], [9.4, 4.6, -0.45], [-9.2, -5.8, 0.85], [9.2, -5.8, -0.85],
    [-17.8, 8.4, 0.7], [-18.5, -1.5, 1.1], [17.8, 10.8, -0.6], [19.2, -10.2, -1.0],
    [-4.8, -13.4, 3.0], [4.8, -13.4, 3.28], [10.4, 16.5, -0.3], [-9.2, 17.5, 0.3],
  ];
  let stelesPlaced = 0;
  for (const [u, v, dy] of steleSpots) {
    if (stelesPlaced >= 10) break;
    if (placeUV(u, v, 0.85, (x, z) => {
      bookStele(b, x, H(x, z) - 0.05, z, TF.rot + dy);
      ctx.colliders.push({ x, z, r: 0.75 });
    })) stelesPlaced++;
  }
  for (const [u, v, dy] of [[-7.6, 1.8, 0.48], [-2.8, 4.4, 0.25], [5.8, 7.6, -0.35], [9.4, -11.6, -0.8]]) {
    placeUV(u, v, 0.50, (x, z) => {
      openBookPedestal(b, x, H(x, z) - 0.05, z, TF.rot + dy);
      ctx.colliders.push({ x, z, r: 0.65 });
    });
  }

  // 3) Cầu thang đá lối vào phía dưới (v = 20..26, thành đá liền + bậc nối khít + rêu) khớp ảnh concept I/top
  {
    const [mx, mz] = W(0, 23.2), baseY = Math.min(H(...W(0, 20.2)), H(...W(0, 26.2))) - 0.08;
    b.group(mx, baseY, mz, TF.rot, () => {
      for (const s of [-1, 1]) b.box(0.42, 0.48, 6.8, s * 2.05, 0, 0, C.stoneW);
      b.box(3.7, 0.22, 6.6, 0, 0, 0, C.creamD);
      for (let i = 0; i < 6; i++) {
        const dz = -2.6 + i * 1.04;
        b.box(3.65, 0.16, 1.12, 0, 0.20 + (i % 2 ? 0.02 : 0), dz, C.cream);
        b.box(0.55, 0.14, 0.48, (i % 2 ? -1.45 : 1.45), 0.36, dz, PAL.leafD.hex);
      }
    });
  }

  // 4) Cây nhiều tầng InstancedMesh khớp tỉ lệ màu concept (~58% xanh, ~18% vàng, ~15% cam, ~9% đỏ đất)
  const trunkItems = [], roundCanopy = [], pineCanopy = [];
  const addTree = (u, v, type, col, s = 1.0) => {
    for (const [du, dv] of [[0, 0], [1.6, 1.2], [-1.6, -1.2], [2.0, -1.4], [-2.0, 1.4]]) {
      if (placeUV(u + du, v + dv, 0.48, (x, z) => {
        const y = H(x, z) - 0.06, ry = rnd() * 6.28;
        trunkItems.push({ x, y, z, s, ry, col: '#ffffff' });
        (type === 'pine' ? pineCanopy : roundCanopy).push({ x, y, z, s, ry, col });
      })) return true;
    }
    return false;
  };

  // Các cây điểm nhấn khớp bố cục I/top-sau-a.png:
  // - Góc phải dưới: cụm cây vàng rực (PAL.flowerYellow & PAL.rubikY)
  for (const [u, v, s] of [[18.5, 16.5, 1.32], [22.5, 13.5, 1.15], [25.0, 18.5, 1.1], [14.5, 22.0, 1.02], [21.0, 22.0, 1.08]]) {
    addTree(u, v, 'round', PAL.flowerYellow.hex, s);
  }
  // - Giữa phải: cây cam lớn (PAL.rubikO)
  for (const [u, v, s] of [[25.5, 2.5, 1.35], [28.0, 6.0, 1.08], [23.0, -11.0, 1.1], [27.0, -4.0, 1.05]]) {
    addTree(u, v, 'round', PAL.rubikO.hex, s);
  }
  // - Thông xanh & cây lá xanh rải quanh hai bên + hậu cảnh (~58% tổng số cây)
  const greenSpecs = [
    [-23, 18, 1.15, 'pine'], [-27, 8, 1.1, 'pine'], [-22, -4, 1.05, 'pine'], [-18, -16, 1.15, 'pine'],
    [16, -22, 1.1, 'pine'], [26, -15, 1.15, 'pine'], [29, -5, 1.1, 'pine'], [20, 9, 1.05, 'pine'],
    [-12, 23, 1.0, 'pine'], [10, 23, 1.0, 'pine'], [-31, 4, 1.1, 'pine'], [31, 12, 1.05, 'pine'],
    [-20, 22, 1.05, 'round'], [-16, -8, 1.0, 'round'], [25, -20, 1.05, 'round'], [12, -24, 1.0, 'round'],
    [-7, -25, 1.1, 'round'], [30, 19, 1.05, 'round'],
  ];
  for (const [u, v, s, tp] of greenSpecs) {
    addTree(u, v, tp, tp === 'pine' ? PAL.forest.hex : (Math.abs(u) % 2 ? PAL.leafD.hex : PAL.leaf.hex), s);
  }
  // - Vài điểm nhấn đỏ đất / cam nhạt (~9% đỏ đất, ~6% cam) rải phía sau & sườn đồi
  for (const [u, v, s, col] of [
    [-22, -17, 0.95, PAL.roofL.hex], [19, -18, 0.95, PAL.roofL.hex], [-14, 16, 0.9, PAL.rubikO.hex],
    [-26, -12, 0.92, PAL.roofL.hex], [27, -22, 0.95, PAL.flowerYellow.hex],
  ]) {
    addTree(u, v, 'round', col, s);
  }

  // Đá rêu trang trí
  for (let i = 0, n = 0; i < 100 && n < 20; i++) {
    const u = d.r2(-30, 30), v = d.r2(-22, 26);
    if (placeUV(u, v, 0.62, (x, z) => {
      const s = d.r2(0.4, 0.7), y = H(x, z) - 0.04;
      rock(b, x, y, z, s, i % 2 ? PAL.rock.hex : PAL.rockSea.hex, rnd() * 6.28);
      b.ball(0.28 * s, x + 0.1 * s, y + 0.42 * s, z, PAL.forest.hex, 1.4, 0.6, 1.2);
      ctx.colliders.push({ x, z, r: s * 0.95 });
    })) n++;
  }

  // 5) Mảng đảo rêu mặt đất (Batch polygonOffset, noCollide, không outline)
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
    [-6.2, -10.8, 2.4], [6.2, -10.8, 2.4], [-3.6, 5.0, 1.8], [3.6, 5.0, 1.8],
    [-12.5, 19.5, 3.6], [12.5, 19.5, 3.6], [-21, 12, 3.4], [18.5, 14.5, 3.6],
    [10.5, 23.5, 3.2], [-9.5, 24.5, 3.2], [22.5, 5.5, 3.2], [19.5, -8.5, 3.4],
    [-18.5, 4.5, 2.8], [-13.5, -8.5, 2.8], [7.5, -6.5, 2.5], [-24, -6, 3.2],
    [0, -21.5, 3.2], [15.5, -18.5, 3.0], [8.5, 8.2, 2.6], [-8.5, 12.2, 2.6],
  ]) {
    const [x, z] = W(u, v);
    if (H(x, z) > 0.4) {
      patchDisc(x, z, r, r * d.r2(0.78, 1.04), mossIslandCols[fernCenters.length % mossIslandCols.length], rnd() * 6.28);
      fernCenters.push([u, v, r]);
    }
  }
  for (let i = 0; i < 16; i++) {
    const u = d.r2(-34, 30), v = d.r2(-22, 26);
    if (dPath(u, v) < 1.7 || (Math.abs(u) < 6.4 && v > -9.5 && v < 3.2)) continue;
    const [x, z] = W(u, v);
    if (zenNoPlant(x, z, 1.5) || H(x, z) < 0.45) continue;
    const r = d.r2(2.0, 3.4);
    patchDisc(x, z, r, r * d.r2(0.75, 1.05), mossIslandCols[i % mossIslandCols.length], rnd() * 6.28);
    if (i < 10) fernCenters.push([u, v, r]);
  }
  for (const [u, v] of lampSpots.slice(0, 10)) {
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

  // 6) InstancedMeshes gọn (3 cây + 1 dương xỉ + 1 hoa dại = 5 InstancedMesh, tổng nhóm I-detail ≤ 8 mesh)
  const trIm = d.inst(forestTrunkGeo(), trunkItems, 2.0, { mat: matV() });
  if (trIm) trIm.name = 'I-detail-tree-trunk';
  const rcIm = d.inst(layeredCanopyGeo(), roundCanopy, 2.8, { mat: matV() });
  if (rcIm) rcIm.name = 'I-detail-tree-round';
  const pcIm = d.inst(pineCanopyGeo(), pineCanopy, 2.8, { mat: matV() });
  if (pcIm) pcIm.name = 'I-detail-tree-pine';

  // Dương xỉ tán rộng quanh chân đền, bậc thang, và các đảo rêu (gộp 1 InstancedMesh, 300 bụi)
  const fernItems = [];
  for (const [u, v, s] of [
    [-3.2, 2.4, 1.25], [3.2, 2.4, 1.25], [-3.6, 4.0, 1.15], [3.6, 4.0, 1.15],
    [-2.7, 5.2, 1.15], [2.7, 5.2, 1.15], [-5.2, 3.6, 1.25], [5.2, 3.6, 1.25],
    [-4.8, 2.2, 1.2], [-2.8, 22.8, 1.35], [2.8, 22.8, 1.35], [-3.1, 25.2, 1.3], [3.1, 25.2, 1.3],
  ]) {
    const [x, z] = W(u, v);
    if (d.free(x, z, 0.2)) {
      d.claim(x, z, 0.2);
      fernItems.push({ x, y: H(x, z) - 0.02, z, s, ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  for (const [cu, cv, cr] of fernCenters) {
    const count = 6 + Math.floor(rnd() * 4);
    for (let k = 0; k < count && fernItems.length < 300; k++) {
      const a = rnd() * 6.28, dist = rnd() * cr * 0.88;
      const u = cu + Math.cos(a) * dist, v = cv + Math.sin(a) * dist;
      if (clearUV(u, v, 0.2)) {
        const [x, z] = W(u, v);
        d.claim(x, z, 0.22);
        fernItems.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.95, 1.55), ry: rnd() * 6.28, col: '#ffffff' });
      }
    }
  }
  for (let i = 0; i < 420 && fernItems.length < 300; i++) {
    const u = d.r2(-35, 31), v = d.r2(-23, 27);
    if (clearUV(u, v, 0.22)) {
      const [x, z] = W(u, v);
      d.claim(x, z, 0.22);
      fernItems.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.85, 1.45), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const fIm = d.inst(broadFernGeo(), fernItems, 1.9, { mat: matV() });
  if (fIm) fIm.name = 'I-detail-fern-inst';

  const flowerItems = [];
  for (let i = 0; i < 480 && flowerItems.length < 160; i++) {
    const u = d.r2(-34, 30), v = d.r2(-22, 26);
    if (clearUV(u, v, 0.18)) {
      const [x, z] = W(u, v);
      flowerItems.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.85, 1.35), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const mIm = d.inst(wildFlowerGeo(), flowerItems, 1.2, { mat: matV() });
  if (mIm) mIm.name = 'I-detail-moss-flower';
}
