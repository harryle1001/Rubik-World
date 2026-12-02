// rooms/props.js — đồ vật nhỏ tự dựng (tô màu đỉnh, gộp vào Batch của phòng → 0 draw call thêm) dùng chung cho các nội thất:
// bánh lái tàu, mỏ neo, phao cứu sinh, kính viễn vọng chân ba càng, chuông đồng, lưới treo, cuộn dây thừng, bể kính (thuỷ cung),
// quả địa cầu, mô hình hành tinh. Kích thước theo mét thật; tỷ lệ chi tiết theo φ.
import * as THREE from 'three';
import { PHI } from '../layout.js';

const BR = '#c9973a', WD = '#7a4a2a', WL = '#a8743f', IRON = '#4a4f58', ROPE = '#d9c39a';

/** bánh lái 8 nan (treo tường hoặc trên trụ); ry: hướng mặt bánh */
export function shipWheel(B, x, y, z, ry = 0, r = 0.55) {
  B.add(new THREE.TorusGeometry(r, r * 0.08, 6, 16), WD, x, y, z, ry);
  B.add(new THREE.TorusGeometry(r * 0.3, r * 0.07, 5, 10), BR, x, y, z, ry);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, g = new THREE.CylinderGeometry(r * 0.04, r * 0.05, r * 2.5, 5).rotateZ(a); B.add(g, WL, x, y, z, ry); }
}
/** mỏ neo (thân, ngang, móc cong, vòng) */
export function anchor(B, x, y, z, ry = 0, s = 1) {
  const g = (geo, c, ox, oy) => B.add(geo, c, x + Math.cos(ry) * ox, y + oy, z - Math.sin(ry) * ox, ry);
  g(new THREE.BoxGeometry(0.09 * s, 1.1 * s, 0.09 * s), IRON, 0, 0);
  g(new THREE.BoxGeometry(0.62 * s, 0.07 * s, 0.07 * s), IRON, 0, 0.36 * s);
  g(new THREE.TorusGeometry(0.11 * s, 0.03 * s, 5, 10), IRON, 0, 0.66 * s);
  B.add(new THREE.TorusGeometry(0.42 * s, 0.05 * s, 5, 12, Math.PI), IRON, x, y - 0.42 * s, z, ry, 0, Math.PI);
  for (const sx of [-1, 1]) g(new THREE.ConeGeometry(0.08 * s, 0.2 * s, 4), IRON, sx * 0.42 * s, -0.36 * s);
}
/** phao cứu sinh đỏ – trắng (4 múi) */
export function ringBuoy(B, x, y, z, ry = 0, r = 0.36) {
  for (let k = 0; k < 4; k++) B.add(new THREE.TorusGeometry(r, r * 0.27, 6, 6, Math.PI / 2).rotateZ(k * Math.PI / 2), k % 2 ? '#f4f1ea' : '#d8342a', x, y, z, ry);
}
/** kính viễn vọng đồng trên chân ba càng, hướng yaw ry, ngóc lên pitch */
export function telescope(B, x, y, z, ry = 0, pitch = 0.35, L = 1.3) {
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; B.add(new THREE.CylinderGeometry(0.025, 0.03, 1.35, 5), WD, x + Math.cos(a) * 0.28, y + 0.62, z + Math.sin(a) * 0.28, 0, Math.sin(a) * 0.22, -Math.cos(a) * 0.22); }
  const dx = Math.sin(ry) * Math.cos(pitch), dz = Math.cos(ry) * Math.cos(pitch), dy = Math.sin(pitch), yy = y + 1.32;
  const tube = (r0, r1, a, b, c) => B.add(new THREE.CylinderGeometry(r1, r0, (b - a) * L, 9).rotateX(Math.PI / 2 - pitch), c, x + dx * L * (a + b) / 2, yy + dy * L * (a + b) / 2, z + dz * L * (a + b) / 2, ry);
  tube(0.07, 0.06, -0.35, 0.2, BR); tube(0.09, 0.085, 0.2, 0.65, '#2f3a4a'); tube(0.11, 0.11, 0.62, 0.68, BR);
}
/** chuông đồng treo trên giá */
export function bell(B, x, y, z, r = 0.22) {
  B.add(new THREE.CylinderGeometry(r * 0.55, r, r * 1.5, 12, 1, true), BR, x, y, z); B.add(new THREE.SphereGeometry(r * 0.56, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), BR, x, y + r * 0.75, z);
  B.add(new THREE.SphereGeometry(r * 0.16, 6, 4), IRON, x, y - r * 0.55, z); B.add(new THREE.TorusGeometry(r * 0.2, r * 0.05, 4, 8), BR, x, y + r * 1.1, z);
}
/** cuộn dây thừng trên sàn */
export function ropeCoil(B, x, y, z, r = 0.34) { for (let k = 0; k < 4; k++) B.add(new THREE.TorusGeometry(r - k * 0.06, 0.035, 5, 14), ROPE, x, y + 0.04 + k * 0.05, z, 0, Math.PI / 2); }
/** lưới đánh cá treo (khung sợi đan): tấm lưới từ (x0,y0) tới (x1,y1) trên mặt phẳng z const hoặc x const */
export function hangNet(B, x0, x1, y0, y1, c, alongX = true, col = '#3a6b6a') {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 0.22)), m = Math.max(3, Math.round(Math.abs(y1 - y0) / 0.22));
  for (let i = 0; i <= n; i++) { const t = x0 + (x1 - x0) * i / n, sag = Math.sin(Math.PI * i / n) * 0.18; alongX ? B.box(t - 0.01, t + 0.01, y0 + sag, y1, c - 0.01, c + 0.01, col) : B.box(c - 0.01, c + 0.01, y0 + sag, y1, t - 0.01, t + 0.01, col); }
  for (let j = 0; j <= m; j++) { const y = y0 + (y1 - y0) * j / m + Math.sin(j) * 0.02; alongX ? B.box(Math.min(x0, x1), Math.max(x0, x1), y - 0.01, y + 0.01, c - 0.01, c + 0.01, col) : B.box(c - 0.01, c + 0.01, y - 0.01, y + 0.01, Math.min(x0, x1), Math.max(x0, x1), col); }
  for (let i = 1; i < n; i += 3) { const t = x0 + (x1 - x0) * i / n; alongX ? B.add(new THREE.SphereGeometry(0.06, 6, 4), '#f2c443', t, y0 + 0.1, c) : B.add(new THREE.SphereGeometry(0.06, 6, 4), '#f2c443', c, y0 + 0.1, t); }   // phao chì
}
/** quả địa cầu trên chân */
export function globe(B, x, y, z, r = 0.3) {
  B.cyl(x, y, z, r * 0.6, 0.05, WD, 8); B.cyl(x, y + 0.05, z, 0.03, r * 1.2, BR, 5);
  B.add(new THREE.TorusGeometry(r * 1.1, 0.018, 4, 18, Math.PI), BR, x, y + 0.05 + r * 1.35, z, 0, 0, 0.41);
  B.add(new THREE.SphereGeometry(r, 12, 8), '#3d7fc4', x, y + 0.05 + r * 1.35, z);
  for (const [a, b, s] of [[0.3, 0.4, 0.5], [2.2, -0.2, 0.42], [4, 0.5, 0.36]]) B.add(new THREE.SphereGeometry(r * s, 6, 4), '#6fae57', x + Math.cos(a) * r * 0.62, y + 0.05 + r * 1.35 + b * r * 0.6, z + Math.sin(a) * r * 0.62, 0, 0, 0, 1, 0.55, 1);
}
/** bể kính thuỷ cung (khung + kính xanh + cát + đá + san hô); trả mép trong để thả cá */
export function tank(B, x0, x1, z0, z1, y0, h, { frame = '#3a4a5a', water = '#4fb3d6', sand = '#e9d7a5' } = {}) {
  B.box(x0, x1, y0, y0 + 0.62, z0, z1, frame);   // bệ
  const y1 = y0 + 0.62, y2 = y1 + h;
  B.box(x0 + 0.04, x1 - 0.04, y1, y1 + 0.18, z0 + 0.04, z1 - 0.04, sand);
  for (const [a, b, s] of [[0.2, 0.3, 0.32], [0.7, 0.6, 0.24], [0.45, 0.8, 0.2]]) B.add(new THREE.DodecahedronGeometry(s, 0), '#7d8a90', x0 + (x1 - x0) * a, y1 + 0.18, z0 + (z1 - z0) * b, a * 3, 0, 0, 1, 0.6, 1);
  for (const [a, b, c] of [[0.3, 0.5, '#ff7a6a'], [0.62, 0.35, '#c46ad9'], [0.82, 0.7, '#ffb347']]) for (let k = 0; k < 4; k++) B.cyl(x0 + (x1 - x0) * a + Math.cos(k * 1.7) * 0.08, y1 + 0.18, z0 + (z1 - z0) * b + Math.sin(k * 1.7) * 0.08, 0.035, 0.3 + k * 0.07, c, 5, 0.02);
  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) B.box(px - 0.05, px + 0.05, y1, y2 + 0.08, pz - 0.05, pz + 0.05, frame);
  B.box(x0 - 0.05, x1 + 0.05, y2, y2 + 0.1, z0 - 0.05, z1 + 0.05, frame);
  return { x0: x0 + 0.1, x1: x1 - 0.1, z0: z0 + 0.1, z1: z1 - 0.1, y0: y1 + 0.3, y1: y2 - 0.15, water };
}
/** hành tinh (cầu + vành) treo dây */
export function planet(B, x, y, z, r, col, ring = null) {
  B.add(new THREE.SphereGeometry(r, 14, 10), col, x, y, z); B.cyl(x, y + r, z, 0.008, 1.2, '#cfd3da', 3);
  if (ring) B.add(new THREE.TorusGeometry(r * 1.6, r * 0.12, 3, 24), ring, x, y, z, 0, Math.PI / 2 - 0.4);
}
export { PHI };
