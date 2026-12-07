// detail/kit-n3.js — BỘ DỰNG LỚP CHI TIẾT ĐỢT 2 (nhóm N3): gom vật thêm vào khối gộp tô màu đỉnh + InstancedMesh
//   solid (đặc, có va chạm) · soft (cỏ, hoa, san hô, sao biển: đi xuyên) · canopy (tán cây, mái che: đổ bóng, không va chạm)
//   ground (mảng mặt đất / bọt sóng polygonOffset, không va chạm) · glow (đèn) · cloth (vải, buồm, cờ: 2 mặt)
//   + InstancedMesh: bush, palm (trunk + canopy), pine (trunk + canopy) → mỗi khu ≤ 11 lần vẽ (trần ≤ 21; ?low = +0).
// Dùng:  const k = new Detail('lang-noi', seed); ... const g = k.finish(root);   // '<khu>-detail', userData.detail = true
import * as THREE from 'three';
import { PAL, shade, mat, matV } from '../standard.js';
import { toon } from '../style.js';
import { CFG } from '../config.js';

export const PHI = (1 + Math.sqrt(5)) / 2, TAU = Math.PI * 2;
export const sd = n => { let s = (n * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ----- màu: toàn bộ lấy từ PAL (mỗi tên = hex) -----
const h = n => PAL[n].hex, sh = (n, k) => '#' + shade(n, k).getHexString();
export const COL = {
  wood: h('wood'), woodD: h('woodD'), woodL: sh('wood', PHI * 0.75), woodAmber: sh('wood', 1.15), rope: h('stoneCreamD'), cream: h('stoneCream'), creamL: h('stoneCreamL'),
  stone: h('stoneWarm'), stoneL: h('stoneWarmL'), stoneD: h('stoneWarmD'), rock: h('rockSea'), rockL: h('rock'), rockM: sh('rockSea', 1 / PHI ** 0.5),
  iron: h('iron'), ironL: h('ironL'), ironD: sh('iron', 1 / PHI), brass: h('brass'), glow: h('lampGlow'),
  red: h('rubikR'), blue: h('rubikB'), green: h('rubikG'), yellow: h('rubikY'), orange: h('rubikO'), white: h('rubikW'), pink: h('flowerPink'),
  redF: h('flowerRed'), yellowF: h('flowerYellow'), whiteF: h('flowerWhite'),
  grass: h('grass'), grassL: sh('grass', 1.12), grassD: h('grassD'), meadow: h('meadow'), leaf: h('leaf'), leafD: h('leafD'), forest: h('forest'), teal: h('shutter'), tealD: h('shutterD'),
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
    this.name = name; this.rnd = sd(seed); this.A = { solid: new Acc(), soft: new Acc(), canopy: new Acc(), ground: new Acc(), glow: new Acc(), cloth: new Acc() }; this.cur = 'solid';
    this.M = new THREE.Matrix4(); this.stack = []; this.items = {}; this.bushes = []; this.palms = []; this.pines = [];
  }
  count(key, n = 1) { this.items[key] = (this.items[key] || 0) + n; }
  /** mảng mặt đất bám địa hình (nhiều vòng đồng tâm để ôm dốc cong, polygonOffset) trong khối ground */
  patch(cx, cz, rx, rz, col, hf, seg = 10, ry = 0, dy = 0.025, rings = 2) {
    const cr = Math.cos(ry), sr = Math.sin(ry), cy = (hf ? hf(cx, cz) : 0) + dy, ringPts = [];
    for (let rk = 1; rk <= rings; rk++) {
      const f = rk / rings, pts = [];
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, lx = Math.cos(a) * rx * f, lz = Math.sin(a) * rz * f;
        const px = cx + lx * cr - lz * sr, pz = cz + lx * sr + lz * cr;
        pts.push([px, (hf ? hf(px, pz) : 0) + dy, pz]);
      }
      ringPts.push(pts);
    }
    this.in('ground', () => {
      const r0 = ringPts[0];
      for (let i = 0; i < seg; i++) this.tri3([cx, cy, cz], r0[(i + 1) % seg], r0[i], col);
      for (let rk = 1; rk < rings; rk++) {
        const a = ringPts[rk - 1], b = ringPts[rk];
        for (let i = 0; i < seg; i++) {
          const j = (i + 1) % seg;
          this.tri3(a[i], a[j], b[j], col); this.tri3(a[i], b[j], b[i], col);
        }
      }
    });
  }
  /** thêm bụi cây vào InstancedMesh của khu: [x, y, z, s, ry, col] */
  bush(x, y, z, s = 1, ry = this.rnd() * TAU, col = this.rnd() < 0.5 ? COL.leaf : COL.grass) {
    this.count('bui'); this.bushes.push([x, y, z, s, ry, col]);
  }
  /** thêm dừa vào InstancedMesh (thân + tán tách riêng): [x, y, z, s, ry, col] */
  palmInst(x, y, z, s = 1, ry = this.rnd() * TAU, col = COL.leaf) {
    this.count('dua'); this.palms.push([x, y, z, s, ry, col]);
  }
  /** thêm thông vào InstancedMesh (thân + tán tách riêng): [x, y, z, s, ry, col] */
  pineInst(x, y, z, s = 1, ry = this.rnd() * TAU, col = COL.leaf) {
    this.count('thong'); this.pines.push([x, y, z, s, ry, col]);
  }
  /** dải bọt sóng trắng uốn lượn trên mặt nước (nằm trong ground, không va chạm) */
  foamArc(cx, cz, rx, rz, a0, a1, w = 0.75, seg = 10, y = 0.11, col = COL.white) {
    this.in('ground', () => {
      const n = Math.max(2, seg);
      for (let i = 0; i < n; i++) {
        const t0 = a0 + (a1 - a0) * (i / n), t1 = a0 + (a1 - a0) * ((i + 1) / n);
        const w0 = w * (0.45 + 0.55 * Math.sin(i / n * Math.PI)), w1 = w * (0.45 + 0.55 * Math.sin((i + 1) / n * Math.PI));
        const p0 = [cx + Math.cos(t0) * (rx - w0 * 0.3), y, cz + Math.sin(t0) * (rz - w0 * 0.3)];
        const p1 = [cx + Math.cos(t0) * (rx + w0 * 0.7), y, cz + Math.sin(t0) * (rz + w0 * 0.7)];
        const p2 = [cx + Math.cos(t1) * (rx + w1 * 0.7), y, cz + Math.sin(t1) * (rz + w1 * 0.7)];
        const p3 = [cx + Math.cos(t1) * (rx - w1 * 0.3), y, cz + Math.sin(t1) * (rz - w1 * 0.3)];
        this.tri3(p0, p2, p1, col); this.tri3(p0, p3, p2, col);
      }
    });
  }
  /** vòng bọt sóng quanh đảo / mỏm đá theo hàm bán kính rFn(a) */
  foamRing(cx, cz, rFn, seg = 24, w = 0.85, y = 0.11, col = COL.white) {
    this.in('ground', () => {
      for (let i = 0; i < seg; i++) {
        const t0 = i / seg * TAU, t1 = (i + 1) / seg * TAU, r0 = rFn(t0), r1 = rFn(t1);
        const p0 = [cx + Math.cos(t0) * (r0 - w * 0.2), y, cz + Math.sin(t0) * (r0 - w * 0.2)];
        const p1 = [cx + Math.cos(t0) * (r0 + w * 0.8), y, cz + Math.sin(t0) * (r0 + w * 0.8)];
        const p2 = [cx + Math.cos(t1) * (r1 + w * 0.8), y, cz + Math.sin(t1) * (r1 + w * 0.8)];
        const p3 = [cx + Math.cos(t1) * (r1 - w * 0.2), y, cz + Math.sin(t1) * (r1 - w * 0.2)];
        this.tri3(p0, p2, p1, col); this.tri3(p0, p3, p2, col);
      }
    });
  }
  /** mái che / viền màu phủ ngoài mái vòm trắng có sẵn (trong canopy, không va chạm, chừa cửa sổ phía trước ryFront) */
  domeCap(x, y, z, r, sy, ryFront, col, trimCol = COL.white) {
    this.count('mai-vom');
    this.frame(x, y, z, ryFront, () => {
      const seg = 16, r0 = r + 0.18, h = r * sy * 1.04;
      this.in('canopy', () => {
        // chóp vòm phủ kín 360° (đồng bộ 16 múi với domeHome) + thân vòm chừa mặt kính trước ±0.76 rad
        const ring = (th0, th1, c, frontSkip) => {
          for (let i = 0; i < seg; i++) {
            const a0 = (i / seg - 0.5) * TAU, a1 = ((i + 1) / seg - 0.5) * TAU, am = (a0 + a1) / 2;
            if (frontSkip && Math.abs(am) < 0.76) continue;
            const pt = (a, th, rr = r0) => [Math.sin(a) * Math.sin(th) * rr, Math.cos(th) * h * (rr / r0), Math.cos(a) * Math.sin(th) * rr];
            const A = pt(a0, th0), B = pt(a1, th0), C = pt(a1, th1), D = pt(a0, th1);
            this.tri3(A, C, B, c); this.tri3(A, D, C, c);
          }
        };
        ring(0.02, 0.24 * Math.PI, col, false);
        ring(0.24 * Math.PI, 0.44 * Math.PI, col, true);
        ring(0.44 * Math.PI, 0.48 * Math.PI, trimCol, true);
        // gờ diềm nổi bao quanh chân mái (chừa cửa ±0.76 rad)
        for (let i = 0; i < seg; i++) {
          const a0 = (i / seg - 0.5) * TAU, a1 = ((i + 1) / seg - 0.5) * TAU, am = (a0 + a1) / 2;
          if (Math.abs(am) < 0.76) continue;
          const R1 = r + 0.18, R2 = r + 0.4, y0 = h * Math.cos(0.47 * Math.PI);
          this.quad([Math.sin(a0) * R1, y0 + 0.12, Math.cos(a0) * R1], [Math.sin(a0) * R2, y0 - 0.08, Math.cos(a0) * R2], [Math.sin(a1) * R2, y0 - 0.08, Math.cos(a1) * R2], [Math.sin(a1) * R1, y0 + 0.12, Math.cos(a1) * R1], col);
        }
        // chóp nóc màu + cột cờ nhỏ
        this.cyl(0, h - 0.05, 0, r * 0.25, 0.26, col, 10, r * 0.22);
        this.cyl(0, h + 0.2, 0, 0.04, 1.35, COL.woodD, 5);
        this.ball(0, h + 1.56, 0, 0.08, COL.brass, 1, 1, 1, 5);
      });
      this.in('cloth', () => {
        // mái hiên cửa trước + lá cờ đỉnh vòm
        this.quad([-0.95, h * 0.6, r * 0.75], [0.95, h * 0.6, r * 0.75], [1.1, h * 0.46, r * 1.15], [-1.1, h * 0.46, r * 1.15], col);
        this.tri3([0.03, h + 1.52, 0], [0.03, h + 1.0, 0], [0.03, h + 1.26, -0.88], col);
      });
    });
  }
  /** thuyền kayak nhiều màu + mái chèo (soft để không vướng va chạm khi ở sát mặt nước) */
  kayak(x, y, z, ry, hull = COL.yellow, accent = COL.red) {
    this.count('kayak');
    this.frame(x, y, z, ry, () => {
      this.in('soft', () => {
        this.box(0, 0.1, 0, 0.64, 0.22, 2.0, hull);
        this.cone(0, 0.1, 1.0, 0.34, 0.75, hull, 4, 0, Math.PI / 2, 0);
        this.cone(0, 0.1, -1.0, 0.34, 0.75, hull, 4, Math.PI, Math.PI / 2, 0);
        this.box(0, 0.23, 0, 0.56, 0.06, 1.15, accent);
        this.box(0, 0.25, 0, 0.42, 0.06, 0.65, COL.woodD);
        this.bar([-0.85, 0.28, -0.15], [0.85, 0.28, 0.15], 0.045, COL.woodD);
        this.box(-0.92, 0.28, -0.17, 0.28, 0.03, 0.16, COL.white, 0.2);
        this.box(0.92, 0.28, 0.17, 0.28, 0.03, 0.16, COL.white, 0.2);
      });
    });
  }
  /** ca nô du lịch nhỏ (có kính lái & dải sọc màu) */
  speedboat(x, y, z, ry, len = 3.8, hull = COL.white, accent = COL.blue) {
    this.count('thuyen');
    this.frame(x, y, z, ry, () => {
      this.in('soft', () => {
        const w = len * 0.42;
        this.box(0, 0.18, -0.2, w, 0.55, len * 0.68, hull);
        this.cone(0, 0.18, len * 0.24, w * 0.52, len * 0.36, hull, 4, 0, Math.PI / 2, 0);
        this.box(0, 0.46, -0.1, w + 0.04, 0.1, len * 0.72, accent);
        this.box(0, 0.62, 0.22, w * 0.78, 0.36, 0.12, COL.glass, 0, -0.35, 0);
        this.box(0, 0.52, -0.5, w * 0.72, 0.16, 0.55, COL.woodL);
      });
    });
  }
  /** thuyền cá neo bến (có mui gỗ, cột cờ, sọt cá) */
  fishingBoat(x, y, z, ry, len = 4.6, hull = COL.blue, cabin = COL.creamL, accent = COL.red) {
    this.count('thuyen');
    this.frame(x, y, z, ry, () => {
      this.in('soft', () => {
        const w = len * 0.46;
        this.box(0, 0.2, -0.2, w, 0.72, len * 0.72, hull);
        this.cone(0, 0.24, len * 0.25, w * 0.56, len * 0.36, hull, 4, 0, Math.PI / 2, 0);
        this.box(0, 0.58, -0.15, w + 0.08, 0.12, len * 0.74, accent);
        this.box(0, 0.68, -0.15, w * 0.86, 0.08, len * 0.64, COL.wood);
        this.box(0, 1.18, -0.65, w * 0.68, 0.94, len * 0.28, cabin);
        this.box(0, 1.68, -0.65, w * 0.76, 0.12, len * 0.32, accent);
        this.box(0, 1.26, -0.22, w * 0.52, 0.4, 0.08, COL.glass);
        this.cyl(0, 0.64, 0.72, 0.06, 2.5, COL.woodD, 5);
        this.cyl(0, 0.7, 0.22, 0.3, 0.32, COL.bamboo, 6, 0.36);
        this.box(-w * 0.24, 0.85, 0.42, 0.44, 0.36, 0.42, COL.woodL);
      });
      this.in('cloth', () => {
        this.tri3([0.02, 3.1, 0.72], [0.02, 2.55, 0.72], [0.02, 2.82, 0.05], accent);
      });
    });
  }
  /** hàng rào gỗ thấp bám địa hình (bỏ vào soft nếu chỉ trang trí ven vách, hoặc caller thêm collider) */
  fence(x0, z0, x1, z1, hf, h = 0.82, col = COL.wood, postCol = COL.woodD, step = 2.0, soft = true) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step));
    const draw = () => {
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = hf ? hf(x, z) : 0;
        this.cyl(x, y - 0.05, z, 0.06, h + 0.12, postCol, 5);
        if (i < n) {
          const t2 = (i + 1) / n, x2 = x0 + (x1 - x0) * t2, z2 = z0 + (z1 - z0) * t2, y2 = hf ? hf(x2, z2) : 0;
          this.bar([x, y + h * 0.45, z], [x2, y2 + h * 0.45, z2], 0.05, col);
          this.bar([x, y + h * 0.88, z], [x2, y2 + h * 0.88, z2], 0.055, col);
        }
      }
    };
    this.count('rao');
    if (soft) this.in('soft', draw); else draw();
  }
  /** luống hoa nhiều màu dày (soft) */
  flowerBed(cx, cz, rx, rz, hf, cols = [COL.yellowF, COL.redF, COL.pink, COL.whiteF], n = 14) {
    this.count('luong-hoa');
    const r = this.rnd;
    this.in('soft', () => {
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, q = Math.sqrt(r()), px = cx + Math.cos(a) * rx * q, pz = cz + Math.sin(a) * rz * q;
        const py = hf ? hf(px, pz) : 0, s = 0.55 + r() * 0.45;
        this.ico(px, py + 0.12 * s, pz, 0.24 * s, r() < 0.5 ? COL.grass : COL.leaf, 1.2, 0.6, 1.1, r() * 3);
        this.ball(px + (r() - 0.5) * 0.16, py + 0.28 * s, pz + (r() - 0.5) * 0.16, 0.13 * s, cols[i % cols.length], 1, 0.85, 1, 5);
      }
    });
  }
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
  /** tảng đá (mỏm nhẵn) + mũ rêu tuỳ chọn; đá nhỏ < 0,7 m vào soft để bước qua */
  rock(x, y, z, s = 1, col = COL.rock, moss = true, ry = this.rnd() * TAU) {
    this.count('da'); const r = this.rnd;
    const put = () => {
      const sy = s < 0.7 ? 0.62 + r() * 0.2 : Math.max(0.84, 0.8 + r() * 0.2);
      this.ico(x, y + s * 0.34, z, s * 0.62, col, 1.05 + r() * 0.3, sy, 0.95 + r() * 0.25, ry);
      if (r() < 0.55) this.ico(x + Math.cos(ry) * s * 0.65, y + s * 0.16, z - Math.sin(ry) * s * 0.65, s * 0.34, col, 1, Math.max(0.8, sy * 0.9), 1, ry + 1);
    };
    if (s < 0.7) this.in('soft', put); else put();
    if (moss) this.in('soft', () => this.ico(x, y + s * 0.58, z, s * 0.38, COL.leaf, 1.15, 0.28, 1.0, ry));
  }
  /** thông non nhiều tầng: thân đặc trong solid, tán lá trong canopy (đổ bóng, không vướng va chạm giả) */
  pine(x, y, z, hh = 4.2, w = 2.2, c1 = COL.leaf, c2 = COL.leafD) {
    this.count('thong'); const r = this.rnd, tr = Math.max(0.24, 0.14 * w), th = Math.max(1.35, hh * 0.38);
    this.cyl(x, y, z, tr, th, COL.woodD, 6, Math.max(0.16, tr * 0.65));
    const yBase = y + Math.max(0.95, hh * 0.28);
    this.in('canopy', () => {
      const t = 4; for (let i = 0; i < t; i++) { const f = i / t, rr = w / 2 * (1 - f * 0.66) * (0.92 + r() * 0.16), y0 = yBase + hh * f * 0.55, ch = hh * 0.34; this.cone(x, y0, z, rr, ch, i % 2 ? c2 : c1, 7, r() * 3); }
      this.cone(x, yBase + hh * 0.62, z, w * 0.15, hh * 0.18, c1, 6);
    });
  }
  /** cụm cỏ + hoa dại (soft) */
  tuft(x, y, z, s = 0.7, flowers = [COL.yellow, COL.white], blade = COL.grass) {
    this.count('co'); const r = this.rnd;
    this.in('soft', () => {
      this.ico(x, y + s * 0.14, z, s * 0.34, blade, 1.25, 0.55, 1.2, r() * 3);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r() * 0.5, q = s * 0.22; this.cone(x + Math.cos(a) * q, y, z + Math.sin(a) * q, s * 0.14, s * (0.36 + r() * 0.26), i % 2 ? blade : COL.grassL, 4, 0, Math.sin(a) * 0.28, Math.cos(a) * 0.28); }
      for (let i = 0; i < 4; i++) { const a = r() * TAU, q = s * (0.1 + r() * 0.3), fy = y + s * (0.38 + r() * 0.24); this.ball(x + Math.cos(a) * q, fy, z + Math.sin(a) * q, s * 0.16, flowers[i % flowers.length], 1, 0.85, 1, 5); }
    });
  }
  /** cọ/dừa: thân cong nghiêng lean (rad) hướng ry (solid), 7 tàu lá (canopy) */
  palm(x, y, z, hh = 4, lean = 0.22, ry = this.rnd() * TAU, leaf = COL.leaf, leaf2 = COL.leafD) {
    this.count('dua'); const r = this.rnd; let px = x, pz = z, py = y; const n = 4;
    for (let i = 0; i < n; i++) { const f = (i + 1) / n, nx = x + Math.sin(ry) * lean * hh * f * f, nz = z + Math.cos(ry) * lean * hh * f * f, ny = y + hh * f; this.bar([px, py, pz], [nx, ny, nz], 0.32 * (1 - f * 0.45), i % 2 ? COL.wood : COL.woodD); px = nx; py = ny; pz = nz; }
    this.in('canopy', () => {
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * 0.4, L = hh * (0.44 + r() * 0.12), tip = [px + Math.cos(a) * L, py - L * 0.36, pz + Math.sin(a) * L], mid = [px + Math.cos(a) * L * 0.5, py + L * 0.16, pz + Math.sin(a) * L * 0.5]; this.bar([px, py, pz], mid, 0.18, i % 2 ? leaf : leaf2, 0.06); this.bar(mid, tip, 0.15, i % 2 ? leaf : leaf2, 0.04); }
      this.ball(px, py - 0.12, pz, 0.2, COL.woodD, 1, 1, 1, 5);
    });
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
      this.in('soft', () => {
        this.box(0, 0.1, 0, w, 0.5, len * 0.75, hull); this.box(0, 0.12, len * 0.48, w * 0.5, 0.42, len * 0.3, hull, 0, 0, 0); this.cone(0, 0.1 - 0.25, len * 0.62, w * 0.3, len * 0.22, hull, 4, 0, Math.PI / 2, 0);
        this.box(0, 0.4, 0, w + 0.04, 0.08, len * 0.77, accent); this.box(0, 0.38, -len * 0.37, w - 0.2, 0.34, 0.2, COL.woodD); this.bx(-0.2, 0.2, 0.34, 0.4, -0.5, 0.5, COL.woodL);
        this.cyl(0, 0.4, len * 0.1, 0.05, len * 1.0, COL.woodD, 5);
      });
      this.in('cloth', () => { this.tri3([0.02, 0.62, len * 0.1 - 0.05], [0.02, len * 1.05, len * 0.1 - 0.05], [0.02, 0.62, -len * 0.42], sail); this.tri3([0.02, 0.62, len * 0.1 + 0.05], [0.02, len * 0.9, len * 0.1 + 0.05], [0.02, 0.5, len * 0.6], accent); this.tri3([0.02, len * 1.0, len * 0.1], [0.02, len * 1.1, len * 0.1 - 0.3], [0.02, len * 1.0, len * 0.1 - 0.6], COL.yellow); });
    });
  }
  /** hạt đá cuội nhỏ rải (soft): n viên quanh (x,z) bán kính r */
  pebbles(x, y, z, r, n, hf) { const rn = this.rnd; this.in('soft', () => { for (let i = 0; i < n; i++) { const a = rn() * TAU, q = Math.sqrt(rn()) * r, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, py = hf ? hf(px, pz) : y; this.ico(px, py + 0.05, pz, 0.1 + rn() * 0.12, rn() < 0.5 ? COL.stoneL : COL.rockL, 1.3, 0.6, 1, rn() * 3); } }); this.count('cuoi', n); }

  /** gom thành group: name + '-detail', userData.detail = true (chỉ group!), add vào root. Trả về group (kèm .stats). */
  finish(root, extra = {}) {
    const g = new THREE.Group(); g.name = this.name + '-detail'; g.userData.detail = true; g.userData.noCamOcc = false;
    const MOB = CFG.isMobile;
    if (MOB && this.A.canopy.p.length) {   // trên điện thoại cả soft và canopy đều tắt bóng & không va chạm → gộp bớt 1 draw call
      const S = this.A.soft, C = this.A.canopy;
      S.p.push(...C.p); S.n.push(...C.n); S.c.push(...C.c); S.tris += C.tris;
      C.p.length = C.n.length = C.c.length = C.tris = 0;
    }
    const mk = (key, nm, material, cast, noCol = false) => {
      const A = this.A[key]; if (!A.p.length) return null; const m = new THREE.Mesh(A.geometry(), material); m.name = `${this.name}-detail-${nm}`;
      m.castShadow = cast && !MOB; m.receiveShadow = key !== 'glow'; if (noCol) m.userData.noCollide = true; g.add(m); return m;
    };
    mk('solid', 'solid', matV(), true);
    mk('soft', 'grass-soft', matV(), false, true);
    mk('canopy', 'canopy', matV(), true, true);
    mk('ground', 'ground', toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), false, true);
    mk('glow', 'lamp', mat('lampGlow'), false, true);
    mk('cloth', 'cloth', toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), false, true);
    let instTris = 0;
    const mkInst = (list, buildFn, nm, noCol, useColor = true, cast = true, itemR = 0) => {
      if (!list.length) return;
      const ba = new Acc();
      const put = (key, col, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
        _l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
        _n3.getNormalMatrix(_l); ba.put(base(key, MAKE[key] || (() => MAKE[key.replace(/\d+$/, '')](+key.match(/\d+$/)[0]))), _l, _n3, col);
      };
      const putG = (geoKey, maker, col, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
        _l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
        _n3.getNormalMatrix(_l); ba.put(base(geoKey, maker), _l, _n3, col);
      };
      buildFn(put, putG, ba);
      const im = new THREE.InstancedMesh(ba.geometry(), matV(), list.length);
      im.name = `${this.name}-detail-${nm}`; im.castShadow = cast && !MOB; im.receiveShadow = true;
      if (noCol) im.userData.noCollide = true;
      if (itemR > 0) im.userData.itemR = itemR;
      const o = new THREE.Object3D();
      list.forEach(([x, y, z, s, ry, col], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (useColor && col) im.setColorAt(i, _c.set(col)); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere();
      g.add(im); instTris += ba.tris * list.length;
    };
    mkInst(this.bushes, (put) => {
      put('ico', '#f4f4f4', 0, 0.34, 0, 0.56, 0.4, 0.56);
      put('ico', '#e6e6e6', 0.34, 0.24, 0.16, 0.38, 0.3, 0.38);
      put('ico', '#e6e6e6', -0.32, 0.25, -0.18, 0.38, 0.3, 0.38);
      put('ico', '#ffffff', 0.04, 0.54, -0.04, 0.34, 0.3, 0.34);
    }, 'bush', true, true, false, 1.1);
    mkInst(this.palms, (put, putG) => {
      // thân dừa mảnh cong duyên dáng 5 đốt thuôn dần, màu gỗ vàng ấm đúng concept (thẳng ở gốc tránh kẹt va chạm)
      const segs = 5, H = 4.6, lean = 1.05, c1 = sh('wood', 1.38), c2 = COL.woodL;
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs, f1 = (i + 1) / segs;
        const z0 = lean * f0 * f0, y0 = H * f0, z1 = lean * f1 * f1, y1 = H * f1;
        const dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dy, dz), tilt = Math.atan2(dz, dy);
        const rBot = 0.14 * (1 - f0 * 0.34), rTop = 0.14 * (1 - f1 * 0.36);
        putG('cyt6:' + (rTop / rBot).toFixed(2), () => new THREE.CylinderGeometry(rTop / rBot, 1, 1, 6).translate(0, 0.5, 0),
          i % 2 ? c1 : c2, 0, y0, z0, rBot, L * 1.06, rBot, 0, tilt, 0);
      }
    }, 'palm-trunk', false, false, false, 2.8);
    mkInst(this.palms, (put, putG) => {
      // 7 tàu lá dừa bản rộng 3 đốt vát nhọn đầy đặn (sáng rõ từ trên cao & mặt đất) + chùm dừa nhỏ
      const px = 0, py = 4.55, pz = 1.05;
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU, L = 2.05, tone = i % 2 ? '#ffffff' : '#f2f8ec';
        put('box', tone, px + Math.sin(a) * 0.4, py + 0.2, pz + Math.cos(a) * 0.4, 0.44, 0.09, L * 0.42, a, -0.32, 0);
        put('box', tone, px + Math.sin(a) * 1.08, py + 0.16, pz + Math.cos(a) * 1.08, 0.62, 0.085, L * 0.44, a, 0.2, 0);
        put('box', '#e6f2de', px + Math.sin(a) * 1.72, py - 0.28, pz + Math.cos(a) * 1.72, 0.34, 0.065, L * 0.42, a, 0.72, 0);
      }
      putG('sph5', MAKE.sph(5), '#ffffff', px, py + 0.04, pz, 0.26, 0.2, 0.26);
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + 0.4;
        putG('sph5', MAKE.sph(5), COL.woodD, px + Math.sin(a) * 0.18, py - 0.14, pz + Math.cos(a) * 0.18, 0.11, 0.12, 0.11);
      }
    }, 'palm-canopy', true, true, true, 2.8);
    mkInst(this.pines, (put, putG) => {
      putG('cyl6', MAKE.cyl(6), COL.woodD, 0, 0, 0, 0.22, 1.65, 0.22);
    }, 'pine-trunk', false, false, false, 2.6);
    mkInst(this.pines, (put, putG) => {
      const coneSoft = () => {
        const g = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), nr = g.attributes.normal;
        for (let i = 0; i < nr.count; i++) if (nr.getY(i) < -0.5) nr.setY(i, -0.2);   // tránh đáy nón đen kịt khi nhìn ngang/trên
        return g;
      };
      for (let i = 0; i < 4; i++) {
        const f = i / 4, rr = 1.72 * (1 - f * 0.54), y0 = 1.05 + f * 2.55, ch = 1.82;
        putG('cone7-soft', coneSoft, i % 2 ? '#f3f8ef' : '#ffffff', 0, y0, 0, rr, ch, rr, i * 0.45, 0, 0);
      }
      putG('cone6-soft', () => { const g = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) if (nr.getY(i) < -0.5) nr.setY(i, -0.2); return g; }, '#ffffff', 0, 3.85, 0, 0.54, 0.95, 0.54);
    }, 'pine-canopy', true, true, true, 2.6);
    g.userData.stats = { tris: Object.values(this.A).reduce((s, a) => s + a.tris, 0) + instTris, items: this.items, meshes: g.children.length, ...extra };
    if (root) root.add(g); return g;
  }
}
