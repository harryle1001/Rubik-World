// detail/F.js — Lớp chi tiết đợt 2 cho khu F (Công viên Safari) theo concept Flow.
// Ngân sách: ≤ 6 lần vẽ (1 Batch tĩnh có AO + viền, 3 InstancedMesh cho rào gỗ, cỏ xavan, rêu chân tường).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { PAL, matV, shade, MOD } from '../standard.js';
import { PHI, EXTRA, TOWN_Y } from '../layout.js';
import { addOutline } from '../style.js';

const curvePts = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5).getSpacedPoints(n).map(v => [v.x, v.z]);
const nrmAt = (P, i) => {
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [-dz / l, dx / l, Math.atan2(dx, dz)];
};
const distPoly = (P, x, z) => {
  let d = 1e9;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d;
};

function makeInstanced(grp, name, buildProto, transforms, itemR) {
  if (!transforms.length) return null;
  const pb = new Batch(name);
  buildProto(pb);
  const geo = mergeGeometries(pb.geos);
  pb.geos.length = 0;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const im = new THREE.InstancedMesh(geo, matV(), transforms.length);
  im.name = name;
  im.userData.itemR = itemR;
  im.castShadow = false;
  im.receiveShadow = true;
  const o = new THREE.Object3D();
  for (let i = 0; i < transforms.length; i++) {
    const [x, y, z, sx = 1, sy = sx, sz = sx, ry = 0] = transforms[i];
    o.position.set(x, y, z);
    o.rotation.set(0, ry, 0);
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  grp.add(im);
  return im;
}

export function buildDetail(ctx, root) {
  const zone = EXTRA.find(e => e.id === 'F');
  if (!zone) return null;
  const [x0, z0, x1, z1] = zone.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, Y = TOWN_Y;
  const P = (a, c) => [cx + a, cz + c];
  let seed = 161803;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const grp = new THREE.Group();
  grp.name = 'F-detail';
  grp.userData.detail = true;

  const trail = curvePts([[0, -52], [-6, -37], [8, -23], [22, -9], [12, 9], [-10, 17], [-30, -1 + 14], [-42, -1], [-40, -19], [-28, -31]].map(([a, c]) => P(a, c)), 80);
  const creek = curvePts([[-57, 39], [-30, 33], [-14, 23], [0, 15], [14, 23], [34, 33], [57, 29]].map(([a, c]) => P(a, c)), 70);
  const [px, pz] = P(34, -30), [fx, fz] = P(-19, 0);
  const HUTS = [[-20, -6, 2.4], [-12, 5, 2.8], [-27, 5, 2.2]].map(([a, c, r]) => ({ x: cx + a, z: cz + c, r, ry: Math.atan2(fx - cx - a, fz - cz - c) }));

  const inPond = (x, z, m = 0) => Math.hypot((x - px) / (11.5 + m), (z - pz) / (8.5 + m)) < 1;
  const inHut = (x, z, m = 0) => HUTS.some(h => Math.hypot(x - h.x, z - h.z) < h.r + 0.8 + m) || Math.hypot(x - fx, z - fz) < 3.6 + m;
  const clearWalk = (x, z, m = 3.4) =>
    distPoly(trail, x, z) > m &&
    distPoly(creek, x, z) > 3.4 &&
    !inPond(x, z, 0.8) &&
    !inHut(x, z, 0.6) &&
    Math.hypot(x - cx, z - cz) > 4.2 &&
    Math.hypot(x - (cx + 44), z - (cz + 26)) > 4.5 &&
    Math.hypot(x - (cx + 5.5), z - (cz - 49)) > 4.2;

  const B = new Batch('F-detail');
  const cWood = PAL.wood.hex, cWoodD = PAL.woodD.hex, cRoof = PAL.roof.hex, cRoofL = PAL.roofL.hex;
  const cRock = PAL.rock.hex, cRockD = PAL.stoneWarmD.hex, cRockSea = PAL.rockSea.hex;
  const cLeaf = PAL.leaf.hex, cGrass = PAL.grass.hex, cMeadow = PAL.meadow.hex;

  // 1. Tháp quan sát gỗ (2 chiếc, 2.6 × 6.8 × 2.6 m — chân chống chữ X, sàn 4.2 m, lan can MOD.rail, mái chóp đỏ cam)
  const buildTower = (tx, tz, ry, roofCol) => {
    B.group(tx, Y, tz, ry, () => {
      const hw = 1.15, topW = 0.95, deckY = 4.2, roofY = 6.0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        B.cyl(0.1, 0.14, deckY + 1.85, sx * hw, 0, sz * hw, cWoodD, 6, 0, sz * 0.04, -sx * 0.04);
        B.cyl(0.18, 0.22, 0.25, sx * hw, 0, sz * hw, cRockD, 6);
      }
      // Thanh giằng ngang + chữ X ở 2 tầng chân
      for (const [yB, wB] of [[1.6, 2.15], [3.1, 2.02]]) {
        for (const s of [-1, 1]) {
          B.box(wB, 0.1, 0.1, 0, yB, s * (wB / 2), cWood);
          B.box(0.1, 0.1, wB, s * (wB / 2), yB, 0, cWood);
        }
      }
      for (const s of [-1, 1]) {
        B.box(2.7, 0.08, 0.08, 0, 1.85, s * 1.08, cWood, 0, 0, 0.62);
        B.box(2.7, 0.08, 0.08, 0, 1.85, s * 1.08, cWood, 0, 0, -0.62);
        B.box(0.08, 0.08, 2.7, s * 1.08, 1.85, 0, cWood, 0, 0.62, 0);
        B.box(0.08, 0.08, 2.7, s * 1.08, 1.85, 0, cWood, 0, -0.62, 0);
      }
      // Sàn gỗ + lan can an toàn (0.9 m)
      B.box(2.6, 0.18, 2.6, 0, deckY - 0.18, 0, cWood);
      const rl = MOD.rail;
      for (const s of [-1, 1]) {
        B.box(2.5, 0.09, 0.09, 0, deckY + rl, s * 1.2, cWoodD);
        B.box(2.5, 0.07, 0.07, 0, deckY + rl * 0.5, s * 1.2, cWood);
        if (s < 0) {
          B.box(0.09, 0.09, 2.5, s * 1.2, deckY + rl, 0, cWoodD);
          B.box(0.07, 0.07, 2.5, s * 1.2, deckY + rl * 0.5, 0, cWood);
        } else {
          // Chừa cửa lên thang phía +x
          B.box(0.09, 0.09, 1.5, s * 1.2, deckY + rl, -0.5, cWoodD);
        }
      }
      // Thang gỗ leo bên hông +x
      for (const zL of [0.35, 0.95]) B.cyl(0.045, 0.05, 4.45, 1.55, 0, zL, cWoodD, 5, 0, 0, 0.18);
      for (let k = 0; k < 9; k++) B.box(0.08, 0.05, 0.62, 1.88 - k * 0.085, 0.38 + k * 0.44, 0.65, cWood);
      // Mái chóp 4 cạnh (cao tổng ~6.8 m)
      B.hip(3.1, 0.85, 3.1, 0, roofY, 0, roofCol);
      B.box(2.7, 0.12, 2.7, 0, roofY - 0.1, 0, cWoodD);
    });
  };
  const TOWERS = [[...P(-15, -39), 0.38, cRoof], [...P(21, -41), -0.45, PAL.rubikO.hex]];
  for (const [tx, tz, ry, col] of TOWERS) buildTower(tx, tz, ry, col);

  // 2. Cây keo tán dẹt (≤ 8 cây, cỡ 4.2 × 4.2 × 4.2 m — rải quanh hồ nước & đồng cỏ)
  const buildAcacia = (ax, az, s, ry) => {
    B.group(ax, Y, az, ry, () => {
      B.cyl(0.14 * s, 0.24 * s, 2.3 * s, 0, 0, 0, cWoodD, 6, 0, 0.08);
      B.cyl(0.08 * s, 0.12 * s, 1.45 * s, 0.42 * s, 1.85 * s, 0.12 * s, cWood, 5, 0, 0, -0.58);
      B.cyl(0.08 * s, 0.12 * s, 1.35 * s, -0.38 * s, 1.95 * s, -0.15 * s, cWood, 5, 0.25, 0, 0.52);
      // Tán dẹt nhiều tầng kiểu xavan
      B.cyl(2.05 * s, 1.65 * s, 0.38 * s, 0.12 * s, 3.05 * s, 0.08 * s, cLeaf, 8);
      B.cyl(1.6 * s, 2.05 * s, 0.28 * s, 0.12 * s, 3.42 * s, 0.08 * s, cGrass, 8);
      B.cyl(1.35 * s, 1.05 * s, 0.32 * s, -0.48 * s, 3.55 * s, -0.18 * s, cMeadow, 7);
    });
  };
  const ACACIA_PTS = [
    [px - 12.5, pz - 4.2, 1.05, 0.4], [px + 12.2, pz - 3.5, 0.98, 1.9],
    [px - 6.8, pz + 9.6, 1.08, 3.1], [px + 8.5, pz + 8.8, 0.95, 4.5],
    [px - 13.5, pz + 4.8, 1.0, 2.4], [...P(14, -18), 1.06, 0.9],
    [...P(-10, -24), 0.96, 5.2], [...P(29, 8), 1.02, 3.8],
  ];
  let acCount = 0;
  for (const [ax, az, s, ry] of ACACIA_PTS) {
    if (acCount < 8 && clearWalk(ax, az, 3.6)) { buildAcacia(ax, az, s, ry); acCount++; }
  }

  // 3. Đá tảng low-poly (≤ 12 tảng, 1.6 × 1.0 × 1.4 m — ven hồ + đồng cỏ + cụm đá tiền cảnh)
  const buildBoulder = (bx, bz, sx, sy, sz, ry, col) => {
    B.push(new THREE.DodecahedronGeometry(0.55, 0), col, bx, Y + sy * 0.36, bz, ry, 0.12, -0.08, sx, sy, sz);
    B.push(new THREE.DodecahedronGeometry(0.34, 0), cRockD, bx + Math.cos(ry) * 0.55, Y + sy * 0.22, bz + Math.sin(ry) * 0.55, ry + 1.1, 0, 0, sx * 0.75, sy * 0.65, sz * 0.75);
  };
  const ROCK_PTS = [
    [...P(-7.5, -9.5), 1.65, 1.15, 1.4, 0.5, cRockSea],
    [...P(-9.2, -7.8), 1.35, 0.9, 1.25, 1.8, cRock],
    [px - 10.8, pz - 6.8, 1.55, 1.05, 1.35, 2.2, cRock],
    [px + 10.6, pz + 5.8, 1.6, 1.0, 1.4, 0.9, cRockSea],
    [px + 3.2, pz - 8.9, 1.45, 0.92, 1.3, 3.4, cRockD],
    [px - 3.8, pz + 8.8, 1.5, 0.95, 1.35, 4.1, cRock],
    [...P(28, -8), 1.6, 1.05, 1.4, 1.3, cRockSea],
    [...P(-35, 22), 1.65, 1.1, 1.45, 2.7, cRock],
    [...P(-46, -12), 1.55, 0.98, 1.35, 0.3, cRockD],
    [...P(16, 36), 1.6, 1.05, 1.4, 5.0, cRock],
    [...P(-18, 36), 1.5, 0.95, 1.3, 3.9, cRockSea],
    [...P(40, 16), 1.55, 1.0, 1.38, 2.1, cRockD],
  ];
  for (const [bx, bz, sx, sy, sz, ry, col] of ROCK_PTS) {
    if (clearWalk(bx, bz, 3.2)) buildBoulder(bx, bz, sx, sy, sz, ry, col);
  }

  // 4. Chậu hoa đá hai bên cửa chòi lá & trụ bảng tên (≤ 16 chậu, 0.6 × 0.5 × 0.6 m)
  const buildPlanter = (px2, pz2, ry, flCol) => {
    B.group(px2, Y, pz2, ry, () => {
      B.cyl(0.28, 0.22, 0.32, 0, 0, 0, PAL.stoneCreamL.hex, 7);
      B.cyl(0.31, 0.3, 0.06, 0, 0.28, 0, PAL.stoneWarm.hex, 7);
      B.cyl(0.25, 0.25, 0.04, 0, 0.31, 0, PAL.soil.hex, 7);
      B.ball(0.2, 0, 0.4, 0, cLeaf, 1.1, 0.75, 1.1);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + 0.3;
        B.ball(0.075, Math.cos(a) * 0.11, 0.5, Math.sin(a) * 0.11, k === 0 ? flCol : PAL.flowerYellow.hex);
      }
    });
  };
  const FL_COLS = [PAL.flowerRed.hex, PAL.rubikR.hex, PAL.flowerYellow.hex];
  let plIdx = 0;
  for (const h of HUTS) {
    const ca = Math.cos(h.ry), sa = Math.sin(h.ry), fwd = h.r + 0.42;
    for (const s of [-0.92, 0.92]) {
      buildPlanter(h.x + sa * fwd + ca * s, h.z + ca * fwd - sa * s, h.ry, FL_COLS[plIdx++ % FL_COLS.length]);
    }
  }
  for (const s of [-3.2, 3.2]) buildPlanter(cx + 5.5 + s, cz - 49, 0, FL_COLS[plIdx++ % FL_COLS.length]);
  for (const [tx, tz, ry] of TOWERS) {
    buildPlanter(tx - Math.cos(ry) * 1.7, tz + Math.sin(ry) * 1.7, ry, FL_COLS[plIdx++ % FL_COLS.length]);
  }

  const archMesh = B.mesh(matV(), true);
  if (archMesh) {
    archMesh.name = 'F-detail-arch';
    addOutline(archMesh);
    grp.add(archMesh);
  }

  // 5. Hàng rào gỗ dọc đường jeep (InstancedMesh ≤ 30 đoạn, 2.6 × 1.0 × 0.1 m, chừa khoảng trống rộng để qua lại tự do)
  const fences = [];
  for (let i = 3; i < trail.length - 3 && fences.length < 28; i += 2) {
    if (i % 8 === 0 || i % 8 === 1) continue; // chừa lối băng ngang mỗi 4 nhịp
    const [tx, tz] = trail[i];
    if (distPoly(creek, tx, tz) < 5.5 || Math.hypot(tx - cx, tz - cz) < 5.0) continue;
    const [nx, nz, ry] = nrmAt(trail, i);
    const side = (i >> 2) % 2 ? 1 : -1;
    const fx2 = tx + nx * side * 3.2, fz2 = tz + nz * side * 3.2;
    if (!inPond(fx2, fz2, 0.5) && !inHut(fx2, fz2, 0.5)) {
      fences.push([fx2, Y, fz2, 1, 1, 1, ry + Math.PI / 2]);
    }
  }
  makeInstanced(grp, 'F-fence-inst', pb => {
    for (const u of [-1.2, 0, 1.2]) pb.cyl(0.06, 0.07, 1.0, u, 0, 0, cWoodD, 5);
    pb.box(2.6, 0.09, 0.07, 0, 0.76, 0, cWood);
    pb.box(2.6, 0.09, 0.07, 0, 0.42, 0, cWood);
  }, fences, 1.35);

  // 6. Cụm cỏ xavan vàng cam khắp đồng cỏ (InstancedMesh ≤ 80 cụm, 0.8 × 0.6 × 0.8 m, tên có 'grass' để collide.js bỏ qua)
  const savanna = [];
  for (let i = 0; i < 420 && savanna.length < 78; i++) {
    const gx = x0 + 6 + rnd() * (x1 - x0 - 12), gz = z0 + 6 + rnd() * (z1 - z0 - 12);
    if (distPoly(trail, gx, gz) < 2.8 || distPoly(creek, gx, gz) < 3.0 || inPond(gx, gz, -0.3) || inHut(gx, gz, 0.2)) continue;
    if (Math.hypot(gx - cx, gz - cz) < 2.6) continue;
    const sc = 0.78 + rnd() * 0.44;
    savanna.push([gx, Y - 0.02, gz, sc, sc * (0.85 + rnd() * 0.35), sc, rnd() * 6.28]);
  }
  makeInstanced(grp, 'F-savanna-grass', pb => {
    const cols = [PAL.flowerYellow.hex, PAL.rubikY.hex, PAL.rubikO.hex, PAL.meadow.hex];
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + 0.2, r = k === 0 ? 0 : 0.22;
      pb.push(new THREE.ConeGeometry(0.09, 0.6, 4), cols[k % cols.length], Math.cos(a) * r, 0.28, Math.sin(a) * r, a, 0, k === 0 ? 0 : -0.26);
    }
  }, savanna, 0.52);

  // 7. Rêu + cỏ chân tường, chân đá, mép lối đi (InstancedMesh ≤ 40 cụm, 0.8 × 0.15 × 0.3 m, tên có 'moss')
  const mossList = [];
  for (const h of HUTS) {
    for (let k = 0; k < 4 && mossList.length < 40; k++) {
      const a = h.ry + 1.1 + k * 1.35;
      mossList.push([h.x + Math.cos(a) * (h.r + 0.28), Y, h.z + Math.sin(a) * (h.r + 0.28), 1, 1, 1, a + Math.PI / 2]);
    }
  }
  for (let i = 4; i < trail.length - 4 && mossList.length < 40; i += 3) {
    const [tx, tz] = trail[i], [nx, nz, ry] = nrmAt(trail, i), s = i % 2 ? 1 : -1;
    const mx = tx + nx * s * 2.25, mz = tz + nz * s * 2.25;
    if (!inPond(mx, mz, 0) && distPoly(creek, mx, mz) > 2.8) {
      mossList.push([mx, Y, mz, 0.9 + rnd() * 0.3, 1, 0.9 + rnd() * 0.3, ry]);
    }
  }
  makeInstanced(grp, 'F-wall-moss', pb => {
    pb.ball(0.24, -0.18, 0.06, 0, cGrass, 1.4, 0.45, 0.9);
    pb.ball(0.2, 0.16, 0.05, 0.04, PAL.grassD.hex, 1.3, 0.42, 0.85);
    pb.cone(0.06, 0.22, 0, 0.02, -0.04, cLeaf, 4, 0.4);
  }, mossList, 0.42);

  root.add(grp);
  return grp;
}
