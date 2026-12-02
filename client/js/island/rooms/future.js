// rooms/future.js — THÀNH PHỐ TƯƠNG LAI: THÁP XANH (tháp kính 55 m ở góc tây bắc quảng trường) có khối đế kính + sảnh cao vào được.
// Ngoài: khối đế kính 21 × 8 m trước chân tháp, mái đua tấm pin mặt trời, vách cây xanh, lam chắn nắng, biển tên, đèn dải.
// Trong 21 × 13 m, trần 13 m (Fibonacci): giếng trời, tầng lửng chữ U cao 5 m (cầu thang thẳng lên), 2 ống thang máy kính,
// mô hình tuabin gió quay, quả địa cầu ảo xoay, cây xanh trong nhà, bảng năng lượng (đọc số liệu gió/nắng thật của thành phố),
// robot hướng dẫn; câu hỏi năng lượng (learn.js tag nangluong).
import * as THREE from 'three';
import { Batch } from '../academy/geo.js';
import { matV } from '../sample/palette.js';
import { placeKit } from '../kit.js';
import { panel } from './core.js';
import { globe } from './props.js';

const C = [660, -60], FY = 2.6, T = { u: -55, v: -55, w: 13, d: 13 };   // tâm vùng, cao nền, tháp 55 m (regions/build.js)
const P = { u0: -65.5, u1: -44.5, v0: -48.5, v1: -40.5 };                 // khối đế kính trước tháp (21 × 8 m)

export default function (ctx, { rooms, ext, quiz, fact }) {
  const W2 = (u, v) => [C[0] + u, C[1] + v];
  const [dx, dz] = W2(-55, P.v1 + 0.1);
  const lobby = rooms.add({
    id: 'future-lobby', name: 'Sảnh Tháp Xanh', icon: '🌆', W: 21, D: 13, H: 13, wall: '#e6eef2', base: '#5a6a78', floor: '#dfe5ea', void: '#1a2430', voidH: 30,
    door: { x: dx, z: dz, y: FY, ry: Math.PI }, shot: { yaw: 0.35, dist: 18, back: 15, pitch: 0.2 },
    greet: 'Sảnh cao 13 m có giếng trời: nắng tự nhiên chiếu xuống tận sàn. Lên <b>tầng lửng</b> bằng cầu thang bên trái.',
    build(a) {
      const { B } = a, W = 21, D = 13, MZ = 5.2;
      for (let x = 0; x < W; x += 1.618) B.box(x + 0.02, Math.min(W, x + 1.6), 0, 0.015, 0.1, D - 0.1, (x / 1.618 | 0) % 2 ? '#e9eef2' : '#d5dde3');
      a.wall(0, 0, W, 0, { gaps: [[9.5, 11.5, 3.4]], col: '#bfe3f2', base: '#5a6a78', h: 13, top: '#7fd0ff' }); a.wall(0, D, W, D, { col: '#e6eef2', h: 13 }); a.wall(0, 0, 0, D, { col: '#e6eef2', h: 13 }); a.wall(W, 0, W, D, { col: '#e6eef2', h: 13 });
      // vách kính mặt tiền (khung đứng) + lam chắn nắng
      for (let x = 0.5; x < W; x += 1.3) B.box(x - 0.05, x + 0.05, 0, 13, 0.16, 0.24, '#5a6a78');
      // tầng lửng chữ U (sàn + lan can kính) — mặt đi ở cao 5,2 m
      const slab = (x0, z0, x1, z1) => { B.box(x0, x1, MZ - 0.3, MZ, z0, z1, '#cfd8de'); a.deck(x0, z0, x1, z1, MZ); };
      slab(0.3, 8.6, W - 0.3, D - 0.3); slab(0.3, 6.0, 4.0, 8.6); slab(W - 4.0, 2.8, W - 0.3, 8.6);
      const glass = (x0, z0, x1, z1) => { B.box(Math.min(x0, x1) - 0.03, Math.max(x0, x1) + 0.03, MZ, MZ + 1.05, Math.min(z0, z1) - 0.03, Math.max(z0, z1) + 0.03, '#9fd8ee'); B.box(Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, MZ + 1.05, MZ + 1.12, Math.min(z0, z1) - 0.05, Math.max(z0, z1) + 0.05, '#c9d2d8'); a.box(x0 - 0.05, z0 - 0.05, x1 + 0.05, z1 + 0.05, MZ + 1.1); };
      glass(4.0, 8.6, W - 4.0, 8.6); glass(4.0, 6.0, 4.0, 8.6); glass(W - 4.0, 2.8, W - 4.0, 8.6); glass(2.05, 6.0, 4.0, 6.0); glass(W - 4.0, 2.8, W - 0.3, 2.8);
      for (const [x, z] of [[4.0, 8.6], [W - 4.0, 8.6], [4.0, 6.0], [W - 4.0, 2.8]]) { B.box(x - 0.2, x + 0.2, 0, MZ - 0.3, z - 0.2, z + 0.2, '#f3f6f8'); a.solid(x, z, 0.45, 0.45, MZ); }
      // cầu thang thẳng lên tầng lửng (dọc tường trái, đi về +z)
      { const n = Math.round(MZ / 0.17), run = (6.0 - 0.45) / n; a.stairs(1.15, 0.45, 0, 1, n, 1.7, { run, rise: MZ / n, col: '#b9c4cc', side: '#9fd8ee' }); }
      // 2 ống thang máy kính (trang trí) + cabin
      for (const x of [16.2, 18.4]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 13, 16, 1, true), new THREE.MeshPhongMaterial({ color: '#9fd8ee', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, 6.5, 11.6); m.renderOrder = 3; a.add(m); a.solid(x, 11.6, 1.9, 1.9, 13); }
      const cabs = []; for (const x of [16.2, 18.4]) { const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.2, 14), new THREE.MeshToonMaterial({ color: '#f3f6f8' })); cab.position.set(x, 1.1, 11.6); a.add(cab); cabs.push(cab); }
      // mô hình tuabin gió (cánh quay) + quả địa cầu ảo xoay giữa giếng trời
      B.cyl(6.5, 0, 5.4, 0.45, 0.4, '#5a6a78', 10); B.cyl(6.5, 0.4, 5.4, 0.08, 3.4, '#f3f6f8', 8, 0.05); B.add(new THREE.SphereGeometry(0.16, 8, 6), '#f3f6f8', 6.5, 3.85, 5.55, 0, 0, 0, 1, 1, 1.6);
      const rot = new THREE.Group(); rot.position.set(6.5, 3.85, 5.75); for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.04).translate(0, 0.8, 0), new THREE.MeshToonMaterial({ color: '#ffffff' })); bl.rotation.z = k * Math.PI * 2 / 3; rot.add(bl); } a.add(rot); a.solid(6.5, 5.4, 1.0, 1.0, 1.5);
      const holo = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), new THREE.MeshBasicMaterial({ color: '#7fd0ff', wireframe: true, transparent: true, opacity: 0.55 })); holo.position.set(10.5, 3.6, 5.6); a.add(holo);
      B.cyl(10.5, 0, 5.6, 1.1, 0.35, '#5a6a78', 18); B.cyl(10.5, 0.35, 5.6, 0.95, 0.05, '#7fd0ff', 18); a.solid(10.5, 5.6, 2.3, 2.3, 0.4);
      a.tick(dt => { rot.rotation.z -= dt * 2.2; holo.rotation.y += dt * 0.35; const t = performance.now() / 1000; cabs[0].position.y = 1.1 + (Math.sin(t * 0.3) * 0.5 + 0.5) * 9.5; cabs[1].position.y = 1.1 + (Math.cos(t * 0.23) * 0.5 + 0.5) * 9.5; });
      // cây xanh trong nhà (bồn cây + cây kit) + vườn đứng
      for (const [x, z] of [[13.6, 4.2], [7.4, 9.6], [13.6, 9.6]]) { B.box(x - 0.8, x + 0.8, 0, 0.6, z - 0.8, z + 0.8, '#5a6a78'); a.solid(x, z, 1.7, 1.7, 0.6); }
      a.kit('plant_tree_suburb', 13.6, 4.2, 1.1, 0, 0.6); a.kit('plant_bush_detailed', 7.4, 9.6, 1.6, 0, 0.6); a.kit('plant_bush_detailed', 13.6, 9.6, 1.6, 1, 0.6);
      for (let k = 0; k < 34; k++) B.add(new THREE.DodecahedronGeometry(0.32, 0), k % 3 ? '#4f9a4a' : '#6fbf5e', W - 0.3, 6.4 + (k % 7) * 0.9, 1.4 + (k * 0.37 % 1) * 6.4 + (k / 7 | 0) * 0.15, k, 0, 0, 0.4, 1, 1);
      // bảng năng lượng (cập nhật số liệu thật khi đọc) + quầy lễ tân + ghế chờ
      a.text(512, 256, (g, w, h) => { g.fillStyle = '#0f2a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7fd0ff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#7fd0ff'; g.font = 'bold 30px system-ui'; g.textAlign = 'center'; g.fillText('⚡ NĂNG LƯỢNG TÁI TẠO', w / 2, 44); g.font = '22px system-ui'; g.fillStyle = '#e9f7ff'; ['🌬️ Gió: 6 tuabin ven kè biển', '☀️ Nắng: 40 tấm pin mặt trời', '🔋 Pin lưu trữ: dùng điện ban đêm', '♻️ Rác phân loại: 3 thùng màu'].forEach((t, i) => g.fillText(t, w / 2, 96 + i * 40)); }, 4.2, 2.1, 10.5, 9.0, D - 0.2, Math.PI);
      B.box(8.0, 13.0, 0, 1.05, 2.0, 2.8, '#f3f6f8'); B.box(7.9, 13.1, 1.05, 1.12, 1.9, 2.9, '#7fd0ff'); a.solid(10.5, 2.4, 5.2, 1.0, 1.12);
      a.kit('furn_couch', 16.8, 3.4, 0.7, -Math.PI / 2); a.kit('furn_couch', 16.8, 7.6, 0.7, -Math.PI / 2);
      a.text(512, 128, (g, w, h) => panel(g, w, h, { bg: '#0f2a3a', fg: '#7fd0ff', border: '#7fd0ff', lines: ['🌆 THÁP XANH · SẢNH CHÍNH'], font: 'system-ui', size: 0.5 }), 4.2, 1.05, 10.5, 4.0, 0.3);
      // robot hướng dẫn (khối bo) — đứng cạnh quầy
      { const x = 12.6, z = 3.4; B.cyl(x, 0, z, 0.3, 0.1, '#5a6a78', 12); B.add(new THREE.CapsuleGeometry(0.28, 0.5, 4, 10), '#f3f6f8', x, 0.75, z); B.add(new THREE.SphereGeometry(0.26, 12, 8), '#f3f6f8', x, 1.45, z); B.box(x - 0.18, x + 0.18, 1.4, 1.52, z - 0.27, z - 0.2, '#0f2a3a'); for (const s of [-1, 1]) B.add(new THREE.SphereGeometry(0.035, 6, 4), '#7fd0ff', x + s * 0.08, 1.46, z - 0.27); B.cyl(x, 1.7, z, 0.015, 0.2, '#7fd0ff', 4); a.solid(x, z, 0.7, 0.7, 1.7); }
      a.hot(12.6, 2.2, '🤖 Hỏi robot hướng dẫn', () => fact('🤖 Xin chào! Tháp Xanh dùng <b>kính 2 lớp</b> giữ mát, <b>giếng trời</b> lấy ánh sáng tự nhiên, <b>vườn đứng</b> làm mát tường, nước mưa trên mái được gom để tưới cây. Nhờ vậy toà nhà dùng ít điện hơn nhà thường khoảng <b>một nửa</b>.'), { r: 1.6 });
      a.hot(10.5, 7.6, '⚡ Đọc bảng năng lượng', () => { const e = ctx.regions && ctx.regions.energy; fact(`⚡ <b>Thành phố Tương lai</b> chạy bằng gió và nắng. Tuabin quay khi có gió, tấm pin phát điện khi có nắng — ban đêm dùng điện cất trong <b>pin lưu trữ</b>.${e ? ` Lúc này: gió ${e.wind}, nắng ${e.sun}.` : ''}`); }, { r: 1.8 });
      a.hot(6.5, 4.0, '🌬️ Mô hình tuabin gió', () => fact('🌬️ Gió đẩy cánh quạt → trục quay → <b>máy phát điện</b> biến chuyển động thành điện. Tuabin thật cao bằng toà nhà 30 tầng, cánh dài hơn cánh máy bay!'), { r: 1.8 });
      a.hot(10.5, 3.6, '🌍 Quả địa cầu ảo · 3 câu hỏi năng lượng', () => quiz('future-nl', { s: 'kh', tag: 'nangluong', title: 'Sảnh Tháp Xanh', ava: '🌆' }), { r: 1.4 });
      a.hot(2.4, 7.2, '🏙️ Lên tầng lửng', () => fact('🪜 Đi thẳng lên cầu thang để tới <b>tầng lửng</b> — nhìn xuống giếng trời thấy cả sảnh.', 3000), { r: 1.4 });
    },
  });

  ext({
    id: 'future-out', c: W2(-55, -44), load: 233,
    build() {
      const g = new THREE.Group(), B = new Batch(), glowB = new Batch(), x = u => C[0] + u, z = v => C[1] + v, Y = FY, h = 6.8;
      // khối đế kính: khung trắng, kính xanh, mái đua pin mặt trời, vách cây, lam đứng
      B.box(x(P.u0), x(P.u1), Y, Y + 0.3, z(P.v0), z(P.v1), '#cfd8de');
      B.box(x(P.u0), x(P.u1), Y + 0.3, Y + h, z(P.v1) - 0.1, z(P.v1), '#7fc4e0');
      for (const s of [P.u0, P.u1]) B.box(x(s) - 0.15, x(s) + 0.15, Y, Y + h, z(P.v0), z(P.v1), '#f3f6f8');
      for (let u = P.u0 + 1.3; u < P.u1; u += 1.3) B.box(x(u) - 0.08, x(u) + 0.08, Y + 0.3, Y + h, z(P.v1) - 0.02, z(P.v1) + 0.18, '#f3f6f8');
      B.box(x(P.u0) - 0.4, x(P.u1) + 0.4, Y + h, Y + h + 0.4, z(P.v0), z(P.v1) + 3.4, '#f3f6f8');
      for (let u = P.u0 + 0.6; u < P.u1 - 0.5; u += 2.2) B.add(new THREE.BoxGeometry(2.0, 0.06, 1.4), '#2c4a7a', x(u + 1), Y + h + 0.55, z(P.v1) + 1.6, 0, -0.553);
      for (const u of [P.u0 + 2, P.u1 - 2]) B.cyl(x(u), Y, z(P.v1) + 3.0, 0.16, h, '#f3f6f8', 10);
      B.box(x(-56.6), x(-53.4), Y + 0.3, Y + 3.4, z(P.v1) - 0.05, z(P.v1) + 0.06, '#0f2a3a');   // cửa kính tự động (tối)
      for (let k = 0; k < 21; k++) B.add(new THREE.DodecahedronGeometry(0.5, 0), k % 3 ? '#4f9a4a' : '#6fbf5e', x(P.u0) - 0.25, Y + 0.6 + (k % 6) * 1.0, z(P.v0) + 0.8 + (k / 6 | 0) * 2.1, k, 0, 0, 0.5, 1, 1);
      glowB.box(x(P.u0), x(P.u1), Y + h - 0.12, Y + h - 0.02, z(P.v1) + 0.18, z(P.v1) + 0.25, '#7fd0ff');
      const m = new THREE.Mesh(B.build(), matV()); m.castShadow = m.receiveShadow = true; m.name = 'future-podium'; g.add(m);
      const gl = new THREE.Mesh(glowB.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); gl.name = 'future-glow'; g.add(gl);
      const c = document.createElement('canvas'); c.width = 640; c.height = 140; panel(c.getContext('2d'), 640, 140, { bg: '#0f2a3a', fg: '#7fd0ff', border: '#7fd0ff', lines: ['🌆 THÁP XANH'], sub: 'Sảnh năng lượng sạch · mời vào', font: 'system-ui', size: 0.55 });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sp.position.set(x(-55), Y + h - 1.2, z(P.v1) + 0.22); g.add(sp);
      placeKit(g, 'plant_tree_suburb_small', [[x(P.u0 + 3), Y, z(P.v1) + 4.6, 1.2, 0], [x(P.u1 - 3), Y, z(P.v1) + 4.6, 1.2, 1.3]]).catch(() => {});
      const ground = (wx, wz) => wx > x(P.u0) && wx < x(P.u1) && wz > z(P.v0) && wz < z(P.v1) ? Y + 0.3 : null;
      return { g, ground };
    },
  });
  return { lobby };
}
