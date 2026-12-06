// detail/H.js — Resort Biển Xanh: lớp chi tiết đợt 2 (concept H/chi-tiet.json). Mốc theo zone-extra.js: bãi cát x < x0+32, hồ bơi (cx−…), khách sạn bậc thang phía đông.
// Thêm: 16 ô dù biển · 24 ghế nằm · 14 dừa · 16 chậu hoa đá · cỏ chân tường (Instanced) · 6 học sinh/khách nhỏ.
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, tuftGeo, palmTree, umbrella, lounger, pot, kid, cabana, bigBed, lampPost, tileRing, bushCluster, grassPatches } from './kit-n2.js';

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'H').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sandX = x0 + 32, hx = x1 - 9, px = hx - 34, pz = cz;
  // hồ bơi (elip ~ 21 × 47 m, dài theo z) + cửa khách sạn phía đông + lối bến thuyền phía tây
  const avoid = (x, z, r) => Math.hypot((x - px) / (10.6 + r), (z - pz) / (23.6 + r)) < 1
    || (x > hx - 17 - r && Math.abs(z - cz) < 5.5 + r)
    || (Math.abs(z - (cz + 6)) < 2.6 + r && x < sandX - 1);
  const d = createDetail(ctx, 'H', 20261208, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, pads, rnd, H } = d, Y = (x, z) => H(x, z), flatY = ex.Y ?? Y(px, pz) + 0.15, GY = (x, z) => Math.max(Y(x, z), flatY);
  const sandZ = () => [d.r2(x0 + 4, sandX - 2.0), d.r2(z0 + 3.5, z1 - 3.5)];
  const UM = [C.red, C.yellow, C.blue, C.orange];
  const LG = [C.blue, C.white, C.yellow, C.red];

  // Giữ chỗ các vật có sẵn từ zone-extra.js để không đặt đè lên
  for (let i = 0; i < 9; i++) d.claim(px - 10.5, pz - 16 + i * 4, 0.9);
  for (let i = 0; i < 4; i++) d.claim(px - 12, pz - 14 + i * 9.5, 1.35);
  d.claim(px + 6, pz + 26, 3.0);
  d.claim(x0 + 8, z0 + 8, 4.0); d.claim(x0 + 8, z1 - 8, 4.0);
  d.claim(x0 + 24, z1 - 6, 3.2);
  for (let i = 0; i < 8; i++) d.claim(x0 + 12 + (i % 2) * 8, z0 + 18 + i * 3.4 + (i > 3 ? 4 : 0), 1.7);
  for (let x = sandX + 6; x < hx - 13; x += 12) for (const s of [-1, 1]) { const z = cz + s * (z1 - z0) * 0.41; d.claim(x, z, 4.2); d.claim(x + 4.6, z, 1.2); }

  // 1) Dãy ô dù + ghế nằm quanh CẢ HAI BÊN + 2 ĐẦU hồ bơi (cách đều ~4,5 m, ghế hướng vào hồ)
  { let nu = 0, nl = 0;
    const putPoolSet = (ux, uz, lx, lz, ry, two = true) => {
      if (!d.free(ux, uz, 1.35)) return;
      d.claim(ux, uz, 1.35);
      umbrella(b, ux, flatY - 0.02, uz, UM[nu % 4], (nu % 2 ? 1 : -1) * 0.08); nu++;
      const offsets = two ? [-0.75, 0.75] : [0];
      for (const off of offsets) {
        const gx = lx + (Math.abs(Math.cos(ry)) < 0.5 ? off : 0), gz = lz + (Math.abs(Math.cos(ry)) >= 0.5 ? off : 0);
        if (d.free(gx, gz, 0.75)) { d.claim(gx, gz, 0.75); lounger(b, gx, flatY + 0.02, gz, ry, LG[nl % 4]); nl++; }
      }
    };
    // Bờ đông (giữa hồ và khách sạn, chừa lối thẳng cửa sảnh |z - cz| < 2,4)
    for (const z of [-17.5, -13, -8.5, -4, 4, 8.5, 13, 17.5]) putPoolSet(px + 13.2, pz + z, px + 11.7, pz + z, -Math.PI / 2, true);
    // Bờ tây (xen kẽ các ô dù sẵn có của zone-extra.js)
    for (const z of [-18.2, -9.2, -0.2, 9.2, 18.2]) putPoolSet(px - 13.6, pz + z, px - 12.2, pz + z, Math.PI / 2, true);
    // Đầu bắc & nam hồ bơi
    for (const [ux, uz, ry] of [[-4.5, -25.2, 0], [4.5, -25.2, 0], [-4.5, 25.2, Math.PI], [1.5, 25.2, Math.PI]]) {
      putPoolSet(px + ux, pz + uz, px + ux, pz + uz - Math.sign(uz) * 1.4, ry, true);
    }
    // Ô dù + ghế nằm trên bãi cát biển
    for (let k = 0, bUm = 0; k < 48 && bUm < 10; k++) {
      const p = d.spot(2.0, () => [d.r2(x0 + 4.5, sandX - 3.0), d.r2(z0 + 3.5, z1 - 3.5)], 1);
      if (!p) continue;
      umbrella(b, p[0], GY(...p) - 0.02, p[1], UM[nu % 4], rnd() * 0.12); nu++; bUm++;
      const ry = -Math.PI / 2 + (rnd() - 0.5) * 0.4;
      for (const s of [-0.75, 0.75]) {
        const lx = p[0] + 0.4, lz = p[1] + s;
        if (d.free(lx, lz, 0.7)) { d.claim(lx, lz, 0.7); lounger(b, lx, GY(lx, lz) - 0.02, lz, ry, LG[nl % 4]); nl++; }
      }
    }
  }
  // 2) Hàng dừa ×26 (cao 4,5–6 m): hàng dọc ranh cát-cỏ (sandX) + vòng ngoài quanh hồ bơi
  { let np = 0;
    for (let i = 0; i < 12; i++) {
      const z = z0 + 3.5 + i * ((z1 - z0 - 7) / 11), x = sandX + (i % 2 ? 0.9 : -0.9);
      const p = d.spot(1.5, () => [x + d.r2(-0.8, 0.8), z + d.r2(-0.7, 0.7)], 12);
      if (p) { palmTree(b, p[0], GY(...p) - 0.08, p[1], d.r2(0.92, 1.18), rnd() * 6.28); np++; }
    }
    const poolPalms = [
      [px - 16.5, pz - 20], [px - 16.5, pz - 12], [px - 16.5, pz - 4], [px - 16.5, pz + 4], [px - 16.5, pz + 12], [px - 16.5, pz + 20],
      [px + 15.8, pz - 20], [px + 15.8, pz - 12], [px + 15.8, pz + 12], [px + 15.8, pz + 20],
      [px - 10, pz - 26.2], [px + 10, pz - 26.2], [px - 10, pz + 26.2], [px + 10, pz + 26.2],
      [px - 1.5, pz - 26.6], [px - 2.5, pz + 26.6],
    ];
    for (const [tx, tz] of poolPalms) {
      if (d.free(tx, tz, 1.5)) { d.claim(tx, tz, 1.5); palmTree(b, tx, GY(tx, tz) - 0.08, tz, d.r2(0.92, 1.2), rnd() * 6.28); np++; }
    }
  }
  // 3) Chậu hoa đá ×20: xen quanh hồ bơi, mặt tiền khách sạn & bungalow
  { const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink]; let n = 0;
    for (let k = 0; k < 220 && n < 20; k++) {
      const x = k < 90 ? px + (k % 2 ? 11.1 : -11.3) + d.r2(-0.6, 0.6) : d.r2(sandX + 3, hx - 14);
      const z = k < 90 ? pz + d.r2(-21, 21) : cz + (rnd() < 0.5 ? -1 : 1) * d.r2(9, 26);
      if (d.free(x, z, 0.4)) { d.claim(x, z, 0.4); pot(b, x, flatY - 0.02, z, cols[n % 4]); n++; }
    }
  }
  // 4) Cỏ chân tường / mép cát ×50 + cỏ xanh/biển tổng hợp (itemR = 1.8, kích thước lớn)
  { const items = [];
    for (let i = 0; i < 200 && items.length < 50; i++) {
      const x = rnd() < 0.45 ? d.r2(x0 + 3, sandX) : d.r2(sandX + 1.5, hx - 14), z = d.r2(z0 + 3, z1 - 3);
      if (d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: flatY - 0.02, z, s: d.r2(1.2, 1.8), ry: rnd() * 6.28, col: x < sandX ? '#b9c36a' : C.green }); }
    }
    d.inst(tuftGeo(), items, 1.8); }
  // 5) Khách nhỏ ×6 rải trên bãi và lối quanh hồ
  { const cols = [C.red, C.blue, C.yellow]; let n = 0; for (let k = 0; k < 50 && n < 6; k++) { const p = d.spot(0.6, () => k % 2 ? sandZ() : [px + (k % 4 === 0 ? 11.2 : -9.2), pz + d.r2(-16, 16)], 1); if (p) { kid(b, p[0], flatY, p[1], rnd() * 6.28, cols[n % 3]); n++; } } }
  // ===== VÒNG 2 =====
  const gy = flatY + 0.04;
  // Sân cát lát bờ đông hồ bơi (khớp bờ tây sẵn có) + lát gạch viền hồ
  pads.box(5.4, 0.05, 38, px + 12.4, flatY + 0.014, pz, C.sand);
  for (let z = pz - 18; z <= pz + 18; z += 3.0) pads.box(5.4, 0.055, 0.08, px + 12.4, flatY + 0.018, z, C.sandWet);
  tileRing(b, px, gy, pz, 0.9, 1.0, 44, C.cream, C.stoneW, 11.0, 23.8); tileRing(b, px, gy, pz, 1.0, 1.04, 44, C.stoneWD, C.stoneWD, 11.0, 23.8);
  // Cabana ×8 quanh vòng ngoài hồ bơi & bãi biển
  { let n = 0;
    for (const [cx0, cz0, ry] of [[px - 16.5, pz - 16, Math.PI / 2], [px - 16.5, pz - 8, Math.PI / 2], [px - 16.5, pz + 8, Math.PI / 2], [px - 16.5, pz + 16, Math.PI / 2], [px + 15.6, pz - 15, -Math.PI / 2], [px + 15.6, pz + 15, -Math.PI / 2]]) {
      if (d.free(cx0, cz0, 2.0)) { d.claim(cx0, cz0, 2.0); cabana(b, cx0, flatY - 0.02, cz0, ry, [C.red, C.blue, C.yellow][n % 3]); n++; }
    }
    for (let k = 0; k < 20 && n < 8; k++) { const p = d.spot(2.4, () => [d.r2(x0 + 4.5, sandX - 3.5), d.r2(z0 + 4, z1 - 4)], 1); if (p) { cabana(b, p[0], GY(...p) - 0.02, p[1], -Math.PI / 2, [C.orange, C.blue][n % 2]); n++; } }
  }
  // Mảng cỏ xanh sáng (pads, chỉ trên bãi cỏ đông của sandX) + bồn hoa lớn ×10 + cụm bụi hoa ×14
  grassPatches(d, () => [d.r2(sandX + 3, hx - 14), d.r2(z0 + 4, z1 - 4)], 22, 2.5, 4.6, [C.greenL, C.meadow, '#8fcf6a'], flatY);
  { let n = 0; for (let k = 0; k < 240 && n < 10; k++) { const x = d.r2(sandX + 3, hx - 14), z = cz + (rnd() < 0.5 ? -1 : 1) * d.r2(9, 26.5); if (d.free(x, z, 3.0)) { d.claim(x, z, 3.0); bigBed(b, x, flatY - 0.02, z, rnd() < 0.5 ? 0 : Math.PI / 2, 5.2, 2.2, [[C.flowerRed, C.yellow, C.white], [C.flowerPink, C.orange, C.yellow]][n % 2]); n++; } } }
  for (let k = 0, n = 0; k < 180 && n < 14; k++) { const p = d.spot(1.3, () => [d.r2(sandX + 2.5, hx - 13), d.r2(z0 + 3.5, z1 - 3.5)], 1); if (p) { bushCluster(b, p[0], flatY - 0.03, p[1], d.r2(0.95, 1.35), n % 2 ? C.green : C.greenD, C.greenL, [C.flowerRed, C.flowerPink, C.yellow][n % 3]); n++; } }
  // Đèn lối đi quanh hồ bơi ×12 + cỏ dại lớn ×120 (itemR = 1.8)
  { let n = 0; for (let k = 0; k < 44 && n < 12; k++) { const a = k / 44 * Math.PI * 2, x = px + Math.cos(a) * 12.6, z = pz + Math.sin(a) * 25.4; if (d.free(x, z, 0.4)) { d.claim(x, z, 0.4); lampPost(b, x, flatY - 0.03, z, 2.8); n++; } } }
  { const items = []; for (let i = 0; i < 360 && items.length < 120; i++) { const x = rnd() < 0.4 ? d.r2(x0 + 3.5, sandX) : d.r2(sandX + 1.5, hx - 14), z = d.r2(z0 + 3.5, z1 - 3.5); if (d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: flatY - 0.02, z, s: d.r2(1.3, 2.0), ry: rnd() * 6.28, col: x < sandX ? '#b9c36a' : (i % 3 ? C.green : C.greenL) }); } } d.inst(tuftGeo(), items, 1.8); }
  return d.finish(root);
}
