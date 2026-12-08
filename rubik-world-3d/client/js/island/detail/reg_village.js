// detail/reg_village.js — LỚP CHI TIẾT đợt 2 (vòng 2): Làng Cổ Việt Nam (concept ground-sau-a + top-sau-a).
// Sửa theo nhận xét vòng 2:
//  · Tường làng cổ (đất/đá + lan can + cổng mở 4,4 m + đèn lồng) & bụi tre dày dọc tường (top-sau-a)
//  · Cây đa lớn thân bạnh + rễ khí sinh + tán nhiều lớp xanh ở [24, -44] và bọc cây đầu làng [13, -21]
//  · Nền cỏ đồng ấm (meadow/grass) + đốm đất + sân đất ấm + lối đất nện cong có đá bước chân, bỏ hoa "kẹo mút"
//  · Áo mặt tiền cho các nhà tranh (cửa sổ chớp gỗ, cột hiên) + rơm vàng + mái ngói đỏ cong
//  · Tối ưu hiệu năng mạnh: bỏ hoa cầu 350 tris → khóm cỏ/hoa 24 tris, tách mesh không đổ bóng bNoSh, ~13 draw call mức 0, +0 mức 2.
import { THREE, Batch, COL, rng, detailGroup, addGlow, addInstanced, fence, pot, kid, bananaGeo, arecaGeo, hayGeo, jarGeo } from './common.js';
import { REGIONS } from '../regions/plan.js';
import {
  addStaticNoSplit, addGroundPatches, multiVillageTreeGeo, sleekBambooGeo, grassFlowerGeo,
  lowBushGeo, lowTuftGeo, grassQuad, buildVillagePaths, buildHeroBanyan, buildVillageWall, dressVillageHuts,
  buildOuterFields, buildVillageAccents, collectVillageFoliage,
} from './reg_village-plus.js';

const HUTS = [[55, 47, 0.1], [76, 55, -0.2], [97, 40, 0.3], [21, 55, 0], [42, 76, 0.2], [80, -47, -0.1], [97, -21, 0.4]];
const EXTRA_HUTS = [[-8, 78, 0.2], [34, 88, -0.2], [82, 76, 0.1], [105, 56, 0.3], [62, -62, -0.1], [-12, -42, 0.25], [64, -6, 0.15]];
const loc = (u, v, r, lx, lz) => [u + lx * Math.cos(r) + lz * Math.sin(r), v - lx * Math.sin(r) + lz * Math.cos(r)];

export function buildDetail(ctx, root) {
  const R = REGIONS.find(r => r.id === 'village');
  const g = detailGroup('reg_village');
  const b = new Batch(), bNoSh = new Batch(), pb = new Batch(), gp = new Batch(), glow = new Batch();
  const rnd = rng(5502), Y = 1.6;

  // 1. Ao sen trước đình [34, 34]: nâng mặt nước 0,88 m + 24 lá sen + 12 hoa sen + bờ đá (bNoSh để giảm tải pass bóng)
  const P = [34, 34];
  bNoSh.cyl(P[0], 0.88, P[1], 11.4, 0.06, '#4f8a7a', 14);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 24) * 9.0, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r, s = 0.78 + rnd() * 0.4;
    bNoSh.add(new THREE.CylinderGeometry(0.68 * s, 0.68 * s, 0.05, 6), i % 3 ? COL.green : COL.greenD, u, 0.96, v);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996 + 1, r = Math.sqrt((i + 0.5) / 12) * 7.0, u = P[0] + Math.cos(a) * r, v = P[1] + Math.sin(a) * r;
    bNoSh.cyl(u, 0.96, v, 0.024, 0.36, COL.greenD, 4);
    bNoSh.add(new THREE.ConeGeometry(0.22, 0.28, 4), COL.pink, u, 1.34, v);
    bNoSh.add(new THREE.OctahedronGeometry(0.08, 0), COL.yellow, u, 1.48, v);
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.2832;
    if (Math.abs(a + Math.PI / 2) < 0.42) continue;
    bNoSh.add(new THREE.IcosahedronGeometry(0.45 + (i % 3) * 0.12, 0), COL.stoneD, P[0] + Math.cos(a) * 11.8, Y - 0.15, P[1] + Math.sin(a) * 11.8, i, 0, 0, 1.2, 0.65, 1.1);
  }

  // 2. Dân làng nón lá: 6 người quanh sân đình & ngõ (3 người gánh hàng)
  const vill = [[30, -24, 0.4], [37, -22.5, -0.6], [34, -17, 3.0], [27, -15, 1.5], [41, -14, -2.2], [20, -12, 0.2]];
  vill.forEach(([u, v, ry], i) => {
    kid(pb, u, Y, v, ry, [COL.wood, COL.cream, COL.blue][i % 3], { hat: true, s: 1.05 });
    if (i % 2 === 0) {
      const c = Math.cos(ry), s = Math.sin(ry);
      pb.add(new THREE.BoxGeometry(1.5, 0.05, 0.05), COL.bamboo, u, Y + 1.25, v, ry + Math.PI / 2);
      for (const k of [-0.7, 0.7]) {
        const x = u + c * k, z = v - s * k;
        pb.cyl(x, Y + 0.55, z, 0.25, 0.3, COL.wood, 7, 0.2);
        pb.cyl(x, Y + 0.85, z, 0.012, 0.4, COL.woodD, 3);
      }
    }
  });

  // 3. 20 đoạn hàng rào tre trước 5 nhà tranh (chừa lối cửa 2,6 m) + 16 chậu hoa đá
  for (const [u, v, r] of HUTS.slice(0, 5)) {
    for (const [a0, a1] of [[-6.5, -3.9], [-3.9, -1.3], [1.3, 3.9], [3.9, 6.5]]) {
      const p = loc(u, v, r, a0, 6.1), q = loc(u, v, r, a1, 6.1);
      fence(b, p[0], p[1], q[0], q[1], Y, { h: 0.95, col: COL.bamboo, post: COL.bamboo });
    }
  }
  [-7.3, -4.2, -1.7, 1.7, 4.2, 7.3].forEach((dx, i) => pot(bNoSh, 34 + dx, Y + 0.01, -28.45, i % 2 ? COL.yellow : COL.redF, 0.8));
  for (const [dx, dz] of [[-1.9, 0], [1.9, 0], [0, -1.9], [0, 1.9]]) pot(bNoSh, 13 + dx, Y, 8 + dz, COL.pink, 0.9);
  for (const [u, v, r] of HUTS.slice(0, 3)) {
    for (const lx of [-1.4, 1.4]) {
      const p = loc(u, v, r, lx, 2.9);
      pot(bNoSh, p[0], Y, p[1], COL.redF);
    }
  }

  // 4. 6 bạn nhỏ dọc đường làng
  const dl = Math.hypot(...R.c), gd = [-R.c[0] / dl, -R.c[1] / dl], G = [gd[0] * 118, gd[1] * 118], shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) {
    const t = 0.15 + i * 0.12, u = G[0] + (36 - G[0]) * t + (i % 2 ? 2.6 : -2.6), v = G[1] + (-16 - G[1]) * t;
    kid(pb, u, Y, v, 2.4 + i * 0.7, shirts[i % 3]);
  }

  // ===== MẶT ĐẤT ĐỒNG CỎ ẤM, ĐỐM ĐẤT, SÂN ĐẤT LÀNG & LỐI ĐẤT NỆN CÓ ĐÁ =====
  // Nền cỏ đồng olive ấm nhẹ (phá mảng xanh phẳng) + các đốm đất tự nhiên kiểu ground-sau-a
  grassQuad(gp, 30, 12, 76, 68, Y, '#97bf5e', 0.12);
  grassQuad(gp, 13, 8, 12, 11, Y + 0.002, '#86be58', 0.4);
  { const pr = new THREE.RingGeometry(11.6, 15.8, 22, 1); pr.rotateX(-Math.PI / 2); gp.add(pr, COL.grass, 34, Y + 0.015, 34); }
  grassQuad(gp, 60, 48, 28, 20, Y + 0.002, '#a7c172', 0.1);
  // Đốm đất mòn tự nhiên trên bãi cỏ (không đều tăm tắp)
  for (const [du, dv, dw, dd, ry] of [
    [-4, 12, 3.8, 2.6, 0.3], [16, 16, 4.4, 3.0, -0.4], [28, 2, 3.5, 2.4, 0.7],
    [45, 14, 4.8, 3.2, -0.2], [8, -6, 3.2, 2.2, 0.5], [46, -8, 4.2, 2.8, 0.2],
  ]) {
    grassQuad(gp, du, dv, dw, dd, Y + 0.006, '#b89a6e', ry);
  }
  // Sân đất nện ấm quanh sân đình, miếu thờ & cổng tường làng (khớp top-sau-a)
  grassQuad(gp, 24, -24, 30, 26, Y + 0.008, '#d4b587', -0.45);
  grassQuad(gp, 28, -18, 24, 16, Y + 0.010, '#cdb894', 0.2);

  // Lối đất nện cong liền mạch + đá bước chân xám
  buildVillagePaths(gp, bNoSh, [[0, 12], [6, 3], [14, -6], [26, -15]], 2.8, rnd, Y);
  buildVillagePaths(gp, bNoSh, [[10, -2], [20, 8], [32, 21], [50, 34], [55, 44]], 2.4, rnd, Y);
  buildVillagePaths(gp, bNoSh, [[114, -24], [94, -22], [72, -20], [52, -20], [38, -20]], 3.2, rnd, Y);
  buildVillagePaths(gp, bNoSh, [[24, -18], [16, -24], [8, -30], [1, -39]], 2.4, rnd, Y);

  // Sân gạch Bát Tràng trước đình (nền vữa liền + gạch đất nung ấm)
  gp.box(25.8, 42.2, Y + 0.008, Y + 0.015, -17.2, -10.0, '#b88f64');
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) {
    const x0 = 26 + i * 1.6 + 0.05, z0 = -17 + j * 1.4 + 0.05;
    gp.box(x0, x0 + 1.5, Y + 0.014, Y + 0.032, z0, z0 + 1.3, (i + j) % 3 === 0 ? '#bd5b38' : '#c8643c');
  }
  for (const [u, v, w, d] of [[55, 52, 4.6, 2.6], [76, 60, 4.6, 2.6]]) {
    gp.box(u - w / 2, u + w / 2, Y + 0.008, Y + 0.03, v - d / 2, v + d / 2, '#c8643c');
  }
  buildOuterFields(gp, Y);

  // ===== KIẾN TRÚC LÀNG: TƯỜNG LÀNG, CÂY ĐA RỄ, MIẾU, ÁO MẶT TIỀN NHÀ TRANH =====
  buildVillageWall(b, gp, glow, Y);
  buildHeroBanyan(b, gp, 19, -39, Y, 1.3);    // cây đa lớn giữa tường làng và đình (rễ nổi rõ ở cả ground-sau-a & top-sau-a)
  buildHeroBanyan(b, gp, 13, -21, Y, 0.92);   // bọc kín gốc cây cũ ở đầu làng (không lộ khối cyan)

  // Vườn rau (48, 22)
  fence(b, 40, 16, 56, 16, Y, { h: 0.85 }); fence(b, 56, 16, 56, 30, Y, { h: 0.85 });
  fence(b, 40, 30, 56, 30, Y, { h: 0.85 }); fence(b, 40, 16, 40, 30, Y, { h: 0.85 });
  for (let i = 0; i < 12; i++) {
    bNoSh.cyl(42 + (i % 6) * 2.6, Y, 19 + Math.floor(i / 6) * 8, 0.55, 0.28, '#6e4a30', 6, 0.5);
    bNoSh.add(new THREE.IcosahedronGeometry(0.32, 0), i % 3 ? COL.green : COL.greenD, 42 + (i % 6) * 2.6, Y + 0.42, 19 + Math.floor(i / 6) * 8);
  }

  // 6 nhà tranh phụ + sân phơi (2 nhà mái ngói đỏ đất nung, 4 nhà mái rơm vàng)
  EXTRA_HUTS.forEach(([u, v, r], idx) => {
    const hb = new Batch();
    const isTile = idx === 2 || idx === 4;
    hb.box(-3.2, 3.2, 0, 2.2, -2.2, 2.2, '#d9c8a6');
    hb.box(-0.5, 0.5, 0, 1.6, 2.2, 2.26, '#6e4a30');
    hb.gable(-3.8, 3.8, -2.8, 2.8, 2.2, 1.9, isTile ? COL.roof : '#d9b44a');
    hb.box(-3.4, 3.4, 0, 0.25, -2.4, 2.4, '#948a7b');
    b.list.push(hb.build().rotateY(r).translate(u, Y, v));
    const p = loc(u, v, r, 0, 6.4);
    gp.box(p[0] - 2.4, p[0] + 2.4, Y + 0.008, Y + 0.03, p[1] - 1.8, p[1] + 1.8, '#c9a27a');
    for (const dx of [-1.2, 1.2]) bNoSh.add(new THREE.CylinderGeometry(0.75, 0.75, 0.03, 7), COL.bamboo, p[0] + dx, Y + 0.04, p[1]);
  });
  dressVillageHuts(b, HUTS, EXTRA_HUTS, loc, Y);
  buildVillageAccents(b, bNoSh, gp, glow, Y, rnd);

  // Gộp tĩnh không split (tách nhóm đổ bóng b và không đổ bóng bNoSh để mượt trên điện thoại/PC)
  { const pm = addStaticNoSplit(g, pb, { name: 'person-detail' }); if (pm) pm.name = 'person-detail'; }
  addStaticNoSplit(g, b, { shadow: true });
  addStaticNoSplit(g, bNoSh, { shadow: false, name: 'detail-prop' });
  addGroundPatches(g, gp);
  const gm = addGlow(g, glow); if (gm) gm.userData.noSplit = true;

  // ===== TRE, CÂY NHIỀU TẦNG TÁN, BỤI, CHUỐI, CAU, RƠM VÀNG, CHUM, CỎ HOA NHẸ =====
  const { trees, bushes, grassFlowers } = collectVillageFoliage(HUTS, EXTRA_HUTS, rnd);

  // Bụi tre dày dọc tường làng [-2,-14]→[18,-46]→[30,-48] & rìa làng (khớp top-sau-a & ground-sau-a)
  addInstanced(g, sleekBambooGeo(), [
    [-2.5, Y, -17, 1.05, 0.2], [1.2, Y, -23, 1.15, 1.1], [4.5, Y, -26, 1.0, 2.1],
    [11.5, Y, -35, 1.15, 0.6], [15, Y, -41, 1.1, 1.8], [21, Y, -48, 1.05, 2.7],
    [-6, Y, -25, 1.0, 0.9], [0, Y, -36, 1.1, 1.4], [8, Y, -44, 1.05, 2.4],
    [54, Y, -32, 1.0, 0.5], [66, Y, 24, 1, 5], [70, Y, 18, 1.1, 6], [84, Y, 34, 0.9, 7],
    [-12, Y, 48, 1, 8], [-12, Y, 72, 1.1, 9], [20, Y, 96, 1.1, 11], [50, Y, 96, 1, 12],
    [104, Y, 70, 1.1, 13], [110, Y, 20, 1, 14], [108, Y, -30, 1.1, 15], [80, Y, -68, 1, 16],
  ], 2.5, { shadow: false });

  addInstanced(g, lowBushGeo(), bushes, 1.1, { shadow: false });
  addInstanced(g, multiVillageTreeGeo(), trees, 1.8);

  // Chuối góc phải tiền/trung cảnh & sau nhà (rõ trong ground-sau-a)
  addInstanced(g, bananaGeo(), [
    [42, Y, 6, 1.15, 0.4], [46, Y, 9, 1.05, 1.5], [40, Y, 11, 1.0, 2.6],
    [60, Y, 40, 1.2, 0], [63, Y, 44, 1, 1], [91, Y, 48, 1.1, 2],
    [49, Y, 62, 1.2, 3], [38, Y, 64, 1, 4], [100, Y, 52, 1.1, 5],
  ], 1.5, { shadow: false });

  addInstanced(g, arecaGeo(), [
    [65, Y, 50, 1, 0], [86, Y, 62, 1.1, 1], [46, Y, 68, 1, 2], [101, Y, 30, 1.2, 3],
    [14, Y, -48, 1, 4], [-10, Y, 40, 1.1, 5], [-10, Y, 56, 1, 6],
    [30, Y, 92, 1, 8], [78, Y, 90, 1, 10], [106, Y, 44, 1.1, 11], [60, Y, -70, 1, 12],
  ], 1.0, { shadow: false });

  // Đống rơm vàng bên cạnh các nhà tranh (rõ ở ground-sau-a)
  addInstanced(g, hayGeo(), [
    [50, Y, 40, 1.15, 0], [62, Y, 52, 1.2, 1], [82, Y, 60, 1.1, 2], [92, Y, 33, 1.2, 3],
    [27, Y, 50, 1.1, 4], [47, Y, 70, 1.15, 5], [73, Y, -42, 1.2, 6], [88, Y, -42, 1.15, 7],
    [90, Y, -16, 1.2, 8], [68, Y, -58, 1.15, 2], [58, Y, -8, 1.2, 1.2], [70, Y, -8, 1.1, 2.4],
  ], 1.1, { shadow: false });

  addInstanced(g, jarGeo(), [
    [10, Y, 12, 1, 0], [11.2, Y, 12.4, 0.9, 1], [32, Y, -20, 1, 2], [40, Y, -21, 1.1, 3],
    [50, Y, 46, 1, 4], [72, Y, 52, 1, 6], [74, Y, 59, 1.1, 7], [20, Y, 58, 1, 8], [92, Y, 36, 1, 10],
  ], 0.5, { shadow: false });

  // Gộp cỏ + hoa dại mảnh (24 tris/cụm, không kẹo mút) + cỏ chân tường thành 2 InstancedMesh gọn
  addInstanced(g, grassFlowerGeo(), grassFlowers, 0.35, { shadow: false, name: 'detail-grass' });

  const tu = [];
  for (let i = 0; i < 80; i++) {
    const u = rr_u(rnd), v = rr_v(rnd);
    if (Math.hypot(u - 34, v - 34) < 12.5 || (Math.abs(u - 34) < 9 && v > -30 && v < -16)) continue;
    tu.push([u, Y, v, 1.0 + rnd() * 0.7, rnd() * 6.28]);
  }
  for (let i = 0; i < 12; i++) {
    const e = i / 12 * 4, side = Math.floor(e), k = e - side, sg = side < 2 ? 1 : -1;
    const x = side % 2 === 0 ? 34 + (k * 2 - 1) * 8.1 * sg : 34 + sg * 8.1;
    const z = side % 2 === 0 ? -34 + sg * 5.6 : -34 - (k * 2 - 1) * 5.6 * sg;
    tu.push([x, Y, z, 0.85 + rnd() * 0.4, rnd() * 6.28]);
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.2832;
    tu.push([13 + Math.cos(a) * 1.6, Y, 8 + Math.sin(a) * 1.6, 0.8, a]);
  }
  addInstanced(g, lowTuftGeo(), tu, 0.4, { shadow: false, name: 'detail-grass' });

  root.add(g);
  return g;
}

function rr_u(rnd) { return -4 + rnd() * 88; }
function rr_v(rnd) { return -42 + rnd() * 94; }
