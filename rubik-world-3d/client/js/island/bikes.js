// bikes.js — 20 kiểu xe đạp khắp thế giới (low poly, mỗi xe ≤ 2 000 tam giác). Mỗi xe kèm một điều thú vị để học.
// Thêm kiểu xe: thêm 1 dòng vào BIKES (các cờ: step, basket, rack, child, drop, mtb, bmx, tandem, penny, cargo, xichlo, rickshaw, recumb, velo, uni, bamboo, fold, cruiser, guard).
import * as THREE from 'three';
import { CFG } from './config.js';
import { addOutline } from './style.js';
import { paint, at, box, tube, mesh, tris } from './geo.js';
import { skinBike } from './bike-skins.js';   // vỏ Blender .glb (assets/models/bikes/NN.glb) nếu có

export const BIKES = [
  { name: 'Xe đạp đi học', from: 'Việt Nam', color: '#3d8fd9', step: 1, basket: 1, rack: 1, fact: 'Ở Việt Nam, hàng triệu học sinh đạp xe đến trường mỗi ngày.' },
  { name: 'Xích lô', from: 'Việt Nam', color: '#2f6b4a', xichlo: 1, sp: 0.7, fact: 'Xích lô có ở Việt Nam từ khoảng năm 1939: người đạp ngồi sau, khách ngồi ghế phía trước.' },
  { name: 'Xe omafiets', from: 'Hà Lan', color: '#1f1f24', step: 1, rack: 1, guard: 1, upright: 1, fact: 'Hà Lan có khoảng 23 triệu xe đạp, nhiều hơn cả số dân (khoảng 18 triệu người).' },
  { name: 'Xe chở hàng bakfiets', from: 'Đan Mạch', color: '#d8452f', cargo: 1, sp: 0.85, fact: 'Ở Copenhagen (Đan Mạch), nhiều gia đình chở con đi học bằng xe đạp có thùng phía trước.' },
  { name: 'Xe mamachari', from: 'Nhật Bản', color: '#f2f2ee', step: 1, basket: 1, child: 1, fact: 'Mamachari nghĩa là "xe đạp của mẹ" ở Nhật Bản, có giỏ trước và ghế trẻ em phía sau.' },
  { name: 'Xe khung đen cổ điển', from: 'Trung Quốc', color: '#141418', rack: 1, guard: 1, fact: 'Trung Quốc từng được gọi là "vương quốc xe đạp" với hàng trăm triệu chiếc xe khung đen.' },
  { name: 'Xe đua đường trường', from: 'Pháp', color: '#f2c14e', drop: 1, thin: 1, sp: 1.25, fact: 'Tour de France (Pháp) là cuộc đua xe đạp nổi tiếng nhất thế giới, có từ năm 1903.' },
  { name: 'Xe leo núi', from: 'Mỹ', color: '#3fa36b', mtb: 1, sp: 1.05, fact: 'Xe đạp leo núi ra đời ở California (Mỹ) vào những năm 1970.' },
  { name: 'Xe BMX', from: 'Mỹ', color: '#9b4dd9', bmx: 1, sp: 0.95, fact: 'BMX trở thành môn thi đấu Olympic từ năm 2008.' },
  { name: 'Xe đạp đôi tandem', from: 'Anh', color: '#e8743c', tandem: 1, sp: 1.1, fact: 'Xe đạp đôi có hai người cùng đạp: người ngồi trước cầm lái, người sau đạp phụ.' },
  { name: 'Xe penny-farthing', from: 'Anh', color: '#2a2630', penny: 1, sp: 0.85, fact: 'Xe penny-farthing (Anh, những năm 1870) có bánh trước rất to vì bàn đạp gắn thẳng vào bánh.' },
  { name: 'Xe kéo rickshaw', from: 'Ấn Độ', color: '#2f7fd0', rickshaw: 1, sp: 0.7, fact: 'Xe kéo đạp (rickshaw) là phương tiện chở khách phổ biến ở Ấn Độ và Bangladesh.' },
  { name: 'Xe đạp nằm', from: 'Đức', color: '#e8453c', recumb: 1, sp: 1.15, fact: 'Xe đạp nằm giảm sức cản của gió, nên giữ nhiều kỷ lục tốc độ xe đạp.' },
  { name: 'Xe fat bike', from: 'Canada', color: '#f08a24', fat: 1, sp: 0.9, fact: 'Fat bike có lốp rất to để chạy trên tuyết và cát, phổ biến ở Canada và Alaska.' },
  { name: 'Xe đạp gấp', from: 'Anh', color: '#c8323a', fold: 1, sp: 0.9, fact: 'Xe đạp gấp có thể gập nhỏ để mang lên tàu điện, rất được ưa chuộng ở London (Anh).' },
  { name: 'Xe cruiser bãi biển', from: 'Mỹ', color: '#7fd0c8', cruiser: 1, step: 1, guard: 1, fact: 'Xe cruiser có lốp to, ghi đông rộng, hợp đạp chậm dọc bờ biển California (Mỹ).' },
  { name: 'Xe fixie', from: 'Mỹ', color: '#f04fa0', thin: 1, fixie: 1, sp: 1.15, fact: 'Xe fixie không có líp tự do: bánh quay thì bàn đạp quay, không ngừng đạp được.' },
  { name: 'Xe đạp tre', from: 'Ghana', color: '#c9a35a', bamboo: 1, rack: 1, fact: 'Ở Ghana (châu Phi), người ta làm khung xe đạp bằng tre: nhẹ, bền, thân thiện với môi trường.' },
  { name: 'Xe velomobile', from: 'Hà Lan', color: '#f2c14e', velo: 1, sp: 1.35, fact: 'Velomobile là xe đạp nằm có vỏ bọc khí động học, chạy được hơn 50 km/h.' },
  { name: 'Xe đạp một bánh', from: 'Trung Quốc', color: '#e8453c', uni: 1, sp: 0.6, fact: 'Xe đạp một bánh là tiết mục quen thuộc của xiếc: người đạp phải tự giữ thăng bằng.' },
];

const DARK = '#2a2630', METAL = '#c9c9cf', BROWN = '#6b422b', LEATHER = '#8f5930', ORANGE = '#e67e28', CREAM = '#f2ebd9';
export const STAND_UP = 1.35;   // góc gập chân chống (rad) — mặc định gập (xe NPC đang chạy)
// bánh xe chi tiết (05/12, làm lại hình xe đạp): lốp + vành + đùm + nan hoa thật (nan xếp chéo 2 bên đùm) — kiểu 'mag' (BMX: 5 nan bản to),
// 'deep' (fixie: vành sâu màu), 'fat' (lốp siêu to có gai), 'wood' (penny-farthing: nan gỗ dày); ~320–408 tam giác/bánh
const TIRE = '#2b2730';
function wheel(r, t, rim = DARK, spokes = METAL, kind = 'spoke', seg = 18, sp = 16, rimCol = METAL, radSeg = 4, extra = null) {
  const P = [], ry = Math.PI / 2, rimR = r - t * 0.95, hubW = 0.09;
  P.push(paint(new THREE.TorusGeometry(r, t, radSeg, seg).rotateY(ry), TIRE));                                    // lốp
  if (kind === 'fat') for (let i = 0; i < 21; i++) { const a = i / 21 * Math.PI * 2; P.push(box(t * 2.1, 0.018, 0.04, TIRE, 0, Math.cos(a) * (r + t * 0.82), Math.sin(a) * (r + t * 0.82), a)); }   // gai lốp
  P.push(paint(new THREE.TorusGeometry(rimR, kind === 'deep' ? t * 0.9 : t * 0.38, 3, seg).rotateY(ry), kind === 'deep' ? rim : rimCol));   // vành
  P.push(paint(new THREE.CylinderGeometry(0.03, 0.03, hubW, 6, 1, true).rotateZ(Math.PI / 2), METAL), paint(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 5).rotateZ(Math.PI / 2).translate(hubW / 2, 0, 0), METAL), paint(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 5).rotateZ(Math.PI / 2).translate(-hubW / 2, 0, 0), METAL));   // đùm + 2 mặt bích
  if (kind === 'mag') for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P.push(box(0.03, rimR - 0.03, 0.05, spokes, 0, Math.cos(a) * rimR / 2, Math.sin(a) * rimR / 2, a)); }
  else { const n = kind === 'wood' ? 11 : sp, rr = kind === 'wood' ? 0.012 : 0.0045;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, side = i % 2 ? 1 : -1, a0 = a + side * 0.22;   // nan chéo: gốc trên mặt bích lệch góc so với đầu nan ở vành
      P.push(tube([side * hubW / 2, Math.cos(a0) * 0.04, Math.sin(a0) * 0.04], [0, Math.cos(a) * rimR, Math.sin(a) * rimR], rr, kind === 'wood' ? '#8a6a3e' : spokes, 3)); } }
  if (extra) extra(P, r);
  return mesh(P);
}

// Helper hình khối chi tiết cho các mẫu xe theo concept
const bend = (P, pts, r, col, seg = 4) => { for (let i = 0; i < pts.length - 1; i++) P.push(tube(pts[i], pts[i + 1], r, col, seg)); };
function addFender(P, r, t, z, col, rx, arc, stays = true, stayCol = METAL, x = 0) {
  const R = r + t + 0.022, seg = arc > 2.5 ? 7 : 6, sx = (t * 2.2) / 0.026, a0 = 0.08 + rx;
  P.push(paint(at(new THREE.TorusGeometry(R, 0.013, 3, seg, arc).rotateY(Math.PI / 2).scale(sx, 1, 1), x, r, z, rx), col));
  if (stays) for (const s of [-1, 1]) P.push(tube([x + s * (t + 0.012), r, z], [x + s * (t * 0.9), r + R * Math.sin(a0), z - R * Math.cos(a0)], 0.005, stayCol, 3));
}
function addLamp(P, x, y, z, bodyCol, lensCol = '#f2d14e', r = 0.04, len = 0.052, bullet = false) {
  P.push(paint(at(new THREE.CylinderGeometry(bullet ? r * 0.4 : r * 0.85, r, len, 4).rotateX(Math.PI / 2), x, y, z), bodyCol));
  P.push(paint(at(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.012, 4).rotateX(Math.PI / 2), x, y, z + len * 0.52), lensCol));
}
function addRack(P, z0, z1, y, col, A, springCol = null, straps = false) {
  for (const s of [-1, 1]) {
    P.push(tube([s * 0.085, y, z0], [s * 0.085, y, z1], 0.01, col, 3));
    P.push(tube([s * 0.085, y, z0 + 0.04], [s * 0.058, A[1], A[2]], 0.008, col, 3));
    P.push(tube([s * 0.085, y, z1 - 0.05], [s * 0.025, 0.73, -0.22], 0.008, col, 3));
  }
  for (const z of [z0, (z0 + z1) / 2, z1]) P.push(tube([-0.085, y, z], [0.085, y, z], 0.009, col, 3));
  if (springCol) {
    P.push(box(0.11, 0.016, 0.14, springCol, 0, y + 0.018, (z0 + z1) / 2 + 0.02));
    P.push(box(0.13, 0.018, 0.02, springCol, 0, y + 0.018, z1 - 0.08));
  }
  if (straps) for (const dz of [-0.05, 0, 0.05]) for (const s of [-1, 1]) P.push(tube([s * 0.088, y + 0.01, (z0 + z1) / 2 + dz], [s * 0.062, A[1] + 0.03, A[2]], 0.006, LEATHER, 3));
}
function addChaincase(P, C, A, col, full = false) {
  const xs = -0.056, L = C[2] - A[2], zM = (C[2] + A[2]) / 2;
  if (full) {
    P.push(paint(at(new THREE.CylinderGeometry(0.122, 0.122, 0.03, 6).rotateZ(Math.PI / 2), xs, C[1], C[2]), col));
    P.push(paint(at(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 6).rotateZ(Math.PI / 2), xs, A[1], A[2]), col));
    P.push(box(0.03, 0.126, L, col, xs, (C[1] + A[1]) / 2, zM));
  } else {
    // Chắn xích hở nửa trên (giữ lộ đĩa răng bạc phía trước giống concept 00/01)
    P.push(box(0.028, 0.042, L * 0.96, col, xs, C[1] + 0.092, zM + 0.01));
    P.push(box(0.028, 0.075, 0.14, col, xs, C[1] + 0.075, C[2] - 0.03, 0.25));
  }
}
function addSprungSaddle(P, saddle, col, springCol = METAL) {
  P.push(box(0.17, 0.046, 0.20, col, saddle[0], saddle[1], saddle[2] - 0.02), box(0.08, 0.04, 0.10, col, saddle[0], saddle[1], saddle[2] + 0.085));
  for (const s of [-1, 1]) P.push(paint(at(new THREE.CylinderGeometry(0.016, 0.016, 0.046, 4, 1, true), saddle[0] + s * 0.046, saddle[1] - 0.038, saddle[2] - 0.08), springCol));
}
function addCitySteer(P, H, by, bz, bw, up, bk, barCol, gripCol, lever = true, bell = true, rod = false) {
  P.push(tube(H, [0, by, bz], 0.017, barCol, 3));
  for (const s of [-1, 1]) {
    bend(P, [[0, by, bz], [s * bw * 0.38, by + up * 0.35, bz + 0.012], [s * bw * 0.70, by + up * 0.70, bz - bk * 0.70], [s * bw, by + up, bz - bk]], 0.014, barCol, 3);
    P.push(tube([s * bw * 0.72, by + up * 0.72, bz - bk * 0.72], [s * bw, by + up, bz - bk], 0.021, gripCol, 3));
    if (lever) P.push(tube([s * bw * 0.72, by + up * 0.70 - 0.024, bz - bk * 0.70 + 0.02], [s * bw * 0.92, by + up * 0.92 - 0.032, bz - bk * 0.92 + 0.038], 0.008, METAL, 3));
    if (rod) P.push(tube([s * bw * 0.55, by - 0.024, bz + 0.018], [s * 0.025, by - 0.024, bz + 0.032], 0.006, METAL, 3));
  }
  if (bell) P.push(paint(at(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 5), 0.14, by + up * 0.42 + 0.03, bz), '#e6be42'));
}

export function makeBike(idx) {
  const id = idx % BIKES.length, S = BIKES[id], c = S.color, g = new THREE.Group(), parts = [], wheels = [], FRONT = [];   // FRONT: chắn bùn/giỏ/đèn trước → xoay theo tay lái
  const T = (a, b, r = 0.033, col = c) => parts.push(S.bamboo && col === c ? tube(a, b, r * 1.25, col, 5) : tube(a, b, r, col));
  const studDisc = (P, rw) => { P.push(paint(new THREE.CylinderGeometry(0.105, 0.105, 0.008, 8).rotateZ(Math.PI / 2).translate(0.056, 0, 0), METAL));   // 07: đĩa phanh + gai nhỏ ôm mặt lốp (quay cùng bánh, bẻ lái theo bánh)
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; P.push(box(0.034, 0.006, 0.015, TIRE, 0, Math.cos(a) * (rw + 0.038), Math.sin(a) * (rw + 0.038), a)); } };
  const addWheel = (x, r, z, t = 0.045) => { const w = wheel(r, S.fat ? 0.11 : S.mtb ? 0.036 : S.thin ? 0.03 : t, S.fixie ? '#20c0e0' : DARK, METAL, S.bmx ? 'mag' : S.fixie ? 'deep' : S.fat ? 'fat' : S.penny && r > 0.5 ? 'wood' : 'spoke', S.xichlo ? 14 : 18, S.xichlo ? 12 : 16, S.mtb ? '#38343e' : METAL, S.mtb ? 6 : 4, id === 7 ? studDisc : null); w.position.set(x, r, z); g.add(w); wheels.push({ m: w, r }); };
  let rF = S.bmx ? 0.27 : S.fold ? 0.22 : S.fat ? 0.36 : 0.34, rB = rF, zF = 0.56, zB = -0.52;
  let saddle = [0, 0.86, -0.26], bar = [0, 0.98, 0.45], crank = [0, rB, 0.02], mode = { seat: 0, seatZ: 0 }, trike = false;
  if (S.tandem) { zF = 0.7; zB = -1.05; saddle = [0, 0.86, 0.0]; bar = [0, 0.98, 0.6]; crank = [0, rB, 0.28]; }
  if (S.cargo) { zF = 1.35; bar = [0, 1.0, 0.5]; }
  if (S.penny) { rF = 0.78; rB = 0.2; zF = 0.25; zB = -0.75; saddle = [0, 1.66, 0.12]; bar = [0, 1.78, 0.4]; crank = [0, rF, zF]; }
  if (S.uni) { rF = 0.4; zF = 0; saddle = [0, 1.12, 0]; crank = [0, rF, 0]; }
  if (S.recumb || S.velo) { zF = 0.75; zB = -0.6; saddle = [0, 0.5, -0.2]; bar = [0, 0.62, 0.15]; crank = [0, 0.48, 0.85]; }
  if (S.xichlo) { zF = 0.75; zB = -0.75; saddle = [0, 1.0, -0.55]; bar = [0, 1.1, -0.2]; crank = [0, rB, -0.45]; trike = true; }
  if (S.rickshaw) { zF = 0.65; zB = -0.95; saddle = [0, 0.95, 0.05]; bar = [0, 1.06, 0.55]; crank = [0, rB, 0.3]; trike = true; }
  if (S.bmx) { saddle = [0, 0.7, -0.3]; bar = [0, 1.02, 0.38]; }
  if (S.fold) { saddle = [0, 0.92, -0.25]; bar = [0, 1.05, 0.4]; }
  if (S.drop || S.fixie) { saddle = [0, 0.92, -0.26]; bar = [0, 0.9, 0.48]; }
  if (S.cruiser) { bar = [0, 1.05, 0.35]; }
  if (S.upright) { bar = [0, 1.08, 0.38]; }

  // bánh xe
  if (S.uni) addWheel(0, rF, 0);
  else if (S.xichlo || S.velo) { addWheel(-0.42, rF, zF); addWheel(0.42, rF, zF); addWheel(0, rB, zB); trike = true; }
  else if (S.rickshaw) { addWheel(0, rF, zF); addWheel(-0.5, rB, zB); addWheel(0.5, rB, zB); }
  else { addWheel(0, rF, zF); addWheel(0, rB, zB); }
  if (S.cargo) wheels[0].m.scale.setScalar(0.75), wheels[0].m.position.y = rF * 0.75, wheels[0].r = rF * 0.75;

  const A = [0, rB, zB], F = [0, S.cargo ? rF * 0.75 : rF, zF], C = crank;
  const ST = [saddle[0], saddle[1] - 0.06, saddle[2] + 0.02], H = [0, bar[1] - 0.12, bar[2]];

  const CONCEPT = new Set([0, 1, 2, 3, 4, 5, 7]);
  if (id === 0) { // 00 Xe đạp đi học: khung nữ cong mượt, cổ lái ngả sau đúng trục phuộc, giỏ gỗ nan trước vừa tầm, baga lò xo, chắn bùn 2 bánh, đèn tròn vàng, chuông
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.032, C[1], C[2]], [s * 0.056, A[1], A[2]], 0.015, c, 4));
      parts.push(tube([s * 0.024, ST[1] - 0.04, ST[2] + 0.01], [s * 0.056, A[1], A[2]], 0.014, c, 4));
      bend(parts, [[s * 0.052, 0.72, 0.43], [s * 0.056, 0.54, 0.49], [s * 0.056, F[1], F[2]]], 0.016, c, 4);
    }
    parts.push(tube(C, ST, 0.021, c, 4), tube(ST, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.014, METAL, 4), tube([0, 0.72, 0.43], [0, 0.86, 0.39], 0.023, c, 4), box(0.11, 0.022, 0.04, c, 0, 0.72, 0.43));
    bend(parts, [[0, 0.73, 0.425], [0, 0.53, 0.30], [0, 0.41, 0.16], [0, 0.36, 0.07], C], 0.021, c, 4);
    bend(parts, [[0, 0.82, 0.40], [0, 0.62, 0.28], [0, 0.49, 0.14], [0, 0.46, 0.04], [0, 0.46, -0.05]], 0.017, c, 4);
    addFender(parts, rB, 0.045, zB, c, -0.15, Math.PI * 1.0, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addFender(parts, rF, 0.045, zF, c, -0.05, Math.PI * 0.72, true);
    FRONT.push(...parts.splice(iF));
    }
    addRack(parts, -0.82, -0.32, 0.77, c, A, METAL);
    addChaincase(parts, C, A, c, false);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addLamp(parts, 0, 0.73, 0.76, DARK, '#f2d14e', 0.044, 0.056);
    FRONT.push(...parts.splice(iF));
    }
    parts.push(box(0.028, 0.05, 0.03, '#d9382e', 0, 0.49, -0.92)); // đèn hậu
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    // Giỏ gỗ nan trước cao thoáng, đứng gọn trước cổ lái
    parts.push(box(0.28, 0.016, 0.20, '#9a6532', 0, 0.745, 0.60));
    for (const sx of [-1, 1]) {
      parts.push(tube([sx * 0.06, F[1], F[2]], [sx * 0.10, 0.74, 0.62], 0.007, DARK, 3));
      for (const sz of [-1, 1]) parts.push(box(0.018, 0.175, 0.018, '#7a4d22', sx * 0.135, 0.832, 0.60 + sz * 0.095));
    }
    for (const y of [0.775, 0.835, 0.895]) {
      parts.push(box(0.28, 0.022, 0.014, '#b87c40', 0, y, 0.695));
      for (const s of [-1, 1]) parts.push(box(0.014, 0.022, 0.20, '#b87c40', s * 0.138, y, 0.60));
    }
    parts.push(box(0.28, 0.022, 0.014, '#b87c40', 0, 0.895, 0.50), box(0.28, 0.022, 0.014, '#b87c40', 0, 0.795, 0.50));
    FRONT.push(...parts.splice(iF));
    }
    addSprungSaddle(parts, saddle, BROWN, DARK);
  } else if (id === 1) { // 01 Xích lô: mui bạt kem xoè quạt rộng cao + 5 gọng đen lộ rõ, thùng xanh bầu tròn ôm bánh, ghế đệm đỏ có tay vịn, bậc để chân gỗ dài
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.03, C[1], C[2]], [s * 0.055, A[1], A[2]], 0.016, c, 3));
      parts.push(tube([s * 0.024, ST[1] - 0.05, ST[2]], [s * 0.055, A[1], A[2]], 0.015, c, 3));
      parts.push(tube([s * 0.34, 0.38, 0.48], [s * 0.38, F[1], zF], 0.022, c, 3));
      parts.push(paint(at(new THREE.TorusGeometry(rF + 0.044, 0.013, 3, 5, Math.PI * 0.88).rotateY(Math.PI / 2).scale(3.6, 1, 1), s * 0.42, rF, zF, -0.06), c));
      parts.push(box(0.052, 0.052, 0.044, DARK, s * 0.36, 0.75, 0.90), box(0.044, 0.044, 0.014, '#f2d14e', s * 0.36, 0.75, 0.926));
    }
    parts.push(tube(C, ST, 0.022, c, 3), tube(ST, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.014, METAL, 3), tube(C, [0, 0.50, -0.34], 0.022, c, 3));   // ống nối trục giữa → võng sau (liền khung)
    bend(parts, [H, [0, 0.78, -0.23], [0, 0.50, -0.34], [0, 0.34, -0.22], [0, 0.34, 0.35], [0, 0.35, 0.75]], 0.024, c, 3);
    parts.push(paint(at(new THREE.TorusGeometry(rB + 0.05, 0.013, 3, 5, Math.PI * 0.95).rotateY(Math.PI / 2).scale(3.6, 1, 1), 0, rB, zB, -0.15), c));
    for (const s of [-1, 1]) parts.push(tube([s * 0.057, rB, zB], [s * 0.04, rB + (rB + 0.05) * Math.sin(-0.07), zB - (rB + 0.05) * Math.cos(-0.07)], 0.005, METAL, 3));
    parts.push(box(0.028, 0.045, 0.36, c, -0.056, C[1] + 0.09, (C[2] + A[2]) / 2));
    parts.push(box(0.028, 0.045, 0.028, '#d9382e', 0, 0.50, -1.14));
    // Thùng ghế khách xanh lục bầu tròn ôm bánh + đệm đỏ + tay vịn gỗ cong + bậc chân gỗ dài vươn trước
    parts.push(box(0.68, 0.14, 0.46, c, 0, 0.50, 0.64), box(0.68, 0.44, 0.06, c, 0, 0.74, 0.40, -0.16), box(0.56, 0.12, 0.18, c, 0, 0.54, 0.85, 0.42));
    for (const s of [-1, 1]) {
      parts.push(box(0.05, 0.22, 0.42, c, s * 0.33, 0.71, 0.63), box(0.05, 0.14, 0.34, c, s * 0.33, 0.52, 0.72, -0.25));
      parts.push(box(0.06, 0.04, 0.32, '#b87c42', s * 0.34, 0.86, 0.60), box(0.06, 0.04, 0.20, '#b87c42', s * 0.34, 0.80, 0.83, 0.45));
      bend(parts, [[s * 0.25, 0.42, 0.84], [s * 0.25, 0.36, 1.16], [s * 0.25, 0.56, 1.44]], 0.018, c, 3);
    }
    parts.push(box(0.60, 0.11, 0.44, '#c8323a', 0, 0.62, 0.65), box(0.60, 0.42, 0.08, '#c8323a', 0, 0.85, 0.44, -0.16));
    parts.push(box(0.48, 0.026, 0.36, '#b87c42', 0, 0.39, 1.02, -0.05), box(0.48, 0.026, 0.26, '#b87c42', 0, 0.48, 1.30, -0.52));
    // Mui bạt kem xoè rộng hình quạt cao vượt đầu khách, 5 gọng đen toả từ chân mui + mép mui cong
    const ribs = [[1.58, 0.24], [1.75, 0.44], [1.83, 0.68], [1.80, 0.94], [1.66, 1.16]];
    ribs.forEach(([ry, rz], i) => {
      for (const s of [-1, 1]) parts.push(tube([s * 0.34, 0.86, 0.66], [s * 0.43, ry, rz], 0.01, DARK, 3));
      if (i === 0 || i === 4) bend(parts, [[-0.43, ry, rz], [0, ry + 0.05, rz], [0.43, ry, rz]], 0.01, DARK, 3);
    });
    for (let i = 0; i < ribs.length - 1; i++) {
      const [y0, z0] = ribs[i], [y1, z1] = ribs[i + 1], ym = (y0 + y1) / 2, zm = (z0 + z1) / 2;
      const dz = z1 - z0, dy = y1 - y0, L = Math.hypot(dz, dy), ang = -Math.atan2(dy, dz);
      parts.push(box(0.87, 0.02, L + 0.03, CREAM, 0, ym + 0.04, zm, ang));
    }
    for (const s of [-1, 1]) {
      parts.push(box(0.018, 0.068, 0.47, CREAM, s * 0.432, 1.71, 0.46, -0.51));
      parts.push(box(0.018, 0.068, 0.50, CREAM, s * 0.432, 1.75, 0.92, 0.34));
    }
    addSprungSaddle(parts, saddle, BROWN, DARK);
  } else if (id === 2) { // 02 Omafiets: khung đen võng đôi mượt, cổ lái ngả sau, chắn xích kín, chắn bùn đen + váy, baga dây da, yên da nâu lò xo, đèn vàng đồng
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.032, C[1], C[2]], [s * 0.056, A[1], A[2]], 0.015, c, 4));
      parts.push(tube([s * 0.024, ST[1] - 0.04, ST[2] + 0.01], [s * 0.056, A[1], A[2]], 0.014, c, 4));
      bend(parts, [[s * 0.052, 0.72, 0.40], [s * 0.056, 0.54, 0.48], [s * 0.056, F[1], F[2]]], 0.016, c, 4);
      parts.push(paint(at(new THREE.CylinderGeometry(0.28, 0.28, 0.012, 8, 1, false, 0.15, Math.PI * 0.52).rotateZ(Math.PI / 2), s * 0.048, rB + 0.03, zB), '#2a2a32')); // chắn váy sau
    }
    parts.push(tube(C, ST, 0.021, c, 4), tube(ST, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.014, METAL, 4), tube([0, 0.72, 0.40], [0, 0.92, 0.335], 0.024, c, 4));
    bend(parts, [[0, 0.73, 0.395], [0, 0.54, 0.26], [0, 0.42, 0.14], [0, 0.36, 0.06], C], 0.022, c, 4);
    bend(parts, [[0, 0.87, 0.35], [0, 0.66, 0.24], [0, 0.52, 0.13], [0, 0.46, 0.04], [0, 0.46, -0.05]], 0.018, c, 4);
    addFender(parts, rB, 0.045, zB, c, -0.15, Math.PI * 1.0, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addFender(parts, rF, 0.045, zF, c, -0.05, Math.PI * 0.72, true);
    FRONT.push(...parts.splice(iF));
    }
    parts.push(box(0.08, 0.08, 0.03, '#e8e6de', 0, 0.41, -0.91, 0.25)); // đuôi chắn bùn trắng kiểu Hà Lan
    addRack(parts, -0.82, -0.32, 0.775, c, A, null, true);
    addChaincase(parts, C, A, c, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addLamp(parts, 0, 0.89, 0.41, '#b89342', '#f2d14e', 0.044, 0.075, true);
    FRONT.push(...parts.splice(iF));
    }
    parts.push(box(0.028, 0.05, 0.03, '#d9382e', 0, 0.49, -0.92));
    addSprungSaddle(parts, saddle, LEATHER, METAL);
  } else if (id === 3) { // 03 Bakfiets: thùng gỗ ván ngang cao & dài loe về trước, ống lái dài thẳng đứng sau thùng, đèn vàng ở mũi thùng, chân chống giữa dưới thùng
    const fc = '#282a30', rF0 = rF * 0.75, tF0 = 0.045 * 0.75;
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.032, C[1], C[2]], [s * 0.056, A[1], A[2]], 0.015, fc, 4));
      parts.push(tube([s * 0.024, ST[1] - 0.04, ST[2] + 0.01], [s * 0.056, A[1], A[2]], 0.014, fc, 4));
      parts.push(tube([s * 0.052, 0.56, 1.24], [s * 0.052, F[1], F[2]], 0.016, fc, 4));
    }
    parts.push(tube(C, ST, 0.022, fc, 4), tube(ST, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.014, METAL, 4));
    parts.push(tube([0, 0.29, 0.51], [0, 0.90, 0.46], 0.025, fc, 4)); // ống lái dài thẳng đứng hơi ngả sau thùng
    bend(parts, [C, [0, 0.29, 0.49], [0, 0.28, 1.06], [0, 0.56, 1.24]], 0.026, fc, 4);
    parts.push(tube([0, 0.54, 1.23], [0, 0.69, 1.25], 0.024, fc, 4), tube([0.04, 0.30, 0.50], [0.04, 0.42, 1.22], 0.008, METAL, 3));
    addFender(parts, rB, 0.045, zB, fc, -0.15, Math.PI * 1.0, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addFender(parts, rF0, tF0, zF, fc, -0.05, Math.PI * 0.75, true);
    FRONT.push(...parts.splice(iF));
    }
    addRack(parts, -0.82, -0.32, 0.745, fc, A);
    addChaincase(parts, C, A, fc, true);
    addLamp(parts, 0, 0.68, 1.30, '#d8a832', '#f2e070', 0.048, 0.062, true);
    parts.push(box(0.028, 0.05, 0.03, '#d9382e', 0, 0.49, -0.92));
    // Thùng gỗ ván ngang cao & dài (~45% chiều dài xe), đáy sát khung dưới, sau cao trước hơi vát & thành trước loe
    parts.push(box(0.52, 0.025, 0.54, '#9a6232', 0, 0.31, 0.76),   // đáy thùng dừng ở z 1,03 — trước đó là bánh trước (z 1,06…1,64)
       box(0.48, 0.024, 0.20, '#9a6232', 0, 0.47, 0.61));
    for (const s of [-1, 1]) {
      parts.push(box(0.02, 0.04, 0.24, ORANGE, s * 0.11, 0.65, 0.55));
      parts.push(box(0.024, 0.56, 0.024, fc, s * 0.27, 0.59, 0.50), box(0.024, 0.46, 0.024, fc, s * 0.27, 0.52, 1.21, 0.32));
      for (let k = 0; k < 3; k++) parts.push(box(0.02, 0.145 - k * 0.008, 0.68 + k * 0.072, k % 2 ? '#a86934' : '#b5743c', s * 0.27, 0.39 + k * 0.155 - k * 0.015, 0.84 + k * 0.036, k * 0.035));
    }
    for (let k = 0; k < 3; k++) {
      parts.push(box(0.52, 0.15, 0.02, k % 2 ? '#a86934' : '#b5743c', 0, 0.39 + k * 0.16, 0.50));
      parts.push(box(0.52, 0.132, 0.02, k % 2 ? '#a86934' : '#b5743c', 0, 0.385 + k * 0.138, [1.02, 1.11, 1.238][k], 0.32));   // ván trước loe theo độ cao, không chạm lốp trước
    }
    addSprungSaddle(parts, saddle, BROWN, DARK);
  } else if (id === 4) { // 04 Mamachari: khung trắng cong mượt, cổ lái ngả sau, giỏ lưới sắt trước, ghế trẻ em tựa bo tròn + đệm cam sau
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.032, C[1], C[2]], [s * 0.056, A[1], A[2]], 0.015, c, 4));
      parts.push(tube([s * 0.024, ST[1] - 0.04, ST[2] + 0.01], [s * 0.056, A[1], A[2]], 0.014, c, 4));
      bend(parts, [[s * 0.052, 0.72, 0.43], [s * 0.056, 0.54, 0.49], [s * 0.056, F[1], F[2]]], 0.016, c, 4);
    }
    parts.push(tube(C, ST, 0.021, c, 4), tube(ST, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.014, METAL, 4), tube([0, 0.72, 0.43], [0, 0.86, 0.39], 0.023, c, 4));
    bend(parts, [[0, 0.73, 0.425], [0, 0.53, 0.30], [0, 0.41, 0.16], [0, 0.36, 0.07], C], 0.021, c, 4);
    bend(parts, [[0, 0.82, 0.40], [0, 0.62, 0.28], [0, 0.49, 0.14], [0, 0.46, 0.04], [0, 0.46, -0.05]], 0.017, c, 4);
    addFender(parts, rB, 0.045, zB, c, -0.15, Math.PI * 1.0, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addFender(parts, rF, 0.045, zF, c, -0.05, Math.PI * 0.72, true);
    FRONT.push(...parts.splice(iF));
    }
    addRack(parts, -0.82, -0.34, 0.77, DARK, A);
    addChaincase(parts, C, A, c, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addLamp(parts, 0, 0.73, 0.76, DARK, '#f2d14e', 0.042, 0.052);
    FRONT.push(...parts.splice(iF));
    }
    parts.push(box(0.028, 0.05, 0.03, '#d9382e', 0, 0.49, -0.92));
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    // Giỏ lưới sắt đen trước hạ vừa sát chắn bùn
    const bw0 = 0.155, bd0 = 0.11, zc = 0.60;
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.06, F[1], F[2]], [s * 0.10, 0.755, 0.60], 0.007, DARK, 3));
      for (const sz of [-1, 1]) parts.push(tube([s * 0.125, 0.755, zc + sz * 0.09], [s * bw0, 0.935, zc + sz * bd0], 0.007, DARK, 3));
      for (const zOff of [-0.03, 0.03]) parts.push(tube([s * 0.13, 0.755, zc + zOff], [s * bw0, 0.935, zc + zOff], 0.005, DARK, 3));
      for (const y of [0.755, 0.845, 0.935]) parts.push(tube([s * (y < 0.82 ? 0.125 : bw0), y, zc - bd0], [s * (y < 0.82 ? 0.125 : bw0), y, zc + bd0], 0.007, DARK, 3));
    }
    for (const y of [0.755, 0.845, 0.935]) {
      const w = y < 0.82 ? 0.125 : bw0, d = y < 0.82 ? 0.09 : bd0;
      parts.push(tube([-w, y, zc + d], [w, y, zc + d], 0.007, DARK, 3), tube([-w, y, zc - d], [w, y, zc - d], 0.007, DARK, 3));
    }
    for (const xOff of [-0.055, 0, 0.055]) parts.push(tube([xOff, 0.755, zc + 0.09], [xOff, 0.935, zc + bd0], 0.005, DARK, 3));
    parts.push(box(0.24, 0.012, 0.16, DARK, 0, 0.755, zc));
    FRONT.push(...parts.splice(iF));
    }
    // Ghế trẻ em sau: vỏ trắng ôm hông & vai, tựa đầu bo gọn + gác chân 2 bên + đệm cam
    parts.push(box(0.28, 0.06, 0.28, c, 0, 0.80, -0.58), box(0.24, 0.30, 0.055, c, 0, 0.97, -0.72, -0.22), box(0.18, 0.09, 0.05, c, 0, 1.13, -0.76, -0.15));
    parts.push(box(0.22, 0.05, 0.22, ORANGE, 0, 0.835, -0.57), box(0.17, 0.26, 0.04, ORANGE, 0, 0.97, -0.69, -0.22), box(0.12, 0.06, 0.03, ORANGE, 0, 1.12, -0.73, -0.15));
    for (const s of [-1, 1]) {
      parts.push(box(0.036, 0.22, 0.14, c, s * 0.145, 0.69, -0.54, -0.18), box(0.026, 0.13, 0.10, ORANGE, s * 0.142, 0.64, -0.53, -0.18));
      parts.push(box(0.036, 0.22, 0.08, c, s * 0.125, 0.95, -0.66, -0.16));
    }
    addSprungSaddle(parts, saddle, BROWN, DARK);
  } else if (id === 5) { // 05 Khung đen cổ điển: khung kim cương ống ngang cao, cổ lái ngả sau, phanh đũa 2 thanh dọc, đèn chụp, yên lò xo, baga sắt
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.032, C[1], C[2]], [s * 0.056, A[1], A[2]], 0.015, c, 4));
      parts.push(tube([s * 0.024, ST[1] - 0.01, ST[2]], [s * 0.056, A[1], A[2]], 0.014, c, 4));
      bend(parts, [[s * 0.052, 0.72, 0.43], [s * 0.056, 0.54, 0.49], [s * 0.056, F[1], F[2]]], 0.016, c, 4);
      parts.push(tube([s * 0.018, 1.01, 0.415], [s * 0.018, 0.72, 0.455], 0.006, METAL, 3)); // 2 thanh phanh đũa dọc
    }
    parts.push(tube(C, ST, 0.021, c, 4), tube(ST, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.014, METAL, 4), tube([0, 0.72, 0.43], [0, 0.86, 0.39], 0.023, c, 4));
    parts.push(tube(C, [0, 0.73, 0.425], 0.022, c, 4), tube(ST, [0, 0.84, 0.395], 0.021, c, 4)); // khung kim cương ống ngang thẳng
    addFender(parts, rB, 0.045, zB, c, -0.15, Math.PI * 1.0, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addFender(parts, rF, 0.045, zF, c, -0.05, Math.PI * 0.72, true);
    FRONT.push(...parts.splice(iF));
    }
    addRack(parts, -0.82, -0.32, 0.76, c, A);
    addChaincase(parts, C, A, c, true);
    { const iF = parts.length;   // → cụm trước (xoay theo tay lái)
    addLamp(parts, 0, 0.87, 0.47, '#e2ded2', '#f2d14e', 0.048, 0.078, true);
    FRONT.push(...parts.splice(iF));
    }
    parts.push(box(0.028, 0.05, 0.03, '#d9382e', 0, 0.49, -0.92), box(0.036, 0.036, 0.02, '#d9382e', 0, 0.755, -0.83));
    parts.push(box(0.12, 0.018, 0.02, METAL, 0, 0.72, 0.455));
    addSprungSaddle(parts, saddle, BROWN, METAL);
  } else if (id === 7) { // 07 Xe leo núi: khung xanh lá vát + cọc yên cao, phuộc vàng dài thẳng trục cổ lái ngả sau, lốp tròn mỏng gai nhỏ ôm sát mặt lốp + vành sẫm, phanh đĩa, củ đề sau, ghi đông rộng tay nắm cam
    const ST7 = [0, 0.65, -0.175], HT7 = [0, 0.77, 0.418], HT7t = [0, 0.90, 0.375];
    for (const s of [-1, 1]) {
      parts.push(tube([s * 0.035, C[1], C[2]], [s * 0.072, A[1], A[2]], 0.016, c, 4));
      parts.push(tube([s * 0.026, ST7[1] - 0.02, ST7[2]], [s * 0.072, A[1], A[2]], 0.015, c, 4));
      // Phuộc nhún trước thẳng trục cổ lái: ống vàng dài lộ rõ + ống đen dưới
      parts.push(tube([s * 0.076, 0.82, 0.402], [s * 0.076, 0.60, 0.474], 0.016, '#d6a43c', 4));
      parts.push(tube([s * 0.076, 0.62, 0.468], [s * 0.076, F[1], F[2]], 0.022, DARK, 4));
    }
    parts.push(tube(C, ST7, 0.023, c, 4), tube(ST7, [saddle[0], saddle[1] - 0.01, saddle[2]], 0.015, DARK, 4), tube(HT7, HT7t, 0.025, c, 4));
    parts.push(tube(C, HT7, 0.026, c, 4), tube(ST7, [0, 0.85, 0.392], 0.022, c, 4)); // khung vát MTB cao
    parts.push(tube([0, 0.665, -0.16], [0, 0.865, 0.382], 0.008, '#d6a43c', 3)); // sọc cam-vàng dọc ống trên
    parts.push(box(0.17, 0.024, 0.032, DARK, 0, 0.82, 0.402, -0.32), box(0.16, 0.022, 0.024, DARK, 0, 0.62, 0.468)); // chạc phuộc + cầu phuộc
    // Phanh đĩa 2 bánh (đĩa bạc + ngàm phanh cam bên trái +x) + gai nhỏ dày ôm sát mặt lốp tròn
    for (const [rw, zw] of [[rB, zB], [rF, zF]]) {
      parts.push(box(0.032, 0.052, 0.044, ORANGE, 0.058, rw + 0.085, zw - 0.055));
    }
    // Củ đề sau + líp lớn bên phải (-x)
    parts.push(paint(at(new THREE.CylinderGeometry(0.062, 0.062, 0.012, 7).rotateZ(Math.PI / 2), -0.062, A[1], A[2]), METAL));
    parts.push(box(0.02, 0.07, 0.03, DARK, -0.065, A[1] - 0.05, A[2] - 0.015, -0.25), box(0.022, 0.024, 0.024, METAL, -0.065, A[1] - 0.075, A[2] - 0.025));
    parts.push(box(0.135, 0.036, 0.25, DARK, saddle[0], saddle[1], saddle[2], -0.04));
  } else if (S.uni) T([0, rF, 0], ST, 0.035);
  else if (S.penny) { T([0.06, rF, zF], [0.06, rF + 0.85, zF - 0.05], 0.03, DARK); T([-0.06, rF, zF], [-0.06, rF + 0.85, zF - 0.05], 0.03, DARK); T([0, rF + 0.85, zF - 0.05], [0, rF + 0.5, zF - 0.6], 0.035, c); T([0, rF + 0.5, zF - 0.6], A, 0.035, c); }
  else if (S.recumb || S.velo) { T(A, [0, 0.38, -0.1], 0.04); T([0, 0.38, -0.1], C, 0.04); T([0, 0.38, -0.1], H, 0.03); T(H, F, 0.03); T([0, 0.38, -0.1], [0, 0.85, -0.45], 0.03); parts.push(box(0.36, 0.5, 0.06, DARK, 0, 0.72, -0.48, -0.45)); }
  else {
    const step = S.step || S.cruiser;
    T(A, C, 0.03); T(C, ST); T(ST, A, 0.025); T(H, F, S.mtb ? 0.05 : 0.03);
    if (step) { T(C, [0, 0.55, 0.3], 0.04); T([0, 0.55, 0.3], H, 0.04); } else { T(C, H, 0.036); T(ST, H, 0.034); }
    if (S.tandem) { const S2 = [0, 0.82, -0.62], C2 = [0, rB, -0.45]; T(A, C2, 0.03); T(C2, S2); T(S2, ST, 0.034); T(C2, C, 0.034); parts.push(box(0.2, 0.06, 0.3, DARK, 0, 0.88, -0.66)); T([-0.22, 0.98, -0.3], [0.22, 0.98, -0.3], 0.022, METAL); T([0, 0.82, -0.36], [0, 0.98, -0.3], 0.025, c); }
    if (S.fold) parts.push(box(0.1, 0.1, 0.1, METAL, 0, 0.6, 0.12));
  }
  if (S.bamboo) for (const [p, q] of [[C, ST], [C, H], [A, C]]) for (const t of [0.33, 0.66]) parts.push(paint(at(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 5), p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t), '#8a6a2a'));
  // yên + ghi đông
  if (!CONCEPT.has(id) && !S.recumb && !S.velo) parts.push(box(S.cruiser ? 0.26 : 0.2, 0.06, 0.3, S.fixie ? '#20c0e0' : DARK, ...saddle));
  let steer = null, grips = null;
  if (!S.uni) {
    const bw = id === 7 ? 0.37 : S.cruiser || S.upright ? 0.36 : S.bmx ? 0.34 : 0.3, by = bar[1] + 0.06, bz = bar[2] - 0.05, i0 = parts.length;
    const sweep = { 0: [0.07, 0.11], 1: [0.06, 0.11], 3: [0.06, 0.11], 4: [0.07, 0.13], 5: [0.06, 0.12], 7: [0.02, 0.025] }[id];
    const up = sweep ? sweep[0] : (S.upright || S.cruiser ? 0.06 : 0), bk = sweep ? sweep[1] : (S.upright || S.cruiser ? 0.12 : 0);
    const stemBase = id === 2 ? [0, 0.92, 0.335] : id === 3 ? [0, 0.90, 0.46] : id === 7 ? [0, 0.90, 0.375] : (id === 0 || id === 4 || id === 5 ? [0, 0.86, 0.39] : H);
    if (id === 0 || id === 1 || id === 2 || id === 3) addCitySteer(parts, stemBase, by, bz, bw, up, bk, METAL, BROWN, true, true);
    else if (id === 5) addCitySteer(parts, stemBase, by, bz, bw, up, bk, METAL, BROWN, true, true, true);
    else if (id === 4) addCitySteer(parts, stemBase, by, bz, bw, up, bk, DARK, BROWN, true, true);
    else if (id === 7) {
      parts.push(tube(stemBase, [0, by, bz], 0.018, DARK, 4));
      for (const s of [-1, 1]) {
        bend(parts, [[0, by, bz], [s * bw * 0.36, by + up * 0.7, bz], [s * bw, by + up, bz - bk]], 0.014, DARK, 4);
        parts.push(tube([s * bw * 0.72, by + up * 0.85, bz - bk * 0.55], [s * bw, by + up, bz - bk], 0.022, ORANGE, 5), tube([s * bw * 0.68, by - 0.014, bz + 0.016], [s * bw * 0.88, by - 0.022, bz + 0.028], 0.008, DARK, 3));
      }
    } else if (S.drop) { T([-0.2, by, bz], [0.2, by, bz], 0.022, METAL); for (const s of [-1, 1]) { T([s * 0.2, by, bz], [s * 0.2, by - 0.12, bz + 0.12], 0.022, METAL); T([s * 0.2, by - 0.12, bz + 0.12], [s * 0.2, by - 0.18, bz - 0.02], 0.022, METAL); } parts.push(paint(at(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6).rotateX(Math.PI / 2), 0.2, by + 0.03, bz), '#f2c14e')); }
    else { T([-bw, by + up, bz - bk], [0, by, bz], 0.022, METAL); T([0, by, bz], [bw, by + up, bz - bk], 0.022, METAL); if (S.bmx) T([0, by, bz], [0, by - 0.18, bz + 0.05], 0.03, METAL); parts.push(paint(at(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6).rotateX(Math.PI / 2), 0.2, by + 0.03, bz), '#f2c14e')); }
    // ghi đông tách thành nhóm riêng xoay quanh cổ lái (rẽ thì tay lái xoay, tay bám theo); điểm nắm = tay cầm (trong hệ nhóm lái)
    const bm = mesh(parts.splice(i0)); bm.position.set(0, -by, -bz); steer = new THREE.Group(); steer.position.set(0, by, bz); steer.add(bm); g.add(steer);
    const gx = S.drop ? 0.2 : bw * 0.84, gy = S.drop ? 0 : up * 0.84, gz = S.drop ? 0.03 : -bk * 0.84;
    grips = [new THREE.Vector3(gx, gy, gz), new THREE.Vector3(-gx, gy, gz)];
  }
  if (!CONCEPT.has(id)) {
    if (S.basket) parts.push(box(0.4, 0.26, 0.3, '#d9b46a', 0, 0.84, zF + 0.16), box(0.42, 0.04, 0.32, '#b88a40', 0, 0.98, zF + 0.16));
    if (S.rack) parts.push(box(0.22, 0.03, 0.4, DARK, 0, 0.72, zB + 0.04));
    if (S.child) parts.push(box(0.32, 0.12, 0.34, '#3d8fd9', 0, 0.8, zB + 0.04), box(0.32, 0.36, 0.06, '#3d8fd9', 0, 0.98, zB - 0.12));
    if (S.guard) parts.push(box(0.05, 0.12, 0.5, c, 0.09, rB, C[2] - 0.25));
    if (S.cruiser || S.guard) for (const [r, z] of [[rF, zF], [rB, zB]]) parts.push(paint(at(new THREE.TorusGeometry(r + 0.06, 0.03, 3, 8, Math.PI * 0.9).rotateY(Math.PI / 2), 0, r, z, 0.15), c));
    if (S.bmx) for (const s of [-1, 1]) parts.push(paint(at(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 5).rotateZ(Math.PI / 2), s * 0.1, rB, zB), METAL));
    if (S.rickshaw) { parts.push(box(1.1, 0.1, 0.7, '#6b4a2b', 0, 0.62, zB), box(1.0, 0.45, 0.1, '#2f7fd0', 0, 0.9, zB - 0.3), paint(at(new THREE.CylinderGeometry(0.58, 0.58, 0.8, 8, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), 0, 1.25, zB - 0.05), '#e8453c')); T(C, [0, 0.62, zB + 0.35], 0.04); }
    if (S.velo) { const sh = new THREE.SphereGeometry(0.55, 10, 6); sh.scale(1, 0.75, 2.4); parts.push(paint(at(sh, 0, 0.55, 0.05), c)); }
  }
  // truyền động bên phải xe (−x): đĩa răng 9 răng + líp sau + xích 2 nhánh (xe có xích: không phải 1 bánh / penny)
  if (!S.uni && !S.penny) { const xs = -0.065, cR = 0.1, lR = 0.04, B = S.rickshaw ? [0, rB, zB] : A;
    parts.push(paint(new THREE.TorusGeometry(cR, 0.012, 3, 9).rotateY(Math.PI / 2).translate(xs, C[1], C[2]), METAL));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; parts.push(box(0.008, 0.02, 0.016, METAL, xs, C[1] + Math.cos(a) * (cR + 0.012), C[2] + Math.sin(a) * (cR + 0.012), a)); }
    parts.push(paint(new THREE.CylinderGeometry(lR, lR, 0.012, 6).rotateZ(Math.PI / 2).translate(xs, B[1], B[2]), METAL));
    for (const k of [1, -1]) parts.push(tube([xs, C[1] + k * cR, C[2]], [xs, B[1] + k * lR, B[2]], 0.007, '#4a4452', 3));
  }
  g.add(mesh(parts));
  let front = null;
  if (FRONT.length) { const fm = mesh(FRONT); fm.position.set(0, 0, -zF); front = new THREE.Group(); front.position.set(0, 0, zF); front.add(fm); g.add(front); }   // trục lái đứng qua tâm bánh trước (cùng trục ride.fork)
  const cr = new THREE.Group(); cr.position.set(...C); // đùi đĩa + bàn đạp
  cr.add(mesh([paint(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 6).rotateZ(Math.PI / 2), METAL), box(0.03, 0.03, 0.34, DARK, 0.08), box(0.03, 0.03, 0.34, DARK, -0.08), box(0.12, 0.03, 0.08, DARK, 0.15, 0, 0.17), box(0.12, 0.03, 0.08, DARK, -0.15, 0, -0.17)]));
  if (S.uni || S.penny) cr.scale.set(1.6, 1, 1);
  g.add(cr);
  // chân chống (bên trái xe = +x): dựng xuống khi đỗ, gập dọc khung sau khi đạp (vehicles.js) — riêng bakfiets/mamachari dùng chân chống giữa 2 chân
  let stand = null;
  if (!trike && !S.uni) {
    stand = new THREE.Group();
    if (id === 3 || id === 4) {
      const sy = id === 3 ? 0.28 : C[1] - 0.04, sz = id === 3 ? 0.84 : C[2] - 0.12, fz = id === 3 ? 0.05 : -0.05;
      stand.position.set(0, sy, sz);
      stand.add(mesh([tube([-0.10, 0, 0], [-0.13, -sy + 0.012, fz], 0.011, DARK, 4), tube([0.10, 0, 0], [0.13, -sy + 0.012, fz], 0.011, DARK, 4), tube([-0.13, -sy + 0.012, fz], [0.13, -sy + 0.012, fz], 0.011, DARK, 4)]));
    } else {
      stand.position.set(0.07, C[1] - 0.04, C[2] - 0.12);
      stand.add(mesh([tube([0, 0, 0], [0.1, -C[1] + 0.07, -0.08], 0.018, METAL, 4), box(0.05, 0.02, 0.07, METAL, 0.1, -C[1] + 0.06, -0.08)]));
    }
    stand.rotation.x = STAND_UP; g.add(stand);
  }
  addOutline(g);
  mode = { speed: CFG.player.run * 1.35 * (S.sp || 1), boost: 1.35, turn: S.uni ? 3.5 : trike ? 3.6 : 5, accel: 2.6, anim: S.recumb || S.velo ? 'sit' : 'drive', seat: saddle[1] - 0.44 - (S.recumb || S.velo ? 0.12 : 0), seatZ: saddle[2] + 0.04, camAdd: S.penny ? 2.5 : 1.5,
    bike: true, coast: 0.1, brakeK: 4.2, push: 0, wb: [zB, zF] };   // vật lý xe (player.js): thả ga lăn quán tính (cản 0,1/s) · phanh · dốc đẩy · trục bánh sau/trước (bám địa hình)
  mode.vmax = mode.speed * 1.618;   // xuống dốc dài thả trôi tối đa φ × tốc độ đạp
  // tư thế lái (ride-pose.js): tay nắm ghi đông (xe 1 bánh: dang tay giữ thăng bằng) · chân bám bàn đạp · thân nghiêng tới
  const ride = { hand: steer || g, hands: grips || [new THREE.Vector3(0.62, saddle[1] + 0.3, 0.05), new THREE.Vector3(-0.62, saddle[1] + 0.3, 0.05)], foot: cr,
    feet: [new THREE.Vector3(0.15, 0.03, 0.17), new THREE.Vector3(-0.15, 0.03, -0.17)], ankle: new THREE.Vector3(0, 0.07, -0.04),
    lean: S.drop ? 0.5 : S.fixie ? 0.42 : S.bmx || S.mtb ? 0.3 : S.recumb || S.velo ? -0.15 : S.upright || S.cruiser || S.uni ? 0.06 : 0.18,
    gear: S.uni || S.penny ? 1 : S.bmx ? 2.2 : S.drop || S.fixie ? 3.2 : 2.6, fixed: !!(S.uni || S.penny || S.fixie), drive: S.uni || S.penny ? 0 : S.rickshaw ? 1 : wheels.length - 1, steer, front };
  if (!trike && !S.uni && wheels[0]) wheels[0].m.rotation.order = 'YXZ', ride.fork = wheels[0].m;   // bánh trước xoay theo tay lái
  return skinBike({ stand, tilt: stand && id !== 3 && id !== 4 ? -0.11 : 0, type: 'bike', style: idx % BIKES.length, info: S, group: g, wheels, crank: cr, mode, ride, lean: !trike && !S.uni, tris: tris(g), r: 2.6, label: `🚲 Lên xe: ${S.name} (${S.from})` }, id);
}
