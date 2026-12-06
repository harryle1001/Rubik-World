// school-front.js — MẶT TIỀN BỀ THẾ CỦA TRƯỜNG RUBIK (phiên nâng cấp 3h "kien-truc"): khung nền màn mở đầu nhìn từ bùng binh Rubik.
// Hai CÁNH 2 tầng chạy dọc tuyến cổng (bắc + nam), mỗi cánh dài 21 m (Fibonacci), sâu φ³ ≈ 4,24 m:
//   tầng trệt hành lang vòm cuốn 8 nhịp φ² (đi bộ được, chỉ trụ chặn) · tầng lầu tường kem + cửa sổ vòm có chớp, bậu, bồn hoa ·
//   gờ ban công đá, phào mái răng cưa · mái 4 mái ngói đỏ cong, đầu đao · đèn tường đồng sáng ấm đêm · dây leo, rêu (vân arch-tex.js).
// Cuối mỗi cánh: LẦU THÁP 3 tầng vuông φ⁴ ≈ 6,85 m, góc đá chẻ so le (quoin), tháp đồng hồ trên nóc quay ra quảng trường.
// Mặt trước cánh thẳng hàng mép bậc cổng (GATE3.x − 3) → giữ đúng khoảng 10 m tới mép bùng binh (opening/, layout.js PLAZA_C).
// Hiệu năng: 1 khối đổ bóng + viền · 1 chi tiết (chỉ gần) · 1 đèn = 4 draw call cho cả hai cánh; ~30k tam giác.
import * as THREE from 'three';
import { PHI, GATE3 } from './layout.js';
import { Batch, GLOW_MATS, shadowCells } from './decor.js';
import { addOutline } from './style.js';
import { PAL } from './sample/palette.js';
import { FC, cbox, scyl, archWindow, arcadeFront, hipRoofPlus, bellTower, vine, column } from './sample/facade.js';
import { archMat, addWashLight } from './arch-tex.js';
import { applyBaked } from './baked.js';
import { MOD, floorY, roofRise } from './standard.js';

const P2 = PHI * PHI, P3 = P2 * PHI, P4 = P3 * PHI;
export const FRONT = (() => {
  const xf = GATE3[0] - 3, D = P3, L = 21, A = P4, gz = GATE3[1], g0 = 9.6;   // g0: nửa bề ngang cổng + khe
  // mỗi cánh: tâm (x, z), hướng s (−1 bắc, +1 nam); lầu tháp ở đầu ngoài, mặt trước cùng tuyến xf
  const wings = [-1, 1].map(s => ({ s, x: xf + D / 2, z: gz + s * (g0 + L / 2), tx: xf + A / 2, tz: gz + s * (g0 + L + A / 2) }));
  return { xf, D, L, A, wings };
})();
/** điểm (x, z) nằm trong nền 2 cánh + lầu tháp (để bỏ cây/ghế cũ đặt chồng) */
export function inFront(x, z, m = 0) {
  const { xf, D, L, A, wings } = FRONT;
  return wings.some(w => (x > xf - m && x < xf + D + m && Math.abs(z - w.z) < L / 2 + m) || (x > xf - m && x < xf + A + m && Math.abs(z - w.tz) < A / 2 + m));
}

const C = {
  wall: FC.wall, trim: FC.trim, stone: FC.stone, stone2: FC.stone2, frieze: FC.frieze, floor: PAL.stoneWarmL.hex, ceil: PAL.plaster.hex,
  iron: PAL.iron.hex, brass: PAL.brass.hex, glow: PAL.lampGlow.hex, wood: PAL.wood.hex, ink: PAL.ink.hex,
};

export function buildSchoolFront({ ctx, scene, meshes, Y }) {
  const { D, L, A, wings } = FRONT, B = new Batch('front'), G = new Batch('front-detail'), Lg = new Batch('front-glow'); Lg.glowMode = true;
  const HT = floorY(2), HT3 = floorY(3), T = MOD.wall, BAY = L / 8, rise = (BAY / 2 - 0.3) * 0.86;
  const box = (x0, x1, z0, z1, top) => ctx.boxes.push({ x0, x1, z0, z1, top });
  // lưới cục bộ → thế giới cho hộp va chạm: nhóm quay -π/2 quanh Y (+z cục bộ = tây, +x cục bộ = nam)
  const toW = (cx, cz, lx, lz) => [cx - lz, cz + lx];
  const wbox = (cx, cz, lx0, lx1, lz0, lz1, top) => { const [ax, az] = toW(cx, cz, lx0, lz0), [bx, bz] = toW(cx, cz, lx1, lz1); box(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), top); };
  // đèn hắt chân tường (đêm): hộp đồng nhỏ + mắt kính sáng nằm trong 2 batch có sẵn; ánh sáng tính trong shader archMat({ wash })
  const _v = new THREE.Vector3(), wl = (x, y, z, type) => { _v.set(x, y, z).applyMatrix4(B.pre); addWashLight(_v.x, _v.y, _v.z, type); };
  const upLight = (x, y, z) => { G.box(0.26, 0.12, 0.2, x, y, z, C.iron); Lg.box(0.18, 0.03, 0.12, x, y + 0.12, z, C.glow); wl(x, y + 0.1, z, 0); };
  const pendant = (x, y, z) => { G.box(0.02, 0.42, 0.02, x, y + 0.3, z, C.iron); G.hip(0.3, 0.12, 0.3, x, y + 0.28, z, C.iron); Lg.box(0.2, 0.26, 0.2, x, y, z, C.glow); wl(x, y, z, 1); };
  const wallLamp = (b, x, y, z) => {   // đèn tường đồng: tay sắt + lồng đèn + mũ
    G.box(0.06, 0.06, 0.42, x, y + 0.55, z + 0.2, C.iron); G.box(0.22, 0.32, 0.06, x, y + 0.4, z + 0.02, C.iron);
    Lg.box(0.2, 0.3, 0.2, x, y + 0.08, z + 0.42, C.glow);
    G.hip(0.34, 0.2, 0.34, x, y + 0.38, z + 0.42, C.iron); G.ball(0.05, x, y + 0.62, z + 0.42, C.brass);
  };

  for (const w of wings) {
    // ================= CÁNH 2 TẦNG =================
    for (const b of [B, G, Lg]) b.pre = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(w.x, Y, w.z);
    const zf = D / 2;                                                   // mặt trước (tây)
    cbox(B, L + 0.3, 0.2, D + 0.7, 0, -0.05, 0.18, C.stone, 0.05);       // bệ nền + bậc thấp ra sân
    B.box(L, 0.04, D - 0.4, 0, 0.15, -0.1, C.floor);
    // tường sau (đông) 2 tầng + chân đá + gờ tầng
    B.box(L, HT, T, 0, 0, -zf + T / 2, C.wall);
    cbox(B, L + 0.04, MOD.plinth, T + 0.16, 0, 0, -zf + T / 2, C.stone, 0.05);
    for (const s of [-1, 1]) B.box(T, HT, D, s * (L / 2 - T / 2), 0, 0, C.wall);                 // tường hồi 2 đầu
    // tầng trệt: hành lang vòm cuốn 8 nhịp (mặt vòm đùn 1 khối) + trụ áp + đế trụ đá
    const xs = []; for (let i = 0; i <= 8; i++) xs.push(-L / 2 + i * BAY);
    arcadeFront(B, G, xs, 0.15 + 2.1, floorY(1), rise, 0.3, 0.42, zf - 0.21);
    for (const x of xs.slice(1, -1)) B.group(x, 0.15, zf - 0.21, 0, () => column(B, 0, 0, 2.1));   // cột tròn đế đá dưới mỗi chân vòm
    for (const x of [xs[0], xs[8]]) cbox(B, 0.62, 2.25, 0.5, x - Math.sign(x) * 0.31, 0, zf - 0.21, C.wall, 0.04);
    B.box(L - 0.2, 0.2, D - 0.5, 0, floorY(1) - 0.2, -0.1, C.ceil);      // trần hành lang = sàn lầu
    // gờ ban công đá giữa 2 tầng (nhô 0,31 m) + lan can con tiện thấp ở mỗi cửa sổ lầu
    cbox(B, L + 0.2, MOD.cornice * 0.6, 0.62 + T, 0, floorY(1) - 0.16, zf - 0.05, C.trim, 0.04);
    // tầng lầu: tường trước + cửa sổ vòm mỗi nhịp, đèn tường giữa các nhịp
    B.box(L, MOD.floor, T, 0, floorY(1), zf - T / 2, C.wall);
    B.box(L, 0.08, T + 0.1, 0, floorY(1) + 0.92, zf - T / 2, C.trim);
    G.pre = B.pre;
    for (let i = 0; i < 8; i++) {
      const u = -L / 2 + (i + 0.5) * BAY;
      archWindow(B, G, G, u, floorY(1) + 0.95, zf, 0.8, 0.8 * PHI + 0.4, (i + (w.s > 0 ? 1 : 0)) % 3 ? 0 : 1 + i % 5);
      for (let k = -2; k <= 2; k++) G.cyl(0.035, 0.035, 0.5, u + k * 0.2, floorY(1) + 0.32, zf + 0.12, C.trim, 5);   // lan can con tiện
      G.box(1.0, 0.06, 0.12, u, floorY(1) + 0.82, zf + 0.12, C.trim);
    }
    B.group(0, 0, 0, Math.PI, () => { G.pre = B.pre; for (let i = 0; i < 8; i++) if (i % 2) archWindow(B, G, G, -L / 2 + (i + 0.5) * BAY, floorY(1) + 0.95, zf, 0.8, 0.8 * PHI + 0.4, 0); });   // mặt sau nhìn vào sân trường
    G.pre = B.pre;
    for (let i = 1; i < 8; i++) wallLamp(G, -L / 2 + i * BAY, floorY(1) + 1.55, zf);
    for (let i = 1; i < 8; i++) upLight(xs[i], 0.15, zf + 0.3);                                    // hắt sáng từng cột vòm lên tới gờ ban công
    for (let i = 0; i < 8; i++) pendant(-L / 2 + (i + 0.5) * BAY, floorY(1) - 0.2 - 0.62, 0.35);   // đèn treo giữa mỗi nhịp hành lang
    // diềm trán + phào mái răng cưa
    B.box(L, 0.5, T + 0.06, 0, HT - 0.5, zf - T / 2, C.frieze);
    cbox(B, L + 0.3, 0.12, D + 0.5, 0, HT, 0, C.trim, 0.04); cbox(B, L + 0.6, 0.14, D + 0.8, 0, HT + 0.12, 0, C.trim, 0.04);
    for (let x = -L / 2 + 0.2; x < L / 2; x += 0.42) G.box(0.2, 0.18, 0.14, x, HT - 0.2, zf + 0.05, C.trim);
    hipRoofPlus(B, -L / 2 - 0.5, -D / 2 - 0.5, L / 2 + 0.5, D / 2 + 0.5, HT + 0.26, roofRise(D + 1), 8);
    // máng xối + ống thoát nước 2 đầu mặt trước
    G.box(L + 0.9, 0.12, 0.16, 0, HT + 0.12, zf + 0.42, C.iron);
    for (const s of [-1, 1]) G.cyl(0.06, 0.06, HT + 0.1, s * (L / 2 - 0.25), 0, zf + 0.28, C.iron, 6);
    // dây leo 3 trụ, chậu hoa ở chân trụ giữa
    for (const i of [1, 4, 7]) vine(G, xs[i], zf + 0.12, floorY(1) - 0.6, i + (w.s > 0 ? 3 : 0), 0, 1, 0.15);
    for (const i of [2, 6]) { G.cyl(0.32, 0.24, 0.42, xs[i], 0.15, zf + 0.55, PAL.roof.hex, 8); for (let k = 0; k < 5; k++) G.ball(0.13, xs[i] + Math.cos(k * 2.4) * 0.16, 0.66, zf + 0.55 + Math.sin(k * 2.4) * 0.16, FC.flowers[k]); G.ball(0.26, xs[i], 0.58, zf + 0.55, FC.vine2, 1, 0.7, 1); }
    // va chạm: tường sau, 2 tường hồi (chừa không), trụ vòm, bệ bước lên được
    wbox(w.x, w.z, -L / 2, L / 2, -zf - 0.08, -zf + T + 0.08, Y + HT);
    for (const s of [-1, 1]) wbox(w.x, w.z, s * L / 2 - (s > 0 ? T : 0), s * L / 2 + (s < 0 ? T : 0), -zf, zf, Y + HT);
    for (const x of xs.slice(1, -1)) wbox(w.x, w.z, x - 0.28, x + 0.28, zf - 0.49, zf + 0.07, Y + floorY(1));
    ctx.decks && ctx.decks.push((([ax, az], [bx, bz]) => ({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), y: Y + 0.15 }))(toW(w.x, w.z, -L / 2 + T, -zf + T), toW(w.x, w.z, L / 2 - T, zf + 0.5)));

    // ================= LẦU THÁP ĐẦU CÁNH (3 tầng + tháp đồng hồ) =================
    for (const b of [B, G, Lg]) b.pre = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(w.tx, Y, w.tz);
    const a = A, h = HT3;
    cbox(B, a + 0.4, 0.2, a + 0.4, 0, -0.05, 0, C.stone, 0.05);
    B.box(a, h, a, 0, 0, 0, C.wall);
    cbox(B, a + 0.12, MOD.plinth + 0.2, a + 0.12, 0, 0, 0, C.stone, 0.06);
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (let k = 0; k < 13; k++) {              // góc đá chẻ so le (quoin) 13 viên
      const y = MOD.plinth + 0.2 + k * (h - MOD.plinth - 0.7) / 13, long = k % 2 ? 0.62 : 0.38;
      G.box(long, 0.34, 0.12, s * (a / 2 - long / 2 + 0.06), y, t * (a / 2 + 0.02), C.trim); G.box(0.12, 0.34, long, s * (a / 2 + 0.02), y, t * (a / 2 - long / 2 + 0.06), C.trim);
    }
    for (let n = 1; n <= 2; n++) cbox(B, a + 0.3, 0.22, a + 0.3, 0, floorY(n) - 0.12, 0, C.trim, 0.04);   // gờ tầng
    // cửa sổ 3 mặt (trước tây, 2 hông), mặt trước tầng trệt: cửa vòm lớn có bậc + mái vòm cong trên cửa
    for (const [ry, faces] of [[0, 2], [Math.PI / 2, 2], [-Math.PI / 2, 2]]) {
      B.group(0, 0, 0, ry, () => { G.pre = B.pre;
        for (let n = 0; n < 3; n++) for (let k = 0; k < faces; k++) {
          if (ry === 0 && n === 0) continue;
          if (n < 2 && ry === -w.s * Math.PI / 2) continue;   // mặt hông áp vào cánh: chỉ lầu 3 có cửa sổ
          archWindow(B, G, G, (k - (faces - 1) / 2) * a / 2.618, floorY(n) + 0.95, a / 2, 0.8, 0.8 * PHI + 0.4, (n + k) % 2 ? 0 : 2);
        }
      });
    }
    G.pre = B.pre;
    { const dw = 1.6, dh = 2.6; B.box(dw + 0.5, dh + 0.4, 0.1, 0, MOD.plinth, a / 2 + 0.03, C.trim); B.box(dw, dh, 0.08, 0, MOD.plinth, a / 2 + 0.06, C.wood);
      G.box(0.05, dh - 0.1, 0.04, 0, MOD.plinth, a / 2 + 0.11, PAL.woodD.hex); G.ball(0.06, 0.25, MOD.plinth + 1.1, a / 2 + 0.13, C.brass); G.ball(0.06, -0.25, MOD.plinth + 1.1, a / 2 + 0.13, C.brass);
      for (let k = 0; k < 3; k++) cbox(B, dw + 1.4 - k * 0.3, 0.15, 0.4, 0, k * 0.15, a / 2 + 0.6 - k * 0.39, C.stone, 0.03);    // 3 bậc thềm (0,15 × 0,39)
      cbox(B, dw + 1.0, 0.14, 0.9, 0, MOD.plinth + dh + 0.35, a / 2 + 0.45, C.trim, 0.04);                                     // ô văng đá trên cửa
      wallLamp(G, -dw / 2 - 0.55, MOD.plinth + 1.6, a / 2); wallLamp(G, dw / 2 + 0.55, MOD.plinth + 1.6, a / 2);
      for (const s of [-1, 1]) upLight(s * (a / 2 - 0.42), 0.15, a / 2 + 0.32);                    // hắt sáng 2 góc đá chẻ
      for (const s of [-1, 1]) { G.cyl(0.34, 0.26, 0.5, s * (dw / 2 + 1.0), 0, a / 2 + 0.9, PAL.roof.hex, 8); G.ball(0.4, s * (dw / 2 + 1.0), 0.75, a / 2 + 0.9, PAL.leaf.hex, 1, 1.2, 1); }
    }
    cbox(B, a + 0.4, 0.14, a + 0.4, 0, h, 0, C.trim, 0.04); cbox(B, a + 0.8, 0.16, a + 0.8, 0, h + 0.14, 0, C.trim, 0.04);
    hipRoofPlus(B, -a / 2 - 0.55, -a / 2 - 0.55, a / 2 + 0.55, a / 2 + 0.55, h + 0.3, roofRise(a + 1.1) * 0.62, 8);
    bellTower(B, 0, h + 0.3 + roofRise(a + 1.1) * 0.62 - 0.2, 0, a / P2, 0, true);                // tháp đồng hồ quay ra quảng trường (+z cục bộ = tây)
    G.box(a + 1.2, 0.12, 0.16, 0, h + 0.18, a / 2 + 0.52, C.iron);
    wbox(w.tx, w.tz, -a / 2 - 0.06, a / 2 + 0.06, -a / 2 - 0.06, a / 2 + 0.06, Y + h);
    vine(G, -a / 2 - 0.1, a / 2 + 0.1, h * 0.55, 7 + w.s, 0, 1, 0.2);
  }

  // ================= XUẤT: 4 draw call =================
  const _w = new THREE.Vector3();
  for (const g of B.geos) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { _w.fromBufferAttribute(p, i); const k = 0.8 + 0.2 * Math.min(1, Math.max(0, (_w.y - Y) / 2.4)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }   // AO giả chân tường
  const body = B.mesh(archMat({ ground: Y, wash: true }), true); body.name = 'school-front'; addOutline(body);
  const det = G.mesh(archMat({ ground: Y, wash: true }), false); det.name = 'school-front-detail';
  const gm = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); GLOW_MATS.push(gm);
  const glow = Lg.mesh(gm, false); glow.name = 'school-front-glow';
  const root = new THREE.Group(); root.name = 'school-front-root'; scene.add(root);
  for (const m of [body, det, glow]) if (m) { root.add(m); meshes.push(m); }
  shadowCells(body);
  applyBaked('school-front', root);
  return { tris: Math.round(B.tris + G.tris + Lg.tris) };
}
