// rooms/village.js — LÀNG CỔ VIỆT NAM: Chính điện ĐÌNH LÀNG vào được (phần ngoài đình nâng cấp trong regions/build.js: mái ngói cong
// 2 tầng có đầu đao, cột lim chân tảng, sân gạch Bát Tràng, trụ biểu, lư hương).
// Trong 21 × 13 m, trần 7,5 m (3 gian 2 chái): 3 hàng cột lim, hậu cung có ngai + bài vị Thành hoàng, đôi hạc chầu, hoành phi
// "LÀNG YÊN NGƯỜI THUẬN" + câu đối tự đặt, kiệu rước hội làng, cờ ngũ sắc, trống đồng mô phỏng (hoa văn tự vẽ), chiếu họp việc làng,
// cửa võng chạm mây (atlas), bàn ghi sổ làng; cụ Từ giữ đình kể chuyện; câu hỏi đình làng (learn.js tag dinh).
import * as THREE from 'three';
import { panel } from './core.js';
import { VN, vnFrame, hoanhPhi, cauDoi, brickYard, lantern, vnRail } from './vn.js';
import { bell } from './props.js';

export default function (ctx, { rooms, quiz, fact }) {
  const RG = ctx.regions && (ctx.regions.list || ctx.regions.regions);
  const c = [-660, 140];   // tâm vùng Làng Cổ (regions/plan.js)
  const D = [34, -34], dv = 4, Y = 1.6;
  const dinh = rooms.add({
    id: 'village-dinh', name: 'Đình làng Cổ', icon: '⛩️', W: 21, D: 13, H: 7.5, wall: '#93402a', base: '#5a3a22', floor: false, void: '#221812',
    door: { x: c[0] + D[0], z: c[1] + D[1] + dv + 0.6, y: Y + 0.45, ry: Math.PI }, auto: false, shot: { yaw: 0.45, dist: 17, back: 14, pitch: 0.3 },
    greet: '"Cây đa, bến nước, sân đình" — đình là ngôi nhà chung của cả làng. Tìm hiểu từng góc bằng phím <b>E</b>.',
    build(a) {
      const { B } = a, W = 21, D2 = 13;
      brickYard(B, 0, W, 0, D2, 0.03);
      a.wall(0, 0, W, 0, { gaps: [[9.5, 11.5, 3.0]], col: '#7a3f22', top: VN.gold, h: 7.5 }); a.wall(0, D2, W, D2, { col: '#93402a', top: VN.gold, h: 7.5 });
      a.wall(0, 0, 0, D2, { col: '#93402a', h: 7.5 }); a.wall(W, 0, W, D2, { col: '#93402a', h: 7.5 });
      for (const [a0, a1] of [[1.0, 8.5], [12.5, 20.0]]) { B.box(a0, a1, 0.2, 3.0, 0.16, 0.22, VN.wood); for (let x = a0 + 0.2; x < a1; x += 0.32) B.box(x - 0.04, x + 0.04, 0.9, 2.9, 0.2, 0.26, VN.woodL); }
      // 3 hàng cột lim (gian giữa rộng 5 m — Fibonacci, gian bên 3 m), xà, kẻ chạm
      vnFrame(B, [2, 5, 8, 13, 16, 19], [3.0, 7.0, 10.6], 0, 6.6, { r: 0.3 });
      for (const x of [2, 5, 8, 13, 16, 19]) for (const z of [3.0, 7.0, 10.6]) a.solid(x, z, 0.7, 0.7, 6.6);
      for (const x of [5, 8, 13, 16]) B.add(new THREE.BoxGeometry(0.18, 0.5, 4.2).rotateX(0.15), VN.wood, x, 7.0, 5.0);
      // cửa võng (vòm gỗ chạm mây) trước hậu cung
      a.text(640, 160, (g, w, h) => { g.fillStyle = '#7e1a12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2b043'; g.lineWidth = 6; for (let k = 0; k < 9; k++) { const x = 40 + k * 70; g.beginPath(); g.arc(x, h * 0.55, 26, Math.PI, 0); g.arc(x + 26, h * 0.55, 12, Math.PI, 0, true); g.stroke(); } g.fillStyle = '#e2b043'; g.fillRect(0, h - 14, w, 8); g.fillRect(0, 6, w, 8); }, 8, 2.0, 10.5, 5.4, 10.6 - 0.36, Math.PI);
      // hậu cung: bệ 3 cấp, ngai thờ + bài vị, đôi hạc trên lưng rùa, bát hương, mâm bồng
      for (let k = 0; k < 3; k++) B.box(7.6 + k * 0.5, 13.4 - k * 0.5, 0, 0.4 * (k + 1), 11.0 + k * 0.4, 12.7, k % 2 ? VN.lac : '#a8281c');
      a.solid(10.5, 11.8, 6, 1.9, 1.2);
      B.box(9.9, 11.1, 1.2, 2.5, 12.0, 12.6, VN.gold); B.box(10.0, 11.0, 2.5, 2.8, 12.0, 12.6, VN.lac); B.box(9.8, 11.2, 2.8, 3.0, 11.95, 12.65, VN.gold);
      a.text(96, 256, (g, w, h) => { g.fillStyle = '#7e1a12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f3cf6a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#f3cf6a'; g.textAlign = 'center'; g.font = 'bold 22px serif'; ['THÀNH', 'HOÀNG', 'LÀNG'].forEach((t, i) => g.fillText(t, w / 2, 70 + i * 60)); }, 0.45, 1.2, 10.5, 1.95, 11.98, Math.PI);
      for (const s of [-1, 1]) { const x = 10.5 + s * 2.1; B.add(new THREE.SphereGeometry(0.4, 8, 6), '#5b7a3a', x, 1.42, 11.6, 0, 0, 0, 1, 0.45, 1.25); B.cyl(x, 1.55, 11.6, 0.03, 1.3, '#f4efe2', 5); B.add(new THREE.SphereGeometry(0.2, 8, 6), '#f4efe2', x, 2.95, 11.6, 0, 0, 0, 0.8, 0.9, 1.5); B.add(new THREE.CylinderGeometry(0.025, 0.04, 0.7, 5).rotateX(0.5), '#f4efe2', x, 3.3, 11.75); B.add(new THREE.ConeGeometry(0.03, 0.22, 4).rotateX(Math.PI / 2 + 0.3), '#c9973a', x, 3.6, 11.95); }
      B.cyl(10.5, 1.2, 11.0, 0.22, 0.24, '#b9873a', 10, 0.26); for (const x of [9.4, 11.6]) { B.cyl(x, 1.2, 11.1, 0.18, 0.1, VN.gold, 10, 0.08); B.add(new THREE.SphereGeometry(0.18, 8, 6), x < 10 ? '#f2a03a' : '#7fbf5e', x, 1.42, 11.1); }
      hoanhPhi(a, 10.5, 6.2, D2 - 0.2, Math.PI, ['LÀNG YÊN NGƯỜI THUẬN'], { w: 5.6, sub: 'Đình làng Cổ' });
      cauDoi(a, 10.5, 3.5, 10.6 - 0.36, Math.PI, 'Uống nước nhớ nguồn ơn tiên tổ', 'Ăn quả nhớ người giữ nếp làng', { gap: 2.5, h: 3.4 });
      // kiệu rước (gian trái) + cờ ngũ sắc + bát bửu
      { const x = 3.5, z = 8.8; B.box(x - 0.8, x + 0.8, 0.6, 1.5, z - 0.6, z + 0.6, VN.lac); B.box(x - 0.9, x + 0.9, 1.5, 1.6, z - 0.7, z + 0.7, VN.gold); for (const s of [-1, 1]) B.box(x - 1.9, x + 1.9, 0.75, 0.85, z + s * 0.5 - 0.05, z + s * 0.5 + 0.05, VN.woodL); B.add(new THREE.ConeGeometry(0.9, 0.9, 4), '#e2b043', x, 2.05, z, Math.PI / 4); for (const dx of [-1.6, 1.6]) for (const s of [-1, 1]) B.box(x + dx - 0.06, x + dx + 0.06, 0, 0.75, z + s * 0.5 - 0.06, z + s * 0.5 + 0.06, VN.wood); a.solid(x, z, 3.8, 1.3, 2.4); }
      ['#d8342a', '#f2c443', '#3d8fd9', '#4f9a4a', '#f4efe2'].forEach((col, i) => { const x = 16.2 + i * 0.55; B.cyl(x, 0, 12.4, 0.03, 3.2, VN.woodL, 5); B.add(new THREE.BoxGeometry(0.5, 0.9, 0.02), col, x + 0.27, 2.7, 12.4); });
      // trống đồng (mô phỏng, hoa văn tự vẽ: sao giữa, vòng chim bay)
      { const x = 16.5, z = 8.8; B.cyl(x, 0, z, 0.9, 0.85, '#7a5a2a', 18, 1.0); a.solid(x, z, 1.9, 1.9, 0.9); a.text(256, 256, (g, w) => { g.fillStyle = '#8a6a2e'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#d4a24a'; g.lineWidth = 3; for (const r of [30, 60, 90, 118]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.fillStyle = '#f2c443'; g.beginPath(); for (let k = 0; k < 28; k++) { const t = k / 28 * Math.PI * 2, r = k % 2 ? 10 : 30; g.lineTo(128 + Math.cos(t) * r, 128 + Math.sin(t) * r); } g.fill(); for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2, xx = 128 + Math.cos(t) * 104, yy = 128 + Math.sin(t) * 104; g.save(); g.translate(xx, yy); g.rotate(t + Math.PI / 2); g.beginPath(); g.moveTo(-12, 0); g.lineTo(0, -6); g.lineTo(12, 0); g.lineTo(0, 3); g.fill(); g.restore(); } }, 1.8, 1.8, x, 0.87, z, 0, -Math.PI / 2); }
      // chiếu họp việc làng + án thư ghi sổ
      for (const x of [7.4, 13.6]) B.box(x - 1.5, x + 1.5, 0.03, 0.05, 4.2, 6.2, '#c9b06a');
      B.box(9.4, 11.6, 0, 0.55, 4.6, 5.4, VN.wood); B.box(9.3, 11.7, 0.55, 0.6, 4.5, 5.5, VN.woodL); a.solid(10.5, 5.0, 2.4, 1.0, 0.6);
      B.box(10.0, 10.9, 0.6, 0.66, 4.8, 5.2, '#f3ead6'); B.cyl(11.2, 0.6, 5.0, 0.05, 0.12, '#2a2a2a', 6);
      // chuông + đèn lồng
      for (const x of [1.4]) { B.box(x - 0.08, x + 0.08, 0, 2.6, 11.6, 11.8, VN.wood); B.box(x - 0.3, x + 0.9, 2.5, 2.62, 11.6, 11.8, VN.wood); bell(B, x + 0.55, 1.95, 11.7, 0.3); }
      for (const x of [3.5, 10.5, 17.5]) for (const z of [5.0, 8.8]) { lantern(B, x, 4.8, z, { r: 0.28 }); a.halo(x, 4.6, z); }
      a.light(10.5, 2.2, 11.2, '#ffb070', 1.3, 10); a.light(10.5, 5.5, 6.5, '#ffd9a0', 0.9, 16);   // hậu cung · đèn lồng
      vnRail(B, 7.4, 10.4, 13.6, 10.4, 0, { h: 0.7 });
      a.npc('student-male-a', 1.66, { role: 'adult', old: true, shirt: '#2a2a33', pants: '#f4efe2', hat: '#2a2a33' }, 6.4, 5.4, -0.6, { name: 'cụ Từ giữ đình', lines: ['Đình thờ <b>Thành hoàng</b> — vị thần che chở cho làng. Ở đây dân làng họp bàn việc chung, xử việc làng, và mở <b>hội làng</b> mỗi mùa xuân.', 'Cột đình làm bằng <b>gỗ lim</b>, kê trên <b>chân tảng đá</b>, ghép mộng không cần đinh. Mái nặng nhờ <b>đầu đao</b> cong vút mà trông vẫn nhẹ nhàng.', 'Ngày hội, dân làng rước <b>kiệu</b>, phất <b>cờ ngũ sắc</b>, đánh trống, chơi kéo co, đấu vật, thả diều.'] });
      a.hot(10.5, 9.0, '📜 Hoành phi, câu đối & hậu cung', () => fact('📜 <b>Hậu cung</b> là gian trong cùng, đặt ngai và <b>bài vị Thành hoàng</b>. <b>Đôi hạc đứng trên lưng rùa</b>: hạc bay cao, rùa sống lâu — mong làng bền vững. Câu đối: "Uống nước nhớ nguồn ơn tiên tổ — Ăn quả nhớ người giữ nếp làng".'), { r: 2.2 });
      a.hot(16.5, 7.2, '🥁 Trống đồng (mô phỏng)', () => fact('🥁 <b>Trống đồng Đông Sơn</b> của người Việt cổ thời <b>Văn Lang</b> (khoảng 2 500 năm trước): giữa mặt trống là <b>ngôi sao nhiều cánh</b> (Mặt Trời), quanh là chim Lạc bay, người giã gạo, nhà sàn, thuyền. Trống này là bản mô phỏng hoa văn đơn giản.'), { r: 2 });
      a.hot(3.5, 7.0, '🎏 Kiệu rước & hội làng', () => fact('🎏 <b>Hội làng</b> mở vào mùa xuân: rước kiệu Thành hoàng quanh làng, cờ <b>ngũ sắc</b> (5 màu: đỏ, vàng, xanh dương, xanh lá, trắng), đánh trống, rồi các trò chơi dân gian: kéo co, đấu vật, đánh đu, bịt mắt bắt dê.'), { r: 2 });
      a.hot(10.5, 3.8, '🧠 3 câu hỏi về đình làng', () => quiz('village-dinh', { s: 'lsdl', tag: 'dinh', title: 'Đình làng Cổ', ava: '⛩️' }), { r: 1.6 });
    },
  });
  return { dinh, RG };
}
