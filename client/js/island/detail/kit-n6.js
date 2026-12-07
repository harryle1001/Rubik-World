// detail/kit6.js — Bộ dựng LỚP CHI TIẾT đợt 2 nhóm N6 (spawn Cổng trường + plaza Quảng trường).
// Mọi vật dựng bằng code từ box/trụ/nón/khối 20 mặt low-poly, tô MÀU ĐỈNH theo PAL (sample/palette.js), gộp (mergeGeometries) thành
// 1 lưới tĩnh (đổ bóng) + 1 viền + 1 lưới phát sáng + 1 lưới gạch lát phẳng (không bóng) + cỏ InstancedMesh = ≤ 5 lần vẽ mỗi khu.
// Hợp đồng detail-layer.js: group '<khu>-detail', userData.detail = true. Số đo theo φ (2,6 / 4,2 / 6,8 / 11 m…); seed cố định (mulberry32).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { packGeoAttrs } from '../decor.js';
import { PAL, mat, matV } from '../sample/palette.js';
import { outlineMat, toon } from '../style.js';
import { PHI } from '../layout.js';

export { PHI, PAL };
export function rng(seed) {   // mulberry32: cùng seed → cùng bố cục mỗi lần vào game
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8), cyl12: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone7: new THREE.ConeGeometry(1, 1, 7), cone4: new THREE.ConeGeometry(1, 1, 4), sph: new THREE.SphereGeometry(1, 6, 4), ico: new THREE.IcosahedronGeometry(1, 1),
  ico0: new THREE.IcosahedronGeometry(1, 0), torus: new THREE.TorusGeometry(1, 0.07, 4, 10),
};
for (const k of ['box', 'cyl6', 'cyl8', 'cyl12', 'cone7', 'cone4']) G[k].translate(0, 0.5, 0);   // gốc ở ĐÁY → đặt y = độ cao mặt đứng
G.sph.translate(0, 0, 0); G.ico.translate(0, 0, 0);
// gạch lát phẳng (mặt hướng lên) + cờ tam giác 2 mặt
G.flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
G.tri = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, -1, 0, 0.5, 0, 0, 0.5, 0, 0, 0, -1, 0, -0.5, 0, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); return g; })();

// màu lễ hội (cờ, băng rôn, mái sọc, áo…) → lưới 'sáng' riêng: thêm 0,38 độ tự phát để trong bóng râm vẫn tươi (như nhựa dán khối Rubik)
const BRIGHT = new Set(['rubikR', 'rubikY', 'rubikB', 'rubikG', 'rubikO']);
let brightMat = null;
const brightMaterial = () => brightMat || (brightMat = (() => { const m = toon('#ffffff', { vertexColors: true, unique: true }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.38;'); }; return m; })());
/** Giảm bão hoà / làm dịu màu PAL bằng cách pha t về màu nền PAL (mặc định stoneCream) — không phát sinh hex ngoài bảng. */
export function mutedCol(name, mixTo = 'stoneCream', t = 0.28) {
  return PAL[name].color.clone().lerp(PAL[mixTo].color, t);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Bộ gom hình: vật dựng có viền (static/bright) + lá/hoa không viền (fol) + phát sáng (glow) + lát phẳng (flat). */
export class Acc {
  constructor() { this.s = []; this.b = []; this.fol = []; this.g = []; this.f = []; this.tris = 0; this.solids = []; this.n = {}; }
  /** hộp chặn đường (ctx.boxes) bao ngoài hình chữ nhật w × d quay ry quanh (x, z), cao tới `top` (độ cao tuyệt đối). */
  solid(x, z, w, d, ry, top) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2; this.solids.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, top }); }
  _add(list, geo, col, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); g.applyMatrix4(_m);
    const n = g.attributes.position.count, a = new Uint8Array(n * 3);
    _c.copy(col && col.isColor ? col : PAL[col] ? PAL[col].color : _c.set(col));
    const r = Math.max(0, Math.min(255, Math.round(_c.r * 255))), gr = Math.max(0, Math.min(255, Math.round(_c.g * 255))), b = Math.max(0, Math.min(255, Math.round(_c.b * 255)));
    for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gr; a[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3, true)); packGeoAttrs(g); if (g.attributes.uv) g.deleteAttribute('uv');
    const dst = (list === this.s && typeof col === 'string' && BRIGHT.has(col)) ? this.b : list;
    dst.push(g); this.tris += n / 3;
  }
  // y = độ cao ĐÁY vật; w/h/d = kích thước (m); ry/rx/rz xoay; glow = true → lưới phát sáng (đèn)
  box(x, y, z, w, h, d, col, ry = 0, glow = false, rx = 0, rz = 0) { this._add(glow ? this.g : this.s, G.box, col, x, y, z, w, h, d, ry, rx, rz); }
  cyl(x, y, z, r, h, col, seg = 8, glow = false, rz = 0, ry = 0) { this._add(glow ? this.g : this.s, seg <= 6 ? G.cyl6 : seg <= 8 ? G.cyl8 : G.cyl12, col, x, y, z, r, h, r, ry, 0, rz); }
  cone(x, y, z, r, h, col, seg = 7, ry = 0, rz = 0, sz = 1) { this._add(this.s, seg <= 4 ? G.cone4 : G.cone7, col, x, y, z, r, h, r * sz, ry, 0, rz); }
  /** cầu thấp (6×4): tâm ở độ cao y */
  sph(x, y, z, r, col, glow = false, sy = 1) { this._add(glow ? this.g : this.s, G.sph, col, x, y, z, r, r * sy, r, 0); }
  /** cụm lá / hoa không viền (castShadow = false, không tốn draw/viền cho lá hoa nhỏ) */
  folBox(x, y, z, w, h, d, col, ry = 0) { this._add(this.fol, G.box, col, x, y, z, w, h, d, ry); }
  folIco(x, y, z, r, col, sy = 1, ry = 0) { this._add(this.fol, G.ico0, col, x, y, z, r, r * sy, r, ry); }
  folRound(x, y, z, r, col, sy = 1, ry = 0) { this._add(this.fol, G.ico, col, x, y, z, r, r * sy, r, ry); }
  folSph(x, y, z, r, col, sy = 1) { this._add(this.fol, G.ico0, col, x, y, z, r, r * sy, r, 0); }
  /** cụm lá / bụi: khối 20 mặt chia 1 (80 tam giác), tâm ở độ cao y, ry xoay để các cụm không giống nhau */
  ico(x, y, z, r, col, sy = 1, ry = 0) { this._add(this.s, G.ico, col, x, y, z, r, r * sy, r, ry); }
  gem(x, y, z, r, col, sy = 1, ry = 0) { this._add(this.s, G.ico0, col, x, y, z, r, r * sy, r, ry); }
  torus(x, y, z, r, col, ry = 0, rx = 0) { this._add(this.s, G.torus, col, x, y, z, r, r, r, ry, rx, 0); }
  /** miếng lát phẳng nằm ngang w × d, y = độ cao mặt */
  flat(x, y, z, w, d, col, ry = 0) { this._add(this.f, G.flat, col, x, y, z, w, 1, d, ry); }
  /** mảng mặt đất dày 2,5 cm (cỏ tươi, lối lát, thảm): dùng polygonOffset trong lưới -flat */
  pad(x, y, z, w, d, col, ry = 0, round = false) { this._add(this.f, round ? G.cyl8 : G.box, col, x, y, z, round ? w / 2 : w, 0.025, round ? d / 2 : d, ry); }
  /** cờ đuôi nheo tam giác 2 mặt: cạnh trên ở độ cao y, rộng w, dài h, ry hướng dây */
  flag(x, y, z, w, h, col, ry = 0, rx = 0) { this._add(this.s, G.tri, col, x, y, z, w, h, 1, ry, rx, 0); }
  merge(list) { if (!list.length) return null; for (const q of list) packGeoAttrs(q); const g = mergeGeometries(list, false); list.forEach(q => q.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
  /** Dựng Group '<khu>-detail': y = 0 là mặt đất; position (0,0,0), toạ độ đỉnh ở hệ thế giới. */
  build(name) {
    const root = new THREE.Group(); root.name = name; root.userData.detail = true;
    const sg = this.merge(this.s), bg = this.merge(this.b), folg = this.merge(this.fol);
    if (sg) { const m = new THREE.Mesh(sg, matV()); m.name = name + '-static'; m.castShadow = m.receiveShadow = true; m.userData.noSplit = true; root.add(m); }   // noSplit: perf.js không chia ô (giữ số lần vẽ)
    if (bg) { const m = new THREE.Mesh(bg, brightMaterial()); m.name = name + '-bright'; m.castShadow = true; m.receiveShadow = true; m.userData.noSplit = true; root.add(m); }
    const og = sg && bg ? mergeGeometries([sg.clone(), bg.clone()], false) : (sg || bg);   // viền chung cho static+bright (không cho hoa/cỏ/lá nhỏ)
    if (og) { if (sg && bg) og.userData.ownOutline = true; const o = new THREE.Mesh(og, outlineMat); o.name = name + '-outline'; o.userData.outline = true; o.userData.ownOutline = !!og.userData.ownOutline; o.userData.noSplit = true; o.castShadow = false; o.frustumCulled = false; o.raycast = () => {}; root.add(o); }
    if (folg) { const m = new THREE.Mesh(folg, matV()); m.name = name + '-foliage'; m.castShadow = false; m.receiveShadow = true; m.userData.noSplit = true; m.userData.noCollide = true; m.userData.itemR = 1.4; root.add(m); }
    const gg = this.merge(this.g);
    if (gg) { const m = new THREE.Mesh(gg, mat('lampGlow')); m.name = name + '-glow'; m.castShadow = false; m.userData.noSplit = true; root.add(m); }
    const fg = this.merge(this.f);
    if (fg) { const fm = toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); const m = new THREE.Mesh(fg, fm); m.name = name + '-flat'; m.castShadow = false; m.receiveShadow = true; m.userData.noSplit = true; m.userData.noCollide = true; root.add(m); }
    root.userData.tris = Math.round(this.tris); root.userData.counts = this.n; return root;
  }
}

// ---------- chỗ đặt: tránh nhà, cây, đồ có sẵn và vật đã đặt ----------
/** free(x, z, r) → true nếu vòng r quanh (x, z) không chạm hộp nhà (ctx.boxes), cây/đá (ctx.colliders), vùng cấm, vật đã đặt. keepOut: [x0,z0,x1,z1] hoặc {x,z,rx,rz} */
export function makePlacer(ctx, rect, keepOut = [], avoid = null) {
  const [x0, z0, x1, z1] = rect, boxes = (ctx.boxes || []).filter(b => b.x1 > x0 - 8 && b.x0 < x1 + 8 && b.z1 > z0 - 8 && b.z0 < z1 + 8);
  const cols = (ctx.colliders || []).filter(c => c.x > x0 - 8 && c.x < x1 + 8 && c.z > z0 - 8 && c.z < z1 + 8);
  const placed = [], rects = [];
  const inRect = (x, z, k, r) => x > k[0] - r && x < k[2] + r && z > k[1] - r && z < k[3] + r;
  const inEll = (x, z, e, r) => { const dx = (x - e.x) / (e.rx + r), dz = (z - e.z) / (e.rz + r); return dx * dx + dz * dz < 1; };
  const cr = (cx, cz, r, k, m = 0) => { const px = Math.max(k[0], Math.min(cx, k[2])), pz = Math.max(k[1], Math.min(cz, k[3])); return Math.hypot(cx - px, cz - pz) < r + m; };   // vòng tròn chạm hình chữ nhật
  const P = {
    boxes, cols, placed, rects, rect, keepOut,
    free(x, z, r = 0.5) {
      if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1) return false;
      for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
      for (const c of cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return false;
      for (const k of keepOut) if (k.rx !== undefined ? inEll(x, z, k, r) : inRect(x, z, k, r)) return false;
      if (avoid && avoid(x, z, r)) return false;
      for (const q of placed) if (Math.hypot(x - q[0], z - q[1]) < q[2] + r) return false;
      for (const k of rects) if (cr(x, z, r, k)) return false;
      return true;
    },
    take(x, z, r = 0.5, rr = r) { if (!P.free(x, z, r)) return false; placed.push([x, z, rr]); return true; },
    reserve(x, z, r) { placed.push([x, z, r]); },
    /** hình chữ nhật [ax, az, bx, bz] (kể cả hàng rào / luống) có chạm gì không: hộp nhà, vật cản tròn, vùng cấm, vật đã đặt */
    fits(ax, az, bx, bz, m = 0.2) {
      if (ax < x0 + 1 || bx > x1 - 1 || az < z0 + 1 || bz > z1 - 1) return false;
      const k = [ax, az, bx, bz];
      for (const b of boxes) if (ax < b.x1 + m && bx > b.x0 - m && az < b.z1 + m && bz > b.z0 - m) return false;
      for (const c of cols) if (cr(c.x, c.z, c.r, k, m)) return false;
      for (const o of keepOut) { if (o.rx !== undefined) { if (cr(o.x, o.z, 0, k) || (() => { const px = Math.max(ax, Math.min(o.x, bx)), pz = Math.max(az, Math.min(o.z, bz)); return inEll(px, pz, o, m); })()) return false; } else if (ax < o[2] + m && bx > o[0] - m && az < o[3] + m && bz > o[1] - m) return false; }
      if (avoid) for (const u of [ax, (ax + bx) / 2, bx]) for (const v of [az, (az + bz) / 2, bz]) if (avoid(u, v, m)) return false;
      for (const q of placed) if (cr(q[0], q[1], q[2], k, m)) return false;
      for (const o of rects) if (ax < o[2] + m && bx > o[0] - m && az < o[3] + m && bz > o[1] - m) return false;
      return true;
    },
    takeRect(ax, az, bx, bz, m = 0.2) { if (!P.fits(ax, az, bx, bz, m)) return false; rects.push([ax, az, bx, bz]); return true; },
  };
  return P;
}

const RUBIK = ['rubikR', 'rubikY', 'rubikB', 'rubikG', 'rubikO'];
export const rubikCol = i => RUBIK[((i % 5) + 5) % 5];
const SKIN = ['sand', 'sandWet', 'soil', 'sand'];
const rot = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (u, v) => [x + u * c + v * s, z - u * s + v * c]; };   // u dọc mặt tiền, v ra ngoài (ry hướng nhìn)

// ---------- vật dựng sẵn ----------
/** Cột đèn gang: chân 0,17, thân 3,2 m, chụp đèn vàng phát sáng. */
export function lamp(A, x, y, z) { A.n.lamp = (A.n.lamp || 0) + 1;
  A.cyl(x, y, z, 0.2, 0.3, 'stoneWarm', 8); A.cyl(x, y + 0.3, z, 0.07, 2.7, 'iron', 6); A.cyl(x, y + 0.9, z, 0.1, 0.08, 'brass', 8);
  A.box(x, y + 2.95, z, 0.34, 0.08, 0.34, 'ironL'); A.box(x, y + 3.03, z, 0.26, 0.4, 0.26, 'lampGlow', 0, true);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(x + sx * 0.14, y + 3.03, z + sz * 0.14, 0.03, 0.42, 0.03, 'iron');
  A.cone(x, y + 3.43, z, 0.3, 0.24, 'iron', 4, Math.PI / 4); A.sph(x, y + 3.7, z, 0.06, 'brass');
  A.solid(x, z, 0.4, 0.4, 0, y + 3.4);
}
/** Băng ghế gỗ 1,6 × 0,8 × 0,5 (ry = hướng nhìn): ván ngồi, lưng, 2 chân sắt cong. */
export function bench(A, x, y, z, ry = 0, w = 1.6) { A.n.bench = (A.n.bench || 0) + 1;
  const at = rot(x, z, ry); let [px, pz] = at(0, 0.02);
  for (let i = 0; i < 3; i++) { [px, pz] = at(0, -0.14 + i * 0.15); A.box(px, y + 0.42, pz, w, 0.05, 0.12, i % 2 ? 'wood' : 'woodD', ry); }
  for (let i = 0; i < 2; i++) { [px, pz] = at(0, -0.24); A.box(px, y + 0.6 + i * 0.16, pz, w, 0.1, 0.04, 'wood', ry, false, -0.12); }
  for (const u of [-w / 2 + 0.1, w / 2 - 0.1]) { [px, pz] = at(u, -0.04); A.box(px, y, pz, 0.06, 0.44, 0.44, 'iron', ry); [px, pz] = at(u, -0.24); A.box(px, y + 0.42, pz, 0.06, 0.46, 0.05, 'iron', ry); }
  A.solid(x, z, w, 0.5, ry, y + 0.95);
}
/** Chậu hoa nhỏ (0,6): chậu đất nung, bụi lá, hoa. */
export function pot(A, x, y, z, k = 0) { A.n.pot = (A.n.pot || 0) + 1;
  A.cyl(x, y, z, 0.28, 0.1, 'roofD', 8); A.cyl(x, y + 0.08, z, 0.3, 0.32, 'roof', 8); A.cyl(x, y + 0.36, z, 0.31, 0.05, 'roofL', 8); A.folIco(x, y + 0.62, z, 0.28, 'leaf', 0.85);
  const fc = ['flowerRed', 'flowerYellow', 'flowerPink', 'flowerWhite'][k % 4];
  for (let i = 0; i < 4; i++) A.folSph(x + Math.cos(i * 1.9 + k) * 0.17, y + 0.74 + (i % 2) * 0.06, z + Math.sin(i * 1.9 + k) * 0.17, 0.095, i % 3 ? fc : 'flowerYellow');
}
/** Học sinh nhỏ (cao 1,2–1,6 m): chân, giày, thân áo, tay, đầu, tóc, balô; k chọn áo / da / tóc / váy. */
export function kid(A, x, y, z, ry, k = 0, s = 1) { A.n.kid = (A.n.kid || 0) + 1;
  const at = rot(x, z, ry), shirt = ['rubikR', 'rubikB', 'rubikY', 'rubikG', 'rubikO', 'flowerPink'][k % 6], skin = SKIN[(k * 3 + 1) % 4], hair = ['woodD', 'ink', 'soil', 'sandWet', 'ink'][(k * 7) % 5], skirt = k % 3 === 1;
  const bottom = skirt ? 'rubikB' : (k % 2 ? 'iron' : 'woodD');
  for (const u of [-0.09, 0.09]) { const [px, pz] = at(u, 0); A.cyl(px, y + 0.04 * s, pz, 0.06 * s, 0.56 * s, skirt ? skin : bottom, 6); A.box(px, y, pz + 0, 0.12 * s, 0.07 * s, 0.2 * s, 'ironL', ry); }
  if (skirt) A.cone(x, y + 0.5 * s, z, 0.3 * s, 0.32 * s, bottom, 7); else A.cyl(x, y + 0.5 * s, z, 0.17 * s, 0.14 * s, bottom, 8);
  A.cyl(x, y + 0.64 * s, z, 0.17 * s, 0.5 * s, shirt, 8);
  for (const u of [-0.24, 0.24]) { const [px, pz] = at(u * s, 0); A.cyl(px, y + 0.7 * s, pz, 0.045 * s, 0.4 * s, shirt, 6, false, u > 0 ? -0.18 : 0.18, ry); A.sph(px + (u > 0 ? 0.03 : -0.03) * s, y + 0.68 * s, pz, 0.05 * s, skin); }
  A.sph(x, y + 1.3 * s, z, 0.16 * s, skin, false, 1.05); A.sph(x, y + 1.37 * s, z, 0.175 * s, hair, false, 0.8);
  const [bx, bz] = at(0, -0.17); A.box(bx, y + 0.78 * s, bz, 0.26 * s, 0.38 * s, 0.14 * s, ['rubikY', 'rubikG', 'rubikR', 'rubikB'][(k + 2) % 4], ry);
  A.solid(x, z, 0.5, 0.5, 0, y + 1.55 * s);
}
/** Quầy hàng mái sọc 2,6 × 2,4 × 1,6: 4 cột gỗ, mái nghiêng sọc, diềm tam giác, bàn bán hàng, hàng hoá, biển, dù sọc tuỳ chọn. */
export function stall(A, x, y, z, ry, k = 0, withUmbrella = false) { A.n.stall = (A.n.stall || 0) + 1;
  const at = rot(x, z, ry), palA = ['rubikR', 'rubikB', 'rubikG', 'rubikY'][k % 4], b = 'flowerWhite';
  for (const [u, v] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) { const [px, pz] = at(u, v); A.cyl(px, y, pz, 0.05, v < 0 ? 2.4 : 2.1, 'woodD', 6); }
  for (let i = 0; i < 8; i++) { const u = -1.2 + 0.15 + i * 0.3, [px, pz] = at(u, 0); A.box(px, y + 2.12, pz, 0.3, 0.06, 1.9, i % 2 ? b : palA, ry, false, 0.2); }
  for (let i = 0; i < 8; i++) { const u = -1.2 + 0.15 + i * 0.3, [px, pz] = at(u, 0.98); A.flag(px, y + 2.0, pz, 0.3, 0.2, i % 2 ? b : palA, ry, 0.0); }   // diềm tam giác
  let [px, pz] = at(0, 0.45); A.box(px, y, pz, 2.2, 0.85, 0.7, 'wood', ry); A.box(px, y + 0.85, pz, 2.34, 0.06, 0.84, 'woodD', ry);
  [px, pz] = at(0, -0.62); A.box(px, y, pz, 2.3, 1.7, 0.08, 'wood', ry); [px, pz] = at(0, -0.67); A.box(px, y + 1.25, pz, 2.3, 0.45, 0.04, palA, ry); A.box(px, y + 0.9, pz, 2.3, 0.1, 0.04, 'flowerWhite', ry);   // vách sau + dải màu
  for (let i = 0; i < 5; i++) { [px, pz] = at(-0.85 + i * 0.425, 0.45); const kk = k + i; if (i % 2) A.sph(px, y + 1.1, pz, 0.16, rubikCol(kk), false, 0.9); else A.box(px, y + 0.91, pz, 0.32, 0.26, 0.3, rubikCol(kk), ry); }
  [px, pz] = at(0, 0.85); A.box(px, y + 1.95, pz, 1.5, 0.3, 0.05, 'stoneCreamL', ry); A.box(px, y + 1.99, pz, 1.3, 0.2, 0.06, 'woodD', ry);
  if (withUmbrella) {
    const [ux, uz] = at(-1.65, 0.35);
    A.cyl(ux, y, uz, 0.045, 2.35, 'woodD', 6);
    for (let i = 0; i < 8; i++) A.flag(ux + Math.cos(i * Math.PI / 4) * 0.55, y + 2.38, uz + Math.sin(i * Math.PI / 4) * 0.55, 0.75, 0.42, i % 2 ? 'rubikY' : 'rubikB', i * Math.PI / 4 + Math.PI / 2, 1.08);
    A.cone(ux, y + 2.32, uz, 1.05, 0.38, palA, 8, ry);
    A.sph(ux, y + 2.72, uz, 0.07, 'brass');
  }
  A.solid(x, z, 2.75, 2.05, ry, y + 2.4);
}
/** Dù sọc tròn kèm xe/bàn nhỏ (dùng ở góc trái quảng trường như concept). */
export function umbrellaStand(A, x, y, z, ry, k = 0) { A.n.umbrella = (A.n.umbrella || 0) + 1;
  const at = rot(x, z, ry), c1 = ['rubikB', 'rubikR', 'rubikG'][k % 3], c2 = 'rubikY';
  A.box(x, y + 0.12, z, 1.35, 0.72, 0.85, 'shutter', ry);
  A.box(x, y + 0.84, z, 1.45, 0.07, 0.95, 'wood', ry);
  for (const u of [-0.5, 0.5]) { const [px, pz] = at(u, 0); A.cyl(px, y, pz, 0.07, 0.22, 'iron', 8); }
  A.cyl(x, y + 0.85, z, 0.04, 1.85, 'woodD', 6);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = 0.7;
    A.box(x + Math.cos(a) * r, y + 2.56, z + Math.sin(a) * r, 0.48, 0.05, 1.42, i % 2 ? c2 : c1, -a + Math.PI / 2, false, 0.26);
  }
  A.cone(x, y + 2.65, z, 1.42, 0.4, c1, 8, ry);
  A.sph(x, y + 3.06, z, 0.07, 'brass');
  A.solid(x, z, 1.45, 0.95, ry, y + 2.6);
}
/** Ki-ốt 2,6 × 2,6 × 2,6: thân xanh, viền trắng, cửa sổ bán hàng, mái chóp 4 mặt, biển + mái hiên sọc. */
export function kiosk(A, x, y, z, ry, k = 0) { A.n.kiosk = (A.n.kiosk || 0) + 1;
  const at = rot(x, z, ry);
  A.box(x, y, z, 2.7, 0.2, 2.7, 'stoneWarm', ry);
  A.box(x, y + 0.2, z, 2.4, 2.0, 2.4, 'rubikB', ry); A.box(x, y + 0.2, z, 2.48, 0.14, 2.48, 'flowerWhite', ry); A.box(x, y + 2.14, z, 2.5, 0.16, 2.5, 'flowerWhite', ry);
  for (const u of [-1.2, 1.2]) for (const v of [-1.2, 1.2]) { const [px, pz] = at(u, v); A.box(px, y + 0.2, pz, 0.14, 2.0, 0.14, 'flowerWhite', ry); }
  let [px, pz] = at(0, 1.21); A.box(px, y + 0.95, pz, 1.7, 0.9, 0.05, 'glass', ry); A.box(px, y + 0.85, pz + 0, 1.9, 0.08, 0.2, 'wood', ry);
  for (let i = 0; i < 6; i++) { const u = -1.25 + 0.25 + i * 0.5; [px, pz] = at(u, 1.5); A.box(px, y + 1.9, pz, 0.5, 0.06, 0.7, i % 2 ? 'flowerWhite' : 'rubikR', ry, false, 0.4); }
  A.cone(x, y + 2.3, z, 2.0, 0.9, 'rubikB', 4, ry + Math.PI / 4); A.sph(x, y + 3.25, z, 0.1, 'brass');
  A.solid(x, z, 2.7, 2.7, 0, y + 3.1);
}
/** Đài phun nhỏ 1,6 × 1 × 1,6 (×1,2 cho dễ thấy): bồn 8 cạnh đá kem, nước xanh, trụ giữa, tia nước + giọt trắng. */
export function fountain(A, x, y, z, k = 0) { A.n.fountain = (A.n.fountain || 0) + 1; const f = 1.2, o = Math.PI / 8;
  A.cyl(x, y, z, 0.86 * f, 0.16, 'stoneWarm', 8, false, 0, o); A.cyl(x, y + 0.16, z, 0.8 * f, 0.34, 'stoneCreamL', 8, false, 0, o); A.cyl(x, y + 0.5, z, 0.84 * f, 0.07, 'stoneCreamD', 8, false, 0, o);
  A.cyl(x, y + 0.5, z, 0.7 * f, 0.03, 'rubikB', 8, false, 0, o);
  A.cyl(x, y + 0.5, z, 0.14, 0.5, 'stoneCreamL', 8); A.cyl(x, y + 0.98, z, 0.4, 0.07, 'stoneCreamL', 8); A.cyl(x, y + 1.04, z, 0.33, 0.04, 'rubikB', 8);
  A.cone(x, y + 1.04, z, 0.06, 0.95, 'flowerWhite', 4); A.sph(x, y + 2.0, z, 0.1, 'flowerWhite');
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + k, e = i % 2, r1 = (0.28 + 0.12 * e) * f; A.sph(x + Math.cos(a) * r1, y + 1.5 - 0.3 * e, z + Math.sin(a) * r1, 0.05, 'flowerWhite'); A.sph(x + Math.cos(a) * r1 * 1.6, y + 1.18 - 0.2 * e, z + Math.sin(a) * r1 * 1.6, 0.045, 'flowerWhite'); A.sph(x + Math.cos(a) * 0.62 * f, y + 0.58, z + Math.sin(a) * 0.62 * f, 0.04, 'flowerWhite'); }
  A.solid(x, z, 1.7 * f, 1.7 * f, 0, y + 1.0);
}
/** Cụm hoa bụi nhỏ (≈ 0,9 m): 2 bụi lá + 5 bông 3 màu (không viền/bóng) — rải viền sân, chân cột. */
export function flowerPatch(A, x, y, z, R, k = 0) { A.n.patch = (A.n.patch || 0) + 1;
  A.folIco(x, y + 0.2, z, 0.34, k % 2 ? 'leaf' : 'leafD', 0.72, k); A.folIco(x + 0.28, y + 0.14, z + 0.12, 0.24, 'leaf', 0.72, k + 1);
  const cols = [['flowerRed', 'flowerYellow', 'rubikO'], ['flowerPink', 'flowerYellow', 'flowerWhite'], ['rubikO', 'flowerRed', 'flowerYellow']][k % 3];
  for (let i = 0; i < 5; i++) { const a = i * 1.25 + R() * 0.4, r = 0.18 + R() * 0.22; A.folSph(x + Math.cos(a) * r, y + 0.35 + R() * 0.12, z + Math.sin(a) * r, 0.09, cols[i % 3]); }
}
/** Bồn cây 1,6 × 1 × 1,6: hộp sọc 2 màu, đất, bụi lá cắt tròn, hoa (lá/hoa không viền). */
export function planter(A, x, y, z, k = 0, ry = 0) { A.n.planter = (A.n.planter || 0) + 1;
  const c1 = k % 2 ? 'stoneCreamL' : 'roofL', c2 = rubikCol(k + 1), c3 = rubikCol(k + 3);
  A.box(x, y, z, 1.6, 0.5, 1.6, c1, ry); A.box(x, y + 0.5, z, 1.66, 0.07, 1.66, 'stoneCreamL', ry);
  const at = rot(x, z, ry); for (let i = 0; i < 3; i++) { const [px, pz] = at(-0.5 + i * 0.5, 0.8); A.box(px, y + 0.06, pz, 0.28, 0.38, 0.03, i % 2 ? c3 : c2, ry); }
  A.box(x, y + 0.55, z, 1.48, 0.06, 1.48, 'soil', ry);
  A.folRound(x - 0.22, y + 0.98, z - 0.1, 0.52, 'leaf', 0.85, k); A.folRound(x + 0.34, y + 0.88, z + 0.28, 0.38, 'leafD', 0.88, k + 1); A.folRound(x + 0.1, y + 0.84, z - 0.42, 0.32, 'grass', 0.85, k + 2);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + k; A.folSph(x + Math.cos(a) * 0.52, y + 0.78 + (i % 3) * 0.16, z + Math.sin(a) * 0.52, 0.11, ['flowerRed', 'flowerYellow', 'flowerPink', 'flowerWhite'][(i + k) % 4]); }
  A.solid(x, z, 1.7, 1.7, ry, y + 1.5);
}
/** Luống hoa dài (len × 0,42 × 1,15): viền đá, đất, nền lá, hoa đỏ/hồng/vàng/cam dày (lưới fol nhẹ, không viền). */
export function flowerBed(A, x, y, z, ry, R, len = 4.2, k = 0) { A.n.bed = (A.n.bed || 0) + 1;
  const at = rot(x, z, ry), w = 1.15;
  A.box(x, y, z, len, 0.38, w, 'stoneWarm', ry); A.box(x, y + 0.36, z, len - 0.16, 0.08, w - 0.16, 'soil', ry);
  A.folBox(x, y + 0.44, z, len - 0.24, 0.2, w - 0.24, 'leafD', ry);
  const cols = [['flowerRed', 'flowerYellow', 'rubikO', 'flowerPink'], ['flowerYellow', 'flowerRed', 'rubikO', 'flowerRed'], ['flowerRed', 'flowerPink', 'flowerYellow', 'rubikO']][k % 3], n = Math.round(len * 15);
  for (let i = 0; i < n; i++) { const u = (R() - 0.5) * (len - 0.32), v = (R() - 0.5) * (w - 0.24), [px, pz] = at(u, v);
    if (i % 4 === 0) A.folIco(px, y + 0.58, pz, 0.19 + R() * 0.05, R() < 0.5 ? 'leaf' : 'grass', 0.75, i); else A.folSph(px, y + 0.65 + R() * 0.16, pz, 0.125 + R() * 0.035, cols[i % 4]); }
  A.solid(x, z, len, w, ry, y + 0.55);
}
/** Hàng rào cây cắt tỉa gọn gàng (len × 0,8 × 0,8): khối hộp bo tán mượt, không viền nặng. */
export function hedge(A, x, y, z, ry, len = 2.6, k = 0) { A.n.hedge = (A.n.hedge || 0) + 1;
  const at = rot(x, z, ry);
  A.folBox(x, y, z, len, 0.68, 0.78, k % 2 ? 'leafD' : 'leaf', ry);
  A.folBox(x, y + 0.66, z, len - 0.08, 0.14, 0.68, k % 2 ? 'leaf' : 'grass', ry);
  const m = Math.max(2, Math.round(len / 1.1));
  for (let i = 0; i < m; i++) { const [px, pz] = at(-len / 2 + (i + 0.5) * len / m, 0); A.folIco(px, y + 0.74, pz, 0.28, i % 2 ? 'grass' : 'leaf', 0.55, i + k); }
  A.solid(x, z, len, 0.85, ry, y + 0.8);
}
/** Cây tán tròn (3 × 4,2 × 3): thân, 2 cành, tán 4–5 khối lá chia 1 (kiểu low-poly "cục"). pal: 'gold' | 'orange' | null. */
export function tree(A, x, y, z, s = 1, k = 0, pal = null) { A.n.tree = (A.n.tree || 0) + 1;
  const c1 = pal === 'gold' ? 'rubikY' : pal === 'orange' ? 'rubikO' : ['leaf', 'grass', 'leaf', 'grassD'][k % 4];
  const c2 = pal === 'gold' ? 'flowerYellow' : pal === 'orange' ? 'rubikY' : (k % 3 ? 'leafD' : 'leaf'), h = 1.7 * s;
  A.cyl(x, y, z, 0.22 * s, h, 'woodD', 6); A.cyl(x + 0.1 * s, y + 0.9 * s, z, 0.1 * s, 1.0 * s, 'woodD', 5, false, -0.7);
  A.ico(x, y + h + 1.0 * s, z, 1.35 * s, c1, 0.95, k); A.ico(x + 0.7 * s, y + h + 0.5 * s, z + 0.3 * s, 0.95 * s, c2, 0.9, k + 1); A.ico(x - 0.7 * s, y + h + 0.6 * s, z - 0.3 * s, 0.9 * s, c1, 0.9, k + 2);
  A.ico(x + 0.1 * s, y + h + 1.7 * s, z - 0.2 * s, 0.8 * s, c2, 0.85, k + 3); if (k % 2) A.ico(x - 0.3 * s, y + h + 0.3 * s, z + 0.7 * s, 0.7 * s, c2, 0.85, k + 4);
  A.solid(x, z, 0.7, 0.7, 0, y + 3.2);
}
/** Bảng tin 1,6 × 2 × 0,2: 2 cột gỗ, khung, nền kem, 7 tờ giấy màu, mái nhỏ. ry = hướng mặt bảng. */
export function board(A, x, y, z, ry, k = 0) { A.n.board = (A.n.board || 0) + 1;
  const at = rot(x, z, ry); for (const u of [-0.74, 0.74]) { const [px, pz] = at(u, 0); A.box(px, y, pz, 0.1, 2.0, 0.1, 'woodD', ry); }
  let [px, pz] = at(0, 0.02); A.box(px, y + 0.8, pz, 1.6, 1.0, 0.1, 'wood', ry); [px, pz] = at(0, 0.08); A.box(px, y + 0.87, pz, 1.44, 0.86, 0.04, 'stoneCreamL', ry);
  const note = [['flowerPink', -0.5, 0.25], ['rubikY', -0.15, 0.3], ['rubikB', 0.25, 0.22], ['flowerWhite', 0.52, 0.28], ['rubikG', -0.45, -0.1], ['rubikO', 0.0, -0.08], ['rubikR', 0.4, -0.12]];
  for (const [c, u, h] of note) { [px, pz] = at(u, 0.11); A.box(px, y + 1.17 + h - 0.25, pz, 0.28, 0.32, 0.015, c, ry); }
  [px, pz] = at(0, 0.0); A.box(px, y + 1.78, pz, 1.9, 0.08, 0.3, 'roof', ry); A.box(px, y + 1.86, pz, 1.7, 0.1, 0.18, 'roofL', ry, false, 0.0);
  A.solid(x, z, 1.7, 0.3, ry, y + 2.0);
}
/** Giá xe đạp 4 × 1 × 0,6: thanh đáy, 7 vòng sắt xanh, 3 xe đạp màu. */
export function bikeRack(A, x, y, z, ry, k = 0) { A.n.bikeRack = (A.n.bikeRack || 0) + 1;
  const at = rot(x, z, ry); let [px, pz] = at(0, 0); A.box(px, y, pz, 4.0, 0.05, 0.4, 'stoneWarm', ry);
  for (let i = 0; i < 7; i++) { const u = -1.8 + i * 0.6; [px, pz] = at(u, 0); A.box(px, y + 0.05, pz, 0.04, 0.6, 0.04, i % 2 ? 'rubikB' : 'flowerWhite', ry); A.box(px, y + 0.62, pz, 0.04, 0.04, 0.4, i % 2 ? 'rubikB' : 'flowerWhite', ry); [px, pz] = at(u, 0.2); A.box(px, y + 0.05, pz, 0.04, 0.6, 0.04, i % 2 ? 'rubikB' : 'flowerWhite', ry); }
  for (let i = 0; i < 3; i++) bike(A, x + (at(-1.2 + i * 1.2, 0)[0] - x), y, z + (at(-1.2 + i * 1.2, 0)[1] - z), ry + Math.PI / 2, k + i);
  A.solid(x, z, 4.0, 0.7, ry, y + 0.7);
}
/** Xe đạp (dài 1,3, cao 0,9): 2 bánh, khung, ghi-đông, yên; xếp song song cách 0,6. */
export function bike(A, x, y, z, ry, k = 0) { A.n.bike = (A.n.bike || 0) + 1;
  const at = rot(x, z, ry), c = rubikCol(k + 1);
  for (const v of [-0.5, 0.5]) { const [px, pz] = at(0, v); A.torus(px, y + 0.31, pz, 0.31, 'iron', ry + Math.PI / 2); }
  let [px, pz] = at(0, 0); A.box(px, y + 0.31, pz, 0.04, 0.04, 0.9, c, ry); [px, pz] = at(0, 0.15); A.box(px, y + 0.31, pz, 0.04, 0.42, 0.04, c, ry, false, 0.0);
  [px, pz] = at(0, 0.12); A.box(px, y + 0.7, pz, 0.1, 0.05, 0.24, 'iron', ry); [px, pz] = at(0, -0.46); A.box(px, y + 0.31, pz, 0.04, 0.5, 0.04, c, ry); [px, pz] = at(0, -0.46); A.box(px, y + 0.8, pz, 0.46, 0.04, 0.04, 'iron', ry);
}
/** Băng rôn treo tường 0,8 × 2,6: thanh đồng ở trên, nền màu, 2 vạch, đuôi nhọn. u dọc mặt tường, ry hướng ra ngoài. */
export function banner(A, x, y, z, ry, k = 0, w = 0.8, h = 2.6) { A.n.banner = (A.n.banner || 0) + 1;
  const at = rot(x, z, ry), [px, pz] = at(0, 0.0), main = k % 2 ? 'rubikB' : 'rubikR', acc = k % 2 ? 'rubikY' : 'rubikY';
  A.box(px, y + h - 0.04, pz, w + 0.2, 0.06, 0.08, 'brass', ry);
  A.box(px, y + 0.3, pz, w, h - 0.34, 0.04, main, ry); A.flag(px, y + 0.31, pz + 0, w, 0.3, main, ry);
  const [qx, qz] = at(0, 0.03); A.box(qx, y + h - 0.7, qz, w * 0.8, 0.12, 0.02, acc, ry); A.box(qx, y + h - 1.05, qz, w * 0.8, 0.08, 0.02, 'flowerWhite', ry); A.sph(qx, y + h - 1.6, qz, 0.18, acc, false, 0.5);
}
/** Dây cờ đuôi nheo căng giữa 2 điểm (A→B), võng sag, n lá cờ màu Rubik. Dây = đoạn hộp mảnh. */
export function bunting(A, ax, ay, az, bx, by, bz, n = 9, sag = 0.7, k = 0) { A.n.bunting = (A.n.bunting || 0) + 1;
  const L = Math.hypot(bx - ax, bz - az), seg = n + 1;
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= seg; i++) {
    const t = i / seg, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - sag * 4 * t * (1 - t), dy = y - py, l = Math.hypot(L / seg, dy);
    A.box((x + px) / 2, (y + py) / 2 - 0.012, (z + pz) / 2, 0.025, 0.025, l, 'iron', Math.atan2(bx - ax, bz - az), false, -Math.atan2(dy, L / seg));
    if (i < seg) A.flag(x, y - 0.01, z, 0.3, 0.38, rubikCol(i + k), Math.atan2(-(bz - az), bx - ax), 0);
    px = x; py = y; pz = z;
  }
}

// ---------- cỏ chân vật: 1 InstancedMesh (không bóng, không va chạm) ----------
export function tuftMesh(list, name) {
  if (!list.length) return null;
  const parts = []; const blade = (rx, rz, ry) => { const g = new THREE.ConeGeometry(0.07, 0.24, 4); g.translate(0, 0.12, 0); const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); parts.push(g); };
  blade(0, 0, 0); blade(0.35, 0.3, 1.0); blade(-0.35, -0.3, 2.1); blade(0.25, -0.35, 3.1); blade(-0.3, 0.3, 4.2);
  const geo = mergeGeometries(parts, false); parts.forEach(p => p.dispose());
  const im = new THREE.InstancedMesh(geo, mat('leaf'), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  list.forEach(([x, y, z, s, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); sc.set(s * 1.4, s, s * 1.4); im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc)); });
  im.instanceMatrix.needsUpdate = true; im.name = name + '-grass-tufts'; im.castShadow = false; im.receiveShadow = false; im.userData.itemR = 0.35; im.computeBoundingSphere();
  return im;
}
// ---------- cây/bụi InstancedMesh & mảng cỏ tươi ----------
// Tỉ lệ tán theo concept (~80 % xanh nhiều tông, ~15 % vàng-lục ấm, ~5 % thu dịu) — bỏ kiểu kẹo mút rực
const TREE = [
  ['leaf', 'grass', 'leafD', 'broad'],       // 0: xanh tán rộng 2-3 tầng (như concept)
  ['leafD', 'leaf', 'forest', 'round'],      // 1: xanh đậm nhiều khối
  ['forest', 'leafD', 'leaf', 'pine'],       // 2: thông 3 tầng
  ['meadow', 'flowerYellow', 'leaf', 'broad'], // 3: vàng-xanh dịu (nhẹ nhàng, không neon)
  ['grass', 'leaf', 'leafD', 'bush'],        // 4: bụi thấp
  ['roofL', 'rubikO', 'meadow', 'round'],    // 5: thu cam dịu (dùng rất ít ~5 %)
];
function treeGeo(t) {
  const [c1, c2, c3, kind] = TREE[t], A = new Acc();
  const cTop = (t === 3) ? mutedCol('flowerYellow', 'meadow', 0.25) : (t === 5) ? mutedCol('rubikO', 'meadow', 0.32) : c2;
  const cMid = (t === 5) ? mutedCol('roofL', 'sandWet', 0.22) : c1;
  if (kind === 'bush') {
    A.ico(0, 0.42, 0, 0.62, c1, 0.72, t); A.ico(0.42, 0.3, 0.16, 0.44, c2, 0.72, t + 1); A.ico(-0.36, 0.28, -0.18, 0.38, c3, 0.75, t + 2);
  } else {
    A.cyl(0, 0, 0, 0.24, 0.6, 'woodD', 6);
    A.cyl(0, 0.5, 0, 0.18, 1.5, 'woodD', 6);
    A.cyl(0.08, 1.1, 0, 0.08, 0.9, 'woodD', 5, false, -0.65);
    A.cyl(-0.08, 1.2, 0.06, 0.07, 0.8, 'woodD', 5, false, 0.6);
    if (kind === 'broad') {
      A.ico(0, 2.75, 0, 1.42, cMid, 0.74, t);
      A.ico(0.75, 2.45, 0.35, 0.96, c3, 0.72, t + 1);
      A.ico(-0.72, 2.55, -0.3, 0.92, cMid, 0.74, t + 2);
      A.ico(0.15, 3.45, -0.15, 1.05, cTop, 0.76, t + 3);
      A.ico(-0.32, 2.35, 0.62, 0.82, cTop, 0.72, t + 4);
    } else if (kind === 'round') {
      A.ico(0, 2.9, 0, 1.25, cMid, 0.82, t);
      A.ico(0.58, 2.6, 0.28, 0.84, c3, 0.8, t + 1);
      A.ico(-0.52, 2.7, -0.25, 0.8, cTop, 0.82, t + 2);
      A.ico(0.12, 3.55, -0.1, 0.76, cTop, 0.78, t + 3);
    } else {
      A.cone(0, 1.75, 0, 1.35, 1.8, c1); A.cone(0, 2.9, 0, 1.05, 1.65, c2); A.cone(0, 3.95, 0, 0.72, 1.45, c3);
    }
  }
  return A.merge(A.s);
}
/** list [x, y, z, s, ry, loại] → mảng InstancedMesh (mỗi loại 1 lần vẽ, không đổ bóng); thân cây thêm vòng chặn vào ctx.colliders. */
export function treeLayer(list, name, ctx) {
  const out = [], by = {};
  for (const it of list) (by[it[5]] = by[it[5]] || []).push(it);
  for (const t in by) {
    const L = by[t], bush = TREE[t][3] === 'bush';
    const im = new THREE.InstancedMesh(treeGeo(+t), matV(), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    L.forEach(([x, y, z, s, ry], i) => {
      e.set(0, ry, 0); q.setFromEuler(e); im.setMatrixAt(i, m.compose(p.set(x, y, z), q, sc.set(s, s, s)));
      if (!bush && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.45 * s });
    });
    im.instanceMatrix.needsUpdate = true;
    im.name = name + (bush ? '-grass-bush-' : '-trees-') + t;
    im.castShadow = false; im.receiveShadow = true; im.userData.itemR = bush ? 1.5 : 3.2;
    if (bush) im.userData.noCollide = true;
    im.computeBoundingSphere(); out.push(im);
  }
  return out;
}
/** Rải n cây/bụi (seed) trong khung [x0,z0,x1,z1], tránh vật có sẵn + ok(x, z). */
export function scatterTrees(P, R, reg, n, r, types, H, ok = () => true, tries = 4000) {
  const out = [];
  for (let t = 0; t < tries && out.length < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]);
    if (!ok(x, z) || !P.take(x, z, r)) continue;
    const ty = types[Math.floor(R() * types.length)], bush = TREE[ty][3] === 'bush';
    out.push([x, H(x, z) - 0.03, z, bush ? 0.8 + R() * 0.65 : 0.85 + R() * 0.45, R() * 6.28, ty]);
  }
  return out;
}
/** Mảng cỏ tươi dày 2,5 cm (polygonOffset) rải ở chỗ trống trên bãi cỏ. */
export function grassPatches(A, P, R, reg, n, H, rMin, rMax, cols = ['grass', 'meadow', 'grassD'], ok = () => true) {
  let c = 0;
  for (let t = 0; t < n * 16 && c < n; t++) {
    const x = reg[0] + R() * (reg[2] - reg[0]), z = reg[1] + R() * (reg[3] - reg[1]), r = rMin + R() * (rMax - rMin);
    if (!ok(x, z) || !P.free(x, z, r * 0.65)) continue;
    let y = H(x, z);
    for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) y = Math.max(y, H(x + dx * 0.75, z + dz * 0.75));
    if (y - H(x, z) > 0.45) continue;
    A.pad(x, y + 0.005 + (c % 3) * 0.004, z, r * 2, r * 2 * (0.72 + R() * 0.28), cols[c % cols.length], R() * 3.14, true);
    c++;
  }
  A.n.grass = (A.n.grass || 0) + c;
  return c;
}

/** Gói thành group '<khu>-detail' (lưới tĩnh + viền + phát sáng + gạch + cỏ + cây InstancedMesh), đăng ký hộp va chạm và đưa vào root. */
export function finish(root, name, A, tuftList, ctx, extra = []) {
  const g = A.build(name); ctx.boxes = ctx.boxes || []; for (const b of A.solids) ctx.boxes.push(b); g.userData.solids = A.solids.length;
  const t = tuftMesh(tuftList, name); if (t) g.add(t); g.userData.tufts = tuftList.length;
  for (const o of extra) g.add(o);
  root.add(g); return g;
}
