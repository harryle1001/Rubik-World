// interiors/airport.js — SẢNH NHÀ GA SÂN BAY CÁNH DIỀU: vào từ cửa kính dưới mái che sảnh đón (aircraft.js).
// Sảnh 34 × 21 m (34/21 ≈ φ), tường 6,5 m + TRẦN CONG như cánh diều (đỉnh 8,5 m); mặt kính lớn nhìn ra đường băng;
// 4 quầy làm thủ tục có băng chuyền hành lý, bảng giờ bay, cổng an ninh, phòng chờ, café & quầy lưu niệm, mô hình máy bay treo trần.
// Học: cân hành lý (Toán), bản đồ thế giới — bay tới đâu (Sử – Địa), tiếng Anh sân bay (Tiếng Anh).
import * as THREE from 'three';
import { C, SH, PH, plate, chalk } from './build.js';
import { createPockets } from './pockets.js';
import { registerTower } from './tower.js';
import { EXTRA, TOWN_Y } from '../layout.js';

const L = 34, D = 21, WH = 6.5, X0 = -L / 2, X1 = L / 2, Z0 = -D / 2, Z1 = D / 2;
export function* buildAirportHall(K, ctx) {
  const { DB, GL, A, CB, WB } = K, iron = C.iron;
  K.floor(X0, Z0, X1, Z1, 0, 'marble_tiles', 3.4); K.floor(-1.6, Z1, 1.6, Z1 + 2.6, 0, C.stone);
  K.wall(X0, Z0, X1, Z0, { h: WH }); K.wall(X0, Z0, X0, Z1, { h: WH }); K.wall(X1, Z0, X1, Z1, { h: WH });
  K.wall(X0, Z1, X1, Z1, { h: 0.9, gaps: [[-1.4, 1.4, 0.9]], cornice: false });   // tường thấp dưới mặt kính
  // MẶT KÍNH lớn phía đường băng: kính trời + khung thép nhịp 1,7 m (lớp tường → cắt khi camera ở ngoài)
  GL.plane(L - 0.4, WH - 0.9, 0, 0.9 + (WH - 0.9) / 2, Z1 - 0.05, C.sky, Math.PI);
  for (let x = X0 + 1.7; x < X1 - 0.1; x += 1.7) if (Math.abs(x) > 1.5) WB.box(0.12, WH - 0.9, 0.2, x, 0.9, Z1, iron);
  for (const y of [2.9, 4.9]) WB.box(L, 0.1, 0.2, 0, y, Z1, iron); WB.box(L, 0.3, 0.3, 0, WH - 0.3, Z1, iron); WB.box(3.0, WH - 3.0, 0.2, 0, 3.0, Z1, iron);
  for (const s of [-1, 1]) { WB.box(0.14, 2.9, 0.24, s * 1.45, 0, Z1, iron); K.box(s * 1.45 - 0.07, Z1 - 0.15, s * 1.45 + 0.07, Z1 + 0.15, WH); }
  for (const [a, b] of [[X0, -1.45], [1.45, X1]]) K.box(a, Z1 - 0.15, b, Z1 + 0.15, WH);
  yield;
  // TRẦN CONG (đỉnh 8,5 m, pháp tuyến hướng xuống) + dải đèn; hàng cột trắng tròn
  { const R = 30, th = L / R, g = new THREE.CylinderGeometry(R, R, D, 24, 1, true, -th / 2, th).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(-1, 1, 1); CB.push(g, C.wallL, 0, WH + 2 - R, 0); }
  for (let x = X0 + 3.4; x < X1 - 1; x += 3.4) CB.box(0.12, 0.08, D - 0.6, x, WH + 2 - (x * x) / (2 * 30) - 0.12, 0, C.ironL);
  for (let z = Z0 + 3; z < Z1 - 1; z += 4.5) for (let x = X0 + 5; x < X1 - 2; x += 8) K.panel(x, WH + 1.9 - (x * x) / 60, z, 2.4, 0.3);
  for (const x of [-10.2, -3.4, 3.4, 10.2]) for (const z of [-3.4, 3.4]) K.column(x, z, WH + 1.6 - (x * x) / 60, 0.3, 0, C.wallL);
  // MÔ HÌNH MÁY BAY treo trần (thân trụ, cánh, đuôi — màu Rubik)
  CB.group(0, WH - 0.2, 0, 0.3, () => {
    CB.push(new THREE.CylinderGeometry(0.42, 0.42, 6.0, 12).rotateX(Math.PI / 2), C.Wt, 0, 0, 0); CB.push(new THREE.ConeGeometry(0.42, 1.2, 12).rotateX(Math.PI / 2), C.R, 0, 0, 3.6); CB.push(new THREE.ConeGeometry(0.42, 1.6, 12).rotateX(-Math.PI / 2), C.Wt, 0, 0, -3.8);
    CB.box(7.6, 0.08, 1.3, 0, -0.1, 0.4, C.B); CB.box(2.6, 0.06, 0.7, 0, 0.1, -3.9, C.B); CB.box(0.06, 1.3, 0.9, 0, 0.3, -4.1, C.R); for (let k = 0; k < 6; k++) CB.ball(0.1, 0.43, 0.1, 2 - k * 0.7, C.sky);
    for (const s of [-1, 1]) { CB.cyl(0.02, 0.02, 2.2, s * 2, 0.1, 0.4, iron, 4); CB.push(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 8).rotateX(Math.PI / 2), C.ironL, s * 1.8, -0.35, 0.6); }
  });
  yield;
  // 4 QUẦY LÀM THỦ TỤC (tường sau) + băng chuyền hành lý + cân + biển số
  for (let i = 0; i < 4; i++) {
    const x = -9 + i * 6, z = Z0 + 2.2;
    DB.box(3.6, 1.05, 0.9, x, 0, z, C.wallL); DB.box(3.7, 0.06, 1.0, x, 1.05, z, C.B); DB.box(1.0, 0.4, 0.8, x + 2.4, 0, z + 0.2, iron); DB.box(0.9, 0.04, 0.7, x + 2.4, 0.4, z + 0.2, C.ink);
    K.solid(x + 0.4, z, 4.8, 1.0, 1.1); K.kit('furn_chair', x, z - 0.9, 0.7, 0); DB.box(0.5, 0.34, 0.06, x - 0.8, 1.11, z - 0.2, C.ink);
    WB.box(3.2, 0.7, 0.1, x, 2.6, Z0 + 0.2, C.B); A.add(256, 64, plate('QUẦY ' + (i + 1) + ' · CHECK-IN', PH('rubikB'), C.wallL, 'bold 28px system-ui'), 2.9, x, 2.95, Z0 + 0.27);
  }
  DB.box(L - 6, 0.5, 0.8, 0, 0, Z0 + 0.6, C.iron); K.box(X0 + 3, Z0, X1 - 3, Z0 + 1.0, 0.5);   // băng chuyền chạy dọc tường sau
  K.spot(-9 + 2.4, Z0 + 3.6, 0, 2.6, '⚖ Cân hành lý (tính khối lượng)', () => ctx.learn && ctx.learn.ask({ s: 'toan', title: 'Cân hành lý · quy định 21 kg', ava: '⚖' }).then(ok => { if (ok) { ctx.reward && ctx.reward(1, 'Cân hành lý'); ctx.toast && ctx.toast('🧳 Hành lý đạt chuẩn — chúc chuyến bay vui! +1 ⭐', 2400); } }));
  // BẢNG GIỜ BAY trên cửa vào (nhìn từ sảnh) + bản đồ thế giới tường tây
  WB.box(8, 2.2, 0.2, 0, 3.8, Z1 - 0.25, C.ink);
  A.add(1024, 288, (g, w, h) => { g.fillStyle = '#1b1626'; g.fillRect(0, 0, w, h); g.fillStyle = PH('rubikY'); g.font = 'bold 40px monospace'; g.fillText('GIỜ   CHUYẾN   ĐẾN               CỬA', 24, 52);
    [['10:21', 'RB 021', 'Hà Nội', 'A1'], ['10:55', 'RB 055', 'Đà Nẵng', 'A2'], ['11:34', 'RB 134', 'TP. Hồ Chí Minh', 'A3'], ['12:13', 'RB 213', 'Phú Quốc', 'A1']].forEach((r, i) => { g.fillStyle = i ? PH('stoneCreamL') : PH('grass'); g.font = 'bold 36px monospace'; g.fillText(r[0], 24, 108 + i * 48); g.fillText(r[1], 180, 108 + i * 48); g.fillText(r[2], 400, 108 + i * 48); g.fillText(r[3], 900, 108 + i * 48); }); },
    7.8, 0, 4.9, Z1 - 0.37, Math.PI);
  WB.box(0.15, 3.2, 6.2, X0 + 0.2, 1.4, -1.0, C.woodD);
  A.add(512, 320, (g, w, h) => { g.fillStyle = PH('glass'); g.fillRect(0, 0, w, h); g.fillStyle = PH('meadow');
      for (const [x, y, rx, ry] of [[110, 110, 70, 60], [150, 220, 40, 60], [255, 105, 40, 55], [260, 205, 45, 60], [370, 110, 95, 55], [420, 230, 40, 30]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
      const vn = [392, 150]; g.strokeStyle = PH('rubikR'); g.lineWidth = 3; g.setLineDash([8, 6]); for (const [x, y] of [[110, 100], [260, 90], [450, 110], [430, 240], [160, 220]]) { g.beginPath(); g.moveTo(...vn); g.quadraticCurveTo((x + vn[0]) / 2, Math.min(y, vn[1]) - 40, x, y); g.stroke(); } g.setLineDash([]);
      g.fillStyle = PH('rubikR'); g.beginPath(); g.arc(...vn, 7, 0, 7); g.fill(); g.fillStyle = PH('ink'); g.font = 'bold 26px system-ui'; g.fillText('ĐƯỜNG BAY TỪ VIỆT NAM', 120, 300); g.font = 'bold 16px system-ui'; g.fillText('Việt Nam', 352, 172); },
    6.0, X0 + 0.3, 2.9, -1.0, Math.PI / 2);
  K.spot(X0 + 2.2, -1.0, 0, 2.4, '🌍 Bản đồ thế giới: bay tới đâu?', () => ctx.learn && ctx.learn.ask({ s: 'lsdl', title: 'Bản đồ đường bay', ava: '🌍' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Bản đồ thế giới')));
  yield;
  // CỔNG AN NINH (khung cửa dò kim loại + máy soi băng chuyền) phía đông, PHÒNG CHỜ ghế hàng đôi
  DB.group(9.5, 0, -1.0, 0, () => { for (const s of [-1, 1]) DB.box(0.24, 2.4, 0.6, s * 0.6, 0, 0, C.wallL); DB.box(1.44, 0.3, 0.6, 0, 2.4, 0, C.wallL); DB.box(1.0, 0.06, 0.2, 0, 2.15, 0.31, PH('grass')); DB.box(1.6, 0.9, 1.0, 2.2, 0, 0, C.ironL); DB.box(1.0, 0.7, 0.9, 2.2, 0.9, 0, C.iron); DB.box(3.6, 0.06, 0.6, 2.2, 0.75, 0, C.ink); });
  for (const s of [-1, 1]) K.solid(9.5 + s * 0.6, -1.0, 0.3, 0.6, 2.7); K.solid(11.7, -1.0, 3.6, 1.0, 1.6);
  A.add(256, 64, plate('🛂 KIỂM TRA AN NINH', C.teal), 1.8, 9.5, 3.1, -0.68);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = 9.5 + k * 1.0, z = 3.0 + r * 2.2; DB.box(0.9, 0.08, 0.5, x, 0.44, z, [C.B, C.R, C.Y][r]); DB.box(0.9, 0.55, 0.08, x, 0.5, z + 0.26, [C.B, C.R, C.Y][r]); if (!k) { DB.box(6.2, 0.06, 0.06, x + 2.5, 0.38, z, iron); for (const xx of [x - 0.4, x + 5.4]) DB.box(0.06, 0.4, 0.5, xx, 0, z, iron); } }
  for (let r = 0; r < 3; r++) K.solid(12, 3.0 + r * 2.2, 6.2, 0.7, 1.0);
  A.add(256, 64, plate('PHÒNG CHỜ · CỬA A1–A3', C.teal), 2.0, X1 - 0.17, 3.4, 5.2, -Math.PI / 2);
  // CAFÉ & QUẦY LƯU NIỆM phía tây (khối Rubik nhỏ, gấu bông, sách ảnh)
  DB.box(4.2, 1.05, 0.9, -12.5, 0, 4.4, C.wood); DB.box(4.4, 0.08, 1.1, -12.5, 1.05, 4.4, C.wallL); K.solid(-12.5, 4.4, 4.4, 1.1, 1.1);
  K.kit('kk_menu', -14, 4.3, 0.9, 0, 1.13); K.kit('food_cupcake', -12, 4.4, 0.6, 0, 1.13); K.kit('food_icecream', -11.4, 4.3, 0.6, 0, 1.13);
  A.add(256, 64, plate('☕ CAFÉ · KEM · NƯỚC ÉP', C.R), 2.2, -12.5, 2.6, 3.83, Math.PI);
  DB.box(0.5, 2.0, 3.2, X0 + 0.5, 0, 6.6, C.woodD); for (let j = 0; j < 3; j++) for (let k = 0; k < 5; k++) { const y = 0.45 + j * 0.55, z = 5.4 + k * 0.6; if (j % 2) DB.box(0.18, 0.18, 0.18, X0 + 0.7, y, z, [C.R, C.G, C.B, C.Y, C.O][(k + j) % 5]); else DB.ball(0.13, X0 + 0.72, y + 0.12, z, [PH('wood'), PH('flowerPink'), C.Wt][k % 3]); }
  K.solid(X0 + 0.5, 6.6, 0.6, 3.2, 2.0); A.add(256, 64, plate('🎁 QUÀ LƯU NIỆM', PH('rubikO')), 1.8, X0 + 0.2, 2.6, 6.6, Math.PI / 2);
  for (const [x, z] of [[-12.5, 7.0], [-8.5, 7.0]]) { K.kit('furn_table_round', x, z, 0.5); K.solid(x, z, 0.9, 0.9, 0.75); for (let k = 0; k < 2; k++) K.kit('furn_chair_wood', x + (k ? 0.9 : -0.9), z, 0.55, k ? -Math.PI / 2 : Math.PI / 2); }
  K.spot(-12.5, 5.6, 0, 2.0, '🔤 Gọi món bằng tiếng Anh', () => ctx.learn && ctx.learn.ask({ s: 'ta', title: 'Café sân bay · English', ava: '🔤' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Tiếng Anh sân bay')));
  // chậu cây lớn, biển tên sân bay trên tường sau
  for (const [x, z] of [[-5.5, 8.4], [5.5, 8.4], [-15.5, -8.4], [15.5, -8.4]]) { DB.cyl(0.5, 0.4, 0.8, x, 0, z, C.wallL, 10); DB.ball(0.8, x, 1.5, z, C.leaf, 1, 1.5, 1); K.solid(x, z, 1.0, 1.0, 1.6); }
  A.add(1024, 96, plate('SÂN BAY CÁNH DIỀU · ĐẢO RUBIK', PH('rubikB'), C.wallL, 'bold 56px Georgia, serif'), 9.0, 0, 5.2, Z0 + 0.18);
  yield;
}

export function createAirportHall(ctx) {
  const P = ctx.pockets || createPockets(ctx), AIR = EXTRA.find(e => e.id === 'K').r, gx = AIR[0] + 96, gz = AIR[1] + 4;
  P.add({ id: 'airport', name: 'Nhà ga sân bay', icon: '✈️', hint: '⚖ Cân hành lý · 🌍 bản đồ đường bay · 🔤 gọi món tiếng Anh', door: { x: gx, z: gz + 5.0, ry: 0, y: TOWN_Y }, origin: [0, 1100],
    spawn: [0, Z1 - 1.8, 0], exit: [0, Z1 + 1.7, 1.0], wallCollide: false, void: [L + 34, 21, D + 34], build: buildAirportHall });
  registerTower(ctx, P);   // cabin tháp điều khiển (interiors/tower.js)
}
