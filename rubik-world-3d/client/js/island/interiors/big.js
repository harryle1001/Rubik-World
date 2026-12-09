// interiors/big.js — NỘI THẤT 2 TOÀ LỚN Ở PHỐ (khối C/D, zone-east.js): 📚 Thư viện Tri Thức · 🤸 Nhà thi đấu thể dục dụng cụ.
// Cửa thật do zone-east.js ghi vào ctx.townBigDoors ({ kind, x, z, ry }); chưa có thì chưa đăng ký (không lỗi).
// Thư viện: sảnh 26 × 16 m (≈ φ), trần 6,8 m (2 tầng) có giếng trời tròn; kệ sách cao tới trần + thang trượt, bàn đọc dài đèn bàn xanh,
//   quầy thủ thư, quả địa cầu lớn, góc đọc thảm φ cho bé. Học: đọc hiểu (Tiếng Việt), tra bản đồ (Sử – Địa).
// Nhà thi đấu: 21 × 13 m, trần 5,5 m (3,4·φ) có giàn thép: sàn gỗ kẻ vạch, vòng treo, cầu thăng bằng, bục nhảy, thảm xanh, thang gióng,
//   bảng điểm, cờ đuôi nheo. Học: nhịp tim & vận động (Khoa học), cộng điểm thi (Toán).
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, poster, rugPhi } from './build.js';
import { createPockets } from './pockets.js';
import { findResortDoor, registerResortLobby } from './resort-lobby.js';
import { registerFloatHome } from './float-home.js';

// ---------------- 📚 THƯ VIỆN TRI THỨC ----------------
const LW = 26, LD = 16, LH = 6.8;
function* library(K, ctx) {
  const { DB, GL, A, CB, WB } = K, x0 = -LW / 2, x1 = LW / 2, wall = SH('stoneCream', 1.04);
  K.floor(x0, -LD, x1, 0, 0, 'herringbone_parquet', 1.618); K.floor(-1.1, 0, 1.1, 2.4, 0, C.stone);
  K.wall(x0, -LD, x1, -LD, { h: LH, col: wall }); K.wall(x0, -LD, x0, 0, { h: LH, col: wall }); K.wall(x1, -LD, x1, 0, { h: LH, col: wall });
  K.wall(x0, 0, x1, 0, { h: LH, col: wall, gaps: [[-0.8, 0.8, 2.6]], arch: true });
  K.ceiling(x0, -LD, x1, 0, LH, C.wallL, 0);
  GL.push(new THREE.CircleGeometry(2.6, 21), C.skyL, 0, LH - 0.32, -LD / 2, 0, Math.PI / 2); CB.push(new THREE.TorusGeometry(2.6, 0.14, 4, 21), C.brass, 0, LH - 0.32, -LD / 2, 0, Math.PI / 2);   // giếng trời
  for (const x of [-7.8, 7.8]) { K.window(x, -0.16, Math.PI, 1.6, 3.2, 1.2, true); K.sunWin(x, 1.2, -0.16, 0, -1, 1.6, 3.2); }
  yield;
  // kệ sách cao 5,5 m quanh 3 tường + thang trượt trên ray đồng
  let seed = 31;
  for (let x = x0 + 1.4; x < x1 - 1; x += 2.6) K.bookcase(x, -LD + 0.45, 0, 2.5, 5.5, 0, seed++);
  for (let z = -LD + 2.0; z < -2.6; z += 2.6) { K.bookcase(x0 + 0.45, z, Math.PI / 2, 2.5, 5.5, 0, seed++); K.bookcase(x1 - 0.45, z, -Math.PI / 2, 2.5, 5.5, 0, seed++); }
  K.box(x0, -LD, x1, -LD + 0.75, 5.6); K.box(x0, -LD, x0 + 0.75, -2.0, 5.6); K.box(x1 - 0.75, -LD, x1, -2.0, 5.6);
  DB.box(LW - 1, 0.06, 0.06, 0, 4.6, -LD + 0.82, C.brass);
  for (const x of [-6.5, 5.2]) { DB.group(x, 0, -LD + 1.3, 0, () => { for (const s of [-0.25, 0.25]) DB.box(0.07, 4.8, 0.07, s, 0, 0, C.woodD, 0, -0.1); for (let k = 0; k < 12; k++) DB.box(0.5, 0.04, 0.07, 0, 0.35 + k * 0.38, 0.03 - k * 0.038, C.wood); }); }
  // ban công gỗ dọc kệ tường sau ở cao 3,4 m (trang trí, có lan can)
  DB.box(LW - 1.2, 0.18, 0.9, 0, 3.22, -LD + 1.05, C.woodD); K.rail(x0 + 0.6, -LD + 1.5, x1 - 0.6, -LD + 1.5, 3.4, 3.4, C.woodD, 0.9);
  yield;
  // 2 bàn đọc dài, ghế, đèn bàn xanh (phát sáng + quầng)
  for (const z of [-6.4, -9.6]) {
    DB.box(8.0, 0.08, 1.3, 0, 0.78, z, C.wood); for (const x of [-3.6, 3.6]) DB.box(0.12, 0.78, 1.1, x, 0, z, C.woodD); K.solid(0, z, 8.0, 1.3, 0.85);
    for (let k = 0; k < 4; k++) { const x = -3 + k * 2; DB.cyl(0.02, 0.02, 0.38, x, 0.86, z, C.brass, 4); DB.box(0.42, 0.14, 0.18, x, 1.22, z, C.G); GL.box(0.36, 0.02, 0.14, x, 1.21, z, C.lamp); K.halo(x, 1.15, z, 0.45);
      for (const s of [-1, 1]) K.kit('furn_chair_wood', x, z + s * 0.95, 0.55, s > 0 ? Math.PI : 0); DB.box(0.3, 0.03, 0.22, x + 0.4, 0.86, z + 0.2, C.paper); }
  }
  // quầy thủ thư + chồng sách + chuông
  DB.box(4.4, 1.05, 1.0, 7.2, 0, -3.0, C.woodD); DB.box(4.6, 0.08, 1.2, 7.2, 1.05, -3.0, C.wallL); K.solid(7.2, -3.0, 4.6, 1.2, 1.1);
  for (let k = 0; k < 5; k++) DB.box(0.32, 0.06, 0.24, 6.0, 1.13 + k * 0.065, -3.0, [C.R, C.B, C.Y, C.G, C.O][k]); DB.ball(0.07, 8.6, 1.18, -2.8, C.brass);
  A.add(256, 64, plate('📖 THỦ THƯ · MƯỢN – TRẢ', C.teal), 2.2, 7.2, 2.2, -3.55, 0); DB.box(2.3, 0.6, 0.06, 7.2, 1.9, -3.6, C.woodD);
  // quả địa cầu lớn trên chân đồng
  DB.cyl(0.12, 0.3, 1.0, -8.4, 0, -4.2, C.woodD, 8); DB.push(new THREE.TorusGeometry(0.75, 0.04, 4, 20), C.brass, -8.4, 1.75, -4.2, 0.4, 0, 0.4); DB.push(new THREE.SphereGeometry(0.7, 16, 12), C.B, -8.4, 1.75, -4.2); for (const [a, b] of [[0.3, 0.2], [2.2, -0.3], [4.0, 0.4]]) DB.ball(0.28, -8.4 + Math.cos(a) * 0.55, 1.75 + b, -4.2 + Math.sin(a) * 0.55, C.G, 1.3, 0.7, 1); K.solid(-8.4, -4.2, 1.4, 1.4, 2.5);
  // góc đọc cho bé: thảm φ + gối + kệ thấp
  K.rug(-6.0, -12.6, 3.6, 3.6 / 1.618, rugPhi('#2c6455', '#f2c443', '#f7efdc'));
  for (const [x, z, c] of [[-7.2, -12.4, C.R], [-4.8, -12.8, C.Y], [-6.0, -11.6, C.B]]) { DB.ball(0.42, x, 0.25, z, c, 1.2, 0.55, 1.2); }
  K.plant(x0 + 1.2, -1.0, 1.4); K.plant(x1 - 1.2, -1.0, 1.4); K.plant(-2.6, -LD + 1.4, 1.1);
  A.add(1024, 96, plate('THƯ VIỆN TRI THỨC', C.R, C.wallL, 'bold 56px Georgia, serif'), 8.0, 0, 5.9, -LD + 0.85);
  A.add(256, 192, poster(PH('flowerYellow'), 'Mỗi ngày 1 trang sách', 'Đọc to · kể lại · hỏi vì sao', '📚'), 1.6, -3.4, 2.6, -0.18, Math.PI);
  K.light(0, LH - 1.0, -LD / 2, '#fff1d6', 1.2, 18); K.light(-6.0, 2.4, -12.6, '#ffd9a0', 0.8, 8);
  K.spot(0, -8.0, 0, 2.0, '📖 Đọc hiểu một trang sách (Tiếng Việt)', () => ctx.learn && ctx.learn.askSet({ s: 'tv', n: 3, need: 2, title: 'Thư viện · đọc hiểu', ava: '📖' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(2, 'Đọc hiểu'); ctx.toast && ctx.toast('📚 Mọt sách đáng yêu! +2 ⭐', 2200); } }));
  K.spot(-8.4, -2.6, 0, 1.8, '🌍 Tra quả địa cầu (Sử – Địa)', () => ctx.learn && ctx.learn.askSet({ s: 'lsdl', n: 2, need: 1, title: 'Thư viện · quả địa cầu', ava: '🌍' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Tra bản đồ'); ctx.toast && ctx.toast('🌍 Nhà địa lý nhí! +1 ⭐', 2200); } }));
  yield;
}

// ---------------- 🤸 NHÀ THI ĐẤU ----------------
const GW = 21, GD = 13, GH = 5.5;
function* gym(K, ctx) {
  const { DB, GL, A, CB, WB } = K, x0 = -GW / 2, x1 = GW / 2, wall = SH('stoneCream', 1.02);
  K.floor(x0, -GD, x1, 0, 0, 'wood_floor', 1.0); K.floor(-1.1, 0, 1.1, 2.4, 0, C.stone);
  K.wall(x0, -GD, x1, -GD, { h: GH, col: wall }); K.wall(x0, -GD, x0, 0, { h: GH, col: wall }); K.wall(x1, -GD, x1, 0, { h: GH, col: wall });
  K.wall(x0, 0, x1, 0, { h: GH, col: wall, gaps: [[-0.8, 0.8, 2.6]] });
  for (const z of [-GD + 0.17]) WB.box(GW - 0.3, 1.4, 0.04, 0, 0, z, SH('shutterD', 1.1));   // ốp chân tường xanh
  K.ceiling(x0, -GD, x1, 0, GH, C.wallL, 0); for (let x = x0 + 2.1; x < x1; x += 4.2) { WB.box(0.2, 0.3, GD, x, GH - 0.3, -GD / 2, C.iron); K.panel(x, GH - 0.3, -GD / 2, 2.0, 0.5); K.halo(x, GH - 0.6, -GD / 2, 0.9); }
  for (let x = x0 + 2.6; x < x1 - 1; x += 4.2) { K.window(x, -GD + 0.16, 0, 1.3, 2.1, 2.8, true); K.sunWin(x, 2.8, -GD + 0.16, 0, 1, 1.3, 2.1); }
  // vạch sân (decal ngang trên sàn): viền + vòng giữa
  { const lx = (GW - 2.2) / 2, lz = (GD - 2.6) / 2, cz = -GD / 2, L = SH('rubikR', 0.9), y = 0.03; for (const z of [cz - lz, cz + lz]) DB.box(2 * lx, 0.012, 0.07, 0, y, z, L); for (const x of [-lx, 0, lx]) DB.box(0.07, 0.012, 2 * lz, x, y, cz, L); DB.push(new THREE.TorusGeometry(1.6, 0.035, 3, 32), L, 0, y + 0.012, cz, 0, Math.PI / 2); }   // vạch sân (khối mỏng cao 3,4 cm trên sàn)
  yield;
  // thảm xanh + cầu thăng bằng + bục nhảy + vòng treo + thang gióng
  for (const [x, z, w, d] of [[-5.6, -7.0, 4.2, 2.6], [5.0, -9.0, 3.4, 2.1]]) { DB.box(w, 0.12, d, x, 0, z, PH('rubikB')); DB.box(w - 0.1, 0.01, 0.05, x, 0.12, z, SH('rubikB', 1.3)); }
  { const bx = -5.6, bz = -7.0; DB.box(4.0, 0.12, 0.12, bx, 1.0, bz, C.wood); for (const s of [-1.6, 1.6]) { DB.box(0.12, 1.0, 0.12, bx + s, 0, bz, C.iron); DB.box(0.6, 0.06, 0.4, bx + s, 0, bz, C.iron); } K.solid(bx, bz, 4.0, 0.3, 1.1); }
  { const vx = 5.0, vz = -9.0; DB.box(1.4, 1.1, 0.6, vx, 0, vz, C.R); DB.box(1.4, 0.12, 0.6, vx, 1.1, vz, C.wallL); for (let k = 1; k < 4; k++) DB.box(1.42, 0.02, 0.62, vx, k * 0.27, vz, SH('rubikR', 0.8)); DB.box(1.2, 0.2, 0.8, vx - 1.6, 0, vz, C.woodD, 0, 0, 0.15); K.solid(vx, vz, 1.4, 0.6, 1.2); }
  for (const s of [-0.4, 0.4]) { CB.cyl(0.015, 0.015, 3.0, 0.6 + s, GH - 3.0, -4.0, C.ink, 3); DB.push(new THREE.TorusGeometry(0.16, 0.03, 6, 14), C.brass, 0.6 + s, GH - 3.15, -4.0); }
  for (let k = 0; k < 4; k++) { const x = x0 + 0.3, z = -10.4 + k * 1.1; DB.box(0.08, 3.0, 0.08, x, 0, z - 0.5, C.woodD); for (let j = 0; j < 10; j++) DB.cyl(0.025, 0.025, 1.0, x, 0.3 + j * 0.28, z, C.wood, 5, 0, Math.PI / 2); }
  K.box(x0, -11.0, x0 + 0.45, -6.0, 3.0);
  // rổ bóng rổ tường đông + bóng + giá bóng
  DB.box(0.1, 1.1, 1.8, x1 - 0.2, 2.9, -6.5, C.wallL); DB.box(0.04, 0.5, 0.6, x1 - 0.25, 3.1, -6.5, C.R); DB.push(new THREE.TorusGeometry(0.23, 0.02, 4, 14), C.O, x1 - 0.55, 3.05, -6.5, 0, Math.PI / 2);
  DB.box(1.2, 0.8, 0.5, x1 - 1.2, 0, -2.4, C.iron); for (let k = 0; k < 4; k++) DB.ball(0.12, x1 - 1.6 + k * 0.26, 0.92, -2.4, [C.O, C.Wt, C.R, C.B][k]); K.solid(x1 - 1.2, -2.4, 1.2, 0.5, 1.0);
  // bảng điểm + cờ đuôi nheo + băng rôn
  DB.box(3.4, 1.4, 0.12, 0, 3.6, -GD + 0.25, C.ink); GL.plane(1.2, 0.8, -0.8, 4.3, -GD + 0.32, PH('rubikO')); GL.plane(1.2, 0.8, 0.8, 4.3, -GD + 0.32, PH('grass'));
  A.add(256, 64, plate('ĐỘI ĐỎ  13 : 8  ĐỘI XANH', C.ink, '#f2c443', 'bold 30px system-ui'), 3.0, 0, 3.3, -GD + 0.33);
  for (let k = 0; k < 21; k++) { const x = x0 + 0.5 + k * (GW - 1) / 20; DB.push(new THREE.ConeGeometry(0.16, 0.34, 3), [C.R, C.Y, C.B, C.G][k % 4], x, GH - 1.1 - Math.sin(k / 20 * Math.PI) * 0.5, -0.4, 0, Math.PI); }
  A.add(256, 192, poster(PH('grass'), 'Vận động 60 phút mỗi ngày', 'Tim khoẻ · xương chắc · ngủ ngon', '💪'), 1.6, x1 - 0.18, 2.2, -10.4, -Math.PI / 2);
  K.light(0, GH - 1.0, -6.5, '#fff6e0', 1.2, 18);
  K.spot(-5.6, -5.4, 0, 1.8, '💓 Vận động & nhịp tim (Khoa học)', () => ctx.learn && ctx.learn.askSet({ s: 'kh', n: 2, need: 1, title: 'Nhà thi đấu · cơ thể khoẻ', ava: '🤸' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Vận động khoẻ'); ctx.toast && ctx.toast('🤸 Dẻo dai quá! +1 ⭐', 2200); } }));
  K.spot(0, -GD + 1.8, 0, 1.8, '🔢 Cộng điểm thi đấu (Toán)', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 1, title: 'Nhà thi đấu · bảng điểm', ava: '🔢' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Trọng tài giỏi'); ctx.toast && ctx.toast('🏅 Trọng tài nhí! +1 ⭐', 2200); } }));
  yield;
}

const BIG = { library: { b: library, name: 'Thư viện Tri Thức', icon: '📚', hint: '📖 Kệ sách cao tới trần · 🌍 địa cầu · góc đọc cho bé', W: LW, D: LD, o: [-1100, 760] },
  gym: { b: gym, name: 'Nhà thi đấu', icon: '🤸', hint: '🤸 Cầu thăng bằng · vòng treo · bóng rổ · bảng điểm', W: GW, D: GD, o: [-1100, 900] } };
export function createBigInteriors(ctx) {
  const P = ctx.pockets || createPockets(ctx), done = new Set(); let poll = 0;
  registerFloatHome(ctx, P);   // nhà sàn Làng nổi (interiors/float-home.js)
  return { update() {
    if (!done.has('resort') && --poll <= 0) { poll = 120; const d = findResortDoor(ctx); if (d) { done.add('resort'); registerResortLobby(ctx, P, d); } }   // sảnh resort (interiors/resort-lobby.js)
    if (!ctx.townBigDoors) return;
    for (const d of ctx.townBigDoors) { const k = BIG[d.kind]; if (!k || done.has(d.kind)) continue; done.add(d.kind);
      P.add({ id: 'big-' + d.kind, name: k.name, icon: k.icon, hint: k.hint, door: { x: d.x, z: d.z, ry: d.ry, y: d.y }, origin: k.o, spawn: [0, -1.6, 0], exit: [0, 1.5, 0.9],
        wallCollide: false, rotSun: -d.ry, void: [k.W + 34, 21, k.D + 34, 0, -k.D / 2], build: k.b }); }
  } };
}
