// detail/trainA.js — LỚP CHI TIẾT đợt 2: Ga tàu đảo chính (concept trainA/chi-tiet.json). Toạ độ thế giới theo tuyến (route.js: at(s), lat + trái chiều đi).
// Ga đã có sẵn: mái vòm kính, tháp đồng hồ, 4 ghế, 2 xe đẩy, đèn treo → KHÔNG vẽ lại. Thêm: 2 ghế còn thiếu (đủ 6) · 6 cột đèn sân ga (đèn sáng)
//       · 12 hộp hoa cửa sổ mặt phố · 16 chậu hoa đá (8 mặt phố, 8 sân ga) · 40 khóm cỏ/rêu chân tường · 6 bạn nhỏ trước nhà ga.
// Lần vẽ thêm: 3 (vòng 1) + 5 (vòng 2: bụi, cây xanh, cây cam, hoa dại, cỏ cao). Không va chạm mới. Bỏ: tàu hơi nước (vật động), mái kính/tháp đồng hồ (đã có).
import { THREE, Batch, COL, rng, detailGroup, addStatic, addGlow, addInstanced, tuftGeo, bench, pot, kid, bushGeo, roundTreeGeo, orangeTreeGeo, speckGeo, crate, barrel, signpost, bunting, flowerBed } from './common.js';
import { rotateTo } from './common.js';
import { buildTrainAPlus } from './trainA-plus.js';
import { at, S_A, YA, PLAT_H, PLAT_W } from '../train/route.js';

const EDGE = 1.85, SIDE_A = -1, TERRACE_A = 21, RAMP = 0.382, LATH = SIDE_A * 13.6, HD = 11;
const W = (s, lat) => { const p = at(s); return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)]; };

export function buildDetail(ctx, root) {
  const g = detailGroup('trainA'), b = new Batch(), pb = new Batch(), glow = new Batch(), rnd = rng(5504), topA = YA + PLAT_H;
  const yAt = lat => topA - Math.max(0, Math.abs(lat) - TERRACE_A) * RAMP;
  // --- 2 ghế chờ cuối sân ga (đủ 6) ---
  for (const ds of [-26, 26]) { const [x, z, h] = W(S_A + ds, SIDE_A * (EDGE + 3.9)); bench(b, x, topA, z, h + Math.PI / 2 * SIDE_A, COL.wood, COL.iron); }
  // --- 6 cột đèn sân ga: cột sắt 3,2 m, cần ra phía ray, chụp đèn + bóng sáng ---
  for (const ds of [-26, -15, -3, 3, 15, 26]) { const [x, z, h] = W(S_A + ds, SIDE_A * (EDGE + PLAT_W - 0.5)), [lx, lz] = W(S_A + ds, SIDE_A * (EDGE + PLAT_W - 1.25));
    b.cyl(x, topA, z, 0.1, 3.2, COL.iron, 6, 0.07); b.cyl(x, topA, z, 0.18, 0.25, COL.ironL, 6); b.add(new THREE.BoxGeometry(0.06, 0.06, 0.8), COL.iron, (x + lx) / 2, topA + 3.15, (z + lz) / 2, h + Math.PI / 2);
    b.cone(lx, topA + 2.85, lz, 0.3, 0.2, COL.iron, 6); glow.add(new THREE.SphereGeometry(0.2, 8, 6), COL.yellow, lx, topA + 2.7, lz); }
  // --- 12 hộp hoa dưới cửa sổ tầng trệt, mặt phố (nhà ga, cửa sổ cách 2,6 m, bỏ cửa đi giữa) ---
  const faceLat = LATH - (HD / 2 + 0.03);
  for (const k of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, -6].slice(0, 12)) { const s = S_A + k * 2.6, [x, z, h] = W(s, faceLat - 0.18), y0 = topA + 1.55;
    b.add(new THREE.BoxGeometry(0.34, 0.24, 1.15), COL.woodD, x, y0, z, h, 0, 0);
    for (let i = 0; i < 3; i++) { const [fx, fz] = W(s + (i - 1) * 0.36, faceLat - 0.2); b.add(new THREE.SphereGeometry(0.14, 5, 4), i % 2 ? COL.yellow : COL.redF, fx, y0 + 0.24, fz); b.add(new THREE.SphereGeometry(0.12, 5, 4), COL.green, fx, y0 + 0.14, fz); } }
  // --- 16 chậu hoa đá: 8 mặt phố (hai bên cửa đi + dọc tường), 8 phía sân ga ---
  [-1.6, 1.6, -7.8, 7.8, -13, 13, -18.2, 18.2].forEach((ds, i) => { const [x, z] = W(S_A + ds, LATH - HD / 2 - 0.55); pot(b, x, topA, z, i % 2 ? COL.yellow : COL.redF); });
  [-1.6, 1.6, -8, 8, -14.3, 14.3, -22.9, 22.9].forEach((ds, i) => { const [x, z] = W(S_A + ds, SIDE_A * (EDGE + PLAT_W + 0.4)); pot(b, x, topA, z, i % 2 ? COL.pink : COL.redF, 0.95); });
  // --- 6 bạn nhỏ trước nhà ga (dải phố lat 20–23), đứng đúng trên mặt đất gy ---
  const gy = (x, z) => Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 999) : -99);
  const shirts = [COL.red, COL.blue, COL.yellow];
  [-12, -7, -3, 2.4, 6.5, 11].forEach((ds, i) => { const lat = SIDE_A * (21.4 + (i % 2) * 1.3), [x, z, h] = W(S_A + ds, lat); kid(pb, x, gy(x, z), z, h + (i % 2 ? 0.6 : -0.6) + Math.PI / 2 * SIDE_A + Math.PI, shirts[i % 3]); });
  // ===== VÒNG 2: bồn hoa lớn, thùng hàng, dây cờ, biển chỉ dẫn, cây bụi thảm cỏ phía phố =====
  // 10 bồn hoa trên dải nền ga phía phố (đặt 2 bồn giữa lên thềm phẳng lat -20,6; các bồn sườn dốc có đế đá sâu 0,5 m)
  [[-24, -25], [-17, -25], [-10, -25], [-4.4, -20.6], [4.4, -20.6], [10, -25], [17, -25], [24, -25], [-12, -31], [12, -31]].forEach(([ds, lat], i) => { const [x, z, h] = W(S_A + ds, lat), y = gy(x, z); const B = new Batch(); B.box(-1.85, 1.85, -0.55, 0.05, -0.78, 0.78, COL.stoneD); flowerBed(B, 0, 0, 0, 3.6, 1.5, i % 2 ? [COL.yellow, COL.pink, COL.snow] : [COL.redF, COL.yellow, COL.orange]); b.list.push(...rotateTo(B.build(), x, y, z, h)); });
  // thùng hàng + phuy: 4 đống trên sân ga, 3 đống phía phố
  [[-22, 5.2], [-21.2, 5.3], [-21.6, 5.2, 1], [14, 5.2], [14.9, 5.4], [-9, -22.2], [-8.1, -22.3], [20, -22.2]].forEach(([ds, lat, up], i) => { const [x, z, h] = W(S_A + ds, SIDE_A * Math.abs(lat)); crate(b, x, gy(x, z) + (up ? 0.8 : 0), z, h + i * 0.4, 0.9); });
  for (const [ds, lat] of [[-23.5, 5.4], [16, 5.3], [-6, -22.4]]) { const [x, z] = W(S_A + ds, SIDE_A * lat); barrel(b, x, gy(x, z), z); }
  // 5 biển chỉ dẫn / tên điểm đến trên lối phố
  [[-14, -23], [-2, -23.5], [8, -23.5], [18, -23], [0, -34]].forEach(([ds, lat], i) => { const [x, z, h] = W(S_A + ds, lat); signpost(b, x, gy(x, z), z, h + Math.PI / 2 * SIDE_A + Math.PI, [COL.red, COL.blue, COL.yellow, COL.red, COL.blue][i]); });
  // dây cờ giữa các cột đèn sân ga (5 nhịp)
  { const ds = [-26, -15, -3, 3, 15, 26]; for (let i = 0; i < 5; i++) { if (i === 2) continue; const [ax, az] = W(S_A + ds[i], SIDE_A * (EDGE + PLAT_W - 1.25)), [bx, bz] = W(S_A + ds[i + 1], SIDE_A * (EDGE + PLAT_W - 1.25)); bunting(b, ax, topA + 2.9, az, bx, topA + 2.9, bz, 9, 0.5); } }
  { const pm = addStatic(g, pb); if (pm) pm.name = 'person-detail'; }   // người đứng yên: không chặn đường (như NPC)
  addStatic(g, b); addGlow(g, glow);
  // 36 bụi + 22 cây lá xanh/cam + 70 hoa dại + 60 cỏ cao trên thảm phía phố (chừa lối cửa chính & tầm nhìn camera)
  const bu = [], tr = [], tc = [], sp = [], tf = [];
  const skipView = (ds, lat) => (Math.abs(ds) < 6 && lat > -38) || Math.hypot(ds + 8, lat + 36) < 4.5;
  for (let i = 0; i < 48 && bu.length < 36; i++) { const ds = -34 + rnd() * 68, lat = -(28 + rnd() * 30); if (skipView(ds, lat)) continue; const [x, z] = W(S_A + ds, lat); bu.push([x, gy(x, z), z, 0.8 + rnd() * 0.8, rnd() * 6.28]); }
  for (let i = 0; i < 36 && (tr.length + tc.length) < 22; i++) { const ds = -36 + rnd() * 72, lat = -(30 + rnd() * 34); if (skipView(ds, lat)) continue; const [x, z] = W(S_A + ds, lat); (i % 4 === 3 ? tc : tr).push([x, gy(x, z), z, 1 + rnd() * 0.6, rnd() * 6.28]); }
  for (let i = 0; i < 70; i++) { const ds = -30 + rnd() * 60, lat = -(26 + rnd() * 26); if (Math.hypot(ds + 8, lat + 36) < 2.5) continue; const [x, z] = W(S_A + ds, lat); sp.push([x, gy(x, z), z, 1 + rnd(), rnd() * 6.28]); }
  for (let i = 0; i < 60; i++) { const ds = -32 + rnd() * 64, lat = -(26 + rnd() * 28); if (Math.hypot(ds + 8, lat + 36) < 2.5) continue; const [x, z] = W(S_A + ds, lat); tf.push([x, gy(x, z), z, 1.2 + rnd() * 0.8, rnd() * 6.28]); }
  addInstanced(g, bushGeo(), bu, 1.3); addInstanced(g, roundTreeGeo(), tr, 1.6); addInstanced(g, orangeTreeGeo(), tc, 1.6); addInstanced(g, speckGeo(), sp, 0.4, { shadow: false, name: 'detail-grass' }); addInstanced(g, tuftGeo(COL.grass, COL.greenD), tf, 0.6, { shadow: false, name: 'detail-grass' });
  // --- 40 khóm cỏ/rêu: 20 chân tường mặt phố, 12 chân tường phía sân ga, 8 dọc mép thềm phố ---
  const t = [];
  for (let i = 0; i < 20; i++) { const [x, z] = W(S_A - 16.5 + i * 1.74 + (rnd() - 0.5) * 0.5, LATH - HD / 2 - 0.85 - rnd() * 0.3); t.push([x, topA, z, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; i < 12; i++) { const [x, z] = W(S_A - 16 + i * 2.9 + (rnd() - 0.5) * 0.6, LATH + HD / 2 + 0.5); t.push([x, topA, z, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; i < 8; i++) { const ds = -24 + i * 6.8 + (i >= 4 ? 2 : -2), [x, z] = W(S_A + ds, -20.9); t.push([x, gy(x, z), z, 0.8 + rnd() * 0.4, rnd() * 6.28]); }
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), t, 0.4, { shadow: false, name: 'detail-grass' });
  buildTrainAPlus(ctx, g);
  root.add(g); return g;
}
