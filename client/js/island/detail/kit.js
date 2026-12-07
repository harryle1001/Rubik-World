// detail/kit.js — Bộ dựng LỚP CHI TIẾT đợt 2 (nhóm N1: khu B, C, D, K). Mọi vật dựng bằng code từ box/trụ/nón low-poly, tô MÀU ĐỈNH theo PAL
// (sample/palette.js), gộp (mergeGeometries) thành ≤ 3 lưới tĩnh + 1 InstancedMesh cỏ → ≤ 6 lần vẽ mỗi khu.
// Hợp đồng: detail-layer.js — group tên '<khu>-detail', userData.detail = true (máy yếu tắt / máy điện thoại chỉ hiện gần).
// Tất cả số đo theo φ: khoảng cách 2,6 / 4,2 / 6,8 / 11 / 13 m; seed cố định (mulberry32), không Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { packGeoAttrs } from '../decor.js';
import { PAL, mat, matV } from '../sample/palette.js';
import { outlineMat } from '../style.js';
import { PHI } from '../layout.js';

export { PHI, PAL };
export const PXM = 10.26;   // ảnh kiểm kê trên-xuống (camera cao 95 m, FOV 50°, 1600×900): 10,26 px / m, tâm khu ở (611, 450)
/** Đổi toạ độ ảnh kiểm kê trên-xuống → toạ độ thế giới của khu có tâm (cx, cz). */
export const px2w = (cx, cz) => (X, Y) => [cx + (X - 611) / PXM, cz + (Y - 450) / PXM];

export function rng(seed) {   // mulberry32: cùng seed → cùng bố cục mỗi lần vào game
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- hình gốc dùng chung (sao chép + biến đổi khi gộp) ----------
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8), cyl12: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone7: new THREE.ConeGeometry(1, 1, 7), cone4: new THREE.ConeGeometry(1, 1, 4), sph: new THREE.SphereGeometry(1, 7, 5),
};
for (const k in G) G[k].translate(0, 0.5, 0);   // gốc ở ĐÁY → đặt y = độ cao mặt đứng

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _c = new THREE.Color();

/** Bộ gom hình: mọi vật add vào acc → build() ra Group gồm lưới tĩnh (tô màu đỉnh) + viền + lưới phát sáng. */
export class Acc {
  constructor() { this.s = []; this.g = []; this.p = []; this.tris = 0; this.solids = []; this.n = {}; }
  /** hộp chặn đường (ctx.boxes) bao ngoài hình chữ nhật w × d quay ry quanh (x, z), cao tới `top` (độ cao tuyệt đối). collide.js chỉ vẽ CẠNH tam giác nên mặt phẳng cao > 1,7 m có lỗ hổng → vật cao/dày đăng ký thêm hộp này. */
  solid(x, z, w, d, ry, top) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2; this.solids.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, top }); }
  _add(list, geo, col, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    const g = geo.clone(); _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); g.applyMatrix4(_m);
    const n = g.attributes.position.count, a = new Uint8Array(n * 3);
    if (PAL[col]) _c.copy(PAL[col].color); else if (col && col.isColor) _c.copy(col); else _c.set(col);
    const r = Math.max(0, Math.min(255, Math.round(_c.r * 255))), gr = Math.max(0, Math.min(255, Math.round(_c.g * 255))), b = Math.max(0, Math.min(255, Math.round(_c.b * 255)));
    for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gr; a[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3, true)); packGeoAttrs(g); list.push(g); this.tris += (g.index ? g.index.count : n) / 3;
  }
  // y = độ cao ĐÁY vật; w/h/d = kích thước (m); ry/rx/rz xoay; glow = true → lưới phát sáng (đèn)
  box(x, y, z, w, h, d, col, ry = 0, glow = false, rx = 0, rz = 0) { this._add(glow ? this.g : this.s, G.box, col, x, y, z, w, h, d, ry, rx, rz); }
  cyl(x, y, z, r, h, col, seg = 8, glow = false, rz = 0, ry = 0) { this._add(glow ? this.g : this.s, seg <= 6 ? G.cyl6 : seg <= 8 ? G.cyl8 : G.cyl12, col, x, y, z, r, h, r, ry, 0, rz); }
  cone(x, y, z, r, h, col, seg = 7, ry = 0, rz = 0, sz = 1) { this._add(this.s, seg <= 4 ? G.cone4 : G.cone7, col, x, y, z, r, h, r * sz, ry, 0, rz); }
  sph(x, y, z, r, col, glow = false, sy = 1) { this._add(glow ? this.g : this.s, G.sph, col, x, y - r * sy, z, r, r * 2 * sy, r, 0); }
  merge(list) { if (!list.length) return null; for (const q of list) packGeoAttrs(q); const g = mergeGeometries(list, false); list.forEach(q => q.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
  /** Dựng Group '<khu>-detail': y = 0 là mặt đất; position (0,0,0), toạ độ đỉnh ở hệ thế giới. */
  build(name) {
    const root = new THREE.Group(); root.name = name; root.userData.detail = true;
    const sg = this.merge(this.s);
    if (sg) {
      const m = new THREE.Mesh(sg, matV()); m.name = name + '-static'; m.castShadow = m.receiveShadow = true; m.userData.noSplit = true; root.add(m);   // noSplit: perf.js không chia ô (giữ ≤ 6 lần vẽ/khu)
      const o = new THREE.Mesh(sg, outlineMat); o.name = name + '-outline'; o.userData.outline = true; o.userData.noSplit = true; o.castShadow = false; o.frustumCulled = false; o.raycast = () => {}; root.add(o);
    }
    const gg = this.merge(this.g);
    if (gg) { const m = new THREE.Mesh(gg, mat('lampGlow')); m.name = name + '-glow'; m.castShadow = false; m.userData.noSplit = true; root.add(m); }
    const pg = this.merge(this.p);   // tấm phẳng mặt đất (cỏ, gạch, luống hoa, vạch sơn): 1 lưới, polygonOffset chống nhấp nháy; tên có 'grass' → collide.js bỏ qua
    if (pg) { const m = new THREE.Mesh(pg, groundMat()); m.name = name + '-grass-pads'; m.castShadow = false; m.receiveShadow = true; m.userData.noSplit = true; m.renderOrder = 1; m.raycast = () => {}; root.add(m); }
    root.userData.tris = this.tris; root.userData.counts = this.n; return root;
  }
}

let _gm = null; function groundMat() { if (!_gm) { _gm = matV().clone(); _gm.polygonOffset = true; _gm.polygonOffsetFactor = -3; _gm.polygonOffsetUnits = -3; } return _gm; }
/** tấm phẳng dày 6 cm (hộp hoặc đĩa tròn w × d) trên mặt đất, tô màu PAL; y = độ cao đáy (nâng dần để chồng lớp) */
Acc.prototype.pad = function (x, y, z, w, d, col, ry = 0, round = false) { this._add(this.p, round ? G.cyl8 : G.box, col, x, y, z, round ? w / 2 : w, 0.06, round ? d / 2 : d, ry); };

// ---------- chỗ đặt: tránh nhà, cây, đồ có sẵn và vật đã đặt ----------
/** free(x, z, r) → true nếu vòng r quanh (x, z) không chạm hộp nhà (ctx.boxes), cây/đá (ctx.colliders), vùng cấm của khu, vật đã đặt. */
export function makePlacer(ctx, rect, keepOut = []) {
  const [x0, z0, x1, z1] = rect, boxes = (ctx.boxes || []).filter(b => b.x1 > x0 - 8 && b.x0 < x1 + 8 && b.z1 > z0 - 8 && b.z0 < z1 + 8);
  const cols = (ctx.colliders || []).filter(c => c.x > x0 - 8 && c.x < x1 + 8 && c.z > z0 - 8 && c.z < z1 + 8);
  const placed = [];
  const inRect = (x, z, k, r) => x > k[0] - r && x < k[2] + r && z > k[1] - r && z < k[3] + r;
  const inEll = (x, z, e, r) => { const dx = (x - e.x) / (e.rx + r), dz = (z - e.z) / (e.rz + r); return dx * dx + dz * dz < 1; };
  const P = {
    boxes, cols, placed, rect,
    free(x, z, r = 0.5) {
      if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1) return false;
      for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
      for (const c of cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
      for (const k of keepOut) if (k.rx !== undefined ? inEll(x, z, k, r) : inRect(x, z, k, r)) return false;
      for (const q of placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
      return true;
    },
    /** như take nhưng bỏ qua vùng cấm (keepOut): cho bồn hoa/ô dù nhỏ ở vỉa hè, sân */
    take2(x, z, r = 0.5) { if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1) return false; for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false; for (const c of cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false; for (const q of placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false; placed.push([x, z, r]); return true; },
    /** đặt nếu trống: trả true và ghi vào danh sách đã đặt */
    take(x, z, r = 0.5, rr = r) { if (!P.free(x, z, r)) return false; placed.push([x, z, rr]); return true; },
    reserve(x, z, r) { placed.push([x, z, r]); },
  };
  return P;
}

// ---------- vật dựng sẵn (mọi cỡ theo chi-tiet.json, người cao 1,6 m) ----------
const RUBIK = ['rubikR', 'rubikY', 'rubikB', 'rubikG'];
export const rubikCol = i => RUBIK[((i % 4) + 4) % 4];

/** Cột đèn gang: chân 0,16, thân 3,2 m, chụp đèn vàng phát sáng. */
export function lamp(A, x, y, z) { A.n.lamp = (A.n.lamp || 0) + 1;
  A.cyl(x, y, z, 0.17, 0.3, 'iron', 8); A.cyl(x, y + 0.3, z, 0.07, 2.7, 'iron', 6);
  A.box(x, y + 2.95, z, 0.3, 0.1, 0.3, 'ironL'); A.box(x, y + 3.05, z, 0.26, 0.34, 0.26, 'lampGlow', 0, true); A.cone(x, y + 3.38, z, 0.27, 0.22, 'iron', 4, Math.PI / 4);
  A.solid(x, z, 0.36, 0.36, 0, y + 3.4);
}
/** Dây đèn tròn căng giữa 2 điểm (độ cao hy), võng 0,45 m, bóng phát sáng cách φ² ≈ 2,6 bước. */
export function stringLights(A, ax, az, bx, bz, hy, n = 9) { A.n.stringLights = (A.n.stringLights || 0) + 1;
  const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = hy - 0.45 * 4 * t * (1 - t);
    A.box(x, y - 0.07, z, 0.14, 0.14, 0.14, 'lampGlow', ry, true);
    if (i < n - 1) { const t2 = (i + 1) / (n - 1), y2 = hy - 0.45 * 4 * t2 * (1 - t2), dy = y2 - y, l = Math.hypot(L / (n - 1), dy); A.box((x + ax + (bx - ax) * t2) / 2, (y + y2) / 2 + 0.01, (z + az + (bz - az) * t2) / 2, 0.025, 0.025, l, 'iron', ry, false, -Math.atan2(dy, L / (n - 1))); }
  }
}
/** Ban công lan can con tiện: sàn 2,6 × 0,8, lan can cao 1 m (trên tầng 2, đáy ở độ cao y). ry quay ra phía thoáng. */
export function balcony(A, x, y, z, ry, w = 2.6, d = 0.8) { A.n.balcony = (A.n.balcony || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];   // u dọc mặt tiền, v ra phía ngoài
  const slab = (u, v, uw, vd, h, yy, col) => { const [px, pz] = at(u, v); A.box(px, yy, pz, uw, h, vd, col, ry); };
  slab(0, 0, w, d, 0.14, y, 'stoneCreamL'); slab(0, d / 2 - 0.03, w, 0.07, 0.07, y + 1.0, 'stoneCreamL'); slab(0, -d / 2 + 0.03, w, 0.07, 0.07, y + 1.0, 'stoneCreamL');
  slab(-w / 2 + 0.03, 0, 0.07, d, 0.07, y + 1.0, 'stoneCreamL'); slab(w / 2 - 0.03, 0, 0.07, d, 0.07, y + 1.0, 'stoneCreamL');
  const n = Math.round(w / 0.26);
  for (let i = 0; i <= n; i++) { const u = -w / 2 + 0.05 + (w - 0.1) * i / n, [px, pz] = at(u, d / 2 - 0.03); A.cyl(px, y + 0.14, pz, 0.03, 0.86, 'stoneCreamL', 6); }
}
/** Thông tầng thấp: thân nâu + 3 tầng nón lá, cao 2,6 m tỉ lệ s. */
export function pine(A, x, y, z, s = 1, k = 0) { A.n.pine = (A.n.pine || 0) + 1;
  A.cyl(x, y, z, 0.12 * s, 0.5 * s, 'woodD', 6);
  A.cone(x, y + 0.35 * s, z, 0.62 * s, 0.95 * s, k % 2 ? 'leafD' : 'leaf'); A.cone(x, y + 1.0 * s, z, 0.5 * s, 0.9 * s, 'leaf'); A.cone(x, y + 1.62 * s, z, 0.34 * s, 0.98 * s, k % 3 ? 'leaf' : 'leafD');
  A.solid(x, z, 0.5 * s, 0.5 * s, 0, y + 2.6 * s);
}
/** Băng ghế gỗ 1,6 × 0,8 × 0,5 (ry = hướng nhìn). */
export function bench(A, x, y, z, ry = 0, w = 1.6) { A.n.bench = (A.n.bench || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  let [px, pz] = at(0, 0); A.box(px, y + 0.4, pz, w, 0.07, 0.46, 'wood', ry);
  [px, pz] = at(0, -0.22); A.box(px, y + 0.62, pz, w, 0.34, 0.06, 'wood', ry);
  for (const u of [-w / 2 + 0.12, w / 2 - 0.12]) { [px, pz] = at(u, -0.04); A.box(px, y, pz, 0.08, 0.4, 0.42, 'woodD', ry); }
  A.solid(x, z, w, 0.5, ry, y + 0.95);
}
/** Chậu hoa đá 0,6 × 0,5 × 0,6: chậu kem, đất, lá và hoa (đỏ / trắng / vàng). */
export function pot(A, x, y, z, k = 0) { A.n.pot = (A.n.pot || 0) + 1;
  A.cyl(x, y, z, 0.3, 0.38, 'stoneCreamL', 8); A.cyl(x, y + 0.36, z, 0.25, 0.06, 'soil', 8);
  A.sph(x, y + 0.62, z, 0.27, 'leaf', false, 0.85);
  const fc = ['flowerRed', 'flowerWhite', 'flowerYellow'][k % 3]; A.sph(x + 0.08, y + 0.72, z + 0.05, 0.1, fc); A.sph(x - 0.1, y + 0.66, z - 0.08, 0.09, fc); A.sph(x + 0.0, y + 0.76, z - 0.1, 0.08, fc);
  A.solid(x, z, 0.6, 0.6, 0, y + 0.55);
}
/** Học sinh nhỏ (cao 1,6 m, rộng 0,5): chân, thân áo màu Rubik, đầu, balô. */
export function student(A, x, y, z, ry, k = 0) { A.n.student = (A.n.student || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), col = ['rubikR', 'rubikB', 'rubikY'][k % 3];
  A.cyl(x - 0.09 * c, y, z + 0.09 * s, 0.07, 0.7, 'iron', 6); A.cyl(x + 0.09 * c, y, z - 0.09 * s, 0.07, 0.7, 'iron', 6);
  A.cyl(x, y + 0.7, z, 0.2, 0.55, col, 8);
  A.sph(x, y + 1.62, z, 0.16, 'sand'); A.cone(x, y + 1.5, z, 0.17, 0.12, 'woodD', 7);   // tóc / mũ
  A.box(x - 0.22 * s, y + 0.82, z - 0.22 * c, 0.3, 0.4, 0.14, ['rubikY', 'rubikG', 'rubikR'][k % 3], ry);   // balô sau lưng
  A.solid(x, z, 0.5, 0.5, 0, y + 1.8);
}
/** Quầy hàng mái bạt 2,6 × 2,4 × 1,6: 4 cột gỗ, mái nghiêng sọc 2 màu Rubik, bàn bán hàng, hàng hoá. */
export function stall(A, x, y, z, ry, k = 0) { A.n.stall = (A.n.stall || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  for (const [u, v] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) { const [px, pz] = at(u, v); A.cyl(px, y, pz, 0.05, v < 0 ? 2.4 : 2.1, 'woodD', 6); }
  for (let i = 0; i < 6; i++) { const u = -1.08 + i * 0.432, [px, pz] = at(u, 0); A.box(px, y + 2.1 + 0.18, pz, 0.43, 0.07, 1.72, i % 2 ? 'flowerWhite' : rubikCol(k), ry, false, 0.22); }
  let [px, pz] = at(0, 0.45); A.box(px, y, pz, 2.2, 0.85, 0.8, 'wood', ry);
  [px, pz] = at(0, 0.45); A.box(px, y + 0.85, pz, 2.3, 0.06, 0.9, 'woodD', ry);
  for (let i = 0; i < 4; i++) { [px, pz] = at(-0.78 + i * 0.52, 0.45); A.box(px, y + 0.91, pz, 0.34, 0.26, 0.3, rubikCol(k + i + 1), ry); }
  A.solid(x, z, 2.6, 1.7, ry, y + 2.4);
}
/** Biển hiệu treo 1 × 0,6 × 0,1: tay sắt chìa ra từ tường, biển màu Rubik với vạch trắng. u = hướng chìa (ry). */
export function hangSign(A, x, y, z, ry, k = 0) { A.n.hangSign = (A.n.hangSign || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  let [px, pz] = at(0, 0.5); A.box(px, y + 0.75, pz, 0.06, 0.06, 1.0, 'iron', ry);
  for (const u of [-0.4, 0.4]) { [px, pz] = at(u, 0.7); A.box(px, y + 0.15, pz, 0.025, 0.62, 0.025, 'iron', ry); }
  [px, pz] = at(0, 0.7); A.box(px, y, pz, 1.0, 0.6, 0.1, k % 2 ? 'rubikB' : 'rubikY', ry);
  [px, pz] = at(0, 0.76); A.box(px, y + 0.22, pz, 0.7, 0.1, 0.03, 'flowerWhite', ry); A.box(px, y + 0.4, pz, 0.45, 0.08, 0.03, 'flowerWhite', ry);
}
/** Kệ sách ngoài trời 1,6 × 1,6 × 0,4: khung gỗ, 3 tầng sách màu Rubik. */
export function bookshelf(A, x, y, z, ry) { A.n.bookshelf = (A.n.bookshelf || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  let [px, pz] = at(0, 0); A.box(px, y, pz, 1.6, 0.06, 0.4, 'woodD', ry);
  for (const u of [-0.77, 0.77]) { [px, pz] = at(u, 0); A.box(px, y, pz, 0.06, 1.6, 0.4, 'woodD', ry); }
  [px, pz] = at(0, -0.18); A.box(px, y, pz, 1.6, 1.6, 0.04, 'wood', ry);
  for (let r = 0; r < 4; r++) { [px, pz] = at(0, 0); A.box(px, y + 0.06 + r * 0.5, pz, 1.5, 0.05, 0.38, 'woodD', ry); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { [px, pz] = at(-0.62 + i * 0.25, 0.02); A.box(px, y + 0.11 + r * 0.5, pz, 0.16, 0.36 - (i % 3) * 0.03, 0.26, rubikCol(r * 2 + i), ry); }
  A.solid(x, z, 1.6, 0.4, ry, y + 1.6);
}
/** Bồn cây tròn có ghế 2,6 × 0,6 × 2,6: vành đá kem, đất, cây nhỏ, 4 mảng ghế quanh vành. */
export function planter(A, x, y, z, k = 0) { A.n.planter = (A.n.planter || 0) + 1;
  A.cyl(x, y, z, 1.3, 0.6, 'stoneCream', 12); A.cyl(x, y + 0.56, z, 1.12, 0.06, 'soil', 12);
  A.cyl(x, y + 0.6, z, 0.1, 1.5, 'woodD', 6); A.sph(x, y + 2.6, z, 0.95, 'leaf', false, 0.8); A.sph(x + 0.5, y + 2.2, z + 0.3, 0.55, 'leafD'); A.sph(x - 0.45, y + 2.0, z - 0.3, 0.45, 'leaf');
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4 + k, px = x + Math.cos(a) * 1.55, pz = z + Math.sin(a) * 1.55; A.box(px, y, pz, 0.9, 0.44, 0.4, 'wood', -a + Math.PI / 2); }
  A.solid(x, z, 2.6, 2.6, 0, y + 3.2);
}
/** Cờ đuôi nheo 0,6 × 3 × 0,1: cột sắt + cờ tam giác màu Rubik. */
export function pennant(A, x, y, z, k = 0, ry = 0) { A.n.pennant = (A.n.pennant || 0) + 1;
  A.cyl(x, y, z, 0.045, 3, 'iron', 6); A.cone(x + 0.3 * Math.cos(ry), y + 2.55, z - 0.3 * Math.sin(ry), 0.2, 0.62, rubikCol(k), 4, ry, -Math.PI / 2, 0.15);
  A.solid(x, z, 0.16, 0.16, 0, y + 3);
}
/** Cọc lốp xe: 2 lốp chồng (đen + vành trắng) — 0,6 × 0,3 × 0,6 mỗi lốp. */
export function tires(A, x, y, z, n = 2) { A.n.tires = (A.n.tires || 0) + 1; for (let i = 0; i < n; i++) { A.cyl(x, y + i * 0.3, z, 0.3, 0.3, 'iron', 8); A.cyl(x, y + 0.1 + i * 0.3, z, 0.305, 0.07, 'flowerWhite', 8); } A.solid(x, z, 0.62, 0.62, 0, y + 0.3 * n); }
/** Khán đài màu Rubik 16 × 3 × 4: 4 bậc, mỗi bậc một màu Rubik, lưng dựa + mái che mỏng. ry: hướng nhìn ra sân. */
export function bleacher(A, x, y, z, ry, w = 16) { A.n.bleacher = (A.n.bleacher || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  for (let r = 0; r < 4; r++) { const [px, pz] = at(0, -r * 1.0 + 1.5); A.box(px, y, pz, w, 0.55 + r * 0.7, 1.0, rubikCol(r), ry); }
  let [px, pz] = at(0, -2.3); A.box(px, y, pz, w, 3.0, 0.5, 'stoneWarm', ry);   // lưng dựa dày 0,5 m (liền hàng ghế cuối)
  for (const u of [-w / 2 + 0.1, 0, w / 2 - 0.1]) { [px, pz] = at(u, -2.62); A.cyl(px, y, pz, 0.07, 3.4, 'iron', 6); }
  [px, pz] = at(0, -0.5); A.solid(px, pz, w, 4.6, ry, y + 3.0);
}
/** Bảng điểm 4 × 2,6 × 0,3: 2 cột sắt, nền xanh Rubik, vạch số trắng. */
export function scoreboard(A, x, y, z, ry) { A.n.scoreboard = (A.n.scoreboard || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  for (const u of [-1.7, 1.7]) { const [px, pz] = at(u, -0.05); A.cyl(px, y, pz, 0.09, 3.2, 'iron', 6); }
  let [px, pz] = at(0, 0); A.box(px, y + 1.0, pz, 4, 2.6, 0.3, 'rubikB', ry);
  [px, pz] = at(0, 0.17); A.box(px, y + 2.45, pz, 3.6, 0.28, 0.04, 'flowerWhite', ry);
  for (const u of [-1.0, 1.0]) { [px, pz] = at(u, 0.17); A.box(px, y + 1.15, pz, 1.1, 1.0, 0.04, 'flowerWhite', ry); [px, pz] = at(u, 0.2); A.box(px, y + 1.4, pz, 0.7, 0.5, 0.03, 'rubikY', ry); }
  A.solid(x, z, 4.0, 0.5, ry, y + 3.6);
}
/** Băng ghế cầu thủ 4 × 1,2 × 1: ghế dài + mái cong thấp, lưng chắn trong suốt thay bằng tấm xanh. */
export function dugout(A, x, y, z, ry) { A.n.dugout = (A.n.dugout || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  let [px, pz] = at(0, 0); A.box(px, y + 0.42, pz, 3.8, 0.08, 0.5, 'rubikB', ry);
  [px, pz] = at(0, -0.4); A.box(px, y + 0.5, pz, 3.8, 0.7, 0.06, 'rubikB', ry);
  for (const u of [-1.8, 1.8]) { [px, pz] = at(u, 0); A.box(px, y, pz, 0.08, 0.42, 0.46, 'iron', ry); [px, pz] = at(u, -0.4); A.cyl(px, y, pz, 0.05, 2.2, 'iron', 6); }
  [px, pz] = at(0, -0.15); A.box(px, y + 2.2, pz, 4.0, 0.08, 1.0, 'flowerWhite', ry, false, 0.12);
  A.solid(x, z, 4.0, 1.2, ry, y + 2.3);
}
/** Ống gió sọc 0,6 × 4 × 2,6: cột sắt cao 4 m, 5 đoạn nón cam / trắng bay theo hướng gió (ry). */
export function windsock(A, x, y, z, ry = 0) { A.n.windsock = (A.n.windsock || 0) + 1;
  A.cyl(x, y, z, 0.1, 4, 'ironL', 6); A.cyl(x, y + 3.9, z, 0.25, 0.12, 'iron', 6);
  const dx = Math.cos(ry), dz = -Math.sin(ry);
  for (let i = 0; i < 5; i++) { const r = 0.34 - i * 0.045, d = 0.2 + i * 0.5; A.cyl(x + dx * d, y + 4.05 - i * 0.05, z + dz * d, r, 0.5, i % 2 ? 'flowerWhite' : 'rubikO', 8, false, Math.PI / 2, ry); }
  A.solid(x, z, 0.3, 0.3, 0, y + 4);
}
/** Xe kéo hành lý 2,6 × 1 × 1,2: đầu kéo vàng + 1 toa chở hành lý, bánh đen. */
export function tug(A, x, y, z, ry, k = 0) { A.n.tug = (A.n.tug || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  let [px, pz] = at(-0.8, 0); A.box(px, y + 0.2, pz, 0.95, 0.5, 1.1, 'rubikY', ry); [px, pz] = at(-0.95, 0); A.box(px, y + 0.7, pz, 0.6, 0.5, 1.0, 'rubikY', ry); [px, pz] = at(-1.1, 0); A.box(px, y + 0.75, pz, 0.45, 0.35, 0.9, 'glass', ry);
  [px, pz] = at(0.55, 0); A.box(px, y + 0.25, pz, 1.7, 0.2, 1.1, 'iron', ry);
  for (const u of [-0.95, -0.4, 0.2, 1.0]) for (const v of [-0.55, 0.55]) { [px, pz] = at(u, v); A.cyl(px, y, pz, 0.2, 0.18, 'iron', 8, false, Math.PI / 2, ry); }
  for (let i = 0; i < 3; i++) { [px, pz] = at(0.2 + i * 0.5, 0); A.box(px, y + 0.45, pz, 0.44, 0.36 + (i % 2) * 0.1, 0.8, rubikCol(k + i), ry); }
  A.solid(x, z, 3.0, 1.3, ry, y + 1.3);
}
/** Diều Rubik 1,6 × 1,6 × 0,1 buộc trên cột mái (kim cương chia 4 ô màu Rubik, đuôi 3 nơ). */
export function kite(A, x, y, z, ry, k = 0) { A.n.kite = (A.n.kite || 0) + 1;
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, h) => [x + u * c, z - u * s, h];
  A.cyl(x, y, z, 0.05, 1.5, 'iron', 6);
  for (const [du, dh, col] of [[-0.4, 0.4, rubikCol(k)], [0.4, 0.4, rubikCol(k + 1)], [-0.4, -0.4, rubikCol(k + 2)], [0.4, -0.4, rubikCol(k + 3)]]) {
    const [px, pz] = at(du * 0.78, 0); A.box(px, y + 2.35 + dh * 0.78, pz, 0.78, 0.78, 0.06, col, ry, false);
  }
  for (let i = 0; i < 3; i++) { const [px, pz] = at(0, 0); A.box(px, y + 1.5 - i * 0.28, pz, 0.28, 0.12, 0.05, rubikCol(k + i), ry); }
}

// ---------- cỏ / rêu chân tường: 1 InstancedMesh (không bóng, không va chạm: tên có 'grass') ----------
export function tuftMesh(list, name) {
  if (!list.length) return null;
  const parts = []; const blade = (rx, rz, ry) => { const g = new THREE.ConeGeometry(0.07, 0.22, 4); g.translate(0, 0.11, 0); const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); parts.push(g); };
  blade(0, 0, 0); blade(0.35, 0.3, 1.0); blade(-0.35, -0.3, 2.1); blade(0.25, -0.35, 3.1); blade(-0.3, 0.3, 4.2);
  const geo = mergeGeometries(parts, false); parts.forEach(p => p.dispose());
  const im = new THREE.InstancedMesh(geo, mat('leaf'), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  list.forEach(([x, y, z, s, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); sc.set(s * 1.4, s, s * 1.4); im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc)); });
  im.instanceMatrix.needsUpdate = true; im.name = name + '-grass-tufts'; im.castShadow = false; im.receiveShadow = false; im.userData.itemR = 0.35; im.computeBoundingSphere();
  return im;
}

/** Mặt trước/sau (hướng ra ngoài ±z, ±x) của các hộp nhà trong khu → điểm gần chân tường để đặt chậu hoa / cỏ. */
export function wallSpots(P, minTop = 3.5, minLen = 4) {
  const out = [];
  for (const b of P.boxes) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0; if (b.top < minTop || w < minLen) continue;
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; if (!(cx > P.rect[0] && cx < P.rect[2] && cz > P.rect[1] && cz < P.rect[3])) continue;
    out.push({ b, w, d });
  }
  return out;
}

// ---------- tiện ích chung cho 4 khu ----------
/** Quét ngẫu nhiên (seed cố định) trong khung world [x0,z0,x1,z1]: lấy tối đa n điểm còn trống (vòng r) → gọi fn(x, z, i). */
export function scan(P, R, reg, n, r, fn, tries = 400) {
  const out = []; for (let t = 0; t < tries && out.length < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]);
    if (P.take(x, z, r)) { fn(x, z, out.length); out.push([x, z]); }
  } return out;
}
/** Thử lần lượt các điểm ứng viên [x, z]; điểm đầu tiên còn trống thì lấy (vòng r), gọi fn. Trả true nếu đặt được. */
export function tryAt(P, r, cands, fn) { for (const [x, z] of cands) if (P.take(x, z, r)) { fn(x, z); return true; } return false; }

/** Chậu hoa (n cái, thành cặp cạnh góc nhà) + cỏ/rêu chân tường (m cụm) quanh các hộp nhà của khu. Trả danh sách cụm cỏ. */
export function wallDecor(P, A, R, y, pots, tufts, sides = [1, 0]) {
  const ws = wallSpots(P), cands = [], tl = [];
  for (const { b } of ws) {
    for (const side of sides) {   // 1: mặt nam (z1), 0: mặt bắc (z0)
      const z = side ? b.z1 + 0.55 : b.z0 - 0.55;
      cands.push([b.x0 + 0.8, z], [b.x1 - 0.8, z]);
    }
  }
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  let np = 0; for (const [x, z] of cands) { if (np >= pots) break; if (P.take(x, z, 0.42)) { pot(A, x, y, z, np++); } }
  let nt = 0; for (let t = 0; t < 200 && nt < tufts; t++) {
    const w = ws[Math.floor(R() * ws.length)]; if (!w) break; const b = w.b, side = sides[Math.floor(R() * sides.length)], x = b.x0 + 0.4 + R() * (b.x1 - b.x0 - 0.8), z = side ? b.z1 + 0.3 + R() * 0.35 : b.z0 - 0.3 - R() * 0.35;
    if (P.free(x, z, 0.2)) { tl.push([x, y - 0.02, z, 0.8 + R() * 0.7, R() * 6.28]); nt++; }
  }
  return { tufts: tl, pots: np };
}

/** Gói thành group '<khu>-detail' (lưới tĩnh + viền + phát sáng + cỏ) và đưa vào cảnh. */
export function finish(root, name, A, tuftList, extra = [], ctx = null) {
  const g = A.build(name); if (ctx) { ctx.boxes = ctx.boxes || []; for (const b of A.solids) ctx.boxes.push(b); g.userData.solids = A.solids.length; } const t = tuftMesh(tuftList, name); if (t) g.add(t); for (const o of extra) g.add(o);
  g.userData.tufts = tuftList.length; root.add(g); return g;
}

// ---------- ĐỢT 2 VÒNG 2: cây (InstancedMesh), bụi, bồn hoa, ô dù, gạch lát ----------
const TREE = [   // [loại]: tán 1, tán 2, kiểu (0 tròn, 1 thông, 2 bụi)
  ['leaf', 'grass', 0], ['leafD', 'leaf', 0], ['forest', 'leafD', 1], ['rubikO', 'rubikY', 0], ['rubikY', 'flowerYellow', 0], ['grass', 'leaf', 2], ['roofL', 'rubikO', 0],
];
function treeGeo(t) {
  const [c1, c2, kind] = TREE[t], A = new Acc();
  if (kind === 2) { A.sph(0, 0.55, 0, 0.75, c1, false, 0.8); A.sph(0.55, 0.4, 0.2, 0.5, c2, false, 0.8); }
  else { A.cyl(0, 0, 0, 0.2, 2.2, 'woodD', 6);
    if (kind === 0) { A.sph(0, 3.7, 0, 1.5, c1); A.sph(0.55, 4.3, 0.25, 0.95, c2); }
    else { A.cone(0, 2.2, 0, 1.55, 2.0, c1); A.cone(0, 3.5, 0, 1.2, 1.8, c2); A.cone(0, 4.7, 0, 0.82, 1.6, c1); } }
  const g = A.merge(A.s); return g;
}
/** list [x, y, z, s, ry, loại] → các InstancedMesh (mỗi loại 1 lần vẽ, không đổ bóng); thân cây thêm vòng chặn vào ctx.colliders. */
export function treeLayer(list, name, ctx) {
  const out = [], by = {}; for (const it of list) (by[it[5]] = by[it[5]] || []).push(it);
  for (const t in by) {
    const L = by[t], im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    L.forEach(([x, y, z, s, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s))); if (TREE[t][2] !== 2 && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.4 * s }); });
    im.instanceMatrix.needsUpdate = true; im.name = name + (TREE[t][2] === 2 ? '-grass-bush-' : '-trees-') + t;   // bụi thấp: tên có 'grass' → không chặn đường
    im.castShadow = false; im.receiveShadow = false; im.userData.itemR = 3; im.computeBoundingSphere(); out.push(im);
  } return out;
}
/** rải n cây (seed) trong khung reg, tránh vật có sẵn + ok(x, z); r = vòng tán. types: danh sách loại, lấy theo trọng số lặp. */
export function scatterTrees(P, R, reg, n, r, types, H, ok = () => true, tries = 3000) {
  const out = []; for (let t = 0; t < tries && out.length < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]); if (!ok(x, z) || !P.take(x, z, r)) continue;
    const ty = types[Math.floor(R() * types.length)], bush = TREE[ty][2] === 2; out.push([x, H(x, z) - 0.03, z, bush ? 0.8 + R() * 0.7 : 0.9 + R() * 0.5, R() * 6.28, ty]);
  } return out;
}
/** bồn hoa tròn: viền đá + cỏ + nhiều ô hoa màu (rải theo k) */
export function flowerBed(A, x, y, z, r, k = 0) { A.n.bed = (A.n.bed || 0) + 1;
  A.pad(x, y + 0.02, z, r * 2 + 0.7, r * 2 + 0.7, 'stoneCreamD', 0, true); A.pad(x, y + 0.04, z, r * 2, r * 2, 'grassD', 0, true);
  const cols = ['flowerRed', 'flowerYellow', 'flowerPink', 'flowerWhite', 'rubikB', 'rubikO'], n = Math.round(r * 5 + 3);
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + k, d = r * 0.8 * Math.sqrt((i + 0.5) / n); A.box(x + Math.cos(a) * d, y + 0.08, z + Math.sin(a) * d, 0.34, 0.3, 0.34, cols[(i + k) % cols.length], a); }
}
/** ô dù ngoài trời màu (cột + mái nón 7 cạnh) */
export function umbrella(A, x, y, z, k = 0) { A.n.umbrella = (A.n.umbrella || 0) + 1;
  const cols = ['rubikR', 'rubikY', 'rubikB', 'rubikO', 'flowerPink', 'rubikG']; A.cyl(x, y, z, 0.05, 2.3, 'iron', 6); A.cone(x, y + 2.2, z, 1.45, 0.55, cols[k % 6], 7); A.cyl(x, y, z, 0.5, 0.75, 'wood', 8);
}
/** nền gạch lát caro (ô s m) trong khung [x0,z0,x1,z1]: ô nào chạm hộp nhà thì bỏ; 2 màu luân phiên, tuỳ chọn viền bó vỉa quanh chu vi */
export function tileRect(A, P, reg, y, s, c1, c2, borderCol = null, borderW = 0.42) {
  let n = 0;
  const hit = (x, z, hw, hd) => P.boxes.some(b => x > b.x0 - hw && x < b.x1 + hw && z > b.z0 - hd && z < b.z1 + hd);
  for (let i = 0, x = reg[0] + s / 2; x < reg[2]; x += s, i++) for (let j = 0, z = reg[1] + s / 2; z < reg[3]; z += s, j++) {
    if (!hit(x, z, s / 2, s / 2)) { A.pad(x, y, z, s - 0.1, s - 0.1, (i + j) % 2 ? c1 : c2); n++; }
  }
  if (borderCol) {
    const [x0, z0, x1, z1] = reg, hw = borderW / 2;
    for (let x = x0 + s / 2; x < x1; x += s) {
      const w = Math.min(s, x1 - (x - s / 2));
      if (!hit(x, z0 - hw, w / 2, hw)) A.pad(x, y + 0.005, z0 - hw, w - 0.06, borderW, borderCol);
      if (!hit(x, z1 + hw, w / 2, hw)) A.pad(x, y + 0.005, z1 + hw, w - 0.06, borderW, borderCol);
    }
    for (let z = z0 + s / 2; z < z1; z += s) {
      const d = Math.min(s, z1 - (z - s / 2));
      if (!hit(x0 - hw, z, hw, d / 2)) A.pad(x0 - hw, y + 0.005, z, borderW, d - 0.06, borderCol);
      if (!hit(x1 + hw, z, hw, d / 2)) A.pad(x1 + hw, y + 0.005, z, borderW, d - 0.06, borderCol);
    }
    for (const [cx, cz] of [[x0 - hw, z0 - hw], [x1 + hw, z0 - hw], [x0 - hw, z1 + hw], [x1 + hw, z1 + hw]]) {
      if (!hit(cx, cz, hw, hw)) A.pad(cx, y + 0.005, cz, borderW, borderW, borderCol);
    }
  }
  A.n.tile = (A.n.tile || 0) + n; return n;
}
/** luống hoa chữ nhật dài w × d quay góc ry: viền đá, nền đất/cỏ và cụm hoa nhiều màu */
export function flowerStrip(A, x, y, z, w, d, ry = 0, k = 0) { A.n.bed = (A.n.bed || 0) + 1;
  A.pad(x, y + 0.02, z, w + 0.36, d + 0.36, 'stoneCreamD', ry); A.pad(x, y + 0.04, z, w, d, 'grassD', ry);
  const cols = ['flowerRed', 'flowerYellow', 'flowerPink', 'flowerWhite', 'rubikB', 'rubikO'];
  const c = Math.cos(ry), s = Math.sin(ry), nx = Math.max(2, Math.round(w / 0.65)), nz = d >= 1.0 ? 2 : 1;
  for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
    const u = -w * 0.38 + (nx > 1 ? (w * 0.76 * ix) / (nx - 1) : 0), v = nz > 1 ? (iz ? 0.22 : -0.22) * d : 0;
    const px = x + u * c + v * s, pz = z - u * s + v * c, idx = ix + iz * 3 + k;
    A.sph(px, y + 0.16, pz, 0.2, idx % 2 ? 'leaf' : 'grass', false, 0.75);
    A.box(px + 0.05, y + 0.2, pz, 0.24, 0.22, 0.24, cols[idx % cols.length], ry + ix * 0.4);
  }
}
/** luống rau gỗ nổi w × d (nông trại): khung gỗ woodD + đất soil + 2 hàng rau củ quả */
export function vegBed(A, x, y, z, w, d = 1.38, kind = 0) { A.n.vegBed = (A.n.vegBed || 0) + 1;
  A.box(x, y, z, w, 0.38, d, 'woodD'); A.box(x, y + 0.08, z, w - 0.22, 0.32, d - 0.22, 'soil');
  A.solid(x, z, w, d, 0, y + 0.42);
  const cols = ['leaf', 'rubikO', 'flowerRed', 'rubikY', 'grass', 'flowerRed', 'rubikO'];
  const n = Math.max(4, Math.floor((w - 0.8) / 1.05));
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + 0.55 + (i * (w - 1.1)) / Math.max(1, n - 1);
    for (const s of [-1, 1]) {
      const pz = z + s * (d * 0.24), leafCol = (i + kind) % 2 ? 'leaf' : 'grass';
      if (kind % 7 === 3) {
        A.cone(px, y + 0.4, pz, 0.16, 0.95, leafCol, 6);
        A.box(px + 0.08, y + 0.75, pz, 0.14, 0.24, 0.14, 'rubikY', i * 0.4);
      } else {
        A.sph(px, y + 0.51, pz, 0.22, (i + s + kind) % 3 === 0 ? 'leafD' : leafCol, false, 0.75);
        if (kind % 7 !== 0 && kind % 7 !== 4) A.box(px + 0.05, y + 0.49, pz + s * 0.06, 0.2, 0.22, 0.2, cols[kind % cols.length], i * 0.5);
      }
    }
  }
}
/** mảng cỏ sáng (đĩa r rMin..rMax) ở chỗ trống (không giữ chỗ, chỉ tránh hộp nhà + vùng cấm): y = cao nhất trong 5 mẫu để không chìm trên dốc */
export function grassPatches(A, P, R, reg, n, H, rMin, rMax, cols = ['grass', 'meadow', 'grass']) {
  let c = 0; for (let t = 0; t < n * 12 && c < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]), r = rMin + R() * (rMax - rMin); if (!P.free(x, z, r * 0.6)) continue;
    let y = H(x, z); for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) y = Math.max(y, H(x + dx * 0.8, z + dz * 0.8)); if (y - H(x, z) > 0.5) continue;
    A.pad(x, y + 0.02 + (c % 3) * 0.01, z, r * 2, r * 2 * (0.7 + R() * 0.3), cols[c % cols.length], R() * 3, true); c++; } A.n.grass = c; return c;
}
