// interiors/homes.js — NỘI THẤT 13 NGÔI NHÀ Ở quanh trường (vòng nhà ở, layout.js HOUSE_LOTS): vào được, 2 tầng, mỗi nhà một vẻ.
// Mỗi nhà 1 phòng túi 13 × 8 m (đúng kích thước nhà ngoài trời HOUSE_W × HOUSE_D, 13/8 ≈ φ):
//   TẦNG 1 (trần 3,4 m): phòng khách (lò sưởi gạch có lửa, ghế dài quay vào lò, thảm hoa văn φ, kệ sách) · bếp + bàn ăn
//     · góc học (đèn bàn, địa cầu, Rubik) · góc đọc + hộp đồ chơi · cầu thang gỗ 20 bậc dọc tường trái, tranh vẽ tay dọc thang.
//   TẦNG 2 (gác, sàn +3,74 m, trần 3,4 m): phòng ngủ trẻ em (giường, tủ áo, đồ chơi, ngựa gỗ) · góc chơi (lều, kệ đồ chơi, thảm φ)
//     · ban công nhìn ra sân (tranh nền sân nhà + trường Rubik phía xa, đổi màu theo giờ).
// Gác là 1 roomKit riêng xếp chồng đúng độ cao: ở dưới thì gác ẩn khỏi camera (lớp 1, vẫn va chạm) → camera nhìn xuống không bị sàn gác che.
// Cửa chính rộng 1,6 m ở giữa mặt tiền; KHÔNG kê đồ trong vòng 1,6 m quanh cửa (docs/world-standard.md, docs/collide-test.md).
// Ánh sáng: vệt nắng qua cửa sổ theo hướng mặt trời thật của nhà, đèn thả phát sáng + quầng, ≤ 3 PointLight ấm.
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, roomKit, rugPhi } from './build.js';
import { createPockets } from './pockets.js';
import { HOUSE_LOTS, lotToWorld, HOUSE_V1, PHI, FIB } from '../layout.js';
import { NOEL } from '../paint/noel.js';

const W = 13, D = 8, H = 3.4, FY = 3.74, DOOR = 1.6, KEEP = 1.6;   // phòng x −6,5 → 6,5; z −8 (tường sau) → 0 (mặt tiền); cửa giữa x = 0
const STW = 1.1, NST = 20, RISE = FY / NST, RUN = 0.3, SZ0 = -1.2;   // cầu thang: rộng 1,1 m dọc tường trái, 20 bậc × 0,187 m, chân ở z −1,2 (chừa lối vào 1,2 m)
const WALLS = [['flowerYellow', 1.5], ['glass', 1.5], ['flowerPink', 1.42], ['stoneCream', 1.06], ['grass', 1.55], ['flowerWhite', 0.97]];
const SOFT = ['rubikR', 'rubikB', 'rubikG', 'rubikO', 'flowerPink', 'shutter'];
const SUBJ = [['toan', 'Toán', '🔢'], ['tv', 'Tiếng Việt', '📖'], ['kh', 'Khoa học', '🔬'], ['ta', 'Tiếng Anh', '🔤'], ['lsdl', 'Sử – Địa', '🗺']];
const RUGS = [['#c4452f', '#f2c443', '#f7efdc'], ['#2c6455', '#f2c443', '#f7efdc'], ['#2b63d9', '#f6f1e6', '#f2c443'], ['#8f4f8a', '#f2c443', '#f7efdc'], ['#e8854a', '#f7efdc', '#3d2b3f']];

// tranh nền ban công: sân trước + hàng rào + cây + trường Rubik phía xa (vẽ 1 lần, dùng chung 13 nhà)
let YARD = null;
function yardTex() {
  if (YARD) return YARD;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), w = 1024, h = 512;
  const sk = g.createLinearGradient(0, 0, 0, h * 0.62); sk.addColorStop(0, '#8fcbec'); sk.addColorStop(1, '#eaf4f0'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffffcc'; for (const [x, y, s] of [[160, 80, 1], [520, 60, 1.4], [850, 110, 0.9]]) for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 26 * s, y + (k % 2) * 8, 34 * s, 18 * s, 0, 0, 7); g.fill(); }
  g.fillStyle = '#9cc58a'; g.beginPath(); g.moveTo(0, h * 0.58); for (let x = 0; x <= w; x += 64) g.lineTo(x, h * 0.55 + Math.sin(x / 140) * 12); g.lineTo(w, h); g.lineTo(0, h); g.fill();   // đồi xa
  // trường Rubik: gạch đỏ, cột trắng, tháp đồng hồ, khối Rubik trên nóc
  const sx = 380, sy = 300; g.fillStyle = '#b8553e'; g.fillRect(sx, sy - 70, 300, 70); g.fillStyle = '#9a4532'; g.fillRect(sx - 6, sy - 76, 312, 10);
  g.fillStyle = '#f7efdc'; for (let k = 0; k < 9; k++) g.fillRect(sx + 12 + k * 33, sy - 64, 8, 64); g.fillStyle = '#ffe9a8'; for (let k = 0; k < 8; k++) g.fillRect(sx + 26 + k * 33, sy - 54, 12, 18);
  g.fillStyle = '#b8553e'; g.fillRect(sx + 125, sy - 150, 50, 80); g.fillStyle = '#7a3a2e'; g.beginPath(); g.moveTo(sx + 118, sy - 150); g.lineTo(sx + 150, sy - 190); g.lineTo(sx + 182, sy - 150); g.fill();
  g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(sx + 150, sy - 120, 15, 0, 7); g.fill(); g.strokeStyle = '#3d2b3f'; g.lineWidth = 3; g.beginPath(); g.moveTo(sx + 150, sy - 120); g.lineTo(sx + 150, sy - 131); g.moveTo(sx + 150, sy - 120); g.lineTo(sx + 158, sy - 118); g.stroke();
  const cols = ['#c4452f', '#2b63d9', '#2f9e44', '#f2c443', '#e8854a', '#f6f1e6']; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { g.fillStyle = cols[(a + b * 2) % 6]; g.fillRect(sx + 136 + a * 10, sy - 222 + b * 10, 9, 9); }
  g.fillStyle = '#7fb36a'; g.fillRect(0, h * 0.62, w, h * 0.38);   // bãi cỏ sân nhà
  g.strokeStyle = '#6aa058'; g.lineWidth = 2; for (let k = 0; k < 60; k++) { const x = (k * 97) % w, y = h * 0.66 + ((k * 53) % 160); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - 8); g.stroke(); }
  g.fillStyle = '#e2d2b4'; g.beginPath(); g.moveTo(w * 0.47, h); g.lineTo(w * 0.53, h); g.lineTo(w * 0.51, h * 0.66); g.lineTo(w * 0.49, h * 0.66); g.fill();   // lối lát đá ra cổng
  g.fillStyle = '#f7efdc'; for (let x = 0; x < w; x += 22) g.fillRect(x, h * 0.6, 8, 40); g.fillRect(0, h * 0.62, w, 6); g.fillRect(0, h * 0.655, w, 6);   // hàng rào trắng
  for (const [x, s] of [[90, 1.2], [250, 0.9], [790, 1.1], [950, 1.3]]) { g.fillStyle = '#6b4a2e'; g.fillRect(x - 6, h * 0.6 - 50 * s, 12, 60 * s); g.fillStyle = '#3f7a4a'; g.beginPath(); g.arc(x, h * 0.6 - 70 * s, 46 * s, 0, 7); g.fill(); g.fillStyle = '#5b8f3a'; g.beginPath(); g.arc(x - 14 * s, h * 0.6 - 84 * s, 26 * s, 0, 7); g.fill(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = ['#f7d6dc', '#f2c443', '#ffffff', '#c4452f'][k % 4]; g.beginPath(); g.arc((k * 131) % w, h * 0.7 + ((k * 71) % 130), 4, 0, 7); g.fill(); }
  YARD = new THREE.CanvasTexture(c); YARD.colorSpace = THREE.SRGBColorSpace; YARD.anisotropy = 4; YARD.userData.shared = true; return YARD;
}

function* home(K, ctx, i) {
  const { DB, WB, GL, CB, A } = K, s = i % 2 ? -1 : 1, X = x => x * s, ry = a => a * s;   // nhà lẻ: lật bố cục trái ↔ phải
  const wall = SH(...WALLS[i % WALLS.length]), soft = PH(SOFT[i % SOFT.length]), soft2 = PH(SOFT[(i + 2) % SOFT.length]), x0 = -W / 2, x1 = W / 2, rug = RUGS[i % RUGS.length];
  const SX = X(x0 + 0.15 + STW / 2), SIN = X(x0 + 0.15 + STW);   // tâm thang · mép trong thang (lan can)
  // ---------- vỏ phòng tầng 1 ----------
  K.floor(x0, -D, x1, 0, 0, i % 3 ? 'wood_floor' : 'herringbone_parquet', 1.618); K.floor(-1.1, 0, 1.1, 2.4, 0, C.stone);   // bậc cửa ngoài
  K.wall(x0, -D, x1, -D, { h: H, col: wall }); K.wall(x0, -D, x0, 0, { h: H, col: wall }); K.wall(x1, -D, x1, 0, { h: H, col: wall });
  K.wall(x0, 0, x1, 0, { h: H, col: wall, gaps: [[-DOOR / 2, DOOR / 2, 2.3]] });
  DB.box(W, 0.9, 0.05, 0, 0, -D + 0.17, SH('wood', 0.92)); DB.box(W, 0.06, 0.08, 0, 0.9, -D + 0.18, C.woodD);                       // ốp gỗ chân tường sau
  K.ceiling(x0, -D, x1, 0, H, C.wallL, 0);
  { const a = Math.min(X(x0 + 0.15 + STW + 0.05), X(x1)), b = Math.max(X(x0 + 0.15 + STW + 0.05), X(x1)); for (let z = -D + 1.6; z < -0.4; z += 1.6) WB.box(b - a, 0.2, 0.22, (a + b) / 2, H - 0.2, z, C.woodD); }   // dầm gỗ trần (chừa ô thang) — lớp tường cắt: không che người chơi
  for (const [x, z] of [[-3.0, -5.2], [3.6, -5.2], [-2.4, -2.2], [3.6, -2.2]]) { CB.cyl(0.015, 0.015, 0.7, X(x), H - 0.9, z, C.iron, 4); CB.cone(0.34, 0.26, X(x), H - 1.1, z, soft2, 8); GL.ball(0.11, X(x), H - 1.16, z, C.lamp); K.halo(X(x), H - 1.2, z, 0.6); }   // đèn thả chao màu + quầng
  // cửa sổ: 2 bên cửa chính (mặt tiền) + 2 tường hồi + tường sau; rèm 2 bên; vệt nắng xiên qua từng ô
  const curtain = (x, z, a, w, h, y) => { for (const k of [-1, 1]) WB.group(x, y, z, a, () => { WB.box(0.34, h + 0.3, 0.06, k * (w / 2 + 0.2), -0.1, 0.12, soft); }); WB.group(x, y, z, a, () => WB.cyl(0.03, 0.03, w + 0.9, 0, h + 0.22, 0.14, C.brass, 6, 0, 0, Math.PI / 2)); };
  for (const x of [-3.9, 3.9]) { K.window(x, -0.16, Math.PI, 1.6, 1.5, 1.0, false); curtain(x, -0.16, Math.PI, 1.6, 1.5, 1.0); K.sunWin(x, 1.0, -0.16, 0, -1, 1.6, 1.5); }
  for (const z of [-2.4, -5.8]) { K.window(x0 + 0.16, z, Math.PI / 2, 1.3, 1.5, 1.0, false); K.window(x1 - 0.16, z, -Math.PI / 2, 1.3, 1.5, 1.0, false); K.sunWin(x0 + 0.16, 1.0, z, 1, 0, 1.3, 1.5); K.sunWin(x1 - 0.16, 1.0, z, -1, 0, 1.3, 1.5); }
  K.window(X(4.4), -D + 0.16, 0, 1.3, 1.3, 1.25, false); K.sunWin(X(4.4), 1.25, -D + 0.16, 0, 1, 1.3, 1.3);
  A.add(256, 64, plate('🚪 Ra sân', C.teal), 1.1, 0, 2.72, -0.17, Math.PI);
  K.light(X(-3.3), 1.2, -6.6, '#ffb070', 1.4, 7.5); K.light(X(3.4), 2.6, -4.0, '#ffe0b0', 0.9, 9);   // lửa lò sưởi · đèn bếp
  yield;

  // ---------- CẦU THANG lên gác (dọc tường trái khi s = 1) ----------
  K.stairs(SX, SZ0, 0, -1, NST, RISE, RUN, STW, 0, SH('wood', 1.12), C.woodD);
  { const zt = SZ0 - NST * RUN; K.deck(X(x0 + 0.15), zt, SIN, -D + 0.15, FY); DB.box(STW, 0.3, -D + 0.15 - zt + 0.02, SX, FY - 0.3, (zt - D + 0.15) / 2, C.woodD); }   // chiếu nghỉ trên
  K.rail(SIN, SZ0 + 0.05, SIN, SZ0 - NST * RUN, 0.2, FY, C.woodD, 0.95);
  DB.box(0.12, 1.15, 0.12, SIN, 0, SZ0 + 0.05, C.woodD); DB.ball(0.09, SIN, 1.2, SZ0 + 0.05, C.brass);                                  // trụ đầu cầu thang
  for (let k = 0; k < 3; k++) { const z = -1.9 - k * 1.8, y = 1.6 + (SZ0 - z) / RUN * RISE; K.paint(X(x0 + 0.17), y, z, ry(Math.PI / 2), 0.9 - k * 0.1, i * 3 + k + 1, (i + k) % 4); }   // tranh vẽ tay dọc thang
  A.add(256, 64, plate('⬆ Lên gác', '#2c6455'), 0.9, SX, 2.2, SZ0 + 0.35, 0);
  yield;

  // ---------- PHÒNG KHÁCH (sau, bên trái) ----------
  const fx = X(-3.3), fz = -D + 0.45;   // lò sưởi gạch ở tường sau
  DB.box(2.0, 1.5, 0.6, fx, 0, fz, C.roof); DB.box(2.3, 0.14, 0.75, fx, 1.5, fz, C.stoneL); DB.box(1.3, H - 1.64, 0.5, fx, 1.64, fz - 0.05, SH('roof', 0.9)); DB.box(1.1, 0.95, 0.1, fx, 0.05, fz + 0.27, C.ink);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) DB.box(0.44, 0.03, 0.02, fx - 0.75 + c * 0.5 + (r % 2) * 0.12, 0.3 * r + 0.28, fz + 0.31, C.stoneL);   // mạch vữa
  for (const [dx, hh] of [[-0.25, 0.42], [0, 0.6], [0.24, 0.36]]) GL.cone(0.16, hh, fx + dx, 0.12, fz + 0.3, dx ? PH('rubikO') : PH('rubikY'), 5);                // lửa
  K.halo(fx, 0.5, fz + 0.45, 0.9);
  DB.cyl(0.07, 0.07, 0.9, fx, 0.1, fz + 0.3, C.woodD, 5, 0, 0, Math.PI / 2); K.solid(fx, fz, 2.3, 0.8, H);
  for (const [dx, col] of [[-0.7, C.R], [-0.2, C.brass], [0.5, C.G]]) DB.box(0.16, 0.24, 0.12, fx + dx, 1.64, fz + 0.1, col);                                     // đồ trên bệ lò
  DB.push(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16), C.wallL, fx, 2.45, fz + 0.22, 0, Math.PI / 2); DB.box(0.03, 0.17, 0.03, fx, 2.45, fz + 0.26, C.ink); DB.box(0.12, 0.03, 0.03, fx + 0.06, 2.45, fz + 0.26, C.ink);   // đồng hồ trên ống khói
  K.rug(fx, -4.6, 2.6, 2.6 / PHI, rugPhi(...rug));
  K.kit('furn_couch', fx, -3.2, 0.62, Math.PI); K.solid(fx, -3.2, 2.2, 1.0, 0.8);                                                      // ghế dài quay vào lò sưởi
  K.kit('furn_table_low', fx, -4.7, 0.6); K.solid(fx, -4.7, 1.0, 0.7, 0.45);
  DB.cyl(0.1, 0.12, 0.04, fx + 0.2, 0.42, -4.7, C.Wt, 10); DB.cyl(0.05, 0.04, 0.09, fx - 0.25, 0.42, -4.65, C.R, 8);                    // đĩa + cốc trên bàn
  K.kit('furn_armchair', X(-1.2), -5.5, 0.55, ry(-0.9)); K.solid(X(-1.2), -5.5, 0.9, 0.9, 0.8);
  K.kit('furn_lamp', X(-1.0), -6.9, 0.7); K.halo(X(-1.0), 1.35, -6.9, 0.5);
  K.bookcase(X(0.6), -D + 0.4, 0, 1.6, 2.2, 0, i + 3); K.solid(X(0.6), -D + 0.2, 1.7, 0.5, 2.3);
  K.plant(X(-4.75), -D + 0.5, 1.1); K.plant(X(-1.9), -D + 0.5, 0.8, 0, C.Wt);
  if (NOEL.on) {   // cây thông Noel nhỏ + quà (mùa Giáng sinh) — góc đọc phía trước
    const tx = X(-4.6), tz = -2.7; DB.cyl(0.08, 0.1, 0.4, tx, 0, tz, C.woodD, 6);
    for (let k = 0; k < 4; k++) DB.cone(0.62 - k * 0.13, 0.62, tx, 0.3 + k * 0.38, tz, k % 2 ? C.leaf : C.leafD, 7);
    for (let k = 0; k < FIB[6]; k++) { const a = k * 2.4, t = k / FIB[6], r = 0.56 * (1 - t * 0.85); GL.ball(0.05, tx + Math.cos(a) * r, 0.5 + t * 1.5, tz + Math.sin(a) * r, [C.R, C.Y, C.B, C.G, C.O][k % 5]); }
    GL.ball(0.1, tx, 2.16, tz, C.Y); K.halo(tx, 1.3, tz, 1.0); DB.box(0.34, 0.26, 0.3, tx + 0.7 * s, 0, tz + 0.1, C.R); DB.box(0.26, 0.2, 0.26, tx + 0.6 * s, 0, tz - 0.4, C.B); K.solid(tx, tz, 0.9, 0.9, 1.9);
  }
  yield;

  // ---------- BẾP + BÀN ĂN (sau, bên phải) ----------
  const kz = -D + 0.5;
  DB.box(4.4, 0.9, 0.7, X(3.9), 0, kz, SH('wood', 1.08)); DB.box(4.5, 0.06, 0.8, X(3.9), 0.9, kz, C.stoneL); K.solid(X(3.9), kz, 4.5, 0.8, 1.0);            // quầy bếp
  for (let k = 0; k < 4; k++) DB.box(0.04, 0.5, 0.02, X(2.2 + k * 1.1), 0.25, kz + 0.36, C.brass);                                                             // tay nắm tủ
  for (let k = 0; k < 9; k++) DB.box(0.48, 0.48, 0.02, X(2.0 + k * 0.5), 0.98 + (k % 2) * 0.01, -D + 0.16, k % 2 ? C.Wt : PH('glass'));                           // gạch men ốp bếp
  DB.box(0.9, 0.05, 0.6, X(2.6), 0.96, kz, C.ink); for (const dx of [-0.2, 0.2]) DB.cyl(0.12, 0.12, 0.02, X(2.6) + dx, 1.01, kz, C.ironL, 10);                // bếp 2 lò
  DB.cyl(0.17, 0.15, 0.2, X(2.4), 1.03, kz, C.R, 10); DB.box(0.3, 0.03, 0.04, X(2.4) + 0.3 * s, 1.14, kz, C.ink);                                              // nồi
  DB.box(0.7, 0.03, 0.5, X(4.4), 0.94, kz, C.ironL); DB.cyl(0.02, 0.02, 0.3, X(4.4), 0.96, kz - 0.2, C.ironL, 5);                                              // bồn rửa + vòi
  for (let k = 0; k < 3; k++) DB.cyl(0.05, 0.05, 0.16 + k * 0.04, X(3.3 + k * 0.16), 0.96, kz - 0.22, [C.O, C.G, C.Y][k], 6);                                // lọ gia vị
  DB.box(0.9, 1.9, 0.8, X(5.95), 0, kz + 0.05, C.wallL); DB.box(0.04, 0.6, 0.04, X(5.95) - 0.36 * s, 1.0, kz + 0.47, C.ironL); K.solid(X(5.95), kz, 1.0, 0.9, 1.9);   // tủ lạnh
  for (let k = 0; k < 4; k++) DB.box(0.12, 0.12, 0.02, X(5.75 + (k % 2) * 0.3), 1.3 + (k >> 1) * 0.25, kz + 0.46, [C.R, C.Y, C.B, C.G][k]);                    // nam châm/tranh con vẽ trên tủ lạnh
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
  DB.cyl(0.02, 0.02, 0.4, dxk + 0.45 * s, 0.78, dzk + 0.15, C.ink, 5); DB.cone(0.14, 0.14, dxk + 0.45 * s, 1.16, dzk + 0.15, C.G, 8); GL.ball(0.05, dxk + 0.45 * s, 1.15, dzk + 0.15, C.lamp); K.halo(dxk + 0.45 * s, 1.1, dzk + 0.15, 0.4);   // đèn bàn
  DB.cyl(0.03, 0.06, 0.1, dxk - 0.4 * s, 0.78, dzk + 0.12, C.woodD, 6); DB.push(new THREE.SphereGeometry(0.15, 10, 8), C.B, dxk - 0.4 * s, 1.02, dzk + 0.12);                                    // địa cầu
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) DB.box(0.058, 0.058, 0.058, dxk - 0.06 + a * 0.062, 0.78 + b * 0.062, dzk - 0.1, [C.R, C.Y, C.B, C.G, C.O, C.Wt][(a + b * 2 + i) % 6]);   // khối Rubik
  DB.box(0.3, 0.02, 0.22, dxk + 0.05 * s, 0.79, dzk + 0.18, C.paper);
  K.bookcase(X(6.5 - 0.45), -2.9, ry(-Math.PI / 2), 1.4, 1.5, 0, i + 7); K.solid(X(6.25), -2.9, 0.5, 1.5, 1.6);
  A.add(256, 128, plate('Góc học tập · ' + sj[1], PH('rubikB')), 1.3, X(6.5 - 0.17), 2.35, -1.1, ry(-Math.PI / 2));
  K.spot(dxk, dzk - 0.9, 0, 1.4, `${sj[2]} Ngồi học bài (${sj[1]})`, () => ctx.learn && ctx.learn.askSet({ s: sj[0], n: 3, need: 2, title: 'Góc học tập · ' + sj[1], ava: sj[2] }).then(r => { if (r.ok) { ctx.reward && ctx.reward(2, 'Học bài ở nhà'); ctx.toast && ctx.toast('📚 Chăm học quá! +2 ⭐', 2400); } }));
  // ---------- GÓC ĐỌC (trước, bên trái cửa, cạnh chân thang — cách mép cửa ≥ 1,8 m) ----------
  K.kit('furn_armchair', X(-3.4), -1.3, 0.5, ry(Math.PI * 0.8)); K.solid(X(-3.4), -1.3, 0.85, 0.85, 0.8);
  DB.box(0.6, 0.42, 0.42, X(-2.1), 0, -2.4, C.wood); for (let k = 0; k < 3; k++) DB.box(0.2, 0.22 + k * 0.03, 0.16, X(-2.3 + k * 0.21), 0.42, -2.4, [C.Y, C.R, C.B][k]); K.solid(X(-2.1), -2.4, 0.6, 0.42, 0.8);   // hộp đồ chơi + khối
  K.rug(X(-3.6), -1.6, 1.6, 1.0, rugPhi(rug[1], rug[0], rug[2]));
  yield;
  yield* upstairs(K, ctx, i, { s, X, ry, wall, soft, soft2, rug });
}

// ===================== TẦNG 2 (gác) =====================
function* upstairs(K0, ctx, i, o) {
  const { s, X, ry, wall, soft, soft2, rug } = o, x0 = -W / 2, x1 = W / 2;
  const g2 = new THREE.Group(); g2.name = 'home-up-' + i; g2.position.set(K0.g.position.x, K0.g.position.y + FY, K0.g.position.z);
  const K = roomKit(ctx, g2, 'pk-home-up-' + i), { DB, GL, CB, A } = K; K.rotSun = K0.rotSun;
  const SIN = X(x0 + 0.15 + STW), zt = SZ0 - NST * RUN, BX0 = X(1.4), BX1 = X(4.6), BD = 1.6, BG = [X(2.4), X(3.6)];   // ban công lệch phải (xa ô ra của cửa chính)
  // sàn gác (chừa ô thang), tường ngoài trùng tường tầng 1 (va chạm riêng cho người ở trên), trần
  { const a = Math.min(SIN, X(x1)), b = Math.max(SIN, X(x1)); K.floor(a, -D, b, 0, 0, 'wood_floor', 1.618); K.floor(Math.min(X(x0), SIN), SZ0, Math.max(X(x0), SIN), 0, 0, 'wood_floor', 1.618); }   // + dải trên chân thang
  K.wall(x0, -D, x1, -D, { h: H, col: wall, collide: true }); K.wall(x0, -D, x0, 0, { h: H, col: wall, collide: true }); K.wall(x1, -D, x1, 0, { h: H, col: wall, collide: true });
  K.wall(x0, 0, x1, 0, { h: H, col: wall, collide: true, gaps: [[Math.min(...BG), Math.max(...BG), 2.2]] });
  K.ceiling(x0, -D, x1, 0, H, C.wallL, 0);
  for (const x of [-2.6, 2.6]) K.WB.box(0.22, 0.24, D, X(x), H - 0.24, -D / 2, C.woodD);                                                    // xà dọc
  K.rail(SIN, SZ0 - 0.05, SIN, zt + 0.1, 0, 0, C.woodD, 1.0); K.rail(X(x0 + 0.2), SZ0 - 0.05, SIN, SZ0 - 0.05, 0, 0, C.woodD, 1.0);                     // lan can ô thang
  for (const x of [-3.6, 3.0]) { CB.cyl(0.015, 0.015, 0.6, X(x), H - 0.8, -4.2, C.iron, 4); CB.cone(0.3, 0.24, X(x), H - 1.0, -4.2, soft, 8); GL.ball(0.1, X(x), H - 1.05, -4.2, C.lamp); K.halo(X(x), H - 1.1, -4.2, 0.55); }
  for (const z of [-2.4, -5.8]) { K.window(x1 - 0.16, z, -Math.PI / 2, 1.3, 1.4, 0.9, false); K.sunWin(x1 - 0.16, 0.9, z, -1, 0, 1.3, 1.4); }
  K.window(x0 + 0.16, -4.2, Math.PI / 2, 1.0, 1.2, 1.1, true); K.window(X(-1.2), -D + 0.16, 0, 1.3, 1.3, 1.0, false); K.sunWin(X(-1.2), 1.0, -D + 0.16, 0, 1, 1.3, 1.3);
  K.light(X(1.6), 2.4, -4.0, '#ffe2b8', 0.9, 9);
  yield;
  // ---------- PHÒNG NGỦ trẻ em (sau, bên phải) ----------
  const bx = X(3.0), bz = -6.7;
  DB.box(1.5, 0.34, 2.1, bx, 0, bz, C.woodD); DB.box(1.4, 0.2, 2.0, bx, 0.34, bz, C.paper); DB.box(1.44, 0.08, 1.35, bx, 0.52, bz + 0.3, soft);   // giường + chăn
  DB.box(1.5, 1.0, 0.12, bx, 0, bz - 1.05, C.woodD); DB.box(0.7, 0.12, 0.42, bx, 0.54, bz - 0.72, C.wallL);                                       // đầu giường + gối
  for (let k = 0; k < 5; k++) DB.ball(0.05, bx - 0.55 + k * 0.27, 0.62, bz + 0.1, [C.Y, C.Wt][k % 2]);                                          // sao trên chăn
  K.solid(bx, bz, 1.6, 2.2, 0.6);
  DB.box(0.5, 0.55, 0.45, X(4.25), 0, bz - 0.7, C.wood); GL.ball(0.11, X(4.25), 0.86, bz - 0.7, C.lamp); DB.cyl(0.03, 0.05, 0.22, X(4.25), 0.55, bz - 0.7, C.brass, 6); K.halo(X(4.25), 0.86, bz - 0.7, 0.45);   // tủ đầu giường + đèn ngủ
  DB.box(1.2, 2.2, 0.6, X(5.75), 0, -4.4, SH('wood', 1.1)); DB.box(0.02, 2.0, 0.02, X(5.75), 0.1, -4.09, C.woodD); for (const dz of [-0.12, 0.12]) DB.box(0.03, 0.25, 0.04, X(5.75) + dz, 1.0, -4.08, C.brass); K.solid(X(5.75), -4.4, 1.2, 0.6, 2.2);   // tủ áo
  A.add(256, 158, (g, w, h) => { g.fillStyle = '#f7efdc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b63d9'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); const cols = ['#c4452f', '#f2c443', '#2f9e44', '#2b63d9', '#e8854a']; for (let k = 0; k < 5; k++) { g.strokeStyle = cols[k]; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h * 0.95, 110 - k * 14, Math.PI, 0); g.stroke(); } g.fillStyle = '#3d2b3f'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('Bé vẽ: cầu vồng', w / 2, 30); }, 0.9, bx, 1.75, -D + 0.18, 0);   // tranh bé vẽ trên đầu giường
  // ngựa gỗ + gấu bông + tàu hoả gỗ
  { const hx = X(1.4), hz = -6.6; for (const k of [-1, 1]) DB.push(new THREE.TorusGeometry(0.42, 0.035, 4, 12, Math.PI), C.woodD, hx + k * 0.18, 0.0, hz, Math.PI / 2, 0, Math.PI); DB.box(0.24, 0.24, 0.7, hx, 0.36, hz, PH('rubikO')); DB.box(0.2, 0.36, 0.2, hx, 0.5, hz - 0.33, PH('rubikO')); DB.box(0.18, 0.16, 0.26, hx, 0.8, hz - 0.42, PH('rubikO')); DB.box(0.04, 0.2, 0.3, hx, 0.66, hz - 0.3, C.woodD); }
  { const tx = X(4.5), tz = -5.2; DB.ball(0.2, tx, 0.2, tz, C.wood, 1, 0.95, 0.85); DB.ball(0.14, tx, 0.5, tz, C.wood); for (const k of [-1, 1]) DB.ball(0.055, tx + k * 0.1, 0.62, tz, C.woodD); DB.ball(0.05, tx, 0.47, tz + 0.12, C.paper); }
  for (let k = 0; k < 4; k++) { DB.box(0.28, 0.18, 0.16, X(0.4 + k * 0.32), 0, -2.2, [C.R, C.B, C.Y, C.G][k]); for (const dz of [-0.07, 0.07]) DB.cyl(0.05, 0.05, 0.02, X(0.32 + k * 0.32), 0.04, -2.2 + dz, C.ink, 8, 0, 0, Math.PI / 2); }   // tàu hoả gỗ
  K.spot(bx - 1.1 * s, bz + 0.4, 0, 1.3, '🛏 Nghỉ một chút', () => { ctx.toast && ctx.toast('😴 Ngủ đủ 9–11 tiếng mỗi đêm giúp học sinh tiểu học nhớ bài và cao lớn hơn.', 5000); });
  yield;
  // ---------- GÓC CHƠI (sau, bên trái — cạnh chiếu nghỉ, chừa lối 1,2 m) ----------
  K.rug(X(-2.6), -5.0, 2.4, 2.4 / PHI, rugPhi(...rug));
  { const tx = X(-2.2), tz = -5.4; DB.cone(0.9, 1.6, tx, 0, tz, soft2, 6); DB.box(0.5, 0.9, 0.02, tx, 0, tz + 0.66, PH('ink')); GL.ball(0.04, tx, 1.62, tz, C.Y); K.solid(tx, tz, 1.4, 1.4, 1.5); }   // lều chơi
  K.bookcase(X(-0.4), -D + 0.4, 0, 1.4, 1.4, 0, i + 11); K.solid(X(-0.4), -D + 0.2, 1.5, 0.5, 1.5);
  for (let k = 0; k < 4; k++) DB.ball(0.09, X(-0.9 + k * 0.33), 1.52, -D + 0.25, [C.R, C.B, C.Y, C.G][k]);                                         // bóng trên kệ
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) DB.box(0.09, 0.09, 0.09, X(-3.4) + a * 0.095, 0.035 + b * 0.095, -4.4, [C.R, C.Y, C.B, C.G, C.O, C.Wt][(a * 2 + b + i) % 6]);   // Rubik to trên thảm
  K.plant(X(-4.4), -0.6, 1.0); K.plant(X(1.0), -0.5, 0.8, 0, C.Wt);
  for (const [x, z, c] of [[5.0, -1.4, soft], [5.6, -2.5, soft2]]) { DB.ball(0.5, X(x), 0.3, z, c, 1.1, 0.6, 1.1); DB.ball(0.36, X(x) + 0.15 * s, 0.62, z - 0.2, c, 1, 0.7, 0.8); K.solid(X(x), z, 1.0, 1.0, 0.7); }   // ghế lười
  K.bookcase(X(6.5 - 0.45), -0.95, ry(-Math.PI / 2), 1.1, 0.8, 0, i + 13);
  K.rug(X(4.8), -1.9, 2.2, 1.4, rugPhi(rug[2], rug[0], rug[1]));
  K.spot(X(-3.2), -4.6, 0, 1.4, '🧩 Xếp Rubik: đếm mặt và màu', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 1, title: 'Góc chơi · khối Rubik', ava: '🧩' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Góc chơi'); ctx.toast && ctx.toast('🧩 Giỏi quá! +1 ⭐', 2200); } }));
  yield;
  // ---------- BAN CÔNG nhìn ra sân ----------
  const bxa = Math.min(BX0, BX1), bxb = Math.max(BX0, BX1);
  K.floor(bxa, 0, bxb, BD, 0, C.stoneL); DB.box(bxb - bxa + 0.2, 0.25, BD + 0.1, (bxa + bxb) / 2, -0.55, BD / 2, C.base);
  K.rail(bxa, 0.15, bxa, BD, 0, 0, C.wallL, 1.0); K.rail(bxb, 0.15, bxb, BD, 0, 0, C.wallL, 1.0); K.rail(bxa, BD, bxb, BD, 0, 0, C.wallL, 1.0);
  for (const x of [bxa + 0.35, bxb - 0.35]) { DB.box(0.5, 0.26, 0.2, x, 1.0, BD + 0.05, C.roof); for (let k = 0; k < 4; k++) DB.ball(0.07, x - 0.18 + k * 0.12, 1.32, BD + 0.05, [C.R, PH('flowerPink'), C.Y, C.Wt][k]); }   // chậu hoa treo lan can
  K.kit('furn_chair_wood', (bxa + bxb) / 2 + 0.6 * s, 0.7, 0.55, ry(Math.PI));
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshBasicMaterial({ map: yardTex(), fog: false })); m.position.set((bxa + bxb) / 2 - g2.position.x * 0, 3.2, 9.5); m.rotation.y = Math.PI; m.name = 'home-yard-view'; m.visible = false; m.userData.noCollide = m.userData.noCamOcc = true; m.position.add(g2.position); ctx.scene.add(m); K.yard = m;
    const day = new THREE.Color('#ffffff'), night = new THREE.Color('#3c4270'); K.onTick(() => { const S = ctx.sky && ctx.sky.state; m.material.color.copy(day).lerp(night, Math.min(1, (S && S.night) || 0)); }); }
  K.spot((bxa + bxb) / 2, BD - 0.5, 0, 1.3, '🌤 Ngắm trời từ ban công (Khoa học)', () => ctx.learn && ctx.learn.askSet({ s: 'kh', n: 2, need: 1, title: 'Ban công · ngắm trời', ava: '🌤' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Ngắm trời'); ctx.toast && ctx.toast('🌤 Nhà khoa học nhí! +1 ⭐', 2200); } }));
  A.add(256, 64, plate('⬇ Xuống nhà', '#2c6455'), 0.9, X(x0 + 0.17), 2.2, zt + 0.6, ry(Math.PI / 2));
  yield;

  // gắn gác vào túi: dựng/dỡ/nhịp cùng tầng 1; gác chỉ hiện với camera khi người chơi lên gần sàn gác
  const f0 = K0.finish, u0 = K0.unlink, t0 = K0.tick, yard = K.yard;
  K0.finish = op => { const p = K.finish({ wallCollide: false }); ctx.scene.remove(yard); yard.visible = true; K0.g.add(g2); g2.position.set(0, FY, 0); yard.position.sub(K0.g.position).sub(g2.position); g2.add(yard); for (const sp of K.spots) K0.spots.push(sp); return Promise.all([f0(op), p]); };
  K0.unlink = () => { K.unlink(); u0(); };
  let shown = null; const show = v => { if (v === shown) return; shown = v; g2.traverse(ob => ob.layers.set(v ? 0 : 1)); };
  K0.tick = () => { t0(); K.tick(); show(ctx.player.pos.y - K0.g.position.y > FY - 0.9); };
}

// đăng ký 13 nhà theo lô đất thật; gốc túi: biển bắc xa, cách nhau 55 m (Fibonacci)
export function createHomeInteriors(ctx) {
  const P = ctx.pockets || createPockets(ctx); let done = false;
  return { update() {
    if (done || !HOUSE_LOTS.some(L => L.house)) return; done = true;
    HOUSE_LOTS.forEach((L, i) => { if (!L.house) return;
      const [x, z] = lotToWorld(L, 0, HOUSE_V1 + 0.25), who = L.house.name || L.house.owner || ('số ' + (i + 1));
      P.add({ id: 'home-' + i, name: 'Nhà ' + who, icon: '🏠', hint: '🔥 lò sưởi · 🍳 bếp · 📚 góc học · ⬆ gác: 🛏 phòng ngủ · 🧩 góc chơi · 🌤 ban công', door: { x, z, ry: L.ry }, origin: [-360 + i * 55, -900],
        spawn: [0, -KEEP, 0], exit: [0, 1.5, 0.9], wallCollide: false, rotSun: -L.ry, void: [W + 34, 15, D + 34, 0, -D / 2], build: (K, c) => home(K, c, i) }); });
  } };
}
export const HOME = { W, D, H, FY, DOOR, KEEP, PHI };
