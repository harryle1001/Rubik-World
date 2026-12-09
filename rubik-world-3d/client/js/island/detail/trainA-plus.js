// detail/trainA-plus.js — Vòng 2 Ga tàu đảo chính (Ga Đảo Rubik):
// · Áo mặt tiền nhà ga + tháp đồng hồ: gờ ngói đỏ sáng (`PAL.roof/roofL`), 2 cửa sổ mái dormer, cột trụ đá kem, chia ô cửa sổ, 3 vòm chuông tháp
// · Gia cố mái vòm kính che sân ga: sườn sắt cong dày gấp đôi (mỗi 2,6 m) + xà dọc + đầu vòm + vệt kính phản sáng
// · Lan can gỗ 2 đầu bến ga · nền lát ấm + lối đá bước + cỏ · cụm thông xanh + đá tảng nhiều tầng + bụi hoa + cỏ dại.
import { THREE, Batch, COL, PAL, PHI, rng, matV, addInstanced, rotateTo, bench, pot, fence, crate, barrel } from './common.js';
import { at, S_A, S_A0, S_A1, YA, PLAT_H, PLAT_W } from '../train/route.js';

const EDGE = 1.85, SIDE_A = -1, LATH = SIDE_A * 13.6, HD = 11, HL = 34, HW = 7;
const W = (s, lat) => { const p = at(s); return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)]; };
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
function along(b, geo, col, s, lat, y, ry = 0) {
  const p = at(s), g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (ry) g.rotateY(ry);
  _m.makeTranslation(p.x - p.tz * lat, y, p.z + p.tx * lat).multiply(_r.makeRotationY(Math.atan2(p.tx, p.tz)));
  g.applyMatrix4(_m); b.add(g, col); return b;
}

let _matVOff = null;
function matVOffset() {
  if (_matVOff) return _matVOff;
  _matVOff = matV().clone();
  _matVOff.polygonOffset = true;
  _matVOff.polygonOffsetFactor = -1;
  _matVOff.polygonOffsetUnits = -1;
  return _matVOff;
}

/** cây thông xanh 3 tầng (2 tông xanh lá, ≈ 5,6 m) khớp concept trainA */
export function pineGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.22, 1.25, COL.woodD, 5);
  [[1.45, 1.1, 1.95], [1.14, 2.3, 1.8], [0.8, 3.45, 1.6]].forEach(([rr, y0, h], i) => {
    b.cone(0, y0, 0, rr, h, i === 1 ? COL.greenD : COL.green, 6);
  });
  const g = b.build(); g.userData.detailName = 'detail-foliage'; return g;
}

/** cụm đá tảng công viên nhiều tầng cao (2,8–3,6 m giống concept top-sau-a/b) */
export function parkRockGeo() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(1.15, 0), PAL.stoneWarmD.hex, 0, 0.65, 0, 0.3, 0.1, 0, 1.3, 1.1, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.95, 0), PAL.rock.hex, -0.15, 1.65, -0.1, 0.9, 0.2, 0, 1.05, 1.25, 0.95);
  b.add(new THREE.DodecahedronGeometry(0.68, 0), PAL.stoneWarm.hex, 0.85, 0.45, 0.4, 1.4, 0, 0.2, 1.1, 0.85, 0.95);
  const g = b.build(); g.userData.detailName = 'detail-rock'; return g;
}

/** bụi hoa công viên (tán xanh + điểm hoa hồng/vàng/đỏ, gộp chung với bụi thường) */
export function flowerBushGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.8, 0.55, COL.greenD, 7, 0.72);
  b.add(new THREE.IcosahedronGeometry(0.66, 0), COL.green, 0, 0.68, 0, 0.4, 0, 0, 1.18, 0.85, 1.1);
  [[0.38, 0.82, 0.22, COL.pink], [-0.32, 0.78, 0.28, COL.yellow], [0.05, 0.94, -0.28, COL.redF], [-0.25, 0.68, -0.35, COL.pink]].forEach(([x, y, z, c]) => {
    b.add(new THREE.SphereGeometry(0.14, 5, 4), c, x, y, z);
  });
  const g = b.build(); g.userData.detailName = 'detail-bush'; return g;
}

/** khóm cỏ dại + hoa trắng/vàng thấp (< 0,35 m, không va chạm) */
export function cloverTuftGeo() {
  const b = new Batch();
  b.cone(0, 0, 0, 0.18, 0.28, COL.grass, 5);
  b.cone(0.24, 0, 0.08, 0.14, 0.24, COL.grassD, 5);
  b.cone(-0.2, 0, -0.1, 0.15, 0.26, COL.green, 5);
  b.add(new THREE.SphereGeometry(0.08, 4, 3), COL.yellow, 0.06, 0.28, 0.04);
  b.add(new THREE.SphereGeometry(0.07, 4, 3), PAL.flowerWhite.hex, -0.16, 0.25, -0.08);
  return b.build();
}

function slopedSlab(b, gy, s0, s1, lat0, lat1, col, dy = 0.025) {
  const [x00, z00] = W(s0, lat0), [x10, z10] = W(s1, lat0), [x11, z11] = W(s1, lat1), [x01, z01] = W(s0, lat1);
  const y00 = gy(x00, z00) + dy, y10 = gy(x10, z10) + dy, y11 = gy(x11, z11) + dy, y01 = gy(x01, z01) + dy;
  const ux = x10 - x00, uz = z10 - z00, vx = x01 - x00, vz = z01 - z00;
  const ny = uz * vx - ux * vz;
  const P = ny >= 0
    ? [x00, y00, z00, x10, y10, z10, x11, y11, z11, x00, y00, z00, x11, y11, z11, x01, y01, z01]
    : [x00, y00, z00, x11, y11, z11, x10, y10, z10, x00, y00, z00, x01, y01, z01, x11, y11, z11];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  b.add(g, col);
}

function kiosk(b, x, y, z, ry, roofCol = COL.roof) {
  const g = new Batch();
  g.box(-1.2, 1.2, 0, 0.95, -0.75, 0.75, COL.wood);
  g.box(-1.28, 1.28, 0.95, 1.06, -0.82, 0.82, COL.woodD);
  for (const sx of [-1.1, 1.1]) for (const sz of [-0.65, 0.65]) g.box(sx - 0.06, sx + 0.06, 1.06, 2.35, sz - 0.06, sz + 0.06, COL.woodD);
  g.box(-1.15, 1.15, 1.06, 2.3, 0.65, 0.72, COL.cream);
  g.gable(-1.4, 1.4, -0.95, 0.95, 2.35, 0.75, roofCol);
  b.list.push(...rotateTo(g.build(), x, y, z, ry));
}

function streetLamp(b, glow, x, y, z) {
  b.cyl(x, y, z, 0.14, 0.35, COL.ironL, 6);
  b.cyl(x, y + 0.35, z, 0.075, 2.55, COL.iron, 6, 0.055);
  b.cyl(x, y + 2.9, z, 0.22, 0.08, COL.iron, 6, 0.14);
  glow.add(new THREE.SphereGeometry(0.18, 6, 5), COL.yellow, x, y + 3.08, z);
  b.cone(x, y + 3.22, z, 0.26, 0.18, COL.iron, 6);
}

/** Áo mặt tiền + gờ mái ngói sáng + 2 dormer + chi tiết tháp đồng hồ + gia cố khung mái vòm kính */
function addStationDetails(b, glow, topA) {
  const box = (w, h, l) => new THREE.BoxGeometry(w, h, l);
  const rise = (HD + 1.2) / 2 / PHI;   // ≈ 3.77 m
  const slopeW = Math.hypot((HD + 1.2) / 2, rise);
  const slopeAng = Math.atan2(rise, (HD + 1.2) / 2);

  // 1. Mái ngói đỏ sáng (`PAL.roof / roofL`) phủ gờ dọc theo mái nhà ga + bờ nóc + 2 dormer
  for (const sd of [-1, 1]) {
    const sg = box(slopeW + 0.1, 0.06, HL + 1.15); sg.rotateZ(sd * slopeAng);
    along(b, sg, PAL.roof.hex, S_A, LATH + sd * (HD + 1.2) / 4, topA + HW + 0.46 + rise / 2);
  }
  along(b, box(0.28, 0.18, HL + 1.3), PAL.roofD.hex, S_A, LATH, topA + HW + 0.45 + rise);
  for (let k = -13; k <= 13; k++) {
    const s = S_A + k * 1.3;
    for (const sd of [-1, 1]) {
      const rg = box(slopeW + 0.05, 0.07, 0.12); rg.rotateZ(sd * slopeAng);
      along(b, rg, k % 2 ? PAL.roofL.hex : PAL.roofD.hex, s, LATH + sd * (HD + 1.2) / 4, topA + HW + 0.51 + rise / 2);
    }
  }
  // 2 cửa sổ mái dormer mặt phố (s = S_A ± 9.5)
  for (const ds of [-9.5, 9.5]) {
    const dLat = LATH - 3.3, dy = topA + HW + 2.15;
    along(b, box(1.9, 1.3, 1.8), PAL.roofD.hex, S_A + ds, dLat, dy);
    along(b, box(0.16, 0.85, 0.95), PAL.stoneCreamL.hex, S_A + ds, dLat - 0.94, dy + 0.05);
    along(b, box(0.1, 0.65, 0.72), COL.glass, S_A + ds, dLat - 0.98, dy + 0.05);
    const dg = new Batch(); dg.gable(-1.15, 1.15, -1.02, 1.02, 0, 0.68, PAL.roofL.hex);
    along(b, dg.build(), PAL.roofL.hex, S_A + ds, dLat - 0.05, dy + 0.64);
  }

  // 2. Bổ túc mặt tiền: trụ đá kem xen kẽ nhịp cửa sổ + khung kính chữ thập + mái hiên cửa chính
  for (const side of [-1, 1]) {
    const fLat = LATH + side * (HD / 2 + 0.06);
    for (const k of [-6, -4, -2, 2, 4, 6]) {
      along(b, box(0.14, HW - 0.9, 0.24), PAL.stoneCreamD.hex, S_A + k * 2.6 + (k > 0 ? 1.3 : -1.3), fLat, topA + 0.7 + (HW - 0.9) / 2);
    }
    for (let k = -6; k <= 6; k++) {
      if (k === 0) continue;
      for (const fl of [0, 1]) {
        if (side === -1 && fl === 1 && Math.abs(k) <= 1) continue;   // tránh che biển GA ĐẢO RUBIK
        const y0 = topA + 0.7 + 0.9 + fl * 3.2;
        along(b, box(0.08, 1.62, 0.07), PAL.stoneCreamL.hex, S_A + k * 2.6, fLat + side * 0.03, y0 + 0.81);
        along(b, box(0.08, 0.07, 1.02), PAL.stoneCreamL.hex, S_A + k * 2.6, fLat + side * 0.03, y0 + 0.85);
      }
    }
  }
  // mái hiên sọc trắng-xanh trên cửa chính mặt phố
  {
    const aw = box(1.8, 0.1, 3.2); aw.rotateZ(0.28);
    along(b, aw, PAL.stoneCreamL.hex, S_A, LATH - HD / 2 - 0.9, topA + 3.55);
    for (let i = -2; i <= 2; i += 2) {
      const st = box(1.82, 0.12, 0.45); st.rotateZ(0.28);
      along(b, st, COL.blue, S_A + i * 0.55, LATH - HD / 2 - 0.9, topA + 3.56);
    }
  }

  // 3. Tháp đồng hồ: đá góc, 3 vòm chuông ở tầng trên, gờ ngói chóp sáng
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    along(b, box(0.32, 13.6, 0.32), PAL.stoneCreamD.hex, S_A + sx * 2.48, LATH + sz * 2.48, topA + HW + 6.8);
  }
  for (const side of [-1, 1]) {
    for (const dk of [-1.25, 0, 1.25]) {
      along(b, box(0.14, 1.05, 0.72), PAL.stoneCreamL.hex, S_A + dk, LATH + side * 2.53, topA + 20.1);
      along(b, box(0.16, 0.85, 0.5), COL.woodD, S_A + dk, LATH + side * 2.55, topA + 20.1);
    }
  }
  for (let i = 0; i < 4; i++) {
    const pyr = new THREE.ConeGeometry(4.06, 6.55, 4); pyr.rotateY(Math.PI / 4);
    along(b, pyr, PAL.roof.hex, S_A, LATH, topA + 21 + 3.26);
    break;
  }

  // 4. Gia cố mái vòm kính che sân ga: thêm 10 khung sườn sắt giữa nhịp + 5 xà dọc nổi + vệt kính sáng
  const latC = SIDE_A * 2.2, spanW = 12.4, R0 = 3.6, Y0 = topA + 5.4, PLAT_L_ = S_A1 - S_A0;
  const arcPt = a => [Math.cos(a) * spanW / 2, Math.sin(a) * R0];
  for (let k = 0; k <= 20; k++) {
    if (k % 2 === 0 && k > 0 && k < 20) continue;   // khung chẵn đã có ở stations.js (trừ 2 đầu vòm)
    const s = S_A0 + 1.5 + k * (PLAT_L_ - 3) / 20;
    for (let j = 0; j < 10; j++) {
      const [x0, y0] = arcPt(Math.PI * j / 10), [x1, y1] = arcPt(Math.PI * (j + 1) / 10);
      const g = box(Math.hypot(x1 - x0, y1 - y0) + 0.06, 0.24, 0.2); g.rotateZ(Math.atan2(y1 - y0, x1 - x0));
      along(b, g, COL.iron, s, latC - (x0 + x1) / 2, Y0 + (y0 + y1) / 2 + 0.14);
    }
  }
  // xà dọc sắt nổi trên mặt kính + dải kính sáng phản chiếu bầu trời
  for (let j = 1; j <= 3; j++) {
    const [x0, y0] = arcPt(Math.PI * j / 4);
    along(b, box(0.18, 0.18, PLAT_L_ - 2), COL.iron, S_A, latC - x0, Y0 + y0 + 0.24);
  }
  for (const j of [1, 2]) {
    const [x0, y0] = arcPt(Math.PI * j / 4), [x1, y1] = arcPt(Math.PI * (j + 1) / 4);
    const gl = box(Math.hypot(x1 - x0, y1 - y0) * 0.65, 0.04, PLAT_L_ - 2.6); gl.rotateZ(Math.atan2(y1 - y0, x1 - x0));
    along(b, gl, '#c4e3f3', S_A, latC - (x0 + x1) / 2, Y0 + (y0 + y1) / 2 + 0.2);
  }

  // lan can gỗ 2 đầu bến ga (lat -2.4 .. -8.2 tại S_A ± 27.2)
  for (const ds of [-27.1, 27.1]) {
    const [x0, z0] = W(S_A + ds, -2.5), [x1, z1] = W(S_A + ds, -7.8);
    fence(b, x0, z0, x1, z1, topA, { h: 0.78, col: COL.wood, post: COL.woodD, step: 2.6 });
  }
}

export function buildTrainAPlus(ctx, g, shared) {
  const rnd = rng(5523), topA = YA + PLAT_H;
  const gy = (x, z) => Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 999) : -99);
  const clearZone = (ds, lat) =>
    (Math.abs(ds) < 4.5 && lat > -38) ||
    Math.hypot(ds + 8, lat + 36) < 4.5 ||
    (Math.abs(ds) < 18 && lat > -22.2);

  // ---------- 1. Mảng mặt đất màu (1 mesh tĩnh, polygonOffset, tên detail-grass) ----------
  const gb = new Batch();
  for (let i = -8; i <= 8; i++) {
    const s0 = S_A + i * 2.1 - 0.98, s1 = s0 + 1.96;
    slopedSlab(gb, gy, s0, s1, -20.85, -19.25, i % 2 ? COL.stone : COL.stoneD, 0.025);
  }
  for (let k = 0; k < 12; k++) {
    const lat0 = -21.2 - k * 1.35, ds = (k % 2 ? 0.55 : -0.55);
    slopedSlab(gb, gy, S_A + ds - 0.75, S_A + ds + 0.75, lat0 - 0.9, lat0, k % 2 ? COL.stone : PAL.stoneWarm.hex, 0.028);
  }
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) < 1) continue;
    const s0 = S_A + i * 3.6 - 1.75, s1 = s0 + 3.5;
    slopedSlab(gb, gy, s0, s1, -23.5, -21.2, PAL.path.hex, 0.022);
  }
  // mảng cỏ chuyển tiếp mềm + lối đất nối từ đá bước ra công viên
  for (let i = 0; i < 18; i++) {
    const ds = -42 + (i % 5) * 21 + (rnd() - 0.5) * 6, lat = -28 - Math.floor(i / 5) * 8 - rnd() * 3;
    if (Math.abs(ds) < 6 && lat > -38) continue;
    slopedSlab(gb, gy, S_A + ds - 2.6, S_A + ds + 2.6, lat - 2.4, lat + 2.4, i % 3 ? COL.grass : PAL.meadow.hex, 0.024);
  }
  for (let i = -10; i <= 10; i++) {
    if (Math.abs(i) < 1) continue;
    const s0 = S_A + i * 2.4 - 1.1, s1 = s0 + 2.2;
    slopedSlab(gb, gy, s0, s1, -7.8, -5.8, i % 2 ? PAL.stoneWarmL.hex : PAL.path.hex, 0.022);
  }
  const gMesh = new THREE.Mesh(gb.build(), matVOffset());
  gMesh.receiveShadow = true; gMesh.name = 'detail-grass';
  g.add(gMesh);

  // ---------- 2. Dùng chung static Batch (b) & glow Batch với trainA.js ----------
  const { b, glow } = shared;
  addStationDetails(b, glow, topA);

  for (const ds of [-21.5, 21.5]) {
    const [x, z, h] = W(S_A + ds, SIDE_A * (EDGE + 5.1));
    bench(b, x, topA, z, h + Math.PI / 2 * SIDE_A);
  }
  for (const [ds, lat, n] of [[-24.2, -5.8, 2], [-14.5, -7.5, 2], [-8.5, -7.5, 1], [8.5, -7.5, 2], [14.5, -7.5, 1], [24.2, -5.8, 2]]) {
    const [x, z, h] = W(S_A + ds, lat);
    crate(b, x, topA, z, h + 0.2, 0.85);
    if (n > 1) { const [x2, z2] = W(S_A + ds + 0.9, lat); barrel(b, x2, topA, z2, 0.85); }
  }
  for (const ds of [-15.5, 15.5]) {
    const [x, z, h] = W(S_A + ds, -20.2);
    kiosk(b, x, topA, z, h + Math.PI / 2 * SIDE_A + Math.PI, ds < 0 ? COL.roof : COL.shutter);
  }
  for (const ds of [-10.5, -5.5, 5.5, 10.5]) {
    const [x, z, h] = W(S_A + ds, -20.1);
    bench(b, x, topA, z, h + Math.PI / 2 * SIDE_A + Math.PI);
  }
  for (const [ds, lat] of [[-24, -21.0], [-13.5, -21.0], [-4.5, -21.0], [4.5, -21.0], [13.5, -21.0], [24, -21.0], [-5.2, -28.5], [5.2, -28.5]]) {
    const [x, z] = W(S_A + ds, lat);
    streetLamp(b, glow, x, gy(x, z), z);
  }
  for (const [s0, s1, l0] of [[-30, -10, -27], [10, 30, -27], [-32, -14, -40], [14, 32, -40]]) {
    const nSeg = Math.max(1, Math.round((s1 - s0) / 2.6));
    for (let k = 0; k < nSeg; k++) {
      const a = s0 + (s1 - s0) * (k / nSeg), c = s0 + (s1 - s0) * ((k + 1) / nSeg);
      const [x0, z0] = W(S_A + a, l0), [x1, z1] = W(S_A + c, l0);
      fence(b, x0, z0, x1, z1, Math.min(gy(x0, z0), gy(x1, z1)), { h: 0.72, step: 2.6 });
    }
  }
  [[-17.2, -20.2], [-13.8, -20.2], [13.8, -20.2], [17.2, -20.2], [-25.5, -19.8], [25.5, -19.8], [-25.5, -5.8], [25.5, -5.8], [-4.8, -22.8], [4.8, -22.8]].forEach(([ds, lat], i) => {
    const [x, z] = W(S_A + ds, lat);
    pot(b, x, gy(x, z), z, i % 2 ? COL.yellow : COL.pink, 0.95);
  });

  // ---------- 3. Thông xanh (~66 %) + Đá tảng nhiều tầng + Bụi hoa + Cỏ dại (InstancedMesh) ----------
  const pines = [], rocks = [], fb = [], cl = [];
  for (let i = 0; pines.length < 44 && i < 280; i++) {
    const side = i % 3 === 0 ? 1 : -1;
    const ds = side * (10.5 + rnd() * 36), lat = -(25 + rnd() * 38);
    if (clearZone(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    pines.push([x, gy(x, z) - 0.14, z, 0.9 + rnd() * 0.55, rnd() * 6.283]);
  }
  // thêm 4 đá tảng nổi bật ở bãi cỏ thoáng phía trước ga (như concept top-sau-b)
  for (const [ds, lat, sc] of [[10, -32, 1.25], [18, -36, 1.35], [-10, -34, 1.2], [22, -26, 1.1]]) {
    const [x, z] = W(S_A + ds, lat);
    rocks.push([x, gy(x, z) - 0.18, z, sc, rnd() * 6.283]);
  }
  for (let i = 0; rocks.length < 24 && i < 200; i++) {
    const side = i % 2 ? 1 : -1;
    const ds = side * (10 + rnd() * 32), lat = -(25 + rnd() * 34);
    if (clearZone(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    rocks.push([x, gy(x, z) - 0.18, z, 0.9 + rnd() * 0.75, rnd() * 6.283]);
  }
  for (let i = 0; fb.length < 48 && i < 240; i++) {
    const ds = -38 + rnd() * 76, lat = -(24 + rnd() * 34);
    if (clearZone(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    fb.push([x, gy(x, z) - 0.06, z, 0.75 + rnd() * 0.45, rnd() * 6.283]);
  }
  for (let i = 0; cl.length < 70 && i < 240; i++) {
    const ds = -34 + rnd() * 68, lat = -(21.5 + rnd() * 32);
    if (Math.hypot(ds + 8, lat + 36) < 2.2) continue;
    const [x, z] = W(S_A + ds, lat);
    cl.push([x, gy(x, z) + 0.01, z, 0.9 + rnd() * 0.7, rnd() * 6.283]);
  }

  addInstanced(g, pineGeo(), pines, 2.4);
  addInstanced(g, parkRockGeo(), rocks, 2.1);
  addInstanced(g, flowerBushGeo(), fb, 1.0, { shadow: false });
  addInstanced(g, cloverTuftGeo(), cl, 0.45, { shadow: false, name: 'detail-grass' });
}
