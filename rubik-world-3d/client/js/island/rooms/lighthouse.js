// rooms/lighthouse.js — HẢI ĐĂNG MŨI SÓNG: Nhà gác đèn vào được (bảo tàng hàng hải nhỏ) + phần ngoài bến/đảo đá thêm chi tiết.
// Nội thất 21 × 13 m (Fibonacci, 21/13 ≈ φ), trần 4,2 m: phòng hải đồ phía trước, phòng ngủ + bếp phía sau (vách ngăn có 2 lối).
// Đồ: bàn hải đồ (bản đồ vẽ tay đảo Rubik), bánh lái, mỏ neo, kính viễn vọng, phao cứu sinh, chuông ca trực, thuyền trong chai,
// bảng cờ hiệu + mã Morse, khí áp kế, quả địa cầu, tủ mô hình tàu (Kenney Pirate Kit CC0), lưới treo, dây thừng, thùng gỗ.
// Ngoài: hiên mái ngói cong + biển tên trước cửa nhà, thuyền chèo buộc bến, thuyền buồm neo ngoài khơi, xác tàu "Sóng Bạc" chìm cạnh rương,
// đá ghềnh dưới chân vách, thùng – lưới – dây trên cầu tàu.
import * as THREE from 'three';
import { C, ROT, Y0, PIER, CRAG, isleH, toWorld, toLocal, N } from '../lighthouse/plan.js';
import { HOUSE } from '../lighthouse/build.js';
import { Batch } from '../academy/geo.js';
import { matV } from '../sample/palette.js';
import { placeKit } from '../kit.js';
import { panel } from './core.js';
import { VN, vnRoof, vnColumn, lantern } from './vn.js';
import { shipWheel, anchor, ringBuoy, telescope, bell, ropeCoil, hangNet, globe } from './props.js';

const FLAGS = [['A', '#fff', '#2b5bd7', 'v'], ['B', '#d8342a', null, ''], ['C', '#2b5bd7', '#fff', 'h3'], ['D', '#f2c443', '#2b5bd7', 'h3'], ['E', '#2b5bd7', '#d8342a', 'h'], ['F', '#fff', '#d8342a', 'd'], ['G', '#f2c443', '#2b5bd7', 'v6'], ['H', '#fff', '#d8342a', 'v']];

export default function (ctx, { rooms, ext, quiz, fact }) {
  const [hx, hz] = toWorld(HOUSE.e, HOUSE.n + 3.35), ry = Math.atan2(-N[0], -N[1]);
  const keeper = rooms.add({
    id: 'lh-house', name: 'Nhà gác đèn · Bảo tàng Hàng hải', icon: '⚓', W: 21, D: 13, H: 4.2, wall: '#e8dfc8', base: '#5a4636', floor: '#a7774a', void: '#1d2a3a',
    door: { x: hx, z: hz, y: Y0, ry }, shot: { yaw: 1.25, dist: 9, back: 3.4, pitch: 0.36 }, greet: 'Đồ nghề đi biển của ông Bảy: hải đồ, la bàn, cờ hiệu… Lại gần đồ vật bấm <b>E</b> để tìm hiểu.',
    build(a) {
      const { B, W, D } = { B: a.B, W: 21, D: 13 };
      // sàn ván gỗ (sọc dọc) + thảm
      for (let x = 0; x < W; x += 0.55) B.box(x + 0.01, x + 0.54, 0.0, 0.02, 0.05, D - 0.05, (x / 0.55 | 0) % 3 ? '#a7774a' : '#97693f');
      // tường: trước (cửa giữa), sau, 2 bên; vách ngăn z = 8 có 2 lối
      a.wall(0, 0, W, 0, { gaps: [[9.5, 11.5]], top: '#7a5a3a' }); a.wall(0, D, W, D, { top: '#7a5a3a' });
      a.wall(0, 0, 0, D, { top: '#7a5a3a' }); a.wall(W, 0, W, D, { top: '#7a5a3a' });
      a.wall(0, 8, W, 8, { h: 3.4, gaps: [[3.4, 5.4], [15.6, 17.6]], col: '#d9cfb6', top: '#7a5a3a' });
      // xà trần gỗ (nhìn từ trên xuống thấy khung nhà)
      for (let x = 3.4; x < W; x += 3.4) B.box(x - 0.12, x + 0.12, 3.95, 4.2, 0, D, '#6b4a2e');
      // cửa sổ "nhìn ra biển" (tranh vẽ trên atlas): 2 bên cửa chính + tường bên
      const sea = (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd3f0'); gr.addColorStop(0.55, '#d8f0fb'); gr.addColorStop(0.56, '#2f86b8'); gr.addColorStop(1, '#1d5f8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffffaa'; for (let i = 0; i < 9; i++) g.fillRect((i * 53) % w, h * 0.62 + (i * 17) % (h * 0.3), 22, 2); g.fillStyle = '#f7efdc'; g.beginPath(); g.moveTo(w * 0.7, h * 0.55); g.lineTo(w * 0.78, h * 0.55); g.lineTo(w * 0.74, h * 0.3); g.fill(); g.strokeStyle = '#5a3a22'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.lineWidth = 6; g.stroke(); };
      for (const x of [4.5, 16.5]) a.text(256, 192, sea, 1.6, 1.2, x, 2.0, 0.17);
      for (const z of [3.5]) { a.text(256, 192, sea, 1.6, 1.2, 0.17, 2.0, z, Math.PI / 2); a.text(256, 192, sea, 1.6, 1.2, W - 0.17, 2.0, z, -Math.PI / 2); }
      // ===== PHÒNG HẢI ĐỒ =====
      // bàn hải đồ giữa phòng + bản đồ vẽ tay
      B.box(8.9, 12.1, 0.86, 0.94, 3.9, 5.9, '#6b4a2e'); for (const [px, pz] of [[9.1, 4.1], [11.9, 4.1], [9.1, 5.7], [11.9, 5.7]]) B.box(px - 0.07, px + 0.07, 0, 0.86, pz - 0.07, pz + 0.07, '#5a3a22');
      a.solid(10.5, 4.9, 3.3, 2.1, 0.94);
      a.text(512, 320, (g, w, h) => {
        g.fillStyle = '#efe0b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a3a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
        g.strokeStyle = '#b9a27a'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); }
        g.fillStyle = '#8fbf6a'; g.beginPath(); g.ellipse(w * 0.62, h * 0.42, 92, 70, 0.3, 0, 7); g.fill(); g.fillStyle = '#a2c97c'; g.beginPath(); g.ellipse(w * 0.3, h * 0.7, 36, 26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.85, h * 0.8, 18, 14, 0, 0, 7); g.fill();
        g.fillStyle = '#d8342a'; g.beginPath(); g.arc(w * 0.22, h * 0.24, 7, 0, 7); g.fill(); g.strokeStyle = '#d8342a'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.arc(w * 0.22, h * 0.24, 40, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w * 0.22, h * 0.24); g.quadraticCurveTo(w * 0.4, h * 0.1, w * 0.52, h * 0.34); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#3a2a1a'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('HẢI ĐỒ ĐẢO RUBIK', w / 2, 30); g.font = '15px serif'; g.fillText('Đảo Rubik', w * 0.62, h * 0.44); g.fillText('Hải đăng Mũi Sóng', w * 0.22, h * 0.24 + 26); g.fillText('Học viện', w * 0.3, h * 0.7 + 4);
        const cx = w * 0.86, cy = h * 0.22; g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4, r = k % 2 ? 18 : 38; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(t) * r, cy - Math.cos(t) * r); g.stroke(); } g.font = 'bold 16px serif'; g.fillText('B', cx, cy - 44);
      }, 2.9, 1.8, 10.5, 0.955, 4.9, Math.PI, -Math.PI / 2);
      for (const [x, z, r] of [[9.2, 4.2, 0.4], [11.7, 5.5, -0.3]]) a.kit('kk_candle_triple', x, z, 0.5, r, 0.94);
      for (const [x, z] of [[9.2, 4.2], [11.7, 5.5]]) a.halo(x, 1.25, z);   // quầng nến
      a.light(10.5, 2.0, 4.9, '#ffb070', 1.2, 9); a.light(10.5, 3.2, 10.5, '#ffd9a0', 0.9, 12);   // ánh nến bàn hải đồ · phòng trong
      // tường trái: bánh lái lớn + mỏ neo dựng + phao
      shipWheel(B, 0.32, 2.0, 4.2, Math.PI / 2, 0.75); B.box(0.15, 0.3, 1.9, 2.1, 4.1, 4.3, '#5a3a22');
      anchor(B, 1.0, 1.15, 6.6, Math.PI / 2, 1.3); a.solid(1.0, 6.6, 1.2, 0.6, 1.6);
      for (const z of [1.6, 6.9]) ringBuoy(B, 0.25, 2.6, z, Math.PI / 2);
      // tường phải: kính viễn vọng bên cửa sổ, quả địa cầu, khí áp kế + đồng hồ tàu
      telescope(B, W - 1.4, 0, 2.2, -Math.PI / 2 - 0.3, 0.32); a.solid(W - 1.4, 2.2, 0.8, 0.8, 1.8);
      globe(B, W - 1.6, 0, 5.6, 0.34); a.solid(W - 1.6, 5.6, 0.7, 0.7, 1.2);
      for (const [z, lbl] of [[5.0, 'baro'], [6.6, 'clock']]) { B.add(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18).rotateZ(Math.PI / 2), '#c9973a', W - 0.22, 2.5, z); a.text(128, 128, (g, w, h) => { g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; g.beginPath(); g.moveTo(64 + Math.sin(t) * 48, 64 - Math.cos(t) * 48); g.lineTo(64 + Math.sin(t) * 56, 64 - Math.cos(t) * 56); g.stroke(); } g.fillStyle = '#3a2a1a'; g.font = 'bold 13px serif'; g.textAlign = 'center'; g.fillText(lbl === 'baro' ? 'MƯA  ·  NẮNG' : 'GIỜ TÀU', 64, 92); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(lbl === 'baro' ? 96 : 64, lbl === 'baro' ? 44 : 22); g.stroke(); }, 0.56, 0.56, W - 0.27, 2.5, z, -Math.PI / 2); }
      // tường trước: chuông ca trực cạnh cửa + cờ hiệu nhỏ
      B.box(7.6, 7.7, 2.6, 3.4, 0.15, 0.6, '#5a3a22'); B.box(7.6, 8.4, 3.3, 3.4, 0.4, 0.6, '#5a3a22'); bell(B, 8.1, 2.95, 0.5, 0.2);
      // tủ kính mô hình tàu (dọc vách ngăn phía trước) + thuyền trong chai
      B.box(5.2, 8.6, 0, 0.9, 7.25, 7.85, '#6b4a2e'); B.box(5.2, 8.6, 0.9, 0.95, 7.25, 7.85, '#c9973a'); a.solid(6.9, 7.55, 3.4, 0.6, 0.95);
      a.kit('pk_ship_small', 5.9, 7.55, 0.07, Math.PI / 2, 0.95); a.kit('pk_ship_medium', 7.1, 7.55, 0.06, Math.PI / 2, 0.95); a.kit('pk_bottle_large', 8.1, 7.55, 0.55, 0.3, 0.95);
      a.kit('boat_sail_a', 8.1, 7.55, 0.05, 0.3, 1.12);
      // bảng cờ hiệu quốc tế + mã Morse (vách ngăn, mặt nhìn vào phòng hải đồ)
      a.text(512, 256, (g, w, h) => {
        g.fillStyle = '#f7efdc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a3a22'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#3a2a1a'; g.font = 'bold 24px serif'; g.textAlign = 'center'; g.fillText('CỜ HIỆU HÀNG HẢI & MÃ MORSE', w / 2, 34);
        FLAGS.forEach(([ch, c1, c2, p], i) => { const x = 26 + i * 59, y = 52, s = 48; g.fillStyle = c1; g.fillRect(x, y, s, s); if (c2) { g.fillStyle = c2; if (p === 'v') g.fillRect(x + s / 2, y, s / 2, s); else if (p === 'h') g.fillRect(x, y + s / 2, s, s / 2); else if (p === 'h3') g.fillRect(x, y + s / 3, s, s / 3); else if (p === 'v6') for (let k = 1; k < 6; k += 2) g.fillRect(x + k * s / 6, y, s / 6, s); else if (p === 'd') { g.beginPath(); g.moveTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s / 2, y + s); g.lineTo(x, y + s / 2); g.fill(); } } g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.strokeRect(x, y, s, s); g.fillStyle = '#3a2a1a'; g.font = 'bold 18px serif'; g.fillText(ch, x + s / 2, y + s + 20); });
        g.font = 'bold 30px monospace'; g.fillText('S O S', w / 2, 170); g.font = 'bold 34px monospace'; g.fillText('··· — — — ···', w / 2, 210); g.font = '16px serif'; g.fillText('Tín hiệu cấp cứu quốc tế: 3 ngắn · 3 dài · 3 ngắn', w / 2, 238);
      }, 3.2, 1.6, 10.5, 2.2, 7.82, Math.PI);
      // thùng, dây thừng, lưới treo góc phải trước
      ropeCoil(B, 18.6, 0, 7.2); ropeCoil(B, 2.5, 0, 1.4, 0.28);
      hangNet(B, 13.2, 17.8, 1.5, 3.6, 7.75, true);
      a.kit('barrels', 19.6, 6.9, 1.6, 0.4); a.kit('crate', 14, 7.1, 1, 1.57); a.kit('prop_lantern_hanging', 10.5, 4.9, 1.0, 0, 3.3);
      a.kit('kk_trunk_large_A', 2.2, 2.3, 0.8, Math.PI / 2); a.solid(2.2, 2.3, 1.1, 1.3, 0.8);
      a.kit('kk_shelves', 13.8, 0.45, 0.9, 0); a.kit('kk_books', 13.4, 0.4, 2, 0, 1.0); a.kit('kk_jar_a', 14.3, 0.4, 3, 0, 1.0); a.kit('kk_jar_c', 13.6, 0.4, 3, 0, 1.55); a.solid(13.8, 0.45, 1.9, 0.5, 1.9);
      a.kit('furn_rug', 10.5, 4.9, 1.6, 0, 0.02);
      // ===== PHÒNG NGỦ (sau, trái) =====
      B.box(0.4, 2.6, 0, 0.45, 10.2, 12.6, '#6b4a2e'); B.box(0.45, 2.55, 0.45, 0.62, 10.25, 12.55, '#f4efe2'); B.box(0.45, 2.55, 0.62, 0.66, 10.25, 11.7, '#3f6fa8'); B.box(0.4, 2.6, 0.45, 1.1, 12.55, 12.65, '#6b4a2e'); a.solid(1.5, 11.4, 2.2, 2.4, 0.66);
      a.kit('kk_pillow', 1.5, 12.2, 0.9, 0, 0.62); a.kit('kk_cabinet_half', 3.4, 12.5, 1, Math.PI); a.kit('kk_lamp_table', 3.4, 12.5, 1, 0, 0.6);
      a.kit('furn_bookshelf_full', 7.2, 12.65, 0.9, Math.PI); a.solid(7.2, 12.65, 1.9, 0.5, 1.6); a.kit('kk_armchair', 7.2, 10.6, 1, Math.PI); a.kit('furn_rug', 5.5, 10.6, 1.2, 0, 0.02);
      a.text(256, 192, (g, w, h) => { g.fillStyle = '#2b3e5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6e7b5'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('Ông Bảy · 40 năm gác đèn', w / 2, 40); g.font = '17px serif'; ['Mỗi đêm lên 144 bậc', 'lau kính, châm dầu, lên dây cót.', 'Bão to nhất: đèn vẫn sáng.'].forEach((t, i) => g.fillText(t, w / 2, 90 + i * 30)); g.strokeStyle = '#c9973a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }, 1.4, 1.05, 4.6, 2.0, 12.82, Math.PI);
      // ===== BẾP (sau, phải) =====
      B.box(18.6, 20.8, 0, 0.95, 11.6, 12.8, '#7a6a5a'); B.box(18.7, 20.7, 0.95, 1.0, 11.7, 12.7, '#3a3a3a'); B.box(19.4, 20.0, 1.0, 4.2, 12.2, 12.8, '#8a7a6a'); a.solid(19.7, 12.2, 2.2, 1.2, 1.0);
      a.kit('kk_counter', 16.6, 12.4, 0.6, Math.PI); a.solid(16.6, 12.4, 1.3, 1.3, 1.0); a.kit('kk_plate_stack', 16.6, 12.4, 0.35, 0, 0.62);
      a.kit('furn_kitchen_table', 14.2, 10.6, 0.7, 0); a.solid(14.2, 10.6, 1.4, 1.4, 0.75); for (const [x, z, r] of [[13.2, 10.6, Math.PI / 2], [15.2, 10.6, -Math.PI / 2]]) a.kit('kk_chair', x, z, 1, r);
      a.kit('kk_plate_food_B', 14.2, 10.6, 0.5, 0, 0.72); a.kit('kk_shelf_small_candles', 12.2, 12.7, 1, Math.PI); a.kit('kk_jar_b', 11.9, 12.6, 3, 0, 0.99); a.kit('prop_bucket', 18.2, 11.4, 3);
      a.kit('cat', 5.6, 10.7, 0.0028, 2.4, 0.08);
      // ===== điểm tương tác =====
      a.hot(10.5, 3.2, '🗺️ Xem hải đồ (3 câu hàng hải)', () => quiz('lh-chart', { s: 'lsdl', tag: 'hanghai', title: 'Hải đồ của ông Bảy', ava: '🗺️' }), { r: 2.4 });
      a.hot(W - 1.6, 2.6, '🔭 Nhìn qua kính viễn vọng', () => fact('🔭 <b>Kính viễn vọng</b> của người gác đèn: ống kính <b>gom ánh sáng</b> nên thấy tàu ở xa <b>10–15 hải lý</b> (1 hải lý = 1 852 m). Mặt biển cong theo Trái Đất nên tàu ở xa bị "chìm" dần: thấy <b>cột buồm trước</b>, thân tàu sau.'));
      a.hot(10.5, 6.9, '🚩 Đọc bảng cờ hiệu', () => fact('🚩 <b>Cờ hiệu hàng hải</b>: mỗi chữ cái có một lá cờ riêng, treo lên cột để "nói chuyện" với tàu khác không cần loa. Cờ <b>A</b> trắng – xanh nghĩa là "có thợ lặn dưới nước, đi chậm lại!". Ban đêm dùng đèn chớp theo <b>mã Morse</b>.'));
      a.hot(8.1, 6.6, '🍾 Ngắm thuyền trong chai', () => fact('🍾 <b>Thuyền trong chai</b>: thuyền dựng sẵn với cột buồm gập nằm, luồn qua cổ chai rồi kéo sợi chỉ cho cột buồm dựng lên. Thủy thủ xưa làm trong những ngày dài lênh đênh trên biển.'));
      a.hot(W - 0.9, 5.8, '🌡️ Xem khí áp kế', () => { const w = ctx.weather && ctx.weather.cur, rain = w && (w.r || 0) > 0.2; fact(`🌡️ <b>Khí áp kế</b> đo sức nặng của không khí. Áp suất <b>giảm nhanh</b> → mây kéo đến, sắp <b>mưa bão</b>; áp suất <b>tăng</b> → trời quang. Lúc này kim chỉ: <b>${rain ? 'MƯA' : 'NẮNG'}</b>.`); });
      a.hot(8.1, 1.4, '🔔 Gõ chuông ca trực', () => { ctx.sfx && ctx.sfx('bell'); fact('🔔 Trên tàu, cứ <b>30 phút</b> gõ chuông 1 lần; ca trực 4 giờ kết thúc bằng <b>8 tiếng chuông</b>. Thủy thủ nhìn chuông là biết giờ, không cần đồng hồ.', 6000); }, { r: 1.8 });
      a.hot(1.4, 4.4, '☸️ Bánh lái & mỏ neo', () => fact('☸️ <b>Bánh lái</b> quay bánh lái ở đuôi tàu để đổi hướng. ⚓ <b>Mỏ neo</b> móc vào đáy biển giữ tàu đứng yên. Trên hải đồ, ký hiệu ⚓ là chỗ <b>thả neo an toàn</b>.'));
    },
  });

  // ---------- phần ngoài ----------
  ext({
    id: 'lh-out', c: C, load: 233,
    build() {
      const g = new THREE.Group(); g.position.set(C[0], 0, C[1]); g.rotation.y = ROT;
      const B = new Batch(), he = HOUSE.e, hn = HOUSE.n + 3.2, kits = {}, kit = (n, e, y, nn, s = 1, r = 0) => (kits[n] = kits[n] || []).push([e, y, nn, s, r]);
      // hiên trước cửa nhà: sàn gỗ, 4 cột, mái ngói cong, biển tên, 2 đèn lồng
      B.box(he - 3.4, he + 3.4, Y0 - 0.2, Y0 + 0.03, hn - 0.2, hn + 2.4, '#9a6a3f');
      for (const e of [he - 3.1, he + 3.1]) for (const n of [hn + 2.1]) vnColumn(B, e, n, Y0 + 0.03, 2.84, 0.13);
      vnRoof(B, he - 3.4, he + 3.4, hn - 0.3, hn + 2.4, Y0 + 2.87, 1.0, { over: 0.45, lift: 0.5 });
      lantern(B, he - 1.9, Y0 + 2.45, hn + 2.0); lantern(B, he + 1.9, Y0 + 2.45, hn + 2.0);
      // xác tàu Sóng Bạc nằm nghiêng cạnh rương (đáy biển, cách tháp 55 m về hướng tây)
      const [cl, cn] = toLocal(C[0] - 55, C[1]);
      kit('pk_ship_wreck', cl + 6, -8.2, cn + 4, 1.0, 0.9);
      // thuyền chèo buộc 2 bên bến, thuyền buồm neo ngoài khơi
      kit('pk_boat_row', PIER.e1 - 8, -0.25, PIER.hw + 1.7, 1.0, 1.57); kit('pk_boat_row', PIER.e1 - 13, -0.25, -PIER.hw - 1.7, 1.0, -1.4);
      kit('pk_ship_medium', PIER.e1 + 34, -0.9, 21, 1.0, 2.6);
      // đồ trên cầu tàu: thùng, lưới, dây, mái lều, cột buồm phơi lưới
      for (const [e, n, nm, s, r] of [[PIER.e1 - 3.5, 1.05, 'barrels', 1.6, 0.3], [PIER.e1 - 5.6, -1.0, 'crate', 1.1, 0.1], [PIER.e1 - 16, 1.0, 'prop_crate_bottles', 0.7, 0]]) kit(nm, e, PIER.y, n, s, r);
      ropeCoil(B, PIER.e1 - 7.5, PIER.y, -0.9); ropeCoil(B, PIER.e1 - 1.4, PIER.y, 0.8, 0.26);
      hangNet(B, 13.5, 17.5, Y0 + 0.4, Y0 + 2.4, -16.2, true); for (const e of [13.4, 17.6]) B.cyl(e, Y0, -16.2, 0.07, 2.6, '#6b4a2e', 5);
      kit('pk_roof', PIER.e0 + 3.5, PIER.y - 0.1, -2.6, 1.0, 0);
      // đá ghềnh quanh chân vách (vách đá rõ hơn khi nhìn từ thuyền)
      for (let k = 0; k < 13; k++) { const t = k * 2.399 + 0.6, r = 30 + (k % 4) * 2.2, e = Math.cos(t) * r, n = Math.sin(t) * r; if (Math.abs(n) < 5 && e > 10) continue; kit(k % 3 ? 'rock_shore_b' : 'rock_shore_a', e, Math.min(isleH(e, n), 0) - 1.4, n, 1.1 + (k % 3) * 0.3, t * 3); }
      kit('rock_beach_a', CRAG.e - 9, -1.2, CRAG.n + 6, 1.4, 0.7);
      const m = new THREE.Mesh(B.build(), matV()); m.castShadow = m.receiveShadow = true; m.name = 'lh-arch'; g.add(m);
      Promise.all(Object.entries(kits).map(([n, l]) => placeKit(g, n, l))).catch(() => {});
      // biển tên trên hiên
      const c = document.createElement('canvas'); c.width = 512; c.height = 128; const k = c.getContext('2d'); panel(k, 512, 128, { bg: '#1f3a5a', fg: '#f6e7b5', border: '#c9973a', lines: ['⚓ NHÀ GÁC ĐÈN'], sub: 'Bảo tàng Hàng hải nhỏ · mời vào', size: 0.5 });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); sp.position.set(he, Y0 + 2.45, hn + 2.42); g.add(sp);
      return { g, decks: [] };
    },
  });
  return { keeper };
}
