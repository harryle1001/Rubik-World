// detail/destiny-plus.js — Nâng mật độ Rừng Thiên Định (vòng 2): cầu treo dây gỗ qua hồ/vực, cây ước nguyện ruy băng nhiều tầng + đèn treo + chuông gió,
// bệ đá rêu + cụm pha lê phát sáng & nấm phát sáng gọn đẹp (bỏ thảm hoa rối), cây xanh/thông/vàng (~85% xanh, ~15% vàng) thoáng tầm nhìn từ trên.
// Mọi thứ đưa vào CÙNG Group 'destiny-detail' (mức 2 ?low tự ẩn = +0 draw call). Không sửa file dùng chung; không thêm collider cản lối.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../sample/palette.js';
import { toon } from '../style.js';
import { pot } from './kit-n2.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl5: new THREE.CylinderGeometry(1, 1, 1, 5),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone5: new THREE.ConeGeometry(1, 1, 5),
  cone6: new THREE.ConeGeometry(1, 1, 6),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dod: new THREE.DodecahedronGeometry(1, 0),
  cap: new THREE.SphereGeometry(1, 5, 3, 0, Math.PI * 2, 0, Math.PI / 2),
};
for (const k of ['box', 'cyl5', 'cyl6', 'cone5', 'cone6']) G[k].translate(0, 0.5, 0);

let _gm = null;
function groundMat() {
  if (!_gm) {
    _gm = matV().clone();
    _gm.polygonOffset = true;
    _gm.polygonOffsetFactor = -3;
    _gm.polygonOffsetUnits = -3;
  }
  return _gm;
}

function colorGeo(geo, col) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  _c.copy(PAL[col] ? PAL[col].color : _c.set(col));
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function addPart(list, geo, col, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  const g = colorGeo(geo, col);
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  g.applyMatrix4(_m);
  list.push(g);
}

function mergeList(list) {
  if (!list.length) return null;
  const g = mergeGeometries(list, false);
  list.forEach(q => q.dispose());
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function addDrapedDisc(list, H, cx, cz, w, d, col, ry = 0, yOff = 0.04) {
  const base = new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2).scale(w, 1, d);
  const g = colorGeo(base, col);
  base.dispose();
  if (ry) g.rotateY(ry);
  g.translate(cx, 0, cz);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)) + yOff);
  g.computeVertexNormals();
  list.push(g);
}

// Cụm 3 nấm phát sáng low-poly (thân cao hơn cỏ để thấy rõ cuống + mũ)
function glowMushClusterGeo() {
  const list = [];
  const sub = [[0, 0, 1.0, 0.34], [0.28, 0.14, 0.72, 0.26], [-0.24, -0.16, 0.58, 0.22]];
  for (const [dx, dz, sc, capR] of sub) {
    const sh = 0.52 * sc;
    addPart(list, G.cyl5, '#efe6d6', dx, -0.02, dz, 0.07 * sc, sh, 0.07 * sc);
    addPart(list, G.cap, '#ffffff', dx, sh - 0.03, dz, capR, capR * 0.75, capR);
  }
  return mergeList(list);
}

function pineForestGeo() {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.06, 0, 0.2, 1.85, 0.2);
  addPart(list, G.cone6, 'forest', 0, 1.6, 0, 1.55, 2.05, 1.55, 0.2);
  addPart(list, G.cone6, 'leafD', 0, 2.95, 0, 1.22, 1.85, 1.22, 0.7);
  addPart(list, G.cone6, 'leaf', 0, 4.2, 0, 0.85, 1.55, 0.85, 1.2);
  return mergeList(list);
}

function roundForestGeo(c1, c2) {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.06, 0, 0.2, 2.4, 0.2);
  addPart(list, G.ico, c1, 0, 3.6, 0, 1.35, 1.02, 1.35, 0.2);
  addPart(list, G.ico, c2, 0.82, 3.15, 0.35, 0.92, 0.72, 0.92, 1.3);
  addPart(list, G.ico, c2, -0.78, 3.25, -0.38, 0.88, 0.7, 0.88, 2.2);
  return mergeList(list);
}

function rockMossGeo() {
  const list = [];
  addPart(list, G.dod, 'rock', 0, 0.38, 0, 0.88, 0.66, 0.82, 0.4, 0.12, 0);
  addPart(list, G.dod, 'stoneWarmD', 0.42, 0.24, 0.2, 0.48, 0.4, 0.44, 1.5, 0.1, 0.2);
  addPart(list, G.dod, 'grass', -0.08, 0.72, 0.04, 0.54, 0.18, 0.46, 0.7);
  return mergeList(list);
}

function bushGeo() {
  const list = [];
  addPart(list, G.ico, 'forest', 0, 0.42, 0, 0.72, 0.52, 0.72, 0.3);
  addPart(list, G.ico, 'leaf', 0.46, 0.32, 0.18, 0.48, 0.36, 0.48, 1.4);
  addPart(list, G.ico, 'grass', -0.4, 0.3, -0.22, 0.44, 0.32, 0.44, 2.1);
  return mergeList(list);
}

function vineCurtainGeo() {
  const list = [];
  addPart(list, G.box, 'leafD', 0, -1.8, 0, 0.045, 1.8, 0.045);
  for (let k = 0; k < 6; k++) {
    addPart(list, G.ico, k % 2 ? 'leaf' : 'grass', (k % 2 ? 0.15 : -0.15), -0.22 - k * 0.28, 0, 0.18, 0.08, 0.12, k * 1.1, 0.3, 0.4);
  }
  return mergeList(list);
}

function makeInst(geo, items, name, itemR, matInst, useCol = true) {
  if (!items.length || !geo) return null;
  const im = new THREE.InstancedMesh(geo, matInst, items.length);
  items.forEach(([x, y, z, s, ry, col], i) => {
    _e.set(0, ry || 0, 0); _q.setFromEuler(_e);
    _s.setScalar(s || 1);
    im.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s));
    if (useCol && col) im.setColorAt(i, _c.set(col));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.name = name;
  im.castShadow = false;
  im.receiveShadow = name.includes('glow') ? false : true;
  im.userData.itemR = itemR;
  im.computeBoundingSphere();
  return im;
}

export function addDestinyPlus(ctx, d, { P, segD, trailD }) {
  const { b, glow, rnd, H, group } = d;
  const [OX, OZ] = P.O, ty = H(OX, OZ);
  const pathBowl = [[P.CAVE.x1 - 0.5, P.CAVE.z], [-158, -293], [-167, -287], [OX + 6.8, OZ - 1.2]];
  const bowlD = (x, z) => { let m = 1e9; for (let i = 1; i < pathBowl.length; i++) m = Math.min(m, segD(x, z, pathBowl[i - 1], pathBowl[i])); return m; };

  const safe = (x, z, r) => {
    if (H(x, z) < 4.5) return false;
    if (Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.r + 1.6 + r) return false;
    if (Math.hypot(x - P.FALL.x, z - P.FALL.z - 1.5) < 4.8 + r) return false;
    if (Math.hypot(x - OX, z - OZ) < 3.6 + r) return false;
    if (Math.hypot(x - (OX + 5.4), z - (OZ - 0.9)) < 2.3 + r) return false;
    if (Math.hypot(x + 180, z + 256.8) < 7.0 + r) return false;
    if (Math.abs(x + 204) < 5.0 + r && Math.abs(z + 281) < 6.2 + r) return false;
    if (Math.hypot(x - P.PORTAL_IN[0], z - P.PORTAL_IN[1]) < 3.6 + r) return false;
    if (Math.hypot(x + 172.8, z + 290.8) < 2.6 + r) return false;
    if (x > P.CAVE.x1 - 4.5 - r && x < P.CAVE.x0 + 3.5 + r && Math.abs(z - P.CAVE.z) < 4.6 + r) return false;
    if (trailD(x, z) < 1.8 + r || bowlD(x, z) < 1.9 + r) return false;
    if (P.WALLS.some(w => segD(x, z, [w[0], w[1]], [w[2], w[3]]) < 1.1 + r)) return false;
    return d.free(x, z, r);
  };

  const inValley = (x, z) => Math.hypot(x - OX, z - OZ) < 33;
  const onPlat = (x, z) => x > P.PLAT.x0 + 2.5 && x < P.PLAT.x1 - 2.5 && z > P.PLAT.z0 + 2.5 && z < P.PLAT.z1 - 2.5 && H(x, z) > 7.2;

  // 1) Nền rừng rêu mượt (tấm tròn drape 1 mặt, polygonOffset, tên có 'grass'; phủ dịu vùng hoa rối quanh cây ước)
  const pads = [];
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996 + 0.3, r = 4.2 + 26 * Math.sqrt((i + 0.5) / 42), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (H(x, z) < 4.7 || Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.r + 1.8 || Math.hypot(x + 180, z + 256.8) < 7.2) continue;
    addDrapedDisc(pads, H, x, z, 3.8 + rnd() * 3.2, 3.0 + rnd() * 2.6, ['forest', 'grassD', 'meadow', 'grass'][i % 4], rnd() * 3.14, 0.055 + (i % 3) * 0.008);
  }
  const padGeo = mergeList(pads);
  if (padGeo) {
    const pm = new THREE.Mesh(padGeo, groundMat());
    pm.name = 'destiny-plus-grass-pads';
    pm.castShadow = false;
    pm.receiveShadow = true;
    pm.renderOrder = 1;
    pm.userData.noSplit = true;
    pm.raycast = () => {};
    group.add(pm);
  }

  const addCol = (x, z, r) => ctx.colliders && ctx.colliders.push({ x, z, r, dst: 1 });

  // 2) Cầu treo dây gỗ bắc qua phía bắc hồ gương (cao y ≈ 9,8–10,6 m — trên đầu người chơi ≥ 4 m, thấy rõ từ ground & top)
  {
    const A = [-194.2, -295.5], B = [-169.8, -304.5];
    const span = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / span, dz = (B[1] - A[1]) / span;
    const nx = -dz, nz = dx, ry = Math.atan2(dx, dz), yEnd = 10.6, sag = 1.35;
    // Hai trụ đá rêu + cọc gỗ neo 2 đầu cầu (ngoài bờ hồ r = 11)
    for (const [px, pz] of [A, B]) {
      const py = H(px, pz) - 0.1;
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.stoneWarmD.hex, px, py + 2.2, pz, ry, 0.1, 0, 1.55, 2.6, 1.45);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.grassD.hex, px, py + 4.4, pz, ry + 0.4, 0, 0, 1.35, 0.42, 1.25);
      for (const s of [-0.82, 0.82]) {
        b.cyl(0.11, 0.13, 2.2, px + nx * s, yEnd - 0.2, pz + nz * s, PAL.woodD.hex, 6);
        b.ball(0.14, px + nx * s, yEnd + 2.0, pz + nz * s, PAL.brass.hex);
      }
      glow.ball(0.18, px + nx * 0.82, yEnd + 1.45, pz + nz * 0.82, '#ffe3a0');
      addCol(px, pz, 1.45);
    }
    const N = 22;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
      const y = yEnd - sag * Math.sin(Math.PI * t);
      b.box(1.72, 0.11, 0.78, x, y, z, i % 2 ? PAL.wood.hex : PAL.woodD.hex, ry);
      if (i % 2 === 0) {
        for (const s of [-0.84, 0.84]) b.cyl(0.032, 0.032, 1.08, x + nx * s, y, z + nz * s, PAL.path.hex, 4);
      }
      if (i === 5 || i === 11 || i === 16) {
        b.cyl(0.014, 0.014, 0.6, x, y - 0.6, z, PAL.woodD.hex, 3);
        b.cone(0.16, 0.12, x, y - 0.62, z, PAL.brass.hex, 6);
        for (let k = -1; k <= 1; k++) b.cyl(0.026, 0.026, 0.52, x + k * 0.08, y - 1.14, z, k === 0 ? PAL.rubikY.hex : PAL.rubikW.hex, 4);
      }
    }
    // Dây thừng tay vịn & dây dưới hai bên
    for (let i = 0; i < 14; i++) {
      const t0 = i / 14, t1 = (i + 1) / 14, tm = (t0 + t1) / 2;
      const x = A[0] + (B[0] - A[0]) * tm, z = A[1] + (B[1] - A[1]) * tm;
      const y0 = yEnd - sag * Math.sin(Math.PI * t0), y1 = yEnd - sag * Math.sin(Math.PI * t1), ym = (y0 + y1) / 2;
      const seg = span / 14, pitch = Math.atan2(y1 - y0, seg);
      for (const s of [-0.84, 0.84]) {
        b.box(0.08, 0.08, seg + 0.08, x + nx * s, ym + 1.02, z + nz * s, PAL.path.hex, ry, -pitch, 0);
        b.box(0.085, 0.085, seg + 0.08, x + nx * s, ym + 0.02, z + nz * s, PAL.woodD.hex, ry, -pitch, 0);
      }
    }
  }

  // 3) Cây ước nguyện: 24 dải ruy băng màu Rubik xòe từ cành + 10 chuông gió + 8 đèn lồng treo dây dài
  const ribCols = [PAL.rubikR.hex, PAL.rubikY.hex, PAL.rubikB.hex, PAL.rubikG.hex, PAL.rubikO.hex, PAL.flowerPink.hex];
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996 + 0.3, r = 3.6 + 4.4 * Math.sqrt((i + 0.5) / 24);
    const x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 8.6 + (i % 4) * 0.75;
    b.box(0.18, 2.25, 0.035, x, y, z, ribCols[i % ribCols.length], a, 0.08 * ((i % 3) - 1), 0.12);
    if (i % 3 === 0) b.box(0.16, 1.4, 0.035, x + Math.cos(a) * 0.65, y - 0.5, z + Math.sin(a) * 0.65, ribCols[(i + 2) % ribCols.length], a + 0.4, 0, -0.14);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39996 + 1.1, r = 4.2 + (i % 3) * 1.4;
    const x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 7.4 + (i % 3) * 0.45;
    b.cyl(0.015, 0.015, 1.1, x, y + 0.2, z, PAL.woodD.hex, 3);
    b.cone(0.2, 0.14, x, y, z, PAL.brass.hex, 6);
    for (let k = 0; k < 3; k++) b.cyl(0.032, 0.032, 0.62 - k * 0.1, x + Math.cos(k * 2.1) * 0.11, y - 0.62 + k * 0.1, z + Math.sin(k * 2.1) * 0.11, k % 2 ? PAL.rubikW.hex : PAL.rubikY.hex, 5);
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.2, r = 5.4 + (i % 2) * 2.2;
    const x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 6.4 + (i % 3) * 0.7;
    b.cyl(0.016, 0.016, 2.4, x, y + 0.4, z, PAL.iron.hex, 4);
    b.cyl(0.18, 0.18, 0.06, x, y + 0.36, z, PAL.woodD.hex, 6);
    glow.cyl(0.16, 0.16, 0.38, x, y - 0.02, z, '#ffcf70', 6);
    b.cyl(0.18, 0.18, 0.06, x, y - 0.08, z, PAL.woodD.hex, 6);
  }

  // 4) Đá tiên khắc cổ tự & cụm pha lê phát sáng ×16 (cả phía nam tiền cảnh thung lũng, quanh cây, đền, cầu)
  const stoneCands = [
    [OX + 4.2, OZ + 4.6], [OX - 4.8, OZ + 3.4], [OX - 5.4, OZ - 4.4], [OX + 4.4, OZ - 5.2],
    [OX + 8.6, OZ + 6.2], [OX - 9.2, OZ + 6.2], [OX - 10.6, OZ - 7.8], [OX + 10.4, OZ - 8.4],
    [-174, -264], [-186, -264], [-189, -268], [-196.5, -276.5], [-198, -285.5], [-164, -275], [-152, -292], [-128, -294],
  ];
  {
    let n = 0;
    const runeCols = ['#b06bff', '#3d7bff', '#7dffe0', '#ffd23f'];
    for (const [x, z] of stoneCands) {
      if (n >= 14) break;
      if (!safe(x, z, 0.75)) continue;
      d.claim(x, z, 0.75);
      const y = H(x, z) - 0.06, sc = 1.05 + (n % 3) * 0.22, col = runeCols[n % 4], ry = Math.atan2(OX - x, OZ - z);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.rockSea.hex, x, y + 0.52 * sc, z, ry, 0.08, 0, 0.36 * sc, 0.68 * sc, 0.28 * sc);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.stoneWarmD.hex, x + 0.35 * sc, y + 0.24 * sc, z - 0.16 * sc, ry + 1, 0.15, 0, 0.26 * sc, 0.34 * sc, 0.24 * sc);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.grassD.hex, x - 0.08 * sc, y + 1.05 * sc, z, ry, 0, 0, 0.24 * sc, 0.1 * sc, 0.2 * sc);
      glow.box(0.18 * sc, 0.44 * sc, 0.08 * sc, x + Math.sin(ry) * 0.23 * sc, y + 0.58 * sc, z + Math.cos(ry) * 0.23 * sc, col, ry);
      glow.push(new THREE.ConeGeometry(0.12 * sc, 0.52 * sc, 5), col, x - 0.2 * sc, y + 0.3 * sc, z + 0.14 * sc, 0.2, 0, 0.25);
      glow.push(new THREE.ConeGeometry(0.09 * sc, 0.38 * sc, 5), runeCols[(n + 1) % 4], x + 0.22 * sc, y + 0.22 * sc, z + 0.18 * sc, -0.18, 0, -0.2);
      addCol(x, z, 0.75 * sc);
      n++;
    }
  }

  // 5) Bệ đá rêu tự nhiên quanh thung lũng & chậu hoa đá ×8
  const rockItems = [];
  for (let i = 0; i < 400 && rockItems.length < 18; i++) {
    const a = rnd() * 6.283, r = d.r2(8, 30), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (!safe(x, z, 1.1)) continue;
    d.claim(x, z, 1.1);
    const sc = d.r2(0.9, 1.45);
    rockItems.push([x, H(x, z) - 0.05, z, sc, rnd() * 6.28, '#ffffff']);
    addCol(x, z, 1.15 * sc);
  }
  const rockIM = makeInst(rockMossGeo(), rockItems, 'destiny-plus-rocks', 1.3, matV(), false);
  if (rockIM) group.add(rockIM);

  {
    let n = 0;
    const potCols = [PAL.flowerRed.hex, PAL.flowerPink.hex, PAL.flowerYellow.hex, PAL.rubikB.hex];
    for (const [x, z] of [[-199.5, -276.5], [-199.5, -285.5], [-200.5, -279], [-200.5, -283], [-170.5, -289], [-174.5, -293], [-156, -271], [-149, -294]]) {
      if (n >= 8) break;
      if (safe(x, z, 0.45)) { d.claim(x, z, 0.45); pot(b, x, H(x, z) - 0.02, z, potCols[n++ % 4]); addCol(x, z, 0.45); }
    }
  }

  // 6) Nấm phát sáng cụm to gọn đẹp ×60 (3 màu tím/lam/cam hài hoà, nhóm quanh gốc cây & vách đá)
  const mushItems = [];
  const mushCols = ['#b06bff', '#3d7bff', '#ff8a2b'];
  for (let i = 0; i < 900 && mushItems.length < 60; i++) {
    let x, z;
    if (i % 4 === 0) {
      x = d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3); z = d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3);
      if (!onPlat(x, z)) continue;
    } else {
      const a = rnd() * 6.283, r = i % 3 === 0 ? d.r2(5.5, 11.5) : d.r2(18, 32);
      x = OX + Math.cos(a) * r; z = OZ + Math.sin(a) * r;
      if (!inValley(x, z)) continue;
    }
    if (!safe(x, z, 0.55)) continue;
    d.claim(x, z, 0.55);
    mushItems.push([x, H(x, z) - 0.02, z, d.r2(1.05, 1.65), rnd() * 6.28, mushCols[mushItems.length % mushCols.length]]);
  }
  const mushMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mushIM = makeInst(glowMushClusterGeo(), mushItems, 'destiny-plus-glow-mush', 0.9, mushMat, true);
  if (mushIM) group.add(mushIM);

  // 7) Cây vừa trên cao nguyên + sườn bắc/tây (không chất tán to che vành nam để nhìn từ trên thấy trọn thung lũng)
  // Tỉ lệ tán theo concept destiny/top-sau: ~85% xanh, ~15% vàng
  const pineTrees = [], greenTrees = [], goldTrees = [];
  for (let i = 0; i < 500 && pineTrees.length < 14; i++) {
    const useP = i % 2 === 0;
    const x = useP ? d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3) : OX + Math.cos(d.r2(2.4, 5.8)) * d.r2(34, 43);
    const z = useP ? d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3) : OZ + Math.sin(d.r2(2.4, 5.8)) * d.r2(34, 43);
    if (useP && (!onPlat(x, z) || trailD(x, z) < 3.4)) continue;
    if (!safe(x, z, 1.8)) continue;
    d.claim(x, z, 1.8);
    const sc = d.r2(0.75, 1.08);
    pineTrees.push([x, H(x, z) - 0.06, z, sc, rnd() * 6.28, '#ffffff']);
    addCol(x, z, 0.5 * sc);
  }
  for (let i = 0; i < 400 && greenTrees.length < 8; i++) {
    const x = d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3), z = d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3);
    if (!onPlat(x, z) || trailD(x, z) < 3.4 || !safe(x, z, 1.8)) continue;
    d.claim(x, z, 1.8);
    const sc = d.r2(0.78, 1.05);
    greenTrees.push([x, H(x, z) - 0.06, z, sc, rnd() * 6.28, greenTrees.length % 2 ? '#ffffff' : '#dff5e2']);
    addCol(x, z, 0.5 * sc);
  }
  for (let i = 0; i < 300 && goldTrees.length < 4; i++) {
    const a = d.r2(2.6, 3.8), r = d.r2(34, 42), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (!safe(x, z, 1.8)) continue;
    d.claim(x, z, 1.8);
    const sc = d.r2(0.75, 1.0);
    goldTrees.push([x, H(x, z) - 0.06, z, sc, rnd() * 6.28, '#ffffff']);
    addCol(x, z, 0.5 * sc);
  }
  const piIM = makeInst(pineForestGeo(), pineTrees, 'destiny-plus-trees-pine', 1.5, matV(), false);
  const grIM = makeInst(roundForestGeo('leaf', 'grass'), greenTrees, 'destiny-plus-trees-green', 1.5, matV(), true);
  const goIM = makeInst(roundForestGeo('flowerYellow', 'rubikY'), goldTrees, 'destiny-plus-trees-gold', 1.5, matV(), true);
  if (piIM) group.add(piIM);
  if (grIM) group.add(grIM);
  if (goIM) group.add(goIM);

  // 8) Bụi rậm ×45, dương xỉ ×80 & dây leo vách đá ×32 (itemR < 1.6 để perf.js cắt xa)
  const bushItems = [], fernItems = [], vineItems = [];
  for (let i = 0; i < 600 && bushItems.length < 45; i++) {
    const useP = i % 3 === 0;
    const x = useP ? d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3) : OX + Math.cos(rnd() * 6.283) * d.r2(8, 34);
    const z = useP ? d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3) : OZ + Math.sin(rnd() * 6.283) * d.r2(8, 34);
    if (!safe(x, z, 0.8)) continue;
    d.claim(x, z, 0.8);
    bushItems.push([x, H(x, z) - 0.05, z, d.r2(0.82, 1.3), rnd() * 6.28, bushItems.length % 2 ? '#ffffff' : '#ddf0d8']);
  }
  for (let i = 0; i < 600 && fernItems.length < 80; i++) {
    const useP = i % 3 === 0;
    const x = useP ? d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3) : OX + Math.cos(rnd() * 6.283) * d.r2(5, 32);
    const z = useP ? d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3) : OZ + Math.sin(rnd() * 6.283) * d.r2(5, 32);
    if (!safe(x, z, 0.35)) continue;
    d.claim(x, z, 0.35);
    fernItems.push([x, H(x, z) - 0.02, z, d.r2(0.95, 1.55), rnd() * 6.28, fernItems.length % 2 ? PAL.leaf.hex : PAL.grass.hex]);
  }
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * Math.PI * 2 + 0.15, r = 34.8 + (i % 3) * 0.5, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (Math.abs(z - P.CAVE.z) < 6 && x > OX) continue;
    vineItems.push([x, H(x, z) + 0.2, z, d.r2(1.2, 2.2), a + Math.PI, '#ffffff']);
  }
  const buIM = makeInst(bushGeo(), bushItems, 'destiny-plus-grass-bush', 0.9, matV(), true);
  if (buIM) group.add(buIM);
  if (fernItems.length) {
    const parts = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      parts.push(new THREE.ConeGeometry(0.09, 0.6, 3).translate(0, 0.3, 0).rotateZ(0.95).translate(0.1, 0, 0).rotateY(a));
    }
    const fg = mergeList(parts);
    const feIM = makeInst(fg, fernItems, 'destiny-plus-grass-ferns', 0.55, toon('#ffffff'), true);
    if (feIM) group.add(feIM);
  }
  const viIM = makeInst(vineCurtainGeo(), vineItems, 'destiny-plus-vines', 1.4, matV(), false);
  if (viIM) group.add(viIM);
}
