// sample/plaza.js — QUẢNG TRƯỜNG MẪU TRƯỚC CỔNG TRƯỜNG (khu mẫu chuẩn để nhân phong cách ra các khu khác)
// Bố cục theo π và φ: sân tròn bán kính R = 13 m (Fibonacci), tâm nằm trên trục cổng.
//   • tâm: TƯỢNG RUBIK 3×3 thật (27 khối con bo góc + 54 miếng dán lõm nhẹ), luôn xoay ngẫu nhiên 1 trong 9 lớp mỗi 1 + 1/φ² ≈ 1,38 s
//   • nền: khảm hướng dương (góc vàng 137,5°, lộ 13 & 21 vòng xoắn Fibonacci) → vòng đồng R/φ² → xoắn ốc vàng → vòng R/φ
//   • 8 đèn cổ điển cao φ³ ≈ 4,24 m cách đều 2π/8; 4 ghế đá cong nhìn về tượng; 2 cây đa cổ thụ có bồn tròn trên vòng R/φ
//   • viền đá + bậc thềm thấp + bồn hoa hình lưỡi liềm chuyển dần ra bãi cỏ; lối đi toả ra theo góc vàng; không rào chắn
//   • bảng "Thị trấn xây bằng Toán" đứng thẳng ở mép bắc, quay về tâm (không che cổng)
// Hiệu năng: 8 draw call (nền · khối đá · viền khối · cây hoa · đèn phát sáng · thân Rubik · miếng dán · chữ); chi tiết nhỏ không đổ bóng.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Batch, GLOW_MATS } from '../decor.js';
import { toon, gradientMap } from '../style.js';
import { PLAZA_RP, PLAZA_LANE, PLAZA_RO, PLAZA_C } from '../layout.js';
import { applyBaked } from '../baked.js';
import { buildBodhi } from '../opening/bodhi.js';
import { PHI, PI, FIB, GATE3, BLOCKS, LOT_W, LOT_L, HOUSE_W, HOUSE_D, HOUSE_V1, RING_ROAD_R, ROAD_W, ZONES_N, LOTS_N } from '../layout.js';

const GA = PI * (3 - Math.sqrt(5));          // góc vàng ≈ 137,5°
const R = PLAZA_RP;                           // 13 m (Fibonacci): sân lát
// BÙNG BINH (layout.js PLAZA_C): tâm trên trục cổng, mép ngoài (làn xe đạp + gờ) cách bậc cổng 10 m; R = mép ngoài, Rp = sân lát
export const PLAZA = { x: PLAZA_C[0], z: PLAZA_C[1], R: PLAZA_RO, Rp: R, lane: PLAZA_LANE };
// SÂN ĐÓN trước cổng: từ mép bậc cổng (GATE3.x − 3) tới mép ngoài bùng binh (10 m), rộng 2·10/φ; 2 cột đèn cách trục cổng Rg + φ² (Rg = nửa vòm 1,7·φ²/2 → cách mép cửa φ² ≥ 1,6 m), trước bậc φ m
const GATE_RG = 1.7 * PHI * PHI / 2;
PLAZA.fore = { xs: GATE3[0] - 3, hw: 10 / PHI, lamps: [-1, 1].map(s => [GATE3[0] - 3 - PHI, GATE3[1] + s * (GATE_RG + PHI * PHI)]) };
const C = {
  grout: '#cbbd9e', pave: '#ebe2cf', pave2: '#e3d7bf', pave3: '#ddcfb2', border: '#c2b291', step: '#d6cab0',
  gold: '#d9b373', gold3: '#cfa462', gold2: '#b98a49', bronze: '#9b7340', mosaic: '#efe5cf', stone: '#ebe3d2', stone2: '#d2c7b1',
  iron: '#2e2935', lantern: '#ffe28a', bark: '#6d5641', soil: '#6a4e36', bed: '#5f8a3e', leaf: ['#4f9a4a', '#5fae55', '#478d44', '#6bb85c'],
  lane: '#9f7a60', dash: '#f6efe0',   // làn xe đạp: đất nung dịu (độ bão hoà −38 % ≈ 1/φ², ngả nâu đất) — không tranh màu mái ngói/tượng
  flower: ['#e8453c', '#f5c518', '#ffffff', '#e85d8a', '#9b59d0', '#ff8a1f'],
};
// màu chuẩn Rubik: +y trắng, -y vàng, +x đỏ, -x cam, +z xanh lá, -z xanh dương
const RUBIK = { py: '#f4f4ee', ny: '#ffd21f', px: '#d3242c', nx: '#ff6a13', pz: '#15a04f', nz: '#1f5fd1' };

// ---------- hình học phụ ----------
// hình vành khuyên (sector) nằm ngang, mặt hướng lên; a: góc theo (cos a, sin a) trên mặt x–z
function annulus(r0, r1, a0, a1, y, n) {
  n = n || Math.max(2, Math.ceil((a1 - a0) * r1 / 0.45)); const p = [];
  for (let i = 0; i < n; i++) {
    const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
    const A = [r0 * c0, y, r0 * s0], B = [r1 * c0, y, r1 * s0], Cc = [r1 * c1, y, r1 * s1], D = [r0 * c1, y, r0 * s1];
    p.push(...A, ...Cc, ...B, ...A, ...D, ...Cc);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}
// dải xoắn: pts = [[r, a, w], ...] → dải phẳng rộng w dọc đường cong
function ribbon(pts, y) {
  const p = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ra, aa, wa] = pts[i], [rb, ab, wb] = pts[i + 1], q = (r, a) => [r * Math.cos(a), y, r * Math.sin(a)];
    const A = q(ra - wa / 2, aa), B = q(ra + wa / 2, aa), Cc = q(rb + wb / 2, ab), D = q(rb - wb / 2, ab);
    p.push(...A, ...Cc, ...B, ...A, ...D, ...Cc);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}
// tiện tròn (LatheGeometry) từ biên dạng [[r, y], ...]; a0..a1 = cung (mặc định cả vòng)
const lathe = (pts, seg = 32, a0 = 0, a1 = 2 * PI) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, PI / 2 - a1, a1 - a0);

export function buildPlaza({ ctx, env, addFoot = () => {} }) {
  const { scene } = ctx, Y = env.Y, hgt = (x, z) => ctx.terrain ? ctx.terrain.heightAt(x, z) : Y - 0.15, { x: cx, z: cz } = PLAZA, low = !!ctx.lowEnd;
  const G = new Batch('plaza-ground'), S = new Batch('plaza-stone'), F = new Batch('plaza-flora'), L = new Batch('plaza-glow');
  const TREE_A = [], nearTree = (x, z, m) => TREE_A.some(a => Math.hypot(x - cx - (R + PHI * PHI) * Math.cos(a), z - cz - (R + PHI * PHI) * Math.sin(a)) < m);
  const at = (r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  let seed = 1618; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const yP = Y + 0.06;                                   // mặt sân lát
  const R1 = R / PHI, R2 = R / PHI / PHI, R3 = R / PHI ** 3;   // 8,03 · 4,97 · 3,07 m
  const A = BLOCKS[0].r;
  // đường hướng tâm phía tây (z = 0, rộng ROAD_W) đi qua mép tây-nam sân; lối đi đối xứng ở góc +GA
  const roadZ = 0, pathA = GA, pathW = ROAD_W / PHI;
  const onRoad = (x, z, m = 0) => x < A[0] + 1 && Math.abs(z - roadZ) < ROAD_W / 2 + m;
  const onPath = (x, z, m = 0) => { const dx = x - cx, dz = z - cz, u = dx * Math.cos(pathA) + dz * Math.sin(pathA), v = -dx * Math.sin(pathA) + dz * Math.cos(pathA); return u > R && Math.abs(v) < pathW / 2 + m; };

  // ================= NỀN: viền, bậc thềm, mạch lát =================
  // bậc thềm thấp + gờ viền bo tròn (tiện tròn) → không cạnh cụt
  // BÙNG BINH: gờ trong (R → L0) · làn xe đạp đất nung (L0 → L1, vạch giữa đứt quãng 1 : φ) · gờ ngoài (L1 → RO) vát xuống bãi cỏ/đường
  { const [L0, L1] = PLAZA.lane, RO = PLAZA.R, yL = Y + 0.045, mid = (L0 + L1) / 2;
    G.push(annulus(R - 0.02, L0, 0, 2 * PI, 0, 128), C.border, cx, yL + 0.012, cz);
    G.push(annulus(L0, L1, 0, 2 * PI, 0, 160), C.lane, cx, yL, cz);
    for (let a = 0, d = 1.0; a < 2 * PI - 0.01; a += (d + d * PHI) / mid) G.push(annulus(mid - 0.06, mid + 0.06, a, a + d / mid, 0, 2), C.dash, cx, yL + 0.004, cz);
    S.push(lathe([[RO + 0.5, Y - 0.3], [RO + 0.04, Y - 0.02], [RO, Y + 0.05], [L1 + 0.08, Y + 0.06], [L1, yL]], 128), C.step, cx, 0, cz);
    // vạch sang đường (đông → cổng trường, tây → cây bồ đề, bắc & nam → đường vòng): 5 vạch trắng rộng 1/φ
    for (const a of [0, PI, -PI / 2, PI / 2]) for (let i = -2; i <= 2; i++) { const t = i * 0.62 / mid, [x, z] = at(mid, a + t);
      G.box(L1 - L0 - 0.3, 0.012, 0.38, x, yL - 0.002, z, C.dash, -(a + t)); } }
  // SÂN ĐÓN 10 m trước cổng: nền vữa (đầu phía bùng binh cong theo mép ngoài RO) + 2 dải viền 1/φ + gạch lát xếp so le (mỗi hàng 1,25 m, viên dài 1,25/φ)
  { const { xs, hw } = PLAZA.fore, RO = PLAZA.R, yF = Y + 0.05, bw = 1 / PHI, xc = Math.sqrt(RO * RO - hw * hw), aE = Math.asin(hw / RO);
    const sh = new THREE.Shape(); sh.moveTo(xs - cx - 0.02, -hw); sh.lineTo(xs - cx - 0.02, hw);
    for (let i = 0; i <= 24; i++) { const a = aE - 2 * aE * i / 24; sh.lineTo(RO * Math.cos(a), RO * Math.sin(a)); }   // y của hình = −z, đối xứng nên giữ nguyên
    G.push(new THREE.ShapeGeometry(sh).rotateX(-PI / 2), C.grout, cx, yF, cz);
    for (const s of [-1, 1]) { const x0 = cx + xc, L = xs - 0.02 - x0; G.box(L, 0.02, bw, x0 + L / 2, yF + 0.01, cz + s * (hw - bw / 2), C.border); }
    const n = 8, cw = 10 / n, sw = cw / PHI, zin = hw - bw - 0.03;
    for (let i = 0; i < n; i++) { const xa = xs - (i + 1) * cw + 0.03, xb = xs - i * cw - 0.03, off = (i % 2) * sw / 2;
      for (let z0 = -zin - off; z0 < zin; z0 += sw) { const za = Math.max(-zin, z0 + 0.03), zb = Math.min(zin, z0 + sw - 0.03); if (zb - za < 0.12) continue;
        if (Math.hypot(xa - cx, Math.max(Math.abs(za), Math.abs(zb))) < RO + 0.06) continue;   // chạm vành bùng binh: để lộ vữa
        const k = rnd(); G.box(xb - xa, 0.02, zb - za, (xa + xb) / 2, yF + 0.02, cz + (za + zb) / 2, k < 0.5 ? C.pave : k < 0.8 ? C.pave2 : C.pave3); } }
    addFoot(cx + xc - 0.5, cz - hw, xs, cz + hw); }
  G.push(lathe([[R + 0.01, Y - 0.03], [R, Y + 0.07], [R - 0.08, Y + 0.1], [R - 0.5, Y + 0.1], [R - 0.56, yP - 0.01]], 96), C.border, cx, 0, cz);
  G.push(new THREE.CircleGeometry(R - 0.5, 96).rotateX(-PI / 2), C.grout, cx, yP - 0.004, cz);
  // vành gạch đồng tâm (mạch lát lộ màu vữa), 2 vùng: R/φ² → R/φ và R/φ → R
  const inArm = () => false;
  const courses = (r0, r1) => { const n = Math.max(1, Math.round((r1 - r0) / (1 / PHI))), w = (r1 - r0) / n;
    for (let i = 0; i < n; i++) { const ra = r0 + i * w + 0.025, rb = r0 + (i + 1) * w - 0.025, m = Math.max(8, Math.round(2 * PI * (ra + rb) / 2 / (w * PHI))), off = (i % 2) * PI / m;
      for (let j = 0; j < m; j++) { const a0 = off + j * 2 * PI / m, a1 = a0 + 2 * PI / m - 0.05 / ((ra + rb) / 2), k = rnd(), arm = inArm((ra + rb) / 2, (a0 + a1) / 2); G.push(annulus(ra, rb, a0, a1, 0, 2), arm ? (k < 0.5 ? C.gold : C.gold3) : k < 0.45 ? C.pave : k < 0.85 ? C.pave2 : C.pave3, cx, yP, cz); } } };
  courses(R2 + 0.32, R1 - 0.2); courses(R1 + 0.2, R - 0.56);
  // vòng đồng R/φ² và vòng đá sẫm R/φ (ghế và cây đứng trên vòng này)
  G.push(annulus(R2, R2 + 0.32, 0, 2 * PI, 0, 96), C.bronze, cx, yP + 0.002, cz);
  G.push(annulus(R1 - 0.2, R1 + 0.2, 0, 2 * PI, 0, 96), C.border, cx, yP + 0.002, cz);
  // khảm hướng dương trong vòng R/φ²: hạt thứ i ở r = c√i, góc i·137,5° — tô đậm 2 họ vòng xoắn 13 và 21 (Fibonacci)
  { const c = 0.29, i0 = Math.ceil((2.5 / c) ** 2), i1 = Math.floor(((R2 - 0.08) / c) ** 2);
    G.push(new THREE.CircleGeometry(R2, 64).rotateX(-PI / 2), C.grout, cx, yP - 0.002, cz);
    for (let i = i0; i <= i1; i++) { const r = c * Math.sqrt(i), a = i * GA, col = i % 21 === 0 ? C.gold : i % 13 === 0 ? C.bronze : (i % 2 ? C.mosaic : C.pave2);
      G.push(new THREE.CircleGeometry(c * 0.46, 6).rotateX(-PI / 2), col, cx + r * Math.cos(a), yP + 0.001, cz + r * Math.sin(a), a); } }

  // xoắn ốc vàng khảm đá: r = r0·φ^(2θ/π) (mỗi ¼ vòng lớn gấp φ) — 2 nhánh đối xứng từ vòng R/φ² nở dần ra mép sân, viền chỉ đồng
  for (const a0 of [PI * 0.62, PI * 1.62]) { const r0 = R2 + 0.32, th1 = PI / 2 * Math.log((R - 0.75) / r0) / Math.log(PHI), mid = [], eL = [], eR = [];
    for (let i = 0; i <= 120; i++) { const t = th1 * i / 120, r = r0 * PHI ** (2 * t / PI), f = Math.min(1, Math.sqrt(t / 0.9)), w = 0.11 * r * f, a = a0 + t;
      mid.push([r, a, w]); eL.push([r - w / 2, a, 0.06 * f]); eR.push([r + w / 2, a, 0.06 * f]); }
    G.push(ribbon(mid, 0), C.gold, cx, yP + 0.004, cz); G.push(ribbon(eL, 0), C.bronze, cx, yP + 0.006, cz); G.push(ribbon(eR, 0), C.bronze, cx, yP + 0.006, cz); }

  // (lối đi toả ra cũ → thay bằng làn xe đạp vòng + 4 vạch sang đường)

  // ================= BỒN HOA LƯỠI LIỀM: chuyển mềm từ bậc thềm ra bãi cỏ =================
  { const r0 = R1 + 0.9, W = PHI + 0.3;   // bồn rộng ≈ 1,9 m, mép trong cách vòng R/φ 0,9 m
    const skip = a => { const w = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(w) < 0.42 || Math.abs(Math.abs(w) - PI) < 0.42 || Math.abs(w - PI / 2) < 0.36 || Math.abs(w + PI / 2) < 0.2; };
    for (let a = 0; a < 2 * PI; a += 0.035) {
      if (skip(a)) continue;
      const w = W * (0.72 + 0.28 * Math.sin(a * 5)) * Math.min(1, Math.min(...[0.42, PI - 0.42].map(e => Math.abs(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - e))) * 4 + 0.35);
      F.push(annulus(r0, r0 + w, a, a + 0.036, 0, 1), C.bed, cx, yP + 0.03, cz);
      const n = Math.round(w * (low ? 1.4 : 2.4)); for (let i = 0; i < n; i++) { const rr = r0 + 0.2 + rnd() * (w - 0.3), aa = a + rnd() * 0.035, [fx, fz] = at(rr, aa), band = Math.floor((a * 8 / PI) % 5);
        if (rnd() < 0.3) F.ball(0.22 + rnd() * 0.16, fx, yP + 0.12, fz, C.leaf[(i + band) % 4], 1.2, 0.8, 1.2);
        else F.ball(0.11 + rnd() * 0.05, fx, yP + 0.22 + rnd() * 0.12, fz, C.flower[(band + (rnd() < 0.2 ? 2 : 0)) % 6]); }
    }
  }

  // ================= TƯỢNG RUBIK: bệ đá + khối 3×3 =================
  const s = PHI ** 3, q = s / 3, KS = PHI;                 // cạnh khối φ³ ≈ 4,24 m; bệ phóng ×φ
  const pedH = 1.02 * KS, cubeY = yP + pedH + s / 2 + 0.03, PL = pts => pts.map(([r, y]) => [r * KS, yP + y * KS]);
  S.push(lathe(PL([[2.6 + 0.4, -0.05], [2.6 + 0.4, 0.2], [2.6 + 0.36, 0.24], [2.6, 0.24]]), 72), C.stone2, cx, 0, cz);   // bậc đế
  S.push(lathe(PL([[2.6, 0.23], [2.56, 0.32], [2.3, 0.38], [2.0, 0.46], [2.0, 0.82], [2.1, 0.88], [2.2, 0.96], [2.2, 1.02], [0, 1.02]]), 64), C.stone, cx, 0, cz);
  S.push(new THREE.TorusGeometry(2.02 * KS, 0.05, 4, 64).rotateX(PI / 2), C.gold, cx, yP + 0.74 * KS, cz);
  L.push(new THREE.TorusGeometry(3.0 * KS - 0.1, 0.04, 3, 72).rotateX(PI / 2), C.lantern, cx, yP + 0.25 * KS, cz);      // vòng sáng chân bệ (đêm)
  { const a = PI, [px, pz] = at(2.04 * KS, a); S.box(1.5 * KS, 0.24 * KS, 0.1, px, yP + 0.5 * KS, pz, C.bronze, -a - PI / 2 + PI); }   // bảng đồng nhìn về cây bồ đề
  ctx.colliders.push({ x: cx, z: cz, r: 3.0 * KS });

  // khối con bo góc (InstancedMesh, 1 draw call) + miếng dán lõm nhẹ (1 draw call, màu theo instance)
  const cubeGroup = new THREE.Object3D(); cubeGroup.position.set(cx, cubeY, cz); cubeGroup.rotation.y = PI / 4; cubeGroup.updateMatrix();
  const cubieGeo = new RoundedBoxGeometry(q * 0.97, q * 0.97, q * 0.97, low ? 1 : 2, q * 0.12);
  const body = new THREE.InstancedMesh(cubieGeo, new THREE.MeshPhongMaterial({ color: '#141218', specular: '#4a4a55', shininess: 70 }), 27);
  // miếng dán: vuông bo góc, tâm lõm vào trong (pháp tuyến nghiêng về tâm để bóng đổ nhẹ trong lòng)
  const stickerGeo = (() => { const sz = q * 0.82, rc = sz * 0.2, N = 4, ring = [];
    for (let c = 0; c < 4; c++) { const ox = (c === 0 || c === 3 ? 1 : -1) * (sz / 2 - rc), oy = (c < 2 ? 1 : -1) * (sz / 2 - rc); for (let i = 0; i <= N; i++) { const t = (c * PI / 2) + i / N * PI / 2; ring.push([ox + Math.cos(t) * rc, oy + Math.sin(t) * rc]); } }
    const pos = [], nor = [], dep = 0.006, tilt = 0.32, pushV = (x, y, k) => { const d = Math.hypot(x, y) || 1; pos.push(x, y, -dep * (1 - k)); nor.push(-x / d * tilt * k, -y / d * tilt * k, 1); };
    for (let i = 0; i < ring.length; i++) { const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
      pushV(0, 0, 0); pushV(ax * 0.62, ay * 0.62, 0.62); pushV(bx * 0.62, by * 0.62, 0.62);
      pushV(ax * 0.62, ay * 0.62, 0.62); pushV(ax, ay, 1); pushV(bx, by, 1); pushV(ax * 0.62, ay * 0.62, 0.62); pushV(bx, by, 1); pushV(bx * 0.62, by * 0.62, 0.62); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.normalizeNormals(); return g; })();
  const FACES = [['px', [1, 0, 0], [0, PI / 2, 0]], ['nx', [-1, 0, 0], [0, -PI / 2, 0]], ['py', [0, 1, 0], [-PI / 2, 0, 0]], ['ny', [0, -1, 0], [PI / 2, 0, 0]], ['pz', [0, 0, 1], [0, 0, 0]], ['nz', [0, 0, -1], [0, PI, 0]]];
  // mỗi khối con: g = ô lưới hiện tại (−1..1 mỗi trục), r = hướng hiện tại; miếng dán gắn theo khối con (o = lệch, lq = hướng riêng)
  const cubies = [], stickers = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const ci = cubies.length;
    cubies.push({ g: new THREE.Vector3(i, j, k), r: new THREE.Quaternion(), wp: new THREE.Vector3(), wq: new THREE.Quaternion() });
    for (const [key, n, rot] of FACES) if ((n[0] && n[0] === i) || (n[1] && n[1] === j) || (n[2] && n[2] === k)) stickers.push({ key, c: ci, o: new THREE.Vector3(n[0], n[1], n[2]).multiplyScalar(q * 0.485 + 0.012), lq: new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)) });
  }
  const stick = new THREE.InstancedMesh(stickerGeo, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap }), stickers.length);
  stick.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.24;'); };   // nhựa dán luôn tươi màu (kể cả lúc chiều tối)
  stick.material.customProgramCacheKey = () => 'rubik-sticker';
  const _c = new THREE.Color(); stickers.forEach((st, i) => stick.setColorAt(i, _c.set(RUBIK[st.key])));
  const _o = new THREE.Object3D(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _cp = new THREE.Vector3();
  const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], KEY = ['x', 'y', 'z'];
  // mv = lượt đang xoay: trục a (0..2), lớp l (−1..1), chiều d (±1) — chọn ngẫu nhiên, không xoay ngược ngay lượt trước
  let mv = null;
  const inLayer = c => mv && Math.round(c.g[KEY[mv.a]]) === mv.l;
  function pose(th) {   // th: góc đang xoay của lớp mv
    if (mv) _q.setFromAxisAngle(AX[mv.a], th * mv.d); else _q.identity();
    cubies.forEach((c, i) => { const on = inLayer(c);
      _cp.copy(c.g).multiplyScalar(q); _cq.copy(c.r); if (on) { _cp.applyQuaternion(_q); _cq.premultiply(_q); }
      c.wp.copy(_cp); c.wq.copy(_cq);
      _o.position.copy(_cp); _o.quaternion.copy(_cq); _o.scale.setScalar(1); _o.updateMatrix(); body.setMatrixAt(i, _m.multiplyMatrices(cubeGroup.matrix, _o.matrix)); });
    stickers.forEach((st, i) => { const c = cubies[st.c];
      _o.position.copy(st.o).applyQuaternion(c.wq).add(c.wp); _o.quaternion.copy(c.wq).multiply(st.lq); _o.scale.setScalar(1); _o.updateMatrix();
      stick.setMatrixAt(i, _m.multiplyMatrices(cubeGroup.matrix, _o.matrix)); });
    body.instanceMatrix.needsUpdate = stick.instanceMatrix.needsUpdate = true;
  }
  function settle() {   // chốt lượt vừa xong: ô lưới + hướng của khối con trong lớp quay đúng ¼ vòng
    if (!mv) return; _q.setFromAxisAngle(AX[mv.a], mv.d * PI / 2);
    cubies.forEach(c => { if (!inLayer(c)) return; c.g.applyQuaternion(_q).round(); c.r.premultiply(_q).normalize(); });
  }
  function nextMove() {
    const prev = mv; let a, l, d;
    do { a = Math.floor(Math.random() * 3); l = Math.floor(Math.random() * 3) - 1; d = Math.random() < 0.5 ? -1 : 1; }
    while (prev && prev.a === a && prev.l === l && prev.d === -d);
    mv = { a, l, d };
  }
  pose(0);
  for (const m of [body, stick]) { m.computeBoundingSphere(); m.receiveShadow = true; scene.add(m); }
  body.castShadow = true; stick.castShadow = false; body.name = 'plaza-rubik'; stick.name = 'plaza-rubik-stickers';
  if (/[?&]trailer/.test(location.search)) body.userData.itemR = stick.userData.itemR = 10;   // chỉ khi quay trailer: tượng Rubik không bị perf cắt ẩn ở xa; game thường giữ như cũ
  // LUÔN XOAY NGẪU NHIÊN (chủ dự án 05/12): mỗi lượt 1 trong 9 lớp (3 trục × 3 lớp, gồm lớp giữa), chiều ngẫu nhiên, ¼ vòng
  // trong 1 s, nghỉ 1/φ² ≈ 0,38 s → chu kỳ 1 + 1/φ² ≈ 1,38 s (chỉ tính khi tượng đang được vẽ; lâu không vẽ thì vào lượt mới, không đuổi bù)
  const T_TURN = 1, T_CYC = 1 + 1 / PHI ** 2;
  let lastT = -1, t0 = -1, lastTh = -1;
  body.onBeforeRender = () => { const t = performance.now() / 1000; if (t === lastT) return; lastT = t;
    if (t0 < 0 || t - t0 >= T_CYC) { settle(); nextMove(); t0 = (t0 < 0 || t - t0 > T_CYC * 2) ? t : t0 + T_CYC; lastTh = -1; }
    const u = Math.min(1, (t - t0) / T_TURN), e = u * u * (3 - 2 * u), th = e * PI / 2;
    if (Math.abs(th - lastTh) > 1e-4) { lastTh = th; pose(th); } };

  // ================= 8 ĐÈN CỔ ĐIỂN (cách đều 2π/8, cao φ³) =================
  const lampAt = (x, z) => {
    S.push(lathe([[0.3, 0], [0.3, 0.16], [0.22, 0.24], [0.17, 0.46], [0.11, 0.62], [0.09, 0.72], [0, 0.72]], 8), C.iron, x, Y, z);
    S.cyl(0.055, 0.075, 2.62, x, Y + 0.72, z, C.iron, 8);
    for (const y of [0.74, 2.0, 3.3]) S.cyl(0.1, 0.1, 0.07, x, Y + y, z, C.gold, 8);
    S.box(0.44, 0.05, 0.44, x, Y + 3.37, z, C.iron);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(0.035, 0.6, 0.035, x + sx * 0.19, Y + 3.42, z + sz * 0.19, C.iron);
    S.box(0.5, 0.05, 0.5, x, Y + 4.0, z, C.iron); S.hip(0.66, 0.3, 0.66, x, Y + 4.05, z, C.iron); S.ball(0.07, x, Y + 4.4, z, C.gold);
    L.box(0.32, 0.56, 0.32, x, Y + 3.43, z, C.lantern);
    ctx.colliders.push({ x, z, r: 0.3 });
  };
  for (let k = 0; k < FIB[5]; k++) { const [x, z] = at(R - 1.0, PI / 8 + k * PI / 4); lampAt(x, z); }
  for (const [x, z] of PLAZA.fore.lamps) lampAt(x, z);   // 2 cột đèn sân đón, hai bên cửa cổng (dây đèn màu: paint/noel.js)

  // ================= 4 GHẾ ĐÁ CONG (trên vòng R/φ² + 1,3, nhìn về tượng) =================
  for (const a of [PI * 0.23, -PI * 0.23, PI * 0.77, -PI * 0.77]) {
    const rb = R1 - 0.75, half = 1.9 / rb;   // cung dài ≈ 3,4 m
    S.push(lathe([[rb - 0.3, 0.4], [rb + 0.3, 0.4], [rb + 0.3, 0.52], [rb - 0.3, 0.52], [rb - 0.3, 0.4]], 12, a - half, a + half), C.stone, cx, yP, cz);
    for (const t of [-0.8, 0, 0.8]) { const aa = a + half * t, [x, z] = at(rb, aa); S.box(0.46, 0.4, 0.2, x, yP, z, C.stone2, -aa); ctx.colliders.push({ x, z, r: 0.35 }); }
    for (const t of [-1, 1]) { const aa = a + t * half, [x, z] = at(rb, aa); S.box(0.62, 0.14, 0.08, x, yP + 0.4, z, C.stone2, -aa); }   // bịt 2 đầu ghế
  }

  // ================= 2 CÂY ĐA CỔ THỤ (bồn tròn ở mép bắc & nam, cách tâm R + φ² — tán che mép sân, không chắn tầm nhìn vào cổng) =================
  for (const a of TREE_A) {
    const [x, z] = at(R + PHI * PHI, a), sc = a > 0 ? 1 : 0.92;
    S.push(lathe([[1.7, -0.02], [1.7, 0.4], [1.62, 0.48], [1.42, 0.48], [1.42, 0.36]], 32), C.stone, x, yP, z);
    G.push(new THREE.CircleGeometry(1.42, 24).rotateX(-PI / 2), C.soil, x, yP + 0.37, z);
    for (let i = 0; i < 13; i++) { const r = 0.9 + rnd() * 0.45, aa = i * GA; F.ball(0.13, x + Math.cos(aa) * r, yP + 0.42, z + Math.sin(aa) * r, i % 3 ? C.leaf[i % 4] : C.flower[i % 6], 1.3, 0.6, 1.3); }
    S.push(lathe([[0.82 * sc, 0.3], [0.62 * sc, 0.5], [0.48 * sc, 1.0], [0.42 * sc, 2.3], [0.3 * sc, 2.9], [0, 3.0]], 9), C.bark, x, yP, z);
    for (let i = 0; i < 5; i++) { const aa = a + i * 2 * PI / 5 + 0.3; S.cyl(0.1, 0.24, 1.2, x + Math.cos(aa) * 0.8, yP - 0.1, z + Math.sin(aa) * 0.8, C.bark, 5, PI / 2 - aa, -1.0, 0); }   // rễ nổi
    for (let i = 0; i < 3; i++) { const aa = a + 0.5 + i * 2 * PI / 3, L2 = 2.6 * sc; S.push(new THREE.CylinderGeometry(0.16, 0.26, L2, 6).translate(0, L2 / 2, 0), C.bark, x, yP + 2.2, z, -aa + PI / 2, 0.75, 0); }
    // tán rộng: 1 + 8 cụm lá xếp theo góc vàng (Fibonacci)
    S.push(new THREE.IcosahedronGeometry(2.4 * sc, 1), C.leaf[0], x, yP + 5.6 * sc, z, 0, 0, 0, 1.3, 0.62, 1.3);
    for (let i = 1; i <= 8; i++) { const r = 3.2 * sc * Math.sqrt(i / 8), aa = a + i * GA, rad = (1.5 + rnd() * 0.5) * sc;
      S.push(new THREE.IcosahedronGeometry(rad, 1), C.leaf[i % 4], x + Math.cos(aa) * r, yP + (4.7 + 0.5 * Math.sin(i * 2.1)) * sc, z + Math.sin(aa) * r, rnd() * 3, 0, 0, 1.25, 0.7, 1.25); }
    ctx.colliders.push({ x, z, r: 1.7 });
  }

  // ================= BẢNG "THỊ TRẤN XÂY BẰNG TOÁN" (mép bắc, đứng thẳng, quay về tâm) =================
  const atlasC = document.createElement('canvas'); atlasC.width = 1024; atlasC.height = 768; const k = atlasC.getContext('2d');
  { k.fillStyle = '#fff6df'; k.fillRect(0, 0, 1024, 640); k.strokeStyle = '#7a5a2e'; k.lineWidth = 14; k.strokeRect(7, 7, 1010, 626); k.strokeStyle = '#c9974f'; k.lineWidth = 3; k.strokeRect(24, 24, 976, 592);
    k.fillStyle = '#7a1f2b'; k.font = 'bold 50px system-ui'; k.textAlign = 'center'; k.fillText('Thị trấn của chúng mình xây bằng Toán!', 512, 84);
    k.textAlign = 'left'; const line = (t, x, y, f = '29px system-ui', col = '#3b2a1e') => { k.font = f; k.fillStyle = col; k.fillText(t, x, y, 450); };
    line('φ  Tỷ lệ vàng ≈ 1,618', 44, 150, 'bold 40px system-ui', '#b5432f');
    ['Dãy Fibonacci: 1, 1, 2, 3, 5, 8, 13, 21…', 'mỗi số = tổng 2 số liền trước.', 'Lấy số sau chia số trước → gần 1,618.', `Mỗi lô đất: ${LOT_W} m × ${LOT_L} m (34 : 21 ≈ φ)`, `Ngôi nhà: ${HOUSE_W.toFixed(0)} m × ${HOUSE_D.toFixed(0)} m (13 : 8 ≈ φ)`, `Quảng trường: bán kính ${R} m, có 8 cột đèn.`].forEach((t, i) => line(t, 44, 202 + i * 48));
    line('π  Số Pi ≈ 3,14', 540, 150, 'bold 40px system-ui', '#2b63d9');
    ['Chu vi hình tròn = π × đường kính.', `Đường vòng quanh trường: bán kính ${RING_ROAD_R} m`, `→ dài 2 × π × ${RING_ROAD_R} ≈ ${Math.round(2 * PI * RING_ROAD_R)} m.`, `${ZONES_N} khu vui chơi cách đều 2π/${ZONES_N} = 45°.`, `${LOTS_N} lô đất cách đều 2π/${LOTS_N} = 22,5°.`, 'Vòng quanh quảng trường dài ≈ 82 m!'].forEach((t, i) => line(t, 540, 202 + i * 48));
    k.strokeStyle = '#e9b949'; k.lineWidth = 5; k.beginPath(); for (let t = 0; t < 12.6; t += 0.05) { const r = 3 * Math.pow(PHI, t * 2 / PI); const x = 300 + Math.cos(t) * r, y = 568 - Math.sin(t) * r * 0.9; t ? k.lineTo(x, y) : k.moveTo(x, y); if (r > 62) break; } k.stroke();
    k.strokeStyle = '#2b63d9'; k.beginPath(); k.arc(770, 566, 50, 0, PI * 2); k.stroke(); k.beginPath(); k.moveTo(720, 566); k.lineTo(820, 566); k.stroke(); k.fillStyle = '#2b63d9'; k.font = 'bold 26px system-ui'; k.fillText('d', 762, 558);
    // bảng đồng chân tượng (dải dưới atlas)
    k.fillStyle = '#8a6434'; k.fillRect(0, 640, 1024, 128); k.strokeStyle = '#e8c27a'; k.lineWidth = 6; k.strokeRect(8, 648, 1008, 112);
    k.fillStyle = '#fff1c9'; k.textAlign = 'center'; k.font = 'bold 44px system-ui'; k.fillText('KHỐI RUBIK 3 × 3', 512, 698); k.font = '28px system-ui'; k.fillText('43 tỉ tỉ cách xếp — chỉ 1 cách đúng!', 512, 744); }
  const tex = new THREE.CanvasTexture(atlasC); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const boardA = PI * 0.5, [bx, bz] = at(R - 1.0, boardA), bry = Math.atan2(cx - bx, cz - bz);   // mép ngoài sân, mặt quay về tâm (song song làn xe) — không chắn tia cổng → tượng / bồ đề → tượng
  const W = 4.85 / PHI, Hh = W / PHI, by = Y + 1.05 + Hh / 2;   // khung 3 × 1,85 m (tỷ lệ φ; thu 1/φ để không che tượng)
  S.group(bx, Y, bz, bry, () => {
    S.box(W + 0.36, Hh + 0.36, 0.16, 0, 1.05 - 0.18, -0.02, '#7a5432');                         // khung gỗ
    S.box(W + 0.5, 0.12, 0.3, 0, 1.05 + Hh + 0.16, -0.02, C.gold2);                              // gờ trên
    S.prism(W + 1 / PHI, 0.62 / PHI, 0.9 / PHI, 0, 1.05 + Hh + 0.28, -0.02, '#b9502f');                          // mái ngói nhỏ
    for (const sx of [-1, 1]) { S.box(0.42, 0.3, 0.42, sx * (W / 2 + 0.3), -0.05, -0.02, C.stone2); S.box(0.26, 1.05 + Hh + 0.3, 0.26, sx * (W / 2 + 0.3), 0.2, -0.02, '#6b4a2b'); S.ball(0.12, sx * (W / 2 + 0.3), 1.05 + Hh + 0.62, -0.02, C.gold); }
    S.box(W * 0.62, 0.42, 0.5, 0, -0.05, 0.7, C.stone2);                                          // bậc đá nhỏ để đứng đọc
  });
  ctx.colliders.push({ x: bx + Math.cos(bry) * (W / 2 + 0.3), z: bz - Math.sin(bry) * (W / 2 + 0.3), r: 0.35 }, { x: bx - Math.cos(bry) * (W / 2 + 0.3), z: bz + Math.sin(bry) * (W / 2 + 0.3), r: 0.35 });
  // 2 tấm chữ (bảng + bảng đồng chân tượng) chung 1 texture → 1 draw call
  const textGeo = (() => { const mk = (w, h, v0, v1, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0)); g.rotateY(ry).translate(x, y, z); return g; };
    const [px, pz] = at(2.1 * KS, PI);
    return [mk(W, Hh, 128 / 768, 1, bx + Math.sin(bry) * 0.07, by, bz + Math.cos(bry) * 0.07, bry), mk(1.4 * KS, 0.175 * KS, 0, 128 / 768, px, yP + 0.62 * KS, pz, -PI / 2)]; })();
  const textMesh = new THREE.Mesh(mergeTwo(textGeo), new THREE.MeshToonMaterial({ map: tex, gradientMap }));
  textMesh.name = 'plaza-text'; textMesh.receiveShadow = true; scene.add(textMesh);
  const info = `<b>φ – Tỷ lệ vàng ≈ 1,618</b><br>Dãy Fibonacci 1, 1, 2, 3, 5, 8, 13, 21… (mỗi số bằng tổng 2 số liền trước). Chia số sau cho số trước: 21 : 13 ≈ 1,615 — càng về sau càng gần φ. Mỗi lô đất ở đây rộng ${LOT_W} m, sâu ${LOT_L} m; ngôi nhà ${HOUSE_W.toFixed(0)} × ${HOUSE_D.toFixed(0)} m.<br><br><b>Quảng trường trước cổng</b><br>Bán kính ${R} m (số Fibonacci). Hoa văn giữa sân xếp theo góc vàng 137,5° như hạt hoa hướng dương: đếm thử sẽ thấy 13 và 21 vòng xoắn! Tượng Rubik cạnh φ³ ≈ 4,24 m, mỗi ¼ vòng xoay mất 1 giây.<br><br><b>π – Số Pi ≈ 3,14</b><br>Chu vi hình tròn = π × đường kính. Đường vòng quanh trường có bán kính ${RING_ROAD_R} m nên dài khoảng ${Math.round(2 * PI * RING_ROAD_R)} m. ${ZONES_N} khu vui chơi xếp đều trên vòng tròn, mỗi khu cách nhau 2π/${ZONES_N} = 45°.`;
  env.infoBoard = { x: bx, z: bz, html: info };

  // ================= GỘP THÀNH MESH =================
  const mat = toon('#ffffff', { vertexColors: true }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); GLOW_MATS.push(glow);
  const plazaRoot = new THREE.Group(); plazaRoot.name = 'plaza-root'; scene.add(plazaRoot);
  const meshes = [body, stick, textMesh];
  const add = (b, m, shadow) => { const me = b.mesh(m, shadow); if (!me) return null; me.name = b.name; plazaRoot.add(me); meshes.push(me); return me; };
  add(G, mat, false); const st = add(S, mat, true); add(F, mat, false); add(L, glow, false);
  applyBaked('plaza', plazaRoot);
  if (st && !low) { const ol = new THREE.MeshBasicMaterial({ color: '#4a3548', side: THREE.BackSide }); ol.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.022;'); }; ol.customProgramCacheKey = () => 'outline-soft'; const e = new THREE.Mesh(st.geometry, ol); e.raycast = () => {}; e.castShadow = false; e.name = 'plaza-outline'; st.add(e); meshes.push(e); }
  addFoot(cx - PLAZA.R - 1, cz - PLAZA.R - 1, cx + PLAZA.R + 1, cz + PLAZA.R + 1);
  const bodhi = buildBodhi({ ctx, env, hgt }); if (bodhi) meshes.push(...bodhi.meshes);
  ctx.plaza = { meshes, PLAZA, drawCalls: meshes.length };
  return { meshes };
}
function mergeTwo([a, b]) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const A = a.attributes[k].array, B = b.attributes[k].array, out = new Float32Array(A.length + B.length); out.set(A); out.set(B, A.length); g.setAttribute(k, new THREE.BufferAttribute(out, a.attributes[k].itemSize)); } const ia = a.index.array, ib = b.index.array, idx = []; for (const i of ia) idx.push(i); for (const i of ib) idx.push(i + a.attributes.position.count); g.setIndex(idx); return g; }
