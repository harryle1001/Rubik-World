// detail/k-plus.js — Mở rộng lớp chi tiết khu K ("Sân bay Cánh Diều"):
// vạch sơn sân đỗ & đường lăn rõ từ trên cao, thảm cỏ tươi quanh đường băng/nhà ga, cụm hoa dại, phụ kiện sân đỗ, cây/bụi viền InstancedMesh.
import * as THREE from 'three';
import { Acc, PHI, bench } from './kit.js';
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

/** Bồn hoa tròn thấp (≤ 0,24 m) viền đá kem + cỏ + hoa nhiều màu. */
function flowerBedPlus(A, x, y, z, r, k = 0) {
  A.n.bed = (A.n.bed || 0) + 1;
  A.pad(x, y + 0.015, z, r * 2 + 0.65, r * 2 + 0.65, 'stoneCreamD', 0, true);
  A.pad(x, y + 0.035, z, r * 2, r * 2, 'grassD', 0, true);
  const n = Math.round(r * 6 + 4);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.82 * Math.sqrt((i + 0.5) / n);
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
    A.box(fx, y + 0.06, fz, 0.30, 0.13, 0.30, 'leaf', a);
    A.box(fx, y + 0.14, fz, 0.22, 0.09, 0.22, FLOWERS[(i + k) % FLOWERS.length], a + 0.4);
  }
}

/** Cụm hoa dại + cỏ trên thảm cỏ quanh sân bay (cao ≤ 0,22 m). */
function wildFlowers(A, x, y, z, r, k = 0) {
  A.pad(x, y + 0.01, z, r * 2.1, r * 1.6, 'grassD', k * 0.7, true);
  const n = Math.round(r * 4 + 4);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.78 * Math.sqrt((i + 0.4) / n);
    A.box(x + Math.cos(a) * d, y + 0.06, z + Math.sin(a) * d, 0.24, 0.12, 0.24, FLOWERS[(i + k) % FLOWERS.length], a);
  }
}

/** Nón giao thông sân bay (cam + sọc trắng, cao 0,46 m) có đăng ký va chạm. */
function trafficCone(A, x, y, z) {
  A.n.cone = (A.n.cone || 0) + 1;
  A.box(x, y, z, 0.36, 0.05, 0.36, 'iron');
  A.cone(x, y + 0.05, z, 0.15, 0.40, 'rubikO', 7);
  A.cyl(x, y + 0.20, z, 0.11, 0.08, 'flowerWhite', 7);
  A.solid(x, z, 0.36, 0.36, 0, y + 0.46);
}

/** Thùng hàng + thùng phuy cạnh nhà chứa máy bay. */
function cargoCluster(A, x, y, z, ry = 0) {
  A.n.cargo = (A.n.cargo || 0) + 1;
  A.box(x, y, z, 0.9, 0.8, 0.9, 'wood', ry);
  A.box(x + 0.95, y, z + 0.1, 0.75, 0.65, 0.75, 'woodD', ry + 0.2);
  A.cyl(x + 0.4, y + 0.8, z, 0.26, 0.55, 'rubikB', 8);
  A.solid(x + 0.4, z, 1.9, 1.1, ry, y + 1.35);
}

/** Vạch sơn sân đỗ + đường lăn + sân nhà ga (độ dày rõ từ camera trên cao 55 m). */
function paintApron(A, Y) {
  const py = Y + 0.025;   // mặt trên Y + 0,085 (nổi rõ trên nền sân đỗ Y + 0,05 mà không gây nhấp nháy)
  // Khung viền sân đỗ chính: x = 107.7..177.7, z = 140.7..156.7
  const x0 = 108.2, x1 = 177.2, z0 = 141.4, z1 = 156.2;
  // Đường biên trước (chừa khoảng đường lăn x = 139.2..146.2)
  A.pad((x0 + 139.2) / 2, py, z1, 139.2 - x0, 0.45, 'rubikY');
  A.pad((146.2 + x1) / 2, py, z1, x1 - 146.2, 0.45, 'rubikY');
  // Đường biên tây, đông và đường hành lang dịch vụ phía bắc
  A.pad(x0, py, (z0 + z1) / 2, 0.45, z1 - z0, 'rubikY');
  A.pad(x1, py, (z0 + z1) / 2, 0.45, z1 - z0, 'rubikY');
  A.pad((x0 + x1) / 2, py, 148.9, x1 - x0, 0.42, 'rubikY');

  // Đường lăn (x = 138.7..146.7, z = 156.2..159.5): vạch tim vàng + 2 vạch biên + vạch dừng chữ nhật trước đường băng
  A.pad(142.7, py, 157.8, 0.5, 3.2, 'rubikY');
  A.pad(139.2, py, 157.8, 0.35, 3.2, 'rubikY');
  A.pad(146.2, py, 157.8, 0.35, 3.2, 'rubikY');
  for (let x = 139.6; x <= 145.8; x += 1.2) A.pad(x, py + 0.005, 159.1, 0.7, 0.38, 'rubikY');

  // 4 ô đỗ máy bay rõ từ trên cao (x = 117.7, 139.7, 161.7, 183.7): chữ T vàng + 2 cạnh bên + vạch đứt dẫn vào
  for (const hx of [117.7, 139.7, 161.7, 183.7]) {
    A.pad(hx, py + 0.005, 153.2, 0.48, 6.2, 'rubikY');     // trục dọc dẫn vào chỗ đỗ
    A.pad(hx, py + 0.005, 150.2, 4.4, 0.48, 'rubikY');     // thanh ngang mũi máy bay
    A.pad(hx, py + 0.005, 155.8, 5.2, 0.42, 'rubikY');     // vạch ngang đuôi máy bay
    for (const sx of [-5.2, 5.2]) {
      for (let z = 150.8; z <= 155.6; z += 1.5) A.pad(hx + sx, py, z, 0.32, 0.9, 'rubikY');
    }
  }

  // Vùng an toàn gạch chéo trước cửa 2 hangar & trạm xe cứu hoả
  for (const bx of [117.7, 139.7]) {
    for (let i = -2; i <= 2; i++) A.pad(bx + i * 1.3, py, 148.2, 0.45, 1.5, i % 2 ? 'rubikY' : 'rubikW', 0.65);
  }
  for (let i = 0; i < 6; i++) A.pad(172.0 + i * 0.9, py, 145.2, 0.38, 2.2, i % 2 ? 'rubikY' : 'rubikW', 0.65);

  // Vạch qua đường trắng (zebra crosswalk) trước sảnh nhà ga (x = 189.5..197.9, z = 149.4) & mép sân thuỷ phi cơ
  for (let i = 0; i < 6; i++) A.pad(190.0 + i * 1.45, py + 0.005, 149.4, 0.72, 2.4, 'rubikW');
  for (let i = 0; i < 4; i++) A.pad(178.4, py + 0.005, 151.0 + i * 1.45, 2.0, 0.68, 'rubikW');

  // 2 ô đỗ xe dịch vụ (x = 181.7 và 206.2)
  for (const vx of [181.7, 206.2]) {
    A.pad(vx - 1.6, py, 150.0, 0.28, 3.6, 'rubikW');
    A.pad(vx + 1.6, py, 150.0, 0.28, 3.6, 'rubikW');
    A.pad(vx, py, 148.2, 3.5, 0.28, 'rubikW');
  }

  // Điểm phản quang xanh/vàng dọc mép sân đỗ
  for (let x = 110; x <= 176; x += 6) {
    if (x > 138 && x < 147) continue;
    A.pad(x, py + 0.008, 156.2, 0.45, 0.45, 'rubikB', 0.78);
  }
}

/** Kiểm tra điểm trống mở rộng (cho phép đặt ở dải viền ngoài P.rect). */
function freeExt(P, x, z, r = 0.5) {
  for (const b of P.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
  for (const c of P.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
  for (const q of P.placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
  return true;
}

/** Mảng cỏ sáng quanh sân bay (loại trừ đường băng, sân đỗ, hangar, nhà ga, đường nối bắc). */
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

/** Nâng cấp mật độ khu K: vạch sơn sân đỗ rõ, thảm cỏ tươi quanh sân bay, hoa dại, phụ kiện, cây viền InstancedMesh. */
export function enhanceK(ctx, A, P, R, Y, H) {
  const extraTufts = [];
  const isHard = (x, z, r = 0) => {
    if (x > 100 - r && x < 215 + r && z > 158 - r && z < 173.5 + r) return true;   // đường băng + lề
    if (x > 99 - r && x < 211 + r && z > 130.5 - r && z < 160 + r) return true;    // sân đỗ + hangar + tháp + nhà ga
    if (x > 144.5 - r && x < 153.5 + r && z > 116 && z < 138) return true;         // lối đi nối phía bắc
    return false;
  };
  const flatSlope = (x, z) => Math.abs(H(x + 1.2, z) - H(x - 1.2, z)) < 0.9 && Math.abs(H(x, z + 1.2) - H(x, z - 1.2)) < 0.9;

  // 1) Vạch sơn sân đỗ & đường lăn sắc nét
  paintApron(A, Y);

  // 2) Bồn hoa hai bên sảnh nhà ga (chừa rộng 7 m lối chính giữa x = 190..197) + 2 bồn phía nam đường băng
  let nb = 0;
  for (const [bx, bz] of [
    [185.4, 146.8], [188.8, 146.8], [198.6, 146.8], [202.0, 146.8],
    [128.0, 174.5], [184.0, 174.5],
  ]) {
    if (freeExt(P, bx, bz, 1.35)) { flowerBedPlus(A, bx, H(bx, bz), bz, 1.3, nb++); P.reserve(bx, bz, 1.5); }
  }

  // 3) Thảm cỏ tươi & đồng cỏ sáng bao quanh đường băng và khu nhà ga (làm nổi bật sân bay từ trên cao)
  const okGrass = (x, z, r) => !isHard(x, z, r * 0.75);
  grassPatchesGuarded(A, P, R, [84, 122, 232, 190], 48, H, 2.6, 5.4, okGrass, ['grass', 'meadow', 'grass']);

  // 4) Cụm hoa dại + cỏ dọc mép nam đường băng, hai đầu đường băng, và cạnh nhà ga
  for (let x = 104, i = 0; x <= 210; x += 9.5, i++) {
    const z = 174.0 + (i % 2) * 1.4;
    if (!isHard(x, z, 0.4) && flatSlope(x, z)) {
      const y = H(x, z);
      wildFlowers(A, x, y, z, 1.15, i);
      for (let k = 0; k < 3; k++) extraTufts.push([x + (R() - 0.5) * 1.8, y, z + (R() - 0.5) * 1.4, 0.9 + R() * 0.6, R() * 6.28]);
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = 88 + R() * 140, z = i < 8 ? 126 + R() * 6 : 176 + R() * 10;
    if (!isHard(x, z, 1.0) && flatSlope(x, z)) {
      const y = H(x, z);
      wildFlowers(A, x, y, z, 1.0, i + 5);
      extraTufts.push([x, y, z, 1.0 + R() * 0.5, R() * 6.28]);
    }
  }

  // 5) Phụ kiện sân bay: nón giao thông dọc mép sân đỗ, ghế nghỉ, thùng hàng cạnh kho
  for (const cx of [111.5, 124.0, 133.5, 148.5, 155.5, 168.0, 177.0, 190.5]) {
    if (freeExt(P, cx, 158.0, 0.35)) { trafficCone(A, cx, Y, 158.0); P.reserve(cx, 158.0, 0.4); }
  }
  for (const [bx, bz, ry] of [
    [186.8, 145.9, 0], [200.6, 145.9, 0],
    [136.0, 175.2, Math.PI], [176.0, 175.2, Math.PI],
  ]) {
    if (freeExt(P, bx, bz, 1.1)) { bench(A, bx, H(bx, bz), bz, ry, 1.6); P.reserve(bx, bz, 1.1); }
  }
  if (freeExt(P, 106.5, 141.0, 1.1)) { cargoCluster(A, 106.5, Y, 141.0, 0.15); P.reserve(106.5, 141.0, 1.1); }
  if (freeExt(P, 156.5, 143.6, 1.1)) { cargoCluster(A, 156.5, Y, 143.6, -0.2); P.reserve(156.5, 143.6, 1.1); }

  // 6) Cụm cây & bụi InstancedMesh quanh sân bay (tránh 2 đầu đường băng để thông hướng cất/hạ cánh)
  const okTree = (x, z) => {
    if (isHard(x, z, 2.2)) return false;
    if ((x < 106 || x > 209) && z > 155 && z < 176) return false;   // chừa hành lang cất/hạ cánh
    return flatSlope(x, z);
  };
  const okBush = (x, z) => !isHard(x, z, 1.2) && flatSlope(x, z);

  const placedTrees = [], treeList = [];
  const freeTree = (x, z, r) => {
    if (x >= 98.7 && x <= 216.7 && z >= 137.7 && z <= 177.7) {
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
    for (let k = 0; k < 2; k++) {
      const a = R() * 6.28, d = 0.55 + R() * 0.4;
      extraTufts.push([x + Math.cos(a) * d, y + 0.02, z + Math.sin(a) * d, 0.9 + R() * 0.5, R() * 6.28]);
    }
    return [x, y, z, s, R() * 6.28, ty];
  };

  const TREE_TYPES = [0, 0, 0, 1, 1, 1, 2, 2, 2, 4, 3];
  const bands = [
    [82, 118, 144, 134, 24],    // tây bắc (sau 2 hangar)
    [155, 118, 232, 136, 30],   // đông bắc (sau tháp điều khiển & nhà ga)
    [82, 175, 230, 192, 34],    // dọc phía nam đường băng
    [82, 134, 99, 156, 10],     // mép tây
    [213, 134, 232, 156, 10],   // mép đông cạnh nhà ga
  ];
  for (const [rx0, rz0, rx1, rz1, target] of bands) {
    let cnt = 0;
    for (let t = 0; t < 400 && cnt < target; t++) {
      const cx = rx0 + R() * (rx1 - rx0), cz = rz0 + R() * (rz1 - rz0);
      if (!okTree(cx, cz) || !freeTree(cx, cz, 1.5)) continue;
      treeList.push(addTree(cx, cz, 1.45, TREE_TYPES[Math.floor(R() * TREE_TYPES.length)], 0.95 + R() * 0.45));
      cnt++;
      if (cnt < target && R() < 0.55) {
        const a = R() * 6.28, d = 2.4 + R() * 0.9;
        const bx = cx + Math.cos(a) * d, bz = cz + Math.sin(a) * d;
        if (bx >= rx0 && bx <= rx1 && bz >= rz0 && bz <= rz1 && okTree(bx, bz) && freeTree(bx, bz, 1.35)) {
          treeList.push(addTree(bx, bz, 1.35, TREE_TYPES[Math.floor(R() * TREE_TYPES.length)], 0.8 + R() * 0.45));
          cnt++;
        }
      }
    }
  }

  let nbush = 0;
  for (let t = 0; t < 700 && nbush < 54; t++) {
    const x = 84 + R() * 148, z = 120 + R() * 72;
    if (!okBush(x, z) || !freeTree(x, z, 0.85)) continue;
    placedTrees.push([x, z, 0.85]);
    treeList.push([x, H(x, z) - 0.03, z, 0.8 + R() * 0.65, R() * 6.28, 5]);
    nbush++;
  }

  return { tufts: extraTufts, trees: treeLayerPlus(treeList, 'K', ctx) };
}
