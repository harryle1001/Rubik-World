// detail/destiny-plus.js — Nâng mật độ Rừng Thiên Định (đợt 2): nấm & đá tiên phát sáng dày, tán rừng nhiều lớp, ruy băng/chuông gió, dây leo, mảng cỏ/hoa.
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
  cone6: new THREE.ConeGeometry(1, 1, 6),
  cone7: new THREE.ConeGeometry(1, 1, 7),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dod: new THREE.DodecahedronGeometry(1, 0),
  cap: new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2),
  sph: new THREE.SphereGeometry(1, 6, 4),
};
for (const k of ['box', 'cyl5', 'cyl6', 'cone6', 'cone7']) G[k].translate(0, 0.5, 0);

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

function addDrapedPad(list, H, cx, cz, w, d, col, ry = 0, yOff = 0.03) {
  const base = new THREE.CylinderGeometry(0.5, 0.5, 0.04, 12, 1).scale(w, 1, d);
  const g = colorGeo(base, col);
  base.dispose();
  if (ry) g.rotateY(ry);
  g.translate(cx, 0, cz);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)) + yOff + pos.getY(i));
  g.computeVertexNormals();
  list.push(g);
}

// Cụm 3 nấm phát sáng to (mũ màu trắng để instanceColor nhuộm rực rỡ, thân trắng ấm, chấm sáng)
function glowMushClusterGeo() {
  const list = [];
  const sub = [[0, 0, 1.0, 0.36], [0.3, 0.14, 0.72, 0.28], [-0.26, -0.18, 0.58, 0.24]];
  for (const [dx, dz, sc, capR] of sub) {
    const sh = 0.38 * sc;
    addPart(list, G.cyl5, '#e8e0d8', dx, -0.02, dz, 0.07 * sc, sh, 0.07 * sc);
    addPart(list, G.cap, '#ffffff', dx, sh - 0.03, dz, capR, capR * 0.75, capR);
  }
  return mergeList(list);
}

// Cây tán tròn rừng dày
function roundForestGeo(c1, c2) {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.08, 0, 0.24, 3.0, 0.24);
  addPart(list, G.ico, c1, 0, 4.3, 0, 1.8, 1.35, 1.8, 0.2);
  addPart(list, G.ico, c2, 1.05, 3.8, 0.45, 1.2, 0.95, 1.2, 1.3);
  addPart(list, G.ico, c2, -0.95, 3.9, -0.5, 1.15, 0.92, 1.15, 2.2);
  addPart(list, G.ico, c1, 0.15, 5.2, -0.15, 1.1, 0.85, 1.1, 0.7);
  return mergeList(list);
}

function pineForestGeo() {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.08, 0, 0.24, 2.0, 0.24);
  addPart(list, G.cone7, 'forest', 0, 1.75, 0, 1.75, 2.3, 1.75, 0.2);
  addPart(list, G.cone7, 'leafD', 0, 3.25, 0, 1.38, 2.05, 1.38, 0.7);
  addPart(list, G.cone7, 'leaf', 0, 4.65, 0, 0.95, 1.75, 0.95, 1.2);
  return mergeList(list);
}

function bushGeo() {
  const list = [];
  addPart(list, G.ico, 'forest', 0, 0.45, 0, 0.82, 0.6, 0.82, 0.3);
  addPart(list, G.ico, 'leaf', 0.52, 0.34, 0.2, 0.55, 0.42, 0.55, 1.4);
  addPart(list, G.ico, 'grass', -0.45, 0.32, -0.25, 0.5, 0.38, 0.5, 2.1);
  return mergeList(list);
}

function vineCurtainGeo() {
  const list = [];
  addPart(list, G.box, 'leafD', 0, -1.6, 0, 0.04, 1.6, 0.04);
  for (let k = 0; k < 6; k++) {
    addPart(list, G.ico, k % 2 ? 'leaf' : 'grass', (k % 2 ? 0.14 : -0.14), -0.2 - k * 0.25, 0, 0.18, 0.08, 0.12, k * 1.1, 0.3, 0.4);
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
  const onRim = (x, z) => { const r = Math.hypot(x - OX, z - OZ); return r >= 33 && r <= 44; };
  const onPlat = (x, z) => x > P.PLAT.x0 + 2.5 && x < P.PLAT.x1 - 2.5 && z > P.PLAT.z0 + 2.5 && z < P.PLAT.z1 - 2.5 && H(x, z) > 7.2;

  // 1) Mảng mặt đất màu (tấm phẳng drape theo địa hình, polygonOffset, tên có 'grass')
  const pads = [];
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996 + 0.3, r = 4.5 + 26 * Math.sqrt((i + 0.5) / 40), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (H(x, z) < 4.7 || Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.r + 1.8 || Math.hypot(x + 180, z + 256.8) < 7.2) continue;
    addDrapedPad(pads, H, x, z, 3.2 + rnd() * 3.0, 2.6 + rnd() * 2.5, ['grass', 'meadow', 'forest', 'grassD'][i % 4], rnd() * 3.14, 0.09);
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996 + 0.9, r = 4.2 + 14 * Math.sqrt((i + 0.5) / 18), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (H(x, z) < 4.7 || Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.r + 1.4) continue;
    addDrapedPad(pads, H, x, z, 1.6 + rnd() * 0.9, 1.3 + rnd() * 0.8, i % 3 === 0 ? 'flowerPink' : i % 3 === 1 ? 'flowerWhite' : 'flowerYellow', rnd() * 3.14, 0.105);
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

  const addCol = (x, z, r) => ctx.colliders && ctx.colliders.push({ x, z, r });
  // 2) Đá tiên phát sáng ×14 (trụ đá khắc ký hiệu phát sáng + cụm pha lê sáng ở chân cây, mỏm đá, đền, cửa hang)
  const stoneCands = [
    [OX + 3.8, OZ + 4.8], [OX - 4.6, OZ + 3.2], [OX - 5.2, OZ - 4.2], [OX + 4.2, OZ - 5.4],
    [OX + 8.4, OZ + 6.5], [OX - 9.2, OZ + 6.0], [OX - 10.5, OZ - 7.5], [OX + 10.2, OZ - 8.2],
    [-197, -277], [-198, -285], [-164, -275], [-152, -292], [-128, -294], [-115, -281], [-115, -305], [-98, -293],
  ];
  {
    let n = 0;
    const runeCols = ['#b06bff', '#3d7bff', '#7dffe0', '#ffd23f'];
    for (const [x, z] of stoneCands) {
      if (n >= 14) break;
      if (!safe(x, z, 0.7)) continue;
      d.claim(x, z, 0.7);
      const y = H(x, z) - 0.06, sc = 1.0 + (n % 3) * 0.25, col = runeCols[n % 4], ry = Math.atan2(OX - x, OZ - z);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.rockSea.hex, x, y + 0.5 * sc, z, ry, 0.08, 0, 0.34 * sc, 0.62 * sc, 0.26 * sc);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.stoneWarmD.hex, x + 0.3 * sc, y + 0.24 * sc, z - 0.15 * sc, ry + 1, 0.15, 0, 0.22 * sc, 0.32 * sc, 0.2 * sc);
      glow.box(0.18 * sc, 0.42 * sc, 0.08 * sc, x + Math.sin(ry) * 0.22 * sc, y + 0.56 * sc, z + Math.cos(ry) * 0.22 * sc, col, ry);
      glow.push(new THREE.ConeGeometry(0.11 * sc, 0.45 * sc, 5), col, x - 0.18 * sc, y + 0.28 * sc, z + 0.12 * sc, 0.2, 0, 0.25);
      glow.ball(0.1 * sc, x, y + 1.12 * sc, z, col);
      addCol(x, z, 0.55 * sc);
      n++;
    }
  }

  // 3) Ruy băng ước thêm ×24 + chuông gió ×10 + đèn lồng treo tán cây ước (đủ to để thấy từ trên và mặt đất)
  const ribCols = [PAL.rubikR.hex, PAL.rubikY.hex, PAL.rubikB.hex, PAL.rubikG.hex, PAL.rubikO.hex, PAL.flowerPink.hex];
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996 + 0.5, r = 4.2 + 4.8 * Math.sqrt((i + 0.5) / 24);
    const x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 7.4 + (i % 4) * 0.65;
    b.box(0.16, 2.1, 0.03, x, y, z, ribCols[i % ribCols.length], a);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39996 + 1.1, r = 4.6 + (i % 3) * 1.4;
    const x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 7.0 + (i % 3) * 0.4;
    b.cyl(0.015, 0.015, 1.0, x, y + 0.2, z, PAL.woodD.hex, 3);
    b.cone(0.2, 0.14, x, y, z, PAL.brass.hex, 6);
    for (let k = 0; k < 3; k++) b.cyl(0.032, 0.032, 0.62 - k * 0.1, x + Math.cos(k * 2.1) * 0.11, y - 0.62 + k * 0.1, z + Math.sin(k * 2.1) * 0.11, k % 2 ? PAL.rubikW.hex : PAL.rubikY.hex, 5);
    if (i % 2 === 0) glow.ball(0.16, x, y - 0.85, z, '#ffe699');
  }

  // 4) Chậu hoa đá thêm ×10 quanh đền cổ, bệ ước, ghế thiền
  {
    let n = 0;
    const potCols = [PAL.flowerRed.hex, PAL.flowerPink.hex, PAL.flowerYellow.hex, PAL.rubikB.hex];
    for (const [x, z] of [[-199.5, -276.5], [-199.5, -285.5], [-200.5, -279], [-200.5, -283], [-170.5, -289], [-174.5, -293], [-173, -278], [-176, -284], [-156, -271], [-161, -267], [-149, -294], [-149, -300]]) {
      if (n >= 10) break;
      if (safe(x, z, 0.45)) { d.claim(x, z, 0.45); pot(b, x, H(x, z) - 0.02, z, potCols[n++ % 4]); }
    }
  }

  // 5) Nấm phát sáng cụm to ×100 (cả dưới thung lũng, trên gờ vách cao thấy từ trên, và dọc cao nguyên)
  const mushItems = [];
  const mushCols = ['#c278ff', '#4c96ff', '#ff9838', '#ffe055', '#ff6496'];
  for (let i = 0; i < 1100 && mushItems.length < 100; i++) {
    let x, z;
    if (i % 4 === 0) {
      x = d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3); z = d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3);
      if (!onPlat(x, z)) continue;
    } else if (i % 5 === 1) {
      const a = rnd() * 6.283, r = d.r2(31, 41);
      x = OX + Math.cos(a) * r; z = OZ + Math.sin(a) * r;
    } else {
      const a = rnd() * 6.283, r = i % 5 === 0 ? d.r2(4.2, 12.5) : d.r2(11, 32);
      x = OX + Math.cos(a) * r; z = OZ + Math.sin(a) * r;
      if (!inValley(x, z)) continue;
    }
    if (!safe(x, z, 0.55)) continue;
    d.claim(x, z, 0.55);
    mushItems.push([x, H(x, z) - 0.02, z, d.r2(1.1, 1.85), rnd() * 6.28, mushCols[mushItems.length % mushCols.length]]);
  }
  const mushMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mushIM = makeInst(glowMushClusterGeo(), mushItems, 'destiny-plus-glow-mush', 3.5, mushMat, true);
  if (mushIM) group.add(mushIM);

  // 6) Rừng tán dày nhiều tầng (đặt ở vành ngoài r 30..44 + cao nguyên + phía bắc thung lũng, giữ khoảng thoáng giữa thung lũng để nhìn từ trên)
  const greenTrees = [], goldTrees = [], pineTrees = [];
  for (let i = 0; i < 1100 && greenTrees.length < 28; i++) {
    let x, z;
    if (i % 3 === 0) {
      x = d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3); z = d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3);
      if (!onPlat(x, z) || trailD(x, z) < 3.4) continue;
    } else {
      const a = rnd() * 6.283, r = d.r2(30, 44);
      x = OX + Math.cos(a) * r; z = OZ + Math.sin(a) * r;
      if (!onRim(x, z)) continue;
    }
    if (!safe(x, z, 2.0)) continue;
    d.claim(x, z, 2.0);
    const sc = d.r2(1.15, 1.75);
    greenTrees.push([x, H(x, z) - 0.08, z, sc, rnd() * 6.28, greenTrees.length % 2 ? '#ffffff' : '#dff5e2']);
    addCol(x, z, 0.55 * sc);
  }
  for (let i = 0; i < 900 && goldTrees.length < 18; i++) {
    let x, z;
    if (i % 3 === 0) {
      x = d.r2(P.PLAT.x0 + 4, P.PLAT.x1 - 4); z = d.r2(P.PLAT.z0 + 4, P.PLAT.z1 - 4);
      if (!onPlat(x, z) || trailD(x, z) < 3.4) continue;
    } else {
      const a = rnd() * 6.283, r = i % 4 === 1 ? d.r2(16, 24) : d.r2(30, 43);
      x = OX + Math.cos(a) * r; z = OZ + Math.sin(a) * r;
      if (r < 26 && z > OZ - 4) continue;
    }
    if (!safe(x, z, 2.0)) continue;
    d.claim(x, z, 2.0);
    const sc = d.r2(1.1, 1.65);
    goldTrees.push([x, H(x, z) - 0.08, z, sc, rnd() * 6.28, goldTrees.length % 2 ? '#ffffff' : '#ffe4b0']);
    addCol(x, z, 0.55 * sc);
  }
  for (let i = 0; i < 800 && pineTrees.length < 24; i++) {
    let x, z;
    if (i % 3 === 0) {
      x = d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3); z = d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3);
      if (!onPlat(x, z) || trailD(x, z) < 3.4) continue;
    } else {
      const a = rnd() * 6.283, r = d.r2(31, 44);
      x = OX + Math.cos(a) * r; z = OZ + Math.sin(a) * r;
    }
    if (!safe(x, z, 2.0)) continue;
    d.claim(x, z, 2.0);
    const sc = d.r2(1.05, 1.65);
    pineTrees.push([x, H(x, z) - 0.08, z, sc, rnd() * 6.28, '#ffffff']);
    addCol(x, z, 0.55 * sc);
  }
  const grIM = makeInst(roundForestGeo('leaf', 'grass'), greenTrees, 'destiny-plus-trees-green', 5.5, matV(), true);
  const goIM = makeInst(roundForestGeo('rubikY', 'rubikO'), goldTrees, 'destiny-plus-trees-gold', 5.5, matV(), true);
  const piIM = makeInst(pineForestGeo(), pineTrees, 'destiny-plus-trees-pine', 5.5, matV(), false);
  if (grIM) group.add(grIM);
  if (goIM) group.add(goIM);
  if (piIM) group.add(piIM);

  // 7) Bụi rậm ×80, dương xỉ ×160 (tên có 'grass' → bỏ qua va chạm) & dây leo vách đá ×36 (tên có 'vine')
  const bushItems = [], fernItems = [], vineItems = [];
  for (let i = 0; i < 800 && bushItems.length < 80; i++) {
    const useP = i % 3 === 0;
    const x = useP ? d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3) : OX + Math.cos(rnd() * 6.283) * d.r2(6, 36);
    const z = useP ? d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3) : OZ + Math.sin(rnd() * 6.283) * d.r2(6, 36);
    if (!safe(x, z, 0.8)) continue;
    d.claim(x, z, 0.8);
    bushItems.push([x, H(x, z) - 0.05, z, d.r2(0.85, 1.45), rnd() * 6.28, bushItems.length % 2 ? '#ffffff' : '#ddf0d8']);
  }
  for (let i = 0; i < 900 && fernItems.length < 160; i++) {
    const useP = i % 3 === 0;
    const x = useP ? d.r2(P.PLAT.x0 + 3, P.PLAT.x1 - 3) : OX + Math.cos(rnd() * 6.283) * d.r2(4, 34);
    const z = useP ? d.r2(P.PLAT.z0 + 3, P.PLAT.z1 - 3) : OZ + Math.sin(rnd() * 6.283) * d.r2(4, 34);
    if (!safe(x, z, 0.35)) continue;
    d.claim(x, z, 0.35);
    fernItems.push([x, H(x, z) - 0.02, z, d.r2(0.95, 1.7), rnd() * 6.28, fernItems.length % 2 ? PAL.leaf.hex : PAL.grass.hex]);
  }
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * Math.PI * 2 + 0.15, r = 34.8 + (i % 3) * 0.6, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
    if (Math.abs(z - P.CAVE.z) < 6 && x > OX) continue;
    vineItems.push([x, H(x, z) + 0.1, z, d.r2(1.2, 2.4), a + Math.PI, '#ffffff']);
  }
  const buIM = makeInst(bushGeo(), bushItems, 'destiny-plus-grass-bush', 2.5, matV(), true);
  if (buIM) group.add(buIM);
  if (fernItems.length) {
    const parts = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      parts.push(new THREE.ConeGeometry(0.095, 0.64, 3).translate(0, 0.32, 0).rotateZ(0.95).translate(0.1, 0, 0).rotateY(a));
    }
    const fg = mergeList(parts);
    const feIM = makeInst(fg, fernItems, 'destiny-plus-grass-ferns', 1.7, toon('#ffffff'), true);
    if (feIM) group.add(feIM);
  }
  const viIM = makeInst(vineCurtainGeo(), vineItems, 'destiny-plus-vines', 4.0, matV(), false);
  if (viIM) group.add(viIM);
}
