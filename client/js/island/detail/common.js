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
export function addInstanced(g, geo, list, itemR, { shadow = true } = {}) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, matV(), list.length), o = new THREE.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.scale.setScalar(q[3] || 1); o.rotation.set(0, q[4] || 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = true; im.userData.itemR = itemR; im.computeBoundingSphere(); g.add(im); return im;
}

// ---------- hình mẫu (đặt tại gốc, y=0 là mặt đất) ----------
/** thông phủ tuyết: thân + 3 tầng nón xanh, mỗi tầng có chóp trắng; cao ≈ 5 m, rộng 2,6 m */
export function snowPineGeo() {
  const b = new Batch(); b.cyl(0, 0, 0, 0.22, 1.0, COL.woodD, 6);
  [[1.3, 1.0, 1.9], [1.0, 2.2, 1.7], [0.7, 3.4, 1.5]].forEach(([rr, y0, h]) => { b.cone(0, y0, 0, rr, h, COL.green, 7); b.cone(0, y0 + h * 0.42, 0, rr * 0.62, h * 0.58, COL.snow, 7); });
  return b.build();
}
/** cây lá rộng nhỏ (làng, phố): thân + tán cầu */
export function roundTreeGeo(leaf = COL.green) { const b = new Batch(); b.cyl(0, 0, 0, 0.16, 1.4, COL.woodD, 6); b.add(new THREE.IcosahedronGeometry(1.0, 0), leaf, 0, 2.0, 0, 0.4); return b.build(); }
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
