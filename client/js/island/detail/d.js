// detail/d.js — Lớp chi tiết khu D "Thể thao & Rubik Kart" (đợt 2, vòng 2). Group 'D-detail', userData.detail = true.
// Thêm: khán đài màu Rubik ×2 (đặt thoáng, không đè xe kart), cờ đuôi nheo ×20, cọc lốp chồng màu ở khúc cua, bảng điểm,
// băng ghế cầu thủ ×2, chậu hoa ×16, cỏ chân tường ×40, học sinh ×6 + mở rộng d-plus.js (áo mặt tiền nhà, cờ caro, nền lát, cây tự nhiên).
import { Acc, px2w, rng, makePlacer, scan, wallDecor, finish, pennant, bleacher, scoreboard, dugout, student, umbrella } from './kit.js';
import { enhanceD, rubikTires } from './d-plus.js';
import { TOWN_Y } from '../layout.js';

export function buildDetail(ctx, root) {
  const CX = 223, CZ = 0, W = px2w(CX, CZ), R = rng(0xD00D), A = new Acc(), Y = TOWN_Y;
  const rc = (a, b, c, d) => { const [x0, z0] = W(a, b), [x1, z1] = W(c, d); return [x0, z0, x1, z1]; };
  // đường đua kart (ảnh kiểm kê: x 620–1245, y 440–760) → hình chữ nhật bo góc
  const [tx0, tz0, tx1, tz1] = rc(622, 442, 1243, 758), rr = 9.7, TCX = (tx0 + tx1) / 2, TCZ = (tz0 + tz1) / 2, HA = (tx1 - tx0) / 2, HB = (tz1 - tz0) / 2;
  const P = makePlacer(ctx, [158, -33, 288, 36], [rc(420, 430, 610, 745)]);
  // 1) khán đài màu Rubik ×2: đặt phía đông pit (không đè 5 xe kart) và mép nam đường đua, quay mặt vào đường đua
  const BZ = TCZ - HB + 9;
  bleacher(A, 268.5, Y, 9.5, Math.PI); P.reserve(268.5, 9.5, 8.5);
  bleacher(A, 244.0, Y, TCZ + HB + 3.4, Math.PI); P.reserve(244.0, TCZ + HB + 3.4, 8.5);
  scoreboard(A, TCX - 17, Y, BZ + 9.4, Math.PI); P.reserve(TCX - 17, BZ + 9.4, 3);
  for (const dx of [12.5, 18.5]) { dugout(A, TCX + dx, Y, BZ + 9.4, Math.PI); P.reserve(TCX + dx, BZ + 9.4, 2.2); }
  // 2) cờ đuôi nheo ×20 quanh đường đua (cách mép ngoài 2,6 m, đều theo chu vi); 3) cọc lốp chồng màu ở 4 khúc cua
  const off = (m, t) => { const ro = rr + m, L = 2 * (2 * (HA - rr) + 2 * (HB - rr)) + 2 * Math.PI * ro; let s = ((t % 1) + 1) % 1 * L; const a = HA - rr, b = HB - rr, segs = [[2 * a, 0], [Math.PI * ro / 2, 1], [2 * b, 2], [Math.PI * ro / 2, 3], [2 * a, 4], [Math.PI * ro / 2, 5], [2 * b, 6], [Math.PI * ro / 2, 7]];
    for (const [l, k] of segs) { if (s > l) { s -= l; continue; } const u = s / l; switch (k) {
      case 0: return [TCX - a + 2 * a * u, TCZ - HB - m]; case 1: return [TCX + a + Math.sin(u * Math.PI / 2) * ro, TCZ - b - Math.cos(u * Math.PI / 2) * ro];
      case 2: return [TCX + HA + m, TCZ - b + 2 * b * u]; case 3: return [TCX + a + Math.cos(u * Math.PI / 2) * ro, TCZ + b + Math.sin(u * Math.PI / 2) * ro];
      case 4: return [TCX + a - 2 * a * u, TCZ + HB + m]; case 5: return [TCX - a - Math.sin(u * Math.PI / 2) * ro, TCZ + b + Math.cos(u * Math.PI / 2) * ro];
      case 6: return [TCX - HA - m, TCZ + b - 2 * b * u]; default: return [TCX - a - Math.cos(u * Math.PI / 2) * ro, TCZ - b - Math.sin(u * Math.PI / 2) * ro]; } }
    return [TCX, TCZ]; };
  let nf = 0; for (let k = 0; k < 40 && nf < 20; k++) { const [x, z] = off(2.6, k / 40); if (P.take(x, z, 0.35)) pennant(A, x, Y, z, nf++, R() * 0.5); }
  let nt = 0; for (let c = 0; c < 4; c++) for (let j = 0; j < 4 && nt < 15; j++) {
    const ang = (12 + j * 22) * Math.PI / 180;
    const cx = TCX + (c === 0 || c === 3 ? -1 : 1) * (HA - rr), cz = TCZ + (c < 2 ? -1 : 1) * (HB - rr), ox = (c === 0 || c === 3 ? -1 : 1), oz = (c < 2 ? -1 : 1);
    const x = cx + ox * Math.sin(ang) * (rr + 0.9), z = cz + oz * Math.cos(ang) * (rr + 0.9);
    if (P.take(x, z, 0.5)) { rubikTires(A, x, Y, z, 3 + (nt % 2), nt); nt++; } }
  // 4) chậu hoa ×16 + cỏ chân tường ×40 theo mặt nhà; 5) học sinh ×6 ở khu lều + sân lát; ô dù ở các góc ngoài đường đua
  const d = wallDecor(P, A, R, Y, 16, 40);
  scan(P, R, [172, -24, 275, -6], 6, 0.7, (x, z, i) => student(A, x, Y, z, R() * 6.28, i), 300);
  // ===== vòng 2 nâng mật độ + áo mặt tiền (d-plus.js) =====
  const H = (x, z) => Math.max(ctx.terrain.heightAt(x, z), TOWN_Y - 0.15);
  const NK = Math.round((2 * (2 * (HA - rr) + 2 * (HB - rr)) + 2 * Math.PI * (rr + 0.3)) / 1.9);
  for (let i = 0; i < NK; i++) { const a = off(0.3, i / NK), b = off(0.3, (i + 0.4) / NK); A.pad((a[0] + b[0]) / 2, Y + 0.02, (a[1] + b[1]) / 2, 1.8, 0.45, i % 2 ? 'rubikR' : 'rubikW', Math.atan2(-(b[1] - a[1]), b[0] - a[0])); }
  for (let i = 0; i < 4; i++) { const [x, z] = off(5.2, (i + 0.5) / 4); if (z > 4 && Math.hypot(x - 223, z) > 5.5 && P.take2(x, z, 1.6)) umbrella(A, x, Y, z, i); }
  const plus = enhanceD(ctx, A, P, R, Y, H, { TCX, TCZ, HA, HB, rr, off }, nf);
  return finish(root, 'D-detail', A, d.tufts.concat(plus.tufts), plus.trees, ctx);
}
