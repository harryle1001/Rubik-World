// train/detail.js — LỚP CHI TIẾT ĐỢT 2 cho Đảo Đồi Thông (concept: antigravity-viec/ket-qua/…-nhom-n/islet).
// Cổng gỗ hầm, cầu ván + lan can, nhà gỗ trên thềm trên + cầu thang dẫn lên, 85 thông InstancedMesh, 130 bụi, 90 hoa dại, 30 đá rêu, dây leo, bọt sóng.
import { ISLET, TUNNEL, RAIL_Y, at, nearest, isletHeight, isletNatural } from './route.js';
import { Detail, COL, PHI, TAU } from '../detail/kit-n3.js';

export function buildDetail(ctx, root) {
  const k = new Detail('islet', 20261206 + 4), rnd = k.rnd, H = (x, z) => isletHeight(x, z);
  const P = (s, l) => { const p = at(s); return [p.x - p.tz * l, p.z + p.tx * l, p]; };   // điểm cách ray l mét (ngang)
  const s0 = TUNNEL.s0;

  // 1 · cổng gỗ trước miệng hầm (khung 2 cột + xà + 2 thanh chống + 2 đèn lồng + dây cờ)
  { const p = at(s0 - 3.4), ry = Math.atan2(p.tx, p.tz), y = p.y;
    k.count('cong');
    k.frame(p.x, y, p.z, ry, () => {
      for (const s of [-1, 1]) { k.box(s * 3.1, 2.2, 0, 0.42, 4.4, 0.42, COL.wood); k.box(s * 3.1, 0.12, 0, 0.7, 0.24, 0.7, COL.stoneD);
        if (ctx && ctx.colliders) ctx.colliders.push({ x: p.x - p.tz * s * 3.1, z: p.z + p.tx * s * 3.1, r: 0.45 });
        k.bar([s * 3.1, 3.0, 0], [s * 1.9, 4.3, 0], 0.18, COL.woodD); }
      k.box(0, 4.55, 0, 7.4, 0.36, 0.5, COL.woodD); k.box(0, 4.98, 0, 8.2, 0.16, 0.7, COL.roofD);
      for (const s of [-1, 1]) { k.box(s * 4.2, 4.98, 0, 0.9, 0.16, 0.7, COL.roofD, 0, 0, s * 0.4); k.in('glow', () => k.cyl(s * 1.2, 3.7, 0.0, 0.16, 0.42, COL.glow, 6)); k.cyl(s * 1.2, 4.2, 0, 0.02, 0.35, COL.iron, 4); k.cone(s * 1.2, 4.12, 0, 0.24, 0.16, COL.woodD, 6); }
      k.in('cloth', () => { for (let i = 0; i < 7; i++) { const x = -3.0 + i, c = [COL.red, COL.yellow, COL.blue, COL.green][i % 4]; k.tri3([x - 0.3, 4.38, 0.05], [x + 0.3, 4.38, 0.05], [x, 3.9, 0.05], c); } });
    });
  }

  // 2 · cầu ván dọc ray (trên thềm phẳng bên +2,75 m, cách mép ballast 1,7 m)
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

  // 4 · biển chỉ đường (3) & ghế khúc gỗ (4) trên thềm phẳng dọc tuyến
  [[-36, 3.9], [-20, 3.9], [-8, -3.8]].forEach(([d, l], i) => {
    const [x, z, p] = P(s0 + d, l), h = p.y - RAIL_Y - 0.45;
    k.signpost(x, h, z, Math.atan2(p.tx, p.tz) + (l > 0 ? -0.5 : 0.5), 1.1, 2.1, [COL.green, COL.blue, COL.orange][i], COL.yellow);
  });
  [[-35, -3.5], [-24, 3.8], [-16, -3.5], [-10, 3.8]].forEach(([d, l]) => {
    const [x, z, p] = P(s0 + d, l), h = p.y - RAIL_Y - 0.45, ry = Math.atan2(p.tx, p.tz);
    k.frame(x, h, z, ry, () => { k.count('ghe-khuc'); k.bar([-0.9, 0.36, 0], [0.9, 0.38, 0], 0.4, COL.wood); k.box(-0.62, 0.15, 0, 0.18, 0.3, 0.3, COL.woodD); k.box(0.62, 0.15, 0, 0.18, 0.3, 0.3, COL.woodD); });
  });

  });

  // 4b · nhà gỗ nhỏ mái màu trên thềm trên bên phải cửa hầm (concept: tường vàng, viền xanh, mái đỏ-vàng-xanh) + bậc thang nối xuống lối đi
  const cabinPos = P(s0 - 2.0, 16.2);
  { const [cx, cz, cp] = cabinPos, cy = H(cx, cz), ry = Math.atan2(cp.tx, cp.tz) + 0.45;
    k.count('nha-go');
    if (ctx && ctx.colliders) ctx.colliders.push({ x: cx, z: cz, r: 2.8 });
    k.frame(cx, cy - 0.15, cz, ry, () => {
      // nền đá vững + sàn gỗ hiên
      k.box(0, 0.35, 0, 5.2, 1.4, 4.4, COL.stoneD);
      k.box(0, 1.12, 0.3, 5.4, 0.22, 4.8, COL.wood);
      // tường vàng ấm + góc cột gỗ + cửa xanh + cửa sổ có chớp + bậu hoa + đèn hiên + khói ống khói
      k.box(0, 2.25, -0.2, 4.4, 2.1, 3.6, COL.yellow);
      for (const sx of [-2.15, 2.15]) for (const sz of [-1.95, 1.55]) k.box(sx, 2.25, sz, 0.24, 2.15, 0.24, COL.woodD);
      k.box(0, 2.0, 1.62, 0.95, 1.6, 0.1, COL.blue);
      for (const sx of [-1.35, 1.35]) {
        k.box(sx, 2.3, 1.62, 0.84, 0.84, 0.08, COL.woodD);
        k.box(sx, 2.3, 1.65, 0.66, 0.66, 0.06, COL.glass);
        k.box(sx, 1.82, 1.72, 0.86, 0.14, 0.2, COL.wood);
        k.in('soft', () => { for (let j = -1; j <= 1; j++) k.ball(sx + j * 0.2, 1.94, 1.74, 0.09, [COL.redF, COL.yellowF, COL.whiteF][j + 1], 1, 0.85, 1, 5); });
      }
      // mái dốc nhiều màu (đỏ đất + diềm xanh dương + sọc vàng) + diềm gỗ mái
      k.box(-1.25, 3.72, -0.2, 2.8, 0.18, 4.3, COL.red, 0, 0, 0.46);
      k.box(1.25, 3.72, -0.2, 2.8, 0.18, 4.3, COL.blue, 0, 0, -0.46);
      k.box(0, 4.3, -0.2, 0.35, 0.22, 4.4, COL.orange);
      // lan can hiên trước + đèn hiên + ống khói & khói trắng
      k.box(1.6, 4.0, -1.2, 0.48, 1.2, 0.48, COL.stone);
      k.in('soft', () => { for (let i = 0; i < 3; i++) k.ico(1.6 + i * 0.2, 4.8 + i * 0.4, -1.2, 0.22 + i * 0.06, COL.white, 1, 0.85, 1, i); });
      k.in('glow', () => k.ball(0, 2.95, 1.85, 0.13, COL.glow, 1, 1.3, 1, 5));
      for (const sx of [-2.4, -1.2, 1.2, 2.4]) k.cyl(sx, 1.2, 2.45, 0.06, 0.85, COL.woodD, 5);
      k.bar([-2.4, 1.98, 2.45], [-0.8, 1.98, 2.45], 0.06, COL.wood); k.bar([0.8, 1.98, 2.45], [2.4, 1.98, 2.45], 0.06, COL.wood);
    });
    // cầu thang gỗ từng bậc vững chãi + hai dầm cốn & tay vịn dẫn từ thềm phải cửa hầm lên nhà gỗ
    k.in('soft', () => {
      let prev = null;
      for (let i = 0; i <= 18; i++) {
        const f = i / 18, s = s0 - 11.5 + f * 9.2, l = 5.8 + f * 9.2, [bx, bz, bp] = P(s, l), by = H(bx, bz);
        const ry = Math.atan2(bp.tx, bp.tz) + 0.7;
        k.frame(bx, by + 0.08, bz, ry, () => k.box(0, 0, 0, 1.45, 0.2, 0.56, i % 2 ? COL.wood : COL.woodL));
        if (prev) {
          for (const sd of [-0.66, 0.66]) {
            const ox = -bp.tz * sd, oz = bp.tx * sd;
            k.bar([prev[0] + ox, prev[1] + 0.02, prev[2] + oz], [bx + ox, by + 0.02, bz + oz], 0.14, COL.woodD);
            k.bar([prev[0] + ox, prev[1] + 0.82, prev[2] + oz], [bx + ox, by + 0.82, bz + oz], 0.065, COL.wood);
            if (i % 2 === 0) k.cyl(bx + ox, by - 0.08, bz + oz, 0.055, 0.92, COL.woodD, 5);
          }
        }
        prev = [bx, by, bz];
      }
      // đá rêu & khóm hoa trên thềm nhà gỗ
      k.rock(cx - 3.6, H(cx - 3.6, cz - 1.2) - 0.1, cz - 1.2, 0.95, COL.rock, true);
      k.flowerBed(cx - 2.4, cz + 2.8, 2.2, 1.6, H, [COL.yellowF, COL.redF, COL.whiteF], 14);
    });
  }

  // 4c · dây leo xanh + ống màu & thang gỗ trên vách đá bên trái miệng hầm (concept ground)
  k.in('soft', () => {
    for (let i = -3; i <= 3; i++) {
      const [vx, vz, vp] = P(s0 + 0.8, i * 1.4), vy = H(vx, vz);
      for (let j = 0; j < 4; j++) k.ico(vx + vp.tx * (j * 0.25), vy - 0.5 - j * 0.75, vz + vp.tz * (j * 0.25), 0.42 - j * 0.05, j % 2 ? COL.leaf : COL.grass, 1.2, 0.8, 1.0, i + j);
    }
    for (const [d, l, c] of [[-12, -4.6, COL.red], [-9, -4.8, COL.blue], [-6, -4.7, COL.yellow]]) {
      const [px, pz, pp] = P(s0 + d, l), py = pp.y - RAIL_Y - 0.4;
      k.cyl(px, py, pz, 0.13, 3.8, c, 6);
    }
    const [lx, lz, lp] = P(s0 - 7.5, -4.4), ly = lp.y - RAIL_Y - 0.4;
    k.frame(lx, ly, lz, Math.atan2(lp.tx, lp.tz) + Math.PI / 2, () => {
      for (const sx of [-0.28, 0.28]) k.cyl(sx, 0, 0, 0.05, 3.4, COL.woodD, 5);
      for (let r = 0; r < 6; r++) k.box(0, 0.4 + r * 0.52, 0, 0.56, 0.06, 0.08, COL.wood);
    });
  });

  // 5 · 125 thông InstancedMesh phủ kín sườn đồi (80 cây quanh tuyến ray & đồi trước mặt + 45 cây phần còn lại đảo)
  const Cc = ISLET.c, trees = [];
  const tryPine = (x, z) => {
    const h = H(x, z);
    if (h < 3.0 || h > 46 || isletNatural(x, z) - h > 1.8) return false;
    if (nearest(x, z).dist < 8.6) return false;
    if (Math.hypot(x - cabinPos[0], z - cabinPos[1]) < 5.0) return false;
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2.65)) return false;
    if (wf.some(([, wx, wz]) => Math.hypot(wx - x, wz - z) < 4.2)) return false;
    trees.push([x, z, h]); return true;
  };
  for (let t = 0; t < 2400 && trees.length < 80; t++) {
    const s = s0 - 52 + rnd() * 88, l = (rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 38), [x, z] = P(s, l);
    tryPine(x, z);
  }
  for (let t = 0; t < 2400 && trees.length < 125; t++) {
    const a = rnd() * TAU, r = (0.14 + 0.84 * Math.sqrt(rnd())) * 92, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r;
    tryPine(x, z);
  }
  trees.forEach(([x, z, h], i) => {
    const s = 0.98 + rnd() * 0.75;
    k.pineInst(x, h - 0.14, z, s, rnd() * TAU, i % 5 === 0 ? COL.leafD : i % 2 ? COL.grassL : COL.leaf);
    if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.48 * s });
  });

  // 6 · đá rêu (34) · hoa dại dày (140) + 12 luống hoa rực rỡ · gốc cây & nấm (12) · 170 bụi cây InstancedMesh · bọt sóng quanh đảo (bỏ patch phẳng trên dốc cong tránh xuyên mặt đất)
  const spots = (n, minD, maxH = 45, minH = 3.2, gap = 0) => { const out = []; for (let t = 0; t < 2600 && out.length < n; t++) { const a = rnd() * TAU, r = (0.08 + 0.9 * Math.sqrt(rnd())) * 94, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r, h = H(x, z); if (h < minH || h > maxH || isletNatural(x, z) - h > 1.8) continue; if (nearest(x, z).dist < minD) continue; if (Math.hypot(x - cabinPos[0], z - cabinPos[1]) < 4.5) continue; if (gap && trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < gap)) continue; out.push([x, z, h]); } return out; };
  const nearSpots = (n, minD) => { const out = []; for (let t = 0; t < 1800 && out.length < n; t++) { const s = s0 - 48 + rnd() * 82, l = (rnd() < 0.5 ? -1 : 1) * (minD + rnd() * 34), [x, z] = P(s, l), h = H(x, z); if (h < 3.0 || h > 44 || isletNatural(x, z) - h > 1.8) continue; out.push([x, z, h]); } return out; };
  spots(34, 8.8).forEach(([x, z, h], i) => {
    const sc = 0.78 + rnd() * 1.15;
    k.rock(x, h - 0.16, z, sc, i % 3 ? COL.rock : COL.rockL, true);
    if (sc >= 0.7 && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: sc * 0.68 });
  });
  nearSpots(100, 6.0).concat(spots(40, 6.2, 45, 2.8, 1.1)).forEach(([x, z, h], i) => k.tuft(x, h - 0.02, z, 0.9 + rnd() * 0.55, [[COL.yellowF, COL.whiteF], [COL.pink, COL.redF], [COL.orange, COL.yellowF]][i % 3]));
  nearSpots(12, 8.0).forEach(([x, z], i) => k.flowerBed(x, z, 2.6, 2.0, H, [[COL.yellowF, COL.redF, COL.whiteF], [COL.pink, COL.yellowF, COL.orange]][i % 2], 18));
  spots(12, 9.5, 44, 3.6, 2).forEach(([x, z, h]) => { k.count('goc'); k.cyl(x, h - 0.05, z, 0.44, 0.45, COL.woodD, 7, 0.38); k.cyl(x, h + 0.3, z, 0.3, 0.06, COL.woodL, 7);
    if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.55 });
    for (let m = 0; m < 2; m++) { const a = rnd() * TAU, mx = x + Math.cos(a) * 0.6, mz = z + Math.sin(a) * 0.6, mh = H(mx, mz); k.cyl(mx, mh, mz, 0.04, 0.18, COL.white, 5); k.ball(mx, mh + 0.2, mz, 0.12, COL.red, 1, 0.55, 1, 6); } });
  nearSpots(110, 6.2).concat(spots(60, 6.5, 45, 2.8, 1.1)).forEach(([x, z, h], i) => k.bush(x, h - 0.05, z, 0.88 + rnd() * 0.78, rnd() * TAU, i % 5 === 0 ? COL.leafD : i % 2 ? COL.grassL : COL.grass));
  k.foamRing(Cc[0], Cc[1], a => { let rr = 82; while (rr < 114 && H(Cc[0] + Math.cos(a) * rr, Cc[1] + Math.sin(a) * rr) > 0.08) rr += 0.6; return rr + 1.1; }, 44, 1.4, 0.045);

  return k.finish(root, { khu: 'islet' });
}
