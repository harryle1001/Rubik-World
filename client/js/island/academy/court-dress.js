// academy/court-dress.js — G7c TRANG TRÍ 3 SÂN LÂU ĐÀI HỌC VIỆN PHA LÊ (Sân Đại Sảnh · Sân Luyện Đũa · Sân Thảo Mộc).
//  · E5: lối đi đá cuội 4,2 m + 3 thảm đá phiến 21 × 34 m + bồn cỏ thấp viền đá 0,34 m (texture ld_paving* CC0, ≤ 2 draw call).
//  · E6: bỏ qua (Sân Đại Sảnh đã có đài phun nhạc nước ở wonders.js: u −13, v 0).
//  · E7: tượng & đài kỷ niệm trên bệ 1,3 × 1,3 × 1,6 dọc lối chính (tránh vườn tượng exterior.js).
//  · E8: đèn lồng cột 3,4 m dọc lối đi + đèn lồng treo dưới hành lang vòm (≤ 89 cái, 2 InstancedMesh: khung + giấy emissive).
//  · E11: 13 vòng rune Rubik 3×3 r 2,6 m trước cổng/cửa/lối qua (1 InstancedMesh, xoay shader uTime, sáng mạnh khi đứng vào).
//  · E13: cây cảnh + chậu đá quanh bồn cỏ (≤ 55 cây, instanced).
// Hiệu năng: chi tiết gần theo từng sân (bật/tắt theo vị trí camera), vật < 2 m không đổ bóng, 0 PointLight.
import * as THREE from 'three';
import { Batch } from './geo.js';
import { placeKit } from '../kit.js';
import { toon } from '../style.js';
import { CFG } from '../config.js';
import { applyBaked } from '../baked.js';
import { freeAll } from '../free.js';

const PHI = 1.618;
const TILE = 2.6;

// Bảng màu chuẩn (docs/giam-doc/lau-dai-phep-thuat.md mục 1)
const STONE_L = '#d9cfbd', STONE_M = '#cdbfa8', STONE_D = '#a3978a';
const BRASS = '#c9a24a', CRYSTAL = '#8fd3e8', LAMP = '#ffc35a';
const GRASS_A = '#5a9a48', GRASS_B = '#7fbf5e';

// Bồn cỏ thấp ở các góc sân: [u0, u1, v0, v1, court ('main'|'wand'|'herb')]
const LAWNS = [
  // Sân Đại Sảnh (tránh vườn tượng exterior.js |v| ~ 20.5..28.6 và hành lang vòm)
  [14, 22, -18, -10, 'main'],
  [14, 22, 10, 18, 'main'],
  [-84, -66, -24, -15, 'main'],
  [-84, -66, 15, 24, 'main'],
  // Sân Luyện Đũa (tránh tháp -80,-74; sân tròn -8,-74 r21; bia -50,-87; đá -50,-95; cửa nhà long/quy)
  [14, 22, -96, -82, 'wand'],
  [14, 22, -58, -46, 'wand'],
  [-90, -76, -58, -46, 'wand'],
  [-76, -64, -101, -90, 'wand'],
  // Sân Thảo Mộc (tránh Cụ Đa -47,72; thư viện -98..-85,55..89; nhà kính -21..0,68..81; 3 vòm 14,50/71/92; cửa nhà phung/lan)
  [-92, -78, 45, 53, 'herb'],
  [-92, -82, 92, 102, 'herb'],
  [-32, -16, 88, 100, 'herb'],
  [9, 23, 57, 64, 'herb'],
];

// Bệ tượng E7 (9 bệ đá 1,3 × 1,3 × 1,6 m, mỗi sân 3 tượng: tránh lối đi E5 & vườn tượng exterior.js)
const E7_PEDESTALS = [
  ['main', 'ld_statue_horse', 11.5, -5.5, Math.PI * 0.25],
  ['main', 'ld_statue_horse', 11.5, 5.5, -Math.PI * 0.25],
  ['main', 'ld_statue_horse', -37.5, -6.5, 0],
  ['wand', 'ld_obelisk', -31, -56, 0],
  ['wand', 'ld_obelisk', -67, -56, 0],
  ['wand', 'ld_statue_horse', -31, -79, -Math.PI * 0.35],
  ['herb', 'ld_statue_horse', -38.5, 45.5, Math.PI * 0.35],
  ['herb', 'ld_statue_horse', 8.5, 44.8, -Math.PI * 0.75],
  ['herb', 'ld_obelisk', -36.5, 66.5, 0],
];

// 34 cột đèn cao 3,4 m dọc lối đi E5 (14 Sân Đại Sảnh · 10 Sân Luyện Đũa · 10 Sân Thảo Mộc)
const E8_POLES = [
  // Sân Đại Sảnh (14)
  [23.0, -3.0], [10.0, -3.0], [-1.0, -3.0], [-35.0, -3.0], [-48.0, -3.0],
  [23.0, 3.0], [10.0, 3.0], [-1.0, 3.0], [-35.0, 3.0], [-48.0, 3.0],
  [-3.0, -15.0], [3.0, -15.0], [-3.0, 15.0], [3.0, 15.0],
  // Sân Luyện Đũa (10)
  [-64.0, -56.2], [-45.8, -56.2], [-34.0, -56.2],
  [-64.0, -78.8], [-52.2, -78.8], [-34.0, -78.8],
  [-3.2, -46.0], [3.2, -46.0], [-45.8, -50.0], [-52.2, -83.0],
  // Sân Thảo Mộc (10)
  [-35.0, 44.3], [-19.0, 44.3], [-5.0, 44.3],
  [-35.0, 65.8], [-19.0, 65.8], [-5.0, 65.8],
  [1.6, 52.0], [1.6, 62.5], [1.6, 84.5], [-64.0, 82.0],
];

// E11: 13 vòng rune Rubik 3×3 r 2,6 m trước cổng / cửa / lối qua giữa 3 sân
const E11_RUNES = [
  [24.5, 0], [-51.8, 0], [25.4, -14],
  [0, -36], [0, 36],
  [-55.0, -101.5], [21.0, -101.0], [-89.0, -101.0], [-66.5, -74.0],
  [-80.5, 72.0], [4.5, 74.5], [21.0, 101.0], [-70.0, 101.0],
];

// Cấu hình tỉ lệ, va chạm và đổ bóng theo quy chuẩn (< 2 m castShadow = false)
const KIT_CFG = {
  ld_statue_horse:   { scale: 0.38, shadow: false, tint: '#e8e0d0', lift: 1.6 },
  ld_obelisk:        { scale: 1.9,  shadow: false, tint: '#dfd6c7', lift: 1.6 },
  plant_hedge_large: { scale: 2.4,  shadow: false, colR: 0.85 },
  qn_bush_berry:     { scale: 1.15, shadow: false, colR: 0.55 },
  ld_urn:            { scale: 2.0,  shadow: false, colR: 0.35 },
  ld_bench:          { scale: 1.85, shadow: false, box: [0.75, 0.45, 0.9] },
  ld_fence_iron:     { scale: 1.35, shadow: false, box: [0.68, 0.14, 1.15] },
  ld_pillar:         { scale: 0.48, shadow: false, box: [0.54, 0.40, 1.9] },
  ld_lightpost:      { scale: 1.5,  shadow: false, colR: 0.30 },
  ld_lantern:        { scale: 2.2,  shadow: false, lift: 1.92 },
  ld_crystal_a:      { scale: 1.5,  shadow: false, colR: 0.42, emissive: CRYSTAL },
  ld_crystal_b:      { scale: 1.5,  shadow: false, colR: 0.42, emissive: CRYSTAL },
};

// Đồ trang trí + cây cảnh từng sân: [u, v, rotY]
const PROPS_BY_COURT = {
  main: {
    plant_hedge_large: [[14.3, -14, 0], [14.3, 14, 0], [18, -14, 0], [18, 14, 0], [-66.3, -19.5, Math.PI / 2], [-66.3, 19.5, Math.PI / 2], [-83.7, -19.5, Math.PI / 2], [-83.7, 19.5, Math.PI / 2], [-75, -19.5, Math.PI / 2], [-75, 19.5, Math.PI / 2]],
    ld_urn:            [[13.2, -9.2, 0], [22.8, -9.2, 0.8], [13.2, 9.2, 1.6], [22.8, 9.2, 2.4], [-65.2, -14.2, 0.4], [-65.2, 14.2, 1.2]],
    ld_bench:          [[-7, -11.6, Math.PI / 2], [-25, -11.6, Math.PI / 2], [-25, 11.6, -Math.PI / 2], [-7, 11.6, -Math.PI / 2]],
    ld_fence_iron:     [[13.5, -15.2, 0], [13.5, -12.8, 0], [13.5, 12.8, 0], [13.5, 15.2, 0], [-72, -14.5, Math.PI / 2], [-72, 14.5, Math.PI / 2]],
  },
  wand: {
    qn_bush_berry:     [[18, -89, 0.5], [18, -52, 1.9], [-83, -52, 0.8], [-70, -95.5, 2.2], [-87, -50, 1.3], [16, -85, 2.7]],
    plant_hedge_large: [[14.3, -89, 0], [14.3, -52, 0], [-76.3, -52, Math.PI / 2], [-64.3, -95.5, Math.PI / 2], [-89.7, -52, Math.PI / 2], [21.7, -52, 0]],
    ld_urn:            [[15.0, -81.2, 0.2], [13.2, -58.8, 1.0], [-75.2, -58.8, 1.7], [-63.2, -89.2, 2.5]],
    ld_bench:          [[-41, -55.8, -Math.PI / 2], [-41, -79.2, Math.PI / 2], [12.5, -51, 0]],
    ld_fence_iron:     [[13.5, -87, 0], [13.5, -91, 0], [13.5, -50, 0], [13.5, -54, 0]],
    ld_pillar:         [[-4.2, -44.8, Math.PI / 2], [4.2, -44.8, Math.PI / 2]],
    ld_lantern:        [[-4.2, -44.8, 0], [4.2, -44.8, 0]],
    ld_lightpost:      [[12.0, -56.0, 0], [12.0, -86.0, 0], [-69.0, -60.0, 0], [-69.0, -86.0, 0]],
    ld_crystal_a:      [[-65, -57.5, 0.2], [-33, -57.5, 1.5], [-65, -77.5, 2.4], [-33, -77.5, 0.8]],
  },
  herb: {
    qn_bush_berry:     [[-85, 49, 0.4], [-87, 97, 1.6], [-24, 94, 0.9], [-20, 94, 2.1], [16, 60.5, 1.2], [-28, 92, 2.8]],
    plant_hedge_large: [[-78.3, 49, Math.PI / 2], [-82.3, 97, Math.PI / 2], [-16.3, 94, Math.PI / 2], [-31.7, 94, Math.PI / 2], [11.5, 60.5, 0], [-91.7, 49, Math.PI / 2]],
    ld_urn:            [[-77.2, 53.8, 0.3], [-81.2, 91.2, 1.1], [-15.2, 87.2, 2.0], [-32.8, 87.2, 2.6], [8.2, 56.2, 0.7], [8.2, 64.8, 1.8]],
    ld_bench:          [[-38.2, 50.0, Math.PI / 2], [-19, 87.6, Math.PI], [-35, 66.2, Math.PI / 2]],
    ld_fence_iron:     [[-15.5, 92, 0], [-15.5, 96, 0], [-77.5, 47.5, Math.PI / 2], [-77.5, 50.5, Math.PI / 2]],
    ld_pillar:         [[-6.8, 44.8, Math.PI / 2], [7.8, 44.8, Math.PI / 2]],
    ld_lantern:        [[-6.8, 44.8, 0], [7.8, 44.8, 0]],
    ld_crystal_b:      [[-36, 44.6, 0.4], [-4, 44.6, 1.7], [-36, 64.5, 1.1], [-4, 64.5, 2.5]],
  },
};

// Nhịp vòm hành lang E2 treo đèn lồng (khớp mặt bằng castle.js: mỗi đoạn >= 3 nhịp chọn nhịp k % 3 === 1 → ~52 cái)
function cloisterLanternSpots() {
  const fu = 30, bu = -98, wv = -108.5, ev = 108.5, D = 3.4, S = 5.5, ps = 6.2;
  const faces = [
    ['u', fu, -1, -32, 32, [[-6.1, 6.1], [-16.4, -11.6]]], ['u', bu, 1, -32, 32, [[-4.6, 4.6]]],
    ['v', -32, 1, bu + D, fu - D, [[-ps, ps]]], ['v', 32, -1, bu + D, fu - D, [[-ps, ps]]],
    ['u', fu, -1, wv, -40, []], ['u', bu, 1, wv, -40, []], ['v', -40, -1, bu + D, fu - D, [[-ps, ps]]], ['v', wv, 1, bu + D, fu - D, [[-59.5, -50.5]]],
    ['u', fu, -1, 40, ev, []], ['u', bu, 1, 40, ev, [[53.4, 90.6]]], ['v', 40, 1, bu + D, fu - D, [[-ps, ps]]], ['v', ev, -1, bu + D, fu - D, []],
  ];
  const pts = [];
  for (const [axis, f, n, a0, a1, gaps] of faces) {
    const cuts = [a0, ...gaps.flat().filter(x => x > a0 && x < a1).sort((p, q) => p - q), a1];
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const s0 = cuts[i], s1 = cuts[i + 1], len = s1 - s0, n_ = Math.floor(len / S);
      if (n_ < 3) continue;
      const st = s0 + (len - n_ * S) / 2, line = f + n * D;
      for (let k = 0; k < n_; k++) {
        if (k % 3 !== 1) continue;
        const c = st + (k + 0.5) * S;
        pts.push(axis === 'u' ? [line, c] : [c, line]);
      }
    }
  }
  return pts.slice(0, 55);
}

// Đường lát lối đi 4,2 m: [u0, u1, v0, v1, kind ('path'|'carpet')]
const PAVING_RECTS = [
  // Sân Đại Sảnh: cổng trước u=30 → cửa đại sảnh u=-55 (bỏ đoạn giữa -34..0 đã có thảm lớn)
  [0, 30, -2.1, 2.1, 'path'],
  [-55, -34, -2.1, 2.1, 'path'],
  // Trục ngang qua 2 lối dãy ngăn (v = -40..40)
  [-2.1, 2.1, -43.5, -10.5, 'path'],
  [-2.1, 2.1, 10.5, 43.5, 'path'],
  // Thảm đá phiến lớn Sân Đại Sảnh (34 × 21 m)
  [-34, 0, -10.5, 10.5, 'carpet'],

  // Sân Luyện Đũa: từ lối qua dãy ngăn tây → sát vòng luyện đũa (-53) → rẽ bắc vào thảm lớn & khu thử thách
  [-2.1, 2.1, -53, -43.5, 'path'],
  [-32, 0, -52.6, -48.4, 'path'],
  [-51.1, -46.9, -91, -78, 'path'],
  [-51.1, -46.9, -57, -43.5, 'path'],
  [-68.5, -64.5, -69.6, -65.4, 'path'],
  // Thảm đá phiến lớn Sân Luyện Đũa (34 × 21 m)
  [-66, -32, -78, -57, 'carpet'],

  // Sân Thảo Mộc: từ lối qua dãy ngăn đông → thảm lớn (-37..-3, 44..65) + nhánh nam qua nhà kính + nhánh bắc tới Thư Viện
  [-2.1, 2.1, 43.5, 44, 'path'],
  [-3, 6.6, 44, 48.2, 'path'],
  [2.4, 6.6, 48.2, 96, 'path'],
  [-63, -37, 53.4, 57.6, 'path'],
  [-79, -63, 70, 74.2, 'path'],
  [-63, -58.8, 57.6, 74.2, 'path'],
  [-26.8, -22.6, 65, 83, 'path'],
  [-37, -3, 83, 87.2, 'path'],
  // Thảm đá phiến lớn Sân Thảo Mộc (34 × 21 m)
  [-37, -3, 44, 65, 'carpet'],
];

const _emMats = new Map(), _tintMats = new WeakMap();
let _paveMat = null, _runeMat = null, _paperMat = null;
export function runeMaterial() {
  if (_runeMat) return _runeMat;
  const runeUni = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uPlayer: { value: new THREE.Vector3(0, 0, 0) },
    uColBase: { value: new THREE.Color(CRYSTAL) },
    uColWarm: { value: new THREE.Color(LAMP) },
  };
  _runeMat = new THREE.ShaderMaterial({
    uniforms: runeUni,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `
        uniform vec3 uPlayer;
        varying vec2 vUv;
        varying float vNear;
        void main() {
          vUv = uv * 2.0 - 1.0;
          mat4 inst = mat4(1.0);
          #ifdef USE_INSTANCING
            inst = instanceMatrix;
          #endif
          vec4 wp = modelMatrix * inst * vec4(position, 1.0);
          vec4 center = modelMatrix * inst * vec4(0.0, 0.0, 0.0, 1.0);
          vNear = 1.0 - smoothstep(1.9, 2.75, length(uPlayer.xz - center.xz));
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
    fragmentShader: `
        uniform float uTime;
        uniform float uNight;
        uniform vec3 uColBase;
        uniform vec3 uColWarm;
        varying vec2 vUv;
        varying float vNear;
        vec2 rot2(vec2 p, float a) {
          float s = sin(a), c = cos(a);
          return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
        }
        void main() {
          float r = length(vUv);
          if (r > 0.99) discard;
          vec2 p1 = rot2(vUv, uTime * 0.25);
          float ang = atan(p1.y, p1.x);
          float outerRing = smoothstep(0.032, 0.008, abs(r - 0.90)) + smoothstep(0.024, 0.006, abs(r - 0.78));
          float ticks = smoothstep(0.65, 0.95, cos(ang * 12.0)) * smoothstep(0.06, 0.01, abs(r - 0.84));
          vec2 p2 = rot2(vUv, -uTime * 0.16);
          vec2 q = p2 / 0.56;
          float inside = step(max(abs(q.x), abs(q.y)), 1.0);
          float borderBox = smoothstep(0.055, 0.015, abs(max(abs(q.x), abs(q.y)) - 1.0)) * step(max(abs(q.x), abs(q.y)), 1.08);
          vec2 gUv = fract((q + 1.0) * 1.5);
          float gridLines = (smoothstep(0.075, 0.018, min(gUv.x, 1.0 - gUv.x)) + smoothstep(0.075, 0.018, min(gUv.y, 1.0 - gUv.y))) * inside;
          float centerDot = smoothstep(0.22, 0.14, r) * smoothstep(0.07, 0.11, r);
          float glow = clamp(outerRing + ticks * 0.85 + borderBox + gridLines * 0.9 + 0.22 * inside + centerDot, 0.0, 1.25);
          if (glow < 0.02) discard;
          float pulse = 0.88 + 0.12 * sin(uTime * 2.4);
          vec3 col = mix(uColBase, mix(uColBase, uColWarm, 0.55), vNear * smoothstep(0.65, 0.92, r));
          float boost = (0.72 + uNight * 0.65 + vNear * 1.15) * pulse;
          gl_FragColor = vec4(col * boost, clamp(glow * (0.55 + uNight * 0.25 + vNear * 0.35), 0.0, 0.95));
        }`,
  });
  return _runeMat;
}
function emissiveMat(col) {
  const k = String(col);
  if (!_emMats.has(k)) _emMats.set(k, new THREE.MeshStandardMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1 }));
  return _emMats.get(k);
}
function tintedMat(orig, tint) {
  let byTint = _tintMats.get(orig);
  if (!byTint) _tintMats.set(orig, byTint = new Map());
  const k = String(tint);
  if (!byTint.has(k)) { const m = orig.clone(); m.color.set(tint); byTint.set(k, m); }
  return byTint.get(k);
}

export function createCourtDress(ctx, magic, { Y, toWorld, toLocal }) {
  let built = null;
  const hAt = (u, v) => {
    const [x, z] = toWorld(u, v);
    return Math.max(Y, ctx.terrain.heightAt(x, z));
  };

  function buildPavingGeo() {
    const pos = [], nrm = [], uv = [], col = [], idx = [];
    const cPath = new THREE.Color(STONE_M);
    const cCarpet = new THREE.Color('#eae0cf');
    const cCarpetAlt = new THREE.Color(STONE_L);
    const stepU = 2.6, stepV = 2.6;

    const addSubQuad = (u0, u1, v0, v1, lift, isCarpet) => {
      const nu = Math.max(1, Math.round((u1 - u0) / stepU));
      const nv = Math.max(1, Math.round((v1 - v0) / stepV));
      const du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
      for (let iu = 0; iu < nu; iu++) {
        for (let iv = 0; iv < nv; iv++) {
          const ua = u0 + iu * du, ub = ua + du;
          const va = v0 + iv * dv, vb = va + dv;
          const uc = (ua + ub) * 0.5, vc = (va + vb) * 0.5;
          // Chừa lòng bồn đài phun nhạc nước wonders.js tại (-13, 0, r 3,4)
          if (Math.hypot(uc + 13, vc) < 3.1) continue;
          const base = pos.length / 3;
          const c = isCarpet ? ((iu + iv) % 2 ? cCarpet : cCarpetAlt) : cPath;
          const corners = [[ua, va], [ub, va], [ub, vb], [ua, vb]];
          for (const [u, v] of corners) {
            const [x, z] = toWorld(u, v);
            const y = hAt(u, v) + lift;
            pos.push(x, y, z);
            nrm.push(0, 1, 0);
            uv.push(v / TILE, u / TILE);
            col.push(c.r, c.g, c.b);
          }
          idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        }
      }
    };

    for (const [u0, u1, v0, v1, kind] of PAVING_RECTS) {
      addSubQuad(u0, u1, v0, v1, kind === 'carpet' ? 0.06 : 0.045, kind === 'carpet');
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  function buildTrimAndLawns(boxes, cols, cloisterSpots) {
    const b = new Batch();
    const curb = (u0, u1, v0, v1, w, hTop, col) => {
      const y0 = Math.min(hAt(u0, v0), hAt(u1, v1)) - 0.15;
      const y1 = Math.max(hAt(u0, v0), hAt(u1, v1), hAt((u0 + u1) * 0.5, (v0 + v1) * 0.5)) + hTop;
      const addStrip = (ua, ub, va, vb) => {
        const [xa, za] = toWorld(ua, va), [xb, zb] = toWorld(ub, vb);
        b.box(Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), col);
      };
      addStrip(u0 - w, u0, v0 - w, v1 + w);
      addStrip(u1, u1 + w, v0 - w, v1 + w);
      addStrip(u0, u1, v0 - w, v0);
      addStrip(u0, u1, v1, v1 + w);
      return y1;
    };

    // Viền đá 0,34 m quanh 3 thảm đá phiến lớn 21 × 34 m
    for (const [u0, u1, v0, v1, kind] of PAVING_RECTS) {
      if (kind !== 'carpet') continue;
      curb(u0, u1, v0, v1, 0.34, 0.11, STONE_M);
    }

    // Bồn cỏ thấp viền đá 0,34 m
    for (const [u0, u1, v0, v1] of LAWNS) {
      const yTop = curb(u0, u1, v0, v1, 0.34, 0.28, STONE_M);
      const nu = Math.max(1, Math.round((u1 - u0) / 4));
      const nv = Math.max(1, Math.round((v1 - v0) / 4));
      const du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
      for (let iu = 0; iu < nu; iu++) {
        for (let iv = 0; iv < nv; iv++) {
          const ua = u0 + iu * du, ub = ua + du;
          const va = v0 + iv * dv, vb = va + dv;
          const yh = hAt((ua + ub) * 0.5, (va + vb) * 0.5) + 0.18;
          const [xa, za] = toWorld(ua, va), [xb, zb] = toWorld(ub, vb);
          b.box(Math.min(xa, xb), Math.max(xa, xb), yh - 0.3, yh, Math.min(za, zb), Math.max(za, zb), (iu + iv) % 2 ? GRASS_A : GRASS_B);
        }
      }
      const [xa, za] = toWorld(u0 - 0.34, v0 - 0.34), [xb, zb] = toWorld(u1 + 0.34, v1 + 0.34);
      boxes.push({ x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb), z1: Math.max(za, zb), top: yTop });
    }

    // E7: 9 bệ đá 1,3 × 1,3 × 1,6 m + viền đồng (giữ đỉnh phẳng tại y0 + 1,6)
    for (const [, , u, v] of E7_PEDESTALS) {
      const [x, z] = toWorld(u, v), y0 = hAt(u, v), yTop = y0 + 1.6;
      b.box(x - 0.78, x + 0.78, y0 - 0.15, y0 + 0.26, z - 0.78, z + 0.78, STONE_D);
      b.box(x - 0.58, x + 0.58, y0 + 0.26, yTop - 0.22, z - 0.58, z + 0.58, STONE_M);
      b.box(x - 0.66, x + 0.66, yTop - 0.22, yTop - 0.14, z - 0.66, z + 0.66, BRASS);
      b.box(x - 0.65, x + 0.65, yTop - 0.14, yTop, z - 0.65, z + 0.65, STONE_L);
      boxes.push({ x0: x - 0.68, x1: x + 0.68, z0: z - 0.68, z1: z + 0.68, top: yTop });
    }

    // E8: thân 34 cột đèn cao 3,4 m + ty treo đèn vòm hành lang E2 (gộp vào trimMesh để tiết kiệm draw call)
    for (const [u, v] of E8_POLES) {
      const [x, z] = toWorld(u, v), y0 = hAt(u, v);
      b.box(x - 0.22, x + 0.22, y0 - 0.12, y0 + 0.36, z - 0.22, z + 0.22, STONE_D);
      b.cyl(x, y0 + 0.36, z, 0.07, 2.75, '#3b3d44', 6, 0.055);
      b.cyl(x, y0 + 3.05, z, 0.14, 0.08, BRASS, 6, 0.14);
      cols.push({ x, z, r: 0.35 });
    }
    for (const [u, v] of cloisterSpots) {
      const [x, z] = toWorld(u, v);
      b.cyl(x, Y + 4.44, z, 0.02, 0.58, '#2d3036', 4, 0.02);
    }

    return b.build();
  }

  function buildE8Lanterns(gShared, cloisterSpots) {
    const spots = [];
    for (const [u, v] of E8_POLES) {
      const [x, z] = toWorld(u, v);
      spots.push([x, hAt(u, v) + 3.22, z]);
    }
    for (const [u, v] of cloisterSpots) {
      const [x, z] = toWorld(u, v);
      spots.push([x, Y + 4.25, z]);
    }

    // Khung lồng đèn bát giác + chóp (1 InstancedMesh)
    const kb = new Batch();
    kb.cyl(0, -0.25, 0, 0.06, 0.07, BRASS, 6, 0.14);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      kb.cyl(Math.cos(a) * 0.14, -0.18, Math.sin(a) * 0.14, 0.018, 0.36, '#2d3036', 4, 0.018);
    }
    kb.cone(0, 0.17, 0, 0.24, 0.15, '#2d3036', 6);
    kb.cyl(0, 0.30, 0, 0.04, 0.06, BRASS, 6, 0.02);

    const frameIm = new THREE.InstancedMesh(kb.build(), toon('#ffffff', { vertexColors: true }), spots.length);
    const paperGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.32, 6);
    const paperMat = _paperMat || (_paperMat = new THREE.MeshStandardMaterial({
      color: LAMP, emissive: new THREE.Color(LAMP), emissiveIntensity: 0.45, roughness: 0.45, metalness: 0,
    }));
    const paperIm = new THREE.InstancedMesh(paperGeo, paperMat, spots.length);
    const dummy = new THREE.Object3D();
    spots.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      frameIm.setMatrixAt(i, dummy.matrix);
      paperIm.setMatrixAt(i, dummy.matrix);
    });
    for (const [im, name] of [[frameIm, 'court-e8-khung'], [paperIm, 'court-e8-giay']]) {
      im.name = name;
      im.castShadow = im.receiveShadow = false;
      im.userData.noCollide = true;
      im.matrixAutoUpdate = false;
      im.computeBoundingSphere();
      gShared.add(im);
    }
    return paperMat;
  }

  function scatterCourtProps(courtGroups, boxes, cols, rootGroup) {
    const byCourt = { main: new Map(), wand: new Map(), herb: new Map() };
    const pushItem = (court, kit, u, v, ry) => {
      let arr = byCourt[court].get(kit);
      if (!arr) byCourt[court].set(kit, arr = []);
      arr.push([u, v, ry]);
    };
    for (const [court, kit, u, v, ry] of E7_PEDESTALS) pushItem(court, kit, u, v, ry);
    for (const [court, map] of Object.entries(PROPS_BY_COURT)) {
      for (const [kit, list] of Object.entries(map)) {
        for (const [u, v, ry] of list) pushItem(court, kit, u, v, ry);
      }
    }

    for (const [court, kitMap] of Object.entries(byCourt)) {
      const target = courtGroups[court];
      for (const [kit, list] of kitMap.entries()) {
        const cfg = KIT_CFG[kit];
        const transforms = [];
        for (const [u, v, ry] of list) {
          const [x, z] = toWorld(u, v);
          const y = hAt(u, v) + (cfg.lift || 0);
          transforms.push([x, y, z, cfg.scale, ry]);
          if (cfg.colR) cols.push({ x, z, r: cfg.colR });
          else if (cfg.box) {
            const [bx, bz, bh] = cfg.box;
            const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
            const hx = bx * c + bz * s, hz = bx * s + bz * c;
            boxes.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, top: y + bh });
          }
        }
        placeKit(target, kit, transforms, { shadow: !!cfg.shadow }).then(ims => {
          if (!built || built.g !== rootGroup) {
            for (const im of ims) im.dispose();
            return;
          }
          for (const im of ims) {
            im.matrixAutoUpdate = false;
            if (cfg.colR || cfg.box) im.userData.noCollide = true;   // đã có vòng/hộp va chạm riêng → collide.js không quét thêm (2 lớp đẩy ngược làm kẹt người; xem nhánh gộp 2846adf)
            im.castShadow = !!cfg.shadow;
            if (cfg.emissive && im.material) {
              im.material = emissiveMat(cfg.emissive);
            } else if (cfg.tint && im.material && im.material.color) {
              im.material = tintedMat(im.material, cfg.tint);
            }
            if (ctx.prewarm && im.material && ctx.renderer && !ctx.renderer.properties.get(im.material).currentProgram) {
              im.visible = false;
              ctx.prewarm(im).then(() => { if (built && built.g === rootGroup) im.visible = true; });
            }
          }
        });
      }
    }
  }

  function* buildSteps() {
    if (built) return;
    const g = new THREE.Group();
    g.name = 'academy-court-dress';
    ctx.scene.add(g);

    const gShared = new THREE.Group(); gShared.name = 'court-shared';
    const gMain = new THREE.Group(); gMain.name = 'court-main';
    const gWand = new THREE.Group(); gWand.name = 'court-wand';
    const gHerb = new THREE.Group(); gHerb.name = 'court-herb';
    g.add(gShared, gMain, gWand, gHerb);

    const boxes = [], cols = [], cloisterSpots = cloisterLanternSpots();
    yield;

    // E5: lưới đá lát + texture ambientCG PavingStones150 (cache vật liệu/texture để tái dùng không biên dịch lại)
    if (!_paveMat) {
      const loader = new THREE.TextureLoader();
      const upTex = t => { if (ctx.upload) ctx.upload(t); };
      const tex = loader.load(`/assets/tex/${CFG.isMobile ? 'ld_paving.jpg' : 'ld_paving_1k.jpg'}`, upTex);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = CFG.isMobile ? 2 : 4;
      tex.userData.shared = true;
      const nTex = loader.load('/assets/tex/ld_paving_n.jpg', upTex);
      nTex.wrapS = nTex.wrapT = THREE.RepeatWrapping;
      nTex.colorSpace = THREE.NoColorSpace;
      nTex.userData.shared = true;
      _paveMat = toon('#ffffff', {
        vertexColors: true,
        map: tex,
        normalMap: nTex,
        normalScale: new THREE.Vector2(0.65, 0.65),
        unique: true,
      });
    }
    const paveMat = _paveMat;
    const paveMesh = new THREE.Mesh(buildPavingGeo(), paveMat);
    paveMesh.name = 'court-ground-paving';
    paveMesh.userData.noCollide = true;
    paveMesh.receiveShadow = true;
    paveMesh.castShadow = false;
    paveMesh.matrixAutoUpdate = false;
    gShared.add(paveMesh);
    yield;

    // E5 viền đá + bồn cỏ + E7 bệ tượng + E8 cột đèn & ty treo (1 draw call gShared)
    const trimMesh = new THREE.Mesh(buildTrimAndLawns(boxes, cols, cloisterSpots), toon('#ffffff', { vertexColors: true }));
    trimMesh.name = 'court-ground-trim';
    trimMesh.userData.noCollide = true;
    trimMesh.receiveShadow = true;
    trimMesh.castShadow = false;
    trimMesh.matrixAutoUpdate = false;
    gShared.add(trimMesh);
    yield;

    // E8 đèn lồng (2 InstancedMesh: khung + giấy #ffc35a)
    const paperMat = buildE8Lanterns(gShared, cloisterSpots);

    // E11: 13 vòng rune Rubik 3×3 r 2,6 m (1 InstancedMesh, xoay shader uTime)
    const runeGeo = new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2);
    const runeMat = runeMaterial();
    const runeUni = runeMat.uniforms;
    runeUni.uPlayer.value.set(0, Y, 0);
    const runeIm = new THREE.InstancedMesh(runeGeo, runeMat, E11_RUNES.length);
    runeIm.name = 'court-e11-runes';
    runeIm.castShadow = runeIm.receiveShadow = false;
    runeIm.userData.noCollide = true;
    runeIm.matrixAutoUpdate = false;
    const runeObj = new THREE.Object3D();
    E11_RUNES.forEach(([u, v], i) => {
      const [x, z] = toWorld(u, v);
      runeObj.position.set(x, hAt(u, v) + 0.085, z);
      runeObj.updateMatrix();
      runeIm.setMatrixAt(i, runeObj.matrix);
    });
    runeIm.computeBoundingSphere();
    gShared.add(runeIm);

    built = { g, gShared, gMain, gWand, gHerb, boxes, cols, paperMat, runeUni };
    yield;
    scatterCourtProps({ main: gMain, wand: gWand, herb: gHerb }, boxes, cols, g);

    if (boxes.length) (ctx.boxes = ctx.boxes || []).push(...boxes);
    if (cols.length) (ctx.colliders = ctx.colliders || []).push(...cols);

    applyBaked('academy-court-dress', g);
  }
  function build() { for (const _ of buildSteps()); }

  function unbuild() {
    if (!built) return;
    ctx.scene.remove(built.g);
    built.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    freeAll(built.g);
    for (const [dst, src] of [[ctx.boxes, built.boxes], [ctx.colliders, built.cols]]) {
      if (!dst || !src) continue;
      for (const item of src) {
        const i = dst.indexOf(item);
        if (i >= 0) dst.splice(i, 1);
      }
    }
    built = null;
  }

  function update(dt, t) {
    if (!built) return;
    const cam = ctx.camera.position;
    const [cu, cv] = toLocal(cam.x, cam.z);
    const du = Math.max(-106 - cu, 0, cu - 38), dv = Math.max(0, Math.abs(cv) - 116.5);
    const near = Math.hypot(du, dv) <= 89 && cam.y < 240;
    built.g.visible = near;
    if (!near) return;

    const night = ctx.sky && ctx.sky.state ? ctx.sky.state.night || 0 : 0;
    const nt = Math.min(1, Math.max(0, (night - 0.1) / 0.5));
    if (built.paperMat) built.paperMat.emissiveIntensity = 0.45 + nt * 1.9;
    if (built.runeUni) {
      built.runeUni.uTime.value = t || 0;
      built.runeUni.uNight.value = nt;
      if (ctx.player && ctx.player.pos) built.runeUni.uPlayer.value.copy(ctx.player.pos);
    }

    if (cam.y > Y + 21) {
      built.gMain.visible = built.gWand.visible = built.gHerb.visible = true;
    } else {
      built.gMain.visible = Math.abs(cv) <= 36;
      built.gWand.visible = cv < -36;
      built.gHerb.visible = cv > 36;
    }
    void dt; void t;
  }

  return { build, buildSteps, unbuild, update };
}
