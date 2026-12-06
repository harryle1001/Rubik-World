// detail/reg_village.js — LỚP CHI TIẾT đợt 2: Làng Cổ Việt Nam (concept reg_village/chi-tiet.json). Toạ độ cục bộ vùng (u, v), y tuyệt đối.
// Thêm: ao sen (mặt nước + 21 lá sen + 8 hoa) · 6 dân làng nón lá (3 người gánh hàng) · 20 đoạn hàng rào tre trước 5 nhà tranh
//       · 16 chậu hoa đá (thềm đình, giếng, cửa nhà) · 40 khóm cỏ/rêu chân tường (instanced) · 6 bạn nhỏ dọc đường từ cổng làng tới đình.
// Lần vẽ thêm: 2 (vòng 1) + 9 (vòng 2: tre, bụi, cây, chuối, cau, rơm, chum, hoa dại, cỏ cao). Không đăng ký va chạm → không chặn lối đi. Bỏ: mái đình (vật liệu), cây đa (đã có model, không vẽ lại).
import { THREE, Batch, COL, S, rng, detailGroup, addStatic, addInstanced, tuftGeo, fence, pot, kid, bushGeo, bambooGeo, bananaGeo, arecaGeo, hayGeo, jarGeo, speckGeo, roundTreeGeo, crate } from './common.js';
import { REGIONS } from '../regions/plan.js';

const HUTS = [[55, 47, 0.1], [76, 55, -0.2], [97, 40, 0.3], [21, 55, 0], [42, 76, 0.2], [80, -47, -0.1], [97, -21, 0.4]];
const loc = (u, v, r, lx, lz) => [u + lx * Math.cos(r) + lz * Math.sin(r), v - lx * Math.sin(r) + lz * Math.cos(r)];

export function buildDetail(ctx, root) {
  const R = REGIONS.find(r => r.id === 'village'), g = detailGroup('reg_village'), b = new Batch(), pb = new Batch(), rnd = rng(5502), Y = 1.6;
  // --- ao sen trước đình: mặt nước r 10 + 21 lá sen (Fibonacci) + 8 hoa sen hồng ---
  const P = [34, 34];
  b.cyl(P[0], 0.3, P[1], 10, 0.05, '#4f8a7a', 21);
  for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 40) * 8.2, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r, s = 0.7 + rnd() * 0.4;
    b.add(new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 0.05, 9), i % 3 ? COL.green : COL.greenD, u, 0.4, v); }
  for (let i = 0; i < 16; i++) { const a = i * 2.39996 + 1, r = Math.sqrt((i + 0.5) / 16) * 6.4, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r;
    b.cyl(u, 0.4, v, 0.02, 0.35, COL.greenD, 4); b.add(new THREE.ConeGeometry(0.2, 0.28, 6), COL.pink, u, 0.78, v); b.add(new THREE.SphereGeometry(0.07, 5, 4), COL.yellow, u, 0.92, v); }
  // --- dân làng nón lá: 6 người trên sân đình / ngõ, 3 người gánh hàng (đòn gánh + 2 thúng) ---
  const vill = [[30, -24, 0.4], [37, -22.5, -0.6], [34, -17, 3.0], [27, -15, 1.5], [41, -14, -2.2], [20, -12, 0.2]];
  vill.forEach(([u, v, ry], i) => { kid(pb, u, Y, v, ry, [COL.wood, COL.cream, COL.blue][i % 3], { hat: true, s: 1.05 });
    if (i % 2 === 0) { const c = Math.cos(ry), s = Math.sin(ry); pb.add(new THREE.BoxGeometry(1.5, 0.05, 0.05), COL.bamboo, u, Y + 1.25, v, ry + Math.PI / 2);
      for (const k of [-0.7, 0.7]) { const x = u + c * k, z = v - s * k; pb.cyl(x, Y + 0.55, z, 0.25, 0.3, COL.wood, 8, 0.2); pb.cyl(x, Y + 0.85, z, 0.012, 0.4, COL.woodD, 3); } } });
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
  for (let i = 0; i < 6; i++) { const t = 0.15 + i * 0.12, u = G[0] + (36 - G[0]) * t + (i % 2 ? 2.6 : -2.6), v = G[1] + (-16 - G[1]) * t; kid(pb, u, Y, v, 2.4 + i * 0.7, shirts[i % 3]); }
  // ===== VÒNG 2: dày hơn trong tầm nhìn từ người chơi (u 0…80, v −45…60) =====
  // lối đất nện từ giữa làng tới sân đình và tới xóm nhà tranh: đá lát (tấm dẹt) rải theo đường cong
  const path = (pts, n) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), k = t * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), f = k - j, u = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f + (rnd() - 0.5) * 1.2, v = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f + (rnd() - 0.5) * 1.2;
    b.add(new THREE.CylinderGeometry(0.5 + rnd() * 0.5, 0.6 + rnd() * 0.5, 0.04, 7), i % 3 ? '#c9a27a' : COL.stoneD, u, Y + 0.02, v); } };
  path([[-6, 8], [4, 2], [16, -8], [26, -16]], 26); path([[4, 2], [18, 14], [34, 22], [50, 34], [56, 44]], 30);
  path([[112, -24], [92, -22], [72, -20], [52, -20], [38, -21]], 40); path([[30, -18], [23, -7], [14, 6]], 14);
  for (let i = 0; i < 9; i++) b.add(new THREE.CylinderGeometry(0.35, 0.4, 0.1, 6), COL.stoneD, 3 + i * 3.2 + rnd(), Y + 0.04, 1 + i * 1.2 + rnd() * 2);   // đá bậc dọc lối
  // sân gạch trước đình + 2 sân gạch nhỏ trước nhà tranh
  for (const [u, v, w, d] of [[34, -12, 9, 4.5], [55, 52, 5, 3], [76, 60, 5, 3]]) for (let i = 0; i < Math.round(w * 1.6); i++) for (let j = 0; j < Math.round(d * 1.6); j++) b.box(u - w + i * 1.25 * w / (w * 1.6) * 1.6 + 0.04, u - w + (i + 1) * 1.25 * w / (w * 1.6) * 1.6 - 0.04, Y + 0.01, Y + 0.05, v - d + j * 1.25 * d / (d * 1.6) * 1.6 + 0.04, v - d + (j + 1) * 1.25 * d / (d * 1.6) * 1.6 - 0.04, (i + j) % 2 ? '#c8643c' : '#b4452e');
  // rào gỗ quanh vườn rau (48,22) + thêm trước ruộng
  fence(b, 40, 16, 56, 16, Y, { h: 0.9 }); fence(b, 56, 16, 56, 30, Y, { h: 0.9 }); fence(b, 40, 30, 56, 30, Y, { h: 0.9 }); fence(b, 40, 16, 40, 30, Y, { h: 0.9 });
  for (let i = 0; i < 12; i++) b.cyl(42 + (i % 6) * 2.6, Y, 19 + Math.floor(i / 6) * 8, 0.55, 0.3, '#6e4a30', 7, 0.5);   // luống rau
  for (let i = 0; i < 12; i++) b.add(new THREE.IcosahedronGeometry(0.34, 0), i % 3 ? COL.green : COL.greenD, 42 + (i % 6) * 2.6, Y + 0.45, 19 + Math.floor(i / 6) * 8);
  // cổng làng nhỏ (tam quan) ở đầu lối: 2 trụ + xà + mái ngói
  { const gx = 20, gz = -9; for (const sx of [-1, 1]) b.box(gx + sx * 2.1 - 0.35, gx + sx * 2.1 + 0.35, Y, Y + 4.2, gz - 0.35, gz + 0.35, COL.cream); b.box(gx - 2.8, gx + 2.8, Y + 4.2, Y + 4.7, gz - 0.55, gz + 0.55, COL.woodD); b.gable(gx - 3.2, gx + 3.2, gz - 1.0, gz + 1.0, Y + 4.7, 1.1, COL.roof); for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(0.3, 6, 4), COL.yellow, gx + sx * 2.1, Y + 4.55, gz); }
  // ===== VÒNG 3: nhìn từ trên cao — mảng ruộng lúa non/chín + luống rau, bờ ruộng, 6 nhà tranh nhỏ + sân phơi =====
  const FIELD = [[2, 36, 22, 16, 0], [-2, 60, 24, 14, 1], [-3, -50, 22, 14, 2], [70, -8, 22, 16, 1], [92, 14, 18, 12, 0], [64, 18, 14, 10, 2], [8, 84, 20, 12, 0], [96, -34, 16, 12, 1], [-14, 16, 14, 10, 1], [60, -40, 16, 12, 0], [-14, -8, 12, 10, 0]], FC = [['#5fae3a', '#86c840'], ['#e0a82e', '#f0c445'], ['#58b09c', '#8fd4b8']];
  FIELD.forEach(([fu, fv, w, d, ty], i) => { b.box(fu - w / 2 - 0.5, fu + w / 2 + 0.5, Y + 0.01, Y + 0.14, fv - d / 2 - 0.5, fv + d / 2 + 0.5, '#8a6a3e'); b.box(fu - w / 2, fu + w / 2, Y + 0.1, Y + 0.2, fv - d / 2, fv + d / 2, FC[ty][0]);
    for (let k = 0; k < Math.floor(d / 1.6); k++) b.box(fu - w / 2 + 0.2, fu + w / 2 - 0.2, Y + 0.2, Y + 0.28, fv - d / 2 + 0.6 + k * 1.6, fv - d / 2 + 0.9 + k * 1.6, FC[ty][1]); });
  [[-8, 78, 0.2], [34, 88, -0.2], [82, 76, 0.1], [105, 56, 0.3], [62, -62, -0.1], [-8, -34, 0.15]].forEach(([u, v, r]) => { const hb = new Batch(); hb.box(-3.2, 3.2, 0, 2.2, -2.2, 2.2, '#d9c8a6'); hb.box(-0.5, 0.5, 0, 1.6, 2.2, 2.26, '#6e4a30'); hb.gable(-3.8, 3.8, -2.8, 2.8, 2.2, 1.9, '#c9a458'); hb.box(-3.4, 3.4, 0, 0.25, -2.4, 2.4, '#948a7b'); b.list.push(hb.build().rotateY(r).translate(u, Y, v));
    const p = loc(u, v, r, 0, 6.4); b.box(p[0] - 2.4, p[0] + 2.4, Y + 0.01, Y + 0.07, p[1] - 1.8, p[1] + 1.8, '#c9a27a'); for (const dx of [-1.2, 1.2]) b.add(new THREE.CylinderGeometry(0.8, 0.8, 0.03, 9), COL.bamboo, p[0] + dx, Y + 0.09, p[1]); });
  { const pm = addStatic(g, pb); if (pm) pm.name = 'person-detail'; }   // người đứng yên: không chặn đường (như NPC)
  addStatic(g, b);
  const rr = rnd;
  // bụi tre trái cảnh (8) · bụi cây (16) · chuối (7) · cau (5) · đống rơm (9) · chum vại (12) · hoa dại (60) · cỏ cao (60)
  addInstanced(g, bambooGeo(), [[4, Y, -30, 1.1, 0], [8, Y, -34, 1, 1], [2, Y, -22, 0.9, 2], [12, Y, -38, 1.2, 3], [-4, Y, -26, 1, 4], [66, Y, 24, 1, 5], [70, Y, 18, 1.1, 6], [84, Y, 34, 0.9, 7], [-12, Y, 48, 1, 8], [-12, Y, 72, 1.1, 9], [-14, Y, 90, 1, 10], [20, Y, 96, 1.1, 11], [50, Y, 96, 1, 12], [104, Y, 70, 1.1, 13], [110, Y, 20, 1, 14], [108, Y, -30, 1.1, 15], [80, Y, -68, 1, 16], [30, Y, -66, 1.1, 17]], 3);
  const bush = []; for (let i = 0; bush.length < 30; i++) { const u = 6 + rr() * 56, v = -26 + rr() * 76; if (Math.hypot(u - 34, v - 34) < 12 || Math.hypot(u - 34, v + 34) < 12 || Math.hypot(u - 48, v - 23) < 10) continue; bush.push([u, Y, v, 0.8 + rr() * 0.7, rr() * 6.28]); } addInstanced(g, bushGeo(), bush, 1.3);
  addInstanced(g, roundTreeGeo(), [[-2, Y, 14, 1.2, 0], [10, Y, 30, 1.4, 1], [18, Y, -2, 1.1, 2], [24, Y, 40, 1.3, 3], [-6, Y, -8, 1.5, 4], [42, Y, 4, 1.2, 5]], 1.5);
  addInstanced(g, bananaGeo(), [[60, Y, 40, 1.2, 0], [63, Y, 44, 1, 1], [91, Y, 48, 1.1, 2], [49, Y, 62, 1.2, 3], [38, Y, 64, 1, 4], [100, Y, 52, 1.1, 5], [30, Y, 74, 1.2, 6]], 1.6);
  addInstanced(g, arecaGeo(), [[65, Y, 50, 1, 0], [86, Y, 62, 1.1, 1], [46, Y, 68, 1, 2], [101, Y, 30, 1.2, 3], [14, Y, -44, 1, 4], [-10, Y, 40, 1.1, 5], [-10, Y, 56, 1, 6], [-10, Y, 66, 1.1, 7], [30, Y, 92, 1, 8], [44, Y, 90, 1.1, 9], [78, Y, 90, 1, 10], [106, Y, 44, 1.1, 11], [60, Y, -70, 1, 12], [46, Y, -66, 1.1, 13]], 1);
  addInstanced(g, hayGeo(), [[50, Y, 40, 1, 0], [62, Y, 52, 1.1, 1], [82, Y, 60, 1, 2], [92, Y, 33, 1.2, 3], [27, Y, 50, 1, 4], [47, Y, 70, 1.1, 5], [74, Y, -40, 1, 6], [88, Y, -42, 1.1, 7], [100, Y, -14, 1, 8]], 1.2, { shadow: false });
  addInstanced(g, jarGeo(), [[10, Y, 12, 1, 0], [11.2, Y, 12.4, 0.9, 1], [32, Y, -20, 1, 2], [40, Y, -21, 1.1, 3], [50, Y, 46, 1, 4], [51.3, Y, 46.5, 0.9, 5], [72, Y, 52, 1, 6], [74, Y, 59, 1.1, 7], [20, Y, 58, 1, 8], [22, Y, 59, 0.9, 9], [92, Y, 36, 1, 10], [14, Y, 5, 1, 11]], 0.6, { shadow: false });
  const sp = []; for (let i = 0; i < 110; i++) { const u = 2 + rr() * 70, v = -30 + rr() * 80; sp.push([u, Y, v, 1 + rr() * 0.8, rr() * 6.28]); } addInstanced(g, speckGeo(), sp, 0.4, { shadow: false, name: 'detail-grass' });
  const tu = []; for (let i = 0; i < 150; i++) { const u = rr() * 80, v = -36 + rr() * 90; if (Math.hypot(u - 34, v - 34) < 11) continue; tu.push([u, Y, v, 1.2 + rr() * 0.8, rr() * 6.28]); } addInstanced(g, tuftGeo(COL.grass, COL.greenD), tu, 0.6, { shadow: false, name: 'detail-grass' });
  // --- 40 khóm cỏ/rêu chân tường: 16 nền đình, 16 chân nhà tranh, 8 giếng ---
  const t = [];
  for (let i = 0; i < 16; i++) { const e = i / 16 * 4, side = Math.floor(e), k = e - side * 1, sg = side < 2 ? 1 : -1;
    const x = side % 2 === 0 ? 34 + (k * 2 - 1) * 8.1 * sg : 34 + sg * 8.1, z = side % 2 === 0 ? -34 + sg * 5.6 : -34 - (k * 2 - 1) * 5.6 * sg; t.push([x, Y, z, 0.9 + rnd() * 0.5, rnd() * 6.28]); }
  HUTS.forEach(([u, v, r], i) => { for (let k = 0; k < 2 + (i < 2 ? 1 : 0); k++) { const lx = (k ? 1 : -1) * (4.3 + rnd() * 0.3), p = loc(u, v, r, lx, (rnd() - 0.5) * 3); t.push([p[0], Y, p[1], 0.8 + rnd() * 0.6, rnd() * 6.28]); } });
  while (t.length < 32) { const p = loc(55, 47, 0.1, 4.4, 1.5); t.push([p[0] + rnd(), Y, p[1] + rnd(), 1, rnd() * 6]); }
  for (let i = 0; t.length < 40; i++) { const a = i / 8 * 6.2832; t.push([13 + Math.cos(a) * 1.7, Y, 8 + Math.sin(a) * 1.7, 0.8 + rnd() * 0.4, rnd() * 6.28]); }
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), t, 0.4, { shadow: false, name: 'detail-grass' });
  root.add(g); return g;
}
