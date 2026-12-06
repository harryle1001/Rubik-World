// train/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Đảo Đồi Thông (concept: antigravity-viec/ket-qua/…-nhom-n/islet).
// Chỉ THÊM: cổng gỗ trước miệng hầm, cầu ván + lan can dọc đường ray, đèn đá, biển chỉ đường, thông non, đá rêu, hoa dại, gốc cây & nấm, ghế khúc gỗ.
// Toạ độ thế giới; theo đường ray (route.js at(s)). Mọi thứ cao > 0,5 m đặt ngoài hành lang ray ±4 m. 4 khối gộp (solid, soft, glow, cloth).
import { ISLET, TUNNEL, RAIL_Y, at, nearest, isletHeight, isletNatural } from './route.js';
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

  // 2 · cầu ván dọc ray (trên thềm phẳng bên +2,75 m, cách mép ballast 1,7 m) + sàn ngắm cảnh phẳng tại s0−24
  const wf = [], WS0 = s0 - 40, WS1 = s0 - 5;
  { let n = 0;
    for (let s = WS0; s < WS1; s += 1.5) {
      const [x, z, p] = P(s, 2.75), [x2, z2, p2] = P(s + 1.5, 2.75), y1 = p.y - RAIL_Y - 0.34, y2 = p2.y - RAIL_Y - 0.34;
      k.in('soft', () => {
        k.bar([x, y1, z], [x2, y2, z2], 1.35, (n % 2) ? COL.woodL : COL.wood, 0.12);
        const [rx, rz] = P(s, 3.4), [qx, qz] = P(s + 1.5, 3.4);
        k.cyl(rx, y1 - 0.25, rz, 0.06, 1.15, COL.woodD, 5);
        if ((n % 4) !== 3) { k.bar([rx, y1 + 0.85, rz], [qx, y2 + 0.85, qz], 0.07, COL.wood); k.bar([rx, y1 + 0.45, rz], [qx, y2 + 0.45, qz], 0.05, COL.woodL); }
      });
      wf.push([s, x, z]); n++;
    } k.count('van', n); }
  // sàn ngắm cảnh phẳng (4,5 × 3,2 m) gắn nối ra từ cầu ván tại s0 − 24, có cọc chống xuống sườn đồi
  { const p = at(s0 - 24), ry = Math.atan2(p.tx, p.tz), dy = p.y - RAIL_Y - 0.34, [cx, cz] = P(s0 - 24, 5.1);
    k.frame(cx, dy, cz, ry, () => {
      k.in('soft', () => k.box(0, 0, 0, 3.2, 0.14, 4.5, COL.wood));
      for (const sx of [-1.4, 1.4]) for (const sz of [-2.0, 2.0]) {
        const wx = cx - p.tz * sx + p.tx * sz, wz = cz + p.tx * sx + p.tz * sz, gh = H(wx, wz);
        k.cyl(sx, gh - dy - 0.2, sz, 0.11, Math.max(0.3, dy - gh + 0.2), COL.woodD, 5);
      }
      k.in('soft', () => { k.count('ghe-khuc'); k.bar([0.4, 0.36, -1.0], [0.4, 0.38, 1.0], 0.42, COL.wood); k.box(0.4, 0.16, -0.7, 0.3, 0.26, 0.18, COL.woodD); k.box(0.4, 0.16, 0.7, 0.3, 0.26, 0.18, COL.woodD); });
    });
  }

  // đồ mảnh (đèn đá, biển, ghế khúc): xếp vào khối 'soft' không va chạm, đặt sát mặt thềm phẳng (CUT_W ≤ 4,2 m)
  k.in('soft', () => {
  // 3 · đèn đá rêu (8) dọc mép cầu ván (6) & 2 bên cổng hầm (2)
  [-38, -32, -26, -20, -14, -8].forEach(d => {
    const [x, z, p] = P(s0 + d, 3.75), h = p.y - RAIL_Y - 0.45;
    k.cyl(x, h, z, 0.2, 0.9, COL.stone, 6, 0.15); k.box(x, h + 1.0, z, 0.5, 0.36, 0.5, COL.stoneL);
    k.in('glow', () => k.box(x, h + 1.0, z, 0.3, 0.3, 0.52, COL.glow)); k.cone(x, h + 1.18, z, 0.45, 0.28, COL.stoneD, 4, Math.PI / 4); k.count('den-da');
  });
  for (const s of [-1, 1]) {
    const [x, z, p] = P(s0 - 4.5, s * 4.4), h = Math.min(H(x, z), p.y - RAIL_Y - 0.3);
    k.cyl(x, h, z, 0.2, 0.9, COL.stone, 6, 0.15); k.box(x, h + 1.0, z, 0.5, 0.36, 0.5, COL.stoneL);
    k.in('glow', () => k.box(x, h + 1.0, z, 0.3, 0.3, 0.52, COL.glow)); k.cone(x, h + 1.18, z, 0.45, 0.28, COL.stoneD, 4, Math.PI / 4); k.count('den-da');
  }

  // 4 · biển chỉ đường (3) & ghế khúc gỗ (3 thêm) trên chỗ bằng phẳng
  [[-36, 3.9], [-20, 3.9], [-8, -3.8]].forEach(([d, l], i) => {
    const [x, z, p] = P(s0 + d, l), h = p.y - RAIL_Y - 0.45;
    k.signpost(x, h, z, Math.atan2(p.tx, p.tz) + (l > 0 ? -0.5 : 0.5), 1.1, 2.1, [COL.green, COL.blue, COL.orange][i], COL.yellow);
  });
  [[-35, -3.5], [-16, -3.5], [-10, 3.8]].forEach(([d, l]) => {
    const [x, z, p] = P(s0 + d, l), h = p.y - RAIL_Y - 0.45, ry = Math.atan2(p.tx, p.tz);
    k.frame(x, h, z, ry, () => { k.count('ghe-khuc'); k.bar([-0.9, 0.36, 0], [0.9, 0.38, 0], 0.4, COL.wood); k.box(-0.62, 0.15, 0, 0.18, 0.3, 0.3, COL.woodD); k.box(0.62, 0.15, 0, 0.18, 0.3, 0.3, COL.woodD); });
  });

  });

  // 5 · thông non (32) trên đồi: né ray, hầm, vách xẻ (isletNatural - h > 1.8)
  const Cc = ISLET.c, trees = [];
  for (let t = 0; t < 1200 && trees.length < 32; t++) {
    const a = rnd() * TAU, r = (0.16 + 0.82 * Math.sqrt(rnd())) * 92, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r, h = H(x, z);
    if (h < 3.6 || h > 44 || isletNatural(x, z) - h > 1.8) continue; const q = nearest(x, z); if (q.dist < 10.5) continue;
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 4.2)) continue;
    if (wf.some(([, wx, wz]) => Math.hypot(wx - x, wz - z) < 5)) continue;
    trees.push([x, z, h]);
  }
  trees.forEach(([x, z, h], i) => { k.pine(x, h - 0.12, z, 2.8 + rnd() * 1.3 + (i % 3) * 0.2, 1.8 + rnd() * 0.8, i % 2 ? COL.leaf : COL.forest, COL.leafD); if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.42 }); });

  // 6 · đá rêu (20) · hoa dại (48) · gốc cây & nấm (10) · mảng cỏ tươi & 72 bụi cây InstancedMesh
  const spots = (n, minD, maxH = 44, minH = 3.4, gap = 0) => { const out = []; for (let t = 0; t < 1600 && out.length < n; t++) { const a = rnd() * TAU, r = (0.1 + 0.9 * Math.sqrt(rnd())) * 96, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r, h = H(x, z); if (h < minH || h > maxH || isletNatural(x, z) - h > 1.8) continue; if (nearest(x, z).dist < minD) continue; if (gap && trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < gap)) continue; out.push([x, z, h]); } return out; };
  spots(20, 9.5).forEach(([x, z, h], i) => k.rock(x, h - 0.14, z, 0.68 + rnd() * 0.85, i % 3 ? COL.rock : COL.rockL, true));
  spots(48, 6.8, 44, 3.0, 1.5).forEach(([x, z, h], i) => k.tuft(x, h, z, 0.8 + rnd() * 0.5, [[COL.yellow, COL.white], [COL.pink, COL.white], [COL.orange, COL.yellow]][i % 3]));
  spots(10, 9.5, 44, 3.6, 2).forEach(([x, z, h]) => { k.count('goc'); k.cyl(x, h - 0.05, z, 0.44, 0.45, COL.woodD, 7, 0.38); k.cyl(x, h + 0.3, z, 0.3, 0.06, COL.woodL, 7);
    for (let m = 0; m < 2; m++) { const a = rnd() * TAU, mx = x + Math.cos(a) * 0.6, mz = z + Math.sin(a) * 0.6, mh = H(mx, mz); k.cyl(mx, mh, mz, 0.04, 0.18, COL.white, 5); k.ball(mx, mh + 0.2, mz, 0.12, COL.red, 1, 0.55, 1, 6); } });
  spots(8, 12, 36, 4.0, 2).forEach(([x, z], i) => k.patch(x, z, 5.5 + rnd() * 3, 4.5 + rnd() * 2.5, i % 2 ? COL.grass : COL.leaf, H, 10, rnd() * TAU, 0.035));
  spots(72, 7.2, 44, 3.0, 1.6).forEach(([x, z, h], i) => k.bush(x, h - 0.05, z, 0.72 + rnd() * 0.65, rnd() * TAU, i % 3 === 0 ? COL.leafD : i % 2 ? COL.leaf : COL.grass));

  return k.finish(root, { khu: 'islet' });
}
