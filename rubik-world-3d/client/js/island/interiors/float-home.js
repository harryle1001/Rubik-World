// interiors/float-home.js — NHÀ SÀN SẢNH LÀNG NỔI TRÊN BIỂN (zone-extra.js vùng E: sàn tròn + nhà vòm giữa làng, mặt nhìn về đảo).
// Cửa = mặt trước nhà vòm (tính từ khung vùng E của layout.js — không cần sửa zone-extra.js). Phòng 13 × 8 m (13/8 ≈ φ), trần 3,4 m,
// sàn ván gỗ có khe hở thấy nước biển lấp lánh bên dưới, vách tre đan, lưới đánh cá phơi trên tường, võng, giàn phơi cá khô,
// bếp than + nồi, thúng chai, mô hình thuyền, đèn lồng giấy phát sáng + quầng, cửa sổ nhìn ra biển (tranh nền biển dùng chung resort).
// Học: thuỷ triều – vì sao nhà nổi (Khoa học), đếm cá phơi (Toán).
import * as THREE from 'three';
import { C, SH, PH, plate, chalk, rugPhi } from './build.js';
import { EXTRA } from '../layout.js';

const W = 13, D = 8, H = 3.4, x0 = -W / 2, x1 = W / 2;
export function* buildFloatHome(K, ctx) {
  const { DB, GL, A, CB, WB } = K, bamboo = SH('wood', 1.3), plank = SH('wood', 1.05);
  // nước biển dưới sàn (thấy qua khe ván) + sàn ván rời có khe 3 cm
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2f8fbf', fog: false })); m.position.set(0, -0.35, -D / 2); m.name = 'float-water'; m.userData.noCollide = m.userData.noCamOcc = true; K.g.add(m);
    K.onTick(() => { m.material.color.setHSL(0.55, 0.6, 0.42 + Math.sin(performance.now() / 700) * 0.04); }); }
  for (let z = -D + 0.15; z < 0; z += 0.33) DB.box(W, 0.06, 0.3, 0, -0.06, z + 0.15, (Math.round(z * 3) % 2) ? C.wood : C.woodD);
  K.deck(x0, -D, x1, 0, 0); K.floor(-1.1, 0, 1.1, 2.4, 0, plank);
  const wallCol = SH('wood', 1.2);
  K.wall(x0, -D, x1, -D, { h: H, col: wallCol }); K.wall(x0, -D, x0, 0, { h: H, col: wallCol }); K.wall(x1, -D, x1, 0, { h: H, col: wallCol });
  K.wall(x0, 0, x1, 0, { h: H, col: wallCol, gaps: [[-0.8, 0.8, 2.3]] });
  for (let x = x0 + 0.3; x < x1; x += 0.6) for (const z of [-D + 0.17]) WB.box(0.05, H - 0.3, 0.03, x, 0.15, z, bamboo);   // nan tre đan tường sau
  for (let z = -D + 0.3; z < -0.1; z += 0.6) { WB.box(0.03, H - 0.3, 0.05, x0 + 0.17, 0.15, z, bamboo); WB.box(0.03, H - 0.3, 0.05, x1 - 0.17, 0.15, z, bamboo); }
  K.ceiling(x0, -D, x1, 0, H, SH('wood', 1.25), 0); for (let x = x0 + 1.3; x < x1; x += 1.3) WB.box(0.12, 0.14, D, x, H - 0.16, -D / 2, SH('wood', 0.9));
  for (const x of [-3.9, 3.9]) { K.window(x, -0.16, Math.PI, 1.4, 1.3, 1.0, false); K.sunWin(x, 1.0, -0.16, 0, -1, 1.4, 1.3); }
  K.window(0, -D + 0.16, 0, 2.2, 1.5, 1.0, false); K.sunWin(0, 1.0, -D + 0.16, 0, 1, 2.2, 1.5);
  for (const z of [-4.0]) { K.window(x0 + 0.16, z, Math.PI / 2, 1.3, 1.3, 1.0, false); K.window(x1 - 0.16, z, -Math.PI / 2, 1.3, 1.3, 1.0, false); K.sunWin(x0 + 0.16, 1.0, z, 1, 0, 1.3, 1.3); K.sunWin(x1 - 0.16, 1.0, z, -1, 0, 1.3, 1.3); }
  // đèn lồng giấy đỏ treo + quầng
  for (const [x, z] of [[-3.6, -3.0], [3.6, -3.0], [0, -5.8]]) { CB.cyl(0.01, 0.01, 0.7, x, H - 0.7, z, C.iron, 3); DB.ball(0.26, x, H - 1.0, z, C.R, 1, 1.3, 1); GL.ball(0.16, x, H - 1.0, z, C.lamp); DB.cyl(0.12, 0.12, 0.05, x, H - 1.36, z, C.brass, 8); K.halo(x, H - 1.0, z, 0.7); }
  K.light(0, H - 1.0, -4.0, '#ffc890', 1.0, 10);
  A.add(512, 80, plate('NHÀ SÀN LÀNG NỔI', '#1d5c7a', '#ffffff', 'bold 40px Georgia, serif'), 3.2, 0, 2.75, -0.18, Math.PI);
  yield;
  // lưới đánh cá phơi trên tường trái (dây chéo) + phao
  for (let k = 0; k < 9; k++) { DB.box(0.02, 2.0, 0.02, x0 + 0.24, 0.8, -6.6 + k * 0.3, C.ink, 0, 0.5); DB.box(0.02, 2.0, 0.02, x0 + 0.24, 0.8, -6.6 + k * 0.3, C.ink, 0, -0.5); }
  for (let k = 0; k < 4; k++) DB.ball(0.09, x0 + 0.26, 2.85, -6.4 + k * 0.7, C.O);
  // võng mắc giữa 2 cột (trước trái, cách cửa > 1,6 m)
  for (const x of [-5.6, -2.6]) { DB.cyl(0.08, 0.1, H, x, 0, -1.4, C.woodD, 6); K.solid(x, -1.4, 0.25, 0.25, H); }
  for (let k = 0; k <= 10; k++) { const t = k / 10, x = -5.5 + t * 2.8, y = 1.2 - Math.sin(t * Math.PI) * 0.45; DB.box(0.3, 0.04, 0.9, x, y, -1.4, k % 2 ? C.G : C.Y); }
  // giàn phơi cá khô (sau phải) — 13 con cá dẹt treo 2 hàng
  { const gx = 4.2, gz = -6.6; for (const s of [-1.3, 1.3]) DB.box(0.08, 2.0, 0.08, gx + s, 0, gz, C.woodD); for (const y of [1.3, 1.9]) DB.cyl(0.025, 0.025, 2.7, gx, y, gz, C.wood, 5, 0, 0, Math.PI / 2);
    for (let k = 0; k < 13; k++) { const x = gx - 1.15 + (k % 7) * 0.38, y = k < 7 ? 1.9 : 1.3; DB.ball(0.1, x, y - 0.18, gz, SH('flowerYellow', 0.85), 0.5, 1.5, 0.25); }
    K.solid(gx, gz, 2.8, 0.4, 2.0); }
  // bếp than + nồi + ấm, kệ chạn bát
  DB.box(1.0, 0.5, 0.8, 5.4, 0, -3.6, C.roof); DB.cyl(0.25, 0.2, 0.25, 5.4, 0.5, -3.6, C.iron, 10); GL.cone(0.12, 0.2, 5.4, 0.42, -3.2, PH('rubikO'), 5); DB.cyl(0.1, 0.12, 0.18, 5.8, 0.5, -3.9, C.ironL, 8); K.solid(5.4, -3.6, 1.0, 0.8, 0.8);
  DB.box(1.6, 0.04, 0.3, 5.5, 1.6, -D + 0.3, C.wood); for (let k = 0; k < 5; k++) DB.cyl(0.1, 0.08, 0.1, 4.9 + k * 0.3, 1.64, -D + 0.3, [C.Wt, C.B, C.Wt, C.Y, C.Wt][k], 8);
  // thúng chai + mô hình thuyền + chiếu cói + mâm cơm thấp
  for (const [x, z, r] of [[-5.4, -5.0, 0.55], [-4.6, -6.4, 0.45]]) { DB.push(new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), SH('wood', 0.8), x, r, z); K.solid(x, z, r * 2, r * 2, r); }
  { const bx = 0, by = 1.05; DB.box(0.9, 0.18, 0.28, bx - 1.5, by + 0.85, -D + 0.32, C.R); DB.box(0.04, 0.6, 0.04, bx - 1.5, by + 1.03, -D + 0.32, C.woodD); DB.cone(0.18, 0.5, bx - 1.4, by + 1.1, -D + 0.34, C.Wt, 3); }
  K.rug(-0.6, -4.2, 2.6, 1.6, rugPhi('#c9a25a', '#8a5a3a', '#f7efdc'));
  DB.cyl(0.6, 0.6, 0.06, -0.6, 0.25, -4.2, C.woodD, 16); DB.cyl(0.08, 0.1, 0.25, -0.6, 0, -4.2, C.woodD, 6); for (let k = 0; k < 5; k++) { const a = k * 1.256; DB.cyl(0.08, 0.06, 0.06, -0.6 + Math.cos(a) * 0.38, 0.31, -4.2 + Math.sin(a) * 0.38, C.Wt, 8); } DB.ball(0.1, -0.6, 0.38, -4.2, C.O, 1.3, 0.6, 1); K.solid(-0.6, -4.2, 1.3, 1.3, 0.35);
  K.plant(x1 - 0.7, -1.0, 0.9); K.plant(x0 + 0.7, -0.8, 0.8, 0, C.Wt);
  A.add(512, 256, chalk(['🌊 Nước lên: nhà nổi lên theo', '🌊 Nước xuống: nhà hạ xuống', '⏱ Thuỷ triều lên xuống', '   khoảng 2 lần mỗi ngày'], 'VÌ SAO NHÀ NỔI?'), 1.9, x1 - 0.17, 2.1, -1.4, -Math.PI / 2);
  K.spot(1.6, -4.0, 0, 1.8, '🌊 Thuỷ triều & nhà nổi (Khoa học)', () => ctx.learn && ctx.learn.askSet({ s: 'kh', n: 2, need: 1, title: 'Làng nổi · thuỷ triều', ava: '🌊' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Hiểu thuỷ triều'); ctx.toast && ctx.toast('🌊 Ngư dân nhí! +1 ⭐', 2200); } }));
  K.spot(4.2, -5.4, 0, 1.6, '🐟 Đếm cá phơi khô (Toán)', () => ctx.learn && ctx.learn.askSet({ s: 'toan', n: 2, need: 1, title: 'Làng nổi · đếm cá', ava: '🐟' }).then(r => { if (r.ok) { ctx.reward && ctx.reward(1, 'Đếm đúng'); ctx.toast && ctx.toast('🐟 Giỏi đếm quá! +1 ⭐', 2200); } }));
  yield;
}

export function registerFloatHome(ctx, P) {
  const E = EXTRA.find(e => e.id === 'E'); if (!E) return; const [a, b, c, d] = E.r, cx = (a + c) / 2, cz = (b + d) / 2, l = Math.hypot(cx, cz), ux = -cx / l, uz = -cz / l;
  P.add({ id: 'float-home', name: 'Nhà sàn Làng nổi', icon: '🛖', hint: '🌊 Vì sao nhà nổi · 🐟 giàn phơi cá · võng · bếp than', door: { x: cx + ux * 6.5, z: cz + uz * 6.5, ry: Math.atan2(ux, uz), y: 1.1 }, origin: [-1100, 1180],
    spawn: [0, -1.6, 0], exit: [0, 1.5, 0.9], wallCollide: false, rotSun: -Math.atan2(ux, uz), void: [W + 34, 15, D + 34, 0, -D / 2], build: buildFloatHome });
}
