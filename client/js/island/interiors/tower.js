// interiors/tower.js — PHÒNG ĐIỀU KHIỂN trên THÁP SÂN BAY CÁNH DIỀU (aircraft.js: tháp trụ trắng đỏ cạnh sân đỗ).
// Vào từ cửa chân tháp (mặt có đồng hồ) → "thang máy" đưa thẳng lên cabin kính. Cabin tròn bán kính 5,5 m (≈ 3,4·φ), trần 3,4 m,
// 13 ô kính nhìn ra toàn cảnh đường băng (tranh nền vòng 360° vẽ bằng canvas, đổi màu theo giờ), bàn điều khiển vòng cung
// có màn radar phát sáng, ống nhòm, bàn bản đồ, đèn trần + quầng. Học: la bàn & hướng gió (Sử – Địa), tính giờ hạ cánh (Toán).
import * as THREE from 'three';
import { C, SH, PH, plate, chalk } from './build.js';
import { Batch } from '../decor.js';
import { EXTRA, TOWN_Y } from '../layout.js';

const R = 5.5, H = 3.4, N = 13;
let PANO = null;
function panoTex() {   // toàn cảnh 360°: trời, biển, đảo xa, đường băng có vạch, nhà ga, máy bay đỗ
  if (PANO) return PANO;
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const g = c.getContext('2d'), w = 2048, h = 256;
  const sk = g.createLinearGradient(0, 0, 0, h * 0.55); sk.addColorStop(0, '#7fc0e8'); sk.addColorStop(1, '#e6f2f4'); g.fillStyle = sk; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fffc'; for (let k = 0; k < 14; k++) { const x = (k * 151) % w, y = 30 + (k * 37) % 50; for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + j * 18, y + (j % 2) * 5, 24, 10, 0, 0, 7); g.fill(); } }
  g.fillStyle = '#5aa6c8'; g.fillRect(0, h * 0.5, w, h * 0.12);   // biển xa
  g.fillStyle = '#7fae8c'; for (const [x, r] of [[300, 120], [900, 80], [1500, 160]]) { g.beginPath(); g.ellipse(x, h * 0.52, r, 22, 0, Math.PI, 0); g.fill(); }
  g.fillStyle = '#8fbf72'; g.fillRect(0, h * 0.6, w, h * 0.4);    // cỏ sân bay
  g.fillStyle = '#6f7378'; g.beginPath(); g.moveTo(0, h * 0.7); g.lineTo(w * 0.5, h * 0.66); g.lineTo(w * 0.5, h * 0.8); g.lineTo(0, h * 0.86); g.fill();   // đường băng
  g.fillStyle = '#fff'; for (let x = 20; x < w * 0.5; x += 60) { const t = x / (w * 0.5), y = h * (0.78 - t * 0.05); g.fillRect(x, y - 2, 30, 3); }
  g.fillStyle = '#efe3c8'; g.fillRect(w * 0.62, h * 0.52, 160, 34); g.fillStyle = '#7fc4e0'; g.fillRect(w * 0.62 + 10, h * 0.52 + 8, 140, 14);   // nhà ga
  for (const x of [w * 0.15, w * 0.82]) { g.fillStyle = '#fafafa'; g.fillRect(x, h * 0.64, 70, 9); g.fillRect(x + 28, h * 0.6, 12, 22); g.fillStyle = '#c8302a'; g.fillRect(x + 62, h * 0.6, 8, 10); }   // máy bay đỗ
  for (const x of [w * 0.35, w * 0.72]) { g.fillStyle = '#b9b2a2'; g.fillRect(x, h * 0.54, 120, 40); g.fillStyle = '#8a8478'; g.fillRect(x, h * 0.54, 120, 8); }   // nhà chứa máy bay
  PANO = new THREE.CanvasTexture(c); PANO.colorSpace = THREE.SRGBColorSpace; PANO.wrapS = THREE.RepeatWrapping; PANO.anisotropy = 4; PANO.userData.shared = true; return PANO;
}

export function* buildTower(K, ctx) {
  const { DB, GL, A, CB, WB } = K;
  K.floor(-R, -R, R, R, 0, 'interior_tiles', 1.618);
  for (let i = 0; i < N; i++) {   // vách kính: chân tường thấp 0,9 m, khung thép; va chạm = chuỗi hộp nhỏ theo vòng
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, am = (a0 + a1) / 2, L = 2 * R * Math.sin(Math.PI / N) + 0.04, x = Math.sin(am) * R, z = Math.cos(am) * R;
    WB.push(new THREE.BoxGeometry(L, 0.9, 0.25), C.wallL, x, 0.45, z, am);
    WB.push(new THREE.BoxGeometry(0.12, H - 0.9, 0.14), C.iron, Math.sin(a0) * R, 0.9 + (H - 0.9) / 2, Math.cos(a0) * R, a0);
    WB.push(new THREE.BoxGeometry(L, 0.14, 0.3), C.iron, x, 0.92, z, am); WB.push(new THREE.BoxGeometry(L, 0.2, 0.3), C.iron, x, H - 0.1, z, am);
    for (let q = 0; q <= 4; q++) { const t = q / 4, bx = x + Math.cos(am) * L * (t - 0.5), bz = z - Math.sin(am) * L * (t - 0.5); K.box(bx - 0.25, bz - 0.25, bx + 0.25, bz + 0.25, H); }
  }
  K.ceiling(-R, -R, R, R, H, C.wallL, 0); CB.cyl(0.9, 0.9, 0.08, 0, H - 0.1, 0, C.ironL, 16); GL.cyl(0.8, 0.8, 0.02, 0, H - 0.12, 0, C.lamp, 16); K.halo(0, H - 0.3, 0, 1.2);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 6, R + 6, 9, 32, 1, true), new THREE.MeshBasicMaterial({ map: panoTex(), side: THREE.BackSide, fog: false }));   // tranh nền 360° ngoài kính
    m.position.y = 1.6; m.name = 'tower-pano'; m.userData.noCollide = m.userData.noCamOcc = true; K.g.add(m);
    const day = new THREE.Color('#fff'), night = new THREE.Color('#353b66'); K.onTick(() => { const S = ctx.sky && ctx.sky.state; m.material.color.copy(day).lerp(night, Math.min(1, (S && S.night) || 0)); }); }
  yield;
  // bàn điều khiển vòng cung (nửa phía đường băng −z), màn hình nghiêng phát sáng + đèn nút
  for (let i = -3; i <= 3; i++) {
    const a = Math.PI + i * 0.36, x = Math.sin(a) * (R - 1.0), z = Math.cos(a) * (R - 1.0);
    DB.push(new THREE.BoxGeometry(1.9, 0.9, 0.8), C.ironL, x, 0.45, z, a); DB.push(new THREE.BoxGeometry(1.9, 0.08, 0.9), C.ink, x, 0.92, z, a);
    if (i) { GL.push(new THREE.PlaneGeometry(0.62, 0.42), i % 2 ? PH('grass') : PH('glass'), x - Math.sin(a) * 0.12, 1.25, z - Math.cos(a) * 0.12, a + Math.PI, -0.35); DB.push(new THREE.BoxGeometry(0.7, 0.5, 0.06), C.ink, x - Math.sin(a) * 0.06, 1.24, z - Math.cos(a) * 0.06, a + Math.PI, -0.35); }
    for (let k = 0; k < 4; k++) GL.ball(0.035, x + Math.cos(a) * (-0.5 + k * 0.33), 0.98, z - Math.sin(a) * (-0.5 + k * 0.33), [C.R, C.Y, PH('grass'), C.B][k]);
    if (Math.abs(i) !== 0) K.kit('furn_chair', Math.sin(a) * (R - 2.2), Math.cos(a) * (R - 2.2), 0.55, a + Math.PI);
    K.box(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 1.0);
  }
  // màn radar tròn ở bàn giữa, vạch quét quay
  const rx = 0, rz = -(R - 1.0);
  GL.cyl(0.42, 0.42, 0.02, rx, 0.97, rz, SH('grass', 0.5), 24); for (const r of [0.14, 0.28, 0.4]) GL.push(new THREE.TorusGeometry(r, 0.008, 3, 24), PH('grass'), rx, 0.995, rz, 0, Math.PI / 2);
  { const B = new Batch('radar'); B.box(0.03, 0.015, 0.4, 0, 0, 0.2, PH('rubikY')); const m = B.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false);
    m.position.set(rx, 1.0, rz); m.name = 'tower-radar'; m.userData.noCollide = m.userData.noCamOcc = true; K.g.add(m); K.onTick(() => { m.rotation.y += 0.04; }); }
  // bàn bản đồ giữa phòng + la bàn trên sàn
  K.kit('furn_table', 0, 0.4, 0.85); K.solid(0, 0.4, 1.8, 1.0, 0.9);
  A.add(256, 160, (g, w, h) => { g.fillStyle = '#e8dfc6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3d2b3f'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#9cc58a'; g.beginPath(); g.ellipse(w * 0.4, h * 0.5, 70, 46, 0.3, 0, 7); g.fill(); g.strokeStyle = '#c4452f'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(w * 0.4, h * 0.5); g.quadraticCurveTo(w * 0.7, h * 0.1, w * 0.92, h * 0.3); g.stroke(); g.setLineDash([]); g.fillStyle = '#3d2b3f'; g.font = 'bold 16px system-ui'; g.fillText('✈ Đảo Rubik → Học viện', 12, h - 12); }, 1.4, 0, 0.95, 0.4, 0, -Math.PI / 2);
  K.rug(0, 2.6, 2.4, 2.4, (g, w, h) => { g.fillStyle = '#2c6455'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill(); g.strokeStyle = '#f2c443'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, w * 0.4, 0, 7); g.stroke(); g.fillStyle = '#f7efdc';
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? w * 0.22 : w * 0.38; g.beginPath(); g.moveTo(w / 2 + Math.cos(a - 0.12) * 14, h / 2 + Math.sin(a - 0.12) * 14); g.lineTo(w / 2 + Math.cos(a) * L, h / 2 + Math.sin(a) * L); g.lineTo(w / 2 + Math.cos(a + 0.12) * 14, h / 2 + Math.sin(a + 0.12) * 14); g.fill(); }
    g.fillStyle = '#f2c443'; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['B', 0, -1], ['Đ', 1, 0], ['N', 0, 1], ['T', -1, 0]].forEach(([t, x, y]) => g.fillText(t, w / 2 + x * w * 0.45, h / 2 + y * h * 0.45)); });
  // ống nhòm trên chân, bảng giờ bay, cây
  DB.cyl(0.04, 0.06, 1.2, 2.8, 0, -1.8, C.iron, 6); DB.cyl(0.07, 0.07, 0.34, 2.72, 1.22, -1.8, C.ink, 8, 0, Math.PI / 2); DB.cyl(0.07, 0.07, 0.34, 2.88, 1.22, -1.8, C.ink, 8, 0, Math.PI / 2);
  DB.box(2.3, 1.4, 0.08, -3.1, 1.3, 1.9, C.woodD, Math.PI * 0.75); K.solid(-3.1, 1.9, 0.6, 0.6, 2.7); DB.box(0.1, 1.3, 0.1, -3.1, 0, 1.9, C.iron);
  A.add(512, 256, chalk(['✈ CD-21  Học viện   08:30', '✈ CD-34  Làng chài  10:15', '✈ CD-55  Hải đăng  13:45', '🌬 Gió: Đông Bắc · 13 km/h'], 'LỊCH BAY HÔM NAY'), 2.1, -3.1 + Math.sin(Math.PI * 0.75) * 0.05, 2.0, 1.9 + Math.cos(Math.PI * 0.75) * 0.05, Math.PI * 0.75);
  K.plant(3.4, 2.2, 1.0); K.plant(-3.8, -1.4, 0.9, 0, C.Wt);
  DB.box(1.8, 2.4, 0.3, 0, 0, R - 0.35, C.ironL); DB.box(1.5, 2.2, 0.04, 0, 0, R - 0.52, C.iron); A.add(256, 64, plate('🛗 Thang máy xuống', C.teal), 1.2, 0, 2.6, R - 0.54, Math.PI);
  K.light(0, H - 0.6, 0, '#fff0d0', 1.0, 12); K.light(0, 1.2, -(R - 1.4), '#9cf0b0', 0.5, 5);
  K.spot(1.6, 2.2, 0, 1.6, '🧭 La bàn & hướng gió (Sử – Địa)', () => ctx.learn && ctx.learn.askSet({ s: 'lsdl', n: 2, need: 1, title: 'Tháp điều khiển · la bàn', ava: '🧭' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Đọc la bàn'); ctx.toast && ctx.toast('🧭 Kiểm soát viên nhí! +1 ⭐', 2200); } }));
  K.spot(rx, rz + 1.4, 0, 1.6, '📡 Tính giờ hạ cánh (Toán)', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 1, title: 'Tháp điều khiển · thời gian', ava: '📡' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Điều phối chuyến bay'); ctx.toast && ctx.toast('✈ Máy bay hạ cánh an toàn! +1 ⭐', 2200); } }));
  yield;
}

// cửa chân tháp (mặt có đồng hồ, hướng +z ra sân đỗ); ra: đứng trước cửa thang máy
export function registerTower(ctx, P) {
  const AIR = EXTRA.find(e => e.id === 'K').r, tx = AIR[0] + 70, tz = AIR[1] + 5;
  P.add({ id: 'tower', name: 'Tháp điều khiển sân bay', icon: '🗼', hint: '🛗 Thang máy lên cabin kính · 📡 radar · 🧭 la bàn & hướng gió', door: { x: tx, z: tz + 3.1, ry: 0, y: TOWN_Y }, origin: [0, 1244],
    spawn: [0, R - 1.9, Math.PI], exit: [0, R - 0.75, 0.5], wallCollide: false, rotSun: 0, void: [2 * R + 34, 21, 2 * R + 34], build: buildTower });
}
