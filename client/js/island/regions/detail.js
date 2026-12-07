// regions/detail.js — LỚP CHI TIẾT ĐỢT 2 cho reg:coral · Quần đảo San Hô (concept: antigravity-viec/ket-qua/…-nhom-n/reg_coral).
// Dù sọc lớn + ghế nằm + lửa trại, viền chòi + hàng rào hải đăng, cầu tàu + kayak/thuyền, 65 san hô nổi, 48 sao biển/vỏ ốc, 36 dừa InstancedMesh, 28 đá đảo phụ, 120 bụi cây, viền bọt sóng quanh 5 đảo.
import { Detail, COL, TAU } from '../detail/kit-n3.js';
import { ISLETS, REEF_Y } from './plan.js';

export function buildDetail(ctx, g, R) {
  const k = new Detail('san-ho', 20261209), rnd = k.rnd, h = R.h, c = R.c, L0 = Math.hypot(c[0], c[1]), D = [c[0] / L0, c[1] / L0];
  const taken = [[-13, -13, 3.6], [8, 21, 6.2], [13, -8, 1.8], [-8, 13, 1.8]];
  const free = (u, v, r) => taken.every(t => Math.hypot(t[0] - u, t[1] - v) > t[2] + r);
  const take = (u, v, r) => taken.push([u, v, r]);
  const cols = [], addCol = (u, v, r) => { if (ctx && ctx.colliders) { const [wx, wz] = R.toWorld(u, v), col = { x: wx, z: wz, r }; ctx.colliders.push(col); cols.push(col); } };
  if (g) g.userData.cols = cols;
  const onShore = (u, v, lo = 0.8) => h(u, v) > lo && ISLETS.some(([iu, iv, r]) => Math.hypot(u - iu, v - iv) < r - 2.2);

  // lối cát nối chòi (8, 21) → hải đăng (−13, −13) → cầu tàu (bờ phía đảo chính)
  let rb = 0; while (rb < R.R + 30 && h(-D[0] * rb, -D[1] * rb) > 1.2) rb += 0.5;
  const pierU = t => [D[0] * t, D[1] * t], shoreT = -rb + 3, seaT = -rb - 21;   // t dọc trục D: từ ngoài khơi (seaT) vào bờ (shoreT)
  const [sx, sz] = pierU(shoreT + 1);
  const PATH = [[8, 16], [3, 6], [-5, -2], [-12, -8.5], [-9, -20], [sx, sz]];
  const path = new (class { constructor() { this.pts = PATH.map(([x, z]) => [x, z]); } })();
  const spaced = (() => { const out = [], P = path.pts; let acc = 0, need = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (need <= acc + L) { const t = (need - acc) / L; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L]); need += 6.2; } acc += L; } return out; })();

  // 1 · dù che nắng sọc lớn (8) + 2 · ghế nằm bãi biển gỗ + khăn + thùng gỗ (concept ground) + đống lửa trại
  const UM = [[COL.red, COL.white], [COL.yellow, COL.white], [COL.orange, COL.white], [COL.red, COL.white], [COL.yellow, COL.white], [COL.blue, COL.white], [COL.red, COL.white], [COL.orange, COL.white]];
  let nu = 0, nl = 0;
  for (const [u, v] of [[-21, 5], [-3, 15.5], [17, 6.5], [14, -15], [-20, -6], [22, -2.5], [0, -22], [18, 16]]) {
    if (nu >= 8 || !onShore(u, v, 1.0) || !free(u, v, 2.2)) continue;
    const y = h(u, v); take(u, v, 2.4); addCol(u, v, 0.35); const [c1, c2] = UM[nu++];
    k.umbrella(u, y - 0.03, v, 1.75, 2.55, c1, c2, 0.1);
    if (nu === 1) {
      // thảm biển & 2 thùng gỗ cạnh dù đầu tiên giống concept ground
      k.in('soft', () => k.frame(u + 0.4, h(u + 0.4, v + 0.9) + 0.03, v + 0.9, 0.25, () => k.box(0, 0, 0, 1.3, 0.04, 1.9, COL.pink)));
      k.crate(u + 2.0, h(u + 2.0, v + 0.4), v + 0.4, 0.2, 0.58, COL.wood);
      k.crate(u + 2.2, h(u + 2.2, v - 0.4), v - 0.4, -0.3, 0.52, COL.woodD);
    }
    for (const [dx, dz, ry] of [[-1.55, 1.05, 0.5], [1.55, 0.65, -0.3]]) if (nl < 14 && onShore(u + dx, v + dz, 0.85)) {
      const ly = h(u + dx, v + dz), lc = [COL.blue, COL.yellow, COL.red, COL.orange][nl % 4];
      k.lounger(u + dx, ly - 0.03, v + dz, ry + (u > 0 ? 0 : Math.PI), lc);
      addCol(u + dx, v + dz, 0.55);
      k.in('soft', () => k.frame(u + dx * 0.6, ly + 0.03, v + dz + 1.2, ry, () => k.box(0, 0, 0, 1.15, 0.035, 1.9, [COL.teal, COL.orange, COL.blue, COL.yellow][nl % 4])));
      nl++;
    }
  }
  for (const [u, v] of [[10, -20], [-14, 16], [12, 11]]) { if (nl >= 14 || !onShore(u, v, 0.85)) continue; k.lounger(u, h(u, v) - 0.03, v, rnd() * TAU, [COL.blue, COL.yellow, COL.red][nl % 3]); nl++; }
  // lửa trại & khúc gỗ ngồi bãi biển (góc dưới phải theo concept)
  { const fu = 17, fv = 21, fy = h(fu, fv); if (onShore(fu, fv, 0.7)) { take(fu, fv, 2.0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.rock(fu + Math.cos(a) * 0.65, fy - 0.04, fv + Math.sin(a) * 0.65, 0.25, COL.stoneD, false); }
    k.in('soft', () => { k.cone(fu, fy + 0.05, fv, 0.36, 0.72, COL.orange, 5); k.cone(fu, fy + 0.1, fv, 0.22, 0.55, COL.yellow, 5); });
    k.in('glow', () => k.ball(fu, fy + 0.22, fv, 0.2, COL.glow));
    k.barrel(19.2, h(19.2, 18.5), 18.5, 0.32, 0.78); k.crate(18.5, h(18.5, 17.5), 17.5, 0.4, 0.55);
  } }

  // hàng rào gỗ quanh chân hải đăng (-13, -13) (soft, chừa lối mở phía đông nam hướng về trạm)
  k.fence(-16.2, -16.2, -9.8, -16.2, h, 0.82, COL.wood, COL.woodD, 1.6, true);
  k.fence(-16.2, -16.2, -16.2, -9.8, h, 0.82, COL.wood, COL.woodD, 1.6, true);
  k.fence(-16.2, -9.8, -12.6, -9.8, h, 0.82, COL.wood, COL.woodD, 1.6, true);
  k.fence(-9.8, -16.2, -9.8, -12.6, h, 0.82, COL.wood, COL.woodD, 1.6, true);

  // 3 · chòi trạm nghiên cứu (8, 21): viền mái, cửa chớp xanh, hoa dưới cửa sổ, bậc thềm, đèn treo hiên, thùng gỗ
  { const sy = h(8, 21), X0 = 4.8, X1 = 11.2, ZF = 23.4, ZB = 18.6, ZR = 21, YE = sy + 4.2, YR = sy + 5.6;
    k.count('choi', 1);
    k.bar([X0, YE, ZF], [X1, YE, ZF], 0.13, COL.white, 0.2); k.bar([X0, YE, ZB], [X1, YE, ZB], 0.13, COL.white, 0.2); k.bar([X0, YR, ZR], [X1, YR, ZR], 0.2, COL.green, 0.22);
    for (const x of [X0, X1]) { k.bar([x, YE, ZF], [x, YR, ZR], 0.12, COL.white, 0.2); k.bar([x, YE, ZB], [x, YR, ZR], 0.12, COL.white, 0.2); k.bar([x, YE - 0.1, ZB], [x, YE - 0.1, ZF], 0.1, COL.green, 0.1); }
    for (const [wx] of [[6.4], [8.6]]) for (const [dx, w] of [[-0.42, 0.34], [1.2 + 0.42, 0.34]]) k.box(wx + dx, sy + 2.95, 23.06, w, 1.15, 0.05, COL.green);
    for (const wx of [7.0, 9.2]) { k.box(wx, sy + 2.25, 23.14, 1.3, 0.2, 0.28, COL.wood); k.in('soft', () => { for (let i = 0; i < 5; i++) k.ball(wx - 0.5 + i * 0.25, sy + 2.42, 23.14, 0.1, [COL.red, COL.yellow, COL.white, COL.pink, COL.orange][i], 1, 0.9, 1, 5); }); }
    for (let i = 0; i < 4; i++) k.box(8, sy + 0.2 + i * 0.35, 24.1 + (3 - i) * 0.55, 1.8, 0.14, 0.55, i % 2 ? COL.woodL : COL.wood);   // bậc thềm (trang trí sát đất)
    for (const x of [4.6, 11.4]) { k.cyl(x, sy + 1.6, 23.3, 0.05, 1.0, COL.wood, 5); } k.bar([4.6, sy + 2.5, 23.3], [11.4, sy + 2.5, 23.3], 0.06, COL.wood); k.bar([4.6, sy + 2.5, 23.3], [4.6, sy + 2.5, 18.7], 0.06, COL.wood); k.bar([11.4, sy + 2.5, 23.3], [11.4, sy + 2.5, 18.7], 0.06, COL.wood);
    k.in('glow', () => k.ball(8, sy + 3.9, 23.7, 0.16, COL.glow, 1, 1.3, 1, 5)); k.bar([8, YE - 0.05, 23.5], [8, sy + 4.0, 23.7], 0.04, COL.iron);
    k.barrel(12.2, h(12.2, 22), 22.3, 0.32, 0.78); k.barrel(12.9, h(12.9, 21.2), 21.4, 0.32, 0.78, COL.woodL); k.crate(4.2, sy + 1.6, 21.5, 0.2, 0.5); k.crate(11.2, sy + 1.6, 22.7, 0.7, 0.45, COL.woodL);
  }

  // 4 · cầu tàu gỗ & phao neo + 3 kayak & 1 thuyền buồm neo quanh cầu tàu
  { const [ox, oz] = pierU(seaT), ry = Math.atan2(D[0], D[1]), PY = 1.6;
    k.frame(ox, 0, oz, ry, () => {
      for (const s of [3.2, 8.2, 13.2, 18.2]) for (const x of [-1.15, 1.15]) k.bollard(x, PY, s, 0.78);
      for (const x of [-1.35, 1.35]) { const P = [0, 5, 10, 15, 20].map(s => [x, PY + 0.88, s]); for (let i = 0; i < 4; i++) k.rope(P[i], P[i + 1], 0.22, 6, 0.04, COL.rope); k.count('day-thung', 4); }
      for (const [x, s, c1] of [[-3.4, 6, COL.red], [3.5, 11, COL.red], [-3.2, 17, COL.red], [3.3, 3, COL.yellow]]) { k.cyl(x, -0.32, s, 0.42, 0.55, c1, 9, 0.34); k.cyl(x, 0.2, s, 0.4, 0.14, COL.white, 9, 0.4); k.cone(x, 0.34, s, 0.3, 0.42, c1, 9); k.in('glow', () => k.ball(x, 0.82, s, 0.09, COL.glow)); k.count('phao-neo'); }
      k.signpost(1.95, PY, 2.2, Math.PI, 1.2, 2.1, COL.blue, COL.yellow); k.signpost(-1.95, PY, 21.6, 0, 1.2, 2.1, COL.blue, COL.yellow);
      k.kayak(3.1, -0.02, 15.5, 0.35, COL.yellow, COL.red);
      k.kayak(-3.2, -0.02, 12.0, -0.4, COL.orange, COL.white);
      k.sailboat(5.2, -0.06, 6.0, 0.4, 3.2, COL.white, COL.red, COL.creamL);
    }); }
  k.kayak(-35, -0.02, 24, 0.8, COL.orange, COL.yellow);
  k.kayak(-44, -0.02, -30, -0.5, COL.yellow, COL.blue);
  k.sailboat(-28, -0.06, -42, 0.5, 3.0, COL.white, COL.blue, COL.white);

  // 5 · rạn san hô nông màu sắc (95) nổi sát mặt nước nông quanh 5 đảo
  { const CC = [COL.red, COL.orange, COL.yellow, COL.blue, COL.pink, COL.purple, COL.teal]; let n = 0, gg = 0;
    while (n < 95 && gg++ < 2400) { const [iu, iv, ir] = ISLETS[n % 5 === 4 ? 1 + (n >> 2) % 4 : (n % 3 === 0 ? 0 : (n >> 1) % 5)], a = rnd() * TAU, r = ir + 2.2 + rnd() * 11.5, u = iu + Math.cos(a) * r, v = iv + Math.sin(a) * r, hy = h(u, v);
      if (hy > 0.15 || hy < REEF_Y - 1.2 || ISLETS.some(([a2, b2, r2]) => Math.hypot(u - a2, v - b2) < r2 + 1.4) || (Math.abs(u - pierU(seaT)[0]) < 7 && Math.abs(v - pierU(seaT)[1]) < 8)) continue;
      const y = Math.max(-0.24, hy), col = CC[Math.floor(rnd() * CC.length)], col2 = CC[Math.floor(rnd() * CC.length)], s = 1.25 + rnd() * 0.75, type = n % 4; n++;
      k.in('soft', () => {
        if (type === 0) { for (let i = 0; i < 5; i++) { const b = i / 5 * TAU; k.bar([u, y, v], [u + Math.cos(b) * 0.55 * s, y + (0.58 + rnd() * 0.4) * s, v + Math.sin(b) * 0.55 * s], 0.16 * s, i % 2 ? col : col2, 0.06 * s); } k.ball(u, y + 0.15 * s, v, 0.34 * s, col, 1, 0.7, 1, 6); }
        else if (type === 1) { k.ball(u, y + 0.22 * s, v, 0.58 * s, col, 1.2, 0.65, 1.05, 7); k.ball(u + 0.32 * s, y + 0.16 * s, v + 0.22 * s, 0.34 * s, col2, 1, 0.7, 1, 6); }
        else if (type === 2) { k.cyl(u, y, v, 0.13 * s, 0.42 * s, COL.stone, 5); k.cyl(u, y + 0.4 * s, v, 0.65 * s, 0.12 * s, col, 9, 0.54 * s); k.cyl(u + 0.52 * s, y, v + 0.2 * s, 0.11 * s, 0.32 * s, col2, 5, 0.18 * s); }
        else { for (let i = 0; i < 6; i++) { const b = i / 6 * TAU; k.cyl(u + Math.cos(b) * 0.34 * s, y, v + Math.sin(b) * 0.34 * s, 0.08 * s, (0.54 + (i % 3) * 0.22) * s, i % 2 ? col : col2, 5, 0.11 * s); } }
      }); k.count('san-ho'); } }

  // 6 · sao biển năm cánh (24) & vỏ ốc (24) rải mép nước bãi cát
  { let n = 0, gg = 0; while (n < 48 && gg++ < 1500) { const [iu, iv, ir] = ISLETS[(n * 3) % 5], a = rnd() * TAU, r = ir * (0.68 + rnd() * 0.28), u = iu + Math.cos(a) * r, v = iv + Math.sin(a) * r, y = h(u, v); if (y < 0.25 || y > 1.8 || !free(u, v, 0.45)) continue;
      k.in('soft', () => {
        if (n % 2 === 0) { const col = [COL.orange, COL.red, COL.pink][(n >> 1) % 3]; for (let i = 0; i < 5; i++) { const b = i / 5 * TAU + a; k.bar([u, y + 0.05, v], [u + Math.cos(b) * 0.4, y + 0.04, v + Math.sin(b) * 0.4], 0.13, col, 0.05); } k.ball(u, y + 0.06, v, 0.13, col, 1, 0.55, 1, 5); }
        else { k.cone(u, y + 0.03, v, 0.15, 0.32, COL.cream, 5, a, 0.4, 0); k.ball(u + Math.sin(a) * 0.16, y + 0.08, v + Math.cos(a) * 0.16, 0.1, COL.creamL, 1, 0.85, 1, 5); }
      }); k.count(n % 2 === 0 ? 'sao-bien' : 'vo-oc'); n++; } }

  // 7 · 38 dừa InstancedMesh (mảnh cong, tán xanh tươi theo concept) + bụi cây gom quanh gốc dừa & mỏm đá + bọt sóng 5 đảo
  { let n = 0, gg = 0; const palmPts = [];
    const addPalm = (iu, iv, ir, maxN, minR, maxR, angleFilter) => {
      let c2 = 0, t2 = 0;
      while (c2 < maxN && t2++ < 350) {
        const a = rnd() * TAU, r = ir * (minR + rnd() * (maxR - minR)), u = iu + Math.cos(a) * r, v = iv + Math.sin(a) * r, y = h(u, v);
        if (y < 0.85 || !free(u, v, 2.2) || (angleFilter && !angleFilter(u, v))) continue;
        const s = 0.88 + rnd() * 0.38; take(u, v, 1.9); addCol(u, v, 0.55 * s);
        const col = (n + c2) % 6 === 0 ? COL.meadow : (n + c2) % 3 === 0 ? COL.leaf : (n + c2) % 2 ? COL.grassL : COL.grass;
        k.palmInst(u, y - 0.1, v, s, rnd() * TAU, col);
        palmPts.push([u, y, v, s]);
        c2++; n++;
      }
    };
    // chừa dải cát thoáng góc tây-tây bắc (u < -8, v ∈ [-8, 16]) để thấy đường bờ biển & dù như concept ground
    addPalm(ISLETS[0][0], ISLETS[0][1], ISLETS[0][2], 14, 0.06, 0.58, (u, v) => !(u < -10 && v > -6 && v < 16));
    // 1 cây dừa nghiêng đặc trưng ven mép nước (vị trí giống concept ground)
    { const pu = -23.5, pv = 16.5, py = h(pu, pv); if (py > 0.6) { take(pu, pv, 2.0); addCol(pu, pv, 0.5); k.palmInst(pu, py - 0.1, pv, 0.92, 2.6, COL.grassL); palmPts.push([pu, py, pv, 0.92]); } }
    for (let i = 1; i < ISLETS.length; i++) addPalm(ISLETS[i][0], ISLETS[i][1], ISLETS[i][2], 6, 0.1, 0.65);   // 6 dừa trên mỗi đảo phụ
    // đá tảng cụm giữa các đảo phụ & rìa đảo chính (26)
    for (let i = 1; i < ISLETS.length; i++) {
      const [iu, iv, ir] = ISLETS[i];
      for (let j = 0; j < 5; j++) {
        const a = rnd() * TAU, r = ir * (0.15 + rnd() * 0.55), u = iu + Math.cos(a) * r, v = iv + Math.sin(a) * r, y = h(u, v);
        if (!free(u, v, 1.0)) continue; const sc = 0.9 + rnd() * 0.8; take(u, v, 1.0); addCol(u, v, sc * 0.65); k.rock(u, y - 0.12, v, sc, j % 2 ? COL.rock : COL.rockM, true);
      }
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + 0.2, r = ISLETS[0][2] * (0.68 + rnd() * 0.22), u = Math.cos(a) * r, v = Math.sin(a) * r, y = h(u, v);
      if (y > 0.4 && free(u, v, 1.2) && !(u < -12 && v > -4 && v < 18)) { const sc = 0.75 + rnd() * 0.65; take(u, v, 1.0); if (sc >= 0.7) addCol(u, v, sc * 0.65); k.rock(u, y - 0.1, v, sc, COL.rockL, true); }
    }
    n = 0; gg = 0; while (n < 20 && gg++ < 900) { const [iu, iv, ir] = ISLETS[n % 5], a = rnd() * TAU, r = ir * (0.25 + rnd() * 0.55), u = iu + Math.cos(a) * r, v = iv + Math.sin(a) * r, y = h(u, v); if (y < 0.9 || !free(u, v, 0.9) || (iu === 0 && u < -10 && v > -4 && v < 18)) continue; take(u, v, 0.8);
      const s = 0.85 + rnd() * 0.5; k.count('dua-dai'); k.in('soft', () => { for (let i = 0; i < 9; i++) { const b = i / 9 * TAU + rnd() * 0.3; k.bar([u, y + 0.08, v], [u + Math.cos(b) * 0.85 * s, y + (0.55 + (i % 3) * 0.12) * s, v + Math.sin(b) * 0.85 * s], 0.13 * s, i % 2 ? COL.grassL : COL.leaf, 0.03); } k.cone(u, y, v, 0.16 * s, 0.9 * s, COL.grass, 5); k.ball(u, y + 0.2 * s, v, 0.12 * s, COL.orange, 1, 1.2, 1, 5); }); n++; }
    for (const [iu, iv, ir] of ISLETS) {
      k.patch(iu, iv, ir * 0.92, ir * 0.86, COL.sandWet, h, 12, rnd() * TAU, 0.015);
      k.patch(iu, iv, ir * 0.56, ir * 0.5, COL.sand, h, 10, rnd() * TAU, 0.025);
    }
    // gom bụi cây & cỏ dại quanh gốc dừa và trên các đảo phụ (bãi cát giữa đảo chính sạch thoáng như concept)
    palmPts.forEach(([pu, py, pv], idx) => {
      for (let j = 0; j < 2; j++) {
        const a = rnd() * TAU, d = 0.4 + rnd() * 0.7, bx = pu + Math.cos(a) * d, bz = pv + Math.sin(a) * d;
        k.bush(bx, h(bx, bz) - 0.04, bz, 0.55 + rnd() * 0.45, rnd() * TAU, (idx + j) % 3 === 0 ? COL.leaf : COL.grassL);
      }
    });
    n = 0; gg = 0; while (n < 44 && gg++ < 900) { const [iu, iv, ir] = ISLETS[1 + (n % 4)], a = rnd() * TAU, r = ir * (0.15 + rnd() * 0.6), u = iu + Math.cos(a) * r, v = iv + Math.sin(a) * r, y = h(u, v); if (y < 0.9 || !free(u, v, 0.9)) continue; k.bush(u, y - 0.04, v, 0.7 + rnd() * 0.58, rnd() * TAU, n % 4 === 0 ? COL.leafD : n % 2 ? COL.grassL : COL.grass); n++; }
    // viền bọt sóng trắng quanh cả 5 đảo cát
    ISLETS.forEach(([iu, iv, ir], idx) => k.foamRing(iu, iv, a => { let rr = ir - 3; while (rr < ir + 10 && h(iu + Math.cos(a) * rr, iv + Math.sin(a) * rr) > 0.05) rr += 0.5; return rr + 0.8; }, idx ? 20 : 38, 1.15, 0.045));
  }

  // 9 · thùng đồ lặn & ván lướt (6): bình khí + hòm xanh/vàng/đỏ cạnh cầu tàu (bờ) và trước hiên chòi
  { const gear = (u, v, ry, ci) => { const y = h(u, v) - 0.02; k.frame(u, y, v, ry, () => {
      k.box(0, 0.3, 0, 0.9, 0.6, 0.6, [COL.blue, COL.yellow, COL.red][ci % 3]); k.box(0, 0.62, 0, 0.96, 0.05, 0.66, COL.woodD);
      for (const x of [-0.25, 0.25]) { k.cyl(x, 0.65, 0.05, 0.11, 0.62, [COL.yellow, COL.blue][ci % 2], 8, 0.11); k.ball(x, 1.27, 0.05, 0.11, COL.stone, 1, 0.8, 1, 6); k.cyl(x, 1.3, 0.05, 0.035, 0.12, COL.brass, 5); }
      k.bar([0.7, 0, -0.1], [0.45, 1.75, -0.15], 0.3, [COL.red, COL.yellow, COL.blue][(ci + 1) % 3], 0.06); k.bar([0.4, 0, 0.1], [0.62, 1.62, 0.12], 0.26, COL.white, 0.05); }); k.count('do-lan'); };
    gear(-1.2 + pierU(shoreT - 0.3)[0], h(...pierU(shoreT - 0.3)) > 0.6 ? pierU(shoreT - 0.3)[1] + 3 : pierU(shoreT)[1] + 4, 0.4, 0);
    gear(pierU(shoreT)[0] + 3.5, pierU(shoreT)[1] + 5, -0.6, 1); gear(9, 26.8, 0.2, 2); gear(5.5, 26.5, -0.3, 0); gear(14, 24.5, 0.9, 1); gear(-4, 8, 1.2, 2); }

  // 10 · đèn cọc tre bờ biển (10) dọc lối cát chòi → hải đăng → cầu tàu: thân tre vàng, chụp đèn tre, lồng đèn phát sáng
  spaced.slice(0, 10).forEach(([x, z, dx, dz], i) => { const s = i % 2 ? 1 : -1, u = x - dz * 1.9 * s, v = z + dx * 1.9 * s, y = h(u, v); if (y < 0.5) return;
    k.cyl(u, y - 0.05, v, 0.075, 2.2, COL.bamboo, 6, 0.06); for (const o of [0.7, 1.4]) k.cyl(u, y + o, v, 0.1, 0.05, COL.straw, 6); k.cone(u, y + 2.3, v, 0.28, 0.22, COL.straw, 6); k.cyl(u, y + 2.18, v, 0.14, 0.04, COL.straw, 6);
    k.in('glow', () => k.cyl(u, y + 1.86, v, 0.11, 0.3, COL.glow, 6, 0.13)); k.count('den-tre'); });

  return k.finish(g, { khu: 'reg_coral' });
}
