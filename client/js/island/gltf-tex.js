// gltf-tex.js — Plugin GLTFLoader dùng chung (models.js, vrm/vrm-core.js) cho texture:
//  · GỘP TRÙNG: nhiều model kit dùng chung 1 ảnh atlas (vd. 1 atlas 1024² nằm trong 18 file .glb) → trước đây mỗi file 1 texture
//    riêng trên GPU. Nay băm byte ảnh → cùng nội dung + cùng sampler = 1 THREE.Texture (1 lần giải mã, 1 lần lên GPU).
//  · ĐIỆN THOẠI: ảnh > 512 px thu về ≤ 512 (1024² RGBA + mipmap ≈ 5,6 MB → 1,4 MB GPU); vật nhỏ trên màn 390 px không mất nét thấy được.
import * as THREE from 'three';
import { CFG } from './config.js';

const MAX = CFG.isMobile ? 512 : 4096;
const cache = new Map(), pixCache = new WeakMap();
let texRenderer = null, pixScene = null, pixCam = null, pixMatSrgb = null, pixMatLin = null;
export function setTexRenderer(r) { texRenderer = r; }
const hash = u8 => { let h = 0x811c9dc5 ^ u8.length; const st = u8.length > 65536 ? 7 : 1; for (let i = 0; i < u8.length; i += st) h = Math.imul(h ^ u8[i], 16777619); return (h >>> 0).toString(36) + ':' + u8.length; };

function makePixMat(isSrgb) {
  return new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tMap;varying vec2 vUv;void main(){vec4 c=texture2D(tMap,vUv);${isSrgb ? 'c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,vec3(0.)),vec3(1./2.4))-0.055,step(0.0031308,c.rgb));' : ''}gl_FragColor=c;}`,
    depthTest: false, depthWrite: false,
  });
}

// Đọc pixel RGBA (Uint8Array) của bất kỳ THREE.Texture nào — hỗ trợ cả CompressedTexture (KTX2/Basis).
export function readTexPixels(tex) {
  const img = tex && tex.image; if (!img || !img.width || !img.height) return null;
  const key = tex.source || img, cs = tex.colorSpace || '';
  let byCs = pixCache.get(key);
  if (byCs && byCs[cs]) return byCs[cs];
  const w = img.width, h = img.height;
  let res = null;
  if (!tex.isCompressedTexture && typeof img === 'object' && ('naturalWidth' in img || 'getContext' in img || (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) || (typeof OffscreenCanvas !== 'undefined' && img instanceof OffscreenCanvas))) {
    try {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      res = { w, h, d: g.getImageData(0, 0, w, h).data };
    } catch {}
  }
  if (!res && texRenderer) {
    if (!pixScene) {
      pixScene = new THREE.Scene(); pixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      pixMatSrgb = makePixMat(true); pixMatLin = makePixMat(false);
      pixScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pixMatSrgb));
    }
    const mat = cs === THREE.SRGBColorSpace ? pixMatSrgb : pixMatLin;
    mat.uniforms.tMap.value = tex; pixScene.children[0].material = mat;
    const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false });
    const prev = texRenderer.getRenderTarget();
    texRenderer.setRenderTarget(rt); texRenderer.render(pixScene, pixCam);
    const d = new Uint8Array(w * h * 4);
    texRenderer.readRenderTargetPixels(rt, 0, 0, w, h, d);
    texRenderer.setRenderTarget(prev);
    rt.dispose(); mat.uniforms.tMap.value = null;
    res = { w, h, d };
  }
  if (res) { if (!byCs) { byCs = {}; pixCache.set(key, byCs); } byCs[cs] = res; }
  return res;
}
function shrink(t) {
  const im = t.image, w = im && (im.width || im.videoWidth), h = im && (im.height || im.videoHeight);
  if (!w || Math.max(w, h) <= MAX) return t;
  const k = MAX / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height);
  if (im.close) im.close();   // ImageBitmap gốc: giải phóng ngay
  t.image = cv; t.needsUpdate = true; return t;
}
export const texPlugin = parser => ({
  name: 'EXT_texture_webp',   // thay chỗ plugin WebP gốc của GLTFLoader (plugin gốc đứng trước sẽ nhận ảnh WebP của VRM trước plugin này)
  loadTexture(ti) {
    const J = parser.json, td = J.textures[ti], ex = td && td.extensions ? Object.keys(td.extensions) : [];
    if (!td || ex.some(k => k !== 'EXT_texture_webp')) return null;   // KTX2/basis…: để plugin gốc xử lý
    const si = ex.length ? td.extensions.EXT_texture_webp.source : td.source; if (si == null) return null;   // VRM (tools/vrm-slim.mjs): ảnh WebP
    const img = J.images[si]; if (!img || img.bufferView == null) return null;
    return parser.getDependency('bufferView', img.bufferView).then(buf => {
      const key = hash(new Uint8Array(buf)) + '|' + JSON.stringify(td.sampler != null ? J.samplers[td.sampler] : 0);
      if (!cache.has(key)) cache.set(key, parser.loadTextureImage(ti, si, parser.textureLoader).then(t => t && shrink(t)));
      return cache.get(key);
    });
  },
});

export const ktx2Plugin = parser => ({
  name: 'KHR_texture_basisu',
  loadTexture(ti) {
    const J = parser.json, td = J.textures[ti], ext = td && td.extensions && td.extensions.KHR_texture_basisu;
    if (!td || !ext || !parser.options.ktx2Loader) return null;
    const si = ext.source; if (si == null) return null;
    const img = J.images[si]; if (!img || img.bufferView == null) return null;
    return parser.getDependency('bufferView', img.bufferView).then(buf => {
      const key = 'ktx2|' + hash(new Uint8Array(buf)) + '|' + JSON.stringify(td.sampler != null ? J.samplers[td.sampler] : 0);
      if (!cache.has(key)) cache.set(key, parser.loadTextureImage(ti, si, parser.options.ktx2Loader).then(t => { if (t) t.userData.texKey = key; return t; }));
      return cache.get(key);
    });
  },
});

// Biển chữ/atlas vẽ bằng canvas (điện thoại): ảnh ≥ 2048 px hoặc ≥ 1 triệu điểm ảnh → ½ mỗi chiều (vd. atlas biển thị trấn
// 1024×3072 = 16 MB GPU → 4 MB). File tạo canvas vẫn vẽ lên canvas gốc như cũ: mỗi lần đặt needsUpdate, bản nhỏ được vẽ lại.
const NU = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');
export function shrinkCanvas(t) {
  if (!CFG.isMobile || t.userData._half) return; t.userData._half = 1;
  const src = t.image, w = src && src.width, h = src && src.height;
  if (!w || !h || !(Math.max(w, h) >= 2048 || w * h >= 1 << 20) || !NU) return;
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w >> 1; cv.height = h >> 1; g.imageSmoothingQuality = 'high';
  const draw = () => { if (src.width !== cv.width * 2 || src.height !== cv.height * 2) { cv.width = Math.max(1, src.width >> 1); cv.height = Math.max(1, src.height >> 1); t.dispose(); } else g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, cv.width, cv.height); };
  draw(); t.image = cv; t.dispose();   // đã lên GPU ở cỡ cũ: three không cấp lại bộ nhớ khi đổi cỡ ảnh → bỏ để tạo lại đúng cỡ
  // (giữ thứ tự: dispose trước, needsUpdate sau)
  Object.defineProperty(t, 'needsUpdate', { set(v) { if (v) draw(); NU.set.call(this, v); }, configurable: true });
  t.needsUpdate = true;
}
