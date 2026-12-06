// detail/common.js — bộ dựng dùng chung cho LỚP CHI TIẾT đợt 2 (hợp đồng: detail-layer.js).
// Mỗi khu: detailGroup(name) → Group tên '<khu>-detail', userData.detail = true; vật tĩnh gộp 1 mesh (Batch + matV),
// vật lặp dùng InstancedMesh (userData.itemR cho perf.js). Số đo theo φ, màu từ PAL, seed cố định.
import * as THREE from 'three';
import { Batch } from '../academy/geo.js';
import { PAL, matV, mat } from '../sample/palette.js';
import { PHI } from '../layout.js';

export { PHI, Batch, THREE };
export const COL = {
  snow: PAL.rubikW.hex, snow2: '#e3ecf2', green: PAL.leaf.hex, greenD: PAL.leafD.hex, orange: PAL.rubikO.hex, red: PAL.rubikR.hex,
  yellow: PAL.rubikY.hex, wood: PAL.wood.hex, woodD: PAL.woodD.hex, blue: PAL.rubikB.hex, roof: PAL.roof.hex, roofD: PAL.roofD.hex,
  iron: PAL.iron.hex, ironL: PAL.ironL.hex, pink: PAL.flowerPink.hex, stone: PAL.stoneWarmL.hex, stoneD: PAL.stoneWarmD.hex, cream: PAL.stoneCream.hex,
  glass: PAL.glass.hex, skin: '#f0c9a0', bamboo: '#d9b44a', grass: PAL.grass.hex, grassD: PAL.grassD.hex, glow: PAL.lampGlow.hex, redF: PAL.flowerRed.hex,
};
// dãy khoảng cách φ (m): 2,6 · 4,2 · 6,8 · 11 · 17,8 · 28,8
export const S = [2.6, 4.2, 6.8, 11, 17.8, 28.8];

// rng có seed (mulberry32) — không dùng Math.random
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function detailGroup(name) { const g = new THREE.Group(); g.name = name + '-detail'; g.userData.detail = true; return g; }

/** gộp Batch thành 1 mesh tĩnh tô màu đỉnh; bỏ qua nếu trống */
export function addStatic(g, b, { shadow = true } = {}) {
  if (!b.list.length) return null;
  const m = new THREE.Mesh(b.build(), matV()); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m;
}
export function addGlow(g, b) {
  if (!b.list.length) return null;
  const m = new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(m); return m;
}
/** InstancedMesh từ 1 hình Batch + danh sách [x,y,z,scale,rotY] (toạ độ cục bộ của group) */
export function addInstanced(g, geo, list, itemR, { shadow = true, name = '' } = {}) {   // name chứa grass/flower → collide.js bỏ qua (cỏ, hoa không chặn đường)
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, matV(), list.length), o = new THREE.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.scale.setScalar(q[3] || 1); o.rotation.set(0, q[4] || 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = true; im.name = name || geo.userData.detailName || ''; im.userData.itemR = itemR; im.computeBoundingSphere(); g.add(im); return im;
}

// ---------- hình mẫu (đặt tại gốc, y=0 là mặt đất) ----------
/** thông phủ tuyết: thân + 3 tầng nón xanh, mỗi tầng có chóp trắng; cao ≈ 5 m, rộng 2,6 m */
export function snowPineGeo() {
  const b = new Batch(); b.cyl(0, 0, 0, 0.22, 1.0, COL.woodD, 6);
  [[1.3, 1.0, 1.9], [1.0, 2.2, 1.7], [0.7, 3.4, 1.5]].forEach(([rr, y0, h]) => { b.cone(0, y0, 0, rr, h, COL.green, 7); b.cone(0, y0 + h * 0.42, 0, rr * 0.62, h * 0.58, COL.snow, 7); });
  const g = b.build(); g.userData.detailName = 'detail-snow-foliage'; return g;
}
/** cây lá rộng nhỏ (làng, phố): thân + tán cầu */
export function roundTreeGeo(leaf = COL.green) { const b = new Batch(); b.cyl(0, 0, 0, 0.3, 2.0, COL.woodD, 8, 0.26); b.add(new THREE.IcosahedronGeometry(1.0, 0), leaf, 0, 2.7, 0, 0.4); const g = b.build(); g.userData.detailName = 'detail-foliage'; return g; }
/** khóm rêu / cỏ: 3 nón dẹt xanh */
export function tuftGeo(c1 = COL.green, c2 = COL.greenD) { const b = new Batch(); b.cone(0, 0, 0, 0.16, 0.34, c1, 4); b.cone(0.22, 0, 0.05, 0.12, 0.26, c2, 4); b.cone(-0.18, 0, -0.1, 0.13, 0.3, c1, 4); b.add(new THREE.SphereGeometry(0.3, 5, 3, 0, 6.29, 0, 1.4), c2, 0, 0, 0, 0, 0, 0, 1.3, 0.45, 1); return b.build(); }

// ---------- vật dựng trực tiếp vào Batch ----------
export function snowman(b, x, y, z, ry = 0, s = 1) {
  b.add(new THREE.SphereGeometry(0.4 * s, 8, 6), COL.snow, x, y + 0.34 * s, z); b.add(new THREE.SphereGeometry(0.29 * s, 8, 6), COL.snow, x, y + 0.88 * s, z);
  b.add(new THREE.SphereGeometry(0.21 * s, 8, 6), COL.snow, x, y + 1.27 * s, z);
  const c = Math.cos(ry), sn = Math.sin(ry);
  b.add(new THREE.ConeGeometry(0.045 * s, 0.22 * s, 5), COL.orange, x + sn * 0.24 * s, y + 1.27 * s, z + c * 0.24 * s, ry, Math.PI / 2);   // mũi cà rốt
  b.cyl(x, y + 1.42 * s, z, 0.2 * s, 0.05 * s, COL.iron, 8); b.cyl(x, y + 1.46 * s, z, 0.14 * s, 0.2 * s, COL.iron, 8);                    // mũ
  b.cyl(x, y + 1.08 * s, z, 0.3 * s, 0.1 * s, COL.red, 8);                                                                                 // khăn đỏ
  return b;
}
/** đèn lồng đỏ treo: dây + thân (tô đỏ, đèn sáng thêm bằng glow) */
export function lantern(b, glow, x, y, z, s = 1) {
  b.cyl(x, y + 0.2 * s, z, 0.012, 0.3 * s, COL.iron, 4);
  b.cyl(x, y - 0.4 * s, z, 0.2 * s, 0.5 * s, COL.red, 8, 0.16 * s); b.cyl(x, y - 0.44 * s, z, 0.1, 0.04, COL.yellow, 6);
  if (glow) glow.add(new THREE.SphereGeometry(0.15 * s, 6, 4), COL.yellow, x, y - 0.15 * s, z);
}
/** đoạn hàng rào từ (x0,z0) tới (x1,z1): cột mỗi ≤ 2,6 m + 2 thanh ngang; snow → phủ tuyết trên thanh */
export function fence(b, x0, z0, x1, z1, y, { h = 0.8, col = COL.wood, post = COL.woodD, snow = false, step = S[0] } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step)), ang = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; b.box(x - 0.06, x + 0.06, y, y + h + 0.1, z - 0.06, z + 0.06, post); if (snow) b.box(x - 0.09, x + 0.09, y + h + 0.1, y + h + 0.16, z - 0.09, z + 0.09, COL.snow); }
  for (const k of [0.38, 0.8]) { b.add(new THREE.BoxGeometry(0.05, 0.07, L), col, (x0 + x1) / 2, y + h * k, (z0 + z1) / 2, ang);
    if (snow && k > 0.5) b.add(new THREE.BoxGeometry(0.1, 0.04, L * 0.9), COL.snow, (x0 + x1) / 2, y + h * k + 0.055, (z0 + z1) / 2, ang); }
}
/** chậu hoa đá: chậu hình nón cụt + cụm lá + 2 hoa */
export function pot(b, x, y, z, flower = COL.redF, s = 1) {
  b.cyl(x, y, z, 0.26 * s, 0.34 * s, COL.stone, 8, 0.32 * s); b.add(new THREE.IcosahedronGeometry(0.26 * s, 0), COL.green, x, y + 0.5 * s, z, 0.3, 0, 0, 1, 0.8, 1);
  b.add(new THREE.SphereGeometry(0.08 * s, 5, 4), flower, x + 0.09 * s, y + 0.7 * s, z + 0.05 * s); b.add(new THREE.SphereGeometry(0.07 * s, 5, 4), COL.yellow, x - 0.1 * s, y + 0.64 * s, z - 0.06 * s);
}
/** băng ghế 1,6 × 0,5 m (quay ry quanh trục đứng) */
export function bench(b, x, y, z, ry = 0, top = COL.wood, leg = COL.iron) {
  const g = new Batch(); g.box(-0.8, 0.8, 0.42, 0.48, -0.22, 0.22, top); g.box(-0.8, 0.8, 0.55, 0.9, -0.26, -0.2, top);
  for (const sx of [-0.65, 0.65]) g.box(sx - 0.04, sx + 0.04, 0, 0.9, -0.24, 0.2, leg);
  b.list.push(...rotateTo(g.build(), x, y, z, ry)); return b;
}
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
export function rotateTo(geo, x, y, z, ry) { geo.applyMatrix4(_m.makeTranslation(x, y, z).multiply(_r.makeRotationY(ry))); return [geo]; }
/** học sinh nhỏ 1,6 m (thân + đầu + balô), nón lá tuỳ chọn */
export function kid(b, x, y, z, ry, shirt, { hat = false, s = 1 } = {}) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  b.cyl(x, y, z, 0.15 * s, 0.7 * s, COL.iron, 6); b.cyl(x, y + 0.66 * s, z, 0.2 * s, 0.62 * s, shirt, 7, 0.16 * s);
  b.add(new THREE.SphereGeometry(0.17 * s, 7, 5), COL.skin, x, y + 1.42 * s, z);
  b.box(x - 0.14 * s + sn * -0.19 * s, x + 0.14 * s + sn * -0.19 * s, y + 0.75 * s, y + 1.3 * s, z - 0.08 * s - c * 0.19 * s, z + 0.08 * s - c * 0.19 * s, COL.ironL);   // balô sau lưng (xấp xỉ)
  if (hat) b.cone(x, y + 1.5 * s, z, 0.42 * s, 0.22 * s, COL.bamboo, 10); else b.add(new THREE.SphereGeometry(0.18 * s, 7, 4, 0, 6.29, 0, 1.4), COL.iron, x, y + 1.45 * s, z);
}
/** tấm pin mặt trời nghiêng 31,7° (atan 1/φ) trên chân: w × d m */
export function solarPanel(b, x, y, z, w = 2.6, d = 1.6, ry = 0) {
  const tilt = Math.atan(1 / PHI) * 0.55;
  b.add(new THREE.BoxGeometry(w, 0.08, d), COL.blue, x, y + 0.45, z, ry, -tilt); b.add(new THREE.BoxGeometry(w * 0.96, 0.02, 0.05), COL.snow, x, y + 0.5, z, ry, -tilt);
  b.add(new THREE.BoxGeometry(w * 0.05, 0.02, d * 0.96), COL.snow, x, y + 0.5, z, ry, -tilt); b.cyl(x, y, z, 0.05, 0.42, COL.ironL, 4);
}
export { PAL, matV, mat };

// ================= VÒNG 2: hình mẫu dày hơn (đặt gốc, y=0 mặt đất) =================
export const bushGeo = (c1 = COL.green, c2 = COL.greenD) => { const b = new Batch(); b.cyl(0, 0, 0, 0.88, 0.7, c2, 9, 0.8); b.add(new THREE.IcosahedronGeometry(0.7, 0), c1, 0, 0.8, 0, 0.3, 0, 0, 1.2, 0.85, 1.1); b.add(new THREE.IcosahedronGeometry(0.45, 0), c2, 0.4, 0.6, 0.2, 1); b.add(new THREE.IcosahedronGeometry(0.4, 0), c2, -0.4, 0.55, -0.3, 2); const g = b.build(); g.userData.detailName = 'detail-bush'; return g; };
export const bambooGeo = () => { const b = new Batch(); b.cyl(0, 0, 0, 0.75, 0.7, '#8a6a3e', 8, 0.65); for (let i = 0; i < 7; i++) { const x = Math.cos(i * 2.2) * 0.55, z = Math.sin(i * 2.2) * 0.55, h = 5.5 + (i % 3) * 1.4;
  b.cyl(x, 0, z, 0.06, h, '#7fae4a', 5); for (let k = 1; k < 4; k++) b.add(new THREE.ConeGeometry(0.75, 1.5, 5), k % 2 ? COL.green : COL.greenD, x, h - k * 0.9, z, i, 0, 0, 1, 0.7, 1); b.add(new THREE.ConeGeometry(0.8, 2.0, 5), COL.green, x, h + 0.6, z, 0, Math.PI, 0); } const g = b.build(); g.userData.detailName = 'detail-foliage'; return g; };
export const bananaGeo = () => { const b = new Batch(); b.cyl(0, 0, 0, 0.2, 2.4, '#8a6a3e', 6, 0.14); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.add(new THREE.BoxGeometry(0.5, 0.05, 2.0), i % 2 ? COL.green : COL.grass, Math.sin(a) * 0.9, 2.55, Math.cos(a) * 0.9, a, -0.5, 0); } b.add(new THREE.SphereGeometry(0.2, 5, 4), COL.yellow, 0.1, 2.1, 0.1); const g = b.build(); g.userData.detailName = 'detail-foliage'; return g; };
export const arecaGeo = () => { const b = new Batch(); b.cyl(0, 0, 0, 0.2, 5.2, '#c8b890', 6, 0.12); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.add(new THREE.BoxGeometry(0.22, 0.04, 1.8), COL.green, Math.sin(a) * 0.8, 5.1, Math.cos(a) * 0.8, a, -0.45, 0); } const g = b.build(); g.userData.detailName = 'detail-foliage'; return g; };
export const hayGeo = () => { const b = new Batch(); b.cyl(0, 0, 0, 0.95, 0.5, '#c9a458', 8); b.add(new THREE.SphereGeometry(0.9, 8, 5, 0, 6.29, 0, 1.6), COL.bamboo, 0, 0, 0, 0, 0, 0, 1, 1.35, 1); b.cone(0, 1.15, 0, 0.12, 0.35, '#c9a458', 5); return b.build(); };
export const jarGeo = () => { const b = new Batch(); b.cyl(0, 0, 0, 0.42, 0.9, '#8a5a3a', 8, 0.5); b.cyl(0, 0.9, 0, 0.5, 0.1, '#6e4a30', 8, 0.3); b.cyl(0, 1.0, 0, 0.32, 0.12, '#6e4a30', 8, 0.25); return b.build(); };
export const moundGeo = () => { const b = new Batch(); b.add(new THREE.SphereGeometry(1, 8, 5, 0, 6.29, 0, 1.57), COL.snow, 0, 0, 0, 0, 0, 0, 1.5, 0.7, 1.2); b.add(new THREE.SphereGeometry(0.6, 7, 4, 0, 6.29, 0, 1.57), COL.snow2, 0.9, 0, 0.3, 0, 0, 0, 1, 0.6, 1); return b.build(); };
export const speckGeo = () => { const b = new Batch(); [[0, 0, COL.snow], [0.3, 0.1, COL.yellow], [-0.2, 0.25, COL.redF], [0.1, -0.3, COL.pink], [-0.35, -0.15, COL.blue]].forEach(([x, z, c]) => { b.cyl(x, 0, z, 0.012, 0.3, COL.greenD, 3); b.add(new THREE.SphereGeometry(0.07, 4, 3), c, x, 0.32, z); }); return b.build(); };
export const orangeTreeGeo = () => roundTreeGeo('#e08a2e');
export function crate(b, x, y, z, ry = 0, s = 1) { const g = new Batch(); g.box(-0.45 * s, 0.45 * s, 0, 0.8 * s, -0.4 * s, 0.4 * s, COL.wood); g.box(-0.47 * s, 0.47 * s, 0.35 * s, 0.45 * s, -0.42 * s, 0.42 * s, COL.woodD); g.box(-0.47 * s, 0.47 * s, 0.0, 0.1 * s, -0.42 * s, 0.42 * s, COL.woodD); b.list.push(...rotateTo(g.build(), x, y, z, ry)); }
export function barrel(b, x, y, z, s = 1) { b.cyl(x, y, z, 0.36 * s, 0.9 * s, COL.woodD, 8, 0.32 * s); b.cyl(x, y + 0.25 * s, z, 0.38 * s, 0.06 * s, COL.iron, 8); b.cyl(x, y + 0.65 * s, z, 0.38 * s, 0.06 * s, COL.iron, 8); }
/** biển chỉ dẫn: cột + bảng gỗ + mũi tên màu */
export function signpost(b, x, y, z, ry = 0, col = COL.red) { const g = new Batch(); g.cyl(0, 0, 0, 0.07, 2.0, COL.woodD, 5); g.box(-0.6, 0.6, 1.4, 1.85, -0.04, 0.04, COL.wood); g.box(-0.5, 0.2, 1.52, 1.72, 0.045, 0.06, col); g.add(new THREE.ConeGeometry(0.14, 0.3, 3), col, 0.35, 1.62, 0.06, 0, 0, -Math.PI / 2); b.list.push(...rotateTo(g.build(), x, y, z, ry)); }
/** dây cờ: n cờ tam giác màu treo võng từ A tới B */
export function bunting(b, ax, ay, az, bx, by, bz, n = 8, sag = 0.5) { const cols = [COL.red, COL.yellow, COL.blue, COL.green, COL.orange], L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = ay + (by - ay) * t - Math.sin(Math.PI * t) * sag; b.add(new THREE.ConeGeometry(0.17, 0.4, 3), cols[i % 5], ax + (bx - ax) * t, y - 0.2, az + (bz - az) * t, ang, Math.PI, 0); }
  for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; const y0 = ay + (by - ay) * t0 - Math.sin(Math.PI * t0) * sag, y1 = ay + (by - ay) * t1 - Math.sin(Math.PI * t1) * sag;
    b.add(new THREE.BoxGeometry(0.02, 0.02, L / 6 + 0.05), COL.iron, ax + (bx - ax) * (t0 + t1) / 2, (y0 + y1) / 2, az + (bz - az) * (t0 + t1) / 2, ang, -Math.atan2(y1 - y0, L / 6)); } }
export function flowerBed(b, x, y, z, w = 3, d = 1.4, cols = [COL.redF, COL.yellow, COL.pink]) { b.box(x - w / 2 - 0.12, x + w / 2 + 0.12, y, y + 0.3, z - d / 2 - 0.12, z + d / 2 + 0.12, COL.stone); b.box(x - w / 2, x + w / 2, y + 0.28, y + 0.36, z - d / 2, z + d / 2, '#6e4a30');
  for (let i = 0; i < 9; i++) { const fx = x + ((i % 3) / 2 - 0.5) * (w - 0.5) + ((i * 7) % 5 - 2) * 0.05, fz = z + (Math.floor(i / 3) / 2 - 0.5) * (d - 0.4); b.add(new THREE.IcosahedronGeometry(0.2, 0), COL.green, fx, y + 0.5, fz); b.add(new THREE.SphereGeometry(0.11, 5, 4), cols[i % cols.length], fx, y + 0.72, fz); } }
