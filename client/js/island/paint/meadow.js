// paint/meadow.js — THẢM CỎ & HOA DẠI VẼ TAY quanh người chơi + vân đất chi tiết khi nhìn gần.
// • Thảm cỏ: 1 InstancedBufferGeometry (1 draw call) gồm hàng chục nghìn cụm cỏ / hoa dạng tấm luôn quay về camera.
//   Vị trí tính hoàn toàn trên GPU: mỗi cụm có toạ độ trong 1 ô vuông cạnh S, "cuộn" quanh tâm (người chơi) → đi tới đâu
//   cỏ mọc tới đó, không cấp phát, không cập nhật CPU mỗi khung. Độ cao lấy từ texture độ cao của địa hình (1 m/điểm).
//   Mặt nạ (2 m/điểm): R = chỗ được mọc (cùng luật với cỏ cũ của terrain.js) · G = mảng hoa · B = loài hoa · A = độ tốt tươi.
// • Tranh: 8 ô (4 kiểu cỏ + cúc trắng, mao lương vàng, oải hương, anh túc) vẽ bằng canvas 2D ngay trong máy (không tải ảnh).
// • Vân đất: texture CC0 "Leafy Grass" (Poly Haven) trộn 2 tỷ lệ vào độ sáng mặt đất trong 55 m quanh camera.
// Số theo φ / Fibonacci: bán kính 34 m (điện thoại 21 m), số cụm 46.368 / 10.946, mờ dần từ R/φ tới R.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { gradientMap } from '../style.js';
import { WIND, SEASON_GLSL, fbm } from '../terrain.js';
import { LAND, WORLD, rectDist, roadDist, houseAt, lagoonDist, flatDist, TEMPLE_C, ROAD_W, PHI, RING, zoneAngle, shops5At } from '../layout.js';
import { PLAZA } from '../sample/plaza.js';
import { nearFore } from '../layout.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CELL = 128, COLS = 4, ROWS = 2;

// ---------- Tranh vẽ tay: 8 ô cỏ & hoa ----------
function paintAtlas() {
  const cv = document.createElement('canvas'); cv.width = CELL * COLS; cv.height = CELL * ROWS;
  const g = cv.getContext('2d'); let s = 89; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const INK = 'rgba(46,58,40,.42)';
  // 1 lá cỏ: dải cong thuôn nhọn từ gốc (x0, đáy) lên ngọn (x1, y1), tô chuyển màu gốc đậm → ngọn sáng, viền mực mảnh
  function blade(ox, oy, x0, x1, y1, w, c0, c1, c2) {
    const bx = ox + x0, by = oy + CELL - 3, tx = ox + x1, ty = oy + y1, mx = (bx + tx) / 2 + (x1 - x0) * 0.35, my = (by + ty) / 2 + 6;
    const gr = g.createLinearGradient(0, by, 0, ty); gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2);
    g.beginPath(); g.moveTo(bx - w, by); g.quadraticCurveTo(mx - w * 0.7, my, tx, ty); g.quadraticCurveTo(mx + w * 0.7, my, bx + w, by); g.closePath();
    g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.1; g.stroke();
  }
  const cell = i => [(i % COLS) * CELL, Math.floor(i / COLS) * CELL];
  const G = [['#4f9a48', '#74bd58', '#c4e684'], ['#488f46', '#69b254', '#aede78'], ['#58a046', '#84c45c', '#d8ee90']];
  // ô 0: cụm cỏ mảnh, nhiều lá
  { const [ox, oy] = cell(0); for (let i = 0; i < 17; i++) { const x0 = 30 + r() * 68, c = G[i % 3]; blade(ox, oy, x0, x0 + (r() - 0.5) * 58, 10 + r() * 52, 3.2 + r() * 1.6, ...c); } }
  // ô 1: cỏ lá bản, thấp và xoè
  { const [ox, oy] = cell(1); for (let i = 0; i < 11; i++) { const x0 = 42 + r() * 44, c = G[(i + 1) % 3]; blade(ox, oy, x0, x0 + (r() - 0.5) * 92, 38 + r() * 46, 5.5 + r() * 2.5, ...c); } }
  // ô 2: cỏ có bông (hạt) trên ngọn
  { const [ox, oy] = cell(2);
    for (let i = 0; i < 10; i++) { const x0 = 34 + r() * 60, c = G[i % 3]; blade(ox, oy, x0, x0 + (r() - 0.5) * 50, 34 + r() * 44, 3.4 + r() * 1.4, ...c); }
    for (let i = 0; i < 5; i++) { const x0 = 40 + r() * 48, x1 = x0 + (r() - 0.5) * 40, y1 = 8 + r() * 16; blade(ox, oy, x0, x1, y1 + 10, 2.4, '#4b7d3f', '#8fb45a', '#cfc878');
      for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(ox + x1 + (k % 2 ? 3 : -3), oy + y1 + k * 4.2, 3.4, 2.4, k % 2 ? 0.6 : -0.6, 0, 6.283); g.fillStyle = k % 2 ? '#e3d48a' : '#d1bd6b'; g.fill(); g.strokeStyle = 'rgba(90,70,30,.4)'; g.stroke(); } } }
  // ô 3: cỏ ba lá sát đất
  { const [ox, oy] = cell(3);
    for (let i = 0; i < 8; i++) { const x0 = 28 + r() * 72; blade(ox, oy, x0, x0 + (r() - 0.5) * 30, 72 + r() * 26, 3, ...G[i % 3]); }
    for (let i = 0; i < 9; i++) { const cx = ox + 22 + r() * 84, cy = oy + 70 + r() * 36, R = 7 + r() * 3;
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + r() * 0.3; g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6, R * 0.62, R * 0.5, a, 0, 6.283); g.fillStyle = i % 2 ? '#6fae58' : '#84bd62'; g.fill(); g.strokeStyle = INK; g.stroke(); } } }
  // thân hoa (lá cỏ mảnh) + vài lá cỏ nền cho cụm hoa
  const stems = (ox, oy, n, top) => { const out = []; for (let i = 0; i < 6; i++) { const x0 = 30 + r() * 68; blade(ox, oy, x0, x0 + (r() - 0.5) * 50, 66 + r() * 36, 3.4, ...G[i % 3]); }
    for (let i = 0; i < n; i++) { const x0 = 44 + r() * 40, x1 = 22 + (i + 0.5) * (84 / n) + (r() - 0.5) * 10, y1 = top + r() * 34; blade(ox, oy, x0, x1, y1, 2, '#3f743e', '#5f9c4c', '#8dbb5e'); out.push([ox + x1, oy + y1]); } return out; };
  const petals = (x, y, n, R, w, col, sh, rot = 0) => { for (let k = 0; k < n; k++) { const a = rot + k * 6.283 / n; g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, R * 0.58, w, a, 0, 6.283); g.fillStyle = k % 2 ? col : sh; g.fill(); g.strokeStyle = 'rgba(61,43,63,.38)'; g.lineWidth = 1; g.stroke(); } };
  // ô 4: cúc trắng nhuỵ vàng
  { const [ox, oy] = cell(4); for (const [x, y] of stems(ox, oy, 5, 14)) { petals(x, y, 9, 10.5, 3.6, '#fffdf4', '#ece6f2', r()); g.beginPath(); g.arc(x, y, 4.3, 0, 6.283); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = 'rgba(150,100,20,.6)'; g.stroke(); } }
  // ô 5: mao lương vàng (5 cánh tròn)
  { const [ox, oy] = cell(5); for (const [x, y] of stems(ox, oy, 6, 18)) { petals(x, y, 5, 8.6, 5.2, '#ffd94a', '#f5bd2e', r()); g.beginPath(); g.arc(x, y, 2.8, 0, 6.283); g.fillStyle = '#e08a1e'; g.fill(); } }
  // ô 6: oải hương (bông tím dọc thân)
  { const [ox, oy] = cell(6); for (const [x, y] of stems(ox, oy, 6, 10)) for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + (k % 2 ? 3.2 : -3.2) * (1 - k / 14), y + k * 5.2, 4.2 - k * 0.2, 3.3, k % 2 ? 0.5 : -0.5, 0, 6.283); g.fillStyle = ['#b06bff', '#9a5be8', '#c58bff'][k % 3]; g.fill(); g.strokeStyle = 'rgba(61,43,63,.38)'; g.stroke(); } }
  // ô 7: anh túc đỏ nhuỵ sẫm
  { const [ox, oy] = cell(7); for (const [x, y] of stems(ox, oy, 4, 16)) { petals(x, y, 4, 11.5, 8.2, '#ef4b4b', '#d93a3f', r()); g.beginPath(); g.arc(x, y, 3.6, 0, 6.283); g.fillStyle = '#3d2b3f'; g.fill(); } }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.userData.shared = true; return tex;
}

// ---------- Texture độ cao + mặt nạ nơi cỏ mọc ----------
function bakeMaps(terrain) {
  const W0 = CFG.island.waterLevel, x0 = WORLD.x0, z0 = WORLD.z0, SX = WORLD.x1 - WORLD.x0, SZ = WORLD.z1 - WORLD.z0;
  const hs = CFG.isMobile ? 1.5 : 1, HW = Math.ceil(SX / hs) + 1, HH = Math.ceil(SZ / hs) + 1, hd = new Uint16Array(HW * HH), th = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) hd[j * HW + i] = th(terrain.heightAt(x0 + i * hs, z0 + j * hs));
  const hTex = new THREE.DataTexture(hd, HW, HH, THREE.RedFormat, THREE.HalfFloatType); hTex.minFilter = hTex.magFilter = THREE.LinearFilter; hTex.needsUpdate = true;
  const ms = 2, MW = Math.ceil(SX / ms) + 1, MH = Math.ceil(SZ / ms) + 1, ok = new Uint8Array(MW * MH), soft = new Float32Array(MW * MH), md = new Uint8Array(MW * MH * 4);
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const x = x0 + i * ms, z = z0 + j * ms, h = terrain.heightAt(x, z);
    const sl = terrain.slopeAt(x, z); const town = flatDist(x, z) < 3 && lagoonDist(x, z) > 4;   // thị trấn phẳng (cao 1,05–1,2 m) là bãi cỏ, không phải cát
    soft[j * MW + i] = (town ? 1 : smooth(W0 + 1.3, W0 + 1.9, h)) * (1 - smooth(0.8, 1.05, sl));
    if (LAND.some(q => rectDist(q, x, z) < 2) || roadDist(x, z) < ROAD_W / 2 + 0.6 || houseAt(x, z, 0.6) || shops5At(x, z, 0.6) || lagoonDist(x, z) < 1) continue;
    if (Math.hypot(x - TEMPLE_C[0], z - TEMPLE_C[1]) < 9 || Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.R + 0.8 || nearFore(x, z, 0.8)) continue;
    ok[j * MW + i] = 255;
  }
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    let m = 255;   // co mặt nạ 1 điểm (2 m): lọc tuyến tính không cho cỏ lấn ra đường / nền nhà
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; m = Math.min(m, a < 0 || b < 0 || a >= MW || b >= MH ? 0 : ok[b * MW + a]); }
    const x = x0 + i * ms, z = z0 + j * ms, k = (j * MW + i) * 4;
    md[k] = Math.round(m * soft[j * MW + i]);
    md[k + 1] = Math.round(255 * Math.max(0.05, smooth(0.5, 0.74, fbm(x * 0.034 + 7.1, z * 0.034 - 3.3))));   // mảng hoa
    md[k + 2] = Math.round(255 * fbm(x * 0.013 - 21, z * 0.013 + 5));                                           // loài hoa theo vùng
    md[k + 3] = Math.round(255 * fbm(x * 0.07 + 13, z * 0.07 + 29));                                            // độ tốt tươi
  }
  const mTex = new THREE.DataTexture(md, MW, MH, THREE.RGBAFormat); mTex.minFilter = mTex.magFilter = THREE.LinearFilter; mTex.needsUpdate = true;
  // KIỂU NỀN THEO VÙNG (nâng cấp 3h the-gioi), cùng lưới 2 m: R = cỏ khô vàng (Safari, ven Resort Biển) · G = rêu mát (Rừng Đền, Đồi thông Đà Lạt)
  // · B = dải sỏi mép đường / mép sân khu rộng 1,6 m · A = cát ven bờ có cỏ lau thưa. Mép vùng gợn theo fbm biên độ ~8 m (world-standard §3: không cắt thẳng).
  const ZK = [[4, 1, 0], [6, 0.62, 0], [7, 0, 1], [0, 0, 0.62]].map(([k, dry, moss]) => ({ c: [RING * Math.cos(zoneAngle(k)), RING * Math.sin(zoneAngle(k))], dry, moss }));
  const zd = new Uint8Array(MW * MH * 4), RW = ROAD_W / 2;
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const x = x0 + i * ms, z = z0 + j * ms, k = (j * MW + i) * 4, wob = (fbm(x * 0.021 + 3.3, z * 0.021 - 8.9) - 0.5) * 16;
    let dry = 0, moss = 0;
    for (const q of ZK) { const t = 1 - smooth(55, 110, Math.hypot(x - q.c[0], z - q.c[1]) + wob); dry = Math.max(dry, t * q.dry); moss = Math.max(moss, t * q.moss); }
    const rd = roadDist(x, z); let ld = 1e9; for (const q of LAND) ld = Math.min(ld, rectDist(q, x, z));
    const grav = Math.max(rd > RW - 0.2 ? 1 - smooth(RW + 0.4, RW + 2, rd) : 0, ld > 0 ? 1 - smooth(0.6, 2.2, ld) : 0);
    const h = terrain.heightAt(x, z), beach = flatDist(x, z) < 3 ? 0 : smooth(W0 + 0.7, W0 + 1.3, h) * (1 - smooth(W0 + 1.6, W0 + 2.6, h));
    zd[k] = Math.round(255 * dry); zd[k + 1] = Math.round(255 * moss); zd[k + 2] = Math.round(255 * grav); zd[k + 3] = Math.round(255 * beach);
  }
  const zTex = new THREE.DataTexture(zd, MW, MH, THREE.RGBAFormat); zTex.minFilter = zTex.magFilter = THREE.LinearFilter; zTex.needsUpdate = true; zTex.userData.shared = true;
  return { hTex, mTex, zTex, uH: new THREE.Vector4(x0, z0, 1 / (hs * HW), 1 / (hs * HH)), uM: new THREE.Vector4(x0, z0, 1 / (ms * MW), 1 / (ms * MH)), hHalf: new THREE.Vector2(0.5 / HW, 0.5 / HH), mHalf: new THREE.Vector2(0.5 / MW, 0.5 / MH) };
}

// ---------- Vân đất chi tiết (CC0 Poly Haven) ghép vào vật liệu mặt đất ----------
function paintGround(terrain, renderer, maps) {
  const mesh = terrain.ground.children.find(o => o.isMesh); if (!mesh) return;
  const mat = mesh.material, prev = mat.onBeforeCompile;
  const grey = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255]), 1, 1); grey.needsUpdate = true;
  const uDetail = { value: grey }, uZone = { value: maps.zTex }, uZW = { value: maps.uM }, uZH = { value: maps.mHalf };
  new THREE.TextureLoader().load('assets/tex/ground-detail.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(CFG.quality.anisotropy, renderer.capabilities.getMaxAnisotropy()); t.userData.shared = true; uDetail.value = t; }, undefined, () => {});
  mat.onBeforeCompile = (sh, rr) => {
    prev.call(mat, sh, rr); Object.assign(sh.uniforms, { uDetail, uZone, uZW, uZH });
    sh.fragmentShader = 'uniform sampler2D uDetail, uZone; uniform vec4 uZW; uniform vec2 uZH;\n' + sh.fragmentShader.replace('if (sd > 0.03) {', `if (sd < -0.05) {   // vân đất nhìn gần: 2 tỷ lệ (φ³ lần) để không thấy ô lặp, mờ dần 13 → 55 m
        float cd = distance(cameraPosition, vWp), dn = 1. - smoothstep(13., 55., cd);
        if (dn > 0.) { highp vec2 dq = vWp.xz; float dd = texture2D(uDetail, dq * 0.31).r * 0.62 + texture2D(uDetail, dq * 0.073 + 0.37).r * 0.38 - 0.47;
          diffuseColor.rgb *= 1. + dd * 0.85 * dn; }
        // kiểu nền theo vùng: cỏ khô vàng rơm (Safari) · rêu mát (rừng, đồi thông) · cát ven bờ · dải sỏi mép đường (viên sỏi chỉ vẽ < 34 m, xa hơn thành màu trung bình → không moiré)
        vec4 zk = texture2D(uZone, (vWp.xz - uZW.xy) * uZW.zw + uZH);
        float gmz = smoothstep(0.01, 0.07, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, 1.02, 0.66) + vec3(0.05, 0.03, 0.), zk.r * gmz * 0.72);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 1.04, 0.72), zk.g * gmz * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(0.86, 0.79, 0.62), 0.5), zk.a * gmz * 0.5);
        if (zk.b > 0.02) {
          highp vec2 gq = vWp.xz * 4.236; highp vec2 gi = floor(gq); vec2 gf = fract(gq) - 0.5;
          highp vec2 gh = fract(gi * vec2(0.1031, 0.1030)); gh += dot(gh, gh.yx + 33.33);   // hash không dùng sin×43758 (điện thoại mediump)
          float hr = fract((gh.x + gh.y) * gh.x), hr2 = fract(hr * 61.8);
          float peb = (1. - smoothstep(0.18 + 0.12 * hr2, 0.3 + 0.12 * hr2, length(gf + (vec2(hr, hr2) - 0.5) * 0.3))) * step(0.38, hr);
          vec3 pc = mix(vec3(0.78, 0.72, 0.62), vec3(0.93, 0.88, 0.78), hr2), gbase = vec3(0.7, 0.62, 0.5);
          float near = 1. - smoothstep(21., 34., cd), edge = smoothstep(0.1, 0.75, zk.b) * (0.86 + 0.14 * hr);   // mép mềm theo mặt nạ (không bậc thang theo ô sỏi)
          vec3 gcol = mix(gbase * 1.08, mix(gbase, pc, peb), near);
          diffuseColor.rgb = mix(diffuseColor.rgb, gcol, edge * 0.82);
        }
      }
      if (sd > 0.03) {`);
  };
  mat.customProgramCacheKey = () => 'seabed-paint-detail'; mat.needsUpdate = true;
}

export function createMeadow(ctx) {
  const { scene, terrain, camera, renderer } = ctx, MOB = CFG.isMobile;
  const R = MOB ? 21 : 34, S = R * 2, N = MOB ? 10946 : 46368;   // bán kính, cạnh ô lặp, số cụm (Fibonacci)
  const maps = bakeMaps(terrain), atlas = paintAtlas();
  paintGround(terrain, renderer, maps);

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const seed = new Float32Array(N * 4); let sd = 233; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) seed.set([rnd() * S, rnd() * S, rnd(), rnd()], i * 4);
  const activeSeeds = new THREE.InstancedBufferAttribute(new Float32Array(seed.length), 4);
  activeSeeds.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aSeed', activeSeeds);
  geo.instanceCount = N;

  const U = { uMeadow: { value: new THREE.Vector4(0, 0, S, R) }, uHeightTex: { value: maps.hTex }, uMaskTex: { value: maps.mTex }, uZoneTex: { value: maps.zTex }, uWorldH: { value: maps.uH }, uWorldM: { value: maps.uM },
    uHalfH: { value: maps.hHalf }, uHalfM: { value: maps.mHalf } };
  const mat = new THREE.MeshToonMaterial({ map: atlas, gradientMap, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uTime: WIND.uTime, uWind: WIND.uWind, uGust: WIND.uGust, uMov: WIND.uMov, uSeason: WIND.uSeason });
    sh.vertexShader = `attribute vec4 aSeed;
      uniform vec4 uMeadow, uWorldH, uWorldM, uGust; uniform vec2 uHalfH, uHalfM; uniform sampler2D uHeightTex, uMaskTex, uZoneTex;
      uniform float uTime, uWind; uniform vec4 uMov[6]; uniform vec3 uSeason;
      vec3 mdPos, mdCol; vec2 mdUv;
      void meadow() {
        float S = uMeadow.z, R = uMeadow.w; vec2 c = uMeadow.xy;
        highp vec2 w = c + mod(aSeed.xy - c + S * 0.5, S) - S * 0.5;             // cuộn quanh tâm: vị trí thế giới cố định
        float h = texture2D(uHeightTex, (w - uWorldH.xy) * uWorldH.zw + uHalfH).r;
        vec4 mk = texture2D(uMaskTex, (w - uWorldM.xy) * uWorldM.zw + uHalfM);
        vec4 zk = texture2D(uZoneTex, (w - uWorldM.xy) * uWorldM.zw + uHalfM);   // kiểu nền: r khô · g rêu · b sỏi mép đường · a cát ven bờ
        float r1 = aSeed.z, r2 = aSeed.w, r3 = fract(r1 * 61.8 + r2 * 16.18);
        float flower = step(r1, mk.g * 0.42 * (1. - 0.618 * zk.r) * (1. - zk.a)) * (1. - uSeason.y);   // mảng hoa dày tới 42 %; vùng khô/cát ít hoa; mùa đông không có hoa
        float kind = flower > 0.5 ? 4. + floor(fract(mk.b * 3. + r3 * 0.38) * 4.) : (r2 < 0.42 ? 0. : r2 < 0.72 ? 1. : r2 < 0.82 ? 2. : 3.);   // 42 % cỏ mảnh · 30 % lá bản · 10 % cỏ bông · 18 % cỏ ba lá
        float d = distance(w, c), fade = 1. - smoothstep(R * 0.618, R, d);
        float k = smoothstep(0.3, 0.7, mk.r) * fade * step(r3 * 0.7, fade + 0.3);  // xa dần: thưa bớt rồi nhỏ lại
        k *= step(r2, 1. - 0.786 * zk.b) * step(r3, 1. - 0.618 * zk.a);            // dải sỏi mép đường & cát ven bờ: cỏ thưa
        float ht = (flower > 0.5 ? mix(0.5, 0.8, r2) : mix(0.36, 0.72, r3) * (kind > 2.5 ? 0.6 : 1.)) * mix(0.72, 1.24, mk.a) * k;
        ht *= mix(1., 0.5, (1. - smoothstep(1.22, 1.6, h)) * (1. - flower * 0.4));   // nền thị trấn (cao ≈ 1,2 m): bãi cỏ cắt ngắn
        ht *= (1. + 0.382 * zk.r * (1. - flower)) * (1. - 0.382 * zk.g) * (1. - 0.382 * zk.b);   // savan cỏ cao · rêu sát đất · ven sỏi thấp
        float wd = ht * (flower > 0.5 ? 1. : 1.45);
        vec3 base = vec3(w.x, h - 0.035, w.y);
        vec2 tc = cameraPosition.xz - w; tc /= max(length(tc), 1e-3);
        float ja = (r2 - 0.5) * 1.1, cs = cos(ja), sn = sin(ja); vec2 rt = vec2(tc.y * cs + tc.x * sn, -tc.x * cs + tc.y * sn);
        float y = position.y, y2 = y * y;
        vec2 dir = uGust.xy;
        float fl = sin(uTime * 1.7 + w.x * 0.35 + w.y * 0.27) * 0.7 + sin(uTime * 3.3 + w.x) * 0.3;
        float gust = uGust.z * smoothstep(0.1, 1., sin(dot(w, dir) * 0.1 - uTime * 1.618 - uGust.w));
        vec2 off = dir * (fl * (0.1 + uWind * 0.16) + uWind * 0.14 + gust * 0.3) + vec2(dir.y, -dir.x) * fl * 0.04;
        vec3 push = vec3(0.);
        for (int i = 0; i < 6; i++) { vec4 m = uMov[i]; vec2 dd = w - m.xz; float L = length(dd);
          float pk = (1. - smoothstep(0.15 * m.w, m.w, L)) * step(abs(base.y - m.y), 1.5) * step(0.01, m.w); push.xz += dd / (L + 1e-3) * pk; push.y = max(push.y, pk); }
        mdPos = base + vec3(rt.x, 0., rt.y) * (position.x * wd) + vec3(0., y * ht * (1. - push.y * 0.45), 0.);
        mdPos.xz += (off + push.xz * 0.5) * y2 * ht;
        vec2 cell = vec2(mod(kind, 4.), kind > 3.5 ? 0. : 1.);                    // hàng trên của tranh (v = 1) là cỏ
        mdUv = (cell + 0.02 + uv * 0.96) / vec2(4., 2.);
        vec3 tint = mix(vec3(0.84, 0.95, 0.84), vec3(1.08, 1.05, 0.86), mk.a) * (0.92 + 0.16 * r1);
        tint = mix(tint, vec3(1.22, 1.04, 0.58) * (0.9 + 0.2 * r3), zk.r * 0.786);   // cỏ khô vàng rơm
        tint = mix(tint, vec3(0.86, 1.06, 0.7), zk.g * 0.5);                         // rêu, cỏ bóng râm mát
        tint = mix(tint, vec3(1.1, 1.06, 0.78), zk.a * 0.5);                         // cỏ lau ven cát
        mdCol = mix(tint, vec3(1.), flower) * mix(0.8, 1.04, y);                   // gốc sẫm (bóng dưới chân cỏ)
      }
    ` + sh.vertexShader.replace('void main() {', 'void main() {\n meadow();')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = mdUv;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n vColor = mdCol;')
      .replace('#include <begin_vertex>', 'vec3 transformed = mdPos;');
    sh.fragmentShader = SEASON_GLSL + '\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb = seasonCol(diffuseColor.rgb, .382);');
  };
  mat.customProgramCacheKey = () => 'meadow-painted';
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'meadow'; mesh.frustumCulled = false; mesh.receiveShadow = !MOB; mesh.castShadow = false; mesh.raycast = () => {};
  mesh.matrixAutoUpdate = false; scene.add(mesh);

  // Ranh ô trùng với nửa chu kỳ cuộn. Trong một ô tâm, mỗi hạt chỉ có
  // một hoặc hai vị trí trên mỗi trục. Giữ hạt nếu bất kỳ vị trí nào
  // có thể mọc; lấy max bốn texel để bao cả phép lọc tuyến tính của GPU.
  const mask = maps.mTex.image;
  const texelX = maps.uM.z * mask.width, texelZ = maps.uM.w * mask.height;
  const threshold = 0.3 * 255; // cùng mép dưới smoothstep của mk.r trong shader
  function canGrow(x, z) {
    const ix = Math.floor((x - maps.uM.x) * texelX), iz = Math.floor((z - maps.uM.y) * texelZ);
    if (ix < 0 || iz < 0 || ix + 1 >= mask.width || iz + 1 >= mask.height) return true;
    const i = (iz * mask.width + ix) * 4, j = i + mask.width * 4, d = mask.data;
    return d[i] > threshold || d[i + 4] > threshold || d[j] > threshold || d[j + 4] > threshold;
  }
  let lastX, lastZ, lastQ;
  function selectSeeds(cx, cz, q) {
    const tx = Math.floor(cx / R), tz = Math.floor(cz / R);
    if (tx === lastX && tz === lastZ && q === lastQ) return;
    lastX = tx; lastZ = tz; lastQ = q;
    const left = tx * R - R, top = tz * R - R;
    const limit = Math.round(N * [1, 0.786, 0.5, 0.236][q]);
    let out = 0;
    for (let i = 0; i < limit * 4; i += 4) {
      const sx = seed[i], sz = seed[i + 1];
      const x = sx + Math.ceil((left - sx) / S) * S;
      const z = sz + Math.ceil((top - sz) / S) * S;
      const wrapX = x <= left + R, wrapZ = z <= top + R;
      if (!(canGrow(x, z) || (wrapX && canGrow(x + S, z)) ||
            (wrapZ && canGrow(x, z + S)) || (wrapX && wrapZ && canGrow(x + S, z + S)))) continue;
      activeSeeds.array[out++] = sx;
      activeSeeds.array[out++] = sz;
      activeSeeds.array[out++] = seed[i + 2];
      activeSeeds.array[out++] = seed[i + 3];
    }
    geo.instanceCount = out / 4;
    activeSeeds.clearUpdateRanges();
    if (out) activeSeeds.addUpdateRange(0, out);
    activeSeeds.needsUpdate = true;
  }
  const dir = new THREE.Vector3();
  function update() {
    const p = ctx.player && ctx.player.pos; if (!p) return;
    const high = terrain.state.high || camera.position.y - p.y > 34 || (ctx.underwater && ctx.underwater.on) || ctx.mgActive;
    if (mesh.visible === !!high) mesh.visible = !high;
    if (high) return;
    camera.getWorldDirection(dir); const L = Math.hypot(dir.x, dir.z) || 1, f = R / (PHI * PHI * PHI);   // tâm lệch về phía trước R/φ³: phủ xa hơn ở hướng nhìn
    U.uMeadow.value.x = p.x + dir.x / L * f; U.uMeadow.value.y = p.z + dir.z / L * f;
    selectSeeds(U.uMeadow.value.x, U.uMeadow.value.y, Math.min(3, ctx.qualityLevel | 0));
  }
  return { mesh, update, maps, atlas };
}
