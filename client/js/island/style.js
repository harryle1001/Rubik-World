// style.js — Phong cách vẽ kiểu Zelda: MeshToonMaterial 4 bậc sáng mềm + viền mảnh nâu tím (inverted hull).
import * as THREE from 'three';
import { CFG } from './config.js';

// Dải sáng nhiều bậc (CFG.toon.steps), lọc Nearest để ra các mảng màu rõ ràng
const steps = CFG.toon.steps.map(v => Math.round(v * 255));
export const gradientMap = new THREE.DataTexture(new Uint8Array(steps), steps.length, 1, THREE.RedFormat);
gradientMap.userData.shared = true;   // dùng chung mọi vật liệu toon: dỡ khu không dispose (free.js)
gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter; gradientMap.needsUpdate = true;

// ===== PHONG CÁCH VẼ TAY (kiểu Zelda/Genshin) — áp cho MỌI MeshToonMaterial một lần, không tốn draw call =====
// 1) vân cọ vẽ tay theo toạ độ thế giới (mảng màu lớn + nét cọ nhỏ) → hết cảm giác "nhựa phẳng"; vân nhỏ mờ dần theo cỡ điểm ảnh (chống moiré)
// 2) bóng ngả tím, sáng ngả vàng ấm (như tranh màu nước)  3) viền sáng mép (rim) mềm
if (!THREE.ShaderLib.toon.__painted) {
  const L = THREE.ShaderLib.toon;
  L.vertexShader = L.vertexShader
    .replace('void main() {', 'varying highp vec3 vPaintW;\nvoid main() {')
    .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 pw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    pw = instanceMatrix * pw;
  #endif
    vPaintW = (modelMatrix * pw).xyz; }`);
  L.fragmentShader = L.fragmentShader
    .replace('void main() {', `varying highp vec3 vPaintW;
// hash nhỏ gọn (số luôn < ~40) để điện thoại chạy mediump không tràn số → NaN → màn hình đen
bool pBad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }   // NaN/inf (kiểm tra bit: fast-math không bỏ qua)
float pH(highp vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float pN(highp vec3 x){ x = mod(x, 289.0); vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1,0,0)), f.x), mix(pH(i + vec3(0,1,0)), pH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pH(i + vec3(0,0,1)), pH(i + vec3(1,0,1)), f.x), mix(pH(i + vec3(0,1,1)), pH(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  { // CHỐNG RẰN (moiré): vân càng nhỏ càng tắt sớm theo cỡ 1 điểm ảnh trên mặt vật (fwidth, m/điểm ảnh) — vân cọ 15 cm cần ≥ 3 điểm ảnh,
    // xa/xiên hơn thì về giá trị trung bình (không đổi độ sáng chung), không còn sọc ngang nhấp nháy trên tường/mái/sân ở xa
    vec3 fwP = fwidth(vPaintW); float pxW = max(max(fwP.x, fwP.y), fwP.z);
    float kF = smoothstep(0.018, 0.05, pxW), kM = smoothstep(0.13, 0.38, pxW);
    float big = pN(vPaintW * 0.21), mid = kM < 0.99 ? mix(pN(vPaintW * 0.9 + 7.3), 0.5, kM) : 0.5, fine = kF < 0.99 ? mix(pN(vPaintW * vec3(3.4, 6.8, 3.4)), 0.5, kF) : 0.5;
    diffuseColor.rgb *= 0.8 + 0.24 * big + 0.1 * mid + 0.08 * fine;                       // mảng màu + nét cọ
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 1.0, 0.95), big * 0.5);
    // giữ cỏ/lá trong bảng màu: xanh lá quá gắt → hạ bão hoà, mảng lớn ngả vàng ấm / lam mát (không phẳng một màu)
    float gm = smoothstep(0.02, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
    vec3 gry = vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));
    diffuseColor.rgb = mix(diffuseColor.rgb, gry, gm * 0.16);
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.9, 0.97, 1.06), vec3(1.07, 1.01, 0.84), big), gm * 0.6); }`)
    .replace('#include <opaque_fragment>', `{ float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
    vec3 cool = outgoingLight * vec3(0.92, 0.85, 1.10), warm = outgoingLight * vec3(1.05, 1.0, 0.92);
    outgoingLight = mix(cool, warm, smoothstep(0.18, 0.62, lum));                             // bóng ngả tím oải hương (không xám lạnh), sáng ấm
    float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
    outgoingLight += rim * 0.10 * diffuseColor.rgb;
    outgoingLight = max(outgoingLight, vec3(0.0));                                          // viền sáng mép
    if (pBad(outgoingLight.r) || pBad(outgoingLight.g) || pBad(outgoingLight.b)) outgoingLight = diffuseColor.rgb * 0.5; }   // chặn NaN: không để 1 vật lỗi làm đen màn hình
#include <opaque_fragment>`);
  L.__painted = true;
}

const cache = new Map();
// Vật liệu toon dùng chung theo màu (đỡ tạo nhiều vật liệu)
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && cache.has(key)) return cache.get(key);
  const o = Object.assign({ color, gradientMap }, opts); delete o.unique;
  const m = new THREE.MeshToonMaterial(o); if (!opts.unique) { cache.set(key, m); m.userData.shared = true; } return m;   // unique: không giữ trong bộ đệm (khu dỡ ra được giải phóng)
}
// Bản sao cho InstancedMesh của vật liệu dùng chung (toon theo màu, viền): cùng 1 vật liệu vừa cho Mesh vừa cho InstancedMesh
// → three đổi chương trình shader mỗi lần vẽ xen kẽ (getProgram mỗi lần đổi). perf.js gán tự động khi quét cảnh.
const instTwins = new Map();
export function instancedTwin(m) {
  if (m === outlineMat) return outlineInstMat;
  if (!m.userData.shared) return m;
  let t = instTwins.get(m); if (!t) { t = m.clone(); t.userData = { shared: true, twinOf: m }; instTwins.set(m, t); } return t;
}

// Viền: vẽ lại mặt sau, đẩy đỉnh theo pháp tuyến ra ngoài
export const outlineMat = new THREE.MeshBasicMaterial({ color: CFG.outline.color, side: THREE.BackSide });
// độ dày theo khoảng cách tới camera (chuẩn CFG.outline.ref m): gần không thô, xa không mất nét; kẹp trong [1/φ, φ²]
outlineMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float oD = -(modelViewMatrix * vec4(transformed, 1.)).z;
    transformed += normalize(normal) * ${CFG.outline.thickness.toFixed(3)} * clamp(oD / ${CFG.outline.ref.toFixed(1)}, 0.618, 2.618);`);
};
// bản riêng cho lưới có xương / InstancedMesh: 1 vật liệu dùng chung cho cả 3 kiểu lưới làm three đổi chương trình shader
// mỗi lần vẽ xen kẽ (getProgram + dựng khoá cache mỗi lần → CPU + rác cho GC), dù không phải biên dịch lại
export const outlineSkinMat = outlineMat.clone(), outlineInstMat = outlineMat.clone();
outlineSkinMat.onBeforeCompile = outlineInstMat.onBeforeCompile = outlineMat.onBeforeCompile;
export const isOutlineMat = m => m === outlineMat || m === outlineSkinMat || m === outlineInstMat;
export function addOutline(root) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.outline) list.push(o); });
  for (const o of list) {
    if (!o.visible) continue;
    let e;
    if (o.isSkinnedMesh) { e = new THREE.SkinnedMesh(o.geometry, outlineSkinMat); e.bind(o.skeleton, o.bindMatrix); e.position.copy(o.position); e.quaternion.copy(o.quaternion); e.scale.copy(o.scale); o.parent.add(e); } // nhân vật có xương: viền cùng chuyển động
    else { e = new THREE.Mesh(o.geometry, outlineMat); o.add(e); }
    e.userData.outline = true; e.castShadow = false; e.frustumCulled = false; e.raycast = () => {};
  }
}

// Chuyển mọi vật liệu của model (GLTF) sang toon, giữ màu/texture/normalMap gốc
export function toonify(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    const opts = {
      name: m.name,
      color: m.color || 0xffffff,
      map: m.map || null,
      gradientMap,
      vertexColors: !!o.geometry.attributes.color,
    };
    if (m.normalMap) {
      opts.normalMap = m.normalMap;
      opts.normalScale = m.normalScale ? m.normalScale.clone() : new THREE.Vector2(1, 1);
    }
    o.material = new THREE.MeshToonMaterial(opts);
    o.castShadow = o.receiveShadow = true;
  });
  return root;
}

// Tạo bản sao vật liệu hỗ trợ crossfade LOD 262 ms bằng Bayer 4×4 screen-door dither (không nháy, không lỗi thứ tự alpha)
const BAYER_FRAG = `{ float _lf = clamp(_FADE_VAL, 0.0, 1.0);
          if (_lf < 0.999) {
            int _bx = int(mod(gl_FragCoord.x, 4.0));
            int _by = int(mod(gl_FragCoord.y, 4.0));
            int _bi = _bx + _by * 4;
            float _th = (_bi==0?0.5:_bi==1?8.5:_bi==2?2.5:_bi==3?10.5:_bi==4?12.5:_bi==5?4.5:_bi==6?14.5:_bi==7?6.5:_bi==8?3.5:_bi==9?11.5:_bi==10?1.5:_bi==11?9.5:_bi==12?15.5:_bi==13?7.5:_bi==14?13.5:5.5) / 16.0;
            if (_FADE_SIGN > 0.0) { if (_lf < _th) discard; }
            else { if ((1.0 - _lf) >= _th) discard; }
          }
        }`;

const fadePool = new WeakMap();
export function borrowFadeMat(baseMat, sign = 1) {
  if (!baseMat || Array.isArray(baseMat)) return null;
  let bySign = fadePool.get(baseMat);
  if (!bySign) fadePool.set(baseMat, bySign = { pos: [], neg: [] });
  const list = sign > 0 ? bySign.pos : bySign.neg;
  let entry = list.find(e => !e.busy);
  if (!entry) {
    const m = baseMat.clone();
    const u = { uLodFade: { value: sign > 0 ? 0 : 1 }, uLodSign: { value: sign } };
    const prevCompile = baseMat.onBeforeCompile;
    const prevKey = baseMat.customProgramCacheKey ? baseMat.customProgramCacheKey() : '';
    m.customProgramCacheKey = () => prevKey + '|lodfade';
    m.onBeforeCompile = (sh, r) => {
      if (prevCompile) prevCompile.call(m, sh, r);
      sh.uniforms.uLodFade = u.uLodFade;
      sh.uniforms.uLodSign = u.uLodSign;
      sh.fragmentShader = 'uniform float uLodFade;\nuniform float uLodSign;\n' + sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        BAYER_FRAG.replace('_FADE_VAL', 'uLodFade').replace('_FADE_SIGN', 'uLodSign') + '\n#include <opaque_fragment>'
      );
    };
    m.userData = Object.assign({}, baseMat.userData, { _lodFadeBase: baseMat, shared: false });
    entry = { mat: m, u, busy: false };
    list.push(entry);
  }
  entry.busy = true;
  entry.u.uLodFade.value = sign > 0 ? 0 : 1;
  entry.u.uLodSign.value = sign;
  return entry;
}
export function releaseFadeMat(entry) {
  if (entry) entry.busy = false;
}

// Vật liệu crossfade theo từng bản sao (InstancedBufferAttribute aLodFade = vec2(fade, sign)) → ô straddling ngưỡng cũng crossfade 262 ms không nháy
const instFadePool = new WeakMap();
export function getInstFadeMat(baseMat) {
  if (!baseMat || Array.isArray(baseMat)) return baseMat;
  if (baseMat.userData && baseMat.userData._lodInstBase) return baseMat;
  let m = instFadePool.get(baseMat);
  if (!m) {
    m = baseMat.clone();
    const prevCompile = baseMat.onBeforeCompile;
    const prevKey = baseMat.customProgramCacheKey ? baseMat.customProgramCacheKey() : '';
    m.customProgramCacheKey = () => prevKey + '|lodinstfade';
    m.onBeforeCompile = (sh, r) => {
      if (prevCompile) prevCompile.call(m, sh, r);
      sh.vertexShader = 'attribute vec2 aLodFade;\nvarying vec2 vLodFade;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        'vLodFade = aLodFade;\n#include <begin_vertex>'
      );
      sh.fragmentShader = 'varying vec2 vLodFade;\n' + sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        BAYER_FRAG.replace('_FADE_VAL', 'vLodFade.x').replace('_FADE_SIGN', 'vLodFade.y') + '\n#include <opaque_fragment>'
      );
    };
    m.userData = Object.assign({}, baseMat.userData, { _lodInstBase: baseMat, shared: false });
    instFadePool.set(baseMat, m);
  }
  return m;
}

// Làm nóng trước các biến thể shader |lodfade và |lodinstfade khi màn che đang phủ → không giật khung lần đầu đổi mức LOD
export function warmFadeShaders(renderer, camera, scene) {
  if (!renderer || !camera || !scene) return;
  const g1 = new THREE.BufferGeometry();
  g1.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g1.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g1.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  g1.setAttribute('uv1', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  g1.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
  const gi = g1.clone();
  gi.setAttribute('aLodFade', new THREE.InstancedBufferAttribute(new Float32Array([1, 1]), 2));

  const seenFade = new Set(), seenInst = new Set();
  const dummies = [], borrowed = [];
  const sig = (m, isInst, hasInstCol) => [
    m.type, !!m.map, !!m.normalMap, !!m.vertexColors, m.side, m.alphaTest > 0,
    m.customProgramCacheKey ? m.customProgramCacheKey() : '', isInst ? 1 : 0, hasInstCol ? 1 : 0,
  ].join(':');

  const consider = (o, m) => {
    if (!m || Array.isArray(m) || !m.isMeshToonMaterial) return;
    if (m.userData?._lodInstBase) {
      const k = sig(m, true, !!o.instanceColor);
      if (seenInst.has(k)) return;
      seenInst.add(k);
      const im = new THREE.InstancedMesh(gi, m, 1);
      if (o.instanceColor) im.setColorAt(0, new THREE.Color(1, 1, 1));
      dummies.push(im);
      return;
    }
    if (o.isInstancedMesh) {
      const fm = getInstFadeMat(m);
      const k = sig(fm, true, !!o.instanceColor);
      if (!seenInst.has(k)) {
        seenInst.add(k);
        const im = new THREE.InstancedMesh(gi, fm, 1);
        if (o.instanceColor) im.setColorAt(0, new THREE.Color(1, 1, 1));
        dummies.push(im);
      }
    } else {
      const k = sig(m, false, false);
      if (!seenFade.has(k)) {
        seenFade.add(k);
        const entry = borrowFadeMat(m, 1);
        if (entry) { borrowed.push(entry); dummies.push(new THREE.Mesh(g1, entry.mat)); }
      }
    }
  };

  scene.traverse(o => {
    if (!o.isMesh) return;
    if (o.material) consider(o, o.material);
  });

  if (dummies.length) {
    const grp = new THREE.Group();
    for (const d of dummies) { d.frustumCulled = false; grp.add(d); }
    try { renderer.compile(grp, camera, scene); } catch (e) {}
  }
  for (const e of borrowed) releaseFadeMat(e);
  g1.dispose();
  gi.dispose();
}
