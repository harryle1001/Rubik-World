// detail/k-plus.js — Mở rộng lớp chi tiết khu K (vòng 2): áo mặt tiền tháp đồng hồ, hangar + biển chữ, mái ngói nhà ga,
// vạch số 09/27 + vạch qua đường đường băng, sân đỗ có độ mòn + bó vỉa, cây tán tự nhiên 4 loại (0% kẹo mút đỏ/cam).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Acc, PAL, bench } from './kit.js';
import { matV } from '../standard.js';

// Cây 4 loại theo tỷ lệ concept (~75% xanh đậm/tươi, ~25% xanh ô-liu nắng, 0% đỏ/cam)
const TREE = [
  ['leaf', 'grass', 'leafD', 0],
  ['forest', 'leafD', 'leaf', 1],
  ['meadow', 'grass', 'leaf', 0],
  ['grass', 'leaf', 'leafD', 2],
];
const _lowSph = new THREE.SphereGeometry(1, 5, 3);
const _treeGeo = new Map();
function addLowSph(A, x, y, z, r, col, sy = 1) {
  const g = _lowSph.clone();
  g.scale(r, r * sy, r);
  g.translate(x, y - r * sy, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = PAL[col].color;
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  A.s.push(g);
}
function treeGeo(t) {
  if (_treeGeo.has(t)) return _treeGeo.get(t);
  const [c1, c2, c3, kind] = TREE[t], A = new Acc();
  if (kind === 2) {
    addLowSph(A, 0, 0.50, 0, 0.72, c1, 0.8);
    addLowSph(A, 0.52, 0.38, 0.22, 0.52, c2, 0.8);
    addLowSph(A, -0.42, 0.34, -0.26, 0.44, c3, 0.8);
  } else {
    A.cyl(0, 0, 0, 0.20, 2.3, 'woodD', 5);
    A.cyl(0.22, 1.5, 0.08, 0.08, 0.9, 'woodD', 5, false, -0.55, 0.3);
    if (kind === 0) {
      addLowSph(A, 0, 3.6, 0, 1.38, c1);
      addLowSph(A, 0.75, 3.3, 0.45, 0.95, c2);
      addLowSph(A, -0.68, 3.4, -0.35, 0.88, c3);
      addLowSph(A, 0.18, 4.45, -0.15, 0.85, c2);
    } else {
      A.cone(0, 2.1, 0, 1.48, 1.9, c1, 5);
      A.cone(0.08, 3.35, -0.05, 1.15, 1.7, c2, 5);
      A.cone(-0.04, 4.5, 0.06, 0.78, 1.5, c3, 5);
    }
  }
  const g = A.merge(A.s);
  _treeGeo.set(t, g);
  return g;
}

/** Tạo các InstancedMesh cây/bụi (4 lần vẽ), gắn userData.itemR = 3 và collider thân cây. */
export function treeLayerPlus(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) (by[it[5]] = by[it[5]] || []).push(it);
  for (const t in by) {
    const L = by[t], im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const sc = new THREE.Vector3(), p = new THREE.Vector3(), isBush = TREE[t][3] === 2;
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

function flowerInstMesh(list, name) {
  if (!list.length) return null;
  const g1 = new THREE.BoxGeometry(0.28, 0.09, 0.28);
  g1.translate(0, 0.045, 0);
  const g2 = new THREE.BoxGeometry(0.20, 0.09, 0.20);
  g2.translate(0, 0.135, 0);
  const n1 = g1.attributes.position.count, n2 = g2.attributes.position.count;
  const a1 = new Float32Array(n1 * 3), a2 = new Float32Array(n2 * 3);
  const cLeaf = PAL.leaf.color;
  for (let i = 0; i < n1; i++) { a1[i * 3] = cLeaf.r; a1[i * 3 + 1] = cLeaf.g; a1[i * 3 + 2] = cLeaf.b; }
  a2.fill(1);
  g1.setAttribute('color', new THREE.BufferAttribute(a1, 3));
  g2.setAttribute('color', new THREE.BufferAttribute(a2, 3));
  const geo = mergeGeometries([g1, g2], false);
  g1.dispose(); g2.dispose();
  const im = new THREE.InstancedMesh(geo, matV(), list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const white = new THREE.Color(1, 1, 1);
  list.forEach(([x, y, z, s, ry, col], i) => {
    e.set(0, ry, 0); q.setFromEuler(e);
    im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
    im.setColorAt(i, PAL[col] ? PAL[col].color : white);
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.name = name + '-grass-flowers';
  im.castShadow = false;
  im.receiveShadow = false;
  im.userData.itemR = 0.4;
  im.computeBoundingSphere();
  return im;
}

function flowerBedPlus(A, x, y, z, r, k = 0, flowersOut = null) {
  A.n.bed = (A.n.bed || 0) + 1;
  A.pad(x, y + 0.015, z, r * 2 + 0.65, r * 2 + 0.65, 'stoneCreamD', 0, true);
  A.pad(x, y + 0.035, z, r * 2, r * 2, 'grassD', 0, true);
  const n = Math.round(r * 5 + 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.82 * Math.sqrt((i + 0.5) / n);
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, col = FLOWERS[(i + k) % FLOWERS.length];
    if (flowersOut) flowersOut.push([fx, y + 0.04, fz, 1.0, a, col]);
    else A.box(fx, y + 0.08, fz, 0.28, 0.14, 0.28, col, a);
  }
}

function wildFlowers(A, x, y, z, r, k = 0, flowersOut = null) {
  A.pad(x, y + 0.01, z, r * 2.1, r * 1.6, 'grassD', k * 0.7, true);
  const n = Math.round(r * 3.5 + 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + k, d = r * 0.78 * Math.sqrt((i + 0.4) / n), col = FLOWERS[(i + k) % FLOWERS.length];
    const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
    if (flowersOut) flowersOut.push([fx, y + 0.02, fz, 0.9, a, col]);
    else A.box(fx, y + 0.06, fz, 0.23, 0.12, 0.23, col, a);
  }
  if (k % 3 === 0) A.box(x + r * 0.4, y + 0.02, z - r * 0.3, 0.36, 0.24, 0.30, 'rock', k);
}

function trafficCone(A, x, y, z) {
  A.n.cone = (A.n.cone || 0) + 1;
  A.box(x, y, z, 0.36, 0.05, 0.36, 'iron');
  A.cone(x, y + 0.05, z, 0.15, 0.40, 'rubikO', 7);
  A.cyl(x, y + 0.20, z, 0.11, 0.08, 'flowerWhite', 7);
  A.solid(x, z, 0.36, 0.36, 0, y + 0.46);
}

function cargoCluster(A, x, y, z, ry = 0) {
  A.n.cargo = (A.n.cargo || 0) + 1;
  A.box(x, y, z, 0.9, 0.8, 0.9, 'wood', ry);
  A.box(x + 0.95, y, z + 0.1, 0.75, 0.65, 0.75, 'woodD', ry + 0.2);
  A.cyl(x + 0.4, y + 0.8, z, 0.26, 0.55, 'rubikB', 8);
  A.solid(x + 0.4, z, 1.9, 1.1, ry, y + 1.35);
}

/** Gộp các biển chữ khu K vào 1 atlas 512×256 (chỉ 1 draw call). */
function airportSignsMesh(Y) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  const rows = [
    ['HANGAR 01', '#1f3f8a', '#f7efdc', '#d4a24a'],
    ['HANGAR 02', '#1f3f8a', '#f7efdc', '#d4a24a'],
    ['XƯỞNG KỸ THUẬT', '#3b2a1e', '#f7efdc', '#d4a24a'],
    ['✈ SÂN BAY CÁNH DIỀU', '#1f3f8a', '#ffe3a0', '#d4a24a'],
  ];
  rows.forEach(([txt, bg, fg, bd], idx) => {
    const y = idx * 64;
    g.fillStyle = bd; g.fillRect(2, y + 2, 508, 60);
    g.fillStyle = bg; g.fillRect(7, y + 7, 498, 50);
    g.fillStyle = fg; g.font = 'bold 34px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 256, y + 34, 480);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geos = [];
  const addSign = (idx, w, h, x, y, z) => {
    const pg = new THREE.PlaneGeometry(w, h);
    const uv = pg.attributes.uv;
    const v0 = 1 - (idx + 1) * 0.25, v1 = 1 - idx * 0.25;
    for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
    pg.translate(x, y, z);
    geos.push(pg);
  };
  addSign(0, 5.2, 1.0, 117.685, Y + 7.2, 149.15);
  addSign(1, 5.2, 1.0, 139.685, Y + 7.2, 149.15);
  addSign(2, 3.6, 0.62, 155.685, Y + 3.5, 142.42);
  addSign(3, 10.6, 1.95, 193.685, Y + 4.3, 145.46);
  const m = new THREE.Mesh(mergeGeometries(geos, false), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  geos.forEach(q => q.dispose());
  m.name = 'K-detail-signs';
  m.userData.noSplit = true;
  return m;
}

/** Áo mặt tiền cho tháp đồng hồ, xưởng hangar nhỏ, 2 hangar lớn và nhà ga (không đổi khối gốc). */
function coatAirportBuildings(A, Y) {
  // 1) Tháp đồng hồ (tx = 167.685, tz = 141.685): chân ốp đá, gờ chỉ, cửa sổ vòm, viền đồng hồ rõ, dây đèn ấm
  const tx = 167.685, tz = 141.685;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bx = tx + Math.sin(a) * 2.55, bz = tz + Math.cos(a) * 2.55;
    A.box(bx, Y, bz, 1.15, 2.1, 0.36, i % 2 ? 'stoneWarm' : 'stoneWarmD', a);
    A.box(bx, Y + 2.12, bz, 1.22, 0.22, 0.42, 'stoneCreamD', a);
  }
  A.cyl(tx, Y + 6.2, tz, 2.48, 0.22, 'stoneCreamL', 10);
  A.cyl(tx, Y + 10.6, tz, 2.40, 0.24, 'stoneCreamL', 10);
  // Cửa sổ khung gỗ/đá mặt nam & tây nam của tháp (chừa vùng đồng hồ Y+8.5 mặt nam)
  for (const ang of [0, -0.7]) {
    for (const wy of [Y + 3.9, Y + 6.6, Y + 10.1]) {
      if (ang === 0 && wy > Y + 7.5) continue;
      const wx = tx + Math.sin(ang) * 2.42, wz = tz + Math.cos(ang) * 2.42;
      A.box(wx, wy, wz, 0.85, 1.15, 0.22, 'stoneCreamL', ang);
      A.box(wx + Math.sin(ang) * 0.04, wy + 0.1, wz + Math.cos(ang) * 0.04, 0.62, 0.92, 0.20, 'glass', ang);
      A.box(wx + Math.sin(ang) * 0.06, wy + 0.1, wz + Math.cos(ang) * 0.06, 0.06, 0.92, 0.22, 'woodD', ang);
    }
  }
  // Mặt đồng hồ lớn rõ hơn + 12 vạch giờ + dây đèn ấm quanh thân dưới đồng hồ
  const cz = tz + 2.52;
  A.cyl(tx, Y + 8.5, cz - 0.04, 1.46, 0.14, 'brass', 12, false, Math.PI / 2, Math.PI / 2);
  A.cyl(tx, Y + 8.5, cz + 0.02, 1.28, 0.10, 'flowerWhite', 12, false, Math.PI / 2, Math.PI / 2);
  A.box(tx, Y + 8.44, cz + 0.15, 0.12, 0.86, 0.06, 'iron');
  A.box(tx + 0.30, Y + 8.44, cz + 0.15, 0.68, 0.12, 0.06, 'iron');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    A.box(tx + Math.sin(a) * 1.08, Y + 8.43 + Math.cos(a) * 1.08, cz + 0.14, 0.07, 0.14, 0.05, 'iron', 0, false, 0, -a);
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.34, lx = tx + Math.sin(a) * 2.52, lz = tz + Math.cos(a) * 2.52;
    A.box(lx, Y + 6.75 - Math.abs(i) * 0.06, lz, 0.13, 0.13, 0.13, 'lampGlow', 0, true);
  }
  // Ăng-ten trên đỉnh mái tháp
  A.cyl(tx, Y + 15.8, tz, 0.08, 2.2, 'iron', 6);
  A.box(tx, Y + 17.5, tz, 0.7, 0.08, 0.08, 'brass');

  // 2) Xưởng hangar nhỏ bên trái (air_hangar_b: x 151.085..160.285, z 131.685..142.285)
  const sx = 155.685, sz = 142.32;
  for (const px of [151.15, 160.22]) A.box(px, Y, sz, 0.34, 4.4, 0.34, 'stoneCreamL');
  A.box(sx, Y + 0.18, sz, 9.2, 0.42, 0.28, 'stoneWarm');
  A.box(sx, Y + 4.35, sz + 0.04, 1.35, 0.95, 0.18, 'woodD');
  A.box(sx, Y + 4.42, sz + 0.08, 1.12, 0.78, 0.16, 'glass');
  A.box(sx, Y + 4.42, sz + 0.10, 0.07, 0.78, 0.18, 'woodD');
  A.box(sx - 2.0, Y + 2.85, sz + 0.06, 3.3, 0.18, 0.26, 'wood');
  A.box(sx + 2.0, Y + 2.85, sz + 0.06, 2.6, 0.18, 0.26, 'iron');

  // 3) Hai hangar lớn (cx = 117.685, 139.685, z1 = 148.685): khung viền cửa + bảng hậu cho biển chữ
  for (const hx of [117.685, 139.685]) {
    A.box(hx - 6.8, Y, 148.72, 0.42, 7.0, 0.36, 'stoneCreamL');
    A.box(hx + 6.8, Y, 148.72, 0.42, 7.0, 0.36, 'stoneCreamL');
    A.box(hx, Y + 5.85, 148.72, 13.6, 0.30, 0.30, 'roofD');
    A.box(hx, Y + 6.7, 149.06, 5.4, 1.08, 0.12, 'iron');
  }
  A.box(193.685, Y + 3.3, 145.38, 10.8, 2.04, 0.12, 'iron');

  // 4) Nhà ga hành khách (gx = 193.685, gz = 140.685): mái ngói đỏ đất có gân + 3 mái nhô + khung cửa sổ + dây đèn
  const gx = 193.685, gz = 140.685;
  // Áo mái ngói đỏ đất nổi trên mái nhà ga (cao +0,12 m để không trùng mặt)
  for (let i = -9; i <= 9; i++) {
    const rx = gx + i * 1.08;
    A.box(rx, Y + 5.58, gz + 0.2, 0.98, 0.26, 11.8, i % 2 ? 'roof' : 'roofL', 0, false, 0.02);
  }
  A.box(gx, Y + 5.86, gz + 0.2, 20.8, 0.24, 0.42, 'roofD');
  // 3 mái nhô cửa sổ mái (dormers) nhìn rõ từ cả trên cao và mặt đất
  for (const dx of [-5.8, 0, 5.8]) {
    A.box(gx + dx, Y + 5.75, gz + 4.35, 2.4, 1.35, 1.6, 'stoneCream');
    A.cone(gx + dx, Y + 7.1, gz + 4.35, 1.75, 0.95, 'roofD', 4, Math.PI / 4);
    A.box(gx + dx, Y + 6.0, gz + 5.18, 1.3, 0.85, 0.12, 'glass');
    A.box(gx + dx, Y + 6.0, gz + 5.20, 0.08, 0.85, 0.14, 'woodD');
  }
  // Dây đèn ấm dưới diềm mái nhà ga + viền gỗ khung kính
  for (let i = -6; i <= 6; i++) {
    A.box(gx + i * 1.45, Y + 5.25, gz + 4.78, 0.12, 0.12, 0.12, 'lampGlow', 0, true);
  }
}

/** Vạch sơn sân đỗ + đường băng (vạch số 09/27 sắc nét + vạch qua đường nổi rõ) + độ mòn nhựa. */
function paintApron(A, Y) {
  const py = Y + 0.025;
  const x0 = 108.2, x1 = 177.2, z0 = 141.4, z1 = 156.2;
  A.pad((x0 + 139.2) / 2, py, z1, 139.2 - x0, 0.45, 'rubikY');
  A.pad((146.2 + x1) / 2, py, z1, x1 - 146.2, 0.45, 'rubikY');
  A.pad(x0, py, (z0 + z1) / 2, 0.45, z1 - z0, 'rubikY');
  A.pad(x1, py, (z0 + z1) / 2, 0.45, z1 - z0, 'rubikY');
  A.pad((x0 + x1) / 2, py, 148.9, x1 - x0, 0.42, 'rubikY');

  // Đường lăn (x = 138.7..146.7)
  A.pad(142.7, py, 157.8, 0.5, 3.2, 'rubikY');
  A.pad(139.2, py, 157.8, 0.35, 3.2, 'rubikY');
  A.pad(146.2, py, 157.8, 0.35, 3.2, 'rubikY');
  for (let x = 139.6; x <= 145.8; x += 1.2) A.pad(x, py + 0.005, 159.1, 0.7, 0.38, 'rubikY');

  // 4 ô đỗ máy bay chữ T vàng
  for (const hx of [117.7, 139.7, 161.7, 183.7]) {
    A.pad(hx, py + 0.005, 153.2, 0.48, 6.2, 'rubikY');
    A.pad(hx, py + 0.005, 150.2, 4.4, 0.48, 'rubikY');
    A.pad(hx, py + 0.005, 155.8, 5.2, 0.42, 'rubikY');
    for (const sx of [-5.2, 5.2]) {
      for (let z = 150.8; z <= 155.6; z += 1.5) A.pad(hx + sx, py, z, 0.32, 0.9, 'rubikY');
    }
  }

  // Vùng an toàn gạch chéo trước cửa hangar & xe cứu hoả
  for (const bx of [117.7, 139.7]) {
    for (let i = -2; i <= 2; i++) A.pad(bx + i * 1.3, py, 148.2, 0.45, 1.5, i % 2 ? 'rubikY' : 'rubikW', 0.65);
  }
  for (let i = 0; i < 6; i++) A.pad(172.0 + i * 0.9, py, 145.2, 0.38, 2.2, i % 2 ? 'rubikY' : 'rubikW', 0.65);

  // Vạch qua đường trắng trước sảnh nhà ga & mép sân thuỷ phi cơ
  for (let i = 0; i < 6; i++) A.pad(190.0 + i * 1.45, py + 0.005, 149.4, 0.72, 2.4, 'rubikW');
  for (let i = 0; i < 4; i++) A.pad(178.4, py + 0.005, 151.0 + i * 1.45, 2.0, 0.68, 'rubikW');

  // Đường băng: 2 cụm vạch chạm bánh trắng 2 bên tim + vạch qua đường (zebra) đầu sảnh + số 09 / 27 sắc nét
  const ry = Y + 0.032;
  for (let i = 0; i < 6; i++) {
    for (const sz of [-1, 1]) A.pad(171.0 + i * 1.35, ry, 165.7 + sz * 2.8, 0.62, 3.2, 'rubikW');
  }
  // Nền tối che số cũ + vẽ số 09 (đầu tây x=120.5) & 27 (đầu đông x=194.5) sắc nét
  const drawNum = (cx, cz, d, text) => {
    A.pad(cx, Y + 0.026, cz, 5.2, 5.6, 'iron');
    const SEG = { 0: 'abcdef', 2: 'abdeg', 7: 'abc', 9: 'abcdfg' };
    const POS = {
      a: [0, 0, 1], b: [0.75, -0.85], c: [0.75, -2.55], d: [0, -3.4, 1],
      e: [-0.75, -2.55], f: [-0.75, -0.85], g: [0, -1.7, 1],
    };
    [...text].forEach((ch, n) => {
      for (const c of SEG[ch]) {
        const [lx, ly, hz] = POS[c];
        A.pad(cx + d * (1.7 + ly), Y + 0.035, cz + d * ((n ? 1.25 : -1.25) + lx), hz ? 0.34 : 1.75, hz ? 1.45 : 0.34, 'rubikW');
      }
    });
  };
  drawNum(119.2, 165.7, 1, '09');
  drawNum(196.2, 165.7, -1, '27');

  // Bó vỉa đá dọc mép nam sân đỗ & nền mòn tối
  for (let x = 104; x <= 210; x += 6) {
    A.pad(x, Y + 0.02, 158.6, 5.4, 0.45, (Math.round(x) % 2) ? 'stoneWarmD' : 'stoneWarm');
  }
  for (const [wx, wz, ww, wd] of [[130, 150, 7, 3.5], [160, 152, 8, 4], [182, 151, 6, 3.5]]) {
    A.pad(wx, Y + 0.012, wz, ww, wd, 'iron', 0.2, true);
  }
  for (let x = 110; x <= 176; x += 6) {
    if (x > 138 && x < 147) continue;
    A.pad(x, py + 0.008, 156.2, 0.45, 0.45, 'rubikB', 0.78);
  }
}

function freeExt(P, x, z, r = 0.5) {
  for (const b of P.boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
  for (const c of P.cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
  for (const q of P.placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
  return true;
}

function grassPatchesGuarded(A, P, R, reg, n, H, rMin, rMax, ok, cols = ['grass', 'meadow', 'grassD']) {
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

/** Nâng cấp mật độ khu K (vòng 2). */
export function enhanceK(ctx, A, P, R, Y, H) {
  const extraTufts = [], flowersOut = [];
  const isHard = (x, z, r = 0) => {
    if (x > 100 - r && x < 215 + r && z > 158 - r && z < 173.5 + r) return true;
    if (x > 99 - r && x < 211 + r && z > 130.5 - r && z < 160 + r) return true;
    if (x > 144.5 - r && x < 153.5 + r && z > 116 && z < 138) return true;
    return false;
  };
  const flatSlope = (x, z) => Math.abs(H(x + 1.2, z) - H(x - 1.2, z)) < 0.9 && Math.abs(H(x, z + 1.2) - H(x, z - 1.2)) < 0.9;

  // 0) Áo mặt tiền tháp đồng hồ, xưởng, hangar, nhà ga
  coatAirportBuildings(A, Y);

  // 1) Vạch sơn sân đỗ + đường băng (vạch qua đường + số 09/27 rõ)
  paintApron(A, Y);

  // 2) Bồn hoa hai bên sảnh nhà ga + mép đường băng + cạnh xưởng nhỏ
  let nb = 0;
  for (const [bx, bz] of [
    [185.4, 146.8], [188.8, 146.8], [198.6, 146.8], [202.0, 146.8],
    [128.0, 174.5], [184.0, 174.5], [151.6, 143.4], [159.4, 143.4],
  ]) {
    if (freeExt(P, bx, bz, 1.25)) { flowerBedPlus(A, bx, H(bx, bz), bz, 1.15, nb++, flowersOut); P.reserve(bx, bz, 1.4); }
  }

  // 3) Thảm cỏ tươi & đồng cỏ/đất quanh sân bay
  const okGrass = (x, z, r) => !isHard(x, z, r * 0.75);
  grassPatchesGuarded(A, P, R, [84, 122, 232, 190], 42, H, 2.6, 5.2, okGrass, ['grass', 'meadow', 'grassD']);

  // 4) Cụm hoa dại + đá nhỏ dọc mép nam đường băng & đồi cỏ phía sau
  for (let x = 104, i = 0; x <= 210; x += 9.5, i++) {
    const z = 174.0 + (i % 2) * 1.4;
    if (!isHard(x, z, 0.4) && flatSlope(x, z)) {
      const y = H(x, z);
      wildFlowers(A, x, y, z, 1.1, i, flowersOut);
      for (let k = 0; k < 2; k++) extraTufts.push([x + (R() - 0.5) * 1.6, y, z + (R() - 0.5) * 1.2, 0.9 + R() * 0.5, R() * 6.28]);
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = 88 + R() * 140, z = i < 8 ? 126 + R() * 6 : 176 + R() * 10;
    if (!isHard(x, z, 1.0) && flatSlope(x, z)) {
      const y = H(x, z);
      wildFlowers(A, x, y, z, 1.0, i + 5, flowersOut);
      extraTufts.push([x, y, z, 1.0 + R() * 0.4, R() * 6.28]);
    }
  }

  // 5) Phụ kiện: nón giao thông, ghế nghỉ, thùng hàng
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
  if (freeExt(P, 151.0, 144.2, 0.9)) { cargoCluster(A, 151.0, Y, 144.2, -0.15); P.reserve(151.0, 144.2, 0.9); }

  // 6) Cây & bụi InstancedMesh quanh sân bay (tránh 2 đầu đường băng + chừa hành lang camera K-ground)
  const okTree = (x, z) => {
    if (isHard(x, z, 2.2)) return false;
    if ((x < 106 || x > 209) && z > 155 && z < 176) return false;
    if (x > 142 && x < 172 && z > 168 && z < 185) return false;   // chừa góc nhìn mặt đất tháp đồng hồ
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
    extraTufts.push([x + (R() - 0.5) * 0.9, y + 0.02, z + (R() - 0.5) * 0.9, 0.9 + R() * 0.5, R() * 6.28]);
    return [x, y, z, s, R() * 6.28, ty];
  };

  // Tỷ lệ tán theo concept K: ~75% xanh (0, 1), ~25% xanh ô-liu nắng (2), 0% đỏ/cam
  const TREE_TYPES = [0, 0, 0, 0, 0, 1, 1, 1, 2, 2];
  const bands = [
    [82, 118, 144, 134, 22],
    [155, 118, 232, 136, 26],
    [82, 175, 230, 192, 30],
    [82, 134, 99, 156, 10],
    [213, 134, 232, 156, 10],
  ];
  for (const [rx0, rz0, rx1, rz1, target] of bands) {
    let cnt = 0;
    for (let t = 0; t < 400 && cnt < target; t++) {
      const cx = rx0 + R() * (rx1 - rx0), cz = rz0 + R() * (rz1 - rz0);
      if (!okTree(cx, cz) || !freeTree(cx, cz, 1.5)) continue;
      treeList.push(addTree(cx, cz, 1.45, TREE_TYPES[Math.floor(R() * TREE_TYPES.length)], 0.92 + R() * 0.42));
      cnt++;
      if (cnt < target && R() < 0.5) {
        const a = R() * 6.28, d = 2.4 + R() * 0.9;
        const bx = cx + Math.cos(a) * d, bz = cz + Math.sin(a) * d;
        if (bx >= rx0 && bx <= rx1 && bz >= rz0 && bz <= rz1 && okTree(bx, bz) && freeTree(bx, bz, 1.35)) {
          treeList.push(addTree(bx, bz, 1.35, TREE_TYPES[Math.floor(R() * TREE_TYPES.length)], 0.78 + R() * 0.4));
          cnt++;
        }
      }
    }
  }

  let nbush = 0;
  for (let t = 0; t < 700 && nbush < 50; t++) {
    const x = 84 + R() * 148, z = 120 + R() * 72;
    if (!okBush(x, z) || !freeTree(x, z, 0.85)) continue;
    placedTrees.push([x, z, 0.85]);
    treeList.push([x, H(x, z) - 0.03, z, 0.8 + R() * 0.65, R() * 6.28, 3]);
    nbush++;
  }

  const extra = [...treeLayerPlus(treeList, 'K', ctx), airportSignsMesh(Y)];
  const fl = flowerInstMesh(flowersOut, 'K');
  if (fl) extra.push(fl);
  return { tufts: extraTufts, extra };
}
