// opening/bodhi.js — 🌳 CÂY BỒ ĐỀ CỔ THỤ nơi người chơi ngồi thiền khi vào game (màn mở đầu, opening/index.js)
// Vị trí: layout.js BODHI (đối diện trường qua bùng binh Rubik: cây — tượng Rubik — cổng trường thẳng hàng). Gọi từ sample/plaza.js.
// Hình (dựng bằng mã, theo ảnh concept Gemini docs/gemini/mo-dau/): thân 8 sợi xoắn quấn nhau, 13 rễ nổi toả theo góc vàng,
// 8 cành chính + nhánh phụ, 21 rễ phụ thõng, tán 13 cụm + 377 lá hình tim có đuôi nhọn, bệ đá tròn 2 bậc + bồ đoàn màu nghệ, bờ đá ôm gốc.
// Hiệu năng: gần ≈ 11k tam giác / 4 draw call (gỗ+đá · viền · tán · lá); xa > 55 m: bản thô / 1 draw call (THREE.LOD).
import * as THREE from 'three';
import { Batch } from '../decor.js';
import { toon, gradientMap } from '../style.js';
import { applyBaked } from '../baked.js';
import { PHI, PI, FIB, BODHI } from '../layout.js';

const GA = PI * (3 - Math.sqrt(5));     // góc vàng 137,5°
const C = { bark: ['#6f563f', '#7d6148', '#8a6b52', '#65503c'], root: '#735843', stone: '#ebe3d2', stone2: '#d2c7b1', moss: '#7c9a4e',
  cushion: '#e39a2d', cushion2: '#c97d1f', soil: '#6a4e36', leaf: ['#5fae55', '#6bb85c', '#58a64f', '#79c463', '#4f9a4a'], fresh: '#a6d877', lit: ['#86c766', '#93cf6c', '#7dbd5e'], gold: '#e2b64a' };

// ống thuôn dọc đường cong: bán kính r0 → r1, seg đoạn × rad cạnh (không nắp)
function taper(pts, r0, r1, seg, rad) {
  const cur = new THREE.CatmullRomCurve3(pts), fr = cur.computeFrenetFrames(seg, false), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = cur.getPointAt(t), r = r0 + (r1 - r0) * Math.pow(t, 0.8), N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j < rad; j++) { const a = j / rad * 2 * PI, c = Math.cos(a), s = Math.sin(a); pos.push(p.x + r * (c * N.x + s * B.x), p.y + r * (c * N.y + s * B.y), p.z + r * (c * N.z + s * B.z)); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad, c = a + rad, d = b + rad; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
const lathe = (pts, seg = 32, a0 = 0, a1 = 2 * PI) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, PI / 2 - a1, a1 - a0);
// lá bồ đề: hình tim, đuôi nhọn dài (drip tip), dài 1 đơn vị theo +y
function leafGeo() {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  s.bezierCurveTo(-0.34, 0.05, -0.46, 0.42, -0.24, 0.6); s.bezierCurveTo(-0.12, 0.7, -0.03, 0.8, 0, 1.0);
  s.bezierCurveTo(0.03, 0.8, 0.12, 0.7, 0.24, 0.6); s.bezierCurveTo(0.46, 0.42, 0.34, 0.05, 0, 0);
  const g = new THREE.ShapeGeometry(s, 2); g.rotateX(-0.25); return g;   // cong nhẹ
}

export function buildBodhi({ ctx, env, hgt }) {
  const { scene } = ctx, low = !!ctx.lowEnd, X = BODHI.x, Z = BODHI.z, [SX, SZ] = BODHI.seat;
  const Y = Math.max(hgt(X, Z), env.Y - 0.15);
  let seed = 1597; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const W = new Batch('bodhi-wood'), F = new Batch('bodhi-far'), V = (x, y, z) => new THREE.Vector3(X + x, Y + y, Z + z);
  const tips = [];   // đầu cành (đặt tán + rễ phụ)

  // ---------- THÂN: 8 sợi xoắn (quay ≈ φ·0,62·π khi lên 5,5 m) rồi toả thành cành chính ----------
  const NS = FIB[6], H0 = 5.5, CAN = BODHI.canopy;
  for (let k = 0; k < NS; k++) {
    const a0 = k * 2 * PI / NS + rnd() * 0.3, pts = [], twist = PI * PHI * 0.62, rS = (k % 3 ? 0.3 : 0.4) + rnd() * 0.08;
    for (let i = 0; i <= 6; i++) { const t = i / 6, a = a0 + twist * t, r = 1.05 - 0.45 * t + 0.25 * Math.pow(1 - t, 3); pts.push(V(Math.cos(a) * r, -0.15 + H0 * t, Math.sin(a) * r)); }
    const ae = a0 + twist + 0.4, L = CAN * (0.62 + 0.3 * rnd()), up = 2.2 + rnd() * 1.6;
    for (const f of [0.28, 0.6, 1]) pts.push(V(Math.cos(ae) * (0.6 + L * f), H0 + up * Math.sin(f * PI * 0.62) + 0.3 * f, Math.sin(ae) * (0.6 + L * f)));
    const col = C.bark[k % 4];
    W.push(taper(pts, rS, 0.07, low ? 14 : 20, low ? 5 : 6), col);
    F.push(taper(pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1), rS * 1.1, 0.1, 6, 4), col);
    tips.push(pts[pts.length - 1]);
    if (k % 2) continue;   // 7 nhánh phụ
    { const p0 = pts[7], b = ae + (rnd() < 0.5 ? 0.7 : -0.7), l2 = 2.4 + rnd() * 1.5;   // nhánh phụ giữa cành
      const q = [p0, p0.clone().add(new THREE.Vector3(Math.cos(b) * l2 * 0.5, 0.9, Math.sin(b) * l2 * 0.5)), p0.clone().add(new THREE.Vector3(Math.cos(b) * l2, 1.3, Math.sin(b) * l2))];
      W.push(taper(q, 0.12, 0.04, 6, 5), C.bark[(k + 1) % 4]); tips.push(q[2]); }
  }
  // lõi thân (lấp khe giữa các sợi) + bướu gỗ
  W.push(lathe([[0.82, -0.2], [0.74, 0.6], [0.56, 2.2], [0.44, 4.2], [0.36, 5.6], [0, 5.9]], low ? 8 : 10), C.bark[3], X, Y, Z);
  // dây rễ quấn thân (như ảnh concept): 5 sợi mảnh xoắn ngược chiều
  for (let k = 0; k < FIB[4]; k++) { const a0 = k * 2 * PI / 5 + 0.4, q = []; for (let i = 0; i <= 5; i++) { const t = i / 5, a = a0 - PI * 1.2 * t, r = 1.16 - 0.5 * t; q.push(V(Math.cos(a) * r, 0.1 + 5.2 * t, Math.sin(a) * r)); } W.push(taper(q, 0.11, 0.05, 14, 4), C.root); }
  F.push(lathe([[1.05, -0.2], [0.6, 3], [0.4, 5.8], [0, 6]], 6), C.bark[3], X, Y, Z);
  for (let i = 0; i < 5; i++) { const a = i * GA, h = 0.9 + i * 0.85; W.push(new THREE.IcosahedronGeometry(0.32 + rnd() * 0.12, 0), C.bark[i % 4], X + Math.cos(a) * (0.95 - h * 0.08), Y + h, Z + Math.sin(a) * (0.95 - h * 0.08), a, 0, 0, 1, 1.6, 1); }

  // ---------- 13 RỄ NỔI toả theo góc vàng (bò trên mặt đất, cắm dần xuống) ----------
  for (let i = 0; i < FIB[6]; i++) {
    const a = i * GA + 0.3, L = 2.3 + rnd() * 2.2 * (i % 3 ? 1 : 1.4), sag = rnd() * 0.5, pts = [];
    for (let j = 0; j <= 4; j++) { const t = j / 4, r = 0.7 + L * t, bend = Math.sin(t * PI) * sag; pts.push(V(Math.cos(a + bend * 0.3) * r, 0.75 * Math.pow(1 - t, 1.6) + 0.08 - 0.25 * t * t, Math.sin(a + bend * 0.3) * r)); }
    W.push(taper(pts, 0.36 + rnd() * 0.1, 0.06, low ? 7 : 10, low ? 4 : 6), C.root);
    if (i % 2 === 0) F.push(taper([pts[0], pts[2], pts[4]], 0.4, 0.1, 3, 4), C.root);
  }

  // ---------- BỜ ĐÁ THẤP ôm gốc (cung, hở phía chỗ thiền +x) + rêu ----------
  { const rr = FIB[4] - 1.6, a0 = 0.9, a1 = 2 * PI - 0.9;
    W.push(lathe([[rr - 0.28, 0], [rr - 0.28, 0.38], [rr - 0.2, 0.46], [rr + 0.2, 0.46], [rr + 0.28, 0.38], [rr + 0.28, 0], [rr - 0.28, 0]], 40, a0, a1), C.stone, X, Y - 0.05, Z);
    W.push(new THREE.CircleGeometry(rr - 0.28, 28).rotateX(-PI / 2), C.soil, X, Y + 0.02, Z);
    for (let i = 0; i < 21; i++) { const a = i * GA, r = 1.3 + rnd() * (rr - 1.7); W.push(new THREE.IcosahedronGeometry(0.16 + rnd() * 0.1, 0), C.moss, X + Math.cos(a) * r, Y + 0.08, Z + Math.sin(a) * r, 0, 0, 0, 1.4, 0.5, 1.4); } }

  // ---------- BỆ THIỀN: đá tròn 2 bậc (bán kính φ, 1) + bồ đoàn màu nghệ ----------
  const yS = Math.max(hgt(SX, SZ), env.Y - 0.15);
  W.push(lathe([[PHI, -0.1], [PHI, 0.1], [PHI - 0.06, 0.13], [1.06, 0.13], [1.0, 0.17], [1.0, 0.24], [0.96, 0.27], [0, 0.27]], 40), C.stone2, SX, yS, SZ);   // cao 0,27 m < bậc bước 0,3 m (collide.js LOW)
  W.push(new THREE.TorusGeometry(PHI - 0.03, 0.03, 3, 40).rotateX(PI / 2), C.stone, SX, yS + 0.12, SZ);
  W.push(lathe([[0, 0], [0.44, 0], [0.5, 0.05], [0.5, 0.11], [0.44, 0.16], [0, 0.17]], 20), C.cushion, SX, yS + 0.27, SZ);
  W.push(new THREE.TorusGeometry(0.47, 0.018, 3, 20).rotateX(PI / 2), C.cushion2, SX, yS + 0.35, SZ);
  BODHI.seatY = yS + 0.27 + 0.15;   // mặt bồ đoàn (hông người ngồi)

  // ---------- TÁN: cụm lá trên đầu cành + xoắn Fibonacci ----------
  const T = new Batch('bodhi-canopy'), clumps = [];
  const addClump = (x, y, z, r) => { clumps.push([x, y, z, r]); const c = C.leaf[clumps.length % 5]; T.push(new THREE.IcosahedronGeometry(r, low ? 0 : 1), c, x, y, z, rnd() * 3, 0, 0, 1.15, 0.72, 1.15); F.push(new THREE.IcosahedronGeometry(r * 1.05, 0), c, x, y, z, 0, 0, 0, 1.2, 0.6, 1.2); };
  tips.forEach(p => addClump(p.x, p.y + 0.5, p.z, 1.7 + rnd() * 0.5));   // 16 cụm ở đầu cành + nhánh
  for (let i = 0; i < FIB[4]; i++) { const r = CAN * 0.55 * Math.sqrt((i + 0.5) / 5), a = i * GA; addClump(X + Math.cos(a) * r, Y + H0 + 3.8 + 0.6 * Math.sin(i * 2.1), Z + Math.sin(a) * r, 2.0 + rnd() * 0.5); }
  addClump(X, Y + H0 + 4.4, Z, 2.8);

  // ---------- 21 RỄ PHỤ THÕNG từ cành (dài 2 – 8 m, vài sợi chạm đất) ----------
  for (let i = 0; i < FIB[7]; i++) {
    const p = tips[i % tips.length], f = 0.45 + rnd() * 0.45, sx = X + (p.x - X) * f + (rnd() - 0.5), sz = Z + (p.z - Z) * f + (rnd() - 0.5), top = Y + H0 + 1.2 + (p.y - Y - H0) * f;
    const len = Math.min(top - Y - 0.05, 2 + rnd() * (i % 5 === 0 ? 6 : 3));
    if (Math.hypot(sx - SX, sz - SZ) < 1.6 || Math.abs(sz - SZ) < 1.2 && sx > SX) continue;   // không thõng trước mặt người thiền / che tầm nhìn
    W.push(taper([new THREE.Vector3(sx, top, sz), new THREE.Vector3(sx + 0.1, top - len * 0.5, sz - 0.05), new THREE.Vector3(sx + 0.05, top - len, sz + 0.05)], 0.05, 0.02, 4, 4), C.bark[i % 4]);
  }

  // ---------- 377 LÁ HÌNH TIM (InstancedMesh, màu theo lá; vài lá vàng) ----------
  const NL = low ? 89 : 233, lg = leafGeo(), lm = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap, side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(lg, lm, NL), _o = new THREE.Object3D(), _c = new THREE.Color();
  for (let i = 0; i < NL; i++) {
    const [cx, cy, cz, r] = clumps[i % clumps.length], u = rnd() * 2 - 1, th = rnd() * 2 * PI, s2 = Math.sqrt(1 - u * u);
    const nx = s2 * Math.cos(th), ny = u * 0.5 - 0.28, nz = s2 * Math.sin(th);   // lá dày ở mép dưới & cạnh tán (thấy từ dưới gốc)
    _o.position.set(cx + nx * r * 1.18, cy + ny * r * 0.85, cz + nz * r * 1.18);
    _o.lookAt(_o.position.x + nx, _o.position.y + ny - 0.9, _o.position.z + nz); _o.rotateX(-PI / 2 + 0.5); _o.rotateZ((rnd() - 0.5) * 1.2);
    _o.scale.setScalar(0.72 + rnd() * 0.34); _o.updateMatrix(); leaves.setMatrixAt(i, _o.matrix);
    leaves.setColorAt(i, _c.set(i % 34 === 0 ? C.gold : i % 3 === 0 ? C.fresh : C.lit[i % 3]));   // lá sáng hơn tán → nổi vân lá trên khối tán
  }
  leaves.computeBoundingSphere(); leaves.name = 'bodhi-leaves'; leaves.castShadow = false; leaves.receiveShadow = true;

  // ---------- gộp + LOD ----------
  const mat = toon('#ffffff', { vertexColors: true });
  const wood = W.mesh(mat, true), can = T.mesh(mat, true), far = F.mesh(mat, false);
  wood.name = 'bodhi-wood'; can.name = 'bodhi-canopy'; far.name = 'bodhi-far';
  const near = new THREE.Group(); near.add(wood, can, leaves);
  if (!low) { const ol = new THREE.MeshBasicMaterial({ color: '#4a3548', side: THREE.BackSide }); ol.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.025;'); };
    const e = new THREE.Mesh(wood.geometry, ol); e.raycast = () => {}; e.castShadow = false; e.name = 'bodhi-outline'; near.add(e); }
  const lod = new THREE.LOD(); lod.name = 'bodhi'; lod.addLevel(near, 0); lod.addLevel(far, FIB[9]); scene.add(lod);
  applyBaked('bodhi', lod);
  ctx.colliders.push({ x: X, z: Z, r: 1.25 });   // chỉ thân chặn; rễ nổi thấp đi qua được, lá/tán không chặn
  const triOf = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  ctx.bodhi = { lod, near, far, leaves, seat: [SX, BODHI.seatY, SZ], tris: { near: triOf(wood.geometry) + triOf(can.geometry) + NL * triOf(lg), far: triOf(far.geometry) } };
  return { meshes: [wood, can, leaves, far] };
}
