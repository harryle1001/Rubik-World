// detail/reg_future.js — LỚP CHI TIẾT đợt 2: Thành phố Tương lai (concept reg_future/chi-tiet.json). Toạ độ cục bộ vùng (u, v), y tuyệt đối (FUT_Y).
// Thêm: 12 tấm pin mặt trời trên mái tháp · 8 vườn bậc trên thân tháp · 8 cụm băng ghế + cây chậu quanh quảng trường (vòng r 17,8 m)
//       · vạch đường phát sáng (vòng r 28,8 m + 4 trục đứt nét) · 16 chậu hoa đá · 40 khóm cỏ chân tường · 6 bạn nhỏ.
// Lần vẽ thêm: 3 (vòng 1) + 1 (vòng 3: lưới gạch lát) + 3 (vòng 2: cây lá xanh, cây cam, bụi dọc đường). Không đăng ký va chạm → không chặn lối đi. Bỏ: xe bay nhỏ (vật động).
import { matV } from './common.js';
import { THREE, Batch, COL, S, rng, detailGroup, addStatic, addGlow, addInstanced, tuftGeo, bench, pot, kid, solarPanel, roundTreeGeo, bushGeo, orangeTreeGeo, flowerBed } from './common.js';
import { FUT_Y } from '../regions/plan.js';

const TOWERS = [[-55, -55, 13, 13, 55], [-21, -76, 13, 8, 34], [21, -55, 8, 13, 34], [55, -80, 13, 13, 55], [89, -34, 13, 8, 34], [-100, -40, 13, 13, 21], [110, 8, 8, 13, 21], [-89, 0, 8, 8, 34]];
// điểm giữa mặt tháp quay về quảng trường (gốc 0,0) → [x, z, pháp tuyến x, pháp tuyến z]
function faceToPlaza(u, v, w, d) { return Math.abs(u) / w > Math.abs(v) / d ? [u - Math.sign(u) * w / 2, v, -Math.sign(u), 0] : [u, v - Math.sign(v) * d / 2, 0, -Math.sign(v)]; }

export function buildDetail(ctx, root) {
  const g = detailGroup('reg_future'), b = new Batch(), pb = new Batch(), glow = new Batch(), rnd = rng(5503), Y = FUT_Y;
  // --- 12 tấm pin trên mái (2 trên 4 tháp cao, 1 trên 4 tháp thấp) ---
  TOWERS.forEach(([u, v, w, d, h], i) => { const top = Y + h + 0.6, n = i < 4 ? 2 : 1;
    for (let k = 0; k < n; k++) solarPanel(b, u + (n === 1 ? 0 : (k ? 1 : -1) * w * 0.22), top, v, Math.min(2.6, w * 0.34), 1.6, 0); });
  // --- 8 vườn bậc trên thân tháp: kệ 4,2 × 1 × 2,6 m nhô ra mặt tháp về phía quảng trường, cây bụi + hàng rào cây ---
  TOWERS.forEach(([u, v, w, d, h]) => { const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d), y0 = Y + Math.round(h * 0.5 / 3.4) * 3.4, along = nx ? 0 : 1;
    const sx = along ? Math.min(4.2, w - 2) : 2.6, sz = along ? 2.6 : Math.min(4.2, d - 2), cx = fx + nx * 1.3, cz = fz + nz * 1.3;
    b.box(cx - sx / 2, cx + sx / 2, y0, y0 + 0.5, cz - sz / 2, cz + sz / 2, COL.stone); b.box(cx - sx / 2 + 0.15, cx + sx / 2 - 0.15, y0 + 0.5, y0 + 0.9, cz - sz / 2 + 0.15, cz + sz / 2 - 0.15, COL.greenD);
    for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(0.5, 0), k % 2 ? COL.green : COL.grass, cx + (along ? (k - 1) * 1.2 : 0), y0 + 1.1, cz + (along ? 0 : (k - 1) * 1.2), k); });
  // --- 8 cụm băng ghế + cây chậu quanh quảng trường: vòng r 17,8, mỗi 45° (lệch 22,5° để chừa trục đi) ---
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832, r = 17.8, x = Math.cos(a) * r, z = Math.sin(a) * r, tx = -Math.sin(a), tz = Math.cos(a);
    bench(b, x, Y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), COL.cream, COL.ironL);
    const px = x + tx * 1.9, pz = z + tz * 1.9;
    b.box(px - 0.55, px + 0.55, Y, Y + 0.45, pz - 0.55, pz + 0.55, COL.stone); b.cyl(px, Y + 0.45, pz, 0.08, 1.0, COL.woodD, 5); b.add(new THREE.IcosahedronGeometry(0.62, 0), i % 2 ? COL.green : COL.grass, px, Y + 1.7, pz, i); }
  // --- vạch đường phát sáng (xanh dương/vàng): vòng r 28,8 + 4 trục đứt nét (đoạn 2,6 m, cách 4,2 m) ---
  const NR = 55, RR = 28.8;
  for (let k = 0; k < NR; k++) { const a0 = k / NR * 6.2832, a1 = (k + 1) / NR * 6.2832, x0 = Math.cos(a0) * RR, z0 = Math.sin(a0) * RR, x1 = Math.cos(a1) * RR, z1 = Math.sin(a1) * RR;
    glow.add(new THREE.BoxGeometry(0.22, 0.03, Math.hypot(x1 - x0, z1 - z0) + 0.04), k % 8 === 0 ? COL.yellow : COL.blue, (x0 + x1) / 2, Y + 0.04, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0)); }
  for (let q = 0; q < 4; q++) { const ux = Math.cos(q * 1.5708), uz = Math.sin(q * 1.5708);
    for (let s = RR + 3.4; s < 89; s += S[1] + S[0]) glow.add(new THREE.BoxGeometry(0.22, 0.03, S[0]), COL.blue, ux * (s + S[0] / 2), Y + 0.04, uz * (s + S[0] / 2), Math.atan2(ux, uz)); }
  // --- 16 chậu hoa đá: 8 chân tháp (mặt quay quảng trường) · 4 kiốt năng lượng · 4 nhà máy tái chế ---
  TOWERS.forEach(([u, v, w, d], i) => { const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d); pot(b, fx + nx * 0.7 - nz * 1.6, Y, fz + nz * 0.7 + nx * 1.6, i % 2 ? COL.yellow : COL.redF); });
  for (const [x, z] of [[-3.6, 30.4], [3.6, 30.4], [-3.6, 37.6], [3.6, 37.6]]) pot(b, x, Y, z, COL.redF);
  for (const x of [-86, -80, -74, -66]) pot(b, x, Y, 54.3, COL.pink);
  // --- 6 bạn nhỏ quanh quảng trường ---
  const shirts = [COL.red, COL.blue, COL.yellow];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.5, r = 22 + (i % 2) * 2.6; kid(pb, Math.cos(a) * r, Y, Math.sin(a) * r, a + 2, shirts[i % 3]); }
  // ===== VÒNG 2: quảng trường đầy hơn (nhìn từ top + ground) =====
  const RUB = [COL.red, COL.blue, COL.yellow, COL.orange, '#3f9f52', COL.snow];
  // panel màu Rubik trên mặt tháp quay về quảng trường: lưới 3 × 3 ô 3,4 m, chân tháp (3 tầng) + dải ô sáng
  TOWERS.forEach(([u, v, w, d, h], ti) => { const [fx, fz, nx, nz] = faceToPlaza(u, v, w, d), span = nx ? d : w, n = Math.max(2, Math.floor((span - 1) / 3.8));
    for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) { const off = (c - (n - 1) / 2) * 3.8, x = fx + nx * 0.22 + (nx ? 0 : off), z = fz + nz * 0.22 + (nx ? off : 0), y = Y + 1.7 + r * 3.8, col = RUB[(ti + r * 2 + c * 3) % 6];
      b.box(x - (nx ? 0.2 : 1.65), x + (nx ? 0.2 : 1.65), y - 1.65, y + 1.65, z - (nx ? 1.65 : 0.2), z + (nx ? 1.65 : 0.2), col);
      if ((r + c) % 2) glow.box(x - (nx ? 0.24 : 0.9), x + (nx ? 0.24 : 0.9), y - 0.9, y + 0.9, z - (nx ? 0.9 : 0.24), z + (nx ? 0.9 : 0.24), '#7fd0ff'); } });
  // gạch lát hoa văn: 14 mảng 11 × 8 m quanh quảng trường, nền sẫm + đường mạch xanh/vàng/hồng + ô màu
  const patches = [[-24, -10], [-26, 14], [22, -22], [-6, -30], [30, 8], [8, 26], [-40, -30], [42, -8], [-8, 8], [14, -6], [-30, 34], [44, 30], [60, -30], [-58, 20], [10, 2], [-12, 10], [4, -14], [-16, -8]];
  patches.forEach(([pu, pv], i) => { const w = 11, d = 8; b.box(pu - w / 2, pu + w / 2, Y + 0.012, Y + 0.05, pv - d / 2, pv + d / 2, i % 2 ? '#bdb5a5' : '#c4bcaa');
    for (let k = 0; k < 6; k++) { const horiz = (k + i) % 2, len = 3 + ((k * 5 + i) % 4) * 1.2, x = pu - w / 2 + 1 + (k * 7 + i * 3) % 8, z = pv - d / 2 + 1 + (k * 3 + i) % 6;
      glow.box(x, x + (horiz ? len : 0.16), Y + 0.06, Y + 0.075, z, z + (horiz ? 0.16 : len), [COL.blue, COL.yellow, COL.pink][k % 3]); }
    b.box(pu - 1.4, pu + 1.4, Y + 0.05, Y + 0.12, pv - 1.4, pv + 1.4, RUB[i % 6]); });
  // bồn cây / vườn tầng lớn: 7 bồn 8 × 1,2 × 5 m, hai bậc, thảm cỏ + cụm cây tròn + hoa
  [[-30, -2], [-34, 22], [26, -30], [-8, -38], [36, 18], [14, 34], [-46, -20]].forEach(([bu, bv], i) => { b.box(bu - 4, bu + 4, Y, Y + 0.9, bv - 2.5, bv + 2.5, COL.stone); b.box(bu - 3.6, bu + 3.6, Y + 0.9, Y + 1.25, bv - 2.1, bv + 2.1, COL.greenD); b.box(bu - 2.4, bu + 2.4, Y + 1.25, Y + 1.7, bv - 1.4, bv + 1.4, COL.grass);
    for (let k = 0; k < 5; k++) { const x = bu - 3 + k * 1.5, z = bv + ((k * 3 + i) % 3 - 1) * 1.0; b.cyl(x, Y + 1.7, z, 0.12, 1.1, COL.woodD, 5); b.add(new THREE.IcosahedronGeometry(0.9 + (k % 2) * 0.3, 0), k % 2 ? COL.green : (i % 2 ? '#e08a2e' : COL.grass), x, Y + 3.2, z, k); }
    for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.16, 5, 4), [COL.redF, COL.yellow, COL.pink][k % 3], bu - 3 + k * 1.2, Y + 1.8, bv + 1.6 - (k % 2) * 0.4); });
  // cây pin mặt trời (3 tấm trên cột) ×6
  [[-14, -16], [-16, 4], [16, 14], [20, -14], [-4, 18], [8, -20]].forEach(([cu, cv], i) => { b.cyl(cu, Y, cv, 0.12, 4.6, COL.ironL, 6); for (let k = 0; k < 3; k++) solarPanel(b, cu + Math.cos(k * 2.1 + i) * 1.3, Y + 3.2 + k * 0.4, cv + Math.sin(k * 2.1 + i) * 1.3, 2.2, 1.4, k * 2.1 + i); });
  // đèn đường dọc vòng r 31 (24 cột, đèn sáng)
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, x = Math.cos(a) * 31, z = Math.sin(a) * 31; b.cyl(x, Y, z, 0.1, 3.4, COL.iron, 6, 0.07); glow.add(new THREE.SphereGeometry(0.24, 6, 5), COL.yellow, x, Y + 3.5, z); b.cone(x, Y + 3.25, z, 0.34, 0.2, COL.iron, 6); }
  // ghế thêm dọc vòng r 31 (8)
  for (let k = 0; k < 8; k++) { const a = (k + 0.25) / 8 * 6.2832, x = Math.cos(a) * 29.6, z = Math.sin(a) * 29.6; bench(b, x, Y, z, Math.atan2(-Math.cos(a), -Math.sin(a)), COL.cream, COL.ironL); }
  // ===== VÒNG 3: nhìn từ trên cao =====
  // vành hoa/bồn cỏ tròn quanh vòng trung tâm (r 9,5–12,5): thảm cỏ phẳng + 55 cụm hoa + 4 gờ đá
  { const ring = new THREE.RingGeometry(9.2, 12.8, 34, 1); ring.rotateX(-Math.PI / 2); b.add(ring, COL.grass, 0, Y + 0.07, 0); const ring2 = new THREE.RingGeometry(8.8, 9.2, 34, 1); ring2.rotateX(-Math.PI / 2); b.add(ring2, COL.stone, 0, Y + 0.09, 0); const ring3 = new THREE.RingGeometry(12.8, 13.2, 34, 1); ring3.rotateX(-Math.PI / 2); b.add(ring3, COL.stone, 0, Y + 0.09, 0);
    for (let i = 0; i < 55; i++) { const a = i / 55 * 6.2832; if (Math.abs(Math.sin(a * 2)) < 0.3) continue; const r = 9.8 + (i % 3) * 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r; b.add(new THREE.IcosahedronGeometry(0.28, 0), COL.greenD, x, Y + 0.3, z); b.add(new THREE.SphereGeometry(0.14, 5, 4), [COL.redF, COL.yellow, COL.pink, COL.snow, COL.blue][i % 5], x, Y + 0.55, z); } }
  // 4 thảm cỏ lớn ở các ô trống giữa các trục (16 × 16 m, viền đá) + vài cây (thêm vào các bộ instanced bên dưới)
  const grassPatches = [[-34, -34], [34, -34], [34, 34], [-34, 34]];
  grassPatches.forEach(([gu, gv]) => { b.box(gu - 8.3, gu + 8.3, Y + 0.02, Y + 0.14, gv - 8.3, gv + 8.3, COL.stone); b.box(gu - 8, gu + 8, Y + 0.1, Y + 0.2, gv - 8, gv + 8, COL.grass); for (let k = 0; k < 5; k++) b.add(new THREE.IcosahedronGeometry(0.5, 0), k % 2 ? COL.greenD : COL.green, gu - 5 + k * 2.5, Y + 0.4, gv + ((k * 3) % 5 - 2) * 2.6); });
  // mái tháp nhìn từ trên: vườn mái (bụi + thảm) + thêm 3 tấm pin mỗi tháp
  TOWERS.forEach(([u, v, w, d, h], i) => { const top = Y + h + 0.6; for (let k = 0; k < 4; k++) b.add(new THREE.IcosahedronGeometry(0.55, 0), k % 2 ? COL.green : COL.grass, u - w * 0.3 + k * w * 0.2, top + 0.4, v + d * 0.3 * (k % 2 ? 1 : -1), k);
    for (let k = 0; k < 3; k++) solarPanel(b, u - w * 0.25 + k * w * 0.25, top, v + (k % 2 ? 1 : -1) * d * 0.28, Math.min(2.2, w * 0.3), 1.4, k * 0.5); });
  { const pm = addStatic(g, pb); if (pm) pm.name = 'person-detail'; }   // người đứng yên: không chặn đường (như NPC)
  addStatic(g, b); addGlow(g, glow);
  // lưới gạch lát quảng trường: 1 InstancedMesh, ô 2,4 m bước 2,6 m (≈ 61,8 % tông sáng, 38,2 % tông nhấn), bỏ ô dưới tháp/bồn/trạm/vòng hoa
  { const tg = new THREE.BoxGeometry(2.4, 0.04, 2.4); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tg.attributes.position.count * 3).fill(1), 3)); const cells = [], R2 = rng(5599), LIGHT = ['#d8cfbe', '#e2d9c8', '#cfc6b4'], ACC = ['#b8a98e', '#8fb9cc', '#d9b44a', '#a8c8b0', '#e3a58a'];
    for (let x = -52; x <= 52; x += 2.6) for (let z = -52; z <= 52; z += 2.6) { const r = Math.hypot(x, z); if (r < 13.6 || (r > 29.6 && r < 32.2 && false)) continue;
      if (grassPatches.some(([gu, gv]) => Math.abs(x - gu) < 9 && Math.abs(z - gv) < 9)) continue;
      if (Math.abs(x) < 4.2 && z > 28 && z < 40) continue; if (x > 3 && x < 12 && z > 30 && z < 38) continue;
      if (TOWERS.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + 2 && Math.abs(z - v) < d / 2 + 2)) continue;
      cells.push([x, z, R2() < 0.618 ? LIGHT[(R2() * 3) | 0] : ACC[(R2() * 5) | 0]]); }
    const im = new THREE.InstancedMesh(tg, matV(), cells.length), o = new THREE.Object3D(), c = new THREE.Color();
    cells.forEach(([x, z, col], i) => { o.position.set(x, Y + 0.03, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(col)); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.userData.itemR = 1.8; im.computeBoundingSphere(); g.add(im); }
  // làn cây dọc đường: 4 trục × 2 hàng × 11 cây (cách 6,8 m, lệch trục 4,2 m) + bụi + bồn hoa
  const tG = [], tO = [], bu = [];
  grassPatches.forEach(([gu, gv], q) => { for (let k = 0; k < 6; k++) { const x = gu - 6 + (k % 3) * 6, z = gv - 3 + Math.floor(k / 3) * 6; (k % 3 === 2 ? tO : tG).push([x, Y + 0.2, z, 1 + (k % 2) * 0.2, k + q]); } });
  for (let q = 0; q < 4; q++) { const ux = Math.cos(q * 1.5708), uz = Math.sin(q * 1.5708);
    for (const sd of [-1, 1]) for (let i = 0; i < 11; i++) { const s = 34 + i * 6.8, x = ux * s - uz * sd * 4.2, z = uz * s + ux * sd * 4.2; (i % 4 === 3 ? tO : tG).push([x, Y, z, 0.9 + ((i + q) % 3) * 0.15, i]); bu.push([x + 1.2 * ux, Y, z + 1.2 * uz, 0.7, i * 2]); } }
  addInstanced(g, roundTreeGeo(), tG, 2.4); addInstanced(g, orangeTreeGeo(), tO, 2.4); addInstanced(g, bushGeo(), bu, 1.2, { shadow: false });
  // --- 40 khóm cỏ chân tháp / kiốt / công viên ---
  const t = [];
  TOWERS.forEach(([u, v, w, d], i) => { for (let k = 0; k < 3; k++) { const a = rnd() * 6.2832, e = rnd() * 2 - 1; t.push([u + (k % 2 ? e * w / 2 : Math.sign(Math.cos(a)) * (w / 2 + 0.25)), Y, v + (k % 2 ? Math.sign(Math.sin(a)) * (d / 2 + 0.25) : e * d / 2), 0.9 + rnd() * 0.5, rnd() * 6.28]); } });
  for (let i = 0; i < 10; i++) { const x = -3.4 + i * 0.76 + (rnd() - 0.5) * 0.2; t.push([x, Y, 37.7, 0.8 + rnd() * 0.5, rnd() * 6.28]); }
  for (let i = 0; t.length < 40; i++) t.push([-21 + Math.cos(i * 0.9) * 21.8, Y, 89 + Math.sin(i * 0.9) * 21.8, 0.9 + rnd() * 0.5, rnd() * 6.28]);
  addInstanced(g, tuftGeo(COL.grass, COL.greenD), t, 0.4, { shadow: false, name: 'detail-grass' });
  root.add(g); return g;
}
