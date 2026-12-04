// interiors/homes.js — NỘI THẤT 13 NGÔI NHÀ Ở quanh trường (vòng nhà ở, layout.js HOUSE_LOTS): vào được, mỗi nhà một vẻ.
// Mỗi nhà 1 phòng túi 13 × 8 m (đúng kích thước nhà ngoài trời HOUSE_W × HOUSE_D, 13/8 ≈ φ), trần 3,4 m (chuẩn tầng):
//   • phòng khách (lò sưởi gạch có lửa, ghế dài, bàn thấp, thảm, kệ sách, tranh)   • bếp + bàn ăn (quầy, bếp, tủ lạnh, chạn bát)
//   • góc học tập (bàn, ghế, đèn bàn, quả địa cầu, khối Rubik)   • góc ngủ (giường, tủ đầu giường, đèn ngủ) sau vách lửng
// Cửa chính rộng 1,6 m ở giữa mặt tiền; KHÔNG kê đồ trong vòng 1,6 m quanh cửa (docs/world-standard.md, docs/collide-test.md).
// Khác nhau theo nhà: màu tường pastel (1 màu/nhà), sàn gỗ / xương cá, màu chăn – thảm, bố cục lật trái ↔ phải, tranh, môn học ở góc học.
// Mùa Noel (paint/noel.js): thêm cây thông nhỏ có đèn trong phòng khách. Hiệu năng: 1 phòng ≈ 9 draw call, chỉ dựng khi tới gần cửa.
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, poster } from './build.js';
import { createPockets } from './pockets.js';
import { HOUSE_LOTS, lotToWorld, HOUSE_V1, PHI, FIB } from '../layout.js';
import { NOEL } from '../paint/noel.js';

const W = 13, D = 8, H = 3.4, DOOR = 1.6, KEEP = 1.6;   // phòng x −6,5 → 6,5; z −8 (tường sau) → 0 (mặt tiền); cửa giữa x = 0
const WALLS = [['flowerYellow', 1.5], ['glass', 1.5], ['flowerPink', 1.42], ['stoneCream', 1.06], ['grass', 1.55], ['flowerWhite', 0.97]];
const SOFT = ['rubikR', 'rubikB', 'rubikG', 'rubikO', 'flowerPink', 'shutter'];
const SUBJ = [['toan', 'Toán', '🔢'], ['tv', 'Tiếng Việt', '📖'], ['kh', 'Khoa học', '🔬'], ['ta', 'Tiếng Anh', '🔤'], ['lsdl', 'Sử – Địa', '🗺']];
const ART = [['#bfe3f2', 'Biển xanh', 'Đảo Rubik', '⛵'], ['#f6e3b0', 'Mùa gặt', 'Đồng lúa chín', '🌾'], ['#d9efd0', 'Rừng thông', 'Đà Lạt', '🌲'], ['#f7d6dc', 'Hoa đào', 'Tết đến', '🌸'], ['#e3d8f5', 'Trăng rằm', 'Trung thu', '🏮']];

function* home(K, ctx, i) {
  const { DB, WB, GL, CB, A } = K, s = i % 2 ? -1 : 1, X = x => x * s, ry = a => a * s;   // nhà lẻ: lật bố cục trái ↔ phải
  const wall = SH(...WALLS[i % WALLS.length]), soft = PH(SOFT[i % SOFT.length]), soft2 = PH(SOFT[(i + 2) % SOFT.length]), x0 = -W / 2, x1 = W / 2;
  // ---------- vỏ phòng ----------
  K.floor(x0, -D, x1, 0, 0, i % 3 ? 'wood_floor' : 'herringbone_parquet', 1.618); K.floor(-1.1, 0, 1.1, 2.4, 0, C.stone);   // bậc cửa ngoài
  K.wall(x0, -D, x1, -D, { h: H, col: wall }); K.wall(x0, -D, x0, 0, { h: H, col: wall }); K.wall(x1, -D, x1, 0, { h: H, col: wall });
  K.wall(x0, 0, x1, 0, { h: H, col: wall, gaps: [[-DOOR / 2, DOOR / 2, 2.3]] });
  DB.box(W, 0.9, 0.05, 0, 0, -D + 0.17, SH('wood', 0.92)); DB.box(W, 0.06, 0.08, 0, 0.9, -D + 0.18, C.woodD);                       // ốp gỗ chân tường sau
  K.ceiling(x0, -D, x1, 0, H, C.wallL, 0);
  for (let z = -D + 1.6; z < -0.4; z += 1.6) CB.box(W, 0.2, 0.22, 0, H - 0.2, z, C.woodD);                                             // dầm gỗ trần
  for (const [x, z] of [[-3.6, -5.2], [3.6, -5.2], [-3.6, -2.2], [3.6, -2.2]]) { CB.cyl(0.015, 0.015, 0.7, x, H - 0.9, z, C.iron, 4); CB.cone(0.34, 0.26, x, H - 1.1, z, soft2, 8); GL.ball(0.11, x, H - 1.16, z, C.lamp); }   // đèn thả chao màu
  // cửa sổ: 2 bên cửa chính (mặt tiền) + 2 tường hồi + tường sau; rèm 2 bên
  const curtain = (x, z, a, w, h, y) => { for (const k of [-1, 1]) WB.group(x, y, z, a, () => { WB.box(0.34, h + 0.3, 0.06, k * (w / 2 + 0.2), -0.1, 0.12, soft); }); WB.group(x, y, z, a, () => WB.cyl(0.03, 0.03, w + 0.9, 0, h + 0.22, 0.14, C.brass, 6, 0, 0, Math.PI / 2)); };
  for (const x of [-3.9, 3.9]) { K.window(x, -0.16, Math.PI, 1.6, 1.5, 1.0, false); curtain(x, -0.16, Math.PI, 1.6, 1.5, 1.0); }
  for (const z of [-2.4, -5.8]) { K.window(x0 + 0.16, z, Math.PI / 2, 1.3, 1.5, 1.0, false); K.window(x1 - 0.16, z, -Math.PI / 2, 1.3, 1.5, 1.0, false); }
  K.window(X(4.4), -D + 0.16, 0, 1.3, 1.3, 1.25, false);
  A.add(256, 64, plate('🚪 Ra sân', C.teal), 1.1, 0, 2.72, -0.17, Math.PI);
  yield;

  // ---------- PHÒNG KHÁCH (nửa trái khi s = 1) ----------
  const fx = X(-3.3), fz = -D + 0.45;   // lò sưởi gạch ở tường sau
  DB.box(2.0, 1.5, 0.6, fx, 0, fz, C.roof); DB.box(2.3, 0.14, 0.75, fx, 1.5, fz, C.stoneL); DB.box(1.3, H - 1.64, 0.5, fx, 1.64, fz - 0.05, SH('roof', 0.9)); DB.box(1.1, 0.95, 0.1, fx, 0.05, fz + 0.27, C.ink);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) DB.box(0.44, 0.03, 0.02, fx - 0.75 + c * 0.5 + (r % 2) * 0.12, 0.3 * r + 0.28, fz + 0.31, C.stoneL);   // mạch vữa
  for (const [dx, hh] of [[-0.25, 0.42], [0, 0.6], [0.24, 0.36]]) GL.cone(0.16, hh, fx + dx, 0.12, fz + 0.3, dx ? PH('rubikO') : PH('rubikY'), 5);                // lửa
  DB.cyl(0.07, 0.07, 0.9, fx, 0.1, fz + 0.3, C.woodD, 5, 0, 0, Math.PI / 2); K.solid(fx, fz, 2.3, 0.8, H);
  for (const [dx, col] of [[-0.7, C.R], [-0.2, C.brass], [0.5, C.G]]) DB.box(0.16, 0.24, 0.12, fx + dx, 1.64, fz + 0.1, col);                                     // đồ trên bệ lò
  K.kit('furn_rug', X(-3.3), -4.4, 1.25);
  K.kit('furn_couch', X(-5.5), -4.4, 0.62, ry(Math.PI / 2)); K.solid(X(-5.5), -4.4, 1.0, 2.2, 0.8);
  K.kit('furn_table_low', X(-3.3), -4.4, 0.6); K.solid(X(-3.3), -4.4, 1.0, 0.7, 0.45);
  K.kit('furn_armchair', X(-1.7), -5.6, 0.55, ry(-0.6)); K.solid(X(-1.7), -5.6, 0.9, 0.9, 0.8);
  K.kit('furn_lamp', X(-5.9), -6.9, 0.7); K.kit('furn_cactus_pot', X(-5.9), -2.6, 0.6);
  K.bookcase(X(-6.5 + 0.45), -6.0, ry(Math.PI / 2), 1.6, 2.2, 0, i + 3); K.solid(X(-6.25), -6.0, 0.5, 1.7, 2.3);
  { const a = ART[i % ART.length]; A.add(256, 192, poster(a[0], a[1], a[2], a[3]), 1.3, X(-6.5 + 0.17), 2.1, -3.6, ry(Math.PI / 2)); DB.box(0.06, 1.1, 1.45, X(-6.5 + 0.16), 1.55, -3.6, C.woodD); }
  DB.push(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), C.wallL, X(-1.2), 2.5, -D + 0.18, 0, Math.PI / 2); DB.box(0.03, 0.2, 0.03, X(-1.2), 2.5, -D + 0.22, C.ink); DB.box(0.14, 0.03, 0.03, X(-1.13), 2.5, -D + 0.22, C.ink);   // đồng hồ tường
  if (NOEL.on) {   // cây thông Noel nhỏ + quà (mùa Giáng sinh)
    const tx = X(-5.6), tz = -1.9; DB.cyl(0.08, 0.1, 0.4, tx, 0, tz, C.woodD, 6);
    for (let k = 0; k < 4; k++) DB.cone(0.62 - k * 0.13, 0.62, tx, 0.3 + k * 0.38, tz, k % 2 ? C.leaf : C.leafD, 7);
    for (let k = 0; k < FIB[6]; k++) { const a = k * 2.4, t = k / FIB[6], r = 0.56 * (1 - t * 0.85); GL.ball(0.05, tx + Math.cos(a) * r, 0.5 + t * 1.5, tz + Math.sin(a) * r, [C.R, C.Y, C.B, C.G, C.O][k % 5]); }
    GL.ball(0.1, tx, 2.16, tz, C.Y); DB.box(0.34, 0.26, 0.3, tx + 0.7 * s, 0, tz + 0.1, C.R); DB.box(0.26, 0.2, 0.26, tx + 0.3 * s, 0, tz + 0.55, C.B); K.solid(tx, tz, 0.9, 0.9, 1.9);
  }
  yield;

  // ---------- BẾP + BÀN ĂN (nửa phải) ----------
  const kz = -D + 0.5;
  DB.box(4.4, 0.9, 0.7, X(3.9), 0, kz, SH('wood', 1.08)); DB.box(4.5, 0.06, 0.8, X(3.9), 0.9, kz, C.stoneL); K.solid(X(3.9), kz, 4.5, 0.8, 1.0);            // quầy bếp
  for (let k = 0; k < 4; k++) DB.box(0.04, 0.5, 0.02, X(2.2 + k * 1.1), 0.25, kz + 0.36, C.brass);                                                             // tay nắm tủ
  DB.box(0.9, 0.05, 0.6, X(2.6), 0.96, kz, C.ink); for (const dx of [-0.2, 0.2]) DB.cyl(0.12, 0.12, 0.02, X(2.6) + dx, 1.01, kz, C.ironL, 10);                // bếp 2 lò
  DB.cyl(0.17, 0.15, 0.2, X(2.4), 1.03, kz, C.R, 10); DB.box(0.3, 0.03, 0.04, X(2.4) + 0.3 * s, 1.14, kz, C.ink);                                              // nồi
  DB.box(0.7, 0.03, 0.5, X(4.4), 0.94, kz, C.ironL); DB.cyl(0.02, 0.02, 0.3, X(4.4), 0.96, kz - 0.2, C.ironL, 5);                                              // bồn rửa + vòi
  DB.box(0.9, 1.9, 0.8, X(5.95), 0, kz + 0.05, C.wallL); DB.box(0.04, 0.6, 0.04, X(5.95) - 0.36 * s, 1.0, kz + 0.47, C.ironL); K.solid(X(5.95), kz, 1.0, 0.9, 1.9);   // tủ lạnh
  DB.box(3.0, 0.7, 0.36, X(3.2), 1.9, kz - 0.12, SH('wood', 1.08)); for (let k = 0; k < 5; k++) DB.cyl(0.11, 0.09, 0.14, X(2.1 + k * 0.5), 1.72, kz - 0.1, [C.Wt, C.B, C.Y, C.Wt, C.G][k], 8);   // chạn + bát
  K.kit('furn_kitchen_table', X(3.6), -4.9, 0.72); K.solid(X(3.6), -4.9, 1.7, 1.1, 0.8);
  for (const [dx, dz, a] of [[-1.25, 0, Math.PI / 2], [1.25, 0, -Math.PI / 2], [0, -0.95, 0], [0, 0.95, Math.PI]]) K.kit('furn_chair_wood', X(3.6 + dx), -4.9 + dz, 0.6, ry(a));
  K.kit('food_cake', X(3.6), -4.9, 0.5, 0, 0.78); DB.cyl(0.1, 0.07, 0.22, X(3.2), 0.8, -4.7, C.B, 8); for (let k = 0; k < 3; k++) DB.ball(0.07, X(3.2) + (k - 1) * 0.07, 1.08, -4.7, [C.R, C.Y, PH('flowerPink')][k]);   // bánh + lọ hoa
  A.add(256, 256, chalk(['Sáng: phở · sữa', 'Trưa: cơm · canh · cá', 'Chiều: trái cây', 'Tối: cả nhà ăn cơm 🍚'], 'THỰC ĐƠN'), 1.2, X(6.5 - 0.17), 2.0, -4.2, ry(-Math.PI / 2));
  K.spot(X(3.9), kz + 1.3, 0, 1.5, '🍳 Phụ bếp: cân đo nguyên liệu (Toán)', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 2, title: 'Vào bếp · cân đo', ava: '🍳' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Phụ bếp'); ctx.toast && ctx.toast('🍳 Món ngon xong rồi! +1 ⭐', 2200); } }));
  yield;

  // ---------- GÓC HỌC TẬP (trước, bên phải cửa — cách cửa > 1,6 m) ----------
  const sj = SUBJ[i % SUBJ.length], dxk = X(5.3), dzk = -1.0;
  K.kit('furn_table_small', dxk, dzk, 0.75, ry(Math.PI)); K.solid(dxk, dzk, 1.3, 0.8, 0.8); K.kit('furn_chair', dxk, dzk - 0.9, 0.55);
  DB.cyl(0.02, 0.02, 0.4, dxk + 0.45 * s, 0.78, dzk + 0.15, C.ink, 5); DB.cone(0.14, 0.14, dxk + 0.45 * s, 1.16, dzk + 0.15, C.G, 8); GL.ball(0.05, dxk + 0.45 * s, 1.15, dzk + 0.15, C.lamp);   // đèn bàn
  DB.cyl(0.03, 0.06, 0.1, dxk - 0.4 * s, 0.78, dzk + 0.12, C.woodD, 6); DB.push(new THREE.SphereGeometry(0.15, 10, 8), C.B, dxk - 0.4 * s, 1.02, dzk + 0.12);                                    // địa cầu
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) DB.box(0.058, 0.058, 0.058, dxk - 0.06 + a * 0.062, 0.78 + b * 0.062, dzk - 0.1, [C.R, C.Y, C.B, C.G, C.O, C.Wt][(a + b * 2 + i) % 6]);   // khối Rubik
  DB.box(0.3, 0.02, 0.22, dxk + 0.05 * s, 0.79, dzk + 0.18, C.paper);
  K.bookcase(X(6.5 - 0.45), -2.9, ry(-Math.PI / 2), 1.4, 1.5, 0, i + 7); K.solid(X(6.25), -2.9, 0.5, 1.5, 1.6);
  A.add(256, 128, plate('Góc học tập · ' + sj[1], PH('rubikB')), 1.3, X(6.5 - 0.17), 2.35, -1.1, ry(-Math.PI / 2));
  K.spot(dxk, dzk - 0.9, 0, 1.4, `${sj[2]} Ngồi học bài (${sj[1]})`, () => ctx.learn && ctx.learn.askSet({ s: sj[0], n: 3, need: 2, title: 'Góc học tập · ' + sj[1], ava: sj[2] }).then(r => { if (r.ok) { ctx.reward && ctx.reward(2, 'Học bài ở nhà'); ctx.toast && ctx.toast('📚 Chăm học quá! +2 ⭐', 2400); } }));
  yield;

  // ---------- GÓC NGỦ (trước, bên trái cửa, sau vách lửng) ----------
  const bx = X(-4.9), bz = -1.25;
  K.wall(X(-2.6), -2.3, X(-2.6), -0.15, { h: 1.3, col: SH('wood', 1.05), t: 0.12, cornice: false });                                                           // vách lửng gỗ (cách mép cửa 1,8 m)
  DB.box(2.0, 0.34, 1.5, bx, 0, bz, C.woodD); DB.box(1.9, 0.2, 1.4, bx, 0.34, bz, C.paper); DB.box(1.25, 0.08, 1.44, bx + 0.33 * s, 0.52, bz, soft);          // giường + chăn
  DB.box(0.12, 0.9, 1.5, bx - 1.0 * s, 0, bz, C.woodD); DB.box(0.42, 0.12, 0.7, bx - 0.72 * s, 0.54, bz, C.wallL);                                             // đầu giường + gối
  K.solid(bx, bz, 2.1, 1.6, 0.6);
  DB.box(0.5, 0.5, 0.45, bx - 0.75 * s, 0, bz - 1.1, C.wood); DB.cyl(0.03, 0.05, 0.22, bx - 0.75 * s, 0.5, bz - 1.1, C.brass, 6); GL.ball(0.1, bx - 0.75 * s, 0.82, bz - 1.1, C.lamp);   // tủ đầu giường + đèn ngủ
  DB.push(new THREE.CylinderGeometry(0.75, 0.75, 0.02, 20), soft2, bx + 0.6 * s, 0.02, bz - 1.45);                                                              // thảm tròn
  for (let k = 0; k < 3; k++) DB.box(0.2, 0.22 + k * 0.03, 0.16, X(-6.2), 0, -2.6 - k * 0.26, [C.Y, C.R, C.B][k]);                                              // hộp đồ chơi
  K.spot(bx + 0.9 * s, bz - 1.2, 0, 1.2, '🛏 Nghỉ một chút', () => { ctx.toast && ctx.toast('😴 Ngủ đủ 9–11 tiếng mỗi đêm giúp học sinh tiểu học nhớ bài và cao lớn hơn.', 5000); });
  yield;
}

// đăng ký 13 nhà theo lô đất thật; gốc túi: biển bắc xa, cách nhau 55 m (Fibonacci)
export function createHomeInteriors(ctx) {
  const P = ctx.pockets || createPockets(ctx); let done = false;
  return { update() {
    if (done || !HOUSE_LOTS.some(L => L.house)) return; done = true;
    HOUSE_LOTS.forEach((L, i) => { if (!L.house) return;
      const [x, z] = lotToWorld(L, 0, HOUSE_V1 + 0.25), who = L.house.name || L.house.owner || ('số ' + (i + 1));
      P.add({ id: 'home-' + i, name: 'Nhà ' + who, icon: '🏠', hint: '🔥 lò sưởi · 🍳 bếp · 📚 góc học · 🛏 góc ngủ', door: { x, z, ry: L.ry }, origin: [-360 + i * 55, -900],
        spawn: [0, -KEEP, 0], exit: [0, 1.5, 0.9], wallCollide: false, void: [W + 34, 13, D + 34, 0, -D / 2], build: (K, c) => home(K, c, i) }); });
  } };
}
export const HOME = { W, D, H, DOOR, KEEP, PHI };
