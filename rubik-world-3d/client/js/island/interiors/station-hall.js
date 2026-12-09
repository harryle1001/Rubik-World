// interiors/station-hall.js — SẢNH NHÀ GA ĐI (Tàu Pha Lê, bờ tây bắc đảo): vào từ 2 cửa vòm giữa nhà ga (phía sân ga / phía đất liền).
// Sảnh 34 × 13 m, tường 6,5 m + VÒM KÍNH bán trụ (đỉnh 13 m, sườn thép mỗi 3,4 m) — kiểu nhà ga thế kỷ 19;
// 3 quầy bán vé, bảng giờ tàu lớn, đồng hồ ga (tập xem giờ), bản đồ tuyến (tính quãng đường), ghế chờ, ki-ốt café, xe hành lý.
// Toạ độ cục bộ: x dọc tuyến (−17 → 17), z ngang (+6,5 phía sân ga, −6,5 phía đất liền), sàn 0.
import * as THREE from 'three';
import { C, SH, PH, plate, chalk } from './build.js';
import { createPockets } from './pockets.js';
import { registerArrive } from './arrive.js';
import { at, S_A, YA, PLAT_H } from '../train/route.js';

const L = 34, D = 13, WH = 6.5, X0 = -L / 2, X1 = L / 2, Z0 = -D / 2, Z1 = D / 2;
export function* buildStationHall(K, ctx) {
  const { DB, GL, A, CB } = K, brick = SH('roof', 0.82), iron = C.iron;
  K.floor(X0, Z0, X1, Z1, 0, 'marble_tiles', 2.618);
  for (const z of [Z1, Z0]) K.floor(-1.2, z > 0 ? Z1 : Z0 - 2.6, 1.2, z > 0 ? Z1 + 2.6 : Z0, 0, C.stone);   // bậc cửa ngoài 2 phía
  for (const z of [Z0, Z1]) K.wall(X0, z, X1, z, { h: WH, gaps: [[-1.1, 1.1, 3.4]], arch: true });
  K.wall(X0, Z0, X0, Z1, { h: WH }); K.wall(X1, Z0, X1, Z1, { h: WH });
  // ốp gạch chân tường 1,2 m + cửa sổ vòm cao
  const { WB } = K;
  for (const z of [Z0 + 0.17, Z1 - 0.17]) WB.box(L - 0.3, 1.2, 0.04, 0, 0, z, brick);
  for (const x of [X0 + 0.17, X1 - 0.17]) WB.box(0.04, 1.2, D - 0.3, x, 0, 0, brick);
  for (let x = -13.6; x <= 13.6; x += 3.4) if (Math.abs(x) > 2) { K.window(x, Z0 + 0.16, 0, 1.4, 2.6, 2.2); if (Math.abs(x - 8.5) > 2.6) K.window(x, Z1 - 0.16, Math.PI, 1.4, 2.6, 2.2); }
  yield;
  // VÒM KÍNH: mặt kính bán trụ (pháp tuyến hướng vào trong) + sườn thép vòng cung + xà dọc; hàng cột gang đỡ
  const R = D / 2;
  GL.push(new THREE.CylinderGeometry(R, R, L, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, -1), C.sky, 0, WH, 0);
  for (let x = X0; x <= X1 + 0.01; x += 3.4) { CB.push(new THREE.TorusGeometry(R - 0.05, 0.12, 4, 20, Math.PI), iron, x, WH, 0, Math.PI / 2); CB.box(0.24, 0.5, D, x, WH - 0.5, 0, iron); }
  for (const a of [0.35, 0.8, 1.2, Math.PI / 2]) for (const s of [-1, 1]) { const zz = s * Math.cos(a) * (R - 0.08), yy = WH + Math.sin(a) * (R - 0.08); CB.box(L, 0.1, 0.1, 0, yy - 0.05, zz, iron); }
  for (let x = X0 + 3.4; x < X1 - 0.1; x += 3.4) for (const z of [Z0 + 0.7, Z1 - 0.7]) if (Math.abs(x) > 2) { DB.cyl(0.14, 0.18, WH - 0.4, x, 0.3, z, iron, 8); DB.box(0.5, 0.3, 0.5, x, 0, z, iron); DB.box(0.6, 0.12, 0.6, x, WH - 0.12, z, iron); K.solid(x, z, 0.5, 0.5, WH); }
  for (const x of [-10.2, 0, 10.2]) K.chandelier(x, WH + 3.2, 0, 1.3, 8);
  yield;
  // 3 QUẦY BÁN VÉ ở đầu tây: vách gỗ + kính + ô cửa bán vé + biển
  DB.box(0.6, 3.0, D - 2, X0 + 1.6, 0, 0, C.woodD); DB.box(0.7, 0.12, D - 1.8, X0 + 1.6, 3.0, 0, C.wood);
  for (const z of [-3.4, 0, 3.4]) { GL.box(0.04, 1.2, 2.2, X0 + 1.92, 1.1, z, SH('glass', 1.382)); DB.box(0.5, 0.08, 2.4, X0 + 2.1, 1.05, z, C.wallL); A.add(256, 64, plate('BÁN VÉ ' + (z < 0 ? 1 : z > 0 ? 3 : 2), C.teal), 1.6, X0 + 1.93, 2.55, z, Math.PI / 2); K.kit('furn_chair', X0 + 1.0, z, 0.7, -Math.PI / 2); }
  K.box(X0, Z0 + 1, X0 + 2.0, Z1 - 1, 3); K.spot(X0 + 3, 0, 0, 2.4, '🎫 Mua vé tàu (tính tiền vé)', () => ctx.learn && ctx.learn.ask({ s: 'toan', title: 'Quầy vé · Tàu Pha Lê', ava: '🎫' }).then(ok => { if (ok) { ctx.reward && ctx.reward(1, 'Mua vé tàu'); ctx.toast && ctx.toast('🎫 Vé đã in! Ra sân ga chờ Tàu Pha Lê nhé. +1 ⭐', 2600); } }));
  // BẢNG GIỜ TÀU lớn trên tường phía đất liền (vào từ đất liền là thấy)
  K.WB.box(7.2, 2.6, 0.2, 0, 3.4, Z0 + 0.28, C.ink);
  A.add(1024, 384, (g, w, h) => { g.fillStyle = '#1b1626'; g.fillRect(0, 0, w, h); g.fillStyle = PH('rubikY'); g.font = 'bold 44px monospace'; g.fillText('GIỜ ĐI   TÀU              ĐẾN            SÂN', 28, 58);
    [['10:13', 'TÀU PHA LÊ', 'Học viện', '1'], ['10:34', 'TÀU PHA LÊ', 'Học viện', '1'], ['10:55', 'TÀU NGẮM CẢNH', 'Vòng đảo', '2'], ['11:21', 'TÀU PHA LÊ', 'Học viện', '1'], ['11:55', 'TÀU ĐÊM', 'Hải đăng', '2']].forEach((r, i) => { g.fillStyle = i ? PH('stoneCreamL') : PH('grass'); g.font = 'bold 38px monospace'; g.fillText(r[0], 28, 122 + i * 52); g.fillText(r[1], 190, 122 + i * 52); g.fillText(r[2], 580, 122 + i * 52); g.fillText(r[3], 930, 122 + i * 52); }); },
    7.0, 0, 4.7, Z0 + 0.4);
  // ĐỒNG HỒ GA lớn đầu đông (tập xem giờ kim) + bản đồ tuyến phía sân ga
  DB.push(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 24), C.brass, X1 - 0.3, 4.4, 0, 0, 0, Math.PI / 2);
  A.add(256, 256, (g, w, h) => { g.fillStyle = PH('stoneCreamL'); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, 7); g.fill(); g.fillStyle = PH('ink'); g.font = 'bold 28px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 6 * Math.PI - Math.PI / 2; g.fillText(i, w / 2 + Math.cos(a) * 98, h / 2 + Math.sin(a) * 98); } g.strokeStyle = PH('ink'); g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 30, h / 2 - 52); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - 70, h / 2 + 8); g.stroke(); }, 2.3, X1 - 0.42, 4.4, 0, -Math.PI / 2);
  K.spot(X1 - 2.6, 0, 0, 2.6, '🕰 Xem giờ trên đồng hồ ga', () => ctx.learn && ctx.learn.ask({ s: 'toan', title: 'Đồng hồ ga · đọc giờ, tính phút', ava: '🕰' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Đồng hồ ga')));
  A.add(512, 320, (g, w, h) => { g.fillStyle = PH('glass'); g.fillRect(0, 0, w, h); g.fillStyle = PH('meadow'); g.beginPath(); g.ellipse(170, 180, 120, 110, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(420, 70, 70, 50, 0, 0, 7); g.fill();
    g.strokeStyle = PH('ink'); g.lineWidth = 6; g.setLineDash([14, 8]); g.beginPath(); g.moveTo(110, 120); g.bezierCurveTo(200, 30, 320, 40, 400, 80); g.stroke(); g.setLineDash([]);
    g.fillStyle = PH('rubikR'); for (const [x, y] of [[110, 120], [400, 80]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    g.fillStyle = PH('ink'); g.font = 'bold 26px system-ui'; g.fillText('Ga Đảo Rubik', 40, 160); g.fillText('Ga Học viện', 330, 140); g.font = 'bold 30px system-ui'; g.fillText('BẢN ĐỒ TUYẾN TÀU PHA LÊ', 80, 300); g.font = '22px system-ui'; g.fillText('≈ 1 148 m · 89 giây', 200, 60); }, 3.4, 8.5, 2.6, Z1 - 0.2, Math.PI);
  K.spot(8.5, Z1 - 1.8, 0, 2.2, '🗺 Bản đồ tuyến: tính quãng đường', () => ctx.learn && ctx.learn.ask({ s: ['toan', 'lsdl'][Math.random() < 0.5 ? 0 : 1], title: 'Bản đồ tuyến tàu', ava: '🗺' }).then(ok => ok && ctx.reward && ctx.reward(1, 'Bản đồ tuyến')));
  yield;
  // GHẾ CHỜ: 4 dãy ghế đôi lưng tựa nhau giữa sảnh; chậu cây; xe hành lý gần cửa sân ga
  for (const x of [-9, -5, 3, 7]) for (const z of [-1.2, 1.2]) K.kit('prop_bench', x, z, 1.25, z < 0 ? Math.PI : 0);
  for (const x of [-11, -7, 1, 5, 9]) { DB.cyl(0.42, 0.34, 0.7, x, 0, 0, C.wallL, 8); DB.ball(0.6, x, 1.2, 0, C.leaf, 1, 1.4, 1); K.solid(x, 0, 0.9, 0.9, 1.4); }
  for (const [x, z] of [[-3.2, Z1 - 1.6], [3.4, Z1 - 1.9]]) DB.group(x, 0, z, 0.4, () => { DB.box(1.1, 0.08, 1.8, 0, 0.3, 0, C.woodD); for (const s of [-1, 1]) for (const t of [-1, 1]) DB.cyl(0.14, 0.14, 0.08, s * 0.45, 0.12, t * 0.7, iron, 6, 0, 0, Math.PI / 2); DB.box(1.0, 0.8, 0.06, 0, 0.38, 0.9, iron); DB.box(0.8, 0.42, 0.7, 0, 0.38, -0.3, C.teal); DB.box(0.6, 0.36, 0.55, 0.05, 0.8, -0.3, C.R); DB.box(0.5, 0.3, 0.5, 0, 0.38, 0.4, C.Y); });
  // KI-ỐT CAFÉ đầu đông nam + 2 bàn
  DB.box(3.4, 1.05, 1.0, X1 - 3.2, 0, Z0 + 2.6, C.wood); DB.box(3.6, 0.08, 1.2, X1 - 3.2, 1.05, Z0 + 2.6, C.wallL); DB.box(3.6, 0.12, 1.4, X1 - 3.2, 2.9, Z0 + 2.6, C.R); for (const s of [-1, 1]) DB.cyl(0.05, 0.05, 1.8, X1 - 3.2 + s * 1.7, 1.1, Z0 + 3.2, iron, 6);
  K.solid(X1 - 3.2, Z0 + 2.6, 3.6, 1.2, 1.1); K.kit('kk_menu', X1 - 4.4, Z0 + 2.4, 0.9, 0, 1.13); K.kit('food_cupcake', X1 - 2.6, Z0 + 2.5, 0.6, 0, 1.13); K.kit('food_donut', X1 - 2.2, Z0 + 2.7, 0.6, 0, 1.13);
  A.add(256, 64, plate('☕ CAFÉ GA · SỮA · BÁNH', C.R), 2.4, X1 - 3.2, 3.2, Z0 + 3.31, 0);
  for (const [x, z] of [[X1 - 6.5, Z0 + 4.4], [X1 - 3.2, Z0 + 4.9]]) { K.kit('furn_table_round', x, z, 0.5); K.solid(x, z, 0.9, 0.9, 0.75); for (let k = 0; k < 2; k++) K.kit('furn_chair_wood', x + (k ? 0.9 : -0.9), z, 0.55, k ? -Math.PI / 2 : Math.PI / 2); }
  // biển chỉ lối 2 cửa
  A.add(256, 64, plate('➡ SÂN GA · TÀU PHA LÊ', C.teal), 2.0, 0, 3.95, Z1 - 0.18, Math.PI); A.add(256, 64, plate('⬅ RA PHỐ · ĐẢO RUBIK', C.teal), 1.8, -2.7, 2.7, Z0 + 0.2);
  A.add(1024, 96, plate('GA ĐẢO RUBIK · TÀU PHA LÊ', C.R, C.wallL, 'bold 56px Georgia, serif'), 9.0, 0, WH - 0.7, Z1 - 0.18, Math.PI);
  yield;
}

// cửa thật: 2 cửa vòm giữa nhà ga (stations.js: tâm cách tim đường 13,6 m phía SIDE_A, sâu 11 m), nền cửa = YA + PLAT_H
export function createStationHall(ctx) {
  const P = ctx.pockets || createPockets(ctx), p = at(S_A), latH = -13.6, HD = 11, y = YA + PLAT_H;
  const door = s => { const lat = latH + s * (HD / 2 + 0.35); return { x: p.x - p.tz * lat, z: p.z + p.tx * lat, ry: Math.atan2(-p.tz * s, p.tx * s), y }; };
  P.add({ id: 'station', name: 'Sảnh nhà ga', icon: '🚉', hint: '🎫 Quầy vé · 🕰 đồng hồ ga · 🗺 bản đồ tuyến · ☕ café', doors: [door(1), door(-1)], origin: [760, -760],
    spawns: [[0, Z1 - 1.6, 0], [0, Z0 + 1.6, Math.PI]], exits: [[0, Z1 + 1.6, 0.9, 0], [0, Z0 - 1.6, 0.9, 1]], wallCollide: false, void: [L + 34, 21, D + 34], build: buildStationHall });
  registerArrive(ctx, P);   // phòng chờ ga đến Học viện (interiors/arrive.js)
}
