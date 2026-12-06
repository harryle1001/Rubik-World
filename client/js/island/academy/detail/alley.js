// academy/detail/alley.js — lớp chi tiết PHỐ PHÉP THUẬT (alley): 10 mái hiên vải sọc, 10 biển hiệu treo, 30 chai thuốc phép trên 10 bàn trưng bày,
// 3 giá chổi bay, 5 dây đèn giăng ngang phố, 10 chùm khói trên ống khói, 16 chậu hoa đá + 40 rêu cỏ chân tường (instanced), 6 học sinh nhỏ.
// Đặt theo bố cục THẬT của phố (ctx.alleyLayout do alley.js ghi sau layout()): mỗi cửa hàng/nhà có u, v mặt tiền, side (−1 tây/lâu đài, +1 đông/tường thành).
// Khung cục bộ mỗi vật: gốc ở mặt tiền, +z = hướng ra lối (−side theo trục v), x chạy theo trục u. Concept: ket-qua/…-n/alley/top-sau-a.png.
import * as THREE from 'three';
import { vc, hw, SHOPS } from '../alley.js';
import { toWorld } from '../plan.js';
import { Detail, P, MAGIC, potGeo, tuftGeo, kidBuilder, stringLights, rng } from './kit.js';

const S = 3.4;
const STRIPE = [[P('flowerRed'), P('stoneCreamL')], [P('flowerYellow'), P('stoneCreamL')], [P('rubikB'), P('stoneCreamL')], [P('rubikG'), P('stoneCreamL')]];
export function buildAlley(ctx, O) {
  const d = new Detail('alley-detail', O[0], O[1]), r = rng(0xa11e);
  const H = (u, v) => { const [x, z] = toWorld(u, v); return ctx.terrain.heightAt(x, z); };
  const houses = (ctx.alleyLayout || []).filter(h => !h.bank);
  const shops = houses.filter(h => h.shop).sort((a, b) => b.u - a.u);
  const ryOf = h => -h.side * Math.PI / 2;                                  // +z cục bộ → ra lối
  // ---------- mái hiên vải sọc (10) + bàn trưng bày chai thuốc (10 bàn × 3 chai = 30) + biển hiệu treo (10) ----------
  const bot = [MAGIC.violet, MAGIC.green, MAGIC.blue, MAGIC.pink];
  shops.slice(0, 10).forEach((h, i) => {
    const y0 = H(h.u, vc(h.u)), W = Math.min(h.w * 2.6, h.w * S - 0.5), n = Math.round(W / 0.65), sw = W / n, pal = STRIPE[i % 4], ang = 0.39;
    d.part(b => {
      for (let k = 0; k < n; k++) {
        const x = -W / 2 + sw * (k + 0.5);
        b.add(new THREE.BoxGeometry(sw, 0.05, 1.3).rotateX(ang), pal[k % 2], x, 2.78, 0.62);
        b.box(x - sw / 2, x + sw / 2, 2.16, 2.4, 1.26, 1.3, pal[k % 2]);                       // diềm rủ
      }
      for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) b.add(new THREE.BoxGeometry(0.05, 0.05, 1.3).rotateX(ang), P('iron'), x, 2.74, 0.62);   // khung tay đòn
    }, h.v, y0, h.u, ryOf(h));
    // bàn trưng bày + 3 chai, cạnh cửa (lệch theo trục u)
    const ox = (i % 2 ? -1 : 1) * (W / 2 - 0.55);
    d.part(b => {
      b.box(-0.45, 0.45, 0.72, 0.78, 0.3, 0.8, P('wood'));
      for (const [x, z] of [[-0.4, 0.34], [0.4, 0.34], [-0.4, 0.76], [0.4, 0.76]]) b.box(x - 0.03, x + 0.03, 0, 0.72, z - 0.03, z + 0.03, P('woodD'));
      for (let k = 0; k < 3; k++) {
        const x = -0.28 + k * 0.28, c = bot[(i + k) % 4], hh = 0.22 + (k % 2) * 0.07;
        b.cyl(x, 0.78, 0.55, 0.07, hh, c, 6); b.cyl(x, 0.78 + hh, 0.55, 0.03, 0.1, c, 5); b.cyl(x, 0.78 + hh + 0.1, 0.55, 0.035, 0.04, P('woodD'), 5);
      }
    }, h.v, y0, h.u + h.side * ox, ryOf(h));
    // biển hiệu treo ở mép nhà, vuông góc mặt tiền
    d.part(b => {
      const x = (i % 2 ? 1 : -1) * (h.w * S / 2 - 0.35);
      b.box(x - 0.04, x + 0.04, 3.85, 3.93, 0.0, 1.0, P('iron')); b.box(x - 0.04, x + 0.04, 3.45, 3.52, 0.0, 0.06, P('iron'));
      b.box(x - 0.045, x + 0.045, 3.1, 3.78, 0.2, 0.9, P('wood')); b.box(x - 0.05, x + 0.05, 3.15, 3.73, 0.24, 0.86, P('woodD'));
      b.cyl(x, 3.35, 0.55, 0.16, 0.012 + 0.1, P('brass'), 8); b.cyl(x, 3.35, 0.55, 0.01, 0.1, P('brass'), 4);
      b.box(x - 0.012, x + 0.012, 3.78, 3.86, 0.28, 0.3, P('iron')); b.box(x - 0.012, x + 0.012, 3.78, 3.86, 0.8, 0.82, P('iron'));
    }, h.v, y0, h.u, ryOf(h));
  });
  // ---------- 3 giá chổi bay cạnh cửa hàng chổi / cú / đũa ----------
  ['broom', 'pet', 'wand'].forEach(id => {
    const h = houses.find(q => q.shop && q.shop.id === id) || shops[0]; if (!h) return;
    const y0 = H(h.u, vc(h.u));
    d.part(b => {
      const x0 = -(h.w * S / 2 - 0.7);
      for (const dx of [-0.55, 0.55]) b.box(x0 + dx - 0.04, x0 + dx + 0.04, 0, 1.6, 0.26, 0.34, P('woodD'));
      b.box(x0 - 0.6, x0 + 0.6, 1.2, 1.26, 0.24, 0.36, P('wood')); b.box(x0 - 0.6, x0 + 0.6, 0.5, 0.56, 0.24, 0.36, P('wood'));
      for (let k = 0; k < 5; k++) {
        const x = x0 - 0.44 + k * 0.22;
        b.add(new THREE.CylinderGeometry(0.022, 0.022, 1.45, 5), P('wood'), x, 0.9, 0.34, 0, 0.12 * 1, 0);
        b.add(new THREE.ConeGeometry(0.07, 0.3, 6).rotateX(Math.PI), P('brass'), x, 0.32, 0.4, 0, 0.12, 0);
      }
    }, h.v, y0, h.u, ryOf(h));
  });
  // ---------- 5 dây đèn giăng ngang phố ----------
  const bulb = [MAGIC.gold, MAGIC.orange, MAGIC.red, MAGIC.green];
  [22, 6, -22, -44, -64].forEach((u, i) => {
    const y = H(u, vc(u)) + 6.1 + (i % 2) * 0.5, a = [vc(u) - hw(u) + 0.45, y, u], b = [vc(u) + hw(u) - 0.45, y, u + (i % 2 ? 0.6 : -0.6)];
    stringLights(d, a, b, 0.7 + hw(u) * 0.06, bulb, Math.max(5, Math.round((b[0] - a[0]) * 1.4)));
  });
  // ---------- khói trên 10 ống khói (3 cục tròn nhỏ dần) ----------
  houses.filter(h => h.smoke).slice(0, 10).forEach((h, i) => {
    const x = h.smoke.x - O[0], z = h.smoke.z - O[1], y = h.smoke.y;
    [[0, 0.15, 0, 0.34], [0.12, 0.8, 0.06, 0.44], [0.3, 1.5, -0.05, 0.52]].forEach(([dx, dy, dz, rr]) => d.solid(new THREE.IcosahedronGeometry(rr, 0), P('flowerWhite'), x + dx, y + dy, z + dz, i));
  });
  // ---------- 16 chậu hoa + 40 rêu cỏ chân tường ----------
  const pot = [], tuft = [], gr = [P('leaf'), P('grass'), P('leafD'), P('grassD')];
  shops.slice(0, 8).forEach(h => { for (const s of [-1, 1]) { const u = h.u + s * (h.w * S / 2 - 0.3), v = h.v - h.side * 0.45; pot.push([v, H(u, v), u, 0, 1, null]); } });
  for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1, u = 24 - (i >> 1) * 5.4 - r() * 1.5, v = vc(u) + side * (hw(u) - 0.18); if (Math.abs(u + 14) < 4) continue; tuft.push([v, H(u, v), u, r() * 6.28, 0.9 + r() * 0.5, gr[i % 4]]); }
  d.instanced(potGeo(), pot, { itemR: 0.5 }); d.instanced(tuftGeo(), tuft, { itemR: 0.45 });
  // ---------- 6 học sinh nhỏ trên lối ----------
  [[18, 0.5, 4.7, P('rubikR')], [1, -0.7, 1.6, P('rubikB')], [-20, 1.1, 3.0, P('rubikY')], [-38, -0.9, 0.2, P('rubikB')], [-56, 0.6, 5.2, P('rubikR')], [-74, -0.3, 2.2, P('rubikY')]]
    .forEach(([u, dv, a, c]) => { const v = vc(u) + dv; kidBuilder(d, v, H(u, v), u, a, c); });
  return d.finish();
}
