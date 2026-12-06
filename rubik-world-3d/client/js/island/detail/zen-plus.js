// detail/zen-plus.js — Nâng mật độ Rừng Thiền (vòng 2): sân sỏi cào có rào & vòng đồng tâm rõ nét, cột đá thác nước bên hồ koi,
// cổng Torii Rubik nổi bật, đế cột điểm màu Rubik, rừng tre + thông + cây xanh (~80% xanh / ~20% thu ấm, bỏ kẹo mút đỏ).
// Mọi thứ đưa vào CÙNG Group 'zen-detail' (mức 2 ?low tự ẩn = +0 draw call). Không sửa file dùng chung; không thêm collider cản lối.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV } from '../sample/palette.js';
import { toon } from '../style.js';
import { pot, stoneLamp, kid } from './kit-n2.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl5: new THREE.CylinderGeometry(1, 1, 1, 5),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone6: new THREE.ConeGeometry(1, 1, 6),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dod: new THREE.DodecahedronGeometry(1, 0),
};
for (const k of ['box', 'cyl5', 'cyl6', 'cone6']) G[k].translate(0, 0.5, 0);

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

function addDrapedRect(list, H, cx, cz, w, d, col, ry = 0, yOff = 0.04, nx = 6, nz = 6) {
  const base = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2);
  const g = colorGeo(base, col);
  base.dispose();
  if (ry) g.rotateY(ry);
  g.translate(cx, 0, cz);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)) + yOff);
  g.computeVertexNormals();
  list.push(g);
}

function addDrapedRingUV(list, H, W, cu, cv, r0, r1, col, seg = 24, yOff = 0.098) {
  const base = new THREE.RingGeometry(r0, r1, seg, 1).rotateX(-Math.PI / 2);
  const g = colorGeo(base, col);
  base.dispose();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [wx, wz] = W(cu + pos.getX(i), cv + pos.getZ(i));
    pos.setXYZ(i, wx, H(wx, wz) + yOff, wz);
  }
  g.computeVertexNormals();
  list.push(g);
}

function bambooClumpGeo() {
  const list = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39996 + 0.3, rr = i === 0 ? 0.06 : 0.25 + 0.32 * Math.sqrt(i / 5);
    const bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, h = 4.5 + (i % 3) * 0.65;
    const leanX = Math.cos(a) * 0.06, leanZ = -Math.sin(a) * 0.06;
    addPart(list, G.cyl5, i % 2 ? 'grass' : 'flowerYellow', bx, -0.05, bz, 0.072, h, 0.072, 0, leanZ, leanX);
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      addPart(list, G.cyl5, 'leafD', bx - leanX * f * h * 0.5, f * h, bz + leanZ * f * h * 0.5, 0.09, 0.05, 0.09);
    }
    const tx = bx - leanX * h * 0.85, tz = bz + leanZ * h * 0.85, ty = h - 0.05;
    addPart(list, G.ico, i % 2 ? 'leaf' : 'grass', tx, ty + 0.25, tz, 0.72, 0.42, 0.72, a);
    addPart(list, G.ico, 'leafD', tx + Math.cos(a) * 0.35, ty - 0.35, tz + Math.sin(a) * 0.35, 0.52, 0.28, 0.52, a + 1);
  }
  return mergeList(list);
}

function pineGeo() {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.05, 0, 0.19, 1.7, 0.19);
  addPart(list, G.cone6, 'leafD', 0, 1.5, 0, 1.5, 2.0, 1.5, 0.1);
  addPart(list, G.cone6, 'leaf', 0, 2.75, 0, 1.18, 1.8, 1.18, 0.5);
  addPart(list, G.cone6, 'forest', 0, 3.9, 0, 0.82, 1.55, 0.82, 1.1);
  return mergeList(list);
}

function roundTreeGeo(c1, c2, c3) {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.05, 0, 0.18, 2.2, 0.18);
  addPart(list, G.cyl5, 'woodD', 0.28, 1.7, 0.1, 0.08, 1.0, 0.08, 0, 0, -0.5);
  addPart(list, G.ico, c1, 0, 3.35, 0, 1.32, 0.96, 1.32, 0.2);
  addPart(list, G.ico, c2, 0.78, 2.9, 0.32, 0.92, 0.72, 0.92, 1.1);
  addPart(list, G.ico, c3, -0.74, 3.05, -0.32, 0.88, 0.7, 0.88, 2.2);
  addPart(list, G.ico, c2, 0.1, 4.05, -0.15, 0.82, 0.65, 0.82, 0.7);
  return mergeList(list);
}

function rockClusterGeo() {
  const list = [];
  addPart(list, G.dod, 'rock', 0, 0.36, 0, 0.95, 0.66, 0.84, 0.4, 0.15, 0);
  addPart(list, G.dod, 'stoneWarmD', 0.65, 0.24, 0.32, 0.56, 0.44, 0.5, 1.6, 0.1, 0.2);
  addPart(list, G.dod, 'grassD', -0.15, 0.7, 0.05, 0.5, 0.16, 0.44, 0.8);
  return mergeList(list);
}

function bushGeo() {
  const list = [];
  addPart(list, G.ico, 'leaf', 0, 0.42, 0, 0.68, 0.52, 0.68, 0.3);
  addPart(list, G.ico, 'leafD', 0.44, 0.32, 0.16, 0.44, 0.34, 0.44, 1.4);
  addPart(list, G.ico, 'grass', -0.38, 0.3, -0.2, 0.4, 0.32, 0.4, 2.2);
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
  im.receiveShadow = true;
  im.userData.itemR = itemR;
  im.computeBoundingSphere();
  return im;
}

export function addZenPlus(ctx, d, { TF, PATHP, POND, PAV, dPath, zenNoPlant }) {
  const { b, rnd, H, group } = d, { W } = TF;
  const inGarden = (u, v, m = 0) => u > -20.2 - m && u < -6.2 + m && v > -2.0 - m && v < 10.2 + m;
  const inForecourt = (u, v, m = 0) => Math.abs(u) < 6.4 + m && v > 4.6 - m && v < 12.6 + m;
  const inMain = (u, v, r) => dPath(u, v) < 2.1 + r
    || (Math.abs(u) < 7.2 + r && v > -10.5 - r && v < 22 + r)
    || ((u - POND.u) / (POND.ru + 1.4 + r)) ** 2 + ((v - POND.v) / (POND.rv + 1.4 + r)) ** 2 < 1
    || inGarden(u, v, r + 0.5)
    || Math.hypot(u - PAV.u, v - PAV.v) < 4.5 + r
    || Math.hypot(u - 27, v + 1.6) < 3.6 + r
    || Math.hypot(u + 11, v + 13) < 3.0 + r;

  const canPlace = (u, v, r) => {
    const [x, z] = W(u, v);
    if (!d.free(x, z, r)) return false;
    if (zenNoPlant(x, z, r) || inMain(u, v, r)) return false;
    return [x, z];
  };

  // 1) Mặt đất: sân sỏi cào rõ vòng đồng tâm + sân trước đền đá kem dịu (che caro đỏ gắt) + thảm cỏ dịu
  const pads = [];
  // 1a) Sân sỏi cào (-13.0, 4.0) 12.4 × 10.6 m
  {
    const [cx, cz] = W(-13.0, 4.0);
    addDrapedRect(pads, H, cx, cz, 12.4, 10.6, 'stoneCream', TF.rot, 0.085, 6, 6);
    for (const [gu, gv, rMax, step] of [[-12.5, 4.0, 4.4, 0.52], [-16.6, 6.2, 2.2, 0.45], [-16.2, 1.0, 2.0, 0.45]]) {
      for (let rr = 0.85; rr <= rMax; rr += step) addDrapedRingUV(pads, H, W, gu, gv, rr - 0.06, rr + 0.06, 'stoneWarm', 24, 0.102);
    }
    for (let k = -4; k <= 4; k++) {
      const [rx, rz] = W(-9.4, 4.0 + k * 0.95);
      addDrapedRect(pads, H, rx, rz, 3.6, 0.12, 'stoneCreamD', TF.rot, 0.098, 2, 1);
    }
  }
  // 1b) Sân trước đền đá kem 2 tông dịu (v = 5.3..11.7) + dải sỏi cào nối sang bờ hồ đông (u = 6..11, v = -3..5)
  {
    const [fx, fz] = W(0, 8.5);
    addDrapedRect(pads, H, fx, fz, 11.4, 6.6, 'stoneWarmL', TF.rot, 0.056, 4, 4);
    addDrapedRect(pads, H, fx, fz, 9.8, 5.4, 'stoneCream', TF.rot, 0.061, 4, 4);
    const [px, pz] = W(0, 15.6);
    addDrapedRect(pads, H, px, pz, 3.8, 8.4, 'path', TF.rot, 0.045, 2, 4);
    // Dải sỏi cào nhỏ nối mép đền đông tới bờ hồ sen (cho góc ground nhìn thấy sỏi cào + đá bước + thác)
    const [ex, ez] = W(8.0, 0.5);
    addDrapedRect(pads, H, ex, ez, 4.4, 8.2, 'stoneCream', TF.rot, 0.048, 3, 4);
    for (let k = -3; k <= 3; k++) {
      const [rx, rz] = W(8.0, 0.5 + k * 1.0);
      addDrapedRect(pads, H, rx, rz, 3.8, 0.11, 'stoneCreamD', TF.rot, 0.056, 2, 1);
    }
  }
  // 1c) Mảng cỏ chuyển sắc mềm ngoài khu sân (không lọt vào vườn đá hay sân trước đền)
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39996 + 0.4, rr = 13 + 27 * Math.sqrt((i + 0.5) / 38);
    const u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    if (inForecourt(u, v, 1.5) || inGarden(u, v, 1.5)) continue;
    if (Math.abs(u) < 6.5 && v > -10 && v < 21) continue;
    if (((u - POND.u) / (POND.ru + 1.4)) ** 2 + ((v - POND.v) / (POND.rv + 1.4)) ** 2 < 1) continue;
    const [x, z] = W(u, v);
    if (H(x, z) < 0.8) continue;
    addDrapedDisc(pads, H, x, z, 3.8 + rnd() * 3.4, 3.0 + rnd() * 2.8, ['meadow', 'grass', 'grassD', 'forest'][i % 4], rnd() * 3.14, 0.045 + (i % 3) * 0.008);
  }
  const padGeo = mergeList(pads);
  if (padGeo) {
    const pm = new THREE.Mesh(padGeo, groundMat());
    pm.name = 'zen-plus-grass-pads';
    pm.castShadow = false;
    pm.receiveShadow = true;
    pm.renderOrder = 1;
    pm.userData.noSplit = true;
    pm.raycast = () => {};
    group.add(pm);
  }

  // 2) Kiến trúc & chi tiết tĩnh (gộp vào zen-detail-static)
  const addCol = (x, z, r) => ctx.colliders && ctx.colliders.push({ x, z, r });
  const fenceSeg = (ua, va, ub, vb) => {
    const L = Math.hypot(ub - ua, vb - va), n = Math.max(1, Math.round(L / 2.2)), ry = Math.atan2(ub - ua, vb - va) + TF.rot;
    for (let i = 0; i <= n; i++) {
      const t = i / n, [px, pz] = W(ua + (ub - ua) * t, va + (vb - va) * t);
      b.box(0.14, 0.82, 0.14, px, H(px, pz) - 0.02, pz, PAL.woodD.hex, TF.rot);
    }
    const [mx, mz] = W((ua + ub) / 2, (va + vb) / 2);
    for (const h of [0.36, 0.68]) b.box(0.08, 0.08, L, mx, H(mx, mz) + h, mz, PAL.wood.hex, ry);
  };
  // Hàng rào gỗ thấp quanh sân sỏi cào (-19.2..-6.8, -1.3..9.3), chừa cửa phía +u (v = 2.4..5.4)
  fenceSeg(-19.2, -1.3, -19.2, 9.3);
  fenceSeg(-19.2, 9.3, -6.8, 9.3);
  fenceSeg(-19.2, -1.3, -6.8, -1.3);
  fenceSeg(-6.8, -1.3, -6.8, 2.2);
  fenceSeg(-6.8, 5.6, -6.8, 9.3);
  for (const [cu, cv] of [[-19.2, -1.3], [-19.2, 9.3], [-6.8, -1.3], [-6.8, 9.3]]) {
    const [x, z] = W(cu, cv); addCol(x, z, 0.25);
  }
  // Đá vườn thiền + đá kê bước vào vườn & dọc đường chính
  for (const [gu, gv, s] of [[-16.6, 6.2, 0.72], [-16.2, 1.0, 0.82]]) {
    const [x, z] = W(gu, gv);
    d.claim(x, z, 0.9);
    b.push(new THREE.DodecahedronGeometry(1, 0), PAL.rockSea.hex, x, H(x, z) + 0.34 * s, z, gu, 0.2, 0, 0.9 * s, 0.68 * s, 0.78 * s);
    addCol(x, z, 0.85 * s);
  }
  for (let i = 0; i < 8; i++) {
    const [x, z] = W(-7.6 - i * 0.45, 4.0 + (i % 2 ? 0.35 : -0.35));
    b.push(new THREE.CylinderGeometry(0.32, 0.35, 0.08, 7), PAL.rockSea.hex, x, H(x, z) + 0.08, z, i * 0.6, 0, 0, 1.1, 1, 0.9);
  }
  for (let i = 0; i < 7; i++) {
    const [x, z] = W(7.2 + (i % 2 ? 0.45 : -0.45), 3.5 - i * 1.05);
    b.push(new THREE.CylinderGeometry(0.3, 0.33, 0.08, 7), PAL.rockSea.hex, x, H(x, z) + 0.06, z, i * 0.8, 0, 0, 1.1, 1, 0.9);
  }

  // 2a) Cổng Torii Rubik chính nổi bật trước đền (v = 11.4, rộng 4,0 m, cao 4,2 m)
  {
    const [tx, tz] = W(0, 11.4), y = H(tx, tz) - 0.04;
    const rCols = [PAL.rubikR.hex, PAL.rubikY.hex, PAL.rubikB.hex, PAL.rubikG.hex, PAL.rubikO.hex, PAL.rubikW.hex];
    b.group(tx, y, tz, TF.rot, () => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) b.box(0.58, 0.56, 0.58, s * 1.55, i * 0.56, 0, rCols[(i + (s > 0 ? 2 : 0)) % 6]);
        b.box(0.76, 0.28, 0.76, s * 1.55, 0, 0, PAL.stoneWarmD.hex);
      }
      for (let i = 0; i < 6; i++) b.box(0.58, 0.48, 0.48, -1.45 + i * 0.58, 3.12, 0, rCols[(i + 1) % 6]);
      b.box(4.4, 0.34, 0.58, 0, 3.72, 0, PAL.rubikR.hex);
      b.box(3.8, 0.26, 0.46, 0, 4.04, 0, PAL.roofD.hex);
      for (const s of [-1, 1]) b.box(0.5, 0.28, 0.58, s * 2.35, 3.88, 0, PAL.rubikR.hex, 0, 0, s * 0.14);
    });
    for (const s of [-1, 1]) { const [cx, cz] = W(s * 1.55, 11.4); addCol(cx, cz, 0.38); }
  }
  // 2b) Đai màu Rubik quanh chân cột cổng đền (u = ±2.2, v = 2) và chân cột đình nghỉ
  {
    const bandCols = [PAL.rubikR.hex, PAL.rubikY.hex, PAL.rubikB.hex, PAL.rubikG.hex];
    for (const s of [-1, 1]) {
      const [px, pz] = W(s * 2.2, 2.0), py = H(px, pz) + 0.02;
      b.group(px, py, pz, TF.rot, () => {
        b.box(1.16, 0.16, 1.16, 0, 0.08, 0, bandCols[s > 0 ? 0 : 2]);
        b.box(1.12, 0.14, 1.12, 0, 0.24, 0, bandCols[s > 0 ? 1 : 3]);
      });
    }
    let pavY = -1e9;
    for (let a = 0; a < 6.28; a += 0.7) pavY = Math.max(pavY, H(...W(PAV.u + Math.cos(a) * PAV.r, PAV.v + Math.sin(a) * PAV.r)));
    pavY = Math.max(pavY, H(...W(PAV.u, PAV.v))) + 0.35;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + Math.PI / 6;
      const [px, pz] = W(PAV.u + Math.cos(a) * (PAV.r - 0.4), PAV.v + Math.sin(a) * (PAV.r - 0.4));
      b.cyl(0.22, 0.24, 0.18, px, pavY + 0.14, pz, bandCols[i % 4], 6);
    }
  }

  // 2c) Cột đá thác nước bên bờ đông hồ sen (u = 17.5, v = -7.5, hơi xoay về phía đền & góc chụp mặt đất)
  {
    let pondY = -1e9;
    for (let a = 0; a < 6.28; a += 0.4) pondY = Math.min(pondY === -1e9 ? 1e9 : pondY, H(...W(POND.u + Math.cos(a) * POND.ru, POND.v + Math.sin(a) * POND.rv)));
    pondY = Math.max(pondY, H(...W(POND.u, POND.v))) + 0.22;
    const [fx, fz] = W(17.5, -7.5), fy = H(fx, fz) - 0.12;
    b.group(fx, fy, fz, TF.rot - Math.PI * 0.34, () => {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          b.push(new THREE.DodecahedronGeometry(1, 0), k % 2 ? PAL.rock.hex : PAL.stoneWarm.hex, s * 1.15, 0.55 + k * 0.92, (k % 2 ? 0.08 : -0.06), k * 0.9, 0.1, 0, 0.72, 0.62, 0.68);
        }
      }
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.stoneWarmD.hex, 0, 4.05, 0, 0.2, 0, 0, 1.95, 0.55, 0.85);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.grassD.hex, -0.7, 4.45, 0.1, 0.6, 0, 0, 0.65, 0.2, 0.5);
      // Hai dải thác nước đổ xuống hồ (Batch.box đặt đáy tại y)
      const baseY = Math.max(0.05, pondY - fy);
      const hFall = Math.max(1.2, 3.85 - baseY);
      for (const s of [-0.36, 0.36]) {
        b.box(0.46, hFall, 0.1, s, baseY, 0.22, '#5fc8bd');
        b.box(0.2, hFall * 0.96, 0.12, s, baseY, 0.24, '#bfe6f5');
        b.cyl(0.48, 0.55, 0.08, s, baseY + 0.02, 0.42, PAL.rubikW.hex, 8);
      }
    });
    for (const s of [-1, 1]) { const [cx, cz] = W(17.5 + s * 0.5, -7.5 + s * 1.05); addCol(cx, cz, 0.65); }
    // Cổng Torii đỏ nền đồi phía sau (như concept zen/ground-sau)
    const [bx, bz] = W(22.5, -11.5);
    if (dPath(22.5, -11.5) > 2.2) {
      b.group(bx, H(bx, bz) - 0.05, bz, TF.rot + 0.45, () => {
        for (const s of [-1, 1]) b.cyl(0.13, 0.16, 3.4, s * 1.25, 0, 0, PAL.roof.hex, 7);
        b.box(3.0, 0.18, 0.2, 0, 2.55, 0, PAL.roofD.hex);
        b.box(3.5, 0.24, 0.28, 0, 3.3, 0, PAL.rubikR.hex);
      });
      for (const s of [-1, 1]) { const [cx, cz] = W(22.5 + s * 1.1, -11.5); addCol(cx, cz, 0.32); }
    }
  }

  // 2d) Chậu hoa, đèn đá, học sinh
  {
    let n = 0;
    const potCols = [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.rubikR.hex, PAL.flowerPink.hex];
    for (const [u, v] of [[-6.5, 8.2], [-6.5, -0.5], [7.2, 7.8], [7.2, 2.2], [-25, 16], [-34, 15], [16.5, 4.8], [16.5, -13]]) {
      if (n >= 6) break;
      const p = canPlace(u, v, 0.45);
      if (p) { d.claim(p[0], p[1], 0.45); pot(b, p[0], H(p[0], p[1]) - 0.02, p[1], potCols[n++ % 4]); addCol(p[0], p[1], 0.4); }
    }
  }
  {
    let n = 0;
    for (const [u, v] of [[15.8, -1.5], [15.5, -14.8], [4.5, -15.2], [-16.5, -15.5], [-28.5, -4.5], [-23.5, 14.5]]) {
      if (n >= 6) break;
      const p = canPlace(u, v, 0.55);
      if (p) { d.claim(p[0], p[1], 0.55); stoneLamp(b, p[0], H(p[0], p[1]) - 0.04, p[1], PAL.stoneCream.hex); addCol(p[0], p[1], 0.45); n++; }
    }
  }
  {
    let n = 0;
    const stuCols = [PAL.rubikR.hex, PAL.rubikB.hex, PAL.rubikY.hex];
    for (const [u, v] of [[7.6, -4.2], [-19.5, 11.2], [-7.6, -15.5]]) {
      if (n >= 3) break;
      const p = canPlace(u, v, 0.65);
      if (p) { d.claim(p[0], p[1], 0.65); kid(b, p[0], H(p[0], p[1]), p[1], rnd() * 6.28, stuCols[n++ % 3]); addCol(p[0], p[1], 0.45); }
    }
  }

  // 3) Khóm tre xanh/vàng cao nổi bật ×30 (quanh hồ, thác & đồi — nới kiểm tra dPath/garden để đặt đủ 30 khóm)
  const bambooItems = [];
  const bambooFree = (u, v) => {
    const [x, z] = W(u, v);
    if (H(x, z) < 1.3 || zenNoPlant(x, z, 1.0) || inMain(u, v, 0.8)) return false;
    if (!d.free(x, z, 0.65)) return false;
    return [x, z];
  };
  const bambooSpots = [
    [18.8, 2.5], [19.6, 6.2], [20.5, -1.2], [20.2, -9.8], [18.5, -14.2], [13.5, -19.2], [7.5, -21.5],
    [-4, -23.5], [-14, -22], [-22, -18], [-28, -12], [-33, -4], [-34, 3], [-31, 9],
    [-25, 10], [-22, 19], [-16, 21], [-10, 20], [10, 18], [16, 16], [24, 12],
    [25, -14], [27, -7], [-27, -21], [-18, -25], [12, 10], [25, 4], [9, 14],
  ];
  for (const [u, v] of bambooSpots) {
    const p = bambooFree(u, v);
    if (p) {
      d.claim(p[0], p[1], 0.9);
      const sc = d.r2(1.05, 1.42);
      bambooItems.push([p[0], H(p[0], p[1]) - 0.05, p[1], sc, rnd() * 6.28, bambooItems.length % 3 === 0 ? '#eef5c8' : '#ffffff']);
      addCol(p[0], p[1], 0.72 * sc);
    }
  }
  for (let i = 0; i < 800 && bambooItems.length < 30; i++) {
    const a = rnd() * 6.283, rr = d.r2(13, 38), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = bambooFree(u, v);
    if (p) {
      d.claim(p[0], p[1], 0.9);
      const sc = d.r2(1.02, 1.38);
      bambooItems.push([p[0], H(p[0], p[1]) - 0.05, p[1], sc, rnd() * 6.28, bambooItems.length % 3 === 0 ? '#eef5c8' : '#ffffff']);
      addCol(p[0], p[1], 0.72 * sc);
    }
  }
  const bamIM = makeInst(bambooClumpGeo(), bambooItems, 'zen-plus-bamboo', 1.55, matV(), true);
  if (bamIM) group.add(bamIM);

  // 4) Cây: ~80% xanh (16 thông + 10 tán tròn xanh) & chỉ ~20% thu ấm (8 cây vàng/cam/đất cỡ vừa, bỏ kẹo mút đỏ)
  const pineItems = [], greenItems = [], autumnItems = [];
  for (let i = 0; i < 1000 && pineItems.length < 16; i++) {
    const a = rnd() * 6.283, rr = d.r2(18, 42), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.5);
    if (p) {
      d.claim(p[0], p[1], 1.5);
      const sc = d.r2(0.95, 1.38);
      pineItems.push([p[0], H(p[0], p[1]) - 0.06, p[1], sc, rnd() * 6.28, pineItems.length % 2 ? '#ffffff' : '#e0ebd4']);
      addCol(p[0], p[1], 0.55 * sc);
    }
  }
  for (let i = 0; i < 800 && greenItems.length < 10; i++) {
    const a = rnd() * 6.283, rr = d.r2(15, 38), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.5);
    if (p) {
      d.claim(p[0], p[1], 1.5);
      const sc = d.r2(0.9, 1.25);
      greenItems.push([p[0], H(p[0], p[1]) - 0.06, p[1], sc, rnd() * 6.28, greenItems.length % 2 ? '#ffffff' : '#e4f2dc']);
      addCol(p[0], p[1], 0.45 * sc);
    }
  }
  for (let i = 0; i < 700 && autumnItems.length < 8; i++) {
    const a = rnd() * 6.283, rr = d.r2(19, 39), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.4);
    if (p) {
      d.claim(p[0], p[1], 1.4);
      const sc = d.r2(0.78, 1.02);
      autumnItems.push([p[0], H(p[0], p[1]) - 0.06, p[1], sc, rnd() * 6.28, autumnItems.length % 2 ? '#ffffff' : '#ffe8c2']);
      addCol(p[0], p[1], 0.45 * sc);
    }
  }
  const pinIM = makeInst(pineGeo(), pineItems, 'zen-plus-pine', 1.55, matV(), true);
  const grnIM = makeInst(roundTreeGeo('leaf', 'grass', 'leafD'), greenItems, 'zen-plus-green-tree', 1.55, matV(), true);
  const autIM = makeInst(roundTreeGeo('flowerYellow', 'rubikO', 'roof'), autumnItems, 'zen-plus-autumn', 1.55, matV(), true);
  if (pinIM) group.add(pinIM);
  if (grnIM) group.add(grnIM);
  if (autIM) group.add(autIM);

  // 5) Cụm đá rêu ×28 (xám rêu tự nhiên như concept)
  const rockItems = [];
  for (let i = 0; i < 700 && rockItems.length < 28; i++) {
    const a = rnd() * 6.283, rr = d.r2(11, 39), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.0);
    if (p) {
      d.claim(p[0], p[1], 1.0);
      const sc = d.r2(0.9, 1.45);
      rockItems.push([p[0], H(p[0], p[1]) - 0.05, p[1], sc, rnd() * 6.28, '#ffffff']);
      addCol(p[0], p[1], 1.0 * sc);
    }
  }
  const rockIM = makeInst(rockClusterGeo(), rockItems, 'zen-plus-rocks', 1.4, matV(), false);
  if (rockIM) group.add(rockIM);

  // 6) Bụi cây thấp ×50 & cụm cỏ ×100 (tên có 'grass' → không cản lối; itemR < 1.6 để perf.js cắt xa)
  const bushItems = [], tuftItems = [];
  for (let i = 0; i < 800 && bushItems.length < 50; i++) {
    const a = rnd() * 6.283, rr = d.r2(10, 40), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 0.7);
    if (p) {
      d.claim(p[0], p[1], 0.7);
      bushItems.push([p[0], H(p[0], p[1]) - 0.04, p[1], d.r2(0.82, 1.3), rnd() * 6.28, bushItems.length % 2 ? '#ffffff' : '#e8f4dc']);
    }
  }
  for (let i = 0; i < 600 && tuftItems.length < 100; i++) {
    const k = Math.floor(rnd() * PATHP.length), [pu, pv] = PATHP[k], a = rnd() * 6.283, dist = d.r2(2.3, 4.2);
    const u = pu + Math.cos(a) * dist, v = pv + Math.sin(a) * dist;
    if (inGarden(u, v, 1.2) || inForecourt(u, v, 1.2)) continue;
    const [x, z] = W(u, v);
    if (d.free(x, z, 0.35) && !zenNoPlant(x, z, 0.35) && dPath(u, v) >= 2.1) {
      d.claim(x, z, 0.35);
      tuftItems.push([x, H(x, z) - 0.02, z, d.r2(0.9, 1.45), rnd() * 6.28, tuftItems.length % 2 ? PAL.leaf.hex : PAL.grass.hex]);
    }
  }
  const bushIM = makeInst(bushGeo(), bushItems, 'zen-plus-grass-bush', 0.9, matV(), true);
  if (bushIM) group.add(bushIM);
  if (tuftItems.length) {
    const parts = [];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, h = 0.46 + (i % 2) * 0.16;
      parts.push(new THREE.ConeGeometry(0.075, h, 3).translate(0, h / 2, 0).rotateZ(Math.cos(a) * 0.28).rotateX(Math.sin(a) * 0.28).translate(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09));
    }
    const tg = mergeList(parts);
    const tuftIM = makeInst(tg, tuftItems, 'zen-plus-grass-tufts', 0.55, toon('#ffffff'), true);
    if (tuftIM) group.add(tuftIM);
  }
}
