// detail/b-plus.js — Nâng mật độ & áo mặt tiền khu B "Đồi thông & Phố Đà Lạt" (đợt 2, vòng 2).
// - Cây/bụi 5 loại tán nhiều khối 2–3 tông (72% xanh thông/lá rộng, 20% vàng ấm, 8% cam đất — bỏ kẹo mút đỏ).
// - Nền phố/quảng trường B: đá lát 2 tông ấm + vỉa hè viền đá (2,5 cm polygonOffset, bỏ nền trắng chói).
// - Áo mặt tiền 16 nhà phố: khung cửa kính tối + bậu hoa, mái hiên sọc, gờ mái + ống khói (3 InstancedMesh).
// - Nông trại B: viền chữ X chuồng đỏ + đai silo, ao nông trại có cầu gỗ + lan can cạnh ruộng, rơm & hàng rào gỗ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../standard.js';
import { Acc, PHI, flowerBed } from './kit.js';

// 5 loại cây/bụi gộp gọn (chỉ 5 draw calls): 0=thông 3 tầng xanh, 1=tán rộng 3 khối xanh, 2=tán rộng vàng ấm, 3=tán rộng cam đất, 4=bụi thấp 3 khối
const TREE = [
  ['forest', 'leafD', 'leaf', 'pine'],
  ['leaf', 'grass', 'leafD', 'broad'],
  ['rubikY', 'flowerYellow', 'meadow', 'broad'],
  ['rubikO', 'rubikY', 'roofL', 'broad'],
  ['grass', 'leaf', 'leafD', 'bush'],
];

function treeGeo(t) {
  const [c1, c2, c3, kind] = TREE[t], A = new Acc();
  if (kind === 'bush') {
    A.sph(0, 0.48, 0, 0.72, c1, false, 0.78);
    A.sph(0.52, 0.38, 0.22, 0.52, c2, false, 0.76);
  } else if (kind === 'pine') {
    A.cyl(0, 0, 0, 0.22, 2.1, 'woodD', 5);
    A.cone(0, 1.9, 0, 1.65, 2.15, c1);
    A.cone(0, 3.35, 0, 1.25, 1.9, c2);
    A.cone(0, 4.65, 0, 0.84, 1.65, c3);
  } else {
    // tán nhiều khối 3 tông tự nhiên (gọn đỉnh, không hình kẹo mút)
    A.cyl(0, 0, 0, 0.22, 2.35, 'woodD', 5);
    A.sph(0, 3.5, 0, 1.35, c1, false, 0.8);
    A.sph(0.76, 3.7, 0.35, 0.94, c2, false, 0.78);
    A.sph(-0.65, 3.6, -0.3, 0.9, c3, false, 0.78);
  }
  return A.merge(A.s);
}

/** Bản sao treeLayer đã sửa lỗi out.push(im) ở kit.js:323; gắn userData.itemR + vòng va chạm thân cây. */
export function treeLayerFixed(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) {
    // Ánh xạ các mã cũ (0..6) về 5 loại mới để giữ đúng tỉ lệ màu concept
    const mapOld = [1, 1, 0, 3, 2, 4, 3];
    const t = it[5] < 5 && it[6] === 'v2' ? it[5] : (mapOld[it[5]] ?? 0);
    (by[t] = by[t] || []).push(it);
  }
  for (const t in by) {
    const L = by[t];
    const im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    const isBush = TREE[t][3] === 'bush';
    L.forEach(([x, y, z, s, ry], i) => {
      e.set(0, ry, 0); q.setFromEuler(e);
      im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      if (!isBush && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.38 * s });
    });
    im.instanceMatrix.needsUpdate = true;
    im.name = name + (isBush ? '-grass-bush-' : '-trees-') + t;
    im.castShadow = false;
    im.receiveShadow = false;
    im.userData.itemR = isBush ? 1.6 : 3.2;
    im.computeBoundingSphere();
    out.push(im);
  }
  return out;
}

let _lushMat = null;
function lushMat() {
  if (!_lushMat) {
    _lushMat = matV().clone();
    _lushMat.polygonOffset = true;
    _lushMat.polygonOffsetFactor = -3;
    _lushMat.polygonOffsetUnits = -3;
  }
  return _lushMat;
}

function pushColoredBox(list, baseBox, x, y, z, w, d, color) {
  const g = baseBox.clone();
  g.scale(w, 1, d);
  g.translate(x, y, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = color.r; a[i * 3 + 1] = color.g; a[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  list.push(g);
}

/** Lát đá 2 tông ấm cho toàn bộ quảng trường & đường phố Đà Lạt (z: -193.8..-184.2) — xoá nền trắng chói. */
function buildStreetPavers(Y) {
  const baseBox = new THREE.BoxGeometry(1, 0.025, 1);
  baseBox.translate(0, 0.0125, 0);
  const parts = [];
  const yPad = Y + 0.016;
  const sw1 = PAL.stoneWarmL.color;
  const sw2 = PAL.stoneWarm.color;
  const curb = PAL.stoneCreamD.color;
  const road1 = PAL.stoneWarm.color.clone().lerp(PAL.stoneWarmD.color, 0.35);
  const road2 = PAL.stoneWarmD.color.clone().lerp(PAL.path.color, 0.25);

  const s = 1.618;
  const x0 = -63.0, x1 = 63.0;
  const zSide0 = -193.8, zSide1 = -184.2;
  const nx = Math.floor((x1 - x0) / s);
  const nz = Math.floor((zSide1 - zSide0) / s);
  for (let i = 0; i < nx; i++) {
    const x = x0 + (i + 0.5) * s;
    for (let j = 0; j < nz; j++) {
      const z = zSide0 + (j + 0.5) * s;
      const isCurb = j === 2; // bó vỉa phân cách vỉa hè & lòng đường lát đá
      const isSidewalk = j < 2;
      const col = isCurb ? curb
        : isSidewalk ? ((i + j) % 2 ? sw1 : sw2)
          : ((i + j) % 2 ? road1 : road2);
      pushColoredBox(parts, baseBox, x, yPad, z, s - 0.05, s - 0.05, col);
    }
  }
  baseBox.dispose();
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, lushMat());
  mesh.name = 'B-detail-grass-street-pavers';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 64;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return mesh;
}

/** Áo mặt tiền 16 nhà phố B (3 InstancedMesh): khung cửa kính tối + bậu hoa, mái hiên sọc, gờ mái + ống khói. */
function buildStreetFacades(houses, Y) {
  const winSpots = [], awnSpots = [], trimSpots = [];
  const awnColors = ['roof', 'shutter', 'rubikO', 'rubikB'];

  houses.forEach((b, hi) => {
    const cx = (b.x0 + b.x1) / 2;
    const w = b.x1 - b.x0;
    const zf = b.z1 + 0.06;
    const nWin = Math.max(2, Math.floor((w - 0.8) / 1.7));
    // Tầng 2: cửa sổ khung kem + kính tối + cửa chớp + bậu hoa
    for (let i = 0; i < nWin; i++) {
      const wx = b.x0 + (i + 0.5) * (w / nWin);
      winSpots.push([wx, Y + 2.85, zf, 1.0]);
    }
    // Tầng 1: cửa sổ bên cạnh cửa chính (tránh giữa nhà)
    if (w > 4.6) {
      winSpots.push([b.x0 + 1.05, Y + 1.05, zf, 0.92]);
      winSpots.push([b.x1 - 1.05, Y + 1.05, zf, 0.92]);
    }
    // Mái hiên sọc trên cửa tầng 1
    awnSpots.push([cx, Y + 2.38, zf + 0.45, Math.min(w - 0.5, 4.4), awnColors[hi % awnColors.length]]);
    // Gờ mái & ống khói gạch nhỏ trên mái
    trimSpots.push([cx, Y + 4.02, zf + 0.08, w + 0.12]);
  });

  // 1) Geometry cửa sổ + kính tối + bậu hoa (1 draw call)
  const wA = new Acc();
  wA.box(0, 0, 0, 0.96, 1.12, 0.09, 'stoneCreamL');        // khung ngoài
  wA.box(0, 0.08, 0.04, 0.72, 0.9, 0.06, 'iron');           // kính tối sâu
  wA.box(0, 0.08, 0.055, 0.66, 0.82, 0.04, 'glass');        // ánh kính lam xám
  wA.box(0, 0.52, 0.07, 0.72, 0.05, 0.04, 'stoneCreamL');   // đố ngang
  wA.box(0, 0.08, 0.07, 0.05, 0.88, 0.04, 'stoneCreamL');   // đố dọc
  wA.box(-0.58, 0.04, 0.03, 0.22, 1.04, 0.06, 'shutter');   // cửa chớp trái
  wA.box(0.58, 0.04, 0.03, 0.22, 1.04, 0.06, 'shutter');    // cửa chớp phải
  wA.box(0, -0.1, 0.14, 1.08, 0.1, 0.24, 'stoneCreamD');    // bậu đá
  wA.box(0, -0.22, 0.18, 0.86, 0.2, 0.24, 'woodD');         // hộp hoa gỗ
  wA.sph(-0.24, 0.02, 0.2, 0.14, 'flowerRed');
  wA.sph(0, 0.04, 0.22, 0.15, 'leaf');
  wA.sph(0.24, 0.02, 0.2, 0.14, 'flowerYellow');
  const winGeo = wA.merge(wA.s);

  const imWin = new THREE.InstancedMesh(winGeo, matV(), winSpots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  winSpots.forEach(([x, y, z, s], i) => {
    imWin.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, 1)));
  });
  imWin.instanceMatrix.needsUpdate = true;
  imWin.name = 'B-detail-facade-win';
  imWin.castShadow = false; imWin.receiveShadow = false;
  imWin.userData.itemR = 1.6;
  imWin.computeBoundingSphere();

  // 2) Geometry mái hiên sọc (tô màu bằng instanceColor, 1 draw call)
  const aA = new Acc();
  aA.box(0, 0, 0, 1.0, 0.1, 1.15, 'stoneCreamL', 0);        // mái nền sáng (nhân màu instanceColor)
  aA.box(0, -0.14, 0.56, 1.0, 0.2, 0.06, 'stoneCreamL');    // diềm rủ phía trước
  aA.box(-0.46, -0.18, 0.42, 0.04, 0.36, 0.04, 'iron');     // thanh chống trái
  aA.box(0.46, -0.18, 0.42, 0.04, 0.36, 0.04, 'iron');      // thanh chống phải
  const awnGeo = aA.merge(aA.s);
  awnGeo.rotateX(0.22);

  const imAwn = new THREE.InstancedMesh(awnGeo, matV(), awnSpots.length);
  const col = new THREE.Color();
  awnSpots.forEach(([x, y, z, w, cname], i) => {
    imAwn.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(w, 1, 1)));
    imAwn.setColorAt(i, col.copy(PAL[cname].color).lerp(PAL.stoneCreamL.color, 0.25));
  });
  imAwn.instanceMatrix.needsUpdate = true;
  if (imAwn.instanceColor) imAwn.instanceColor.needsUpdate = true;
  imAwn.name = 'B-detail-facade-awning';
  imAwn.castShadow = false; imAwn.receiveShadow = false;
  imAwn.userData.itemR = 2.4;
  imAwn.computeBoundingSphere();

  // 3) Gờ mái & phào tầng (1 draw call)
  const tA = new Acc();
  tA.box(0, 0, 0, 1.0, 0.16, 0.28, 'stoneCreamL');          // phào mái
  tA.box(0, -1.45, -0.02, 1.0, 0.12, 0.18, 'stoneCreamD');  // gờ giữa tầng 1-2
  const trimGeo = tA.merge(tA.s);

  const imTrim = new THREE.InstancedMesh(trimGeo, matV(), trimSpots.length);
  trimSpots.forEach(([x, y, z, w], i) => {
    imTrim.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(w, 1, 1)));
  });
  imTrim.instanceMatrix.needsUpdate = true;
  imTrim.name = 'B-detail-facade-trim';
  imTrim.castShadow = false; imTrim.receiveShadow = false;
  imTrim.userData.itemR = 3.2;
  imTrim.computeBoundingSphere();

  return [imWin, imAwn, imTrim];
}

/** Tăng cường khu nông trại B: viền trắng chữ X chuồng đỏ + đai silo, ao nông trại có cầu gỗ cạnh ruộng, rơm & rào gỗ. */
function buildFarmExtras(A, Y) {
  // 1) Áo điểm nhấn chuồng đỏ (x0: 20.1..28.1, z1: -248.5) & silo (29.7, -251.0)
  const bx = 24.1, bz = -248.42;
  A.box(bx, Y + 3.25, bz - 0.1, 8.3, 0.18, 0.22, 'stoneCreamL');   // diềm trắng mái chuồng
  A.box(bx, Y + 1.35, bz + 0.08, 2.75, 0.16, 0.1, 'stoneCreamL', 0); // khung trên cửa chữ X
  A.box(bx, Y + 2.55, bz + 0.08, 2.75, 0.16, 0.1, 'stoneCreamL', 0);
  // Nẹp đỏ tươi mặt trước chuồng & vòng trang trí silo
  A.box(bx - 2.6, Y + 0.4, bz + 0.04, 2.1, 2.6, 0.08, 'rubikR');
  A.box(bx + 2.6, Y + 0.4, bz + 0.04, 2.1, 2.6, 0.08, 'rubikR');
  A.cyl(29.7, Y + 5.8, -251.0, 1.38, 0.22, 'rubikR', 10);
  A.cyl(29.7, Y + 6.3, -251.0, 1.38, 0.18, 'stoneCreamL', 10);

  // 2) Đống rơm cuộn vàng ấm cạnh chuồng & lối vào ruộng
  for (const [hx, hz, ry] of [[19.2, -246.2, 0.2], [20.4, -246.2, -0.1], [19.8, -245.1, 0.1], [31.2, -247.5, 0.35]]) {
    A.cyl(hx, Y + 0.42, hz, 0.48, 0.96, 'rubikY', 8, false, Math.PI / 2, ry);
    A.solid(hx, hz, 0.95, 0.95, ry, Y + 0.95);
  }

  // 3) Hàng rào gỗ chuồng cừu phía tây ruộng (chừa lối đi rộng > 3 m)
  const rail = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 2.2));
    const ry = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      A.box(x, Y, z, 0.12, 0.82, 0.12, 'woodD');
    }
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    A.box(mx, Y + 0.64, mz, 0.08, 0.1, L, 'wood', ry);
    A.box(mx, Y + 0.34, mz, 0.08, 0.1, L, 'wood', ry);
  };
  rail(20.5, -243.5, 30.5, -243.5);
  rail(20.5, -243.5, 20.5, -238.5);

  // 4) Ao nông trại có cầu gỗ & lan can ngay cạnh ruộng rau (x: 24.5, z: -231.5)
  const px = 24.5, pz = -231.5;
  // Bờ đá bao quanh ao + mặt nước xanh trong (tấm phẳng 2,5 cm)
  A.cyl(px, Y + 0.01, pz, 4.75, 0.06, 'stoneWarmD', 14);
  A.cyl(px, Y + 0.04, pz, 4.2, 0.05, 'rubikB', 14);
  A.cyl(px, Y + 0.055, pz, 3.6, 0.04, 'glass', 14);
  // Cầu gỗ bắc ngang ao (rộng 1,8 m, thông thoáng, đi qua được)
  A.box(px, Y + 0.14, pz, 8.6, 0.12, 1.75, 'wood');
  for (let i = -3; i <= 3; i++) {
    A.box(px + i * 1.15, Y + 0.21, pz, 0.08, 0.03, 1.72, 'woodD');
  }
  for (const s of [-0.82, 0.82]) {
    for (const dx of [-3.6, -1.8, 0, 1.8, 3.6]) {
      A.box(px + dx, Y + 0.22, pz + s, 0.1, 0.72, 0.1, 'woodD');
    }
    A.box(px, Y + 0.86, pz + s, 7.3, 0.09, 0.1, 'wood');
  }
  // Lá sen & bụi cỏ ven ao
  for (const [lx, lz, lr] of [[px - 2.1, pz - 1.9, 0.42], [px + 1.7, pz - 1.7, 0.36], [px - 1.4, pz + 1.8, 0.38], [px + 2.2, pz + 1.6, 0.4]]) {
    A.cyl(lx, Y + 0.08, lz, lr, 0.04, 'leaf', 7);
  }
  A.sph(px - 2.1, Y + 0.14, pz - 1.9, 0.14, 'flowerPink');
  A.sph(px + 2.2, Y + 0.14, pz + 1.6, 0.13, 'flowerWhite');
}

/** Kiểm tra điểm đặt cây/bụi/bồn hoa an toàn ở khu B (tránh nhà, hồ, nông trại, ao mới, mặt đường, điểm spawn). */
function makeSafeCheck(P, H) {
  const placed = [];
  const inEll = (x, z, cx, cz, rx, rz, r) => ((x - cx) / (rx + r)) ** 2 + ((z - cz) / (rz + r)) ** 2 < 1;
  return {
    can(x, z, r = 0.9, trunkClear = 0.85, allowClearing = false) {
      const y = H(x, z);
      if (y < 1.05 || y > 12) return false;
      if (Math.hypot(x - 0, z + 223) < 3.8 + r) return false;
      if (z > -199.5 - r) return false;
      if (inEll(x, z, 0.4, -211.3, 19.5, 11.2, r)) return false;
      if (inEll(x, z, 31.1, -211.8, 11.0, 7.4, r)) return false;
      if (inEll(x, z, 24.5, -231.5, 5.4, 5.0, r)) return false; // ao nông trại mới
      if (x > 18.0 - r && x < 63.5 + r && z > -256.5 - r && z < -229.0 + r) return false;
      if (x > -57.0 - r && x < -36.0 + r && z > -226.0 - r && z < -206.5 + r) return false;
      if (x > -4.5 - r && x < 16.0 + r && z > -258.5 - r && z < -241.0 + r) return false;
      if (!allowClearing && x > -34 && x < -14 && z > -249 && z < -234) return false;
      for (const b of P.boxes) {
        if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
      }
      for (const c of P.cols) {
        if (Math.hypot(x - c.x, z - c.z) < Math.min(c.r, 1.1) + trunkClear) return false;
      }
      for (const q of P.placed) {
        if (Math.hypot(x - q[0], z - q[1]) < q[2] + r * 0.7) return false;
      }
      for (const q of placed) {
        if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
      }
      return true;
    },
    take(x, z, r = 0.9, trunkClear = 0.85, allowClearing = false) {
      if (!this.can(x, z, r, trunkClear, allowClearing)) return false;
      placed.push([x, z, r]);
      return true;
    },
  };
}

function buildLushPads(S, R, H) {
  const geoBase = new THREE.CylinderGeometry(1, 1, 0.025, 10);
  geoBase.translate(0, 0.0125, 0);
  const parts = [], cols = ['grass', 'meadow', 'grass', 'forest', 'grassD'];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const c = new THREE.Color();
  const zones = [
    [-58, -256, -4, -228, 36],
    [-58, -228, 60, -199, 44],
    [8, -256, 30, -226, 18],
  ];
  let idx = 0;
  for (const [x0, z0, x1, z1, count] of zones) {
    let added = 0;
    for (let t = 0; t < count * 12 && added < count; t++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
      const r = 1.8 + R() * 2.6;
      if (!S.can(x, z, 0.4, 0.3, true)) continue;
      let y = H(x, z);
      for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
        y = Math.max(y, H(x + dx * 0.75, z + dz * 0.75));
      }
      if (y - H(x, z) > 0.55) continue;
      const g = geoBase.clone();
      e.set(0, R() * Math.PI, 0);
      q.setFromEuler(e);
      m.compose(p.set(x, y + 0.008 + (idx % 3) * 0.004, z), q, s.set(r, 1, r * (0.72 + R() * 0.3)));
      g.applyMatrix4(m);
      c.copy(PAL[cols[idx % cols.length]].color);
      const n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      parts.push(g);
      added++; idx++;
    }
  }
  geoBase.dispose();
  if (!parts.length) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, lushMat());
  mesh.name = 'B-detail-grass-lush';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 12;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return mesh;
}

/** Luống rau thẳng hàng ở 5 luống đất nông trại (x: 34.6..59.4, z: -248.5..-237.0): 2 InstancedMesh lá + củ/hoa. */
function buildFarmCrops(A, R) {
  const beds = [
    { z: -248.5, colLeaf: 'leaf', colTop: 'grass', mode: 'cabbage' },
    { z: -245.75, colLeaf: 'leafD', colTop: 'rubikO', mode: 'squash' },
    { z: -242.75, colLeaf: 'leaf', colTop: 'flowerWhite', mode: 'cauli' },
    { z: -239.75, colLeaf: 'leaf', colTop: 'flowerRed', mode: 'tomato' },
    { z: -237.0, colLeaf: 'meadow', colTop: 'flowerYellow', mode: 'corn' },
  ];
  const leafList = [], topList = [];
  const step = 0.84;
  for (let bi = 0; bi < beds.length; bi++) {
    const b = beds[bi];
    const yBase = 1.52;
    for (const dz of [-0.28, 0.28]) {
      for (let x = 34.7; x <= 59.5; x += step) {
        if (b.mode === 'squash' && Math.abs(dz) < 0.2) continue;
        const jx = (R() - 0.5) * 0.06, jz = (R() - 0.5) * 0.04;
        const s = 0.85 + R() * 0.3;
        leafList.push([x + jx, yBase, b.z + dz + jz, s, R() * 6.28, b.colLeaf]);
        if (b.mode !== 'squash' || (Math.round(x * 2) % 3 === 0)) {
          topList.push([x + jx, yBase + (b.mode === 'corn' ? 0.26 : 0.16) * s, b.z + dz + jz, s * (b.mode === 'corn' ? 0.85 : 0.7), R() * 6.28, b.colTop]);
        }
      }
    }
    for (const ex of [34.2, 59.9]) A.cyl(ex, 1.22, b.z, 0.06, 0.48, 'woodD', 6);
  }

  const leafParts = [];
  for (const [dx, dz, r, sy] of [[0, 0, 0.26, 0.8], [0.13, 0.08, 0.16, 0.72]]) {
    const g = new THREE.SphereGeometry(r, 5, 3);
    g.scale(1, sy, 1); g.translate(dx, r * sy * 0.85, dz);
    leafParts.push(g);
  }
  const leafGeo = mergeGeometries(leafParts, false);
  leafParts.forEach(g => g.dispose());

  const topParts = [];
  for (const [dx, dz, r] of [[0, 0, 0.12], [0.08, -0.06, 0.09]]) {
    const g = new THREE.SphereGeometry(r, 4, 3);
    g.translate(dx, r * 0.7, dz);
    topParts.push(g);
  }
  const topGeo = mergeGeometries(topParts, false);
  topParts.forEach(g => g.dispose());

  const makeInst = (geo, list, meshName) => {
    const im = new THREE.InstancedMesh(geo, matV(), list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    list.forEach(([x, y, z, s, ry, col], i) => {
      e.set(0, ry, 0); q.setFromEuler(e);
      im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      im.setColorAt(i, c.copy(PAL[col].color));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.name = meshName;
    im.castShadow = false; im.receiveShadow = true;
    im.userData.noSplit = true; im.userData.itemR = 0.45;
    im.computeBoundingSphere();
    return im;
  };

  for (const [cx, cz, col] of [[33.1, -248.4, 'rubikO'], [33.1, -242.8, 'flowerRed'], [33.1, -237.2, 'leaf']]) {
    A.box(cx, 1.2, cz, 0.72, 0.44, 0.52, 'woodD', 0.1);
    A.box(cx, 1.5, cz, 0.58, 0.2, 0.38, col, 0.1);
    A.solid(cx, cz, 0.78, 0.58, 0.1, 1.72);
  }
  for (const [hx, hz, ry] of [[32.6, -245.8, 0.4], [32.6, -239.8, -0.3]]) {
    A.cyl(hx, 1.56, hz, 0.4, 0.82, 'rubikY', 8, false, Math.PI / 2, ry);
    A.solid(hx, hz, 0.85, 0.85, ry, 2.0);
  }

  A.n.farmCrops = leafList.length;
  return [
    makeInst(leafGeo, leafList, 'B-detail-grass-crops-leaf'),
    makeInst(topGeo, topList, 'B-detail-grass-crops-fruit'),
  ];
}

export function buildBPlus(ctx, P, A, H, R, baseTrees, houses = [], Y = 1.2) {
  P.reserve(0, -223, 3.6);
  const S = makeSafeCheck(P, H);

  // Lọc cây cũ từ b.js: giảm bớt màu đỏ/cam kẹo mút, giữ ~72% xanh thông/lá rộng + ~20% vàng ấm + ~8% cam đất
  const allTrees = baseTrees.map(([x, y, z, s, ry, t]) => {
    if (t === 5) return [x, y, z, s, ry, 4, 'v2']; // bụi xanh
    if (t === 2) return [x, y, z, s, ry, 0, 'v2']; // thông xanh
    if (t === 0 || t === 1) return [x, y, z, s, ry, 1, 'v2']; // lá rộng xanh
    // Vàng/cam chỉ giữ cụm tự nhiên quanh hồ (z > -226), phần đồi xa chuyển về thông xanh
    if (z < -226) return [x, y, z, s, ry, 0, 'v2'];
    return [x, y, z, s, ry, t === 4 ? 2 : 3, 'v2'];
  });

  // Tỉ lệ cây mới: 72% xanh (0,0,0,0,0,1,1), 20% vàng ấm (2,2), 8% cam đất (3) — gần 2 hồ mới điểm vàng/cam
  const hillTypes = [0, 0, 0, 0, 0, 1, 1, 0, 2, 0];
  const lakeTypes = [0, 0, 0, 1, 1, 2, 2, 3, 0, 1];

  // 1) Sườn đồi & bãi phía bắc-tây (ưu tiên thông xanh 3 tầng)
  let nwCount = 0;
  for (let t = 0; t < 2200 && nwCount < 32; t++) {
    const x = -59 + R() * 55, z = -260 + R() * 32;
    if (S.take(x, z, 1.35, 0.9, false)) {
      const ty = hillTypes[Math.floor(R() * hillTypes.length)];
      allTrees.push([x, H(x, z) - 0.03, z, 0.95 + R() * 0.55, R() * 6.28, ty, 'v2']);
      nwCount++;
    }
  }

  // 2) Quanh 2 hồ, rìa thác nước & rìa nông trại
  let mainCount = 0;
  for (let t = 0; t < 2400 && mainCount < 34; t++) {
    const x = -58 + R() * 118, z = -255 + R() * 55;
    if (S.take(x, z, 1.35, 0.88, false)) {
      const pool = z > -228 ? lakeTypes : hillTypes;
      const ty = pool[Math.floor(R() * pool.length)];
      allTrees.push([x, H(x, z) - 0.03, z, 0.92 + R() * 0.52, R() * 6.28, ty, 'v2']);
      mainCount++;
    }
  }

  // 3) Bụi thấp rải dày chân rừng & mép sân
  let bushCount = 0;
  for (let t = 0; t < 1800 && bushCount < 42; t++) {
    const x = -59 + R() * 119, z = -259 + R() * 59;
    if (S.take(x, z, 0.72, 0.55, false)) {
      allTrees.push([x, H(x, z) - 0.03, z, 0.78 + R() * 0.6, R() * 6.28, 4, 'v2']);
      bushCount++;
    }
  }

  // 4) Bồn hoa điểm xuyết rìa bãi trống & đường dạo quanh hồ
  const bedSpots = [
    [-38, -246], [-22, -248], [-12, -238], [-38, -233],
    [14, -228], [26, -226], [42, -226], [-28, -200], [22, -200],
  ];
  bedSpots.forEach(([bx, bz], i) => {
    if (S.take(bx, bz, 1.3, 0.8, true)) flowerBed(A, bx, H(bx, bz), bz, 1.15, i);
  });

  // 5) Điểm nhấn nông trại (chuồng đỏ + silo + ao cầu gỗ + rơm + rào)
  buildFarmExtras(A, Y);

  const extraMeshes = treeLayerFixed(allTrees, 'B', ctx);
  extraMeshes.push(buildStreetPavers(Y));
  if (houses.length) extraMeshes.push(...buildStreetFacades(houses, Y));
  const lush = buildLushPads(S, R, H);
  if (lush) extraMeshes.push(lush);
  extraMeshes.push(...buildFarmCrops(A, R));

  A.n.treesPlus = allTrees.length;
  A.n.facades = houses.length;
  return extraMeshes;
}
