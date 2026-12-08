// rooms/fishing.js — LÀNG CHÀI VỊNH ÉN: nhà lồng Chợ cá mái ngói chồng diêm (vào được: sạp cá, tôm, cua, mực + quán ăn),
// Nhà chài vào được (nhà sàn thứ 3: lưới, lờ, đó, võng, bàn thờ, bếp, mô hình ghe), bến cảng thêm thuyền buồm neo, thúng chai, sọt cá.
// Hệ (u ra khơi, v dọc bờ) của sea/site.js; nhóm ngoài: x cục bộ = −v, z cục bộ = u (giống sea/village.js).
import * as THREE from 'three';
import { BAY, toW, PIER_V, PIER_U1, DECK_Y, HOUSES } from '../sea/site.js';
import { Batch } from '../academy/geo.js';
import { matV } from '../sample/palette.js';
import { placeKit } from '../kit.js';
import { panel } from './core.js';
import { VN, vnRoof, vnColumn, lantern, hoanhPhi, brickYard } from './vn.js';
import { ropeCoil, hangNet, ringBuoy, anchor, shipWheel } from './props.js';

const ICE = '#dff3fb', TILE = '#e9e4da', TILE2 = '#cfd8dc';

export default function (ctx, { rooms, ext, quiz, fact }) {
  const V = ctx.sea && ctx.sea.village; if (!V) return;
  const H = ctx.terrain.heightAt, su = V.shoreU(PIER_V);
  // nhà lồng chợ: 13 m theo u (sâu) × 21 m theo v (dài), mặt tiền nhìn ra cầu tàu; nền đá cao hơn đất cao nhất 0,35 m
  const M = { u0: su - 33, u1: su - 20, v0: PIER_V - 10.5, v1: PIER_V + 10.5 };
  // nền bậc thềm: cao độ = trung bình đất trước/sau (đào sau, đắp trước) → mặt tiền có dãy bậc đá xuống sân
  const hAt = u => { let s = 0, n = 0; for (let v = M.v0; v <= M.v1; v += 3) { s += H(...toW(u, v)); n++; } return s / n; };
  const front = Math.max(0.6, hAt(M.u1 + 3)); M.y = Math.max(front + 0.35, (front + hAt(M.u0)) / 2 + 0.2); M.front = front;
  M.n = Math.max(2, Math.ceil((M.y - front) / 0.17)); M.rise = (M.y - front) / M.n;
  const [mx, mz] = toW(M.u1 + 0.1, PIER_V), inward = Math.atan2(-BAY.D[0], -BAY.D[1]);
  const market = rooms.add({
    id: 'fish-market', name: 'Chợ cá & Quán Vịnh Én', icon: '🐟', W: 21, D: 13, H: 5.5, wall: '#efe3c6', base: '#8d877c', floor: '#cfc6b4', void: '#22303a',
    door: { x: mx, z: mz, y: M.y, ry: inward }, shot: { yaw: 0.55, dist: 15, back: 12, pitch: 0.28 },
    greet: 'Sạp cá tươi buổi sớm và quán ăn của làng chài. Lại gần từng sạp bấm <b>E</b> để biết tên các loài hải sản.',
    build(a) {
      const { B } = a, W = 21, D = 13;
      // sàn gạch men (sạch, dễ rửa) + rãnh thoát nước giữa lối đi
      for (let x = 0; x < W; x += 1) for (let z = 0; z < D; z += 1) B.box(x + 0.02, x + 0.98, 0, 0.02, z + 0.02, z + 0.98, (x + z) % 2 ? TILE : TILE2);
      B.box(10.3, 10.7, 0.0, 0.025, 0.5, 8, '#8a9aa0');
      a.wall(0, 0, W, 0, { gaps: [[9.5, 11.5]], top: VN.wood }); a.wall(0, D, W, D, { top: VN.wood }); a.wall(0, 0, 0, D, { top: VN.wood }); a.wall(W, 0, W, D, { top: VN.wood });
      // vì kèo gỗ + cột (nhìn từ trên thấy khung nhà lồng)
      for (const x of [5.25, 10.5, 15.75]) { for (const z of [4.3, 8.6]) vnColumn(B, x, z, 0, 5.3, 0.17); B.box(x - 0.12, x + 0.12, 5.1, 5.4, 0, D, VN.woodL); }
      for (const z of [4.3, 8.6]) B.box(0, W, 5.2, 5.4, z - 0.1, z + 0.1, VN.woodL);
      for (const x of [5.25, 10.5, 15.75]) for (const z of [4.3, 8.6]) a.solid(x, z, 0.45, 0.45, 5);
      // ===== 6 SẠP HẢI SẢN (2 dãy dọc lối giữa) =====
      const SP = [
        { x: 2.6, z: 2.6, n: 'Cá thu · cá ngừ', c: '#3d7fc4', f: '🐟 <b>Cá thu, cá ngừ</b> bơi rất nhanh ngoài khơi xa, thân hình thoi như quả ngư lôi để rẽ nước. Cá ngừ đại dương có thể bơi <b>70 km/h</b>!' },
        { x: 2.6, z: 6.4, n: 'Mực · bạch tuộc', c: '#c46ad9', f: '🦑 <b>Mực</b> có 10 xúc tu, <b>bạch tuộc</b> có 8. Gặp nguy hiểm chúng phun <b>mực đen</b> làm mờ nước rồi phóng đi bằng cách phụt nước như tên lửa.' },
        { x: 2.6, z: 10.2, n: 'Cua · ghẹ', c: '#d9785a', f: '🦀 <b>Cua, ghẹ</b> có 10 chân (2 càng + 8 chân bò), bò <b>ngang</b>. Vỏ cứng là bộ xương ngoài — muốn lớn phải <b>lột xác</b>.' },
        { x: 18.4, z: 2.6, n: 'Tôm · tép', c: '#ff8a5a', f: '🦐 <b>Tôm</b> bơi giật lùi bằng cách cong đuôi thật nhanh. Tôm sống có màu xám xanh, <b>nấu chín mới đỏ</b> vì sắc tố đỏ lộ ra khi gặp nóng.' },
        { x: 18.4, z: 6.4, n: 'Nghêu · sò · ốc', c: '#e3b85a', f: '🐚 <b>Nghêu, sò</b> là động vật thân mềm, sống trong 2 mảnh vỏ, lọc nước biển để ăn tảo nhỏ — mỗi con lọc sạch hàng chục lít nước mỗi ngày.' },
        { x: 18.4, z: 10.2, n: 'Cá khô · nước mắm', c: '#a8743f', f: '🫙 <b>Nước mắm</b>: cá cơm trộn muối theo tỉ lệ khoảng <b>3 cá : 1 muối</b>, ủ trong thùng gỗ 12 tháng. Muối giữ cá không hỏng, men trong cá biến thịt cá thành nước mắm thơm.' },
      ];
      for (const S of SP) {
        const L = S.x < 10;
        B.box(S.x - 1.6, S.x + 1.6, 0, 0.82, S.z - 1.0, S.z + 1.0, '#7a8a90'); B.box(S.x - 1.65, S.x + 1.65, 0.82, 0.9, S.z - 1.05, S.z + 1.05, '#e9eef0');   // bệ đá ốp men
        B.box(S.x - 1.45, S.x + 1.45, 0.9, 0.98, S.z - 0.85, S.z + 0.85, ICE);   // đá lạnh
        a.solid(S.x, S.z, 3.3, 2.1, 0.98);
        // bảng tên sạp treo
        B.box(S.x - 0.03, S.x + 0.03, 2.2, 3.0, S.z - 0.03, S.z + 0.03, VN.wood);
        a.text(256, 96, (g, w, h) => panel(g, w, h, { bg: S.c, fg: '#fff', border: '#ffffffcc', lines: [S.n], font: 'system-ui', size: 0.5 }), 1.6, 0.6, S.x + (L ? 0.06 : -0.06), 2.3, S.z, L ? Math.PI / 2 : -Math.PI / 2);
        // cân đĩa + sọt tre + chậu nhựa
        B.cyl(S.x + (L ? 1.2 : -1.2), 0.98, S.z + 0.6, 0.18, 0.12, '#d8342a', 8); B.cyl(S.x + (L ? 1.2 : -1.2), 1.1, S.z + 0.6, 0.24, 0.03, '#cfd3da', 10);
        B.cyl(S.x + (L ? -0.9 : 0.9), 0, S.z + 1.45, 0.34, 0.42, '#c9a15a', 9, 0.4); B.cyl(S.x + (L ? 0.5 : -0.5), 0, S.z + 1.45, 0.3, 0.26, '#3d8fd9', 9, 0.36);
      }
      // hải sản bày trên đá: cá (kit), tôm (vòng cung cam), cua (đĩa + càng), mực (thân + râu), sò (bán cầu)
      const fish = (x, z, s, r) => a.kit('fish', x, z, s, r, 0.98);
      for (let k = 0; k < 5; k++) { fish(1.6 + k * 0.5, 2.6 + (k % 2) * 0.3, 1.5, 1.57 + k * 0.2); a.kit('prop_fish_large', 1.8 + k * 0.45, 2.1, 3.2, 0.2 * k, 0.98); }
      for (let k = 0; k < 6; k++) { const x = 1.4 + (k % 3) * 0.8, z = 6.0 + (k / 3 | 0) * 0.7; B.add(new THREE.SphereGeometry(0.16, 7, 5), '#b07ad0', x, 1.08, z, 0, 0, 0, 1, 0.6, 1.6); for (let j = 0; j < 5; j++) B.add(new THREE.CylinderGeometry(0.018, 0.01, 0.3, 4).rotateX(Math.PI / 2), '#c99ae0', x + (j - 2) * 0.05, 1.0, z + 0.34); }
      for (let k = 0; k < 6; k++) { const x = 1.5 + (k % 3) * 0.8, z = 9.8 + (k / 3 | 0) * 0.75; B.add(new THREE.SphereGeometry(0.2, 8, 4), '#c85a3a', x, 1.03, z, k, 0, 0, 1, 0.38, 0.8); for (const s of [-1, 1]) B.add(new THREE.SphereGeometry(0.07, 6, 4), '#c85a3a', x + s * 0.24, 1.04, z + 0.15, 0, 0, 0, 1, 0.6, 1.4); }
      for (let k = 0; k < 14; k++) { const x = 17.4 + (k % 5) * 0.45, z = 2.2 + (k / 5 | 0) * 0.42; B.add(new THREE.TorusGeometry(0.09, 0.035, 4, 8, Math.PI * 1.3), k % 3 ? '#ff8a5a' : '#9aa7a0', x, 1.02, z, k, Math.PI / 2); }
      for (let k = 0; k < 18; k++) { const x = 17.2 + (k % 6) * 0.4, z = 6.0 + (k / 6 | 0) * 0.4; B.add(new THREE.SphereGeometry(0.1, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), ['#e3d2b0', '#b9a07a', '#8a7a6a'][k % 3], x, 0.98, z, 0, 0, 0, 1, 0.55, 1.3); }
      for (let k = 0; k < 4; k++) B.cyl(17.3 + k * 0.7, 0.98, 10.4, 0.16, 0.5, '#6b4a2e', 8, 0.13);   // chum nước mắm
      for (let k = 0; k < 6; k++) B.box(17.2 + k * 0.4, 17.5 + k * 0.4, 0.98, 1.0, 9.6, 10.0, '#c9a46a');   // cá khô ép
      // lưới, phao, dây treo tường
      hangNet(B, 4.5, 8.5, 2.2, 4.2, 0.2, true); ringBuoy(B, 12.8, 2.8, 0.22, 0); anchor(B, 20.6, 1.5, 3.9, -Math.PI / 2, 1.1);
      // ===== QUÁN ĂN VỊNH ÉN (phía sau) =====
      B.box(7, 14, 0, 1.0, 11.6, 12.6, VN.woodL); B.box(6.95, 14.05, 1.0, 1.06, 11.55, 12.65, '#e9dcc0'); a.solid(10.5, 12.1, 7.1, 1.1, 1.06);
      B.cyl(8.2, 1.06, 12.1, 0.36, 0.42, '#3a3a3a', 10); B.cyl(9.4, 1.06, 12.1, 0.3, 0.36, '#c9973a', 10);   // nồi nước dùng, nồi đồng
      a.kit('kk_plate_stack', 11.6, 12.1, 0.35, 0, 1.06); a.kit('kk_jar_a', 12.6, 12.0, 3, 0, 1.06); a.kit('kk_jar_b', 13.1, 12.2, 3, 0, 1.06);
      B.box(7.2, 13.8, 2.6, 3.4, 12.8, 12.9, VN.lac); a.text(512, 96, (g, w, h) => panel(g, w, h, { bg: '#8e1f16', fg: '#f3cf6a', border: '#e2b043', lines: ['QUÁN VỊNH ÉN · BÚN CÁ · CHÁO MỰC · CANH CHUA'], size: 0.5 }), 6.4, 0.75, 10.5, 3.0, 12.79, Math.PI);
      for (const [x, z] of [[5.2, 10.4], [15.8, 10.4], [8.0, 9.6], [13.0, 9.6]]) { a.kit('kk_table_round', x, z, 1.1); a.solid(x, z, 1.1, 1.1, 0.8); for (let k = 0; k < 4; k++) a.kit('kk_stool', x + Math.cos(k * 1.57) * 0.95, z + Math.sin(k * 1.57) * 0.95, 0.5, k); a.kit('kk_plate_food_B', x, z, 0.45, 0, 0.78); }
      for (const x of [3.5, 7, 10.5, 14, 17.5]) { lantern(B, x, 4.4, 11.2); a.halo(x, 4.2, 11.2); }
      a.npc('student-female-c', 1.58, { role: 'adult', shirt: '#3f9c9a', pants: '#2a2a33', hat: '#e9d9a0' }, 4.6, 2.6, -Math.PI / 2, { name: 'cô Năm bán cá', lines: ['Cá tươi mới về từ ghe sáng nay đó con! Nhìn <b>mắt cá trong</b>, <b>mang đỏ tươi</b>, ấn thịt thấy đàn hồi là cá tươi.', 'Làng mình chỉ đánh bắt cá lớn, thả cá con về biển để năm sau còn cá — gọi là <b>khai thác bền vững</b>.', 'Ghé quán sau chợ ăn tô bún cá nha, cá thu nướng thơm lắm!'] });
      a.npc('student-male-d', 1.7, { role: 'adult', shirt: '#f4efe2', pants: '#3a3344', cap: '#d8342a', brim: '#d8342a' }, 10.5, 11.0, Math.PI, { name: 'chú Tư chủ quán', lines: ['Nồi nước dùng ninh <b>xương cá</b> với cà chua, thơm, me — vị chua thanh của <b>canh chua</b> miền biển.', 'Muốn món ngon phải có <b>nước mắm</b> làng chài: cá cơm + muối, ủ cả năm trời.', 'Ăn xong nhớ bỏ vỏ sò, vỏ tôm vào thùng <b>rác hữu cơ</b> để ủ phân cho vườn rau nha!'] });
      // điểm học
      SP.forEach(S => a.hot(S.x < 10 ? S.x + 2.4 : S.x - 2.4, S.z, `🐟 Sạp ${S.n}`, () => fact(S.f), { r: 1.6 }));
      a.hot(10.5, 6.4, '🧠 3 câu đố sinh vật biển', () => quiz('fish-bien', { s: 'kh', tag: 'bien', title: 'Chợ cá Vịnh Én', ava: '🐟' }), { r: 2 });
    },
  });

  // ---------- nhà chài (nhà sàn thứ 3): cửa quay vào bờ ----------
  const hp = V.hutPos[2];
  let homeRoom = null;
  if (hp) {
    const [hx, hz] = toW(hp.u - 2.75, hp.v), into = Math.atan2(BAY.D[0], BAY.D[1]);
    homeRoom = rooms.add({
      id: 'fish-home', name: 'Nhà chài ông Sáu', icon: '🛶', W: 13, D: 8, H: 3.6, wall: '#c9a46a', base: '#6b4a2e', floor: '#9a6a3f', void: '#1b2a36',
      door: { x: hx, z: hz, y: 1.3, ry: into }, shot: { yaw: -0.6, dist: 12, back: 7, pitch: 0.3 },
      greet: 'Ngôi nhà sàn trên mặt nước của gia đình ngư dân: đồ nghề đánh cá treo khắp vách.',
      build(a) {
        const { B } = a, W = 13, D = 8;
        for (let x = 0; x < W; x += 0.4) B.box(x + 0.01, x + 0.38, 0, 0.02, 0, D, (x / 0.4 | 0) % 2 ? '#9a6a3f' : '#8a5e36');
        // vách ván + cột tre
        a.wall(0, 0, W, 0, { gaps: [[5.5, 7.5]], col: '#b98a55', top: '#6b4a2e' }); a.wall(0, D, W, D, { col: '#b98a55', top: '#6b4a2e' }); a.wall(0, 0, 0, D, { col: '#b98a55' }); a.wall(W, 0, W, D, { col: '#b98a55' });
        for (let x = 0.5; x < W; x += 2) for (const z of [0.2, D - 0.2]) B.cyl(x, 0, z, 0.08, 3.6, '#c9b06a', 6);
        // cửa sổ nhìn ra biển (tranh)
        const sea = (g, w, h) => { g.fillStyle = '#7fc4e6'; g.fillRect(0, 0, w, h * 0.5); g.fillStyle = '#2f86b8'; g.fillRect(0, h * 0.5, w, h); g.fillStyle = '#f7efdc'; g.beginPath(); g.ellipse(w * 0.3, h * 0.58, 30, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#6b4a2e'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(i * w / 5, 0); g.lineTo(i * w / 5, h); g.lineWidth = 5; g.stroke(); } };
        a.text(256, 160, sea, 1.8, 1.1, 3.0, 1.9, D - 0.17, Math.PI); a.text(256, 160, sea, 1.8, 1.1, 10.0, 1.9, D - 0.17, Math.PI);
        // bàn thờ gia tiên (giữa vách sau) + hoành phi nhỏ
        B.box(5.4, 7.6, 0, 1.1, D - 0.75, D - 0.2, VN.lac); B.box(5.3, 7.7, 1.1, 1.18, D - 0.8, D - 0.15, VN.gold);
        B.cyl(6.5, 1.18, D - 0.45, 0.12, 0.16, VN.gold, 8); for (const x of [5.8, 7.2]) { B.cyl(x, 1.18, D - 0.45, 0.05, 0.4, '#e9dcc0', 6); B.add(new THREE.SphereGeometry(0.07, 6, 4), '#ffcf6a', x, 1.64, D - 0.45); }
        B.add(new THREE.SphereGeometry(0.13, 8, 6), '#f2a03a', 6.0, 1.3, D - 0.4); B.add(new THREE.SphereGeometry(0.11, 8, 6), '#e0564a', 7.0, 1.28, D - 0.4);   // mâm ngũ quả
        hoanhPhi(a, 6.5, 2.75, D - 0.2, Math.PI, ['THUẬN BUỒM XUÔI GIÓ'], { w: 2.6 });
        // võng mắc giữa 2 cột (góc trái sau)
        for (const x of [0.6, 3.4]) B.cyl(x, 0, 5.4, 0.07, 2.2, '#6b4a2e', 6);
        { const g = new THREE.CylinderGeometry(0.42, 0.42, 2.8, 10, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI); B.add(g, '#3d8fd9', 2.0, 1.05, 5.4); }
        // đồ nghề: lờ, đó (ống tre bẫy cá), lưới, mái chèo, mô hình ghe
        for (let k = 0; k < 3; k++) { const x = 0.45, z = 1.4 + k * 1.1; B.add(new THREE.CylinderGeometry(0.22, 0.12, 1.1, 8, 1, true).rotateZ(Math.PI / 2), '#c9b06a', x + 0.5, 0.25, z); B.add(new THREE.ConeGeometry(0.22, 0.4, 8, 1, true).rotateZ(-Math.PI / 2), '#b39550', x + 1.2, 0.25, z); }
        hangNet(B, 8.4, 12.6, 1.2, 3.2, 0.22, true, '#5a7a6a');
        a.kit('pk_paddle', 12.6, 3.0, 1.0, Math.PI / 2, 0.1); a.kit('pk_paddle', 12.6, 3.5, 1.0, Math.PI / 2 + 0.15, 0.1);
        a.kit('boat_fishing', 9.5, 6.9, 0.18, Math.PI / 2, 0.75); B.box(8.5, 10.5, 0, 0.75, 6.5, 7.4, VN.wood); a.solid(9.5, 6.95, 2.0, 0.9, 0.75);
        // bếp củi + nồi, chum nước, mâm cơm thấp + chiếu
        B.box(11.2, 12.8, 0, 0.5, 5.6, 7.6, '#8a7a6a'); B.cyl(12.0, 0.5, 6.6, 0.32, 0.34, '#3a3a3a', 10); a.solid(12, 6.6, 1.6, 2.0, 0.85);
        a.kit('prop_firewood', 11.0, 7.4, 1.6, 0.3); B.cyl(10.4, 0, 5.6, 0.36, 0.7, '#8a5a3c', 9, 0.28);
        B.box(4.5, 8.5, 0.0, 0.03, 2.5, 4.9, '#d9c38a'); B.cyl(6.5, 0.03, 3.7, 0.65, 0.28, '#8a5a3c', 12); a.kit('kk_plate_food_A', 6.5, 3.7, 0.5, 0, 0.31);
        for (const x of [9.5, 11.5]) ringBuoy(B, x, 2.7, 0.2, 0);
        shipWheel(B, 12.8, 2.0, 1.4, Math.PI / 2, 0.42);
        a.npc('student-male-f', 1.66, { role: 'adult', old: true, shirt: '#5a7a9a', pants: '#3a3344', hat: '#c9b06a' }, 3.2, 2.4, Math.PI / 2, { name: 'ông Sáu', lines: ['Cái <b>lờ</b> này đan bằng tre: cá chui vào theo miệng phễu, quay ra không được. Ông chỉ thả lờ mắt to để <b>cá con lọt ra</b>.', 'Đi biển phải xem trời: <b>mây vảy cá</b>, gió đổi chiều là sắp đổi thời tiết, ông cho ghe về sớm.', 'Bàn thờ đặt giữa nhà để nhớ ơn ông bà. Câu "<b>Thuận buồm xuôi gió</b>" là lời chúc ra khơi bình an.'] });
        a.hot(6.5, 6.4, '🙏 Bàn thờ & hoành phi', () => fact('🙏 Nhà người Việt thường đặt <b>bàn thờ gia tiên</b> ở gian giữa, trang trọng nhất. Ngư dân treo câu chúc "<b>Thuận buồm xuôi gió</b>" — mong mỗi chuyến ra khơi đều bình an, đầy khoang cá.'));
        a.hot(1.6, 2.5, '🎣 Lờ, đó bẫy cá', () => fact('🎣 <b>Lờ</b> và <b>đó</b> là bẫy cá đan bằng tre có miệng hình phễu: cá chui vào dễ, ra khó. Mắt đan to để <b>cá nhỏ thoát ra</b> — đánh bắt có trách nhiệm.'), { r: 2 });
      },
    });
  }

  // ---------- phần ngoài: nhà lồng chợ + bến cảng ----------
  ext({
    id: 'fish-out', c: toW((M.u0 + PIER_U1) / 2, PIER_V), load: 160,
    build() {
      const g = new THREE.Group(); g.position.set(BAY.O[0], 0, BAY.O[1]); g.rotation.y = BAY.ry;
      const B = new Batch(), kits = {}, K = (n, u, v, y, s = 1, r = 0) => { const p = toW(u, v); (kits[n] = kits[n] || []).push([p[0] - BAY.O[0], y, p[1] - BAY.O[1], s, r]); };
      // (K dùng toạ độ thế giới tương đối O — đặt vào nhóm phụ không xoay)
      const bx = (u0, u1, v0, v1, y0, y1, col) => B.box(-v1, -v0, y0, y1, u0, u1, col);
      const { u0, u1, v0, v1, y } = M, h = 4.2;
      // nền đá + 3 bậc lên + sân gạch trước chợ
      bx(u0 - 0.6, u1 + 0.6, v0 - 0.6, v1 + 0.6, Math.min(M.front, y) - 2.5, y, VN.stone);
      for (let k = 0; k < M.n; k++) bx(u1 + 0.6 + k * 0.3, u1 + 0.9 + k * 0.3, PIER_V - 2.4, PIER_V + 2.4, M.front - 1.5, y - M.rise * (k + 1) + 0.02, k % 2 ? VN.stoneL : VN.stone);
      const yu0 = u1 + 0.9 + M.n * 0.3; { const B2 = new Batch(); brickYard(B2, -(PIER_V + 6), -(PIER_V - 6), yu0, yu0 + 4.2, M.front + 0.04); B.list.push(...B2.list); }
      // tường vôi vàng + chân tường đá ong, cửa sổ chấn song, cửa lớn mặt tiền
      const wallU = (u, a0, a1, gaps) => { let s = a0; for (const [g0, g1] of gaps) { bx(u - 0.15, u + 0.15, s, g0, y, y + h - 0.2, VN.plaster); bx(u - 0.16, u + 0.16, s, g0, y, y + 0.5, '#a8743f'); s = g1; } bx(u - 0.15, u + 0.15, s, a1, y, y + h - 0.2, VN.plaster); bx(u - 0.16, u + 0.16, s, a1, y, y + 0.5, '#a8743f'); };
      wallU(u1, v0, v1, [[PIER_V - 1.6, PIER_V + 1.6]]); bx(u1 - 0.17, u1 + 0.17, PIER_V - 1.6, PIER_V + 1.6, y + 3.0, y + h - 0.2, VN.plaster); wallU(u0, v0, v1, []);
      for (const v of [v0, v1]) bx(u0, u1, v - 0.15, v + 0.15, y, y + h - 0.2, VN.plaster);
      for (const v of [v0 + 3, v0 + 6.5, v1 - 6.5, v1 - 3]) { bx(u1 + 0.1, u1 + 0.2, v - 0.9, v + 0.9, y + 1.2, y + 2.6, '#3a2a1a'); for (let k = 0; k < 7; k++) bx(u1 + 0.15, u1 + 0.25, v - 0.8 + k * 0.27, v - 0.74 + k * 0.27, y + 1.2, y + 2.6, VN.woodL); }
      bx(u1 + 0.05, u1 + 0.25, PIER_V - 1.5, PIER_V + 1.5, y, y + 3.0, '#2a1a12');   // khoảng tối cửa vào
      // hiên trước: 6 cột + mái hiên thấp; mái chính 2 tầng (chồng diêm) mái ngói cong
      for (const v of [v0 + 1, v0 + 5, PIER_V - 2.2, PIER_V + 2.2, v1 - 5, v1 - 1]) vnColumn(B, -v, u1 + 2.4, y, h - 0.4, 0.2);
      vnRoof(B, -(v1 + 0.3), -(v0 - 0.3), u1 - 0.2, u1 + 2.9, y + h - 0.4, 0.9, { over: 0.6, lift: 0.5 });   // mái hiên
      vnRoof(B, -v1, -v0, u0, u1, y + h - 0.2, 3.4, { over: 1.0, lift: 1.3 });                                    // mái dưới
      bx(u0 + 2.2, u1 - 2.2, v0 + 3, v1 - 3, y + h + 1.9, y + h + 2.9, '#c9a46a');                               // cổ diêm (thông gió)
      vnRoof(B, -(v1 - 3), -(v0 + 3), u0 + 2.2, u1 - 2.2, y + h + 2.9, 2.3, { over: 0.8, lift: 1.0 });          // mái trên
      for (const v of [v0 + 1, v0 + 5, v1 - 5, v1 - 1]) lantern(B, -v, y + 3.25, u1 + 2.2);
      for (const v of [-6.5, -12, -21]) { const u = su - 6, gy2 = H(...toW(u, v)); B.add(new THREE.SphereGeometry(1.0, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#7a5a32', -v, gy2 + 0.55, u, 0, 0.25); B.add(new THREE.TorusGeometry(1.0, 0.07, 5, 16).rotateX(Math.PI / 2), '#5a3a22', -v, gy2 + 0.55, u, 0, 0.25); }   // thúng chai úp nghiêng trên bãi
      const m = new THREE.Mesh(B.build(), matV()); m.castShadow = m.receiveShadow = true; m.name = 'fish-market-out'; g.add(m);
      // biển tên chợ (hoành phi) trên cửa
      const c = document.createElement('canvas'); c.width = 640; c.height = 160; panel(c.getContext('2d'), 640, 160, { bg: '#8e1f16', fg: '#f3cf6a', border: '#e2b043', lines: ['CHỢ CÁ VỊNH ÉN'], sub: 'Sạp cá tươi · Quán ăn · Mời vào', size: 0.55 });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sp.position.set(-PIER_V, y + 3.5, u1 + 0.3); g.add(sp);
      // bến cảng: thuyền buồm neo, thuyền chèo buộc dọc cầu tàu, thúng chai trên bãi, sọt cá, cuộn dây (nhóm thế giới không xoay)
      const w = new THREE.Group(); w.position.set(BAY.O[0], 0, BAY.O[1]); g.userData.world = w;
      K('pk_ship_medium', 70, 14, -0.9, 1.0, BAY.ry + 1.2);
      for (const [u, dv, r] of [[14, -3.4, 0], [29, 3.4, 0.2]]) K('pk_boat_row', u, PIER_V + dv, -0.2, 1.0, BAY.ry + r);
      for (const [u, v, n, s] of [[su - 3, -8, 'barrels', 1.6], [su - 4, -22, 'crate', 1.1], [su - 2, -20.5, 'prop_crate_bottles', 0.6]]) K(n, u, v, H(...toW(u, v)), s, 0.3);
      Promise.all(Object.entries(kits).map(([n, l]) => placeKit(w, n, l))).catch(() => {});
      const root = new THREE.Group(); root.add(g, w); g.position.set(BAY.O[0], 0, BAY.O[1]); w.position.set(BAY.O[0], 0, BAY.O[1]);
      // mặt đi: nền đá, 3 bậc, sân gạch (hệ u, v xoay theo vịnh → hàm độ cao thay vì hộp thẳng trục)
      const ground = (x, z) => { const dx = x - BAY.O[0], dz = z - BAY.O[1], uu = dx * BAY.D[0] + dz * BAY.D[1], vv = dx * BAY.T[0] + dz * BAY.T[1];
        if (vv < v0 - 0.6 || vv > v1 + 0.6) return null; if (uu >= u0 - 0.6 && uu <= u1 + 0.6) return y;
        if (uu > u1 + 0.6 && uu <= yu0 && Math.abs(vv - PIER_V) < 2.4) return y - M.rise * (1 + Math.floor((uu - u1 - 0.6) / 0.3)) + 0.02;
        if (uu > yu0 && uu <= yu0 + 4.2 && Math.abs(vv - PIER_V) < 6) return M.front + 0.065; return null; };
      return { g: root, decks: [], ground };
    },
  });
  return { market, homeRoom };
}
