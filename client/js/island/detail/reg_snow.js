// detail/reg_snow.js — LỚP CHI TIẾT đợt 2: Núi Tuyết & Đài khí tượng (concept reg_snow/chi-tiet.json). Toạ độ cục bộ vùng (u, v), y tuyệt đối.
// Thêm: hàng rào gỗ phủ tuyết quanh sân đỉnh (có lối ra) · 2 người tuyết · 4 đèn lồng đỏ · 16 chậu hoa đá · tuyết trên mái/bậu cửa
//       · 40 khóm rêu/cỏ chân tường (instanced) · 16 thông phủ tuyết (instanced) · 6 bạn nhỏ dọc lối cáp treo.
// Lần vẽ thêm: 4 (vòng 1) + 3 (vòng 2: đống tuyết, thông sườn, bụi). Không đăng ký va chạm → không chặn lối đi.
import { THREE, Batch, COL, S, PHI, rng, detailGroup, addStatic, addGlow, addInstanced, snowPineGeo, tuftGeo, snowman, lantern, fence, pot, kid, moundGeo, crate, barrel, signpost, bunting, bushGeo } from './common.js';
import { buildRegSnowPlus } from './reg_snow-plus.js';
import { REGIONS, PEAK } from '../regions/plan.js';

export function buildDetail(ctx, root) {
  const R = REGIONS.find(r => r.id === 'snow'), g = detailGroup('reg_snow'), b = new Batch(), pb = new Batch(), glow = new Batch(), rnd = rng(5501), Y = PEAK;
  // --- hàng rào quanh sân đỉnh (bán kính 7,3 m = φ⁴+0,5): bỏ 2 lối ra (về phía nam + về cáp treo) ---
  const gaps = [[Math.PI / 2, 0.5], [0.64, 0.38]], NS = 16, rr = 7.3;
  for (let k = 0; k < NS; k++) {
    const a0 = k / NS * 6.2832, a1 = (k + 1) / NS * 6.2832, am = (a0 + a1) / 2;
    if (gaps.some(([c, w]) => Math.abs(Math.atan2(Math.sin(am - c), Math.cos(am - c))) < w)) continue;
    fence(b, Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, Y, { snow: true });
  }
  // --- tuyết phủ mái nhà đài + gờ cửa sổ ---
  b.box(-6.9, 1.9, Y + 3.7, Y + 3.86, -8.4, -2.6, COL.snow); b.box(-6.95, 1.95, Y + 3.62, Y + 3.7, -8.45, -2.55, COL.snow2);
  for (const x of [-5.6, 0]) b.box(x - 0.08, x + 1.38, Y + 1.14, Y + 1.22, -3.1, -2.88, COL.snow);
  // --- 2 người tuyết ở sân trạm ---
  snowman(b, -5.2, Y, 3.6, 0.5); snowman(b, -3.9, Y, 4.9, -0.4, 0.8);
  // --- 4 đèn lồng đỏ: 2 dưới mái hiên, 2 trên cột 2 bên lối ra phía nam ---
  for (const x of [-3.9, -1.0]) lantern(b, glow, x, Y + 3.2, -2.7);
  for (const x of [-3.4, 3.4]) { b.cyl(x, Y, 6.5, 0.07, 2.6, COL.woodD, 6); b.box(x - 0.3, x + 0.3, Y + 2.6, Y + 2.68, 6.45, 6.55, COL.woodD); lantern(b, glow, x, Y + 2.6, 6.5, 0.9); }
  // --- 16 chậu hoa đá: 4 cạnh bậc cửa, 6 chân tường đài, 6 quanh ga cáp treo ---
  [[-3.8, -2.45], [-1.0, -2.45], [-4.6, -2.3], [-0.2, -2.3]].forEach(([u, v], i) => pot(b, u, Y, v, i % 2 ? COL.yellow : COL.redF));
  for (let i = 0; i < 6; i++) pot(b, -6.9 + i * 1.5 + 0.5, Y, -8.55, i % 2 ? COL.pink : COL.redF);
  const A = [34, 1.6, 118];
  for (const [dx, dz] of [[-3.5, -3], [3.5, -3], [-3.5, 3], [3.5, 3], [0, 3.1], [0, -3.1]]) pot(b, A[0] + dx, A[1], A[2] + dz, COL.redF, 0.9);
  // --- bạn nhỏ rải theo lối cáp treo (ga A → đỉnh), lệch 2,6 m khỏi tim lối ---
  const shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.138, u = A[0] + (8 - A[0]) * t + (i % 2 ? 2.6 : -2.6), v = A[2] + (6 - A[2]) * t + (i % 2 ? -1 : 1); kid(pb, u, R.h(u, v), v, 0.9 * i, shirts[i % 3], { s: 0.95 }); }
  // ===== VÒNG 2: bậc đá + lan can dây + thùng gỗ + biển chỉ dẫn + dây cờ + đống tuyết + thêm thông =====
  // bậc đá từ sân đỉnh xuống theo hướng ga cáp (A), lệch 4 m khỏi tim lối: 22 bậc 2,2 × 0,28 × 0,9 m; đèn lồng trên cột mỗi 5 bậc
  { const dx = A[0] - 8, dz = A[2] - 6, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ang = Math.atan2(ux, uz), ox = -uz * 4, oz = ux * 4;
    for (let i = 0; i < 22; i++) { const d = 8.2 + i * 1.5, u = 8 + ux * d + ox, v = 6 + uz * d + oz, h = R.h(u, v);
      b.add(new THREE.BoxGeometry(2.4, 0.3, 0.95), i % 2 ? '#948a7b' : '#a79d8e', u, h + 0.1, v, ang); b.add(new THREE.BoxGeometry(2.5, 0.06, 1.0), COL.snow, u, h + 0.27, v, ang);
      if (i % 5 === 2) for (const sd of [-1, 1]) { const px = u - uz * sd * 1.4, pz = v + ux * sd * 1.4, ph = R.h(px, pz); b.cyl(px, ph, pz, 0.07, 1.3, COL.woodD, 5); if (sd > 0) lantern(b, glow, px, ph + 1.3, pz, 0.8); } } }
  // thùng gỗ + thùng phuy quanh đài (8 thùng, 3 phuy) · 5 biển chỉ dẫn · 3 dây cờ
  [[2.4, -9.2, 0.2], [3.3, -9.2, 0.7], [2.8, -9.0, 0.1], [-8.2, -5.2, 1.1], [-8.0, -6.4, 0.4], [4.6, 5.2, 0.3], [5.4, 5.6, 1], [-1.2, 6.3, 0.5]].forEach(([u, v, r], i) => crate(b, u, Y + (i === 2 ? 0.8 : 0), v, r, 0.9));
  for (const [u, v] of [[-7.4, -1.6], [-7.0, -0.8], [6.1, 1.8]]) barrel(b, u, Y, v);
  [[-3.6, 8.6, 0.3, COL.red], [3.8, 8.4, -0.3, COL.blue], [A[0] + 4.8, A[2] - 3.6, 0.2, COL.yellow], [20, 30, 0.5, COL.red], [-30, 20, 2.0, COL.blue]].forEach(([u, v, r, c]) => signpost(b, u, R.h(u, v), v, r, c));
  bunting(b, 5.5, Y + 7.9, -2, -6.4, Y + 3.6, -5.5, 9, 0.6); bunting(b, 5.5, Y + 7.9, -2, 4.4, Y + 2.1, 3.6, 5, 0.3); bunting(b, -6.4, Y + 3.6, -5.5, -6.4, Y + 3.6, 1.2, 5, 0.3);
  { const pm = addStatic(g, pb); if (pm) pm.name = 'person-detail'; }   // người đứng yên: không chặn đường (như NPC)
  addStatic(g, b); addGlow(g, glow);
  // 24 đống tuyết quanh đài + sườn · 30 thông phủ tuyết thêm sườn trên (r 14–48) · 24 bụi tuyết/cây thấp
  const mo = []; for (let i = 0; i < 24; i++) { const a = i * 2.39996, r = 10 + rnd() * 34, u = Math.cos(a) * r, v = Math.sin(a) * r; mo.push([u, R.h(u, v) - 0.05, v, 0.8 + rnd() * 1.0, rnd() * 6.28]); } addInstanced(g, moundGeo(), mo, 1.5, { shadow: false, name: 'detail-grass' });
  const p2 = []; for (let i = 0; p2.length < 30 && i < 400; i++) { const a = i * 2.39996 + rnd(), r = 14 + rnd() * 34, u = Math.cos(a) * r, v = Math.sin(a) * r; if (Math.hypot(u - 21 * 0.4 - 8, v - 60 * 0.4) < 3) continue; p2.push([u, R.h(u, v) - 0.1, v, 0.7 + rnd() * 0.6, rnd() * 6.28]); } addInstanced(g, snowPineGeo(), p2, 2.6);
  const bu = []; for (let i = 0; i < 24; i++) { const a = i * 2.39996 + 1, r = 54 + rnd() * 34, u = Math.cos(a) * r, v = Math.sin(a) * r; if (R.h(u, v) < 4) continue; bu.push([u, R.h(u, v) - 0.05, v, 0.6 + rnd() * 0.5, rnd() * 6.28]); } addInstanced(g, bushGeo('#5a8a52', '#3f6e44'), bu, 1, { shadow: false });
  // --- 40 khóm rêu/cỏ chân tường (24 đài khí tượng, 16 ga cáp treo) ---
  const tufts = [];
  for (let i = 0; i < 24; i++) { const e = i / 24 * (2 * (8.6 + 5.6)), p = e < 8.6 ? [-6.8 + e, -8.45] : e < 14.2 ? [1.8, -8.3 + (e - 8.6)] : e < 22.8 ? [1.8 - (e - 14.2), -2.65] : [-6.8, -2.7 - (e - 22.8) * 0.9]; tufts.push([p[0] + (rnd() - 0.5) * 0.3, Y + 0.02, p[1] + (rnd() - 0.5) * 0.3, 0.8 + rnd() * 0.6, rnd() * 6.28]); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, u = A[0] + Math.cos(a) * 4.4, v = A[2] + Math.sin(a) * 3.6; tufts.push([u, R.h(u, v) + 0.02, v, 0.8 + rnd() * 0.6, rnd() * 6.28]); }
  addInstanced(g, tuftGeo(), tufts, 0.4, { shadow: false, name: 'detail-grass' });
  // --- 16 thông phủ tuyết quanh chân đường tuyết (r 52–66 m, tránh lối cáp) ---
  const pines = [];
  for (let i = 0; pines.length < 16 && i < 200; i++) {
    const a = i * 2.39996 + rnd() * 0.4, r = 52 + rnd() * 14, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 14 || h > 40 || Math.hypot(u - 21, v - 62) < 22) continue;
    pines.push([u, h - 0.1, v, 0.85 + rnd() * 0.5, rnd() * 6.28]);
  }
  addInstanced(g, snowPineGeo(), pines, 2.6);
  buildRegSnowPlus(R, g);
  root.add(g); return g;
}
