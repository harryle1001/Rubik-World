// paint/noel.js — KHUNG CẢNH GIÁNG SINH quanh cổng trường (tự bật 1/12 → 6/1 · ?noel=1 bật thử · ?noel=0 tắt)
//   • CÂY THÔNG LỚN tự vẽ bằng code: cao φ⁵ ≈ 11,09 m, 8 tầng lá răng cưa phủ tuyết, quả châu màu Rubik, ngôi sao vàng toả sáng
//   • đèn nháy: 1 draw call (Points) cho mọi bóng — trên cây, dây đèn giữa 8 cột đèn quảng trường, vòm cổng, hàng rào kẹo gậy, sân nhà
//   • tàu hoả đồ chơi chạy vòng quanh gốc cây (bán kính φ³ ≈ 4,24 m), quà, người tuyết, xe trượt + 4 tuần lộc, lính gỗ gác cổng,
//     vòng nguyệt quế trên cổng, cây thông nhỏ trước 13 ngôi nhà — model CC0 "Holiday Kit" của Kenney (assets/noel/, xem CREDITS.txt)
//   • đêm: quầng sáng ấm dưới gốc cây · lại gần: nhạc chuông "Jingle Bells" (1857, phạm vi công cộng) tổng hợp bằng ctx.note
// Hiệu năng: 7 draw call (cây · đèn · sao · quầng sao · quầng đất · model gần cổng · tàu) + 1 (sân nhà, ẩn khi xa / máy yếu).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CFG } from '../config.js';
import { gradientMap } from '../style.js';
import { PHI, FIB, GATE3, HOUSE_LOTS, lotToWorld, HOUSE_V1 } from '../layout.js';
import { PLAZA } from '../sample/plaza.js';

const GA = Math.PI * (3 - Math.sqrt(5));                   // góc vàng
const q = new URLSearchParams(location.search).get('noel');
const inSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
export const NOEL = {
  on: q === '0' ? false : q != null ? true : inSeason(),
  tree: { x: GATE3[0] - 6.2 - 3.4, z: GATE3[1] + 16.5, H: PHI ** 5, R: PHI ** 5 / PHI / 2, rail: PHI ** 3 },   // sân cát phía nam cổng trường; lùi tây 3,4 m (1 tầng MOD) chừa cánh nam school-front.js
};
const RUBIK = ['#ef4b4b', '#ffd23f', '#3d7bff', '#2fbf71', '#ff8a2b', '#b06bff'], WARM = '#ffe9b0';
const C = { leaf: ['#2f7d4f', '#27704a', '#3a8f58', '#2b7748'], under: '#1d5238', snow: '#f1f6ff', snow2: '#dfe9fb', bark: '#6d5641', red: '#c9302c', gold: '#e2b659', iron: '#3a3542', wood: '#8a6a48' };

// ---------- gom hình tĩnh thành 1 lưới có màu đỉnh ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
class Bag {
  constructor() { this.parts = []; }
  // col: '#hex' hoặc hàm (x, y, z, i) → '#hex' tính theo từng MẶT (tam giác)
  add(g, col, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = sx, sz = sx) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(sx, sy, sz))); g.computeVertexNormals();
    const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) {
      _c.set(typeof col === 'function' ? col((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, i / 3) : col);
      for (let k = 0; k < 3; k++) c.set([_c.r, _c.g, _c.b], (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.parts.push(g); return this;
  }
  mesh(name) {
    const g = mergeGeometries(this.parts); for (const p of this.parts) p.dispose();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap })); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  }
}
// tầng lá: chóp hình sao (K mũi nhọn rủ xuống) + mặt dưới tối
function tier(r, h, K, droop = 0.1, inner = 0.7) {
  const p = [], rim = [];
  for (let i = 0; i < K * 2; i++) { const a = i / (K * 2) * Math.PI * 2, tip = i % 2 === 0, rr = tip ? r : r * inner; rim.push([Math.cos(a) * rr, tip ? -h * droop : h * 0.07, Math.sin(a) * rr]); }
  for (let i = 0; i < K * 2; i++) { const A = rim[i], B = rim[(i + 1) % (K * 2)]; p.push(0, h, 0, ...B, ...A, 0, h * 0.2, 0, ...A, ...B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}
// ngôi sao 5 cánh nổi (bán kính trong = ngoài/φ²)
function starGeo(R, T) {
  const p = [], r = R / PHI ** 2, pt = i => { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; return [Math.cos(a) * rr, Math.sin(a) * rr, 0]; };
  for (let i = 0; i < 10; i++) { const A = pt(i), B = pt((i + 1) % 10); p.push(0, 0, T, ...A, ...B, 0, 0, -T, ...B, ...A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function radialTex(stops, rays = 0) {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (const [t, col] of stops) g.addColorStop(t, col); x.fillStyle = g; x.fillRect(0, 0, S, S);
  if (rays) { x.globalCompositeOperation = 'lighter'; x.translate(S / 2, S / 2); for (let i = 0; i < rays; i++) { x.rotate(Math.PI / rays); const l = x.createLinearGradient(-S / 2, 0, S / 2, 0); l.addColorStop(0, 'rgba(255,240,190,0)'); l.addColorStop(0.5, 'rgba(255,240,190,.55)'); l.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = l; x.fillRect(-S / 2, -1.6, S, 3.2); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- model Kenney: gói assets/noel/pack.wasm → hình học đã nướng UV (dùng chung 1 texture bảng màu) ----------
async function loadKit() {
  const [idx, buf] = await Promise.all([fetch('assets/noel/pack.json').then(r => r.json()), fetch('assets/noel/pack.wasm').then(r => r.arrayBuffer())]);
  const loader = new GLTFLoader(), geo = {}, uv = new THREE.Vector2(); let tex = null;
  await Promise.all(Object.keys(idx).map(n => new Promise(res => loader.parse(buf.slice(idx[n][0], idx[n][0] + idx[n][1]), 'assets/noel/', g => {
    g.scene.updateMatrixWorld(true); const parts = [];
    g.scene.traverse(o => {
      if (!o.isMesh) return; let ge = o.geometry.clone().applyMatrix4(o.matrixWorld); const map = o.material.map;
      if (map && ge.attributes.uv) { map.updateMatrix(); const a = ge.attributes.uv; for (let i = 0; i < a.count; i++) { uv.fromBufferAttribute(a, i).applyMatrix3(map.matrix); a.setXY(i, uv.x, uv.y); } tex = tex || map; }
      for (const k of Object.keys(ge.attributes)) if (!/^(position|normal|uv)$/.test(k)) ge.deleteAttribute(k);
      if (ge.index) ge = ge.toNonIndexed(); parts.push(ge);
    });
    const m = mergeGeometries(parts); if (m) { m.computeBoundingBox(); geo[n] = m; } res();
  }, e => { console.warn('noel: thiếu model', n, e && e.message); res(); }))));
  if (tex) { tex = tex.clone(); tex.offset.set(0, 0); tex.repeat.set(1, 1); tex.rotation = 0; tex.center.set(0, 0); tex.needsUpdate = true; }
  return { geo, tex };
}

export function createNoel(ctx) {
  if (!NOEL.on) return { on: false, update() {} };
  const { scene, terrain } = ctx, mobile = CFG.isMobile, T = NOEL.tree, H = T.H, hgt = (x, z) => terrain.heightAt(x, z);
  const root = new THREE.Group(); root.name = 'noel'; scene.add(root);
  const ty = hgt(T.x, T.z);
  // ---------- bóng đèn (gom toạ độ, dựng 1 Points ở cuối) ----------
  const BP = [], BC = [], BA = []; let rnd = 0; const rand = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
  const bulb = (x, y, z, col, size = 1) => { _c.set(col || (rand() < 0.3 ? WARM : RUBIK[Math.floor(rand() * 6)])); BP.push(x, y, z); BC.push(_c.r, _c.g, _c.b); BA.push(rand(), size); };
  // dây đèn võng giữa 2 điểm (n bóng)
  const strand = (ax, ay, az, bx, by, bz, n, sag, size = 1) => { for (let i = 1; i <= n; i++) { const t = i / (n + 1); bulb(ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t, RUBIK[i % 6], size); } };

  // ================= CÂY THÔNG LỚN =================
  const bag = new Bag(), N = FIB[5], y0 = 1.5, gap = (H - 0.5 - y0) / N, KS = [13, 13, 11, 11, 9, 8, 7, 5];
  bag.add(new THREE.CylinderGeometry(5.2, 5.5, 0.14, 34), (x, y, z, i) => i % 3 ? C.snow : C.snow2, T.x, ty + 0.05, T.z);                 // nền tuyết tròn
  bag.add(new THREE.CylinderGeometry(1.18, 1.05, 0.8, 13), C.red, T.x, ty + 0.5, T.z);                                                      // chậu đỏ
  for (const yy of [0.14, 0.86]) bag.add(new THREE.CylinderGeometry(1.24, 1.24, 0.1, 13), C.gold, T.x, ty + yy, T.z);
  bag.add(new THREE.CylinderGeometry(0.3, 0.46, 2.4, 8), C.bark, T.x, ty + 1.9, T.z);
  for (let i = 0; i < N; i++) {
    const r = T.R * (1 - i / N) ** 0.92 + 0.14, h = gap * (1.9 - 0.5 * i / N), yb = ty + y0 + gap * i, K = KS[i], tw = i * GA;
    bag.add(tier(r, h, K), (x, y) => y < yb + h * 0.19 ? C.under : C.leaf[Math.floor(rand() * 4)], T.x, yb, T.z, tw);
    bag.add(tier(r * 0.74, h * 0.7, K, 0.2, 0.62), (x, y, z, f) => f % 2 ? C.snow : C.snow2, T.x, yb + h * 0.3 + 0.05, T.z, tw);            // tuyết phủ nửa trên mỗi tầng
    for (let k = 0; k < K; k++) {                                                                                                           // mũi lá: quả châu xen bóng đèn
      const a = -tw - k / K * Math.PI * 2, x = T.x + Math.cos(a) * r * 0.97, z = T.z + Math.sin(a) * r * 0.97, y = yb - h * 0.1;
      if ((k + i) % 2 === 0) bag.add(new THREE.IcosahedronGeometry(0.17 - i * 0.008, 1), RUBIK[(k + i * 2) % 6], x, y - 0.2, z); else bulb(x, y - 0.08, z, null, 1.25);
      const a2 = a - Math.PI / K; bulb(T.x + Math.cos(a2) * r * 0.74, yb + h * 0.1, T.z + Math.sin(a2) * r * 0.74, WARM, 0.9);            // hốc giữa 2 mũi: đèn vàng ấm
    }
  }
  for (let i = 0; i < 144; i++) { const t = i / 144, y = y0 + 0.5 + t * (H - y0 - 1.3), r = (T.R * (1 - (y - y0) / (H - y0)) + 0.1) * 0.86, a = i * 0.26; bulb(T.x + Math.cos(a) * r, ty + y, T.z + Math.sin(a) * r, RUBIK[Math.floor(i / 3) % 6], 0.85); }   // dây đèn xoắn ốc
  // đường ray tròn + tà vẹt
  for (const dr of [-0.22, 0.22]) bag.add(new THREE.TorusGeometry(T.rail + dr, 0.035, 5, 89).rotateX(Math.PI / 2), C.iron, T.x, ty + 0.2, T.z);
  for (let i = 0; i < FIB[9]; i++) { const a = i / FIB[9] * Math.PI * 2; bag.add(new THREE.BoxGeometry(0.66, 0.05, 0.11), C.wood, T.x + Math.cos(a) * T.rail, ty + 0.15, T.z + Math.sin(a) * T.rail, -a); }
  // đụn tuyết nhỏ quanh nền
  for (let i = 0; i < FIB[6]; i++) { const a = i * GA, r = 5.0 + rand() * 1.3, s = 0.5 + rand() * 0.6, x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r; bag.add(new THREE.IcosahedronGeometry(1, 1), C.snow, x, hgt(x, z) + 0.02, z, a, s, s * 0.34, s * 0.8); }
  const treeMesh = bag.mesh('noel-tree'); root.add(treeMesh);
  ctx.colliders.push({ x: T.x, z: T.z, r: 1.5 });
  // ngôi sao đỉnh cây + quầng sáng
  const star = new THREE.Mesh(starGeo(0.9, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23f').multiplyScalar(1.6), toneMapped: false }));
  star.position.set(T.x, ty + H + 0.55, T.z); root.add(star);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex([[0, 'rgba(255,244,200,1)'], [0.16, 'rgba(255,214,110,.5)'], [0.5, 'rgba(255,190,80,.1)'], [1, 'rgba(255,190,80,0)']], 4), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
  halo.position.copy(star.position); root.add(halo);
  // quầng sáng ấm trên nền quanh gốc (đêm)
  const pool = new THREE.Mesh(new THREE.CircleGeometry(FIB[6], 34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(255,214,140,.9)'], [0.45, 'rgba(255,180,90,.4)'], [1, 'rgba(255,160,70,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  pool.position.set(T.x, ty + 0.24, T.z); pool.renderOrder = 1; root.add(pool);

  // ================= DÂY ĐÈN: quảng trường · vòm cổng =================
  { const { x: cx, z: cz, Rp: R } = PLAZA, Y = hgt(cx, cz) + 0.1, at = k => { const a = Math.PI / 8 + k * Math.PI / 4; return [cx + Math.cos(a) * (R - 1), cz + Math.sin(a) * (R - 1)]; };
    for (let k = 0; k < 8; k++) { const [ax, az] = at(k), [bx, bz] = at(k + 1); strand(ax, Y + 4.05, az, bx, Y + 4.05, bz, FIB[6], 0.9, 1.1); }
    // sân đón trước cổng: 2 cột đèn nối nhau ngang lối vào + mỗi cột nối về cột đèn gần nhất của bùng binh (k = 0 · 7)
    { const [A, B] = PLAZA.fore.lamps, yA = hgt(A[0], A[1]) + 0.1 + 4.05, yB = hgt(B[0], B[1]) + 0.1 + 4.05; strand(A[0], yA, A[1], B[0], yB, B[1], FIB[6], 1.1, 1.1);
      for (const [L, k] of [[A, 7], [B, 0]]) { const [px, pz] = at(k); strand(L[0], hgt(L[0], L[1]) + 4.15, L[1], px, Y + 4.05, pz, FIB[6], 0.9, 1.1); } }
    // vòm cổng: nửa vòng tròn bóng đèn ôm mép vòm (kích thước theo sample/gate.js: A = 1,7·φ², R = A/2, chân vòm cao HS)
    const A = 1.7 * PHI ** 2, Rg = A / 2, HS = 1.7 * PHI ** 3 - Rg, fx = GATE3[0] - (Rg / PHI ** 2 + Rg / 2 + 0.42), gy = hgt(GATE3[0] - 4, GATE3[1]);
    for (let i = 0; i <= FIB[8]; i++) { const a = i / FIB[8] * Math.PI; bulb(fx, gy + HS + Math.sin(a) * (Rg + 0.5), GATE3[1] + Math.cos(a) * (Rg + 0.5), i % 2 ? WARM : RUBIK[(i >> 1) % 6], 1.15); }
    NOEL.gate = { fx, gy, HS, Rg };
  }
  // hàng rào kẹo gậy quanh cây (13 cây) + dây đèn nối
  const CANES = []; { const n = FIB[6], r = T.rail * 1.3; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + 0.24; CANES.push([T.x + Math.cos(a) * r, T.z + Math.sin(a) * r, a]); }
    CANES.forEach((p, k) => { const b = CANES[(k + 1) % n], ya = hgt(p[0], p[1]) + 1.12, yb = hgt(b[0], b[1]) + 1.12; strand(p[0], ya, p[1], b[0], yb, b[1], 5, 0.22, 0.8); }); }

  // ================= MODEL KENNEY (nạp không chặn khung hình) =================
  let train = null, yard = null, kitMesh = null;
  const yardSpots = HOUSE_LOTS.map(L => ({ t: lotToWorld(L, -6.2, HOUSE_V1 + 4.2), s: lotToWorld(L, 6.0, HOUSE_V1 + 5.6), ry: L.ry }));
  for (const sp of yardSpots) { const y = hgt(sp.t[0], sp.t[1]); for (let i = 0; i < 8; i++) { const a = i * GA, t = (i + 0.5) / 8, r = 0.85 * (1 - t * 0.8); bulb(sp.t[0] + Math.cos(a) * r, y + 0.7 + t * 2.1, sp.t[1] + Math.sin(a) * r, null, 0.9); } }
  loadKit().then(({ geo, tex }) => {
    if (!tex) return;
    const mat = new THREE.MeshToonMaterial({ map: tex, gradientMap });
    const put = (list, name, x, z, h, ry = 0, dy = 0) => { const g0 = geo[name]; if (!g0) return; const b = g0.boundingBox, s = h / (b.max.y - b.min.y), g = g0.clone(); g.applyMatrix4(_m.compose(_v.set(x, hgt(x, z) + dy - b.min.y * s, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s))); list.push(g); };
    const mk = (list, name, shadow) => { const m = new THREE.Mesh(mergeGeometries(list), mat); for (const g of list) g.dispose(); m.name = name; m.castShadow = shadow; m.receiveShadow = true; m.visible = false; root.add(m); return m; };
    const near = [], PRES = ['present-a-cube', 'present-b-round', 'present-a-rectangle', 'present-b-cube', 'present-a-round', 'present-b-rectangle'];
    // quà quanh gốc: 21 hộp theo góc vàng, 2 vòng
    for (let i = 0; i < FIB[7]; i++) { const a = i * GA, r = 1.75 + (i % 3) * 0.62 + rand() * 0.2; put(near, PRES[i % 6], T.x + Math.cos(a) * r, T.z + Math.sin(a) * r, 0.5 + rand() * 0.5, rand() * 6.28, 0.12); }
    CANES.forEach((p, k) => put(near, k % 2 ? 'candy-cane-green' : 'candy-cane-red', p[0], p[1], 1.3, -p[2] + Math.PI / 2));
    // lính gỗ gác 2 bên vòm cổng + vòng nguyệt quế trên đỉnh vòm
    const G = NOEL.gate;
    for (const s of [-1, 1]) { const x = G.fx - 0.35, z = GATE3[1] + s * (G.Rg + 0.75); put(near, 'nutcracker', x, z, 2.4, -Math.PI / 2); }   // ép sát trụ cổng, tránh chặn tia đi chéo từ (-65,6; 9) vào cổng trường (collide.js tự quét mesh)
    { const g0 = geo['wreath-decorated']; if (g0) { const b = g0.boundingBox, s = 1.7 / (b.max.y - b.min.y), g = g0.clone(); g.applyMatrix4(_m.compose(_v.set(G.fx + 0.12, G.gy + G.HS + G.Rg + 0.42 - (b.max.y + b.min.y) / 2 * s, GATE3[1]), _q.setFromEuler(_e.set(0, -Math.PI / 2, 0)), _s.set(s, s, s))); near.push(g); } }
    // người tuyết + bánh gừng bên cây
    const SM = [['snowman-hat', T.x - 6.9, T.z + 2.2, 1.9, 1.2], ['snowman', T.x - 7.9, T.z + 3.6, 1.35, 0.9], ['gingerbread-man', T.x - 6.2, T.z + 4.4, 1.15, 0.6], ['gingerbread-woman', T.x - 5.3, T.z + 5.1, 1.1, 0.5], ['lantern', T.x - 7.2, T.z + 4.9, 0.7, 0]];
    for (const [n, x, z, h, ry] of SM) { put(near, n, x, z, h, ry); if (h > 1) ctx.colliders.push({ x, z, r: 0.45 }); }
    // xe trượt + 4 tuần lộc trên bãi cỏ tây nam (đầu hướng về cây thông)
    { const sx = T.x - 12.2, sz = T.z + 8.2, hd = Math.atan2(T.x - sx, T.z - sz - 6), dx = Math.sin(hd), dz = Math.cos(hd), px = dz, pz = -dx;
      put(near, 'sled-long', sx, sz, 1.05, hd); ctx.colliders.push({ x: sx, z: sz, r: 1.1 });
      put(near, 'present-a-cube', sx - dx * 0.4, sz - dz * 0.4, 0.62, hd + 0.4, 0.5); put(near, 'present-b-round', sx + dx * 0.34, sz + dz * 0.34, 0.5, hd, 0.5); put(near, 'present-b-rectangle', sx - dx * 0.05, sz - dz * 0.05, 0.4, hd + 1.2, 0.5);
      for (const [f, s] of [[2.3, -0.62], [2.3, 0.62], [4.1, -0.62], [4.1, 0.62]]) { const x = sx + dx * f + px * s, z = sz + dz * f + pz * s; put(near, 'reindeer', x, z, 1.55, hd); ctx.colliders.push({ x, z, r: 0.4 }); }
      // cây thông tuyết nhỏ làm nền
      for (const [n, ox, oz, h] of [['tree-snow-a', -3.2, 3.4, 3.4], ['tree-snow-b', 1.8, 5.2, 2.6], ['tree-snow-a', -5.6, -1.2, 4.2], ['tree-snow-b', -2.4, -4.6, 2.9]]) { put(near, n, sx + ox, sz + oz, h, ox); ctx.colliders.push({ x: sx + ox, z: sz + oz, r: 0.4 }); }
    }
    kitMesh = mk(near, 'noel-kit', true);
    // tàu hoả đồ chơi: các toa xếp sẵn trên vòng tròn, quay cả lưới quanh gốc cây
    { const cars = [], R = T.rail, list = ['train-locomotive', 'train-tender', 'train-wagon', 'train-wagon-logs', 'train-wagon'], lb = geo['train-locomotive'] && geo['train-locomotive'].boundingBox; let a = 0;
      if (lb) for (const n of list) { const g0 = geo[n]; if (!g0) continue; const b = g0.boundingBox, s = 1.0 / (lb.max.y - lb.min.y), len = (b.max.z - b.min.z) * s, g = g0.clone();
        a += len / 2 / R; g.applyMatrix4(_m.compose(_v.set(Math.cos(a) * R, -b.min.y * s, Math.sin(a) * R), _q.setFromEuler(_e.set(0, Math.PI - a, 0)), _s.set(s, s, s))); cars.push(g); a += (len / 2 + 0.12) / R; }
      if (cars.length) { train = mk(cars, 'noel-train', true); train.position.set(T.x, ty + 0.24, T.z); } }
    // sân trước 13 ngôi nhà: cây thông trang trí + người tuyết (máy yếu: chỉ cây)
    { const far = []; yardSpots.forEach((sp, i) => { put(far, 'tree-decorated-snow', sp.t[0], sp.t[1], 3.1, sp.ry + i); ctx.colliders.push({ x: sp.t[0], z: sp.t[1], r: 0.5 }); if (!mobile) put(far, i % 2 ? 'snowman' : 'snowman-hat', sp.s[0], sp.s[1], 1.3, sp.ry + Math.PI * 0.9); });
      if (far.length) yard = mk(far, 'noel-yard', false); }
    const showKit = () => {
      if (kitMesh) kitMesh.visible = true;
      if (train) train.visible = true;
      if (yard) yard.visible = (ctx.qualityLevel || 0) < 2;
    };
    if (ctx.warmed && ctx.prewarm) {
      const grp = { traverse: f => { for (const m of [kitMesh, train, yard]) if (m) f(m); } };
      ctx.prewarm(grp).then(showKit);
    } else showKit();
  });

  // ================= ĐÈN NHÁY: 1 Points =================
  const BU = { uTime: { value: 0 }, uNight: { value: 0 }, uPx: { value: 500 } };
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(BP, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(BC, 3)); bg.setAttribute('a', new THREE.Float32BufferAttribute(BA, 2));
  const bulbs = new THREE.Points(bg, new THREE.ShaderMaterial({
    uniforms: BU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `uniform highp float uTime; uniform float uNight, uPx; attribute vec3 color; attribute vec2 a; varying vec3 vC; varying float vTw;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.);
        float tw = .62 + .38 * sin(uTime * (1.6 + a.x * 2.6) + a.x * 61.8);                       // nhấp nháy lệch pha
        tw *= mix(1., step(.5, fract(uTime * .382 + a.x * 3.)) * .7 + .3, step(.82, fract(a.x * 7.)));   // ~1/5 số bóng chớp tắt hẳn
        vTw = tw * mix(.9, 1.5, uNight); vC = color;
        gl_PointSize = clamp(uPx * a.y * mix(.2, .5, uNight) / -mv.z, 2., 72.);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uNight; varying vec3 vC; varying float vTw;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
        float core = smoothstep(mix(.95, .42, uNight), mix(.5, .16, uNight), d), glow = pow(1. - d, 2.2) * uNight;
        gl_FragColor = vec4((vC * (core * 1.25 + glow * .9) + vec3(core * .3)) * vTw, 1.); }`,
  }));
  bulbs.frustumCulled = false; bulbs.renderOrder = 3; bulbs.name = 'noel-bulbs'; root.add(bulbs);

  // ================= NHẠC CHUÔNG (Jingle Bells · nửa cung so với Đô 5) =================
  const SONG = [4, 4, 4, -1, 4, 4, 4, -1, 4, 7, 0, 2, 4, -1, -1, -1, 5, 5, 5, 5, 5, 4, 4, 4, 4, 2, 2, 4, 2, -1, 7, -1, 4, 4, 4, -1, 4, 4, 4, -1, 4, 7, 0, 2, 4, -1, -1, -1, 5, 5, 5, 5, 5, 4, 4, 4, 7, 7, 5, 2, 0, -1, -1, -1];
  let si = 0, st = 3, greeted = false, kicked = false, t = 0;
  const size = new THREE.Vector2();

  // cây cọ mọc sẵn trong vòng đường ray: thu về 0 (chỉ trong mùa Noel) + bỏ va chạm của nó
  function clearPalms() {
    const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), R = T.rail * 1.3 + 0.6;
    scene.traverse(o => {
      if (!o.isInstancedMesh || !/palm/i.test(o.name)) return; let hit = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (Math.hypot(p.x - T.x, p.z - T.z) > R) continue;
        for (let k = ctx.colliders.length - 1; k >= 0; k--) { const c = ctx.colliders[k]; if (c.r < 1 && Math.hypot(c.x - p.x, c.z - p.z) < 0.6) ctx.colliders.splice(k, 1); }
        o.setMatrixAt(i, m4.makeScale(0, 0, 0)); hit = true; }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
  }
  function update(dt) {
    t += dt; const P = ctx.player && ctx.player.pos, night = ctx.sky ? ctx.sky.state.night : 0, L = ctx.qualityLevel || 0;
    const far = Math.hypot(ctx.camera.position.x, ctx.camera.position.z) > 233 || !!ctx.mgActive;
    root.visible = !far; if (far) return;
    BU.uTime.value = t; BU.uNight.value = night; ctx.renderer.getDrawingBufferSize(size); BU.uPx.value = size.y * ctx.camera.projectionMatrix.elements[5] * 0.5;
    star.rotation.y = t * 0.618; const pulse = 1 + 0.08 * Math.sin(t * 2.618); halo.scale.setScalar((3.4 + 1.6 * night) * pulse); halo.material.opacity = 0.5 + 0.3 * night;
    pool.material.opacity = night * 0.55 * (0.92 + 0.08 * Math.sin(t * 1.618)); pool.visible = night > 0.02;
    if (train) train.rotation.y += dt * 0.236;
    if (yard) yard.visible = L < 2;
    if (!kicked && ctx.weather && ctx.warmed) { kicked = true; clearPalms(); if (!/[?&]weather=/.test(location.search) && ctx.weather.season === 'dong') ctx.weather.set('snow', true); }   // vào game mùa Noel: tuyết rơi
    if (!P) return;
    const d = Math.hypot(P.x - T.x, P.z - T.z);
    if (!greeted && d < FIB[6] && ctx.warmed && ctx.toast) { greeted = true; ctx.toast('🎄 Giáng sinh an lành!<br><small>Cây thông cao φ⁵ ≈ 11,09 m, 8 tầng lá, tàu hoả chạy vòng bán kính φ³ ≈ 4,24 m.</small>', 6000); }
    if (d < FIB[8] && ctx.note && (st -= dt) <= 0) {
      const s = SONG[si]; if (s >= 0) ctx.note(523.25 * 2 ** (s / 12), 0.085 * Math.min(1, (FIB[8] - d) / FIB[7]), 0.62);
      si++; st = 0.236; if (si >= SONG.length) { si = 0; st = FIB[6]; }
    }
  }
  return { on: true, update, root, tree: T, get count() { return BP.length / 3; } };
}
