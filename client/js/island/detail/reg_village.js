// detail/reg_village.js — LỚP CHI TIẾT đợt 2: Làng Cổ Việt Nam (concept reg_village/chi-tiet.json). Toạ độ cục bộ vùng (u, v), y tuyệt đối.
// Thêm: ao sen (mặt nước + 21 lá sen + 8 hoa) · 6 dân làng nón lá (3 người gánh hàng) · 20 đoạn hàng rào tre trước 5 nhà tranh
//       · 16 chậu hoa đá (thềm đình, giếng, cửa nhà) · 40 khóm cỏ/rêu chân tường (instanced) · 6 bạn nhỏ dọc đường từ cổng làng tới đình.
// Lần vẽ thêm: 2 (khối tĩnh + cỏ). Không đăng ký va chạm → không chặn lối đi. Bỏ: mái đình (vật liệu), cây đa (đã có model, không vẽ lại).
import { THREE, Batch, COL, S, rng, detailGroup, addStatic, addInstanced, tuftGeo, fence, pot, kid } from './common.js';
import { REGIONS } from '../regions/plan.js';

const HUTS = [[55, 47, 0.1], [76, 55, -0.2], [97, 40, 0.3], [21, 55, 0], [42, 76, 0.2], [80, -47, -0.1], [97, -21, 0.4]];
const loc = (u, v, r, lx, lz) => [u + lx * Math.cos(r) + lz * Math.sin(r), v - lx * Math.sin(r) + lz * Math.cos(r)];

export function buildDetail(ctx, root) {
  const R = REGIONS.find(r => r.id === 'village'), g = detailGroup('reg_village'), b = new Batch(), rnd = rng(5502), Y = 1.6;
  // --- ao sen trước đình: mặt nước r 10 + 21 lá sen (Fibonacci) + 8 hoa sen hồng ---
  const P = [34, 34];
  b.cyl(P[0], 0.3, P[1], 10, 0.05, '#4f8a7a', 21);
  for (let i = 0; i < 21; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 21) * 8.2, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r, s = 0.7 + rnd() * 0.4;
    b.add(new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 0.05, 9), i % 3 ? COL.green : COL.greenD, u, 0.4, v); }
  for (let i = 0; i < 8; i++) { const a = i * 2.39996 + 1, r = Math.sqrt((i + 0.5) / 8) * 5.6, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r;
    b.cyl(u, 0.4, v, 0.02, 0.35, COL.greenD, 4); b.add(new THREE.ConeGeometry(0.2, 0.28, 6), COL.pink, u, 0.78, v); b.add(new THREE.SphereGeometry(0.07, 5, 4), COL.yellow, u, 0.92, v); }
  // --- dân làng nón lá: 6 người trên sân đình / ngõ, 3 người gánh hàng (đòn gánh + 2 thúng) ---
  const vill = [[30, -24, 0.4], [37, -22.5, -0.6], [34, -17, 3.0], [27, -15, 1.5], [41, -14, -2.2], [20, -12, 0.2]];
  vill.forEach(([u, v, ry], i) => { kid(b, u, Y, v, ry, [COL.wood, COL.cream, COL.blue][i % 3], { hat: true, s: 1.05 });
    if (i % 2 === 0) { const c = Math.cos(ry), s = Math.sin(ry); b.add(new THREE.BoxGeometry(1.5, 0.05, 0.05), COL.bamboo, u, Y + 1.25, v, ry + Math.PI / 2);
      for (const k of [-0.7, 0.7]) { const x = u + c * k, z = v - s * k; b.cyl(x, Y + 0.55, z, 0.25, 0.3, COL.wood, 8, 0.2); b.cyl(x, Y + 0.85, z, 0.012, 0.4, COL.woodD, 3); } } });
  // --- 20 đoạn hàng rào tre: 4 đoạn (2 bên lối cửa) trước mỗi nhà tranh 1–5 ---
  for (const [u, v, r] of HUTS.slice(0, 5)) for (const [a0, a1] of [[-6.5, -3.9], [-3.9, -1.3], [1.3, 3.9], [3.9, 6.5]]) {
    const p = loc(u, v, r, a0, 6.1), q = loc(u, v, r, a1, 6.1); fence(b, p[0], p[1], q[0], q[1], Y, { h: 1.0, col: COL.bamboo, post: COL.bamboo });
  }
  // --- 16 chậu hoa đá: 6 thềm đình · 4 quanh giếng · 6 cửa nhà 1–3 ---
  [-7.3, -4.2, -1.7, 1.7, 4.2, 7.3].forEach((dx, i) => pot(b, 34 + dx, Y + 0.01, -27.6, i % 2 ? COL.yellow : COL.redF));
  for (const [dx, dz] of [[-1.9, 0], [1.9, 0], [0, -1.9], [0, 1.9]]) pot(b, 13 + dx, Y, 8 + dz, COL.pink, 0.9);
  for (const [u, v, r] of HUTS.slice(0, 3)) for (const lx of [-1.4, 1.4]) { const p = loc(u, v, r, lx, 2.9); pot(b, p[0], Y, p[1], COL.redF); }
  // --- 6 bạn nhỏ trên đường từ cổng làng tới đình ---
  const dl = Math.hypot(...R.c), gd = [-R.c[0] / dl, -R.c[1] / dl], G = [gd[0] * 118, gd[1] * 118], shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) { const t = 0.15 + i * 0.12, u = G[0] + (36 - G[0]) * t + (i % 2 ? 2.6 : -2.6), v = G[1] + (-16 - G[1]) * t; kid(b, u, Y, v, 2.4 + i * 0.7, shirts[i % 3]); }
  addStatic(g, b);
  // --- 40 khóm cỏ/rêu chân tường: 16 nền đình, 16 chân nhà tranh, 8 giếng ---
  const t = [];
  for (let i = 0; i < 16; i++) { const e = i / 16 * 4, side = Math.floor(e), k = e - side * 1, sg = side < 2 ? 1 : -1;
    const x = side % 2 === 0 ? 34 + (k * 2 - 1) * 8.1 * sg : 34 + sg * 8.1, z = side % 2 === 0 ? -34 + sg * 5.6 : -34 - (k * 2 - 1) * 5.6 * sg; t.push([x, Y, z, 0.9 + rnd() * 0.5, rnd() * 6.28]); }
  HUTS.forEach(([u, v, r], i) => { for (let k = 0; k < 2 + (i < 2 ? 1 : 0); k++) { const lx = (k ? 1 : -1) * (4.3 + rnd() * 0.3), p = loc(u, v, r, lx, (rnd() - 0.5) * 3); t.push([p[0], Y, p[1], 0.8 + rnd() * 0.6, rnd() * 6.28]); } });
  while (t.length < 32) { const p = loc(55, 47, 0.1, 4.4, 1.5); t.push([p[0] + rnd(), Y, p[1] + rnd(), 1, rnd() * 6]); }
  for (let i = 0; t.length < 40; i++) { const a = i / 8 * 6.2832; t.push([13 + Math.cos(a) * 1.7, Y, 8 + Math.sin(a) * 1.7, 0.8 + rnd() * 0.4, rnd() * 6.28]); }
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), t, 0.4, { shadow: false });
  root.add(g); return g;
}
