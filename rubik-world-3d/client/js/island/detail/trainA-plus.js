// detail/trainA-plus.js — Nâng mật độ Ga A (Ga Đảo Rubik, đợt 2):
// sân ga + phố bên cạnh dày hơn: thảm lát đá bước & mảng cỏ/đất (polygonOffset) · ki-ốt gỗ + ghế + đèn phố + hàng rào gỗ
// · thông xanh + đá tảng công viên + bụi hoa + cỏ thấp (InstancedMesh). Cộng thêm 7 lần vẽ (tổng khu ≤ 21), 0 khi ?low.
import { THREE, Batch, COL, PAL, rng, matV, addStatic, addGlow, addInstanced, rotateTo, bench, pot, fence, crate, barrel } from './common.js';
import { at, S_A, YA, PLAT_H, PLAT_W } from '../train/route.js';

const EDGE = 1.85, SIDE_A = -1, LATH = SIDE_A * 13.6, HD = 11;
const W = (s, lat) => { const p = at(s); return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)]; };

let _matVOff = null;
function matVOffset() {
  if (_matVOff) return _matVOff;
  _matVOff = matV().clone();
  _matVOff.polygonOffset = true;
  _matVOff.polygonOffsetFactor = -1;
  _matVOff.polygonOffsetUnits = -1;
  return _matVOff;
}

/** cây thông xanh 3 tầng tán (≈ 5,4 m) khớp ảnh concept trainA */
export function pineGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.24, 1.3, COL.woodD, 6);
  [[1.4, 1.1, 1.9], [1.1, 2.3, 1.75], [0.78, 3.45, 1.6]].forEach(([rr, y0, h], i) => {
    b.cone(0, y0, 0, rr, h, i % 2 ? COL.greenD : COL.green, 7);
  });
  const g = b.build(); g.userData.detailName = 'detail-foliage'; return g;
}

/** cụm đá tảng công viên (PAL.rock + stoneWarmD) */
export function parkRockGeo() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(1.0, 0), PAL.rock.hex, 0, 0.55, 0, 0.3, 0.1, 0, 1.25, 0.9, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.62, 0), COL.stoneD, 0.72, 0.35, 0.3, 1.2, 0, 0.2, 1.1, 0.75, 0.95);
  const g = b.build(); g.userData.detailName = 'detail-rock'; return g;
}

/** bụi hoa công viên (tán xanh + điểm hoa hồng/vàng/đỏ) */
export function flowerBushGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.78, 0.52, COL.greenD, 8, 0.72);
  b.add(new THREE.IcosahedronGeometry(0.64, 0), COL.green, 0, 0.66, 0, 0.4, 0, 0, 1.15, 0.85, 1.1);
  [[0.38, 0.82, 0.22, COL.pink], [-0.32, 0.78, 0.28, COL.yellow], [0.05, 0.94, -0.28, COL.redF], [-0.25, 0.68, -0.35, COL.pink]].forEach(([x, y, z, c]) => {
    b.add(new THREE.SphereGeometry(0.14, 5, 4), c, x, y, z);
  });
  const g = b.build(); g.userData.detailName = 'detail-bush'; return g;
}

/** khóm cỏ dại thấp (< 0,35 m, không va chạm) */
export function cloverTuftGeo() {
  const b = new Batch();
  b.cone(0, 0, 0, 0.18, 0.28, COL.grass, 5);
  b.cone(0.24, 0, 0.08, 0.14, 0.24, COL.grassD, 5);
  b.cone(-0.2, 0, -0.1, 0.15, 0.26, COL.green, 5);
  b.add(new THREE.SphereGeometry(0.08, 4, 3), COL.yellow, 0.06, 0.28, 0.04);
  b.add(new THREE.SphereGeometry(0.07, 4, 3), PAL.flowerWhite.hex, -0.16, 0.25, -0.08);
  return b.build();
}

/** tấm mặt đất bám dốc (4 góc lấy đúng độ cao gy + dy, chỉ mặt trên hướng lên) */
function slopedSlab(b, gy, s0, s1, lat0, lat1, col, dy = 0.025) {
  const [x00, z00] = W(s0, lat0), [x10, z10] = W(s1, lat0), [x11, z11] = W(s1, lat1), [x01, z01] = W(s0, lat1);
  const y00 = gy(x00, z00) + dy, y10 = gy(x10, z10) + dy, y11 = gy(x11, z11) + dy, y01 = gy(x01, z01) + dy;
  // đảm bảo pháp tuyến hướng lên (+Y) bất kể thứ tự s0<s1 hay lat0<lat1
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

/** ki-ốt vé / quầy nhỏ mặt phố (2,4 × 1,5 m) */
function kiosk(b, x, y, z, ry, roofCol = COL.roof) {
  const g = new Batch();
  g.box(-1.2, 1.2, 0, 0.95, -0.75, 0.75, COL.wood);
  g.box(-1.28, 1.28, 0.95, 1.06, -0.82, 0.82, COL.woodD);
  for (const sx of [-1.1, 1.1]) for (const sz of [-0.65, 0.65]) g.box(sx - 0.06, sx + 0.06, 1.06, 2.35, sz - 0.06, sz + 0.06, COL.woodD);
  g.box(-1.15, 1.15, 1.06, 2.3, 0.65, 0.72, COL.cream);
  g.gable(-1.4, 1.4, -0.95, 0.95, 2.35, 0.75, roofCol);
  b.list.push(...rotateTo(g.build(), x, y, z, ry));
}

/** đèn cột phố cổ (cao 3,2 m, bóng ấm) */
function streetLamp(b, glow, x, y, z) {
  b.cyl(x, y, z, 0.14, 0.35, COL.ironL, 6);
  b.cyl(x, y + 0.35, z, 0.075, 2.55, COL.iron, 6, 0.055);
  b.cyl(x, y + 2.9, z, 0.22, 0.08, COL.iron, 6, 0.14);
  glow.add(new THREE.SphereGeometry(0.18, 7, 5), COL.yellow, x, y + 3.08, z);
  b.cone(x, y + 3.22, z, 0.26, 0.18, COL.iron, 6);
}

export function buildTrainAPlus(ctx, g) {
  const rnd = rng(5523), topA = YA + PLAT_H;
  const gy = (x, z) => Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 999) : -99);
  const clearZone = (ds, lat) =>
    (Math.abs(ds) < 4.5 && lat > -38) ||
    Math.hypot(ds + 8, lat + 36) < 4.5 ||
    (Math.abs(ds) < 18 && lat > -22.2);

  // ---------- 1. Mảng mặt đất màu (1 mesh tĩnh, polygonOffset, tên có grass) ----------
  const gb = new Batch();
  // dải lát thềm phố sát mặt tiền ga (lat -19.2 .. -21.0)
  for (let i = -8; i <= 8; i++) {
    const s0 = S_A + i * 2.1 - 0.98, s1 = s0 + 1.96;
    slopedSlab(gb, gy, s0, s1, -20.85, -19.25, i % 2 ? COL.stone : COL.stoneD, 0.025);
  }
  // lối đá bước từ cửa chính ga ra công viên (ds -2..+2, lat -21.2..-37)
  for (let k = 0; k < 12; k++) {
    const lat0 = -21.2 - k * 1.35, ds = (k % 2 ? 0.55 : -0.55);
    slopedSlab(gb, gy, S_A + ds - 0.75, S_A + ds + 0.75, lat0 - 0.9, lat0, k % 2 ? COL.stone : PAL.stoneWarm.hex, 0.028);
  }
  // dải sỏi/lối đi ngang dọc rìa sân ga (lat -21.2 .. -23.6)
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) < 1) continue;
    const s0 = S_A + i * 3.6 - 1.75, s1 = s0 + 3.5;
    slopedSlab(gb, gy, s0, s1, -23.5, -21.2, PAL.path.hex, 0.022);
  }
  // mảng cỏ tươi / đồng cỏ trên sườn đồi công viên (lat -27 .. -58)
  for (let i = 0; i < 20; i++) {
    const ds = -42 + (i % 5) * 21 + (rnd() - 0.5) * 6, lat = -28 - Math.floor(i / 5) * 8 - rnd() * 3;
    if (Math.abs(ds) < 6 && lat > -38) continue;
    slopedSlab(gb, gy, S_A + ds - 2.6, S_A + ds + 2.6, lat - 2.4, lat + 2.4, i % 3 ? COL.grass : PAL.meadow.hex, 0.024);
  }
  // dải gạch lát trên sân ga phía ray (lat -5.6 .. -7.9)
  for (let i = -10; i <= 10; i++) {
    if (Math.abs(i) < 1) continue;
    const s0 = S_A + i * 2.4 - 1.1, s1 = s0 + 2.2;
    slopedSlab(gb, gy, s0, s1, -7.8, -5.8, i % 2 ? COL.stone : COL.stoneD, 0.022);
  }
  const gMesh = new THREE.Mesh(gb.build(), matVOffset());
  gMesh.receiveShadow = true; gMesh.name = 'detail-grass';
  g.add(gMesh);

  // ---------- 2. Sân ga + phố bên cạnh dày hơn (2 draw call: bPlus + glowPlus) ----------
  const b = new Batch(), glow = new Batch();
  // sân ga: 2 ghế thêm gần 2 đầu + thùng/kiện hàng sát tường + 2 chậu hoa đầu sân ga
  for (const ds of [-21.5, 21.5]) {
    const [x, z, h] = W(S_A + ds, SIDE_A * (EDGE + 5.1));
    bench(b, x, topA, z, h + Math.PI / 2 * SIDE_A);
  }
  for (const [ds, lat, n] of [[-24.2, -5.8, 2], [-14.5, -7.5, 2], [-8.5, -7.5, 1], [8.5, -7.5, 2], [14.5, -7.5, 1], [24.2, -5.8, 2]]) {
    const [x, z, h] = W(S_A + ds, lat);
    crate(b, x, topA, z, h + 0.2, 0.85);
    if (n > 1) {
      const [x2, z2] = W(S_A + ds + 0.9, lat);
      barrel(b, x2, topA, z2, 0.85);
    }
  }
  // phố bên cạnh: 2 ki-ốt gỗ + 4 ghế + 8 đèn cột + hàng rào gỗ bám dốc + chậu hoa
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
  // hàng rào gỗ ôm 2 cánh công viên: chia từng đoạn 2,6 m bám đúng cao độ dốc
  for (const [s0, s1, l0] of [[-30, -10, -27], [10, 30, -27], [-32, -14, -40], [14, 32, -40]]) {
    const nSeg = Math.max(1, Math.round((s1 - s0) / 2.6));
    for (let k = 0; k < nSeg; k++) {
      const a = s0 + (s1 - s0) * (k / nSeg), c = s0 + (s1 - s0) * ((k + 1) / nSeg);
      const [x0, z0] = W(S_A + a, l0), [x1, z1] = W(S_A + c, l0);
      fence(b, x0, z0, x1, z1, Math.min(gy(x0, z0), gy(x1, z1)), { h: 0.72, step: 2.6 });
    }
  }
  // 10 chậu hoa đá thêm cạnh ki-ốt, ghế và 2 đầu sân ga
  [[-17.2, -20.2], [-13.8, -20.2], [13.8, -20.2], [17.2, -20.2], [-25.5, -19.8], [25.5, -19.8], [-25.5, -5.8], [25.5, -5.8], [-4.8, -22.8], [4.8, -22.8]].forEach(([ds, lat], i) => {
    const [x, z] = W(S_A + ds, lat);
    pot(b, x, gy(x, z), z, i % 2 ? COL.yellow : COL.pink, 0.95);
  });

  addStatic(g, b);
  addGlow(g, glow);

  // ---------- 3. Thông xanh + đá tảng + bụi hoa + cỏ thấp (InstancedMesh, userData.itemR) ----------
  const pines = [], rocks = [], fb = [], cl = [];
  // 34 thông xanh thành cụm hai bên đồi công viên (bù dày thêm cánh trái ds < -11)
  for (let i = 0; pines.length < 34 && i < 240; i++) {
    const side = i % 3 === 0 ? 1 : -1;
    const ds = side * (11 + rnd() * 34), lat = -(25 + rnd() * 38);
    if (clearZone(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    pines.push([x, gy(x, z) - 0.12, z, 0.85 + rnd() * 0.5, rnd() * 6.283]);
  }
  // 26 đá tảng công viên (concept trainA/top-sau-a, cân bằng 2 bên)
  for (let i = 0; rocks.length < 26 && i < 200; i++) {
    const side = i % 2 ? 1 : -1;
    const ds = side * (10 + rnd() * 32), lat = -(25 + rnd() * 34);
    if (clearZone(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    rocks.push([x, gy(x, z) - 0.16, z, 0.85 + rnd() * 0.75, rnd() * 6.283]);
  }
  // 42 bụi hoa dọc hàng rào, đá tảng & cánh trái công viên
  for (let i = 0; fb.length < 42 && i < 220; i++) {
    const ds = -38 + rnd() * 76, lat = -(24 + rnd() * 34);
    if (clearZone(ds, lat)) continue;
    const [x, z] = W(S_A + ds, lat);
    fb.push([x, gy(x, z) - 0.06, z, 0.75 + rnd() * 0.45, rnd() * 6.283]);
  }
  // 60 khóm cỏ dại thấp dọc lối bước & chân đồi (tên detail-grass → không chặn)
  for (let i = 0; cl.length < 60 && i < 220; i++) {
    const ds = -34 + rnd() * 68, lat = -(21.5 + rnd() * 32);
    if (Math.hypot(ds + 8, lat + 36) < 2.2) continue;
    const [x, z] = W(S_A + ds, lat);
    cl.push([x, gy(x, z) + 0.01, z, 0.9 + rnd() * 0.7, rnd() * 6.283]);
  }

  addInstanced(g, pineGeo(), pines, 2.4);
  addInstanced(g, parkRockGeo(), rocks, 1.9);
  addInstanced(g, flowerBushGeo(), fb, 1.0, { shadow: false });
  addInstanced(g, cloverTuftGeo(), cl, 0.45, { shadow: false, name: 'detail-grass' });
}
