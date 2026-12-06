// detail/I.js — Rừng & Đền Tri Thức (khu I): lớp chi tiết đợt 2 (concept I/chi-tiet.json). Toạ độ (u,v) trong khung đền: TF (kit.js) = TEMPLE_C xoay π/4, +v hướng về Trường Rubik.
// Thêm: 8 đèn đá dọc lối vào · 4 bia đá hình sách · rễ đa trùm 2 cột cổng (4 cụm) · 2 bậc đá lên nền đền · 8 chậu hoa đá · dương xỉ/rêu ×30 (Instanced) · 3 học sinh nhỏ.
// Rừng Thiền (cùng nền đất, tre/torii/koi/đá kê bước) nằm ở detail/zen.js.
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { createDetail, C, TF, fernGeo, tuftGeo, stoneLamp, pot, kid, lampPost } from './kit-n2.js';
import { addIPlus } from './I-plus.js';

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'I').r, { W } = TF;
  // nền đền (u −6,2…6,2 · v −9,5…3,3) + bia câu đố (−3,6; 4,6) + 2 cột cổng: chừa
  const avoid = (x, z, r) => { const [u, v] = TF.L(x, z); return (Math.abs(u) < 6.4 + r && v > -9.8 - r && v < 3.0 + r) || (Math.abs(u) < 1.6 + r && v > 3.0 && v < 18); };
  const d = createDetail(ctx, 'I', 20261209, { zone: R, avoid }), { b, rnd, H } = d, Hu = (u, v) => H(...W(u, v));
  const place = (u, v, r, fn) => { const [x, z] = W(u, v); if (!d.free(x, z, r)) return false; d.claim(x, z, r); fn(x, z); return true; };

  // 1) đèn đá ×8 dọc lối vào đền: 4 cặp ở u = ±3,4, cách nhau 2,6 m (Fibonacci-φ) từ v = 6,2
  { let n = 0; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if (place(s * 3.4, 6.2 + i * 2.6, 0.5, (x, z) => stoneLamp(b, x, H(x, z) - 0.04, z, C.cream))) n++; d.lamps = n; }
  // 2) bia đá hình sách ×4 quanh đền: tấm đá đứng + 2 "trang" nghiêng + gáy gỗ — hướng nhìn về lối vào
  { let n = 0;
    for (const [u, v] of [[-9.4, 2.8], [9.4, 2.8], [-8.6, -6.8], [8.6, -6.8], [-12, 8], [12, 8]]) if (n < 4 && place(u, v, 0.9, (x, z) => {
      b.group(x, H(x, z) - 0.05, z, TF.rot + (u < 0 ? 0.25 : -0.25), () => { b.box(1.0, 0.18, 0.5, 0, 0, 0, C.stoneWD); b.box(0.9, 1.9, 0.26, 0, 0.18, 0, C.cream); b.box(0.96, 0.12, 0.3, 0, 2.08, 0, C.creamD); b.box(0.12, 1.5, 0.3, -0.38, 0.38, 0, C.woodD); for (let k = 0; k < 4; k++) b.box(0.5, 0.04, 0.02, 0.08, 0.7 + k * 0.32, 0.14, C.stone); });
    })) n++; }
  // 3) rễ đa trùm cột ×4: 2 cột cổng (u = ±2,2; v = 2) × 2 cụm (mặt trước + mặt sau), mỗi cụm 5 rễ cong + mũ rêu
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const cu = s * 2.2, cv = 2 + (k ? -0.15 : 0.15);
    TF.at(b, cu, Hu(cu, 2) - 0.1, cv, k * Math.PI, () => {
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.62, rr = 0.62 - i % 2 * 0.06; b.push(new THREE.ConeGeometry(0.2, 2.6 + i % 2 * 0.7, 5).translate(0, 1.5, 0), C.wood, Math.sin(a) * rr, 0.0, Math.cos(a) * rr, 0, 0, 0, 1, 1, 1); b.ball(0.2, Math.sin(a) * rr * 0.9, 0.12, Math.cos(a) * rr * 0.9, C.woodD, 1.5, 0.7, 1.5); }
      for (let i = 0; i < 3; i++) b.ball(0.26, (i - 1) * 0.46, 3.1 + i % 2 * 0.5, 0.5, C.wood, 1.2, 1.5, 0.7);   // rễ bám ngang cột
      b.ball(0.55, 0, 4.15, 0.2, C.green, 1.2, 0.5, 1.0); b.ball(0.3, s * 0.4, 3.8, 0.45, C.greenL, 1, 0.6, 1);
      b.cyl(0.35, 0.5, 0.35, 0, 0, 0.35, C.soil, 6);
    });
  }
  // 4) bậc đá lên nền đền ×2 (3,0 × 0,3 × 1,6 và 2,6 × 0,3 × 1,1) ngay trước cổng
  { const [x, z] = W(0, 4.2), y = H(x, z) - 0.05; b.group(x, y, z, TF.rot, () => { b.box(3.0, 0.3, 1.6, 0, 0, 0, C.cream); b.box(2.6, 0.3, 1.1, 0, 0.3, -0.25, C.creamD); b.box(3.2, 0.08, 1.75, 0, -0.04, 0, C.stoneW); }); }
  // 5) chậu hoa đá ×8 hai bên bậc cửa + cạnh đèn đá
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    for (const [u, v] of [[-2.4, 4.6], [2.4, 4.6], [-2.5, 3.4], [2.5, 3.4], [-4.6, 7.4], [4.6, 7.4], [-4.6, 12.6], [4.6, 12.6], [-1.9, 3.7], [1.9, 3.7]]) if (n < 8 && place(u, v, 0.4, (x, z) => pot(b, x, H(x, z) - 0.02, z, cols[n % 4]))) n++; }
  // 6) dương xỉ + rêu ×30 (Instanced): chân cột, mép bậc, quanh bia và đèn
  { const items = [], add = (u, v, s) => { const [x, z] = W(u + (rnd() - 0.5) * 0.8, v + (rnd() - 0.5) * 0.8); if (items.length < 30 && d.free(x, z, 0.4)) { d.claim(x, z, 0.4); items.push({ x, y: H(x, z) - 0.02, z, s, ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } };
    for (const s of [-1, 1]) { add(s * 3.3, 2.3, 1.1); add(s * 3.5, 3.9, 0.9); add(s * 2.7, 5.2, 1.0); add(s * 4.4, 9.6, 1.0); add(s * 4.2, 14.2, 1.0); add(s * 9.4, 4.4, 1.0); add(s * 8.4, -5.0, 1.0); add(s * 10.6, 2.0, 1.0); }
    for (let i = 0; items.length < 30 && i < 60; i++) add(d.r2(-14, 14), d.r2(-7, 14), d.r2(0.8, 1.3));
    d.inst(fernGeo(), items, 0.7); }
  // 7) học sinh nhỏ ×3 trên lối vào đền
  { let n = 0; for (const [u, v] of [[-1.1, 8.0], [1.0, 11.2], [-0.5, 14.4]]) { const [x, z] = W(u, v); if (n < 3 && !d.occ.some(o => Math.hypot(x - o[0], z - o[1]) < 0.7)) { kid(b, x, H(x, z), z, TF.rot + Math.PI * (n % 2), [C.red, C.blue, C.yellow][n]); n++; } } }
  // ===== VÒNG 2: tăng mật độ quanh đền (vùng camera trên/mặt đất nhìn thấy) =====
  // đèn đá thêm ×10 hai bên rìa sân đền + dọc lối, lồng đèn trụ ×6, rêu/dương xỉ thêm ×90, cụm hoa dại ×40
  { let n = 0; for (const [u, v] of [[-7.6, 4.8], [7.6, 4.8], [-7.6, -2], [7.6, -2], [-7.2, -9.6], [7.2, -9.6], [-5.8, 17], [5.8, 17], [-10, 12], [10, 12]]) if (n < 10 && place(u, v, 0.5, (x, z) => stoneLamp(b, x, H(x, z) - 0.04, z, C.cream))) n++; }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) place(s * 5.2, 7 + k * 4.4, 0.4, (x, z) => lampPost(b, x, H(x, z) - 0.03, z, 2.4));
  { const items = []; for (let i = 0; i < 500 && items.length < 90; i++) { const [x, z] = W(d.r2(-22, 22), d.r2(-14, 24)); if (d.free(x, z, 0.4)) { d.claim(x, z, 0.4); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.0, 1.7), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } } d.inst(fernGeo(), items, 1.7);
    const fl = []; for (let i = 0; i < 400 && fl.length < 40; i++) { const [x, z] = W(d.r2(-20, 20), d.r2(-10, 22)); if (d.free(x, z, 0.3)) { d.claim(x, z, 0.3); fl.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.8, 1.2), ry: rnd() * 6.28, col: [C.flowerRed, C.yellow, C.flowerPink, C.white][fl.length % 4] }); } } d.inst(tuftGeo(), fl, 1.7); }
  addIPlus(ctx, d, ex);
  return d.finish(root);
}
