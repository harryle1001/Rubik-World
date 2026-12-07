// baked.js — NƯỚNG SÁNG (GĐ 1b, docs/ke-hoach-nang-cap-do-hoa.md mục 5): bóng góc khuất (AO) tính sẵn bằng Blender Cycles
// (tools/bake/) → mỗi đỉnh 1 byte trong client/assets/baked/<khu>.bin → nhân vào màu đỉnh (color) của lưới gộp Batch/matV.
// Không thêm texture, không thêm draw call, không đổi vật liệu. Thiếu file hoặc hình khu đã đổi (mã băm lệch) → bỏ qua lưới đó.
// Dùng: import { applyBaked } from './baked.js';  applyBaked('lighthouse', worldGroup);   (sau khi khu dựng xong)
// Lưới được nướng: Mesh (không Instanced) có thuộc tính color, vật liệu vertexColors, không trong suốt, KHÔNG có index (Batch).

// ẢNH ÁNH SÁNG (lightmap, đợt 2, chỉ MÁY TÍNH): tools/bake/bake_lm.py nướng độ thấy trời + ánh dội có màu (trời trắng, không mặt trời) vào
//   <khu>-lm.webp 4096 px + UV riêng mỗi đỉnh (<khu>.lm.bin). Ảnh NHÂN vào ánh trời (hemi/ambient) trong shader, mặt trời vẫn thời gian thực
//   → ngày/đêm/mùa đúng. Lưới có ảnh ánh sáng chỉ giữ 0,382 độ đậm AO đỉnh (bóng tiếp xúc cho nắng). Điện thoại / ?nolm: chỉ AO đỉnh như cũ.
import * as THREE from 'three';
import { CFG } from './config.js';

export const BAKE_K = 0.618;   // độ đậm bóng = 1/φ: màu × (1 − k·(1 − ao))

export function bakeable(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return false;
  const g = o.geometry, m = o.material;
  return !!(g && !g.index && g.attributes.color && g.attributes.position && m && !Array.isArray(m) && m.vertexColors && !m.transparent);
}
// mã băm hình học (vị trí cục bộ, làm tròn 1 cm) — đổi hình khu → mã đổi → không áp AO cũ
export function geoHash(g) {
  const p = g.attributes.position.array, n = p.length, step = Math.max(1, Math.floor(n / 12288)) * 3;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < n; i += step) for (let k = 0; k < 3 && i + k < n; k++) { h ^= Math.round(p[i + k] * 100) | 0; h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36) + ':' + n / 3;
}
// khoá ổn định: tên lưới + thứ tự xuất hiện của tên đó (duyệt cây cố định)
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

// vật liệu dùng chung → mỗi khu 1 bản sao có lightMap; shader: ánh trời × ảnh (thay vì cộng)
const LM_CHUNK = THREE.ShaderChunk.lights_fragment_maps.replace('irradiance += lightMapIrradiance;', 'irradiance *= lightMapIrradiance;');
function lmMaterial(cache, m, tex, scale) {
  let c = cache.get(m); if (c) return c;
  c = m.clone(); c.lightMap = tex; c.lightMapIntensity = scale;
  c.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', LM_CHUNK); };
  c.customProgramCacheKey = () => 'lm-mul';
  cache.set(m, c); return c;
}
async function loadLightmap(zone, meta) {
  const isl = typeof window !== 'undefined' && window.__island;
  if (!meta || !meta.lm || CFG.isMobile || (isl && (isl.qualityLevel || 0) >= 2) || (typeof location !== 'undefined' && /[?&]nolm\b/.test(location.search))) return null;
  try {
    const [rj, rb] = await Promise.all([fetch(`/assets/baked/${zone}.lm.json`), fetch(`/assets/baked/${zone}.lm.bin`)]);
    if (!rj.ok || !rb.ok) return null;
    const lmMeta = await rj.json(), uv = new Uint16Array(await rb.arrayBuffer());
    const tex = await new THREE.TextureLoader().loadAsync(`/assets/baked/${zone}-lm.webp`);
    tex.channel = 1; tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = true; tex.anisotropy = 4;   // UV Blender gốc dưới-trái (không lật v như glTF)
    if (tex.image && typeof tex.image.decode === 'function') await tex.image.decode().catch(() => {});   // giải mã WebP 4K ngoài luồng chính
    if (isl && isl.idle && isl.upload) await new Promise(r => isl.idle(() => { isl.upload(tex); r(); }));
    return { meta: lmMeta, uv, tex, mats: new Map() };
  } catch { return null; }
}
function applyLm(L, key, mesh, swaps) {
  const e = L.meta.meshes[key], g = mesh.geometry;
  if (!e || e.n !== g.attributes.position.count || e.hash !== geoHash(g) || (e.off + e.n) * 2 > L.uv.length) return false;
  const a = new Float32Array(e.n * 2), s = 1 / 65535;
  for (let i = 0, o = e.off * 2; i < e.n * 2; i++) a[i] = L.uv[o + i] * s;
  g.setAttribute('uv1', new THREE.BufferAttribute(a, 2));
  const orig = mesh.material, lm = lmMaterial(L.mats, orig, L.tex, L.meta.scale || 1.25);
  if (swaps) swaps.push({ mesh, orig, lm }); else mesh.material = lm;
  return true;
}

export async function applyBaked(zone, root, { k = BAKE_K } = {}) {
  if (typeof location !== 'undefined' && /[?&]nobake\b/.test(location.search)) return { zone, applied: 0, skipped: 0, off: true };   // ?nobake: chụp so sánh trước/sau
  let meta, bin;
  try {
    const [rj, rb] = await Promise.all([fetch(`/assets/baked/${zone}.json`), fetch(`/assets/baked/${zone}.bin`)]);
    if (!rj.ok || !rb.ok) return { zone, applied: 0, skipped: 0, missing: true };
    meta = await rj.json(); bin = new Uint8Array(await rb.arrayBuffer());
  } catch { return { zone, applied: 0, skipped: 0, missing: true }; }
  const L = await loadLightmap(zone, meta);
  const isl = typeof window !== 'undefined' && window.__island;
  const swaps = (L && isl && isl.warmed && isl.prewarm) ? [] : null;
  let applied = 0, skipped = 0, lit = 0;
  if (!sliceStart || performance.now() - sliceStart > 16) sliceStart = performance.now();
  for (const { key, mesh } of bakeKeys(root)) {
    if (performance.now() - sliceStart > 4) await nextFrame();   // nhường khung chung mọi khu: ≤ 4 ms/khung (tránh 30 khu tranh setTimeout(0))
    const e = meta.meshes[key], g = mesh.geometry, col = g.attributes.color;
    if (done.has(g)) continue;   // đã áp (vd cầu tàu khi khu dựng lại)
    if (!e || e.n !== g.attributes.position.count || e.hash !== geoHash(g) || e.off + e.n > bin.length) { if (e) skipped++; continue; }
    const kk = L && applyLm(L, key, mesh, swaps) ? (lit++, k * 0.382) : k;   // có ảnh ánh sáng → AO đỉnh chỉ còn bóng tiếp xúc
    const c = col.array, isz = col.itemSize;
    for (let v = 0; v < e.n; v++) { const f = 1 - kk * (1 - bin[e.off + v] / 255); c[v * isz] *= f; c[v * isz + 1] *= f; c[v * isz + 2] *= f; }
    col.needsUpdate = true; done.add(g); applied++;
  }
  if (swaps && swaps.length) {
    const proxy = new THREE.Group(), seen = new Set();
    for (const s of swaps) {
      const vk = s.lm.id + (s.mesh.castShadow ? 'c' : '') + (s.mesh.receiveShadow ? 'r' : '');
      if (seen.has(vk)) continue; seen.add(vk);
      const pm = new THREE.Mesh(s.mesh.geometry, s.lm); pm.castShadow = s.mesh.castShadow; pm.receiveShadow = s.mesh.receiveShadow; proxy.add(pm);
    }
    await isl.prewarm(proxy);
    for (const s of swaps) if (s.mesh.parent && s.mesh.material === s.orig) s.mesh.material = s.lm;
  }
  if (skipped) console.warn(`[baked] ${zone}: ${skipped} lưới đã đổi hình — chạy lại node tools/bake/run.mjs --zone=${zone}`);
  return { zone, applied, skipped, lit };
}
