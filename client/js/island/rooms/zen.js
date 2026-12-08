// rooms/zen.js — RỪNG THIỀN & ĐỀN TRI THỨC: Chính điện vào được (sau cổng phép đã mở) + Nhà trà Lá Tre ở đình lục giác đồi tây.
// Chính điện 21 × 13 m, trần 8 m: 2 hàng cột lim lớn trên chân tảng, sàn gạch Bát Tràng, hương án 3 cấp với Khối Rubik pha lê + đài sen,
// hoành phi "TRI THỨC SOI ĐƯỜNG" + câu đối tự đặt, chuông đồng – trống cái hai bên, cửa bức bàn chấn song, đèn lồng, lư hương.
// Nhà trà 13 × 8 m: sập gỗ + bộ ấm chén, bếp than ấm nước, tranh thuỷ mặc, chậu cây cảnh, chum trà, vách tre; bà cụ pha trà.
// Ngoài: sân gạch + lư hương + 2 đèn lồng đá trước chính điện; bàn trà, nệm ngồi, biển "Nhà trà" ở đình lục giác.
import * as THREE from 'three';
import { TEMPLE_C } from '../layout.js';
import { Batch } from '../academy/geo.js';
import { matV } from '../sample/palette.js';
import { panel } from './core.js';
import { VN, vnColumn, vnFrame, hoanhPhi, cauDoi, brickYard, lantern, vnRail } from './vn.js';
import { bell } from './props.js';

const ROT = Math.PI / 4, CR = Math.cos(ROT), SR = Math.sin(ROT), [TX, TZ] = TEMPLE_C;
const TW = (lx, lz) => [TX + lx * CR + lz * SR, TZ - lx * SR + lz * CR];   // khung temple.js (rot π/4)
const ZW = (u, v) => [TX + u * CR + v * SR, TZ - u * SR + v * CR];        // khung zone-zen.js (cùng phép quay)
const PAV = { u: -30, v: 15, r: 3.2 };

export default function (ctx, { rooms, ext, quiz, fact }) {
  const H = ctx.terrain.heightAt, ty = H(TX, TZ);
  const opened = () => { try { return !!JSON.parse(localStorage.getItem('island.temples') || '{}')['den-tri-thuc']; } catch (e) { return false; } };
  // cửa chính điện: trong lòng đền (sau rương), đi sâu vào → vào điện; hướng vào = −lz cục bộ
  const [dx, dz] = TW(0, -1.6), into = Math.atan2(-SR, -CR);
  const hall = rooms.add({
    id: 'zen-hall', name: 'Chính điện Đền Tri Thức', icon: '🏯', W: 21, D: 13, H: 8, wall: '#e9dcc0', base: '#6b5040', floor: false, void: '#241a14',
    door: { x: dx, z: dz, y: ty, ry: into }, auto: false, active: opened, shot: { yaw: 0.6, dist: 15, back: 13, pitch: 0.3 },
    greet: 'Không gian tĩnh lặng: đi nhẹ, nói khẽ. Đọc <b>hoành phi</b>, <b>câu đối</b>, thử gõ chuông, đánh trống.',
    build(a) {
      const { B } = a, W = 21, D = 13;
      brickYard(B, 0, W, 0, D, 0.03);
      a.wall(0, 0, W, 0, { gaps: [[9.5, 11.5, 3.2]], col: '#7a3f22', base: '#5a3a22', top: VN.gold, h: 8 });
      a.wall(0, D, W, D, { col: '#e9dcc0', top: VN.gold, h: 8 }); a.wall(0, 0, 0, D, { col: '#e9dcc0', h: 8 }); a.wall(W, 0, W, D, { col: '#e9dcc0', h: 8 });
      // cửa bức bàn (chấn song gỗ) trên tường trước
      for (const [a0, a1] of [[1.5, 8.5], [12.5, 19.5]]) { B.box(a0, a1, 0.3, 3.2, 0.16, 0.22, VN.wood); for (let x = a0 + 0.2; x < a1; x += 0.35) B.box(x - 0.04, x + 0.04, 1.2, 3.1, 0.2, 0.26, VN.woodL); }
      // 2 hàng cột lim lớn (r 0.32, cao 7 m) + xà + kẻ (vì kèo)
      vnFrame(B, [2.5, 6.5, 10.5, 14.5, 18.5], [3.5, 9.0], 0, 7.0, { r: 0.32 });
      for (const x of [2.5, 6.5, 10.5, 14.5, 18.5]) for (const z of [3.5, 9.0]) a.solid(x, z, 0.75, 0.75, 7);
      for (const x of [6.5, 10.5, 14.5]) { B.box(x - 0.12, x + 0.12, 7.25, 7.5, 3.5, 9.0, VN.woodL); B.cyl(x, 7.5, 6.25, 0.1, 0.4, VN.wood, 6); }   // xà nóc + trụ trốn
      // hương án 3 cấp + đài sen + Khối Rubik pha lê
      for (let k = 0; k < 3; k++) B.box(7.5 + k * 0.6, 13.5 - k * 0.6, 0, 0.45 * (k + 1), 10.2 + k * 0.5, 12.6, k % 2 ? VN.lac : '#a8281c');
      B.box(7.4, 13.6, 1.35, 1.42, 10.1, 12.7, VN.gold); a.solid(10.5, 11.4, 6.3, 2.6, 1.4);
      for (let k = 0; k < 13; k++) { const t = k / 13 * Math.PI * 2; B.add(new THREE.SphereGeometry(0.34, 6, 4), k % 2 ? '#f0a7b8' : '#f7d0d8', 10.5 + Math.cos(t) * 0.55, 1.62, 12.0 + Math.sin(t) * 0.55, -t, 0, 0.6, 0.5, 0.3, 1.1); }
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshPhongMaterial({ color: '#9fe6ff', emissive: '#3aa6d6', emissiveIntensity: 0.5, transparent: true, opacity: 0.85, shininess: 120 }));
      cube.position.set(10.5, 2.35, 12.0); cube.rotation.set(0.62, 0.79, 0); a.add(cube);
      a.tick(dt => { cube.rotation.y += dt * 0.4; cube.position.y = 2.35 + Math.sin(performance.now() / 900) * 0.06; });
      // lư hương đồng 3 chân + 2 cây đèn nến + 2 bình hoa sen
      B.cyl(10.5, 1.42, 10.6, 0.26, 0.3, '#b9873a', 10, 0.3); for (let k = 0; k < 3; k++) B.cyl(10.5 + Math.cos(k * 2.1) * 0.2, 1.3, 10.6 + Math.sin(k * 2.1) * 0.2, 0.04, 0.12, '#8a6a2a', 5);
      for (let k = 0; k < 3; k++) B.cyl(10.4 + k * 0.1, 1.72, 10.6, 0.008, 0.35, '#c9a36a', 3);
      for (const x of [8.6, 12.4]) { B.cyl(x, 1.42, 10.8, 0.08, 0.8, VN.gold, 6); B.cyl(x, 2.22, 10.8, 0.05, 0.16, '#fff3c8', 6); B.cyl(x - 0.0, 1.42, 11.6, 0.14, 0.4, '#3d8fd9', 8, 0.1); B.add(new THREE.SphereGeometry(0.16, 7, 5), '#f0a7b8', x, 1.95, 11.6); }
      // hoành phi + câu đối (chữ tự đặt)
      hoanhPhi(a, 10.5, 5.6, D - 0.2, Math.PI, ['TRI THỨC SOI ĐƯỜNG'], { w: 5.4, sub: 'Đền Tri Thức · đảo Rubik' });
      cauDoi(a, 10.5, 3.6, 9.0 - 0.36, Math.PI, 'Học một biết mười nên người giỏi', 'Chăm từng ngày nhỏ thành việc lớn', { gap: 4.0, h: 3.4 });
      // chuông đồng (trái) + trống cái (phải) trên giá gỗ
      for (const x of [1.4, 3.2]) B.box(x - 0.08, x + 0.08, 0, 3.0, 11.2, 11.4, VN.wood); B.box(1.2, 3.4, 2.9, 3.05, 11.2, 11.4, VN.wood); bell(B, 2.3, 2.2, 11.3, 0.55);
      a.solid(2.3, 11.3, 2.4, 0.8, 3);
      B.box(17.6, 19.6, 0, 1.0, 10.9, 11.9, VN.wood); B.add(new THREE.CylinderGeometry(0.75, 0.75, 1.0, 16).rotateZ(Math.PI / 2), '#a8281c', 18.6, 1.75, 11.4); for (const s of [-1, 1]) B.add(new THREE.CylinderGeometry(0.72, 0.72, 0.04, 16).rotateZ(Math.PI / 2), '#e9d2a0', 18.6 + s * 0.52, 1.75, 11.4);
      a.solid(18.6, 11.4, 2.2, 1.2, 2.5);
      // đèn lồng treo giữa các gian + chiếu ngồi
      for (const x of [4.5, 8.5, 12.5, 16.5]) { lantern(B, x, 5.4, 6.25, { r: 0.32 }); a.halo(x, 5.2, 6.25); }
      a.light(10.5, 2.4, 11.0, '#ffb070', 1.3, 10); a.light(10.5, 6.0, 5.0, '#ffd9a0', 0.9, 16);   // ánh nến bàn thờ · đèn lồng
      for (const x of [7.5, 10.5, 13.5]) B.box(x - 0.9, x + 0.9, 0.03, 0.05, 6.6, 8.2, '#c9b06a');
      a.npc('student-male-c', 1.64, { role: 'adult', old: true, shirt: '#c9873a', pants: '#8a5a2a' }, 5.2, 10.6, 0.6, { name: 'thầy Từ Tâm', lines: ['Chào con. <b>Hoành phi</b> là tấm bảng ngang treo cao giữa điện; <b>câu đối</b> là 2 vế đối nhau treo hai bên cột. Câu ở đây là lời nhắn cho người ham học.', 'Tiếng chuông ngân dài giúp tâm lắng lại. Con thử hít vào 4 nhịp, thở ra 6 nhịp — thấy đầu óc nhẹ hẳn.', 'Cột gỗ lim kê trên <b>chân tảng đá</b>, không chôn xuống đất nên trăm năm không mục.'] });
      a.hot(10.5, 9.4, '📜 Đọc hoành phi & câu đối', () => fact('📜 <b>Hoành phi</b> "Tri thức soi đường" (bảng ngang) và <b>câu đối</b> "Học một biết mười nên người giỏi — Chăm từng ngày nhỏ thành việc lớn". Câu đối có 2 vế <b>bằng số chữ</b>, từ ở 2 vế đối nhau về ý: học ↔ chăm, một ↔ từng, mười ↔ nhỏ…'), { r: 2.4 });
      a.hot(2.3, 9.6, '🔔 Thỉnh chuông', () => { ctx.sfx && ctx.sfx('bell'); fact('🔔 Chuông đồng đúc từ <b>đồng + thiếc</b>. Âm thanh là <b>dao động</b>: chuông càng to thì rung càng chậm, tiếng càng <b>trầm</b> và vang xa.', 6000); }, { r: 2 });
      a.hot(18.6, 9.6, '🥁 Đánh trống', () => { ctx.sfx && ctx.sfx('hit'); fact('🥁 Trống cái bịt <b>da trâu</b> căng trên tang gỗ mít. Ngày xưa trống đình, trống chùa báo giờ, báo tin cho cả làng.', 6000); }, { r: 2 });
      a.hot(10.5, 8.0, '🧠 3 câu hỏi văn hoá', () => quiz('zen-chua', { s: ['lsdl', 'kh'], tag: 'chua', title: 'Chính điện Đền Tri Thức', ava: '🏯' }), { r: 1.6 });
    },
  });

  // ---------- Nhà trà Lá Tre: đình lục giác trên đồi tây ----------
  let py = -9; for (let t = 0; t < 6.28; t += 0.7) py = Math.max(py, H(...ZW(PAV.u + Math.cos(t) * PAV.r, PAV.v + Math.sin(t) * PAV.r))); py = Math.max(py, H(...ZW(PAV.u, PAV.v))) + 0.35;
  const [tx, tz] = ZW(PAV.u + PAV.r - 0.2, PAV.v), tInto = Math.atan2(-CR, SR);   // cửa phía đông (hướng đền), đi về −u
  const tea = rooms.add({
    id: 'zen-tea', name: 'Nhà trà Lá Tre', icon: '🍵', W: 13, D: 8, H: 3.6, wall: '#d9c38a', base: '#6b4a2e', floor: '#b98a55', void: '#1c2416',
    door: { x: tx, z: tz, y: py, ry: tInto }, auto: false, shot: { yaw: 0.4, dist: 10, back: 7, pitch: 0.3 },
    greet: 'Mùi trà sen thoang thoảng. Ngồi xuống sập gỗ, thở chậm và nghe bà kể chuyện trà.',
    build(a) {
      const { B } = a, W = 13, D = 8;
      for (let x = 0; x < W; x += 0.9) B.box(x + 0.02, x + 0.88, 0, 0.03, 0.1, D - 0.1, (x / 0.9 | 0) % 2 ? '#c9a46a' : '#b98a55');
      a.wall(0, 0, W, 0, { gaps: [[5.5, 7.5]], col: '#d9c38a', top: '#6b4a2e' }); a.wall(0, D, W, D, { col: '#d9c38a', top: '#6b4a2e' }); a.wall(0, 0, 0, D, { col: '#d9c38a' }); a.wall(W, 0, W, D, { col: '#d9c38a' });
      for (let x = 0.3; x < W; x += 0.55) for (const z of [D - 0.18]) B.cyl(x, 0, z, 0.06, 3.5, (x * 7 | 0) % 2 ? '#b9a050' : '#c9b06a', 6);   // vách tre
      for (const x of [0.2, W - 0.2]) for (let z = 0.6; z < D; z += 0.55) B.cyl(x, 0, z, 0.06, 3.5, '#c9b06a', 6);
      // sập gỗ + bộ ấm chén + khay
      B.box(4.2, 8.8, 0, 0.45, 3.2, 5.6, VN.wood); B.box(4.1, 8.9, 0.45, 0.52, 3.1, 5.7, VN.woodL); a.solid(6.5, 4.4, 4.8, 2.6, 0.52);
      B.box(5.9, 7.1, 0.52, 0.56, 4.0, 4.8, '#6b3a1e');
      B.add(new THREE.SphereGeometry(0.14, 10, 7), '#7a3a2a', 6.5, 0.68, 4.4, 0, 0, 0, 1, 0.8, 1); B.cyl(6.5, 0.78, 4.4, 0.05, 0.05, '#7a3a2a', 6); B.add(new THREE.CylinderGeometry(0.02, 0.03, 0.16, 5).rotateZ(-1.0), '#7a3a2a', 6.66, 0.7, 4.4); B.add(new THREE.TorusGeometry(0.08, 0.015, 4, 8, Math.PI), '#7a3a2a', 6.38, 0.7, 4.4, Math.PI / 2, 0, Math.PI / 2);
      for (let k = 0; k < 4; k++) { const t = k / 4 * Math.PI * 2 + 0.4; B.cyl(6.5 + Math.cos(t) * 0.38, 0.56, 4.4 + Math.sin(t) * 0.3, 0.05, 0.06, '#f4efe2', 8, 0.06); }
      for (const [x, z] of [[4.8, 4.4], [8.2, 4.4], [6.5, 3.5], [6.5, 5.3]]) B.box(x - 0.32, x + 0.32, 0.52, 0.6, z - 0.32, z + 0.32, '#8e1f16');   // nệm ngồi
      // bếp than + ấm nước, chum trà, kệ hộp trà
      B.cyl(11.4, 0, 1.4, 0.3, 0.5, '#8a5a3c', 8, 0.24); B.add(new THREE.SphereGeometry(0.2, 8, 6), '#3a3a3a', 11.4, 0.66, 1.4, 0, 0, 0, 1, 0.8, 1); a.solid(11.4, 1.4, 0.7, 0.7, 0.8);
      for (const [x, z] of [[12.2, 3.0], [12.2, 3.8]]) B.cyl(x, 0, z, 0.3, 0.7, '#6b4a2e', 9, 0.22);
      a.kit('kk_shelf_small_candles', 2.4, D - 0.45, 1, Math.PI); a.kit('kk_jar_a', 2.0, D - 0.45, 3, 0, 0.99); a.kit('kk_jar_b', 2.6, D - 0.45, 3, 0, 0.99); a.kit('kk_jar_c', 2.3, D - 0.45, 3, 0, 0.62);
      // tranh thuỷ mặc (núi, sương, thuyền) + chậu cây cảnh + đèn lồng giấy
      const ink = (g, w, h) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a22'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, h * (0.55 + k * 0.1)); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.55 + k * 0.1) - Math.abs(Math.sin(x * 0.02 + k * 2)) * h * (0.3 - k * 0.05)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); } g.fillStyle = '#2a2a2a'; g.fillRect(w * 0.6, h * 0.82, 26, 4); g.fillStyle = '#a8281c'; g.fillRect(w - 26, 10, 14, 18); g.strokeStyle = '#6b4a2e'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); };
      a.text(192, 320, ink, 0.9, 1.5, 9.5, 2.0, D - 0.3, Math.PI); a.text(320, 192, ink, 1.6, 0.96, 0.33, 2.0, 4.0, Math.PI / 2);
      a.kit('furn_cactus_pot', 1.0, 1.2, 0.6); B.cyl(10.0, 0, D - 0.7, 0.3, 0.32, '#3d6f9a', 8, 0.24); B.add(new THREE.DodecahedronGeometry(0.4, 0), '#4f8a3a', 10.0, 0.62, D - 0.7, 0, 0, 0, 1.3, 0.6, 1);
      for (const x of [3.5, 9.5]) { lantern(B, x, 2.9, 4.4, { col: '#f4efe2', glow: '#ffe7a0' }); a.halo(x, 2.7, 4.4); }
      vnRail(B, 0.5, 0.6, 4.6, 0.6, 0, { h: 0.6 }); vnRail(B, 8.4, 0.6, 12.5, 0.6, 0, { h: 0.6 });
      a.npc('student-female-e', 1.55, { role: 'adult', old: true, shirt: '#6b8a5a', pants: '#3a3344' }, 6.5, 6.0, Math.PI, { name: 'bà Lan pha trà', lines: ['Trà ngon cần <b>nước sôi để nguội chừng 85 – 90 °C</b>; nước sôi sùng sục làm lá trà non bị "chín", đắng chát.', 'Uống trà phải chậm: <b>nhìn</b> màu nước, <b>ngửi</b> hương, <b>nếm</b> vị — dùng cả 3 giác quan đó con.', '<b>Trà sen</b> Hà Nội: ủ trà khô trong bông sen qua đêm cho trà hút hương. Một cân trà cần cả nghìn bông sen!'] });
      a.hot(6.5, 2.4, '🍵 Ngồi thưởng trà · thở chậm', () => fact('🍵 Hít vào chậm <b>4 nhịp</b> … giữ <b>4 nhịp</b> … thở ra <b>6 nhịp</b>. Thở ra dài hơn hít vào giúp tim đập chậm lại, người bình tĩnh — thử trước giờ kiểm tra nhé!', 8000), { r: 2.2 });
      a.hot(11.4, 2.4, '🫖 Ấm nước & nhiệt độ', () => fact('🫖 Nước sôi ở <b>100 °C</b> (ngang mực nước biển). Lên núi cao áp suất không khí thấp, nước sôi ở nhiệt độ <b>thấp hơn</b> — trên đỉnh núi cao 5 000 m chỉ khoảng 83 °C!'), { r: 1.6 });
      a.hot(3.0, 5.0, '🧠 3 câu hỏi nhà trà', () => quiz('zen-tea', { s: ['kh', 'lsdl'], tag: 'chua', title: 'Nhà trà Lá Tre', ava: '🍵' }), { r: 1.6 });
    },
  });

  // ---------- phần ngoài ----------
  ext({
    id: 'zen-out', c: [TX, TZ], load: 160,
    build() {
      const g = new THREE.Group(), B = new Batch();
      // sân gạch trước cổng đền + lư hương lớn + 2 đèn đá; (khung đền: lz > 3 là ngoài cổng)
      const yard = new THREE.Group(); yard.position.set(TX, ty, TZ); yard.rotation.y = ROT; g.add(yard);
      const Y = new Batch(); brickYard(Y, -5.5, 5.5, 5.4, 11.6, 0.04);
      Y.cyl(0, 0.07, 8.8, 0.55, 0.12, VN.stone, 10); Y.cyl(0, 0.19, 8.8, 0.45, 0.55, '#8a6a3a', 10, 0.55); for (const s of [-1, 1]) Y.add(new THREE.TorusGeometry(0.16, 0.04, 4, 8), '#8a6a3a', s * 0.55, 0.62, 8.8, 0, 0, Math.PI / 2);
      for (let k = 0; k < 3; k++) Y.cyl(-0.1 + k * 0.1, 0.74, 8.8, 0.01, 0.4, '#c9a36a', 3);
      for (const s of [-1, 1]) { Y.cyl(s * 4.2, 0.07, 6.2, 0.32, 0.9, VN.stone, 6); Y.box(s * 4.2 - 0.38, s * 4.2 + 0.38, 0.97, 1.5, 5.82, 6.58, '#d9cfb6'); Y.add(new THREE.ConeGeometry(0.55, 0.45, 4), VN.stone, s * 4.2, 1.72, 6.2, Math.PI / 4); }
      const ym = new THREE.Mesh(Y.build(), matV()); ym.receiveShadow = ym.castShadow = true; ym.name = 'zen-yard'; yard.add(ym);
      const [ix, iz] = TW(0, 8.8); ctx.colliders.push({ x: ix, z: iz, r: 0.65 });
      for (const s of [-1, 1]) { const [lx, lz] = TW(s * 4.2, 6.2); ctx.colliders.push({ x: lx, z: lz, r: 0.45 }); }
      // đình lục giác → Nhà trà: bàn trà thấp, nệm, biển, mành tre
      const pav = new THREE.Group(); const [px, pz] = ZW(PAV.u, PAV.v); pav.position.set(px, py, pz); pav.rotation.y = ROT; g.add(pav);
      const P = new Batch(); P.box(-0.6, 0.6, 0, 0.32, -0.4, 0.4, VN.wood); P.add(new THREE.SphereGeometry(0.1, 8, 6), '#7a3a2a', 0, 0.42, 0); for (let k = 0; k < 3; k++) P.cyl(Math.cos(k * 2.1) * 0.28, 0.32, Math.sin(k * 2.1) * 0.22, 0.04, 0.05, '#f4efe2', 6);
      for (const [x, z] of [[-1, 0], [1, 0], [0, -0.85], [0, 0.85]]) P.box(x - 0.3, x + 0.3, 0, 0.08, z - 0.3, z + 0.3, '#8e1f16');
      lantern(P, PAV.r - 0.5, 2.0, 0, { col: '#f4efe2', glow: '#ffe7a0' });
      const pm = new THREE.Mesh(P.build(), matV()); pm.name = 'zen-tea-props'; pav.add(pm);
      const c = document.createElement('canvas'); c.width = 384; c.height = 112; panel(c.getContext('2d'), 384, 112, { bg: '#4f6a3a', fg: '#f6e7b5', border: '#c9b06a', lines: ['🍵 NHÀ TRÀ LÁ TRE'], sub: 'mời vào thưởng trà', size: 0.5 });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.55), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); sp.position.set(PAV.r + 0.3, 2.2, 0); sp.rotation.y = Math.PI / 2; pav.add(sp);
      return { g };
    },
  });
  return { hall, tea };
}
