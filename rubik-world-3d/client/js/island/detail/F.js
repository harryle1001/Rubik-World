// detail/F.js — Công viên Safari: lớp chi tiết đợt 2 (concept F/chi-tiet.json). Khu = layout.js EXTRA F; mốc (a,c) tính từ tâm khu như zone-extra.js.
// Thêm: tháp quan sát gỗ cạnh đường jeep · hàng rào gỗ hai bên đường · đá xám ấm · chậu hoa quanh chòi · rêu chân chòi · nền xavan & keo tán dẹt (F-plus.js).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { PAL } from '../standard.js';
import { createDetail, C, pot } from './kit-n2.js';
import { addFPlus, savannaAcacia, warmRock, savannaFence } from './F-plus.js';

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
  const Y = (x, z) => Math.max(H(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 99) : (ex.Y ?? H(x, z)));

  // 1) cây keo tán dẹt đa tầng ×8 quanh hồ voi — màu lá xavan (xanh ô-liu / cỏ khô), không dùng kẹo mút đỏ/cam
  const acaciaCols = [
    [PAL.leaf.hex, PAL.grass.hex, PAL.meadow.hex],
    [PAL.leafD.hex, PAL.leaf.hex, PAL.grass.hex],
  ];
  for (let i = 0; i < 8; i++) {
    const a0 = i / 8 * Math.PI * 2 + 0.3, rr = 1.0 + (i % 3) * 0.1;
    const p = d.spot(3.2, () => { const a = a0 + (rnd() - 0.5) * 0.5; return [pond[0] + Math.cos(a) * 13.5 * rr, pond[1] + Math.sin(a) * 10.5 * rr]; }, 30)
      || d.spot(3.2, () => P(d.r2(-50, 50), d.r2(-45, 45)), 60);
    if (p) {
      savannaAcacia(b, p[0], Y(...p) - 0.05, p[1], 1.0 + (i % 3) * 0.08, acaciaCols[i % 2], rnd() * 6.28);
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: 0.45 });
    }
  }

  // 2) tháp quan sát gỗ ×2 cạnh đường jeep (vị trí nền xa hài hoà concept, mái ngói PAL.roof & PAL.flowerYellow)
  let towers = 0;
  for (const i0 of [4, 62]) {
    for (let k = 0; k < 40 && towers < 2; k++) {
      const i = Math.min(trail.length - 2, i0 + k), [tx, tz] = trail[i], [ux, uz] = trail[i + 1], l = Math.hypot(ux - tx, uz - tz) || 1, nx = -(uz - tz) / l, nz = (ux - tx) / l;
      for (const s of [-1, 1]) {
        const x = tx + nx * s * 5.2, z = tz + nz * s * 5.2;
        if (!d.free(x, z, 2.6)) continue; d.claim(x, z, 2.6);
        const y = Y(x, z) - 0.05, ry = Math.atan2(-nx * s, -nz * s);
        const roofCol = towers === 0 ? PAL.roof.hex : PAL.flowerYellow.hex;
        b.group(x, y, z, ry, () => {
          for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cyl(0.1, 0.14, 6.0, u * 1.1, 0, v * 1.1, C.wood, 6, 0, -v * 0.06, u * 0.06);
          for (const h of [1.6, 3.4]) { b.box(2.4, 0.1, 0.1, 0, h, 1.12, C.woodD); b.box(2.4, 0.1, 0.1, 0, h, -1.12, C.woodD); b.box(0.1, 0.1, 2.4, 1.12, h, 0, C.woodD); b.box(0.1, 0.1, 2.4, -1.12, h, 0, C.woodD); }
          b.box(2.6, 0.18, 2.6, 0, 5.1, 0, C.wood); b.box(2.5, 0.5, 0.08, 0, 5.28, 1.25, C.woodD); b.box(2.5, 0.5, 0.08, 0, 5.28, -1.25, C.woodD);
          b.hip(3.4, 1.1, 3.4, 0, 5.9, 0, roofCol); b.cyl(0.04, 0.04, 0.5, 0, 6.8, 0, C.woodD, 4);
          for (const s2 of [-0.4, 0.4]) b.box(0.07, 5.0, 0.07, s2, 0.1, 1.25, C.woodD, 0, -0.2);
          for (let r = 0; r < 8; r++) b.box(0.8, 0.05, 0.07, 0, 0.5 + r * 0.6, 1.3 - r * 0.07, C.woodD);
        });
        if (ctx && ctx.boxes && (ctx.qualityLevel || 0) < 2) ctx.boxes.push({ x0: x - 1.45, x1: x + 1.45, z0: z - 1.45, z1: z + 1.45, top: y + 5.3 });
        towers++; break;
      }
    }
  }

  // 3) hàng rào gỗ dọc hai bên đường jeep (bên phải + bên trái, chừa lối vào trại, cầu, hồ)
  for (const side of [1, -1]) {
    let n = 0, acc = 0;
    for (let i = 4; i < trail.length - 2 && n < 24; i++) {
      const [tx, tz] = trail[i], [ux, uz] = trail[i + 1], l = Math.hypot(ux - tx, uz - tz); acc += l; if (acc < 2.75) continue; acc = 0;
      if (side === 1 && i > 28 && i < 58) continue;
      if (side === -1 && i > 42 && i < 60) continue;
      const nx = -(uz - tz) / (l || 1), nz = (ux - tx) / (l || 1), x = tx + nx * side * 2.95, z = tz + nz * side * 2.95;
      if (distTo(creek, x, z) < 4.5 || !d.free(x, z, 0.45, true)) continue;
      const ry = Math.atan2(ux - tx, uz - tz) + Math.PI / 2;
      savannaFence(b, x, Y(x, z) - 0.03, z, ry, 2.55, ctx); n++;
    }
  }

  // 4) đá tảng xám ấm ×12 ven hồ + đồng cỏ (KHÔNG dùng đá tím PAL.rockSea)
  for (let i = 0; i < 12; i++) {
    const p = d.spot(1.5, i < 6 ? () => { const a = rnd() * Math.PI * 2; return [pond[0] + Math.cos(a) * d.r2(12.5, 17), pond[1] + Math.sin(a) * d.r2(9.5, 13)]; } : () => P(d.r2(-52, 52), d.r2(-47, 47)), 40);
    if (p) {
      const sc = d.r2(0.8, 1.35);
      warmRock(b, p[0], Y(...p) - 0.1, p[1], sc, i % 3 ? PAL.rock.hex : PAL.stoneWarm.hex, rnd() * 6);
      if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x: p[0], z: p[1], r: sc * 1.15 });
    }
  }

  // 5) chậu hoa đá ×16 quanh 3 chòi lá + bên lối bếp lửa
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    for (const [hx, hz, hr] of huts) for (let k = 0; k < 5 && n < 16; k++) {
      const a = Math.atan2(camp[1] - hz, camp[0] - hx) + (k - 2) * 0.62, x = hx + Math.cos(a) * (hr + 1.1), z = hz + Math.sin(a) * (hr + 1.1);
      if (!d.free(x, z, 0.4)) continue; d.claim(x, z, 0.4); pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]); n++;
    }
    for (let k = 0; n < 16 && k < 12; k++) { const a = k / 12 * Math.PI * 2, x = camp[0] + Math.cos(a) * 5.4, z = camp[1] + Math.sin(a) * 5.4; if (!d.free(x, z, 0.4)) continue; d.claim(x, z, 0.4); pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]); n++; }
  }
  // 6) hồ nước: viền đá xám ấm ×16 sát mép + lau sậy ×12 cụm
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, x = pond[0] + Math.cos(a) * 11.6, z = pond[1] + Math.sin(a) * 8.6;
    warmRock(b, x, Y(x, z) - 0.1, z, d.r2(0.55, 0.9), i % 2 ? PAL.stoneWarm.hex : PAL.rock.hex, rnd() * 6);
  }
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2, rr = d.r2(0.8, 0.95), x = pond[0] + Math.cos(a) * 10 * rr, z = pond[1] + Math.sin(a) * 7.4 * rr;
    for (let k = 0; k < 4; k++) { const kx = x + (k - 1.5) * 0.12, h = d.r2(1.2, 1.9); b.cyl(0.02, 0.03, h, kx, Y(x, z), z + (k % 2) * 0.1, C.greenL, 4, 0, 0.06 * (k - 1.5), 0); b.cyl(0.06, 0.06, 0.28, kx, Y(x, z) + h - 0.1, z + (k % 2) * 0.1, C.woodD, 5); }
  }

  // 7) bụi cây thấp (màu ô-liu xavan tự nhiên; giữ nguyên 3 chòi trại gốc theo concept)
  for (let i = 0, n = 0; i < 160 && n < 22; i++) { const p = d.spot(1.0, () => P(d.r2(-52, 52), d.r2(-47, 47)), 1); if (p) { b.ball(0.65, p[0], Y(...p) + 0.22, p[1], i % 2 ? PAL.leaf.hex : PAL.leafD.hex, 1.25, 0.65, 1.05); n++; } }

  // 8) Nền xavan vàng khô/nâu đất, vệt bánh xe, keo tán dẹt, đá xám ấm & cỏ Instanced gộp (F-plus.js)
  addFPlus(ctx, d, { R, P, GY: Y, trail, creek, pond, camp, huts });
  return d.finish(root);
}
