// train/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Đảo Đồi Thông (concept: antigravity-viec/ket-qua/…-nhom-n/islet).
// Chỉ THÊM: cổng gỗ trước miệng hầm, cầu ván + lan can dọc đường ray, đèn đá, biển chỉ đường, thông non, đá rêu, hoa dại, gốc cây & nấm, ghế khúc gỗ.
// Toạ độ thế giới; theo đường ray (route.js at(s)). Mọi thứ cao > 0,5 m đặt ngoài hành lang ray ±4 m. 4 khối gộp (solid, soft, glow, cloth).
import { ISLET, TUNNEL, at, nearest, isletHeight } from './route.js';
import { Detail, COL, PHI, TAU } from '../detail/lib.js';

export function buildDetail(ctx, root) {
  const k = new Detail('islet', 20261206 + 4), rnd = k.rnd, H = (x, z) => isletHeight(x, z);
  const P = (s, l) => { const p = at(s); return [p.x - p.tz * l, p.z + p.tx * l, p]; };   // điểm cách ray l mét (ngang)
  const s0 = TUNNEL.s0;

  // 1 · cổng gỗ trước miệng hầm (khung 2 cột + xà + 2 thanh chống + 2 đèn lồng + dây cờ)
  { const p = at(s0 - 3.4), ry = Math.atan2(p.tx, p.tz), y = p.y;
    k.count('cong');
    k.frame(p.x, y, p.z, ry, () => {
      for (const s of [-1, 1]) { k.box(s * 3.1, 2.2, 0, 0.42, 4.4, 0.42, COL.wood); k.box(s * 3.1, 0.12, 0, 0.7, 0.24, 0.7, COL.stoneD);
        k.bar([s * 3.1, 3.0, 0], [s * 1.9, 4.3, 0], 0.18, COL.woodD); }
      k.box(0, 4.55, 0, 7.4, 0.36, 0.5, COL.woodD); k.box(0, 4.98, 0, 8.2, 0.16, 0.7, COL.roofD);
      for (const s of [-1, 1]) { k.box(s * 4.2, 4.98, 0, 0.9, 0.16, 0.7, COL.roofD, 0, 0, s * 0.4); k.in('glow', () => k.cyl(s * 1.2, 3.7, 0.0, 0.16, 0.42, COL.glow, 6)); k.cyl(s * 1.2, 4.2, 0, 0.02, 0.35, COL.iron, 4); k.cone(s * 1.2, 4.12, 0, 0.24, 0.16, COL.woodD, 6); }
      k.in('cloth', () => { for (let i = 0; i < 7; i++) { const x = -3.0 + i, c = [COL.red, COL.yellow, COL.blue, COL.green][i % 4]; k.tri3([x - 0.3, 4.38, 0.05], [x + 0.3, 4.38, 0.05], [x, 3.9, 0.05], c); } });
    });
  }

  // 2 · cầu ván dọc ray (bên +5,6 m): ván 1,5 m × 1,3 m, lan can ngoài 0,9 m có khe hở mỗi 6 m
  const wf = [], WS0 = s0 - 40, WS1 = s0 - 4;
  { let n = 0;
    for (let s = WS0; s < WS1; s += 1.5) {
      const [x, z, p] = P(s, 5.6), [x2, z2] = P(s + 1.5, 5.6), h = H(x, z) + 0.07, h2 = H(x2, z2) + 0.07;
      if (Math.abs(h - p.y) > 6) continue;
      k.in('soft', () => k.bar([x, h, z], [x2, h2, z2], 1.3, (n % 2) ? COL.woodL : COL.wood, 0.08));
      const [rx, rz] = P(s, 6.35); const rh = H(rx, rz);
      k.in('soft', () => { k.cyl(rx, rh, rz, 0.06, 1.0, COL.woodD, 5);
      if ((n % 4) !== 3) { const [qx, qz] = P(s + 1.5, 6.35), qh = H(qx, qz); k.bar([rx, rh + 0.9, rz], [qx, qh + 0.9, qz], 0.07, COL.wood); k.bar([rx, rh + 0.5, rz], [qx, qh + 0.5, qz], 0.05, COL.woodL); } });
      wf.push([s, x, z]); n++;
    } k.count('van', n); }

  // đồ mảnh (đèn đá, biển, ghế khúc): xếp vào khối 'soft' không va chạm — xe nhanh dễ xuyên cọc 0,2 m
  k.in('soft', () => {
  // 3 · đèn đá rêu (8) hai bên cầu ván & lối trước cổng
  [-38, -32, -26, -20, -14, -8].forEach((d, i) => { const [x, z] = P(s0 + d, 7.2), h = H(x, z); k.cyl(x, h, z, 0.2, 0.9, COL.stone, 6, 0.15); k.box(x, h + 1.0, z, 0.5, 0.36, 0.5, COL.stoneL); k.in('glow', () => k.box(x, h + 1.0, z, 0.3, 0.3, 0.52, COL.glow)); k.cone(x, h + 1.18, z, 0.45, 0.28, COL.stoneD, 4, Math.PI / 4); k.count('den-da'); });
  for (const s of [-1, 1]) { const [x, z] = P(s0 - 4.5, s * 7.4), h = H(x, z); k.cyl(x, h, z, 0.2, 0.9, COL.stone, 6, 0.15); k.box(x, h + 1.0, z, 0.5, 0.36, 0.5, COL.stoneL); k.in('glow', () => k.box(x, h + 1.0, z, 0.3, 0.3, 0.52, COL.glow)); k.cone(x, h + 1.18, z, 0.45, 0.28, COL.stoneD, 4, Math.PI / 4); k.count('den-da'); }

  // 4 · biển chỉ đường (3) · ghế khúc gỗ (4) trên điểm ngắm
  [[-36, 8.4], [-22, 8.8], [-9, 8.4]].forEach(([d, l], i) => { const [x, z] = P(s0 + d, l), h = H(x, z), p = at(s0 + d); k.signpost(x, h, z, Math.atan2(p.tx, p.tz) + (i % 2 ? 0.4 : -0.4), 1.1, 2.1, [COL.green, COL.blue, COL.orange][i], COL.yellow); });
  [-33, -23, -15, -7].forEach((d, i) => { const [x, z, p] = P(s0 + d, 8.0), h = H(x, z), ry = Math.atan2(p.tx, p.tz);
    k.frame(x, h, z, ry, () => { k.count('ghe-khuc'); k.bar([-0.9, 0.38, 0], [0.9, 0.4, 0], 0.4, COL.wood); k.box(-0.62, 0.15, 0, 0.18, 0.3, 0.3, COL.woodD); k.box(0.62, 0.15, 0, 0.18, 0.3, 0.3, COL.woodD); }); });

  });

  // 5 · thông non (26) trên đồi: né ray, hầm, cầu ván; nghiêng không cần, cỡ 2,5–3,6 m theo φ
  const Cc = ISLET.c, trees = [];
  for (let t = 0; t < 900 && trees.length < 26; t++) {
    const a = rnd() * TAU, r = (0.18 + 0.82 * Math.sqrt(rnd())) * 92, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r, h = H(x, z);
    if (h < 3.6 || h > 46) continue; const q = nearest(x, z); if (q.d < 10) continue;
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 4.2)) continue;
    if (wf.some(([, wx, wz]) => Math.hypot(wx - x, wz - z) < 5)) continue;
    trees.push([x, z, h]);
  }
  trees.forEach(([x, z, h], i) => { k.cyl(x, h - 0.1, z, 0.46, 1.5, COL.woodD, 6, 0.3); k.pine(x, h - 0.1, z, 2.5 + rnd() * 1.1 + (i % 3) * 0.2, 1.7 + rnd() * 0.9, i % 2 ? COL.leaf : COL.forest, COL.leafD); });

  // 6 · đá rêu (20) · hoa dại (36) · gốc cây & nấm (10)
  const spots = (n, minD, maxH = 46, minH = 3.4, gap = 0) => { const out = []; for (let t = 0; t < 1400 && out.length < n; t++) { const a = rnd() * TAU, r = (0.1 + 0.9 * Math.sqrt(rnd())) * 96, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r, h = H(x, z); if (h < minH || h > maxH) continue; if (nearest(x, z).d < minD) continue; if (gap && trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < gap)) continue; out.push([x, z, h]); } return out; };
  spots(20, 8.5).forEach(([x, z, h], i) => k.rock(x, h - 0.12, z, 0.7 + rnd() * 0.9, i % 3 ? COL.rock : COL.rockL, true));
  spots(36, 6.5, 46, 3.2, 1.5).forEach(([x, z, h], i) => k.tuft(x, h, z, 0.7 + rnd() * 0.5, [[COL.yellow, COL.white], [COL.pink, COL.white], [COL.orange, COL.yellow]][i % 3]));
  spots(10, 9.5, 46, 3.6, 2).forEach(([x, z, h], i) => { k.count('goc'); k.cyl(x, h - 0.05, z, 0.46, 0.45, COL.woodD, 7, 0.4); k.cyl(x, h + 0.3, z, 0.31, 0.06, COL.woodL, 7);
    for (let m = 0; m < 2; m++) { const a = rnd() * TAU, mx = x + Math.cos(a) * 0.6, mz = z + Math.sin(a) * 0.6, mh = H(mx, mz); k.cyl(mx, mh, mz, 0.04, 0.18, COL.white, 5); k.ball(mx, mh + 0.2, mz, 0.12, COL.red, 1, 0.55, 1, 6); } });

  return k.finish(root, { khu: 'islet' });
}
