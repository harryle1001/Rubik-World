// detail/lib.js — BỘ DỰNG LỚP CHI TIẾT ĐỢT 2 (dùng chung cho mọi khu): gom mọi vật thêm vào 4 khối gộp tô màu đỉnh
//   solid (đặc, có va chạm) · soft (cỏ, hoa, san hô, sao biển: đi xuyên, tên có "grass" nên collide.js bỏ qua) · glow (đèn) · cloth (vải, buồm: 2 mặt)
// → mỗi khu ≤ 4 lần vẽ cho cả lớp. Màu theo PAL (standard.js); sáng/tối hơn bằng shade(tên, φ^±n). Seed cố định (seeded). Số đo theo φ.
// Dùng:  const k = new Detail('lang-noi'); k.box(...); k.lamp(...); const g = k.finish(root);   // g: THREE.Group 'lang-noi-detail', userData.detail = true
import * as THREE from 'three';
import { PAL, shade, mat, matV } from '../standard.js';
import { toon } from '../style.js';
import { CFG } from '../config.js';

export const PHI = (1 + Math.sqrt(5)) / 2, TAU = Math.PI * 2;
export const sd = n => { let s = (n * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ----- màu: toàn bộ lấy từ PAL (mỗi tên = hex) -----
const h = n => PAL[n].hex, sh = (n, k) => '#' + shade(n, k).getHexString();
export const COL = {
  wood: h('wood'), woodD: h('woodD'), woodL: sh('wood', PHI * 0.75), rope: h('stoneCreamD'), cream: h('stoneCream'), creamL: h('stoneCreamL'),
  stone: h('stoneWarm'), stoneL: h('stoneWarmL'), stoneD: h('stoneWarmD'), rock: h('rockSea'), rockL: h('rock'), rockM: sh('rockSea', 1 / PHI ** 0.5),
  iron: h('iron'), ironL: h('ironL'), brass: h('brass'), glow: h('lampGlow'),
  red: h('rubikR'), blue: h('rubikB'), green: h('rubikG'), yellow: h('rubikY'), orange: h('rubikO'), white: h('rubikW'), pink: h('flowerPink'),
  grass: h('grass'), grassD: h('grassD'), leaf: h('leaf'), leafD: h('leafD'), forest: h('forest'), teal: h('shutter'), tealD: h('shutterD'),
  sand: h('sand'), sandWet: h('sandWet'), soil: h('soil'), roof: h('roof'), roofL: h('roofL'), roofD: h('roofD'), glass: h('glass'),
  bamboo: sh('sand', 0.82), straw: sh('sand', 0.72), purple: '#' + new THREE.Color(PAL.rubikB.hex).lerp(new THREE.Color(PAL.flowerPink.hex), 0.55).getHexString(),
};

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3();
const BASE = new Map();   // hình gốc đơn vị, không chỉ mục: { p, n } (Float32Array)
function base(key, make) {
  let b = BASE.get(key); if (b) return b;
  let g = make(); if (g.index) g = g.toNonIndexed(); g.computeVertexNormals && !g.attributes.normal && g.computeVertexNormals();
  b = { p: g.attributes.position.array, n: g.attributes.normal.array }; g.dispose(); BASE.set(key, b); return b;
}
const MAKE = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  cyl: seg => () => new THREE.CylinderGeometry(1, 1, 1, seg).translate(0, 0.5, 0),
  cone: seg => () => new THREE.ConeGeometry(1, 1, seg).translate(0, 0.5, 0),
  sph: seg => () => new THREE.SphereGeometry(1, seg, Math.max(3, seg >> 1)),
  ico: () => new THREE.IcosahedronGeometry(1, 0),
  oct: () => new THREE.OctahedronGeometry(1, 0),
  tor: seg => () => new THREE.TorusGeometry(1, 0.28, 4, seg).rotateX(Math.PI / 2),
};

class Acc {
  constructor() { this.p = []; this.n = []; this.c = []; this.tris = 0; }
  put(b, M, N, col) {
    for (let i = 0; i < 16; i++) if (!Number.isFinite(M.elements[i])) { if (!Acc.warned) { Acc.warned = 1; console.warn('detail/lib: toạ độ NaN, bỏ vật', (new Error().stack || '').split(String.fromCharCode(10)).slice(2, 5).join(' | ')); } return; }
    _c.set(col); const P = b.p, Nn = b.n, cnt = P.length / 3;
    for (let i = 0; i < cnt; i++) {
      _v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z);
      _s.set(Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]).applyMatrix3(N).normalize(); this.n.push(_s.x, _s.y, _s.z);
      this.c.push(_c.r, _c.g, _c.b);
    }
    this.tris += cnt / 3;
  }
  tri(a, b, c, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; _c.set(col);
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); } this.tris++;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

export class Detail {
  /** name: tên khu (group = name + '-detail') · seed: số nguyên cố định */
  constructor(name, seed = 1) {
    this.name = name; this.rnd = sd(seed); this.A = { solid: new Acc(), soft: new Acc(), glow: new Acc(), cloth: new Acc() }; this.cur = 'solid';
    this.M = new THREE.Matrix4(); this.stack = []; this.items = {};
  }
  count(key, n = 1) { this.items[key] = (this.items[key] || 0) + n; }
  /** đổi hệ toạ độ cục bộ (x, y, z, ry, tỉ lệ) cho mọi thứ vẽ trong fn */
  frame(x, y, z, ry, fn, s = 1) { this.stack.push(this.M.clone()); _l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s)); this.M.multiply(_l); fn(); this.M.copy(this.stack.pop()); }
  /** chọn khối gộp cho mọi thứ vẽ trong fn */
  in(which, fn) { const o = this.cur; this.cur = which; fn(); this.cur = o; }
  _add(b, col, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    _l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz)); _m.multiplyMatrices(this.M, _l); _n3.getNormalMatrix(_m);
    this.A[this.cur].put(b, _m, _n3, col);
  }
  // ----- hình cơ bản (mét) -----
  /** hộp tâm (cx,cy,cz), rộng w, cao h, sâu d */
  box(cx, cy, cz, w, hh, d, col, ry = 0, rx = 0, rz = 0) { this._add(base('box', MAKE.box), col, cx, cy, cz, w, hh, d, ry, rx, rz); }
  /** hộp theo khoảng [x0,x1]×[y0,y1]×[z0,z1] */
  bx(x0, x1, y0, y1, z0, z1, col) { this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col); }
  /** trụ: đáy ở y0, cao hh, bán kính r (rTop ở đỉnh) */
  cyl(x, y0, z, r, hh, col, seg = 6, rTop = r, ry = 0, rx = 0, rz = 0) {
    if (rTop === r) this._add(base('cyl' + seg, MAKE.cyl(seg)), col, x, y0, z, r, hh, r, ry, rx, rz);
    else { const key = 'cyt' + seg + ':' + (rTop / r).toFixed(2); this._add(base(key, () => new THREE.CylinderGeometry(rTop / r, 1, 1, seg).translate(0, 0.5, 0)), col, x, y0, z, r, hh, r, ry, rx, rz); }
  }
  cone(x, y0, z, r, hh, col, seg = 6, ry = 0, rx = 0, rz = 0) { this._add(base('cone' + seg, MAKE.cone(seg)), col, x, y0, z, r, hh, r, ry, rx, rz); }
  ball(x, y, z, r, col, sx = 1, sy = 1, sz = 1, seg = 6) { this._add(base('sph' + seg, MAKE.sph(seg)), col, x, y, z, r * sx, r * sy, r * sz); }
  ico(x, y, z, r, col, sx = 1, sy = 1, sz = 1, ry = 0) { this._add(base('ico', MAKE.ico), col, x, y, z, r * sx, r * sy, r * sz, ry); }
  oct(x, y, z, r, col, sx = 1, sy = 1, sz = 1, ry = 0) { this._add(base('oct', MAKE.oct), col, x, y, z, r * sx, r * sy, r * sz, ry); }
  ring(x, y, z, r, tube, col, seg = 10, ry = 0, rx = 0, rz = 0) { this._add(base('tor' + seg, MAKE.tor(seg)), col, x, y, z, r, tube / 0.28 * (1 / 1), r, ry, rx, rz); }
  /** thanh dày t đi từ A đến B (hộp xoay theo đoạn) */
  bar(a, b, t, col, t2 = t) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-6, hl = Math.hypot(dx, dz);
    this._add(base('box', MAKE.box), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t, t2, L, Math.atan2(dx, dz), -Math.atan2(dy, hl));
  }
  /** mặt phẳng 4 điểm (vải, buồm, bạt): luôn dùng cho khối cloth hoặc solid */
  quad(a, b, c, d, col) { const A = this.A[this.cur], T = p => { _v.set(p[0], p[1], p[2]).applyMatrix4(this.M); return [_v.x, _v.y, _v.z]; }; const pa = T(a), pb = T(b), pc = T(c), pd = T(d); A.tri(pa, pb, pc, col); A.tri(pa, pc, pd, col); }
  tri3(a, b, c, col) { const A = this.A[this.cur], T = p => { _v.set(p[0], p[1], p[2]).applyMatrix4(this.M); return [_v.x, _v.y, _v.z]; }; A.tri(T(a), T(b), T(c), col); }
  /** dây võng giữa A và B (độ võng sag), n đoạn; trả về các điểm */
  rope(a, b, sag, n, t, col) {
    const P = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]); }
    for (let i = 0; i < n; i++) this.bar(P[i], P[i + 1], t, col); return P;
  }
  // ----- vật dụng (mỗi hàm tự đếm vào this.items) -----
  /** cột đèn gỗ/sắt: cao hh, lồng đèn phát sáng ở đỉnh */
  lamp(x, y, z, hh = 2.6, { pole = COL.wood, cap = COL.woodD, bulb = COL.glow, arm = 0, ry = 0 } = {}) {
    this.count('den');
    this.cyl(x, y, z, 0.17, 0.18, cap, 6, 0.2); this.cyl(x, y, z, 0.075, hh, pole, 6, 0.06);
    if (arm) { const ax = x + Math.sin(ry) * arm, az = z + Math.cos(ry) * arm; this.bar([x, y + hh - 0.1, z], [ax, y + hh - 0.1, az], 0.07, cap); x = ax; z = az; }
    this.cyl(x, y + hh - 0.02, z, 0.2, 0.06, cap, 6); this.cone(x, y + hh + 0.34, z, 0.26, 0.2, cap, 6);
    this.in('glow', () => this.cyl(x, y + hh + 0.04, z, 0.12, 0.3, bulb, 6, 0.14));
  }
  /** cọc neo gỗ có dây thừng quấn cổ */
  bollard(x, y, z, hh = 0.9, col = COL.wood) {
    this.count('coc'); this.cyl(x, y, z, 0.2, hh, col, 7, 0.17); this.ball(x, y + hh, z, 0.18, col, 1, 0.7, 1, 6);
    this.cyl(x, y + hh * 0.66, z, 0.215, 0.1, COL.rope, 7, 0.215); this.cyl(x, y + hh * 0.5, z, 0.2, 0.07, COL.rope, 7, 0.2);
  }
  /** ghế dài gỗ: dài len, quay ry (mặt ghế hướng +z cục bộ sau xoay) */
  bench(x, y, z, ry, len = 1.8, col = COL.wood, leg = COL.woodD) {
    this.count('ghe');
    this.frame(x, y, z, ry, () => {
      this.box(0, 0.46, 0, len, 0.09, 0.5, col); this.box(0, 0.88, -0.24, len, 0.38, 0.07, col);
      for (const s of [-1, 1]) { this.box(s * (len / 2 - 0.14), 0.22, 0, 0.1, 0.44, 0.44, leg); this.box(s * (len / 2 - 0.14), 0.7, -0.24, 0.1, 0.42, 0.08, leg); }
    });
  }
  /** chậu hoa đá: w rộng, hoa theo bảng màu */
  planter(x, y, z, ry, w = 0.7, flowers = [COL.white, COL.green, COL.orange], rnd = this.rnd) {
    this.count('chau');
    this.frame(x, y, z, ry, () => {
      this.cyl(0, 0, 0, w / 2, w * 0.62, COL.stoneL, 8, w * 0.38); this.cyl(0, w * 0.6, 0, w * 0.44, 0.05, COL.soil, 8);
      this.in('soft', () => { this.ball(0, w * 0.74, 0, w * 0.4, COL.leaf, 1, 0.8, 1, 6); for (let i = 0; i < 5; i++) { const a = rnd() * TAU, r = rnd() * w * 0.28; this.ball(Math.cos(a) * r, w * 0.86 + rnd() * 0.12, Math.sin(a) * r, 0.1 + rnd() * 0.05, flowers[i % flowers.length], 1, 0.9, 1, 5); } });
    });
  }
  crate(x, y, z, ry, s = 0.6, col = COL.wood) { this.count('thung'); this.frame(x, y, z, ry, () => { this.box(0, s / 2, 0, s, s, s, col); for (const q of [-1, 1]) { this.box(q * s * 0.5, s / 2, 0, 0.05, s + 0.02, s * 0.9, COL.woodD); this.box(0, s / 2, q * s * 0.5, s * 0.9, s + 0.02, 0.05, COL.woodD); } }); }
  barrel(x, y, z, r = 0.34, hh = 0.8, col = COL.wood, band = COL.iron) { this.count('thung'); this.cyl(x, y, z, r, hh, col, 8, r * 0.88); this.cyl(x, y + hh * 0.22, z, r * 1.02, 0.07, band, 8, r * 1.02); this.cyl(x, y + hh * 0.72, z, r * 1.0, 0.07, band, 8, r * 1.0); }
  /** phao cứu sinh đỏ–trắng treo thẳng đứng (vòng 8 mảnh) dựa mặt phẳng quay ry */
  lifebuoy(x, y, z, ry, r = 0.33) {
    this.count('phao');
    this.frame(x, y, z, ry, () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.box(Math.cos(a) * r, Math.sin(a) * r, 0, r * 0.82, r * 0.34, 0.1, i % 2 ? COL.white : COL.red, 0, 0, a + Math.PI / 2); } });
  }
  /** biển chỉ dẫn: 2 cột + bảng + mái nhỏ, mặt bảng quay +z cục bộ */
  signpost(x, y, z, ry, w = 1.1, hh = 2.1, board = COL.blue, trim = COL.yellow) {
    this.count('bien');
    this.frame(x, y, z, ry, () => {
      for (const s of [-1, 1]) this.cyl(s * (w / 2 - 0.05), 0, 0, 0.07, hh, COL.woodD, 5);
      this.box(0, hh - 0.55, 0.03, w, 0.7, 0.1, COL.wood); this.box(0, hh - 0.55, 0.09, w - 0.14, 0.56, 0.04, board);
      this.box(0, hh - 0.55, 0.12, w * 0.6, 0.07, 0.03, trim); this.box(0, hh - 0.4, 0.12, w * 0.36, 0.07, 0.03, trim);
      this.box(0, hh + 0.04, 0, w + 0.2, 0.08, 0.34, COL.woodD, 0, -0.2); this.box(0, hh + 0.04, 0, w + 0.2, 0.08, 0.34, COL.woodD, 0, 0.2);
    });
  }
  /** ô che nắng sọc (n múi xen kẽ c1/c2), cán + mái nón; tilt = nghiêng */
  umbrella(x, y, z, r = 1.3, hh = 2.3, c1 = COL.red, c2 = COL.white, tilt = 0.08) {
    this.count('o');
    this.frame(x, y, z, 0, () => {
      this.cyl(0, 0, 0, 0.045, hh, COL.woodD, 5);
      const n = 8; this.in('cloth', () => { for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, ry = r * 0.12; const P = (a, rr, yy) => [Math.cos(a) * rr + Math.sin(tilt) * 0.2, yy, Math.sin(a) * rr]; const col = i % 2 ? c1 : c2; this.tri3(P(0, 0, hh + 0.38), P(a0, r, hh), P(a1, r, hh), col); void ry; } });
      this.ball(0, hh + 0.4, 0, 0.07, COL.brass, 1, 1, 1, 5);
    });
  }
  /** ghế nằm bãi biển (gỗ + vải) quay ry */
  lounger(x, y, z, ry, cloth = COL.blue) {
    this.count('ghenam');
    this.frame(x, y, z, ry, () => {
      this.box(0, 0.22, 0.2, 0.6, 0.06, 1.25, COL.wood); for (const s of [-1, 1]) { this.box(s * 0.3, 0.12, 0.5, 0.05, 0.24, 0.05, COL.woodD); this.box(s * 0.3, 0.12, -0.05, 0.05, 0.24, 0.05, COL.woodD); this.bar([s * 0.3, 0.24, -0.4], [s * 0.3, 0.72, -0.75], 0.05, COL.woodD); }
      this.box(0, 0.32, 0.2, 0.52, 0.06, 1.05, cloth); this.box(0, 0.52, -0.58, 0.52, 0.06, 0.62, cloth, 0, 0.7);
    });
  }
  /** tảng đá (mỏm nhẵn) + mũ rêu tuỳ chọn */
  rock(x, y, z, s = 1, col = COL.rock, moss = true, ry = this.rnd() * TAU) {
    this.count('da'); const r = this.rnd;
    this.ico(x, y + s * 0.3, z, s * 0.62, col, 1.1 + r() * 0.4, 0.62 + r() * 0.2, 0.95 + r() * 0.3, ry);
    if (r() < 0.6) this.ico(x + Math.cos(ry) * s * 0.7, y + s * 0.14, z - Math.sin(ry) * s * 0.7, s * 0.34, col, 1, 0.7, 1, ry + 1);
    if (moss) this.in('soft', () => this.ico(x, y + s * 0.56, z, s * 0.4, COL.leaf, 1.15, 0.28, 1.0, ry));
  }
  /** thông non nhiều tầng: h cao, tầng lá cone chồng nhau */
  pine(x, y, z, hh = 4.2, w = 2.2, c1 = COL.leaf, c2 = COL.leafD) {
    this.count('thong'); const r = this.rnd;
    this.cyl(x, y, z, 0.2 * w / 2.2 + 0.05, hh * 0.28, COL.woodD, 6, 0.14);
    const t = 4; for (let i = 0; i < t; i++) { const f = i / t, rr = w / 2 * (1 - f * 0.68) * (0.92 + r() * 0.16), y0 = y + hh * (0.2 + f * 0.6), ch = hh * 0.34; this.cone(x, y0, z, rr, ch, i % 2 ? c2 : c1, 7, r() * 3); }
    this.cone(x, y + hh * 0.86, z, w * 0.14, hh * 0.18, c1, 6);
  }
  /** cụm cỏ + hoa dại (soft) */
  tuft(x, y, z, s = 0.7, flowers = [COL.yellow, COL.white], blade = COL.grass) {
    this.count('co'); const r = this.rnd;
    this.in('soft', () => {
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), q = s * 0.22; this.cone(x + Math.cos(a) * q, y, z + Math.sin(a) * q, s * 0.1, s * (0.45 + r() * 0.4), i % 2 ? blade : COL.grassD, 3, 0, Math.sin(a) * 0.3, Math.cos(a) * 0.3); }
      for (let i = 0; i < 3; i++) { const a = r() * TAU, q = s * (0.1 + r() * 0.3), fy = y + s * (0.5 + r() * 0.35); this.cyl(x + Math.cos(a) * q, y, z + Math.sin(a) * q, 0.012, fy - y, COL.grassD, 3); this.oct(x + Math.cos(a) * q, fy, z + Math.sin(a) * q, s * 0.12, flowers[i % flowers.length]); }
    });
  }
  /** cọ/dừa: thân cong nghiêng lean (rad) hướng ry, 7 tàu lá */
  palm(x, y, z, hh = 4, lean = 0.22, ry = this.rnd() * TAU, leaf = COL.leaf, leaf2 = COL.leafD) {
    this.count('dua'); const r = this.rnd; let px = x, pz = z, py = y; const n = 4;
    for (let i = 0; i < n; i++) { const f = (i + 1) / n, nx = x + Math.sin(ry) * lean * hh * f * f, nz = z + Math.cos(ry) * lean * hh * f * f, ny = y + hh * f; this.bar([px, py, pz], [nx, ny, nz], 0.3 * (1 - f * 0.45), i % 2 ? COL.wood : COL.woodD); px = nx; py = ny; pz = nz; }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * 0.4, L = hh * (0.42 + r() * 0.12), tip = [px + Math.cos(a) * L, py - L * 0.36, pz + Math.sin(a) * L], mid = [px + Math.cos(a) * L * 0.5, py + L * 0.14, pz + Math.sin(a) * L * 0.5]; this.bar([px, py, pz], mid, 0.16, i % 2 ? leaf : leaf2, 0.05); this.bar(mid, tip, 0.14, i % 2 ? leaf : leaf2, 0.04); }
    this.ball(px, py - 0.12, pz, 0.2, COL.woodD, 1, 1, 1, 5);
  }
  /** dây cờ hội: dây võng + cờ tam giác (cloth) */
  bunting(a, b, sag = 0.7, n = 12, cols = [COL.red, COL.yellow, COL.blue, COL.green]) {
    this.count('day');
    const P = this.rope(a, b, sag, n, 0.035, COL.rope);
    this.in('cloth', () => { for (let i = 0; i < n; i++) { const p = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, (P[i][2] + P[i + 1][2]) / 2], dx = P[i + 1][0] - P[i][0], dz = P[i + 1][2] - P[i][2], l = Math.hypot(dx, dz) || 1, w = 0.17; this.tri3([p[0] - dx / l * w, p[1], p[2] - dz / l * w], [p[0] + dx / l * w, p[1], p[2] + dz / l * w], [p[0], p[1] - 0.4, p[2]], cols[i % cols.length]); } });
    return P;
  }
  /** dây đèn: dây võng + bóng phát sáng */
  stringLights(a, b, sag = 0.5, n = 10, col = COL.yellow, bulbs = [COL.yellow, COL.orange, COL.red]) {
    this.count('day');
    const P = this.rope(a, b, sag, n, 0.03, COL.iron);
    this.in('glow', () => { for (let i = 1; i < n; i++) this.ball(P[i][0], P[i][1] - 0.1, P[i][2], 0.11, bulbs[i % bulbs.length] || col, 1, 1.25, 1, 5); });
    return P;
  }
  /** thuyền buồm đồ chơi neo: thân (hộp thuôn), cột, buồm (cloth), cờ; dài ~ len */
  sailboat(x, y, z, ry, len = 3.2, hull = COL.white, accent = COL.red, sail = COL.white) {
    this.count('thuyen');
    this.frame(x, y, z, ry, () => {
      const w = len * 0.4;
      this.box(0, 0.1, 0, w, 0.5, len * 0.75, hull); this.box(0, 0.12, len * 0.48, w * 0.5, 0.42, len * 0.3, hull, 0, 0, 0); this.cone(0, 0.1 - 0.25, len * 0.62, w * 0.3, len * 0.22, hull, 4, 0, Math.PI / 2, 0);
      this.box(0, 0.4, 0, w + 0.04, 0.08, len * 0.77, accent); this.box(0, 0.38, -len * 0.37, w - 0.2, 0.34, 0.2, COL.woodD); this.bx(-0.2, 0.2, 0.34, 0.4, -0.5, 0.5, COL.woodL);
      this.cyl(0, 0.4, len * 0.1, 0.05, len * 1.0, COL.woodD, 5);
      this.in('cloth', () => { this.tri3([0.02, 0.62, len * 0.1 - 0.05], [0.02, len * 1.05, len * 0.1 - 0.05], [0.02, 0.62, -len * 0.42], sail); this.tri3([0.02, 0.62, len * 0.1 + 0.05], [0.02, len * 0.9, len * 0.1 + 0.05], [0.02, 0.5, len * 0.6], accent); this.tri3([0.02, len * 1.0, len * 0.1], [0.02, len * 1.1, len * 0.1 - 0.3], [0.02, len * 1.0, len * 0.1 - 0.6], COL.yellow); });
    });
  }
  /** hạt đá cuội nhỏ rải (soft): n viên quanh (x,z) bán kính r */
  pebbles(x, y, z, r, n, hf) { const rn = this.rnd; this.in('soft', () => { for (let i = 0; i < n; i++) { const a = rn() * TAU, q = Math.sqrt(rn()) * r, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, py = hf ? hf(px, pz) : y; this.ico(px, py + 0.05, pz, 0.1 + rn() * 0.12, rn() < 0.5 ? COL.stoneL : COL.rockL, 1.3, 0.6, 1, rn() * 3); } }); this.count('cuoi', n); }

  /** gom thành group: name + '-detail', userData.detail = true, 4 mesh; add vào root. Trả về group (kèm .stats). */
  finish(root, extra = {}) {
    const g = new THREE.Group(); g.name = this.name + '-detail'; g.userData.detail = true; g.userData.noCamOcc = false;
    const MOB = CFG.isMobile, mk = (key, nm, material, cast) => {
      const A = this.A[key]; if (!A.p.length) return null; const m = new THREE.Mesh(A.geometry(), material); m.name = `${this.name}-detail-${nm}`;
      m.castShadow = cast && !MOB; m.receiveShadow = key !== 'glow'; m.userData.detail = true; g.add(m); return m;
    };
    mk('solid', 'solid', matV(), true); mk('soft', 'grass-soft', matV(), false);
    mk('glow', 'lamp', mat('lampGlow'), false);
    const cm = mk('cloth', 'cloth', toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), true);
    if (cm) cm.name = `${this.name}-detail-cloth`;
    g.userData.stats = { tris: Object.values(this.A).reduce((s, a) => s + a.tris, 0), items: this.items, meshes: g.children.length, ...extra };
    if (root) root.add(g); return g;
  }
}
