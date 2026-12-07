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

  // 4b · nhà gỗ mái sọc nhiều màu trên thềm trên bên phải cửa hầm (concept: tường gỗ ấm, mái sọc đỏ-cam-vàng-xanh, hiên gỗ & cầu thang nối)
  const cabinPos = P(s0 - 2.0, 16.2);
  { const [cx, cz, cp] = cabinPos, cy = H(cx, cz), ry = Math.atan2(cp.tx, cp.tz) + 0.45;
    k.count('nha-go');
    if (ctx && ctx.colliders) ctx.colliders.push({ x: cx, z: cz, r: 2.9 });
    k.frame(cx, cy - 0.15, cz, ry, () => {
      // bệ đá ăn sâu vào sườn dốc + sàn gỗ hiên rộng
      k.box(0, 0.05, 0, 5.6, 2.2, 4.8, COL.stoneD);
      k.box(0, 1.18, 0.35, 5.8, 0.24, 5.2, COL.wood);
      // tường gỗ ấm nhiều lớp + cột gỗ góc + cửa gỗ vòm xanh + cửa sổ có chớp & bậu hoa
      k.box(0, 2.28, -0.2, 4.6, 2.1, 3.8, COL.wood);
      for (let ly = 1.55; ly <= 2.95; ly += 0.46) k.box(0, ly, -0.2, 4.66, 0.12, 3.86, COL.woodL);
      for (const sx of [-2.25, 2.25]) for (const sz of [-2.05, 1.65]) k.box(sx, 2.28, sz, 0.28, 2.2, 0.28, COL.woodD);
      k.box(0, 2.05, 1.72, 1.05, 1.65, 0.12, COL.woodD);
      k.box(0, 2.02, 1.76, 0.82, 1.48, 0.08, COL.teal);
      for (const sx of [-1.42, 1.42]) {
        k.box(sx, 2.34, 1.72, 0.88, 0.88, 0.08, COL.woodD);
        k.box(sx, 2.34, 1.75, 0.68, 0.68, 0.06, COL.glass);
        k.box(sx, 1.84, 1.82, 0.9, 0.14, 0.22, COL.woodL);
        k.in('soft', () => { for (let j = -1; j <= 1; j++) k.ball(sx + j * 0.22, 1.96, 1.84, 0.1, [COL.redF, COL.yellowF, COL.whiteF][j + 1], 1, 0.85, 1, 5); });
      }
      // mái dốc sọc nhiều màu (đỏ, cam, vàng, xanh) + viền gỗ đầu hồi
      const roofCols = [COL.red, COL.orange, COL.yellow, COL.blue, COL.red];
      for (let i = 0; i < 5; i++) {
        const zz = -1.9 + i * 0.86, c = roofCols[i];
        k.box(-1.3, 3.76, zz, 2.9, 0.2, 0.86, c, 0, 0, 0.46);
        k.box(1.3, 3.76, zz, 2.9, 0.2, 0.86, roofCols[(i + 2) % 5], 0, 0, -0.46);
      }
      k.box(0, 4.38, -0.2, 0.36, 0.22, 4.5, COL.woodL);
      // ống khói đá & khói trắng + đèn hiên + lan can hiên
      k.box(1.65, 4.05, -1.25, 0.5, 1.25, 0.5, COL.stone);
      k.in('soft', () => { for (let i = 0; i < 3; i++) k.ico(1.65 + i * 0.2, 4.85 + i * 0.4, -1.25, 0.24 + i * 0.06, COL.white, 1, 0.85, 1, i); });
      k.in('glow', () => k.ball(0, 3.0, 1.92, 0.14, COL.glow, 1, 1.3, 1, 5));
      for (const sx of [-2.55, -1.25, 1.25, 2.55]) k.cyl(sx, 1.24, 2.65, 0.065, 0.88, COL.woodD, 5);
      k.bar([-2.55, 2.04, 2.65], [-0.85, 2.04, 2.65], 0.07, COL.woodL); k.bar([0.85, 2.04, 2.65], [2.55, 2.04, 2.65], 0.07, COL.woodL);
    });
    // cầu thang gỗ từng bậc rộng vững chãi có trụ đỡ cắm đất + tay vịn dẫn từ thềm phải cửa hầm lên nhà gỗ
    k.in('soft', () => {
      let prev = null;
      for (let i = 0; i <= 18; i++) {
        const f = i / 18, s = s0 - 11.5 + f * 9.2, l = 5.8 + f * 9.2, [bx, bz, bp] = P(s, l), by = H(bx, bz);
        const ry = Math.atan2(bp.tx, bp.tz) + 0.7;
        k.frame(bx, by + 0.12, bz, ry, () => {
          k.box(0, 0, 0, 1.75, 0.2, 0.64, i % 2 ? COL.wood : COL.woodL);
          if (i % 3 === 0) for (const sx of [-0.72, 0.72]) k.cyl(sx, -1.1, 0, 0.07, 1.1, COL.woodD, 5);
        });
        if (prev) {
          for (const sd of [-0.8, 0.8]) {
            const ox = -bp.tz * sd, oz = bp.tx * sd;
            k.bar([prev[0] + ox, prev[1] + 0.04, prev[2] + oz], [bx + ox, by + 0.04, bz + oz], 0.15, COL.woodD);
            k.bar([prev[0] + ox, prev[1] + 0.88, prev[2] + oz], [bx + ox, by + 0.88, bz + oz], 0.07, COL.woodL);
            if (i % 2 === 0) k.cyl(bx + ox, by - 0.1, bz + oz, 0.06, 0.98, COL.woodD, 5);
          }
        }
        prev = [bx, by, bz];
      }
      // đá rêu & khóm hoa trên thềm nhà gỗ + tảng đá gờ vách đá dọc cầu thang (concept top)
      k.rock(cx - 3.6, H(cx - 3.6, cz - 1.2) - 0.1, cz - 1.2, 1.15, COL.rock, true);
      k.flowerBed(cx - 2.4, cz + 2.8, 2.8, 2.0, H, [COL.yellowF, COL.redF, COL.whiteF, COL.blue], 22);
      for (const [ds, dl, sc] of [[-11, 7.8, 1.3], [-7, 9.8, 1.2], [-3, 12.2, 1.35], [-1, 4.5, 1.4], [2, -6.5, 1.3], [-5, -7.2, 1.2]]) {
        const [rx, rz] = P(s0 + ds, dl), ry2 = H(rx, rz);
        if (ry2 > 2.5) k.rock(rx, ry2 - 0.15, rz, sc, COL.rockL, true);
      }
      for (const [ds, dl] of [[-14, 11.5], [-18, -10.5], [-24, 12.0], [-28, -11.0]]) {
        const [fx, fz] = P(s0 + ds, dl);
        k.flowerBed(fx, fz, 3.0, 2.4, H, [COL.yellowF, COL.redF, COL.whiteF, COL.blue], 24);
      }
    });
  }

  // 4c · dây leo xanh + ống màu & thang gỗ áp sát vách đá bên trái miệng hầm (concept ground)
  k.in('soft', () => {
    for (let i = -3; i <= 3; i++) {
      const [vx, vz, vp] = P(s0 + 0.8, i * 1.4), vy = H(vx, vz);
      for (let j = 0; j < 4; j++) k.ico(vx + vp.tx * (j * 0.25), vy - 0.5 - j * 0.75, vz + vp.tz * (j * 0.25), 0.45 - j * 0.05, j % 2 ? COL.leaf : COL.grassL, 1.2, 0.8, 1.0, i + j);
    }
    for (const [d, l, c] of [[-12, -4.15, COL.red], [-9, -4.2, COL.blue], [-6, -4.15, COL.yellow]]) {
      const [px, pz, pp] = P(s0 + d, l), py = pp.y - RAIL_Y - 0.4;
      k.cyl(px, py, pz, 0.14, 3.8, c, 6);
    }
    const [lx, lz, lp] = P(s0 - 7.5, -4.05), ly = lp.y - RAIL_Y - 0.4;
    k.frame(lx, ly, lz, Math.atan2(lp.tx, lp.tz) + Math.PI / 2, () => {
      for (const sx of [-0.28, 0.28]) k.cyl(sx, 0, 0, 0.055, 3.5, COL.woodD, 5);
      for (let r = 0; r < 6; r++) k.box(0, 0.4 + r * 0.52, 0, 0.56, 0.06, 0.08, COL.woodL);
    });
  });

  // 5 · 176 thông InstancedMesh phủ dày sườn đồi trước & cụm rừng theo concept (tỉ lệ màu: 45% sáng, 35% vừa, 20% đậm)
  const Cc = ISLET.c, trees = [];
  const tryPine = (x, z, minGap = 2.05) => {
    const h = H(x, z);
    if (h < 2.6 || h > 46 || isletNatural(x, z) - h > 1.8) return false;
    if (nearest(x, z).dist < 8.0) return false;
    if (Math.hypot(x - cabinPos[0], z - cabinPos[1]) < 4.8) return false;
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < minGap)) return false;
    if (wf.some(([, wx, wz]) => Math.hypot(wx - x, wz - z) < 3.8)) return false;
    trees.push([x, z, h]); return true;
  };
  for (let t = 0; t < 3800 && trees.length < 134; t++) {
    const s = s0 - 60 + rnd() * 96, l = (rnd() < 0.5 ? -1 : 1) * (8.2 + rnd() * 44), [x, z] = P(s, l);
    tryPine(x, z, 2.0);
  }
  for (let t = 0; t < 2600 && trees.length < 176; t++) {
    const a = rnd() * TAU, r = (0.14 + 0.84 * Math.sqrt(rnd())) * 92, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r;
    tryPine(x, z, 2.3);
  }
  trees.forEach(([x, z, h], i) => {
    const s = 1.0 + rnd() * 0.72;
    k.pineInst(x, h - 0.14, z, s, rnd() * TAU, i % 5 === 0 ? COL.leafD : i % 2 ? COL.grassL : COL.leaf);
    if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.48 * s });
  });

  // 6 · mảng cỏ đa tông sáng (rings=2) · đá rêu (38) · hoa dại (160) + 22 luống hoa rực rỡ · gốc cây & nấm (12) · 180 bụi cây · bọt sóng
  const spots = (n, minD, maxH = 45, minH = 3.0, gap = 0) => { const out = []; for (let t = 0; t < 2600 && out.length < n; t++) { const a = rnd() * TAU, r = (0.08 + 0.9 * Math.sqrt(rnd())) * 94, x = Cc[0] + Math.cos(a) * r, z = Cc[1] + Math.sin(a) * r, h = H(x, z); if (h < minH || h > maxH || isletNatural(x, z) - h > 1.8) continue; if (nearest(x, z).dist < minD) continue; if (Math.hypot(x - cabinPos[0], z - cabinPos[1]) < 4.5) continue; if (gap && trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < gap)) continue; out.push([x, z, h]); } return out; };
  const nearSpots = (n, minD) => { const out = []; for (let t = 0; t < 2000 && out.length < n; t++) { const s = s0 - 52 + rnd() * 88, l = (rnd() < 0.5 ? -1 : 1) * (minD + rnd() * 38), [x, z] = P(s, l), h = H(x, z); if (h < 2.8 || h > 44 || isletNatural(x, z) - h > 1.8) continue; out.push([x, z, h]); } return out; };
  nearSpots(16, 10.5).forEach(([x, z], i) => {
    const pc = [COL.grassL, COL.meadow, COL.grass][i % 3];
    k.patch(x, z, 6.2 + rnd() * 2.8, 5.0 + rnd() * 2.4, pc, H, 10, rnd() * TAU, 0.04, 2);
  });
  spots(20, 8.8).concat(nearSpots(18, 7.2)).forEach(([x, z, h], i) => {
    const sc = 0.85 + rnd() * 1.15;
    k.rock(x, h - 0.16, z, sc, i % 3 ? COL.rock : COL.rockL, true);
    if (sc >= 0.7 && ctx && ctx.colliders) ctx.colliders.push({ x, z, r: sc * 0.68 });
  });
  nearSpots(120, 6.0).concat(spots(40, 6.2, 45, 2.8, 1.1)).forEach(([x, z, h], i) => k.tuft(x, h - 0.02, z, 1.18 + rnd() * 0.55, [[COL.yellowF, COL.whiteF], [COL.pink, COL.redF], [COL.orange, COL.yellowF]][i % 3]));
  nearSpots(22, 7.6).forEach(([x, z], i) => k.flowerBed(x, z, 3.0, 2.3, H, [[COL.yellowF, COL.redF, COL.whiteF], [COL.pink, COL.yellowF, COL.orange]][i % 2], 22));
  spots(12, 9.5, 44, 3.6, 2).forEach(([x, z, h]) => { k.count('goc'); k.cyl(x, h - 0.05, z, 0.44, 0.45, COL.woodD, 7, 0.38); k.cyl(x, h + 0.3, z, 0.3, 0.06, COL.woodL, 7);
    if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r: 0.55 });
    for (let m = 0; m < 2; m++) { const a = rnd() * TAU, mx = x + Math.cos(a) * 0.6, mz = z + Math.sin(a) * 0.6, mh = H(mx, mz); k.cyl(mx, mh, mz, 0.04, 0.18, COL.white, 5); k.ball(mx, mh + 0.2, mz, 0.12, COL.red, 1, 0.55, 1, 6); } });
  nearSpots(120, 6.2).concat(spots(60, 6.5, 45, 2.8, 1.1)).forEach(([x, z, h], i) => k.bush(x, h - 0.05, z, 0.9 + rnd() * 0.78, rnd() * TAU, i % 8 === 0 ? COL.leafD : i % 2 ? COL.grassL : COL.grass));
  k.foamRing(Cc[0], Cc[1], a => { let rr = 82; while (rr < 114 && H(Cc[0] + Math.cos(a) * rr, Cc[1] + Math.sin(a) * rr) > 0.08) rr += 0.6; return rr + 1.0; }, 44, 2.1, 0.14);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; k.foamArc(Cc[0], Cc[1], 103, 103, a, a + 0.32, 1.1, 6, 0.14); }

  return k.finish(root, { khu: 'islet' });
}
