// academy/detail/forest.js — lớp chi tiết RỪNG PHÉP THUẬT (acad-forest): 30 nấm phát sáng (10 cụm 3), 12 đá pha lê, 40 cụm dương xỉ (instanced),
// 8 cột đèn lồng dọc lối, 10 cây hoa tím/hồng thấp xen cây cũ, 40 cụm rêu cỏ, 6 học sinh nhỏ. Concept: ket-qua/…-n/acad-forest/top-sau-a.png.
// Bỏ: chậu hoa đá + rêu "chân tường" kiểu nhà (rừng không có tường/bậc cửa) → thay bằng rêu cỏ men lối. Đặt theo đường mòn GATE_PATH + hồ.
import * as THREE from 'three';
import { FOREST, toWorld } from '../plan.js';
import { GATE_PATH } from '../forest.js';
import { Detail, P, MAGIC, crystalGeo, tuftGeo, kidBuilder, rng, tinted } from './kit.js';
import { Batch } from '../geo.js';

const PHI = 1.61803;
function mushroomGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.07, 0.2, '#ffffff', 6, 0.05);
  b.add(new THREE.SphereGeometry(0.2, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', 0, 0.19, 0);
  b.add(new THREE.SphereGeometry(0.05, 5, 4), '#ffffff', 0.1, 0.34, 0.08);
  return b.build();
}
function fernGeo() {
  const b = new Batch();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; b.add(new THREE.ConeGeometry(0.12, 0.8, 3).rotateX(Math.PI / 2 - 0.55).translate(0, 0.05, 0.38), '#ffffff', 0, 0.12, 0, a, 0, 0, 1, 1, 1); }
  b.add(new THREE.ConeGeometry(0.1, 0.5, 3), '#ffffff', 0, 0.25, 0);
  return b.build();
}
export function buildForest(ctx, O) {
  const d = new Detail('acad-forest-detail', O[0], O[1]), r = rng(0xf0235);
  const H = (u, v) => { const [x, z] = toWorld(u, v); return ctx.terrain.heightAt(x, z); };
  const curve = new THREE.CatmullRomCurve3(GATE_PATH.map(([u, v]) => new THREE.Vector3(v, 0, u)));
  const at = (t, off) => { const p = curve.getPointAt(t), tg = curve.getTangentAt(t); return [p.z + tg.x * off, p.x - tg.z * off]; };   // [u, v], off > 0: bên trái chiều đi
  const LK = FOREST.lake, offLake = (u, v, m = 6) => Math.hypot(u - LK.u, v - LK.v) < LK.r + m;
  // ---------- 8 cột đèn lồng dọc lối (so le hai bên) ----------
  for (let i = 0; i < 8; i++) {
    const [u, v] = at(0.06 + i * 0.124, (i % 2 ? -1 : 1) * 3.4), y = H(u, v), ry = r() * 6.28;
    d.part(b => { b.cyl(0, 0, 0, 0.1, 2.6, P('woodD'), 6, 0.08); b.box(-0.04, 0.04, 2.45, 2.55, 0, 0.62, P('woodD')); b.box(-0.015, 0.015, 2.1, 2.5, 0.6, 0.64, P('iron')); b.add(new THREE.ConeGeometry(0.2, 0.18, 6), P('iron'), 0, 2.32, 0.62); }, v, y, u, ry);
    d.lit(new THREE.CylinderGeometry(0.15, 0.18, 0.34, 6), MAGIC.gold, v + Math.sin(ry) * 0.62, y + 2.12, u + Math.cos(ry) * 0.62);   // đèn lồng treo ở đầu tay đòn
  }
  // ---------- 30 nấm phát sáng: 10 cụm × 3, ven lối ----------
  const mush = [], mc = [MAGIC.violet, MAGIC.blue, MAGIC.orange];
  for (let c = 0; c < 10; c++) {
    const [u0, v0] = at(0.05 + c * 0.095, (r() < 0.5 ? -1 : 1) * (5 + r() * 9)); if (offLake(u0, v0, 4)) { c--; continue; }
    for (let k = 0; k < 3; k++) { const u = u0 + (r() - 0.5) * 1.8, v = v0 + (r() - 0.5) * 1.8; mush.push([v, H(u, v) - 0.02, u, r() * 6.28, 0.8 + r() * 0.9, mc[(c + k) % 3]]); }
  }
  d.instanced(mushroomGeo(), mush, { glow: true, itemR: 0.45 });
  // ---------- 12 đá pha lê: ven lối + bờ hồ ----------
  const cry = [], cc = [MAGIC.violet, MAGIC.blue, MAGIC.pink, MAGIC.ice];
  for (let i = 0; i < 12; i++) {
    let u, v;
    if (i < 6) [u, v] = at(0.1 + i * 0.16, (i % 2 ? -1 : 1) * (6.8 + r() * 5)); else { const a = 0.3 + (i - 6) * 0.95, rr = LK.r + 2.6 + r() * 3; u = LK.u + Math.cos(a) * rr; v = LK.v + Math.sin(a) * rr; }
    cry.push([v, H(u, v) - 0.05, u, r() * 6.28, 0.8 + r() * 0.8, cc[i % 4]]);
  }
  d.instanced(tinted(crystalGeo(1, 0.22), '#ffffff'), cry, { glow: true, itemR: 0.6 });
  // ---------- 40 cụm dương xỉ + 40 rêu cỏ (instanced) ----------
  const fern = [], tuft = [], fg = [P('leaf'), P('leafD'), P('grassD')];
  for (let i = 0; i < 40; i++) { const [u, v] = at(r(), (r() < 0.5 ? -1 : 1) * (3.2 + r() * 20)); if (offLake(u, v, 2)) continue; fern.push([v, H(u, v) - 0.02, u, r() * 6.28, 0.9 + r() * 0.9, fg[i % 3]]); }
  for (let i = 0; i < 40; i++) { const [u, v] = at(0.02 + i * 0.0245, (i % 2 ? -1 : 1) * 2.7); if (offLake(u, v, 1)) continue; tuft.push([v, H(u, v) - 0.02, u, r() * 6.28, 0.9 + r() * 0.5, fg[(i + 1) % 3]]); }
  d.instanced(fernGeo(), fern, { itemR: 0.8 }); d.instanced(tuftGeo(), tuft, { itemR: 0.45 });
  // ---------- 10 cây hoa tím/hồng thấp (thân 1,6 m + 3 tán đa diện) xen cây cũ ----------
  for (let i = 0; i < 10; i++) {
    let u, v, n = 0; do { [u, v] = at(r(), (r() < 0.5 ? -1 : 1) * (8 + r() * 24)); } while (offLake(u, v, 4) && ++n < 8);
    if (n >= 8) continue;
    const y = H(u, v), c = ['#c58bff', '#ff9ec7', '#b49bff', '#f0a6d8'][i % 4], k = 0.8 + r() * 0.4;
    d.part(b => {
      b.cyl(0, 0, 0, 0.2 * k, 1.9 * k, P('woodD'), 6, 0.13 * k);
      [[0, 2.6, 0, 1.5], [0.7, 2.1, 0.3, 1.0], [-0.6, 2.2, -0.3, 1.1]].forEach(([x, yy, z, rr], j) => b.add(new THREE.IcosahedronGeometry(rr * k, 0), j ? c : '#' + new THREE.Color(c).multiplyScalar(0.88).getHexString(), x * k, yy * k, z * k, j));
    }, v, y - 0.05, u, r() * 6.28);
  }
  // ---------- 6 học sinh nhỏ trên lối ----------
  [0.1, 0.26, 0.4, 0.55, 0.7, 0.85].forEach((t, i) => { const [u, v] = at(t, (i % 2 ? -0.9 : 0.9)); kidBuilder(d, v, H(u, v), u, r() * 6.28, [P('rubikR'), P('rubikB'), P('rubikY')][i % 3]); });
  return d.finish();
}
