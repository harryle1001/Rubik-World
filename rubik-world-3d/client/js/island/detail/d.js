// detail/d.js — Lớp chi tiết khu D "Thể thao & Rubik Kart" (đợt 2). Group 'D-detail', userData.detail = true.
// Thêm: khán đài màu Rubik ×2 (sân trong đường đua; khu chưa có sân bóng riêng), cờ đuôi nheo ×20 quanh đường đua, 15 cọc lốp (30 lốp)
// ở 4 khúc cua, bảng điểm, băng ghế cầu thủ ×2, chậu hoa ×16, cỏ chân tường ×40, học sinh ×6. KHÔNG làm: rêu decal.
import { Acc, PXM, px2w, rng, makePlacer, scan, wallDecor, finish, pennant, tires, bleacher, scoreboard, dugout, student, PHI, treeLayer, scatterTrees, flowerBed, flowerStrip, umbrella, grassPatches } from './kit.js';
import { TOWN_Y } from '../layout.js';

export function buildDetail(ctx, root) {
  const CX = 223, CZ = 0, W = px2w(CX, CZ), R = rng(0xD00D), A = new Acc(), Y = TOWN_Y;
  const rc = (a, b, c, d) => { const [x0, z0] = W(a, b), [x1, z1] = W(c, d); return [x0, z0, x1, z1]; };
  // đường đua kart (ảnh kiểm kê: x 620–1245, y 440–760) → hình chữ nhật bo góc
  const [tx0, tz0, tx1, tz1] = rc(622, 442, 1243, 758), rr = 9.7, TCX = (tx0 + tx1) / 2, TCZ = (tz0 + tz1) / 2, HA = (tx1 - tx0) / 2, HB = (tz1 - tz0) / 2;
  const onTrack = (x, z, m) => { const qx = Math.abs(x - TCX) - (HA - rr), qz = Math.abs(z - TCZ) - (HB - rr); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) < rr + m; };
  const P = makePlacer(ctx, [156, -35, 294, 38], [rc(420, 430, 610, 745), [156, -6.5, 287, -2.5], [156, 29.3, 287, 32.9], [164.5, -2.3, 195.5, 13.3], [164.5, 13.7, 195.5, 28.8], [157, -31.8, 202.5, -6.2], [252, -29.5, 284, -7.5]]);
  const infield = [TCX - HA + rr + 3, TCZ - HB + rr + 2, TCX + HA - rr - 3, TCZ + HB - rr - 2];
  // 1) khán đài màu Rubik ×2 (16 × 3 × 4) ở sân trong, quay mặt ra đoạn đua phía bắc; bảng điểm + 2 băng ghế cầu thủ
  const BZ = TCZ - HB + 9;
  for (const dx of [-9.5, 9.5]) { bleacher(A, TCX + dx - 2, Y, BZ, Math.PI); P.reserve(TCX + dx - 2, BZ, 8.5); }
  scoreboard(A, TCX - 17, Y, BZ + 9.4, Math.PI); P.reserve(TCX - 17, BZ + 9.4, 3);
  for (const dx of [12.5, 18.5]) { dugout(A, TCX + dx, Y, BZ + 9.4, Math.PI); P.reserve(TCX + dx, BZ + 9.4, 2.2); }
  // 2) cờ đuôi nheo ×20 quanh đường đua (cách mép ngoài 2,6 m, đều theo chu vi); 3) 15 cọc lốp (30 lốp) ở 4 khúc cua, sát mép đua
  const off = (m, t) => { const ro = rr + m, L = 2 * (2 * (HA - rr) + 2 * (HB - rr)) + 2 * Math.PI * ro; let s = ((t % 1) + 1) % 1 * L; const a = HA - rr, b = HB - rr, segs = [[2 * a, 0], [Math.PI * ro / 2, 1], [2 * b, 2], [Math.PI * ro / 2, 3], [2 * a, 4], [Math.PI * ro / 2, 5], [2 * b, 6], [Math.PI * ro / 2, 7]];
    for (const [l, k] of segs) { if (s > l) { s -= l; continue; } const u = s / l; switch (k) {
      case 0: return [TCX - a + 2 * a * u, TCZ - HB - m]; case 1: return [TCX + a + Math.sin(u * Math.PI / 2) * ro, TCZ - b - Math.cos(u * Math.PI / 2) * ro];
      case 2: return [TCX + HA + m, TCZ - b + 2 * b * u]; case 3: return [TCX + a + Math.cos(u * Math.PI / 2) * ro, TCZ + b + Math.sin(u * Math.PI / 2) * ro];
      case 4: return [TCX + a - 2 * a * u, TCZ + HB + m]; case 5: return [TCX - a - Math.sin(u * Math.PI / 2) * ro, TCZ + b + Math.cos(u * Math.PI / 2) * ro];
      case 6: return [TCX - HA - m, TCZ + b - 2 * b * u]; default: return [TCX - a - Math.cos(u * Math.PI / 2) * ro, TCZ - b - Math.sin(u * Math.PI / 2) * ro]; } }
    return [TCX, TCZ]; };
  let nf = 0; for (let k = 0; k < 40 && nf < 20; k++) { const [x, z] = off(2.6, k / 40); if (P.take(x, z, 0.35)) pennant(A, x, Y, z, nf++, R() * 0.5); }
  let nt = 0; for (let c = 0; c < 4; c++) for (let j = 0; j < 4 && nt < 15; j++) {
    const ang = (12 + j * 22) * Math.PI / 180;   // góc c: 0 trên-trái, 1 trên-phải, 2 dưới-phải, 3 dưới-trái
    const cx = TCX + (c === 0 || c === 3 ? -1 : 1) * (HA - rr), cz = TCZ + (c < 2 ? -1 : 1) * (HB - rr), ox = (c === 0 || c === 3 ? -1 : 1), oz = (c < 2 ? -1 : 1);
    const x = cx + ox * Math.sin(ang) * (rr + 0.9), z = cz + oz * Math.cos(ang) * (rr + 0.9);
    if (P.take(x, z, 0.5)) { tires(A, x, Y, z, 2); nt++; } }
  // 4) chậu hoa ×16 + cỏ chân tường ×40 theo mặt nhà; 5) học sinh ×6 ở khu lều + sân lát
  const d = wallDecor(P, A, R, Y, 16, 40);
  scan(P, R, [172, -24, 275, -6], 6, 0.7, (x, z, i) => student(A, x, Y, z, R() * 6.28, i), 300);
  // ===== vòng 2: vạch đỏ-trắng viền đua, bồn hoa, cỏ sáng, cây dày quanh đường đua =====
  const H = (x, z) => Math.max(ctx.terrain.heightAt(x, z), TOWN_Y - 0.15);
  const NK = Math.round((2 * (2 * (HA - rr) + 2 * (HB - rr)) + 2 * Math.PI * (rr + 0.3)) / 1.9);
  for (let i = 0; i < NK; i++) { const a = off(0.3, i / NK), b = off(0.3, (i + 0.4) / NK); A.pad((a[0] + b[0]) / 2, Y + 0.02, (a[1] + b[1]) / 2, 1.8, 0.45, i % 2 ? 'rubikR' : 'rubikW', Math.atan2(-(b[1] - a[1]), b[0] - a[0])); }
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const [dx, dz] of [[0, 0], [5.5, 0], [0, 5.5]]) { const x = TCX + sx * (HA - rr - 4 - dx), z = TCZ + sz * (HB - rr - 4 - dz); P.take2(x, z, 2.2) && flowerBed(A, x, Y, z, 1.5, nf + dx); }
  const inRoad = (x, z) => x < 286.5 && ((z > -6.5 && z < -2.5) || (z > 29.3 && z < 32.9));
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.25) / 16, [x, z] = off(4.3, t), [ax, az] = off(4.3, t - 0.005), [bx, bz] = off(4.3, t + 0.005);
    const ry = Math.atan2(-(bz - az), bx - ax);
    if (z < -2.5 && z > -6.5 && x < 286.5) { P.take2(x, -1.9, 0.9) && flowerStrip(A, x, Y, -1.9, 2.2, 0.75, 0, i); continue; }
    if (!inRoad(x, z) && P.take2(x, z, 1.5)) (i % 2 ? flowerBed(A, x, H(x, z), z, 1.25, i) : flowerStrip(A, x, H(x, z), z, 2.4, 1.2, ry, i));
  }
  for (let i = 0; i < 12; i++) { const [x, z] = off(5.4, (i + 0.5) / 12); !inRoad(x, z) && P.take2(x, z, 1.4) && umbrella(A, x, H(x, z), z, i); }
  const okT = (x, z) => !onTrack(x, z, 5.5) && ctx.terrain.heightAt(x, z) >= 0.7;
  grassPatches(A, P, R, [156, -35, 294, 38], 40, H, 2.8, 5.2);
  const T = scatterTrees(P, R, [217, -4, 294, 38], 45, 1.55, [2, 2, 0, 0, 1, 3, 4, 6], H, okT)
    .concat(scatterTrees(P, R, [156, -35, 294, 38], 60, 1.65, [2, 2, 0, 0, 1, 3, 4, 6], H, okT))
    .concat(scatterTrees(P, R, [217, -4, 294, 38], 25, 0.85, [5], H, okT))
    .concat(scatterTrees(P, R, [156, -35, 294, 38], 30, 0.85, [5], H, okT));
  return finish(root, 'D-detail', A, d.tufts, treeLayer(T, 'D', ctx), ctx);
}
