// academy/detail/village.js — lớp chi tiết LÀNG HỌC VIỆN (acad-village): hàng rào cọc trắng 30 đoạn dọc mặt trước 5 lô (chừa cổng 2,6 m mỗi lô),
// 4 quầy chợ mái sọc ở 4 lối giữa các lô, giếng đá + gầu gỗ giữa sân làng, 16 chậu hoa đá + 40 rêu cỏ men hàng rào (instanced), 6 học sinh nhỏ.
// Bỏ: 6 nhà gỗ ống khói trên lô trống + hộp hoa cửa sổ (lô đất dành cho người chơi "Dựng Lên!" — village.js; đặt nhà ở đó sẽ chiếm lô) → báo cáo.
// Chi tiết nằm ở dải đệm 5 m trước các lô (u 138 → 143), không chồng lên nền xây (BUILD_SITE).
import * as THREE from 'three';
import { VILLAGE as V, toWorld } from '../plan.js';
import { Detail, P, MAGIC, potGeo, tuftGeo, kidBuilder, rng } from './kit.js';

const STRIPE = [[P('flowerRed'), P('stoneCreamL')], [P('flowerYellow'), P('stoneCreamL')], [P('rubikB'), P('stoneCreamL')], [P('rubikG'), P('stoneCreamL')]];
export function buildVillage(ctx, O) {
  const d = new Detail('acad-village-detail', O[0], O[1]), r = rng(0x7111);
  const H = (u, v) => { const [x, z] = toWorld(u, v); return ctx.terrain.heightAt(x, z); };
  const UF = V.u0 - 1.0, UP = V.u0 - 4.0, lotV0 = k => V.v0 + k * (V.lw + V.gap), gapV = k => lotV0(k) + V.lw + V.gap / 2;
  // ---------- hàng rào cọc trắng: 5 lô × (3 đoạn + cổng 2,6 m + 3 đoạn) = 30 đoạn ----------
  for (let k = 0; k < V.n; k++) {
    const a = lotV0(k), mid = a + V.lw / 2, seg = (V.lw / 2 - 1.3) / 3;
    for (const dir of [-1, 1]) for (let s = 0; s < 3; s++) {
      const v0 = dir < 0 ? mid - 1.3 - (s + 1) * seg : mid + 1.3 + s * seg, y = H(UF, v0 + seg / 2);
      d.part(b => {
        for (const x of [0.05, seg - 0.05]) b.box(x - 0.06, x + 0.06, -0.1, 1.0, -0.06, 0.06, P('flowerWhite'));
        b.box(0, seg, 0.3, 0.38, -0.025, 0.025, P('stoneCreamL')); b.box(0, seg, 0.62, 0.7, -0.025, 0.025, P('stoneCreamL'));
        for (let x = 0.22; x < seg - 0.1; x += 0.3) { b.box(x - 0.04, x + 0.04, 0, 0.84, -0.03, 0.03, P('flowerWhite')); b.add(new THREE.ConeGeometry(0.058, 0.1, 4), P('flowerWhite'), x, 0.89, 0, Math.PI / 4); }
      }, v0, y, UF, 0, false);
    }
    // 2 trụ cổng cao + nắp
    for (const x of [mid - 1.3, mid + 1.3]) d.part(b => { b.box(-0.12, 0.12, -0.1, 1.35, -0.12, 0.12, P('stoneCream')); b.box(-0.16, 0.16, 1.35, 1.45, -0.16, 0.16, P('stoneCreamD')); }, x, H(UF, x), UF);
  }
  // fence parts above were placed with x = v0 (start), local +x runs along v → matches group x = v
  // ---------- 4 quầy chợ ở các lối giữa lô ----------
  for (let k = 0; k < 4; k++) {
    const v = gapV(k), u = V.u0 + 2.4, y = H(u, v), pal = STRIPE[k % 4];
    d.part(b => {
      b.box(-1.3, 1.3, 0, 0.9, -0.5, 0.5, P('wood')); b.box(-1.36, 1.36, 0.9, 0.97, -0.56, 0.56, P('woodD'));
      for (const x of [-1.25, 1.25]) for (const z of [-0.55, 0.55]) b.box(x - 0.045, x + 0.045, 0, 2.4, z - 0.045, z + 0.045, P('woodD'));
      const n = 8, sw = 2.8 / n;
      for (let i = 0; i < n; i++) { const x = -1.4 + sw * (i + 0.5); b.add(new THREE.BoxGeometry(sw, 0.05, 1.7).rotateX(0.2), pal[i % 2], x, 2.55, 0); b.box(x - sw / 2, x + sw / 2, 2.2, 2.42, 0.8, 0.84, pal[i % 2]); }
      [[P('flowerRed'), -0.9], [P('flowerYellow'), -0.3], [P('leaf'), 0.3], [P('flowerRed'), 0.9]].forEach(([c, x], i) => { b.add(new THREE.IcosahedronGeometry(0.2, 0), c, x, 1.15, 0.05 + (i % 2) * 0.12); });   // quả/hoa bày trên quầy
      b.box(-0.2, 0.2, 0.98, 1.05, -0.4, -0.1, P('stoneCreamL'));
    }, v, y, u, Math.PI + (k % 2 ? 0.07 : -0.05));   // mặt quầy quay ra lối (−u)
  }
  // ---------- giếng đá giữa sân làng ----------
  { const v = lotV0(2) + V.lw / 2, u = UP - 0.8, y = H(u, v);
    d.part(b => {
      b.cyl(0, 0, 0, 0.95, 0.9, P('stoneCream'), 10); b.cyl(0, 0.9, 0, 1.0, 0.12, P('stoneCreamD'), 10); b.cyl(0, 0.82, 0, 0.72, 0.1, P('rubikB'), 10);
      for (const x of [-0.8, 0.8]) b.box(x - 0.07, x + 0.07, 0.9, 2.6, -0.07, 0.07, P('woodD'));
      b.add(new THREE.BoxGeometry(2.2, 0.1, 0.12), P('woodD'), 0, 2.05, 0); b.add(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 6).rotateZ(Math.PI / 2), P('wood'), 0, 2.05, 0);
      b.add(new THREE.ConeGeometry(1.5, 0.8, 4).rotateY(Math.PI / 4), P('roof'), 0, 3.0, 0, 0, 0, 0, 1, 1, 0.62);   // mái giếng
      b.cyl(0.2, 1.35, 0, 0.17, 0.26, P('wood'), 7);                                                               // gầu
    }, v, y, u, 0);
  }
  // ---------- 16 chậu hoa đá + 40 rêu cỏ men hàng rào ----------
  const pot = [], tuft = [], gr = [P('leaf'), P('grass'), P('leafD'), P('grassD')];
  for (let k = 0; k < V.n; k++) { const mid = lotV0(k) + V.lw / 2; for (const s of [-1, 1]) pot.push([mid + s * 1.85, H(UF - 0.5, mid), UF - 0.55, 0, 1, null]); }
  for (let k = 0; k < 4; k++) pot.push([gapV(k) - 1.6, H(V.u0 + 2.4, gapV(k)), V.u0 + 0.7, 0, 1, null]);
  const wv = lotV0(2) + V.lw / 2; pot.push([wv - 1.6, H(UP - 0.8, wv), UP - 2.2, 0, 1, null], [wv + 1.6, H(UP - 0.8, wv), UP - 2.2, 0, 1, null]);
  for (let i = 0; i < 40; i++) { const v = V.v0 + 1 + i * (V.v1 - V.v0 - 2) / 39; tuft.push([v, H(UF - 0.3, v) - 0.02, UF - 0.3 - (i % 2) * 0.9, r() * 6.28, 0.9 + r() * 0.5, gr[i % 4]]); }
  d.instanced(potGeo(), pot.slice(0, 16), { itemR: 0.5 }); d.instanced(tuftGeo(), tuft, { itemR: 0.45 });
  // ---------- 6 học sinh nhỏ ----------
  [[lotV0(0) + 9, UP - 0.3, 1.2], [gapV(1) + 1.5, UP - 1.5, 4.4], [lotV0(2) + V.lw / 2 + 3, UP - 1.2, 2.6], [gapV(2) - 1.5, UP - 2.5, 0.3], [lotV0(3) + 5, UP - 0.6, 5.0], [gapV(3), UP - 2.2, 3.4]]
    .forEach(([v, u, a], i) => kidBuilder(d, v, H(u, v), u, a, [P('rubikR'), P('rubikB'), P('rubikY')][i % 3]));
  return d.finish();
}
