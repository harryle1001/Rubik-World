// detail/reg_village.js — LỚP CHI TIẾT đợt 2: Làng Cổ Việt Nam (concept reg_village/chi-tiet.json). Toạ độ cục bộ vùng (u, v), y tuyệt đối.
// Thêm: ao sen nâng mực nước 0,92 m + bến nước + 40 lá sen + 16 hoa · 6 dân làng nón lá (3 gánh hàng) · 20 đoạn hàng rào tre trước 5 nhà tranh
//       · 16 chậu hoa đá · khóm cỏ/rêu chân tường + đồng cỏ (gộp 1 InstancedMesh) · 6 bạn nhỏ · lối đất nện liền mạch + đèn lồng + miếu + ruộng ngoài rìa.
// Lần vẽ: giữ ≤ 20 ở mức 0 (gộp tấm phẳng vào 1 mesh detail-grass noSplit, gộp cỏ chân tường + cỏ cao), 0 ở mức 2.
import { THREE, Batch, COL, rng, detailGroup, addGlow, addInstanced, tuftGeo, fence, pot, kid, bushGeo, bambooGeo, bananaGeo, arecaGeo, hayGeo, jarGeo, roundTreeGeo } from './common.js';
import { REGIONS } from '../regions/plan.js';
import { addStaticNoSplit, addGroundPatches, flowerTuftGeo, grassQuad, buildVillagePaths, buildOuterFields, buildVillageAccents, collectExtraFoliage } from './reg_village-plus.js';

const HUTS = [[55, 47, 0.1], [76, 55, -0.2], [97, 40, 0.3], [21, 55, 0], [42, 76, 0.2], [80, -47, -0.1], [97, -21, 0.4]];
const EXTRA_HUTS = [[-8, 78, 0.2], [34, 88, -0.2], [82, 76, 0.1], [105, 56, 0.3], [62, -62, -0.1], [-12, -42, 0.25]];
const loc = (u, v, r, lx, lz) => [u + lx * Math.cos(r) + lz * Math.sin(r), v - lx * Math.sin(r) + lz * Math.cos(r)];

export function buildDetail(ctx, root) {
  const R = REGIONS.find(r => r.id === 'village'), g = detailGroup('reg_village'), b = new Batch(), pb = new Batch(), gp = new Batch(), glow = new Batch(), rnd = rng(5502), Y = 1.6;

  // --- ao sen trước đình: nâng mặt nước lên 0,92 m (khớp sườn ao r ≈ 11,4 m) + 40 lá sen + 16 hoa sen + bờ đá ---
  const P = [34, 34];
  b.cyl(P[0], 0.88, P[1], 11.4, 0.06, '#4f8a7a', 21);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 40) * 9.2, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r, s = 0.72 + rnd() * 0.42;
    b.add(new THREE.CylinderGeometry(0.65 * s, 0.65 * s, 0.05, 9), i % 3 ? COL.green : COL.greenD, u, 0.96, v);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39996 + 1, r = Math.sqrt((i + 0.5) / 16) * 7.2, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r;
    b.cyl(u, 0.96, v, 0.025, 0.38, COL.greenD, 4);
    b.add(new THREE.ConeGeometry(0.22, 0.3, 6), COL.pink, u, 1.36, v);
    b.add(new THREE.SphereGeometry(0.08, 5, 4), COL.yellow, u, 1.5, v);
  }
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 6.2832;
    if (Math.abs(a + Math.PI / 2) < 0.35) continue;   // chừa chỗ bến nước phía bắc (v ≈ 22)
    b.add(new THREE.IcosahedronGeometry(0.45 + (i % 3) * 0.14, 0), COL.stoneD, P[0] + Math.cos(a) * 11.8, Y - 0.15, P[1] + Math.sin(a) * 11.8, i, 0, 0, 1.2, 0.65, 1.1);
  }

  // --- dân làng nón lá: 6 người trên sân đình / ngõ, 3 người gánh hàng ---
  const vill = [[30, -24, 0.4], [37, -22.5, -0.6], [34, -17, 3.0], [27, -15, 1.5], [41, -14, -2.2], [20, -12, 0.2]];
  vill.forEach(([u, v, ry], i) => {
    kid(pb, u, Y, v, ry, [COL.wood, COL.cream, COL.blue][i % 3], { hat: true, s: 1.05 });
    if (i % 2 === 0) {
      const c = Math.cos(ry), s = Math.sin(ry);
      pb.add(new THREE.BoxGeometry(1.5, 0.05, 0.05), COL.bamboo, u, Y + 1.25, v, ry + Math.PI / 2);
      for (const k of [-0.7, 0.7]) {
        const x = u + c * k, z = v - s * k;
        pb.cyl(x, Y + 0.55, z, 0.25, 0.3, COL.wood, 8, 0.2);
        pb.cyl(x, Y + 0.85, z, 0.012, 0.4, COL.woodD, 3);
      }
    }
  });

  // --- 20 đoạn hàng rào tre: 4 đoạn (2 bên lối cửa rộng 2,6 m) trước nhà tranh 1–5 ---
  for (const [u, v, r] of HUTS.slice(0, 5)) {
    for (const [a0, a1] of [[-6.5, -3.9], [-3.9, -1.3], [1.3, 3.9], [3.9, 6.5]]) {
      const p = loc(u, v, r, a0, 6.1), q = loc(u, v, r, a1, 6.1);
      fence(b, p[0], p[1], q[0], q[1], Y, { h: 1.0, col: COL.bamboo, post: COL.bamboo });
    }
  }

  // --- 16 chậu hoa đá: 6 thềm đình · 4 quanh giếng · 6 cửa nhà 1–3 ---
  [-7.3, -4.2, -1.7, 1.7, 4.2, 7.3].forEach((dx, i) => pot(b, 34 + dx, Y + 0.01, -27.6, i % 2 ? COL.yellow : COL.redF));
  for (const [dx, dz] of [[-1.9, 0], [1.9, 0], [0, -1.9], [0, 1.9]]) pot(b, 13 + dx, Y, 8 + dz, COL.pink, 0.9);
  for (const [u, v, r] of HUTS.slice(0, 3)) for (const lx of [-1.4, 1.4]) { const p = loc(u, v, r, lx, 2.9); pot(b, p[0], Y, p[1], COL.redF); }

  // --- 6 bạn nhỏ trên đường từ cổng làng tới đình ---
  const dl = Math.hypot(...R.c), gd = [-R.c[0] / dl, -R.c[1] / dl], G = [gd[0] * 118, gd[1] * 118], shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) {
    const t = 0.15 + i * 0.12, u = G[0] + (36 - G[0]) * t + (i % 2 ? 2.6 : -2.6), v = G[1] + (-16 - G[1]) * t;
    kid(pb, u, Y, v, 2.4 + i * 0.7, shirts[i % 3]);
  }

  // ===== MẶT ĐẤT PHẲNG (gp: polygonOffset, detail-grass → 0 va chạm, 1 draw call) =====
  // Thảm cỏ tròn/elip mềm dưới gốc đa, quanh giếng, quanh xóm nhà; quanh ao sen dùng RingGeometry để KHÔNG đậy nắp mặt nước!
  grassQuad(gp, 13, -21, 14, 12, Y, COL.greenD, 0.3);
  grassQuad(gp, 15, -19, 10, 9, Y, COL.grass, -0.2);
  grassQuad(gp, 13, 8, 10, 10, Y, COL.grass, 0.5);
  { const pr = new THREE.RingGeometry(11.6, 15.6, 24, 1); pr.rotateX(-Math.PI / 2); gp.add(pr, COL.grass, 34, Y + 0.015, 34); }
  grassQuad(gp, 60, 48, 24, 18, Y, '#94c960', 0.1);
  grassQuad(gp, 24, 56, 20, 16, Y, '#94c960', -0.2);
  // Lối đất nện liền mạch + đá bước
  buildVillagePaths(gp, b, [[-6, 8], [4, 2], [16, -8], [28, -16]], 2.8, rnd, Y);
  buildVillagePaths(gp, b, [[4, 2], [18, 14], [32, 21], [50, 34], [55, 44]], 2.5, rnd, Y);
  buildVillagePaths(gp, b, [[114, -24], [94, -22], [72, -20], [52, -20], [38, -20]], 3.2, rnd, Y);
  buildVillagePaths(gp, b, [[28, -17], [21, -6], [14, 5]], 2.2, rnd, Y);
  // Sân gạch trước đình (nối liền brickYard, màu gạch đất nung tự nhiên, không ô cờ chói)
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) {
    const x0 = 26 + i * 1.6 + 0.04, z0 = -17 + j * 1.4 + 0.04;
    gp.box(x0, x0 + 1.52, Y + 0.01, Y + 0.032, z0, z0 + 1.32, (i + j) % 3 === 0 ? '#bd5b38' : '#c8643c');
  }
  // Sân gạch nhỏ trước 2 nhà tranh
  for (const [u, v, w, d] of [[55, 52, 4.6, 2.6], [76, 60, 4.6, 2.6]]) {
    gp.box(u - w / 2, u + w / 2, Y + 0.008, Y + 0.03, v - d / 2, v + d / 2, '#c8643c');
  }
  // Ruộng lúa phẳng ngoài rìa làng
  buildOuterFields(gp, Y);

  // ===== VẬT THỂ TĨNH TRÊN MẶT ĐẤT (b) =====
  // Vườn rau (48, 22) có hàng rào gỗ
  fence(b, 40, 16, 56, 16, Y, { h: 0.9 }); fence(b, 56, 16, 56, 30, Y, { h: 0.9 });
  fence(b, 40, 30, 56, 30, Y, { h: 0.9 }); fence(b, 40, 16, 40, 30, Y, { h: 0.9 });
  for (let i = 0; i < 12; i++) {
    b.cyl(42 + (i % 6) * 2.6, Y, 19 + Math.floor(i / 6) * 8, 0.55, 0.3, '#6e4a30', 7, 0.5);
    b.add(new THREE.IcosahedronGeometry(0.34, 0), i % 3 ? COL.green : COL.greenD, 42 + (i % 6) * 2.6, Y + 0.45, 19 + Math.floor(i / 6) * 8);
  }
  // Cổng tam quan nhỏ đầu lối [20, -9]
  {
    const gx = 20, gz = -9;
    for (const sx of [-1, 1]) b.box(gx + sx * 2.1 - 0.35, gx + sx * 2.1 + 0.35, Y, Y + 4.2, gz - 0.35, gz + 0.35, COL.cream);
    b.box(gx - 2.8, gx + 2.8, Y + 4.2, Y + 4.7, gz - 0.55, gz + 0.55, COL.woodD);
    b.gable(gx - 3.2, gx + 3.2, gz - 1.0, gz + 1.0, Y + 4.7, 1.1, COL.roof);
    for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(0.3, 6, 4), COL.yellow, gx + sx * 2.1, Y + 4.55, gz);
  }
  // 6 nhà tranh nhỏ + sân phơi (đã dời nhà gần cây đa ra [-12, -42])
  EXTRA_HUTS.forEach(([u, v, r]) => {
    const hb = new Batch();
    hb.box(-3.2, 3.2, 0, 2.2, -2.2, 2.2, '#d9c8a6');
    hb.box(-0.5, 0.5, 0, 1.6, 2.2, 2.26, '#6e4a30');
    hb.gable(-3.8, 3.8, -2.8, 2.8, 2.2, 1.9, '#c9a458');
    hb.box(-3.4, 3.4, 0, 0.25, -2.4, 2.4, '#948a7b');
    b.list.push(hb.build().rotateY(r).translate(u, Y, v));
    const p = loc(u, v, r, 0, 6.4);
    gp.box(p[0] - 2.4, p[0] + 2.4, Y + 0.008, Y + 0.03, p[1] - 1.8, p[1] + 1.8, '#c9a27a');
    for (const dx of [-1.2, 1.2]) b.add(new THREE.CylinderGeometry(0.8, 0.8, 0.03, 9), COL.bamboo, p[0] + dx, Y + 0.04, p[1]);
  });
  // Điểm nhấn concept: đèn lồng, miếu thờ, sạp trà dưới gốc đa, bến nước ao sen, đá mốc
  buildVillageAccents(b, gp, glow, Y, rnd);

  { const pm = addStaticNoSplit(g, pb, { name: 'person-detail' }); if (pm) pm.name = 'person-detail'; }
  addStaticNoSplit(g, b);
  addGroundPatches(g, gp);
  const gm = addGlow(g, glow); if (gm) gm.userData.noSplit = true;

  // ===== CÂY CỐI, TRE, CHUỐI, CAU, RƠM, CHUM, HOA, CỎ (InstancedMesh) =====
  const rr = rnd;
  const { extraTrees, extraBushes, extraSpecks, extraTufts } = collectExtraFoliage(HUTS, EXTRA_HUTS, rr);

  addInstanced(g, bambooGeo(), [
    [2, Y, -36, 1.1, 0], [8, Y, -42, 1, 1], [16, Y, -44, 1.2, 3], [-6, Y, -31, 1, 4],
    [66, Y, 24, 1, 5], [70, Y, 18, 1.1, 6], [84, Y, 34, 0.9, 7], [-12, Y, 48, 1, 8],
    [-12, Y, 72, 1.1, 9], [-14, Y, 90, 1, 10], [20, Y, 96, 1.1, 11], [50, Y, 96, 1, 12],
    [104, Y, 70, 1.1, 13], [110, Y, 20, 1, 14], [108, Y, -30, 1.1, 15], [80, Y, -68, 1, 16], [30, Y, -66, 1.1, 17],
  ], 3);

  const bush = [];
  for (let i = 0; bush.length < 28 && i < 200; i++) {
    const u = 6 + rr() * 56, v = -26 + rr() * 76;
    if (Math.hypot(u - 34, v - 34) < 13 || Math.hypot(u - 34, v + 30) < 14 || Math.hypot(u - 48, v - 23) < 10) continue;
    bush.push([u, Y, v, 0.8 + rr() * 0.7, rr() * 6.28]);
  }
  addInstanced(g, bushGeo(), [...bush, ...extraBushes], 1.3, { shadow: false });

  addInstanced(g, roundTreeGeo(), [
    [-2, Y, 14, 1.2, 0], [10, Y, 30, 1.4, 1], [18, Y, -2, 1.1, 2], [24, Y, 42, 1.3, 3],
    [-6, Y, -8, 1.5, 4], [42, Y, 4, 1.2, 5], ...extraTrees,
  ], 1.5);

  addInstanced(g, bananaGeo(), [
    [60, Y, 40, 1.2, 0], [63, Y, 44, 1, 1], [91, Y, 48, 1.1, 2], [49, Y, 62, 1.2, 3],
    [38, Y, 64, 1, 4], [100, Y, 52, 1.1, 5], [30, Y, 74, 1.2, 6], [46, Y, 44, 1.1, 1.2], [68, Y, 48, 1.15, 2.4],
  ], 1.6);

  addInstanced(g, arecaGeo(), [
    [65, Y, 50, 1, 0], [86, Y, 62, 1.1, 1], [46, Y, 68, 1, 2], [101, Y, 30, 1.2, 3],
    [14, Y, -44, 1, 4], [-10, Y, 40, 1.1, 5], [-10, Y, 56, 1, 6], [-10, Y, 66, 1.1, 7],
    [30, Y, 92, 1, 8], [44, Y, 90, 1.1, 9], [78, Y, 90, 1, 10], [106, Y, 44, 1.1, 11],
    [60, Y, -70, 1, 12], [46, Y, -66, 1.1, 13], [26, Y, -44, 1.1, 0.5], [42, Y, -44, 1.15, 1.8],
  ], 1);

  addInstanced(g, hayGeo(), [
    [50, Y, 40, 1, 0], [62, Y, 52, 1.1, 1], [82, Y, 60, 1, 2], [92, Y, 33, 1.2, 3],
    [27, Y, 50, 1, 4], [47, Y, 70, 1.1, 5], [74, Y, -40, 1, 6], [88, Y, -42, 1.1, 7], [100, Y, -14, 1, 8],
  ], 1.2, { shadow: false });

  addInstanced(g, jarGeo(), [
    [10, Y, 12, 1, 0], [11.2, Y, 12.4, 0.9, 1], [32, Y, -20, 1, 2], [40, Y, -21, 1.1, 3],
    [50, Y, 46, 1, 4], [51.3, Y, 46.5, 0.9, 5], [72, Y, 52, 1, 6], [74, Y, 59, 1.1, 7],
    [20, Y, 58, 1, 8], [22, Y, 59, 0.9, 9], [92, Y, 36, 1, 10], [14, Y, 5, 1, 11],
  ], 0.6, { shadow: false });

  const sp = [];
  for (let i = 0; i < 110; i++) {
    const u = 2 + rr() * 70, v = -30 + rr() * 80;
    if (Math.hypot(u - 34, v - 34) < 12.5) continue;
    sp.push([u, Y, v, 0.9 + rr() * 0.7, rr() * 6.28]);
  }
  addInstanced(g, flowerTuftGeo(), [...sp, ...extraSpecks], 0.4, { shadow: false, name: 'detail-grass' });

  // Gộp toàn bộ cỏ (đồng cỏ + 40 khóm cỏ chân tường) vào 1 InstancedMesh để giảm 1 draw call
  const tu = [];
  for (let i = 0; i < 150; i++) {
    const u = rr() * 80, v = -36 + rr() * 90;
    if (Math.hypot(u - 34, v - 34) < 12.5) continue;
    tu.push([u, Y, v, 1.2 + rr() * 0.8, rr() * 6.28]);
  }
  for (let i = 0; i < 16; i++) {
    const e = i / 16 * 4, side = Math.floor(e), k = e - side * 1, sg = side < 2 ? 1 : -1;
    const x = side % 2 === 0 ? 34 + (k * 2 - 1) * 8.1 * sg : 34 + sg * 8.1;
    const z = side % 2 === 0 ? -34 + sg * 5.6 : -34 - (k * 2 - 1) * 5.6 * sg;
    tu.push([x, Y, z, 0.9 + rnd() * 0.5, rnd() * 6.28]);
  }
  HUTS.forEach(([u, v, r], i) => {
    for (let k = 0; k < 2 + (i < 2 ? 1 : 0); k++) {
      const lx = (k ? 1 : -1) * (4.3 + rnd() * 0.3), p = loc(u, v, r, lx, (rnd() - 0.5) * 3);
      tu.push([p[0], Y, p[1], 0.8 + rnd() * 0.6, rnd() * 6.28]);
    }
  });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.2832;
    tu.push([13 + Math.cos(a) * 1.7, Y, 8 + Math.sin(a) * 1.7, 0.8 + rnd() * 0.4, rnd() * 6.28]);
  }
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), [...tu, ...extraTufts], 0.5, { shadow: false, name: 'detail-grass' });

  root.add(g);
  return g;
}
