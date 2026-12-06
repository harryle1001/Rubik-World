// detail/F-plus.js — Lớp nâng cấp mật độ khu F (Công viên Safari):
//  1) Mảng mặt đất màu gộp (F-plus-grass, cao 2-3 cm, polygonOffset) để nhìn rõ từ trên cao (55 m) & mặt đất.
//  2) Vật đặc trưng bổ sung vào Batch tĩnh: hoa súng + lau sậy hồ voi, cụm đá tảng, keo tán dẹt, dừa, lửa trại nam, hòm gỗ, biển chỉ dẫn.
//  3) Cây/bụi/cỏ InstancedMesh tán rộng (userData.itemR = 4.2) lấp khoảng trống mà không bị cắt ở góc nhìn cao.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, shade, matV } from '../standard.js';
import { C, PHI, mulberry32, fernGeo, rock, acacia, fence, palmTree } from './kit-n2.js';

const P2 = PHI * PHI;
const cachedGeo = new Map();
const getGeo = (k, fn) => { if (!cachedGeo.has(k)) cachedGeo.set(k, fn()); return cachedGeo.get(k); };

// Bụi xavan tán rộng (~1,1 m × 0,7 m) — thấy rõ cả từ trên cao
const shrubGeo = () => getGeo('f-shrub', () => {
  const parts = [
    new THREE.DodecahedronGeometry(0.46, 0).scale(1.25, 0.72, 1.15).translate(0, 0.28, 0),
    new THREE.DodecahedronGeometry(0.32, 0).scale(1.1, 0.78, 1.0).translate(0.34, 0.22, 0.16),
    new THREE.DodecahedronGeometry(0.28, 0).scale(1.0, 0.75, 1.1).translate(-0.3, 0.2, -0.18),
  ];
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
});

// Khóm cỏ xavan xoè rộng (7 lá dẹt ~0,85 m) — không biến mất khi nhìn từ trên
const wideTuftGeo = () => getGeo('f-wide-tuft', () => {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + (i % 2) * 0.15;
    const h = 0.56 + (i % 3) * 0.14;
    const g = new THREE.ConeGeometry(0.13, h, 3)
      .translate(0, h / 2, 0)
      .rotateZ(0.42)
      .translate(0.16, 0, 0)
      .rotateY(a);
    parts.push(g.toNonIndexed());
  }
  return mergeGeometries(parts);
});

// Bộ gộp mảng mặt đất phẳng 2-3 cm với màu đỉnh & polygonOffset (1 draw call, tên có 'grass')
function createGroundPatches(name, group) {
  const geos = [];
  const _c = new THREE.Color();
  const pushDisc = (x, y, z, rx, rz, hex, h = 0.024, seg = 12, ry = 0) => {
    const g = new THREE.CylinderGeometry(1, 1.05, h, seg, 1).toNonIndexed();
    g.rotateY(ry);
    g.scale(rx, 1, rz);
    g.translate(x, y + h / 2, z);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    _c.set(hex);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  };
  const build = () => {
    if (!geos.length) return null;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    const mat = matV().clone();
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -1;
    mat.polygonOffsetUnits = -1;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = name + '-plus-grass';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.noCollide = true;
    group.add(mesh);
    return mesh;
  };
  return { pushDisc, build };
}

// Khối đá tảng đa cụm
function rockCluster(b, x, y, z, s, col, ry) {
  rock(b, x, y - 0.08, z, s * 1.15, col, ry);
  rock(b, x + Math.cos(ry) * s * 0.95, y - 0.1, z + Math.sin(ry) * s * 0.95, s * 0.72, PAL.rockSea.hex, ry + 1.2);
  rock(b, x - Math.sin(ry) * s * 0.85, y - 0.12, z + Math.cos(ry) * s * 0.85, s * 0.58, PAL.stoneWarmD.hex, ry + 2.4);
}

// Biển chỉ dẫn gỗ cạnh đường jeep
function trailSign(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.cyl(0.08, 0.1, 2.2, 0, 0, 0, C.woodD, 6);
    b.box(1.15, 0.34, 0.09, 0.2, 1.55, 0, C.wood, 0.06);
    b.box(0.95, 0.28, 0.09, -0.15, 1.12, 0.04, C.roof, -0.05);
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

export function addFPlus(ctx, d, cfg) {
  const { P, GY, trail, creek, pond, camp, huts } = cfg;
  const { b } = d;
  const rnd = mulberry32(202612069);
  const r2 = (a, c) => a + (c - a) * rnd();
  const distTo = (pts, x, z) => { let m = 1e9; for (const [ax, az] of pts) m = Math.min(m, Math.hypot(ax - x, az - z)); return m; };
  const nearPath = (x, z, pad = 2.6) => distTo(trail, x, z) < pad || distTo(creek, x, z) < pad + 1.1;

  // ---------- 1. Mảng mặt đất màu lớn (nhìn rõ từ trên cao) ----------
  const gp = createGroundPatches('F', d.group);
  const dryGold = shade('meadow', 0.92).getStyle();
  const meadowL = shade('meadow', 1.12).getStyle();
  const grassBright = shade('grass', 1.08).getStyle();

  // Sân cát/đất ấm quanh cụm chòi trại & bếp lửa (thấp hơn đường jeep 1.22)
  const cy = GY(camp[0], camp[1]);
  gp.pushDisc(camp[0], cy + 0.002, camp[1], 12.2, 9.6, PAL.meadow.hex, 0.014, 16, 0.2);
  gp.pushDisc(camp[0] - 1.2, cy + 0.004, camp[1] + 0.8, 9.2, 7.2, PAL.sand.hex, 0.014, 16, -0.3);
  for (const [hx, hz, hr] of huts) {
    gp.pushDisc(hx, GY(hx, hz) + 0.005, hz, hr + 1.6, hr + 1.4, PAL.path.hex, 0.014, 12);
  }

  // Bãi cát khô phía nam (quanh bếp lửa trại phụ) & bãi bắc (khu hươu cao cổ)
  const [scx, scz] = P(16, 40);
  gp.pushDisc(scx, GY(scx, scz) + 0.002, scz, 11.5, 6.8, PAL.meadow.hex, 0.014, 14, -0.2);
  gp.pushDisc(scx, GY(scx, scz) + 0.004, scz, 8.0, 4.8, PAL.sand.hex, 0.014, 14, -0.2);
  const [ncx, ncz] = P(-28, -40);
  gp.pushDisc(ncx, GY(ncx, ncz) + 0.002, ncz, 13.5, 7.2, PAL.meadow.hex, 0.014, 14, 0.15);
  gp.pushDisc(ncx, GY(ncx, ncz) + 0.004, ncz, 8.8, 4.6, PAL.sand.hex, 0.014, 14, 0.15);

  // Vành chuyển tiếp quanh hồ voi (nằm dưới mép cát hồ 1.22, trên nền cỏ 1.208)
  gp.pushDisc(pond[0], GY(pond[0], pond[1]) + 0.002, pond[1], 14.8, 11.0, PAL.meadow.hex, 0.012, 18);

  // Các mảng đồng cỏ vàng/xanh xavan ấm rải đều để phá phẳng nền xanh (tránh đường, suối, hồ, trại)
  const patchCols = [PAL.meadow.hex, meadowL, dryGold, grassBright];
  for (let i = 0; i < 36; i++) {
    const [x, z] = P(r2(-49, 49), r2(-44, 44));
    if (nearPath(x, z, 5.8)) continue;
    if (Math.hypot((x - pond[0]) / 16.5, (z - pond[1]) / 13.0) < 1) continue;
    if (Math.hypot(x - camp[0], z - camp[1]) < 13.0) continue;
    const rx = r2(3.2, 7.2), rz = rx / PHI * r2(0.85, 1.25);
    gp.pushDisc(x, GY(x, z) + 0.003 + (i % 3) * 0.002, z, rx, rz, patchCols[i % patchCols.length], 0.014, 10, r2(0, 3.14));
  }
  // Điểm hoa vàng/cam sát mặt đất (thấy từ trên cao như thảm hoa dại)
  const bloomCols = [PAL.flowerYellow.hex, PAL.rubikO.hex, PAL.flowerRed.hex];
  for (let i = 0; i < 48; i++) {
    const [x, z] = P(r2(-48, 48), r2(-43, 43));
    if (nearPath(x, z, 3.4) || Math.hypot((x - pond[0]) / 12.6, (z - pond[1]) / 9.6) < 1) continue;
    const y = GY(x, z) + 0.016;
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + i;
      gp.pushDisc(x + Math.cos(a) * 0.45, y, z + Math.sin(a) * 0.45, 0.34, 0.34, bloomCols[(i + k) % 3], 0.018, 6);
    }
  }
  gp.build();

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

  // Cây keo tán dẹt đa sắc (vàng xavan, xanh lá, cỏ tươi) + cây dừa bổ sung
  const canopyCols = [PAL.leaf.hex, PAL.grass.hex, shade('flowerYellow', 0.85).getStyle(), PAL.meadow.hex];
  const acaciaAnchors = [
    [-38, -28], [-12, -32], [16, -18], [40, -10], [42, 10], [-44, 18], [4, 34], [-34, 42], [28, 36], [-6, -12],
  ];
  for (let i = 0; i < acaciaAnchors.length; i++) {
    const [ax, az] = acaciaAnchors[i];
    const p = d.spot(3.0, () => P(ax + r2(-4, 4), az + r2(-4, 4)), 30)
      || d.spot(3.0, () => P(r2(-48, 48), r2(-43, 43)), 40);
    if (p) acacia(b, p[0], GY(p[0], p[1]) - 0.04, p[1], r2(0.95, 1.32), canopyCols[i % canopyCols.length]);
  }
  for (let i = 0; i < 6; i++) {
    const p = d.spot(2.2, () => P(r2(-46, 46), r2(-42, 42)), 50);
    if (p) palmTree(b, p[0], GY(p[0], p[1]) - 0.06, p[1], r2(0.85, 1.15), r2(0, 6.28));
  }

  // Cụm đá tảng đa khối (phong cách xavan)
  const rockSpots = [[24, -38], [44, -22], [-44, -10], [-22, 26], [30, 18], [6, 22]];
  for (let i = 0; i < rockSpots.length; i++) {
    const [rx, rz] = rockSpots[i];
    const p = d.spot(2.2, () => P(rx + r2(-3, 3), rz + r2(-3, 3)), 30);
    if (p) rockCluster(b, p[0], GY(p[0], p[1]), p[1], r2(0.85, 1.25), i % 2 ? PAL.rock.hex : PAL.rockSea.hex, r2(0, 6.28));
  }

  // Bếp lửa trại phụ phía nam (vòng đá + củi + ghế khúc gỗ)
  if (d.free(scx, scz, 2.4)) {
    d.claim(scx, scz, 2.4);
    const fy = GY(scx, scz);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      rock(b, scx + Math.cos(a) * 1.15, fy - 0.06, scz + Math.sin(a) * 1.15, 0.34, PAL.rockSea.hex, a);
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

  // Biển chỉ đường dọc đường jeep + đoạn rào bổ sung khúc cua nam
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
  {
    let n = 0, acc = 0;
    for (let i = 30; i < 58 && n < 12; i++) {
      const [tx, tz] = trail[i], [ux, uz] = trail[i + 1], l = Math.hypot(ux - tx, uz - tz) || 1;
      acc += l; if (acc < 3.2) continue; acc = 0;
      const nx = -(uz - tz) / l, nz = (ux - tx) / l;
      const x = tx - nx * 3.1, z = tz - nz * 3.1;
      if (!d.free(x, z, 0.55, true)) continue;
      fence(b, x, GY(x, z) - 0.03, z, Math.atan2(ux - tx, uz - tz) + Math.PI / 2, 2.6);
      n++;
    }
  }

  // ---------- 3. Cây/bụi/cỏ InstancedMesh (userData.itemR = P2*PHI ≈ 4.24 m) ----------
  const itemR = P2 * PHI;
  const shrubs = [], tufts = [], ferns = [];
  const shrubCols = [PAL.leaf.hex, PAL.grass.hex, PAL.leafD.hex, PAL.meadow.hex];
  const tuftCols = [PAL.flowerYellow.hex, PAL.rubikO.hex, dryGold, PAL.meadow.hex, PAL.grass.hex];

  for (let i = 0; i < 240 && shrubs.length < 56; i++) {
    const p = d.spot(0.85, () => P(r2(-51, 51), r2(-46, 46)), 1);
    if (p) shrubs.push({ x: p[0], y: GY(p[0], p[1]) - 0.02, z: p[1], s: r2(0.85, 1.38), ry: r2(0, 6.28), col: shrubCols[shrubs.length % shrubCols.length] });
  }
  for (let i = 0; i < 360 && tufts.length < 150; i++) {
    const p = d.spot(0.45, () => P(r2(-52, 52), r2(-47, 47)), 1);
    if (p && Math.hypot(p[0] - camp[0], p[1] - camp[1]) > 7.5) tufts.push({ x: p[0], y: GY(p[0], p[1]) - 0.02, z: p[1], s: r2(0.95, 1.65), ry: r2(0, 6.28), col: tuftCols[tufts.length % tuftCols.length] });
  }
  for (let i = 0; i < 180 && ferns.length < 48; i++) {
    const nearPond = i < 20;
    const p = d.spot(0.45, nearPond
      ? () => { const a = r2(0, 6.28); return [pond[0] + Math.cos(a) * r2(10.5, 14.5), pond[1] + Math.sin(a) * r2(7.8, 11.2)]; }
      : () => P(r2(-50, 50), r2(-45, 45)), 1);
    if (p) ferns.push({ x: p[0], y: GY(p[0], p[1]) - 0.02, z: p[1], s: r2(1.15, 1.6), ry: r2(0, 6.28), col: i % 2 ? PAL.leaf.hex : PAL.grassD.hex });
  }

  const mShrub = d.inst(shrubGeo(), shrubs, itemR);
  if (mShrub) mShrub.name = 'F-plus-bush-grass';
  const mTuft = d.inst(wideTuftGeo(), tufts, itemR);
  if (mTuft) mTuft.name = 'F-plus-tuft-grass';
  const mFern = d.inst(fernGeo(), ferns, itemR);
  if (mFern) mFern.name = 'F-plus-fern-grass';
}
