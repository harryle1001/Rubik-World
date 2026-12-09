// baked.js — NƯỚNG SÁNG (GĐ 1b + Đợt 2 KTX2 Ngày & Đêm + Streaming theo khoảng cách):
//   - AO theo đỉnh (<khu>.bin): bóng tiếp xúc nhẹ, 0 draw call.
//   - Lightmap KTX2/Basis: 4096px cho máy tính, 1024px cho điện thoại (-1024.ktx2),
//     chỉ nạp các khu gần người chơi (và chỉ nạp bản đêm khi trời tối), dỡ & dispose khu xa để giữ FPS và VRAM.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { CFG } from './config.js';

export const BAKE_K = 0.618;   // độ đậm bóng = 1/φ: màu × (1 − k·(1 − ao))
export const BAKE_NIGHT = { value: 0 };
export function setBakeNight(v) { BAKE_NIGHT.value = Math.max(0, Math.min(1, Number(v) || 0)); }

const LOAD_DIST = CFG.isMobile ? 95 : 120;
const UNLOAD_DIST = CFG.isMobile ? 165 : 210;
const MAX_CONCURRENT = 1;
const NIGHT_UNLOAD_DELAY = 3.0;

let ktx2 = null, ktx2Ready = false;
export function initBaked(renderer) {
  if (!renderer) return;
  if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath('/lib/three/examples/jsm/libs/basis/');
  if (!ktx2Ready) { ktx2.detectSupport(renderer); ktx2Ready = true; }
}

export function bakeable(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData?.noBake) return false;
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
  `vec3 dayIrr = irradiance * max(lightMapIrradiance, vec3(0.20));
  if (uBakeNight > 0.001) {
    vec3 nightMapIrr = texture2D( uNightLm, vLightMapUv ).rgb * uNightScale;
    vec3 nightBase = max(irradiance, vec3(0.18, 0.22, 0.34));
    vec3 nightIrr = nightBase * mix(vec3(0.45, 0.52, 0.72), vec3(1.0), min(nightMapIrr, vec3(1.0))) + max(nightMapIrr - vec3(0.15), vec3(0.0)) * 1.05;
    irradiance = mix(dayIrr, nightIrr, uBakeNight);
  } else {
    irradiance = dayIrr;
  }`
);

function lmMaterial(cache, m, tex, nightTex, lmMeta) {
  const hasNight = !!nightTex;
  const key = (hasNight ? 'dn:' : 'd:') + tex.id + ':' + (nightTex ? nightTex.id : 0);
  let byTex = cache.get(key);
  if (!byTex) cache.set(key, byTex = new Map());
  let c = byTex.get(m);
  if (c) return c;
  c = m.clone();
  c.lightMap = tex;
  c.lightMapIntensity = lmMeta.scale || 1.25;
  const prevCompile = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  c.onBeforeCompile = (s, r) => {
    if (prevCompile && prevCompile !== THREE.Material.prototype.onBeforeCompile) prevCompile.call(c, s, r);
    s.uniforms.uBakeNight = BAKE_NIGHT;
    if (hasNight) {
      s.uniforms.uNightLm = { value: nightTex };
      s.uniforms.uNightScale = { value: lmMeta.scaleNight || 1.5 };
      s.fragmentShader = 'uniform sampler2D uNightLm; uniform float uNightScale, uBakeNight;\n' +
        s.fragmentShader.replace('#include <lights_fragment_maps>', LM_CHUNK_DAY_NIGHT);
    } else {
      s.fragmentShader = 'uniform float uBakeNight;\n' +
        s.fragmentShader.replace('#include <lights_fragment_maps>', LM_CHUNK_DAY);
    }
  };
  c.customProgramCacheKey = () => (prevKey && prevKey !== THREE.Material.prototype.customProgramCacheKey ? prevKey.call(c) + '|' : '') + (hasNight ? 'lm-dn' : 'lm-mul');
  c.needsUpdate = true;
  byTex.set(m, c);
  return c;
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

function isInScene(obj) {
  let cur = obj;
  while (cur && !cur.isScene) cur = cur.parent;
  return !!(cur && cur.isScene);
}

function setMeshMaterial(mesh, mat) {
  mesh.material = mat;
  const sp = mesh.userData._sp;
  if (sp && sp.kids) for (const k of sp.kids) k.material = mat;
}

function ensureUnsplitForUv(mesh) {
  const sp = mesh.userData._sp;
  if (!sp || sp === 'one' || sp === 'undo' || !sp.kids) return;
  for (const kid of sp.kids) { mesh.remove(kid); kid.geometry.dispose(); }
  mesh.geometry = sp.g;
  delete mesh.userData._sp;
  delete mesh.userData._spq;
}

function disposeMatsMap(mats) {
  if (!mats) return;
  for (const byTex of mats.values()) {
    for (const mat of byTex.values()) mat.dispose();
    byTex.clear();
  }
  mats.clear();
}

function unloadNight(entry) {
  if (!entry.nightTex) return;
  for (const item of entry.meshes) {
    if (entry.tex && entry.lmMeta && item.hasUv) {
      setMeshMaterial(item.mesh, lmMaterial(entry.mats, item.origMat, entry.tex, null, entry.lmMeta));
    }
  }
  entry.nightTex.dispose();
  entry.nightTex = null;
  for (const [k, byTex] of entry.mats.entries()) {
    if (k.startsWith('dn:')) {
      for (const mat of byTex.values()) mat.dispose();
      byTex.clear();
      entry.mats.delete(k);
    }
  }
  bakedDebug.nightUnloads++;
  if (bakedStats[entry.zone]) bakedStats[entry.zone].hasNight = false;
}

function unloadLightmap(entry) {
  if (!entry.loaded && !entry.tex && !entry.nightTex) return;
  for (const { mesh, origMat } of entry.meshes) {
    setMeshMaterial(mesh, origMat);
  }
  if (entry.tex) { entry.tex.dispose(); entry.tex = null; }
  if (entry.nightTex) { entry.nightTex.dispose(); entry.nightTex = null; }
  disposeMatsMap(entry.mats);
  entry.loaded = false;
  bakedDebug.unloads++;
  if (bakedStats[entry.zone]) {
    bakedStats[entry.zone].lmActive = false;
    bakedStats[entry.zone].hasNight = false;
  }
}

const zoneRegistry = new Map();
const lastPlayerPos = new THREE.Vector3(1e9, 1e9, 1e9);
let scanTimer = 0, inFlight = 0, dayDryTimer = 0;

export const bakedStats = {};
export const bakedDebug = {
  loads: 0,
  unloads: 0,
  nightLoads: 0,
  nightUnloads: 0,
  get inFlight() { return inFlight; },
  get registered() { return zoneRegistry.size; },
  get activeZones() {
    let n = 0;
    for (const e of zoneRegistry.values()) if (e.loaded) n++;
    return n;
  },
  get activeNames() {
    const a = [];
    for (const e of zoneRegistry.values()) if (e.loaded) a.push(e.zone);
    return a;
  },
};

async function loadZoneLightmap(entry, wantNight) {
  entry.loading = true;
  inFlight++;
  const gen = entry.gen;
  try {
    const lmMeta = entry.lmMeta || await fetch(`/assets/baked/${entry.zone}.lm.json`).then(r => {
      // Một khu không có metadata sẽ không tự xuất hiện trong phiên này.
      // Ngừng yêu cầu lặp lại khi máy chủ trả 404; lỗi mạng vẫn được thử lại.
      if (r.status === 404) entry.missingLm = true;
      return r.ok ? r.json() : null;
    });
    if (!lmMeta || entry.gen !== gen || entry.disposed) return;
    entry.lmMeta = lmMeta;

    let uv = null;
    if (!entry.uvReady) {
      const rb = await fetch(`/assets/baked/${entry.zone}.lm.bin`);
      if (!rb.ok || entry.gen !== gen || entry.disposed) return;
      uv = new Uint16Array(await rb.arrayBuffer());
    }
    if (entry.gen !== gen || entry.disposed) return;

    const useKtx2 = (lmMeta.fmt === 'ktx2' || entry.meta.lmFmt === 'ktx2') && ktx2Ready;
    const mob = CFG.isMobile && useKtx2;

    if (!entry.tex) {
      const dayUrl = useKtx2 ? `/assets/baked/${entry.zone}-lm${mob ? '-1024' : ''}.ktx2` : `/assets/baked/${entry.zone}-lm.webp`;
      const tex = await loadTex(dayUrl, useKtx2).catch(() => (mob ? loadTex(`/assets/baked/${entry.zone}-lm.ktx2`, true) : null));
      if (!tex || entry.gen !== gen || entry.disposed) { if (tex) tex.dispose(); return; }
      entry.tex = tex;
      await nextFrame();
    }

    if (wantNight && lmMeta.night && useKtx2 && !entry.nightTex) {
      const nUrl = `/assets/baked/${entry.zone}-lm-night${mob ? '-1024' : ''}.ktx2`;
      const nTex = await loadTex(nUrl, true).catch(() => (mob ? loadTex(`/assets/baked/${entry.zone}-lm-night.ktx2`, true).catch(() => null) : null));
      if (entry.gen !== gen || entry.disposed) { if (nTex) nTex.dispose(); return; }
      entry.nightTex = nTex;
      if (nTex) bakedDebug.nightLoads++;
      await nextFrame();
    }

    if (!isInScene(entry.root)) {
      unloadLightmap(entry);
      return;
    }

    let lit = 0;
    for (const item of entry.meshes) {
      const { key, mesh, origMat } = item;
      if (!entry.uvReady) {
        ensureUnsplitForUv(mesh);
        const g = mesh.geometry, e = lmMeta.meshes[key];
        if (!e || !g.attributes.position || e.n !== g.attributes.position.count || e.hash !== geoHash(g) || (e.off + e.n) * 2 > uv.length) continue;
        const a = new Float32Array(e.n * 2), s = 1 / 65535;
        for (let i = 0, o = e.off * 2; i < e.n * 2; i++) a[i] = uv[o + i] * s;
        g.setAttribute('uv1', new THREE.BufferAttribute(a, 2));
        item.hasUv = true;
      }
      if (item.hasUv) {
        setMeshMaterial(mesh, lmMaterial(entry.mats, origMat, entry.tex, entry.nightTex, lmMeta));
        lit++;
      }
    }
    entry.uvReady = true;
    if (!entry.loaded) bakedDebug.loads++;
    entry.loaded = true;
    if (bakedStats[entry.zone]) {
      bakedStats[entry.zone].lit = lit;
      bakedStats[entry.zone].lmActive = true;
      bakedStats[entry.zone].hasNight = !!entry.nightTex;
    }
  } catch {
  } finally {
    entry.loading = false;
    inFlight = Math.max(0, inFlight - 1);
    scanTimer = 0;
  }
}

export function updateBaked(dt, playerPos) {
  if (!playerPos || (typeof location !== 'undefined' && /[?&]nolm\b/.test(location.search))) return;
  const moved = lastPlayerPos.distanceTo(playerPos);
  scanTimer -= dt;
  if (moved < 12 && scanTimer > 0 && inFlight >= MAX_CONCURRENT) return;
  if (moved < 12 && scanTimer > 0) return;
  scanTimer = 0.25;
  lastPlayerPos.copy(playerPos);

  const nightOn = BAKE_NIGHT.value > 0.01;
  if (nightOn) dayDryTimer = 0;
  else dayDryTimer += Math.max(0.25, Math.min(dt, 4));

  const candidates = [];
  for (const [zone, entry] of zoneRegistry.entries()) {
    const inSc = isInScene(entry.root);
    if (inSc) entry.wasInScene = true;
    else if (entry.wasInScene) {
      entry.disposed = true;
      entry.gen++;
      unloadLightmap(entry);
      zoneRegistry.delete(zone);
      continue;
    }

    if (!entry.box || entry.box.isEmpty() || !entry._boxSettled) {
      entry.root.updateWorldMatrix(true, true);
      entry.box = new THREE.Box3().setFromObject(entry.root);
      if (inSc && !entry.box.isEmpty()) entry._boxSettled = true;
    }
    const dist = entry.box.isEmpty() ? Infinity : entry.box.distanceToPoint(playerPos);

    if ((entry.loaded || entry.loading) && dist > UNLOAD_DIST) {
      entry.gen++;
      unloadLightmap(entry);
      continue;
    }
    if (entry.loaded && entry.nightTex && !nightOn && dayDryTimer > NIGHT_UNLOAD_DELAY) {
      unloadNight(entry);
    }
    if (!entry.loading && !entry.missingLm && dist <= LOAD_DIST) {
      const needDay = !entry.loaded;
      const needNight = entry.loaded && nightOn && entry.lmMeta?.night && !entry.nightTex;
      if (needDay || needNight) candidates.push({ entry, dist, wantNight: nightOn });
    }
  }

  if (!candidates.length || inFlight >= MAX_CONCURRENT) return;
  candidates.sort((a, b) => a.dist - b.dist);
  for (const c of candidates) {
    if (inFlight >= MAX_CONCURRENT) break;
    loadZoneLightmap(c.entry, c.wantNight);
  }
}

export async function waitBakedIdle(timeoutMs = 15000) {
  const t0 = performance.now();
  while (performance.now() - t0 < timeoutMs) {
    const p = (typeof window !== 'undefined' && window.__island?.player?.pos) || (lastPlayerPos.x < 1e8 ? lastPlayerPos : null);
    if (p) {
      scanTimer = 0;
      updateBaked(0.25, p);
    }
    if (inFlight <= 0) {
      const nightOn = BAKE_NIGHT.value > 0.01;
      let hasMore = false;
      if (p) {
        for (const entry of zoneRegistry.values()) {
          if (entry.disposed || entry.loading || entry.missingLm || !isInScene(entry.root)) continue;
          if (!entry.box || entry.box.isEmpty()) {
            entry.root.updateMatrixWorld(true);
            entry.box = new THREE.Box3().setFromObject(entry.root);
          }
          const dist = entry.box.isEmpty() ? Infinity : entry.box.distanceToPoint(p);
          if (dist <= LOAD_DIST && (!entry.loaded || (nightOn && entry.lmMeta?.night && !entry.nightTex))) {
            hasMore = true;
            break;
          }
        }
      }
      if (!hasMore) break;
    }
    await new Promise(r => setTimeout(r, 40));
  }
}

export async function applyBaked(zone, root, { k = BAKE_K } = {}) {
  if (typeof location !== 'undefined' && /[?&]nobake\b/.test(location.search)) return { zone, applied: 0, skipped: 0, off: true };
  let meta = null, bin = null;
  try {
    const rj = await fetch(`/assets/baked/${zone}.json`);
    if (!rj.ok) return { zone, applied: 0, skipped: 0, missing: true };
    const rb = await fetch(`/assets/baked/${zone}.bin`);
    if (!rb.ok) return { zone, applied: 0, skipped: 0, missing: true };
    meta = await rj.json();
    bin = new Uint8Array(await rb.arrayBuffer());
  } catch {
    return { zone, applied: 0, skipped: 0, missing: true };
  }

  const prev = zoneRegistry.get(zone);
  if (prev) {
    prev.disposed = true;
    prev.gen++;
    unloadLightmap(prev);
    zoneRegistry.delete(zone);
  }

  let applied = 0, skipped = 0;
  const targets = bakeKeys(root);
  const meshes = [];
  if (!sliceStart || performance.now() - sliceStart > 16) sliceStart = performance.now();
  for (const { key, mesh } of targets) {
    if (performance.now() - sliceStart > 4) await nextFrame();
    const g = mesh.geometry, col = g.attributes.color;
    const origMat = mesh.userData._bakedOrigMat || (mesh.userData._bakedOrigMat = mesh.material);
    meshes.push({ key, mesh, origMat, hasUv: !!g.attributes.uv1 });
    if (done.has(g)) continue;
    const e = meta && meta.meshes[key];
    const aoOk = !!(e && bin && e.n === g.attributes.position.count && e.hash === geoHash(g) && e.off + e.n <= bin.length);
    if (!aoOk) { if (e) skipped++; continue; }
    const kk = meta.lm ? k * 0.382 : k;
    const c = col.array, isz = col.itemSize;
    for (let v = 0; v < e.n; v++) { const f = 1 - kk * (1 - bin[e.off + v] / 255); c[v * isz] *= f; c[v * isz + 1] *= f; c[v * isz + 2] *= f; }
    col.needsUpdate = true;
    done.add(g); applied++;
  }
  if (skipped) console.warn(`[baked] ${zone}: ${skipped} lưới đã đổi hình — chạy lại node tools/bake/run.mjs --zone=${zone}`);

  const noLm = typeof location !== 'undefined' && /[?&]nolm\b/.test(location.search);
  if (meta.lm && !noLm && meshes.length) {
    root.updateWorldMatrix(true, true);
    const entry = {
      zone, root, meta, meshes,
      box: new THREE.Box3().setFromObject(root),
      wasInScene: isInScene(root),
      _boxSettled: false,
      lmMeta: null, tex: null, nightTex: null,
      mats: new Map(), uvReady: false, loaded: false, loading: false, disposed: false, gen: 1,
    };
    zoneRegistry.set(zone, entry);
    // Nếu đang ở gần người chơi (vd. khu SPAWN lúc vào game hoặc khu vừa dựng ngay trước mặt), nạp ngay
    const p = typeof window !== 'undefined' && window.__island?.player?.pos;
    if (p && !entry.box.isEmpty() && entry.box.distanceToPoint(p) <= LOAD_DIST) {
      scanTimer = 0;
      updateBaked(0.25, p);
    }
  }

  const res = { zone, applied, skipped, lit: 0, lmActive: false, hasNight: false };
  bakedStats[zone] = res;
  return res;
}
