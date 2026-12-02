// interiors/shops.js — NỘI THẤT 3 CỬA HÀNG Phố mua sắm (khối C): 📚 Hiệu sách "Sách & Bút", 🧁 Tiệm bánh "Bánh ngọt", 🛒 Siêu thị mini.
// Mỗi tiệm 1 phòng túi 13 × 8 m (13/8 ≈ φ), trần 4,2 m: mặt tiền kính + cửa (đứng ở bậc cửa là ra phố), sàn texture CC0,
// đèn trần, quầy thu ngân; đồ bày bằng model CC0 có sẵn (kit/*) qua instancing + khối gộp 1 draw call.
// Học trong lúc chơi (learn.js): tính tiền ở quầy (Toán), đọc thử sách (Tiếng Việt / Sử – Địa), phân loại thực phẩm (Khoa học).
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, poster } from './build.js';
import { createPockets } from './pockets.js';

const W = 13, D = 8, H = 4.2, DX = 3.6;   // phòng x −6,5 → 6,5; z −8 (tường sau) → 0 (mặt tiền); cửa ở x = DX
const shell = (K, floorTex, wallCol, title, acc) => {
  const { DB, GL, A } = K, x0 = -W / 2, x1 = W / 2;
  K.floor(x0, -D, x1, 0, 0, floorTex, 1.618); K.floor(DX - 1.1, 0, DX + 1.1, 2.4, 0, C.stone);   // bậc cửa ngoài
  K.wall(x0, -D, x1, -D, { h: H, col: wallCol }); K.wall(x0, -D, x0, 0, { h: H, col: wallCol }); K.wall(x1, -D, x1, 0, { h: H, col: wallCol });
  K.wall(x0, 0, x1, 0, { h: H, col: wallCol, gaps: [[DX - 0.8, DX + 0.8, 2.5]] });
  for (const [a, b] of [[x0 + 0.6, DX - 1.3], [DX + 1.3, x1 - 0.4]]) if (b - a > 0.6) {   // tủ kính mặt tiền
    GL.plane(b - a, 2.2, (a + b) / 2, 1.75, -0.17, C.sky, Math.PI); K.WB.box(b - a + 0.2, 0.12, 0.3, (a + b) / 2, 0.55, -0.2, C.woodD); K.WB.box(b - a + 0.2, 0.1, 0.2, (a + b) / 2, 2.85, -0.18, C.woodD);
    for (let x = a + 1.2; x < b - 0.3; x += 1.2) K.WB.box(0.06, 2.3, 0.08, x, 0.6, -0.18, C.woodD);
  }
  DB.box(W, 0.9, 0.05, 0, 0, -D + 0.17, SH('wood', 0.9)); DB.box(W, 0.06, 0.08, 0, 0.9, -D + 0.18, C.woodD);   // ốp chân tường gỗ
  K.ceiling(x0, -D, x1, 0, H, C.wallL, 0);
  for (const x of [-3.3, 0, 3.3]) for (const z of [-2.6, -5.6]) K.panel(x, H, z, 1.4, 0.4);
  A.add(512, 96, plate(title, acc, C.wallL, 'bold 46px Georgia, serif'), 4.2, -1.2, H - 0.75, -D + 0.18);
  A.add(256, 64, plate('🚪 Ra phố', C.teal), 1.2, DX, 2.95, -0.17, Math.PI);
};
// quầy thu ngân + máy tính tiền; spot tính tiền (Toán)
function till(K, ctx, x, z, ry, what) {
  const { DB, GL } = K;
  DB.group(x, 0, z, ry, () => { DB.box(2.4, 1.0, 0.8, 0, 0, 0, C.woodD); DB.box(2.5, 0.06, 0.9, 0, 1.0, 0, C.wallL); DB.box(0.5, 0.25, 0.4, -0.6, 1.06, 0, C.iron); DB.box(0.42, 0.04, 0.3, -0.6, 1.31, -0.02, C.ironL, 0, -0.5); });
  GL.group(x, 0, z, ry, () => GL.box(0.3, 0.14, 0.02, -0.6, 1.36, 0.2, PH('grass')));
  K.solid(x, z, ry ? 0.9 : 2.5, ry ? 2.5 : 0.9, 1.06);
  K.spot(x + Math.sin(ry) * 1.2, z + Math.cos(ry) * 1.2, 0, 1.8, '🪙 Tính tiền ở quầy (' + what + ')', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 2, title: 'Quầy thu ngân · ' + what, ava: '🪙' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Tính tiền đúng'); ctx.toast && ctx.toast('🪙 Thu ngân giỏi! +1 ⭐', 2200); } }));
}

// ---------------- 📚 HIỆU SÁCH ----------------
function* bookshop(K, ctx) {
  const { DB, A, GL } = K;
  shell(K, 'herringbone_parquet', SH('stoneCream', 1.05), 'SÁCH & BÚT', PH('rubikB')); yield;
  let seed = 11;
  for (let x = -5.4; x < 6; x += 2.1) K.bookcase(x, -D + 0.45, 0, 2, 3.3, 0, seed++);
  for (let z = -6.8; z < -1.6; z += 2.1) K.bookcase(-W / 2 + 0.45, z, Math.PI / 2, 2, 3.3, 0, seed++);
  K.box(-W / 2, -D, W / 2, -D + 0.9, 3.4); K.box(-W / 2, -D, -W / 2 + 0.9, 0, 3.4);
  // 2 bàn trưng bày sách mới (chồng sách màu) + kệ đứng giữa
  for (const [x, z] of [[-2.4, -3.2], [0.6, -3.2]]) { K.kit('furn_table', x, z, 0.8); K.solid(x, z, 1.6, 1.0, 0.8); for (let k = 0; k < 5; k++) DB.box(0.32, 0.06 + (k % 3) * 0.04, 0.24, x - 0.6 + k * 0.3, 0.8, z + ((k % 2) - 0.5) * 0.3, [C.R, C.B, C.G, C.Y, C.O][k]); K.kit('furn_book_set', x + 0.4, z - 0.2, 0.4, 0.5, 0.8); }
  K.bookcase(-1, -5.3, 0, 2.4, 1.6, 0, seed++); K.bookcase(-1, -5.8, Math.PI, 2.4, 1.6, 0, seed++); K.solid(-1, -5.55, 2.5, 1.0, 1.7);
  // góc đọc: thảm, 2 ghế bành, đèn đứng, quả địa cầu nhỏ
  K.kit('furn_rug', 4.6, -5.6, 1.0); K.kit('furn_armchair', 3.8, -6.6, 0.55, 0); K.kit('furn_armchair', 5.6, -6.6, 0.55, 0); K.kit('furn_lamp', 6.0, -7.3, 0.7);
  DB.cyl(0.12, 0.16, 0.7, 4.7, 0, -7.4, C.woodD, 6); DB.push(new THREE.SphereGeometry(0.28, 10, 8), C.B, 4.7, 0.98, -7.4); DB.push(new THREE.IcosahedronGeometry(0.14, 0), C.G, 4.85, 1.05, -7.32, 0, 0, 0, 1, 0.6, 1);
  // kệ bút màu, thước, vở (văn phòng phẩm)
  DB.box(1.6, 1.2, 0.5, 5.8, 0, -3.0, C.woodD); for (let k = 0; k < 12; k++) DB.cyl(0.025, 0.025, 0.3, 5.2 + (k % 6) * 0.22, 1.2, -3.1 + Math.floor(k / 6) * 0.2, [C.R, C.O, C.Y, C.G, C.B, PH('flowerPink')][k % 6], 5);
  for (let k = 0; k < 4; k++) DB.box(0.3, 0.02, 0.42, 5.3 + k * 0.32, 1.22 + k * 0.02, -2.75, [C.paper, C.Y, PH('glass'), PH('flowerPink')][k]); K.solid(5.8, -3.0, 1.6, 0.5, 1.2);
  till(K, ctx, 1.6, -1.2, 0, 'mua sách');
  A.add(512, 256, chalk(['Vở ô ly: 3 🪙 · Bút chì: 1 🪙', 'Truyện cổ tích: 8 🪙', 'Từ điển Anh – Việt: 13 🪙', 'Mua 2 vở tặng 1 thước!'], 'BẢNG GIÁ'), 2.6, -W / 2 + 0.17, 2.3, -1.0, Math.PI / 2);
  K.spot(-1, -4.6, 0, 1.6, '📖 Đọc thử sách mới', () => readTry(ctx));
  yield;
}
const TRIES = [
  ['Dế Mèn phiêu lưu ký (trích)', 'Tôi sống độc lập từ thuở bé. Cứ chập tối, tôi đứng trước cửa hang, vuốt râu và lấy làm hãnh diện lắm…', 'tv'],
  ['Thánh Gióng', 'Cậu bé làng Gióng lớn nhanh như thổi, cưỡi ngựa sắt nhổ tre đánh tan giặc Ân rồi bay về trời.', 'lsdl'],
  ['Vì sao có ngày và đêm?', 'Trái Đất hình cầu, tự quay quanh trục. Nửa hướng về Mặt Trời là ngày, nửa kia là đêm.', 'kh'],
];
let tryI = 0;
function readTry(ctx) {
  const [t, body, s] = TRIES[tryI++ % TRIES.length];
  ctx.toast && ctx.toast(`📖 <b>${t}</b><br><small>${body}</small>`, 8000);
  setTimeout(() => ctx.learn && ctx.learn.ask({ s, title: '📖 ' + t, ava: '📖' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Đọc thử sách')), 3800);
}

// ---------------- 🧁 TIỆM BÁNH ----------------
function* bakery(K, ctx) {
  const { DB, A, GL } = K;
  shell(K, 'interior_tiles', SH('flowerYellow', 1.382), 'BÁNH NGỌT', PH('rubikO')); yield;
  // tủ kính bày bánh dài (kính phát sáng nhẹ), 3 tầng khay bánh
  const cx = -1.4, cz = -3.6;
  DB.box(6.4, 0.9, 0.9, cx, 0, cz, C.woodD); DB.box(6.5, 0.05, 1.0, cx, 0.9, cz, C.wallL); GL.box(6.3, 0.6, 0.02, cx, 0.95, cz + 0.45, C.skyL); DB.box(6.4, 0.04, 0.9, cx, 1.55, cz, C.wallL); K.solid(cx, cz, 6.5, 1.0, 1.6);
  const cakes = ['food_cake', 'food_cupcake', 'food_donut', 'food_cookie'];
  for (let i = 0; i < 12; i++) K.kit(cakes[i % 4], cx - 2.8 + (i % 6) * 1.1, cz + (i < 6 ? 0.15 : -0.2), i % 4 === 0 ? 0.45 : 0.7, i * 0.7, i < 6 ? 0.92 : 1.18);
  // kệ bánh mì sau quầy (ổ bánh = khối tròn dẹt màu nướng)
  DB.box(5.2, 2.4, 0.5, cx, 0, -D + 0.4, C.woodD); for (let j = 0; j < 4; j++) { DB.box(5.2, 0.05, 0.55, cx, 0.4 + j * 0.55, -D + 0.45, C.wood); for (let k = 0; k < 9; k++) DB.ball(0.16, cx - 2.3 + k * 0.58, 0.52 + j * 0.55, -D + 0.5, [SH('wood', 1.382), SH('flowerYellow', 0.85), SH('wood', 1.236)][(k + j) % 3], 1.5, 0.6, 0.9); }
  K.box(-W / 2, -D, 2.0, -D + 0.75, 2.4);
  // lò nướng gạch có ô lửa phát sáng
  DB.box(2.2, 2.2, 1.4, 5.0, 0, -D + 0.8, SH('roof', 0.85)); DB.push(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 12, 1, false, 0, Math.PI), SH('roof', 0.85), 5.0, 2.2, -D + 0.8, 0, Math.PI / 2, Math.PI / 2);
  GL.push(new THREE.CircleGeometry(0.45, 10, 0, Math.PI), PH('rubikO'), 5.0, 0.9, -D + 1.52); DB.box(0.3, 1.6, 0.3, 5.6, 3.0, -D + 0.6, SH('roof', 0.7)); K.solid(5.0, -D + 0.8, 2.3, 1.5, 3);
  // 2 bàn café tròn + ghế
  for (const [x, z] of [[2.6, -2.0], [5.2, -3.2]]) { K.kit('furn_table_round', x, z, 0.5); K.solid(x, z, 1.0, 1.0, 0.75); for (let a = 0; a < 3; a++) K.kit('furn_chair_wood', x + Math.cos(a * 2.1) * 0.95, z + Math.sin(a * 2.1) * 0.95, 0.55, -a * 2.1 - Math.PI / 2); K.kit('food_cupcake', x, z, 0.6, 0, 0.75); }
  till(K, ctx, -5.2, -1.6, Math.PI / 2, 'bánh ngọt');
  A.add(512, 320, chalk(['🧁 Bánh nướng nhỏ: 2 🪙', '🍩 Bánh vòng: 3 🪙', '🎂 Bánh kem: 13 🪙', '🍪 5 bánh quy: 5 🪙', '1 ổ bánh mì: 2 🪙'], 'THỰC ĐƠN'), 2.4, -W / 2 + 0.17, 2.4, -4.4, Math.PI / 2);
  A.add(256, 192, poster(PH('flowerPink'), 'Rửa tay trước khi ăn', 'Ăn bánh vừa đủ, uống nhiều nước', '🧼'), 1.2, W / 2 - 0.17, 2.0, -1.6, -Math.PI / 2);
  K.spot(cx, cz + 1.3, 0, 1.8, '🍞 Học làm bánh: đong bột theo tỉ lệ', () => ctx.learn && ctx.learn.ask({ s: 'toan', title: 'Làm bánh · nhân, chia tỉ lệ', ava: '🧁' }).then(ok => { if (ok) { ctx.reward && ctx.reward(1, 'Làm bánh'); ctx.toast && ctx.toast('🧁 Mẻ bánh thơm phức! +1 ⭐', 2200); } }));
  yield;
}

// ---------------- 🛒 SIÊU THỊ MINI ----------------
function* market(K, ctx) {
  const { DB, A, GL } = K;
  shell(K, 'interior_tiles', SH('glass', 1.618), 'SIÊU THỊ MINI', PH('shutterD')); yield;
  // 3 dãy kệ 2 mặt × 4 tầng, hộp hàng nhiều màu (gộp 1 draw call); biển dãy treo trần
  const AISLE = [['🍚 Gạo · mì · bún', 'kh'], ['🥛 Sữa · nước', 'kh'], ['✏️ Đồ dùng học tập', 'toan']], PROD = [C.R, C.Y, C.B, C.G, C.O, C.Wt, PH('flowerPink'), PH('glass')];
  AISLE.forEach(([name], i) => {
    const x = -3.8 + i * 2.6, z = -4.4;
    DB.box(0.9, 1.9, 4.2, x, 0, z, C.ironL); for (let j = 0; j < 4; j++) DB.box(1.0, 0.04, 4.3, x, 0.25 + j * 0.45, z, C.wallL);
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let k = 0; k < 9; k++) { const c = PROD[(i * 3 + j * 2 + k + (s > 0 ? 1 : 4)) % PROD.length], hh = 0.18 + ((k + j) % 3) * 0.06; DB.box(0.22, hh, 0.32, x + s * 0.38, 0.29 + j * 0.45, z - 1.9 + k * 0.47, c); }
    K.solid(x, z, 1.0, 4.3, 1.9);
    DB.cyl(0.01, 0.01, 0.9, x, H - 0.9, z, C.iron, 4); A.add(256, 64, plate(name, PH('shutterD'), C.wallL, 'bold 26px system-ui'), 1.5, x, H - 1.1, z + 0.01);
    A.add(256, 64, plate(name, PH('shutterD'), C.wallL, 'bold 26px system-ui'), 1.5, x, H - 1.1, z - 0.01, Math.PI);
  });
  // tủ mát kính dọc tường sau (kính phát sáng xanh nhạt)
  for (let k = 0; k < 4; k++) { const x = -4.5 + k * 2.2; DB.box(2.0, 2.2, 0.8, x, 0, -D + 0.45, C.Wt); GL.box(1.8, 1.8, 0.02, x, 0.2, -D + 0.86, SH('glass', 1.618)); for (let j = 0; j < 3; j++) for (let m = 0; m < 6; m++) DB.cyl(0.07, 0.07, 0.3, x - 0.7 + m * 0.28, 0.25 + j * 0.6, -D + 0.6, [C.B, C.Wt, C.R, C.G][(k + m + j) % 4], 6); }
  K.box(-W / 2, -D, 4.0, -D + 0.9, 2.2);
  // quầy rau củ quả (thùng gỗ model CC0) + cân
  for (const [n, x, z] of [['prop_crate_tomatoes', 4.4, -5.0], ['prop_crate_carrots', 5.6, -5.0], ['prop_crate_bottles', 4.4, -6.2]]) K.kit(n, x, z, 0.42, 0);
  K.kit('apple', 5.6, -6.2, 1.2); K.kit('watermelon', 5.9, -6.4, 0.9, 0.5); K.kit('pumpkin', 5.3, -6.5, 0.8); K.solid(5.0, -5.6, 2.6, 2.2, 0.8);
  DB.box(0.5, 0.15, 0.4, 3.6, 0.9, -3.6, C.Wt); DB.box(0.4, 0.9, 0.3, 3.6, 0, -3.6, C.iron); K.solid(3.6, -3.6, 0.5, 0.4, 1);
  // quầy thanh toán có băng chuyền + giỏ hàng
  till(K, ctx, 2.6, -1.4, 0, 'đi chợ'); DB.box(1.4, 0.92, 0.6, 0.8, 0, -1.4, C.iron); DB.box(1.4, 0.02, 0.5, 0.8, 0.92, -1.4, C.ink);
  for (let k = 0; k < 3; k++) { DB.box(0.5, 0.3, 0.35, -5.6, k * 0.3, -1.0, C.R); DB.box(0.46, 0.02, 0.31, -5.6, k * 0.3 + 0.3, -1.0, SH('rubikR', 0.8)); } K.solid(-5.6, -1.0, 0.6, 0.45, 0.95);
  A.add(512, 256, chalk(['Sữa tươi: 3 🪙 · Táo: 1 🪙', 'Vở + bút: 4 🪙', 'Có 10 🪙, mua 2 sữa', 'còn lại bao nhiêu? → 4 🪙'], 'KHUYẾN MÃI HÔM NAY'), 2.6, W / 2 - 0.17, 2.3, -2.2, -Math.PI / 2);
  K.spot(5.0, -4.0, 0, 1.8, '🥕 Phân loại thực phẩm (Khoa học)', () => ctx.learn && ctx.learn.ask({ s: 'kh', title: 'Rau củ quả · Khoa học', ava: '🥕' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Phân loại thực phẩm')));
  yield;
}

// đăng ký 3 tiệm theo cửa thật ở Phố mua sắm (zone-east.js ghi ctx.townShopDoors); gốc túi: biển tây bắc xa, cách nhau 55 m
const KINDS = { book: { b: bookshop, name: 'Hiệu sách Sách & Bút', icon: '📚', hint: 'Đọc thử sách mới · tính tiền ở quầy' },
  bake: { b: bakery, name: 'Tiệm bánh ngọt', icon: '🧁', hint: 'Xem thực đơn · học làm bánh · tính tiền' },
  mart: { b: market, name: 'Siêu thị mini', icon: '🛒', hint: 'Đi chợ tính tiền · phân loại thực phẩm' } };
export function createShopInteriors(ctx) {
  const P = ctx.pockets || createPockets(ctx); let done = false;
  return { update() {
    if (done || !ctx.townShopDoors) return; done = true;
    ctx.townShopDoors.forEach((d, i) => { const k = KINDS[d.kind]; if (!k) return;
      P.add({ id: 'shop-' + d.kind, name: k.name, icon: k.icon, hint: k.hint, door: { x: d.x, z: d.z, ry: d.ry }, origin: [-760 - i * 55, 760], spawn: [DX, -1.6, 0], exit: [DX, 1.5, 0.9], wallCollide: false, void: [W + 34, 13, D + 34, 0, -D / 2], build: k.b }); });
  } };
}
