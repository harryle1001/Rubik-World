// detail/H-plus.js — Lớp nâng cấp mật độ khu H (Resort Biển Xanh):
//  1) Mảng mặt đất màu gộp (H-plus-grass, cao 2-3 cm, polygonOffset): sàn nắng đông/bắc/nam hồ bơi, lối gỗ trục giữa,
//     lối đá dọc dãy bungalow, quảng trường tròn giữa sân, 2 sân cát giải trí, mảng cỏ chuyển tiếp.
//  2) Vật đặc trưng bổ sung vào Batch tĩnh: 6 cabana quanh hồ bơi, 10 ô dù + 18 ghế nằm dọc bờ đông/tây hồ bơi,
//     16 cây dừa thành hàng dọc mép cát & hồ bơi, phao bơi trên mặt hồ, lưới bóng chuyền bãi cỏ, ghế nghỉ, bồn hoa.
//  3) Bụi cây, cụm hoa, dương xỉ InstancedMesh (userData.itemR = 4.24) lấp trống, không bị cắt khi nhìn từ trên cao.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, shade, matV } from '../standard.js';
import { C, PHI, mulberry32, fernGeo, palmTree, umbrella, lounger, pot, bed, cabana, lampPost } from './kit-n2.js';

const P2 = PHI * PHI;
const cachedGeo = new Map();
const getGeo = (k, fn) => { if (!cachedGeo.has(k)) cachedGeo.set(k, fn()); return cachedGeo.get(k); };

// Bụi nhiệt đới tán đầy (~1,0 m × 0,7 m)
const tropBushGeo = () => getGeo('h-bush', () => {
  const parts = [
    new THREE.DodecahedronGeometry(0.42, 0).scale(1.2, 0.78, 1.15).translate(0, 0.28, 0),
    new THREE.DodecahedronGeometry(0.3, 0).scale(1.05, 0.8, 1.05).translate(0.3, 0.22, 0.14),
    new THREE.DodecahedronGeometry(0.28, 0).scale(1.1, 0.75, 1.0).translate(-0.28, 0.2, -0.16),
  ];
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
});

// Cụm hoa nhiệt đới (tán lá nhỏ + 3 nụ cao vừa)
const flowerClumpGeo = () => getGeo('h-flower', () => {
  const parts = [
    new THREE.DodecahedronGeometry(0.32, 0).scale(1.25, 0.55, 1.25).translate(0, 0.16, 0),
    new THREE.IcosahedronGeometry(0.14, 0).translate(0.16, 0.36, 0.1),
    new THREE.IcosahedronGeometry(0.13, 0).translate(-0.14, 0.38, 0.12),
    new THREE.IcosahedronGeometry(0.14, 0).translate(0.0, 0.4, -0.16),
  ];
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
});

// Bộ gộp mảng mặt đất phẳng 2-3 cm với màu đỉnh & polygonOffset (1 draw call, tên có 'grass')
function createGroundPatches(name, group) {
  const geos = [];
  const _c = new THREE.Color();
  const pushGeo = (g, hex) => {
    const ng = g.index ? g.toNonIndexed() : g;
    const n = ng.attributes.position.count;
    const col = new Float32Array(n * 3);
    _c.set(hex);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(ng);
  };
  const pushDisc = (x, y, z, rx, rz, hex, h = 0.024, seg = 14, ry = 0) => {
    const g = new THREE.CylinderGeometry(1, 1.03, h, seg, 1);
    g.rotateY(ry);
    g.scale(rx, 1, rz);
    g.translate(x, y + h / 2, z);
    pushGeo(g, hex);
  };
  const pushBox = (x, y, z, w, d, hex, h = 0.024, ry = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateY(ry);
    g.translate(x, y + h / 2, z);
    pushGeo(g, hex);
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
  return { pushDisc, pushBox, build };
}

// Ghế gỗ resort (không chắn đường)
function resortBench(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    b.box(1.7, 0.08, 0.56, 0, 0.42, 0, C.wood);
    b.box(1.7, 0.36, 0.07, 0, 0.54, -0.25, C.wood);
    for (const s of [-0.7, 0.7]) {
      b.box(0.09, 0.42, 0.5, s, 0, 0, C.woodD);
    }
  });
}

// Lưới bóng chuyền bãi cát
function volleyNet(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    for (const s of [-1, 1]) b.cyl(0.07, 0.08, 2.25, s * 2.4, 0, 0, C.woodD, 6);
    b.box(4.8, 0.72, 0.04, 0, 1.38, 0, C.cream);
    b.box(4.9, 0.08, 0.06, 0, 2.1, 0, C.white);
    b.box(4.9, 0.06, 0.06, 0, 1.36, 0, C.white);
  });
}

// Bóng bãi biển 3 màu
function beachBall(b, x, y, z) {
  b.ball(0.28, x, y + 0.28, z, PAL.rubikR.hex);
  b.ball(0.29, x + 0.04, y + 0.28, z, PAL.flowerYellow.hex, 0.55, 0.96, 0.55);
  b.ball(0.29, x - 0.04, y + 0.28, z, PAL.rubikB.hex, 0.55, 0.96, 0.55);
}

export function addHPlus(ctx, d, cfg) {
  const { R, GY, sandX, hx, px, pz } = cfg;
  const [x0, z0, x1, z1] = R;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const { b } = d;
  const rnd = mulberry32(202612089);
  const r2 = (a, c) => a + (c - a) * rnd();

  // Kiểm tra không đè công trình & không rơi xuống nước hồ bơi thực tế (hẹp hơn avoid trong H.js ở phía đông)
  const inPoolWater = (x, z, pad = 0.6) => Math.hypot((x - px) / (8.8 + pad), (z - pz) / (21.6 + pad)) < 1;
  const okStatic = (x, z, r = 0.7) => {
    if (x < x0 + r || x > x1 - r || z < z0 + r || z > z1 - r) return false;
    if (inPoolWater(x, z, r)) return false;
    if (ctx.boxes.some(q => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r)) return false;
    for (const o of d.occ) if (Math.hypot(x - o[0], z - o[1]) < r + o[2]) return false;
    return true;
  };

  const baseY = GY(px, pz);

  // ---------- 1. Mảng mặt đất màu, sàn hồ bơi & lối đi lát (H-plus-grass, 1 draw call) ----------
  const gp = createGroundPatches('H', d.group);
  const grassBright = shade('grass', 1.08).getStyle();
  const sandDeck = shade('sand', 1.03).getStyle();

  // Sàn cát/đá nắng bên ĐÔNG hồ bơi + dải nối bắc/nam hồ (top 1.218 < mép gạch hồ 1.22)
  gp.pushBox(px + 11.2, baseY + 0.002, pz, 7.6, 40.6, PAL.sand.hex, 0.016);
  gp.pushBox(px + 11.2, baseY + 0.004, pz, 7.0, 39.8, sandDeck, 0.016);
  for (let z = pz - 18.2; z <= pz + 18.2; z += 2.6) {
    gp.pushBox(px + 11.2, baseY + 0.007, z, 7.0, 0.07, PAL.stoneWarm.hex, 0.014);
  }
  for (const s of [-1, 1]) {
    gp.pushBox(px + 0.2, baseY + 0.002, pz + s * 20.6, 26.0, 3.2, PAL.sand.hex, 0.016);
  }

  // Quảng trường tròn giữa bãi cỏ resort (cx - 10, cz)
  const qx = cx - 10, qz = cz;
  gp.pushDisc(qx, baseY + 0.002, qz, 6.8, 6.8, PAL.stoneWarmD.hex, 0.014, 24);
  gp.pushDisc(qx, baseY + 0.004, qz, 6.3, 6.3, PAL.stoneWarmL.hex, 0.016, 24);
  gp.pushDisc(qx, baseY + 0.006, qz, 5.2, 5.2, PAL.stoneCream.hex, 0.016, 24);
  gp.pushDisc(qx, baseY + 0.008, qz, 2.3, 2.3, PAL.stoneWarmD.hex, 0.018, 18);
  gp.pushDisc(qx, baseY + 0.010, qz, 1.9, 1.9, PAL.grass.hex, 0.018, 18);

  // Lối gỗ trục đông–tây nối bãi cát → quảng trường → hồ bơi
  const walkY = baseY + 0.005;
  for (let x = sandX - 1.2; x <= px - 14.8; x += 0.9) {
    if (Math.hypot(x - qx, 0) < 6.0) continue;
    gp.pushBox(x, walkY, qz, 0.72, 2.6, Math.round(x) % 2 ? PAL.wood.hex : PAL.path.hex, 0.018);
  }
  // Lối đá dọc hai dãy bungalow (z = ±20.2) + 2 lối ngang bắc–nam trên bãi cỏ
  for (const s of [-1, 1]) {
    const bz = cz + s * 20.2;
    gp.pushBox((sandX + 2 + px - 15) / 2, baseY + 0.003, bz, px - 15 - (sandX + 2), 2.1, PAL.stoneWarmD.hex, 0.014);
    for (let x = sandX + 3; x < px - 15.5; x += 1.3) {
      gp.pushBox(x, baseY + 0.006, bz, 1.08, 1.75, PAL.stoneWarmL.hex, 0.016);
    }
  }
  for (const lx of [sandX + 12, px - 18.5]) {
    for (let z = -19.2; z <= 19.2; z += 1.3) {
      if (Math.abs(z) < 1.5) continue;
      gp.pushBox(lx, baseY + 0.005, z, 1.8, 1.06, PAL.stoneCreamD.hex, 0.016);
    }
  }

  // Hai sân cát giải trí trên bãi cỏ giữa resort (bắc & nam, khớp concept)
  for (const s of [-1, 1]) {
    const sx = sandX + 17.5, sz = cz + s * 9.4;
    gp.pushDisc(sx, baseY + 0.002, sz, 5.6, 3.8, PAL.meadow.hex, 0.012, 16);
    gp.pushBox(sx, baseY + 0.005, sz, 9.0, 6.2, PAL.sand.hex, 0.016);
    gp.pushBox(sx, baseY + 0.007, sz, 8.2, 5.4, sandDeck, 0.016);
  }

  // Mảng cỏ tươi/khô phá phẳng dọc rìa & bãi cỏ
  const grassCols = [grassBright, PAL.meadow.hex, shade('grass', 0.92).getStyle()];
  for (let i = 0; i < 20; i++) {
    const x = r2(sandX + 3, x1 - 18), z = r2(z0 + 4, z1 - 4);
    if (inPoolWater(x, z, 3.5) || Math.hypot(x - qx, z - qz) < 7.8) continue;
    if (x > px + 6 && x < px + 16) continue;
    const rx = r2(2.6, 5.0), rz = rx / PHI;
    gp.pushDisc(x, baseY + 0.002, z, rx, rz, grassCols[i % grassCols.length], 0.012, 10, r2(0, 3.14));
  }
  gp.build();

  // ---------- 2. Vật đặc trưng quanh hồ bơi, bãi cỏ & hàng dừa (+0 draw call) ----------
  // Cabana quanh hồ bơi: 4 cái bờ đông + 2 cái bờ tây (chừa trục đường giữa)
  for (const czOff of [-15, -5, 5, 15]) {
    const x = px + 14.3, z = pz + czOff;
    if (okStatic(x, z, 1.5)) {
      d.claim(x, z, 1.7);
      cabana(b, x, GY(x, z), z, -Math.PI / 2, [C.blue, C.red, C.yellow, C.orange][Math.abs(czOff) % 4]);
    }
  }
  for (const czOff of [-12.5, 12.5]) {
    const x = px - 16.5, z = pz + czOff;
    if (okStatic(x, z, 1.5)) {
      d.claim(x, z, 1.7);
      cabana(b, x, GY(x, z), z, Math.PI / 2, czOff < 0 ? C.yellow : C.blue);
    }
  }

  // Ô dù & ghế nằm dày dọc bờ đông hồ bơi (6 ô + 12 ghế) và bổ sung 3 ô bờ tây ở khoảng trống
  const umCols = [C.red, C.yellow, C.blue, C.orange];
  const towCols = [C.blue, C.white, C.yellow, C.red];
  const eastZ = [-16, -10, -4, 4, 10, 16];
  eastZ.forEach((ez, i) => {
    const ux = px + 10.8, uz = pz + ez;
    if (okStatic(ux, uz, 0.55)) {
      d.claim(ux, uz, 0.65);
      umbrella(b, ux, GY(ux, uz), uz, umCols[i % 4], 0.06);
      for (const s of [-1, 1]) {
        const lx = px + 9.9, lz = uz + s * 1.15;
        if (okStatic(lx, lz, 0.45)) {
          d.claim(lx, lz, 0.55);
          lounger(b, lx, GY(lx, lz) + 0.02, lz, -Math.PI / 2, towCols[(i + (s > 0 ? 1 : 0)) % 4]);
        }
      }
    }
  });
  for (const [i, wz] of [-18.5, 0, 18.5].entries()) {
    const ux = px - 12.2, uz = pz + wz;
    if (okStatic(ux, uz, 0.6)) {
      d.claim(ux, uz, 0.65);
      umbrella(b, ux, GY(ux, uz), uz, umCols[(i + 1) % 4], -0.06);
    }
  }

  // Hàng dừa dày dọc mép cát, quanh hồ bơi & quanh bãi cỏ
  const palmSpots = [
    [sandX + 2.5, -22], [sandX + 3.0, -14], [sandX + 2.5, -6], [sandX + 2.5, 6], [sandX + 3.0, 14], [sandX + 2.5, 22],
    [px + 16.5, -19.5], [px + 16.5, -9.8], [px + 16.5, 9.8], [px + 16.5, 19.5],
    [px - 17.8, -18.0], [px - 17.8, -6.5], [px - 17.8, 6.5], [px - 17.8, 18.0],
    [qx - 7.8, -6.8], [qx + 7.8, 6.8],
  ];
  palmSpots.forEach(([tx, tz], i) => {
    if (okStatic(tx, tz, 1.0)) {
      d.claim(tx, tz, 1.2);
      palmTree(b, tx, GY(tx, tz) - 0.06, tz, r2(0.84, 1.12), (i * 1.9 + 0.4) % 6.28);
    }
  });

  // Quảng trường trung tâm: dừa tâm, 4 ghế gỗ, 4 chậu hoa
  palmTree(b, qx, GY(qx, qz) - 0.04, qz, 1.05, 0.8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = qx + Math.cos(a) * 4.2, bz = qz + Math.sin(a) * 4.2;
    if (okStatic(bx, bz, 0.7)) {
      d.claim(bx, bz, 0.8);
      resortBench(b, bx, GY(bx, bz) + 0.02, bz, Math.atan2(-Math.cos(a), -Math.sin(a)));
    }
    const px2 = qx + Math.cos(a + Math.PI / 4) * 5.2, pz2 = qz + Math.sin(a + Math.PI / 4) * 5.2;
    if (okStatic(px2, pz2, 0.45)) {
      d.claim(px2, pz2, 0.5);
      pot(b, px2, GY(px2, pz2) + 0.02, pz2, i % 2 ? C.flowerRed : C.yellow);
    }
  }

  // Hai sân cát giải trí trên bãi cỏ: bắc có lưới bóng chuyền + bóng, nam có 2 dù + 4 ghế nằm
  {
    const nx = sandX + 17.5, nz = cz - 9.4;
    if (okStatic(nx, nz, 1.4)) {
      d.claim(nx, nz, 1.6);
      volleyNet(b, nx, GY(nx, nz) + 0.01, nz, 0);
      beachBall(b, nx + 1.6, GY(nx, nz) + 0.01, nz + 1.3);
    }
    const sx = sandX + 17.5, sz = cz + 9.4;
    for (const dx of [-2.2, 2.2]) {
      if (okStatic(sx + dx, sz, 0.65)) {
        d.claim(sx + dx, sz, 0.75);
        umbrella(b, sx + dx, GY(sx + dx, sz) + 0.01, sz, dx < 0 ? C.orange : C.blue, 0.05);
        for (const dz of [-1.05, 1.05]) {
          if (okStatic(sx + dx + 0.6, sz + dz, 0.45)) {
            d.claim(sx + dx + 0.6, sz + dz, 0.55);
            lounger(b, sx + dx + 0.6, GY(sx + dx, sz) + 0.02, sz + dz, Math.PI / 2, dz < 0 ? C.white : C.yellow);
          }
        }
      }
    }
    beachBall(b, sx, GY(sx, sz) + 0.01, sz);
  }

  // Phao bơi & bóng trên mặt nước hồ bơi (trong vùng nước, không va chạm đường đi)
  const waterY = baseY + 0.06;
  for (const [ox, oz, col] of [[-2.4, -10.5, PAL.flowerPink.hex], [2.2, -3.5, PAL.rubikR.hex], [-1.8, 7.5, PAL.flowerYellow.hex], [2.5, 13.5, PAL.rubikB.hex]]) {
    b.push(new THREE.TorusGeometry(0.46, 0.14, 6, 12).rotateX(Math.PI / 2), col, px + ox, waterY + 0.1, pz + oz, 0);
  }
  beachBall(b, px + 0.6, waterY - 0.12, pz + 2.0);

  // Bồn hoa & đèn dọc lối đi bungalow (không chắn cửa trước nhà)
  const bedCols = [[C.flowerRed, C.yellow, C.white], [C.flowerPink, C.orange, C.yellow]];
  let bi = 0;
  for (let x = sandX + 9.5; x < hx - 16; x += 12) {
    for (const s of [-1, 1]) {
      const bz = cz + s * 22.6;
      if (okStatic(x, bz, 1.2)) {
        d.claim(x, bz, 1.3);
        bed(b, x, GY(x, bz), bz, 0, bedCols[bi++ % 2]);
      }
    }
  }
  for (const lx of [sandX + 5.5, px - 15.2]) {
    for (const lz of [-2.2, 2.2]) {
      if (okStatic(lx, lz, 0.45)) {
        d.claim(lx, lz, 0.5);
        lampPost(b, lx, GY(lx, lz), lz, 2.8);
      }
    }
  }

  // ---------- 3. Cây/bụi/hoa InstancedMesh (userData.itemR = 4.24 m) ----------
  const itemR = P2 * PHI;
  const bushes = [], flowers = [], ferns = [];
  const bushCols = [PAL.leaf.hex, PAL.grass.hex, PAL.leafD.hex];
  const flCols = [PAL.flowerRed.hex, PAL.flowerPink.hex, PAL.flowerYellow.hex];
  const onWalkOrCourt = (x, z) => (
    (Math.abs(z) < 1.8 && x < px - 14) ||
    Math.abs(Math.abs(z) - 20.2) < 1.4 ||
    Math.abs(x - (sandX + 12)) < 1.3 ||
    Math.abs(x - (px - 18.5)) < 1.3 ||
    (x > px + 7.4 && x < px + 15.0 && Math.abs(z) < 20.6) ||
    (Math.abs(x - (sandX + 17.5)) < 4.9 && Math.abs(Math.abs(z) - 9.4) < 3.4)
  );

  for (let i = 0; i < 240 && bushes.length < 56; i++) {
    const x = r2(sandX + 1.5, x1 - 15), z = r2(z0 + 3, z1 - 3);
    if (!okStatic(x, z, 0.65) || Math.hypot(x - qx, z - qz) < 6.8 || onWalkOrCourt(x, z)) continue;
    d.claim(x, z, 0.65);
    bushes.push({ x, y: GY(x, z), z, s: r2(0.82, 1.28), ry: r2(0, 6.28), col: bushCols[bushes.length % 3] });
  }
  for (let i = 0; i < 220 && flowers.length < 48; i++) {
    const x = r2(sandX + 2, x1 - 15), z = r2(z0 + 3, z1 - 3);
    if (!okStatic(x, z, 0.45) || (Math.hypot(x - qx, z - qz) > 2.1 && Math.hypot(x - qx, z - qz) < 6.8) || onWalkOrCourt(x, z)) continue;
    d.claim(x, z, 0.45);
    flowers.push({ x, y: GY(x, z), z, s: r2(0.9, 1.35), ry: r2(0, 6.28), col: flCols[flowers.length % 3] });
  }
  for (let i = 0; i < 240 && ferns.length < 68; i++) {
    const onSandEdge = i < 28;
    const x = onSandEdge ? r2(sandX - 2, sandX + 4.5) : r2(sandX + 2, x1 - 15);
    const z = r2(z0 + 3, z1 - 3);
    if (!okStatic(x, z, 0.4) || onWalkOrCourt(x, z)) continue;
    d.claim(x, z, 0.4);
    ferns.push({ x, y: GY(x, z), z, s: r2(1.05, 1.48), ry: r2(0, 6.28), col: i % 2 ? PAL.leaf.hex : PAL.grass.hex });
  }

  const mBush = d.inst(tropBushGeo(), bushes, itemR);
  if (mBush) mBush.name = 'H-plus-bush-grass';
  const mFlow = d.inst(flowerClumpGeo(), flowers, itemR);
  if (mFlow) mFlow.name = 'H-plus-flower-grass';
  const mFern = d.inst(fernGeo(), ferns, itemR);
  if (mFern) mFern.name = 'H-plus-fern-grass';
}
