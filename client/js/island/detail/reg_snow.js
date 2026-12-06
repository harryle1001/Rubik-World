// detail/reg_snow.js — LỚP CHI TIẾT đợt 2 (vòng 2): Núi Tuyết & Đài khí tượng.
// Gộp 1 static Batch + 1 glow Batch + gộp InstancedMesh theo loại (≤ 11 lần vẽ mức 0, +0 mức 2 ?low).
import { THREE, Batch, COL, rng, detailGroup, addStatic, addGlow, addInstanced, snowPineGeo, tuftGeo, snowman, lantern, fence, pot, kid, moundGeo, crate, barrel, signpost, bushGeo } from './common.js';
import { buildRegSnowPlus } from './reg_snow-plus.js';
import { REGIONS, PEAK } from '../regions/plan.js';

export function buildDetail(ctx, root) {
  const R = REGIONS.find(r => r.id === 'snow'), g = detailGroup('reg_snow'), b = new Batch(), pb = new Batch(), glow = new Batch(), rnd = rng(5501), Y = PEAK;
  const A = [34, 1.6, 118];

  // --- hàng rào quanh sân đỉnh (bán kính 7,3 m): bỏ 2 lối ra (về phía nam + về cáp treo) ---
  const gaps = [[Math.PI / 2, 0.52], [0.64, 0.38]], NS = 16, rr = 7.3;
  for (let k = 0; k < NS; k++) {
    const a0 = k / NS * 6.2832, a1 = (k + 1) / NS * 6.2832, am = (a0 + a1) / 2;
    if (gaps.some(([c, w]) => Math.abs(Math.atan2(Math.sin(am - c), Math.cos(am - c))) < w)) continue;
    fence(b, Math.cos(a0) * rr, Math.sin(a0) * rr, Math.cos(a1) * rr, Math.sin(a1) * rr, Y, { snow: true });
  }

  // --- người tuyết trên sân trạm (cạnh nhà đài, cạnh lều khí tượng, cạnh cột gió) ---
  snowman(b, -6.9, Y, -2.2, 0.45, 0.9);
  snowman(b, 1.9, Y, -1.9, -0.35, 0.95);
  snowman(b, 2.1, Y, 3.6, -0.6, 0.85);

  // --- 4 đèn lồng dưới mái hiên trước nhà đài (đỏ ngoài, vàng cạnh cửa) + 2 cột đèn cổng nam ---
  [[-5.8, -2.55, COL.red], [-3.6, -2.55, COL.yellow], [-1.2, -2.55, COL.yellow], [1.1, -2.55, COL.red]].forEach(([x, z, col]) => {
    b.cyl(x, Y + 3.45, z, 0.012, 0.25, COL.iron, 4);
    b.cyl(x, Y + 2.95, z, 0.19, 0.46, col, 7, 0.15);
    b.cyl(x, Y + 2.91, z, 0.09, 0.04, COL.yellow, 6);
    glow.add(new THREE.SphereGeometry(0.14, 5, 4), COL.yellow, x, Y + 3.16, z);
  });
  for (const x of [-6.4, 6.2]) {
    const z = x < 0 ? 3.5 : -0.4;
    b.cyl(x, Y, z, 0.07, 2.4, COL.woodD, 6);
    b.box(x - 0.28, x + 0.28, Y + 2.4, Y + 2.48, z - 0.05, z + 0.05, COL.woodD);
    lantern(b, glow, x, Y + 2.4, z, 0.85);
  }

  // --- 16 chậu hoa đá: 4 cạnh cửa nhà đài, 6 chân tường sau, 6 quanh ga cáp treo ---
  [[-3.65, -2.3], [-1.15, -2.3], [-4.35, -2.35], [-0.45, -2.35]].forEach(([u, v], i) => pot(b, u, Y, v, i % 2 ? COL.yellow : COL.redF));
  for (let i = 0; i < 6; i++) pot(b, -6.9 + i * 1.5 + 0.5, Y, -8.55, i % 2 ? COL.pink : COL.redF);
  for (const [dx, dz] of [[-3.5, -3], [3.5, -3], [-3.5, 3], [3.5, 3], [0, 3.1], [0, -3.1]]) pot(b, A[0] + dx, A[1], A[2] + dz, COL.redF, 0.9);

  // --- bạn nhỏ rải theo lối cáp treo (ga A → đỉnh), lệch khỏi tim lối ---
  const shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) {
    const t = 0.12 + i * 0.138;
    const u = A[0] + (8 - A[0]) * t + (i % 2 ? 2.6 : -2.6);
    const v = A[2] + (6 - A[2]) * t + (i % 2 ? -1 : 1);
    kid(pb, u, R.h(u, v), v, 0.9 * i, shirts[i % 3], { s: 0.95 });
  }

  // --- bậc đá 22 bậc đoạn trên + đèn lồng mỗi 5 bậc ---
  {
    const dx = A[0] - 8, dz = A[2] - 6, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ang = Math.atan2(ux, uz), ox = -uz * 4, oz = ux * 4;
    for (let i = 0; i < 22; i++) {
      const d = 8.2 + i * 1.5, u = 8 + ux * d + ox, v = 6 + uz * d + oz, h = R.h(u, v);
      b.add(new THREE.BoxGeometry(2.4, 0.3, 0.95), i % 2 ? '#948a7b' : '#a79d8e', u, h + 0.1, v, ang);
      b.add(new THREE.BoxGeometry(2.5, 0.06, 1.0), COL.snow, u, h + 0.27, v, ang);
      if (i % 5 === 2) {
        for (const sd of [-1, 1]) {
          const px = u - uz * sd * 1.4, pz = v + ux * sd * 1.4, ph = R.h(px, pz);
          b.cyl(px, ph, pz, 0.07, 1.3, COL.woodD, 5);
          if (sd > 0) lantern(b, glow, px, ph + 1.3, pz, 0.8);
        }
      }
    }
  }

  // --- thùng gỗ (bên trái nhà đài + sân đỉnh) & phuy, biển chỉ dẫn ---
  [[-7.3, -4.4, 0.15, 0], [-7.4, -3.5, 0.4, 0], [-7.35, -3.95, 0.25, 0.72], [-8.0, -6.2, 0.9, 0], [-7.5, -5.3, 0.5, 0], [3.6, -6.8, 1.0, 0]].forEach(([u, v, r, dy]) => {
    crate(b, u, Y + dy, v, r, 0.88);
  });
  for (const [u, v] of [[-7.4, -1.6], [6.1, 1.8]]) barrel(b, u, Y, v);
  [[4.5, 8.8, -0.4, COL.blue], [A[0] + 4.8, A[2] - 3.6, 0.2, COL.yellow], [20, 30, 0.5, COL.red]].forEach(([u, v, r, c]) => signpost(b, u, R.h(u, v), v, r, c));

  // --- phần mở rộng (áo mặt tiền + mái ngói tuyết + tháp gió + lều + vách đá phân tầng + cụm thông) dùng chung b, glow ---
  const midPines = [];
  for (let i = 0; midPines.length < 30 && i < 400; i++) {
    const a = i * 2.39996 + rnd(), r = 14 + rnd() * 34, u = Math.cos(a) * r, v = Math.sin(a) * r;
    if (Math.hypot(u - 21 * 0.4 - 8, v - 60 * 0.4) < 3.5) continue;
    midPines.push([u, R.h(u, v) - 0.12, v, 0.75 + rnd() * 0.55, rnd() * 6.28]);
  }
  for (let i = 0, n0 = midPines.length; midPines.length < n0 + 16 && i < 200; i++) {
    const a = i * 2.39996 + rnd() * 0.4, r = 52 + rnd() * 14, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 14 || h > 40 || Math.hypot(u - 21, v - 62) < 22) continue;
    midPines.push([u, h - 0.12, v, 0.85 + rnd() * 0.5, rnd() * 6.28]);
  }

  buildRegSnowPlus(R, g, { b, glow, midPines });

  { const pm = addStatic(g, pb); if (pm) pm.name = 'person-detail'; }
  addStatic(g, b);
  addGlow(g, glow);

  // --- đống tuyết (24) · bụi thấp chân núi (24) · 40 khóm rêu/cỏ ---
  const mo = [];
  for (let i = 0; i < 24; i++) { const a = i * 2.39996, r = 11 + rnd() * 34, u = Math.cos(a) * r, v = Math.sin(a) * r; mo.push([u, R.h(u, v) - 0.05, v, 0.75 + rnd() * 0.9, rnd() * 6.28]); }
  addInstanced(g, moundGeo(), mo, 1.4, { shadow: false, name: 'detail-grass' });

  const bu = [];
  for (let i = 0; i < 24; i++) { const a = i * 2.39996 + 1, r = 54 + rnd() * 34, u = Math.cos(a) * r, v = Math.sin(a) * r; if (R.h(u, v) < 4) continue; bu.push([u, R.h(u, v) - 0.05, v, 0.6 + rnd() * 0.5, rnd() * 6.28]); }
  addInstanced(g, bushGeo('#4f9a4a', '#357040'), bu, 1.0, { shadow: false });

  const tufts = [];
  for (let i = 0; i < 24; i++) { const e = i / 24 * (2 * (8.6 + 5.6)), p = e < 8.6 ? [-6.8 + e, -8.45] : e < 14.2 ? [1.8, -8.3 + (e - 8.6)] : e < 22.8 ? [1.8 - (e - 14.2), -2.65] : [-6.8, -2.7 - (e - 22.8) * 0.9]; tufts.push([p[0] + (rnd() - 0.5) * 0.3, Y + 0.02, p[1] + (rnd() - 0.5) * 0.3, 0.8 + rnd() * 0.6, rnd() * 6.28]); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, u = A[0] + Math.cos(a) * 4.4, v = A[2] + Math.sin(a) * 3.6; tufts.push([u, R.h(u, v) + 0.02, v, 0.8 + rnd() * 0.6, rnd() * 6.28]); }
  addInstanced(g, tuftGeo(), tufts, 0.4, { shadow: false, name: 'detail-grass' });

  // 1 InstancedMesh gộp toàn bộ thông 3 tầng
  addInstanced(g, snowPineGeo(), midPines, 2.3);

  root.add(g); return g;
}
