// site-extras.js — KHỐI KIẾN TRÚC BỔ SUNG ngoài trời (nâng cấp 3h "kien-truc", đợt 2): thêm vào công trình có sẵn mà không sửa file của
// khu đó (temple.js, aircraft.js). Mỗi công trình 1 lưới đổ bóng + viền (vân arch-tex.js) + 1 lưới đèn phát sáng.
//   ĐỀN TRI THỨC (temple.js): tam quan mái ngói cong đầu đao trên 2 cột cổng, đèn lồng đỏ, tường gạch thấp có mũ đá chạy theo
//     đúng hàng va chạm sẵn có, lối gạch Bát Tràng ô 1/φ, lư hương đồng 3 chân, 2 đèn đá — số đo theo φ.
//   SÂN BAY CÁNH DIỀU (aircraft.js): ĐÀI KIỂM SOÁT ở đầu tây, cách mép đường băng 14 m: thân trụ thon cao φ⁶ ≈ 18 m có gờ mỗi 3,4 m,
//     ca-bin kính 8 mặt nghiêng, ban công lan can, mái nón, ăng-ten + đèn hiệu đỏ.
//   GA ĐẢO RUBIK (interiors/station-hall.js): mái che kính khung sắt (marquise) trên cửa phía phố, diềm sắt lượn, 2 cột đèn ga, chậu cây.
import * as THREE from 'three';
import { Batch } from './academy/geo.js';
import { PHI, EXTRA } from './layout.js';
import { PAL } from './sample/palette.js';
import { vnRoof, brickYard, lantern, VN } from './rooms/vn.js';
import { TEMPLES } from './temple.js';
import { archMat } from './arch-tex.js';
import { addOutline } from './style.js';
import { GLOW_MATS } from './decor.js';
import { at, S_A, YA, PLAT_H } from './train/route.js';
import { applyBaked } from './baked.js';

const H = n => PAL[n].hex;

function out(scene, B, Lg, pos, rot, ground, name) {
  const m = new THREE.Mesh(B.build(), archMat({ ground })); m.position.copy(pos); m.rotation.y = rot; m.castShadow = m.receiveShadow = true; m.name = name; addOutline(m); scene.add(m);
  const gm = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); GLOW_MATS.push(gm);
  const g = new THREE.Mesh(Lg.build(), gm); g.position.copy(pos); g.rotation.y = rot; g.name = name + '-glow'; scene.add(g);
  m.updateMatrixWorld(true); g.updateMatrixWorld(true);   // town-buildings ẩn công trình xa theo tâm bao (cần matrixWorld đúng ngay khi dựng)
  applyBaked(name, m);
  return [m, g];
}

export function buildSiteExtras(ctx) {
  const { scene, terrain } = ctx, res = [];
  // ================= ĐỀN TRI THỨC =================
  for (const T of TEMPLES) {
    const y = terrain.heightAt(T.x, T.z), B = new Batch(), Lg = new Batch(), c = Math.cos(T.rot), s = Math.sin(T.rot);
    const toW = (lx, lz) => ({ x: T.x + lx * c + lz * s, z: T.z - lx * s + lz * c });
    // tam quan: mái cong trên xà cổng (temple.js: cột ±2,2 cao 4,2 + mũ 0,4, xà 4,4–5,1)
    vnRoof(B, -3.4, 3.4, 1.15, 2.85, 5.1, 1.7 / PHI, { over: 0.62 });
    for (const sx of [-1, 1]) { lantern(B, sx * 2.2, 3.55, 3.05); Lg.add(new THREE.SphereGeometry(0.15, 8, 6), '#ffcf6a', sx * 2.2, 3.55, 3.05); }
    // tường gạch thấp 0,9 m + mũ đá, theo hàng va chạm temple.js (x = ±5,6 · z = −9 · mặt trước |x| > 2,8)
    const wall = (x0, x1, z0, z1) => { B.box(x0, x1, 0.2, 1.1, z0, z1, VN.brick); B.box(x0 - 0.06, x1 + 0.06, 1.1, 1.22, z0 - 0.06, z1 + 0.06, VN.stoneL); B.box(x0 - 0.04, x1 + 0.04, 0.2, 0.36, z0 - 0.04, z1 + 0.04, VN.stone); };
    for (const sx of [-1, 1]) { wall(sx * 5.6 - 0.15, sx * 5.6 + 0.15, -9, 2.15); wall(Math.min(sx * 2.9, sx * 5.75), Math.max(sx * 2.9, sx * 5.75), 1.85, 2.15); }
    wall(-5.75, 5.75, -9.15, -8.85);
    for (const [px, pz] of [[-5.6, 2], [5.6, 2], [-5.6, -9], [5.6, -9], [-2.9, 2], [2.9, 2]]) { B.box(px - 0.26, px + 0.26, 0.2, 1.5, pz - 0.26, pz + 0.26, VN.stoneL); B.cone(px, 1.5, pz, 0.24, 0.42, VN.stone, 4); }   // trụ góc + chóp
    // lối gạch Bát Tràng từ cổng ra 6,5 m, viền đá
    brickYard(B, -1.6, 1.6, 3.05, 9.5, 0.06);
    for (const sx of [-1, 1]) B.box(sx * 1.6 - 0.09, sx * 1.6 + 0.09, -0.02, 0.1, 3.05, 9.5, VN.stone);
    // lư hương đồng 3 chân (giữa lối, cách cổng φ³ ≈ 4,2 m)
    { const lx = 0, lz = 2.15 + PHI ** 3; B.cyl(lx, 0, lz, 0.75, 0.25, VN.stone, 8, 0.68);
      for (let k = 0; k < 3; k++) { const a = k * 2.094; B.add(new THREE.CylinderGeometry(0.06, 0.09, 0.55, 5), H('brass'), lx + Math.cos(a) * 0.32, 0.5, lz + Math.sin(a) * 0.32, 0, Math.sin(a) * 0.25, -Math.cos(a) * 0.25); }
      B.add(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), H('brass'), lx, 1.05, lz); B.cyl(lx, 1.02, lz, 0.54, 0.08, VN.gold, 12);
      for (const sx of [-1, 1]) B.add(new THREE.TorusGeometry(0.14, 0.04, 5, 8), VN.gold, lx + sx * 0.55, 1.12, lz, Math.PI / 2);
      B.cyl(lx, 1.1, lz, 0.36, 0.3, H('brass'), 10, 0.18); B.add(new THREE.SphereGeometry(0.1, 6, 4), VN.gold, lx, 1.48, lz);
      for (let k = -1; k <= 1; k++) { B.cyl(lx + k * 0.08, 1.1, lz, 0.012, 0.42, '#c9a47a', 3); Lg.add(new THREE.SphereGeometry(0.025, 4, 3), '#ff9a4a', lx + k * 0.08, 1.53, lz); }   // 3 nén nhang
      ctx.colliders.push(Object.assign(toW(lx, lz), { r: 0.8 })); }
    // 2 đèn đá kiểu đình (bệ – thân – hộp đèn – mái chóp) hai bên lối
    for (const sx of [-1, 1]) { const lx = sx * 2.5, lz = 8.0;
      B.box(lx - 0.42, lx + 0.42, 0, 0.26, lz - 0.42, lz + 0.42, VN.stone); B.cyl(lx, 0.26, lz, 0.17, 1.0, VN.stoneL, 6, 0.13);
      B.box(lx - 0.34, lx + 0.34, 1.26, 1.36, lz - 0.34, lz + 0.34, VN.stone); B.box(lx - 0.26, lx + 0.26, 1.36, 1.86, lz - 0.26, lz + 0.26, VN.stoneL);
      Lg.box(lx - 0.15, lx + 0.15, 1.45, 1.77, lz - 0.27, lz + 0.27, '#ffcf6a'); Lg.box(lx - 0.27, lx + 0.27, 1.45, 1.77, lz - 0.15, lz + 0.15, '#ffcf6a');
      B.add(new THREE.ConeGeometry(0.52, 0.42, 4).rotateY(Math.PI / 4), VN.tile, lx, 2.07, lz); B.add(new THREE.SphereGeometry(0.08, 6, 4), VN.gold, lx, 2.32, lz);
      ctx.colliders.push(Object.assign(toW(lx, lz), { r: 0.5 })); }
    res.push(...out(scene, B, Lg, new THREE.Vector3(T.x, y, T.z), T.rot, y, 'temple-extra'));
  }

  // ================= ĐÀI KIỂM SOÁT SÂN BAY =================
  const AIR = EXTRA.find(e => e.id === 'K');
  if (AIR) {
    const A = AIR.r, x = A[0] + 6.3, z = A[1] + 8.3, yb = Math.max(terrain.heightAt(x, z), 1.2), B = new Batch(), Lg = new Batch();
    const HT = PHI ** 6, R0 = 1.6, R1 = 1.6 / PHI ** 0.5, rAt = yy => R0 + (R1 - R0) * yy / HT;
    B.cyl(0, 0, 0, R0 * PHI, 0.5, H('stoneWarm'), 12, R0 * PHI - 0.1);                                   // bệ
    B.cyl(0, 0.5, 0, R0, HT - 0.5, H('stoneCream'), 16, R1);                                             // thân thon
    for (let k = 1; k * 3.4 < HT - 1; k++) B.cyl(0, k * 3.4, 0, rAt(k * 3.4) + 0.08, 0.22, H('stoneCreamL'), 16);   // gờ mỗi tầng 3,4 m
    for (let k = 0; k < 5; k++) { const yy = 2.6 + k * 3.4, a = k * 0.9 + 0.6; if (yy > HT - 2) break; B.add(new THREE.PlaneGeometry(0.5, 0.9), H('glass'), Math.sin(a) * (rAt(yy) + 0.04), yy, Math.cos(a) * (rAt(yy) + 0.04), a); }   // ô cửa sổ xoắn theo cầu thang
    B.box(-0.65, 0.65, 0.5, 2.6, R0 - 0.2, R0 + 0.12, H('wood')); B.box(-0.8, 0.8, 2.6, 2.8, R0 - 0.2, R0 + 0.35, H('stoneCreamL'));   // cửa + ô văng
    // ca-bin 8 mặt kính nghiêng + sàn + ban công
    const cy = HT, CR = R1 * PHI;
    B.cyl(0, cy, 0, CR + 0.7, 0.3, H('stoneCreamL'), 16); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; B.cyl(Math.cos(a) * (CR + 0.6), cy + 0.3, Math.sin(a) * (CR + 0.6), 0.035, 0.9, H('iron'), 4); }
    B.add(new THREE.TorusGeometry(CR + 0.6, 0.05, 4, 24).rotateX(Math.PI / 2), H('iron'), 0, cy + 1.2, 0);
    B.add(new THREE.CylinderGeometry(CR * 1.08, CR * 0.92, 2.3, 8, 1, true), H('glass'), 0, cy + 1.45, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + Math.PI / 8; B.add(new THREE.BoxGeometry(0.1, 2.35, 0.1), H('iron'), Math.cos(a) * CR, cy + 1.45, Math.sin(a) * CR); }
    B.cyl(0, cy + 2.6, 0, CR * 1.18, 0.24, H('stoneCreamL'), 16);
    B.add(new THREE.ConeGeometry(CR * 1.22, 1.2, 16), H('roof'), 0, cy + 3.44, 0);
    B.cyl(0, cy + 4.0, 0, 0.05, 2.2, H('iron'), 4); B.add(new THREE.BoxGeometry(1.0, 0.05, 0.05), H('iron'), 0, cy + 5.2, 0);
    Lg.add(new THREE.SphereGeometry(0.16, 8, 6), '#ff4a3a', 0, cy + 6.3, 0);                              // đèn hiệu
    Lg.add(new THREE.CylinderGeometry(CR * 0.8, CR * 0.7, 1.2, 8, 1, true), '#ffd98a', 0, cy + 1.2, 0);   // ánh đèn ca-bin sau kính
    ctx.colliders.push({ x, z, r: R0 * PHI });
    res.push(...out(scene, B, Lg, new THREE.Vector3(x, yb, z), 0, yb, 'airport-tower'));
  }
  // ================= GA ĐẢO RUBIK: mái che kính trên cửa phía phố =================
  { const p = at(S_A), lat = -13.6 - (11 / 2 + 0.35), y = YA + PLAT_H, x = p.x - p.tz * lat, z = p.z + p.tx * lat, ox = p.tz, oz = -p.tx, B = new Batch(), Lg = new Batch();
    const W = 1.6 * PHI * PHI, D = 1.3 * PHI, y0 = 3.2, y1 = 2.85;   // rộng ≈ 4,2 m, đua ≈ 2,1 m, dốc ra ngoài
    for (const sx of [-1, 1]) { B.add(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(D, 0.6)), H('iron'), sx * W / 2, (y0 + y1) / 2 - 0.3, -0.35 + D / 2, 0, Math.atan2(0.9, D)); B.cyl(sx * W / 2, y1 - 0.05, D - 0.35, 0.05, 0.12, H('brass'), 6); }   // tay đỡ chéo
    B.add(new THREE.BoxGeometry(W, 0.05, D), H('glass'), 0, (y0 + y1) / 2, -0.35 + D / 2, 0, Math.atan2(y0 - y1, D));
    for (let k = 0; k <= 5; k++) B.add(new THREE.BoxGeometry(0.05, 0.08, D + 0.05), H('iron'), -W / 2 + k * W / 5, (y0 + y1) / 2 + 0.04, -0.35 + D / 2, 0, Math.atan2(y0 - y1, D));
    B.box(-W / 2 - 0.05, W / 2 + 0.05, y1 - 0.12, y1, D - 0.4, D - 0.3, H('iron'));
    for (let k = 0; k < 13; k++) B.add(new THREE.CircleGeometry(W / 26, 8, Math.PI, Math.PI), H('iron'), -W / 2 + (k + 0.5) * W / 13, y1 - 0.12, D - 0.29);   // diềm sắt lượn
    for (const sx of [-1, 1]) { const lx = sx * (W / 2 + 0.9), lz = 0.9;
      B.cyl(lx, 0, lz, 0.22, 0.3, H('stoneWarmD'), 8, 0.18); B.cyl(lx, 0.3, lz, 0.06, 2.9, H('iron'), 6, 0.05); B.box(lx - 0.2, lx + 0.2, 3.2, 3.26, lz - 0.2, lz + 0.2, H('iron'));
      Lg.box(lx - 0.14, lx + 0.14, 3.26, 3.7, lz - 0.14, lz + 0.14, H('lampGlow')); B.cone(lx, 3.7, lz, 0.3, 0.32, H('iron'), 4); B.add(new THREE.SphereGeometry(0.06, 5, 4), H('brass'), lx, 4.08, lz);
      B.cyl(sx * (W / 2 + 0.2), 0, 0.35, 0.3, 0.5, H('roof'), 8, 0.22); B.add(new THREE.SphereGeometry(0.36, 7, 5), H('leaf'), sx * (W / 2 + 0.2), 0.75, 0.35, 0, 0, 0, 1, 0.9, 1);   // cột đèn/chậu: collide.js tự quét lưới tĩnh
    }   // cột đèn/chậu: collide.js tự quét lưới tĩnh
    res.push(...out(scene, B, Lg, new THREE.Vector3(x, y, z), Math.atan2(ox, oz), y, 'station-marquise')); }
  return res;
}
