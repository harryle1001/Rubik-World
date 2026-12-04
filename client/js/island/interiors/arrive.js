// interiors/arrive.js — PHÒNG CHỜ GA ĐẾN HỌC VIỆN (train/stations.js: sân ga cao nguyên, mái chờ gỗ dài 13 m).
// Vào từ cửa gỗ ở vách sau mái chờ (phía sân ga). Phòng 21 × 13 m (21/13 ≈ φ), trần 4,2 m có xà gỗ chạy ngang,
// sàn gỗ xương cá: lò sưởi đá có ngọn lửa phép xanh, ghế băng gỗ chờ tàu, quầy vé có ô kính, xe chở rương hành lý,
// đồng hồ ga chạy đúng giờ game (tập xem giờ), bản đồ Học viện vẽ tay (tính quãng đường), đèn lồng treo phát sáng + quầng.
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, poster } from './build.js';
import { Batch } from '../decor.js';
import { at, S_B, YB, PLAT_H } from '../train/route.js';

const W = 21, D = 13, H = 4.2, x0 = -W / 2, x1 = W / 2, DOOR = 1.6;
export function* buildArrive(K, ctx) {
  const { DB, GL, A, CB, WB } = K, stone = SH('stoneWarm', 0.92), wall = SH('stoneCream', 1.02);
  K.floor(x0, -D, x1, 0, 0, 'herringbone_parquet', 1.618); K.floor(-1.1, 0, 1.1, 2.4, 0, C.stone);
  K.wall(x0, -D, x1, -D, { h: H, col: wall }); K.wall(x0, -D, x0, 0, { h: H, col: wall }); K.wall(x1, -D, x1, 0, { h: H, col: wall });
  K.wall(x0, 0, x1, 0, { h: H, col: wall, gaps: [[-DOOR / 2, DOOR / 2, 2.5]], arch: true });
  for (const z of [-D + 0.17]) WB.box(W - 0.3, 1.2, 0.04, 0, 0, z, stone); for (const x of [x0 + 0.17, x1 - 0.17]) WB.box(0.04, 1.2, D - 0.3, x, 0, -D / 2, stone);   // ốp đá chân tường
  K.ceiling(x0, -D, x1, 0, H, C.wallL, 0);
  for (let x = x0 + 2.6; x < x1 - 1; x += 2.6) WB.box(0.26, 0.32, D, x, H - 0.32, -D / 2, C.woodD);   // xà ngang (lớp tường cắt: không che người chơi)
  for (const x of [-7.8, -2.6, 2.6, 7.8]) K.window(x, -D + 0.16, 0, 1.4, 2.4, 1.0, true);
  for (const z of [-4.2, -8.8]) { K.window(x0 + 0.16, z, Math.PI / 2, 1.3, 2.2, 1.0, true); K.window(x1 - 0.16, z, -Math.PI / 2, 1.3, 2.2, 1.0, true); K.sunWin(x0 + 0.16, 1.0, z, 1, 0, 1.3, 2.2); K.sunWin(x1 - 0.16, 1.0, z, -1, 0, 1.3, 2.2); }
  for (const x of [-5.2, 5.2]) { K.window(x, -0.16, Math.PI, 1.4, 2.0, 1.0, true); K.sunWin(x, 1.0, -0.16, 0, -1, 1.4, 2.0); }
  // đèn lồng treo: dây + lồng đồng + bóng phát sáng + quầng
  for (const x of [-7.8, -2.6, 2.6, 7.8]) for (const z of [-3.6, -9.0]) { CB.cyl(0.012, 0.012, 1.0, x, H - 1.0, z, C.iron, 3); DB.box(0.34, 0.06, 0.34, x, H - 1.52, z, C.brass); DB.cone(0.24, 0.16, x, H - 1.1, z, C.brass, 4, Math.PI / 4); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) DB.box(0.03, 0.36, 0.03, x + a * 0.14, H - 1.46, z + b * 0.14, C.brass); GL.box(0.22, 0.32, 0.22, x, H - 1.46, z, C.lamp); K.halo(x, H - 1.3, z, 0.6); }
  K.light(-7.6, 1.5, -D + 1.4, '#7fd0ff', 1.2, 8); K.light(3.0, H - 1.2, -6.0, '#ffd9a0', 1.0, 13);
  A.add(1024, 96, plate('GA HỌC VIỆN PHA LÊ · PHÒNG CHỜ', PH('shutterD'), C.wallL, 'bold 54px Georgia, serif'), 7.5, 0, H - 0.6, -D + 0.18);
  A.add(256, 64, plate('🚉 Ra sân ga', C.teal), 1.2, 0, 3.05, -0.18, Math.PI);
  yield;
  // lò sưởi đá có ngọn lửa phép xanh (góc trái sau)
  const fx = -7.6, fz = -D + 0.5;
  DB.box(2.6, 1.6, 0.7, fx, 0, fz, stone); DB.box(2.9, 0.16, 0.9, fx, 1.6, fz, C.stoneL); DB.box(1.6, H - 1.76, 0.55, fx, 1.76, fz - 0.05, SH('stoneWarm', 0.85)); DB.box(1.3, 1.0, 0.1, fx, 0.05, fz + 0.32, C.ink);
  for (const [dx, hh] of [[-0.3, 0.5], [0, 0.72], [0.3, 0.44]]) GL.cone(0.18, hh, fx + dx, 0.12, fz + 0.36, dx ? PH('glass') : SH('glass', 1.3), 5);
  K.halo(fx, 0.6, fz + 0.5, 1.1); K.solid(fx, fz, 2.9, 0.9, H);
  for (const [dx, c] of [[-1.0, C.B], [-0.4, C.brass], [0.6, PH('flowerPink')], [1.0, C.G]]) DB.box(0.16, 0.26, 0.14, fx + dx, 1.76, fz + 0.12, c);
  K.rug(fx, -9.4, 3.2, 3.2 / 1.618, (g, w, h) => { g.fillStyle = '#2c4a7a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c443'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f2c443'; for (let k = 0; k < 21; k++) { const a = k * 2.4, r = 6 + k * 3; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.6, 3, 0, 7); g.fill(); } g.fillStyle = '#f7efdc'; g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦', w / 2, h / 2); });
  for (const [x, z, a] of [[-9.2, -8.8, Math.PI / 2], [-6.0, -8.8, -Math.PI / 2]]) { K.kit('furn_armchair', x, z, 0.6, a); K.solid(x, z, 1.0, 1.0, 0.8); }
  yield;
  // ghế băng gỗ chờ tàu: 3 dãy giữa phòng (quay về đồng hồ), lối 1,6 m quanh cửa trống
  for (const z of [-4.6, -6.8]) for (const x of [-2.4, 2.4]) {
    DB.box(3.2, 0.08, 0.6, x, 0.44, z, C.wood); DB.box(3.2, 0.6, 0.08, x, 0.5, z - 0.3, C.wood); for (const k of [-1.4, 0, 1.4]) DB.box(0.08, 0.44, 0.5, x + k, 0, z, C.woodD);
    K.solid(x, z, 3.3, 0.7, 0.55);
  }
  // quầy vé có ô kính + chuông + sổ (bên phải)
  const tx = 7.6, tz = -6.4;
  DB.box(3.6, 1.1, 1.0, tx, 0, tz, C.woodD); DB.box(3.8, 0.08, 1.2, tx, 1.1, tz, C.wallL); DB.box(3.6, 1.6, 0.08, tx, 1.18, tz - 0.45, C.wood); GL.plane(1.2, 0.8, tx, 1.75, tz - 0.4, C.sky);
  DB.ball(0.07, tx - 0.8, 1.22, tz + 0.2, C.brass); DB.box(0.4, 0.05, 0.3, tx + 0.6, 1.18, tz + 0.2, C.R);
  A.add(256, 64, plate('🎫 QUẦY VÉ · VỀ ĐẢO RUBIK', C.R), 2.4, tx, 3.1, tz - 0.38, 0); K.solid(tx, tz, 3.8, 1.2, 2.8);
  // xe chở rương hành lý + rương
  { const lx = 6.8, lz = -2.6; DB.box(1.8, 0.1, 0.9, lx, 0.32, lz, C.woodD); for (const s of [-1, 1]) for (const e of [-1, 1]) DB.cyl(0.16, 0.16, 0.06, lx + s * 0.7, 0.16, lz + e * 0.48, C.iron, 10, 0, 0, Math.PI / 2);
    DB.box(0.9, 0.55, 0.6, lx - 0.4, 0.42, lz, SH('roof', 1.1)); DB.box(0.7, 0.4, 0.5, lx + 0.45, 0.42, lz, PH('shutterD')); DB.box(0.6, 0.35, 0.45, lx - 0.4, 0.97, lz, C.wood); for (const k of [-0.25, 0.25]) DB.box(0.04, 0.56, 0.62, lx - 0.4 + k, 0.42, lz, C.brass); K.solid(lx, lz, 1.9, 1.0, 1.3); }
  // đồng hồ ga lớn trên tường sau (kim chạy theo giờ game)
  const cx = 2.6, cy = 3.1, cz = -D + 0.22;
  DB.push(new THREE.CylinderGeometry(0.78, 0.78, 0.1, 24), C.brass, cx, cy, cz, 0, Math.PI / 2); DB.push(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 24), C.wallL, cx, cy, cz + 0.02, 0, Math.PI / 2);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; DB.box(0.04, k % 3 ? 0.08 : 0.16, 0.02, cx + Math.sin(a) * 0.6, cy + Math.cos(a) * 0.6 - 0.05, cz + 0.09, C.ink, 0, 0, -a); }
  { const B = new Batch('arr-hands'); B.box(0.05, 0.34, 0.02, 0, 0, 0, C.ink); const hh = B.mesh(K.vmat, false); B.box(0.035, 0.52, 0.02, 0, 0, 0, C.R); const mm = B.mesh(K.vmat, false);
    for (const m of [hh, mm]) { m.position.set(cx, cy, cz + 0.11); m.userData.noCollide = m.userData.noCamOcc = true; K.g.add(m); }
    K.onTick(() => { const h = (ctx.sky && ctx.sky.state && ctx.sky.state.hour) || 0; hh.rotation.z = -(h % 12) / 12 * Math.PI * 2; mm.rotation.z = -(h % 1) * Math.PI * 2; }); }
  // bản đồ Học viện vẽ tay (tường trái) + bảng giờ tàu (tường sau phải) + tranh
  A.add(512, 320, (g, w, h) => { g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b4226'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#9cc58a'; g.beginPath(); g.ellipse(w * 0.55, h * 0.5, w * 0.38, h * 0.36, 0.1, 0, 7); g.fill(); g.fillStyle = '#5aa6c8'; g.beginPath(); g.ellipse(w * 0.3, h * 0.7, 50, 26, 0, 0, 7); g.fill();
    g.fillStyle = '#8a7d9a'; g.fillRect(w * 0.55, h * 0.3, 60, 46); for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(w * 0.55 + k * 20, h * 0.3); g.lineTo(w * 0.55 + k * 20 + 10, h * 0.18); g.lineTo(w * 0.55 + k * 20 + 20, h * 0.3); g.fill(); }
    g.strokeStyle = '#c4452f'; g.setLineDash([8, 6]); g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.15, h * 0.85); g.lineTo(w * 0.4, h * 0.62); g.lineTo(w * 0.58, h * 0.42); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#3d2b3f'; g.font = 'bold 22px system-ui'; g.fillText('🚉 Ga  →  🏰 Lâu đài: 377 m', 24, h - 22); g.font = 'bold 26px Georgia'; g.fillText('BẢN ĐỒ HỌC VIỆN', 24, 40); }, 3.2, x0 + 0.18, 2.4, -4.4, Math.PI / 2);
  A.add(512, 256, chalk(['🚂 Tàu Pha Lê về Đảo Rubik', '   07:30 · 10:00 · 13:30 · 17:00', '⏱ Chạy 21 phút mỗi chuyến', '❗ Đứng sau vạch vàng'], 'GIỜ TÀU'), 2.4, 6.6, 2.6, -D + 0.18);
  K.paint(x1 - 0.18, 2.4, -2.4, -Math.PI / 2, 1.4, 41, 2); K.paint(-5.0, 2.6, -D + 0.18, 0, 1.2, 43, 3);
  K.plant(-9.6, -1.0, 1.2); K.plant(9.6, -1.0, 1.2); K.plant(9.6, -D + 0.8, 1.0, 0, C.Wt);
  K.spot(cx, -D + 2.2, 0, 1.8, '🕰 Xem đồng hồ ga — mấy giờ rồi? (Toán)', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 1, title: 'Ga Học viện · xem giờ', ava: '🕰' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Xem giờ đúng'); ctx.toast && ctx.toast('🕰 Đúng giờ như tàu Pha Lê! +1 ⭐', 2200); } }));
  K.spot(x0 + 1.6, -4.4, 0, 1.8, '🗺 Bản đồ Học viện — tính quãng đường (Sử – Địa)', () => ctx.learn && ctx.learn.askSet({ s: 'lsdl', n: 2, need: 1, title: 'Ga Học viện · bản đồ', ava: '🗺' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Đọc bản đồ'); ctx.toast && ctx.toast('🗺 Nhà thám hiểm nhí! +1 ⭐', 2200); } }));
  yield;
}

// cửa ở vách sau mái chờ ga đến: lùi 5 m về đầu sân ga (giữa cột và ghế), mặt cửa nhìn ra đường ray
export function registerArrive(ctx, P) {
  const s = S_B - 5, p = at(s), lat = 1.85 + 4.7 - 0.3, y = YB + PLAT_H;
  const x = p.x - p.tz * lat, z = p.z + p.tx * lat, ry = Math.atan2(p.tz, -p.tx);
  // khung cửa gỗ + đèn lồng + biển (ngoài trời, 1 draw call)
  { const B = new Batch('arrive-door'); B.group(x, y, z, ry, () => { B.box(1.7, 2.5, 0.1, 0, 0, -0.08, '#6e4a30'); B.box(1.4, 2.25, 0.06, 0, 0, -0.02, '#a8744a'); for (const k of [-0.35, 0.35]) B.box(0.04, 2.1, 0.02, k, 0.08, 0.02, '#6e4a30'); B.ball(0.05, 0.5, 1.1, 0.04, '#d4a24a'); B.box(1.3, 0.34, 0.06, 0, 2.6, -0.02, '#2c6455'); B.box(0.18, 0.26, 0.18, 0.95, 2.0, 0.1, '#d4a24a'); });
    const m = B.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false); if (m) { m.name = 'arrive-door'; ctx.scene.add(m); } }
  P.add({ id: 'arrive', name: 'Phòng chờ ga Học viện', icon: '🚉', hint: '🔥 lò sưởi phép · 🕰 đồng hồ ga · 🗺 bản đồ Học viện · 🎫 quầy vé', door: { x, z, ry, y }, origin: [904, -760],
    spawn: [0, -1.6, 0], exit: [0, 1.5, 0.9], wallCollide: false, rotSun: -ry, void: [W + 34, 21, D + 34, 0, -D / 2], build: buildArrive });
}
