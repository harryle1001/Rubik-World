// baked.js — NƯỚNG SÁNG (GĐ 1b + Đợt 2 KTX2 Ngày & Đêm):
//   - AO theo đỉnh (<khu>.bin): bóng tiếp xúc nhẹ, 0 draw call.
//   - Lightmap 4096 KTX2/Basis (<khu>-lm.ktx2 ngày + <khu>-lm-night.ktx2 đêm + <khu>.lm.bin UV1):
//     dùng KTX2Loader (giảm ~4× VRAM GPU), giữ nguyên onBeforeCompile của vật liệu gốc (archMat/toon),
//     trộn mượt giữa ánh trời ngày (AO+GI) và ánh đêm (trăng + đèn đường + cửa sổ sáng + đèn trong nhà) qua BAKE_NIGHT.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { CFG } from './config.js';

export const BAKE_K = 0.618;   // độ đậm bóng = 1/φ: màu × (1 − k·(1 − ao))
export const BAKE_NIGHT = { value: 0 };
export function setBakeNight(v) { BAKE_NIGHT.value = Math.max(0, Math.min(1, Number(v) || 0)); }

let ktx2 = null, ktx2Ready = false;
export function initBaked(renderer) {
  if (!renderer) return;
  if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath('/lib/three/examples/jsm/libs/basis/');
  if (!ktx2Ready) { ktx2.detectSupport(renderer); ktx2Ready = true; }
}

export function bakeable(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return false;
  const g = o.geometry, m = o.material;
  return !!(g && !g.index && g.attributes.color && g.attributes.position && m && !Array.isArray(m) && m.vertexColors && !m.transparent);
}
export function geoHash(g) {
  const p = g.attributes.position.array, n = p.length, step = Math.max(1, Math.floor(n / 12288)) * 3;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < n; i += step) for (let k = 0; k < 3 && i + k < n; k++) { h ^= Math.round(p[i + k] * 100) | 0; h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36) + ':' + n / 3;
}
export function bakeKeys(root) {
  const out = [], seen = new Map();
  root.traverse(o => { if (!bakeable(o)) return; const nm = o.name || 'mesh', i = seen.get(nm) || 0; seen.set(nm, i + 1); out.push({ key: `${nm}#${i}`, mesh: o }); });
  return out;
}

const done = new WeakSet();
let sliceStart = 0;
const nextFrame = () => typeof requestAnimationFrame === 'function'
  ? new Promise(r => requestAnimationFrame(() => { sliceStart = performance.now(); r(); }))
  : new Promise(r => setTimeout(() => { sliceStart = performance.now(); r(); }, 16));

const LM_CHUNK_DAY = THREE.ShaderChunk.lights_fragment_maps.replace(
  'irradiance += lightMapIrradiance;',
  `vec3 dayIrr = irradiance * max(lightMapIrradiance, vec3(0.20));
  irradiance = mix(dayIrr, max(irradiance, vec3(0.22, 0.26, 0.38)) * mix(vec3(0.65, 0.72, 0.90), vec3(1.0), min(lightMapIrradiance, vec3(1.0))), uBakeNight);`
);

const LM_CHUNK_DAY_NIGHT = THREE.ShaderChunk.lights_fragment_maps.replace(
  'irradiance += lightMapIrradiance;',
  `vec3 nightMapIrr = texture2D( uNightLm, vLightMapUv ).rgb * uNightScale;
  vec3 dayIrr = irradiance * max(lightMapIrradiance, vec3(0.20));
  vec3 nightBase = max(irradiance, vec3(0.18, 0.22, 0.34));
  vec3 nightIrr = nightBase * mix(vec3(0.45, 0.52, 0.72), vec3(1.0), min(nightMapIrr, vec3(1.0))) + max(nightMapIrr - vec3(0.15), vec3(0.0)) * 1.05;
  irradiance = mix(dayIrr, nightIrr, uBakeNight);`
);

function lmMaterial(cache, m, L) {
  let c = cache.get(m); if (c) return c;
  c = m.clone();
  c.lightMap = L.tex;
  c.lightMapIntensity = L.meta.scale || 1.25;
  const hasNight = !!L.nightTex;
  const prevCompile = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  c.onBeforeCompile = (s, r) => {
    if (prevCompile && prevCompile !== THREE.Material.prototype.onBeforeCompile) prevCompile.call(c, s, r);
    s.uniforms.uBakeNight = BAKE_NIGHT;
    if (hasNight) {
      s.uniforms.uNightLm = { value: L.nightTex };
      s.uniforms.uNightScale = { value: L.meta.scaleNight || 1.5 };
      s.fragmentShader = 'uniform sampler2D uNightLm; uniform float uNightScale, uBakeNight;\n' +
        s.fragmentShader.replace('#include <lights_fragment_maps>', LM_CHUNK_DAY_NIGHT);
    } else {
      s.fragmentShader = 'uniform float uBakeNight;\n' +
        s.fragmentShader.replace('#include <lights_fragment_maps>', LM_CHUNK_DAY);
    }
  };
  c.customProgramCacheKey = () => (prevKey && prevKey !== THREE.Material.prototype.customProgramCacheKey ? prevKey.call(c) + '|' : '') + (hasNight ? 'lm-dn' : 'lm-mul');
  cache.set(m, c); return c;
}

async function loadTex(url, isKtx2) {
  if (isKtx2 && ktx2Ready && ktx2) {
    const tex = await ktx2.loadAsync(url);
    tex.channel = 1; tex.anisotropy = 4; tex.flipY = false;
    return tex;
  }
  const tex = await new THREE.TextureLoader().loadAsync(url);
  tex.channel = 1; tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = true; tex.anisotropy = 4;
  return tex;
}

async function loadLightmap(zone, meta) {
  if (!meta || !meta.lm || CFG.isMobile || (typeof location !== 'undefined' && /[?&]nolm\b/.test(location.search))) return null;
  try {
    const [rj, rb] = await Promise.all([fetch(`/assets/baked/${zone}.lm.json`), fetch(`/assets/baked/${zone}.lm.bin`)]);
    if (!rj.ok || !rb.ok) return null;
    const lmMeta = await rj.json(), uv = new Uint16Array(await rb.arrayBuffer());
    const useKtx2 = (lmMeta.fmt === 'ktx2' || meta.lmFmt === 'ktx2') && ktx2Ready;
    const dayUrl = useKtx2 ? `/assets/baked/${zone}-lm.ktx2` : `/assets/baked/${zone}-lm.webp`;
    const tex = await loadTex(dayUrl, useKtx2);
    let nightTex = null;
    if (lmMeta.night && useKtx2) {
      nightTex = await loadTex(`/assets/baked/${zone}-lm-night.ktx2`, true).catch(() => null);
    }
    return { meta: lmMeta, uv, tex, nightTex, mats: new Map() };
  } catch { return null; }
}

function applyLm(L, key, mesh) {
  const e = L.meta.meshes[key], g = mesh.geometry;
  if (!e || e.n !== g.attributes.position.count || e.hash !== geoHash(g) || (e.off + e.n) * 2 > L.uv.length) return false;
  const a = new Float32Array(e.n * 2), s = 1 / 65535;
  for (let i = 0, o = e.off * 2; i < e.n * 2; i++) a[i] = L.uv[o + i] * s;
  g.setAttribute('uv1', new THREE.BufferAttribute(a, 2));
  mesh.material = lmMaterial(L.mats, mesh.material, L);
  return true;
}

export const bakedStats = {};
export async function applyBaked(zone, root, { k = BAKE_K } = {}) {
  if (typeof location !== 'undefined' && /[?&]nobake\b/.test(location.search)) return { zone, applied: 0, skipped: 0, off: true };
  let meta = null, bin = null;
  try {
    const [rj, rb] = await Promise.all([fetch(`/assets/baked/${zone}.json`), fetch(`/assets/baked/${zone}.bin`)]);
    if (rj.ok && rb.ok) { meta = await rj.json(); bin = new Uint8Array(await rb.arrayBuffer()); }
  } catch {}
  const L = await loadLightmap(zone, meta || { lm: true, lmFmt: 'ktx2' });
  if (!meta && !L) return { zone, applied: 0, skipped: 0, missing: true };
  let applied = 0, skipped = 0, lit = 0;
  if (!sliceStart || performance.now() - sliceStart > 16) sliceStart = performance.now();
  for (const { key, mesh } of bakeKeys(root)) {
    if (performance.now() - sliceStart > 4) await nextFrame();
    const g = mesh.geometry, col = g.attributes.color;
    if (done.has(g)) continue;
    const e = meta && meta.meshes[key];
    const aoOk = !!(e && bin && e.n === g.attributes.position.count && e.hash === geoHash(g) && e.off + e.n <= bin.length);
    const hasLm = L && applyLm(L, key, mesh);
    if (hasLm) lit++;
    if (!aoOk && !hasLm) { if (e) skipped++; continue; }
    if (aoOk) {
      const kk = hasLm ? k * 0.382 : k;
      const c = col.array, isz = col.itemSize;
      for (let v = 0; v < e.n; v++) { const f = 1 - kk * (1 - bin[e.off + v] / 255); c[v * isz] *= f; c[v * isz + 1] *= f; c[v * isz + 2] *= f; }
      col.needsUpdate = true;
    }
    done.add(g); applied++;
  }
  if (skipped) console.warn(`[baked] ${zone}: ${skipped} lưới đã đổi hình — chạy lại node tools/bake/run.mjs --zone=${zone}`);
  const res = { zone, applied, skipped, lit, hasNight: !!(L && L.nightTex) };
  bakedStats[zone] = res;
  return res;
}
