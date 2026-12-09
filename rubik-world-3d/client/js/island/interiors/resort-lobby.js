// interiors/resort-lobby.js — SẢNH + QUẦY BAR RESORT BIỂN XANH (zone-extra.js: khách sạn bậc thang kính, sảnh đón tròn phía đông).
// Cửa = mặt đông sảnh tròn (tìm theo hộp va chạm khách sạn 11 × 45 m mà zone-extra.js đẩy vào ctx.boxes — không cần sửa file đó).
// Phòng 21 × 13 m (≈ φ), trần mái lá dốc 5,5 m có xà tre, quạt trần quay, sàn gỗ; quầy lễ tân gỗ + chuông, quầy bar nước dừa – sinh tố
// có ghế đẩu mây, ghế mây + bàn thấp, dừa cảnh, cửa kính lớn nhìn ra biển (tranh nền biển – bãi cát, đổi màu theo giờ), đèn lồng mây.
// Học: chào khách bằng tiếng Anh (Tiếng Anh), tính tiền nước (Toán).
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, rugPhi } from './build.js';
import { Batch } from '../decor.js';

const W = 21, D = 13, H = 5.5, x0 = -W / 2, x1 = W / 2;
let SEA = null;
function seaTex() {
  if (SEA) return SEA;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384; const g = c.getContext('2d'), w = 1024, h = 384;
  const sk = g.createLinearGradient(0, 0, 0, h * 0.5); sk.addColorStop(0, '#6fc0ea'); sk.addColorStop(1, '#e8f6f6'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff9'; for (const [x, y] of [[140, 60], [520, 40], [860, 80]]) for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + j * 24, y + (j % 2) * 6, 30, 12, 0, 0, 7); g.fill(); }
  const se = g.createLinearGradient(0, h * 0.48, 0, h * 0.72); se.addColorStop(0, '#2f8fbf'); se.addColorStop(1, '#6fd0d8'); g.fillStyle = se; g.fillRect(0, h * 0.48, w, h * 0.24);
  g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; for (let k = 0; k < 30; k++) { const x = (k * 113) % w, y = h * (0.52 + (k % 7) * 0.025); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y); g.stroke(); }
  g.fillStyle = '#f2dcae'; g.beginPath(); g.moveTo(0, h * 0.72); for (let x = 0; x <= w; x += 64) g.lineTo(x, h * 0.71 + Math.sin(x / 90) * 6); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  for (const x of [120, 900]) { g.strokeStyle = '#7a5a3a'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 20, h * 0.6, x + 50, h * 0.42); g.stroke(); g.fillStyle = '#3f8a4a'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.beginPath(); g.ellipse(x + 50 + Math.cos(a) * 34, h * 0.42 + Math.sin(a) * 12, 40, 10, a, 0, 7); g.fill(); } }
  g.fillStyle = '#f7efdc'; g.beginPath(); g.moveTo(600, h * 0.5); g.lineTo(600, h * 0.36); g.lineTo(632, h * 0.5); g.fill(); g.fillStyle = '#c4452f'; g.fillRect(588, h * 0.5, 50, 6);   // thuyền buồm
  SEA = new THREE.CanvasTexture(c); SEA.colorSpace = THREE.SRGBColorSpace; SEA.anisotropy = 4; SEA.userData.shared = true; return SEA;
}

export function* buildResortLobby(K, ctx) {
  const { DB, GL, A, CB, WB } = K, wall = '#f4f1e8', thatch = SH('wood', 1.3), thatchD = SH('wood', 1.05), rattan = SH('wood', 1.45);
  K.floor(x0, -D, x1, 0, 0, 'wood_floor', 1.618); K.floor(-1.1, 0, 1.1, 2.4, 0, C.stone);
  K.wall(x0, -D, x0, 0, { h: H, col: wall }); K.wall(x1, -D, x1, 0, { h: H, col: wall });
  K.wall(x0, 0, x1, 0, { h: H, col: wall, gaps: [[-0.8, 0.8, 2.6]] });
  // tường sau = mặt kính lớn nhìn ra biển (thấp 0,6 m + khung gỗ) + tranh nền biển phía ngoài
  K.wall(x0, -D, x1, -D, { h: 0.6, col: wall, cornice: false }); K.box(x0, -D - 0.2, x1, -D + 0.2, H);
  for (let x = x0; x <= x1 + 0.01; x += W / 8) WB.box(0.14, H - 0.6, 0.16, x, 0.6, -D, C.woodD); WB.box(W, 0.16, 0.2, 0, 0.6, -D, C.woodD); WB.box(W, 0.2, 0.2, 0, H - 0.2, -D, C.woodD);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 15), new THREE.MeshBasicMaterial({ map: seaTex(), fog: false })); m.position.set(0, 2.4, -D - 9); m.name = 'lobby-sea'; m.userData.noCollide = m.userData.noCamOcc = true; K.g.add(m);
    const day = new THREE.Color('#fff'), night = new THREE.Color('#33406e'); K.onTick(() => { const S = ctx.sky && ctx.sky.state; m.material.color.copy(day).lerp(night, Math.min(1, (S && S.night) || 0)); }); }
  for (let k = 0; k < 6; k++) { const x = x0 + 1.75 + k * 3.5; K.sunWin(x, 0.6, -D + 0.1, 0, 1, 3.2, H - 1.0); }
  // trần mái lá: 2 mái dốc (CB, chỉ thấy từ dưới) + xà tre + dải lá
  K.ceiling(x0, -D, x1, 0, H, thatch, 0);
  for (let z = -D + 1.3; z < -0.5; z += 1.3) { CB.cyl(0.07, 0.07, W, 0, H - 0.25, z, SH('wood', 1.2), 6, 0, 0, Math.PI / 2); }
  for (let x = x0 + 2.6; x < x1 - 1; x += 2.6) CB.box(0.12, 0.18, D, x, H - 0.4, -D / 2, thatchD);
  // quạt trần quay (1 draw call) + đèn lồng mây phát sáng
  { const B = new Batch('fans'), fans = [[-5.2, -4.2], [5.2, -4.2], [0, -8.6]];
    for (const [fx, fz] of fans) { CB.cyl(0.02, 0.02, 0.8, fx, H - 0.8, fz, C.iron, 4); CB.cyl(0.14, 0.14, 0.16, fx, H - 0.95, fz, C.woodD, 8); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; B.box(1.1, 0.02, 0.22, Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6, rattan, a); }
    const proto = B.mesh(K.vmat, false); if (proto) { const geo = proto.geometry; for (const [fx, fz] of fans) { const m = new THREE.Mesh(geo, K.vmat); m.position.set(fx, H - 0.98, fz); m.name = 'lobby-fan'; m.userData.noCollide = m.userData.noCamOcc = true; K.g.add(m); K.onTick(() => { m.rotation.y += 0.05; }); } } }
  for (const [x, z] of [[-8.2, -2.4], [8.2, -2.4], [-2.6, -6.4], [2.6, -6.4]]) { CB.cyl(0.01, 0.01, 1.2, x, H - 1.2, z, C.iron, 3); DB.ball(0.3, x, H - 1.55, z, rattan, 1, 1.25, 1); GL.ball(0.18, x, H - 1.55, z, C.lamp); K.halo(x, H - 1.55, z, 0.8); }
  K.light(-4.0, H - 1.4, -6.0, '#ffdcaa', 1.1, 14); K.light(6.4, 2.6, -9.0, '#ffd0a0', 0.9, 9);
  A.add(1024, 96, plate('RESORT BIỂN XANH · WELCOME', '#1d5c7a', '#ffffff', 'bold 54px Georgia, serif'), 7.0, 0, 3.9, -0.18, Math.PI);
  yield;
  // quầy lễ tân (trái, sau): gỗ + mặt đá + chuông + sổ khách + đồng hồ 3 múi giờ
  const rx = -6.6, rz = -9.4;
  DB.box(4.6, 1.1, 1.0, rx, 0, rz, C.woodD); DB.box(4.8, 0.08, 1.2, rx, 1.1, rz, C.stoneL); for (let k = 0; k < 8; k++) DB.box(0.04, 1.0, 0.02, rx - 2.1 + k * 0.6, 0.05, rz + 0.51, rattan);
  DB.ball(0.07, rx + 1.4, 1.22, rz + 0.2, C.brass); DB.box(0.42, 0.04, 0.3, rx - 0.8, 1.19, rz + 0.15, C.paper); K.solid(rx, rz, 4.8, 1.2, 1.2);
  for (let k = 0; k < 3; k++) { const cx = rx - 1.6 + k * 1.6; DB.push(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), C.wallL, cx, 2.9, -D + 0.2, 0, Math.PI / 2); DB.box(0.03, 0.22, 0.03, cx, 2.92, -D + 0.24, C.ink, 0, 0, -k * 1.4); }
  A.add(256, 64, plate('LỄ TÂN · RECEPTION', '#1d5c7a'), 2.2, rx, 2.2, -D + 0.24, 0); DB.box(2.3, 0.62, 0.06, rx, 1.9, -D + 0.2, C.woodD);
  // quầy bar (phải): quầy cong gỗ, kệ chai nhiều màu, dừa, 5 ghế đẩu mây
  const bx = 6.4, bz = -8.6;
  DB.box(5.2, 1.1, 0.9, bx, 0, bz, SH('wood', 0.95)); DB.box(5.4, 0.08, 1.1, bx, 1.1, bz, C.stoneL); K.solid(bx, bz, 5.4, 1.1, 1.2);
  for (let k = 0; k < 10; k++) DB.box(0.5, 0.04, 0.02, bx - 2.3 + k * 0.5, 0.4 + (k % 2) * 0.3, bz + 0.46, rattan);
  DB.box(5.0, 2.4, 0.35, bx, 0.9, -D + 0.75, C.woodD); for (let j = 0; j < 3; j++) { DB.box(5.0, 0.04, 0.4, bx, 1.4 + j * 0.6, -D + 0.8, C.wood); for (let k = 0; k < 13; k++) DB.cyl(0.05, 0.06, 0.28 + (k % 3) * 0.05, bx - 2.3 + k * 0.38, 1.44 + j * 0.6, -D + 0.85, [C.R, C.Y, C.G, PH('glass'), C.O, PH('flowerPink')][(k + j) % 6], 6); }
  K.box(bx - 2.6, -D, bx + 2.6, -D + 1.0, 3.3);
  for (let k = 0; k < 4; k++) { const x = bx - 1.8 + k * 1.2; DB.ball(0.13, x, 1.26, bz, SH('leafD', 0.9)); DB.cyl(0.015, 0.015, 0.18, x + 0.05, 1.3, bz, C.Wt, 4); }   // dừa có ống hút
  for (let k = 0; k < 5; k++) { const x = bx - 2.0 + k * 1.0, z = bz + 1.1; DB.cyl(0.04, 0.05, 0.72, x, 0, z, C.iron, 6); DB.cyl(0.24, 0.22, 0.12, x, 0.72, z, rattan, 10); }
  A.add(512, 256, chalk(['🥥 Nước dừa: 3 🪙', '🥭 Sinh tố xoài: 4 🪙', '🍓 Sinh tố dâu: 4 🪙', '🍋 Nước chanh: 2 🪙'], 'QUẦY BAR · DRINKS'), 2.6, bx, 3.85, -D + 0.95);
  yield;
  // góc ghế mây: 2 cụm ghế bành + bàn thấp + thảm φ; dừa cảnh, chậu cây lớn
  for (const [cx, cz] of [[-4.0, -4.4], [3.2, -4.4]]) {
    K.rug(cx, cz, 3.2, 3.2 / 1.618, rugPhi('#2c8a9a', '#f2dcae', '#ffffff'));
    DB.cyl(0.55, 0.55, 0.06, cx, 0.42, cz, rattan, 12); DB.cyl(0.08, 0.2, 0.42, cx, 0, cz, C.woodD, 6); K.solid(cx, cz, 1.1, 1.1, 0.5);
    for (const s of [-1, 1]) { const x = cx + s * 1.25; DB.box(0.9, 0.42, 0.85, x, 0, cz, rattan); DB.box(0.12, 0.6, 0.85, x + s * 0.42, 0.42, cz, rattan); for (const e of [-1, 1]) DB.box(0.85, 0.32, 0.1, x, 0.42, cz + e * 0.4, rattan); DB.box(0.75, 0.1, 0.72, x, 0.42, cz, PH('glass')); K.solid(x, cz, 0.95, 0.9, 0.8); }
    DB.cyl(0.16, 0.12, 0.2, cx, 0.48, cz, C.Wt, 8); DB.ball(0.09, cx, 0.7, cz, C.O);
  }
  for (const [x, z, s] of [[x0 + 0.9, -1.0, 1.0], [x1 - 0.9, -1.0, 1.0], [x0 + 0.9, -6.0, 0.9], [0, -11.6, 0.9]]) K.kit('plant_palm_short', x, z, s);
  K.plant(-2.2, -0.9, 1.0); K.plant(2.2, -0.9, 1.0, 0, C.Wt);
  K.spot(rx, rz + 1.4, 0, 1.8, '🛎 Chào khách bằng tiếng Anh (Tiếng Anh)', () => ctx.learn && ctx.learn.askSet({ s: 'ta', n: 2, need: 1, title: 'Lễ tân resort · English', ava: '🛎' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Lễ tân giỏi'); ctx.toast && ctx.toast('🛎 Welcome! Lễ tân nhí! +1 ⭐', 2200); } }));
  K.spot(bx, bz + 1.6, 0, 1.8, '🥥 Tính tiền nước ở quầy bar (Toán)', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 1, title: 'Quầy bar · tính tiền', ava: '🥥' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Tính tiền đúng'); ctx.toast && ctx.toast('🥥 Mời bạn ly nước dừa! +1 ⭐', 2200); } }));
  yield;
}

// cửa: mặt đông sảnh tròn — suy từ hộp va chạm khách sạn (rộng 11 m, dài 45 m, cao ≈ 14,5 m) trong ctx.boxes
export function findResortDoor(ctx) {
  const b = (ctx.boxes || []).find(q => Math.abs(q.x1 - q.x0 - 11) < 0.05 && Math.abs(q.z1 - q.z0 - 45) < 0.05);
  if (!b) return null; const hx = b.x1, cz = (b.z0 + b.z1) / 2, y = b.top - 14.5;
  return { x: hx + 4.8 + 3.6 + 0.3, z: cz, ry: Math.PI / 2, y };
}
export function registerResortLobby(ctx, P, door) {
  P.add({ id: 'resort-lobby', name: 'Sảnh Resort Biển Xanh', icon: '🏝', hint: '🛎 Lễ tân · 🥥 quầy bar nước dừa · ghế mây ngắm biển', door, origin: [-1100, 1040], spawn: [0, -1.6, 0], exit: [0, 1.5, 0.9],
    wallCollide: false, rotSun: -door.ry, void: [W + 60, 25, D + 60, 0, -D / 2 - 8], build: buildResortLobby });
}
