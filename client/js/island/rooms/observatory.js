// rooms/observatory.js — ĐÀI THIÊN VĂN (vườn bách thảo, khu D): nội thất tháp tròn vào được.
// Trong: phòng tròn Ø 12,6 m, vòm cao 13 m: kính thiên văn lớn trên trụ đá giữa phòng (xoay chậm theo sao), ban công vòng ở 4,2 m
// (cầu thang thẳng), mô hình Hệ Mặt Trời treo trần (8 hành tinh đúng thứ tự, Sao Thổ có vành), bản đồ chòm sao, bảng tuần trăng,
// đồng hồ mặt trời, mô hình Trái Đất – Mặt Trăng quay; nhà thiên văn kể chuyện; câu hỏi thiên văn (learn.js tag thienvan).
import * as THREE from 'three';
import { panel } from './core.js';
import { telescope, planet, globe } from './props.js';

export default function (ctx, { rooms, quiz, fact }) {
  const W = 13, D = 13, CX = 6.5, CZ = 6.8, RR = 6.3, BAL = 4.2;
  const spec = {
    id: 'obs-dome', name: 'Đài thiên văn', icon: '🔭', W, D, H: 13, wall: '#e9e4d6', base: '#4a4660', floor: '#2f2b46', void: '#0b0d1f', voidH: 30,
    shot: { yaw: 0.5, dist: 13, back: 10, pitch: 0.3 },
    greet: 'Trần vòm như bầu trời đêm. Lên <b>ban công vòng</b> nhìn gần mô hình Hệ Mặt Trời, ghé <b>kính thiên văn</b> giữa phòng.',
    build(a) {
      const { B } = a;
      // sàn tròn tối có các vòng sao + tường tròn + vòm (nửa cầu mặt trong, sao nhỏ)
      B.cyl(CX, -0.05, CZ, RR + 0.2, 0.06, '#2f2b46', 34);
      for (const r of [2.0, 3.4, 4.8]) B.add(new THREE.TorusGeometry(r, 0.04, 3, 48).rotateX(Math.PI / 2), '#c9a24a', CX, 0.03, CZ);
      a.ringWall(CX, CZ, RR, { h: 7, col: '#e9e4d6', n: 34, gap: 0, gw: 2.2, top: '#7a6aa8' });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(RR + 0.1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#141a3a', side: THREE.BackSide })); dome.position.set(CX, 7, CZ); a.add(dome);
      const sp = []; for (let k = 0; k < 233; k++) { const u = Math.random(), v = Math.random() * 0.95, th = u * Math.PI * 2, ph = Math.acos(1 - v); sp.push(CX + Math.sin(ph) * Math.cos(th) * RR, 7 + Math.cos(ph) * RR, CZ + Math.sin(ph) * Math.sin(th) * RR); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); a.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6d0', size: 0.08 })));
      // khe mở vòm (dải sáng) + kính thiên văn lớn trên trụ đá giữa phòng (ống ngóc theo khe)
      B.add(new THREE.BoxGeometry(1.2, 0.05, RR * 1.2).rotateX(-0.6), '#3b4a8a', CX, 11.5, CZ - 2.6);
      B.cyl(CX, 0, CZ, 1.0, 1.4, '#6b6880', 14, 0.85); B.cyl(CX, 1.4, CZ, 0.5, 0.8, '#3a3650', 10); a.solid(CX, CZ, 2.1, 2.1, 3);
      const tel = new THREE.Group(); tel.position.set(CX, 2.4, CZ); a.add(tel);
      { const T = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.2, 14).rotateX(Math.PI / 2).translate(0, 0, 0.6), new THREE.MeshToonMaterial({ color: '#f3f0e6' })); T.rotation.x = -0.65; tel.add(T); const R2 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.3, 14).rotateX(Math.PI / 2).translate(0, 0, 2.6), new THREE.MeshToonMaterial({ color: '#c9a24a' })); R2.rotation.x = -0.65; tel.add(R2); }
      a.tick(dt => { tel.rotation.y += dt * 0.05; });
      // ban công vòng 4,2 m (sàn vành khuyên dạng hộp quanh tường) + cầu thang thẳng bên phải cửa
      for (let k = 0; k < 34; k++) { const t = k / 34 * Math.PI * 2, d = Math.atan2(Math.sin(t), Math.cos(t)); if (Math.abs(d) < 0.5) continue; const x = CX + Math.sin(t) * (RR - 0.8), z = CZ - Math.cos(t) * (RR - 0.8); B.add(new THREE.BoxGeometry(1.6, 0.25, 1.25), '#4a4660', x, BAL - 0.12, z, -t); a.deck(x - 0.6, z - 0.6, x + 0.6, z + 0.6, BAL); const xr = CX + Math.sin(t) * (RR - 1.6), zr = CZ - Math.cos(t) * (RR - 1.6); if (Math.abs(t - Math.PI / 2) < 0.3) continue; B.add(new THREE.BoxGeometry(1.2, 0.06, 0.06), '#c9a24a', xr, BAL + 0.95, zr, -t); B.cyl(xr, BAL, zr, 0.03, 0.95, '#c9a24a', 4); a.box(xr - 0.18, zr - 0.18, xr + 0.18, zr + 0.18, BAL + 1.0); }
      { const n = Math.round(BAL / 0.17); a.stairs(7.6, CZ - 1.0, 1, 0, n, 1.1, { run: 4.0 / n, rise: BAL / n, col: '#6b6880', side: '#c9a24a' }); }
      // mô hình Hệ Mặt Trời treo trần (Mặt Trời giữa, hành tinh theo thứ tự trên vòng xoắn)
      B.add(new THREE.SphereGeometry(0.75, 16, 12), '#ffcf4a', CX, 9.2, CZ); B.cyl(CX, 9.95, CZ, 0.01, 1.4, '#cfd3da', 3);
            a.hot(9.6, CZ - 2.0, '🪜 Lên ban công vòng', () => fact('🪜 Đi theo cầu thang lên <b>ban công vòng</b> cao 4,2 m để ngắm mô hình Hệ Mặt Trời và kính viễn vọng nhỏ.', 3000), { r: 1.2 });
      const PL = [['#a8a29a', 0.14, 'Thuỷ'], ['#e8c98a', 0.22, 'Kim'], ['#3d7fc4', 0.24, 'Trái Đất'], ['#d9653a', 0.18, 'Hoả'], ['#d9b48a', 0.5, 'Mộc'], ['#e9d29a', 0.42, 'Thổ'], ['#8fd8e6', 0.32, 'Thiên Vương'], ['#4a6fd9', 0.3, 'Hải Vương']];
      PL.forEach(([c, r, n], i) => { const t = i * 0.8 + 0.4, R3 = 1.3 + i * 0.6; planet(B, CX + Math.cos(t) * R3, 8.6 - i * 0.12, CZ + Math.sin(t) * R3, r, c, n === 'Thổ' ? '#cdb98a' : null); });
      // bản đồ chòm sao + bảng tuần trăng (atlas, treo mặt trong tường tròn)
      const sky = (g, w, h) => { g.fillStyle = '#141a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff6d0'; g.strokeStyle = '#7fd0ff'; g.lineWidth = 2; const C1 = [[60, 70], [110, 60], [160, 75], [200, 95], [230, 140], [280, 150], [300, 110]], C2 = [[360, 60], [400, 90], [440, 80], [420, 130], [380, 140]]; for (const C of [C1, C2]) { g.beginPath(); C.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); for (const [x, y] of C) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } } g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('Gáo Bắc Đẩu', 180, 200); g.fillText('Chòm sao mùa hè', 400, 200); g.font = '16px system-ui'; g.fillText('Nối 2 sao đầu gáo, kéo dài ×5 → Sao Bắc Cực', w / 2, 236); };
      a.text(512, 256, sky, 3.2, 1.6, CX + Math.sin(-1.2) * (RR - 0.2), 2.4, CZ - Math.cos(-1.2) * (RR - 0.2), Math.PI + 1.2);
      a.text(512, 192, (g, w, h) => { g.fillStyle = '#141a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff6d0'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('TUẦN TRĂNG (≈ 29,5 ngày)', w / 2, 32); const N = ['Sóc', 'Lưỡi liềm', 'Thượng huyền', 'Trăng khuyết', 'Rằm', 'Trăng khuyết', 'Hạ huyền', 'Lưỡi liềm']; for (let k = 0; k < 8; k++) { const x = 34 + k * 63, y = 100; g.fillStyle = '#3a3a4a'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); const f = Math.cos(k / 8 * Math.PI * 2); g.arc(x, y, 24, -Math.PI / 2, Math.PI / 2, k > 4); g.ellipse(x, y, Math.abs(f) * 24, 24, 0, Math.PI / 2, -Math.PI / 2, (k <= 4) === (f > 0)); if (k) g.fill(); g.font = '12px system-ui'; g.fillText(N[k], x, 150); } }, 3.2, 1.2, CX + Math.sin(1.2) * (RR - 0.2), 2.4, CZ - Math.cos(1.2) * (RR - 0.2), Math.PI - 1.2);
      // mô hình Trái Đất – Mặt Trăng quay + đồng hồ mặt trời + quả địa cầu
      const orr = new THREE.Group(); orr.position.set(CX - 3.4, 1.0, CZ + 2.6); a.add(orr); B.cyl(CX - 3.4, 0, CZ + 2.6, 0.5, 1.0, '#6b6880', 10); a.solid(CX - 3.4, CZ + 2.6, 1.1, 1.1, 1.6);
      { const e = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshToonMaterial({ color: '#3d7fc4' })); e.position.y = 0.45; orr.add(e); const mo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshToonMaterial({ color: '#d9d5cc' })); mo.position.set(0.7, 0.45, 0); orr.add(mo); }
      a.tick(dt => { orr.rotation.y += dt * 0.6; });
      B.cyl(CX + 3.4, 0, CZ + 2.6, 0.6, 0.9, '#a8a29a', 12); B.cyl(CX + 3.4, 0.9, CZ + 2.6, 0.62, 0.04, '#e9e4d6', 18); B.add(new THREE.BoxGeometry(0.03, 0.4, 0.5), '#c9a24a', CX + 3.4, 1.1, CZ + 2.6, 0, 0.6); a.solid(CX + 3.4, CZ + 2.6, 1.3, 1.3, 1.0);
      globe(B, CX - 3.6, 0, CZ - 2.2, 0.36); a.solid(CX - 3.6, CZ - 2.2, 0.8, 0.8, 1.3);
      telescope(B, CX + 2.6, BAL, CZ + RR - 1.6, Math.PI, 0.5, 1.0);
      a.text(512, 128, (g, w, h) => panel(g, w, h, { bg: '#141a3a', fg: '#ffe28a', border: '#7fd0ff', lines: ['🔭 ĐÀI THIÊN VĂN'], font: 'system-ui', size: 0.5 }), 3.4, 0.85, CX, 3.3, 0.6);
      a.npc('student-female-b', 1.62, { role: 'adult', shirt: '#2f2b46', pants: '#3a3a44', hat: '#7a6aa8' }, CX - 2.2, CZ + 0.2, 0.4, { name: 'cô Ngân nhà thiên văn', lines: ['Ánh sáng Mặt Trời mất khoảng <b>8 phút 20 giây</b> mới tới Trái Đất. Nhìn Mặt Trời (qua kính lọc!) là nhìn nó của 8 phút trước đó.', '<b>Sao Kim</b> sáng nhất sau Mặt Trăng — người xưa gọi là sao Hôm (chiều) và sao Mai (sáng), thật ra là một.', 'Đêm quang, tìm <b>Gáo Bắc Đẩu</b>: nối 2 sao đầu gáo, kéo dài khoảng 5 lần → gặp <b>Sao Bắc Cực</b>, chỉ hướng bắc.'] });
      a.hot(CX, CZ - 1.9, '🔭 Nhìn kính thiên văn lớn', () => { const n = ctx.sky && ctx.sky.state && ctx.sky.state.night; fact(n > 0.5 ? '🔭 Trời đã tối: khe vòm mở, kính hướng lên chòm sao. Kính thiên văn <b>gom ánh sáng</b> bằng thấu kính/gương lớn nên thấy được sao mờ, xa hàng nghìn năm ánh sáng.' : '🔭 Ban ngày không ngắm sao được vì ánh nắng tán xạ làm sáng cả bầu trời. <b>Tuyệt đối không nhìn Mặt Trời</b> qua kính khi không có kính lọc!'); }, { r: 1.6 });
      a.hot(CX - 3.4, CZ + 1.4, '🌍 Trái Đất & Mặt Trăng', () => fact('🌍 Trái Đất tự quay 1 vòng = <b>1 ngày</b>, quay quanh Mặt Trời 1 vòng = <b>1 năm</b>. 🌙 Mặt Trăng quay quanh Trái Đất ~<b>27,3 ngày</b> và luôn quay <b>một mặt</b> về phía ta.'), { r: 1.6 });
      a.hot(CX + 3.4, CZ + 1.4, '☀️ Đồng hồ mặt trời', () => fact('☀️ Bóng của cây kim trên mặt đá chỉ giờ: sáng bóng ngả về <b>tây</b>, trưa bóng ngắn nhất, chiều ngả về <b>đông</b> — vì Trái Đất quay làm Mặt Trời "đi" từ đông sang tây.'), { r: 1.6 });
      a.hot(CX, CZ + 3.0, '🪐 3 câu hỏi thiên văn', () => quiz('obs-tv', { s: 'kh', tag: 'thienvan', title: 'Đài thiên văn', ava: '🔭' }), { r: 1.6 });
    },
  };
  Object.defineProperty(spec, 'door', { enumerable: true, get() { const o = ctx.observatory; return o ? { x: o.door[0], z: o.door[1], y: o.y, ry: Math.PI } : null; } });
  const dome = rooms.add(spec);
  return { dome };
}
