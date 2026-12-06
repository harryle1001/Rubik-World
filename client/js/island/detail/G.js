// detail/G.js — Học viện Hoa Phượng: lớp chi tiết đợt 2 (concept G/chi-tiet.json). Mốc theo zone-extra.js (cx,cz = tâm khu; trục nam–bắc x = cx, đường ngang z = cz − 8).
// Thêm: 12 phượng đỏ · 8 cờ phướn dọc trục · 2 giá xe đạp · 6 bồn hoa quanh đài phun · 16 chậu hoa đá · cỏ/rêu chân tường (Instanced) · 6 học sinh nhỏ.
// Bỏ: đài phun nước (đã có sẵn, bát giác 2 tầng giữa sân).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, tuftGeo, roundTree, banner, bed, pot, kid, tileStrip, tileRing, bigBed, bunting, lampPost, bushCluster, grassPatches, bench } from './kit-n2.js';

const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5).getSpacedPoints(n).map(v => [v.x, v.z]);
const distTo = (P, x, z) => { let d = 1e9; for (const [a, b] of P) d = Math.min(d, Math.hypot(a - x, b - z)); return d; };

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'G').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, mz = cz + 13, fz = cz - 8;
  const entry = curve([[x1 - 1, z0 + 1.5], [x1 - 14, z0 + 7], [cx + 26, z0 + 9], [cx + 5, z0 + 7]], 34);
  // lát đá (không có collider/foot): trục bắc–nam rộng 8,6 · đường ngang rộng 5 · lối vào từ đông bắc · sân phun nước r 7,5 · sân tennis & vườn tròn
  const avoid = (x, z, r) => (Math.abs(x - cx) < 4.4 + r && z < mz - 9) || (Math.abs(z - fz) < 2.8 + r && x > x0 + 22 && x < x1 - 3) || distTo(entry, x, z) < 3 + r || Math.hypot(x - cx, z - fz) < 8 + r
    || (x > x0 + 3 - r && x < x0 + 23 + r && z > cz - 27 - r && z < cz - 9 + r) || Math.hypot(x - (x1 - 18), z - (cz + 14)) < 7.2 + r;
  const d = createDetail(ctx, 'G', 20261207, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, rnd, H } = d, Y = (x, z) => H(x, z), flatY = ex.Y ?? Y(cx, cz) + 0.15;
  const PH = ['#e0503e', '#d8463a', '#e8653f', C.orange];

  // 1) phượng đỏ/cam ×24: vòng quanh sân, dọc lối vào đông bắc, quanh thư viện & sân tennis
  { let n = 0;
    const spots = [[-16, -6], [16, -6], [-24, 6], [24, 6], [-12, -30], [12, -30], [-30, -20], [30, -22], [-36, 12], [36, 14], [-18, -18], [18, -18], [26, -15], [34, -18], [46, -16], [48, -4], [48, 8], [-44, -22], [-32, -28], [22, -26]];
    for (const [dx, dz] of spots) { const x = cx + dx, z = fz + dz; if (d.free(x, z, 2.2)) { d.claim(x, z, 2.2); roundTree(b, x, Y(x, z) - 0.05, z, 1.05 + (n % 3) * 0.12, PH[n % 4], '#d44a38'); n++; } }
    for (let k = 0; n < 24 && k < 120; k++) { const p = d.spot(2.3, () => [cx + d.r2(-54, 54), z0 + d.r2(4, 62)], 1); if (p) { roundTree(b, p[0], Y(...p) - 0.05, p[1], d.r2(1.0, 1.3), PH[n % 4], '#d44a38'); n++; } }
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
  // 6) cỏ/hoa dại ×100 (Instanced, itemR = 1.8): dọc mép tòa, sân, thảm cỏ và quanh cây
  { const items = [], cols = [C.green, C.greenL, C.green, C.flowerRed, C.yellow];
    for (let i = 0; i < 120 && items.length < 40; i++) { const x = cx + d.r2(-22, 22), z = mz - 4.9 - d.r2(0, 1.2); if (d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(1.2, 1.8), ry: rnd() * 6.28, col: cols[i % 2] }); } }
    for (let i = 0; i < 240 && items.length < 100; i++) { const x = d.r2(x0 + 5, x1 - 5), z = d.r2(z0 + 4, z1 - 5); if (d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(1.3, 2.0), ry: rnd() * 6.28, col: cols[i % 5] }); } }
    d.inst(tuftGeo(), items, 1.8);
  }
  // 7) học sinh nhỏ ×6 rải theo lối chính (đứng/đi trên trục lát)
  { const cols = [C.red, C.blue, C.yellow]; let n = 0;
    for (let k = 0; k < 40 && n < 6; k++) { const x = cx + d.r2(-3.2, 3.2), z = d.r2(z0 + 6, fz - 9.5); if (d.free(x, z, 0.5, false) || (Math.abs(x - cx) < 3.2 && !ex.isBuilt?.(x, z, 0.5))) { d.claim(x, z, 0.6); kid(b, x, Y(x, z), z, rnd() * 6.28, cols[n % 3]); n++; } }
  }
  // ===== VÒNG 2 =====
  const gy = flatY + 0.04;
  // lối lát đá 2 màu: trục bắc–nam (hai đoạn, chừa sân đài phun) + đường ngang đông–tây, viền sẫm hai bên
  const stripN = (zA, zB) => { tileStrip(b, cx, gy, (zA + zB) / 2, 7.2, zB - zA, 0, C.cream, C.stoneW); for (const s of [-1, 1]) b.box(0.45, 0.05, zB - zA, cx + s * 3.85, gy - 0.01, (zA + zB) / 2, C.stoneWD); };
  stripN(z0 + 1.2, fz - 7.8); stripN(fz + 7.8, mz - 9.2);
  for (const [xa, xb] of [[x0 + 27, cx - 8.8], [cx + 8.8, x1 - 5]]) { const L = xb - xa; if (L < 3) continue; tileStrip(b, (xa + xb) / 2, gy, fz, L, 4.8, Math.PI / 2, C.cream, C.stoneW); for (const s of [-1, 1]) b.box(L, 0.05, 0.4, (xa + xb) / 2, gy - 0.01, fz + s * 2.5, C.stoneWD); }
  tileRing(b, cx, gy, fz, 7.7, 9.4, 28, C.stoneW, C.cream); tileRing(b, cx, gy, fz, 9.4, 9.8, 28, C.stoneWD, C.stoneWD);
  // mảng cỏ sáng lớn (pads, không va chạm) phủ trên các bãi cỏ quanh sân, sân tennis, thư viện, biệt thự
  grassPatches(d, () => [d.r2(x0 + 5, x1 - 5), d.r2(z0 + 4, z1 - 5)], 28, 2.6, 4.8, [C.greenL, C.meadow, '#8fcf6a'], flatY);
  // bồn hoa lớn nhiều màu (5,4..6 × 2,4..2,6): thảm hoa đỏ/vàng/hồng/trắng nhìn rõ từ trên cao (14 bồn)
  { let n = 0; const mix = [[C.flowerRed, C.yellow, C.white], [C.flowerPink, C.yellow, C.red], [C.red, C.white, C.yellow]];
    for (const [bx, bz, ry] of [[cx - 9, fz - 12, 0], [cx + 9, fz - 12, 0], [cx - 9, fz + 12, 0], [cx + 9, fz + 12, 0], [cx - 18, fz - 6, Math.PI / 2], [cx + 18, fz - 6, Math.PI / 2]]) {
      if (d.free(bx, bz, 2.8)) { d.claim(bx, bz, 2.8); bigBed(b, bx, Y(bx, bz) - 0.02, bz, ry, 4.8, 2.4, mix[n % 3]); n++; }
    }
    for (let k = 0; k < 220 && n < 14; k++) { const x = cx + d.r2(-52, 52), z = d.r2(z0 + 5, z1 - 6), ry = rnd() < 0.5 ? 0 : Math.PI / 2; if (d.free(x, z, 3.0)) { d.claim(x, z, 3.0); bigBed(b, x, Y(x, z) - 0.02, z, ry, 5.4, 2.4, mix[n % 3]); n++; } } }
  // cụm bụi hoa quanh thư viện, sân và biệt thự + băng ghế dọc trục & đường ngang
  for (let k = 0, n = 0; k < 180 && n < 16; k++) { const p = d.spot(1.3, () => [d.r2(x0 + 5, x1 - 5), d.r2(z0 + 5, z1 - 5)], 1); if (p) { bushCluster(b, p[0], Y(...p) - 0.03, p[1], d.r2(0.95, 1.35), n % 2 ? C.green : C.greenD, C.greenL, [C.flowerRed, C.yellow, C.flowerPink][n % 3]); n++; } }
  for (const [bx, bz, ry] of [[cx - 6.2, fz - 15, Math.PI / 2], [cx + 6.2, fz - 15, -Math.PI / 2], [cx - 6.2, fz - 25, Math.PI / 2], [cx + 6.2, fz - 25, -Math.PI / 2], [cx + 18, fz - 3.6, 0], [cx + 30, fz + 3.6, Math.PI], [cx - 18, fz + 3.6, Math.PI], [cx + 42, fz - 3.6, 0]]) {
    if (d.free(bx, bz, 0.9)) { d.claim(bx, bz, 0.9); bench(b, bx, Y(bx, bz) - 0.02, bz, ry); }
  }
  // dây cờ giữa các cột phướn + dọc đường ngang + cột đèn dọc trục và đường ngang
  for (const s of [-1, 1]) for (let z = z0 + 9; z < fz - 17; z += 6.8) bunting(b, cx + s * 6.4, z, cx + s * 6.4, z + 6.8, Y(cx, z) + 2.85, [C.red, C.yellow, C.blue, '#b06bff', C.white]);
  for (let z = z0 + 6; z < mz - 10; z += 9) if (Math.abs(z - fz) > 9.5) for (const s of [-1, 1]) lampPost(b, cx + s * 4.9, Y(cx, z) - 0.03, z);
  for (let x = x0 + 30; x < x1 - 6; x += 9) if (Math.abs(x - cx) > 11) for (const s of [-1, 1]) lampPost(b, x, Y(x, fz) - 0.03, fz + s * 3.3);
  for (let x = x0 + 30; x < x1 - 15; x += 9) if (Math.abs(x - cx) > 12 && Math.abs(x + 9 - cx) > 12) bunting(b, x, fz + 3.3, x + 9, fz + 3.3, Y(x, fz) + 3.1, [C.red, C.yellow, C.blue, C.white]);
  // thêm giá xe đạp (4 chỗ) cạnh thư viện và nội trú
  for (let k = 0, n = 0; k < 60 && n < 3; k++) { const p = d.spot(2.8, () => [d.r2(x0 + 6, x1 - 8), d.r2(cz - 2, z1 - 12)], 1); if (!p) continue; n++;
    b.group(p[0], Y(...p), p[1], 0, () => { b.box(4, 0.08, 0.6, 0, 0, 0, C.white); for (let i = 0; i < 8; i++) b.push(new THREE.TorusGeometry(0.34, 0.035, 4, 8, Math.PI), C.blue, -1.75 + i * 0.5, 0.04, 0, 0, 0, 0, 1, 1.2, 1); }); }
  return d.finish(root);
}
