// economy/loot-art.js — HÌNH VẬT PHẨM ĐỒNG BỘ: mỗi món nhặt được (catalog.js tab 'loot') + 🪙 đồng vàng có 1 model 3D toon
// dựng bằng code (low-poly, màu lấy từ PAL của sample/palette.js, tỉ lệ φ), gộp thành 1 lưới tô màu đỉnh + 1 viền = 2 draw call/món.
// Biểu tượng 2D (cặp sách, cửa hàng, thông báo) CHỤP TỪ CHÍNH MODEL đó → hình trên đất = hình trong cặp, không còn emoji
// mỗi máy một kiểu (Apple/Windows/Android vẽ khác nhau).
//   lootModel(id) → THREE.Group (lưới dùng chung theo món, đã có viền) · cỡ: món nằm gọn trong khối ~0,5 m, đáy ở y = 0
//   lootIcon(id, renderer) → dataURL PNG 96 px (cache) · lootImg(id, px) → <img> HTML hoặc '' khi chưa có (nơi gọi giữ emoji dự phòng)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, addOutline } from '../style.js';
import { PAL, PHI } from '../sample/palette.js';

export const C = k => (PAL[k] ? PAL[k].color : new THREE.Color(k)).clone();
const col = c => (c instanceof THREE.Color ? c : new THREE.Color(c));
// mảnh: hình học + màu → không chỉ mục, gắn màu đỉnh (gộp được mọi kiểu hình cơ bản)
export function part(geo, color, m) {
  if (m) geo.applyMatrix4(m);
  const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
  const c = col(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// biến dạng đỉnh theo hàm (gân vỏ sò, xoắn ốc…)
export function warp(geo, f) { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }

const R = 0.16;   // cỡ gốc 1 món (≈ 0,42 m / φ²)
const BUILD = {
  gold: () => [0, 1, 2].map(i => part(new THREE.CylinderGeometry(R, R, R / 4.236, 21), i === 2 ? C('flowerYellow') : C('brass'), M(i * 0.03 - 0.03, R / 8.47 + i * R / 4.236, i * 0.02, 0, i * 0.7, i ? 0.08 : 0)))
    .concat([part(new THREE.TorusGeometry(R * 0.618, R / 21, 4, 21), C('brass').multiplyScalar(0.8), M(0.03, R / 8.47 + 2 * R / 4.236 + R / 8.47, 0.04, -Math.PI / 2))]),
  shell: () => [part(warp(new THREE.SphereGeometry(R * 1.3, 26, 8), v => { if (v.z < 0) v.z *= 0.15; const a = Math.atan2(v.z, v.x), k = 1 + 0.05 * Math.cos(a * 13); v.x *= k; v.z *= k; v.y = v.y * 0.3 + (v.y > 0 ? 0 : 0.25 * -v.y); }), C('flowerPink').lerp(C('sand'), 0.35), M(0, R * 0.32, -R * 0.4)),
    part(new THREE.BoxGeometry(R * 0.7, R * 0.12, R * 0.34), C('flowerPink'), M(0, R * 0.06, -R * 0.5))],
  conch: () => [0, 1, 2, 3].map(i => part(new THREE.CylinderGeometry(R * 0.85 * Math.pow(0.618, i + 1), R * 0.85 * Math.pow(0.618, i), R * 0.9 * Math.pow(0.618, i * 0.5), 11), i % 2 ? C('sand') : C('sand').lerp(C('flowerPink'), 0.3), M(R * 0.5 - i * R * 0.55, R * 0.55, 0, 0, 0, Math.PI / 2.4)))
    .concat([part(new THREE.SphereGeometry(R * 0.55, 11, 7), C('flowerPink'), M(R * 0.82, R * 0.42, 0, 0, 0, 0, 0.7, 0.8, 0.9))]),
  pearl: () => [part(new THREE.SphereGeometry(R * 1.1, 13, 7), C('flowerPink').lerp(C('stoneWarmL'), 0.6), M(0, R * 0.3, 0, 0, 0, 0, 1, 0.27, 1)),
    part(new THREE.SphereGeometry(R * 0.55, 13, 9), C('flowerWhite'), M(0, R * 0.62, 0))],
  crystal: () => [[0, 0, 1], [R * 0.55, -0.35, 0.62], [-R * 0.5, 0.4, 0.72]].flatMap(([x, rz, s]) => [
    part(new THREE.CylinderGeometry(R * 0.36, R * 0.4, R * 1.6, 6), C('glass').lerp(C('rubikB'), 0.35), M(x, R * 0.8 * s, 0, 0, 0, rz, s)),
    part(new THREE.ConeGeometry(R * 0.36, R * 0.62, 6), C('glass').lerp(C('flowerWhite'), 0.3), M(x - Math.sin(rz) * R * 1.9 * s, R * 1.9 * s * Math.cos(rz), 0, 0, 0, rz, s))]),
  ruby: () => [part(new THREE.CylinderGeometry(R * 0.5, R * 0.82, R * 0.36, 8), C('rubikR').lerp(C('flowerPink'), 0.15), M(0, R * 0.86, 0)),
    part(new THREE.ConeGeometry(R * 0.82, R * 0.68, 8), C('rubikR').multiplyScalar(0.8), M(0, R * 0.34, 0, Math.PI))],
  amber: () => [part(warp(new THREE.IcosahedronGeometry(R * 0.8, 1), v => { v.y *= 1.3; v.z *= 0.8; if (v.y > 0) { v.x *= 1 - v.y / (R * 2.4); v.z *= 1 - v.y / (R * 2.4); } }), C('rubikO').lerp(C('flowerYellow'), 0.3), M(0, R * 1.05, 0)),
    part(new THREE.SphereGeometry(R * 0.16, 6, 4), C('woodD'), M(R * 0.12, R * 1.1, R * 0.5))],
  herb: () => [part(new THREE.CylinderGeometry(R * 0.05, R * 0.07, R * 1.8, 5), C('grassD'), M(0, R * 0.9, 0)),
    ...[0, 1, 2, 3, 4].map(i => part(warp(new THREE.SphereGeometry(R * 0.5, 7, 4), v => { v.x *= 0.38; v.y *= 0.08; v.z *= 1.25; v.y += (v.z / R) * (v.z / R) * R * 0.12; }), i % 2 ? C('leaf') : C('grass'), M(Math.sin(i * 2.4) * R * 0.75, R * (0.5 + i * 0.3), Math.cos(i * 2.4) * R * 0.75, -0.5, i * 2.4, 0)))],
  mushroom: () => [part(new THREE.CylinderGeometry(R * 0.28, R * 0.36, R * 0.9, 9), C('flowerWhite'), M(0, R * 0.45, 0)),
    part(warp(new THREE.SphereGeometry(R * 0.85, 13, 8), v => { if (v.y < 0) v.y *= 0.18; }), C('flowerRed'), M(0, R * 0.86, 0, 0, 0, 0, 1, 0.68, 1)),
    ...[0, 1, 2, 3, 4].map(i => part(new THREE.SphereGeometry(R * 0.12, 5, 3), C('flowerWhite'), M(i ? Math.cos(i * 1.57) * R * 0.5 : 0, R * (i ? 1.22 : 1.4), i ? Math.sin(i * 1.57) * R * 0.5 : 0, 0, 0, 0, 1, 0.5, 1)))],
  flower: () => [part(new THREE.CylinderGeometry(R * 0.05, R * 0.06, R * 1.6, 5), C('grassD'), M(0, R * 0.8, 0)),
    part(new THREE.SphereGeometry(R * 0.22, 8, 5), C('flowerYellow'), M(0, R * 1.62, 0, 0, 0, 0, 1, 0.6, 1)),
    ...[0, 1, 2, 3, 4].map(i => part(new THREE.SphereGeometry(R * 0.34, 7, 4), C('flowerPink'), M(Math.cos(i * 1.2566) * R * 0.42, R * 1.58, Math.sin(i * 1.2566) * R * 0.42, 0, -i * 1.2566, 0, 1, 0.22, 0.62))),
    part(new THREE.SphereGeometry(R * 0.4, 7, 4), C('leaf'), M(R * 0.3, R * 0.55, 0, 0, 0, -0.5, 1, 0.16, 0.42))],
  feather: () => [part(new THREE.CylinderGeometry(R * 0.03, R * 0.045, R * 2.6, 5), C('stoneCreamD'), M(0, R * 0.5, 0, 0, 0, Math.PI / 2.6)),
    part(warp(new THREE.SphereGeometry(R * 1.1, 13, 5), v => { v.x *= 0.32; v.y *= 0.04; v.y += (v.z / R) * (v.z / R) * R * 0.06; }), C('flowerWhite'), M(0, R * 0.5, 0, 0, Math.PI / 2, Math.PI / 2 - Math.PI / 2.6)),
    part(new THREE.SphereGeometry(R * 0.36, 9, 4), C('rubikB').lerp(C('glass'), 0.4), M(-R * 0.85, R * 0.86, 0, 0, Math.PI / 2, Math.PI / 2 - Math.PI / 2.6, 0.32, 0.05, 1))],
  wood: () => [part(new THREE.CylinderGeometry(R * 0.5, R * 0.55, R * 1.9, 9, 1, true), C('woodD'), M(0, R * 0.52, 0, 0, 0, Math.PI / 2)),
    part(new THREE.CircleGeometry(R * 0.5, 9), C('sand').lerp(C('wood'), 0.3), M(-R * 0.95, R * 0.52, 0, 0, -Math.PI / 2)),
    part(new THREE.CircleGeometry(R * 0.55, 9), C('sand').lerp(C('wood'), 0.3), M(R * 0.95, R * 0.52, 0, 0, Math.PI / 2)),
    part(new THREE.TorusGeometry(R * 0.28, R * 0.03, 3, 9), C('wood'), M(R * 0.96, R * 0.52, 0, 0, Math.PI / 2)),
    part(new THREE.CylinderGeometry(R * 0.08, R * 0.1, R * 0.5, 5), C('woodD'), M(R * 0.2, R * 1.08, 0, 0.4))],
  stone: () => [part(warp(new THREE.IcosahedronGeometry(R * 0.85, 1), v => { v.y *= 0.55; v.x *= 1.2; }), C('stoneWarm'), M(0, R * 0.45, 0)),
    part(warp(new THREE.IcosahedronGeometry(R * 0.42, 0), v => { v.y *= 0.6; }), C('stoneWarmD'), M(R * 0.85, R * 0.24, R * 0.3))],
  book: () => [part(new THREE.BoxGeometry(R * 1.5, R * 0.36, R * 1.2), C('wood').lerp(C('woodD'), 0.5), M(0, R * 0.18, 0, 0, 0.3)),   // bìa da nâu (concept docs/gemini/dong-bo)
    part(new THREE.BoxGeometry(R * 1.4, R * 0.26, R * 1.12), C('stoneCreamL'), M(R * 0.05, R * 0.18, 0, 0, 0.3)),
    part(new THREE.BoxGeometry(R * 0.5, R * 0.02, R * 0.36), C('brass'), M(0, R * 0.37, 0, 0, 0.3)),
    part(new THREE.BoxGeometry(R * 0.22, R * 0.4, R * 0.2), C('brass'), M(Math.cos(0.3) * R * 0.76, R * 0.18, -Math.sin(0.3) * R * 0.76, 0, 0.3))],   // khoá đồng
  scroll: () => [part(new THREE.CylinderGeometry(R * 0.36, R * 0.36, R * 1.7, 13), C('stoneCreamL').lerp(C('sand'), 0.4), M(0, R * 0.36, 0, 0, 0.4, Math.PI / 2)),
    ...[-1, 1].map(s => part(new THREE.CylinderGeometry(R * 0.14, R * 0.14, R * 0.36, 7), C('woodD'), M(Math.cos(0.4) * s * R * 1.0, R * 0.36, -Math.sin(0.4) * s * R * 1.0, 0, 0.4, Math.PI / 2))),
    part(new THREE.TorusGeometry(R * 0.38, R * 0.05, 4, 13), C('flowerRed'), M(0, R * 0.36, 0, 0, 0.4 + Math.PI / 2, 0))],
  'map-piece': () => [part(warp(new THREE.PlaneGeometry(R * 2, R * 1.4, 5, 3), v => { v.z += Math.sin(v.x * 21) * R * 0.04; }), C('sand').lerp(C('stoneCreamL'), 0.4), M(0, R * 0.08, 0, -Math.PI / 2, 0, 0.2)),
    part(new THREE.PlaneGeometry(R * 2.02, R * 1.42), C('woodD'), M(0, R * 0.06, 0, Math.PI / 2, 0, -0.2)),
    ...[[-0.6, -0.3, 0.5], [-0.15, 0.05, -0.3], [0.3, -0.12, 0.7]].map(([x, z, r]) => part(new THREE.BoxGeometry(R * 0.4, R * 0.02, R * 0.05), C('roofD'), M(x * R, R * 0.13, z * R, 0, r + 0.2))),
    ...[0.785, -0.785].map(r => part(new THREE.BoxGeometry(R * 0.36, R * 0.03, R * 0.07), C('flowerRed'), M(R * 0.62, R * 0.14, R * 0.18, 0, r + 0.2)))],
  'key-old': () => [part(new THREE.TorusGeometry(R * 0.36, R * 0.09, 5, 13), C('brass'), M(-R * 0.8, R * 0.12, 0, -Math.PI / 2)),
    part(new THREE.CylinderGeometry(R * 0.07, R * 0.07, R * 1.5, 6), C('brass'), M(R * 0.3, R * 0.12, 0, 0, 0, Math.PI / 2)),
    part(new THREE.BoxGeometry(R * 0.14, R * 0.12, R * 0.34), C('brass').multiplyScalar(0.85), M(R * 0.85, R * 0.12, R * 0.2)),
    part(new THREE.BoxGeometry(R * 0.14, R * 0.12, R * 0.24), C('brass').multiplyScalar(0.85), M(R * 0.6, R * 0.12, R * 0.15)),
    part(new THREE.SphereGeometry(R * 0.12, 7, 5), C('brass'), M(-R * 0.4, R * 0.12, 0))],
};
export const LOOT_IDS = Object.keys(BUILD);
const geos = new Map();
let mat = null;
function geoOf(id) {
  if (!BUILD[id]) id = 'stone';
  if (!geos.has(id)) { const g = mergeGeometries(BUILD[id]()); g.computeBoundingSphere(); g.userData.shared = true; geos.set(id, g); }
  return geos.get(id);
}
/** model 1 món (lưới dùng chung theo món) — có viền toon như mọi vật trong game */
export function lootModel(id) {
  if (!mat) mat = toon('#ffffff', { vertexColors: true });
  const g = new THREE.Group(), m = new THREE.Mesh(geoOf(id), mat); m.castShadow = false; g.add(m); addOutline(g); g.name = 'loot-' + id; return g;
}

// ---------- biểu tượng 2D chụp từ model (cùng ánh sáng toon, nền trong) ----------
const icons = new Map(), rigMats = new WeakMap(); let rig = null, snapLock = Promise.resolve();
// Bản vật liệu fog=false riêng cho rig chụp icon: tránh làm sai thuộc tính fog của vật liệu dùng chung trong cảnh chính (vd outlineMat)
function rigMat(m) {
  if (!m || !m.fog) return m;
  let c = rigMats.get(m);
  if (!c) {
    c = m.clone();
    c.fog = false;
    c.userData = { ...(m.userData || {}), shared: true };
    if (m.onBeforeCompile && m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) c.onBeforeCompile = m.onBeforeCompile;
    if (m.customProgramCacheKey && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey;
    rigMats.set(m, c);
  }
  return c;
}
function isolateRigMats(root) {
  root.traverse(o => {
    if (!o.material) return;
    if (Array.isArray(o.material)) o.material = o.material.map(rigMat);
    else o.material = rigMat(o.material);
  });
}
function ensureRig() {
  const S = 96;
  if (!rig) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 10);
    scene.add(new THREE.HemisphereLight('#fff6e8', '#b9a4c8', 1.15)); const d = new THREE.DirectionalLight('#fff0d2', 2.1); d.position.set(1.6, 2.6, 2); scene.add(d);
    rig = { scene, cam, rt: new THREE.WebGLRenderTarget(S, S, { samples: 0 }), buf: new Uint8Array(S * S * 4), S };
  }
  return rig;
}
function renderRig(o, bs, renderer) {
  const r = ensureRig();
  isolateRigMats(o);
  r.scene.add(o);
  const dist = bs.radius * 1.08 / Math.sin(15 * Math.PI / 180), v = bs.view || [0.62, 0.52, 0.58];
  r.cam.position.set(bs.center.x + dist * v[0], bs.center.y + dist * v[1], bs.center.z + dist * v[2]); r.cam.lookAt(bs.center); r.cam.updateMatrixWorld();
  const prev = renderer.getRenderTarget(), pc = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha();
  renderer.setRenderTarget(r.rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(r.scene, r.cam);
  return { r, prev, pc, pa };
}
function finishRig(id, buf, S) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), im = g.createImageData(S, S);
  const enc = x => Math.round(255 * Math.min(1, x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055));   // tuyến tính → sRGB (render target không tự đổi)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = ((S - 1 - y) * S + x) * 4, j = (y * S + x) * 4, a = Math.max(buf[i + 3] / 255, 1e-3);
    im.data[j] = enc(buf[i] / 255 / a); im.data[j + 1] = enc(buf[i + 1] / 255 / a); im.data[j + 2] = enc(buf[i + 2] / 255 / a); im.data[j + 3] = buf[i + 3]; }
  g.putImageData(im, 0, 0);
  const url = cv.toDataURL('image/png'); icons.set(id, url); return url;
}
export function lootIcon(id, renderer) {
  if (icons.has(id)) return icons.get(id);
  if (!renderer) return null;
  return snapIcon(id, lootModel(id), geoOf(id).boundingSphere, renderer);
}
/** chụp 1 vật bất kỳ thành biểu tượng 96 px (dùng chung cho đồ mặc/chổi — economy/wear-art.js); key = khoá cache lootImg */
export function snapIcon(id, o, bs, renderer) {
  const { r, prev, pc, pa } = renderRig(o, bs, renderer);
  renderer.readRenderTargetPixels(r.rt, 0, 0, r.S, r.S, r.buf);
  renderer.setRenderTarget(prev); renderer.setClearColor(pc, pa); r.scene.remove(o);
  return finishRig(id, r.buf, r.S);
}
/** chụp bất đồng bộ bằng PBO (readRenderTargetPixelsAsync) và chờ biên dịch shader rig xong trước khi vẽ */
export function snapIconAsync(id, o, bs, renderer) {
  const run = async () => {
    const r = ensureRig();
    isolateRigMats(o);
    r.scene.add(o);
    const dist = bs.radius * 1.08 / Math.sin(15 * Math.PI / 180), v = bs.view || [0.62, 0.52, 0.58];
    r.cam.position.set(bs.center.x + dist * v[0], bs.center.y + dist * v[1], bs.center.z + dist * v[2]); r.cam.lookAt(bs.center); r.cam.updateMatrixWorld();
    const prev0 = renderer.getRenderTarget();
    try {
      const progs = new Set();
      try {
        renderer.setRenderTarget(r.rt);
        for (const m of renderer.compile(r.scene, r.cam)) {
          const mp = renderer.properties.get(m);
          if (mp && mp.programs) { for (const pg of mp.programs.values()) if (pg) progs.add(pg); }
          else if (mp && mp.currentProgram) progs.add(mp.currentProgram);
        }
      }
      finally { renderer.setRenderTarget(prev0); }
      if (progs.size) await new Promise(res => setTimeout(res, 120));
      while (progs.size) {
        const t0 = performance.now();
        for (const pg of progs) {
          if (pg.isReady()) { pg.getUniforms(); progs.delete(pg); if (performance.now() - t0 > 4) break; }
        }
        if (progs.size) await new Promise(res => setTimeout(res, 34));
      }
      const prev = renderer.getRenderTarget(), pc = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha();
      let read;
      try {
        renderer.setRenderTarget(r.rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(r.scene, r.cam);
        if (typeof renderer.readRenderTargetPixelsAsync === 'function') read = renderer.readRenderTargetPixelsAsync(r.rt, 0, 0, r.S, r.S, r.buf);
        else renderer.readRenderTargetPixels(r.rt, 0, 0, r.S, r.S, r.buf);
      } finally {
        renderer.setRenderTarget(prev); renderer.setClearColor(pc, pa);
      }
      if (read) await read;
    } finally {
      r.scene.remove(o);
    }
    return finishRig(id, r.buf, r.S);
  };
  return (snapLock = snapLock.then(run, run));
}
/** <img> cho HTML (cặp, cửa hàng, thông báo); '' khi chưa chụp → nơi gọi giữ emoji dự phòng */
export const lootImg = (id, px = 34) => { const u = icons.get(id); return u ? `<img class="lootIc" src="${u}" width="${px}" height="${px}" alt="" draggable="false">` : ''; };
/** chụp sẵn mọi biểu tượng khi mở cặp/cửa hàng (PBO bất đồng bộ, tạm dừng khi đóng bảng) */
let lootWarming = false;
export function warmLootIcons(renderer, idle, opt) {
  if (!renderer || lootWarming) return;
  const { onReady, shouldRun } = typeof opt === 'object' && opt ? opt : {};
  const L = LOOT_IDS.filter(id => !icons.has(id));
  if (!L.length) return;
  lootWarming = true;
  const step = () => {
    if ((shouldRun && !shouldRun()) || (renderer.getContext().isContextLost && renderer.getContext().isContextLost())) { lootWarming = false; return; }
    const id = L.shift(); if (!id) { lootWarming = false; return; }
    snapIconAsync(id, lootModel(id), geoOf(id).boundingSphere, renderer)
      .then(() => { if (onReady) onReady(id); })
      .catch(() => icons.set(id, null))
      .finally(() => { if (L.length) setTimeout(step, 89); else lootWarming = false; });
  };
  setTimeout(step, 89);
}
