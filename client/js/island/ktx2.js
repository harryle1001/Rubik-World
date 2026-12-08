// ktx2.js — Singleton KTX2Loader dùng chung cho GLTFLoader (models, vrm, noel) và texture rời (assets/tex/*.ktx2).
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { CFG } from './config.js';

export const ktx2 = new KTX2Loader().setTranscoderPath('/lib/three/examples/jsm/libs/basis/');
let supported = false, rendererRef = null;
export function initKTX2(renderer) {
  if (renderer) rendererRef = renderer;
  if (!supported && renderer) { ktx2.detectSupport(renderer); supported = true; ktx2.init(); }
  return ktx2;
}

// Điện thoại: bỏ các mức mip > max (vd. 1024/2048 → 512 px) để giữ VRAM thấp kể cả khi giải nén RGBA32.
export function clampMobileKTX2(t, max = 512) {
  if (!t || !CFG.isMobile) return t;
  const m = t.mipmaps;
  if (Array.isArray(m) && m.length > 1 && Math.max(m[0].width || 0, m[0].height || 0) > max) {
    while (m.length > 1 && Math.max(m[0].width || 0, m[0].height || 0) > max) m.shift();
    t.image = { width: m[0].width, height: m[0].height };
    t.needsUpdate = true;
  }
  return t;
}

const pixCache = new WeakMap(), pixInflight = new WeakMap();
let pixScene = null, pixCam = null, pixMat = null, pixQuad = null, pixLock = Promise.resolve();
function ensurePixRig() {
  if (pixScene) return;
  pixScene = new THREE.Scene();
  pixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  pixMat = new THREE.ShaderMaterial({
    toneMapped: false,
    depthTest: false,
    depthWrite: false,
    uniforms: { uMap: { value: null }, uSrgb: { value: 0 }, uFlipY: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: [
      'uniform sampler2D uMap; uniform float uSrgb; uniform float uFlipY; varying vec2 vUv;',
      'void main(){',
      '  vec2 uv = vec2(vUv.x, uFlipY > 0.5 ? 1.0 - vUv.y : vUv.y);',
      '  vec4 c = texture2D(uMap, uv);',
      '  if (uSrgb > 0.5) {',
      '    vec3 lo = c.rgb * 12.92;',
      '    vec3 hi = 1.055 * pow(max(c.rgb, 0.0), vec3(1.0 / 2.4)) - 0.055;',
      '    c.rgb = mix(lo, hi, step(vec3(0.0031308), c.rgb));',
      '  }',
      '  gl_FragColor = c;',
      '}',
    ].join('\n'),
  });
  pixQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pixMat);
  pixScene.add(pixQuad);
}
function renderPixRT(tex) {
  const img = tex.image, w = img.width, h = img.height;
  ensurePixRig();
  const rt = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: false,
    stencilBuffer: false,
  });
  const prevTarget = rendererRef.getRenderTarget(), prevAuto = rendererRef.autoClear;
  const prevMin = tex.minFilter, prevMag = tex.magFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  pixMat.uniforms.uMap.value = tex;
  pixMat.uniforms.uSrgb.value = tex.colorSpace === THREE.SRGBColorSpace ? 1 : 0;
  pixMat.uniforms.uFlipY.value = tex.flipY ? 1 : 0;
  rendererRef.autoClear = true;
  rendererRef.setRenderTarget(rt);
  rendererRef.render(pixScene, pixCam);
  rendererRef.setRenderTarget(prevTarget);
  rendererRef.autoClear = prevAuto;
  pixMat.uniforms.uMap.value = null;
  tex.minFilter = prevMin;
  tex.magFilter = prevMag;
  tex.needsUpdate = true;
  return { rt, w, h };
}
function readCanvasPixels(img) {
  const w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const out = { w, h, d: g.getImageData(0, 0, w, h).data };
  pixCache.set(img, out); return out;
}
export function warmTexPixels(tex) {
  const img = tex && tex.image;
  if (!img || !img.width || !img.height) return Promise.resolve(null);
  if (pixCache.has(img)) return Promise.resolve(pixCache.get(img));
  if (pixInflight.has(img)) return pixInflight.get(img);
  if (typeof HTMLImageElement !== 'undefined' && (img instanceof HTMLImageElement || img instanceof ImageBitmap || img instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== 'undefined' && img instanceof OffscreenCanvas))) {
    return Promise.resolve(readCanvasPixels(img));
  }
  if (!rendererRef || typeof rendererRef.readRenderTargetPixelsAsync !== 'function') return Promise.resolve(null);
  const run = async () => {
    if (pixCache.has(img)) return pixCache.get(img);
    const { rt, w, h } = renderPixRT(tex);
    const d = new Uint8Array(w * h * 4);
    try {
      await rendererRef.readRenderTargetPixelsAsync(rt, 0, 0, w, h, d);
    } finally {
      rt.dispose();
    }
    const out = { w, h, d };
    pixCache.set(img, out);
    return out;
  };
  const p = (pixLock = pixLock.then(run, run)).finally(() => pixInflight.delete(img));
  pixInflight.set(img, p);
  return p;
}
// Đọc RGBA sRGB ở kích thước thật (NearestFilter, không lọc tuyến tính, không mất dải tối) → { w, h, d }
export function readTexPixels(tex) {
  const img = tex && tex.image;
  if (!img || !img.width || !img.height) return null;
  if (pixCache.has(img)) return pixCache.get(img);
  if (typeof HTMLImageElement !== 'undefined' && (img instanceof HTMLImageElement || img instanceof ImageBitmap || img instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== 'undefined' && img instanceof OffscreenCanvas))) {
    return readCanvasPixels(img);
  }
  if (!rendererRef) return null;
  const { rt, w, h } = renderPixRT(tex);
  const d = new Uint8Array(w * h * 4);
  rendererRef.readRenderTargetPixels(rt, 0, 0, w, h, d);
  rt.dispose();
  const out = { w, h, d };
  pixCache.set(img, out); return out;
}

const fbLoader = new THREE.TextureLoader();
const asyncCache = new Map();
const phWhite = (() => { const t = new THREE.DataTexture(new Uint8Array([220, 220, 220, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.userData.shared = true; return t; })();
const phNormal = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; t.userData.shared = true; return t; })();

export const placeholderTex = (normal = false) => normal ? phNormal : phWhite;

function applyOpts(t, opts) {
  if (!t) return t;
  clampMobileKTX2(t);
  if (opts.wrapS != null) t.wrapS = opts.wrapS;
  if (opts.wrapT != null) t.wrapT = opts.wrapT;
  if (opts.colorSpace != null) t.colorSpace = opts.colorSpace;
  if (opts.anisotropy != null) t.anisotropy = opts.anisotropy;
  t.userData.shared = true;
  t.needsUpdate = true;
  return t;
}

export function loadTexKTX2(ktxUrl, fallbackUrl, opts = {}) {
  const key = ktxUrl + '|' + (opts.colorSpace || '') + '|' + (opts.wrapS || '');
  if (asyncCache.has(key)) return asyncCache.get(key);
  const p = (supported ? ktx2.loadAsync(ktxUrl) : Promise.reject(new Error('ktx2 not initialized')))
    .catch(() => fallbackUrl ? fbLoader.loadAsync(fallbackUrl) : null)
    .then(t => applyOpts(t, opts))
    .catch(() => null);
  asyncCache.set(key, p);
  return p;
}

export function bindTexKTX2(mat, prop, ktxUrl, fallbackUrl, opts = {}) {
  if (!mat[prop]) mat[prop] = placeholderTex(prop === 'normalMap');
  return loadTexKTX2(ktxUrl, fallbackUrl, opts).then(t => {
    if (!t) return null;
    mat[prop] = t;
    mat.needsUpdate = true;
    if (opts.onLoad) opts.onLoad(t);
    return t;
  });
}
