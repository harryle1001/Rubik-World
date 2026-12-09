// node tools/rubik-spin-test.mjs — kiểm logic xoay lớp của tượng Rubik quảng trường (client/js/island/sample/plaza.js):
// 5000 lượt ngẫu nhiên → 27 ô lưới khác nhau, mọi miếng dán nằm đúng mặt ngoài, hướng khối con là bội 90°, mỗi mặt đủ 9 miếng dán.
// Giữ đồng bộ với plaza.js (cubies/stickers/settle/nextMove).
import * as THREE from 'three';
const q = 1, PI = Math.PI, OFF = q * 0.485 + 0.012;
const FACES = [['px', [1, 0, 0], [0, PI / 2, 0]], ['nx', [-1, 0, 0], [0, -PI / 2, 0]], ['py', [0, 1, 0], [-PI / 2, 0, 0]], ['ny', [0, -1, 0], [PI / 2, 0, 0]], ['pz', [0, 0, 1], [0, 0, 0]], ['nz', [0, 0, -1], [0, PI, 0]]];
const cubies = [], stickers = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
  const ci = cubies.length;
  cubies.push({ g: new THREE.Vector3(i, j, k), r: new THREE.Quaternion() });
  for (const [key, n, rot] of FACES) if ((n[0] && n[0] === i) || (n[1] && n[1] === j) || (n[2] && n[2] === k)) stickers.push({ key, c: ci, o: new THREE.Vector3(...n).multiplyScalar(OFF), lq: new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)) });
}
const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], KEY = ['x', 'y', 'z'], _q = new THREE.Quaternion();
let mv = null; const inLayer = c => mv && Math.round(c.g[KEY[mv.a]]) === mv.l;
function settle() { if (!mv) return; _q.setFromAxisAngle(AX[mv.a], mv.d * PI / 2); cubies.forEach(c => { if (!inLayer(c)) return; c.g.applyQuaternion(_q).round(); c.r.premultiply(_q).normalize(); }); }
function nextMove() { const prev = mv; let a, l, d; do { a = Math.floor(Math.random() * 3); l = Math.floor(Math.random() * 3) - 1; d = Math.random() < 0.5 ? -1 : 1; } while (prev && prev.a === a && prev.l === l && prev.d === -d); mv = { a, l, d }; }

let err = 0; const seen = new Set();
for (let n = 0; n < 5000; n++) { settle(); nextMove(); seen.add(`${mv.a}${mv.l}${mv.d}`); }
settle();
const cells = new Set(cubies.map(c => c.g.toArray().join(','))); if (cells.size !== 27) { err++; console.log('ô lưới trùng', cells.size); }
const perFace = {};
for (const st of stickers) {
  const c = cubies[st.c], p = st.o.clone().applyQuaternion(c.r).add(c.g.clone().multiplyScalar(q));
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(c.r.clone().multiply(st.lq)).round();   // pháp tuyến miếng dán
  const ax = KEY.find(a => Math.abs(n[a]) === 1);
  if (!ax || Math.abs(p[ax] - n[ax] * (q + OFF)) > 1e-6) { err++; if (err < 5) console.log('miếng dán lệch', st.key, p.toArray(), n.toArray()); continue; }
  const f = ax + (n[ax] > 0 ? '+' : '-'); perFace[f] = (perFace[f] || 0) + 1;
}
if (Object.keys(perFace).length !== 6 || Object.values(perFace).some(v => v !== 9)) { err++; }
for (const c of cubies) for (const v0 of AX) { const v = v0.clone().applyQuaternion(c.r); for (const k of KEY) if (Math.abs(Math.abs(v[k]) - Math.round(Math.abs(v[k]))) > 1e-6) err++; }
console.log('lượt khác nhau đã gặp:', seen.size, '/ 18 · miếng dán mỗi mặt:', JSON.stringify(perFace), '· lỗi:', err);
process.exit(err ? 1 : 0);
