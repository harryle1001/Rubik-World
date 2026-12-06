// academy/detail/castle.js — lớp chi tiết LÂU ĐÀI (acad-castle): 8 tinh thể nổi trên chóp tháp, 16 cờ phướn treo tường sân trong,
// 6 luống hoa bậc, 16 chậu hoa đá + 40 cụm rêu cỏ chân tường (instanced), 6 học sinh nhỏ. Concept: ket-qua/…-n/acad-castle/top-sau-a.png.
// Bỏ: đài phun pha lê (Sân Đại Sảnh đã có đài nhạc nước ở wonders.js u −13), cửa sổ phát sáng (mục "vật liệu" — chỉ ghi báo cáo).
// Cờ treo trên mặt tường dãy ngăn v = ±32 (13 m) phía trên mái hành lang vòm (7,6 m), chừa lối qua |u| < 6,2 và cổng.
import * as THREE from 'three';
import { BASE_Y as Y0, TOWERS, CASTLE_L as L } from '../plan.js';
import { Detail, P, MAGIC, crystalGeo, potGeo, tuftGeo, kidBuilder, rng } from './kit.js';

const FLAGS = [P('flowerRed'), P('rubikB'), P('rubikY'), P('rubikG'), '#b06bff'];
export function buildCastle(ctx, O) {
  const d = new Detail('acad-castle-detail', O[0], O[1]), r = rng(0x1c47);
  // ---------- 8 tinh thể nổi trên chóp tháp (xoay màu tím/xanh/đỏ, cao 1,6 m, bay cao hơn chóp 1,1 m) ----------
  const cols = [MAGIC.violet, MAGIC.blue, MAGIC.red];
  TOWERS.forEach(([u, v, rad, h, rh], i) => {
    const tip = Y0 - 3 + h + rh;
    d.lit(crystalGeo(3.4, 0.8), cols[i % 3], v, tip + 7.5, u, i * 0.7);   // nổi cao hơn cột cờ của chóp
  });
  // ---------- 16 cờ phướn treo tường sân trong ----------
  const ub = [22, 14, -16, -24, -36, -48, -60, -72];
  let k = 0;
  for (const face of [-32, 32]) for (const u of ub) {
    const side = face < 0 ? 1 : -1, c = FLAGS[k++ % FLAGS.length], y = Y0 + 9.4;   // mặt sân quay +v (face −32) hoặc −v (face 32)
    d.part(b => {
      b.box(-0.55, 0.55, 2.55, 2.65, -0.02, 0.1, P('iron'));                         // xà treo
      b.box(-0.4, 0.4, 0.5, 2.55, 0.02, 0.1, c);                                      // vải cờ 0,8 × 2,05
      b.add(new THREE.ConeGeometry(0.4, 0.6, 4).rotateX(Math.PI).rotateY(Math.PI / 4), c, 0, 0.2, 0.06, 0, 0, 0, 1, 1, 0.12);   // đuôi nhọn
      b.box(-0.08, 0.08, 1.25, 1.75, 0.1, 0.12, P('brass'));                          // huy hiệu
    }, face + side * 0.02, y, u, side * Math.PI / 2);
  }
  // ---------- 6 luống hoa bậc 2,6 × 0,5 × 1 m dọc chân dãy ngăn ----------
  [[24, -26.4], [-27, -26.4], [-63, -26.4], [24, 26.4], [-27, 26.4], [-63, 26.4]].forEach(([u, v], i) => {
    d.part(b => {
      b.box(-1.3, 1.3, 0, 0.34, -0.5, 0.5, P('stoneWarm')); b.box(-1.0, 1.0, 0.34, 0.5, -0.3, 0.3, P('stoneWarmL'));
      b.box(-1.2, 1.2, 0.34, 0.4, -0.42, 0.42, P('soil'));
      for (let j = 0; j < 7; j++) { const x = -1.05 + j * 0.35; b.add(new THREE.OctahedronGeometry(0.15, 0), [P('flowerRed'), P('flowerYellow'), P('flowerPink')][(i + j) % 3], x, 0.58 + (j % 2) * 0.05, (j % 2 ? 0.12 : -0.12)); b.add(new THREE.IcosahedronGeometry(0.17, 0), P('leaf'), x + 0.05, 0.43, j % 2 ? -0.22 : 0.22); }
    }, v, Y0, u, Math.PI / 2);
  });
  // ---------- 16 chậu hoa đá + 40 rêu cỏ: chân mặt trong dãy bao phía nam (u 30) và dãy ngăn ----------
  const pot = [], tuft = [], gr = [P('leaf'), P('grass'), P('leafD'), P('grassD')];
  for (const v of [-100, -86, -58, -46, -22, -12, 12, 22, 46, 58, 86, 100]) pot.push([v, Y0, 29.5, 0, 1, null]);
  for (const u of [26, -90]) for (const v of [-27.4, 27.4]) pot.push([v, Y0, u, 0, 1, null]);
  for (let i = 0; i < 20; i++) tuft.push([(i % 2 ? 1 : -1) * 27.6, Y0, 25 - i * 5.6 + (Math.abs(25 - i * 5.6) < 7 ? 9 : 0), r() * 6.28, 0.9 + r() * 0.5, gr[i % 4]]);   // chân dãy ngăn
  for (let i = 0; i < 20; i++) tuft.push([-96 + i * 10.1, Y0, 29.7, r() * 6.28, 0.9 + r() * 0.5, gr[(i + 1) % 4]]);                                              // chân dãy bao nam
  d.instanced(potGeo(), pot, { itemR: 0.5 }); d.instanced(tuftGeo(), tuft, { itemR: 0.45 });
  // ---------- 6 học sinh nhỏ trong Sân Đại Sảnh ----------
  [[-2, 6, 2.5, P('rubikR')], [-5, -9, 0.8, P('rubikB')], [8, -3, 4.1, P('rubikY')], [-20, 9, 5.2, P('rubikB')], [-24, -8, 1.9, P('rubikR')], [12, 11, 3.4, P('rubikY')]]
    .forEach(([u, v, a, c]) => kidBuilder(d, v, Y0, u, a, c));
  return d.finish();
}
