// interiors/school-hall.js — SẢNH LỚN + THƯ VIỆN 2 TẦNG + NHÀ THI ĐẤU của Toà học tập (gắn vào tầng 1 của school-interior.js).
// Toạ độ cục bộ tầng 1 (x dọc hành lang, toà cũ ở x 0 → 52, z 0 → 21). Cánh mới ở phía tây (x −21 → 0):
//   • SẢNH LỚN  21 × 34 m (34/21 ≈ φ), trần 13 m (Fibonacci) ô kiểu; cửa chính tây; vòm sang hành lang lớp học (đông);
//     2 cầu thang đá đối xứng (32 bậc 0,172 × 0,28 m) lên TẦNG LỬNG chữ U cao 5,5 m; hàng cột khổng lồ đỡ tầng lửng;
//     3 đèn chùm, sàn đá cẩm thạch + mặt khảm xoắn ốc vàng, tượng Rubik pha lê, quầy lễ tân, bảng đố vui (learn.js).
//   • THƯ VIỆN  21 × 21 m trần 13 m: tầng trệt + vòng tầng lửng 5,5 m (sâu 3 m) — kệ sách cao kín tường 3 lớp tới 12,4 m,
//     thang trượt, giếng trời, bàn đọc đèn xanh, quả địa cầu lớn; chỗ đọc sách + câu hỏi (learn.js).
//   • NHÀ THI ĐẤU 21 × 21 m trần 8,5 m: sân gỗ kẻ vạch, 2 rổ, khán đài 4 bậc, tường leo núi, bảng điểm; ném rổ tính nhẩm.
import * as THREE from 'three';
import { C, SH, plate, chalk, poster } from './build.js';
import { PHI } from '../layout.js';

export const HALL = { x0: -21, x1: 0, z0: -6.5, z1: 27.5, H: 13, GY: 5.5 };   // sảnh + độ cao tầng lửng
const LIB = { z0: -27.5, z1: -6.5 }, GYM = { z0: 27.5, z1: 48.5, H: 8.5 };
const RISE = 5.5 / 32, RUN = 0.28, SW = 2.6;                               // cầu thang: 32 bậc
const ink = '#3d2b3f', teal = '#2c6455';

export function* buildSchoolHall(K, ctx, opt = {}) {   // generator: yield giữa các phần → dựng dần qua nhiều khung (ctx.slice)
  const { DB, GL, CB, A } = K, { x0, x1, z0, z1, H, GY } = HALL, mz = (z0 + z1) / 2;
  const reward = (n, why) => ctx.reward && ctx.reward(n, why);
  // ===================== SẢNH LỚN =====================
  K.floor(x0, z0, x1, z1, 0, 'marble_tiles', 2.618);
  K.floor(x0 - 3.4, 8.6, x0, 12.4, 0, C.stone);                                    // bậc thềm ngoài cửa chính (bước ra là về sân trường)
  K.wall(x0, z0, x0, z1, { h: H, gaps: [[8.9, 12.1, 5.0]], arch: true });           // tường tây + cửa chính vòm
  K.wall(x1, z0, x1, z1, { h: H, gaps: [[8.4, 12.6, 3.4]], arch: true });           // tường đông + vòm sang hành lang
  K.wall(x0, z0, x1, z0, { h: GY, gaps: [[-20, -16.5, 3.4]], arch: true }); K.wall(x0, z0, x1, z0, { y: GY, h: H - GY, gaps: [[-4, -1, 2.6]], base: false });   // bắc: thư viện trệt / lửng
  K.wall(x0, z1, x1, z1, { h: GY, gaps: [[-20, -16.5, 3.4]], arch: true }); K.wall(x0, z1, x1, z1, { y: GY, h: H - GY, base: false });                        // nam: nhà thi đấu
  // cửa sổ vòm lớn 2 tầng ở tường tây (đón nắng chiều), ô tròn trên cửa chính
  for (const z of [-2.2, 3.5, 17.5, 23.2]) { K.window(x0 + 0.16, z, Math.PI / 2, 2.2, 4.4, 1.1); K.window(x0 + 0.16, z, Math.PI / 2, 2.2, 2.6, 7.6); }
  GL.push(new THREE.CircleGeometry(1.4, 16), C.skyL, x0 + 0.17, 7.6, mz, Math.PI / 2); DB.push(new THREE.TorusGeometry(1.45, 0.12, 4, 20), C.woodD, x0 + 0.18, 7.6, mz, Math.PI / 2);
  for (let k = 0; k < 4; k++) DB.box(0.05, 0.05, 2.8, x0 + 0.2, 7.6, mz, C.woodD, 0, k * Math.PI / 4);
  yield;
  // trần ô kiểu + phào; 3 đèn chùm theo trục giữa
  K.ceiling(x0, z0, x1, z1, H, C.wallL, 3.4);
  for (const z of [1.5, mz, 19.5]) K.chandelier(-11, H - 2.8, z, 1.6, 10);
  // tầng lửng chữ U (đông + 2 đầu cầu thang): sàn 0,35 m, mặt dưới sơn, gờ đá
  const slab = (ax, az, bx, bz) => { DB.box(bx - ax, 0.35, bz - az, (ax + bx) / 2, GY - 0.35, (az + bz) / 2, C.wallL); DB.box(bx - ax, 0.02, bz - az, (ax + bx) / 2, GY, (az + bz) / 2, SH('wood', 1.236)); K.deck(ax, az, bx, bz, GY); };
  slab(-5, z0, x1, z1);
  // 2 cầu thang đá đối xứng: chân ở x −14, lên về phía đông tới tầng lửng
  for (const [zs, zr] of [[z0 + 0.2 + SW / 2, z0 + 0.2 + SW], [z1 - 0.2 - SW / 2, z1 - 0.2 - SW]]) {
    K.stairs(-5 - 32 * RUN, zs, 1, 0, 32, RISE, RUN, SW, 0, C.stoneL, C.brass);
    K.rail(-5 - 32 * RUN, zr, -5, zr, 0, GY, C.woodD);
    DB.box(0.5, 1.1, 0.5, -5 - 32 * RUN - 0.25, 0, zr, C.wallL); DB.ball(0.24, -5 - 32 * RUN - 0.25, 1.35, zr, C.brass);   // trụ đầu thang + quả cầu đồng
    // thảm đỏ chạy dọc thang
    for (let i = 0; i < 32; i++) DB.box(RUN, 0.012, SW * 0.618, -5 - 32 * RUN + (i + 0.5) * RUN, (i + 1) * RISE, zs, SH('rubikR', 0.8));
  }
  yield;
  // lan can mép tầng lửng + hàng cột khổng lồ (đỡ tầng lửng, vươn lên trần)
  const zr0 = z0 + 0.2 + SW, zr1 = z1 - 0.2 - SW;
  K.rail(-5, zr0, -5, 8.2, GY, GY, C.woodD); K.rail(-5, 12.8, -5, zr1, GY, GY, C.woodD); K.rail(-5, 8.2, -5, 12.8, GY, GY, C.brass);
  for (const z of [zr0 + 0.3, 3.2, 7.6, 13.4, 17.8, zr1 - 0.3]) { K.column(-5.35, z, GY - 0.35, 0.34); K.column(-5.35, z, H - GY - 0.3, 0.3, GY, C.wallL, false); }
  DB.box(0.5, 0.6, z1 - z0, -5.35, H - 0.9, mz, C.wallL);   // dầm đỡ trần trên hàng cột
  // mặt khảm sàn: vòng đồng + sao 8 cánh + ô Fibonacci (1,1,2,3,5,8 → xoắn ốc vàng)
  const mx = -12; for (const [r0, r1, c] of [[3.9, 4.1, C.brass], [3.3, 3.9, SH('stoneWarmL', 0.9)], [2.4, 2.55, C.brass]]) DB.push(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), c, mx, 0.02, mz);
  for (let i = 0; i < 8; i++) DB.push(new THREE.PlaneGeometry(0.5, 2.3).rotateX(-Math.PI / 2).translate(0, 0, 1.15), i % 2 ? C.B : C.R, mx, 0.022, mz, i * Math.PI / 4);
  { const fib = [1, 1, 2, 3, 5, 8], s = 0.22; let x = 0, z = 0; const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // ô vuông Fibonacci quanh tâm
    fib.forEach((f, i) => { const L = f * s; DB.box(L, 0.012, 0.04, mx + x, 0.024, mz + z - L / 2, C.brass); DB.box(L, 0.012, 0.04, mx + x, 0.024, mz + z + L / 2, C.brass); DB.box(0.04, 0.012, L, mx + x - L / 2, 0.024, mz + z, C.brass); DB.box(0.04, 0.012, L, mx + x + L / 2, 0.024, mz + z, C.brass);
      const d = dirs[i % 4], n = fib[i + 1] || 13; x += d[0] * (L / 2 + n * s / 2); z += d[1] * (L / 2 + n * s / 2); }); }
  // tượng Rubik pha lê trên bệ tròn 3 cấp (tâm mặt khảm)
  DB.cyl(1.3, 1.4, 0.3, mx, 0, mz, C.stone, 16); DB.cyl(1.0, 1.1, 0.3, mx, 0.3, mz, C.wallL, 16); DB.cyl(0.75, 0.8, 0.6, mx, 0.6, mz, C.brass, 16); K.solid(mx, mz, 2.4, 2.4, 1.2);
  { const cs = [C.R, C.G, C.B, C.Y, C.O, C.Wt], q = 0.36; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) GL.box(q * 0.94, q * 0.94, q * 0.94, mx + i * q, 1.9 + j * q, mz + k * q, cs[(i + j * 2 + k * 3 + 9) % 6], 0.6, 0, 0); }
  A.add(512, 64, plate('KHỐI RUBIK PHA LÊ · biểu tượng của trường', ink, '#f7efdc', 'bold 28px system-ui'), 2.2, mx - 1.42, 0.45, mz, -Math.PI / 2);
  yield;
  // quầy lễ tân (gỗ + mặt đá) và ghế; biển tên toà trên vòm đông; đồng hồ trên cửa chính
  DB.box(4.2, 1.05, 0.9, -9, 0, 18.6, C.woodD); DB.box(4.4, 0.08, 1.1, -9, 1.05, 18.6, C.wallL); for (let i = 0; i < 4; i++) DB.box(0.9, 0.7, 0.04, -10.5 + i, 0.2, 18.13, C.wood); K.solid(-9, 18.6, 4.4, 1.1, 1.1);
  K.kit('furn_chair', -9, 19.6, 0.7, Math.PI); K.kit('furn_lamp', -10.6, 18.6, 0.5, 0, 1.1); K.kit('furn_book_set', -8, 18.6, 0.45, 0.4, 1.12);
  A.add(256, 64, plate('LỄ TÂN · HỎI ĐƯỜNG', teal), 1.6, -9, 1.6, 18.13, Math.PI);
  A.add(1024, 96, plate('TOÀ HỌC TẬP TRƯỜNG RUBIK', C.R, '#f7efdc', 'bold 56px Georgia, serif'), 7.0, x1 - 0.17, 4.2, mz, -Math.PI / 2);
  A.add(512, 64, plate('➡ Hành lang lớp học · căng tin · cầu thang lên tầng 2, 3', teal, '#f7efdc', 'bold 26px system-ui'), 4.2, x1 - 0.17, 3.7 - 0.6 + 0.2, mz, -Math.PI / 2);
  A.add(256, 256, (g, w, h) => { g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = C.brass; g.stroke(); g.fillStyle = ink; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 6 * Math.PI - Math.PI / 2; g.fillText(i, w / 2 + Math.cos(a) * 96, h / 2 + Math.sin(a) * 96); } g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, 52); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 58, h / 2); g.stroke(); }, 1.6, x0 + 0.17, 6.0 - 0.6, mz, Math.PI / 2);
  // biển chỉ lối trên các cửa
  A.add(256, 64, plate('📚 THƯ VIỆN', teal), 2.2, -18.25, 3.95, z0 + 0.17); A.add(256, 64, plate('🏀 NHÀ THI ĐẤU', C.B), 2.2, -18.25, 3.95, z1 - 0.17, Math.PI);
  A.add(256, 64, plate('📚 Tầng lửng thư viện', teal), 1.8, -2.5, GY + 2.95, z0 + 0.17);
  // dải cờ 4 nhà màu Rubik treo dưới lan can tầng lửng
  [C.R, C.B, C.G, C.Y].forEach((c, i) => { const z = [-1, 1.2, 15.8, 18][i]; DB.box(0.04, 2.2, 1.2, -5.08, GY - 2.6, z, c); DB.push(new THREE.ConeGeometry(0.6, 0.5, 3).rotateX(Math.PI).rotateY(Math.PI / 2), c, -5.08, GY - 2.85, z, 0, 0, 0, 0.07, 1, 1); });
  // ghế băng gỗ dọc tường tây, chậu cây lớn hai bên cửa
  for (const z of [-0.8, 5.0, 16.0, 21.6]) { K.kit('prop_bench', x0 + 0.9, z + 0.3, 1.2, Math.PI / 2); }
  for (const z of [7.6, 13.4]) { DB.cyl(0.55, 0.42, 0.9, x0 + 1.0, 0, z, SH('roof', 1.146), 10); DB.ball(0.9, x0 + 1.0, 1.6, z, C.leaf, 1, 1.25, 1); DB.ball(0.6, x0 + 1.1, 2.4, z + 0.2, C.leafD); K.solid(x0 + 1.0, z, 1.1, 1.1, 1.5); }
  // tủ cúp + bảng vàng thành tích dọc tường đông (dưới tầng lửng)
  for (const z of [-3, 1.5, 19.5, 24]) { DB.box(0.6, 2.2, 2.4, x1 - 0.5, 0, z, C.woodD); GL.box(0.02, 1.7, 2.1, x1 - 0.8, 0.35, z, SH('glass', 1.25)); K.solid(x1 - 0.5, z, 0.7, 2.4, 2.2); for (let k = 0; k < 3; k++) K.kit('prop_trophy', x1 - 0.5, z - 0.7 + k * 0.7, 0.5, -Math.PI / 2, 1.1); }
  A.add(512, 256, chalk(['Hội thi Rubik toàn đảo: Giải Nhất', 'Olympic Toán tuổi thơ: 3 HCV', 'Vở sạch chữ đẹp: 12 em', 'Bơi lội hè: 21 em biết bơi'], '🏆 BẢNG VÀNG THÀNH TÍCH'), 3.4, x1 - 0.17, 2.0, 5.2, -Math.PI / 2);
  // BẢNG ĐỐ VUI (học Toán): giá bảng + đứng gần bấm nút
  DB.group(-16, 0, 21.5, Math.PI * 0.15, () => { for (const s of [-1, 1]) DB.box(0.08, 2.4, 0.08, s * 1.1, 0, -0.3, C.wood, 0, -0.12); DB.box(2.4, 1.5, 0.08, 0, 0.9, 0, C.woodD); DB.box(2.5, 0.06, 0.2, 0, 0.88, 0.1, C.wood); });
  { const a = Math.PI * 0.15; A.add(512, 320, chalk(['Hôm nay em giải mấy câu?', 'Đứng gần bảng, bấm', '"📝 Giải đố" để nhận 🪙', '1, 1, 2, 3, 5, 8, … ?'], '📝 BẢNG ĐỐ VUI'), 2.3, -16 + Math.sin(a) * 0.05, 1.65, 21.5 + Math.cos(a) * 0.05, a); K.solid(-16, 21.5, 2.4, 0.6, 2.4); }
  K.spot(-16, 22.3, 0, 2.4, '📝 Giải đố ở Bảng đố vui', () => ctx.learn && ctx.learn.askSet({ s: ['toan', 'toan', 'tv'], n: 3, title: 'Bảng đố vui · Sảnh lớn', ava: '📝' }).then(r => { if (r.ok) { reward(2, 'Bảng đố vui'); ctx.toast && ctx.toast('📝 Giỏi lắm! Đúng ' + r.n + '/3 câu · +2 ⭐', 2600); } }));
  // TẦNG LỬNG: ghế ngồi nhìn xuống sảnh, chậu cây, tranh học sinh
  for (const z of [0.5, 20.5]) { K.kit('furn_couch', -1.2, z, 0.6, -Math.PI / 2, GY); K.kit('furn_table_low', -2.6, z, 0.55, 0, GY); }
  for (const z of [5, 16]) K.kit('furn_cactus_pot', -0.6, z, 0.7, 0, GY);
  for (let i = 0; i < 6; i++) A.add(256, 192, poster(['#f7d38a', '#c9e7b9', '#9fd0e8', '#f2b6c6', '#fff3c4', '#d8f0c8'][i], ['Ngôi trường của em', 'Biển quê hương', 'Khối Rubik', 'Cây phượng', 'Bạn thân', 'Ước mơ'][i], 'Tranh học sinh lớp ' + (i + 1), ['🏫', '🌊', '🧊', '🌳', '🤝', '🚀'][i]), 1.3, x1 - 0.17, GY + 1.9, [-3, -0.5, 2, 12.5, 15, 17.5][i], -Math.PI / 2);

  yield;
  // ===================== THƯ VIỆN 2 TẦNG =====================
  const L0 = LIB.z0, L1 = LIB.z1, lmx = (x0 + x1) / 2, lmz = (L0 + L1) / 2, RD = 3;   // RD: độ sâu vòng tầng lửng
  K.floor(x0, L0, x1, L1, 0, 'herringbone_parquet', 1.618);
  K.wall(x0, L0, x0, L1, { h: H }); K.wall(x1, L0, x1, L1, { h: H }); K.wall(x0, L0, x1, L0, { h: H });
  K.ceiling(x0, L0, x1, L1, H, C.wallL, 0);
  for (let x = x0 + 3; x < x1 - 1; x += 3) CB.box(0.3, 0.5, L1 - L0, x, H - 0.5, lmz, C.woodD);   // xà gỗ trần
  GL.plane(8, 8, lmx, H - 0.02, lmz, C.skyL, 0, Math.PI / 2); DB.box(8.6, 0.3, 0.3, lmx, H - 0.3, lmz - 4.15, C.woodD); DB.box(8.6, 0.3, 0.3, lmx, H - 0.3, lmz + 4.15, C.woodD);   // giếng trời
  K.chandelier(lmx, H - 3.4, lmz, 2.2, 13);
  // vòng tầng lửng (sâu 3 m) + lan can mép trong + cột đỡ
  const ix0 = x0 + RD, ix1 = x1 - RD, iz0 = L0 + RD, iz1 = L1 - RD;
  for (const [ax, az, bx, bz] of [[x0, L0, x1, iz0], [x0, iz1, x1, L1], [x0, iz0, ix0, iz1], [ix1, iz0, x1, iz1]]) { DB.box(bx - ax, 0.35, bz - az, (ax + bx) / 2, GY - 0.35, (az + bz) / 2, SH('wood', 0.9)); DB.box(bx - ax, 0.02, bz - az, (ax + bx) / 2, GY, (az + bz) / 2, SH('wood', 1.236)); K.deck(ax, az, bx, bz, GY); }
  K.rail(ix0, iz0, ix1, iz0, GY, GY, C.woodD); K.rail(ix0, iz1, ix1 - 0.01, iz1, GY, GY, C.woodD); K.rail(ix0, iz0, ix0, iz1, GY, GY, C.woodD); K.rail(ix1, iz0, ix1, iz1, GY, GY, C.woodD);
  for (const [x, z] of [[ix0, iz0], [ix1, iz0], [ix0, iz1], [ix1, iz1], [lmx, iz0], [lmx, iz1], [ix0, lmz], [ix1, lmz]]) K.column(x, z, GY - 0.35, 0.22, 0, C.woodD);
  // kệ sách kín tường: tầng trệt (cao 4,2 m, dưới sàn lửng), tầng lửng 2 lớp (5,5 → 8,9 → 12,3 m)
  let seed = 3;
  const wallShelves = (y, h) => {
    for (let x = x0 + 1.5; x < x1 - 1.2; x += 2.1) K.bookcase(x, L0 + 0.4, 0, 2, h, y, seed++);                                   // tường bắc
    for (let z = L0 + 1.6; z < L1 - 1.3; z += 2.1) { if (!(y === 0 && z > L1 - 4)) K.bookcase(x0 + 0.4, z, Math.PI / 2, 2, h, y, seed++); K.bookcase(x1 - 0.4, z, -Math.PI / 2, 2, h, y, seed++); }   // tây, đông
  };
  wallShelves(0, 4.2); wallShelves(GY, 3.3); wallShelves(GY + 3.4, 3.0);
  for (let x = x0 + 1.5; x < x1 - 1.2; x += 2.1) if (x < -20 + 0.5 || x > -16.5 + 1.6) K.bookcase(x, L1 - 0.4, Math.PI, 2, x > -5 ? 4.2 : 4.2, 0, seed++);   // tường nam (trừ lối vào)
  K.box(x0, L0, x1, L0 + 0.8, 4.2); K.box(x0, L0, x0 + 0.8, L1, 4.2); K.box(x1 - 0.8, L0, x1, L1, 4.2);
  // thang trượt gỗ dựa kệ (trang trí)
  for (const [x, z, ry] of [[x0 + 0.9, lmz, Math.PI / 2], [x1 - 0.9, lmz - 4, -Math.PI / 2]]) DB.group(x, GY, z, ry, () => { for (const s of [-1, 1]) DB.box(0.07, 3.6, 0.07, s * 0.28, 0, 0.35, C.wood, 0, -0.12); for (let k = 0; k < 10; k++) DB.box(0.6, 0.04, 0.05, 0, 0.3 + k * 0.34, 0.33 - k * 0.04, C.wood); });
  yield;
  // tầng trệt: 6 bàn đọc dài + đèn xanh, giá sách đứng giữa, quầy thủ thư, góc truyện tranh có thảm
  for (const [x, z] of [[-14.5, -20.5], [-10.5, -20.5], [-6.5, -20.5], [-14.5, -13.5], [-10.5, -13.5], [-6.5, -13.5]]) {
    K.kit('furn_table_long', x, z, 0.75, Math.PI / 2); K.solid(x, z, 1.5, 2.25, 0.75);
    for (const s of [-1, 1]) for (const u of [-0.6, 0.6]) K.kit('furn_chair_wood', x + s * 0.95, z + u, 0.6, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    DB.cyl(0.08, 0.1, 0.05, x, 0.75, z, C.brass, 6); DB.cyl(0.015, 0.015, 0.3, x, 0.8, z, C.brass, 4); GL.box(0.28, 0.1, 0.14, x, 1.1, z, '#5fae55');
    K.kit('furn_book_set', x - 0.3, z + 0.5, 0.4, 0.6, 0.75);
  }
  for (const [x, z] of [[-17, -17], [-4, -17]]) { K.bookcase(x, z + 0.25, 0, 2.6, 1.8, 0, seed++); K.bookcase(x, z - 0.25, Math.PI, 2.6, 1.8, 0, seed++); K.solid(x, z, 2.7, 1.0, 1.9); }
  DB.box(3.2, 1.05, 0.9, -11, 0, -9.0, C.woodD); DB.box(3.4, 0.08, 1.1, -11, 1.05, -9.0, C.wood); K.solid(-11, -9, 3.4, 1.1, 1.1); K.kit('furn_lamp', -12.2, -9, 0.5, 0, 1.12); K.kit('furn_book_set', -10, -9, 0.45, 1, 1.12);
  A.add(256, 64, plate('THỦ THƯ · MƯỢN TRẢ SÁCH', teal), 1.8, -11, 1.5, -8.53, Math.PI);
  K.kit('furn_rug', -16.5, -11.5, 1.3); for (let i = 0; i < 3; i++) K.kit('furn_armchair', -18.6 + i * 1.5, -13.2, 0.55, 0);
  // quả địa cầu lớn trên chân đồng
  { const gx = -3.4, gz = -11.4; DB.cyl(0.4, 0.5, 0.15, gx, 0, gz, C.woodD, 10); DB.cyl(0.05, 0.05, 0.8, gx, 0.15, gz, C.brass, 6); DB.push(new THREE.SphereGeometry(0.62, 14, 10), C.B, gx, 1.6, gz, 0, 0, 0.41); DB.push(new THREE.TorusGeometry(0.68, 0.03, 4, 20, Math.PI * 1.4), C.brass, gx, 1.6, gz, Math.PI / 2, 0, 0.41);
    for (const [a, b, s] of [[0.5, 0.3, 0.3], [2.3, -0.2, 0.26], [4, 0.5, 0.24], [5.2, -0.4, 0.2], [1.2, -0.6, 0.18]]) DB.push(new THREE.IcosahedronGeometry(s, 0), C.G, gx + Math.cos(a) * 0.45, 1.6 + b * 0.8, gz + Math.sin(a) * 0.45, 0, 0, 0, 1, 0.55, 1);
    K.solid(gx, gz, 1.2, 1.2, 2.2);
    K.spot(gx, gz, 0, 2.2, '🌏 Xoay địa cầu · câu hỏi Sử – Địa', () => ctx.learn && ctx.learn.ask({ s: 'lsdl', title: 'Quả địa cầu · Thư viện', ava: '🌏' }).then(ok => ok && reward(1, 'Địa cầu thư viện')));
  }
  // bục đọc sách (sách mở) — đọc 1 đoạn ngắn rồi trả lời
  DB.group(-11, 0, -17, 0, () => { DB.box(0.5, 1.0, 0.4, 0, 0, 0, C.woodD); DB.box(0.8, 0.06, 0.6, 0, 1.0, 0, C.wood, 0, -0.3); DB.box(0.34, 0.02, 0.46, -0.18, 1.08, 0, C.paper, 0, -0.3, 0.06); DB.box(0.34, 0.02, 0.46, 0.18, 1.08, 0, C.paper, 0, -0.3, -0.06); });
  K.spot(-11, -17.8, 0, 2.0, '📖 Đọc sách ở bục', () => readCard(ctx));
  A.add(512, 128, plate('Sách là ngọn đèn sáng bất diệt của trí tuệ con người', teal, '#f7efdc', 'italic bold 26px Georgia'), 6.5, lmx, GY + 7.2 - 0.6, L0 + 0.62);
  // tầng lửng: góc đọc ghế bành, bàn nhỏ
  for (const x of [-15, -7]) { K.kit('furn_armchair', x, L0 + 1.8, 0.55, Math.PI, GY); K.kit('furn_table_small', x + 1.1, L0 + 1.8, 0.6, 0, GY); K.kit('furn_lamp', x + 1.1, L0 + 1.8, 0.4, 0, GY + 0.62); }

  yield;
  // ===================== NHÀ THI ĐẤU =====================
  const G0 = GYM.z0, G1 = GYM.z1, GH = GYM.H, gmz = (G0 + G1) / 2;
  K.floor(x0, G0, x1, G1, 0, 'wood_floor', 2.618);
  K.wall(x0, G0, x0, G1, { h: GH, col: SH('stoneCream', 0.97) }); K.wall(x1, G0, x1, G1, { h: GH, col: SH('stoneCream', 0.97) }); K.wall(x0, G1, x1, G1, { h: GH, col: SH('stoneCream', 0.97) });
  K.ceiling(x0, G0, x1, G1, GH, SH('stoneCreamL', 0.95), 0);
  for (let x = x0 + 3.5; x < x1 - 1; x += 3.5) { CB.box(0.18, 0.7, G1 - G0, x, GH - 0.7, gmz, C.iron); for (let z = G0 + 2; z < G1; z += 2.6) CB.box(0.06, 0.6, 1.7, x, GH - 0.65, z, C.ironL, 0, 0.6); }   // giàn thép
  for (let x = x0 + 5.25; x < x1; x += 7) for (let z = G0 + 4; z < G1 - 2; z += 6.5) K.panel(x, GH - 0.75, z, 2.0, 0.5);
  for (let z = G0 + 3; z < G1 - 2; z += 4.5) { GL.plane(3.2, 1.6, x0 + 0.17, GH - 1.6, z, C.sky, Math.PI / 2); GL.plane(3.2, 1.6, x1 - 0.17, GH - 1.6, z, C.sky, -Math.PI / 2); }   // cửa sổ cao
  // sân: vạch trắng (sân 14 × 18), vòng giữa, 2 bảng rổ
  const cx0 = -17.5, cx1 = -3.5, cz0 = G0 + 1.4, cz1 = G0 + 15.4, ccx = (cx0 + cx1) / 2, ccz = (cz0 + cz1) / 2, ly = 0.026;
  for (const [w, d, x, z] of [[cx1 - cx0, 0.07, ccx, cz0], [cx1 - cx0, 0.07, ccx, cz1], [0.07, cz1 - cz0, cx0, ccz], [0.07, cz1 - cz0, cx1, ccz], [cx1 - cx0, 0.07, ccx, ccz]]) DB.box(w, 0.006, d, x, ly, z, C.Wt);
  DB.push(new THREE.RingGeometry(1.75, 1.82, 32).rotateX(-Math.PI / 2), C.Wt, ccx, ly + 0.008, ccz); DB.push(new THREE.CircleGeometry(1.75, 32).rotateX(-Math.PI / 2), SH('rubikR', 0.85), ccx, ly + 0.004, ccz);
  for (const s of [-1, 1]) { const hz = s < 0 ? cz0 + 0.4 : cz1 - 0.4; K.kit('sport_hoop', ccx, hz, 1.1, s < 0 ? 0 : Math.PI); K.solid(ccx, hz, 1.6, 0.8, 3.4); DB.push(new THREE.RingGeometry(4.2, 4.27, 24, 1, s < 0 ? 0 : Math.PI, Math.PI).rotateX(-Math.PI / 2), C.Wt, ccx, ly + 0.008, hz); DB.box(3.6, 0.006, 4.6, ccx, ly - 0.002, hz - s * 2.3, SH('rubikB', 0.9)); }
  // khán đài 4 bậc dọc tường nam (bậc cao 0,382, sâu 0,618 · ghế màu Rubik)
  for (let i = 0; i < 4; i++) { const z = G1 - 0.9 - (3 - i) * 0.618 - 0.3, top = 0.382 * (i + 1); DB.box(18, top, 0.618, -10.5, 0, z, i % 2 ? C.stone : C.stoneL); K.deck(-19.5, z - 0.309, -1.5, z + 0.309, top); for (let k = 0; k < 24; k++) DB.box(0.46, 0.12, 0.4, -19.2 + k * 0.75, top, z - 0.04, [C.R, C.Y, C.B, C.G, C.O][(k + i) % 5]); }
  yield;
  // tường leo núi (tây) — mấu bám màu, nệm xanh dưới chân
  for (let k = 0; k < 48; k++) { const z = G0 + 3 + (k * 7 % 13) * 0.62, y = 0.5 + (k * 5 % 11) * 0.62; DB.ball(0.12, x0 + 0.24, y, z, [C.R, C.Y, C.B, C.G, C.O][k % 5], 0.7, 1, 1.2); }
  DB.box(1.2, 0.3, 8.4, x0 + 0.9, 0, G0 + 6.7, C.B); A.add(256, 64, plate('🧗 TƯỜNG LEO · nhớ đội mũ', ink), 1.8, x0 + 0.17, 6.4 + 0.2, G0 + 6.7, Math.PI / 2);
  // bảng điểm + cờ treo + kệ bóng
  DB.box(3.6, 1.8, 0.2, -10.5, 5.6, G1 - 0.25, C.ink); A.add(512, 256, (g, w, h) => { g.fillStyle = '#1b1626'; g.fillRect(0, 0, w, h); g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.fillStyle = '#ffd23f'; g.fillText('NHÀ ĐỎ   ⏱ 08:00   NHÀ XANH', w / 2, 60, w - 20); g.font = 'bold 120px monospace'; g.fillStyle = '#ff5a4a'; g.fillText('21', w * 0.25, 190); g.fillStyle = '#5aa0ff'; g.fillText('13', w * 0.75, 190); }, 3.4, -10.5, 6.5, G1 - 0.36, Math.PI);
  [C.R, C.B, C.G, C.Y, C.O].forEach((c, i) => DB.box(0.04, 1.8, 1.1, x1 - 0.2, GH - 2.8, G0 + 3 + i * 3.4, c));
  for (let i = 0; i < 6; i++) K.kit('sport_ball_basket', x1 - 0.7, G0 + 17 + (i % 3) * 0.3, 1, 0, 0.12 + Math.floor(i / 3) * 0.26); DB.box(0.6, 0.62, 1.2, x1 - 0.7, 0, G0 + 17.3, C.woodD); K.solid(x1 - 0.7, G0 + 17.3, 0.6, 1.2, 0.6);
  K.kit('sport_bench', x1 - 1.2, G0 + 8, 0.9, Math.PI / 2); K.kit('sport_bench', x1 - 1.2, G0 + 12, 0.9, Math.PI / 2);
  A.add(512, 64, plate('NHÀ THI ĐẤU · Rèn luyện thân thể', C.B, '#f7efdc', 'bold 30px system-ui'), 4.4, -10.5, 7.8 - 0.4 + 0.15 - 0.4, G0 + 0.17);
  K.spot(ccx, cz1 - 2.6, 0, 2.6, '🏀 Ném rổ (tính nhẩm)', () => ctx.learn && ctx.learn.ask({ s: 'toan', title: 'Ném rổ · trả lời đúng là vào!', ava: '🏀' }).then(ok => { ctx.toast && ctx.toast(ok ? '🏀 Vào rổ! +1 ⭐' : '🏀 Trượt rồi — thử lại nhé!', 2000); if (ok) reward(1, 'Ném rổ'); }));
}

// thẻ đọc sách ngắn (đoạn văn + 1 câu hỏi Tiếng Việt/Sử – Địa qua learn.js)
const READS = [
  ['Sự tích Hồ Gươm', 'Vua Lê Lợi mượn gươm thần đánh giặc Minh. Thắng giặc, vua dạo thuyền trên hồ, Rùa Vàng nổi lên đòi lại gươm — hồ từ đó mang tên Hồ Hoàn Kiếm.', 'lsdl'],
  ['Hạt gạo làng ta', 'Hạt gạo có vị phù sa của sông Kinh Thầy, có hương sen thơm trong hồ nước đầy, có lời mẹ hát — hạt gạo là công sức của bao người.', 'tv'],
  ['Vì sao lá cây màu xanh?', 'Lá cây có chất diệp lục. Diệp lục hấp thụ ánh sáng đỏ và xanh lam, phản lại ánh sáng xanh lục nên mắt ta thấy lá màu xanh.', 'kh'],
  ['Biển Đông', 'Việt Nam có bờ biển dài khoảng 3.260 km, với hai quần đảo Hoàng Sa và Trường Sa. Biển cho ta cá tôm, muối, du lịch và giao thông.', 'lsdl'],
];
let readI = 0;
function readCard(ctx) {
  const [t, body, s] = READS[readI++ % READS.length];
  ctx.toast && ctx.toast(`📖 <b>${t}</b><br><small>${body}</small>`, 9000);
  setTimeout(() => ctx.learn && ctx.learn.ask({ s, title: '📖 ' + t, ava: '📖' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Đọc sách thư viện')), 4200);
}
