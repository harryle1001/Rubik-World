// detail/reg_snow-plus.js — Vòng 2 Núi Tuyết & Đài khí tượng:
// · "Áo mặt tiền" nhà đài: mái ngói đỏ đất phủ tuyết + ống khói + đá góc + cửa sổ khung gỗ/chớp xanh/kính ấm + khung cửa
// · Tháp gió khung giàn gỗ/sắt + dây neo + ruy-băng · lều khí tượng chớp gỗ + mái ngói tuyết + thang + 3 thùng phuy
// · Sân đỉnh nền đất cát ấm + vạt tuyết + đá bước + dấu chân trên tuyết (polygonOffset, không va chạm)
// · Vách đá phân tầng phủ tuyết (cliffTierGeo) + cụm thông tuyết dày (snowPineTallGeo) theo concept top & ground.
import { THREE, Batch, COL, PAL, rng, matV, addInstanced, snowman, lantern, fence, bench, barrel } from './common.js';

let _matVOff = null;
function matVOffset() {
  if (_matVOff) return _matVOff;
  _matVOff = matV().clone();
  _matVOff.polygonOffset = true;
  _matVOff.polygonOffsetFactor = -1;
  _matVOff.polygonOffsetUnits = -1;
  return _matVOff;
}

/** thông phủ tuyết cao 4 tầng (≈ 6,4 m, 6 mặt giảm tam giác, tán rộng giống concept) */
export function snowPineTallGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.24, 1.25, COL.woodD, 5);
  [[1.55, 1.15, 2.05], [1.26, 2.4, 1.9], [0.95, 3.6, 1.7], [0.64, 4.75, 1.5]].forEach(([rr, y0, h], i) => {
    b.cone(0, y0, 0, rr, h, i < 3 ? COL.greenD : COL.green, 6);
    b.cone(0, y0 + h * 0.4, 0, rr * 0.66, h * 0.6, COL.snow, 6);
  });
  const g = b.build(); g.userData.detailName = 'detail-snow-foliage'; return g;
}

/** bụi cây phủ tuyết (sườn tuyết) */
export function snowBushGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.82, 0.52, COL.greenD, 7, 0.75);
  b.add(new THREE.IcosahedronGeometry(0.66, 0), COL.green, 0, 0.7, 0, 0.3, 0, 0, 1.2, 0.8, 1.1);
  b.add(new THREE.SphereGeometry(0.55, 6, 4, 0, 6.29, 0, 1.4), COL.snow, 0, 0.86, 0, 0, 0, 0, 1.15, 0.52, 1.05);
  const g = b.build(); g.userData.detailName = 'detail-snow-bush'; return g;
}

/** đá tảng phủ tuyết */
export function snowRockGeo() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.95, 0), COL.stoneD, 0, 0.5, 0, 0.4, 0.15, 0, 1.25, 0.82, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.62, 0), PAL.stoneWarm.hex, 0.72, 0.34, 0.32, 1.1, 0, 0.2, 1.1, 0.7, 0.95);
  b.add(new THREE.SphereGeometry(0.74, 6, 4, 0, 6.29, 0, 1.35), COL.snow, -0.05, 0.96, 0, 0, 0, 0, 1.2, 0.4, 1.0);
  const g = b.build(); g.userData.detailName = 'detail-rock'; return g;
}

/** vách đá phân tầng phủ tuyết (3 bậc đá + mũ tuyết dày, chân ăn sâu −2,4 m bám dốc núi) */
export function cliffTierGeo() {
  const b = new Batch();
  // tầng dưới rộng
  b.add(new THREE.DodecahedronGeometry(2.6, 0), PAL.stoneWarmD.hex, 0, -0.2, 0, 0.2, 0.08, 0, 1.35, 0.95, 1.05);
  b.add(new THREE.BoxGeometry(4.4, 0.42, 3.2), COL.snow2, 0, 1.65, 0.1, 0.15, 0, 0.04);
  // tầng giữa giật cấp
  b.add(new THREE.DodecahedronGeometry(2.05, 0), PAL.rock.hex, -0.45, 2.05, -0.55, 0.8, 0.1, 0, 1.25, 0.92, 1.0);
  b.add(new THREE.BoxGeometry(3.4, 0.45, 2.5), COL.snow, -0.45, 3.62, -0.55, 0.2, 0, -0.04);
  // tầng đỉnh nhỏ bên sườn
  b.add(new THREE.DodecahedronGeometry(1.35, 0), PAL.stoneWarmD.hex, 1.55, 1.15, -0.35, 1.4, 0.05, 0, 1.1, 0.88, 0.95);
  b.add(new THREE.SphereGeometry(1.25, 6, 4, 0, 6.29, 0, 1.3), COL.snow, 1.55, 2.25, -0.35, 0, 0, 0, 1.15, 0.42, 0.95);
  const g = b.build(); g.userData.detailName = 'detail-rock'; return g;
}

function segDist(u, v, x0, z0, x1, z1) {
  const vx = x1 - x0, vz = z1 - z0, L2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((u - x0) * vx + (v - z0) * vz) / L2));
  return Math.hypot(u - (x0 + vx * t), v - (z0 + vz * t));
}

/** "Áo mặt tiền" + mái ngói đỏ phủ tuyết cho nhà đài [-6.5..1.5] × [-8..-3], Y..Y+3.7 (không che cửa [-3.2..-1.6]) */
function addStationFacade(b, glow, Y) {
  // 1. Mái ngói đỏ đất dốc 2 chiều trên khung [-7.1..2.1] × [-8.6..-2.4], đỉnh v = -5.5 (chừa lỗ cho vòm radar u=-4, v=-5.5)
  const x0 = -7.1, x1 = 2.1, z0 = -8.6, z1 = -2.4, zm = -5.5, yBase = Y + 3.68, rise = 2.15;
  b.gable(x0, x1, z0, z1, yBase, rise, PAL.roof.hex);
  // hồi gỗ 2 đầu nhà
  b.box(-6.58, -6.48, yBase - 0.02, yBase + 1.4, -7.8, -3.2, COL.wood);
  b.box(1.48, 1.58, yBase - 0.02, yBase + 1.4, -7.8, -3.2, COL.wood);
  // bờ nóc ngói đậm + diềm mái gỗ
  b.box(x0 - 0.15, x1 + 0.15, yBase + rise - 0.08, yBase + rise + 0.14, zm - 0.14, zm + 0.14, PAL.roofD.hex);
  for (const sz of [z0, z1]) b.box(x0 - 0.08, x1 + 0.08, yBase - 0.1, yBase + 0.06, sz - 0.08, sz + 0.08, COL.woodD);
  // gờ ngói dọc 2 mái (8 nhịp, xen kẽ sáng/tối) + chóp cong nhẹ 2 đầu hồi
  const slopeLen = Math.hypot(3.1, rise), slopeAng = Math.atan2(rise, 3.1);
  for (let i = 0; i <= 7; i++) {
    const ux = x0 + 0.4 + i * 1.2;
    b.add(new THREE.BoxGeometry(0.14, 0.08, slopeLen), i % 2 ? PAL.roofL.hex : PAL.roofD.hex, ux, yBase + rise * 0.5 + 0.04, (z1 + zm) / 2, 0, slopeAng, 0);
    b.add(new THREE.BoxGeometry(0.14, 0.08, slopeLen), i % 2 ? PAL.roofL.hex : PAL.roofD.hex, ux, yBase + rise * 0.5 + 0.04, (z0 + zm) / 2, 0, -slopeAng, 0);
  }
  // mảng tuyết phủ dày phần trên & mép mái ngói (chừa phần giữa để thấy ngói đỏ đất rõ)
  b.add(new THREE.BoxGeometry(4.4, 0.14, 1.35), COL.snow, -4.6, yBase + rise * 0.76, zm + 0.72, 0, slopeAng, 0);
  b.add(new THREE.BoxGeometry(3.8, 0.14, 1.15), COL.snow, 0.0, yBase + rise * 0.24, zm + 2.35, 0, slopeAng, 0);
  b.add(new THREE.BoxGeometry(5.8, 0.14, 1.5), COL.snow2, -2.5, yBase + rise * 0.74, zm - 0.78, 0, -slopeAng, 0);
  b.box(x0 - 0.08, -2.8, yBase + rise + 0.06, yBase + rise + 0.22, zm - 0.18, zm + 0.18, COL.snow);

  // ống khói đá bên trái sau mái
  b.box(-5.8, -5.0, Y + 4.4, Y + 6.5, -7.1, -6.3, PAL.stoneWarmD.hex);
  b.box(-5.9, -4.9, Y + 6.5, Y + 6.72, -7.2, -6.2, PAL.stoneWarm.hex);
  b.box(-5.85, -4.95, Y + 6.72, Y + 6.84, -7.15, -6.25, COL.snow);

  // 2. Chân tường đá + đá góc (corner quoins)
  b.box(-6.56, -3.24, Y, Y + 0.55, -8.06, -2.94, PAL.stoneWarmD.hex);
  b.box(-1.56, 1.56, Y, Y + 0.55, -8.06, -2.94, PAL.stoneWarmD.hex);
  b.box(-6.56, 1.56, Y, Y + 0.55, -8.06, -7.94, PAL.stoneWarmD.hex);
  for (const [cx, cz] of [[-6.5, -3.0], [1.5, -3.0], [-6.5, -8.0], [1.5, -8.0]]) {
    for (let k = 0; k < 4; k++) {
      const w = k % 2 ? 0.42 : 0.3;
      b.box(cx - w, cx + w, Y + 0.6 + k * 0.68, Y + 1.05 + k * 0.68, cz - 0.28, cz + 0.28, k % 2 ? PAL.stoneWarm.hex : PAL.stoneCreamD.hex);
    }
  }

  // 3. Khung cửa gỗ chính (mở thông u ∈ [-3.2, -1.6], bậc thấp 0.12 m)
  b.box(-3.32, -3.16, Y, Y + 2.2, -3.02, -2.86, COL.woodD);
  b.box(-1.64, -1.48, Y, Y + 2.2, -3.02, -2.86, COL.woodD);
  b.box(-3.4, -1.4, Y + 2.12, Y + 2.34, -3.05, -2.82, PAL.stoneWarm.hex);
  b.box(-3.45, -1.35, Y + 2.34, Y + 2.44, -3.06, -2.8, COL.snow);
  b.box(-3.25, -1.55, Y, Y + 0.12, -3.0, -2.55, PAL.stoneWarm.hex);   // bậc thềm ≤ 0.12 m (đi qua êm)
  // 2 cột hiên gỗ cạnh cửa
  for (const px of [-3.55, -1.25]) b.box(px - 0.08, px + 0.08, Y, Y + 3.45, -2.65, -2.49, COL.woodD);

  // 4. Cửa sổ mặt trước (-4.95 và +0.65) + cửa sổ 2 mặt bên: khung gỗ, song chớp xanh, bậu tuyết, kính ấm
  for (const [wx, warm] of [[-4.95, true], [0.65, false]]) {
    b.box(wx - 0.74, wx + 0.74, Y + 1.12, Y + 1.24, -3.02, -2.82, PAL.stoneCreamL.hex);
    b.box(wx - 0.76, wx + 0.76, Y + 1.24, Y + 1.3, -3.0, -2.82, COL.snow);
    b.box(wx - 0.72, wx + 0.72, Y + 2.46, Y + 2.56, -3.02, -2.86, COL.woodD);
    b.box(wx - 0.04, wx + 0.04, Y + 1.24, Y + 2.48, -2.94, -2.86, COL.woodD);
    b.box(wx - 0.66, wx + 0.66, Y + 1.82, Y + 1.9, -2.94, -2.86, COL.woodD);
    if (warm) glow.add(new THREE.BoxGeometry(1.18, 1.14, 0.04), PAL.lampGlow.hex, wx, Y + 1.85, -2.9);
    for (const sd of [-1, 1]) {
      const sx = wx + sd * 0.88;
      b.box(sx - 0.2, sx + 0.2, Y + 1.22, Y + 2.5, -2.95, -2.86, COL.blue);
      b.box(sx - 0.22, sx + 0.22, Y + 2.46, Y + 2.52, -2.96, -2.84, COL.woodD);
    }
  }
  // cửa sổ tường đông (+1.53) & tường tây (-6.53)
  for (const [wx, sd] of [[1.53, 1], [-6.53, -1]]) {
    const wz = -5.5;
    b.box(wx - 0.06, wx + 0.06, Y + 1.18, Y + 2.52, wz - 0.72, wz + 0.72, COL.woodD);
    b.box(wx + sd * 0.02 - 0.04, wx + sd * 0.02 + 0.04, Y + 1.26, Y + 2.44, wz - 0.62, wz + 0.62, COL.glass);
    glow.add(new THREE.BoxGeometry(0.04, 1.12, 1.14), PAL.lampGlow.hex, wx + sd * 0.03, Y + 1.85, wz);
    b.box(wx - 0.08, wx + 0.08, Y + 1.12, Y + 1.22, wz - 0.76, wz + 0.76, COL.snow);
  }
}

/** Tháp gió giàn gỗ/sắt tại (5.5, Y, -2) + lều khí tượng chớp gỗ có thang & 3 thùng phuy tại (3.8, Y, 3.1) */
function addWeatherGear(b, Y) {
  // Tháp gió giàn tại (5.5, -2) — chân gọn r=0.55 m
  const tx = 5.5, tz = -2.0;
  b.box(tx - 0.65, tx + 0.65, Y, Y + 0.35, tz - 0.65, tz + 0.65, PAL.stoneWarm.hex);
  b.box(tx - 0.7, tx + 0.7, Y + 0.35, Y + 0.44, tz - 0.7, tz + 0.7, COL.snow);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = tx + sx * 0.48, z0 = tz + sz * 0.48, x1 = tx + sx * 0.16, z1 = tz + sz * 0.16;
    const dx = x1 - x0, dz = z1 - z0, dy = 7.2, L = Math.hypot(dx, dy, dz);
    const leg = new THREE.CylinderGeometry(0.045, 0.06, L, 4);
    leg.translate(0, L / 2, 0); leg.rotateX(Math.PI / 2);
    leg.applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(x1, Y + dy, z1), new THREE.Vector3(x0, Y + 0.35, z0), new THREE.Vector3(0, 1, 0)));
    b.add(leg, COL.woodD, x0, Y + 0.35, z0);
  }
  for (let lv = 1; lv <= 4; lv++) {
    const t = lv / 5, hw = 0.48 - t * 0.3, yh = Y + 0.4 + lv * 1.4;
    b.box(tx - hw, tx + hw, yh - 0.04, yh + 0.04, tz - hw - 0.03, tz - hw + 0.03, COL.wood);
    b.box(tx - hw, tx + hw, yh - 0.04, yh + 0.04, tz + hw - 0.03, tz + hw + 0.03, COL.wood);
    b.box(tx - hw - 0.03, tx - hw + 0.03, yh - 0.04, yh + 0.04, tz - hw, tz + hw, COL.wood);
    b.box(tx + hw - 0.03, tx + hw + 0.03, yh - 0.04, yh + 0.04, tz - hw, tz + hw, COL.wood);
  }
  // ruy-băng màu & chảo thu nhỏ trên tháp gió
  [[-0.45, COL.red], [-0.25, COL.blue], [0.28, COL.yellow], [0.46, COL.orange]].forEach(([dx, c], i) => {
    b.add(new THREE.BoxGeometry(0.06, 0.72, 0.03), c, tx + dx, Y + 6.2 - i * 0.03, tz + 0.18, 0, 0.15, (i - 1.5) * 0.12);
  });
  b.add(new THREE.SphereGeometry(0.45, 8, 5, 0, 6.29, 0, 1.1), COL.snow, tx - 0.3, Y + 5.6, tz + 0.25, 0.6, 1.0);
  // 3 dây neo tháp gió
  for (let k = 0; k < 3; k++) {
    const ka = k * 2.094 + 0.4, ax = tx + Math.cos(ka) * 2.3, az = tz + Math.sin(ka) * 2.3;
    const dxw = ax - tx, dzw = az - tz, dyw = -5.4, wL = Math.hypot(dxw, dyw, dzw);
    const wire = new THREE.CylinderGeometry(0.018, 0.018, wL, 4);
    wire.translate(0, wL / 2, 0); wire.rotateX(Math.PI / 2);
    wire.applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(ax, Y, az), new THREE.Vector3(tx, Y + 5.4, tz), new THREE.Vector3(0, 1, 0)));
    b.add(wire, COL.iron, tx, Y + 5.4, tz);
    b.cyl(ax, Y, az, 0.06, 0.22, COL.iron, 5);
  }

  // Lều khí tượng tại [2.9..4.7] × [2.3..3.9], Y..Y+2.5: bọc gỗ chớp + mái ngói tuyết + thang + 3 phuy
  b.box(2.85, 4.75, Y + 1.18, Y + 2.12, 2.26, 3.94, COL.wood);
  for (let i = 0; i < 4; i++) b.box(2.82, 4.78, Y + 1.32 + i * 0.2, Y + 1.4, 2.23, 3.97, COL.woodD);
  b.gable(2.65, 4.95, 2.05, 4.15, Y + 2.12, 0.68, PAL.roof.hex);
  b.gable(2.68, 4.92, 2.08, 4.12, Y + 2.24, 0.64, COL.snow);
  // 4 thanh giằng chân gỗ + thang gỗ tựa trước lều (v = 3.9..4.35)
  b.box(3.15, 4.45, Y + 0.45, Y + 0.55, 2.55, 2.65, COL.woodD);
  b.box(3.15, 4.45, Y + 0.45, Y + 0.55, 3.55, 3.65, COL.woodD);
  for (const lx of [3.55, 4.05]) {
    b.add(new THREE.BoxGeometry(0.06, 1.38, 0.06), COL.woodD, lx, Y + 0.64, 4.12, 0, -0.35, 0);
  }
  for (let k = 0; k < 4; k++) b.box(3.55, 4.05, Y + 0.22 + k * 0.26, Y + 0.28 + k * 0.26, 4.28 - k * 0.1, 4.34 - k * 0.1, COL.wood);
  // 3 thùng phuy cạnh lều
  for (const [bx, bz] of [[5.25, 3.15], [5.8, 2.75], [5.5, 3.7]]) barrel(b, bx, Y, bz, 0.85);
}

export function buildRegSnowPlus(R, g, shared) {
  const rnd = rng(5519), Y = 55;
  const A = [34, 1.6, 118], Bt = [8, Y, 6];
  const dx = A[0] - 8, dz = A[2] - 6, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ang = Math.atan2(ux, uz);
  const ox = -uz * 4, oz = ux * 4;
  const stairPt = d => [8 + ux * d + ox, 6 + uz * d + oz];
  const [st0x, st0z] = stairPt(8.2), [st1x, st1z] = stairPt(88);
  const nearCorridor = (u, v, pad = 4.2) =>
    segDist(u, v, 0.5, 7.8, st0x, st0z) < pad ||
    segDist(u, v, st0x, st0z, st1x, st1z) < pad ||
    segDist(u, v, Bt[0], Bt[2], A[0], A[2]) < pad + 1.2 ||
    Math.hypot(u - A[0], v - A[2]) < 8.5 ||
    Math.hypot(u, v) < 13.5;

  // ---------- 1. Mảng mặt đất màu (polygonOffset, detail-grass → 0 va chạm) ----------
  const gb = new Batch();
  // phủ nền đất cát ấm lên sân đỉnh bê tông (r=7.8 m) + viền tuyết tự nhiên như ground-sau-a
  gb.add(new THREE.CylinderGeometry(7.75, 7.75, 0.02, 20), PAL.path.hex, 0, Y + 0.155, 0);
  [[-1.6, 2.2, 2.8], [2.4, -1.2, 2.4], [-4.2, 1.5, 2.1], [0.8, 4.6, 2.3]].forEach(([u, v, r]) => {
    gb.add(new THREE.CylinderGeometry(r, r * 1.05, 0.022, 8), PAL.soil.hex, u, Y + 0.16, v);
  });
  // vạt tuyết tràn mép sân đỉnh
  [[-5.8, -1.2, 1.8, 0], [-6.2, 2.2, 1.7, 0.5], [-4.4, 5.4, 1.6, 1.1], [4.9, 4.7, 1.6, 0.7],
   [5.8, -0.4, 1.5, 0.2], [4.2, -5.6, 1.9, 0.9], [-2.4, -8.8, 2.1, 0.1], [2.6, 6.2, 1.3, 0.4]].forEach(([u, v, r, a], i) => {
    gb.add(new THREE.CylinderGeometry(r, r * 1.12, 0.025, 7), i % 2 ? COL.snow : COL.snow2, u, Y + 0.168, v, a);
  });
  // đá lát bước từ cửa đài (-2.4, -2.5) ra cầu thang nam (0.3, 6.8) & rẽ sang lều
  [[-2.4, -2.1], [-1.9, -0.8], [-1.4, 0.5], [-0.9, 1.9], [-0.4, 3.4], [0.0, 4.9], [0.3, 6.4],
   [-0.1, 0.9], [1.1, 1.6], [2.3, 2.3], [-3.8, 0.6], [-4.8, 1.9]].forEach(([u, v], i) => {
    gb.add(new THREE.BoxGeometry(0.9 + (i % 2) * 0.22, 0.025, 0.7 + (i % 3) * 0.12), i % 2 ? COL.stone : COL.stoneD, u, Y + 0.175, v, (i * 0.37) % 1.2);
  });
  // dấu chân trên tuyết quanh lối bậc đá & sườn đỉnh (concept top-sau-a/b)
  for (let i = 0; i < 24; i++) {
    const t = i / 23, u = -3.5 - t * 14 + Math.sin(t * 5) * 1.4, v = 8 + t * 22;
    const h = R.h(u, v);
    gb.add(new THREE.BoxGeometry(0.22, 0.02, 0.34), COL.snow2, u + (i % 2 ? 0.18 : -0.18), h + 0.02, v, 0.4);
  }
  for (let i = 0; i < 16; i++) {
    const t = i / 15, u = 11 + t * 10, v = 9 + t * 16 + Math.cos(t * 4) * 1.2;
    const h = R.h(u, v);
    gb.add(new THREE.BoxGeometry(0.22, 0.02, 0.34), COL.snow2, u + (i % 2 ? 0.18 : -0.18), h + 0.02, v, -0.5);
  }
  // mảng rêu/đất chân rừng thông thấp (h < 32 m)
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996 + 0.7, r = 74 + (i % 5) * 8, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 3 || h > 32 || nearCorridor(u, v, 5)) continue;
    gb.add(new THREE.CylinderGeometry(2.2, 2.6, 0.03, 7), i % 2 ? COL.grassD : PAL.forest.hex, u, h + 0.02, v, a);
  }
  const gMesh = new THREE.Mesh(gb.build(), matVOffset());
  gMesh.receiveShadow = true; gMesh.name = 'detail-grass';
  g.add(gMesh);

  // ---------- 2. Dùng chung static Batch (b) & glow Batch với reg_snow.js ----------
  const { b, glow, midPines } = shared;
  addStationFacade(b, glow, Y);
  addWeatherGear(b, Y);

  // đoạn nối cổng nam sân đỉnh (0.4, 7.6) → đầu cầu thang (st0x, st0z)
  {
    const nx = st0x - 0.4, nz = st0z - 7.6, nL = Math.hypot(nx, nz), nux = nx / nL, nuz = nz / nL, nang = Math.atan2(nux, nuz);
    const N0 = 6;
    for (let i = 0; i <= N0; i++) {
      const t = i / N0, u = 0.4 + nx * t, v = 7.6 + nz * t, h = Math.max(R.h(u, v), Y - t * (Y - R.h(st0x, st0z)));
      if (i < N0) {
        b.add(new THREE.BoxGeometry(2.4, 0.28, 0.95), i % 2 ? COL.stoneD : PAL.stoneWarm.hex, u, h + 0.08, v, nang);
        b.add(new THREE.BoxGeometry(2.5, 0.05, 1.0), COL.snow, u, h + 0.24, v, nang);
      }
      if (i === 3) {
        for (const sd of [-1, 1]) {
          const px = u - nuz * sd * 1.4, pz = v + nux * sd * 1.4, ph = R.h(px, pz);
          b.cyl(px, ph, pz, 0.07, 1.3, COL.woodD, 5);
          b.box(px - 0.09, px + 0.09, ph + 1.3, ph + 1.36, pz - 0.09, pz + 0.09, COL.snow);
          b.cyl(px, ph + 1.3, pz, 0.05, 0.35, COL.woodD, 5); lantern(b, glow, px, ph + 1.6, pz, 0.9);
        }
      }
    }
    for (const sd of [-1, 1]) {
      const x0 = 0.4 - nuz * sd * 1.4, z0 = 7.6 + nux * sd * 1.4, y0 = R.h(x0, z0) + 1.1;
      const x1 = st0x - nuz * sd * 1.4, z1 = st0z + nux * sd * 1.4, y1 = R.h(x1, z1) + 1.1;
      const rL = Math.hypot(x1 - x0, z1 - z0), pitch = Math.atan2(y1 - y0, rL);
      b.add(new THREE.BoxGeometry(0.08, 0.08, rL + 0.1), COL.wood, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, nang, -pitch);
    }
  }
  // lan can liên tục + đèn lồng dọc cầu thang 53 bậc
  for (let i = 0; i < 53; i++) {
    const d = 8.2 + i * 1.5, [u, v] = stairPt(d), h = R.h(u, v);
    if (i >= 22) {
      b.add(new THREE.BoxGeometry(2.4, 0.3, 0.95), i % 2 ? COL.stoneD : PAL.stoneWarm.hex, u, h + 0.1, v, ang);
      b.add(new THREE.BoxGeometry(2.5, 0.06, 1.0), COL.snow, u, h + 0.27, v, ang);
    }
    if (i % 2 === 0 && i < 52) {
      const [u2, v2] = stairPt(8.2 + (i + 2) * 1.5);
      for (const sd of [-1, 1]) {
        const x0 = u - uz * sd * 1.4, z0 = v + ux * sd * 1.4, y0 = R.h(x0, z0) + 1.05;
        const x1 = u2 - uz * sd * 1.4, z1 = v2 + ux * sd * 1.4, y1 = R.h(x1, z1) + 1.05;
        const rL = Math.hypot(x1 - x0, z1 - z0), pitch = Math.atan2(y1 - y0, rL);
        b.add(new THREE.BoxGeometry(0.08, 0.07, rL + 0.15), COL.wood, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, ang, -pitch);
        b.add(new THREE.BoxGeometry(0.09, 0.03, rL), COL.snow, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (z0 + z1) / 2, ang, -pitch);
      }
    }
    const needPost = (i >= 22 && i % 4 === 0) || (i < 22 && i % 5 !== 2 && i % 3 === 0);
    if (needPost) {
      const lampSide = (i % 2 === 0) ? 1 : -1;
      for (const sd of [-1, 1]) {
        const px = u - uz * sd * 1.4, pz = v + ux * sd * 1.4, ph = R.h(px, pz);
        b.cyl(px, ph, pz, 0.07, 1.35, COL.woodD, 5);
        b.box(px - 0.09, px + 0.09, ph + 1.35, ph + 1.41, pz - 0.09, pz + 0.09, COL.snow);
        if (sd === lampSide) {
          b.cyl(px, ph + 1.35, pz, 0.055, 0.6, COL.woodD, 5);
          b.add(new THREE.BoxGeometry(0.42, 0.08, 0.09), COL.woodD, px + uz * sd * 0.15, ph + 1.93, pz - ux * sd * 0.15, ang);
          lantern(b, glow, px + uz * sd * 0.3, ph + 1.85, pz - ux * sd * 0.3, 0.9);
        }
      }
    }
  }

  // vật sân đỉnh (băng ghế, cột cờ Rubik đông bắc, chảo thu phụ, 4 người tuyết sườn, rào ga A)
  bench(b, -4.9, Y, 1.2, 1.25, COL.wood, COL.woodD);
  bench(b, -5.2, Y, 4.4, 0.65, COL.wood, COL.woodD);
  bench(b, 5.6, Y, 0.4, -1.45, COL.wood, COL.woodD);
  b.cyl(4.9, Y, -5.2, 0.08, 5.0, COL.ironL, 6);
  b.add(new THREE.SphereGeometry(0.14, 5, 4), COL.yellow, 4.9, Y + 5.05, -5.2);
  b.box(4.95, 6.2, Y + 4.25, Y + 4.85, -5.23, -5.17, COL.red);
  b.box(4.95, 6.2, Y + 3.95, Y + 4.25, -5.23, -5.17, COL.blue);
  for (const [du, dv, ry] of [[-5.8, -0.6, 0.8], [2.8, -5.8, -0.7]]) {
    b.cyl(du, Y, dv, 0.06, 1.05, COL.ironL, 5);
    b.add(new THREE.SphereGeometry(0.55, 8, 5, 0, 6.29, 0, 1.1), COL.snow, du, Y + 1.2, dv, ry, 0.9);
  }
  [[-16, 20, 0.4, 1.05], [22, 24, -0.5, 1.1], [-24, -18, 0.9, 1.0], [-20, 10, 0.2, 1.0]].forEach(([u, v, r, s]) => {
    snowman(b, u, R.h(u, v), v, r, s);
  });
  fence(b, A[0] - 4.8, A[2] + 3.8, A[0] + 4.8, A[2] + 3.8, A[1], { snow: true });
  fence(b, A[0] + 4.8, A[2] + 3.8, A[0] + 4.8, A[2] - 3.6, A[1], { snow: true });

  // ---------- 3. Vách đá phân tầng + Cụm thông phủ tuyết dày + Đá tảng + Bụi tuyết ----------
  const tallPines = [], cliffs = [], rocksBig = [], snowBushes = [];

  // 22 khối vách đá phân tầng (3 cụm chính ở sườn đông nam, sườn tây và sườn đông bắc — khớp top-sau-a/b)
  const cliffClusters = [
    [28, 18, 1.1, 0.2], [33, 14, 1.25, 0.5], [37, 22, 1.15, 0.9], [25, 25, 1.05, 1.2],
    [32, 30, 1.3, 0.4], [40, 29, 1.2, 1.5], [44, 18, 1.25, 2.1], [22, 15, 0.95, 0.7],
    [48, 26, 1.35, 1.0], [36, 36, 1.2, 2.4], [28, 38, 1.05, 1.8],
    [-34, -14, 1.15, 3.1], [-40, -8, 1.3, 2.7], [-32, -22, 1.1, 3.5], [-46, -16, 1.25, 2.2],
    [-38, 12, 1.15, 1.9], [-44, 4, 1.25, 2.6],
    [22, -32, 1.15, 5.2], [28, -28, 1.25, 4.8], [34, -34, 1.3, 5.6], [18, -38, 1.1, 4.4], [38, -24, 1.2, 5.0],
  ];
  for (const [u, v, sc, ry] of cliffClusters) {
    if (nearCorridor(u, v, 8.2)) continue;
    cliffs.push([u, R.h(u, v) - 0.35, v, sc, ry]);
  }

  // 24 cụm thông cao 4 tầng dày đặc (tổng ~145 cây) ôm sườn trái, phải, sau vách đá & vành tuyết
  for (let c = 0; c < 24; c++) {
    const ca = c * 2.39996 + 0.25, cr = 17 + (c % 5) * 14 + rnd() * 9;
    const cu = Math.cos(ca) * cr, cv = Math.sin(ca) * cr;
    const count = 6 + (c % 3);
    for (let j = 0; j < count; j++) {
      const ja = rnd() * 6.283, jr = j === 0 ? 0 : 2.6 + rnd() * 5.2;
      const u = cu + Math.cos(ja) * jr, v = cv + Math.sin(ja) * jr, h = R.h(u, v);
      if (h < 4 || h > 52 || nearCorridor(u, v, 5.0)) continue;
      tallPines.push([u, h - 0.18, v, 0.88 + rnd() * 0.48, rnd() * 6.283]);
    }
  }
  // 3 cụm thông dày bên trái lối bậc thang & sườn tây bắc (khớp top-sau-a)
  for (const [cu, cv] of [[-18, 28], [-27, 36], [-24, -12]]) {
    for (let j = 0; j < 7; j++) {
      const ja = j * 0.9 + rnd() * 0.4, jr = j === 0 ? 0 : 2.4 + rnd() * 4.2;
      const u = cu + Math.cos(ja) * jr, v = cv + Math.sin(ja) * jr, h = R.h(u, v);
      if (h < 8 || h > 51 || nearCorridor(u, v, 5.0)) continue;
      tallPines.push([u, h - 0.18, v, 0.92 + rnd() * 0.42, rnd() * 6.283]);
    }
  }
  // thêm 72 thông 3 tầng vào mảng midPines dùng chung với reg_snow.js
  for (let i = 0, added = 0; added < 72 && i < 420; i++) {
    const a = i * 2.39996 + rnd() * 0.4, r = 16 + rnd() * 96, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 3 || h > 52 || nearCorridor(u, v, 4.8)) continue;
    midPines.push([u, h - 0.14, v, 0.72 + rnd() * 0.55, rnd() * 6.283]);
    added++;
  }

  // 34 đá tảng tuyết dọc sườn + 4 cụm đỉnh gần
  for (let i = 0; rocksBig.length < 34 && i < 360; i++) {
    const a = i * 2.39996 + 1.1 + rnd() * 0.3, r = 15 + rnd() * 76, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 8 || h > 52 || nearCorridor(u, v, 5.2)) continue;
    rocksBig.push([u, h - 0.18, v, 0.85 + rnd() * 0.8, rnd() * 6.283]);
  }
  for (const [u, v, sc] of [[-19, 14, 1.35], [-26, 28, 1.45], [19, 16, 1.3], [27, -22, 1.4]]) {
    if (!nearCorridor(u, v, 4.5)) rocksBig.push([u, R.h(u, v) - 0.18, v, sc, rnd() * 6.283]);
  }

  // 28 bụi tuyết sườn trên
  for (let i = 0; snowBushes.length < 28 && i < 200; i++) {
    const a = i * 2.39996 + 1.9, r = 14 + rnd() * 38, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 28 || h > 53 || nearCorridor(u, v, 4.2)) continue;
    snowBushes.push([u, h - 0.08, v, 0.65 + rnd() * 0.45, rnd() * 6.283]);
  }

  addInstanced(g, cliffTierGeo(), cliffs, 4.2);
  addInstanced(g, snowPineTallGeo(), tallPines, 2.5);
  addInstanced(g, snowRockGeo(), rocksBig, 1.8);
  addInstanced(g, snowBushGeo(), snowBushes, 1.0, { shadow: false });
}
