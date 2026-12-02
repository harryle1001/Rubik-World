// rooms/resort.js — RESORT BIỂN XANH: THUỶ CUNG NHỎ bên bãi biển (vào được).
// Ngoài: nhà trắng bo tròn kiểu resort, dải kính xanh, mái vòm ngọc lam đón khách, tranh tường sóng & cá, đèn lồng, dừa.
// Trong 21 × 13 m, trần 5 m: bể trụ tròn giữa phòng (đàn cá bơi vòng), 4 bể tường (rạn san hô, cá hề – hải quỳ, sứa phát sáng, rùa biển),
// bể chạm (sao biển, cầu gai), mô hình cá voi xanh treo trần, bảng thông tin từng bể, hướng dẫn viên; câu đố sinh vật biển (learn.js).
// Cá/sứa động: 1 InstancedMesh mỗi loại (34 cá + 8 sứa) cập nhật trong tick → 2 draw call.
import * as THREE from 'three';
import { Batch } from '../academy/geo.js';
import { matV } from '../sample/palette.js';
import { toon } from '../style.js';
import { placeKit } from '../kit.js';
import { panel } from './core.js';
import { lantern } from './vn.js';
import { tank, ringBuoy } from './props.js';

const ZH = [-285, -30, -160, 30];   // khu H (layout.js EXTRA)
const AQ = { x: -222, z: -48, w: 21, d: 13 };   // tâm nhà thuỷ cung (bãi cỏ bắc dãy biệt thự resort, đông đường ray), dài theo x, cửa nhìn về resort (+z)

export default function (ctx, { rooms, ext, quiz, fact }) {
  const H = ctx.terrain.heightAt;
  const hz = z => { let s = 0, n = 0; for (let x = AQ.x - AQ.w / 2; x <= AQ.x + AQ.w / 2; x += 3) { s += H(x, z); n++; } return s / n; };
  const front = Math.max(0.8, hz(AQ.z + AQ.d / 2 + 5)); AQ.y = Math.max(front + 0.35, (front + hz(AQ.z - AQ.d / 2)) / 2 + 0.2); AQ.front = front;
  AQ.n = Math.max(2, Math.ceil((AQ.y - front) / 0.17)); AQ.rise = (AQ.y - front) / AQ.n;
  const doorZ = AQ.z + AQ.d / 2 + 0.1;
  const room = rooms.add({
    id: 'resort-aqua', name: 'Thuỷ cung Biển Xanh', icon: '🐠', W: 21, D: 13, H: 5, wall: '#cfe8f0', base: '#2f5a74', floor: '#2a4f66', void: '#0d2232',
    door: { x: AQ.x, z: doorZ, y: AQ.y, ry: Math.PI }, shot: { yaw: 0.5, dist: 15, back: 11, pitch: 0.25 },
    greet: 'Ánh sáng xanh dịu như dưới đáy biển. Đi quanh các bể, bấm <b>E</b> ở bảng thông tin để làm quen sinh vật biển.',
    build(a) {
      const { B } = a, W = 21, D = 13;
      // sàn xanh thẫm có sóng sáng (vệt sáng trên sàn) + tường
      for (let k = 0; k < 13; k++) B.box(0.3 + (k * 7.3) % 19, 1.5 + (k * 7.3) % 19, 0, 0.012, 0.6 + (k * 3.7) % 11.5, 0.9 + (k * 3.7) % 11.5, '#3f7a96');
      a.wall(0, 0, W, 0, { gaps: [[9.5, 11.5]], col: '#cfe8f0', top: '#1d5c7a' }); a.wall(0, D, W, D, { col: '#b9dde9', top: '#1d5c7a' });
      a.wall(0, 0, 0, D, { col: '#b9dde9', top: '#1d5c7a' }); a.wall(W, 0, W, D, { col: '#b9dde9', top: '#1d5c7a' });
      // ---- bể trụ giữa phòng: bệ + vành + nước (trụ mờ) ----
      const CX = 10.5, CZ = 6.8, CR = 2.1;
      B.cyl(CX, 0, CZ, CR + 0.25, 0.6, '#2f5a74', 20); B.cyl(CX, 4.5, CZ, CR + 0.25, 0.5, '#2f5a74', 20); B.cyl(CX, 0.6, CZ, CR - 0.1, 0.2, '#e9d7a5', 18);
      for (let k = 0; k < 5; k++) B.cyl(CX + Math.cos(k * 1.3) * 1.2, 0.8, CZ + Math.sin(k * 1.3) * 1.2, 0.06, 0.6 + k * 0.25, ['#ff7a6a', '#c46ad9', '#ffb347', '#6ad9b0', '#ff7a6a'][k], 5, 0.03);
      a.solid(CX, CZ, CR * 2 + 0.5, CR * 2 + 0.5, 5);
      const glassM = new THREE.MeshPhongMaterial({ color: '#5fc6e8', transparent: true, opacity: 0.32, depthWrite: false, shininess: 90, side: THREE.DoubleSide });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, 3.9, 24, 1, true), glassM); cyl.position.set(CX, 2.55, CZ); cyl.renderOrder = 3; a.add(cyl);
      // ---- 4 bể tường ----
      const T = [
        tank(B, 0.4, 1.9, 1.5, 5.8, 0, 2.6), tank(B, 0.4, 1.9, 7.2, 11.6, 0, 2.6),
        tank(B, W - 1.9, W - 0.4, 1.5, 5.8, 0, 2.6), tank(B, W - 1.9, W - 0.4, 7.2, 11.6, 0, 2.6),
      ];
      for (const t of T) { a.solid((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, t.x1 - t.x0 + 0.4, t.z1 - t.z0 + 0.4, 3.4); const m = new THREE.Mesh(new THREE.BoxGeometry(t.x1 - t.x0, t.y1 - t.y0 + 0.4, t.z1 - t.z0), glassM); m.position.set((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, (t.z0 + t.z1) / 2); m.renderOrder = 3; a.add(m); }
      // bể sau (dài) — rạn san hô lớn
      const TB = tank(B, 4.2, 16.8, D - 1.6, D - 0.35, 0, 2.8); a.solid(10.5, D - 1.0, 12.8, 1.5, 3.6);
      { const m = new THREE.Mesh(new THREE.BoxGeometry(TB.x1 - TB.x0, TB.y1 - TB.y0 + 0.4, TB.z1 - TB.z0), glassM); m.position.set((TB.x0 + TB.x1) / 2, (TB.y0 + TB.y1) / 2, (TB.z0 + TB.z1) / 2); m.renderOrder = 3; a.add(m); }
      for (let k = 0; k < 9; k++) { const x = 4.8 + k * 1.4, z = D - 0.95; B.add(new THREE.DodecahedronGeometry(0.3 + (k % 3) * 0.1, 0), ['#ff9a7a', '#c46ad9', '#ffd36e', '#7ad9c4'][k % 4], x, 1.0, z, k, 0, 0, 1, 1.6, 0.7); }
      // rùa biển (bể phải sau): mai + 4 chân chèo + đầu
      { const x = W - 1.15, z = 9.4, y = 1.7; B.add(new THREE.SphereGeometry(0.5, 10, 6), '#5b7a3a', x, y, z, 0, 0, 0, 0.55, 0.32, 1); B.add(new THREE.SphereGeometry(0.15, 8, 5), '#8aa86a', x, y + 0.02, z + 0.55); for (const [dx, dz] of [[-0.32, 0.25], [0.32, 0.25], [-0.25, -0.35], [0.25, -0.35]]) B.add(new THREE.BoxGeometry(0.42, 0.05, 0.18), '#8aa86a', x + dx, y - 0.02, z + dz, dz > 0 ? 0.5 * Math.sign(dx) : -0.3 * Math.sign(dx)); }
      // hải quỳ + cá hề (bể trái sau): xúc tu tím
      for (let k = 0; k < 14; k++) B.cyl(1.15 + Math.cos(k) * 0.25, 0.8, 9.4 + Math.sin(k) * 0.4, 0.03, 0.4, '#d98ad9', 4, 0.015);
      // ---- bể chạm (thấp, giữa phía trước): sao biển, cầu gai ----
      B.box(7.6, 13.4, 0, 0.75, 2.4, 3.8, '#2f5a74'); B.box(7.75, 13.25, 0.62, 0.7, 2.55, 3.65, '#5fb6d6');
      for (let k = 0; k < 6; k++) { const x = 8.3 + k * 0.85, z = 3.1 + (k % 2 ? 0.25 : -0.25); if (k % 2) for (let j = 0; j < 5; j++) B.add(new THREE.ConeGeometry(0.05, 0.22, 4).rotateZ(Math.PI / 2), '#ff8a3a', x + Math.cos(j * 1.256) * 0.1, 0.72, z + Math.sin(j * 1.256) * 0.1, -j * 1.256); else { B.add(new THREE.SphereGeometry(0.11, 6, 4), '#4a2a5a', x, 0.72, z); for (let j = 0; j < 8; j++) B.add(new THREE.ConeGeometry(0.012, 0.16, 3), '#6a3a7a', x + Math.cos(j * 0.8) * 0.09, 0.76, z + Math.sin(j * 0.8) * 0.09, 0, Math.sin(j * 0.8) * 0.9, -Math.cos(j * 0.8) * 0.9); } }
      a.solid(10.5, 3.1, 5.9, 1.5, 0.75);
      // ---- mô hình cá voi xanh treo trần (dài 8 m) ----
      { const x = 10.5, y = 4.1, z = 4.2, c = '#4f78a8', cb = '#d9e4ee'; B.add(new THREE.SphereGeometry(1, 14, 8), c, x, y, z, 0, 0, 0, 3.3, 0.7, 0.85); B.add(new THREE.SphereGeometry(1, 12, 6), cb, x + 0.4, y - 0.22, z, 0, 0, 0, 2.6, 0.45, 0.62); B.add(new THREE.ConeGeometry(0.55, 2.2, 8).rotateZ(Math.PI / 2), c, x - 4.2, y + 0.1, z); B.add(new THREE.BoxGeometry(0.5, 0.06, 2.4), c, x - 5.3, y + 0.15, z, 0, 0, 0.1); for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(1.2, 0.06, 0.4), c, x + 1.0, y - 0.35, z + s * 0.9, s * 0.5, 0, -0.3); for (const s of [-1, 1]) B.cyl(x + s * 2, y + 0.6, z, 0.01, 1.0, '#cfd3da', 3); }
      // bảng thông tin (atlas)
      const INFO = [
        [1.95, 3.6, Math.PI / 2, '🐠 Rạn san hô', 'San hô là động vật', '1/4 loài cá sống ở rạn'],
        [1.95, 9.4, Math.PI / 2, '🐟 Cá hề & hải quỳ', 'Cộng sinh: hai bên', 'cùng có lợi'],
        [W - 1.95, 3.6, -Math.PI / 2, '🪼 Sứa phát sáng', '95 % là nước', 'không não, không tim'],
        [W - 1.95, 9.4, -Math.PI / 2, '🐢 Rùa biển', 'Sống trên 80 năm', 'Đừng thả túi ni-lông!'],
        [10.5, D - 1.62, Math.PI, '🌊 Rạn san hô lớn', 'Nhà của hàng nghìn loài', 'Nước ấm 23–29 °C'],
        [10.5, 2.35, 0, '✋ Bể chạm', 'Chạm nhẹ 2 ngón tay', 'Sao biển · cầu gai'],
      ];
      for (const [x, z, ry, t, l1, l2] of INFO) a.text(256, 160, (g, w, h) => { panel(g, w, h, { bg: '#0f3a52', fg: '#e9f7ff', border: '#5fc6e8', lines: [t], font: 'system-ui', size: 0.36 }); g.fillStyle = '#bfe6f5'; g.font = '19px system-ui'; g.textAlign = 'center'; g.fillText(l1, w / 2, h * 0.72); g.fillText(l2, w / 2, h * 0.88); }, 1.3, 0.8, x + Math.sin(ry) * 0.02, z === 2.35 ? 1.2 : 0.95, z + Math.cos(ry) * 0.02, ry, z === 2.35 ? -0.6 : 0);
      // tên phòng trên tường trước (mặt trong)
      a.text(512, 128, (g, w, h) => panel(g, w, h, { bg: '#1d5c7a', fg: '#fff', border: '#ffd36e', lines: ['🐠 THUỶ CUNG BIỂN XANH'], font: 'system-ui', size: 0.5 }), 4.2, 1.05, 10.5, 4.2, 0.2);
      ringBuoy(B, 4.2, 2.6, 0.2); ringBuoy(B, 16.8, 2.6, 0.2);
      a.kit('prop_bench', 5, 6.8, 1.6, Math.PI / 2); a.kit('prop_bench', 16, 6.8, 1.6, -Math.PI / 2);
      a.npc('student-female-d', 1.6, { role: 'adult', shirt: '#1d5c7a', pants: '#f4efe2', hat: '#5fc6e8' }, 13.6, 5.2, Math.PI, { name: 'chị Hướng dẫn viên', lines: ['Chào em! Bể trụ giữa phòng có <b>đàn cá bạc má</b> bơi thành vòng: bơi theo đàn giúp cá khó bị cá lớn bắt hơn.', 'Sứa không có não, không có tim, gần như toàn nước — nhưng đã sống trên Trái Đất hơn <b>500 triệu năm</b>!', 'Cá voi xanh trên trần là loài vật <b>lớn nhất từng sống</b>: dài tới 30 m, tim to bằng chiếc ô tô nhỏ.'] });
      // ---- cá + sứa động ----
      const fb = new Batch(); fb.add(new THREE.SphereGeometry(0.16, 8, 5), '#ffffff', 0, 0, 0, 0, 0, 0, 0.55, 0.85, 1.4); fb.add(new THREE.ConeGeometry(0.12, 0.2, 4).rotateX(-Math.PI / 2), '#ffffff', 0, 0, -0.28, 0, 0, 0, 0.3, 1, 1);
      const NF = 34, fishM = new THREE.InstancedMesh(fb.build(), toon('#ffffff', { vertexColors: true, unique: true }), NF); fishM.frustumCulled = false; fishM.name = 'aqua-fish';
      const FC = ['#ffb347', '#ff7a3a', '#f2e86a', '#7ad9ff', '#ffffff', '#c46ad9'], col = new THREE.Color();
      const F = Array.from({ length: NF }, (_, i) => { const k = i % 6; const tk = k < 2 ? null : T[(i + k) % 4]; return { r: 0.6 + (i % 5) * 0.28, y: 1.2 + (i % 7) * 0.45, w: (0.5 + (i % 3) * 0.2) * (i % 2 ? 1 : -1), ph: i * 1.7, tk, s: tk ? 0.45 + (i % 3) * 0.12 : 0.55 }; });
      F.forEach((f, i) => fishM.setColorAt(i, col.set(f.tk ? FC[i % 6] : '#cfd8e0')));
      a.add(fishM);
      const jb = new Batch(); jb.add(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', 0, 0, 0); for (let k = 0; k < 6; k++) jb.add(new THREE.CylinderGeometry(0.01, 0.008, 0.5, 3), '#ffffff', Math.cos(k) * 0.12, -0.25, Math.sin(k) * 0.12);
      const jellyM = new THREE.InstancedMesh(jb.build(), new THREE.MeshBasicMaterial({ color: '#ffb3f0', transparent: true, opacity: 0.75 }), 8); jellyM.frustumCulled = false; jellyM.name = 'aqua-jelly'; a.add(jellyM);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), e = new THREE.Euler(), jt = T[2];
      a.tick(dt => {
        const t = performance.now() / 1000;
        F.forEach((f, i) => {
          if (!f.tk) { const an = f.ph + t * f.w * 0.9; v.set(CX + Math.cos(an) * f.r * 1.1, 1.1 + (f.y - 1.2) * 0.7 + Math.sin(t + i) * 0.1, CZ + Math.sin(an) * f.r * 1.1); e.set(0, -an + (f.w > 0 ? 0 : Math.PI), 0); }
          else { const k = f.tk, cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2, an = f.ph + t * f.w * 0.6; v.set(cx + Math.cos(an) * (k.x1 - k.x0) * 0.35, Math.min(k.y1, k.y0 + (f.y - 1.2) * 0.5) + Math.sin(t * 1.3 + i) * 0.08, cz + Math.sin(an) * (k.z1 - k.z0) * 0.4); e.set(0, Math.atan2(-Math.sin(an) * (k.x1 - k.x0), Math.cos(an) * (k.z1 - k.z0)) * (f.w > 0 ? 1 : -1) + (f.w > 0 ? 0 : Math.PI), Math.sin(t * 8 + i) * 0.1); }
          fishM.setMatrixAt(i, m4.compose(v, q.setFromEuler(e), s3.setScalar(f.s)));
        });
        fishM.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < 8; i++) { const p = (t * 0.25 + i * 0.37) % 1; v.set(jt.x0 + 0.25 + (i % 2) * 0.6, jt.y0 + 0.2 + p * (jt.y1 - jt.y0 - 0.3), jt.z0 + 0.4 + i * 0.5); const pul = 1 + Math.sin(t * 3 + i) * 0.12; jellyM.setMatrixAt(i, m4.compose(v, q.identity(), s3.set(pul, 1 / pul, pul))); }
        jellyM.instanceMatrix.needsUpdate = true;
      });
      // điểm học
      const FX = ['🪸 <b>San hô</b> là động vật tí hon (polyp) sống thành tập đoàn, xây nhà bằng đá vôi. Rạn san hô chỉ chiếm phần rất nhỏ đáy biển nhưng là nhà của <b>¼ số loài cá biển</b>.', '🐠 <b>Cá hề</b> sống giữa xúc tu có độc của <b>hải quỳ</b> nhờ lớp nhớt bảo vệ: hải quỳ che chở cá, cá dọn dẹp và mồi thức ăn cho hải quỳ — <b>cộng sinh</b>.', '🪼 <b>Sứa</b>: 95 % là nước, không não, không tim, không xương. Một số loài sứa <b>phát sáng</b> trong đêm (phát quang sinh học).', '🐢 <b>Rùa biển</b> sống trên 80 năm, bơi hàng nghìn km rồi quay về đúng bãi cát nơi nó nở ra để đẻ trứng. Túi ni-lông trôi trông giống sứa — rùa ăn nhầm sẽ bị bệnh.'];
      T.forEach((t, i) => a.hot(i < 2 ? 2.8 : W - 2.8, (t.z0 + t.z1) / 2, `🔎 Bảng: ${INFO[i][3]}`, () => fact(FX[i]), { r: 1.7 }));
      a.hot(10.5, 1.6, '✋ Bể chạm: sao biển & cầu gai', () => fact('⭐ <b>Sao biển</b> không có não, ăn bằng cách đẩy dạ dày ra ngoài bọc lấy con mồi! Đứt một cánh sẽ <b>mọc lại</b>. 🟣 <b>Cầu gai</b> (nhím biển) đi bằng hàng trăm chân ống nhỏ dưới gai.'), { r: 1.6 });
      a.hot(CX, CZ - CR - 0.8, '🧠 3 câu đố sinh vật biển', () => quiz('aqua-bien', { s: 'kh', tag: 'bien', title: 'Thuỷ cung Biển Xanh', ava: '🐠' }), { r: 1.5 });
      a.hot(10.5, 8.0, '🐋 Mô hình cá voi xanh', () => fact('🐋 <b>Cá voi xanh</b> dài tới <b>30 m</b>, nặng bằng 30 con voi — là <b>thú</b>, không phải cá: thở bằng phổi qua lỗ trên đỉnh đầu, đẻ con và nuôi con bằng sữa. Thức ăn chính lại là <b>tôm moi</b> tí hon!'), { r: 1.6 });
    },
  });

  ext({
    id: 'resort-aqua-out', c: [AQ.x, AQ.z], load: 196,
    build() {
      const g = new THREE.Group(), B = new Batch(), y = AQ.y, x0 = AQ.x - AQ.w / 2, x1 = AQ.x + AQ.w / 2, z0 = AQ.z - AQ.d / 2, z1 = AQ.z + AQ.d / 2;
      // nền + thân trắng bo 2 đầu (trụ), dải kính xanh, viền sóng
      B.box(x0 - 1, x1 + 1, Math.min(AQ.front, y) - 2.2, y, z0 - 1, z1 + 3.2, '#e9e2d2');
      for (let k = 0; k < AQ.n; k++) B.box(AQ.x - 2.6, AQ.x + 2.6, AQ.front - 1.5, y - AQ.rise * (k + 1) + 0.02, z1 + 3.2 + k * 0.3, z1 + 3.5 + k * 0.3, k % 2 ? '#d9d2c2' : '#e9e2d2');
      B.box(x0 + 2, x1 - 2, y, y + 5, z0, z1, '#fbfaf6'); for (const s of [-1, 1]) B.cyl(AQ.x + s * (AQ.w / 2 - 2), y, AQ.z, AQ.d / 2, 5, '#fbfaf6', 20);
      B.box(x0 + 2, x1 - 2, y + 2.2, y + 3.4, z1 - 0.02, z1 + 0.05, '#5fc6e8'); B.box(x0 + 2, x1 - 2, y + 5, y + 5.3, z0 - 0.15, z1 + 0.15, '#1d5c7a');
      for (const s of [-1, 1]) { B.cyl(AQ.x + s * (AQ.w / 2 - 2), y + 5, AQ.z, AQ.d / 2 + 0.15, 0.3, '#1d5c7a', 20); B.cyl(AQ.x + s * (AQ.w / 2 - 2), y + 2.2, AQ.z, AQ.d / 2 + 0.03, 1.2, '#5fc6e8', 20); }
      // mái vòm ngọc lam trên sảnh đón (cửa) + 4 cột trắng
      B.add(new THREE.SphereGeometry(3.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#3fb6c6', AQ.x, y + 5.3, AQ.z + 1.5); B.cyl(AQ.x, y + 8.6, AQ.z + 1.5, 0.12, 1.2, '#ffd36e', 6);
      for (const dx of [-2.2, 2.2]) B.cyl(AQ.x + dx, y, z1 + 2.4, 0.2, 3.4, '#ffffff', 10);
      B.box(AQ.x - 2.9, AQ.x + 2.9, y + 3.4, y + 3.75, z1, z1 + 2.9, '#ffffff');
      B.box(AQ.x - 1.4, AQ.x + 1.4, y, y + 2.8, z1 - 0.05, z1 + 0.06, '#0d2232');   // khoảng tối cửa
      for (const dx of [-2.2, 2.2]) lantern(B, AQ.x + dx, y + 3.0, z1 + 2.6, { col: '#3fb6c6', glow: '#bff5ff' });
      // tranh tường: sóng + cá (khối màu nổi)
      for (let k = 0; k < 9; k++) { const x = x0 + 3 + k * 1.75; B.add(new THREE.SphereGeometry(0.42, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#7fd0e8', x, y + 0.9, z1 + 0.01, 0, Math.PI / 2, 0, 1, 1, 0.2); }
      for (const [dx, dy, c] of [[-6.5, 1.5, '#ffb347'], [-4.6, 1.2, '#ff7a6a'], [4.8, 1.6, '#f2e86a'], [6.6, 1.25, '#c46ad9']]) { B.add(new THREE.SphereGeometry(0.32, 8, 5), c, AQ.x + dx, y + dy, z1 + 0.06, 0, 0, 0, 1.5, 0.9, 0.25); B.add(new THREE.ConeGeometry(0.26, 0.4, 4).rotateZ(Math.PI / 2), c, AQ.x + dx - 0.6, y + dy, z1 + 0.06); }
      const m = new THREE.Mesh(B.build(), matV()); m.castShadow = m.receiveShadow = true; m.name = 'aqua-out'; g.add(m);
      const c = document.createElement('canvas'); c.width = 640; c.height = 140; panel(c.getContext('2d'), 640, 140, { bg: '#1d5c7a', fg: '#fff', border: '#ffd36e', lines: ['🐠 THUỶ CUNG BIỂN XANH'], sub: 'Rạn san hô · Sứa · Rùa biển · Bể chạm', font: 'system-ui', size: 0.5 });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.14), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sp.position.set(AQ.x, y + 4.1, z1 + 2.93); g.add(sp);
      placeKit(g, 'plant_palm_tall', [[x0 + 0.5, y, z1 + 2.5, 4.4, 0.3], [x1 - 0.5, y, z1 + 2.5, 4.2, 1.9]]).catch(() => {});
      placeKit(g, 'plant_bush_round', [[AQ.x - 4.5, y, z1 + 2.2, 1.6, 0], [AQ.x + 4.5, y, z1 + 2.2, 1.6, 1]], { shadow: false }).catch(() => {});
      const ground = (x, z) => x > x0 - 1 && x < x1 + 1 && z > z0 - 1 && z < z1 + 3.2 ? y : Math.abs(x - AQ.x) < 2.6 && z >= z1 + 3.2 && z < z1 + 3.2 + AQ.n * 0.3 ? y - AQ.rise * (1 + Math.floor((z - z1 - 3.2) / 0.3)) + 0.02 : null;
      return { g, ground };
    },
  });
  return { room };
}
export { ZH };
