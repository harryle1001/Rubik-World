// rooms/destiny.js — RỪNG THIÊN ĐỊNH: cửa đá phát sáng sau bệ thờ đền đá cổ (thung lũng) dẫn vào HANG THIỀN – THƯ VIỆN RỪNG.
// Hang tròn Ø 16 m, vòm 8 m: vách đá xù xì, rễ cổ thụ xuyên trần, pha lê + nấm phát sáng, hồ ngầm có cá phát sáng,
// 5 bệ ngồi thiền theo xoắn ốc Fibonacci, lát cắt thân cây khổng lồ (đếm vòng tuổi), bia đá kiến thức rừng, ẩn sĩ Mộc.
// Học: vòng gỗ, quang hợp, rừng giữ nước (learn.js tag 'cay').
import * as THREE from 'three';
import { Batch } from '../academy/geo.js';
import { panel } from './core.js';

const TEM = [-204, -281];

export default function (ctx, { rooms, ext, quiz, fact }) {
  const H = ctx.terrain.heightAt, temY = H(...TEM) + 0.55;
  const cave = rooms.add({
    id: 'destiny-cave', name: 'Hang Thiền · Thư viện Rừng', icon: '🌳', W: 17, D: 17, H: 8, wall: '#6f6a5e', base: '#4a463e', floor: '#5a5548', void: '#0a0f0a',
    door: { x: TEM[0] - 0.9, z: TEM[1], y: temY, ry: -Math.PI / 2 }, auto: false, shot: { yaw: 0.8, dist: 12, back: 9, pitch: 0.3 },
    greet: 'Ánh pha lê xanh dịu, rễ cổ thụ xuyên qua trần đá. Nơi đây cất giữ hiểu biết về <b>rừng</b>.',
    build(a) {
      const { B } = a, CX = 8.5, CZ = 8.8, RR = 8.0;
      B.cyl(CX, -0.05, CZ, RR + 0.3, 0.06, '#5a5548', 30);
      a.ringWall(CX, CZ, RR, { h: 6, col: '#6f6a5e', n: 30, gap: 0, gw: 2.2 });
      // đá xù xì bám vách + vòm đá (nửa cầu mặt trong)
      for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 2 + 0.07; if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.22) continue; const r = RR - 0.35, y = (k * 1.7) % 5.5; B.add(new THREE.DodecahedronGeometry(0.6 + (k % 3) * 0.25, 0), k % 2 ? '#7a7466' : '#625d52', CX + Math.sin(t) * r, y + 0.4, CZ - Math.cos(t) * r, k, k * 0.3, 0, 1, 0.8, 0.7); }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(RR + 0.1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: '#3f3b34', side: THREE.BackSide })); dome.position.set(CX, 6, CZ); a.add(dome);
      // rễ cổ thụ xuyên trần (ống cong rủ xuống)
      for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2 + 0.3, r = 3 + (k % 3) * 1.4, x = CX + Math.sin(t) * r, z = CZ - Math.cos(t) * r; const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 9.5, z), new THREE.Vector3(x + 0.4, 7.5, z - 0.3), new THREE.Vector3(x - 0.2, 6.2 - (k % 3), z + 0.4), new THREE.Vector3(x + 0.1, 5.2 - (k % 3) * 1.2, z)]); B.add(new THREE.TubeGeometry(c, 8, 0.16 - (k % 3) * 0.03, 5), '#6b4a2e'); }
      // pha lê phát sáng (cụm) + nấm phát sáng
      const glow = new Batch();
      for (let k = 0; k < 13; k++) { const t = k * 2.399, r = RR - 1.2 - (k % 3) * 0.4, x = CX + Math.sin(t) * r, z = CZ - Math.cos(t) * r; if (z < 2.6 && Math.abs(x - CX) < 2) continue; for (let j = 0; j < 3; j++) glow.add(new THREE.OctahedronGeometry(0.22 + j * 0.08, 0), k % 2 ? '#7fe3ff' : '#b9a6ff', x + j * 0.2, 0.3 + j * 0.25, z, 0, j * 0.4, 0, 0.6, 1.8, 0.6); }
      for (let k = 0; k < 21; k++) { const t = k * 2.399 + 1, r = 2 + (k % 6) * 0.9, x = CX + Math.sin(t) * r, z = CZ - Math.cos(t) * r; if (Math.hypot(x - CX, z - 11.6) < 2.6 || z < 3) continue; glow.cyl(x, 0, z, 0.03, 0.12, '#e9f7d0', 4); glow.add(new THREE.SphereGeometry(0.1, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), '#b6ff8a', x, 0.12, z); }
      const gm = new THREE.Mesh(glow.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); gm.name = 'cave-glow'; a.add(gm);
      // hồ ngầm (phía sau) + cá phát sáng
      B.cyl(CX, 0, 13.0, 2.6, 0.12, '#4a463e', 20); const pool = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1d4f5a' })); pool.position.set(CX, 0.13, 13.0); a.add(pool); a.solid(CX, 13.0, 4.6, 4.6, 0.6);
      const fg = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.6, 2), new THREE.MeshBasicMaterial({ color: '#9ff5ff' }), 8); fg.frustumCulled = false; a.add(fg);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
      a.tick(() => { const t = performance.now() / 1000; for (let i = 0; i < 8; i++) { const an = t * (0.4 + i * 0.05) + i; v.set(CX + Math.cos(an) * (0.6 + i * 0.2), 0.15, 13.0 + Math.sin(an) * (0.6 + i * 0.2)); fg.setMatrixAt(i, m4.compose(v, q.setFromEuler(e.set(0, -an, 0)), s1)); } fg.instanceMatrix.needsUpdate = true; gm.material.color.setScalar(0.85 + Math.sin(t * 1.3) * 0.15); });
      // lát cắt thân cây khổng lồ: vòng tuổi (atlas) dựng đứng bên trái
      B.add(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 24).rotateZ(Math.PI / 2), '#8a5a34', 2.6, 1.8, 8.8, 0.4); a.solid(2.6, 8.8, 1.2, 3.2, 3.4);
      a.text(256, 256, (g, w) => { g.fillStyle = '#d9b07a'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#8a5a34'; for (let r = 6; r < 124; r += 3 + (r % 7)) { g.lineWidth = r % 5 ? 1.2 : 2.4; g.beginPath(); g.ellipse(128 + Math.sin(r) * 2, 128, r, r * 0.96, 0, 0, 7); g.stroke(); } g.fillStyle = '#5a3a22'; g.font = 'bold 16px serif'; g.textAlign = 'center'; g.fillText('mỗi vòng = 1 năm', 128, 236); }, 3.1, 3.1, 2.6 + Math.cos(0.4) * 0.21, 1.8, 8.8 - Math.sin(0.4) * 0.21, Math.PI / 2 + 0.4);
      // 5 bệ ngồi thiền xoắn ốc Fibonacci quanh tâm + bia đá kiến thức rừng
      [1, 1, 2, 3, 5].forEach((f, i) => { const t = i * 2.399 + 0.5, r = 1.6 + f * 0.55, x = CX + Math.sin(t) * r, z = CZ - Math.cos(t) * r * 0.8; B.cyl(x, 0, z, 0.45, 0.28, '#8f897a', 9); B.cyl(x, 0.28, z, 0.38, 0.06, '#4f8a5a', 9); });
      const TAB = [['🌳 Rừng giữ nước', 'Rễ cây giữ đất,', 'lá cản mưa rơi mạnh'], ['🍃 Quang hợp', 'Lá + nắng + CO₂', '→ đường + ô-xi']];
      TAB.forEach(([t, l1, l2], i) => { const x = i ? 13.6 : 3.4, z = 4.0; B.box(x - 0.7, x + 0.7, 0, 1.9, z - 0.15, z + 0.15, '#8f897a'); a.solid(x, z, 1.5, 0.5, 1.9); a.text(256, 256, (g, w, h) => { panel(g, w, h, { bg: '#4a463e', fg: '#e9f7d0', border: '#b6ff8a', lines: [t], font: 'system-ui', size: 0.24 }); g.fillStyle = '#d9e9c9'; g.font = '20px system-ui'; g.textAlign = 'center'; g.fillText(l1, w / 2, h * 0.68); g.fillText(l2, w / 2, h * 0.8); }, 1.2, 1.2, x, 1.1, z - 0.17, Math.PI); });
      a.text(512, 128, (g, w, h) => panel(g, w, h, { bg: '#2a3a2a', fg: '#e9f7d0', border: '#b6ff8a', lines: ['🌳 HANG THIỀN · THƯ VIỆN RỪNG'], font: 'system-ui', size: 0.42 }), 4.0, 1.0, CX, 3.4, 1.2);
      a.npc('student-male-b', 1.64, { role: 'adult', old: true, shirt: '#5a7a4a', pants: '#3a3a30', hat: '#c9b06a' }, CX + 2.4, 11.2, Math.PI, { name: 'ẩn sĩ Mộc', lines: ['Một cây to mỗi năm hút khoảng <b>20 kg khí CO₂</b> và nhả ô-xi đủ cho 2 người thở. Trồng một cây là tặng cả làng một món quà.', 'Đếm <b>vòng gỗ</b> trên lát cắt là biết tuổi cây: vòng rộng là năm mưa thuận gió hoà, vòng hẹp là năm hạn.', 'Rừng như <b>miếng bọt biển</b>: giữ nước mưa rồi nhả dần ra suối, nên mùa khô suối vẫn chảy, mùa mưa ít lũ.'] });
      a.hot(3.6, 8.8, '🪵 Đếm vòng tuổi cây', () => fact('🪵 Mỗi năm thân cây lớn thêm một lớp gỗ: lớp mùa xuân sáng màu, lớp mùa thu sẫm màu → thành một <b>vòng tuổi</b>. Lát cắt này có khoảng <b>34 vòng</b> → cây đã 34 tuổi (lại là số Fibonacci!).'), { r: 1.8 });
      a.hot(CX, 10.2, '💧 Hồ ngầm & cá phát sáng', () => fact('💧 Nước mưa thấm qua đất rừng, đọng lại trong hang thành <b>hồ ngầm</b> rất trong. Một số loài sinh vật sống trong bóng tối tự <b>phát sáng</b> (phát quang sinh học) như đom đóm, nấm, sứa.'), { r: 1.8 });
      a.hot(CX, 7.0, '🧘 Ngồi thiền giữa hang · 3 câu hỏi về cây', () => quiz('destiny-cay', { s: 'kh', tag: 'cay', title: 'Thư viện Rừng', ava: '🌳' }), { r: 1.6 });
    },
  });

  ext({
    id: 'destiny-door', c: TEM, load: 89,
    build() {
      const g = new THREE.Group(), B = new Batch(), x = TEM[0] - 2.45, y = temY, z = TEM[1];
      B.box(x - 0.1, x + 0.1, y, y + 2.4, z - 0.85, z - 0.65, '#8f897a'); B.box(x - 0.1, x + 0.1, y, y + 2.4, z + 0.65, z + 0.85, '#8f897a'); B.box(x - 0.1, x + 0.1, y + 2.3, y + 2.55, z - 0.9, z + 0.9, '#a59e8e');
      const m = new THREE.Mesh(B.build(), new THREE.MeshToonMaterial({ vertexColors: true })); m.name = 'destiny-door-frame'; g.add(m);
      const glowM = new THREE.MeshBasicMaterial({ color: '#7fe3ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), glowM); pl.position.set(x + 0.12, y + 1.15, z); pl.rotation.y = Math.PI / 2; pl.name = 'destiny-door-glow'; g.add(pl);
      return { g, tick: () => { glowM.opacity = 0.4 + Math.sin(performance.now() / 600) * 0.15; } };
    },
  });
  return { cave };
}
