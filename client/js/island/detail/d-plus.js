// detail/d-plus.js — Mở rộng lớp chi tiết khu D ("Thể thao & Rubik Kart"): bồn hoa quanh đường đua, tiểu cảnh,
// mảng cỏ (tránh sân thể thao/đường nhựa), và cụm cây/bụi viền InstancedMesh (gắn userData.itemR).
import * as THREE from 'three';
import { Acc, PHI, bench, tires, grassPatches } from './kit.js';
import { matV } from '../standard.js';

const TREE = [
  ['leaf', 'grass', 0], ['leafD', 'leaf', 0], ['forest', 'leafD', 1],
  ['rubikO', 'rubikY', 0], ['rubikY', 'flowerYellow', 0], ['grass', 'leaf', 2], ['roofL', 'rubikO', 0],
];
const _treeGeo = new Map();
function treeGeo(t) {
  if (_treeGeo.has(t)) return _treeGeo.get(t);
  const [c1, c2, kind] = TREE[t], A = new Acc();
  if (kind === 2) {
    A.sph(0, 0.55, 0, 0.75, c1, false, 0.8);
    A.sph(0.55, 0.4, 0.2, 0.5, c2, false, 0.8);
  } else {
    A.cyl(0, 0, 0, 0.2, 2.2, 'woodD', 6);
    if (kind === 0) {
      A.sph(0, 3.7, 0, 1.5, c1);
      A.sph(0.55, 4.3, 0.25, 0.95, c2);
    } else {
      A.cone(0, 2.2, 0, 1.55, 2.0, c1);
      A.cone(0, 3.5, 0, 1.2, 1.8, c2);
      A.cone(0, 4.7, 0, 0.82, 1.6, c1);
    }
  }
  const g = A.merge(A.s);
  _treeGeo.set(t, g);
  return g;
}

/** Tạo các InstancedMesh cây/bụi (sửa lỗi rớt out.push trong kit.js), gắn userData.itemR = 3 và collider thân cây. */
export function treeLayerPlus(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) (by[it[5]] = by[it[5]] || []).push(it);
  for (const t in by) {
    const L = by[t], im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const sc = new THREE.Vector3(), p = new THREE.Vector3(), isBush = TREE[t][2] === 2;
    L.forEach(([x, y, z, s, ry], i) => {
      e.set(0, ry, 0); q.setFromEuler(e);
      im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      if (!isBush && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.4 * s });
    });
    im.instanceMatrix.needsUpdate = true;
    im.name = name + (isBush ? '-grass-bush-' : '-trees-') + t;
    im.castShadow = false;
    im.receiveShadow = false;
    im.userData.itemR = 3;
    im.computeBoundingSphere();
    out.push(im);
  }
  return out;
}

const FLOWERS = ['flowerRed', 'flowerYellow', 'flowerPink', 'flowerWhite', 'rubikB', 'rubikO'];

/** Bồn hoa tròn thấp (cao tổng ≤ 0,24 m → bước qua êm, nổi bật từ trên cao). */
export function flowerBedPlus(A, x, y, z, r, k = 0) {
  A.n.bed = (A.n.bed || 0) + 1;
  A.pad(x, y + 0.015, z, r * 2 + 0.65, r * 2 + 0.65, 'stoneCreamD', 0, true);
  A.pad(x, y + 0.035, z, r * 2, r * 2, 'grassD', 0, true);
  const n = Math.round(r * 6 + 4);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.82 * Math.sqrt((i + 0.5) / n);
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
    A.box(fx, y + 0.06, fz, 0.34, 0.12, 0.34, 'leaf', a);
    A.box(fx, y + 0.14, fz, 0.28, 0.10, 0.28, FLOWERS[(i + k) % FLOWERS.length], a + 0.4);
  }
}

/** Luống hoa dài theo hướng ry (dài w, rộng d, cao ≤ 0,24 m): viền đá kem + thảm cỏ tối + hoa nhiều màu. */
export function flowerStrip(A, x, y, z, w, d, ry = 0, k = 0) {
  A.n.strip = (A.n.strip || 0) + 1;
  A.pad(x, y + 0.015, z, w + 0.36, d + 0.36, 'stoneCreamD', ry);
  A.pad(x, y + 0.035, z, w, d, 'grassD', ry);
  const c = Math.cos(ry), s = Math.sin(ry);
  const nx = Math.max(3, Math.round(w / 0.62)), nz = Math.max(1, Math.round(d / 0.55));
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const u = -w * 0.42 + (w * 0.84) * (nx > 1 ? ix / (nx - 1) : 0.5);
      const v = nz > 1 ? -d * 0.32 + (d * 0.64) * (iz / (nz - 1)) : 0;
      const px = x + u * c + v * s, pz = z - u * s + v * c;
      A.box(px, y + 0.06, pz, 0.30, 0.12, 0.28, (ix + iz) % 2 ? 'leaf' : 'leafD', ry + ix * 0.3);
      A.box(px, y + 0.14, pz, 0.22, 0.09, 0.22, FLOWERS[(ix * 3 + iz + k) % FLOWERS.length], ry + 0.5);
    }
  }
}

/** Cụm hoa dại + lá nhỏ trên mặt đất (không cần viền đá, cao ≤ 0,22 m). */
function wildFlowers(A, x, y, z, r, k = 0) {
  A.pad(x, y + 0.01, z, r * 2, r * 1.6, 'grassD', k * 0.7, true);
  const n = Math.round(r * 4 + 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.75 * Math.sqrt((i + 0.4) / n);
    A.box(x + Math.cos(a) * d, y + 0.06, z + Math.sin(a) * d, 0.24, 0.13, 0.24, FLOWERS[(i + k) % FLOWERS.length], a);
  }
}

/** Kiểm tra điểm trống mở rộng (cho phép đặt ở dải viền ngoài P.rect, vẫn tránh hộp nhà, cây và vật đã đặt). */
function freeExt(P, x, z, r = 0.5) {
  for (const b of P.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
  for (const c of P.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
  for (const q of P.placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
  return true;
}

/** Mảng cỏ sáng có kiểm tra điều kiện mặt cứng (không đè sân tennis, đường nhựa, đường đua). */
function grassPatchesGuarded(A, P, R, reg, n, H, rMin, rMax, ok, cols = ['grass', 'meadow', 'grass']) {
  let c = 0;
  for (let t = 0; t < n * 16 && c < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]);
    const r = rMin + R() * (rMax - rMin);
    if (!ok(x, z, r) || !freeExt(P, x, z, r * 0.45)) continue;
    let y = H(x, z), yMin = y;
    for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
      const hy = H(x + dx * 0.8, z + dz * 0.8);
      if (hy > y) y = hy;
      if (hy < yMin) yMin = hy;
    }
    if (y - yMin > 0.45) continue;
    A.pad(x, y + 0.02 + (c % 3) * 0.01, z, r * 2, r * 2 * (0.7 + R() * 0.3), cols[c % cols.length], R() * 3, true);
    c++;
  }
  A.n.grass = (A.n.grass || 0) + c;
  return c;
}

/** Bọc tạo vị trí cây/bụi cả ngoài viền mở rộng quanh khu D. */
function placeTreesD(P, R, H, track, extraTufts) {
  const { TCX, TCZ, HA, HB, rr } = track;
  const sdTrack = (x, z) => {
    const qx = Math.abs(x - TCX) - (HA - rr), qz = Math.abs(z - TCZ) - (HB - rr);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
  };
  const isRoad = (x, z) => (z > -7.8 && z < -1.2 && x > 154 && x < 296) || (z > -4.2 && z < 4.2 && x < 166);
  const isSports = (x, z) => x > 162 && x < 221.5 && z > -30.5 && z < 29.5;
  const isHouses = (x, z) => x > 205 && x < 286 && z > -28 && z < -7.5;
  const flatSlope = (x, z) => Math.abs(H(x + 1.2, z) - H(x - 1.2, z)) < 0.9 && Math.abs(H(x, z + 1.2) - H(x, z - 1.2)) < 0.9;
  const okTree = (x, z) => {
    const sd = sdTrack(x, z);
    if (sd > -6.3 && sd < 2.4) return false;       // tránh mặt đường đua + dải lề sát đường đua
    if (isRoad(x, z) || isSports(x, z) || isHouses(x, z)) return false;
    return flatSlope(x, z);
  };
  const okBush = (x, z) => {
    const sd = sdTrack(x, z);
    if (sd > -6.0 && sd < 1.8) return false;
    if (isRoad(x, z) || isSports(x, z)) return false;
    if (Math.hypot(x - 223, z) < 4.5) return false;
    return flatSlope(x, z);
  };

  const placedTrees = [];
  const freeTree = (x, z, r) => {
    if (x >= 159 && x <= 287 && z >= -32 && z <= 32) {
      if (!P.free(x, z, r)) return false;
    } else {
      for (const b of P.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
      for (const c of P.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
      for (const q of P.placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
    }
    for (const pt of placedTrees) if (Math.hypot(x - pt[0], z - pt[1]) < pt[2] + r) return false;
    return true;
  };
  const addTree = (x, z, r, ty, s) => {
    placedTrees.push([x, z, r]);
    P.reserve(x, z, r * 0.7);
    const y = H(x, z) - 0.04;
    const out = [x, y, z, s, R() * 6.28, ty];
    // thêm 2 bụi cỏ chân gốc để nối mềm với mặt đất
    for (let k = 0; k < 2; k++) {
      const a = R() * 6.28, d = 0.55 + R() * 0.4;
      extraTufts.push([x + Math.cos(a) * d, y + 0.02, z + Math.sin(a) * d, 0.9 + R() * 0.6, R() * 6.28]);
    }
    return out;
  };

  const list = [];
  const TREE_TYPES = [0, 0, 0, 1, 1, 1, 2, 2, 2, 4, 3];
  // 1) Viền cây rậm quanh 4 cạnh ngoài khu D (bắc sau nhà, đông & nam đường đua, tây sân thể thao)
  const rings = [
    [152, -42, 296, -27, 42],   // viền bắc (sau dãy nhà & nhà kính)
    [285, -28, 300, 39, 34],    // viền đông (ngoài đường đua & đài thiên văn)
    [152, 30.5, 296, 42, 38],   // viền nam (ngoài đường đua & sân tennis)
    [146, -28, 162, 30, 22],    // viền tây (tránh trục đường z = -4..4)
  ];
  for (const [rx0, rz0, rx1, rz1, target] of rings) {
    let cnt = 0;
    for (let t = 0; t < 500 && cnt < target; t++) {
      const cx = rx0 + R() * (rx1 - rx0), cz = rz0 + R() * (rz1 - rz0);
      if (!okTree(cx, cz) || !freeTree(cx, cz, 1.5)) continue;
      const ty = TREE_TYPES[Math.floor(R() * TREE_TYPES.length)];
      list.push(addTree(cx, cz, 1.45, ty, 0.95 + R() * 0.45));
      cnt++;
      // ghép cụm 2 cây sát nhau (tán xoè tự nhiên như concept)
      if (cnt < target && R() < 0.55) {
        const a = R() * 6.28, d = 2.4 + R() * 0.9;
        const bx = cx + Math.cos(a) * d, bz = cz + Math.sin(a) * d;
        if (bx >= rx0 && bx <= rx1 && bz >= rz0 && bz <= rz1 && okTree(bx, bz) && freeTree(bx, bz, 1.35)) {
          const ty2 = TREE_TYPES[Math.floor(R() * TREE_TYPES.length)];
          list.push(addTree(bx, bz, 1.35, ty2, 0.8 + R() * 0.45));
          cnt++;
        }
      }
    }
  }

  // 2) Cây điểm nhấn quanh 4 góc ngoài đường đua & sân trong rộng
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (const [dx, dz] of [[2.8, 2.8], [6.5, 1.5], [1.5, 6.0]]) {
      const x = TCX + sx * (HA - rr + dx), z = TCZ + sz * (HB - rr + dz);
      if (okTree(x, z) && freeTree(x, z, 1.35)) {
        list.push(addTree(x, z, 1.35, TREE_TYPES[Math.floor(R() * TREE_TYPES.length)], 0.9 + R() * 0.35));
      }
    }
  }
  // 4 cây nhỏ ở góc sân trong đường đua (không chắn tầm nhìn khán đài)
  for (const [ix, iz] of [[TCX - 21, TCZ + 5.5], [TCX + 22, TCZ + 5.5], [TCX - 21, TCZ - 5.5], [TCX + 21, TCZ - 5.5]]) {
    if (okTree(ix, iz) && freeTree(ix, iz, 1.3)) {
      list.push(addTree(ix, iz, 1.3, R() < 0.5 ? 0 : 3, 0.82 + R() * 0.25));
    }
  }

  // 3) Bụi cây thấp (type 5 — tên có 'grass' → không chặn đường) rải quanh viền đường đua, nhà, và rừng ngoài
  let nb = 0;
  for (let t = 0; t < 800 && nb < 68; t++) {
    const x = 148 + R() * 150, z = -40 + R() * 80;
    if (!okBush(x, z) || !freeTree(x, z, 0.85)) continue;
    placedTrees.push([x, z, 0.85]);
    list.push([x, H(x, z) - 0.03, z, 0.8 + R() * 0.65, R() * 6.28, 5]);
    nb++;
  }
  return list;
}

/** Nâng cấp mật độ khu D: bồn hoa quanh đường đua, lốp màu, ghế nghỉ, mảng cỏ có lọc, cây viền rậm. */
export function enhanceD(ctx, A, P, R, Y, H, track, nfStart = 0) {
  const { TCX, TCZ, HA, HB, rr, off } = track;
  const sdTrack = (x, z) => {
    const qx = Math.abs(x - TCX) - (HA - rr), qz = Math.abs(z - TCZ) - (HB - rr);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;
  };
  const extraTufts = [];

  // 1) Bồn hoa dài (luống hoa thấp ≤ 0,24 m) quanh mép ngoài đường đua (tránh dải đường phố z = -7,5..-2,9)
  let nf = nfStart;
  const northX = [231, 241, 251, 261, 271];
  for (const x of northX) {
    const z = TCZ - HB - 1.25;   // gọn trên dải cỏ giữa lề đỏ-trắng (-0,78) và mép vỉa hè (-2,9)
    if (freeExt(P, x, z, 0.55)) {
      flowerStrip(A, x, Y, z, 4.2, 0.85, 0, nf++);
      P.reserve(x, z, 0.9);
    }
  }
  const southX = [235, 245, 260, 270];
  for (const x of southX) {
    const z = TCZ + HB + 1.8;
    if (freeExt(P, x, z, 0.85)) {
      flowerStrip(A, x, Y, z, 4.6, 1.1, 0, nf++);
      P.reserve(x, z, 1.1);
    }
  }
  for (const z of [TCZ - 3.5, TCZ + 3.5]) {
    const xe = TCX + HA + 1.9;
    if (freeExt(P, xe, z, 0.85)) { flowerStrip(A, xe, Y, z, 4.2, 1.1, Math.PI / 2, nf++); P.reserve(xe, z, 1.1); }
    const xw = TCX - HA - 1.9;
    if (freeExt(P, xw, z, 0.85)) { flowerStrip(A, xw, Y, z, 3.8, 1.0, Math.PI / 2, nf++); P.reserve(xw, z, 1.0); }
  }

  // 2) Bồn hoa tròn (flowerBedPlus) bên trong sân giữa đường đua + các góc ngoài phía nam/đông (tránh đường phố bắc)
  const cornerSpots = [
    [231.0, 14.5], [231.0, 21.2], [275.8, 13.5], [275.8, 20.5],
    [243.5, 21.8], [257.5, 21.8], [267.5, 21.8], [239.0, 12.6],
    [287.5, 3.5], [287.5, 26.5], [283.5, 32.5], [226.5, 32.5],
  ];
  for (const [bx, bz] of cornerSpots) {
    if (freeExt(P, bx, bz, 1.45)) { flowerBedPlus(A, bx, Y, bz, 1.45, nf++); P.reserve(bx, bz, 1.6); }
  }

  // 3) Cụm hoa dại + cỏ dọc lối đi & sân trong đường đua (tránh dải đường phố bắc z = -7,8..-2,4 và điểm đứng 223,0)
  for (let i = 0; i < 24; i++) {
    const [fx, fz] = off(2.1 + (i % 3) * 0.9, (i + 0.35) / 24);
    if (fx > 160 && fx < 287 && fz > -31 && fz < 31 && !(fz > -7.8 && fz < -2.3) && Math.hypot(fx - 223, fz) > 4.0 && freeExt(P, fx, fz, 0.6)) {
      wildFlowers(A, fx, Y, fz, 0.9 + (i % 2) * 0.35, nf++);
      for (let j = 0; j < 2; j++) extraTufts.push([fx + (R() - 0.5) * 1.4, Y, fz + (R() - 0.5) * 1.4, 0.85 + R() * 0.5, R() * 6.28]);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = TCX - 20 + R() * 40, z = TCZ - 8 + R() * 16;
    if (sdTrack(x, z) < -6.3 && P.free(x, z, 0.8)) {
      wildFlowers(A, x, Y, z, 1.0, nf++);
      extraTufts.push([x, Y, z, 1.0 + R() * 0.4, R() * 6.28]);
    }
  }

  // 4) Ghế băng gỗ dọc mép cỏ nam & đông đường đua (tránh mép đường phố bắc)
  for (const [bx, bz, ry] of [
    [239, TCZ + HB + 2.4, Math.PI], [266, TCZ + HB + 2.4, Math.PI],
    [TCX + HA + 2.4, TCZ, -Math.PI / 2],
    [251, TCZ + 3.5, Math.PI],
  ]) {
    if (freeExt(P, bx, bz, 1.1)) { bench(A, bx, Y, bz, ry, 1.6); P.reserve(bx, bz, 1.1); }
  }

  // 5) Thêm lốp màu Rubik ở các góc cua bên trong sân để rõ từ trên cao
  for (const [tx, tz] of [
    [TCX - HA + rr + 0.5, TCZ - HB + rr + 0.5],
    [TCX + HA - rr - 0.5, TCZ - HB + rr + 0.5],
    [TCX + HA - rr - 0.5, TCZ + HB - rr - 0.5],
    [TCX - HA + rr + 0.5, TCZ + HB - rr - 0.5],
  ]) {
    if (P.take2(tx, tz, 0.8)) tires(A, tx, Y, tz, 2);
  }

  // 6) Mảng cỏ sáng (tránh tuyệt đối sân tennis, hồ bơi, sân khấu, đường nhựa, mặt đường đua)
  const okGrass = (x, z, r) => {
    const sd = sdTrack(x, z);
    if (sd > -6.0 - r * 0.4 && sd < 0.8 + r * 0.4) return false;
    if (x > 162 - r && x < 222 + r && z > -31 - r && z < 30 + r) return false;
    if (z > -8.5 - r && z < -1.0 + r && x > 154 && x < 292) return false;
    return true;
  };
  grassPatchesGuarded(A, P, R, [152, -38, 294, 38], 36, H, 2.6, 5.2, okGrass);

  // 7) Cây + bụi InstancedMesh quanh viền & góc khu D
  const T = placeTreesD(P, R, H, track, extraTufts);
  return { tufts: extraTufts, trees: treeLayerPlus(T, 'D', ctx) };
}
