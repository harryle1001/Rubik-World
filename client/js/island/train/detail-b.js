// train/detail-b.js — lớp chi tiết GA HỌC VIỆN (trainB, ga đến trên cao nguyên 55 m): mái che sân ga sọc đỏ–trắng 16 × 3,6 × 4,2 m, đồng hồ ga treo mái,
// 6 băng ghế gỗ, 3 xe đẩy hành lý, 16 chậu hoa đá dọc mép sân ga + 40 cụm rêu cỏ chân sân ga, 6 học sinh nhỏ. Concept: ket-qua/…-n/trainB/top-sau-a.png.
// Bỏ: tàu hơi nước Rubik (vật "động" — đoàn tàu consist.js đã có). Khung cục bộ mỗi vật: x = phía phải chiều đi (tới ray), z = dọc tuyến.
import * as THREE from 'three';
import { at, S_B, YB, PLAT_H, PLAT_W } from './route.js';
import { EDGE, SIDE_B } from './stations.js';
import { Detail, P, MAGIC, potGeo, tuftGeo, kidBuilder, rng } from '../academy/detail/kit.js';

export function buildDetailB(ctx) {
  const p0 = at(S_B), d = new Detail('trainB-detail', p0.x, p0.z), r = rng(0x7a1b);
  const top = YB + PLAT_H;
  // đặt theo tuyến: s, lat (+ trái chiều đi) → [x, z, yaw] cục bộ (quay +z cục bộ = hướng tuyến)
  const F = (s, lat) => { const p = at(s); return [p.x - p.tz * lat - p0.x, p.z + p.tx * lat - p0.z, Math.atan2(p.tx, p.tz)]; };
  const LAT = k => SIDE_B * (EDGE + k);        // k = 0 ở mép sân ga, tới PLAT_W ở mép sau
  // ---------- mái che sân ga sọc đỏ–trắng (16 m, lat 0,6 → 4,8 từ mép), cột trước/sau + diềm rủ ----------
  const sc = S_B - 17, CL = 16, y0 = 3.45;
  for (let i = 0; i < 20; i++) {
    const [x, z, ry] = F(sc - CL / 2 + (i + 0.5) * CL / 20, LAT(2.7));
    d.part(b => b.add(new THREE.BoxGeometry(0.8, 0.12, 4.4).rotateZ(-0.0).rotateY(Math.PI / 2), i % 2 ? P('flowerWhite') : P('rubikR'), 0, 0, 0), x, top + y0 + 0.2, z, ry);
  }
  // (mái: mỗi dải 0,8 × 4,4 nằm ngang theo lat; dốc nhẹ về phía sau không cần — mái phẳng + gờ)
  for (const s of [-8, -4, 0, 4, 8]) for (const k of [0.45, PLAT_W - 0.55]) {
    const [x, z, ry] = F(sc + s, LAT(k)); d.part(b => { b.box(-0.09, 0.09, 0, y0 + 0.2, -0.09, 0.09, P('iron')); b.box(-0.14, 0.14, 0, 0.18, -0.14, 0.14, P('ironL')); }, x, top, z, ry);
  }
  { const [x, z, ry] = F(sc, LAT(2.7)); d.part(b => { b.box(-2.3, 2.3, y0 + 0.1, y0 + 0.2, -8.1, 8.1, P('iron')); b.box(-2.3, -2.1, y0 + 0.2, y0 + 0.5, -8.1, 8.1, P('rubikR')); b.box(2.1, 2.3, y0 + 0.2, y0 + 0.5, -8.1, 8.1, P('rubikR')); }, x, top, z, ry); }   // khung + gờ mái
  for (let i = 0; i < 20; i++) { const [x, z, ry] = F(sc - CL / 2 + (i + 0.5) * CL / 20, LAT(0.55)); d.part(b => b.box(-0.02, 0.02, y0 - 0.3, y0 + 0.14, -0.4, 0.4, i % 2 ? P('flowerWhite') : P('rubikR')), x, top, z, ry); }   // diềm rủ (cạnh ray)
  // ---------- đồng hồ ga treo dưới mái, mặt 1 m, 2 mặt ----------
  { const [x, z, ry] = F(sc + CL / 2 - 0.6, LAT(0.9)); const cy = top + y0 - 0.85;
    d.part(b => {
      b.box(-0.02, 0.02, 0.45, 1.45, -0.02, 0.02, P('iron'));
      for (const sd of [-1, 1]) {
        b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 20).rotateX(Math.PI / 2), P('brass'), 0, 0, sd * 0.07);
        b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 20).rotateX(Math.PI / 2), P('stoneCreamL'), 0, 0, sd * 0.13);
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.box(Math.sin(a) * 0.4 - 0.015, Math.sin(a) * 0.4 + 0.015, Math.cos(a) * 0.4 - 0.04, Math.cos(a) * 0.4 + 0.04, sd * 0.15, sd * 0.15 + 0.01 * sd, P('ink')); }
        b.add(new THREE.BoxGeometry(0.035, 0.28, 0.01), P('ink'), -0.07, 0.1, sd * 0.16, 0, 0, 0.5); b.add(new THREE.BoxGeometry(0.025, 0.38, 0.01), P('ink'), 0.1, 0.1, sd * 0.16, 0, 0, -1.0);
      }
    }, x, cy - 0.45, z, ry + Math.PI / 2);
  }
  // ---------- 6 băng ghế gỗ + 3 xe đẩy hành lý ----------
  const bench = (s, lat) => { const [x, z, ry] = F(s, lat); d.part(b => { b.box(-0.25, 0.25, 0.42, 0.48, -0.8, 0.8, P('wood')); b.box(-0.3, -0.24, 0.55, 0.92, -0.8, 0.8, P('wood')); for (const zz of [-0.65, 0.65]) b.box(-0.22, 0.22, 0, 0.42, zz - 0.04, zz + 0.04, P('iron')); }, x, top, z, ry); };
  [-21, -17, -13].forEach(k => bench(S_B + k, LAT(PLAT_W - 0.9))); [12, 16, 20].forEach(k => bench(S_B + k, LAT(PLAT_W - 0.9)));
  [[S_B + 9, LAT(2.6), 0.2], [S_B - 25, LAT(2.9), -0.3], [S_B + 23, LAT(2.4), 0.1]].forEach(([s, lat, a], i) => {
    const [x, z, ry] = F(s, lat);
    d.part(b => {
      b.box(-0.55, 0.55, 0.3, 0.38, -0.9, 0.9, P('woodD')); for (const xx of [-0.45, 0.45]) for (const zz of [-0.7, 0.7]) b.cyl(xx, 0, zz, 0.15, 0.3, P('iron'), 6);
      b.box(-0.5, 0.5, 0.38, 1.1, 0.88, 0.92, P('iron'));
      [[P('rubikG'), 0.9, 0.42], [P('rubikR'), 0.8, 0.36], [P('brass'), 0.6, 0.3], [P('woodD'), 0.7, 0.28]].reduce((y, [c, w, h], k) => { const zz = -0.45 + (k % 2) * 0.5; b.box(-w / 2, w / 2, y, y + h, zz - 0.38, zz + 0.38, c); return k % 2 ? y + h : y; }, 0.38);
    }, x, top, z, ry + a);
  });
  // ---------- 16 chậu hoa đá dọc mép sau sân ga + 40 rêu cỏ men chân sân ga + 6 học sinh ----------
  const pot = [], tuft = [], gr = [P('leaf'), P('grass'), P('leafD'), P('grassD')];
  for (let i = 0; i < 16; i++) { const [x, z] = F(S_B - 24.5 + i * 3.25 + 0.4, LAT(PLAT_W - 0.25)); pot.push([x, top, z, 0, 1, null]); }
  for (let i = 0; i < 40; i++) { const [x, z] = F(S_B - 26.5 + i * 1.35, LAT(PLAT_W + 0.35 + (i % 2) * 0.5)); tuft.push([x, top - 0.8, z, r() * 6.28, 0.9 + r() * 0.5, gr[i % 4]]); }
  d.instanced(potGeo(), pot, { itemR: 0.5 }); d.instanced(tuftGeo(), tuft, { itemR: 0.45 });
  [[S_B - 14, LAT(1.2)], [S_B - 6, LAT(1.7)], [S_B + 3, LAT(1.3)], [S_B + 11, LAT(1.9)], [S_B + 18, LAT(1.4)], [S_B - 21, LAT(4.1)]]
    .forEach(([s, lat], i) => { const [x, z] = F(s, lat); kidBuilder(d, x, top, z, r() * 6.28, [P('rubikR'), P('rubikB'), P('rubikY')][i % 3]); });
  return d.finish();
}
