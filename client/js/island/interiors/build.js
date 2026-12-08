// interiors/build.js — BỘ DỰNG NỘI THẤT DÙNG CHUNG (sảnh trường, thư viện, nhà thi đấu, tiệm thị trấn, nhà ga, sảnh sân bay).
// Mọi toạ độ là CỤC BỘ của nhóm g (m): x ngang, z sâu, y cao (sàn = 0). Gom theo loại vật liệu → ít draw call:
//   WB tường (tường "cắt" quanh nhân vật), DB đồ trang trí, CB trần (chỉ nhìn từ dưới → camera ở trên trần vẫn thấy vào),
//   GL kính cửa sổ + đèn phát sáng (không tốn ánh sáng thật), sàn texture CC0 512 px (Poly Haven) 1 mesh/loại, chữ 1 atlas.
// Va chạm: tường/vách cao hết tầng → ctx.boxes (chặn ngay khi vào, không chờ collide.js quét); lan can, bậc, đồ đạc → collide.js
// tự quét mặt đứng; sàn/bậc/tầng lửng → ctx.decks (groundExtra). dispose() gỡ hết (lưới, texture riêng, hộp, sàn).
import * as THREE from 'three';
import { Batch } from '../decor.js';
import { toon, gradientMap } from '../style.js';
import { placeKit } from '../kit.js';
import { PHI } from '../layout.js';
import { PAL, shade } from '../sample/palette.js';
import { bindTexKTX2, loadTexKTX2, placeholderTex } from '../ktx2.js';

export const PH = n => PAL[n].hex, SH = (n, k) => '#' + shade(n, k).getHexString();
export const C = {
  wall: PH('stoneCream'), wallL: PH('stoneCreamL'), base: PH('stoneWarmD'), stone: PH('stoneWarm'), stoneL: PH('stoneWarmL'), wood: PH('wood'), woodD: PH('woodD'),
  glass: PH('glass'), shutter: PH('shutter'), ink: PH('ink'), brass: PH('brass'), lamp: PH('lampGlow'), leaf: PH('leaf'), leafD: PH('leafD'), roof: PH('roof'),
  R: PH('rubikR'), G: PH('rubikG'), B: PH('rubikB'), Y: PH('rubikY'), O: PH('rubikO'), Wt: PH('rubikW'), iron: PH('iron'), ironL: PH('ironL'), plaster: PH('plaster'),
  sky: SH('glass', 1.382), skyL: SH('glass', 1.618), paper: PH('flowerWhite'), teal: PH('shutterD'), greenLamp: PH('grass'),
};
// ---------- texture sàn CC0 (dùng chung toàn game, không dispose) ----------
export function floorTex(name, mat) {
  const opts = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 };
  if (mat) return bindTexKTX2(mat, 'map', `/assets/tex/${name}-512.ktx2`, `/assets/tex/${name}-512.jpg`, opts);
  return loadTexKTX2(`/assets/tex/${name}-512.ktx2`, `/assets/tex/${name}-512.jpg`, opts);
}
// ---------- vật liệu tường "cắt" quanh nhân vật (bỏ phần tường giữa camera và người chơi) ----------
export const CUT = { uP: { value: new THREE.Vector3(0, -999, 0) }, uC: { value: new THREE.Vector3() } };
let cutMat = null;
export function cutawayMat() {
  if (cutMat) return cutMat;
  const m = cutMat = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, CUT);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; uniform vec3 uC; varying vec3 vWP;')
      .replace('void main() {', 'void main() {\n  vec3 sd = uP - uC; float L = length(sd); vec3 dn = sd / max(L, 1e-3); float t = dot(vWP - uC, dn);\n  vec3 lat = vWP - uC - dn * t; lat.y = 0.0;\n  if (t < L - 1.0 && t > 0.0 && length(lat) < 6.854 && vWP.y > uP.y - 0.9) discard;');   // bỏ mảng tường TRƯỚC người chơi (rộng φ²·2,618 m) — nhìn kiểu nhà búp bê
  };
  m.customProgramCacheKey = () => 'interior-cutaway'; m.userData.shared = true;
  return m;
}
const vmat = toon('#ffffff', { vertexColors: true }), ceilMat = toon('#ffffff', { vertexColors: true }), glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
for (const m of [vmat, ceilMat, glowMat]) m.userData.shared = true;

// ---------- atlas chữ/tranh: 1 canvas 1024² ----------
function makeAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); let cx = 0, cy = 0, rh = 0; const geos = [];
  return {
    add(w, h, draw, pw, x, y, z, ry = 0, rx = 0) {
      if (cx + w > 1024) { cx = 0; cy += rh + 8; rh = 0; } if (cy + h > 1024) return;   // chừa viền 8 px giữa các ô (mipmap không lem)
      g.save(); g.translate(cx, cy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
      const pg = new THREE.PlaneGeometry(pw, pw * h / w), uv = pg.attributes.uv, u0 = cx / 1024, u1 = (cx + w) / 1024, v0 = 1 - (cy + h) / 1024, v1 = 1 - cy / 1024;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
      pg.rotateX(rx).rotateY(ry).translate(x, y, z); geos.push(pg.toNonIndexed()); cx += w + 8; rh = Math.max(rh, h);
    },
    mesh() {
      if (!geos.length) return null; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;   // chống rằn khi nhìn xa (thảm/tranh/biển)
      return new THREE.Mesh(merge(geos, ['position', 'normal', 'uv']), new THREE.MeshToonMaterial({ map: tex, gradientMap, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    },
  };
}
function merge(list, keys) {
  let n = 0; for (const g of list) n += g.attributes.position.count; const out = new THREE.BufferGeometry();
  for (const k of keys) { const sz = list[0].attributes[k].itemSize, a = new Float32Array(n * sz); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, sz)); }
  return out;
}
// ---------- mẫu vẽ cho atlas ----------
export const plate = (txt, bg = '#3d2b3f', fg = '#f7efdc', font = 'bold 44px system-ui') => (g, w, h) => {
  g.fillStyle = PH('brass'); g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2, w - 24);
};
export const chalk = (lines, title) => (g, w, h) => {
  g.fillStyle = '#24463a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8784a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#f4f1e6'; g.textAlign = 'left'; g.font = 'bold 30px system-ui'; if (title) g.fillText(title, 24, 44, w - 40);
  g.font = '26px system-ui'; lines.forEach((l, i) => g.fillText(l, 24, 88 + i * 34, w - 40));
};
export const poster = (bg, title, sub, icon) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff8'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = PH('ink'); g.textAlign = 'center'; g.font = Math.round(h * 0.3) + 'px system-ui'; g.fillText(icon, w / 2, h * 0.42); g.font = 'bold ' + Math.round(h * 0.11) + 'px system-ui'; g.fillText(title, w / 2, h * 0.68, w - 20); g.font = Math.round(h * 0.08) + 'px system-ui'; g.fillText(sub, w / 2, h * 0.84, w - 20); };
export const bookSpines = seed => (g, w, h) => {   // gáy sách nhiều màu (mặt kệ cao)
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h); const rows = 6, rh = h / rows;
  for (let j = 0; j < rows; j++) { let x = 4; while (x < w - 6) { const bw = 6 + r() * 12, bh = rh * (0.62 + r() * 0.3); g.fillStyle = ['#c4452f', '#2b63d9', '#2f9e44', '#f2c443', '#8f4f8a', '#e8854a', '#2c6455', '#f6f1e6', '#9b2f3a'][Math.floor(r() * 9)]; g.fillRect(x, (j + 1) * rh - bh - 4, bw - 1, bh); x += bw; } g.fillStyle = '#3d2614'; g.fillRect(0, (j + 1) * rh - 4, w, 4); }
};

// tranh vẽ tay (phong cảnh đảo, nét cọ): trời gradient, đồi, biển/ruộng, mặt trời, cây, thuyền — seed đổi bố cục; khung gỗ vẽ sẵn
export const painting = (seed = 1, kind = seed % 4) => (g, w, h) => {
  let s = seed * 7919 + 17; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const skies = [['#9fd4ee', '#f7e6c4'], ['#f6c08a', '#fbe8d0'], ['#a9c8f0', '#e6f0fa'], ['#3c4a7a', '#8c7aa8']], sk = skies[kind];
  const gr = g.createLinearGradient(0, 0, 0, h * 0.62); gr.addColorStop(0, sk[0]); gr.addColorStop(1, sk[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = kind === 3 ? '#fff6c8' : '#fff2b0'; g.beginPath(); g.arc(w * (0.2 + r() * 0.6), h * (0.18 + r() * 0.12), h * 0.07, 0, 7); g.fill();   // mặt trời / trăng
  const hill = (y0, amp, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 12) g.lineTo(x, y0 + Math.sin(x / w * 6.2 + r() * 0.6 + seed) * amp); g.lineTo(w, h); g.fill(); };
  hill(h * 0.5, h * 0.05, ['#7fae8c', '#a7a061', '#6f9f86', '#3a5a5a'][kind]);
  if (kind === 0 || kind === 3) { g.fillStyle = kind ? '#2f4f7a' : '#4a9bc8'; g.fillRect(0, h * 0.62, w, h * 0.38); g.strokeStyle = '#ffffff88'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { const y = h * (0.66 + r() * 0.3), x = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.1, y); g.stroke(); }
    g.fillStyle = '#8a5a3a'; const bx = w * (0.3 + r() * 0.4), by = h * 0.74; g.beginPath(); g.moveTo(bx - 22, by); g.lineTo(bx + 22, by); g.lineTo(bx + 14, by + 9); g.lineTo(bx - 14, by + 9); g.fill(); g.fillStyle = '#f7efdc'; g.beginPath(); g.moveTo(bx, by - 34); g.lineTo(bx, by - 2); g.lineTo(bx + 18, by - 2); g.fill(); }
  else { hill(h * 0.66, h * 0.03, kind === 1 ? '#e8c45a' : '#8cc06a'); g.strokeStyle = kind === 1 ? '#c9a03a' : '#5f9a4a'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const y = h * (0.7 + k * 0.022); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 6); g.stroke(); } }
  for (let k = 0; k < 4 + (seed % 3); k++) { const x = r() * w, y = h * (0.52 + r() * 0.1), t = h * (0.12 + r() * 0.1); g.fillStyle = '#6b4a2e'; g.fillRect(x - 2, y - t * 0.4, 4, t * 0.5); g.fillStyle = ['#3f7a4a', '#5b8f3a', '#2f6a5a'][k % 3]; g.beginPath(); g.ellipse(x, y - t * 0.55, t * 0.32, t * 0.42, 0, 0, 7); g.fill(); }
  g.globalAlpha = 0.18; for (let k = 0; k < 220; k++) { g.fillStyle = r() > 0.5 ? '#fff' : '#3d2b3f'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 1); } g.globalAlpha = 1;   // nét cọ
  g.strokeStyle = '#6b4226'; g.lineWidth = Math.max(8, w * 0.05); g.strokeRect(0, 0, w, h); g.strokeStyle = '#c9a25a'; g.lineWidth = 3; g.strokeRect(g.lineWidth * 3, g.lineWidth * 3, w - g.lineWidth * 6, h - g.lineWidth * 6);
};
// thảm hoa văn φ: viền nhiều lớp + xoắn ốc vàng (các ô vuông Fibonacci 1-1-2-3-5-8) + chấm hạt hướng dương (góc vàng 137,5°)
export const rugPhi = (a = '#c4452f', b = '#f2c443', c = '#f7efdc') => (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = w * 0.03; g.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92); g.strokeStyle = b; g.lineWidth = w * 0.012; g.strokeRect(w * 0.09, h * 0.09, w * 0.82, h * 0.82);
  for (let k = 0; k < 24; k++) { const t = k / 24; g.fillStyle = k % 2 ? b : c; g.fillRect(w * (0.06 + t * 0.88), h * 0.055, w * 0.012, h * 0.012); g.fillRect(w * (0.06 + t * 0.88), h * 0.935, w * 0.012, h * 0.012); }
  const cx = w / 2, cy = h / 2, R0 = Math.min(w, h) * 0.36; g.fillStyle = b;
  for (let k = 1; k < 233; k++) { const r = R0 * Math.sqrt(k / 233), an = k * 2.39996; g.beginPath(); g.arc(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 1.2 + 2.4 * (k / 233), 0, 7); g.fill(); }
  g.strokeStyle = c; g.lineWidth = w * 0.01; g.beginPath(); for (let t = 0; t < 4 * Math.PI; t += 0.05) { const r = R0 * 0.07 * Math.pow(1.618, t / (Math.PI / 2)); if (r > R0) break; const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
};
// quầng sáng tròn dùng chung (đèn phát sáng)
let HALO = null;
function haloTex() { if (HALO) return HALO; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff3c8ff'); gr.addColorStop(0.35, '#ffd98a66'); gr.addColorStop(1, '#ffd98a00'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); HALO = new THREE.CanvasTexture(c); HALO.userData.shared = true; return HALO; }
// texture gáy sách dùng chung: 512×512, 4 cột kiểu, mỗi cột 6 ngăn (lặp theo chiều cao kệ)
let BOOKS = null;
export function booksTex() {
  if (BOOKS) return BOOKS;
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  for (let v = 0; v < 4; v++) { g.save(); g.translate(v * 128, 0); bookSpines(v * 7 + 3)(g, 128, 512); g.restore(); }
  BOOKS = new THREE.CanvasTexture(c); BOOKS.colorSpace = THREE.SRGBColorSpace; BOOKS.wrapT = THREE.RepeatWrapping; BOOKS.anisotropy = 4; BOOKS.userData.shared = true; return BOOKS;
}
// ================= BỘ DỰNG =================
// g: nhóm (đặt sẵn vị trí thế giới); W2L: (x, z) cục bộ → thế giới dùng g.position
export function roomKit(ctx, g, name) {
  ctx.boxes = ctx.boxes || []; ctx.decks = ctx.decks || [];
  const O = g.position, WB = new Batch(name + '-wall'), DB = new Batch(name + '-deco'), CB = new Batch(name + '-ceil'), GL = new Batch(name + '-glow'), A = makeAtlas();
  const floors = {}, kits = {}, boxes = [], decks = [], spots = [], meshes = [], books = [];
  const K = { g, WB, DB, CB, GL, A, spots, C, vmat };
  K.kit = (n, x, z, s = 1, ry = 0, y = 0) => (kits[n] = kits[n] || []).push([x, n === 'furn_rug' ? y + 0.03 : y, z, s, ry]);   // thảm nâng 3 cm khỏi sàn texture (không z-fighting)
  const sunWins = [], halos = [], lights = [], ticks = [];
  // thảm vẽ (hoa văn φ…) nằm trên sàn, cao 3,5 cm — không chồng mặt với sàn
  K.rug = (x, z, w, d, draw = rugPhi(), ry = 0, y = 0) => A.add(256, Math.round(256 * d / w), draw, w, x, y + 0.035, z, ry, -Math.PI / 2);
  // tranh vẽ tay treo tường: (x, y, z) tâm, ry hướng ra phòng; khung gỗ nổi phía sau
  K.paint = (x, y, z, ry, w = 1.2, seed = 1, kind) => { const h = w / 1.618; DB.group(x, y - h / 2 - 0.05, z, ry, () => DB.box(w + 0.1, h + 0.1, 0.05, 0, 0, -0.03, C.woodD)); A.add(256, 158, painting(seed, kind), w, x + Math.sin(ry) * 0.012, y, z + Math.cos(ry) * 0.012, ry); };
  // chậu cây: chậu gốm + tán lá nhiều khối (DB)
  K.plant = (x, z, s = 1, y = 0, pot = C.roof) => { DB.cyl(0.2 * s, 0.15 * s, 0.34 * s, x, y, z, pot, 8); DB.cyl(0.21 * s, 0.21 * s, 0.05 * s, x, y + 0.3 * s, z, SH('roof', 1.15), 8); for (let k = 0; k < 5; k++) { const a = k * 2.4; DB.ball(0.2 * s, x + Math.cos(a) * 0.12 * s, y + (0.55 + k * 0.1) * s, z + Math.sin(a) * 0.12 * s, k % 2 ? C.leaf : C.leafD, 1, 1.3, 1); } };
  // vệt nắng qua cửa sổ: (x, y0, z) chân giữa ô kính, (nx, nz) pháp tuyến hướng VÀO phòng, w × h ô kính — dựng lại theo hướng mặt trời mỗi khung
  K.sunWin = (x, y0, z, nx, nz, w, h, floorY = 0) => sunWins.push({ x, y0, z, nx, nz, w, h, fy: floorY });
  // đèn phát sáng có quầng (không tốn ánh sáng thật)
  K.halo = (x, y, z, r = 0.6) => halos.push(x, y, z, r);
  // đèn thật (tối đa 4/phòng): PointLight ấm không đổ bóng
  K.light = (x, y, z, col = '#ffd59a', I = 1.2, dist = 9) => { if (lights.length < 4) lights.push([x, y, z, col, I, dist]); };
  K.onTick = fn => ticks.push(fn);
  K.rotSun = 0;   // góc quay phòng so với hướng thật của nhà (để vệt nắng đúng hướng mặt trời ngoài trời)
  K.box = (x0, z0, x1, z1, top) => { const b = { x0: O.x + Math.min(x0, x1), x1: O.x + Math.max(x0, x1), z0: O.z + Math.min(z0, z1), z1: O.z + Math.max(z0, z1), top: O.y + top }; ctx.boxes.push(b); boxes.push(b); };
  K.deck = (x0, z0, x1, z1, y = 0) => { const d = { x0: O.x + Math.min(x0, x1), x1: O.x + Math.max(x0, x1), z0: O.z + Math.min(z0, z1), z1: O.z + Math.max(z0, z1), y: O.y + y }; ctx.decks.push(d); decks.push(d); };
  K.solid = (x, z, w, d, h) => K.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h);
  // sàn: tấm texture lặp mỗi rep mét (hoặc màu đơn) + sàn đi được
  K.floor = (x0, z0, x1, z1, y, tex, rep = 3, walk = true) => {
    const w = x1 - x0, d = z1 - z0;
    if (typeof tex === 'string' && tex[0] !== '#') { const pg = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y + 0.021, (z0 + z1) / 2), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / rep, uv.getY(i) * d / rep); (floors[tex] = floors[tex] || []).push(pg.toNonIndexed()); DB.box(w, 0.3, d, (x0 + x1) / 2, y - 0.3, (z0 + z1) / 2, C.base); }
    else DB.box(w, 0.3, d, (x0 + x1) / 2, y - 0.3 + 0.021, (z0 + z1) / 2, tex || C.stoneL);
    if (walk) K.deck(x0, z0, x1, z1, y);
  };
  // tường thẳng dọc trục x hoặc z, dày t, cao h từ y; gaps: [[a, b, cao lỗ]]; phào chân + gờ trên; vào ctx.boxes (trừ lỗ)
  K.wall = (x0, z0, x1, z1, o = {}) => {
    const h = o.h ?? 4, y = o.y ?? 0, t = o.t ?? 0.3, col = o.col || C.wall, alongX = Math.abs(z1 - z0) < 1e-3, a0 = Math.min(alongX ? x0 : z0, alongX ? x1 : z1), a1 = Math.max(alongX ? x0 : z0, alongX ? x1 : z1);
    const gaps = (o.gaps || []).slice().sort((p, q) => p[0] - q[0]), pts = [a0]; for (const [a, b] of gaps) pts.push(a, b); pts.push(a1);
    const seg = (s, e, yy, hh, c) => { const m = (s + e) / 2, L = e - s; if (L < 0.02 || hh < 0.02) return; if (alongX) WB.box(L, hh, t, m, yy, z0, c); else WB.box(t, hh, L, x0, yy, m, c); };
    for (let i = 0; i < pts.length; i += 2) {
      const s = pts[i], e = pts[i + 1]; seg(s, e, y, h, col);
      if (o.base !== false) { if (alongX) WB.box(e - s + 0.02, 0.18, t + 0.06, (s + e) / 2, y, z0, C.base); else WB.box(t + 0.06, 0.18, e - s + 0.02, x0, y, (s + e) / 2, C.base); }
      if (e - s > 0.05 && (o.collide ?? y < 0.5)) { if (alongX) K.box(s, z0 - t / 2, e, z0 + t / 2, y + h); else K.box(x0 - t / 2, s, x0 + t / 2, e, y + h); }
    }
    for (const [a, b, gh = 2.4] of gaps) {   // dầm trên lỗ + khung đá
      seg(a, b, y + gh, h - gh, col); const m = (a + b) / 2, L = b - a, fr = o.frame || C.wallL;
      if (alongX) { for (const s of [a, b]) WB.box(0.22, gh, t + 0.12, s, y, z0, fr); WB.box(L + 0.44, 0.22, t + 0.12, m, y + gh - 0.02, z0, fr); }
      else { for (const s of [a, b]) WB.box(t + 0.12, gh, 0.22, x0, y, s, fr); WB.box(t + 0.12, 0.22, L + 0.44, x0, y + gh - 0.02, m, fr); }
      if (o.arch) { const r = L / 2; if (alongX) WB.push(new THREE.TorusGeometry(r, 0.12, 4, 12, Math.PI), fr, m, y + gh, z0); else WB.push(new THREE.TorusGeometry(r, 0.12, 4, 12, Math.PI), fr, x0, y + gh, m, Math.PI / 2); }
    }
    if (o.cornice !== false) { if (alongX) WB.box(a1 - a0, 0.24, t + 0.2, (a0 + a1) / 2, y + h - 0.24, z0, C.wallL); else WB.box(t + 0.2, 0.24, a1 - a0, x0, y + h - 0.24, (a0 + a1) / 2, C.wallL); }
  };
  // cửa sổ vòm (mặt trong tường): kính sáng (GL), khung gỗ, song chia ô, bậu đá. (x, z) chân giữa cửa trên mặt tường, ry hướng ra phòng
  K.window = (x, z, ry, w = 1.6, h = 3.2, y = 1.0, arch = true) => {
    WB.group(x, y, z, ry, () => {
      WB.box(w + 0.3, 0.12, 0.3, 0, -0.12, 0.1, C.wallL);                                       // bậu
      for (const s of [-1, 1]) WB.box(0.12, h, 0.1, s * (w / 2 + 0.06), 0, 0.05, C.woodD);       // khung
      WB.box(w + 0.24, 0.12, 0.1, 0, h, 0.05, C.woodD); WB.box(0.06, h, 0.06, 0, 0, 0.06, C.woodD);
      for (let k = 1; k < 4; k++) WB.box(w, 0.05, 0.06, 0, k * h / 4, 0.06, C.woodD);
      if (arch) WB.push(new THREE.TorusGeometry(w / 2 + 0.06, 0.07, 4, 10, Math.PI), C.woodD, 0, h, 0.05);
    });
    GL.group(x, y, z, ry, () => { GL.plane(w, h, 0, h / 2, 0.02, C.sky); if (arch) GL.push(new THREE.CircleGeometry(w / 2, 10, 0, Math.PI), C.skyL, 0, h, 0.02); });
  };
  // cột tròn có đế + đầu cột; (x, z), cao h từ y
  K.column = (x, z, h, r = 0.32, y = 0, col = C.wallL, solid = true) => {
    DB.box(r * 2.6, 0.3, r * 2.6, x, y, z, C.stone); DB.cyl(r * 1.15, r * 1.25, 0.22, x, y + 0.3, z, col, 12);
    DB.cyl(r * 0.92, r, h - 0.9, x, y + 0.52, z, col, 12); DB.cyl(r * 1.25, r * 0.95, 0.2, x, y + h - 0.38, z, col, 12); DB.box(r * 2.7, 0.18, r * 2.7, x, y + h - 0.18, z, col);
    if (solid) K.solid(x, z, r * 2.2, r * 2.2, y + h);
  };
  // lan can: đường (x0,z0)→(x1,z1) ở cao y, (y1: đầu kia — thang nghiêng); con tiện + tay vịn + thanh dưới (collide.js chặn)
  K.rail = (x0, z0, x1, z1, y, y1 = y, col = C.wood, h = 1.0) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.24)), ry = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2, rz = Math.atan2(y1 - y, L);
    for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t, py = y + (y1 - y) * t; DB.box(0.06, h - 0.12, 0.06, px, py + 0.06, pz, i % 5 ? C.wallL : col); }
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = (y + y1) / 2, Ls = Math.hypot(L, y1 - y);
    DB.push(new THREE.BoxGeometry(Ls + 0.1, 0.1, 0.14), col, mx, my + h - 0.05, mz, ry, 0, rz); DB.push(new THREE.BoxGeometry(Ls, 0.08, 0.1), col, mx, my + 0.05, mz, ry, 0, rz);
  };
  // thang thẳng: chân (x, z) ở cao y0, đi theo hướng (dx, dz) đơn vị trục, n bậc rise × run, rộng w; khối đặc dưới bậc + sàn từng bậc
  K.stairs = (x, z, dx, dz, n, rise, run, w, y0 = 0, col = C.stoneL, nose = C.woodD) => {
    const px = -dz, pz = dx;   // pháp ngang
    for (let i = 0; i < n; i++) {
      const cx = x + dx * (i + 0.5) * run, cz = z + dz * (i + 0.5) * run, top = y0 + (i + 1) * rise, ww = dx ? run : w, dd = dx ? w : run;
      DB.box(ww, top - y0 + 0.001, dd, cx, y0, cz, i % 2 ? col : C.stone); DB.box(dx ? 0.06 : w, 0.03, dx ? w : 0.06, cx + dx * run * 0.47, top, cz + dz * run * 0.47, nose);
      K.deck(cx - ww / 2, cz - dd / 2, cx + ww / 2, cz + dd / 2, top);
    }
    return { x1: x + dx * n * run, z1: z + dz * n * run, y1: y0 + n * rise, px, pz };
  };
  // trần (chỉ thấy từ dưới) có ô kiểu (coffer) và phào quanh
  K.ceiling = (x0, z0, x1, z1, y, col = C.wallL, cell = 0) => {
    const w = x1 - x0, d = z1 - z0; CB.plane(w, d, (x0 + x1) / 2, y, (z0 + z1) / 2, col, 0, Math.PI / 2);
    if (cell) { const c2 = SH('stoneCreamL', 0.93); for (let x = x0 + cell; x < x1 - 0.1; x += cell) CB.box(0.18, 0.3, d, x, y - 0.3, (z0 + z1) / 2, c2); for (let z = z0 + cell; z < z1 - 0.1; z += cell) CB.box(w, 0.3, 0.18, (x0 + x1) / 2, y - 0.3, z, c2); }
  };
  // đèn chùm: vòng đồng + bóng phát sáng (GL), treo bằng xích từ trần
  K.chandelier = (x, y, z, r = 1.2, n = 8) => {
    CB.cyl(0.02, 0.02, 1.6, x, y, z, C.iron, 4); CB.push(new THREE.TorusGeometry(r, 0.05, 4, 16), C.brass, x, y - 0.1, z, 0, Math.PI / 2); CB.push(new THREE.TorusGeometry(r * 0.55, 0.04, 4, 12), C.brass, x, y + 0.35, z, 0, Math.PI / 2);
    CB.ball(0.16, x, y - 0.35, z, C.brass);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; GL.ball(0.12, x + Math.cos(a) * r, y + 0.08, z + Math.sin(a) * r, C.lamp, 1, 1.4, 1); } for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; GL.ball(0.09, x + Math.cos(a) * r * 0.55, y + 0.45, z + Math.sin(a) * r * 0.55, C.lamp); }
  };
  // đèn ống/đèn trần vuông
  K.panel = (x, y, z, w = 1.2, d = 0.3) => { CB.box(w + 0.08, 0.05, d + 0.08, x, y - 0.05, z, C.ironL); GL.box(w, 0.03, d, x, y - 0.08, z, C.lamp); };
  // kệ sách cao: thân gỗ + mặt gáy sách (texture gáy sách dùng chung, 4 kiểu), quay mặt theo ry; (x, z) chân giữa mặt trước
  K.bookcase = (x, z, ry, w = 2, h = 2.6, y = 0, seed = 1) => {
    DB.group(x, y, z, ry, () => { DB.box(w, h, 0.45, 0, 0, -0.22, C.woodD); DB.box(w + 0.1, 0.12, 0.5, 0, h, -0.22, C.wood); for (const s of [-1, 1]) DB.box(0.06, h, 0.47, s * w / 2, 0, -0.22, C.wood); });
    const pg = new THREE.PlaneGeometry(w - 0.12, h - 0.1), uv = pg.attributes.uv, v = seed % 4, rows = h / 2.6;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (v + uv.getX(i)) / 4, uv.getY(i) * rows);
    pg.rotateY(ry).translate(x + Math.sin(ry) * 0.012, y + h / 2, z + Math.cos(ry) * 0.012); books.push(pg.toNonIndexed());
  };
  // chỗ tương tác (học/đọc/thí nghiệm): đứng gần → nút; fn() khi bấm
  K.spot = (x, z, y, r, label, fn) => spots.push({ x: O.x + x, z: O.z + z, y: O.y + y, r, label, fn });

  // xuất: gom thành mesh trong g; trả promise khi kit nạp xong
  K.finish = (o = {}) => {   // o.wallCollide = false: tường chỉ chặn bằng ctx.boxes (phòng 1 tầng) → camera không bị tường kéo sát, nhìn kiểu nhà búp bê
    const add = (m, n, cut, shadow = false) => { if (!m) return; m.name = name + '-' + n; m.castShadow = shadow; m.receiveShadow = true; m.userData.noCamOcc = !!cut; g.add(m); meshes.push(m); return m; };
    { const wm = add(WB.mesh(cutawayMat(), false), 'wall', true); if (wm && o.wallCollide === false) wm.userData.noCollide = true; } add(DB.mesh(vmat, false), 'deco', true); { const cm = add(CB.mesh(ceilMat, false), 'ceil', true); if (cm) cm.userData.noCollide = true; }
    const gm = GL.mesh(glowMat, false); if (gm) { add(gm, 'glow', true); gm.userData.noCollide = true; }
    const am = A.mesh(); if (am) { add(am, 'text', true); am.userData.noCollide = true; }
    if (books.length) { const m = new THREE.Mesh(merge(books, ['position', 'normal', 'uv']), new THREE.MeshToonMaterial({ map: booksTex(), gradientMap })); add(m, 'books', true); m.userData.noCollide = true; }
    if (sunWins.length) {   // vệt nắng: 1 mesh, 4 đỉnh/cửa, cộng sáng
      const n = sunWins.length, pos = new Float32Array(n * 12), idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
      const mat = new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 2; add(m, 'sun', true); m.userData.noCollide = true; m.castShadow = m.receiveShadow = false;
      const D = new THREE.Vector3();
      ticks.push(() => {
        const S = ctx.sky && ctx.sky.state; if (!S) return; D.copy(S.sunDir); const c = Math.cos(-K.rotSun), sn = Math.sin(-K.rotSun), dx = D.x * c - D.z * sn, dz = D.x * sn + D.z * c, dy = Math.max(D.y, 0.3);
        const day = Math.max(0, 1 - (S.night || 0) * 1.6); let best = 0;
        sunWins.forEach((wn, i) => {
          const inw = -(dx * wn.nx + dz * wn.nz); best = Math.max(best, inw);   // ánh sáng đi theo −D; vào phòng khi −D·n > 0
          const tx = -wn.nz, tz = wn.nx, k = inw > 0.05 ? 1 : 0, o = i * 12;
          const P = (a, yy, j) => { const px = wn.x + tx * a + wn.nx * 0.02, pz = wn.z + tz * a + wn.nz * 0.02, t = Math.min((yy - wn.fy) / dy, 5.5) * k; pos[o + j * 3] = px - dx * t; pos[o + j * 3 + 1] = wn.fy + 0.045; pos[o + j * 3 + 2] = pz - dz * t; };
          P(-wn.w / 2, wn.y0, 0); P(wn.w / 2, wn.y0, 1); P(wn.w / 2, wn.y0 + wn.h, 2); P(-wn.w / 2, wn.y0 + wn.h, 3);
        });
        geo.attributes.position.needsUpdate = true; mat.opacity = 0.22 * day * Math.min(1, best * 2.2);
      });
    }
    if (halos.length) {   // quầng đèn: 1 Points
      const n = halos.length / 4, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([halos[i * 4], halos[i * 4 + 1], halos[i * 4 + 2]], i * 3);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ map: haloTex(), size: 1.3, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.55 });
      const m = new THREE.Points(geo, mat); add(m, 'halo', true); m.userData.noCollide = true; m.castShadow = m.receiveShadow = false;
      ticks.push(() => { const S = ctx.sky && ctx.sky.state; mat.opacity = 0.32 + 0.5 * ((S && S.night) || 0); });
    }
    for (const [x, y, z, col, I, dist] of lights) { const L = new THREE.PointLight(col, I * 0.7, dist, 1.6); L.position.set(x, y, z); L.castShadow = false; g.add(L); }   // ×0,7: toon 4 bậc dễ cháy sáng
    for (const [t, list] of Object.entries(floors)) { const fm = new THREE.MeshToonMaterial({ map: placeholderTex(), gradientMap }); floorTex(t, fm); const m = new THREE.Mesh(merge(list, ['position', 'normal', 'uv']), fm); add(m, 'floor-' + t, true); m.userData.noCollide = true; }
    return Promise.all(Object.entries(kits).map(([n, l]) => placeKit(g, n, l, { shadow: false }).then(ms => ms.forEach(m => { m.userData.noCamOcc = true; m.receiveShadow = true; })))).catch(() => {});
  };
  K.tick = () => { for (const f of ticks) f(); };
  // gỡ khỏi thế giới: hộp, sàn (mesh do chủ gọi freeAll(g))
  K.unlink = () => {
    for (const b of boxes) { const i = ctx.boxes.indexOf(b); if (i >= 0) ctx.boxes.splice(i, 1); }
    for (const d of decks) { const i = ctx.decks.indexOf(d); if (i >= 0) ctx.decks.splice(i, 1); }
    boxes.length = decks.length = 0; ctx.grid && ctx.grid.rebuild && ctx.grid.rebuild();
  };
  return K;
}
// cập nhật đồng phục: tường cắt quanh nhân vật + nút ở chỗ học (gọi mỗi khung khi đang ở trong)
export function tickCut(ctx) { const p = ctx.player.pos; CUT.uP.value.set(p.x, p.y + 1.0, p.z); CUT.uC.value.copy(ctx.camera.position); }
export function offerSpots(ctx, spots) {
  const p = ctx.player.pos; let best = null, bd = 1e9;
  for (const s of spots) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.r && Math.abs(p.y - s.y) < 1.6 && d < bd) { bd = d; best = s; } }
  if (best && ctx.offer) ctx.offer(best.label, best.fn, 3);
}
export const PHI2 = PHI * PHI;
