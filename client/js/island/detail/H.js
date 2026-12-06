// detail/H.js — Resort Biển Xanh: lớp chi tiết đợt 2 (concept H/chi-tiet.json). Mốc theo zone-extra.js: bãi cát x < x0+32, hồ bơi (cx−…), khách sạn bậc thang phía đông.
// Thêm: 16 ô dù biển · 24 ghế nằm · 14 dừa · 16 chậu hoa đá · cỏ chân tường (Instanced) · 6 học sinh/khách nhỏ.
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, tuftGeo, palmTree, umbrella, lounger, pot, kid, cabana, bigBed, lampPost, tileRing } from './kit-n2.js';
import { addHPlus } from './H-plus.js';

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'H').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sandX = x0 + 32, hx = x1 - 9, px = hx - 34, pz = cz;
  // hồ bơi (elip ~ 21 × 9, dài theo z) + sàn cát quanh hồ + sảnh đón khách; bến thuyền hiện có ở z = cz + 6
  const avoid = (x, z, r) => Math.hypot((x - px) / (10.5 + r), (z - pz) / (23.5 + r)) < 1 || (x > px - 15 - r && x < px - 7.6 + r && Math.abs(z - pz) < 19.5 + r) || Math.abs(z - (cz + 6)) < 2.4 + r && x < sandX - 1 && x > x0 - 60;
  const d = createDetail(ctx, 'H', 20261208, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, rnd, H } = d, Y = (x, z) => Math.max(H(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 99) : (ex.Y ?? H(x, z)));
  const sandZ = () => [d.r2(x0 + 4, sandX - 1.5), d.r2(z0 + 3, z1 - 3)];
  const UM = [C.red, C.yellow, C.blue, C.orange];

  // 1) ô dù biển ×16 trên bãi cát (màu Rubik) + 2) ghế nằm ×24: 2 ghế dưới mỗi ô (16) + 8 quanh hồ bơi
  { let n = 0, lg = 0;
    for (let k = 0; k < 16; k++) {
      const p = d.spot(2.2, () => [d.r2(x0 + 5, sandX - 3), d.r2(z0 + 4, z1 - 4)], 50); if (!p) continue;
      umbrella(b, p[0], Y(...p) - 0.02, p[1], UM[n % 4], rnd() * 0.12); n++;
      const ry = rnd() * 6.28 / 6 + Math.PI / 2;
      for (const s of [-1, 1]) if (lg < 16) { const lx = p[0] + s * 0.8 * Math.cos(ry + Math.PI / 2) + 0.4, lz = p[1] + s * 0.8; lounger(b, lx, Y(lx, lz) - 0.02, lz, ry, [C.blue, C.white, C.blue][lg % 3]); lg++; }
    }
    for (let k = 0; lg < 24 && k < 30; k++) { const x = px - 12.2 - d.r2(-0.5, 0.5), z = pz - 17 + (lg - 16) * 4.4; if (d.free(x, z, 0.9, false) || !(ex.isBuilt?.(x, z, 0.9))) { d.claim(x, z, 0.9); lounger(b, x, Y(x, z) + 0.02, z, Math.PI / 2, [C.blue, C.white][lg % 2]); lg++; } else break; }
  }
  // 3) dừa ×14: ven biển (mép cát) + quanh hồ bơi
  for (let k = 0; k < 14; k++) {
    const p = d.spot(1.6, k < 8 ? () => [d.r2(sandX - 6, sandX - 0.5), d.r2(z0 + 3, z1 - 3)] : () => { const a = rnd() * Math.PI * 2; return [px + Math.cos(a) * 12.5, pz + Math.sin(a) * 26]; }, 50);
    if (p) palmTree(b, p[0], Y(...p) - 0.1, p[1], d.r2(0.8, 1.05), rnd() * 6.28);
  }
  // 4–5) cầu gỗ ra biển + phao: BỎ — khu đã có sẵn cầu gỗ dài, bến thuyền và phao trên biển (zone-extra.js), vẽ thêm sẽ trùng/chồng đường ray.
  // 6) chậu hoa đá ×16: dọc mặt tiền khách sạn + bungalow + sảnh
  { const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink]; let n = 0;
    for (let k = 0; k < 120 && n < 16; k++) { const x = k < 40 ? px - 10.5 + d.r2(-1, 1) : d.r2(sandX + 4, hx - 14), z = k < 40 ? pz + d.r2(-19, 19) : cz + (rnd() < 0.5 ? -1 : 1) * d.r2(11, 26); if (d.free(x, z, 0.4)) { d.claim(x, z, 0.4); pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]); n++; } }
  }
  // 7) cỏ chân tường / mép cát ×40 (Instanced, tránh trục lối đi giữa & dãy bungalow)
  const onHPath = (x, z) => (x > sandX - 1 && x < px - 14 && (Math.abs(z - cz) < 2.2 || Math.abs(Math.abs(z - cz) - 20.2) < 1.5 || Math.hypot(x - (cx - 10), z - cz) < 7.0)) || (x > px + 7 && x < px + 15.5 && Math.abs(z - pz) < 21);
  { const items = []; for (let i = 0; i < 120 && items.length < 40; i++) { const x = rnd() < 0.5 ? d.r2(x0 + 3, sandX) : d.r2(sandX + 1, hx - 14), z = d.r2(z0 + 3, z1 - 3); if (!onHPath(x, z) && d.free(x, z, 0.3)) { d.claim(x, z, 0.3); items.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(0.8, 1.3), ry: rnd() * 6.28, col: x < sandX ? '#b9c36a' : C.green }); } }
    d.inst(tuftGeo(), items, 0.5); }
  // 8) khách nhỏ ×6 rải trên bãi và lối quanh hồ
  { const cols = [C.red, C.blue, C.yellow]; let n = 0; for (let k = 0; k < 50 && n < 6; k++) { const p = d.spot(0.6, () => k % 2 ? sandZ() : [px - 8 + d.r2(-1, 1), pz + d.r2(-16, 16)], 1); if (p) { kid(b, p[0], Y(...p), p[1], rnd() * 6.28, cols[n % 3]); n++; } } }
  // ===== VÒNG 2 =====
  const gy = (ex.Y ?? Y(px, pz) + 0.15) + 0.04;
  // lát gạch quanh hồ bơi: 2 vòng elip xen màu + cabana ×6 + luống hoa ×8 + đèn lối đi ×12
  tileRing(b, px, gy, pz, 0.9, 1.0, 44, C.cream, C.stoneW, 11.0, 23.8); tileRing(b, px, gy, pz, 1.0, 1.04, 44, C.stoneWD, C.stoneWD, 11.0, 23.8);
  { let n = 0; for (let k = 0; k < 60 && n < 6; k++) { const a = (n / 6) * Math.PI * 2 + 0.5 + k * 0.02, x = px + Math.cos(a) * 15, z = pz + Math.sin(a) * 28; if (d.free(x, z, 2.2)) { d.claim(x, z, 2.2); cabana(b, x, Y(x, z) - 0.02, z, a + Math.PI, [C.red, C.blue, C.yellow][n % 3]); n++; } }
    for (let k = 0; k < 6 && n < 8; k++) { const p = d.spot(2.4, () => [d.r2(x0 + 4, sandX - 3), d.r2(z0 + 4, z1 - 4)], 40); if (p) { cabana(b, p[0], Y(...p) - 0.02, p[1], rnd() * 6.28, [C.orange, C.blue][n % 2]); n++; } } }
  { let n = 0; for (let k = 0; k < 200 && n < 8; k++) { const x = d.r2(sandX + 3, px - 16), z = cz + (rnd() < 0.5 ? -1 : 1) * d.r2(14.5, 18.2); if (Math.abs(x - (sandX + 12)) < 2.2 || Math.abs(x - (px - 18.5)) < 2.2) continue; if (d.free(x, z, 2.6)) { d.claim(x, z, 2.6); bigBed(b, x, Y(x, z) - 0.01, z, 0, 5.2, 2.0, [[C.flowerRed, C.yellow, C.white], [C.flowerPink, C.orange, C.yellow]][n % 2]); n++; } } }
  { let n = 0; for (let k = 0; k < 40 && n < 12; k++) { const a = k / 40 * Math.PI * 2, x = px + Math.cos(a) * 12.8, z = pz + Math.sin(a) * 25.6; if (d.free(x, z, 0.4)) { d.claim(x, z, 0.4); lampPost(b, x, Y(x, z) - 0.03, z, 2.8); n++; } } }
  { const items = []; for (let i = 0; i < 360 && items.length < 120; i++) { const x = rnd() < 0.5 ? d.r2(x0 + 3, sandX) : d.r2(sandX + 1, hx - 14), z = d.r2(z0 + 3, z1 - 3); if (!onHPath(x, z) && d.free(x, z, 0.3)) { d.claim(x, z, 0.3); items.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(1, 1.7), ry: rnd() * 6.28, col: x < sandX ? '#b9c36a' : C.green }); } } d.inst(tuftGeo(), items, 1.7); }
  addHPlus(ctx, d, { R, GY: Y, sandX, hx, px, pz });
  return d.finish(root);
}
