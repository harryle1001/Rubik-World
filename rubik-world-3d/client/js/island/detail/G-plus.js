// detail/G-plus.js — Lớp chi tiết nâng cấp khu G (Học viện Hoa Phượng):
//  1) Đài phun nước 3 tầng nước xanh sáng + thác nước + tia phun bọt trắng + 5 bồn hoa ôm quanh
//  2) Nền đá lát ấm phủ trọn caro xám + lối dạo phía tây toà nhà + đốm cỏ & cánh hoa (1 Batch polygonOffset, noCollide)
//  3) Cờ phướn đôi, dây cờ & lồng đèn màu, ghế gỗ, 3 giá xe đạp có 4 xe đạp đứng thẳng (Torus đúng trục YZ)
//  4) Áo mặt tiền đầy đủ (InstancedMesh cửa sổ khung kem + kính tối cho toà chính 4 mặt, nhà nội trú, biệt thự, thư viện tròn + chân tường xanh)
//  5) Phượng tán dù thẳng hàng ven đường (~60% đỏ san hô/ngói, ~25% cam, ~15% xanh lá), bụi hoa & cỏ cụm InstancedMesh (có itemR)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { toon } from '../style.js';
import { PAL, matV, shade } from '../sample/palette.js';
import { C, tuftGeo, cached } from './kit-n2.js';

const COL_WATER = shade('rubikB', 1.42).getStyle();
const COL_WATER_L = shade('glass', 1.18).getStyle();
const COL_GLASS_DARK = shade('glass', 0.42).getStyle();
const COL_FOAM = PAL.flowerWhite.hex;
const COL_PLINTH = shade('rubikB', 0.72).getStyle();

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

// Thân cây phượng chạc chữ V (InstancedMesh)
const phuongTrunkGeo = () => cached('g-phuong-trunk-v2', () => makeColoredGeo([
  [new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), PAL.woodD.hex, 0, 1.1, 0],
  [new THREE.CylinderGeometry(0.09, 0.14, 1.45, 5), PAL.woodD.hex, 0.44, 2.25, 0.12, 0, 0, -0.48],
  [new THREE.CylinderGeometry(0.09, 0.14, 1.4, 5), PAL.wood.hex, -0.40, 2.2, -0.25, 0.28, 0, 0.46],
  [new THREE.CylinderGeometry(0.08, 0.13, 1.35, 5), PAL.woodD.hex, -0.1, 2.25, 0.42, -0.42, 0, 0.12],
]));

// Tán phượng dù rộng dẹt nhiều khối + cụm lá xanh phụ dưới tán
const phuongCanopyGeo = () => cached('g-phuong-canopy-v2', () => makeColoredGeo([
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', 0, 3.35, 0, 0, 0, 0, 2.05, 0.66, 1.92],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', 1.1, 3.1, 0.42, 0, 0.5, 0, 1.32, 0.54, 1.28],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', -1.0, 3.12, -0.48, 0, 1.2, 0, 1.28, 0.52, 1.24],
  [new THREE.IcosahedronGeometry(1, 0), '#ffffff', -0.18, 3.02, 1.0, 0, 2.1, 0, 1.20, 0.48, 1.16],
  [new THREE.IcosahedronGeometry(0.62, 0), PAL.leaf.hex, 0.35, 2.7, -0.35, 0, 0, 0, 1.15, 0.5, 1.15],
]));

// Cụm hoa nhỏ tinh tế cho bồn hoa (không to như bi)
const bedFlowerGeo = () => cached('g-bed-flower-v3', () =>
  new THREE.IcosahedronGeometry(0.11, 0).scale(1.15, 0.72, 1.15)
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
  [new THREE.OctahedronGeometry(0.09, 0), PAL.flowerRed.hex, 0.05, 0.44, 0.08],
  [new THREE.OctahedronGeometry(0.08, 0), PAL.flowerYellow.hex, -0.14, 0.40, 0.14],
  [new THREE.OctahedronGeometry(0.08, 0), PAL.flowerPink.hex, 0.20, 0.38, -0.06],
  [new THREE.OctahedronGeometry(0.075, 0), PAL.flowerWhite.hex, -0.06, 0.42, -0.16],
]));

// Đài phun nước 3 tầng xanh mát (che trọn đĩa xám & 6 chóp xám của zone-extra bằng nước xanh + bọt trắng)
function addFountain3Tier(b, cx, Y, fz) {
  const ring = (rIn, rOut, h, y0, col, seg = 12) => {
    for (let i = 0; i < seg; i++) {
      const a = (i + 0.5) / seg * Math.PI * 2, rm = (rIn + rOut) * 0.5;
      const w = (rOut - rIn), len = 2 * rm * Math.sin(Math.PI / seg) + 0.08;
      b.box(w, h, len, cx + Math.cos(a) * rm, y0, fz + Math.sin(a) * rm, col, -a);
    }
  };
  // Tầng 1: bậc đế + thành bể đá kem sáng + mặt nước xanh rộng
  b.cyl(4.08, 4.22, 0.22, cx, Y, fz, PAL.stoneWarmL.hex, 14);
  ring(3.26, 3.84, 0.34, Y + 0.54, PAL.stoneCreamL.hex, 14);
  b.cyl(3.32, 3.32, 0.06, cx, Y + 0.72, fz, COL_WATER, 14);
  b.cyl(2.35, 2.35, 0.04, cx, Y + 0.76, fz, COL_WATER_L, 12);
  // Tầng 2: thành bể kem + nước xanh + 6 tia phun nước bọt trắng che gọn 6 chóp cũ
  ring(1.24, 1.58, 0.24, Y + 1.70, PAL.stoneCreamL.hex, 10);
  b.cyl(1.30, 1.30, 0.06, cx, Y + 1.84, fz, COL_WATER_L, 10);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28, ca = Math.cos(a), sa = Math.sin(a);
    b.cone(0.14, 0.65, cx + ca * 1.1, Y + 1.78, fz + sa * 1.1, COL_WATER_L, 6);
    b.ball(0.11, cx + ca * 1.1, Y + 2.40, fz + sa * 1.1, COL_FOAM, 1.0, 0.85, 1.0);
  }
  // Tầng 3 + chóp đá kem + tia nước đỉnh
  ring(0.52, 0.74, 0.18, Y + 2.58, PAL.stoneCreamL.hex, 8);
  b.cyl(0.54, 0.54, 0.05, cx, Y + 2.70, fz, COL_WATER_L, 8);
  b.cone(0.28, 1.06, cx, Y + 2.62, fz, PAL.stoneCream.hex, 8);
  b.ball(0.12, cx, Y + 3.68, fz, COL_FOAM);
  // 4 dải thác nước cong mềm + vũng bọt trắng
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4, ca = Math.cos(a), sa = Math.sin(a);
    b.box(0.42, 0.92, 0.10, cx + ca * 0.72, Y + 1.82, fz + sa * 0.72, COL_WATER_L, -a + Math.PI / 2, -0.18);
    b.box(0.68, 1.14, 0.12, cx + ca * 1.56, Y + 0.74, fz + sa * 1.56, COL_WATER, -a + Math.PI / 2, -0.16);
    b.cyl(0.44, 0.50, 0.07, cx + ca * 1.72, Y + 0.75, fz + sa * 1.72, COL_FOAM, 8);
  }
}

// Bồn hoa khung gỗ/đá ấm + thảm lá xanh dày + hoa nhỏ nhiều màu (bedFlowerGeo)
function flowerBedBase(b, flowerPts, x, y, z, ry, w, dLen, cols) {
  b.group(x, y, z, ry, () => {
    b.box(w, 0.36, dLen, 0, 0, 0, C.woodD);
    b.box(w - 0.18, 0.08, dLen - 0.18, 0, 0.32, 0, C.soil);
    b.box(w - 0.22, 0.18, dLen - 0.22, 0, 0.38, 0, PAL.leaf.hex);
  });
  const nu = Math.max(4, Math.floor((w - 0.26) / 0.28)), nv = Math.max(2, Math.floor((dLen - 0.24) / 0.28));
  const cr = Math.cos(ry), sr = Math.sin(ry);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      if ((i + j) % 5 === 0) continue;
      const lu = (i - (nu - 1) / 2) * 0.28, lv = (j - (nv - 1) / 2) * 0.28;
      flowerPts.push({
        x: x + lu * cr + lv * sr,
        y: y + 0.56 + ((i + j) % 3) * 0.04,
        z: z - lu * sr + lv * cr,
        s: 0.85 + ((i * 3 + j) % 3) * 0.14,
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

// Giá để xe đạp có 4 xe đạp đứng thẳng gọn gàng (Torus xoay ry = PI/2 đúng mặt phẳng YZ)
function bikeRackWithBikes(b, x, y, z, ry) {
  const bikeCols = [C.red, PAL.rubikG.hex, C.yellow, C.blue];
  b.group(x, y, z, ry, () => {
    b.box(4.0, 0.08, 0.64, 0, 0, 0, C.white);
    for (let i = 0; i < 6; i++) {
      b.push(new THREE.TorusGeometry(0.32, 0.038, 4, 8, Math.PI), C.blue, -1.6 + i * 0.64, 0.04, 0, Math.PI / 2, 0, 0, 1, 1.15, 1);
    }
    for (let i = 0; i < 4; i++) {
      const bx = -1.28 + i * 0.96, col = bikeCols[i];
      // 2 bánh xe tròn dựng thẳng dọc trục Z
      b.push(new THREE.TorusGeometry(0.26, 0.042, 4, 10), C.iron, bx, 0.28, -0.34, Math.PI / 2);
      b.push(new THREE.TorusGeometry(0.26, 0.042, 4, 10), C.iron, bx, 0.28, 0.42, Math.PI / 2);
      // Khung tam giác + phuộc trước + ghi-đông + yên
      b.box(0.06, 0.42, 0.06, bx, 0.28, -0.06, col, 0, -0.22);
      b.box(0.06, 0.06, 0.48, bx, 0.58, 0.08, col, 0, 0.06);
      b.box(0.05, 0.06, 0.48, bx, 0.40, 0.10, col, 0, -0.58);
      b.box(0.06, 0.56, 0.06, bx, 0.28, 0.34, col, 0, -0.24);
      b.box(0.44, 0.05, 0.05, bx, 0.80, 0.28, C.iron);
      b.box(0.16, 0.06, 0.22, bx, 0.68, -0.14, C.woodD);
    }
  });
}

// Cột đèn + xà ngang + cặp cờ phướn đuôi nheo đứng
function twinBannerPost(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.cyl(0.06, 0.09, 3.6, 0, 0, 0, C.iron, 6);
    b.box(1.5, 0.06, 0.06, 0, 3.15, 0, C.iron);
    b.ball(0.15, 0, 3.72, 0, PAL.lampGlow.hex);
    b.cone(0.22, 0.18, 0, 3.84, 0, C.iron, 6);
    b.box(0.46, 1.22, 0.04, -0.44, 1.85, 0, PAL.rubikB.hex);
    b.box(0.46, 1.22, 0.04, 0.44, 1.85, 0, PAL.flowerRed.hex);
    b.box(0.14, 1.12, 0.045, 0.44, 1.90, 0, PAL.flowerYellow.hex);
  });
}

// Dây cờ tam giác + đèn lồng màu (n ≤ 7 để giữ nhẹ tam giác tĩnh)
function festivalString(b, x1, y1, z1, x2, y2, z2, n = 6) {
  const cols = [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.rubikB.hex, PAL.flowerPink.hex, PAL.rubikO.hex];
  const L = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1);
  const seg = L / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, sag = Math.sin(t * Math.PI) * 0.38;
    const mx = x1 + (x2 - x1) * t, mz = z1 + (z2 - z1) * t, my = y1 + (y2 - y1) * t - sag;
    b.box(0.03, 0.03, seg + 0.06, mx, my, mz, C.iron, ry);
    const col = cols[i % cols.length];
    if (i % 2 === 0) {
      b.push(new THREE.OctahedronGeometry(0.16, 0), col, mx, my - 0.18, mz);
    } else {
      b.push(new THREE.ConeGeometry(0.16, 0.36, 3).rotateX(Math.PI), col, mx, my - 0.22, mz, ry, 0, 0, 1, 1, 0.2);
    }
  }
}

export function addGPlus(ctx, d, ex, info) {
  const { b, rnd, H } = d;
  const [x0, z0, x1, z1] = info.R;
  const { cx, cz, mz, fz } = info;
  const baseY = ex.Y ?? H(cx, cz);
  const Y = (x, z) => H(x, z);
  const gy = (x, z) => Math.max(H(x, z), baseY) + 0.045;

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
  for (const [idx, a] of [0.58, 1.78, 2.95, 4.25, 5.45].entries()) {
    const bx = cx + Math.cos(a) * 4.42, bz = fz + Math.sin(a) * 4.42;
    flowerBedBase(b, flowerPts, bx, Y(bx, bz) - 0.02, bz, -a + Math.PI / 2, 2.35, 0.88, mixColors[idx % 3]);
  }

  // 2) Bồn hoa gọn dọc sân trước, dọc đường ngang & chân toà nhà
  const bedPlacements = [
    [cx + 10.2, fz + 4.2, 0.0, 3.6, 0.98],
    [cx + 6.2, fz - 4.2, 0.0, 3.4, 0.98],
    [cx - 6.8, fz - 4.2, 0.0, 3.4, 0.98],
    [cx + 19.5, fz + 4.0, 0.0, 3.8, 1.0],
    [cx - 18.5, fz + 4.0, 0.0, 3.8, 1.0],
    [cx + 27.0, fz - 4.0, 0.0, 3.8, 1.0],
    [cx - 13.0, mz - 0.4, 0.0, 4.2, 1.1],
    [cx + 13.0, mz - 0.4, 0.0, 4.2, 1.1],
    [cx - 19.8, mz + 10.5, Math.PI / 2, 4.6, 1.15],
    [x0 + 25.4, mz + 2.0, Math.PI / 2, 4.2, 1.1],
  ];
  bedPlacements.forEach(([bx, bz, ry, w, dLen], idx) => {
    if (d.free(bx, bz, 0.95)) {
      d.claim(bx, bz, 0.95);
      flowerBedBase(b, flowerPts, bx, Y(bx, bz) - 0.02, bz, ry, w, dLen, mixColors[idx % 3]);
    }
  });

  // 3) Giá xe đạp có 4 xe đạp đứng thẳng (sân trước phải + đường ngang + nội trú)
  for (const [rx, rz, ry] of [[cx + 8.6, fz + 8.8, -0.22], [cx + 25.5, fz + 4.6, 0.0], [cx - 15.2, fz + 5.2, -0.08]]) {
    if (canPlace(rx, rz, 1.5)) {
      d.claim(rx, rz, 1.5);
      bikeRackWithBikes(b, rx, Y(rx, rz), rz, ry);
    }
  }

  // 4) Cờ phướn đôi dọc đường & ghế gỗ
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

  // Dây cờ & lồng đèn màu giăng dọc lối chính và đường ngang
  for (const [ax, az, bx, bz] of [
    [cx + 6.4, fz - 6.8, cx + 18.5, fz - 3.3],
    [cx + 18.5, fz - 3.3, cx + 31.0, fz - 3.8],
    [cx + 5.4, fz + 3.2, cx + 18.5, fz + 3.3],
    [cx + 18.5, fz + 3.3, cx + 31.0, fz + 3.8],
    [cx - 6.4, fz - 6.8, cx - 15.0, fz - 3.3],
    [cx + 6.4, z0 + 11, cx + 6.4, fz - 6.8],
    [cx - 6.4, z0 + 11, cx - 6.4, fz - 6.8],
  ]) {
    festivalString(b, ax, Y(ax, az) + 3.35, az, bx, Y(bx, bz) + 3.35, bz, 6);
  }

  // 5) Áo mặt tiền cho thư viện tròn, toà chính (4 mặt), nhà nội trú & 3 biệt thự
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
    festivalString(b, libX + Math.cos(a) * 6.26, libY + 4.55, libZ + Math.sin(a) * 6.26, libX + Math.cos(a2) * 6.26, libY + 4.55, libZ + Math.sin(a2) * 6.26, 2);
  }
  const winItems = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.26;
    winItems.push({ x: libX + Math.cos(a) * 6.04, y: libY + 1.55, z: libZ + Math.sin(a) * 6.04, s: 1.08, ry: Math.PI / 2 - a });
  }

  // Toà chính (cx, mz): mặt bắc, hai cánh đông/tây, mặt nam, chân tường xanh & sống mái
  const mainY = Y(cx, mz);
  for (const s of [-1, 1]) {
    b.box(2.6, 0.22, 0.26, cx + s * 12.5, mainY + 11.75, mz + 7, PAL.roofD.hex);
    b.box(13.2, 0.44, 0.12, cx + s * 12.5, mainY, mz + 1.46, COL_PLINTH);
    b.box(0.12, 0.44, 11.2, cx + s * 19.04, mainY, mz + 7, COL_PLINTH);
    b.box(13.2, 0.44, 0.12, cx + s * 12.5, mainY, mz + 12.54, COL_PLINTH);
    for (const u of [8.6, 12.5, 16.4]) {
      winItems.push({ x: cx + s * u, y: mainY + 1.66, z: mz + 1.44, s: 1.0, ry: Math.PI });
      winItems.push({ x: cx + s * u, y: mainY + 4.94, z: mz + 1.44, s: 1.0, ry: Math.PI });
      winItems.push({ x: cx + s * u, y: mainY + 1.66, z: mz + 12.56, s: 1.0, ry: 0 });
      winItems.push({ x: cx + s * u, y: mainY + 4.94, z: mz + 12.56, s: 1.0, ry: 0 });
    }
  }
  for (const u of [-8.2, -6.1, 6.5, 8.6]) {
    winItems.push({ x: cx + u, y: mainY + 1.66, z: mz - 4.56, s: 1.0, ry: Math.PI });
    winItems.push({ x: cx + u, y: mainY + 4.94, z: mz - 4.56, s: 1.0, ry: Math.PI });
  }
  for (const v of [2.8, 4.9, 7.0, 9.1, 11.2]) {
    winItems.push({ x: cx + 19.06, y: mainY + 1.66, z: mz + v, s: 1.0, ry: Math.PI / 2 });
    winItems.push({ x: cx + 19.06, y: mainY + 4.94, z: mz + v, s: 1.0, ry: Math.PI / 2 });
    winItems.push({ x: cx - 19.06, y: mainY + 1.66, z: mz + v, s: 1.0, ry: -Math.PI / 2 });
    winItems.push({ x: cx - 19.06, y: mainY + 4.94, z: mz + v, s: 1.0, ry: -Math.PI / 2 });
  }
  b.box(1.8, 2.5, 0.14, cx, mainY + 0.45, mz - 4.56, PAL.woodD.hex);
  b.box(1.5, 2.3, 0.16, cx, mainY + 0.45, mz - 4.58, PAL.wood.hex);

  // Nhà nội trú (x0 + 14, cz + 16, w=20, d=8, h=5.2): cửa sổ 3 mặt + chân tường xanh + sống mái
  const dormX = x0 + 14, dormZ = cz + 16, dormY = Y(dormX, dormZ);
  b.box(12.2, 0.22, 0.26, dormX, dormY + 8.82, dormZ, PAL.roofD.hex);
  b.box(20.1, 0.42, 0.12, dormX, dormY, dormZ - 4.04, COL_PLINTH);
  b.box(0.12, 0.42, 8.1, dormX + 10.04, dormY, dormZ, COL_PLINTH);
  for (const dx of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) {
    winItems.push({ x: dormX + dx, y: dormY + 1.6, z: dormZ - 4.06, s: 0.92, ry: Math.PI });
    winItems.push({ x: dormX + dx, y: dormY + 3.7, z: dormZ - 4.06, s: 0.85, ry: Math.PI });
  }
  for (const dz of [-2.0, 2.0]) {
    winItems.push({ x: dormX + 10.06, y: dormY + 1.6, z: dormZ + dz, s: 0.92, ry: Math.PI / 2 });
    winItems.push({ x: dormX - 10.06, y: dormY + 1.6, z: dormZ + dz, s: 0.92, ry: -Math.PI / 2 });
  }

  // Các biệt thự mái cam phía nam (x0 + 8 + k*12.5, vz = z1 - 6.5, w=7.5, d=6)
  for (let x = x0 + 8; x < x1 - 4; x += 12.5) {
    if (Math.abs(x - cx) < 24) continue;
    const vz = z1 - 6.5, vy = Y(x, vz);
    b.box(7.6, 0.38, 0.12, x, vy, vz - 3.04, COL_PLINTH);
    for (const dx of [-2.1, 2.1]) {
      winItems.push({ x: x + dx, y: vy + 1.55, z: vz - 3.06, s: 0.88, ry: Math.PI });
      winItems.push({ x: x + dx, y: vy + 3.45, z: vz - 3.06, s: 0.82, ry: Math.PI });
    }
    winItems.push({ x: x + 3.81, y: vy + 1.55, z: vz, s: 0.88, ry: Math.PI / 2 });
    winItems.push({ x: x - 3.81, y: vy + 1.55, z: vz, s: 0.88, ry: -Math.PI / 2 });
  }

  // 6) Nền đá lát ấm + lối dạo quanh toà chính & nhà nội trú + đốm cỏ & cánh hoa (1 mesh, polygonOffset, noCollide)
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
  warmRoad(cx, (z0 + 1.2 + fz - 7.6) / 2, 7.8, fz - 7.6 - (z0 + 1.2));
  warmRoad(cx, (fz + 7.6 + mz - 9.0) / 2, 7.8, mz - 9.0 - (fz + 7.6));
  warmRoad((x0 + 27 + cx - 8.2) / 2, fz, cx - 8.2 - (x0 + 27), 5.0);
  warmRoad((cx + 8.2 + x1 - 5) / 2, fz, x1 - 5 - (cx + 8.2), 5.0);
  // Lối đá phía tây toà chính & nối trước biệt thự (khớp concept top)
  warmRoad(x0 + 27.5, cz + 13.5, 4.4, 27.0);
  warmRoad((x0 + 8 + cx - 12) / 2, z1 - 12.2, cx - 12 - (x0 + 8), 3.6);
  gBatch.push(new THREE.CylinderGeometry(8.4, 8.5, 0.036, 24), PAL.stoneCream.hex, cx, gy(cx, fz) + 0.004, fz);
  gBatch.push(new THREE.RingGeometry(8.15, 8.55, 24).rotateX(-Math.PI / 2), PAL.stoneWarmD.hex, cx, gy(cx, fz) + 0.025, fz);

  const patchDisc = (x, z, rx, rz, col, ry = 0, dy = 0) => {
    const g = new THREE.CylinderGeometry(1, 1.04, 0.035, 8);
    gBatch.push(g, col, x, gy(x, z) - 0.028 + dy, z, ry, 0, 0, rx, 1, rz);
  };
  const lawnCols = [PAL.grass.hex, PAL.meadow.hex, PAL.grassD.hex];
  for (let i = 0; i < 30; i++) {
    const px = cx + d.r2(-52, 52), pz = d.r2(z0 + 5, z1 - 7);
    if (Math.abs(px - cx) < 5.8 && pz < mz - 7) continue;
    if (Math.abs(pz - fz) < 4.2 && px > x0 + 25) continue;
    if (Math.hypot(px - cx, pz - fz) < 9.5) continue;
    if (px > x0 + 2 && px < x0 + 24 && pz > cz - 27 && pz < cz - 8) continue;
    patchDisc(px, pz, d.r2(2.8, 5.2), d.r2(2.2, 4.0), lawnCols[i % lawnCols.length], rnd() * 6.28);
  }

  // 7) Phượng tán dù InstancedMesh xếp thẳng hàng ven đại lộ & quanh thư viện (không nhồi rối bãi cỏ sân tennis)
  // Tỉ lệ màu tán khớp concept G/top (~60% đỏ san hô/ngói, ~25% cam, ~15% xanh lá)
  const treeSpots = [
    [cx + 13.5, fz - 7.8], [cx + 21.5, fz - 7.8], [cx + 29.5, fz - 7.5],
    [cx + 14.5, fz + 8.0], [cx + 22.5, fz + 8.0], [cx + 30.5, fz + 7.8],
    [cx + 26.0, cz + 17.0], [cx + 37.5, cz + 10.5], [x1 - 9.0, z0 + 9.0], [x1 - 7.0, cz - 2.0],
    [cx - 13.5, fz - 7.8], [cx - 21.5, fz - 7.8], [cx - 29.5, fz - 7.5],
    [cx - 14.5, fz + 8.0], [cx - 24.5, cz + 2.0], [cx - 25.5, cz + 14.0],
    [x0 + 34.0, z0 + 6.0], [cx + 11.0, z0 + 13.5],
  ];
  const canopyPal = [
    PAL.roofL.hex, PAL.flowerRed.hex, PAL.roofL.hex, PAL.flowerRed.hex,
    PAL.roof.hex, PAL.roofL.hex,
    PAL.rubikO.hex, PAL.rubikO.hex, PAL.rubikO.hex,
    PAL.leaf.hex, PAL.grassD.hex,
  ];
  const trunkItems = [], canopyItems = [];
  treeSpots.forEach(([tx, tz], idx) => {
    if (!canPlace(tx, tz, 2.0)) return;
    d.claim(tx, tz, 2.0);
    const s = 0.92 + (idx % 3) * 0.1, ry = rnd() * 6.28, y = Y(tx, tz) - 0.05;
    trunkItems.push({ x: tx, y, z: tz, s, ry, col: '#ffffff' });
    canopyItems.push({ x: tx, y, z: tz, s, ry, col: canopyPal[idx % canopyPal.length] });
    patchDisc(tx, tz, 1.35 * s, 1.35 * s, PAL.soil.hex, 0, 0.002);
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4 + tx, rr = d.r2(1.0, 2.3) * s;
      patchDisc(tx + Math.cos(a) * rr, tz + Math.sin(a) * rr, d.r2(0.18, 0.32), d.r2(0.15, 0.26), k % 3 ? PAL.flowerRed.hex : PAL.rubikO.hex, rnd() * 6.28, 0.005);
    }
  });

  const groundMat = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const groundMesh = gBatch.mesh(groundMat, false);
  if (groundMesh) {
    groundMesh.name = 'G-detail-grass-ground';
    groundMesh.userData.noCollide = true;
    d.group.add(groundMesh);
  }

  const trIm = d.inst(phuongTrunkGeo(), trunkItems, 2.2, { mat: matV() });
  if (trIm) trIm.name = 'G-detail-tree-trunk';
  const caIm = d.inst(phuongCanopyGeo(), canopyItems, 2.8, { mat: matV() });
  if (caIm) caIm.name = 'G-detail-tree-canopy';
  const bfIm = d.inst(bedFlowerGeo(), flowerPts, 0.4);
  if (bfIm) bfIm.name = 'G-detail-bed-flower';
  const wnIm = d.inst(windowOverlayGeo(), winItems, 1.2, { mat: matV() });
  if (wnIm) wnIm.name = 'G-detail-window';

  const bushItems = [], tuftItems = [];
  for (let i = 0; i < 360 && bushItems.length < 100; i++) {
    const bx = cx + d.r2(-52, 52), bz = d.r2(z0 + 4, z1 - 5);
    if (!nearDoor(bx, bz, 0.4) && d.free(bx, bz, 0.45)) {
      d.claim(bx, bz, 0.45);
      bushItems.push({ x: bx, y: Y(bx, bz) - 0.02, z: bz, s: d.r2(0.9, 1.4), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const bIm = d.inst(flowerBushGeo(), bushItems, 1.1, { mat: matV() });
  if (bIm) bIm.name = 'G-detail-flower-bush';

  for (let i = 0; i < 380 && tuftItems.length < 130; i++) {
    const tx = cx + d.r2(-53, 53), tz = d.r2(z0 + 4, z1 - 5);
    if (!nearDoor(tx, tz, 0.2) && d.free(tx, tz, 0.25)) {
      tuftItems.push({ x: tx, y: Y(tx, tz) - 0.02, z: tz, s: d.r2(0.75, 1.22), ry: rnd() * 6.28, col: i % 3 ? PAL.grass.hex : PAL.grassD.hex });
    }
  }
  const tIm = d.inst(tuftGeo(), tuftItems, 0.85);
  if (tIm) tIm.name = 'G-detail-grass-tuft';
}
