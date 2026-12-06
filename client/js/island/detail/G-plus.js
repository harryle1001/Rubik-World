// detail/G-plus.js — Lớp mật độ bổ sung cho khu G (Học viện Hoa Phượng): cây phượng tán lớn, bồn hoa nhiều màu,
// ghế gỗ, giá xe có xe đạp, mảng mặt đất màu (cỏ tươi/bồn/cánh phượng rơi, polygonOffset) và bụi hoa InstancedMesh.
// Gọi từ detail/G.js trước d.finish(root) để gộp vào cùng group G-detail (ẩn ở mức 2 ?low -> +0 draw call).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { toon } from '../style.js';
import { PAL, matV } from '../sample/palette.js';
import { C, tuftGeo, bigBed, cached } from './kit-n2.js';

// Cụm bụi hoa nhiều màu (lá xanh + 5 cụm hoa đỏ/vàng/hồng/trắng tô sẵn theo đỉnh) cho InstancedMesh (dùng với matV())
const flowerBushGeo = () => cached('g-flower-bush-v3', () => {
  const parts = [], c = new THREE.Color();
  const add = (g, colHex, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const t = g.toNonIndexed();
    for (const k of Object.keys(t.attributes)) if (k !== 'position' && k !== 'normal') t.deleteAttribute(k);
    t.scale(sx, sy, sz); t.translate(x, y, z);
    c.set(colHex);
    const n = t.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    t.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(t);
  };
  add(new THREE.IcosahedronGeometry(0.32, 0), PAL.leaf.hex, 0, 0.22, 0, 1.3, 0.85, 1.2);
  add(new THREE.IcosahedronGeometry(0.24, 0), PAL.leafD.hex, 0.24, 0.18, 0.14, 1.1, 0.8, 1.05);
  add(new THREE.IcosahedronGeometry(0.22, 0), PAL.grass.hex, -0.22, 0.18, -0.12, 1.05, 0.78, 1.05);
  add(new THREE.OctahedronGeometry(0.095, 0), PAL.flowerRed.hex, 0.05, 0.44, 0.08);
  add(new THREE.OctahedronGeometry(0.085, 0), PAL.flowerYellow.hex, -0.14, 0.40, 0.14);
  add(new THREE.OctahedronGeometry(0.085, 0), PAL.flowerPink.hex, 0.20, 0.38, -0.06);
  add(new THREE.OctahedronGeometry(0.08, 0), PAL.flowerWhite.hex, -0.06, 0.42, -0.16);
  return mergeGeometries(parts);
});

// Phượng đỏ tán lớn (đường kính ~5,5·s m, cao ~4,8·s m): thân vững + 3 cành chính + tán 4 khối rộng + lá xanh dưới tán
function bigPhuong(b, x, y, z, s, ry, idx) {
  const cols = [PAL.flowerRed.hex, PAL.rubikR.hex, PAL.rubikO.hex, PAL.roofL.hex];
  const c1 = cols[idx % cols.length], c2 = cols[(idx + 1) % cols.length], c3 = cols[(idx + 2) % cols.length];
  b.group(x, y, z, ry, () => {
    b.cyl(0.22 * s, 0.32 * s, 2.35 * s, 0, 0, 0, C.woodD, 6);
    for (let i = 0; i < 3; i++) {
      const a = i * (Math.PI * 2 / 3) + 0.3;
      b.cyl(0.11 * s, 0.16 * s, 1.55 * s, Math.cos(a) * 0.45 * s, 1.75 * s, Math.sin(a) * 0.45 * s, C.woodD, 5, -a, 0, -0.52);
    }
    b.ball(1, 0, 3.65 * s, 0, c1, 2.25 * s, 0.88 * s, 2.15 * s);
    for (let i = 0; i < 3; i++) {
      const a = i * (Math.PI * 2 / 3) + 0.55;
      b.ball(1, Math.cos(a) * 1.45 * s, (3.25 + (i % 2) * 0.26) * s, Math.sin(a) * 1.45 * s, i % 2 ? c2 : c3, 1.52 * s, 0.74 * s, 1.46 * s);
    }
    b.ball(1, 0.6 * s, 2.85 * s, -0.5 * s, PAL.leaf.hex, 0.95 * s, 0.52 * s, 0.95 * s);
    b.ball(1, -0.7 * s, 2.9 * s, 0.55 * s, PAL.leafD.hex, 0.88 * s, 0.48 * s, 0.88 * s);
  });
}

// Bồn hoa nhiều màu dài (w × 0,55 × d): khung gỗ, đất, thảm lá và cụm hoa 4 màu dày đặc
function lushBed(b, x, y, z, ry, w, d, cols) {
  b.group(x, y, z, ry, () => {
    b.box(w, 0.36, d, 0, 0, 0, C.woodD);
    b.box(w - 0.24, 0.08, d - 0.24, 0, 0.34, 0, C.soil);
    b.ball(0.45, 0, 0.48, 0, PAL.leaf.hex, (w - 0.3) * 0.95, 0.42, (d - 0.25) * 0.95);
    const nu = Math.max(3, Math.floor((w - 0.4) / 0.44)), nv = Math.max(2, Math.floor((d - 0.35) / 0.4));
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const fx = (i - (nu - 1) / 2) * 0.44, fz = (j - (nv - 1) / 2) * 0.4;
        b.ball(0.19, fx, 0.62 + ((i + j) % 2) * 0.06, fz, cols[(i * 3 + j) % cols.length], 1.12, 0.88, 1.12);
      }
    }
  });
}

// Ghế gỗ công viên 1,8 × 0,8 × 0,6 m
function woodBench(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    for (const s of [-0.72, 0.72]) b.box(0.1, 0.42, 0.48, s, 0, 0, C.woodD);
    b.box(1.8, 0.08, 0.52, 0, 0.4, 0, C.wood);
    b.box(1.8, 0.34, 0.08, 0, 0.52, -0.22, C.wood, 0, -0.15);
    for (const s of [-0.72, 0.72]) b.box(0.08, 0.42, 0.08, s, 0.46, -0.22, C.iron);
  });
}

// Giá để xe đạp có 3 xe đạp màu (đỏ, vàng, xanh)
function bikeRackWithBikes(b, x, y, z, ry) {
  const bikeCols = [C.red, C.yellow, C.blue];
  b.group(x, y, z, ry, () => {
    b.box(3.4, 0.08, 0.62, 0, 0, 0, C.white);
    for (let i = 0; i < 6; i++) b.push(new THREE.TorusGeometry(0.32, 0.04, 4, 8, Math.PI), C.blue, -1.35 + i * 0.54, 0.04, 0, 0, 0, 0, 1, 1.15, 1);
    for (let i = 0; i < 3; i++) {
      const bx = -1.08 + i * 1.08, col = bikeCols[i];
      b.push(new THREE.TorusGeometry(0.28, 0.05, 5, 10), C.iron, bx, 0.32, -0.35, Math.PI / 2);
      b.push(new THREE.TorusGeometry(0.28, 0.05, 5, 10), C.iron, bx, 0.32, 0.45, Math.PI / 2);
      b.box(0.08, 0.08, 0.85, bx, 0.56, 0.05, col, 0, 0.18);
      b.box(0.46, 0.06, 0.06, bx, 0.82, 0.32, C.iron);
      b.box(0.18, 0.07, 0.22, bx, 0.7, -0.2, C.woodD);
    }
  });
}

export function addGPlus(ctx, d, ex, info) {
  const { b, rnd, H } = d;
  const [x0, z0, x1, z1] = info.R;
  const { cx, cz, mz, fz } = info;
  const baseY = ex.Y ?? H(cx, cz);
  const Y = (x, z) => H(x, z);
  const gy = (x, z) => Math.max(H(x, z), baseY) + 0.025;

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

  // 1) Phượng tán lớn ×24 phủ kín các bãi cỏ giữa toà chính, nhà nội trú, sân tennis và thư viện
  const treeSpots = [
    [cx + 19, fz + 9], [cx + 27, fz + 14], [cx + 22, cz + 17], [cx + 33, fz + 6], [cx + 14, fz + 17], [cx + 27, fz + 21],
    [cx + 14, fz - 12], [cx + 23, fz - 15], [cx + 28, fz - 8], [x1 - 11, z0 + 9], [x1 - 8, cz - 3],
    [cx - 17, fz - 13], [cx - 26, fz - 15], [cx - 21, z0 + 10], [cx - 32, fz - 12], [x0 + 26, cz - 14],
    [cx - 24, fz + 10], [cx - 28, cz + 5], [cx - 22, cz + 18], [x0 + 28, cz + 15], [x0 + 14, cz + 6], [cx - 14, fz + 16],
  ];
  const placedTrees = [];
  treeSpots.forEach(([tx, tz], i) => {
    if (canPlace(tx, tz, 2.25)) {
      d.claim(tx, tz, 2.25);
      const s = 1.06 + (i % 3) * 0.1;
      bigPhuong(b, tx, Y(tx, tz) - 0.05, tz, s, rnd() * 6.28, i);
      placedTrees.push([tx, tz, s]);
    }
  });
  for (let k = 0; placedTrees.length < 24 && k < 120; k++) {
    const tx = cx + d.r2(-48, 48), tz = d.r2(z0 + 6, cz + 21);
    if (canPlace(tx, tz, 2.35)) {
      d.claim(tx, tz, 2.35);
      const s = d.r2(1.04, 1.24);
      bigPhuong(b, tx, Y(tx, tz) - 0.05, tz, s, rnd() * 6.28, placedTrees.length);
      placedTrees.push([tx, tz, s]);
    }
  }

  // 2) Bồn hoa nhiều màu + ghế gỗ quanh đài phun nước, dọc sân trước và trên các bãi cỏ
  const mixColors = [
    [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.flowerPink.hex, PAL.flowerWhite.hex],
    [PAL.flowerPink.hex, PAL.flowerYellow.hex, PAL.rubikB.hex, PAL.flowerWhite.hex],
    [PAL.rubikR.hex, PAL.flowerYellow.hex, PAL.flowerRed.hex, PAL.flowerPink.hex],
  ];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const bx = cx + Math.cos(a) * 10.6, bz = fz + Math.sin(a) * 10.6;
    if (d.free(bx, bz, 1.15)) {
      d.claim(bx, bz, 1.15);
      lushBed(b, bx, Y(bx, bz) - 0.02, bz, -a + Math.PI / 2, 3.2, 1.05, mixColors[i % 3]);
    }
    const ba = a + 0.35, gx = cx + Math.cos(ba) * 11.4, gz = fz + Math.sin(ba) * 11.4;
    if (d.free(gx, gz, 0.85)) {
      d.claim(gx, gz, 0.85);
      woodBench(b, gx, Y(gx, gz), gz, -ba - Math.PI / 2);
    }
  }
  for (const [bx, bz, ry, w, dLen] of [
    [cx - 12.8, mz - 0.7, 0, 4.0, 1.05],
    [cx + 12.8, mz - 0.7, 0, 4.0, 1.05],
    [cx - 8.2, mz - 5.5, 0, 3.2, 1.0],
    [cx + 8.2, mz - 5.5, 0, 3.2, 1.0],
    [cx + 17.5, fz + 4.4, 0, 4.2, 1.05],
    [cx - 19.5, fz + 4.4, 0, 4.2, 1.05],
    [cx + 26.5, fz - 4.4, 0, 4.2, 1.05],
    [cx - 22.0, fz - 4.4, 0, 4.2, 1.05],
    [cx + 15.0, fz + 10.5, 0.3, 3.8, 1.1],
  ]) {
    if (canPlace(bx, bz, 1.0)) {
      d.claim(bx, bz, 1.0);
      lushBed(b, bx, Y(bx, bz) - 0.02, bz, ry, w, dLen, mixColors[Math.abs(Math.round(bx)) % 3]);
    }
  }
  for (const [bx, bz, ry] of [
    [cx + 19, fz + 13, 0], [cx + 28, fz + 10, Math.PI / 2], [cx - 21, cz + 12, 0],
    [x0 + 14, cz + 7.5, 0], [cx + 20, fz - 10, 0], [cx - 20, fz - 10, 0],
  ]) {
    if (canPlace(bx, bz, 2.5)) {
      d.claim(bx, bz, 2.5);
      bigBed(b, bx, Y(bx, bz) - 0.02, bz, ry, 5.0, 2.1, mixColors[Math.abs(Math.round(bx + bz)) % 3]);
    }
  }
  for (let k = 0, n = 0; k < 140 && n < 6; k++) {
    const tx = cx + d.r2(-46, 46), tz = d.r2(z0 + 6, cz + 21);
    const ry = rnd() < 0.5 ? 0 : Math.PI / 2;
    if (canPlace(tx, tz, 2.7)) {
      d.claim(tx, tz, 2.7);
      bigBed(b, tx, Y(tx, tz) - 0.02, tz, ry, 5.2, 2.2, mixColors[n % 3]);
      n++;
    }
  }
  // 2 cụm giá xe đạp có sẵn 3 xe đạp màu dễ thấy từ sân trước
  for (const [rx, rz, ry] of [[cx + 14.8, fz + 7.4, 0.2], [cx - 14.8, fz + 7.4, -0.2]]) {
    if (canPlace(rx, rz, 1.7)) {
      d.claim(rx, rz, 1.7);
      bikeRackWithBikes(b, rx, Y(rx, rz), rz, ry);
    }
  }

  // 3) Mảng mặt đất màu (Batch riêng, polygonOffset, cao 2,5 cm, tên chứa 'grass', không va chạm)
  const gBatch = new Batch('G-grass-ground');
  const patchDisc = (x, z, rx, rz, col, ry = 0, dy = 0) => {
    const g = new THREE.CylinderGeometry(1, 1.04, 0.04, 10);
    gBatch.push(g, col, x, gy(x, z) - 0.012 + dy, z, ry, 0, 0, rx, 1, rz);
  };
  const lawnCols = [PAL.grass.hex, PAL.meadow.hex, PAL.grassD.hex, PAL.forest.hex];
  for (let i = 0; i < 38; i++) {
    const px = cx + d.r2(-52, 52), pz = d.r2(z0 + 5, z1 - 7);
    if (Math.abs(px - cx) < 5.5 && pz < mz - 7) continue;
    if (Math.abs(pz - fz) < 4.0 && px > x0 + 25) continue;
    if (Math.hypot(px - cx, pz - fz) < 10.5) continue;
    if (px > x0 + 2 && px < x0 + 24 && pz > cz - 27 && pz < cz - 8) continue;
    patchDisc(px, pz, d.r2(2.8, 5.2), d.r2(2.2, 4.0), lawnCols[i % lawnCols.length], rnd() * 6.28);
  }
  for (const [tx, tz, s] of placedTrees) {
    patchDisc(tx, tz, 1.5 * s, 1.5 * s, PAL.soil.hex, 0, 0.002);
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4 + tx, rr = d.r2(1.1, 2.8) * s;
      patchDisc(tx + Math.cos(a) * rr, tz + Math.sin(a) * rr, d.r2(0.2, 0.36), d.r2(0.16, 0.3), k % 2 ? PAL.flowerRed.hex : PAL.rubikO.hex, rnd() * 6.28, 0.005);
    }
  }
  patchDisc(libX - 7.8, libZ + 1.5, 2.8, 1.8, PAL.path.hex, 0.25, 0.003);
  patchDisc(x0 + 14, cz + 10.2, 3.8, 1.5, PAL.path.hex, 0, 0.003);

  const groundMat = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const groundMesh = gBatch.mesh(groundMat, false);
  if (groundMesh) {
    groundMesh.name = 'G-detail-grass-ground';
    groundMesh.userData.noCollide = true;
    d.group.add(groundMesh);
  }

  // 4) InstancedMesh bụi hoa nhiều màu (matV() để giữ màu đỉnh lá xanh + hoa đa sắc, userData.itemR = 0,7) & cỏ cụm
  const bushItems = [], tuftItems = [];
  for (let i = 0; i < 420 && bushItems.length < 120; i++) {
    const bx = cx + d.r2(-52, 52), bz = d.r2(z0 + 4, z1 - 5);
    if (!nearDoor(bx, bz, 0.4) && d.free(bx, bz, 0.45)) {
      d.claim(bx, bz, 0.45);
      bushItems.push({ x: bx, y: Y(bx, bz) - 0.02, z: bz, s: d.r2(0.9, 1.45), ry: rnd() * 6.28, col: '#ffffff' });
    }
  }
  const bIm = d.inst(flowerBushGeo(), bushItems, 0.7, { mat: matV() });
  if (bIm) bIm.name = 'G-detail-flower-bush';

  for (let i = 0; i < 450 && tuftItems.length < 150; i++) {
    const tx = cx + d.r2(-53, 53), tz = d.r2(z0 + 4, z1 - 5);
    if (!nearDoor(tx, tz, 0.2) && d.free(tx, tz, 0.25)) {
      tuftItems.push({ x: tx, y: Y(tx, tz) - 0.02, z: tz, s: d.r2(0.75, 1.25), ry: rnd() * 6.28, col: i % 3 ? PAL.grass.hex : PAL.grassD.hex });
    }
  }
  const tIm = d.inst(tuftGeo(), tuftItems, 0.5);
  if (tIm) tIm.name = 'G-detail-grass-tuft';
}
