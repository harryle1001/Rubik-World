// detail/c-plus.js — Nâng mật độ & áo mặt tiền khu C "Thư viện & Phố mua sắm" (đợt 2, vòng 2).
// - Quảng trường phố mua sắm: gạch đá sa thạch/đất nung 2 tông trầm + viền đá kem (2,5 cm polygonOffset, bỏ đỏ hồng gắt).
// - Áo mặt tiền 5 cửa hàng phố mua sắm (gồm Tiệm Bánh Ngọt & nhà 2 tầng): khung cửa kính tối + cửa chớp + bậu hoa,
//   mái hiên sọc + gờ mái + khung biển, bộ bàn ghế quán cà phê ngoài trời (3 InstancedMesh).
// - Điểm nhấn concept C-ground: cổng gỗ "Đi chợ" thông thoáng (rộng 2,8 m) + bồn đá giật cấp trồng phong đỏ & đèn đá Nhật.
// - Cây/bụi 5 loại tán nhiều khối 2–3 tông (76% xanh dày vườn Nhật/thư viện/sau phố, 16% vàng ấm, 8% phong đỏ điểm nhấn).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../standard.js';
import { Acc, PHI, scatterTrees, flowerBed, bench } from './kit.js';

// 5 loại cây/bụi gộp gọn (chỉ 5 draw calls): 0=thông/tùng xanh, 1=tán rộng 3 khối xanh, 2=tán rộng vàng ấm, 3=phong đỏ trầm, 4=bụi thấp 3 khối
const TREE = [
  ['forest', 'leafD', 'leaf', 'pine'],
  ['leaf', 'grass', 'leafD', 'broad'],
  ['rubikY', 'flowerYellow', 'meadow', 'broad'],
  ['roof', 'roofD', 'rubikO', 'broad'],
  ['grass', 'leaf', 'leafD', 'bush'],
];

function treeGeo(t) {
  const [c1, c2, c3, kind] = TREE[t], A = new Acc();
  if (kind === 'bush') {
    A.sph(0, 0.48, 0, 0.72, c1, false, 0.78);
    A.sph(0.52, 0.38, 0.22, 0.52, c2, false, 0.76);
    A.sph(-0.42, 0.35, -0.24, 0.48, c3, false, 0.76);
  } else if (kind === 'pine') {
    A.cyl(0, 0, 0, 0.2, 2.0, 'woodD', 6);
    A.cone(0, 1.85, 0, 1.5, 2.0, c1);
    A.cone(0, 3.15, 0, 1.2, 1.8, c2);
    A.cone(0, 4.35, 0, 0.85, 1.55, c3);
    A.cone(0, 5.25, 0, 0.48, 1.05, c1);
  } else {
    A.cyl(0, 0, 0, 0.22, 2.3, 'woodD', 6);
    A.sph(0, 3.4, 0, 1.32, c1, false, 0.82);
    A.sph(0.76, 3.6, 0.36, 0.96, c2, false, 0.8);
    A.sph(-0.66, 3.5, -0.32, 0.92, c3, false, 0.8);
    A.sph(0.1, 4.3, -0.1, 0.82, c2, false, 0.78);
  }
  return A.merge(A.s);
}

/** Bản sao treeLayer đã sửa lỗi out.push(im) ở kit.js:323; gắn userData.itemR + vòng va chạm thân cây. */
export function treeLayerFixed(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) {
    const mapOld = [1, 1, 0, 2, 2, 4, 3];
    const t = it[5] < 5 && it[6] === 'v2' ? it[5] : (mapOld[it[5]] ?? 1);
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

let _padMat = null;
function padMat() {
  if (!_padMat) {
    _padMat = matV().clone();
    _padMat.polygonOffset = true;
    _padMat.polygonOffsetFactor = -3;
    _padMat.polygonOffsetUnits = -3;
  }
  return _padMat;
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

/** Quảng trường phố mua sắm: gạch sa thạch/đất nung 2 tông trầm + viền kem (2,5 cm, polygonOffset, tên có 'grass'). */
function buildPlazaPavers(P, Y) {
  const reg = [96, -178.8, 220, -164.7];
  const s = 1.618;
  // Tông trầm ấm theo concept C (tuyệt đối không đỏ hồng gắt)
  const tile1 = PAL.stoneWarmL.color.clone().lerp(PAL.path.color, 0.42);
  const tile2 = PAL.stoneWarm.color.clone().lerp(PAL.roofD.color, 0.16);
  const cream1 = PAL.stoneCream.color;
  const cream2 = PAL.stoneCreamD.color;

  const baseBox = new THREE.BoxGeometry(1, 0.025, 1);
  baseBox.translate(0, 0.0125, 0);
  const parts = [];
  const yPad = Y + 0.015;

  const nx = Math.floor((reg[2] - reg[0]) / s);
  const nz = Math.floor((reg[3] - reg[1]) / s);
  let count = 0;
  for (let i = 0; i < nx; i++) {
    const x = reg[0] + (i + 0.5) * s;
    for (let j = 0; j < nz; j++) {
      const z = reg[1] + (j + 0.5) * s;
      let hitBox = false;
      for (const b of P.boxes) {
        if (b.top > Y + 1.0 && x > b.x0 - s * 0.45 && x < b.x1 + s * 0.45 && z > b.z0 - s * 0.45 && z < b.z1 + s * 0.45) {
          hitBox = true; break;
        }
      }
      if (hitBox) continue;
      const isBorder = i === 0 || i === nx - 1 || j === 0 || j === nz - 1 || j === nz - 2;
      const col = isBorder
        ? ((i + j) % 2 ? cream1 : cream2)
        : ((i + j) % 2 ? tile1 : tile2);
      pushColoredBox(parts, baseBox, x, yPad, z, s - 0.06, s - 0.06, col);
      count++;
    }
  }
  baseBox.dispose();
  if (!parts.length) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, padMat());
  mesh.name = 'C-detail-grass-plaza';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 60;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return { mesh, count };
}

/** Áo mặt tiền 5 cửa hàng phố mua sắm (x: 136.7..179.7, zf = -179.32) + bàn ghế quán cà phê ngoài trời (3 InstancedMesh). */
function buildShopFacadesAndCafes(Y, ctx) {
  const shops = [
    { x: 141.0, w: 8.0, h: 5.0, col: 'rubikB' },   // SÁCH & BÚT
    { x: 149.6, w: 8.0, h: 6.2, col: 'roofL' },    // KEM MÁT (2 tầng)
    { x: 158.2, w: 8.0, h: 5.0, col: 'rubikO' },   // BÁNH NGỌT
    { x: 166.8, w: 8.0, h: 6.2, col: 'shutter' },  // ĐỒ CHƠI (2 tầng)
    { x: 175.4, w: 8.0, h: 5.0, col: 'roof' },     // SIÊU THỊ MINI
  ];
  const zf = -179.3;
  const winSpots = [], awnSpots = [], cafeSpots = [];

  shops.forEach((s, si) => {
    // 2 cửa sổ tầng 2 hai bên (chừa giữa cho biển hiệu gốc sáng rõ) + cửa chớp + bậu hoa
    for (const dx of [-2.35, 2.35]) {
      winSpots.push([s.x + dx, Y + 3.45, zf, 0.96]);
    }
    // Mái hiên sọc rộng (nằm dưới biển hiệu gốc)
    awnSpots.push([s.x, Y + 2.95, zf + 0.65, s.w - 0.5, s.col]);
    // Bàn ghế quán cà phê ngoài trời trước mặt tiệm (chừa lối đi rộng > 2,5 m)
    if (si >= 1 && si <= 4) {
      cafeSpots.push([s.x - 1.8, Y, -175.2, 0.2 + si * 0.4]);
      cafeSpots.push([s.x + 1.9, Y, -174.6, -0.3 + si * 0.5]);
    }
  });

  // 1) Cửa sổ + bậu hoa (1 draw call)
  const wA = new Acc();
  wA.box(0, 0, 0, 1.12, 1.24, 0.1, 'stoneCreamL');
  wA.box(0, 0.08, 0.045, 0.84, 0.98, 0.06, 'iron');
  wA.box(0, 0.08, 0.06, 0.78, 0.9, 0.04, 'glass');
  wA.box(0, 0.56, 0.075, 0.84, 0.05, 0.04, 'stoneCreamL');
  wA.box(0, 0.08, 0.075, 0.05, 0.96, 0.04, 'stoneCreamL');
  wA.box(-0.66, 0.04, 0.03, 0.22, 1.12, 0.06, 'woodD');
  wA.box(0.66, 0.04, 0.03, 0.22, 1.12, 0.06, 'woodD');
  wA.box(0, -0.1, 0.14, 1.22, 0.1, 0.26, 'stoneCreamD');
  wA.box(0, -0.22, 0.2, 0.96, 0.22, 0.24, 'wood');
  wA.sph(-0.26, 0.04, 0.22, 0.15, 'flowerRed');
  wA.sph(0, 0.06, 0.24, 0.16, 'leaf');
  wA.sph(0.26, 0.04, 0.22, 0.15, 'flowerYellow');
  const winGeo = wA.merge(wA.s);

  const imWin = new THREE.InstancedMesh(winGeo, matV(), winSpots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  winSpots.forEach(([x, y, z, s], i) => {
    imWin.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, 1)));
  });
  imWin.instanceMatrix.needsUpdate = true;
  imWin.name = 'C-detail-facade-win';
  imWin.castShadow = false; imWin.receiveShadow = false;
  imWin.userData.itemR = 1.6;
  imWin.computeBoundingSphere();

  // 2) Mái hiên sọc (không che biển hiệu gốc của các cửa hàng, 1 draw call)
  const aA = new Acc();
  aA.box(0, 0, 0, 1.0, 0.11, 1.38, 'stoneCreamL');
  aA.box(0, -0.15, 0.68, 1.0, 0.22, 0.06, 'stoneCreamL');
  aA.box(-0.46, -0.2, 0.52, 0.04, 0.38, 0.04, 'iron');
  aA.box(0.46, -0.2, 0.52, 0.04, 0.38, 0.04, 'iron');
  const awnGeo = aA.merge(aA.s);
  awnGeo.rotateX(0.18);

  const imAwn = new THREE.InstancedMesh(awnGeo, matV(), awnSpots.length);
  const col = new THREE.Color();
  awnSpots.forEach(([x, y, z, w, cname], i) => {
    imAwn.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(w, 1, 1)));
    imAwn.setColorAt(i, col.copy(PAL[cname].color).lerp(PAL.stoneCreamL.color, 0.28));
  });
  imAwn.instanceMatrix.needsUpdate = true;
  if (imAwn.instanceColor) imAwn.instanceColor.needsUpdate = true;
  imAwn.name = 'C-detail-facade-awning';
  imAwn.castShadow = false; imAwn.receiveShadow = false;
  imAwn.userData.itemR = 3.2;
  imAwn.computeBoundingSphere();

  // 3) Bộ bàn tròn gỗ + 2 ghế quán cà phê ngoài trời + khay bánh (1 draw call)
  const cA = new Acc();
  cA.cyl(0, 0, 0, 0.07, 0.74, 'woodD', 6);
  cA.cyl(0, 0.74, 0, 0.54, 0.07, 'wood', 10);                // mặt bàn tròn
  cA.cyl(0.14, 0.81, 0.08, 0.14, 0.06, 'stoneCreamL', 7);    // đĩa bánh
  cA.sph(0.14, 0.89, 0.08, 0.09, 'rubikO');                  // bánh ngọt
  for (const s of [-1, 1]) {
    cA.box(s * 0.78, 0.42, 0, 0.44, 0.06, 0.44, 'wood');     // mặt ghế
    cA.box(s * 0.96, 0.44, 0, 0.06, 0.48, 0.44, 'woodD');    // tựa lưng
    cA.cyl(s * 0.78, 0, 0, 0.05, 0.42, 'iron', 5);           // chân ghế
  }
  const cafeGeo = cA.merge(cA.s);

  const imCafe = new THREE.InstancedMesh(cafeGeo, matV(), cafeSpots.length);
  cafeSpots.forEach(([x, y, z, ry], i) => {
    e.set(0, ry, 0); q.setFromEuler(e);
    imCafe.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(1, 1, 1)));
    if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 1.05 });
  });
  imCafe.instanceMatrix.needsUpdate = true;
  imCafe.name = 'C-detail-cafe-set';
  imCafe.castShadow = false; imCafe.receiveShadow = false;
  imCafe.userData.itemR = 1.6;
  imCafe.computeBoundingSphere();

  return [imWin, imAwn, imCafe];
}

/** Điểm nhấn concept C-ground (gộp vào A → 0 draw call thêm): cổng gỗ lối vào phố chợ + bồn đá giật cấp trồng phong đỏ. */
function buildPlazaLandmarks(A, Y) {
  // 1) Cổng gỗ lối vào phố chợ (x = 152.5, z = -165.4, lọt lòng rộng 2,8 m, cao 2,7 m — không chắn lối)
  const gx = 152.5, gz = -165.4;
  for (const dx of [-1.45, 1.45]) {
    A.box(gx + dx, Y, gz, 0.22, 2.85, 0.22, 'woodD');
    A.box(gx + dx, Y, gz, 0.34, 0.32, 0.34, 'stoneWarmD');
  }
  A.box(gx, Y + 2.55, gz, 3.4, 0.52, 0.16, 'wood');
  A.box(gx, Y + 2.86, gz, 3.65, 0.14, 0.34, 'woodD');
  A.box(gx, Y + 2.55, gz + 0.09, 2.4, 0.32, 0.04, 'stoneCreamL');

  // 2) Bồn đá giật cấp 3 tầng + cây phong đỏ Nhật + đèn đá bên phải lối đi (x = 166.5, z = -165.6)
  const mx = 166.5, mz = -165.6;
  A.box(mx, Y, mz, 3.4, 0.24, 3.4, 'stoneWarmD');
  A.box(mx, Y + 0.24, mz, 2.7, 0.24, 2.7, 'stoneWarm');
  A.box(mx, Y + 0.48, mz, 2.0, 0.24, 2.0, 'stoneCreamD');
  A.box(mx, Y + 0.68, mz, 1.75, 0.08, 1.75, 'soil');
  // Thân phong đỏ + tán xoè nhiều tầng kiểu phong Nhật (thấp rộng, không tròn như kẹo mút)
  A.cyl(mx, Y + 0.72, mz, 0.18, 1.65, 'woodD', 7);
  A.sph(mx, Y + 2.45, mz, 1.55, 'roof', false, 0.44);
  A.sph(mx - 1.05, Y + 2.25, mz + 0.55, 1.02, 'roofL', false, 0.42);
  A.sph(mx + 1.02, Y + 2.28, mz - 0.45, 0.98, 'roofD', false, 0.42);
  A.sph(mx + 0.35, Y + 2.35, mz + 0.85, 0.88, 'roofL', false, 0.42);
  A.sph(mx - 0.15, Y + 2.95, mz - 0.1, 0.92, 'roofL', false, 0.42);
  A.solid(mx, mz, 3.4, 3.4, 0, Y + 3.8);
  // Đèn đá Nhật nhỏ cạnh bồn
  A.box(mx - 2.1, Y, mz + 0.6, 0.46, 0.22, 0.46, 'stoneWarmD');
  A.cyl(mx - 2.1, Y + 0.22, mz + 0.6, 0.14, 0.65, 'stoneWarm', 6);
  A.box(mx - 2.1, Y + 0.87, mz + 0.6, 0.42, 0.32, 0.42, 'stoneCream');
  A.cone(mx - 2.1, Y + 1.19, mz + 0.6, 0.42, 0.32, 'stoneWarmD', 4);
}

function buildLushPads(P, R, H) {
  const geoBase = new THREE.CylinderGeometry(1, 1, 0.025, 10);
  geoBase.translate(0, 0.0125, 0);
  const parts = [], cols = ['grass', 'meadow', 'grass', 'forest', 'grassD'];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const c = new THREE.Color();
  const zones = [
    [93, -158, 152, -130, 28],    // thảm cỏ vườn Nhật
    [93, -190, 221, -179, 18],    // dải cỏ sau phố mua sắm & thư viện
    [179, -178, 221, -125, 16],   // quanh nhà game & khán đài
  ];
  let idx = 0;
  for (const [x0, z0, x1, z1, count] of zones) {
    let added = 0;
    for (let t = 0; t < count * 10 && added < count; t++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
      if (z > -165 && z < -158) continue;
      if (x > 148 && x < 166 && z > -159 && z < -146) continue;
      const r = 1.6 + R() * 2.4;
      let y = H(x, z);
      if (y < 1.05) continue;
      const g = geoBase.clone();
      e.set(0, R() * Math.PI, 0);
      q.setFromEuler(e);
      m.compose(p.set(x, y + 0.008 + (idx % 3) * 0.004, z), q, s.set(r, 1, r * (0.75 + R() * 0.28)));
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
  const mesh = new THREE.Mesh(merged, padMat());
  mesh.name = 'C-detail-grass-lush';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noSplit = true;
  mesh.userData.itemR = 20;
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  return mesh;
}

export function buildCPlus(ctx, P, A, H, R, baseTrees, Y = 1.2) {
  P.reserve(157.7, -157.7, 3.0);
  P.reserve(152.5, -165.4, 2.2);   // giữ thoáng cổng gỗ Đi chợ
  P.reserve(166.5, -165.6, 2.4);   // bồn phong đỏ

  const plaza = buildPlazaPavers(P, Y);
  if (plaza) A.n.plazaTiles = plaza.count;

  const inRoadOrWater = (x, z) => {
    if (H(x, z) < 1.05) return true;
    if (z > -165.0 && z < -158.0) return true;
    if (z > -130.5 && z < -124.0) return true;
    if (x > 145.2 && x < 154.0 && z > -160 && z < -128) return true;
    if (x > 176.8 && x < 183.2 && z > -160 && z < -128) return true;
    if (x > 151.0 && x < 166.5 && z > -159.5 && z < -146.5) return true;
    if (x > 147.0 && x < 164.0 && z > -141.0 && z < -130.5) return true;
    if (x > 158.0 && x < 170.0 && z > -147.5 && z < -138.0) return true;
    return false;
  };

  // Chuyển cây gốc từ c.js về đúng tỉ lệ màu concept (~76% xanh, 16% vàng, 8% phong đỏ)
  const mappedBase = baseTrees.map(([x, y, z, s, ry, t]) => {
    if (t === 5) return [x, y, z, s, ry, 4, 'v2'];
    if (t === 2) return [x, y, z, s, ry, 0, 'v2'];
    if (t === 0 || t === 1) return [x, y, z, s, ry, 1, 'v2'];
    if (t === 6) return [x, y, z, s, ry, 3, 'v2'];
    return [x, y, z, s, ry, 2, 'v2'];
  });

  // Bổ sung cây xanh dày hơn trong vườn Nhật, quanh bảo tàng/thư viện & sau dãy cửa hàng
  const extraTrees = [];
  const gardenTypes = [1, 1, 1, 0, 0, 1, 2, 1, 0, 3]; // 70% xanh, 10% vàng, 10% phong đỏ
  for (let t = 0; t < 2200 && extraTrees.length < 52; t++) {
    const x = 98 + R() * 82, z = -157.5 + R() * 26.5;
    if (inRoadOrWater(x, z)) continue;
    if (P.take2(x, z, 1.25)) {
      const ty = gardenTypes[Math.floor(R() * gardenTypes.length)];
      extraTrees.push([x, H(x, z) - 0.03, z, 0.88 + R() * 0.48, R() * 6.28, ty, 'v2']);
    }
  }

  // Cây sau phố mua sắm, quanh thư viện và rìa đông (ưu tiên xanh 85%)
  const backTypes = [1, 1, 0, 0, 1, 1, 0, 2, 1, 1];
  const backTrees = scatterTrees(P, R, [93, -193.5, 222, -165], 46, 1.3, [0, 1, 2], H, (x, z) => {
    if (inRoadOrWater(x, z)) return false;
    if (x > 96 && x < 219 && z > -179 && z < -164) return false;
    return true;
  }, 2200).map(([x, y, z, s, ry], i) => [x, y, z, s, ry, backTypes[i % backTypes.length], 'v2']);

  // Bụi thấp rải vườn Nhật, chân tường thư viện & rìa quảng trường
  const extraBushes = [];
  for (let t = 0; t < 1100 && extraBushes.length < 62; t++) {
    const x = 94 + R() * 126, z = -190 + R() * 64;
    if (inRoadOrWater(x, z)) continue;
    if (x > 98 && x < 216 && z > -177.5 && z < -165.5) continue;
    if (P.take2(x, z, 0.82)) {
      extraBushes.push([x, H(x, z) - 0.03, z, 0.78 + R() * 0.55, R() * 6.28, 4, 'v2']);
    }
  }

  // Ghế gỗ & bồn hoa dọc rìa quảng trường
  for (const [bx, bz, ry] of [[186, -166.2, 0], [198, -166.2, 0], [122, -166.2, 0]]) {
    if (P.take2(bx, bz, 1.1)) bench(A, bx, Y, bz, ry);
  }
  for (const [fx, fz] of [[101, -166.8], [137, -166.8], [181, -166.8], [193, -166.8], [211, -166.8]]) {
    if (P.take2(fx, fz, 1.25)) flowerBed(A, fx, Y, fz, 0.95, Math.round(fx));
  }

  // Điểm nhấn cổng gỗ Đi chợ + bồn phong đỏ
  buildPlazaLandmarks(A, Y);

  const allTrees = mappedBase.concat(extraTrees, backTrees, extraBushes);
  const extraMeshes = treeLayerFixed(allTrees, 'C', ctx);
  if (plaza) extraMeshes.push(plaza.mesh);
  extraMeshes.push(...buildShopFacadesAndCafes(Y, ctx));
  const lush = buildLushPads(P, R, H);
  if (lush) extraMeshes.push(lush);

  A.n.treesPlus = allTrees.length;
  return extraMeshes;
}
