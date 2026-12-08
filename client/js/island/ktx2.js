// ktx2.js — Singleton KTX2Loader dùng chung cho GLTFLoader (models, vrm, noel) và texture rời (assets/tex/*.ktx2).
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

export const ktx2 = new KTX2Loader().setTranscoderPath('/lib/three/examples/jsm/libs/basis/');
let supported = false, rendererRef = null;
export function initKTX2(renderer) {
  if (renderer) rendererRef = renderer;
  if (!supported && renderer) { ktx2.detectSupport(renderer); supported = true; ktx2.init(); }
  return ktx2;
}

const pixCache = new WeakMap();
let pixScene = null, pixCam = null, pixMat = null, pixQuad = null;
// Đọc RGBA sRGB từ bất kỳ THREE.Texture nào (kể cả CompressedTexture KTX2) → { w, h, d: Uint8Array|Uint8ClampedArray }
export function readTexPixels(tex) {
  const img = tex && tex.image;
  if (!img || !img.width || !img.height) return null;
  if (pixCache.has(img)) return pixCache.get(img);
  if (typeof HTMLImageElement !== 'undefined' && (img instanceof HTMLImageElement || img instanceof ImageBitmap || img instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== 'undefined' && img instanceof OffscreenCanvas))) {
    const w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const out = { w, h, d: g.getImageData(0, 0, w, h).data };
    pixCache.set(img, out); return out;
  }
  if (!rendererRef) return null;
  const w = Math.min(512, img.width), h = Math.min(512, img.height);
  if (!pixScene) {
    pixScene = new THREE.Scene();
    pixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    pixMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    pixQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pixMat);
    pixScene.add(pixQuad);
  }
  const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });
  const prevTarget = rendererRef.getRenderTarget(), prevAuto = rendererRef.autoClear;
  pixMat.map = tex; pixMat.needsUpdate = true;
  rendererRef.autoClear = true;
  rendererRef.setRenderTarget(rt);
  rendererRef.render(pixScene, pixCam);
  const d = new Uint8Array(w * h * 4);
  rendererRef.readRenderTargetPixels(rt, 0, 0, w, h, d);
  rendererRef.setRenderTarget(prevTarget);
  rendererRef.autoClear = prevAuto;
  pixMat.map = null;
  rt.dispose();
  if (tex.colorSpace === THREE.SRGBColorSpace) {
    for (let i = 0; i < d.length; i++) {
      if ((i & 3) === 3) continue;
      const c = d[i] / 255;
      d[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
    }
  }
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
