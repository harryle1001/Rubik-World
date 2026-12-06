// detail/zen-plus.js — Nâng mật độ Rừng Thiền (đợt 2): khóm tre dày, cây phong đỏ & thông, cụm đá rêu, sân sỏi cào mở rộng, mảng cỏ/hoa, rêu dương xỉ.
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
  cone7: new THREE.ConeGeometry(1, 1, 7),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dod: new THREE.DodecahedronGeometry(1, 0),
};
for (const k of ['box', 'cyl5', 'cyl6', 'cone7']) G[k].translate(0, 0.5, 0);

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

function addDrapedPad(list, H, cx, cz, w, d, col, ry = 0, round = false, yOff = 0.03) {
  const base = round
    ? new THREE.CylinderGeometry(0.5, 0.5, 0.04, 14, 1).scale(w, 1, d)
    : new THREE.BoxGeometry(w, 0.04, d, Math.max(2, Math.round(w / 2)), 1, Math.max(2, Math.round(d / 2)));
  const g = colorGeo(base, col);
  base.dispose();
  if (ry) g.rotateY(ry);
  g.translate(cx, 0, cz);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)) + yOff + pos.getY(i));
  g.computeVertexNormals();
  list.push(g);
}

function addDrapedRing(list, H, cx, cz, r0, r1, col, seg = 28, yOff = 0.085) {
  const base = new THREE.RingGeometry(r0, r1, seg, 1).rotateX(-Math.PI / 2);
  const g = colorGeo(base, col);
  base.dispose();
  g.translate(cx, 0, cz);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)) + yOff);
  g.computeVertexNormals();
  list.push(g);
}

function bambooClumpGeo() {
  const list = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.39996 + 0.3, rr = i === 0 ? 0.06 : 0.24 + 0.35 * Math.sqrt(i / 6);
    const bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, h = 4.2 + (i % 3) * 0.7;
    const leanX = Math.cos(a) * 0.07, leanZ = -Math.sin(a) * 0.07;
    addPart(list, G.cyl5, i % 2 ? 'grass' : 'meadow', bx, -0.05, bz, 0.068, h, 0.068, 0, leanZ, leanX);
    for (let k = 1; k <= 4; k++) {
      const f = k / 5;
      addPart(list, G.cyl5, 'leafD', bx - leanX * f * h * 0.5, f * h, bz + leanZ * f * h * 0.5, 0.085, 0.05, 0.085);
    }
    const tx = bx - leanX * h * 0.85, tz = bz + leanZ * h * 0.85, ty = h - 0.1;
    addPart(list, G.ico, i % 2 ? 'leaf' : 'grass', tx, ty + 0.25, tz, 0.68, 0.4, 0.68, a);
    addPart(list, G.ico, 'leaf', tx + Math.cos(a) * 0.35, ty - 0.3, tz + Math.sin(a) * 0.35, 0.5, 0.28, 0.5, a + 1);
  }
  return mergeList(list);
}

function mapleGeo() {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.05, 0, 0.19, 2.3, 0.19);
  addPart(list, G.cyl5, 'woodD', 0.32, 1.8, 0.1, 0.09, 1.1, 0.09, 0, 0, -0.55);
  addPart(list, G.cyl5, 'woodD', -0.28, 1.9, -0.15, 0.09, 1.0, 0.09, 0, 0.35, 0.5);
  addPart(list, G.ico, 'roofL', 0, 3.6, 0, 1.48, 1.08, 1.48, 0.2);
  addPart(list, G.ico, 'rubikO', 0.85, 3.1, 0.35, 1.0, 0.78, 1.0, 1.1);
  addPart(list, G.ico, 'roofL', -0.82, 3.25, -0.35, 0.98, 0.78, 0.98, 2.3);
  addPart(list, G.ico, 'rubikO', 0.15, 4.38, -0.2, 0.94, 0.72, 0.94, 0.8);
  return mergeList(list);
}

function pineGeo() {
  const list = [];
  addPart(list, G.cyl6, 'woodD', 0, -0.05, 0, 0.2, 1.75, 0.2);
  addPart(list, G.cone7, 'leafD', 0, 1.55, 0, 1.55, 2.0, 1.55, 0.1);
  addPart(list, G.cone7, 'leaf', 0, 2.8, 0, 1.22, 1.8, 1.22, 0.5);
  addPart(list, G.cone7, 'leafD', 0, 3.95, 0, 0.85, 1.6, 0.85, 1.1);
  return mergeList(list);
}

function rockClusterGeo() {
  const list = [];
  addPart(list, G.dod, 'stoneWarmD', 0, 0.38, 0, 0.92, 0.65, 0.82, 0.4, 0.15, 0);
  addPart(list, G.dod, 'rockSea', 0.65, 0.25, 0.32, 0.54, 0.42, 0.48, 1.6, 0.1, 0.2);
  addPart(list, G.dod, 'grassD', -0.15, 0.72, 0.05, 0.52, 0.18, 0.45, 0.8);
  return mergeList(list);
}

function bushGeo() {
  const list = [];
  addPart(list, G.ico, 'leaf', 0, 0.45, 0, 0.74, 0.56, 0.74, 0.3);
  addPart(list, G.ico, 'leafD', 0.48, 0.34, 0.18, 0.48, 0.38, 0.48, 1.4);
  addPart(list, G.ico, 'grass', -0.42, 0.32, -0.22, 0.44, 0.36, 0.44, 2.2);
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
  const inMain = (u, v, r) => dPath(u, v) < 2.2 + r
    || (Math.abs(u) < 7.2 + r && v > -10.5 - r && v < 22 + r)
    || ((u - POND.u) / (POND.ru + 1.4 + r)) ** 2 + ((v - POND.v) / (POND.rv + 1.4 + r)) ** 2 < 1
    || Math.hypot(u + 12.5, v - 4) < 6.4 + r
    || Math.hypot(u - PAV.u, v - PAV.v) < 4.5 + r
    || Math.hypot(u - 27, v + 1.6) < 3.6 + r
    || Math.hypot(u + 11, v + 13) < 3.0 + r;

  const canPlace = (u, v, r) => {
    const [x, z] = W(u, v);
    if (!d.free(x, z, r)) return false;
    if (zenNoPlant(x, z, r) || inMain(u, v, r)) return false;
    return [x, z];
  };

  // 1) Sân sỏi cào mở rộng + mảng mặt đất màu (drape, polygonOffset, tên có 'grass' → không va chạm)
  const pads = [];
  {
    const [cx, cz] = W(-14.2, 3.6);
    addDrapedPad(pads, H, cx, cz, 13.4, 11.8, 'stoneCreamL', TF.rot, false, 0.11);
    for (const [gu, gv, rMax] of [[-18.2, 6.2, 2.3], [-17.8, 0.4, 2.5]]) {
      const [gx, gz] = W(gu, gv);
      for (let rr = 0.85; rr <= rMax; rr += 0.46) addDrapedRing(pads, H, gx, gz, rr - 0.055, rr + 0.055, 'stoneCreamD', 24, 0.125);
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = i * 2.39996 + 0.4, rr = 12 + 28 * Math.sqrt((i + 0.5) / 48);
    const u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    if (Math.abs(u) < 6.5 && v > -10 && v < 21) continue;
    if (((u - POND.u) / (POND.ru + 1.2)) ** 2 + ((v - POND.v) / (POND.rv + 1.2)) ** 2 < 1) continue;
    if (u > -21.5 && u < -6.8 && v > -3 && v < 10.5) continue;
    const [x, z] = W(u, v);
    if (H(x, z) < 0.8) continue;
    addDrapedPad(pads, H, x, z, 3.4 + rnd() * 3.6, 2.6 + rnd() * 3.0, ['meadow', 'grass', 'grassD', 'forest'][i % 4], rnd() * 3.14, true, 0.08 + (i % 3) * 0.008);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39996 + 1.1, rr = 10 + 20 * Math.sqrt((i + 0.5) / 16);
    const u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    if (dPath(u, v) < 2.2 || inMain(u, v, 0.8)) continue;
    const [x, z] = W(u, v);
    if (H(x, z) < 1.0) continue;
    addDrapedPad(pads, H, x, z, 2.2, 1.6, i % 3 === 0 ? 'flowerPink' : i % 3 === 1 ? 'flowerYellow' : 'flowerRed', rnd() * 3.14, true, 0.095);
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

  // 2) Chi tiết tĩnh thêm vào d.b (gộp CHUNG vào zen-detail-static khi d.finish() chạy)
  const addCol = (x, z, r) => ctx.colliders && ctx.colliders.push({ x, z, r });
  for (const [gu, gv, s] of [[-18.2, 6.2, 0.72], [-17.8, 0.4, 0.85]]) {
    const [x, z] = W(gu, gv);
    if (dPath(gu, gv) > 2.0) {
      d.claim(x, z, 0.9);
      b.push(new THREE.DodecahedronGeometry(1, 0), PAL.rockSea.hex, x, H(x, z) + 0.35 * s, z, gu, 0.2, 0, 0.95 * s, 0.7 * s, 0.8 * s);
      addCol(x, z, 0.9 * s);
    }
  }
  for (const [cu, cv] of [[-20.5, -2.2], [-20.5, 3.6], [-20.5, 9.2], [-14.2, -2.4]]) {
    const [x, z] = W(cu, cv);
    if (dPath(cu, cv) > 1.8 && d.free(x, z, 0.4)) {
      d.claim(x, z, 0.4);
      b.box(0.16, 0.42, 0.16, x, H(x, z), z, PAL.woodD.hex, TF.rot);
      addCol(x, z, 0.25);
    }
  }
  {
    let n = 0;
    const potCols = [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.rubikR.hex, PAL.flowerPink.hex];
    for (const [u, v] of [[-8.2, 8.8], [-8.2, -1.6], [8.5, 8.5], [8.5, 2.5], [8.5, -3.5], [-25, 16], [-34, 15], [18.5, 5], [18.5, -13], [-16, 11], [-22, -10], [5, -15]]) {
      if (n >= 8) break;
      const p = canPlace(u, v, 0.45);
      if (p) { d.claim(p[0], p[1], 0.45); pot(b, p[0], H(p[0], p[1]) - 0.02, p[1], potCols[n++ % 4]); addCol(p[0], p[1], 0.4); }
    }
  }
  {
    let n = 0;
    for (const [u, v] of [[19.2, -1.5], [16.8, -15.5], [4.5, -15.2], [-16.5, -15.5], [-28.5, -4.5], [-23.5, 14.5], [-9.2, -11.5], [22.5, -9.5]]) {
      if (n >= 6) break;
      const p = canPlace(u, v, 0.55);
      if (p) { d.claim(p[0], p[1], 0.55); stoneLamp(b, p[0], H(p[0], p[1]) - 0.04, p[1], PAL.stoneCream.hex); addCol(p[0], p[1], 0.45); n++; }
    }
  }
  {
    let n = 0;
    const stuCols = [PAL.rubikR.hex, PAL.rubikB.hex, PAL.rubikY.hex];
    for (const [u, v] of [[7.6, -4.2], [-19.5, 11.2], [-7.6, -15.5], [17.8, 10.2]]) {
      if (n >= 3) break;
      const p = canPlace(u, v, 0.65);
      if (p) { d.claim(p[0], p[1], 0.65); kid(b, p[0], H(p[0], p[1]), p[1], rnd() * 6.28, stuCols[n++ % 3]); addCol(p[0], p[1], 0.45); }
    }
  }

  // 3) Khóm tre dày ×40
  const bambooItems = [];
  const bambooSpots = [
    [19, 3], [21, 7], [24, -1], [23, -10], [21, -15], [16, -19], [10, -21], [3, -23],
    [-4, -24], [-14, -22], [-22, -18], [-29, -12], [-34, -4], [-35, 3], [-32, 9],
    [-25, 10], [-22, 19], [-16, 21], [-10, 20], [10, 18], [16, 16], [24, 12],
    [27, -15], [29, -8], [-27, -21], [-18, -25], [12, 10], [25, 4],
    [9, 14], [14, 21], [22, 18], [-11, 23], [-28, 14], [28, -2], [31, -12], [-20, -14],
  ];
  for (const [u, v] of bambooSpots) {
    const p = canPlace(u, v, 1.1);
    if (p) {
      d.claim(p[0], p[1], 1.1);
      const sc = d.r2(1.08, 1.48);
      bambooItems.push([p[0], H(p[0], p[1]) - 0.05, p[1], sc, rnd() * 6.28, bambooItems.length % 3 === 0 ? '#eef5c8' : '#ffffff']);
      addCol(p[0], p[1], 0.75 * sc);
    }
  }
  for (let i = 0; i < 600 && bambooItems.length < 40; i++) {
    const a = rnd() * 6.283, rr = d.r2(14, 39), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.1);
    if (p) {
      d.claim(p[0], p[1], 1.1);
      const sc = d.r2(1.05, 1.42);
      bambooItems.push([p[0], H(p[0], p[1]) - 0.05, p[1], sc, rnd() * 6.28, bambooItems.length % 3 === 0 ? '#eef5c8' : '#ffffff']);
      addCol(p[0], p[1], 0.75 * sc);
    }
  }
  const bamIM = makeInst(bambooClumpGeo(), bambooItems, 'zen-plus-bamboo', 5.0, matV(), true);
  if (bamIM) group.add(bamIM);

  // 4) Cây phong đỏ/cam/vàng ×32 & Cây thông ×24
  const mapleItems = [], pineItems = [];
  const mapleTints = ['#ffffff', '#ffd898', '#ffa888', '#ffe878', '#ffc088'];
  for (let i = 0; i < 1600 && mapleItems.length < 32; i++) {
    const a = rnd() * 6.283, rr = d.r2(12, 40), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.5);
    if (p) {
      d.claim(p[0], p[1], 1.5);
      const sc = d.r2(1.15, 1.68);
      mapleItems.push([p[0], H(p[0], p[1]) - 0.06, p[1], sc, rnd() * 6.28, mapleTints[mapleItems.length % mapleTints.length]]);
      addCol(p[0], p[1], 0.45 * sc);
    }
  }
  for (let i = 0; i < 1400 && pineItems.length < 24; i++) {
    const a = rnd() * 6.283, rr = d.r2(18, 42), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.5);
    if (p) {
      d.claim(p[0], p[1], 1.5);
      const sc = d.r2(1.05, 1.55);
      pineItems.push([p[0], H(p[0], p[1]) - 0.06, p[1], sc, rnd() * 6.28, pineItems.length % 2 ? '#ffffff' : '#e0ebd4']);
      addCol(p[0], p[1], 0.55 * sc);
    }
  }
  const mapIM = makeInst(mapleGeo(), mapleItems, 'zen-plus-maple', 5.5, matV(), true);
  const pinIM = makeInst(pineGeo(), pineItems, 'zen-plus-pine', 5.5, matV(), true);
  if (mapIM) group.add(mapIM);
  if (pinIM) group.add(pinIM);

  // 5) Cụm đá rêu ×36
  const rockItems = [];
  for (let i = 0; i < 900 && rockItems.length < 36; i++) {
    const a = rnd() * 6.283, rr = d.r2(10, 39), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 1.0);
    if (p) {
      d.claim(p[0], p[1], 1.0);
      const sc = d.r2(0.95, 1.55);
      rockItems.push([p[0], H(p[0], p[1]) - 0.05, p[1], sc, rnd() * 6.28, '#ffffff']);
      addCol(p[0], p[1], 1.05 * sc);
    }
  }
  const rockIM = makeInst(rockClusterGeo(), rockItems, 'zen-plus-rocks', 4.0, matV(), false);
  if (rockIM) group.add(rockIM);

  // 6) Bụi cây thấp ×70 & cụm cỏ ×140 (tên có 'grass' → không cản lối)
  const bushItems = [], tuftItems = [];
  for (let i = 0; i < 1000 && bushItems.length < 70; i++) {
    const a = rnd() * 6.283, rr = d.r2(9, 40), u = Math.cos(a) * rr, v = Math.sin(a) * rr;
    const p = canPlace(u, v, 0.7);
    if (p) {
      d.claim(p[0], p[1], 0.7);
      bushItems.push([p[0], H(p[0], p[1]) - 0.04, p[1], d.r2(0.85, 1.4), rnd() * 6.28, bushItems.length % 2 ? '#ffffff' : '#e8f4dc']);
    }
  }
  for (let i = 0; i < 700 && tuftItems.length < 140; i++) {
    const k = Math.floor(rnd() * PATHP.length), [pu, pv] = PATHP[k], a = rnd() * 6.283, dist = d.r2(2.3, 4.2);
    const u = pu + Math.cos(a) * dist, v = pv + Math.sin(a) * dist;
    const [x, z] = W(u, v);
    if (d.free(x, z, 0.35) && !zenNoPlant(x, z, 0.35) && dPath(u, v) >= 2.1) {
      d.claim(x, z, 0.35);
      tuftItems.push([x, H(x, z) - 0.02, z, d.r2(0.95, 1.6), rnd() * 6.28, tuftItems.length % 2 ? PAL.leaf.hex : PAL.grass.hex]);
    }
  }
  const bushIM = makeInst(bushGeo(), bushItems, 'zen-plus-grass-bush', 2.5, matV(), true);
  if (bushIM) group.add(bushIM);
  if (tuftItems.length) {
    const parts = [];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, h = 0.5 + (i % 2) * 0.18;
      parts.push(new THREE.ConeGeometry(0.08, h, 3).translate(0, h / 2, 0).rotateZ(Math.cos(a) * 0.28).rotateX(Math.sin(a) * 0.28).translate(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1));
    }
    const tg = mergeList(parts);
    const tuftIM = makeInst(tg, tuftItems, 'zen-plus-grass-tufts', 1.7, toon('#ffffff'), true);
    if (tuftIM) group.add(tuftIM);
  }
}
