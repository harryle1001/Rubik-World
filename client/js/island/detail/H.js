// detail/H.js — Resort Biển Xanh: lớp chi tiết đợt 2 (concept H/chi-tiet.json). Mốc theo zone-extra.js: bãi cát x < x0+32, hồ bơi (cx−…), khách sạn bậc thang phía đông.
// Thêm: ô dù biển sọc 2 màu · ghế nằm dày quanh hồ & bãi cát · dừa · chậu hoa đá · khách nhỏ · lối ván gỗ liền & áo mặt tiền bungalow/khách sạn (H-plus.js).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, palmTree, lounger, pot, kid, lampPost } from './kit-n2.js';
import { addHPlus, stripedUmbrella } from './H-plus.js';

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'H').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sandX = x0 + 32, hx = x1 - 9, px = hx - 34, pz = cz;
  // hồ bơi (elip ~ 21 × 9, dài theo z) + đường bến thuyền z = cz + 6
  const avoid = (x, z, r) => Math.hypot((x - px) / (10.5 + r), (z - pz) / (23.5 + r)) < 1
    || (x > px - 16 - r && x < px - 7.4 + r && Math.abs(z - pz) < 19.5 + r)
    || (Math.abs(z - (cz + 6)) < 2.4 + r && x < sandX - 1 && x > x0 - 60);
  const d = createDetail(ctx, 'H', 20261208, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, rnd, H } = d;
  const Y = (x, z) => Math.max(H(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 99) : (ex.Y ?? H(x, z)));
  const sandZ = () => [d.r2(x0 + 4, sandX - 1.5), d.r2(z0 + 3, z1 - 3)];
  const STRIPES = [
    [C.red, C.yellow],
    [C.blue, C.white],
    [C.orange, C.yellow],
    [C.red, C.white],
  ];

  // 1) ô dù biển sọc ×5 thưa thoáng trên bãi cát phía tây + 2 ghế nằm dưới mỗi ô (tránh đè chòi & dù có sẵn)
  {
    let n = 0, lg = 0;
    for (let k = 0; k < 18 && n < 5; k++) {
      const p = d.spot(2.8, () => [d.r2(x0 + 6, sandX - 4), d.r2(z0 + 5, z1 - 5)], 40);
      if (!p) continue;
      if (Math.hypot(p[0] - (x0 + 8), p[1] - (z0 + 8)) < 5.5 || Math.hypot(p[0] - (x0 + 8), p[1] - (z1 - 8)) < 5.5) continue;
      const [c1, c2] = STRIPES[n % STRIPES.length];
      stripedUmbrella(b, p[0], Y(...p) - 0.02, p[1], c1, c2, 0.06);
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: 0.35 });
      n++;
      const ry = rnd() * 0.5 + Math.PI / 2;
      for (const s of [-1, 1]) {
        if (lg < 10) {
          const lx = p[0] + s * 0.85 * Math.cos(ry + Math.PI / 2) + 0.45, lz = p[1] + s * 0.85;
          if (d.free(lx, lz, 0.5)) {
            d.claim(lx, lz, 0.5);
            lounger(b, lx, Y(lx, lz) - 0.01, lz, ry, [C.blue, C.white, C.yellow][lg % 3]);
            if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: lx, z: lz, r: 0.55 });
            lg++;
          }
        }
      }
    }
  }

  // 2) dừa ven mép cát tây (chừa khoảng tầm nhìn góc ground từ tây-nam)
  for (let k = 0; k < 8; k++) {
    const p = d.spot(1.6, () => [d.r2(sandX - 5.5, sandX - 0.5), d.r2(z0 + 3, z1 - 3)], 50);
    if (p && !(p[0] > -252 && p[1] > 5 && p[1] < 22)) {
      palmTree(b, p[0], Y(...p) - 0.1, p[1], d.r2(0.82, 1.05), rnd() * 6.28);
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: 0.45 });
    }
  }

  // 3) chậu hoa đá ×12 dọc hành lang khách sạn & sảnh
  {
    const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    let n = 0;
    for (let k = 0; k < 100 && n < 12; k++) {
      const x = d.r2(hx - 14, hx - 10.5), z = pz + d.r2(-19, 19);
      if (d.free(x, z, 0.45)) {
        d.claim(x, z, 0.45);
        pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]);
        n++;
      }
    }
  }

  // 4) khách nhỏ ×6 rải trên bãi cát và sàn hồ bơi
  {
    const cols = [C.red, C.blue, C.yellow];
    let n = 0;
    for (let k = 0; k < 50 && n < 6; k++) {
      const p = d.spot(0.6, () => k % 2 ? sandZ() : [px - 11.5 + d.r2(-1, 1), pz + d.r2(-16, 16)], 1);
      if (p) {
        kid(b, p[0], Y(...p), p[1], rnd() * 6.28, cols[n % 3]);
        n++;
      }
    }
  }

  // 5) đèn lối đi quanh sàn hồ bơi
  {
    let n = 0;
    for (let k = 0; k < 32 && n < 8; k++) {
      const a = k / 32 * Math.PI * 2, x = px + Math.cos(a) * 14.0, z = pz + Math.sin(a) * 23.0;
      if (d.free(x, z, 0.45)) {
        d.claim(x, z, 0.45);
        lampPost(b, x, Y(x, z) - 0.03, z, 2.8);
        n++;
      }
    }
  }

  // 6) Sàn cát hồ bơi mở rộng, lối ván gỗ liền, sân bóng chuyền, dù sọc, cabana, áo mặt tiền bungalow/khách sạn (H-plus.js)
  addHPlus(ctx, d, { R, GY: Y, sandX, hx, px, pz });
  return d.finish(root);
}
