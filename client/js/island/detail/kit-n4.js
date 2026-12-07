// academy/detail/kit.js — bộ dựng chung của LỚP CHI TIẾT đợt 2 nhóm N4 (Học viện Pha Lê).
// Mỗi khu = 1 Group '<khu>-detail' (userData.detail = true, hợp đồng detail-layer.js): khối tĩnh gộp 1 lưới tô màu đỉnh (1 lần vẽ)
// + khối phát sáng gộp 1 lưới (1 lần vẽ) + vài InstancedMesh cho vật lặp (itemR để perf.js cắt xa). Mục tiêu ≤ 6 lần vẽ mỗi khu.
// Số đo theo φ; ngẫu nhiên có hạt giống cố định (rng). Màu lấy từ PAL (sample/palette.js); riêng tinh thể phép thuật dùng tím/xanh của khu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../academy/geo.js';
import { PAL, matV } from '../standard.js';
import { GLOW_MATS } from '../decor.js';

export const PHI = 1.61803;
export const P = k => PAL[k].hex;
// màu phép thuật (tinh thể, nến): tím · xanh · đỏ · vàng · lục — cùng bảng với concept chi-tiet.json
export const MAGIC = { violet: '#b06bff', blue: '#6aa4ff', red: '#ff6a6a', gold: '#ffd23f', green: '#4fe08e', orange: '#ff9a3b', pink: '#ff9db5', ice: '#d8f2ff' };
export const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

let _glow = null;
const glowMat = () => _glow || (_glow = (m => { GLOW_MATS.push(m); return m; })(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Detail {
  /** name: '<khu>-detail'; (ox, oz): gốc nhóm trong thế giới — hình dựng theo toạ độ cục bộ (x − ox, z − oz) cho khỏi sai số số lớn */
  constructor(name, ox = 0, oz = 0) {
    this.g = new THREE.Group(); this.g.name = name; this.g.userData.detail = true; this.g.position.set(ox, 0, oz);
    this.s = new Batch(); this.glow = new Batch(); this.inst = []; this.rnd = rng(0x9e3779b9 ^ name.length * 2654435761);
    this.draws = 0;
  }
  /** dựng một cụm nhỏ bằng Batch riêng rồi đặt tại (x, y, z), xoay quanh trục đứng ry; glow = vào khối phát sáng */
  part(fn, x, y, z, ry = 0, glow = false) {
    const b = new Batch(); fn(b); if (!b.list.length) return this;
    const g = b.build(); if (ry) g.rotateY(ry); g.translate(x, y, z);
    (glow ? this.glow : this.s).list.push(g); return this;
  }
  /** thêm thẳng 1 hình đơn (đã có geometry), tô màu col */
  solid(geo, col, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) { this.s.add(geo, col, x, y, z, ry, rx, rz, sx, sy, sz); return this; }
  lit(geo, col, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) { this.glow.add(geo, col, x, y, z, ry, rx, rz, sx, sy, sz); return this; }
  /** vật lặp: geo tô màu đỉnh (Batch.build), items = [x, y, z, ry, scale, màu tint hex hoặc null].
   *  Đo thực tế: mỗi lưới thêm tốn 2–3 lần vẽ (khung chính + các lượt phụ của hậu kỳ) → vật lặp được NƯỚNG thẳng vào khối tĩnh/phát sáng (không InstancedMesh)
   *  để cả khu chỉ thêm tối đa 2 lưới. Màu tint nhân vào màu đỉnh (đỉnh trắng → đúng màu tint). */
  instanced(geo, items, { glow = false } = {}) {
    const into = glow ? this.glow : this.s, col = geo.attributes.color;
    for (const it of items) {
      const g = geo.clone(); _p.set(it[0], it[1], it[2]); _q.setFromEuler(_e.set(0, it[3] || 0, 0)); const k = it[4] == null ? 1 : it[4]; _s.set(k, k, k);
      g.applyMatrix4(_m.compose(_p, _q, _s));
      if (it[5] && col) { _c.set(it[5]); const a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * _c.r, a.getY(i) * _c.g, a.getZ(i) * _c.b); }
      into.list.push(g);
    }
    return this;
  }
  /** hoàn tất: gộp khối tĩnh + phát sáng, trả Group (còn chưa add vào cảnh) */
  finish() {
    if (this.s.list.length) { const m = new THREE.Mesh(this.s.build(), matV()); m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.g.add(m); }   // vật nhỏ: không đổ bóng (giữ ≤ 6 lần vẽ kể cả bản đồ bóng)
    if (this.glow.list.length) { const m = new THREE.Mesh(this.glow.build(), glowMat()); m.matrixAutoUpdate = false; m.updateMatrix(); this.g.add(m); }
    this.draws = this.g.children.length; this.g.userData.draws = this.draws; return this.g;
  }
  *finishSteps() {
    if (this.s.list.length) { const m = new THREE.Mesh(yield* this.s.buildSteps(), matV()); m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.g.add(m); }
    yield;
    if (this.glow.list.length) { const m = new THREE.Mesh(yield* this.glow.buildSteps(), glowMat()); m.matrixAutoUpdate = false; m.updateMatrix(); this.g.add(m); }
    this.draws = this.g.children.length; this.g.userData.draws = this.draws; return this.g;
  }
}

// ---------- hình dựng sẵn (mỗi hàm điền vào 1 Batch cục bộ, gốc ở chân vật, +z = hướng trước) ----------
/** tinh thể: lăng trụ 6 cạnh thon + đỉnh nhọn hai đầu. h = cao tổng, r = bán kính thân */
export const crystalGeo = (h, r) => {
  const g = new THREE.CylinderGeometry(r * 0.78, r, h * 0.62, 6).translate(0, h * 0.31 + h * 0.19, 0);
  const t = new THREE.ConeGeometry(r * 0.78, h * 0.2, 6).translate(0, h * 0.81 + h * 0.1, 0), b = new THREE.ConeGeometry(r, h * 0.19, 6).rotateX(Math.PI).translate(0, h * 0.095, 0);
  return mergeGeometries([g.toNonIndexed(), t.toNonIndexed(), b.toNonIndexed()]);
};
/** hạt tô màu đỉnh cho 1 geometry bất kỳ rồi ghép lại */
export const tinted = (geo, col) => { const b = new Batch(); b.add(geo, col); return b.build(); };
/** dây + chùm bóng đèn võng giữa 2 điểm (x0,y0,z0)→(x1,y1,z1), sag = độ võng; trả về vào detail d */
export function stringLights(d, a, b, sag, cols, bulbs = 7, wire = '#3a3344') {
  const n = 10; let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, p = [x, y, z];
    if (prev) { const dx = p[0] - prev[0], dy = p[1] - prev[1], dz = p[2] - prev[2], L = Math.hypot(dx, dy, dz); d.s.add(new THREE.BoxGeometry(0.04, 0.04, L).rotateX(-Math.asin(dy / L)).rotateY(Math.atan2(dx, dz)), wire, (p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2, (p[2] + prev[2]) / 2); }
    prev = p;
  }
  for (let i = 0; i < bulbs; i++) { const t = (i + 0.5) / bulbs, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag - 0.14; d.glow.add(new THREE.OctahedronGeometry(0.1, 0), cols[i % cols.length], a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t); }
}
/** chậu hoa đá: chậu hình trụ cụt kem + đất + 3 bông (đỏ/vàng/trắng theo seed) — dùng làm hình cho InstancedMesh */
export function potGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.3, 0.32, P('stoneCreamL'), 7, 0.24); b.cyl(0, 0.32, 0, 0.32, 0.09, P('stoneCream'), 7);
  b.cyl(0, 0.41, 0, 0.26, 0.05, P('soil'), 7);
  b.add(new THREE.IcosahedronGeometry(0.22, 0), P('leaf'), 0, 0.56, 0);
  [[P('flowerRed'), -0.1, 0.7, 0.04], [P('flowerYellow'), 0.1, 0.72, -0.06], [P('flowerWhite'), 0.02, 0.76, 0.12]].forEach(([c, x, y, z]) => b.add(new THREE.OctahedronGeometry(0.09, 0), c, x, y, z));
  return b.build();
}
/** cụm rêu + cỏ chân tường: 3 mảnh lá nhọn lệch nhau, màu đỉnh trắng — màu chọn theo instance (cỏ/rêu) */
export function tuftGeo() {
  const b = new Batch();
  [[0, 0, 0.34, 0.3], [-0.2, 0.05, 0.26, 0.5], [0.2, -0.04, 0.3, -0.45]].forEach(([x, z, h, rz]) => b.add(new THREE.ConeGeometry(0.11, h, 4), '#ffffff', x, h / 2, z, 0, 0, rz));
  b.add(new THREE.BoxGeometry(0.7, 0.07, 0.3), '#ffffff', 0, 0.035, 0);
  return b.build();
}
/** học sinh nhỏ: thân áo màu + đầu + tóc + chân (cao 1,4 m) — hình chibi tĩnh, 1 lần gộp */
export function kidBuilder(d, x, y, z, ry, coat, hair = '#3d2b3f') {
  d.part(b => {
    b.cyl(-0.1, 0, 0, 0.07, 0.62, '#3a3344', 6); b.cyl(0.1, 0, 0, 0.07, 0.62, '#3a3344', 6);
    b.cyl(0, 0.6, 0, 0.27, 0.56, coat, 8, 0.2);
    b.cyl(-0.28, 0.72, 0, 0.055, 0.38, coat, 5); b.cyl(0.28, 0.72, 0, 0.055, 0.38, coat, 5);
    b.add(new THREE.SphereGeometry(0.2, 8, 6), '#f0c9a0', 0, 1.34, 0);
    b.add(new THREE.SphereGeometry(0.215, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 1.36, -0.01);
    b.add(new THREE.ConeGeometry(0.24, 0.3, 8), P('iron'), 0, 1.62, 0);   // mũ phù thuỷ nhỏ
  }, x, y, z, ry);
}
