// detail/destiny.js — Rừng Thiên Định: lớp chi tiết đợt 2 (concept destiny/chi-tiet.json). Mốc từ destiny-plan.js: tâm thung lũng O, cây Thiên Định tại O, hồ gương LAKE, lối mòn TRAIL.
// Thêm: 24 nấm phát sáng + 8 đá tiên phát sáng (1 mesh tự sáng) · 10 chuông gió treo tán cây ước · 14 ruy băng dài dưới tán · 8 chậu hoa đá · dương xỉ/rêu ×40 (Instanced).
// Bỏ: cầu treo dây (đã có cầu khỉ BRIDGE nối 2 mỏm đá), học sinh nhỏ (khu rừng ẩn, không hợp). Cây ước nguyện đã có sẵn (chỉ thêm ruy băng + chuông).
import * as THREE from 'three';
import * as P from '../destiny-plan.js';
import { createDetail, C, fernGeo, pot } from './kit-n2.js';
import { addDestinyPlus } from './destiny-plus.js';

const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const trailD = (x, z) => { let m = 1e9; for (let i = 1; i < P.TRAIL.length; i++) m = Math.min(m, segD(x, z, P.TRAIL[i - 1], P.TRAIL[i])); return m; };

export function buildDetail(ctx, root) {
  const [OX, OZ] = P.O, ty = ctx.terrain.heightAt(OX, OZ);
  const inBowl = (x, z, r) => Math.hypot(x - OX, z - OZ) < 33 - r;
  const avoid = (x, z, r) => Math.hypot(x - P.LAKE.x, z - P.LAKE.z) < P.LAKE.r + 1.5 + r || Math.hypot(x - OX, z - OZ) < 2.6 + r || Math.hypot(x - (OX + 5.4), z - (OZ - 0.9)) < 1.8 + r || trailD(x, z) < 1.4 + r || P.WALLS.some(w => segD(x, z, [w[0], w[1]], [w[2], w[3]]) < 0.7 + r);
  const d = createDetail(ctx, 'destiny', 20261211, { avoid }), { b, glow, rnd, H } = d;
  const hOK = (x, z) => H(x, z) > 3.0;   // trên sàn thung lũng / cao nguyên, không rơi xuống biển

  // 1) nấm phát sáng ×24 (tím/lam/cam, cao ~0,5 m): quanh gốc cây ước (r 5–14) và chân vách (r 24–31)
  { const cols = ['#b06bff', '#3d7bff', '#ff8a2b'], capG = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0, n = 0; n < 24 && i < 400; i++) {
      const a = rnd() * Math.PI * 2, r = i % 3 ? d.r2(5, 14) : d.r2(24, 31), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
      if (!hOK(x, z) || !inBowl(x, z, 0.5) || !d.free(x, z, 0.5)) continue; d.claim(x, z, 0.5); n++;
      const y = H(x, z) - 0.03, s = d.r2(0.8, 1.35), col = cols[n % 3];
      for (let k = 0; k < (n % 3 === 0 ? 3 : 2); k++) { const kx = x + Math.cos(k * 2.3) * 0.22 * s, kz = z + Math.sin(k * 2.3) * 0.22 * s, ks = s * (1 - k * 0.22);
        glow.cyl(0.05 * ks, 0.07 * ks, 0.3 * ks, kx, y, kz, '#f4efe0', 5); glow.push(capG.clone(), col, kx, y + 0.3 * ks, kz, 0, 0, 0, 0.2 * ks, 0.15 * ks, 0.2 * ks); glow.ball(0.035 * ks, kx + 0.07 * ks, y + 0.4 * ks, kz, '#ffffff'); }
    }
  }
  // 2) đá tiên phát sáng ×8 (0,4 × 0,6 × 0,4) quanh cây ước nguyện, vòng 4,2 / 6,8 m: thân đá + ký hiệu sáng
  for (let i = 0, n = 0; n < 8 && i < 60; i++) {
    const a = n / 8 * Math.PI * 2 + 0.4 + (i > 8 ? rnd() : 0), r = n % 2 ? 6.8 : 4.2, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (!d.free(x, z, 0.6)) continue; d.claim(x, z, 0.6); n++;
    const y = H(x, z) - 0.05, col = n % 2 ? '#b06bff' : '#3d7bff';
    b.push(new THREE.DodecahedronGeometry(1, 0), '#7d7886', x, y + 0.32, z, a * 3, 0.1, 0, 0.26, 0.4, 0.22);
    glow.box(0.16, 0.2, 0.05, x - Math.cos(a) * 0.2, y + 0.38, z - Math.sin(a) * 0.2, col, -a + Math.PI / 2); glow.ball(0.07, x, y + 0.72, z, col);
  }
  // 3) chuông gió ×10 treo tán cây ước (cách gốc 3–7 m, cao 6,2 m): dây + nắp + 3 ống vàng/trắng + cánh gió
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39996 + 0.7, r = 3 + (i % 4) * 1.15, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, y = ty + 6.0 + (i % 3) * 0.28;
    b.cyl(0.012, 0.012, 0.9, x, y + 0.2, z, C.woodD, 3); b.cone(0.16, 0.12, x, y, z, C.brass, 6);
    for (let k = 0; k < 3; k++) { const aa = k * 2.1, tx = x + Math.cos(aa) * 0.1, tz = z + Math.sin(aa) * 0.1; b.cyl(0.03, 0.03, 0.55 - k * 0.1, tx, y - 0.58 + k * 0.1, tz, k % 2 ? C.white : C.yellow, 5); }
    b.box(0.1, 0.14, 0.01, x, y - 0.72, z, C.red);
  }
  // 4) ruy băng dài ×14 dưới tán cây ước (đỏ/vàng/lam/xanh), dài 1,6 m, xoay theo từng dải
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996 + 0.2, r = 2.4 + 4.6 * Math.sqrt((i + 0.5) / 14), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, col = [C.red, C.yellow, C.blue, C.rubikG][i % 4];
    b.box(0.13, 1.6, 0.02, x, ty + 5.7 - (i % 3) * 0.25, z, col, a); b.box(0.13, 0.12, 0.02, x, ty + 5.58 - (i % 3) * 0.25, z, C.white, a);
  }
  // 5) chậu hoa đá ×8: quanh bệ lời ước và bia danh ngôn
  { let n = 0; const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    for (let i = 0; i < 40 && n < 8; i++) { const a = rnd() * Math.PI * 2, r = d.r2(4, 12), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (!d.free(x, z, 0.4)) continue; d.claim(x, z, 0.4); pot(b, x, H(x, z) - 0.02, z, cols[n++ % 4]); } }
  // 6) dương xỉ/rêu ×40 (Instanced) ở gốc cây và mép lối mòn thung lũng
  { const items = []; for (let i = 0; i < 300 && items.length < 40; i++) { const a = rnd() * Math.PI * 2, r = d.r2(3, 30), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (hOK(x, z) && d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(0.8, 1.4), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } }
    d.inst(fernGeo(), items, 1.7); }
  // ===== VÒNG 2: mật độ =====
  // nấm sáng thêm ×30 (tới 54), đá tiên +6, dương xỉ/rêu thêm ×120 (Instanced)
  { const cols = ['#b06bff', '#3d7bff', '#ff8a2b'], capG = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0, n = 0; n < 30 && i < 500; i++) { const a = rnd() * Math.PI * 2, r = d.r2(4, 31), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r;
      if (!hOK(x, z) || !inBowl(x, z, 0.5) || !d.free(x, z, 0.5)) continue; d.claim(x, z, 0.5); n++;
      const y = H(x, z) - 0.03, s = d.r2(1.0, 1.7), col = cols[n % 3]; for (let k = 0; k < 3; k++) { const kx = x + Math.cos(k * 2.3) * 0.25 * s, kz = z + Math.sin(k * 2.3) * 0.25 * s, ks = s * (1 - k * 0.2);
        glow.cyl(0.05 * ks, 0.07 * ks, 0.3 * ks, kx, y, kz, '#f4efe0', 5); glow.push(capG.clone(), col, kx, y + 0.3 * ks, kz, 0, 0, 0, 0.22 * ks, 0.16 * ks, 0.22 * ks); } } }
  for (let i = 0, n = 0; n < 6 && i < 80; i++) { const a = rnd() * Math.PI * 2, r = d.r2(8, 28), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (!hOK(x, z) || !d.free(x, z, 0.6)) continue; d.claim(x, z, 0.6); n++; const y = H(x, z) - 0.05, col = n % 2 ? '#b06bff' : '#3d7bff';
    b.push(new THREE.DodecahedronGeometry(1, 0), '#7d7886', x, y + 0.32, z, a * 3, 0.1, 0, 0.26, 0.4, 0.22); glow.box(0.16, 0.2, 0.05, x, y + 0.4, z - 0.2, col); glow.ball(0.07, x, y + 0.72, z, col); }
  { const items = []; for (let i = 0; i < 700 && items.length < 120; i++) { const a = rnd() * Math.PI * 2, r = d.r2(3, 32), x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r; if (hOK(x, z) && inBowl(x, z, 0.4) && d.free(x, z, 0.35)) { d.claim(x, z, 0.35); items.push({ x, y: H(x, z) - 0.02, z, s: d.r2(1.0, 1.8), ry: rnd() * 6.28, col: items.length % 3 ? C.green : C.greenL }); } } d.inst(fernGeo(), items, 1.7); }
  addDestinyPlus(ctx, d, { P, segD, trailD });
  return d.finish(root);
}
