// rooms/vn.js — NÉT KIẾN TRÚC VIỆT tự dựng (hình học thấp, tô màu đỉnh, gộp vào Batch → 0 draw call thêm):
// mái ngói cong (mặt mái lõm nhẹ, 4 góc đao cong vút, bờ nóc có 2 đầu đao cuộn), cột gỗ lim trên chân tảng đá,
// hoành phi sơn son thếp vàng + câu đối (chữ quốc ngữ, câu tự đặt), sân gạch Bát Tràng, lan can con tiện, đèn lồng.
// Tỷ lệ: mái cao = rộng/φ², vươn hiên = cột/φ³, đao cong = cao mái/φ²; khoảng cột theo Fibonacci (2 · 3 · 5 m).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { panel } from './core.js';

export const VN = { tile: '#a8503a', tile2: '#8f4230', tileL: '#bf6a4a', wood: '#7a3f22', woodL: '#9a5a32', lac: '#8e1f16', gold: '#e2b043', stone: '#8d877c', stoneL: '#a8a294', brick: '#b5603f', brick2: '#9c4e33', plaster: '#efe3c6', lime: '#e8dcc0' };

/** mái ngói cong trên khung [x0,x1]×[z0,z1] (nóc chạy theo cạnh dài), chân mái ở cao y, cao h. over: vươn hiên; lift: độ cong đao */
export function vnRoof(B, x0, x1, z0, z1, y, h, { col = VN.tile, col2 = VN.tile2, under = VN.wood, over = 0.9, lift = null, ridge = VN.tileL, tier = 0 } = {}) {
  const alongX = x1 - x0 >= z1 - z0, L0 = alongX ? x0 - over : z0 - over, L1 = alongX ? x1 + over : z1 + over, S0 = alongX ? z0 - over : x0 - over, S1 = alongX ? z1 + over : x1 + over, Sm = (S0 + S1) / 2;
  const lf = lift ?? h / (PHI * PHI), cols = Math.max(8, Math.min(34, Math.round((L1 - L0) / 0.42))), M = 6;
  const pt = (u, s, side) => {   // u 0..1 dọc nóc, s 0..1 từ chân mái lên nóc, side ±1
    const e = Math.abs(2 * u - 1), curl = lf * Math.pow(e, 3.2) * (1 - 0.55 * s);
    const yy = y + h * (s - 0.13 * Math.sin(Math.PI * s)) + curl, ss = Sm + side * (1 - s) * (S1 - Sm) + side * 0.18 * lf * Math.pow(e, 4) * (1 - s);
    const l = L0 + u * (L1 - L0) - (2 * u - 1) * 0.06 * (L1 - L0) * s * (tier ? 0 : 1) * 0;   // (giữ thẳng đầu hồi)
    return alongX ? [l, yy, ss] : [ss, yy, l];
  };
  const quadStrip = (u0, u1, side, off = 0, down = false) => {   // down: mặt dưới (pháp tuyến hướng xuống)
    const P = [], tri = (p, q, r) => { const ny = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]); (ny > 0) !== down ? P.push(...p, ...q, ...r) : P.push(...p, ...r, ...q); };
    for (let j = 0; j < M; j++) {
      const s0 = j / M, s1 = (j + 1) / M, a = pt(u0, s0, side), b = pt(u1, s0, side), c = pt(u1, s1, side), d = pt(u0, s1, side);
      for (const v of [a, b, c, d]) v[1] += off;
      tri(a, b, c); tri(a, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  };
  for (const side of [-1, 1]) for (let i = 0; i < cols; i++) {
    B.add(quadStrip(i / cols, (i + 1) / cols, side), i % 2 ? col : col2);   // ngói ống / ngói âm dương xen kẽ → sọc mái
    B.add(quadStrip(i / cols, (i + 1) / cols, side, -0.06, true), under);   // mặt dưới (gỗ hoành, rui) nhìn từ hiên
  }
  // bờ nóc + 2 đầu đao cuộn + 4 góc đao
  const top = pt(0.5, 1, 1)[1], RL = L1 - L0;
  if (alongX) B.box(L0 + 0.3, L1 - 0.3, top - 0.05, top + 0.28, Sm - 0.16, Sm + 0.16, ridge); else B.box(Sm - 0.16, Sm + 0.16, top - 0.05, top + 0.28, L0 + 0.3, L1 - 0.3, ridge);
  for (const e of [0, 1]) {
    const p = pt(e ? 0.985 : 0.015, 1, 1), sg = e ? 1 : -1;
    const g = new THREE.TorusGeometry(0.34, 0.09, 5, 9, Math.PI * 1.25);
    if (alongX) B.add(g, ridge, p[0] - sg * 0.1, top + 0.55, Sm, 0, 0, sg * 0.4); else B.add(g, ridge, Sm, top + 0.55, p[2] - sg * 0.1, Math.PI / 2, 0, sg * 0.4);
    for (const side of [-1, 1]) {   // đao góc: sừng cong vút lên
      const q = pt(e ? 1 : 0, 0, side), cone = new THREE.ConeGeometry(0.13, 0.9 + lf * 0.4, 5);
      const ax = alongX ? sg : side, az = alongX ? side : sg;
      B.add(cone, ridge, q[0] + ax * 0.12, q[1] + 0.32, q[2] + az * 0.12, 0, az * 0.55, -ax * 0.55);
    }
  }
  return { top: top + 0.28, RL };
}

/** cột gỗ tròn trên chân tảng đá (đường kính = cao/φ⁴·… theo tỷ lệ đình làng) */
export function vnColumn(B, x, z, y0, h, r = 0.22, col = VN.wood) {
  B.cyl(x, y0, z, r * 1.75, 0.21, VN.stone, 8, r * 1.45);   // chân tảng
  B.cyl(x, y0 + 0.21, z, r, h - 0.21, col, 10, r * 0.88);
  B.cyl(x, y0 + h - 0.34, z, r * 1.08, 0.13, VN.gold, 10);   // đai đồng
}

/** khung nhà (vì kèo) đơn giản: hàng cột theo lưới + xà ngang đỡ mái */
export function vnFrame(B, xs, zs, y0, h, { r = 0.22, beam = VN.woodL } = {}) {
  for (const x of xs) for (const z of zs) vnColumn(B, x, z, y0, h, r);
  for (const z of zs) B.box(xs[0] - 0.3, xs[xs.length - 1] + 0.3, y0 + h - 0.2, y0 + h + 0.12, z - 0.14, z + 0.14, beam);
  for (const x of xs) B.box(x - 0.14, x + 0.14, y0 + h - 0.05, y0 + h + 0.25, zs[0] - 0.3, zs[zs.length - 1] + 0.3, beam);
}

/** sân gạch Bát Tràng: ô 0,618 m (1/φ) hai sắc đỏ gạch, mạch vữa vàng nhạt — mỗi viên chỉ là 1 mặt trên (2 tam giác) gộp 1 lưới */
export function brickYard(B, x0, x1, z0, z1, y, { a = VN.brick, b = VN.brick2, grout = '#d9c49a', step = 1 / PHI } = {}) {
  B.box(x0, x1, y - 0.06, y, z0, z1, grout);
  const P = [], C = [], ca = new THREE.Color(a), cb = new THREE.Color(b), yy = y + 0.012;
  for (let x = x0, i = 0; x < x1 - 0.05; x += step, i++) for (let z = z0, j = 0; z < z1 - 0.05; z += step, j++) {
    const u0 = x + 0.03, u1 = Math.min(x1, x + step) - 0.03, w0 = z + 0.03, w1 = Math.min(z1, z + step) - 0.03, c = (i + j) % 2 ? ca : cb;
    P.push(u0, yy, w0, u0, yy, w1, u1, yy, w1, u0, yy, w0, u1, yy, w1, u1, yy, w0); for (let k = 0; k < 6; k++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  B.list.push(g);   // (thêm thẳng: giữ màu từng viên, Batch.add sẽ tô 1 màu)
}

/** lan can con tiện (chấn song gỗ) dọc trục x hoặc z */
export function vnRail(B, x0, z0, x1, z1, y, { h = 0.8, col = VN.woodL } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.3)), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(ux, uz);
  B.add(new THREE.BoxGeometry(0.09, 0.09, L), col, (x0 + x1) / 2, y + h, (z0 + z1) / 2, ry);
  B.add(new THREE.BoxGeometry(0.07, 0.07, L), col, (x0 + x1) / 2, y + 0.12, (z0 + z1) / 2, ry);
  for (let i = 0; i <= n; i++) B.cyl(x0 + ux * L * i / n, y + 0.12, z0 + uz * L * i / n, 0.035, h - 0.12, col, 5, 0.045);
}

/** đèn lồng đỏ treo (thân + chóp + tua) — sáng đêm nhờ màu ấm */
export function lantern(B, x, y, z, { col = '#d8342a', glow = '#ffcf6a', r = 0.24 } = {}) {
  B.add(new THREE.SphereGeometry(r, 9, 6), col, x, y, z, 0, 0, 0, 1, 1.25, 1);
  B.cyl(x, y + r * 1.15, z, r * 0.55, 0.07, VN.gold, 8); B.cyl(x, y - r * 1.25, z, r * 0.55, 0.07, VN.gold, 8);
  B.cyl(x, y - r * 1.25 - 0.22, z, 0.02, 0.22, glow, 4); B.cyl(x, y + r * 1.2, z, 0.012, 0.5, '#3a2a1a', 4);
}

/** hoành phi (bảng ngang sơn son thếp vàng) — chữ tự đặt, không chép câu có sẵn */
export function hoanhPhi(api, x, y, z, ry, lines, { w = 3.4, sub = null, bg = '#7e1a12', fg = '#f3cf6a' } = {}) {
  const h = w / PHI / PHI;
  api.B.box(-w / 2 - 0.1, w / 2 + 0.1, -h / 2 - 0.1, h / 2 + 0.1, -0.06, 0.02, VN.gold);   // khung (đặt tại gốc rồi dời bằng add riêng bên dưới)
  const g = api.B.list.pop(); g.rotateY(ry); g.translate(x, y, z); api.B.list.push(g);
  const ox = Math.sin(ry) * 0.05, oz = Math.cos(ry) * 0.05;
  api.text(512, Math.round(512 / PHI / PHI), (k, W, H) => { panel(k, W, H, { bg, fg, border: '#e2b043', lines, size: 0.58, sub }); for (const s of [-1, 1]) { k.fillStyle = '#e2b043'; k.beginPath(); k.arc(W / 2 + s * W * 0.43, H / 2, H * 0.1, 0, 7); k.fill(); } }, w, h, x + ox, y, z + oz, ry);
}
/** câu đối (2 bảng dọc hai bên cột/cửa) */
export function cauDoi(api, x, y, z, ry, left, right, { gap = 2.2, h = 2.6 } = {}) {
  const ux = Math.cos(ry), uz = -Math.sin(ry), ox = Math.sin(ry) * 0.05, oz = Math.cos(ry) * 0.05;
  for (const [s, t] of [[-1, left], [1, right]]) {
    api.text(96, 360, (k, W, H) => { k.fillStyle = '#7e1a12'; k.fillRect(0, 0, W, H); k.strokeStyle = '#e2b043'; k.lineWidth = 6; k.strokeRect(3, 3, W - 6, H - 6); k.fillStyle = '#f3cf6a'; k.textAlign = 'center'; k.textBaseline = 'middle'; const ws = t.split(' '); k.font = `bold ${Math.min(30, Math.floor(300 / ws.length))}px serif`; ws.forEach((w, i) => k.fillText(w, W / 2, H * (i + 0.5) / ws.length + 4, W - 12)); }, h / 3.75, h, x + ux * s * gap + ox, y, z + uz * s * gap + oz, ry);
  }
}
