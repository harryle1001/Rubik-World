// detail/G-plus.js — Lớp chi tiết nâng cấp khu G (Học viện Hoa Phượng):
//  1) Đài phun nước 3 tầng nước xanh + thác nước đổ + viền đá + 5 bồn hoa ôm quanh
//  2) Nền đá lát ấm (không caro gắt), bó vỉa, phiến đá dạo, lối trước toà chính, đốm cỏ & cánh hoa rơi (Batch polygonOffset, noCollide, không outline)
//  3) Cờ phướn đôi dọc đường, dây cờ & lồng đèn màu giăng dọc lối & đường ngang, ghế gỗ, 3 giá xe đạp có 4 xe đạp màu
//  4) Áo mặt tiền (InstancedMesh khung cửa sổ + kính tối cho toà chính/nội trú/thư viện, sống mái ngói, riềm cờ dưới mái thư viện tròn)
//  5) Phượng tán dù nhiều tầng InstancedMesh (~65% đỏ san hô/ngói, ~25% cam, ~10% xanh lá), bụi hoa & cỏ cụm InstancedMesh (có itemR)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { toon } from '../style.js';
import { PAL, matV, shade } from '../sample/palette.js';
import { C, tuftGeo, cached } from './kit-n2.js';

const COL_WATER = shade('rubikB', 1.38).getStyle();
const COL_WATER_L = PAL.glass.hex;
const COL_GLASS_DARK = shade('glass', 0.42).getStyle();
const COL_FOAM = PAL.flowerWhite.hex;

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

// Thân cây phượng chạc chữ V (InstancedMesh, không outline để giảm tam giác)
const phuongTrunkGeo = () => cached('g-phuong-trunk-v1', () => makeColoredGeo([
  [new THREE.CylinderGeometry(0.18, 0.28, 2.1, 6), PAL.woodD.hex, 0, 1.05, 0],
  [new THREE.CylinderGeometry(0.09, 0.14, 1.4, 5), PAL.woodD.hex, 0.42, 2.2, 0.12, 0, 0, -0.48],
  [new THREE.CylinderGeometry(0.09, 0.14, 1.35, 5), PAL.woodD.hex, -0.38, 2.15, -0.25, 0.28, 0, 0.46],
  [new THREE.CylinderGeometry(0.08, 0.13, 1.3, 5), PAL.woodD.hex, -0.1, 2.2, 0.4, -0.42, 0, 0.12],
]));

// Tán phượng dù rộng dẹt 3 tầng (màu đỉnh trắng để nhân với màu tán từng cây + điểm nhấn lá xanh dưới tán)
const phuongCanopyGeo = () => cached('g-phuong-canopy-v1', () => makeColoredGeo([
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', 0, 3.25, 0, 0, 0, 0, 2.15, 0.68, 2.0],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', 1.15, 3.0, 0.45, 0, 0.5, 0, 1.38, 0.56, 1.32],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', -1.05, 3.05, -0.5, 0, 1.2, 0, 1.35, 0.54, 1.28],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', -0.2, 2.95, 1.05, 0, 2.1, 0, 1.24, 0.50, 1.20],
  [new THREE.IcosahedronGeometry(0.65, 0), PAL.leaf.hex, 0.35, 2.65, -0.35, 0, 0, 0, 1.2, 0.55, 1.2],
]));

// Cụm hoa nhỏ cho bồn hoa (InstancedMesh Icosahedron dẹt mềm mại — không cần outline)
const bedFlowerGeo = () => cached('g-bed-flower-v2', () =>
  new THREE.IcosahedronGeometry(0.16, 0).scale(1.18, 0.68, 1.18)
);

// Áo cửa sổ vòm khung kem + kính tối (InstancedMesh bám sát tường)
const windowOverlayGeo = () => cached('g-win-overlay-v3', () => makeColoredGeo([
  [new THREE.BoxGeometry(1.02, 1.25, 0.08), PAL.stoneCreamL.hex, 0, -0.05, 0],
  [new THREE.CylinderGeometry(0.51, 0.51, 0.08, 8, 1, false, 0, Math.PI), PAL.stoneCreamL.hex, 0, 0.57, 0, Math.PI / 2, 0, Math.PI / 2],
  [new THREE.BoxGeometry(0.74, 1.02, 0.09), COL_GLASS_DARK, 0, -0.06, 0.015],
  [new THREE.CylinderGeometry(0.37, 0.37, 0.09, 8, 1, false, 0, Math.PI), COL_GLASS_DARK, 0, 0.45, 0.015, Math.PI / 2, 0, Math.PI / 2],
  [new THREE.BoxGeometry(1.12, 0.12, 0.14), PAL.stoneWarmD.hex, 0, -0.70, 0.03],
]));

// Cụm bụi hoa nhiều màu (InstancedMesh)
const flowerBushGeo = () => cached('g-flower-bush-v4', () => makeColoredGeo([
  [new THREE.IcosahedronGeometry(0.32, 0), PAL.leaf.hex, 0, 0.22, 0, 0, 0, 0, 1.3, 0.82, 1.2],
  [new THREE.IcosahedronGeometry(0.24, 0), PAL.leafD.hex, 0.24, 0.18, 0.14, 0, 0, 0, 1.1, 0.78, 1.05],
  [new THREE.IcosahedronGeometry(0.22, 0), PAL.grass.hex, -0.22, 0.18, -0.12, 0, 0, 0, 1.05, 0.75, 1.05],
  [new THREE.OctahedronGeometry(0.095, 0), PAL.flowerRed.hex, 0.05, 0.44, 0.08],
  [new THREE.OctahedronGeometry(0.085, 0), PAL.flowerYellow.hex, -0.14, 0.40, 0.14],
  [new THREE.OctahedronGeometry(0.085, 0), PAL.flowerPink.hex, 0.20, 0.38, -0.06],
  [new THREE.OctahedronGeometry(0.08, 0), PAL.flowerWhite.hex, -0.06, 0.42, -0.16],
]));

// Đài phun nước 3 tầng xanh mát (đặt khớp lên đài cũ ở Y+0.6, Y+1.75, Y+2.62 để không bị chìm)
function addFountain3Tier(b, cx, Y, fz) {
  const ring = (rIn, rOut, h, y0, col, seg = 16) => {
    for (let i = 0; i < seg; i++) {
      const a = (i + 0.5) / seg * Math.PI * 2, rm = (rIn + rOut) * 0.5;
      const w = (rOut - rIn), len = 2 * rm * Math.sin(Math.PI / seg) + 0.06;
      b.box(w, h, len, cx + Math.cos(a) * rm, y0, fz + Math.sin(a) * rm, col, -a);
    }
  };
  // Bậc đế & thành bể tầng 1 (che đĩa xám Y+0.60)
  b.cyl(4.05, 4.18, 0.2, cx, Y, fz, PAL.stoneWarmL.hex, 16);
  ring(3.25, 3.75, 0.28, Y + 0.58, PAL.stoneCreamL.hex, 16);
  b.cyl(3.28, 3.28, 0.06, cx, Y + 0.70, fz, COL_WATER, 16);
  b.cyl(2.4, 2.4, 0.04, cx, Y + 0.74, fz, COL_WATER_L, 14);
  // Tầng 2 (trên đĩa Y+1.75)
  ring(1.22, 1.54, 0.22, Y + 1.72, PAL.stoneCreamL.hex, 12);
  b.cyl(1.26, 1.26, 0.06, cx, Y + 1.82, fz, COL_WATER_L, 12);
  // Tầng 3 (trên đĩa Y+2.62) + đỉnh đá kem + tia nước xanh gọn trong lòng tầng 2
  ring(0.50, 0.72, 0.16, Y + 2.60, PAL.stoneCreamL.hex, 10);
  b.cyl(0.52, 0.52, 0.05, cx, Y + 2.68, fz, COL_WATER_L, 10);
  b.cone(0.30, 1.05, cx, Y + 2.65, fz, PAL.stoneCream.hex, 8);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28;
    b.cone(0.10, 0.45, cx + Math.cos(a) * 0.88, Y + 1.82, fz + Math.sin(a) * 0.88, COL_WATER_L, 6);
  }
  // 4 dải thác nước xanh + bọt trắng đổ từ tầng 3 → tầng 2 → tầng 1
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4, ca = Math.cos(a), sa = Math.sin(a);
    b.box(0.36, 0.88, 0.08, cx + ca * 0.68, Y + 1.82, fz + sa * 0.68, COL_WATER_L, -a + Math.PI / 2, -0.14);
    b.box(0.58, 1.12, 0.10, cx + ca * 1.52, Y + 0.72, fz + sa * 1.52, COL_WATER, -a + Math.PI / 2, -0.12);
    b.cyl(0.36, 0.42, 0.06, cx + ca * 1.68, Y + 0.73, fz + sa * 1.68, COL_FOAM, 8);
  }
}

// Bồn hoa khung gỗ + đất + thảm lá (hoa sẽ rải bằng InstancedMesh bedFlowerGeo)
function flowerBedBase(b, flowerPts, x, y, z, ry, w, dLen, cols) {
  b.group(x, y, z, ry, () => {
    b.box(w, 0.36, dLen, 0, 0, 0, C.woodD);
    b.box(w - 0.22, 0.08, dLen - 0.22, 0, 0.34, 0, C.soil);
    b.box(w - 0.28, 0.16, dLen - 0.28, 0, 0.40, 0, PAL.leaf.hex);
  });
  const nu = Math.max(3, Math.floor((w - 0.32) / 0.42)), nv = Math.max(2, Math.floor((dLen - 0.3) / 0.38));
  const cr = Math.cos(ry), sr = Math.sin(ry);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const lu = (i - (nu - 1) / 2) * 0.42, lv = (j - (nv - 1) / 2) * 0.38;
      flowerPts.push({
        x: x + lu * cr + lv * sr,
        y: y + 0.58 + ((i + j) % 2) * 0.06,
        z: z - lu * sr + lv * cr,
        s: 0.9 + ((i + j) % 3) * 0.14,
        ry: (i * 1.3 + j * 0.7) % 6.28,
        col: cols[(i * 3 + j) % cols.length],
      });
    }
  }
}

function woodBench(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    for (const s of [-0.72, 0.72]) b.box(0.1, 0.42, 0.48, s, 0, 0, C.woodD);
    b.box(1.8, 0.08, 0.52, 0, 0.4, 0, C.wood);
    b.box(1.8, 0.34, 0.08, 0, 0.52, -0.22, C.wood, 0, -0.15);
    for (const s of [-0.72, 0.72]) b.box(0.08, 0.42, 0.08, s, 0.46, -0.22, C.iron);
  });
}

// Giá để xe đạp có 4 xe đạp màu (đỏ, xanh lá, vàng, xanh dương — khớp concept ground)
function bikeRackWithBikes(b, x, y, z, ry) {
  const bikeCols = [C.red, PAL.rubikG.hex, C.yellow, C.blue];
  b.group(x, y, z, ry, () => {
    b.box(4.0, 0.08, 0.62, 0, 0, 0, C.white);
    for (let i = 0; i < 6; i++) b.push(new THREE.TorusGeometry(0.32, 0.04, 4, 8, Math.PI), C.blue, -1.6 + i * 0.64, 0.04, 0, 0, 0, 0, 1, 1.15, 1);
    for (let i = 0; i < 4; i++) {
      const bx = -1.44 + i * 0.96, col = bikeCols[i];
      b.push(new THREE.TorusGeometry(0.28, 0.05, 5, 10), C.iron, bx, 0.32, -0.35, Math.PI / 2);
      b.push(new THREE.TorusGeometry(0.28, 0.05, 5, 10), C.iron, bx, 0.32, 0.45, Math.PI / 2);
      b.box(0.08, 0.08, 0.85, bx, 0.56, 0.05, col, 0, 0.18);
      b.box(0.46, 0.06, 0.06, bx, 0.82, 0.32, C.iron);
      b.box(0.18, 0.07, 0.22, bx, 0.7, -0.2, C.woodD);
    }
  });
}

// Cột đèn + xà ngang + cặp cờ phướn đuôi nheo đứng (xanh dương + đỏ/vàng) như concept
function twinBannerPost(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.cyl(0.06, 0.09, 3.6, 0, 0, 0, C.iron, 6);
    b.box(1.5, 0.06, 0.06, 0, 3.15, 0, C.iron);
    b.ball(0.16, 0, 3.72, 0, PAL.lampGlow.hex);
    b.cone(0.24, 0.2, 0, 3.85, 0, C.iron, 6);
    // 2 cờ rủ dọc hai bên
    b.box(0.48, 1.25, 0.04, -0.44, 1.85, 0, PAL.rubikB.hex);
    b.box(0.48, 1.25, 0.04, 0.44, 1.85, 0, PAL.flowerRed.hex);
    b.box(0.14, 1.15, 0.045, 0.44, 1.90, 0, PAL.flowerYellow.hex);
  });
}

// Dây cờ tam giác + đèn lồng tròn màu giăng giữa 2 điểm (cao y1..y2, võng giữa)
function festivalString(b, x1, y1, z1, x2, y2, z2, n = 9) {
  const cols = [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.rubikB.hex, PAL.flowerPink.hex, PAL.rubikO.hex];
  const L = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1);
  const seg = L / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, sag = Math.sin(t * Math.PI) * 0.52;
    const mx = x1 + (x2 - x1) * t, mz = z1 + (z2 - z1) * t, my = y1 + (y2 - y1) * t - sag;
    b.box(0.03, 0.03, seg + 0.06, mx, my, mz, C.iron, ry);
    const col = cols[i % cols.length];
    if (i % 2 === 0) {
      b.push(new THREE.OctahedronGeometry(0.17, 0), col, mx, my - 0.18, mz);
    } else {
      b.push(new THREE.ConeGeometry(0.18, 0.42, 3).rotateX(Math.PI), col, mx, my - 0.24, mz, ry, 0, 0, 1, 1, 0.2);
    }
  }
}

export function addGPlus(ctx, d, ex, info) {
  const { b, rnd, H } = d;
  const [x0, z0, x1, z1] = info.R;
  const { cx, cz, mz, fz } = info;
  const baseY = ex.Y ?? H(cx, cz);
  const Y = (x, z) => H(x, z);
  const gy = (x, z) => Math.max(H(x, z), baseY) + 0.028;

  const libX = x1 - 18, libZ = cz - 14;
  const nearDoor = (x, z, r) => {
    if (Math.abs(x - cx) < 6.8 + r && z > cz + 1 && z < mz - 1) return true;
    if (Math.hypot(x - libX, z - libZ) < 8.4 + r) return true;
    if (Math.abs(x - (x0 + 14)) < 11.2 + r && z > cz + 10 && z < cz + 21) return true;
    if (z > z1 - 13 && z < z1 - 2) return true;
    if (x > x0 + 2 && x < x0 + 24 && z > cz - 28 && z < cz - 7) return true;
    return false;
  };
  const canPlace = (x, z, r) => !nearDoor(x, z, r) && d.free(x, z, r);

  // 1) Đài phun nước 3 tầng xanh + 5 bồn hoa ôm sát chân đài
  const fyBase = Y(cx, fz);
  addFountain3Tier(b, cx, fyBase, fz);

  const flowerPts = [];
  const mixColors = [
    [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.flowerPink.hex, PAL.flowerWhite.hex],
    [PAL.flowerPink.hex, PAL.flowerYellow.hex, PAL.rubikB.hex, PAL.flowerWhite.hex],
    [PAL.roofL.hex, PAL.flowerYellow.hex, PAL.flowerRed.hex, PAL.flowerPink.hex],
  ];
  // Bồn hoa ôm 4 góc chéo quanh chân đài phun (chừa thẳng 4 lối đi bắc/nam/đông/tây)
  for (const a of [0.72, 2.35, 3.85, 5.45]) {
    const bx = cx + Math.cos(a) * 4.55, bz = fz + Math.sin(a) * 4.55;
    flowerBedBase(b, flowerPts, bx, Y(bx, bz) - 0.02, bz, -a + Math.PI / 2, 2.5, 0.92, mixColors[Math.round(a * 2) % 3]);
  }

  // 2) Bồn hoa gọn dọc sân trước, dọc đường ngang, chân toà chính & thư viện (thay các bồn vuông lơ lửng)
  const bedPlacements = [
    [cx + 10.2, fz + 4.2, 0.0, 3.6, 0.98],
    [cx + 6.2, fz - 4.2, 0.0, 3.4, 0.98],
    [cx - 6.8, fz - 4.2, 0.0, 3.4, 0.98],
    [cx + 19.5, fz + 4.0, 0.0, 3.8, 1.0],
    [cx - 18.5, fz + 4.0, 0.0, 3.8, 1.0],
    [cx + 27.0, fz - 4.0, 0.0, 3.8, 1.0],
    [cx - 13.0, mz - 0.6, 0.0, 4.2, 1.15],
    [cx + 13.0, mz - 0.6, 0.0, 4.2, 1.15],
    [cx - 19.0, mz + 10.5, Math.PI / 2, 4.6, 1.2],
    [x0 + 26.5, mz + 2.0, Math.PI / 2, 4.2, 1.1],
  ];
  bedPlacements.forEach(([bx, bz, ry, w, dLen], idx) => {
    if (d.free(bx, bz, 0.95)) {
      d.claim(bx, bz, 0.95);
      flowerBedBase(b, flowerPts, bx, Y(bx, bz) - 0.02, bz, ry, w, dLen, mixColors[idx % 3]);
    }
  });

  // 3) Giá xe đạp có 4 xe đạp màu (vị trí nổi bật bên phải bồn hoa sân trước + cạnh thư viện/nội trú)
  for (const [rx, rz, ry] of [[cx + 8.8, fz + 8.4, -0.28], [cx + 25.5, fz + 4.6, 0.0], [cx - 15.2, fz + 5.2, -0.08]]) {
    if (canPlace(rx, rz, 1.5)) {
      d.claim(rx, rz, 1.5);
      bikeRackWithBikes(b, rx, Y(rx, rz), rz, ry);
    }
  }

  // 4) Cờ phướn đôi dọc đường & ghế gỗ công viên dọc lối đi
  for (const [bx, bz, ry] of [
    [cx + 6.4, fz - 6.8, 0.0], [cx - 6.4, fz - 6.8, Math.PI],
    [cx + 5.4, fz + 3.2, 0.0], [cx + 18.5, fz - 3.3, 0.0], [cx + 18.5, fz + 3.3, 0.0],
    [cx - 15.0, fz - 3.3, 0.0], [cx + 6.4, z0 + 11, 0.0], [cx - 6.4, z0 + 11, Math.PI],
  ]) {
    if (d.free(bx, bz, 0.45)) {
      d.claim(bx, bz, 0.45);
      twinBannerPost(b, bx, Y(bx, bz), bz, ry);
    }
  }
  for (const [bx, bz, ry] of [
    [cx + 14.5, fz - 3.7, 0.0], [cx + 23.5, fz - 3.7, 0.0], [cx + 23.5, fz + 3.7, Math.PI],
    [cx - 14.5, fz - 3.7, 0.0], [cx - 14.5, fz + 3.7, Math.PI],
    [cx + 5.3, fz - 12.5, -Math.PI / 2], [cx - 5.3, fz - 12.5, Math.PI / 2],
  ]) {
    if (canPlace(bx, bz, 0.85)) {
      d.claim(bx, bz, 0.85);
      woodBench(b, bx, Y(bx, bz), bz, ry);
    }
  }

  // Cờ dây & lồng đèn màu giăng dọc lối chính và đường ngang hướng về thư viện (nhìn rõ từ ground & top)
  const stringLinks = [
    [cx + 6.4, fz - 6.8, cx + 18.5, fz - 3.3],
    [cx + 18.5, fz - 3.3, cx + 31.0, fz - 3.8],
    [cx + 5.4, fz + 3.2, cx + 18.5, fz + 3.3],
    [cx + 18.5, fz + 3.3, cx + 31.0, fz + 3.8],
    [cx - 6.4, fz - 6.8, cx - 15.0, fz - 3.3],
    [cx + 6.4, z0 + 11, cx + 6.4, fz - 6.8],
    [cx - 6.4, z0 + 11, cx - 6.4, fz - 6.8],
  ];
  for (const [ax, az, bx, bz] of stringLinks) {
    festivalString(b, ax, Y(ax, az) + 3.1, az, bx, Y(bx, bz) + 3.1, bz, 8);
  }

  // 5) Áo mặt tiền cho thư viện tròn, toà chính & nhà nội trú (khớp concept, không đổi khối gốc)
  // 5a. Thư viện tròn (r = 6, tâm libX, libZ, mái dome từ Y+4,7 cao 3,6): 8 gân mái bám mặt cong, dây cờ dưới mái + 12 khung cửa kính tối
  const libY = Y(libX, libZ);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    for (const [r0, r1] of [[1.0, 3.0], [3.0, 4.9], [4.9, 6.28]]) {
      const y0 = libY + 4.72 + 3.6 * Math.sqrt(Math.max(0.02, 1 - (r0 / 6.55) ** 2));
      const y1 = libY + 4.72 + 3.6 * Math.sqrt(Math.max(0.0, 1 - (r1 / 6.55) ** 2));
      const rm = (r0 + r1) * 0.5, ym = (y0 + y1) * 0.5;
      const segL = Math.hypot(r1 - r0, y1 - y0) + 0.08, pitch = Math.atan2(y0 - y1, r1 - r0);
      b.box(0.22, 0.16, segL, libX + ca * rm, ym - 0.04, libZ + sa * rm, PAL.roofD.hex, -a + Math.PI / 2, pitch);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, a2 = (i + 1) * Math.PI / 8;
    const xA = libX + Math.cos(a) * 6.26, zA = libZ + Math.sin(a) * 6.26;
    const xB = libX + Math.cos(a2) * 6.26, zB = libZ + Math.sin(a2) * 6.26;
    festivalString(b, xA, libY + 4.55, zA, xB, libY + 4.55, zB, 2);
  }
  const winItems = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.26;
    winItems.push({ x: libX + Math.cos(a) * 6.04, y: libY + 1.55, z: libZ + Math.sin(a) * 6.04, s: 1.08, ry: Math.PI / 2 - a });
  }
  // 5b. Sống mái ngói đúng cao độ nóc + khung cửa sổ kính tối cho toà chính (cx, mz), 2 cánh & nhà nội trú
  const mainY = Y(cx, mz);
  for (const s of [-1, 1]) b.box(2.6, 0.22, 0.26, cx + s * 12.5, mainY + 11.75, mz + 7, PAL.roofD.hex);
  const dormY = Y(x0 + 14, cz + 16);
  b.box(12.2, 0.22, 0.26, x0 + 14, dormY + 8.82, cz + 16, PAL.roofD.hex);
  // Khung cửa kính tối khớp vị trí cửa sổ trên tường phía bắc toà chính & cánh đông
  for (const u of [-8.2, -6.1, 6.5, 8.6]) {
    winItems.push({ x: cx + u, y: mainY + 1.66, z: mz - 4.56, s: 1.0, ry: Math.PI });
    winItems.push({ x: cx + u, y: mainY + 4.94, z: mz - 4.56, s: 1.0, ry: Math.PI });
  }
  for (const v of [2.8, 4.9, 7.0, 9.1, 11.2]) {
    winItems.push({ x: cx + 19.06, y: mainY + 1.66, z: mz + v, s: 1.0, ry: Math.PI / 2 });
    winItems.push({ x: cx + 19.06, y: mainY + 4.94, z: mz + v, s: 1.0, ry: Math.PI / 2 });
  }
  // Cửa đôi gỗ tại sảnh toà chính
  b.box(1.8, 2.5, 0.14, cx, mainY + 0.45, mz - 4.56, PAL.woodD.hex);
  b.box(1.5, 2.3, 0.16, cx, mainY + 0.45, mz - 4.58, PAL.wood.hex);

  // 6) Nền đá lát ấm + lối dạo quanh toà chính + đốm cỏ & cánh hoa rơi (1 mesh, polygonOffset, noCollide, không outline)
  const gBatch = new Batch('G-grass-ground');
  const flatBox = (x, z, w, dLen, col, dy = 0, ry = 0) => {
    gBatch.push(new THREE.BoxGeometry(w, 0.036, dLen), col, x, gy(x, z) + dy, z, ry);
  };
  const warmCols = [PAL.stoneCream.hex, PAL.stoneCreamD.hex, PAL.path.hex, PAL.stoneWarmL.hex];
  const warmRoad = (rx, rz, w, dLen) => {
    flatBox(rx, rz, w, dLen, PAL.stoneCreamD.hex, 0.002, 0);
    if (dLen >= w) {
      flatBox(rx - w / 2 - 0.18, rz, 0.36, dLen, PAL.stoneWarmD.hex, 0.004, 0);
      flatBox(rx + w / 2 + 0.18, rz, 0.36, dLen, PAL.stoneWarmD.hex, 0.004, 0);
    } else {
      flatBox(rx, rz - dLen / 2 - 0.18, w, 0.36, PAL.stoneWarmD.hex, 0.004, 0);
      flatBox(rx, rz + dLen / 2 + 0.18, w, 0.36, PAL.stoneWarmD.hex, 0.004, 0);
    }
    const nu = Math.max(2, Math.floor(w / 1.9)), nv = Math.max(2, Math.floor(dLen / 1.9));
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        if ((i * 7 + j * 13) % 5 > 2) continue;
        const px = rx - w / 2 + 0.95 + i * 1.9 + (rnd() - 0.5) * 0.35;
        const pz = rz - dLen / 2 + 0.95 + j * 1.9 + (rnd() - 0.5) * 0.35;
        flatBox(px, pz, 0.9 + rnd() * 0.5, 0.8 + rnd() * 0.45, warmCols[(i + j) % 2 ? 0 : 2], 0.009, (rnd() - 0.5) * 0.12);
      }
    }
  };
  // Trục bắc–nam & đường ngang đông–tây (w = theo X, dLen = theo Z)
  warmRoad(cx, (z0 + 1.2 + fz - 7.6) / 2, 7.6, fz - 7.6 - (z0 + 1.2));
  warmRoad(cx, (fz + 7.6 + mz - 9.0) / 2, 7.6, mz - 9.0 - (fz + 7.6));
  warmRoad((x0 + 27 + cx - 8.2) / 2, fz, cx - 8.2 - (x0 + 27), 4.8);
  warmRoad((cx + 8.2 + x1 - 5) / 2, fz, x1 - 5 - (cx + 8.2), 4.8);
  // Lối đá dọc phía tây toà chính (giống concept top)
  warmRoad(x0 + 27.5, cz + 13.5, 4.2, 26.0);
  warmRoad((x0 + 27.5 + cx - 10) / 2, z1 - 3.5, cx - 10 - (x0 + 27.5), 3.6);
  // Sân tròn quanh đài phun (ấm áp, liền mạch)
  gBatch.push(new THREE.CylinderGeometry(8.4, 8.5, 0.036, 28), PAL.stoneCream.hex, cx, gy(cx, fz) + 0.004, fz);
  gBatch.push(new THREE.RingGeometry(8.15, 8.55, 28).rotateX(-Math.PI / 2), PAL.stoneWarmD.hex, cx, gy(cx, fz) + 0.025, fz);

  const patchDisc = (x, z, rx, rz, col, ry = 0, dy = 0) => {
    const g = new THREE.CylinderGeometry(1, 1.04, 0.035, 10);
    gBatch.push(g, col, x, gy(x, z) - 0.014 + dy, z, ry, 0, 0, rx, 1, rz);
  };
  const lawnCols = [PAL.grass.hex, PAL.meadow.hex, PAL.grassD.hex];
  for (let i = 0; i < 34; i++) {
    const px = cx + d.r2(-52, 52), pz = d.r2(z0 + 5, z1 - 7);
    if (Math.abs(px - cx) < 5.5 && pz < mz - 7) continue;
    if (Math.abs(pz - fz) < 4.0 && px > x0 + 25) continue;
    if (Math.hypot(px - cx, pz - fz) < 9.5) continue;
    if (px > x0 + 2 && px < x0 + 24 && pz > cz - 27 && pz < cz - 8) continue;
    patchDisc(px, pz, d.r2(2.8, 5.2), d.r2(2.2, 4.0), lawnCols[i % lawnCols.length], rnd() * 6.28);
  }

  // 7) Phượng tán dù InstancedMesh (~65% đỏ san hô/ngói, ~25% cam, ~10% xanh lá) — giữ sân tennis thoáng như concept
  const treeSpots = [
    [cx + 15, fz - 8.5], [cx + 22, fz - 9.5], [cx + 30, fz - 8.2], [cx + 36, fz - 6.8],
    [cx + 16, fz + 8.5], [cx + 23, fz + 9.8], [cx + 31, fz + 8.6], [cx + 25, cz + 17],
    [cx + 37, cz + 11], [x1 - 10, z0 + 9], [x1 - 7, cz - 2], [x1 - 9, cz + 4],
    [cx - 15, fz - 8.5], [cx - 23, fz - 9.2], [cx - 31, fz - 7.8], [cx - 21, z0 + 10],
    [cx - 15, fz + 8.2], [cx - 24, cz + 2], [cx - 25, cz + 14], [x0 + 11, cz + 5],
    [x0 + 34, z0 + 6], [x0 + 42, z0 + 5], [x0 + 28, z0 + 9], [cx + 11, z0 + 14],
  ];
  const canopyPal = [
    PAL.flowerRed.hex, PAL.roofL.hex, PAL.flowerRed.hex, PAL.roof.hex,
    PAL.flowerRed.hex, PAL.roofL.hex, PAL.flowerRed.hex,
    PAL.rubikO.hex, PAL.rubikO.hex, PAL.rubikO.hex,
    PAL.leaf.hex,
  ];
  const trunkItems = [], canopyItems = [];
  treeSpots.forEach(([tx, tz], idx) => {
    if (!canPlace(tx, tz, 2.0)) return;
    d.claim(tx, tz, 2.0);
    const s = 0.92 + (idx % 3) * 0.11, ry = rnd() * 6.28, y = Y(tx, tz) - 0.05;
    trunkItems.push({ x: tx, y, z: tz, s, ry, col: '#ffffff' });
    canopyItems.push({ x: tx, y, z: tz, s, ry, col: canopyPal[idx % canopyPal.length] });
    patchDisc(tx, tz, 1.45 * s, 1.45 * s, PAL.soil.hex, 0, 0.002);
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4 + tx, rr = d.r2(1.0, 2.5) * s;
      patchDisc(tx + Math.cos(a) * rr, tz + Math.sin(a) * rr, d.r2(0.18, 0.34), d.r2(0.15, 0.28), k % 3 ? PAL.flowerRed.hex : PAL.rubikO.hex, rnd() * 6.28, 0.005);
    }
  });

  const groundMat = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const groundMesh = gBatch.mesh(groundMat, false);
  if (groundMesh) {
    groundMesh.name = 'G-detail-grass-ground';
    groundMesh.userData.noCollide = true;
    d.group.add(groundMesh);
  }

  // InstancedMeshes có itemR để cắt xa tự động
  const trIm = d.inst(phuongTrunkGeo(), trunkItems, 2.2, { mat: matV() });
  if (trIm) trIm.name = 'G-detail-tree-trunk';
  const caIm = d.inst(phuongCanopyGeo(), canopyItems, 2.8, { mat: matV() });
  if (caIm) caIm.name = 'G-detail-tree-canopy';
  const bfIm = d.inst(bedFlowerGeo(), flowerPts, 0.4);
  if (bfIm) bfIm.name = 'G-detail-bed-flower';
  const wnIm = d.inst(windowOverlayGeo(), winItems, 1.2, { mat: matV() });
  if (wnIm) wnIm.name = 'G-detail-window';

  const bushItems = [], tuftItems = [];
  for (let i = 0; i < 380 && bushItems.length < 110; i++) {
    const bx = cx + d.r2(-52, 52), bz = d.r2(z0 + 4, z1 - 5);
    if (!nearDoor(bx, bz, 0.4) && d.free(bx, bz, 0.45)) {
      d.claim(bx, bz, 0.45);
      bushItems.push({ x: bx, y: Y(bx, bz) - 0.02, z: bz, s: d.r2(0.9, 1.45), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const bIm = d.inst(flowerBushGeo(), bushItems, 1.1, { mat: matV() });
  if (bIm) bIm.name = 'G-detail-flower-bush';

  for (let i = 0; i < 400 && tuftItems.length < 140; i++) {
    const tx = cx + d.r2(-53, 53), tz = d.r2(z0 + 4, z1 - 5);
    if (!nearDoor(tx, tz, 0.2) && d.free(tx, tz, 0.25)) {
      tuftItems.push({ x: tx, y: Y(tx, tz) - 0.02, z: tz, s: d.r2(0.75, 1.25), ry: rnd() * 6.28, col: i % 3 ? PAL.grass.hex : PAL.grassD.hex });
    }
  }
  const tIm = d.inst(tuftGeo(), tuftItems, 0.85);
  if (tIm) tIm.name = 'G-detail-grass-tuft';
}
