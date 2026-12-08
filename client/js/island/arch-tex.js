// arch-tex.js — VÂN VẬT LIỆU NHÌN GẦN cho kiến trúc (phiên nâng cấp 3h "kien-truc", docs/nang-cap-3h-kien-truc.md).
// Một vật liệu toon tô màu đỉnh (như matV) + lớp vân tự vẽ (không tải ảnh): vữa trát · đá khối có mạch · ngói từng hàng · ván gỗ.
// Chọn vân theo MÀU ĐỈNH của bảng chuẩn (sample/palette.js): ngói đỏ đất → ngói, gỗ → ván, đá kem sáng → vữa, đá xám ấm → đá khối;
// màu khác (cửa chớp, kính, hoa, đồng…) giữ phẳng. Chỉ gắn cho lưới KIẾN TRÚC (không vá toàn cục shader toon → không dính nhân vật/cây).
// Chống "rằn rằn": vân chiếu 3 mặt theo toạ độ thế giới, 2 tỷ lệ cách nhau φ³ (không thấy ô lặp), mipmap + anisotropy,
// mờ hẳn trước 34 m (xa chỉ còn màu phẳng toon → không moiré ngói/sọc). Thêm "dấu thời gian": rêu/ố chân tường, vệt mưa dọc tường.
// Không thêm draw call: thay vật liệu của Batch có sẵn.  Dùng: import { archMat } from './arch-tex.js'; batch.mesh(archMat(), true)
import * as THREE from 'three';
import { gradientMap } from './style.js';
import { PHI } from './layout.js';
import { ORIGIN_U } from './floating-origin.js';

const N = 256;   // 256² × 4 kênh (R vữa · G đá khối · B ngói · A gỗ), 1 ô vân = TILE m
const TILE = 2.0;
let tex = null;
/** độ tối trời 0…1 (town-buildings.js chép từ ctx.sky.state.night mỗi khung) → kính cửa sổ sáng vàng ấm khi đêm */
export const archNight = { value: 0 };
/** ĐÈN HẮT MẶT TIỀN (đêm): tối đa 36 nguồn, tính ngay trong shader của vật liệu `archMat({ wash: true })` → 0 draw call, 0 PointLight.
 *  w = 0: đèn hắt chân tường (nón sáng hắt lên mặt đứng, cao ~5 m) · w = 1: đèn treo / quầng sáng (cầu bán kính 2,4 m). */
const WASH_MAX = 36;
export const archWash = { lights: { value: Array.from({ length: WASH_MAX }, () => new THREE.Vector4(0, -999, 0, 0)) }, n: { value: 0 } };
export function addWashLight(x, y, z, type = 0) { const i = archWash.n.value; if (i >= WASH_MAX) return false; archWash.lights.value[i].set(x, y, z, type); archWash.n.value = i + 1; return true; }

// nhiễu giá trị tuần hoàn (lặp khít mép ô) — chỉ dùng lúc dựng texture
function hashI(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const m = k => ((k % per) + per) % per, a = hashI(m(xi), m(yi), s), b = hashI(m(xi + 1), m(yi), s), c = hashI(m(xi), m(yi + 1), s), d = hashI(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, per, s, oct = 4) { let t = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { t += a * vnoise(x * f, y * f, per * f, s + o); a *= 0.5; f *= 2; } return t / (1 - 0.5 ** oct); }
const sat = v => Math.max(0, Math.min(1, v));

function buildTex() {
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    // R — VỮA TRÁT: mảng loang + hạt cát + vài vết nứt chân chim
    let pl = 0.5 + 0.32 * (fbm(u * 8, v * 8, 8, 1) - 0.5) + 0.12 * (hashI(x, y, 9) - 0.5);
    const cr = Math.abs(fbm(u * 4, v * 4, 4, 5, 3) - 0.5); if (cr < 0.012) pl -= 0.22 * (1 - cr / 0.012);
    // G — ĐÁ KHỐI: 4 hàng/ô (0,5 m), viên dài lệch hàng, mạch vữa sẫm, mặt viên sáng tối từng viên + rỗ
    const row = Math.floor(v * 4), rv = v * 4 - row, nb = 2 + (row % 2), off = (row % 2) * 0.5 / nb, bu = (u + off) * nb, bi = Math.floor(bu), bf = bu - bi;
    const mort = Math.min(rv, 1 - rv) * 64 < 1.6 || Math.min(bf, 1 - bf) * (N / nb) < 1.6;
    let st = mort ? 0.12 : 0.5 + 0.18 * (hashI(bi % nb, row, 3) - 0.5) + 0.22 * (fbm(u * 16, v * 16, 16, 7, 3) - 0.5);
    if (!mort && Math.min(rv, 1 - rv) * 64 < 3.5) st -= 0.08;   // vát cạnh viên
    // B — NGÓI: 8 hàng/ô (0,25 m), mép dưới mỗi viên cong (vảy), hàng lẻ lệch nửa viên; bóng dưới mép, sáng ở lưng viên
    const tr = Math.floor(v * 8), tv = v * 8 - tr, tn = 8, tu = (u + (tr % 2) * 0.5 / tn) * tn, ti = Math.floor(tu), tf = tu - ti;
    const edge = 0.82 + 0.16 * Math.sqrt(Math.max(0, 1 - (2 * tf - 1) ** 2));
    let tl = tv > edge ? 0.14 : 0.42 + 0.28 * tv + 0.1 * (hashI(ti % tn, tr, 4) - 0.5);
    if (Math.min(tf, 1 - tf) < 0.035) tl -= 0.16;                                     // khe giữa 2 viên
    tl += 0.08 * (fbm(u * 16, v * 16, 16, 11, 2) - 0.5);
    // A — VÁN GỖ: 5 ván/ô, khe tối, thớ gỗ kéo dài theo chiều ngang
    const pr = Math.floor(v * 5), pv = v * 5 - pr;
    const wd = Math.min(pv, 1 - pv) * (N / 5) < 1.4 ? 0.15 : 0.5 + 0.25 * (fbm(u * 2, v * 40, 2, 13 + pr, 3) - 0.5) + 0.06 * (hashI(pr, 0, 6) - 0.5);
    d[i] = sat(pl) * 255; d[i + 1] = sat(st) * 255; d[i + 2] = sat(tl) * 255; d[i + 3] = sat(wd) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.userData.shared = true; t.needsUpdate = true;
  return t;
}

const cache = new Map();
/** Vật liệu kiến trúc: toon + vertexColors + vân nhìn gần. o.ground = cao độ nền (rêu chân tường), o.k = độ đậm vân (1),
*  o.stone = false: bỏ vân đá khối (khu lẫn đá tự nhiên: vùng mới, làng chài) · o.transparent/side/unique như toon(). Cache theo tham số (1 vật liệu / kiểu). */
export function archMat(o = {}) {
  const ground = o.ground ?? 1.2, k = o.k ?? 1, stone = o.stone === false ? 0 : 1, wash = !!o.wash, key = [ground, k, stone, !!o.transparent, o.side || 0, wash].join();
  if (!o.unique && cache.has(key)) return cache.get(key);
  if (!tex) tex = buildTex();
  const m = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap, transparent: !!o.transparent, side: o.side ?? THREE.FrontSide });
  m.userData.arch = true; if (!o.unique) { m.userData.shared = true; cache.set(key, m); }
  if (wash) m.defines = { ARCH_WASH: '' };
  m.customProgramCacheKey = () => 'arch-tex' + (wash ? '-wash' : '');
  m.onBeforeCompile = sh => {
    sh.uniforms.uArchTex = { value: tex }; sh.uniforms.uArchGround = { value: ground }; sh.uniforms.uArchK = { value: k }; sh.uniforms.uArchNight = archNight; sh.uniforms.uArchStone = { value: stone }; sh.uniforms.uOrigin = ORIGIN_U.uOrigin;
    if (wash) { sh.uniforms.uWashL = archWash.lights; sh.uniforms.uWashN = archWash.n; }
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vArchN;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  vArchN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vArchN; uniform sampler2D uArchTex; uniform float uArchGround, uArchK, uArchNight, uArchStone; uniform highp vec3 uOrigin; float archGlass;
#ifdef ARCH_WASH
uniform vec4 uWashL[${WASH_MAX}]; uniform int uWashN;
#endif
vec4 archTri(vec3 p, vec3 w, float s) {   // chiếu 3 mặt; mặt đứng: u theo phương ngang, v theo độ cao (hàng ngói/đá nằm ngang)
  return texture2D(uArchTex, p.zy * s) * w.x + texture2D(uArchTex, p.xy * s) * w.z + texture2D(uArchTex, p.xz * s) * w.y; }
void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  archGlass = 0.0;
  { float dist = length(vPaintW - cameraPosition), fade = 1.0 - smoothstep(13.0, 34.0, dist);
    vec3 c = diffuseColor.rgb, n = normalize(vArchN), w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4);
    float lum = dot(c, vec3(0.299, 0.587, 0.114)), rg = c.r / (c.g + 0.002), br = c.b / (c.r + 0.002);
    float isRoof = step(2.6, rg) * step(0.04, c.r);
    float isWood = (1.0 - isRoof) * step(1.65, rg) * step(br, 0.42) * step(0.035, c.r);
    float isPale = (1.0 - isRoof) * (1.0 - isWood) * step(rg, 1.32) * step(0.5, br);
    float isPlaster = isPale * step(0.5, lum), isStone = isPale * (1.0 - step(0.5, lum)) * step(0.12, lum) * uArchStone;
    float gb = c.b / (c.r + 0.002); archGlass = step(1.6, gb) * step(gb, 3.6) * step(c.g, c.b) * step(0.6, c.g / (c.b + 0.002)) * step(c.r, 0.45);
    highp vec3 wp = vPaintW + uOrigin;
    if (fade > 0.0 && isRoof + isWood + isPlaster + isStone > 0.0) {
      vec4 a = archTri(wp, w, ${(1 / TILE).toFixed(4)}), b = archTri(wp + 17.0, w, ${(1 / (TILE * PHI ** 3)).toFixed(4)});
      float det = isPlaster * (a.r * 0.6 + b.r * 0.4) + isStone * a.g + isRoof * a.b + isWood * a.a;
      float amp = (isPlaster * 0.55 + isStone * 0.62 + isRoof * 0.78 + isWood * 0.55) * uArchK;
      diffuseColor.rgb *= 1.0 + (det - 0.5) * amp * fade;
      // dấu thời gian trên mặt đứng tường/đá: rêu + ố chân tường (≤ 0,7 m trên nền), vệt mưa dọc mờ
      float vert = 1.0 - smoothstep(0.35, 0.7, abs(n.y)), h = wp.y - uArchGround;
      float moss = (isPlaster + isStone) * vert * (1.0 - smoothstep(0.0, 0.7, h)) * step(-0.3, h) * smoothstep(0.35, 0.65, b.r);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.8, 0.6), moss * 0.55 * fade);
      float rain = isPlaster * vert * smoothstep(0.55, 0.8, texture2D(uArchTex, vec2(wp.x + wp.z, wp.y * 0.08) * 0.9).r) * step(0.8, h);
      diffuseColor.rgb *= 1.0 - rain * 0.07 * fade;
    } }`)
      .replace('#include <opaque_fragment>', `if (archGlass > 0.5) {   // kính: phản chiếu trời theo góc nhìn (ngày), sáng vàng ấm lệch từng ô (đêm)
    vec3 V = normalize(vPaintW - cameraPosition), Nw = normalize(vArchN), Rf = reflect(V, Nw);
    float fr = pow(1.0 - abs(dot(V, Nw)), 2.0), sky = smoothstep(-0.2, 0.8, Rf.y);
    outgoingLight = mix(outgoingLight, mix(vec3(0.55, 0.62, 0.66), vec3(0.78, 0.9, 1.0), sky), (0.25 + 0.45 * fr) * (1.0 - uArchNight));
    highp vec3 cell = floor((vPaintW + uOrigin) * vec3(0.7, 0.45, 0.7)); float on = step(0.382, fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453));
    outgoingLight = mix(outgoingLight, vec3(0.92, 0.66, 0.34) * (0.55 + 0.2 * on), uArchNight * (0.3 + 0.55 * on)); }
#ifdef ARCH_WASH
  else if (uArchNight > 0.02) {   // đèn hắt chân tường + đèn treo hành lang + ánh phố hắt nhẹ lên mọi mặt đứng
    vec3 Nw = normalize(vArchN); float acc = 0.0;
    for (int i = 0; i < ${WASH_MAX}; i++) { if (i >= uWashN) break; vec4 L = uWashL[i]; highp vec3 d = (vPaintW + uOrigin) - L.xyz;
      if (L.w < 0.5) { float h = d.y, r = length(d.xz), wd = 0.3 + 0.42 * max(h, 0.0);
        acc += (1.0 - smoothstep(0.45 * wd, wd, r)) * step(-0.05, h) * (1.0 - smoothstep(0.8, 5.0, h)) * step(0.0, 0.02 - dot(Nw.xz, d.xz)) * (1.0 - abs(Nw.y)); }
      else { float r = length(d); acc += (1.0 - smoothstep(0.2, 2.4, r)) * 0.8 * (0.4 + 0.6 * max(0.0, -dot(Nw, d) / max(r, 0.01))); } }
    outgoingLight += diffuseColor.rgb * vec3(1.0, 0.66, 0.34) * uArchNight * (min(acc, 1.6) * 0.5 + 0.05 * (1.0 - abs(Nw.y)));
  }
#endif
#include <opaque_fragment>`);
  };
  return m;
}
