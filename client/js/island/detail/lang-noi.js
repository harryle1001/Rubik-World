// detail/lang-noi.js — LỚP CHI TIẾT ĐỢT 2 cho E · Làng nổi trên biển (concept: antigravity-viec/ket-qua/…-nhom-n/E).
// Chỉ THÊM đồ trang trí lên sàn/cầu có sẵn của zone-extra.js (không đụng hình, màu cái cũ). Mọi toạ độ dùng lại hệ W(a, f) của khu:
//   a = ngang, f = tiến về đảo chính (từ tâm khu). Sảnh tròn r 9,5 (cao 1,1 m) · 6 biệt thự vòm · 6 lối gỗ cong · cầu tàu bắc f 9,3…40.
// Số lượng ≤ trần trong chi-tiet.json; thuyền "chạy", vật liệu đổi → chỉ ghi báo cáo. Gộp 4 khối (solid, soft, glow, cloth) = 4 lần vẽ.
import * as THREE from 'three';
import { EXTRA, PHI } from '../layout.js';
import { Detail, COL, TAU } from './kit-n3.js';

const Y = 1.1;   // mặt sàn gỗ (zone-extra.js)
export function buildDetail(ctx, root) {
  const E = EXTRA.find(e => e.id === 'E'); if (!E) return null;
  const [x0, z0, x1, z1] = E.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, l = Math.hypot(cx, cz), ux = -cx / l, uz = -cz / l, rx = -uz, rz = ux;
  const W = (a, f) => [cx + rx * a + ux * f, cz + rz * a + uz * f], face = Math.atan2(ux, uz);
  const k = new Detail('lang-noi', 20261206), rnd = k.rnd;
  const addCol = (x, z, r) => { if (ctx && ctx.colliders) ctx.colliders.push({ x, z, r }); };
  const VILLAS = [[-25, 12], [25, 12], [-31, -9], [31, -9], [-15, -25], [15, -25]];
  const VILLA_COLS = [[COL.red, COL.white], [COL.yellow, COL.white], [COL.blue, COL.white], [COL.orange, COL.white], [COL.white, COL.red], [COL.purple, COL.white]];
  const walk = VILLAS.map(([a, f], i) => {   // đúng đường cong của zone-extra: p0 sảnh → p1 vồng → p2 mép biệt thự
    const [vx, vz] = W(a, f), d = Math.hypot(vx - cx, vz - cz), dx = (vx - cx) / d, dz = (vz - cz) / d, s = i % 2 ? 1 : -1;
    const p0 = [cx + dx * 9.2, cz + dz * 9.2], p2 = [vx - dx * 5, vz - dz * 5], p1 = [(p0[0] + p2[0]) / 2 - dz * 3.5 * s, (p0[1] + p2[1]) / 2 + dx * 3.5 * s];
    const cv = new THREE.CatmullRomCurve3([p0, p1, p2].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
    return { vx, vz, dx, dz, s, p0, p2, cv, th: Math.atan2(dz, dx), domeX: vx - dx * 0.6, domeZ: vz - dz * 0.6, domeRy: Math.atan2(-dx, -dz) + s * 0.5 };
  });

  // 0 · 6 mái che màu Rubik + áo mặt tiền cửa sổ/ống khói/bậu hoa cho 6 vòm biệt thự + vòm chính
  walk.forEach((w, i) => {
    k.domeCap(w.domeX, Y + 0.35, w.domeZ, 3.6, 0.82, w.domeRy, VILLA_COLS[i][0], VILLA_COLS[i][1]);
    k.frame(w.domeX, Y + 0.35, w.domeZ, w.domeRy, () => {
      // ống khói nhỏ trên lưng vòm + 2 cửa sổ khung gỗ kính tối hai bên
      k.cyl(0.8, 2.35, -1.5, 0.16, 1.1, COL.stoneD, 6); k.cyl(0.8, 3.4, -1.5, 0.21, 0.12, COL.iron, 6);
      for (const s of [-1, 1]) {
        const a = s * 1.15, wx = Math.sin(a) * 3.42, wz = Math.cos(a) * 3.42;
        k.frame(wx, 1.05, wz, a, () => {
          k.box(0, 0, 0.04, 0.72, 0.78, 0.1, COL.woodD); k.box(0, 0, 0.08, 0.54, 0.6, 0.06, COL.glass);
          k.box(0, -0.42, 0.14, 0.76, 0.14, 0.2, COL.wood);
          k.in('soft', () => { for (let j = -1; j <= 1; j++) k.ball(j * 0.2, -0.3, 0.16, 0.09, [COL.redF, COL.yellowF, COL.pink][(i + j + 3) % 3], 1, 0.8, 1, 5); });
        });
      }
    });
  });
  { const mx = cx - ux * 0.5, mz = cz - uz * 0.5, mh = 6.6 * 0.82;
    k.in('canopy', () => { k.cyl(mx, Y + 0.35 + mh, mz, 0.055, 2.1, COL.woodD, 5); k.ball(mx, Y + 0.35 + mh + 2.12, mz, 0.1, COL.brass, 1, 1, 1, 5); });
    k.in('cloth', () => k.tri3([mx, Y + 0.35 + mh + 2.05, mz], [mx, Y + 0.35 + mh + 1.35, mz], [mx - ux * 1.15, Y + 0.35 + mh + 1.7, mz - uz * 1.15], COL.red));
    k.frame(mx, Y + 0.35, mz, face, () => {
      // đai gờ gỗ trắng + ống khói + cửa sổ kính tối cho vòm trung tâm
      k.ring(0, 1.9, 0, 5.95, 0.14, COL.cream, 16);
      k.cyl(1.4, 4.1, -2.2, 0.22, 1.3, COL.stoneD, 6); k.cyl(1.4, 5.35, -2.2, 0.28, 0.14, COL.iron, 6);
      for (const s of [-1, 1]) {
        const a = s * 1.05, wx = Math.sin(a) * 6.32, wz = Math.cos(a) * 6.32;
        k.frame(wx, 1.3, wz, a, () => {
          k.box(0, 0, 0.05, 0.96, 1.05, 0.12, COL.woodD); k.box(0, 0, 0.1, 0.74, 0.84, 0.08, COL.glass);
          k.box(0, -0.56, 0.16, 0.98, 0.16, 0.22, COL.wood);
          k.in('soft', () => { for (let j = -1; j <= 1; j++) k.ball(j * 0.26, -0.44, 0.18, 0.1, [COL.redF, COL.yellowF, COL.pink][j + 1], 1, 0.85, 1, 5); });
        });
      }
    });
  }
  // điểm nhấn ván sàn & thảm gỗ 2 tông trên sảnh chính và 6 sàn biệt thự
  k.patch(cx, cz, 8.2, 8.2, COL.woodL, () => Y, 12, 0, 0.015);
  k.patch(cx, cz, 7.1, 7.1, COL.wood, () => Y, 12, 0, 0.02);
  walk.forEach((w, i) => k.patch(w.vx, w.vz, 4.4, 4.4, i % 2 ? COL.woodL : COL.wood, () => Y, 10, 0, 0.015));

  // 1 · cọc neo gỗ & dây thừng (24): mép cầu tàu bắc (12) + dây thừng nối cọc (soft), đầu 2 nhánh (4), mép sảnh (8, né 7 lối ra)
  for (const s of [-1, 1]) {
    const pts = [];
    for (let f = 12; f <= 37; f += 5) { const [x, z] = W(s * 1.32, f); k.bollard(x, Y, z); addCol(x, z, 0.32); pts.push([x, Y + 0.62, z]); }
    k.in('soft', () => { for (let i = 0; i < pts.length - 1; i++) k.rope(pts[i], pts[i + 1], 0.16, 5, 0.035, COL.rope); });
  }
  for (const f of [30, 37]) for (const s of [-1, 1]) { const [x, z] = W(s * 9.4, f + 0.55); k.bollard(x, Y, z, 0.8); addCol(x, z, 0.32); }
  { const ang = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i / 8 * TAU + 0.3).filter(a => walk.every(w => Math.abs(Math.atan2(Math.sin(a - w.th), Math.cos(a - w.th))) > 0.4) && Math.abs(Math.atan2(Math.sin(a - Math.atan2(uz, ux)), Math.cos(a - Math.atan2(uz, ux)))) > 0.4);
    for (const a of ang.slice(0, 8)) { const bx = cx + Math.cos(a) * 9.05, bz = cz + Math.sin(a) * 9.05; k.bollard(bx, Y, bz, 0.75); addCol(bx, bz, 0.32); } }

  // 2 · đèn lồng cột gỗ (14): hai bên cửa mỗi lối vào biệt thự (12) + đầu cầu tàu (2)
  for (const w of walk) for (const q of [-1, 1]) {
    const bx = w.vx - w.dx * 5.1 - w.dz * q * 1.55, bz = w.vz - w.dz * 5.1 + w.dx * q * 1.55;
    k.lamp(bx, Y - 0.12, bz, 2.5, { pole: COL.wood, cap: COL.woodD }); addCol(bx, bz, 0.32);
  }
  for (const s of [-1, 1]) { const [x, z] = W(s * 1.62, 39.2); k.lamp(x, Y - 0.12, z, 2.6); addCol(x, z, 0.32); }

  // 3 · dây cờ & dây đèn (6 dây, mỗi dây chạy dọc 1 lối gỗ cong từ sảnh tới biệt thự): cột đỡ 3,6 m mỗi ~4,6 m
  walk.forEach((w, i) => {
    const n = Math.max(3, Math.round(w.cv.getLength() / 4.6)), pts = w.cv.getSpacedPoints(n), off = (w.s) * 1.28, poles = [];
    pts.forEach((p, j) => { const q = pts[Math.min(n, j + 1)], q0 = pts[Math.max(0, j - 1)], tx = q.x - q0.x, tz = q.z - q0.z, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl; poles.push([p.x + nx * off, p.z + nz * off]); });
    poles.forEach(([px, pz], j) => { k.cyl(px, Y - 0.1, pz, 0.065, 3.7, COL.woodD, 5); k.ball(px, Y + 3.62, pz, 0.1, COL.brass, 1, 1, 1, 5); });
    for (let j = 0; j < poles.length - 1; j++) {
      const a = [poles[j][0], Y + 3.55, poles[j][1]], b = [poles[j + 1][0], Y + 3.55, poles[j + 1][1]];
      if ((i + j) % 2) k.bunting(a, b, 0.55, 8, i % 2 ? [COL.red, COL.yellow, COL.blue, COL.green] : [COL.orange, COL.white, COL.blue, COL.red]); else k.stringLights(a, b, 0.5, 8);
    }
    k.count('day-co');
  });

  // 4 · chậu hoa đá (18): quanh lối vào sảnh (6) + quanh cửa 6 biệt thự (12)
  const flowers = [[COL.white, COL.green, COL.orange], [COL.pink, COL.white, COL.yellow], [COL.orange, COL.yellow, COL.white]];
  walk.forEach((w, i) => { const a = w.th + (i % 2 ? 0.34 : -0.34), px = cx + Math.cos(a) * 8.45, pz = cz + Math.sin(a) * 8.45; k.planter(px, Y, pz, a, 0.72, flowers[i % 3], rnd); addCol(px, pz, 0.48); });
  walk.forEach((w, i) => { for (const q of [-1, 1]) { const bx = w.vx - w.dx * 4.45 - w.dz * q * 2.35, bz = w.vz - w.dz * 4.45 + w.dx * q * 2.35; k.planter(bx, Y, bz, rnd() * TAU, 0.66, flowers[(i + q + 3) % 3], rnd); addCol(bx, bz, 0.45); } });

  // 5 · ô che nắng sọc đỏ trắng (6) trên sàn các đảo phụ, sau lưng biệt thự (phía ngoài khơi), kèm ghế bố
  walk.forEach((w, i) => {
    const a = w.th + (i % 2 ? -0.95 : 0.95), r = 3.95, px = w.vx + Math.cos(a) * r, pz = w.vz + Math.sin(a) * r;
    k.umbrella(px, Y, pz, 1.35, 2.35, COL.red, COL.white, 0.1); addCol(px, pz, 0.35);
    const bx = px + Math.cos(a + 1.5) * 0.9, bz = pz + Math.sin(a + 1.5) * 0.9;
    k.bench(bx, Y, bz, -a + 0.3, 1.1, COL.woodL, COL.woodD); addCol(bx, bz, 0.55);
  });

  // 6 · ghế dài gỗ boong tàu (8) vòng quanh sảnh, quay mặt ra biển
  { let n = 0; for (let i = 0; i < 24 && n < 8; i++) { const a = i / 24 * TAU + 0.11; if (walk.some(w => Math.abs(Math.atan2(Math.sin(a - w.th), Math.cos(a - w.th))) < 0.42) || Math.abs(Math.atan2(Math.sin(a - Math.atan2(uz, ux)), Math.cos(a - Math.atan2(uz, ux)))) < 0.42 || i % 2) continue;
      const bx = cx + Math.cos(a) * 8.0, bz = cz + Math.sin(a) * 8.0; k.bench(bx, Y, bz, Math.PI / 2 - a, 1.8); addCol(bx, bz, 0.72); n++; } }

  // 7 · thùng gỗ & lưới đánh cá (10) cạnh cầu tàu bắc: 5 thùng, 3 phuy, 2 đống lưới xanh
  [[14.2, 1.24], [14.9, 1.2], [21.5, -1.24], [26.3, 1.24], [33.4, -1.24]].forEach(([f, a], i) => { const [x, z] = W(a, f); k.crate(x, Y, z, face + i, 0.54 + (i % 2) * 0.1); addCol(x, z, 0.46); });
  [[18.6, 1.24], [29.4, -1.24], [35.2, 1.22]].forEach(([f, a]) => { const [x, z] = W(a, f); k.barrel(x, Y, z, 0.3, 0.76); addCol(x, z, 0.42); });
  [[17.2, -1.05], [23.8, 1.05]].forEach(([f, a]) => { const [x, z] = W(a, f); k.in('soft', () => { k.ball(x, Y + 0.12, z, 0.46, COL.blue, 1.4, 0.38, 1.1, 6); k.ball(x + 0.1, Y + 0.3, z - 0.1, 0.3, COL.teal, 1.2, 0.4, 1, 6); k.box(x, Y + 0.02, z, 1.1, 0.04, 0.85, COL.woodD, face); }); k.count('luoi'); });

  // 8 · phao cứu sinh đỏ trắng (12) treo trên cọc ngắn: đầu cầu tàu, cổng bến, mép sảnh
  const buoys = [];
  for (const f of [11.5, 26, 39.6]) for (const s of [-1, 1]) buoys.push(W(s * 1.5, f));
  walk.forEach((w, i) => { if (i % 2 === 0) buoys.push([cx + w.dx * 9.0 - w.dz * 1.9, cz + w.dz * 9.0 + w.dx * 1.9]); });
  buoys.slice(0, 12).forEach(([x, z]) => { k.cyl(x, Y - 0.05, z, 0.05, 1.2, COL.woodD, 5); k.lifebuoy(x + ux * 0.02, Y + 0.85, z + uz * 0.02, face + Math.PI / 2, 0.3); });

  // 9 · biển chỉ dẫn bến thuyền (2) ở ngã ba boong ra cầu tàu bắc
  for (const s of [-1, 1]) { const [x, z] = W(s * 2.55, 10.8); k.signpost(x, Y, z, face + (s > 0 ? 0.35 : -0.35), 1.1, 2.2, COL.blue, COL.yellow); addCol(x, z, 0.48); }

  // 10 · thuyền buồm (6) + 6 kayak màu + 1 ca nô + 8 phao tiêu + 3 bè phao Rubik + thang gỗ + mái hiên sảnh
  [[-3.6, 17.5, COL.red], [3.5, 20.5, COL.yellow], [-3.7, 25, COL.blue], [3.6, 14.2, COL.orange], [32, 8, COL.red], [-24, 32, COL.teal]].forEach(([a, f, c], i) => {
    const [x, z] = W(a, f); k.sailboat(x, -0.06, z, face + (i % 2 ? 0.15 : -0.15), 3.4, COL.white, c, i % 2 ? COL.creamL : COL.white);
  });
  [[-4.2, 31.5, COL.yellow, COL.red, 0.1], [4.2, 32.8, COL.orange, COL.white, -0.15], [-3.4, 34.8, COL.red, COL.yellow, 0.25], [4.4, 28.2, COL.blue, COL.white, -0.2], [22, -31, COL.yellow, COL.orange, 0.9], [-20, -30, COL.orange, COL.red, -0.7]].forEach(([a, f, h, ac, r]) => {
    const [x, z] = W(a, f); k.kayak(x, -0.02, z, face + r, h, ac);
  });
  { const [sx, sz] = W(-48, 36); k.speedboat(sx, -0.04, sz, face - 0.65, 4.0, COL.white, COL.blue);
    k.foamArc(sx - ux * 2.5, sz - uz * 2.5, 2.2, 4.5, face - 0.8, face - 0.2, 0.75, 6, 0.12); }
  for (const [a, f, c] of [[-26, 28, COL.red], [22, 30, COL.yellow], [38, -22, COL.red], [-38, -22, COL.yellow], [-4, -38, COL.blue], [26, -34, COL.orange], [-44, 10, COL.red], [44, 6, COL.blue]]) {
    const [bx, bz] = W(a, f);
    k.in('soft', () => { k.cyl(bx, -0.22, bz, 0.44, 0.52, c, 9, 0.34); k.cyl(bx, 0.28, bz, 0.4, 0.14, COL.white, 9, 0.4); k.cone(bx, 0.42, bz, 0.28, 0.45, c, 9); });
    k.in('glow', () => k.ball(bx, 0.9, bz, 0.1, COL.glow));
  }
  for (const [a, f, ry] of [[-12, 18, 0.2], [14, -14, -0.3], [-16, -16, 0.4]]) {
    const [rx2, rz2] = W(a, f), cs = [COL.red, COL.yellow, COL.blue, COL.green];
    k.frame(rx2, 0.04, rz2, face + ry, () => k.in('soft', () => {
      k.box(0, -0.02, 0, 3.15, 0.14, 3.15, COL.woodD);
      for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) k.box((ix - 0.5) * 1.42, 0.04, (iz - 0.5) * 1.42, 1.32, 0.12, 1.32, cs[(ix * 2 + iz) % 4]);
    }));
  }
  walk.forEach((w, i) => {   // thang gỗ nhỏ bên mép đảo phụ xuống nước (soft để không vướng va chạm sát nước)
    const a = w.th + (i % 2 ? 0.65 : -0.65), lx = w.vx + Math.cos(a) * 5.05, lz = w.vz + Math.sin(a) * 5.05;
    k.frame(lx, 0, lz, Math.PI / 2 - a, () => k.in('soft', () => {
      for (const s of [-0.26, 0.26]) k.bar([s, -0.2, 0.2], [s, Y + 0.15, -0.15], 0.06, COL.woodD);
      for (let r = 0; r < 4; r++) { const t = (r + 0.5) / 4; k.box(0, -0.2 + (Y + 0.35) * t, 0.2 - 0.35 * t, 0.5, 0.04, 0.08, COL.wood); }
    }));
  });
  { const [ax, az] = W(5.4, 2.5); k.frame(ax, Y, az, face + 1.15, () => k.in('soft', () => {
    k.in('cloth', () => k.quad([-1.1, 2.65, -0.2], [1.1, 2.65, -0.2], [1.2, 1.95, 1.4], [-1.2, 1.95, 1.4], COL.blue));
    for (const s of [-1.05, 1.05]) k.bar([s, 2.65, -0.2], [s, 1.95, 1.4], 0.04, COL.woodD);
  })); }

  // 11 · làm dày 3 đảo cát nhỏ (nền 2 tông, dừa InstancedMesh xanh tươi theo concept, bụi cây, đá bờ, ô che nắng, bọt sóng)
  [[-56, -10, 6], [52, 28, 5], [46, -34, 4.5]].forEach(([a, f, r], idx) => {
    const [ix, iz] = W(a, f);
    k.patch(ix, iz, r * 0.88, r * 0.82, COL.sand, () => 0.58, 10, idx, 0.02);
    k.patch(ix + 0.4, iz - 0.3, r * 0.58, r * 0.52, idx % 2 ? COL.grassL : COL.meadow, () => 0.72, 10, idx + 0.6, 0.025);
    for (let j = 0; j < 4; j++) {
      const ang = j / 4 * TAU + idx, d = r * (0.28 + rnd() * 0.25), px = ix + Math.cos(ang) * d, pz = iz + Math.sin(ang) * d;
      k.palmInst(px, 0.72, pz, 0.95 + rnd() * 0.35, rnd() * TAU, j % 3 === 0 ? COL.grassL : j % 2 ? COL.grass : COL.leaf);
      if (ctx && ctx.colliders) ctx.colliders.push({ x: px, z: pz, r: 0.65 });
    }
    for (let j = 0; j < 7; j++) {
      const ang = rnd() * TAU, d = r * (0.2 + rnd() * 0.55);
      k.bush(ix + Math.cos(ang) * d, 0.55, iz + Math.sin(ang) * d, 0.68 + rnd() * 0.45, rnd() * TAU, j % 3 === 0 ? COL.grassL : j % 2 ? COL.grass : COL.leaf);
    }
    for (let j = 0; j < 4; j++) {
      const ang = j / 4 * TAU + 0.5;
      k.rock(ix + Math.cos(ang) * (r * 0.82), 0.12, iz + Math.sin(ang) * (r * 0.82), 0.55 + rnd() * 0.45, COL.rockL, true);
    }
    if (idx < 2) k.umbrella(ix + 1.2, 0.78, iz - 0.8, 1.25, 2.1, idx ? COL.yellow : COL.red, COL.white, 0.08);
    k.foamRing(ix, iz, () => r + 1.4 + Math.sin(rnd() * 2) * 0.2, 18, 1.15, 0.11);
  });
  for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU + 0.15, rad = 36 + (i % 3) * 6; k.foamArc(cx, cz, rad, rad * 0.9, a0, a0 + 0.28, 0.75, 6, 0.11); }

  return k.finish(root, { khu: 'E' });
}
