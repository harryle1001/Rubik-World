// detail/reg_future-plus.js — Lớp bổ sung mật độ cây xanh & tối ưu draw call cho Thành phố Tương lai (reg_future).
import { THREE, Batch, COL, matV, addStatic } from './common.js';

let _patchMat = null;
export function patchMat() {
  if (_patchMat) return _patchMat;
  const m = matV().clone();
  m.polygonOffset = true;
  m.polygonOffsetFactor = -2;
  m.polygonOffsetUnits = -2;
  return (_patchMat = m);
}

/** Thêm mesh tĩnh không bị split.js chia ô */
export function addStaticNoSplit(g, b, { shadow = true, name = '' } = {}) {
  const m = addStatic(g, b, { shadow });
  if (m) {
    m.userData.noSplit = true;
    if (name) m.name = name;
  }
  return m;
}

/** Thêm mesh phẳng mặt đất (polygonOffset, không đổ bóng, không va chạm, không split) */
export function addGroundPatches(g, b) {
  if (!b.list.length) return null;
  const m = new THREE.Mesh(b.build(), patchMat());
  m.castShadow = false;
  m.receiveShadow = true;
  m.name = 'detail-grass';
  m.userData.noSplit = true;
  g.add(m);
  return m;
}

/** Cây 2 tầng tán xanh đậm/nhạt (làm đa dạng dáng cây công viên tương lai) */
export function multiCanopyTreeGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.24, 2.1, COL.woodD, 7, 0.18);
  b.add(new THREE.IcosahedronGeometry(1.05, 0), COL.green, 0, 2.75, 0, 0.2, 0, 0, 1.15, 0.85, 1.15);
  b.add(new THREE.IcosahedronGeometry(0.75, 0), COL.grass, 0.35, 3.45, 0.2, 0.8);
  b.add(new THREE.IcosahedronGeometry(0.65, 0), COL.greenD, -0.35, 3.25, -0.25, 1.4);
  const g = b.build();
  g.userData.detailName = 'detail-foliage';
  return g;
}

/** Khóm hoa công viên thấp sát đất */
export function flowerTuftGeo() {
  const b = new Batch();
  const pts = [
    [0, 0, COL.pink], [0.26, 0.12, COL.yellow], [-0.22, 0.2, COL.redF],
    [0.14, -0.24, COL.blue], [-0.28, -0.14, COL.snow],
  ];
  for (const [x, z, col] of pts) {
    b.cone(x, 0, z, 0.13, 0.22, COL.greenD, 4);
    b.add(new THREE.SphereGeometry(0.08, 4, 3), col, x, 0.23, z);
  }
  b.add(new THREE.SphereGeometry(0.25, 5, 3, 0, 6.29, 0, 1.3), COL.grass, 0, 0, 0, 0, 0, 0, 1.2, 0.35, 1.1);
  return b.build();
}

/** Dải thảm cỏ phẳng + bồn cây quanh 4 công viên góc, vòng trung tâm, dải phân cách trục đường & chân tháp */
export function buildFutureGreeneryPads(gp, b, TOWERS, Y) {
  // Hoa văn lát phẳng giữa vòng tròn trung tâm (r 3,4–8,6 m — chừa tâm r < 3,4 cho điểm hồi sinh)
  const midRing = new THREE.RingGeometry(4.2, 6.8, 24, 1); midRing.rotateX(-Math.PI / 2);
  gp.add(midRing, '#e2d9c8', 0, Y + 0.024, 0);
  const innerRing = new THREE.RingGeometry(6.8, 7.6, 24, 1); innerRing.rotateX(-Math.PI / 2);
  gp.add(innerRing, '#d9b44a', 0, Y + 0.026, 0);
  for (let q = 0; q < 4; q++) {
    const a = q * 1.5708 + 0.7854;
    gp.add(new THREE.BoxGeometry(1.1, 0.026, 3.8), '#8fb9cc', Math.cos(a) * 6.0, Y + 0.028, Math.sin(a) * 6.0, a);
  }

  // 4 công viên góc quảng trường (17 × 17 m): viền đá thấp + thảm cỏ 2 lớp phẳng
  const parks = [[-34, -34], [34, -34], [34, 34], [-34, 34]];
  for (const [gu, gv] of parks) {
    b.box(gu - 8.6, gu + 8.6, Y + 0.01, Y + 0.14, gv - 8.6, gv + 8.6, COL.stone);
    gp.box(gu - 8.3, gu + 8.3, Y + 0.015, Y + 0.045, gv - 8.3, gv + 8.3, COL.grass);
    gp.box(gu - 5.5, gu + 5.5, Y + 0.025, Y + 0.055, gv - 5.5, gv + 5.5, COL.green);
  }
  // Dải đất cỏ xanh dọc 4 đại lộ (từ r 33 đến 104, lệch trục ±4,2 m) — cây mọc từ thảm cỏ thay vì bê tông trơn
  for (let q = 0; q < 4; q++) {
    const horiz = q % 2 === 0;
    const sgn = q < 2 ? 1 : -1;
    for (const sd of [-1, 1]) {
      const cx = horiz ? sgn * 68.5 : sd * 4.2;
      const cz = horiz ? sd * 4.2 : sgn * 68.5;
      const sx = horiz ? 70 : 2.3;
      const sz = horiz ? 2.3 : 70;
      gp.box(cx - sx / 2, cx + sx / 2, Y + 0.012, Y + 0.036, cz - sz / 2, cz + sz / 2, COL.grass);
    }
  }
  // Thảm cỏ quanh chân 8 tháp và quanh công viên trung tâm phụ (-21, 89) / (55, -34)
  for (const [u, v, w, d] of TOWERS) {
    gp.box(u - w / 2 - 1.6, u + w / 2 + 1.6, Y + 0.01, Y + 0.034, v - d / 2 - 1.6, v + d / 2 + 1.6, COL.greenD);
  }
  gp.box(-35, -7, Y + 0.012, Y + 0.036, 75, 103, COL.grass);
  gp.box(43, 67, Y + 0.012, Y + 0.036, -46, -22, COL.grass);
  return parks;
}

/** Gạch lát quảng trường sạch sẽ (tông kem ấm + dải đường dạo vàng/hổ phách kiểu ground-sau-b) */
export function buildFuturePlazaTiles(g, TOWERS, parks, Y, rngFn) {
  const tg = new THREE.BoxGeometry(2.5, 0.03, 2.5);
  tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tg.attributes.position.count * 3).fill(1), 3));
  const cells = [], R2 = rngFn(5599);
  const BASE = ['#e2d9c8', '#dcd3c2', '#e6ded0'];
  const WALK = ['#d9b44a', '#cbb896', '#d9b44a'];
  for (let x = -52; x <= 52; x += 2.6) {
    for (let z = -52; z <= 52; z += 2.6) {
      const r = Math.hypot(x, z);
      if (r < 13.4) continue;
      if (parks.some(([gu, gv]) => Math.abs(x - gu) < 9.2 && Math.abs(z - gv) < 9.2)) continue;
      if (Math.abs(x) < 4.5 && z > 28 && z < 40) continue;
      if (x > 3 && x < 12 && z > 30 && z < 38) continue;
      if (TOWERS.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + 2.2 && Math.abs(z - v) < d / 2 + 2.2)) continue;
      const onAxis = Math.abs(x) < 3.2 || Math.abs(z) < 3.2;
      const onRing = r > 19.5 && r < 23.5;
      const onOuter = r > 44 && r < 48;
      const col = (onAxis || onRing || onOuter)
        ? WALK[(Math.abs(Math.round(x + z)) + ((R2() * 2) | 0)) % WALK.length]
        : BASE[(R2() * BASE.length) | 0];
      cells.push([x, z, col]);
    }
  }
  const im = new THREE.InstancedMesh(tg, matV(), cells.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  cells.forEach(([x, z, col], i) => {
    o.position.set(x, Y + 0.022, z);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, c.set(col));
  });
  im.instanceMatrix.needsUpdate = true;
  im.instanceColor.needsUpdate = true;
  im.castShadow = false;
  im.receiveShadow = true;
  im.name = 'detail-grass';   // tấm lát phẳng: không cản đường
  im.userData.itemR = 1.8;
  im.computeBoundingSphere();
  g.add(im);
  return im;
}

/** Rải thêm cây xanh, cây cam, cây 2 tầng tán, bụi, hoa, cỏ dày đặc hơn trong mức ≤ 16 draw call */
export function collectFutureFoliage(TOWERS, parks, Y, rnd) {
  const tGreen = [], tOrange = [], tMulti = [], bushes = [], tufts = [], flowers = [];

  // 1. 4 công viên góc [±34, ±34]: mỗi công viên 10 cây đa dạng + 10 bụi + 12 hoa + 12 cỏ
  parks.forEach(([gu, gv], q) => {
    const pts = [
      [gu - 6.2, gv - 6.2], [gu + 6.2, gv - 6.2], [gu - 6.2, gv + 6.2], [gu + 6.2, gv + 6.2],
      [gu - 6.0, gv], [gu + 6.0, gv], [gu, gv - 6.0], [gu, gv + 6.0],
      [gu - 2.3, gv + 1.0], [gu + 2.4, gv - 1.2],
    ];
    pts.forEach(([x, z], k) => {
      const sc = 0.92 + ((k + q) % 3) * 0.16;
      const ry = (k * 1.4 + q) % 6.28;
      if ((k + q) % 4 === 2) tOrange.push([x, Y + 0.04, z, sc, ry]);
      else if ((k + q) % 3 === 1) tMulti.push([x, Y + 0.04, z, sc, ry]);
      else tGreen.push([x, Y + 0.04, z, sc, ry]);
    });
    for (let k = 0; k < 10; k++) {
      const bx = gu - 6.8 + (k % 5) * 3.4, bz = gv - 4.4 + Math.floor(k / 5) * 8.8;
      bushes.push([bx, Y + 0.04, bz, 0.8 + (k % 2) * 0.25, k * 1.1]);
    }
    for (let k = 0; k < 12; k++) {
      const fx = gu - 6 + rnd() * 12, fz = gv - 6 + rnd() * 12;
      flowers.push([fx, Y + 0.04, fz, 0.9 + rnd() * 0.4, rnd() * 6.28]);
      tufts.push([gu - 7 + rnd() * 14, Y + 0.04, gv - 7 + rnd() * 14, 1.0 + rnd() * 0.5, rnd() * 6.28]);
    }
  });

  // 2. Dọc 4 đại lộ (r = 34..102, lệch ±4,2 m): cây xanh + cây cam + bụi xen kẽ
  for (let q = 0; q < 4; q++) {
    const ux = Math.cos(q * 1.5708), uz = Math.sin(q * 1.5708);
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const s = 34 + i * 6.8, x = ux * s - uz * sd * 4.2, z = uz * s + ux * sd * 4.2;
        const sc = 0.9 + ((i + q) % 3) * 0.15;
        if (i % 4 === 3) tOrange.push([x, Y, z, sc, i]);
        else if (i % 3 === 1) tMulti.push([x, Y, z, sc, i * 0.7]);
        else tGreen.push([x, Y, z, sc, i]);
        bushes.push([x + 1.5 * ux, Y, z + 1.5 * uz, 0.75, i * 2]);
        if (i % 2 === 0) tufts.push([x - 1.4 * ux, Y, z - 1.4 * uz, 1.0 + (i % 3) * 0.2, i]);
      }
    }
  }

  // 3. Viền quanh quảng trường + tháp + vòm khoa học + nhà máy tái chế + tiền cảnh
  const rimPts = [
    [-22, 46], [22, 46], [-26, 52], [26, 52], [-44, 14], [44, -14], [-44, -14], [44, 14],
    [42, 74], [68, 74], [42, 102], [-60, 44], [-92, 44], [-22, -46], [22, -46], [-50, 24], [50, -24],
  ];
  rimPts.forEach(([x, z], i) => {
    (i % 3 === 0 ? tOrange : tMulti).push([x, Y, z, 1.05 + (i % 2) * 0.2, i * 0.9]);
    bushes.push([x + 1.8, Y, z - 1.2, 0.85, i]);
    bushes.push([x - 1.8, Y, z + 1.2, 0.75, i + 1]);
  });

  // 4. Bụi + cỏ + hoa quanh vòng trung tâm (r 9,5–12,5), chân tháp & kiốt
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * 6.2832;
    if (Math.abs(Math.sin(a * 2)) < 0.28) continue;
    const r = 10.6 + (i % 2) * 1.1;
    flowers.push([Math.cos(a) * r, Y + 0.04, Math.sin(a) * r, 0.9, a]);
    if (i % 2 === 0) tufts.push([Math.cos(a) * (r - 0.5), Y + 0.04, Math.sin(a) * (r - 0.5), 1.1, a]);
  }
  TOWERS.forEach(([u, v, w, d], ti) => {
    for (let k = 0; k < 5; k++) {
      const a = rnd() * 6.2832, e = rnd() * 2 - 1;
      const tx = u + (k % 2 ? e * w / 2 : Math.sign(Math.cos(a)) * (w / 2 + 0.5));
      const tz = v + (k % 2 ? Math.sign(Math.sin(a)) * (d / 2 + 0.5) : e * d / 2);
      tufts.push([tx, Y, tz, 0.9 + rnd() * 0.5, rnd() * 6.28]);
      if (k < 2) bushes.push([tx + Math.sign(Math.cos(a)) * 0.6, Y, tz + Math.sign(Math.sin(a)) * 0.6, 0.8, a]);
    }
    if (ti % 2 === 0) flowers.push([u + w / 2 + 1.0, Y, v + d / 2 + 1.0, 1.0, ti]);
  });
  for (let i = 0; i < 12; i++) tufts.push([-3.6 + i * 0.68, Y, 37.8, 0.8 + rnd() * 0.4, rnd() * 6.28]);
  for (let i = 0; i < 18; i++) tufts.push([-21 + Math.cos(i * 0.6) * 21.2, Y, 89 + Math.sin(i * 0.6) * 21.2, 1.0 + rnd() * 0.4, rnd() * 6.28]);

  return { tGreen, tOrange, tMulti, bushes, tufts, flowers };
}
