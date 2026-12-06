// detail/F.js — Công viên Safari: lớp chi tiết đợt 2 (concept F/chi-tiet.json). Khu = layout.js EXTRA F; mốc (a,c) tính từ tâm khu như zone-extra.js.
// Thêm: cụm cỏ xavan (Instanced) · 8 cây keo tán dẹt quanh hồ · 2 tháp quan sát gỗ cạnh đường jeep · hàng rào gỗ dọc đường · 12 đá tảng · 16 chậu hoa quanh chòi · rêu/cỏ chân chòi (Instanced).
// Bỏ: học sinh nhỏ (không hợp safari). Không collider mới.
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, tuftGeo, rock, acacia, fence, pot, thatchHut, bushCluster, grassPatches, wildflowerPatch } from './kit-n2.js';

const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5).getSpacedPoints(n).map(v => [v.x, v.z]);
const distTo = (P, x, z) => { let d = 1e9; for (const [a, b] of P) d = Math.min(d, Math.hypot(a - x, b - z)); return d; };

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'F').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, P = (a, c) => [cx + a, cz + c];
  // lối jeep + suối + hồ voi (cùng số liệu zone-extra.js): chỉ để tránh
  const trail = curve([[0, -52], [-6, -37], [8, -23], [22, -9], [12, 9], [-10, 17], [-30, 13], [-42, -1], [-40, -19], [-28, -31]].map(([a, c]) => P(a, c)), 80);
  const creek = curve([[-57, 39], [-30, 33], [-14, 23], [0, 15], [14, 23], [34, 33], [57, 29]].map(([a, c]) => P(a, c)), 70);
  const pond = P(34, -30), camp = P(-19, 0), huts = [[-20, -6, 2.4], [-12, 5, 2.8], [-27, 5, 2.2]].map(([a, c, r]) => [...P(a, c), r]);
  const watch = P(44, 26), gate = P(5.5, -49);
  const avoid = (x, z, r) => distTo(trail, x, z) < 2.4 + r || distTo(creek, x, z) < 3.8 + r || Math.hypot((x - pond[0]) / 12.2, (z - pond[1]) / 9.2) < 1 + r * 0.08 || Math.hypot(x - camp[0], z - camp[1]) < 4.2 + r || huts.some(([hx, hz, hr]) => Math.hypot(x - hx, z - hz) < hr + 0.5 + r) || Math.hypot(x - watch[0], z - watch[1]) < 2.8 + r || Math.hypot(x - gate[0], z - gate[1]) < 3.5 + r;
  const d = createDetail(ctx, 'F', 20261206, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, rnd, H } = d;
  const Y = (x, z) => H(x, z), flatY = ex.Y ?? Y(...camp) + 0.15;

  // 1) cây keo tán dẹt ×8 quanh hồ voi (cách mép hồ 4,2–6,8 m) — màu lá/gỗ PAL
  for (let i = 0; i < 8; i++) {
    const a0 = i / 8 * Math.PI * 2 + 0.3, rr = 1.0 + (i % 3) * 0.1;
    const p = d.spot(3.2, () => { const a = a0 + (rnd() - 0.5) * 0.5; return [pond[0] + Math.cos(a) * 13.5 * rr, pond[1] + Math.sin(a) * 10.5 * rr]; }, 30)
      || d.spot(3.2, () => P(d.r2(-50, 50), d.r2(-45, 45)), 60);
    if (p) acacia(b, p[0], Y(...p) - 0.05, p[1], 1.0 + (i % 3) * 0.08, i % 2 ? C.green : '#6aa443');
  }
  // 2) tháp quan sát gỗ ×2 cạnh đường jeep (2,6 × 6,8 × 2,6): 4 cột chéo, sàn, mái đỏ, thang
  let towers = 0;
  for (const i0 of [14, 58]) {
    for (let k = 0; k < 40 && towers < 2; k++) {
      const i = Math.min(trail.length - 2, i0 + k), [tx, tz] = trail[i], [ux, uz] = trail[i + 1], l = Math.hypot(ux - tx, uz - tz) || 1, nx = -(uz - tz) / l, nz = (ux - tx) / l;
      for (const s of [-1, 1]) {
        const x = tx + nx * s * 5.2, z = tz + nz * s * 5.2;
        if (!d.free(x, z, 2.6)) continue; d.claim(x, z, 2.6);
        const y = Y(x, z) - 0.05, ry = Math.atan2(-nx * s, -nz * s);
        b.group(x, y, z, ry, () => {
          for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cyl(0.1, 0.14, 6.0, u * 1.1, 0, v * 1.1, C.wood, 6, 0, -v * 0.06, u * 0.06);
          for (const h of [1.6, 3.4]) { b.box(2.4, 0.1, 0.1, 0, h, 1.12, C.woodD); b.box(2.4, 0.1, 0.1, 0, h, -1.12, C.woodD); b.box(0.1, 0.1, 2.4, 1.12, h, 0, C.woodD); b.box(0.1, 0.1, 2.4, -1.12, h, 0, C.woodD); }
          b.box(2.6, 0.18, 2.6, 0, 5.1, 0, C.wood); b.box(2.5, 0.5, 0.08, 0, 5.28, 1.25, C.woodD); b.box(2.5, 0.5, 0.08, 0, 5.28, -1.25, C.woodD);
          b.hip(3.4, 1.1, 3.4, 0, 5.9, 0, C.red); b.cyl(0.04, 0.04, 0.5, 0, 6.8, 0, C.woodD, 4);
          for (const s2 of [-0.4, 0.4]) b.box(0.07, 5.0, 0.07, s2, 0.1, 1.25, C.woodD, 0, -0.2);
          for (let r = 0; r < 8; r++) b.box(0.8, 0.05, 0.07, 0, 0.5 + r * 0.6, 1.3 - r * 0.07, C.woodD);
        });
        towers++; break;
      }
    }
  }
  // 3) hàng rào gỗ ×30 đoạn dọc đường jeep (cách tim 3,0 m, mỗi 2,6 m; chừa quanh cầu/hồ/suối)
  { let n = 0, acc = 0;
    for (let i = 4; i < trail.length - 2 && n < 30; i++) {
      const [tx, tz] = trail[i], [ux, uz] = trail[i + 1], l = Math.hypot(ux - tx, uz - tz); acc += l; if (acc < 2.6) continue; acc = 0;
      if (i > 28 && i < 62) continue;   // đoạn lòng chảo (ít người ngắm): chừa chỗ cho thú
      const nx = -(uz - tz) / (l || 1), nz = (ux - tx) / (l || 1), s = 1, x = tx + nx * s * 3.0, z = tz + nz * s * 3.0;
      if (!d.free(x, z, 0.5, true)) continue;
      fence(b, x, Y(x, z) - 0.03, z, Math.atan2(ux - tx, uz - tz) + Math.PI / 2, 2.6); n++;
    }
  }
  // 4) đá tảng ×12 ven hồ + đồng cỏ
  for (let i = 0; i < 12; i++) {
    const p = d.spot(1.5, i < 6 ? () => { const a = rnd() * Math.PI * 2; return [pond[0] + Math.cos(a) * d.r2(12.5, 17), pond[1] + Math.sin(a) * d.r2(9.5, 13)]; } : () => P(d.r2(-52, 52), d.r2(-47, 47)), 40);
    if (p) rock(b, p[0], Y(...p) - 0.1, p[1], d.r2(0.8, 1.35), i % 3 ? C.stone : C.rock, rnd() * 6);
  }
  // 5) chậu hoa đá ×16: quanh 3 chòi lá + bên lối bếp lửa
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    for (const [hx, hz, hr] of huts) for (let k = 0; k < 5 && n < 16; k++) {
      const a = Math.atan2(camp[1] - hz, camp[0] - hx) + (k - 2) * 0.62, x = hx + Math.cos(a) * (hr + 1.1), z = hz + Math.sin(a) * (hr + 1.1);
      if (!d.free(x, z, 0.4)) continue; d.claim(x, z, 0.4); pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]); n++;
    }
    for (let k = 0; n < 16 && k < 12; k++) { const a = k / 12 * Math.PI * 2, x = camp[0] + Math.cos(a) * 5.4, z = camp[1] + Math.sin(a) * 5.4; if (!d.free(x, z, 0.4)) continue; d.claim(x, z, 0.4); pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]); n++; }
  }
  // 6) cụm cỏ xavan ×80 (Instanced, vàng/cam) + rêu/cỏ chân chòi ×40 (Instanced, xanh)
  { const items = [], tcol = [C.yellow, C.orange, C.yellow, '#e0b13a'];
    for (let i = 0; i < 80; i++) { const p = d.spot(0.5, () => P(d.r2(-52, 52), d.r2(-47, 47)), 40); if (p) items.push({ x: p[0], y: Y(...p) - 0.02, z: p[1], s: d.r2(1.3, 2.0), ry: rnd() * 6.28, col: tcol[i % 4] }); }
    d.inst(tuftGeo(), items, 1.8);
    const moss = [];
    for (let i = 0; i < 40; i++) { const [hx, hz, hr] = huts[i % 3], a = rnd() * Math.PI * 2, x = hx + Math.cos(a) * (hr + 0.7 + rnd() * 1.4), z = hz + Math.sin(a) * (hr + 0.7 + rnd() * 1.4); if (d.free(x, z, 0.3)) { d.claim(x, z, 0.3); moss.push({ x, y: Y(x, z) - 0.02, z, s: d.r2(1.2, 1.8), ry: rnd() * 6.28, col: i % 2 ? C.green : C.greenL }); } }
    d.inst(tuftGeo(), moss, 1.8);
  }
  // ===== VÒNG 2 =====
  const gy = flatY + 0.045;
  // vệt bánh xe jeep: 2 vệt sẫm dọc đường mòn (cách tim ±0,9 m)
  for (let i = 3; i < trail.length - 1; i++) { const [tx, tz] = trail[i], [ux, uz] = trail[i + 1], l = Math.hypot(ux - tx, uz - tz) || 1, nx = -(uz - tz) / l, nz = (ux - tx) / l, ry = Math.atan2(ux - tx, uz - tz);
    for (const s of [-1, 1]) b.box(0.28, 0.03, l + 0.06, (tx + ux) / 2 + nx * s * 0.9, gy, (tz + uz) / 2 + nz * s * 0.9, '#9a7f55', ry); }
  // hồ nước: viền đá ×16 sát mép + lau sậy ×12 cụm
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = pond[0] + Math.cos(a) * 11.6, z = pond[1] + Math.sin(a) * 8.6; rock(b, x, Y(x, z) - 0.1, z, d.r2(0.55, 0.9), i % 2 ? C.stone : C.rock, rnd() * 6); }
  for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, rr = d.r2(0.8, 0.95), x = pond[0] + Math.cos(a) * 10 * rr, z = pond[1] + Math.sin(a) * 7.4 * rr; for (let k = 0; k < 4; k++) { const kx = x + (k - 1.5) * 0.12, h = d.r2(1.2, 1.9); b.cyl(0.02, 0.03, h, kx, Y(x, z), z + (k % 2) * 0.1, C.greenL, 4, 0, 0.06 * (k - 1.5), 0); b.cyl(0.06, 0.06, 0.28, kx, Y(x, z) + h - 0.1, z + (k % 2) * 0.1, C.woodD, 5); } }
  // thêm chòi lá ×2 gần bếp lửa, bụi cây thấp ×30, cỏ vàng/cam dày thêm ×180 (Instanced)
  for (let k = 0, n = 0; k < 60 && n < 2; k++) { const p = d.spot(3.2, () => [camp[0] + d.r2(-14, 14), camp[1] + d.r2(-12, 12)], 1); if (p) { thatchHut(b, p[0], Y(...p) - 0.05, p[1], 2.2, Math.atan2(camp[0] - p[0], camp[1] - p[1])); n++; } }
  for (let i = 0, n = 0; i < 200 && n < 30; i++) { const p = d.spot(1.0, () => P(d.r2(-52, 52), d.r2(-47, 47)), 1); if (p) { b.ball(0.7, p[0], Y(...p) + 0.25, p[1], i % 2 ? C.green : C.greenD, 1.3, 0.7, 1.1); n++; } }
  // ===== VÒNG 3: nâng mật độ nhìn từ trên cao =====
  // mảng cỏ xavan sáng/vàng lớn (pads, không va chạm) + thảm hoa dại xavan ×10
  grassPatches(d, () => P(d.r2(-51, 51), d.r2(-46, 46)), 32, 2.7, 5.1, [C.meadow, '#c9d77a', C.greenL, '#b8cc68'], flatY);
  for (let i = 0, n = 0; i < 140 && n < 10; i++) {
    const p = d.spot(2.1, () => P(d.r2(-49, 49), d.r2(-44, 44)), 1);
    if (p) { wildflowerPatch(d, p[0], p[1], d.r2(1.6, 2.2), [C.yellow, C.orange, C.flowerRed, C.white], flatY); n++; }
  }
  // thêm 12 cây keo tán dẹt rộng khắp đồng cỏ + 20 cụm bụi lớn
  for (let i = 0, n = 0; i < 240 && n < 12; i++) {
    const p = d.spot(3.4, () => P(d.r2(-49, 49), d.r2(-44, 44)), 1);
    if (p) { acacia(b, p[0], Y(...p) - 0.05, p[1], d.r2(1.08, 1.42), n % 2 ? '#6aa443' : C.green); n++; }
  }
  for (let i = 0, n = 0; i < 240 && n < 20; i++) {
    const p = d.spot(1.4, () => P(d.r2(-50, 50), d.r2(-45, 45)), 1);
    if (p) { bushCluster(b, p[0], Y(...p) - 0.04, p[1], d.r2(1.0, 1.45), n % 2 ? C.green : C.greenD, C.greenL, n % 3 === 0 ? C.yellow : null); n++; }
  }
  { const items = [], tcol = [C.yellow, C.orange, C.yellow, '#e0b13a', C.orange, C.greenL];
    for (let i = 0; i < 550 && items.length < 220; i++) { const p = d.spot(0.45, () => P(d.r2(-53, 53), d.r2(-48, 48)), 1); if (p) items.push({ x: p[0], y: Y(...p) - 0.02, z: p[1], s: d.r2(1.4, 2.2), ry: rnd() * 6.28, col: tcol[i % 6] }); }
    d.inst(tuftGeo(), items, 1.8); }
  return d.finish(root);
}
