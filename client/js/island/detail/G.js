// detail/G.js — Học viện Hoa Phượng: lớp chi tiết đợt 2 (concept G/chi-tiet.json). Mốc theo zone-extra.js (cx,cz = tâm khu; trục nam–bắc x = cx, đường ngang z = cz − 8).
// Thêm: 12 phượng đỏ · 8 cờ phướn dọc trục · 2 giá xe đạp · 6 bồn hoa quanh đài phun · 16 chậu hoa đá · cỏ/rêu chân tường (Instanced) · 6 học sinh nhỏ.
// Bỏ: đài phun nước (đã có sẵn, bát giác 2 tầng giữa sân).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, tuftGeo, roundTree, banner, bed, pot, kid, tileStrip, tileRing, bigBed, bunting, lampPost } from './kit-n2.js';
import { addGPlus } from './G-plus.js';

const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5).getSpacedPoints(n).map(v => [v.x, v.z]);
const distTo = (P, x, z) => { let d = 1e9; for (const [a, b] of P) d = Math.min(d, Math.hypot(a - x, b - z)); return d; };

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'G').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, mz = cz + 13, fz = cz - 8;
  const entry = curve([[x1 - 1, z0 + 1.5], [x1 - 14, z0 + 7], [cx + 26, z0 + 9], [cx + 5, z0 + 7]], 34);
  // lát đá (không có collider/foot): trục bắc–nam rộng 8,6 · đường ngang rộng 5 · lối vào từ đông bắc · sân phun nước r 7,5
  const avoid = (x, z, r) => (Math.abs(x - cx) < 4.4 + r && z < mz - 9) || (Math.abs(z - fz) < 2.8 + r && x > x0 + 22 && x < x1 - 3) || distTo(entry, x, z) < 3 + r || Math.hypot(x - cx, z - fz) < 8 + r;
  const d = createDetail(ctx, 'G', 20261207, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, rnd, H } = d, Y = (x, z) => H(x, z);
  const PH = ['#e0503e', '#d8463a', '#e8653f'];

  // 1) phượng đỏ ×12: vòng quanh sân + lối vào (tán đỏ + chút xanh)
  { let n = 0;
    for (const [dx, dz] of [[-16, -6], [16, -6], [-24, 6], [24, 6], [-12, -30], [12, -30], [-30, -20], [30, -22], [-36, 12], [36, 14]]) { const x = cx + dx, z = fz + dz; if (n < 10 && d.free(x, z, 2.2)) { d.claim(x, z, 2.2); roundTree(b, x, Y(x, z) - 0.05, z, 1.05 + (n % 3) * 0.08, PH[n % 3], '#d44a38'); n++; } }
    for (let k = 0; n < 12 && k < 40; k++) { const p = d.spot(2.4, () => [cx + d.r2(-48, 48), z0 + d.r2(5, 55)], 1); if (p) { roundTree(b, p[0], Y(...p) - 0.05, p[1], 1.1, PH[n % 3], '#d44a38'); n++; } }
  }
  // 2) cờ phướn ×8 dọc trục chính (cách tim 6,4 m, mỗi 6,8 m), màu đỏ/tím/vàng
  { const cols = [C.red, '#b06bff', C.yellow], zs = []; for (let z = z0 + 9; z < fz - 10; z += 6.8) zs.push(z);
    let n = 0; for (const z of zs) for (const s of [-1, 1]) if (n < 8) { const x = cx + s * 6.4; if (d.free(x, z, 0.5)) { d.claim(x, z, 0.5); banner(b, x, Y(x, z), z, s > 0 ? Math.PI / 2 * 0 : Math.PI, cols[n % 3]); n++; } }
  }
  // 3) giá xe đạp ×2 (4 × 1 × 0,6): thanh lượn sóng xanh + đế trắng — sân trước, hai bên trục phía nam đài phun
  for (const s of [-1, 1]) {
    const p = d.spot(2.6, () => [cx + s * d.r2(12, 17), d.r2(fz + 12, mz - 12)], 40); if (!p) continue;
    b.group(p[0], Y(...p), p[1], 0, () => {
      b.box(4, 0.08, 0.6, 0, 0, 0, C.white);
      for (let i = 0; i < 8; i++) b.push(new THREE.TorusGeometry(0.34, 0.035, 4, 8, Math.PI), C.blue, -1.75 + i * 0.5, 0.04, 0, 0, 0, 0, 1, 1.2, 1);
      for (const t of [-1.95, 1.95]) b.box(0.08, 0.7, 0.08, t, 0, 0, C.iron);
    });
  }
  // 4) bồn hoa ×6 (2,6 × 0,5 × 1) quanh đài phun, xoay theo tiếp tuyến
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.green];
    for (let k = 0; k < 16 && n < 6; k++) { const a = (k / 16) * Math.PI * 2 + 0.2, x = cx + Math.cos(a) * 10.8, z = fz + Math.sin(a) * 10.8; if (d.free(x, z, 1.5)) { d.claim(x, z, 1.5); bed(b, x, Y(x, z), z, -a + Math.PI / 2, cols); n++; } }
  }
  // 5) chậu hoa đá ×16 ở chân tường: mặt tiền tòa chính (hai bên bậc), nhà nội trú, biệt thự
  { const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink]; let n = 0;
    const tryPot = (x, z) => { if (n < 16 && d.free(x, z, 0.38, false)) { d.claim(x, z, 0.38); pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]); n++; } };
    const pz = mz - 4.5 - 6.4;   // trước sảnh cột (sảnh nhô ra phía bắc)
    for (const u of [-6.4, -5.6, 5.6, 6.4]) tryPot(cx + u, pz);
    for (const u of [-15, -9, 9, 15]) tryPot(cx + u, mz - 6.2 - 0.9);
    for (let x = x0 + 8; x < x1 - 4 && n < 16; x += 12.5) if (Math.abs(x - cx) >= 24) { const vz = z1 - 6.5; tryPot(x - 1.9, vz - 3.9); tryPot(x + 1.9, vz - 3.9); }
    tryPot(x0 + 11, cz + 16 - 4.9); tryPot(x0 + 17, cz + 16 - 4.9);
    for (let k = 0; n < 16 && k < 20; k++) tryPot(d.r2(x0 + 8, x1 - 8), d.r2(mz - 9, z1 - 10));
  }
  // 6) cỏ/rêu chân tường ×40 (Instanced): dọc mép tòa chính + nội trú
  { const items = [];
    for (let i = 0; i < 70 && items.length < 40; i++) { const x = cx + d.r2(-20, 20), z = mz - 4.9 - d.r2(0, 1.0) + (rnd() < 0.5 ? 0 : -9.7 * 0); if (d.free(x, z, 0.3)) { d.claim(x, z, 0.3); items.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(0.7, 1.1), ry: rnd() * 6.28, col: i % 2 ? C.green : C.greenL }); } }
    for (let i = 0; i < 60 && items.length < 40; i++) { const x = d.r2(x0 + 6, x1 - 6), z = d.r2(mz - 9, z1 - 9); if (d.free(x, z, 0.3)) { d.claim(x, z, 0.3); items.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(0.7, 1.1), ry: rnd() * 6.28, col: C.green }); } }
    d.inst(tuftGeo(), items, 0.5);
  }
  // 7) học sinh nhỏ ×6 rải theo lối chính (đứng/đi trên trục lát)
  { const cols = [C.red, C.blue, C.yellow]; let n = 0;
    for (let k = 0; k < 40 && n < 6; k++) { const x = cx + d.r2(-3.2, 3.2), z = d.r2(z0 + 6, fz - 9.5); if (d.free(x, z, 0.5, false) || (Math.abs(x - cx) < 3.2 && !ex.isBuilt?.(x, z, 0.5))) { d.claim(x, z, 0.6); kid(b, x, Y(x, z), z, rnd() * 6.28, cols[n % 3]); n++; } }
  }
  // ===== VÒNG 2 =====
  const gy = (ex.Y ?? Y(cx, cz) + 0.15) + 0.04;
  // lối lát đá 2 màu: trục bắc–nam (hai đoạn, chừa sân đài phun) + đường ngang đông–tây, viền sẫm hai bên
  const stripN = (zA, zB) => { tileStrip(b, cx, gy, (zA + zB) / 2, 7.2, zB - zA, 0, C.cream, C.stoneW); for (const s of [-1, 1]) b.box(0.45, 0.05, zB - zA, cx + s * 3.85, gy - 0.01, (zA + zB) / 2, C.stoneWD); };
  stripN(z0 + 1.2, fz - 7.8); stripN(fz + 7.8, mz - 9.2);
  for (const [xa, xb] of [[x0 + 27, cx - 8.8], [cx + 8.8, x1 - 5]]) { const L = xb - xa; if (L < 3) continue; tileStrip(b, (xa + xb) / 2, gy, fz, L, 4.8, Math.PI / 2, C.cream, C.stoneW); for (const s of [-1, 1]) b.box(L, 0.05, 0.4, (xa + xb) / 2, gy - 0.01, fz + s * 2.5, C.stoneWD); }
  tileRing(b, cx, gy, fz, 7.7, 9.4, 28, C.stoneW, C.cream); tileRing(b, cx, gy, fz, 9.4, 9.8, 28, C.stoneWD, C.stoneWD);
  // bồn hoa lớn nhiều màu (6 × 2,6): thảm hoa đỏ/vàng/xanh/trắng nhìn rõ từ trên cao
  { let n = 0; const mix = [[C.flowerRed, C.yellow, C.white], [C.flowerPink, C.yellow, C.red], [C.red, C.white, C.yellow]];
    for (let k = 0; k < 120 && n < 8; k++) { const x = cx + d.r2(-46, 46), z = d.r2(z0 + 6, z1 - 10), ry = rnd() < 0.5 ? 0 : Math.PI / 2; if (d.free(x, z, 3.4)) { d.claim(x, z, 3.4); bigBed(b, x, Y(x, z) - 0.02, z, ry, 6, 2.6, mix[n % 3]); n++; } } }
  // dây cờ giữa các cột phướn + cột đèn dọc trục và đường ngang
  for (const s of [-1, 1]) for (let z = z0 + 9; z < fz - 17; z += 6.8) bunting(b, cx + s * 6.4, z, cx + s * 6.4, z + 6.8, Y(cx, z) + 2.85, [C.red, C.yellow, C.blue, '#b06bff', C.white]);
  for (let z = z0 + 6; z < mz - 10; z += 9) if (Math.abs(z - fz) > 9.5) for (const s of [-1, 1]) lampPost(b, cx + s * 4.9, Y(cx, z) - 0.03, z);
  for (let x = x0 + 30; x < x1 - 6; x += 9) if (Math.abs(x - cx) > 11) for (const s of [-1, 1]) lampPost(b, x, Y(x, fz) - 0.03, fz + s * 3.3);
  // thêm giá xe đạp (4 chỗ) cạnh thư viện và nội trú
  for (let k = 0, n = 0; k < 60 && n < 3; k++) { const p = d.spot(2.8, () => [d.r2(x0 + 6, x1 - 8), d.r2(cz - 2, z1 - 12)], 1); if (!p) continue; n++;
    b.group(p[0], Y(...p), p[1], 0, () => { b.box(4, 0.08, 0.6, 0, 0, 0, C.white); for (let i = 0; i < 8; i++) b.push(new THREE.TorusGeometry(0.34, 0.035, 4, 8, Math.PI), C.blue, -1.75 + i * 0.5, 0.04, 0, 0, 0, 0, 1, 1.2, 1); }); }
  addGPlus(ctx, d, ex, { R, cx, cz, mz, fz, entry });
  return d.finish(root);
}
