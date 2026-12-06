// detail/trainA.js — LỚP CHI TIẾT đợt 2: Ga tàu đảo chính (concept trainA/chi-tiet.json). Toạ độ thế giới theo tuyến (route.js: at(s), lat + trái chiều đi).
// Ga đã có sẵn: mái vòm kính, tháp đồng hồ, 4 ghế, 2 xe đẩy, đèn treo → KHÔNG vẽ lại. Thêm: 2 ghế còn thiếu (đủ 6) · 6 cột đèn sân ga (đèn sáng)
//       · 12 hộp hoa cửa sổ mặt phố · 16 chậu hoa đá (8 mặt phố, 8 sân ga) · 40 khóm cỏ/rêu chân tường · 6 bạn nhỏ trước nhà ga.
// Lần vẽ thêm: 3 (khối tĩnh, đèn sáng, cỏ). Không va chạm mới. Bỏ: tàu hơi nước (vật động), mái kính/tháp đồng hồ (đã có).
import { THREE, Batch, COL, rng, detailGroup, addStatic, addGlow, addInstanced, tuftGeo, bench, pot, kid } from './common.js';
import { at, S_A, YA, PLAT_H, PLAT_W } from '../train/route.js';

const EDGE = 1.85, SIDE_A = -1, TERRACE_A = 21, RAMP = 0.382, LATH = SIDE_A * 13.6, HD = 11;
const W = (s, lat) => { const p = at(s); return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)]; };

export function buildDetail(ctx, root) {
  const g = detailGroup('trainA'), b = new Batch(), glow = new Batch(), rnd = rng(5504), topA = YA + PLAT_H;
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
  // --- 6 bạn nhỏ trước nhà ga (dải phố lat 20–23), quay mặt vào cửa ---
  const shirts = [COL.red, COL.blue, COL.yellow];
  [-12, -7, -3, 2.4, 6.5, 11].forEach((ds, i) => { const lat = SIDE_A * (21.4 + (i % 2) * 1.3), [x, z, h] = W(S_A + ds, lat); kid(b, x, yAt(lat), z, h + (i % 2 ? 0.6 : -0.6) + Math.PI / 2 * SIDE_A + Math.PI, shirts[i % 3]); });
  addStatic(g, b); addGlow(g, glow);
  // --- 40 khóm cỏ/rêu: 20 chân tường mặt phố, 12 chân tường phía sân ga, 8 quanh chân tháp đồng hồ ---
  const t = [];
  for (let i = 0; i < 20; i++) { const [x, z] = W(S_A - 16.5 + i * 1.74 + (rnd() - 0.5) * 0.5, LATH - HD / 2 - 0.85 - rnd() * 0.3); t.push([x, topA, z, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; i < 12; i++) { const [x, z] = W(S_A - 16 + i * 2.9 + (rnd() - 0.5) * 0.6, LATH + HD / 2 + 0.5); t.push([x, topA, z, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, [x, z] = W(S_A + Math.cos(a) * 3.1, LATH + Math.sin(a) * 3.1); t.push([x, topA + 0.7, z, 0.8 + rnd() * 0.4, rnd() * 6.28]); }
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), t, 0.4, { shadow: false });
  root.add(g); return g;
}
