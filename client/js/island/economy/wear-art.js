// economy/wear-art.js — ĐỒ MẶC & CHỔI BAY MỖI MÓN MỘT KIỂU (thiết kế: docs/giam-doc/thiet-ke-cua-hang.md, Giám đốc thiết kế 05/12/2026)
// Mọi món dựng bằng code theo mẫu loot-art.js: các mảnh hình cơ bản tô màu đỉnh (màu chỉ lấy từ PAL), gộp theo xương gắn →
// mỗi nhóm 1 lưới (+1 viền với khối đặc). Không có model CC0 nào khớp xương VRoid nên áo/mũ/kính/giày/ba lô đều tự dựng.
// Số đo theo φ trên "khung người" K đo từ chính nhân vật (chiều cao, đỉnh tóc, mắt, cổ, ngực, hông, gối, bàn chân).
//   mountWear(hero, root, ids) → { objs, swings, spins } · gắn các món vào xương (giữ nguyên tư thế lúc gắn)
//   swingWear(w, speed, t) → vạt áo lượn & phần quay spin theo tốc độ chạy (không cấp phát)
//   wearImg(id, px) / warmWearIcons(renderer) → biểu tượng 96 px chụp từ chính model (cửa hàng, cặp)
//   broomArt(type) → THREE.Group chổi bay dựng bằng code (null: dùng model CC0 có sẵn)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, addOutline } from '../style.js';
import { PHI } from '../sample/palette.js';
import { C, part, M, warp, snapIcon, lootImg } from './loot-art.js';

const PI = Math.PI;
const sh = (k, f) => C(k).multiplyScalar(f);                 // tối/sáng hơn 1 màu PAL
const mix = (a, b, t) => C(a).lerp(C(b), t);                 // pha 2 màu PAL
const PURPLE = () => mix('ink', 'flowerPink', 0.38), NIGHT = () => mix('ink', 'rubikB', 0.38);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// thanh trụ nối 2 điểm (quai, dây, cán)
function rod(a, b, r, col, seg = 6) {
  const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1));
  return part(g, col, m);
}
// ngôi sao 5 cánh nổi (bán kính r, dày d), mặt nhìn theo +z
function star(r, d, col, m) {
  const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = PI / 2 + i * PI / 5, q = i % 2 ? r / PHI / PHI * 1.3 : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); return part(g, col, m);
}
// sao n cánh (Chim Lạc: 14 cánh như ngôi sao giữa mặt trống đồng Đông Sơn)
function starN(r, d, n, col, m) {
  const s = new THREE.Shape(); for (let i = 0; i <= 2 * n; i++) { const a = PI / 2 + i * PI / n, q = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); return part(g, col, m);
}
// tô lại màu đỉnh theo vị trí (dải màu nan nón, lông chuyển màu…)
function recolor(g, f) { const p = g.attributes.position, c = g.attributes.color, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = f(v); c.setXYZ(i, k.r, k.g, k.b); } return g; }
// vạt vải: mặt trụ hở (lưng + hai bên, chừa khe trước), f(v, u, t) uốn mép: u 0..1 quanh vạt, t 0 (cổ) … 1 (gấu)
// rSh/ySh: vai — vạt xoè rộng ngay dưới cổ để khoác NGOÀI tay áo đồng phục (bán kính theo đoạn cổ → vai → gấu)
const rAt = (o, y) => (o.rSh && y < o.yT && y > o.yB ? (y >= o.ySh ? o.rT + (o.rSh - o.rT) * Math.sqrt((o.yT - y) / (o.yT - o.ySh)) : o.rSh + (o.rB - o.rSh) * (o.ySh - y) / (o.ySh - o.yB)) : o.rT + (o.rB - o.rT) * (o.yT - y) / (o.yT - o.yB));
function shell(o) {
  const { yT, yB, rT, rB, cz = 0, th = 1.4 * PI, nA = 21, sz = 0.82, f, col } = o, nY = o.nY || (o.rSh ? 8 : 4);
  const h = yT - yB, t0 = PI - th / 2, g = new THREE.CylinderGeometry(rT, rB, h, nA, nY, true, t0, th);
  warp(g, v => { let a = Math.atan2(v.x, v.z); if (a < t0 - 1e-4) a += 2 * PI; const u = (a - t0) / th, t = (h / 2 - v.y) / h;
    if (o.rSh) { const r = Math.hypot(v.x, v.z) || 1, k = rAt(o, yT - t * h) / r; v.x *= k; v.z *= k; }
    if (f) f(v, u, t, a); });
  return part(g, col, M(0, (yT + yB) / 2, cz, 0, 0, 0, 1, 1, sz));
}
const scallop = (n, amp) => (v, u, t) => { v.y -= amp * Math.abs(Math.sin(PI * n * u)) * t * t; };
const zigzag = (n, amp) => (v, u, t) => { const w = n * u - Math.floor(n * u); v.y -= amp * (1 - Math.abs(2 * w - 1)) * t * t; };
const onShell = (o, u, t, out = 0.006) => { const th = o.th || 1.4 * PI, a = PI - th / 2 + u * th, r = rAt(o, o.yT - (o.yT - o.yB) * t) + out; return V(r * Math.sin(a), o.yT - (o.yT - o.yB) * t, (o.cz || 0) + r * Math.cos(a) * (o.sz || 0.82)); };

// ---------- khung người mặc định (VRM Đảo Rubik, cao 1,58 m — đo bằng tools/wear-probe.mjs) ----------
export const K0 = { S: 1, head: V(0, 1.331, 0), top: 1.643, eyeY: 1.43, ex: 0.032, faceZ: 0.1, neckY: 1.26, chestY: 1.15, chestZ: 0.016, hipsY: 0.868, kneeY: 0.48, shX: 0.103, shY: 1.219,
  footL: V(0.1, 0.089, -0.03), footR: V(-0.1, 0.089, -0.03), handL: V(0.131, 0.858, -0.02), handR: V(-0.131, 0.858, -0.02), dirL: V(0, -1, 0), dirR: V(0, -1, 0) };
export const HAT_OFF = new Set(['acc-no-lua', 'acc-tai-meo', 'acc-tram-phuong']);
export const KEEP_UNIFORM = new Set(['cape-ao-phao']);

// ---------- ÁO CHOÀNG (gắn ngực; sw = vạt lượn theo tốc độ) ----------
function capeBase(K, o) { const s = K.S; return { yT: K.neckY - 0.01 * s, cz: K.chestZ - 0.02 * s, rT: 0.1 * s, rSh: 0.215 * s, ySh: K.shY - 0.03 * s, sz: 0.96, ...o }; }
const CAPE = {
  'cape-do'(K) {   // Múa Lân: ngắn ngang hông, gấu 5 múi vảy viền đồng, lông xù vai, nơ đồng
    const s = K.S, o = capeBase(K, { yB: K.hipsY + 0.04 * s, rB: 0.26 * s, th: 1.36 * PI });
    const out = [{ b: 'chest', sw: 1, kind: 'shell', g: shell({ ...o, f: scallop(5, 0.055 * s), col: C('rubikR') }) },
      { b: 'chest', sw: 1, kind: 'shell', g: shell({ ...o, rSh: 0, yT: o.yB + 0.03 * s, yB: o.yB, rT: rAt(o, o.yB + 0.03 * s) + 0.006, rB: o.rB + 0.008, nY: 1, f: scallop(5, 0.055 * s), col: C('brass') }) }];
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) out.push({ b: 'chest', g: part(new THREE.IcosahedronGeometry(0.034 * s, 0), C('flowerWhite'), M(sx * (0.1 + i * 0.03) * s, K.shY + (0.035 - i * 0.012) * s, K.chestZ + (-0.02 + i * 0.012) * s, i, i * 2, 0)) });
    const bz = K.chestZ + 0.1 * s, by = K.neckY - 0.03 * s;
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: part(new THREE.ConeGeometry(0.025 * s, 0.05 * s, 4), C('brass'), M(sx * 0.03 * s, by, bz, 0, 0, sx * PI / 2)) }, { b: 'chest', g: rod(V(sx * 0.01 * s, by, bz), V(sx * 0.03 * s, by - 0.089 * s, bz + 0.01 * s), 0.006 * s, C('brass'), 4) });
    out.push({ b: 'chest', g: part(new THREE.SphereGeometry(0.014 * s, 6, 4), C('brass'), M(0, by, bz + 0.005 * s)) });
    return out;
  },
  'cape-lam'(K) {   // Thiên Văn: dài tới mắt cá, cổ đứng 2 cánh nhọn, 13 sao xoắn φ, khoá trăng
    const s = K.S, o = capeBase(K, { yB: 0.14 * s, rB: 0.3 * s, th: 1.5 * PI, nA: 26, nY: 6 });
    const out = [{ b: 'chest', sw: 1, kind: 'shell', g: shell({ ...o, col: sh('rubikB', 0.382) }) },
      { b: 'chest', kind: 'shell', g: shell({ yT: K.neckY + 0.09 * s, yB: K.neckY - 0.02 * s, rT: 0.115 * s, rB: 0.1 * s, cz: o.cz, th: 1.1 * PI, nA: 13, nY: 1, f: (v, u) => { v.y += 0.05 * s * Math.pow(Math.abs(2 * u - 1), 3); }, col: sh('rubikB', 0.618) }) }];
    for (let i = 0; i < 13; i++) { const t = 0.15 + 0.8 * (i + 0.5) / 13, u = 0.5 + 0.36 * Math.sin(i * 2.39996) * (0.4 + t * 0.6), p = onShell(o, u, t), a = PI - o.th / 2 + u * o.th;
      out.push({ b: 'chest', sw: 1, g: part(new THREE.OctahedronGeometry((0.012 + (i % 3) * 0.005) * s, 0), C('brass'), M(p.x, p.y, p.z, 0, a, 0, 1, 1, 0.35)) }); }
    out.push({ b: 'chest', g: part(new THREE.TorusGeometry(0.022 * s, 0.007 * s, 4, 9, PI * 1.2), C('brass'), M(0, K.neckY - 0.04 * s, K.chestZ + 0.105 * s, 0, 0, PI * 0.9)) });
    return out;
  },
  'cape-luc'(K) {   // Áo tơi lá: 3 tầng lá hình chuông, mép răng cưa 21 tua so le, gân lá, dây gai buộc cổ
    const s = K.S, out = [], tiers = [[K.neckY + 0.01 * s, K.chestY - 0.07 * s, 0.1, 0.22, 2 * PI, C('meadow'), 0], [K.shY - 0.06 * s, K.hipsY - 0.04 * s, 0.24, 0.28, 2 * PI, mix('meadow', 'sand', 0.38), 0.5], [K.hipsY + 0.02 * s, K.kneeY + 0.04 * s, 0.26, 0.31, 1.3 * PI, sh('meadow', 0.85), 0.25]];
    tiers.forEach(([yT, yB, rT, rB, th, col, ph], i) => out.push({ b: 'chest', sw: i ? 1 : 0, kind: 'shell', g: shell({ yT, yB, rT: rT * s, rB: rB * s, ...(i ? {} : { rSh: 0.235 * s, ySh: K.shY - 0.03 * s }), cz: K.chestZ - 0.015 * s, th, nA: 21, nY: i ? 2 : 6, sz: 0.86, f: (v, u, t) => { const w = 21 * u + ph - Math.floor(21 * u + ph); v.y -= 0.045 * s * (1 - Math.abs(2 * w - 1)) * t * t; }, col }) }));
    out.push({ b: 'chest', g: part(new THREE.TorusGeometry(0.1 * s, 0.009 * s, 4, 13), C('soil'), M(0, K.neckY - 0.005 * s, K.chestZ, PI / 2, 0, 0, 1, 0.86, 1)) });
    return out;
  },
  'cape-tim'(K) {   // Mũ Tai Cáo: dài giữa đùi, mũ trùm hạ sau gáy có 2 tai, 3 khuy sừng
    const s = K.S, yB = K.hipsY - (K.hipsY - K.kneeY) / PHI, o = capeBase(K, { yB, rB: 0.27 * s, th: 1.4 * PI });
    const out = [{ b: 'chest', sw: 1, kind: 'shell', g: shell({ ...o, col: PURPLE() }) }];
    const hz = K.chestZ - 0.12 * s, hy = K.neckY - 0.005 * s;
    out.push({ b: 'chest', g: part(warp(new THREE.SphereGeometry(0.1 * s, 13, 7, 0, 2 * PI, 0, PI * 0.62), v => { v.z *= 0.8; }), PURPLE(), M(0, hy, hz, -PI * 0.62, 0, 0)) });
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: part(new THREE.ConeGeometry(0.034 * s, 0.089 * s, 4), PURPLE(), M(sx * 0.055 * s, hy + 0.06 * s, hz - 0.06 * s, -0.9, 0, sx * -0.35)) },
      { b: 'chest', g: part(new THREE.ConeGeometry(0.02 * s, 0.055 * s, 4), C('flowerPink'), M(sx * 0.055 * s, hy + 0.058 * s, hz - 0.043 * s, -0.9, 0, sx * -0.35)) });
    for (let i = 0; i < 3; i++) out.push({ b: 'chest', g: part(new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.05 * s, 5), C('stoneCreamL'), M(0, K.chestY + (0.05 - i * 0.055) * s, K.chestZ + 0.12 * s, 0, 0, PI / 2)) });
    return out;
  },
  'cape-vang'(K) {   // Poncho thổ cẩm: tấm thoi chui đầu, nhọn trước/sau, 5 dải 3:1:2:1:3, 21 tua rua
    const s = K.S, yT = K.neckY + 0.01 * s, yB = K.hipsY + 0.02 * s, bands = [[3, 'rubikY'], [1, 'rubikR'], [2, 'shutter'], [1, 'flowerWhite'], [3, 'rubikY']], tot = 10, out = [];
    const r = y => (0.1 + Math.min(1, Math.sqrt((yT - y) / (yT - K.shY + 0.03 * s))) * 0.14 + Math.max(0, (K.shY - 0.03 * s - y) / (yT - yB)) * 0.06) * s, dip = (u, t) => 0.11 * s * Math.abs(Math.cos(u * 2 * PI)) * t * t;
    let acc = 0;
    for (const [n, ck] of bands) { const y0 = yT - (yT - yB) * acc / tot, y1 = yT - (yT - yB) * (acc + n) / tot, T0 = acc / tot, T1 = (acc + n) / tot; acc += n;
      out.push({ b: 'chest', sw: 1, kind: 'shell', g: shell({ yT: y0, yB: y1, rT: r(y0), rB: r(y1), cz: K.chestZ, th: 2 * PI, nA: 32, nY: 1, sz: 0.85, f: (v, u, t) => { v.y -= dip(u, T0 + (T1 - T0) * t); }, col: C(ck) }) }); }
    for (let i = 0; i < 21; i++) { const u = i / 21, a = u * 2 * PI, rr = r(yB) + 0.004 * s, y = yB - dip(u, 1);   // tua rua bám đường thoi
      out.push({ b: 'chest', sw: 1, g: part(new THREE.ConeGeometry(0.008 * s, 0.034 * s, 4), C('rubikO'), M(rr * Math.sin(a), y - 0.017 * s, K.chestZ + rr * Math.cos(a) * 0.85, PI)) }); }
    return out;
  },
  'cape-den'(K) {   // Cánh Đêm: dài tới gối, xoè rộng hai bên như cánh, gấu răng cưa 5 nhọn mỗi bên, 8 chấm sao sáng
    const s = K.S, o = capeBase(K, { yB: K.kneeY + 0.02 * s, rB: 0.34 * s, th: 1.62 * PI, nA: 30, nY: 5, sz: 0.62 });
    const out = [{ b: 'chest', sw: 1, kind: 'shell', g: shell({ ...o, f: zigzag(10, 0.07 * s), col: C('iron') }) }];
    for (let i = 0; i < 8; i++) { const p = onShell(o, 0.2 + 0.6 * ((i * 0.618) % 1), 0.25 + 0.55 * (i / 8), 0.008); out.push({ b: 'chest', sw: 1, g: part(new THREE.OctahedronGeometry(0.011 * s, 0), C('lampGlow'), M(p.x, p.y, p.z)) }); }
    out.push({ b: 'chest', g: part(new THREE.TorusGeometry(0.1 * s, 0.012 * s, 4, 13, PI * 1.3), mix('iron', 'rubikB', 0.38), M(0, K.neckY - 0.005 * s, K.chestZ, PI / 2, 0, PI * 0.85)) });
    return out;
  },
  'cape-hong'(K) {   // 💎 Pha Lê Bình Minh: dài nhất, đuôi kéo sau gót, 3 lớp vạt như cánh hoa, cầu vai pha lê, 8 hạt pha lê ở gấu
    const s = K.S, cr = mix('glass', 'flowerPink', 0.38), out = [];
    const L = [[0.02 * s, 0.34, 1.5 * PI, C('flowerPink'), 0], [K.kneeY - 0.04 * s, 0.3, 1.3 * PI, mix('flowerPink', 'stoneCreamL', 0.5), 1], [K.chestY - 0.06 * s, 0.22, 1.12 * PI, C('stoneCreamL'), 0]];
    L.forEach(([yB, rB, th, col, sc], i) => { const o = capeBase(K, { yT: K.neckY - (0.01 - i * 0.004) * s, yB, rT: (0.105 + i * 0.006) * s, rSh: (0.225 + i * 0.01) * s, rB: Math.max(rB * s, (0.24 + i * 0.01) * s) + i * 0.008, th, nA: 26 });
      out.push({ b: 'chest', sw: i < 2 ? 1 : 0, kind: 'shell', g: shell({ ...o, f: i === 0 ? (v, u, t) => { v.z += 0.144 * s * Math.max(0, Math.cos((u - 0.5) * PI)) * t * t * t; } : scallop(sc ? 5 : 3, 0.034 * s), col }) });
      if (i === 0) for (let k = 0; k < 8; k++) { const p = onShell(o, (k + 0.5) / 8, 0.97, 0.01); out.push({ b: 'chest', sw: 1, g: part(new THREE.OctahedronGeometry(0.014 * s, 0), cr, M(p.x, p.y + 0.02 * s, p.z, 0, k, 0, 1, 1.6, 1)) }); } });
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: part(new THREE.OctahedronGeometry(0.034 * s, 0), cr, M(sx * 0.13 * s, K.shY + 0.03 * s, K.chestZ, 0, PI / 4, 0, 1.2, 0.8, 1)) });
    return out;
  },
};

// ---------- MŨ (gắn xương đầu, đặt theo đỉnh tóc K.top) ----------
const HAT = {
  'hat-tim'(K) {   // Mũ chóp Sao Chổi: chóp gập 2 khúc, vành 8 sóng, sao trên dải mũ, sao nhỏ treo đỉnh
    const s = K.S, y0 = K.top - 0.075 * s, x = K.head.x, z = K.head.z - 0.005 * s, c = NIGHT(), out = [];
    out.push({ b: 'head', g: part(warp(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.012 * s, 48, 1), v => { const r = Math.hypot(v.x, v.z); if (r > 0.13 * s) v.y -= (r - 0.13 * s) * 0.236; }), c, M(x, y0, z)) });
    const h1 = 0.16 * s; out.push({ b: 'head', g: part(new THREE.CylinderGeometry(0.075 * s, 0.118 * s, h1, 14), c, M(x, y0 + h1 / 2, z)) });
    const tip = V(x, y0 + h1, z), h2 = 0.144 * s, ang = 1 / PHI + 0.3, dy = Math.cos(ang), dz = -Math.sin(ang);
    out.push({ b: 'head', g: part(new THREE.ConeGeometry(0.075 * s, h2, 14), c, M(tip.x, tip.y + dy * h2 / 2, tip.z + dz * h2 / 2, -ang)) });
    out.push({ b: 'head', g: part(new THREE.CylinderGeometry(0.116 * s, 0.12 * s, 0.03 * s, 14), C('brass'), M(x, y0 + 0.022 * s, z)) });
    out.push({ b: 'head', g: star(0.03 * s, 0.01 * s, C('flowerYellow'), M(x, y0 + 0.024 * s, z + 0.122 * s)) });
    out.push({ b: 'head', g: star(0.022 * s, 0.008 * s, C('flowerYellow'), M(tip.x, tip.y + dy * h2 - 0.01 * s, tip.z + dz * h2 - 0.012 * s, 0, PI / 2)) });
    return out;
  },
  'hat-lam'(K) {   // Nón lá: vành bán kính H/φ⁴, cao = bán kính/φ, 8 vòng nan, quai lụa xanh, ngửa ra sau 0,1 rad
    const s = K.S, R = 0.233 * s, h = R / PHI, y0 = K.top - 0.07 * s, x = K.head.x, z = K.head.z, out = [], tilt = -0.1;
    out.push({ b: 'head', kind: 'shell', g: part(new THREE.ConeGeometry(R, h, 24, 1, true), mix('sand', 'meadow', 0.236), M(x, y0 + h / 2, z, tilt)) });
    // nan: vòng tròn trên mặt nón (dựng thẳng rồi nghiêng chung theo tilt quanh tâm vành)
    const rot = new THREE.Matrix4().makeRotationX(tilt), at = (y, r) => { const m = new THREE.Matrix4().compose(V(0, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, 0)), V(1, 1, 1)); return new THREE.Matrix4().makeTranslation(x, y0, z).multiply(rot).multiply(m); };
    for (let i = 1; i <= 8; i++) { const t = i / 8; out.push({ b: 'head', g: part(new THREE.TorusGeometry(R * t + 0.002 * s, (i === 8 ? 0.006 : 0.0035) * s, 3, 24), sh('sand', 0.72), at(h * (1 - t) + 0.002 * s)) }); }
    const chin = V(x, K.head.y + 0.01 * s, z + 0.07 * s);
    for (const sx of [-1, 1]) out.push({ b: 'head', g: rod(V(x + sx * 0.11 * s, y0 + 0.01 * s, z - 0.01 * s), chin, 0.004 * s, C('rubikB'), 4) });
    return out;
  },
  'hat-do'(K) {   // Mũ len Quả Bông Rubik: vòm ôm đầu, gấu lật 6 ô màu Rubik, quả bông to
    const s = K.S, x = K.head.x, z = K.head.z + 0.005 * s, cy = K.top - 0.11 * s, out = [];
    out.push({ b: 'head', g: part(new THREE.SphereGeometry(0.142 * s, 16, 9, 0, 2 * PI, 0, PI / 2), C('rubikR'), M(x, cy, z, 0, 0, 0, 1, 1.02, 1.02)) });
    ['rubikR', 'rubikG', 'rubikB', 'rubikY', 'rubikO', 'rubikW'].forEach((k, i) => out.push({ b: 'head', kind: 'shell', g: part(new THREE.CylinderGeometry(0.152 * s, 0.155 * s, 0.05 * s, 4, 1, true, i * PI / 3, PI / 3), C(k), M(x, cy - 0.01 * s, z, 0, 0, 0, 1, 1, 1.02)) }));
    out.push({ b: 'head', g: part(new THREE.IcosahedronGeometry(0.055 * s, 1), C('rubikW'), M(x, cy + 0.17 * s, z - 0.01 * s)) });
    return out;
  },
};

// ---------- KÍNH (gắn đầu; vị trí mắt đo từ mặt nhân vật) ----------
const GLASS = {
  'glass-round'(K) {   // Kính tròn Nhà Thiên Văn: gọng do áo VRM vẽ (vrm-outfit.js); thêm mắt kính trong + dây đeo cổ
    const s = K.S, z = K.faceZ + 0.013 * s, out = [];
    for (const sx of [-1, 1]) { out.push({ b: 'head', kind: 'glass', g: part(new THREE.CircleGeometry(0.024 * s, 12), C('glass'), M(K.head.x + sx * K.ex, K.eyeY, z)) },
        { b: 'head', ic: 1, g: part(new THREE.TorusGeometry(0.025 * s, 0.0035 * s, 4, 14), C('brass'), M(K.head.x + sx * K.ex, K.eyeY, z)) });   // ic: gọng chỉ cho biểu tượng (trên người do vrm-outfit.js vẽ)
      const a = V(K.head.x + sx * (K.ex + 0.05 * s), K.eyeY + 0.004 * s, z - 0.045 * s), b = V(K.head.x + sx * 0.05 * s, K.neckY - 0.02 * s, K.head.z - 0.05 * s), at = i => a.clone().lerp(b, i / 4).add(V(sx * 0.02 * s * Math.sin(i / 4 * PI), 0, 0));
      for (let i = 0; i < 4; i++) out.push({ b: 'head', g: rod(at(i), at(i + 1), 0.002 * s, C('woodD'), 3) }); }
    return out;
  },
  'glass-square'(K) {   // Kính phi công Cánh Diều: 2 cốc kính tròn dày, cầu da, quai da vòng quanh đầu
    const s = K.S, z = K.faceZ + 0.012 * s, out = [];
    for (const sx of [-1, 1]) { const cx = K.head.x + sx * (K.ex + 0.004 * s);
      out.push({ b: 'head', kind: 'shell', g: part(new THREE.CylinderGeometry(0.031 * s, 0.033 * s, 0.022 * s, 13, 1, true), C('brass'), M(cx, K.eyeY, z + 0.004 * s, PI / 2)) },
        { b: 'head', g: part(new THREE.TorusGeometry(0.031 * s, 0.005 * s, 4, 13), C('brass'), M(cx, K.eyeY, z + 0.015 * s)) },
        { b: 'head', kind: 'glass', g: part(new THREE.CircleGeometry(0.03 * s, 13), C('glass'), M(cx, K.eyeY, z + 0.012 * s)) }); }
    out.push({ b: 'head', g: part(new THREE.BoxGeometry(0.02 * s, 0.012 * s, 0.012 * s), sh('soil', 0.618), M(K.head.x, K.eyeY + 0.004 * s, z + 0.008 * s)) });
    const rz = (K.faceZ - K.head.z) + 0.016 * s;
    out.push({ b: 'head', g: part(new THREE.TorusGeometry(1, 0.008 / 0.135, 4, 24, PI * 1.5), sh('soil', 0.618), M(K.head.x, K.eyeY + 0.01 * s, K.head.z - 0.01 * s, PI / 2, 0, PI * 0.25 + PI / 2, 0.135 * s, rz, 0.135 * s)) });
    return out;
  },
};

// ---------- GIÀY (gắn từng bàn chân; ẩn giày gốc VRM) ----------
function pair(K, fn) { const out = []; for (const [b, f, sx] of [['footL', K.footL, 1], ['footR', K.footR, -1]]) for (const e of fn(f, sx)) out.push({ b, ...e }); return out; }
const SHOE = {
  'shoe-do'(K) {   // Giày chạy Cánh Gió: đế dày, 3 dải dán, cánh nhỏ 3 lông ở gót
    const s = K.S; return pair(K, (f, sx) => { const g0 = f.y - 0.089 * s, z = f.z + 0.05 * s, o = [
      { g: part(new THREE.BoxGeometry(0.1 * s, 0.034 * s, 0.25 * s), C('stoneCreamL'), M(f.x, g0 + 0.017 * s, z)) },
      { g: part(new THREE.SphereGeometry(0.06 * s, 12, 8), C('rubikR'), M(f.x, g0 + 0.055 * s, z + 0.01 * s, 0, 0, 0, 0.84, 0.8, 2)) }];
      for (let i = 0; i < 3; i++) o.push({ g: part(new THREE.BoxGeometry(0.104 * s, 0.012 * s, 0.022 * s), C('flowerWhite'), M(f.x, g0 + 0.085 * s - i * 0.006 * s, z + (0.04 - i * 0.035) * s, 0.5)) });
      for (let i = 0; i < 3; i++) o.push({ g: part(new THREE.ConeGeometry(0.012 * s, 0.05 * s, 3), mix('flowerWhite', 'glass', 0.236), M(f.x + sx * 0.052 * s, g0 + (0.07 + i * 0.012) * s, z - (0.08 + i * 0.012) * s, -1.2 + i * 0.25, 0, sx * -0.9)) });
      return o; });
  },
  'shoe-lam'(K) {   // Guốc mộc quai xanh + tất trắng
    const s = K.S; return pair(K, f => { const g0 = f.y - 0.089 * s, z = f.z + 0.05 * s; return [
      { g: part(new THREE.BoxGeometry(0.098 * s, 0.03 * s, 0.24 * s), C('wood'), M(f.x, g0 + 0.045 * s, z)) },
      { g: part(new THREE.BoxGeometry(0.09 * s, 0.03 * s, 0.07 * s), C('woodD'), M(f.x, g0 + 0.015 * s, z - 0.08 * s)) },
      { g: part(new THREE.BoxGeometry(0.08 * s, 0.03 * s, 0.06 * s), C('woodD'), M(f.x, g0 + 0.015 * s, z + 0.07 * s)) },
      { g: part(new THREE.SphereGeometry(0.05 * s, 12, 8), C('flowerWhite'), M(f.x, g0 + 0.09 * s, z - 0.005 * s, 0, 0, 0, 0.88, 0.85, 2)) },
      { kind: 'shell', g: part(new THREE.CylinderGeometry(0.055 * s, 0.055 * s, 0.03 * s, 12, 1, true), mix('rubikB', 'glass', 0.236), M(f.x, g0 + 0.088 * s, z + 0.035 * s, 1.2, 0, 0, 1, 1, 0.92)) }]; });
  },
  'shoe-vang'(K) {   // Ủng vịt: cổ cao giữa ống chân, gấu lật cam, mắt + mỏ vịt ở mũi
    const s = K.S; return pair(K, f => { const g0 = f.y - 0.089 * s, z = f.z + 0.045 * s, top = f.y + 0.144 * s, sb = g0 + 0.04 * s; return [
      { g: part(new THREE.BoxGeometry(0.1 * s, 0.02 * s, 0.245 * s), C('iron'), M(f.x, g0 + 0.01 * s, z)) },
      { g: part(new THREE.SphereGeometry(0.058 * s, 12, 8), C('rubikY'), M(f.x, g0 + 0.06 * s, z + 0.025 * s, 0, 0, 0, 0.9, 0.95, 1.85)) },
      { g: part(new THREE.CylinderGeometry(0.058 * s, 0.054 * s, top - sb, 12), C('rubikY'), M(f.x, (top + sb) / 2, f.z - 0.02 * s)) },
      { g: part(new THREE.TorusGeometry(0.062 * s, 0.014 * s, 5, 12), C('rubikO'), M(f.x, top, f.z - 0.02 * s, PI / 2)) },
      { g: part(new THREE.SphereGeometry(0.03 * s, 8, 5), C('rubikO'), M(f.x, g0 + 0.045 * s, z + 0.13 * s, 0, 0, 0, 1.3, 0.45, 1.1)) },
      ...[-1, 1].map(e => ({ g: part(new THREE.SphereGeometry(0.009 * s, 6, 4), C('ink'), M(f.x + e * 0.022 * s, g0 + 0.085 * s, z + 0.105 * s)) }))]; });
  },
};

// ---------- BA LÔ (gắn ngực, phía lưng) ----------
const strapTo = (K, sx) => V(sx * 0.085 * K.S, K.shY + 0.03 * K.S, K.chestZ - 0.02 * K.S);
const PACK = {
  'bag-cam'(K) {   // Cặp táp học trò: dẹt nằm ngang, nắp gập 1/φ, khoá đồng, quai xách, 2 quai vai
    const s = K.S, w = 0.26 * s, h = w / PHI, d = 0.07 * s, y = K.chestY - 0.11 * s, z = K.chestZ - (K.back || 0) - 0.14 * s - d / 2, out = [];
    out.push({ b: 'chest', g: part(new THREE.BoxGeometry(w, h, d), C('rubikO'), M(0, y, z)) },
      { b: 'chest', g: part(new THREE.BoxGeometry(w + 0.006 * s, h / PHI, 0.012 * s), sh('rubikO', 0.618), M(0, y + h / 2 - h / PHI / 2, z - d / 2 - 0.004 * s)) },
      { b: 'chest', g: part(new THREE.BoxGeometry(w + 0.008 * s, 0.012 * s, d + 0.008 * s), sh('rubikO', 0.618), M(0, y + h / 2, z)) },
      { b: 'chest', g: part(new THREE.BoxGeometry(0.034 * s, 0.026 * s, 0.012 * s), C('brass'), M(0, y + h / 2 - h / PHI, z - d / 2 - 0.01 * s)) },
      { b: 'chest', g: part(new THREE.TorusGeometry(0.03 * s, 0.006 * s, 4, 9, PI), C('woodD'), M(0, y + h / 2 + 0.006 * s, z)) });
    for (const sx of [-1, 1]) { const a = V(sx * 0.07 * s, y + h / 2, z + d / 2), b = strapTo(K, sx), c = V(sx * 0.09 * s, K.chestY - 0.02 * s, K.chestZ + 0.1 * s);
      out.push({ b: 'chest', g: rod(a, b, 0.008 * s, C('woodD'), 4) }, { b: 'chest', g: rod(b, c, 0.008 * s, C('woodD'), 4) }); }
    return out;
  },
  'bag-xanh'(K) {   // Gùi mây Tây Nguyên: nón cụt loe miệng gấp φ, 8 vòng đan xen màu, vành tre, lá + cuộn giấy thò ra
    const s = K.S, H = 0.38 * s, r0 = 0.07 * s, r1 = r0 * PHI, y0 = K.chestY - 0.29 * s, z = K.chestZ - (K.back || 0) - 0.21 * s, out = [];
    for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; out.push({ b: 'chest', kind: 'shell', g: part(new THREE.CylinderGeometry(r0 + (r1 - r0) * b, r0 + (r1 - r0) * a, H / 8, 13, 1, true), C(i % 2 ? 'sand' : 'wood'), M(0, y0 + H * (a + b) / 2, z)) }); }
    out.push({ b: 'chest', g: part(new THREE.CircleGeometry(r0, 13), C('woodD'), M(0, y0 + 0.002, z, PI / 2)) },
      { b: 'chest', g: part(new THREE.TorusGeometry(r1, 0.008 * s, 4, 13), C('woodD'), M(0, y0 + H, z, PI / 2)) });
    for (let i = 0; i < 3; i++) out.push({ b: 'chest', g: part(warp(new THREE.SphereGeometry(0.04 * s, 7, 4), v => { v.x *= 0.4; v.z *= 0.12; }), C('leaf'), M((i - 1) * 0.04 * s, y0 + H + 0.03 * s, z - 0.02 * s, 0, 0, (i - 1) * 0.5)) });
    out.push({ b: 'chest', g: part(new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 0.09 * s, 7), C('stoneCreamL'), M(0.04 * s, y0 + H + 0.02 * s, z + 0.02 * s, 0, 0, -0.4)) });
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: rod(V(sx * 0.06 * s, y0 + H * 0.85, z + r1 * 0.7), strapTo(K, sx), 0.01 * s, C('woodD'), 4) },
      { b: 'chest', g: rod(strapTo(K, sx), V(sx * 0.05 * s, y0 + 0.08 * s, z + r0 + 0.02 * s), 0.01 * s, C('woodD'), 4) });
    return out;
  },
  'bag-pha-le'(K) {   // 💎 Ba lô Vỏ Ốc Xà Cừ: ốc xoắn 4 vòng nhỏ dần 1/φ, miệng viền ngọc trai, ánh xà cừ 3 màu
    const s = K.S, R = 0.09 * s, y = K.chestY - 0.1 * s, z = K.chestZ - (K.back || 0) - 0.21 * s, cols = [mix('sand', 'flowerPink', 0.38), C('stoneCreamL'), mix('glass', 'flowerPink', 0.5), mix('sand', 'flowerPink', 0.38)], out = [];
    const tilt = new THREE.Matrix4().makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationZ(-0.9)).multiply(new THREE.Matrix4().makeRotationX(-0.3)).multiply(new THREE.Matrix4().makeTranslation(0, -y, -z));
    let yy = y; for (let i = 0; i < 4; i++) { const k = Math.pow(1 / PHI, i), hh = R * 1.2 * Math.sqrt(k); out.push({ b: 'chest', g: part(new THREE.CylinderGeometry(R * k / PHI, R * k, hh, 13), cols[i], tilt.clone().multiply(M(0, yy + hh / 2, z, 0, i * 0.6, 0))) }); yy += hh * 0.8; }
    out.push({ b: 'chest', g: part(new THREE.SphereGeometry(R * 0.82, 13, 8), cols[0], tilt.clone().multiply(M(0, y - R * 0.3, z + 0.004, 0, 0, 0, 1, 0.75, 0.85))) });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; out.push({ b: 'chest', g: part(new THREE.SphereGeometry(0.011 * s, 6, 4), C('flowerWhite'), tilt.clone().multiply(M(Math.cos(a) * R * 0.5, y - R * 0.3 + Math.sin(a) * R * 0.36, z - R * 0.7))) }); }
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: rod(V(sx * 0.06 * s, y + R * 0.6, z + R * 0.6), strapTo(K, sx), 0.007 * s, mix('glass', 'flowerPink', 0.38), 4) });
    return out;
  },
};
// ---------- KHĂN (gắn ngực) ----------
const SCARF = {
  'scarf-fibo'(K) {   // Khăn sọc Fibonacci (trên VRM do vrm-outfit.js vẽ; bản này cho người chơi khác qua mạng + biểu tượng): vòng cổ + 2 đuôi sọc 8:1:2:1:5
    const s = K.S, y = K.neckY - 0.025 * s, out = [{ b: 'chest', g: part(new THREE.TorusGeometry(0.085 * s, 0.02 * s, 6, 16), C('rubikG'), M(0, y, K.chestZ - 0.005 * s, PI / 2, 0, 0, 1, 0.9, 1)) }];
    for (const [sx, len] of [[0.035, 0.3], [-0.03, 0.23]]) { let yy = y - 0.01 * s; for (const [n, k] of [[8, 'rubikG'], [1, 'flowerWhite'], [2, 'rubikY'], [1, 'flowerWhite'], [5, 'rubikG']]) { const h = len * s * n / 17;
      out.push({ b: 'chest', g: part(new THREE.BoxGeometry(0.064 * s, h, 0.016 * s), C(k), M(sx * s, yy - h / 2, K.chestZ + 0.1 * s, -0.12)) }); yy -= h; } }
    return out;
  },
  'scarf-ran'(K) {   // Khăn rằn Nam Bộ: vuông gấp tam giác, ô caro 8×8 đen–trắng, nút buộc trước cổ, góc nhọn rủ sau lưng H/φ⁵
    const s = K.S, q = 0.044 * s, y0 = K.neckY + 0.01 * s, zb = K.chestZ - 0.165 * s, out = [];   // rủ ngoài mũ trùm áo đồng phục
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8 - i; j++) {
      const x = (j - (7 - i) / 2) * q * 0.9, y = y0 - i * q * 0.62, z = zb - Math.max(0, 0.02 * s - i * 0.004 * s) - Math.abs(x) * 0.35;
      out.push({ b: 'chest', kind: 'shell', g: part(new THREE.PlaneGeometry(q * 0.92, q * 0.66), C((i + j) % 2 ? 'flowerWhite' : 'ink'), M(x, y, z, 0.25, PI + x * 2.2, 0)) }); }
    out.push({ b: 'chest', g: part(new THREE.TorusGeometry(0.085 * s, 0.014 * s, 5, 16), C('ink'), M(0, K.neckY - 0.01 * s, K.chestZ - 0.02 * s, PI / 2 - 0.2, 0, 0, 1.25, 1.25, 1)) },
      { b: 'chest', g: part(new THREE.IcosahedronGeometry(0.02 * s, 0), C('flowerWhite'), M(0, K.neckY - 0.05 * s, K.chestZ + 0.085 * s)) });
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: part(new THREE.ConeGeometry(0.014 * s, 0.055 * s, 4), C(sx > 0 ? 'ink' : 'flowerWhite'), M(sx * 0.018 * s, K.neckY - 0.085 * s, K.chestZ + 0.09 * s, 0, 0, PI - sx * 0.35)) });
    return out;
  },
};
// ================= ĐỢT 2 (docs/giam-doc/thiet-ke-cua-hang-dot-2.md) =================
const D2 = {
  'cape-ao-dai'(K) {   // Áo dài xanh lam: thân kín, cổ đứng viền đồng, 2 tà phẳng (tà trước theo hông, tà sau lượn), khuy chéo
    const s = K.S, o = capeBase(K, { yT: K.neckY - 0.005 * s, yB: K.hipsY + 0.05 * s, rT: 0.075 * s, rSh: 0.17 * s, rB: 0.155 * s, sz: 0.78, cz: K.chestZ - 0.005 * s, th: 2 * PI, nA: 24, nY: 8 }), fz = K.chestZ + 0.125 * s;   // thân ôm
    const out = [{ b: 'chest', kind: 'shell', g: shell({ ...o, col: C('rubikB') }) },
      { b: 'chest', kind: 'shell', g: shell({ yT: K.neckY + 0.055 * s, yB: K.neckY - 0.01 * s, rT: 0.072 * s, rB: 0.08 * s, th: 2 * PI, nA: 13, nY: 1, cz: K.chestZ, col: sh('rubikB', 0.618) }) },
      { b: 'chest', g: part(new THREE.TorusGeometry(0.072 * s, 0.005 * s, 3, 13), C('brass'), M(0, K.neckY + 0.055 * s, K.chestZ, PI / 2)) }];
    const yT = K.hipsY + 0.06 * s, L = yT - (K.kneeY - 0.2 * s);   // 2 tà: xoè ra ngoài váy (cong 0,13 ở gấu), tà trước theo hông
    for (const [z, b, sw, dir] of [[K.chestZ + 0.12 * s, 'hips', 0, 1], [K.chestZ - 0.12 * s, 'chest', 1, -1]])
      out.push({ b, sw, kind: 'shell', g: part(warp(new THREE.BoxGeometry(0.24 * s, L, 0.008 * s, 3, 8, 1), v => { const t = (L / 2 - v.y) / L; v.x *= 1 + 0.15 * t; v.z += dir * 0.13 * s * Math.sqrt(t); }), C('rubikB'), M(0, yT - L / 2, z)) });
    const a = V(0, K.neckY - 0.02 * s, fz), b2 = V(-0.1 * s, K.shY - 0.08 * s, fz + 0.01 * s); out.push({ b: 'chest', g: rod(a, b2, 0.003 * s, C('brass'), 3) });
    for (let i = 0; i < 5; i++) { const p = a.clone().lerp(b2, (i + 0.5) / 5); out.push({ b: 'chest', g: part(new THREE.IcosahedronGeometry(0.007 * s, 0), C('brass'), M(p.x, p.y, p.z + 0.004 * s)) }); }
    return out;
  },
  'cape-chim-lac'(K) {   // 💎 Áo choàng Lông Chim Lạc: lót đồng cổ dài tới gối, 34 lông xoè (13 trên + 21 dưới), sao 14 cánh trống đồng
    const s = K.S, o = capeBase(K, { yB: K.kneeY + 0.03 * s, rB: 0.3 * s, th: 1.3 * PI, nA: 26, nY: 5 }), out = [{ b: 'chest', sw: 1, kind: 'shell', g: shell({ ...o, f: zigzag(13, 0.055 * s), col: mix('woodD', 'brass', 0.382) }) }];
    const A = C('brass'), B = C('flowerWhite'), tc = new THREE.Color();
    for (const [n, t, L0, off] of [[21, 0.38, 0.5, 0], [13, 0.05, 0.3, 0.5]]) for (let i = 0; i < n; i++) {
      const u = 0.1 + 0.8 * (i + off) / n, Lf = L0 * s * (1 - 0.382 * Math.abs(2 * u - 1)), p = onShell(o, u, t, 0.012), a = PI - o.th / 2 + u * o.th;
      const fan = (u - 0.5) * 0.9, g = part(new THREE.SphereGeometry(1, 8, 6), A, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationZ(fan)).multiply(M(0, -Lf / 2, 0.006 * s, 0, 0, 0, 0.034 * s, Lf / 2, 0.006 * s)));   // lông bầu dục xoè quạt như cánh chim, không viền
      out.push({ b: 'chest', sw: 1, kind: 'feather', g: recolor(g, v => tc.copy(A).lerp(B, Math.min(1, Math.max(0, (p.y - v.y) / Lf)))) }); }
    out.push({ b: 'chest', g: part(new THREE.TorusGeometry(0.105 * s, 0.016 * s, 5, 13), C('brass'), M(0, K.neckY - 0.01 * s, K.chestZ, PI / 2)) },
      { b: 'chest', kind: 'glow', g: starN(0.034 * s, 0.008 * s, 14, C('brass'), M(0, K.neckY - 0.05 * s, K.chestZ + 0.115 * s)) });
    return out;
  },
  'hat-khan-dong'(K) {   // Khăn đóng: 5 nếp quấn chồng, chỏm thấp, chữ nhân trước trán
    const s = K.S, x = K.head.x, z = K.head.z, out = [], tilt = -0.08;
    for (let i = 0; i < 5; i++) out.push({ b: 'head', g: part(new THREE.TorusGeometry(0.118 * s + i * 0.003 * s, 0.012 * s, 3, 16), sh('rubikB', i % 2 ? 0.382 : 0.618), M(x, K.top - 0.115 * s + i * 0.011 * s, z, PI / 2 + tilt)) });
    const yc = K.top - 0.115 * s + 4 * 0.011 * s; out.push({ b: 'head', g: part(new THREE.SphereGeometry(0.135 * s, 14, 3, 0, 2 * PI, 0, 0.22 * PI), sh('rubikB', 0.382), M(x, yc - 0.135 * s * Math.cos(0.22 * PI), z, tilt)) });
    for (const sx of [-1, 1]) out.push({ b: 'head', g: part(new THREE.BoxGeometry(0.02 * s, 0.07 * s, 0.008 * s), sh('rubikB', 0.618), M(x + sx * 0.014 * s, K.top - 0.09 * s, z + 0.128 * s, 0, 0, -sx * 0.5)) });
    return out;
  },
  'hat-quai-thao'(K) {   // Nón quai thao: mặt mâm phẳng 5 vòng nan, thành nón, khua, quai đen dài + 2 chùm tua
    const s = K.S, x = K.head.x, z = K.head.z, R = 0.288 * s, y = K.top - 0.03 * s, out = [], c1 = mix('sand', 'wood', 0.236), c2 = sh('sand', 0.72);
    out.push({ b: 'head', kind: 'shell', g: recolor(part(new THREE.RingGeometry(0.05 * s, R, 34, 5), c1, M(x, y, z, -PI / 2)), v => (Math.floor(Math.hypot(v.x - x, v.z - z) / R * 5) % 2 ? c2 : c1)) },
      { b: 'head', kind: 'shell', g: part(new THREE.CircleGeometry(0.05 * s, 13), c1, M(x, y, z, -PI / 2)) },
      { b: 'head', kind: 'shell', g: part(new THREE.CylinderGeometry(R, R, 0.034 * s, 34, 1, true), C('woodD'), M(x, y - 0.017 * s, z)) },
      { b: 'head', g: part(new THREE.TorusGeometry(0.1 * s, 0.012 * s, 3, 13), C('woodD'), M(x, K.top - 0.02 * s, z, PI / 2)) });
    for (const sx of [-1, 1]) { const pts = [V(x + sx * 0.1 * s, K.top - 0.02 * s, z), V(x + sx * 0.1 * s, K.eyeY - 0.08 * s, K.faceZ), V(x + sx * 0.03 * s, K.chestY + 0.02 * s, K.chestZ + 0.1 * s)];
      out.push({ b: 'head', g: rod(pts[0], pts[1], 0.004 * s, C('ink'), 3) }, { b: 'head', g: rod(pts[1], pts[2], 0.004 * s, C('ink'), 3) });
      const e = pts[2]; out.push({ b: 'head', g: part(new THREE.IcosahedronGeometry(0.012 * s, 0), C('brass'), M(e.x, e.y, e.z)) });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; out.push({ b: 'head', g: part(new THREE.ConeGeometry(0.006 * s, 0.08 * s, 3), C('ink'), M(e.x + Math.cos(a) * 0.008 * s, e.y - 0.05 * s, e.z + Math.sin(a) * 0.008 * s, PI)) }); } }
    return out;
  },
  'hat-mo-qua'(K) {   // Khăn mỏ quạ: khăn đen ôm đầu, mỏ nhọn giữa trán, 2 góc khăn sau gáy
    const s = K.S, x = K.head.x, z = K.head.z, cy = K.top - 0.11 * s;
    return [{ b: 'head', g: part(new THREE.SphereGeometry(0.148 * s, 16, 6, 0, 2 * PI, 0, 0.5 * PI), C('ink'), M(x, cy, z, 0, 0, 0, 1, 1.02, 1.05)) },
      { b: 'head', g: part(new THREE.TorusGeometry(0.15 * s, 0.006 * s, 4, 16), mix('ink', 'flowerWhite', 0.236), M(x, cy, z, PI / 2, 0, 0, 1, 1.05, 1)) },
      { b: 'head', g: part(new THREE.ConeGeometry(0.034 * s, 0.089 * s, 4), C('ink'), M(x, Math.max(K.eyeY + 0.08 * s, cy + 0.02 * s), K.faceZ + 0.03 * s, PI / 2 + 0.4)) },
      ...[-1, 1].map(sx => ({ b: 'head', g: part(new THREE.ConeGeometry(0.022 * s, 0.055 * s, 3), C('ink'), M(x + sx * 0.03 * s, K.top - 0.2 * s, z - 0.13 * s, PI, 0, 0, 1, 1, 0.3)) }))];
  },
  'glass-lan'(K) {   // Kính lặn ống thở: 1 mặt kính bầu dục φ:1, viền cao su cam, quai, ống thở chữ J
    const s = K.S, x = K.head.x, z = K.faceZ + 0.02 * s, rz = (K.faceZ - K.head.z) + 0.02 * s;
    return [{ b: 'head', kind: 'glass', g: part(new THREE.CircleGeometry(0.05 * s, 16), C('glass'), M(x, K.eyeY, z, 0, 0, 0, PHI, 1, 1)) },
      { b: 'head', g: part(new THREE.TorusGeometry(0.05 * s, 0.008 * s, 4, 16), C('rubikO'), M(x, K.eyeY, z, 0, 0, 0, PHI, 1, 1)) },
      { b: 'head', g: part(new THREE.BoxGeometry(0.024 * s, 0.02 * s, 0.016 * s), C('rubikO'), M(x, K.eyeY - 0.055 * s, z)) },
      { b: 'head', g: part(new THREE.TorusGeometry(1, 0.008 / 0.135, 4, 24, PI * 1.5), C('ink'), M(x, K.eyeY + 0.01 * s, K.head.z - 0.01 * s, PI / 2, 0, PI * 0.25 + PI / 2, 0.135 * s, rz, 0.135 * s)) },
      { b: 'head', g: rod(V(x + 0.115 * s, K.eyeY - 0.07 * s, K.faceZ - 0.03 * s), V(x + 0.125 * s, K.top + 0.04 * s, K.head.z), 0.011 * s, C('rubikO'), 6) },
      { b: 'head', g: rod(V(x + 0.03 * s, K.eyeY - 0.085 * s, K.faceZ + 0.015 * s), V(x + 0.115 * s, K.eyeY - 0.07 * s, K.faceZ - 0.03 * s), 0.011 * s, C('rubikO'), 6) },
      { b: 'head', g: part(new THREE.IcosahedronGeometry(0.016 * s, 0), C('rubikR'), M(x + 0.125 * s, K.top + 0.045 * s, K.head.z)) }];
  },
  'glass-sao'(K) {   // Kính Ngôi Sao: 2 mắt kính sao 5 cánh nghiêng ra ngoài, gọng đỏ viền sao, cầu mũi + càng
    const s = K.S, z = K.faceZ + 0.014 * s, r = 0.034 * s, out = [];
    for (const sx of [-1, 1]) { const cx = K.head.x + sx * K.ex, rot = sx * 0.15;
      out.push({ b: 'head', kind: 'glass', g: star(r, 0.004 * s, C('flowerYellow'), M(cx, K.eyeY, z, 0, 0, rot)) });
      const P = i => { const a = PI / 2 + i * PI / 5 + rot, q = i % 2 ? r / PHI / PHI * 1.3 : r; return V(cx + Math.cos(a) * q, K.eyeY + Math.sin(a) * q, z + 0.003 * s); };
      for (let i = 0; i < 10; i++) out.push({ b: 'head', g: rod(P(i), P(i + 1), 0.003 * s, C('rubikR'), 3) });
      out.push({ b: 'head', g: rod(V(cx + sx * r * 0.9, K.eyeY + 0.005 * s, z), V(cx + sx * (r + 0.02 * s), K.eyeY + 0.005 * s, z - 0.1 * s), 0.003 * s, C('rubikR'), 3) }); }
    out.push({ b: 'head', g: rod(V(K.head.x - K.ex + r * 0.5, K.eyeY, z), V(K.head.x + K.ex - r * 0.5, K.eyeY, z), 0.003 * s, C('rubikR'), 3) });
    return out;
  },
  'scarf-lei'(K) {   // Vòng hoa Hawaii: 21 bông (8 hồng · 5 vàng · 5 trắng · 3 đỏ) + 8 lá, rủ chữ U trước ngực
    const s = K.S, cols = 'PYWPRPYWPWPYRPWYPRPWY'.split('').map(k => C({ P: 'flowerPink', Y: 'flowerYellow', W: 'flowerWhite', R: 'flowerRed' }[k])), out = [];
    const at = a => V(0.11 * s * Math.sin(a), K.neckY - 0.05 * s - 0.08 * s * Math.max(0, Math.cos(a)) ** 2, K.chestZ + 0.02 * s + 0.1 * s * Math.cos(a));
    for (let i = 0; i < 21; i++) { const p = at(2 * PI * i / 21); out.push({ b: 'chest', g: part(new THREE.IcosahedronGeometry(0.018 * s, 0), cols[i], M(p.x, p.y, p.z, i, i * 2, 0)) }); }
    for (let i = 0; i < 8; i++) { const p = at(2 * PI * (i * 21 / 8 + 0.5) / 21); out.push({ b: 'chest', g: part(new THREE.ConeGeometry(0.01 * s, 0.03 * s, 3), C('leaf'), M(p.x, p.y - 0.012 * s, p.z, PI, 0, 0, 1, 1, 0.4)) }); }
    return out;
  },
  'scarf-co-xep'(K) {   // Cổ áo xếp ly: đĩa ngang gợn 21 nếp + lớp trên 13 nếp so le + mép ren hồng
    const s = K.S, r0 = 0.07 * s, W = 0.08 * s, y = K.neckY - 0.015 * s, z = K.chestZ, pleat = (n, amp, ph = 0) => v => { const a = Math.atan2(v.y, v.x), r = Math.hypot(v.x, v.y); v.z += amp * Math.sign(Math.sin(n * a + ph)) * Math.max(0, r - r0) / W; };
    return [{ b: 'chest', kind: 'shell', g: part(warp(new THREE.RingGeometry(r0, r0 + W, 42, 2), pleat(21, 0.018 * s)), C('flowerWhite'), M(0, y, z, -PI / 2)) },
      { b: 'chest', kind: 'shell', g: part(warp(new THREE.RingGeometry(r0, r0 + W / PHI, 26, 1), pleat(13, 0.012 * s, PI / 2)), C('stoneCreamL'), M(0, y + 0.012 * s, z, -PI / 2)) },
      { b: 'chest', g: part(warp(new THREE.TorusGeometry(r0 + W, 0.004 * s, 3, 42), pleat(21, 0.018 * s)), C('flowerPink'), M(0, y, z, -PI / 2)) }];
  },
  'shoe-to-ong'(K) {   // Dép tổ ong: thân bầu tròn hở gót, đế nhựa, 5 lỗ lục giác, quai hậu
    const s = K.S, body = mix('shutter', 'flowerWhite', 0.382);
    return pair(K, f => { const g0 = f.y - 0.089 * s, zc = f.z + 0.08 * s, o = [
      { g: part(new THREE.SphereGeometry(0.058 * s, 12, 8), body, M(f.x, g0 + 0.045 * s, zc, 0, 0, 0, 0.9, 0.75, 1.5)) },
      { g: part(new THREE.BoxGeometry(0.1 * s, 0.026 * s, 0.25 * s), mix('shutter', 'flowerWhite', 0.382).multiplyScalar(0.618), M(f.x, g0 + 0.013 * s, f.z + 0.05 * s)) },
      { g: part(new THREE.TorusGeometry(0.045 * s, 0.007 * s, 3, 9, PI), body, M(f.x, g0 + 0.03 * s, f.z - 0.05 * s, 0, PI / 2, 0)) }];
      [[0, 0.06], [-0.022, 0.03], [0.022, 0.03], [-0.012, 0.09], [0.012, 0.09]].forEach(([dx, dz]) => o.push({ g: part(new THREE.CylinderGeometry(0.009 * s, 0.009 * s, 0.004 * s, 6), C('shutterD'), M(f.x + dx * s, g0 + 0.087 * s - Math.abs(dz - 0.05) * 0.4 * s, zc + (dz - 0.06) * s, -0.3 * Math.sign(dz - 0.06))) }));
      return o; });
  },
  'shoe-bata'(K) {   // Giày vải bata: đế mỏng chỉ xanh, thân vải kem cổ trùm mắt cá, mũi cao su trắng, dây 5 nấc, tem đỏ
    const s = K.S; return pair(K, (f, sx) => { const g0 = f.y - 0.089 * s, z = f.z + 0.05 * s, o = [
      { g: part(new THREE.BoxGeometry(0.1 * s, 0.014 * s, 0.245 * s), C('flowerWhite'), M(f.x, g0 + 0.007 * s, z)) },
      { g: part(new THREE.BoxGeometry(0.102 * s, 0.005 * s, 0.247 * s), C('rubikB'), M(f.x, g0 + 0.016 * s, z)) },
      { g: part(new THREE.SphereGeometry(0.056 * s, 12, 8), C('stoneCream'), M(f.x, g0 + 0.05 * s, z + 0.01 * s, 0, 0, 0, 0.88, 0.8, 1.9)) },
      { g: part(new THREE.CylinderGeometry(0.05 * s, 0.054 * s, 0.06 * s, 12), C('stoneCream'), M(f.x, f.y + 0.01 * s, f.z - 0.015 * s)) },
      { g: part(new THREE.SphereGeometry(0.05 * s, 10, 6, 0, 2 * PI, 0, PI / 2), C('flowerWhite'), M(f.x, g0 + 0.035 * s, z + 0.075 * s, 1.2)) },
      { g: part(new THREE.CircleGeometry(0.014 * s, 10), C('rubikR'), M(f.x + sx * 0.052 * s, f.y + 0.01 * s, f.z - 0.015 * s, 0, sx * PI / 2, 0)) }];
      for (let i = 0; i < 5; i++) o.push({ g: part(new THREE.BoxGeometry(0.04 * s, 0.004 * s, 0.008 * s), C('woodD'), M(f.x, g0 + 0.094 * s - i * 0.006 * s, z + (0.05 - i * 0.025) * s, 0.4)) });
      return o; });
  },
  'bag-rubik'(K) {   // Ba lô Khối Rubik: lập phương cạnh 0,21, 4 mặt thấy được có 9 ô (ô giữa = màu mặt, 8 ô xáo cố định hạt 21)
    const s = K.S, a = 0.21 * s, y = K.chestY - 0.1 * s, z = K.chestZ - (K.back || 0) - 0.14 * s - a / 2, out = [{ b: 'chest', g: part(new THREE.BoxGeometry(a, a, a), C('ink'), M(0, y, z)) }];
    const K6 = ['rubikR', 'rubikG', 'rubikB', 'rubikY', 'rubikO', 'rubikW']; let seed = 21; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const q = a / 3, t = q * 0.86, d = 0.006 * s, faces = [['rubikR', (i, j) => M((i - 1) * q, y + (j - 1) * q, z - a / 2 - d / 2)], ['rubikG', (i, j) => M(a / 2 + d / 2, y + (j - 1) * q, z + (i - 1) * q, 0, PI / 2)],
      ['rubikB', (i, j) => M(-a / 2 - d / 2, y + (j - 1) * q, z + (i - 1) * q, 0, PI / 2)], ['rubikW', (i, j) => M((i - 1) * q, y + a / 2 + d / 2, z + (j - 1) * q, PI / 2)]];
    for (const [c0, at] of faces) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push({ b: 'chest', g: part(new THREE.BoxGeometry(t, t, d), C(i === 1 && j === 1 ? c0 : K6[Math.floor(rnd() * 6)]), at(i, j)) });
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: rod(V(sx * 0.06 * s, y + a / 2, z + a / 2), strapTo(K, sx), 0.008 * s, C('iron'), 4) }, { b: 'chest', g: rod(strapTo(K, sx), V(sx * 0.09 * s, K.chestY - 0.02 * s, K.chestZ + 0.1 * s), 0.008 * s, C('iron'), 4) });
    return out;
  },
  'bag-phi-hanh'(K) {   // 💎 Bình dưỡng khí Phi Hành Gia: 2 bình trụ + nắp, đai cam, hộp 3 đèn, ống khí qua vai, ăng-ten sáng
    const s = K.S, y = K.chestY - 0.12 * s, z = K.chestZ - (K.back || 0) - 0.14 * s - 0.05 * s, h = 0.3 * s, out = [];
    for (const sx of [-1, 1]) { const x = sx * 0.055 * s;
      out.push({ b: 'chest', g: part(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, h, 13), C('stoneCreamL'), M(x, y, z)) },
        { b: 'chest', g: part(new THREE.SphereGeometry(0.05 * s, 13, 4, 0, 2 * PI, 0, PI / 2), C('stoneCreamL'), M(x, y + h / 2, z)) },
        { b: 'chest', g: part(new THREE.SphereGeometry(0.05 * s, 13, 4, 0, 2 * PI, 0, PI / 2), C('stoneCreamL'), M(x, y - h / 2, z, PI)) },
        { b: 'chest', g: part(new THREE.TorusGeometry(0.052 * s, 0.008 * s, 3, 13), C('rubikO'), M(x, y, z, PI / 2)) }); }
    out.push({ b: 'chest', g: part(new THREE.BoxGeometry(0.05 * s, 0.08 * s, 0.03 * s), C('iron'), M(0, y, z - 0.04 * s)) });
    ['rubikR', 'rubikG', 'lampGlow'].forEach((k, i) => out.push({ b: 'chest', kind: 'glow', g: part(new THREE.IcosahedronGeometry(0.008 * s, 0), C(k), M(0, y + (0.02 - i * 0.02) * s, z - 0.058 * s)) }));
    const top = V(-0.055 * s, y + h / 2 + 0.04 * s, z), sh0 = strapTo(K, 1), end = V(0.05 * s, K.chestY, K.chestZ + 0.1 * s), pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, p = t < 0.5 ? top.clone().lerp(sh0, t * 2) : sh0.clone().lerp(end, (t - 0.5) * 2); p.y += Math.sin(t * PI) * 0.04 * s; pts.push(p); }
    for (let i = 0; i < 8; i++) out.push({ b: 'chest', g: rod(pts[i], pts[i + 1], 0.009 * s, C('rubikB'), 5) });
    const at = V(0.055 * s, y + h / 2 + 0.04 * s, z); out.push({ b: 'chest', g: rod(at, at.clone().add(V(0, 0.089 * s, 0)), 0.003 * s, C('iron'), 3) }, { b: 'chest', kind: 'glow', g: part(new THREE.IcosahedronGeometry(0.01 * s, 0), C('lampGlow'), M(at.x, at.y + 0.089 * s, at.z)) });
    for (const sx of [-1, 1]) out.push({ b: 'chest', g: rod(V(sx * 0.06 * s, y + h / 2, z + 0.05 * s), strapTo(K, sx), 0.008 * s, C('iron'), 4) });
    return out;
  },
};
Object.assign(CAPE, { 'cape-ao-dai': D2['cape-ao-dai'], 'cape-chim-lac': D2['cape-chim-lac'] });   // nhìn icon từ sau lưng
Object.assign(PACK, { 'bag-rubik': D2['bag-rubik'], 'bag-phi-hanh': D2['bag-phi-hanh'] });
export const WEAR_BUILD = { ...CAPE, ...HAT, ...GLASS, ...SHOE, ...PACK, ...SCARF, ...D2 };
export const GLASS_ID = { round: 'glass-round', square: 'glass-square', 'glass-lan': 'glass-lan', 'glass-sao': 'glass-sao' };   // kính lưu theo 'v' trong hồ sơ nhân vật

// ---------- vật liệu (dùng chung) ----------
let MAT = null;
const mats = () => MAT || (MAT = { solid: toon('#ffffff', { vertexColors: true }), shell: toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }),
  glow: toon('#ffffff', { vertexColors: true, emissive: '#ffd27a', emissiveIntensity: 1 / PHI ** 4 }),
  feather: toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide, emissive: '#ffd27a', emissiveIntensity: 1 / PHI ** 4 }),   // món 💎: ánh sáng nhẹ, không thêm chỉ số
  glass: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false }) });

// ---------- đo khung người từ nhân vật thật ----------
export function bonesOf(hero) {
  const H = hero.vrm && hero.vrm.humanoid, raw = n => H && H.getRawBoneNode(n), by = n => hero.model.getObjectByName(n);
  let fl = raw('leftFoot'), fr = raw('rightFoot');
  if (!H) hero.model.traverse(o => { if (!o.isBone) return; const n = o.name.toLowerCase(); if (/foot/.test(n) && !/toe/.test(n)) { if (/l(eft)?$/.test(n) && !fl) fl = o; else if (/r(ight)?$/.test(n) && !fr) fr = o; } });
  return { head: raw('head') || by('head') || by('Head'), chest: raw('upperChest') || raw('chest') || by('chest') || by('Chest') || by('spine'), hips: raw('hips') || by('hips'), footL: fl, footR: fr,
    handL: raw('leftHand') || by('handslotl') || by('handl'), handR: raw('rightHand') || by('handslotr') || by('handr'),   // phụ kiện đeo tay / đồ cầm tay (đợt 3)
    foreL: raw('leftLowerArm') || by('lowerarml'), foreR: raw('rightLowerArm') || by('lowerarmr'),
    neck: raw('neck'), lowerLegL: raw('leftLowerLeg') || by('lowerlegl'), upperArmL: raw('leftUpperArm') || by('upperarml') };   // by(): tên xương nhân vật học sinh (people-model, người chơi khác qua mạng)
}
export function measure(hero, root) {
  root.updateMatrixWorld(true);
  const B = bonesOf(hero), P = o => (o ? root.worldToLocal(o.getWorldPosition(new THREE.Vector3())) : null);
  const head = P(B.head); if (!head) return null;
  const fit = hero.fit, e = fit && fit.eye;
  let top = fit && fit.headTop != null && e ? head.y + (fit.headTop - e.hy) : null;
  if (top == null) { const bx = new THREE.Box3().setFromObject(hero.model); top = root.worldToLocal(new THREE.Vector3(0, bx.max.y, 0)).y; }
  const S = top / K0.top, chest = P(B.chest) || V(0, K0.chestY * S, 0), hips = P(B.hips) || V(0, K0.hipsY * S, 0), neck = P(B.neck), knee = P(B.lowerLegL), arm = P(B.upperArmL);
  const hL = P(B.handL), hR = P(B.handR), handL = hL || V(0.131 * S, 0.858 * S, -0.02 * S), handR = hR || V(-0.131 * S, 0.858 * S, -0.02 * S);
  const foreL = P(B.foreL), foreR = P(B.foreR);
  const dir = (h, f) => { if (!h || !f) return V(0, -1, 0); const d = h.clone().sub(f); return d.lengthSq() > 1e-6 ? d.normalize() : V(0, -1, 0); };
  return { S, head, top, eyeY: e ? head.y + (e.y - e.hy) : head.y + (top - head.y) * 0.32, ex: e ? e.ex : 0.032 * S, faceZ: e ? head.z + Math.abs(e.z - e.hz0) : head.z + (top - head.y) * 0.32,
    neckY: neck ? neck.y : (head.y + chest.y) / 2 + 0.03 * S, chestY: chest.y, chestZ: chest.z, hipsY: hips.y, kneeY: knee ? knee.y : hips.y * 0.55, shX: arm ? Math.abs(arm.x) : 0.103 * S, shY: arm ? arm.y : K0.shY * S,
    footL: P(B.footL) || V(0.1 * S, 0.089 * S, -0.03 * S), footR: P(B.footR) || V(-0.1 * S, 0.089 * S, -0.03 * S), bones: B,
    handL, handR, dirL: dir(hL, foreL), dirR: dir(hR, foreR),
    back: hero.vrm ? 0 : 0.11 * S };   // nhân vật học sinh (người chơi khác) đã đeo sẵn ba lô xanh → ba lô mua đeo lùi ra ngoài
}
/** hệ toạ độ nắm tay H(K, side) ('L' | 'R'): gốc = tâm nắm tay, +y về khuỷu, +z trước mặt, +x = y × z */
export function H(K, side) {
  const hand = side === 'L' ? K.handL : K.handR, dir = (side === 'L' ? K.dirL : K.dirR) || V(0, -1, 0);
  const o = hand.clone().addScaledVector(dir, 0.055 * K.S);
  const y = dir.clone().negate(); if (y.lengthSq() <= 1e-6) y.set(0, 1, 0); else y.normalize();
  const z = V(0, 0, 1).addScaledVector(y, -y.z);
  if (z.lengthSq() < 1e-6) z.set(0, 1, 0).addScaledVector(y, -y.y);
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(o);
}
/** biến đổi các entry (và spin nếu có) từ khung nắm tay H(K, side) sang toạ độ root */
export function inH(K, side, entries) {
  const hm = H(K, side), bone = side === 'L' ? 'handL' : 'handR';
  for (const e of entries) {
    if (!e.b) e.b = bone;
    e.g.applyMatrix4(hm);
    if (e.spin) e.spin = { ...e.spin, c: e.spin.c.clone().applyMatrix4(hm), ax: e.spin.ax.clone().transformDirection(hm).normalize() };
  }
  return entries;
}

// ---------- gộp + gắn ----------
function build(entries) {   // gộp theo (xương, loại vật liệu, có lượn, có quay) → 1 lưới/nhóm
  const G = {};
  for (const e of entries) {
    const k = e.b + '|' + (e.kind || 'solid') + '|' + (e.sw ? 1 : 0) + (e.spin ? '|spin' : '');
    const grp = G[k] || (G[k] = { b: e.b, kind: e.kind || 'solid', sw: !!e.sw, spin: e.spin || null, geos: [] });
    if (e.spin && !grp.spin) grp.spin = e.spin;
    grp.geos.push(e.g);
  }
  return Object.values(G).map(x => { const g = mergeGeometries(x.geos); x.geos.forEach(q => q.dispose()); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mats()[x.kind]); m.castShadow = x.kind !== 'glass'; m.frustumCulled = false; if (x.kind === 'solid' || x.kind === 'glow') addOutline(m); return { ...x, mesh: m }; });
}
/** gắn các món (mảng id) lên nhân vật; trả về { objs, swings, spins } để gỡ / cho vạt áo lượn / quay */
export function mountWear(hero, root, ids) {
  const out = { objs: [], swings: [], spins: [] }, list = ids.filter(id => WEAR_BUILD[id]); if (!list.length || !hero || !root) return out;
  const K = measure(hero, root); if (!K) return out;
  for (const id of list) for (const x of build(WEAR_BUILD[id](K).filter(e => !e.ic))) {
    const bone = K.bones[x.b]; if (!bone) { x.mesh.geometry.dispose(); continue; }
    let o = x.mesh;
    if (x.sw) { const pv = V(0, K.neckY, K.chestZ), hold = new THREE.Group(), piv = new THREE.Group(); hold.position.copy(pv); x.mesh.position.copy(pv).negate(); piv.add(x.mesh); hold.add(piv); o = hold; out.swings.push(piv); }
    else if (x.spin) {
      const hold = new THREE.Group(), piv = new THREE.Group(); hold.position.copy(x.spin.c); x.mesh.position.copy(x.spin.c).negate(); piv.add(x.mesh); hold.add(piv); o = hold;
      out.spins.push({ piv, ax: x.spin.ax.clone().normalize(), w: x.spin.w || 0, run: x.spin.run || 0, ang: 0 });
    }
    o.name = 'wear-' + id; root.add(o); root.updateMatrixWorld(true); bone.attach(o); out.objs.push(o);
  }
  return out;
}
export function unmountWear(w) { if (!w) return; for (const o of w.objs) { o.removeFromParent(); o.traverse(m => { if (m.isMesh && !m.userData.outline) m.geometry.dispose(); }); } w.objs.length = 0; w.swings.length = 0; if (w.spins) w.spins.length = 0; w.prevT = undefined; }
/** vạt áo: chạy nhanh → bay ra sau (tối đa 0,55 rad), đứng yên → đung đưa nhẹ; spin: quay quanh ax */
export function swingWear(w, speed, t) {
  if (!w) return;
  if (w.swings.length) {
    const sp = Math.min(speed, 13), want = Math.min(0.55, sp * 0.06) + Math.sin(t * (1.3 + sp * 0.4)) * (0.02 + Math.min(0.06, sp * 0.008));
    for (const p of w.swings) p.rotation.x += (want - p.rotation.x) * 0.15;
  }
  if (w.spins && w.spins.length) {
    const dt = w.prevT == null ? 0 : Math.min(0.1, Math.max(0, t - w.prevT)); w.prevT = t;
    if (dt > 0) {
      const sp = Math.min(speed, 21);
      for (const s of w.spins) { s.ang = (s.ang + (s.w + s.run * sp) * dt) % (2 * PI); s.piv.quaternion.setFromAxisAngle(s.ax, s.ang); }
    }
  }
}

// ---------- CHỔI BAY (vật rời: cán theo +z, lông chổi phía sau; gốc = chỗ ngồi) ----------
const BROOM = {
  'broom-tap'() {   // Chổi Tập Bay: ngắn mập, yên đệm tròn, 2 bánh phụ thăng bằng, lông ngắn buộc dây đỏ
    const r = 0.026 * PHI, o = [part(new THREE.CylinderGeometry(r, r, 1.0, 8), sh('wood', 1.2), M(0, 0, 0.18, PI / 2)),
      part(new THREE.SphereGeometry(r * 1.4, 8, 6), sh('wood', 1.2), M(0, 0, 0.68)),
      part(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 13), C('rubikO'), M(0, 0.04, 0)),
      part(new THREE.ConeGeometry(0.13, 0.36, 9), C('meadow'), M(0, 0, -0.42, PI / 2)),   // lông chổi xoè ra phía sau
      part(new THREE.TorusGeometry(0.055, 0.012, 4, 9), C('rubikR'), M(0, 0, -0.26))];
    for (const sx of [-1, 1]) o.push(part(new THREE.TorusGeometry(0.075, 0.018, 5, 13), C('rubikB'), M(sx * 0.17, -0.06, -0.38, 0, PI / 2)), part(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 5), C('iron'), M(sx * 0.085, -0.06, -0.38, 0, 0, PI / 2)));
    return o;
  },
  broom() {   // Chổi gỗ sồi — chỉ dùng cho biểu tượng (cưỡi bằng model CC0 alley/broom)
    return [part(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 7), C('wood'), M(0, 0, 0.3, PI / 2)), part(new THREE.ConeGeometry(0.1, 0.5, 9), C('sand'), M(0, 0, -0.55, PI / 2)), part(new THREE.TorusGeometry(0.05, 0.012, 4, 9), C('iron'), M(0, 0, -0.32))];
  },
  'broom-tre'() {   // Chổi Tre Gió Lộng: cán tre 5 đốt, đuôi 13 que xoè dẹt hình quạt, lạt tre 2 vòng
    const o = [part(new THREE.CylinderGeometry(0.02, 0.022, 1.3, 7), mix('grass', 'sand', 0.38), M(0, 0, 0.32, PI / 2))];
    let zz = 0.95; for (let i = 0; i < 5; i++) { o.push(part(new THREE.TorusGeometry(0.022, 0.006, 3, 8), C('grassD'), M(0, 0, zz))); zz -= 0.21 / Math.pow(PHI, i * 0.3); }
    for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 0.618 * 2, L = 0.62; o.push(part(new THREE.CylinderGeometry(0.005, 0.008, L, 4), sh('sand', 0.618 + 0.2 * (i % 2)), M(-Math.sin(a) * L / 2, 0, -0.3 - Math.cos(a) * L / 2, PI / 2, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(a)))); }
    for (const z of [-0.32, -0.4]) o.push(part(new THREE.TorusGeometry(0.035, 0.006, 3, 9), C('soil'), M(0, 0, z, 0, 0, 0, 1.6, 0.5, 1)));
    return o;
  },
  'broom-vang'() {   // Chổi Đuôi Én: cán đồng, tay nắm xoắn, quả cầu đồng ở mũi, lông tách đôi đuôi én
    const o = [part(new THREE.CylinderGeometry(0.02, 0.02, 1.32, 8), C('brass'), M(0, 0, 0.3, PI / 2)), part(new THREE.SphereGeometry(0.045, 10, 7), C('brass'), M(0, 0, 0.98))];
    for (let i = 0; i < 9; i++) o.push(part(new THREE.TorusGeometry(0.025, 0.006, 3, 8), C('woodD'), M(0, 0, 0.42 + i * 0.022, 0.25, 0, 0)));
    for (const sx of [-1, 1]) o.push(part(warp(new THREE.ConeGeometry(0.075, 0.62, 9), v => { v.z *= 0.7; }), mix('flowerYellow', 'sand', 0.38), M(sx * 0.11, 0, -0.62, -PI / 2, 0, sx * -0.38)));
    o.push(part(new THREE.TorusGeometry(0.04, 0.01, 4, 9), C('woodD'), M(0, 0, -0.33)));
    return o;
  },
  'broom-sao'() {   // Chổi Sao Băng: cán màu trời đêm, sao 5 cánh sáng ở mũi, đuôi sao chổi xanh → trắng
    return [part(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 8), NIGHT(), M(0, 0, 0.3, PI / 2)), star(0.08, 0.03, C('lampGlow'), M(0, 0.02, 1.0)),
      tail()];
    function tail() {   // đuôi sao chổi: 1 nón dài thuôn, màu đỉnh chuyển xanh → trắng ra đuôi
      const g = part(new THREE.ConeGeometry(0.12, 1.1, 13, 1), C('rubikB'), M(0, 0, -0.85, -PI / 2)), p = g.attributes.position, c = g.attributes.color, A = C('rubikB'), B = C('flowerWhite'), t = new THREE.Color();
      for (let i = 0; i < p.count; i++) { t.copy(A).lerp(B, Math.min(1, Math.max(0, (-p.getZ(i) - 0.3) / 1.1))); c.setXYZ(i, t.r, t.g, t.b); } return g;
    }
  },
};
const broomGeo = new Map();
export function broomArt(type, icon) {
  if (type === 'broom' && !icon) return null;   // giữ model CC0 gỗ sồi
  if (!BROOM[type]) type = 'broom-tap';
  let g = broomGeo.get(type); if (!g) { g = mergeGeometries(BROOM[type]()); g.computeBoundingSphere(); g.userData.shared = true; broomGeo.set(type, g); }
  const grp = new THREE.Group(), m = new THREE.Mesh(g, mats().solid); m.castShadow = true; grp.add(m); addOutline(grp); return grp;
}

// ---------- biểu tượng cửa hàng/cặp chụp từ model ----------
const ICON_IDS = [...Object.keys(WEAR_BUILD), ...Object.keys(BROOM)];
function iconObj(id) {
  if (BROOM[id]) { const g = broomArt(id, true); g.rotation.y = -PI / 2.6; return g; }
  const g = new THREE.Group(); for (const x of build(WEAR_BUILD[id](K0))) g.add(x.mesh);
  if (CAPE[id] || PACK[id]) g.rotation.y = PI * 0.82;   // nhìn từ sau lưng (vạt áo, ba lô)
  return g;
}
const done = new Set();
export function wearIcon(id, renderer) {
  if (done.has(id) || !renderer) return; done.add(id);
  const o = iconObj(id); o.updateMatrixWorld(true); const bs = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
  bs.radius *= BROOM[id] ? 0.8 : 0.72; bs.view = BROOM[id] ? [0.62, 0.52, 0.58] : [0.94, 0.24, 0.24];   // khung chặt hơn, nhìn ngang (món đeo cao/mảnh)
  snapIcon('w:' + id, o, bs, renderer); o.traverse(m => { if (m.isMesh && !m.userData.outline && !m.geometry.userData.shared) m.geometry.dispose(); });
}
export const wearImg = (id, px = 38) => lootImg('w:' + id, px);
export function warmWearIcons(renderer, idle) { const L = ICON_IDS.filter(id => !done.has(id)); const step = () => { const id = L.shift(); if (!id) return; try { wearIcon(id, renderer); } catch (e) { console.warn('wear icon', id, e); } if (L.length) (idle || setTimeout)(step); }; step(); }
