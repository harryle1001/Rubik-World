// detail/zen.js — Rừng Thiền (cùng nền đất với khu I, khung đền TF): lớp chi tiết đợt 2 (concept zen/chi-tiet.json).
// Thêm: 10 khóm tre · 2 cổng torii xếp khối Rubik ở đầu lối vào · cá koi trong hồ sen · 16 đá kê bước từ lối vào tới đền · 8 chậu hoa đá · cỏ chân ×40 (Instanced) · 3 học sinh nhỏ.
// Bỏ: sân sỏi cào (mục "vật liệu": đã có vườn đá cát cào); hồ cá koi riêng (dùng hồ sen sẵn có, thả koi vào đó).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { zenNoPlant } from '../zone-zen.js';
<<<<<<< HEAD
import { createDetail, C, TF, tuftGeo, fernGeo, pot, kid, rubikTorii, stoneLamp, bunting, bambooClump, roundTree, pineTree, bushCluster, grassPatches, wildflowerPatch } from './kit-n2.js';
=======
import { createDetail, C, TF, tuftGeo, fernGeo, pot, kid, rubikTorii, stoneLamp, bunting } from './kit-n2.js';
import { addZenPlus } from './zen-plus.js';
>>>>>>> antigravity/20261206-204757-thi-cong-rubik-3d-dot2-mat-do-zd-gpu

// lối đá vòng quanh đền (u,v) — cùng số liệu zone-zen.js, chỉ để tránh
const PATH = [[-5, 13], [-10, 13.5], [-15, 13], [-20, 16], [-26, 20], [-33, 19], [-36, 12], [-33, 4], [-30, -1], [-25, -8], [-19, -13], [-12, -18], [-5, -19], [0, -17.5], [6, -18], [13, -17], [19, -13], [22, -7], [21, -2], [20, 3], [16, 8], [10, 12], [5, 13]];
const PATHP = new THREE.CatmullRomCurve3(PATH.map(([u, v]) => new THREE.Vector3(u, 0, v)), false, 'centripetal').getSpacedPoints(120).map(p => [p.x, p.z]);
const POND = { u: 13, v: -6, ru: 4.6, rv: 7 }, PAV = { u: -30, v: 15 };
const dPath = (u, v) => { let m = 1e9; for (const [a, c] of PATHP) m = Math.min(m, Math.hypot(a - u, c - v)); return m; };

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'I').r, { W } = TF;
  const avoid = (x, z, r) => { const [u, v] = TF.L(x, z);
    return zenNoPlant(x, z, r) || dPath(u, v) < 1.6 + r || (Math.abs(u) < 6.6 + r && v > -10 - r && v < 3.2 + r) || (Math.abs(u) < 2.4 + r && v > 3 && v < 20) || ((u - 27) ** 2 + (v + 1.6) ** 2 < (3 + r) ** 2); };
  const d = createDetail(ctx, 'zen', 20261210, { zone: R, avoid }), { b, rnd, H } = d, Hu = (u, v) => H(...W(u, v));
  const place = (u, v, r, fn) => { const [x, z] = W(u, v); if (!d.free(x, z, r)) return false; d.claim(x, z, r); fn(x, z); return true; };

  // 1) khóm tre ×10 (cao ~4,2 m): 6 thân vàng/xanh xen kẽ có đốt + chùm lá; ven lối và quanh hồ sen
  { let n = 0; const spots = [[8, 5], [18, 5], [26, -12], [18, -14], [8, -12], [-8, -22], [-24, -16], [-33, -6], [-26, 8], [-9, 17], [-14, 20], [22, 14], [-20, 4], [10, -24]];
    for (const [u, v] of spots) if (n < 10 && place(u, v, 1.1, (x, z) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4 + u, rr = 0.15 + 0.5 * Math.sqrt(i / 6), bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr, y = H(bx, bz) - 0.05, h = 3.6 + (i % 3) * 0.6, col = i % 2 ? C.yellow : C.green, lean = 0.07 * ((i % 3) - 1);
        b.cyl(0.055, 0.075, h, bx, y, bz, col, 5, 0, lean, -lean);
        for (let k = 1; k < 5; k++) b.cyl(0.08, 0.08, 0.05, bx + lean * k * h / 5, y + k * h / 5, bz - lean * k * h / 5, C.greenD, 5);
        b.ball(0.3, bx + lean * h, y + h, bz - lean * h, C.green, 1.4, 0.8, 1.4);
      }
      n++;
      ctx.colliders.push({ x, z, r: 0.85 });
    })) { /* đã đặt */ }
  }
  // 2) cổng torii màu Rubik ở đầu lối vào (v = 18,6; cổng chính lớn trước đền dựng trong zen-plus.js)
  { const [x, z] = W(0, 18.6); rubikTorii(b, x, H(x, z) - 0.05, z, TF.rot); d.claim(x, z, 2.2); }
  // 3) cá koi ×8 trong hồ sen (cam/trắng/đỏ): thân + đuôi nhỏ, nổi sát mặt nước
  { const pondY = (() => { let m = 1e9; for (let a = 0; a < 6.28; a += 0.3) m = Math.min(m, Hu(POND.u + Math.cos(a) * POND.ru, POND.v + Math.sin(a) * POND.rv)); return Math.max(m, Hu(POND.u, POND.v)) + 0.22; })(), cols = [C.orange, C.white, C.red, C.orange];
    for (let i = 0; i < 8; i++) { const a = i * 2.4 + 0.5, rr = 0.25 + 0.55 * ((i * 0.37) % 1), u = POND.u + Math.cos(a) * POND.ru * rr, v = POND.v + Math.sin(a) * POND.rv * rr, [x, z] = W(u, v), ry = a + Math.PI / 2 + TF.rot;
      b.group(x, pondY + 0.03, z, ry, () => { b.ball(0.2, 0, 0.0, 0, cols[i % 4], 0.7, 0.35, 1.7); b.push(new THREE.ConeGeometry(0.13, 0.32, 3), cols[(i + 1) % 4], 0, 0, -0.4, 0, Math.PI / 2, 0, 0.5, 1, 1); b.ball(0.05, 0, 0.06, 0.28, C.iron); });
    }
  }
  // 4) đá kê bước ×16 (0,6 × 0,1 × 0,6) từ đường vào lên tới bậc đền, bước so le trái/phải
  { let n = 0; for (let i = 0; i < 16; i++) { const v = 4.4 + i * 0.82 + (i > 7 ? 0.8 : 0), u = (i % 2 ? 0.7 : -0.7) * (1 - 0.35 * Math.abs(Math.sin(i * 0.9))), [x, z] = W(u, v);
    if (d.free(x, z, 0.3, true) || Math.abs(u) < 1.6) { b.push(new THREE.CylinderGeometry(0.34, 0.37, 0.12, 7), C.stone, x, H(x, z) + 0.01, z, i * 0.7, 0, 0, 1, 1, 0.9); n++; } } }
  // 5) chậu hoa đá ×8: quanh đình nghỉ (u −30, v 15) và chuông đồng
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
<<<<<<< HEAD
    for (let i = 0; i < 12 && n < 8; i++) { const a = i / 12 * Math.PI * 2 + 0.3; if (place(PAV.u + Math.cos(a) * 5.4, PAV.v + Math.sin(a) * 5.4, 0.4, (x, z) => pot(b, x, H(x, z) - 0.02, z, cols[n % 4]))) n++; } }
  // 6) cỏ/rêu chân ×60 (Instanced, itemR = 1.8): mép lối đá, quanh tre và chân đình
  { const items = []; for (let i = 0; i < 220 && items.length < 60; i++) { const k = Math.floor(rnd() * PATHP.length), [pu, pv] = PATHP[k], a = rnd() * 6.28, [x, z] = W(pu + Math.cos(a) * 1.9, pv + Math.sin(a) * 1.9); if (d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.3, 2.0), ry: rnd() * 6.28, col: i % 2 ? C.green : C.greenL }); } }
    d.inst(tuftGeo(), items, 1.8); }
=======
    for (let i = 0; i < 12 && n < 8; i++) { const a = i / 12 * Math.PI * 2 + 0.3; if (place(PAV.u + Math.cos(a) * 5.4, PAV.v + Math.sin(a) * 5.4, 0.4, (x, z) => { pot(b, x, H(x, z) - 0.02, z, cols[n % 4]); ctx.colliders.push({ x, z, r: 0.4 }); })) n++; } }
  // 6) cỏ/rêu chân ×40 (Instanced): mép lối đá, quanh tre và chân đình
  { const items = []; for (let i = 0; i < 160 && items.length < 40; i++) { const k = Math.floor(rnd() * PATHP.length), [pu, pv] = PATHP[k], a = rnd() * 6.28, [x, z] = W(pu + Math.cos(a) * 1.7, pv + Math.sin(a) * 1.7); if (d.free(x, z, 0.3)) { d.claim(x, z, 0.3); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.9, 1.4), ry: rnd() * 6.28, col: i % 2 ? C.green : C.greenL }); } }
    d.inst(tuftGeo(), items, 1.7); }
>>>>>>> antigravity/20261206-204757-thi-cong-rubik-3d-dot2-mat-do-zd-gpu
  // 7) học sinh nhỏ ×3 ngồi/đứng cạnh chỗ thiền
  { const cols = [C.red, C.blue, C.yellow]; let n = 0; for (const [u, v] of [[-13.5, 8], [-28, 17.5], [10.8, -11.5]]) place(u, v, 0.6, (x, z) => { kid(b, x, H(x, z), z, rnd() * 6.28, cols[n++ % 3]); ctx.colliders.push({ x, z, r: 0.45 }); }); }
  // ===== VÒNG 2: mật độ =====
<<<<<<< HEAD
  // lồng đèn trụ ×8 dọc lối vào + dây lồng đèn giữa 2 torii + rêu/dương xỉ ×140 + tre thêm ×14 khóm
  { let n = 0; for (let k = 0; k < 14 && n < 8; k++) { const v = 5 + k * 1.9, u = (k % 2 ? 1 : -1) * 3.0; place(u, v, 0.5, (x, z) => { stoneLamp(b, x, H(x, z) - 0.04, z, C.cream); n++; }); } }
  { const [xa, za] = W(-1.5, 10.6), [xb, zb] = W(1.5, 10.6); bunting(b, xa, za, xb, zb, H(xa, za) + 3.7, ['#ff8a2b', C.red, C.yellow], 6); }
  for (const [bu, bv] of [[-22, 16], [-18, 22], [24, 8], [26, 2], [22, -10], [16, -18], [-16, -18], [-28, -4]]) {
    place(bu, bv, 1.3, (x, z) => bambooClump(b, H, x, z, 7, 4.2));
  }
  for (let i = 0, n = 0; i < 120 && n < 8; i++) { const p = d.spot(1.3, () => W(d.r2(-34, 34), d.r2(-24, 24)), 1); if (!p || H(p[0], p[1]) < 0.8) continue; n++; bambooClump(b, H, p[0], p[1], 7, 4.0); }
  // mảng cỏ rêu/đồng cỏ lớn (pads, bám địa hình) + thảm hoa dại ×8
  grassPatches(d, () => W(d.r2(-36, 32), d.r2(-25, 25)), 24, 2.5, 4.5, [C.green, C.greenL, C.forest, C.meadow]);
  for (let i = 0, n = 0; i < 120 && n < 8; i++) {
    const p = d.spot(1.9, () => W(d.r2(-30, 28), d.r2(-22, 22)), 1);
    if (p && H(p[0], p[1]) > 0.9) { wildflowerPatch(d, p[0], p[1], d.r2(1.4, 2.0), [C.flowerPink, C.white, C.yellow, C.flowerRed]); n++; }
  }
  // cây lá thu (vàng/cam/đỏ/hồng/xanh) ×10 + thông ×8 + cụm bụi ×10 trên các sườn đồi
  { const zenCols = [C.yellow, C.orange, '#d8463a', C.flowerPink, C.greenD];
    for (let i = 0, n = 0; i < 200 && n < 10; i++) {
      const p = d.spot(2.6, () => W(d.r2(-37, 35), d.r2(-27, 27)), 1);
      if (p && H(p[0], p[1]) > 1.0) { const c1 = zenCols[n % 5]; roundTree(b, p[0], H(p[0], p[1]) - 0.08, p[1], d.r2(1.05, 1.45), c1, n % 2 ? c1 : C.greenL); n++; }
    }
    for (let i = 0, n = 0; i < 200 && n < 8; i++) {
      const p = d.spot(2.6, () => W(d.r2(-37, 35), d.r2(-27, 27)), 1);
      if (p && H(p[0], p[1]) > 1.0) { pineTree(b, p[0], H(p[0], p[1]) - 0.08, p[1], d.r2(1.05, 1.5), n % 2 ? C.greenD : C.forest, C.green); n++; }
    }
    for (let i = 0, n = 0; i < 160 && n < 10; i++) {
      const p = d.spot(1.4, () => W(d.r2(-34, 30), d.r2(-24, 24)), 1);
      if (p && H(p[0], p[1]) > 0.9) { bushCluster(b, p[0], H(p[0], p[1]) - 0.05, p[1], d.r2(0.95, 1.35), n % 2 ? C.green : C.greenD, C.greenL, n % 3 === 0 ? C.flowerPink : null); n++; }
    }
  }
  { const items = []; for (let i = 0; i < 700 && items.length < 140; i++) { const [x, z] = W(d.r2(-36, 30), d.r2(-24, 24)); if (H(x, z) > 0.8 && d.free(x, z, 0.4)) { d.claim(x, z, 0.4); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.3, 2.1), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } } d.inst(fernGeo(), items, 1.8); }
=======
  // lồng đèn trụ ×8 dọc lối vào + rêu/dương xỉ ×80 (tre gộp hết vào InstancedMesh trong zen-plus.js để giảm tam giác)
  { let n = 0; for (let k = 0; k < 14 && n < 8; k++) { const v = 5 + k * 1.9, u = (k % 2 ? 1 : -1) * 3.0; place(u, v, 0.5, (x, z) => { stoneLamp(b, x, H(x, z) - 0.04, z, C.cream); ctx.colliders.push({ x, z, r: 0.45 }); n++; }); } }
  { const items = []; for (let i = 0; i < 450 && items.length < 80; i++) { const [x, z] = W(d.r2(-36, 30), d.r2(-24, 24)); if (d.free(x, z, 0.4)) { d.claim(x, z, 0.4); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.0, 1.55), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } } d.inst(fernGeo(), items, 0.55); }
  addZenPlus(ctx, d, { TF, PATHP, POND, PAV, dPath, zenNoPlant });
>>>>>>> antigravity/20261206-204757-thi-cong-rubik-3d-dot2-mat-do-zd-gpu
  return d.finish(root);
}
