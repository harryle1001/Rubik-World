// detail/trainA.js — LỚP CHI TIẾT đợt 2 (vòng 2): Ga tàu đảo chính (Ga Đảo Rubik).
// Gộp 1 static Batch + 1 glow Batch + gộp InstancedMesh theo loại (bỏ cây cam "kẹo mút", dùng đúng tỉ lệ thông xanh/lá ô-liu như concept).
import { THREE, Batch, COL, PAL, rng, detailGroup, addStatic, addGlow, addInstanced, tuftGeo, bench, pot, kid, signpost, bunting, flowerBed, crate, barrel, rotateTo } from './common.js';
import { buildTrainAPlus } from './trainA-plus.js';
import { at, S_A, YA, PLAT_H, PLAT_W } from '../train/route.js';

const EDGE = 1.85, SIDE_A = -1, TERRACE_A = 21, LATH = SIDE_A * 13.6, HD = 11;
const W = (s, lat) => { const p = at(s); return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)]; };

/** cây tán nhiều khối màu ô-liu / đồng cỏ (2–3 tông, khớp tỉ lệ ~35 % tán sáng trên concept trainA) */
export function oliveTreeGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.2, 2.05, COL.woodD, 6, 0.14);
  b.add(new THREE.IcosahedronGeometry(0.95, 0), PAL.meadow.hex, 0, 2.55, 0, 0.3, 0.1, 0, 1.15, 0.85, 1.1);
  b.add(new THREE.IcosahedronGeometry(0.72, 0), PAL.grass.hex, 0.55, 2.25, 0.3, 1.1, 0, 0.2, 1.0, 0.82, 0.95);
  b.add(new THREE.IcosahedronGeometry(0.66, 0), COL.green, -0.5, 2.35, -0.28, 2.0, 0.1, 0, 1.0, 0.8, 0.95);
  const g = b.build(); g.userData.detailName = 'detail-foliage'; return g;
}

export function buildDetail(ctx, root) {
  const g = detailGroup('trainA'), b = new Batch(), pb = new Batch(), glow = new Batch(), rnd = rng(5504), topA = YA + PLAT_H;
  const gy = (x, z) => Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 999) : -99);

  // --- 2 ghế chờ cuối sân ga (đủ 6) ---
  for (const ds of [-26, 26]) {
    const [x, z, h] = W(S_A + ds, SIDE_A * (EDGE + 3.9));
    bench(b, x, topA, z, h + Math.PI / 2 * SIDE_A, COL.wood, COL.iron);
  }

  // --- 6 cột đèn sân ga ---
  for (const ds of [-26, -15, -3, 3, 15, 26]) {
    const [x, z, h] = W(S_A + ds, SIDE_A * (EDGE + PLAT_W - 0.5)), [lx, lz] = W(S_A + ds, SIDE_A * (EDGE + PLAT_W - 1.25));
    b.cyl(x, topA, z, 0.1, 3.2, COL.iron, 6, 0.07);
    b.cyl(x, topA, z, 0.18, 0.25, COL.ironL, 6);
    b.add(new THREE.BoxGeometry(0.06, 0.06, 0.8), COL.iron, (x + lx) / 2, topA + 3.15, (z + lz) / 2, h + Math.PI / 2);
    b.cone(lx, topA + 2.85, lz, 0.3, 0.2, COL.iron, 6);
    glow.add(new THREE.SphereGeometry(0.2, 6, 5), COL.yellow, lx, topA + 2.7, lz);
  }

  // --- 12 hộp hoa dưới cửa sổ tầng trệt, mặt phố ---
  const faceLat = LATH - (HD / 2 + 0.03);
  for (const k of [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]) {
    const s = S_A + k * 2.6, [x, z, h] = W(s, faceLat - 0.18), y0 = topA + 1.55;
    b.add(new THREE.BoxGeometry(0.34, 0.24, 1.15), COL.woodD, x, y0, z, h, 0, 0);
    for (let i = 0; i < 3; i++) {
      const [fx, fz] = W(s + (i - 1) * 0.36, faceLat - 0.2);
      b.add(new THREE.SphereGeometry(0.13, 5, 4), i % 2 ? COL.yellow : COL.redF, fx, y0 + 0.24, fz);
      b.add(new THREE.SphereGeometry(0.11, 5, 4), COL.green, fx, y0 + 0.14, fz);
    }
  }

  // --- 16 chậu hoa đá: 8 mặt phố, 8 phía sân ga ---
  [-1.6, 1.6, -7.8, 7.8, -13, 13, -18.2, 18.2].forEach((ds, i) => {
    const [x, z] = W(S_A + ds, LATH - HD / 2 - 0.55);
    pot(b, x, topA, z, i % 2 ? COL.yellow : COL.redF);
  });
  [-1.6, 1.6, -8, 8, -14.3, 14.3, -22.9, 22.9].forEach((ds, i) => {
    const [x, z] = W(S_A + ds, SIDE_A * (EDGE + PLAT_W + 0.4));
    pot(b, x, topA, z, i % 2 ? COL.pink : COL.redF, 0.95);
  });

  // --- 6 bạn nhỏ trước nhà ga ---
  const shirts = [COL.red, COL.blue, COL.yellow];
  [-12, -7, -3, 2.4, 6.5, 11].forEach((ds, i) => {
    const lat = SIDE_A * (21.4 + (i % 2) * 1.3), [x, z, h] = W(S_A + ds, lat);
    kid(pb, x, gy(x, z), z, h + (i % 2 ? 0.6 : -0.6) + Math.PI / 2 * SIDE_A + Math.PI, shirts[i % 3]);
  });

  // --- 10 bồn hoa mặt phố (bám dốc có đế đá), thùng hàng + phuy, biển chỉ dẫn, dây cờ ---
  [[-24, -25], [-17, -25], [-10, -25], [-4.4, -20.6], [4.4, -20.6], [10, -25], [17, -25], [24, -25], [-12, -31], [12, -31]].forEach(([ds, lat], i) => {
    const [x, z, h] = W(S_A + ds, lat), y = gy(x, z);
    const B = new Batch();
    B.box(-1.85, 1.85, -0.55, 0.05, -0.78, 0.78, COL.stoneD);
    flowerBed(B, 0, 0, 0, 3.6, 1.5, i % 2 ? [COL.yellow, COL.pink, COL.snow] : [COL.redF, COL.yellow, COL.orange]);
    b.list.push(...rotateTo(B.build(), x, y, z, h));
  });
  [[-22, 5.2], [-21.2, 5.3], [-21.6, 5.2, 1], [14, 5.2], [14.9, 5.4], [-9, -22.2], [-8.1, -22.3], [20, -22.2]].forEach(([ds, lat, up], i) => {
    const [x, z, h] = W(S_A + ds, SIDE_A * Math.abs(lat));
    crate(b, x, gy(x, z) + (up ? 0.8 : 0), z, h + i * 0.4, 0.9);
  });
  for (const [ds, lat] of [[-23.5, 5.4], [16, 5.3], [-6, -22.4]]) {
    const [x, z] = W(S_A + ds, SIDE_A * lat);
    barrel(b, x, gy(x, z), z);
  }
  [[-14, -23], [-2, -23.5], [8, -23.5], [18, -23], [0, -34]].forEach(([ds, lat], i) => {
    const [x, z, h] = W(S_A + ds, lat);
    signpost(b, x, gy(x, z), z, h + Math.PI / 2 * SIDE_A + Math.PI, [COL.red, COL.blue, COL.yellow, COL.red, COL.blue][i]);
  });
  {
    const ds = [-26, -15, -3, 3, 15, 26];
    for (let i = 0; i < 5; i++) {
      if (i === 2) continue;
      const [ax, az] = W(S_A + ds[i], SIDE_A * (EDGE + PLAT_W - 1.25)), [bx, bz] = W(S_A + ds[i + 1], SIDE_A * (EDGE + PLAT_W - 1.25));
      bunting(b, ax, topA + 2.9, az, bx, topA + 2.9, bz, 9, 0.5);
    }
  }

  // --- phần mở rộng (áo mặt tiền + gờ mái + mái vòm kính + lan can + thông xanh + đá tảng + bụi hoa) dùng chung b, glow ---
  const tufts = [];
  for (let i = 0; i < 56; i++) {
    const ds = -32 + rnd() * 64, lat = -(26 + rnd() * 28);
    if (Math.hypot(ds + 8, lat + 36) < 2.5) continue;
    const [x, z] = W(S_A + ds, lat);
    tufts.push([x, gy(x, z), z, 1.1 + rnd() * 0.7, rnd() * 6.28]);
  }
  for (let i = 0; i < 20; i++) { const [x, z] = W(S_A - 16.5 + i * 1.74 + (rnd() - 0.5) * 0.5, LATH - HD / 2 - 0.85 - rnd() * 0.3); tufts.push([x, topA, z, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; i < 12; i++) { const [x, z] = W(S_A - 16 + i * 2.9 + (rnd() - 0.5) * 0.6, LATH + HD / 2 + 0.5); tufts.push([x, topA, z, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; i < 8; i++) { const ds = -24 + i * 6.8 + (i >= 4 ? 2 : -2), [x, z] = W(S_A + ds, -20.9); tufts.push([x, gy(x, z), z, 0.8 + rnd() * 0.4, rnd() * 6.28]); }

  buildTrainAPlus(ctx, g, { b, glow, tufts });

  { const pm = addStatic(g, pb); if (pm) pm.name = 'person-detail'; }
  addStatic(g, b);
  addGlow(g, glow);

  // --- 22 cây tán ô-liu/cỏ nhiều khối (0 cây cam kẹo mút, giữ ~35 % sáng : 65 % thông xanh) ---
  const olives = [];
  const skipView = (ds, lat) => (Math.abs(ds) < 6 && lat > -38) || Math.hypot(ds + 8, lat + 36) < 4.5;
  for (let i = 0; i < 44 && olives.length < 22; i++) {
    const ds = -38 + rnd() * 76, lat = -(28 + rnd() * 34);
    if (skipView(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    olives.push([x, gy(x, z), z, 0.95 + rnd() * 0.55, rnd() * 6.28]);
  }
  addInstanced(g, oliveTreeGeo(), olives, 1.9);
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), tufts, 0.45, { shadow: false, name: 'detail-grass' });

  root.add(g); return g;
}
