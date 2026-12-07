// models.js — Nạp model Blender (.glb) từ client/assets/models/ bằng GLTFLoader (+ Draco, Meshopt).
// LOD 3 mức theo φ (26 / 68 / 178 m) + crossfade 262 ms không nháy (Bayer 4×4 dither) + normalMap từ LOD0.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonify, gradientMap, borrowFadeMat, releaseFadeMat } from './style.js';
import { texPlugin } from './gltf-tex.js';

const draco = new DRACOLoader().setDecoderPath('/lib/three/examples/jsm/libs/draco/gltf/');
const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).register(texPlugin);
const cache = new Map();
const share = r => { if (r) r.traverse(o => { if (o.geometry) o.geometry.userData.shared = true; for (const m of [].concat(o.material || [])) if (m) for (const k in m) { const t = m[k]; if (t && t.isTexture) t.userData.shared = true; } }); return r; };

// Khoảng cách LOD theo φ: 26 / 68 / 178 m (10·φ², 10·φ⁴, 10·φ⁶) · thời gian crossfade 262 ms (1000/φ³)
export const LOD_DISTS = [0, 26, 68, 178];
export const CROSSFADE_S = 0.262;
let lodScale = 1;
const lodIdxPromise = (typeof window !== 'undefined' && typeof fetch === 'function')
  ? fetch('/assets/models/lod-index.json').then(r => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : {})).catch(() => ({}))
  : Promise.resolve({});
let lodIdx = null;
lodIdxPromise.then(j => { lodIdx = j || {}; });
export const lodReady = lodIdxPromise;
export function hasLod(name, lvl = 1) { return !!(lodIdx && lodIdx[name] && lodIdx[name][lvl] > 0); }
export function getLodScale() { return lodScale; }

const activeLods = new Set();   // WeakRef<THREE.LOD>
const instLodList = [];
let instLodCur = 0, instLodDirty = false;
const _lodV = new THREE.Vector3(), _lodB = new THREE.Box3(), _lodS = new THREE.Sphere(), _lodC = new THREE.Color();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();

export function setLodScale(s) {
  const next = Math.max(0.25, Number(s) || 1);
  if (Math.abs(next - lodScale) < 1e-3) return;
  lodScale = next;
  instLodDirty = true;
  for (const ref of activeLods) {
    const lod = ref.deref();
    if (!lod) { activeLods.delete(ref); continue; }
    const bd = lod.userData._lodBase;
    if (!bd) continue;
    for (let i = 1; i < lod.levels.length && i < bd.length; i++) lod.levels[i].distance = bd[i] * lodScale;
  }
}

function loadRaw(name) {
  if (!cache.has(name)) cache.set(name, new Promise(res => loader.load(`/assets/models/${name}.glb`, g => res(share(toonify(g.scene))), undefined, e => { console.warn('Thiếu model', name, e?.message); res(null); })));
  return cache.get(name);
}

// Áp/gỡ vật liệu crossfade cho mọi Mesh bên dưới 1 cấp LOD
function applyFadeToSubtree(root, sign, origMap, borrowed) {
  if (!root) return;
  root.traverse(o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    let base = origMap.get(o);
    if (!base) { base = o.material; origMap.set(o, base); }
    const entry = borrowFadeMat(base, sign);
    if (entry) { o.material = entry.mat; borrowed.push(entry); }
  });
}

function restoreSubtreeMats(root, origMap) {
  if (!root) return;
  root.traverse(o => {
    if (!o.isMesh) return;
    const base = origMap.get(o);
    if (base) o.material = base;
  });
}

function updateFadeLOD(camera) {
  const levels = this.levels;
  const n = levels.length;
  if (!n) return;
  _v1.setFromMatrixPosition(camera.matrixWorld);
  _v2.setFromMatrixPosition(this.matrixWorld);
  const sc = this.getWorldScale(_lodV);
  const dist = _v1.distanceTo(_v2) / Math.max(1e-4, Math.max(sc.x, sc.y, sc.z));

  const st = this.userData._cf;
  let target = 0;
  const curIdx = st.cur >= 0 ? st.cur : 0;
  for (let i = 1; i < n; i++) {
    let d = levels[i].distance;
    if (i <= curIdx) d -= d * (levels[i].hysteresis || 0);
    if (dist >= d) target = i;
    else break;
  }

  const now = performance.now();
  if (!st.init) {
    st.init = true;
    st.cur = target;
    st.prev = -1;
    st.t = 1;
    st.lastMs = now;
    for (let i = 0; i < n; i++) levels[i].object.visible = (i === target);
    return;
  }

  if (target !== st.cur) {
    if (st.t < 1) {
      if (st.prev >= 0) {
        restoreSubtreeMats(levels[st.prev].object, st.orig);
        levels[st.prev].object.visible = false;
      }
      restoreSubtreeMats(levels[st.cur].object, st.orig);
      for (const e of st.inEntries) releaseFadeMat(e);
      for (const e of st.outEntries) releaseFadeMat(e);
      st.inEntries.length = 0;
      st.outEntries.length = 0;
    }
    st.prev = st.cur;
    st.cur = target;
    st.t = 0;
    st.lastMs = now;
    levels[st.prev].object.visible = true;
    levels[st.cur].object.visible = true;
    applyFadeToSubtree(levels[st.prev].object, -1, st.orig, st.outEntries);
    applyFadeToSubtree(levels[st.cur].object, 1, st.orig, st.inEntries);
  }

  if (st.t < 1) {
    const dt = Math.max(0.001, (now - st.lastMs) * 0.001);
    st.lastMs = now;
    st.t = Math.min(1, st.t + dt / CROSSFADE_S);
    const fadeOut = 1 - st.t;
    for (const e of st.outEntries) e.u.uLodFade.value = fadeOut;
    for (const e of st.inEntries) e.u.uLodFade.value = st.t;
    if (st.t >= 1) {
      if (st.prev >= 0) {
        restoreSubtreeMats(levels[st.prev].object, st.orig);
        levels[st.prev].object.visible = false;
      }
      restoreSubtreeMats(levels[st.cur].object, st.orig);
      for (const e of st.inEntries) releaseFadeMat(e);
      for (const e of st.outEntries) releaseFadeMat(e);
      st.inEntries.length = 0;
      st.outEntries.length = 0;
      st.prev = -1;
    }
  }
}

// Nạp 1 model (có cache). Trả về THREE.LOD (26 / 68 / 178 m × hệ số chất lượng, crossfade 262 ms) nếu có bản LOD1/LOD2.
export async function loadModel(name, opts) {
  if (opts && opts.lod === false) {
    const m = await loadRaw(name);
    return m && m.clone();
  }
  await lodIdxPromise;
  const h1 = hasLod(name, 1), h2 = hasLod(name, 2);
  if (!h1 && !h2) {
    const m = await loadRaw(name);
    return m && m.clone();
  }
  const [r0, r1, r2] = await Promise.all([loadRaw(name), h1 ? loadRaw(name + '.lod1') : null, h2 ? loadRaw(name + '.lod2') : null]);
  if (!r0) return null;
  const m0 = r0.clone();
  if (!r1 && !r2) return m0;
  const lod = new THREE.LOD();
  lod.name = 'lod-' + name;
  m0.userData._lod0 = lod;
  lod.addLevel(m0, 0, 0.1);
  const bd = [0];
  if (r1) {
    const m1 = r1.clone(); m1.visible = false;
    m1.traverse(o => { if (o.isMesh) o.userData.noCollide = true; });
    lod.addLevel(m1, LOD_DISTS[1] * lodScale, 0.1); bd.push(LOD_DISTS[1]);
  }
  if (r2) {
    const m2 = r2.clone(); m2.visible = false;
    m2.traverse(o => { if (o.isMesh) { o.userData.noCollide = true; o.castShadow = false; } });
    lod.addLevel(m2, LOD_DISTS[2] * lodScale, 0.1); bd.push(LOD_DISTS[2]);
  }
  _lodB.setFromObject(m0);
  const rad = _lodB.isEmpty() ? 1 : _lodB.getBoundingSphere(_lodS).radius;
  if (rad < 4) {
    const empty = new THREE.Object3D(); empty.visible = false;
    lod.addLevel(empty, LOD_DISTS[3] * lodScale, 0.1); bd.push(LOD_DISTS[3]);
  }
  lod.userData._lodBase = bd;
  lod.userData._cf = { init: false, cur: -1, prev: -1, t: 1, lastMs: 0, orig: new WeakMap(), inEntries: [], outEntries: [] };
  lod.update = updateFadeLOD;
  if (typeof WeakRef !== 'undefined') activeLods.add(new WeakRef(lod));
  return lod;
}

function fillInstLod(im, indices, origArr, origCols) {
  const n = indices.length;
  im.count = n;
  if (!n) return;
  const dst = im.instanceMatrix.array;
  for (let i = 0; i < n; i++) {
    const s = indices[i] * 16, d = i * 16;
    for (let k = 0; k < 16; k++) dst[d + k] = origArr[s + k];
  }
  im.instanceMatrix.needsUpdate = true;
  if (origCols) {
    for (let i = 0; i < n; i++) {
      const s = indices[i] * 3;
      _lodC.setRGB(origCols[s], origCols[s + 1], origCols[s + 2]);
      im.setColorAt(i, _lodC);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  im.computeBoundingSphere();
}

function finishInstFade(e) {
  if (!e.fade) return;
  const f = e.fade;
  if (f.outIm) { f.outIm.count = 0; f.outIm.material = f.outBase; }
  if (f.inIm) { f.inIm.material = f.inBase; }
  releaseFadeMat(f.outEntry);
  releaseFadeMat(f.inEntry);
  e.fade = null;
}

function stepInstFade(e, dt) {
  if (!e.fade) return false;
  const f = e.fade;
  f.t = Math.min(1, f.t + dt / CROSSFADE_S);
  if (f.outEntry) f.outEntry.u.uLodFade.value = 1 - f.t;
  if (f.inEntry) f.inEntry.u.uLodFade.value = f.t;
  if (f.t >= 1) { finishInstFade(e); return false; }
  return true;
}

function updateInstLodItem(e, camPos, force, dt) {
  const { im0, im1, im2, mats, pos, count, maxR, cx, cy, cz, groupR } = e;
  if (!im0.parent) { finishInstFade(e); return false; }
  if (im0.instanceMatrix.usage === THREE.DynamicDrawUsage) {
    finishInstFade(e);
    if (im0.count !== count) { fillInstLod(im0, Array.from({ length: count }, (_, i) => i), mats, e.colors); }
    if (im1) im1.count = 0;
    if (im2) im2.count = 0;
    return false;
  }
  if (!e.init) {
    e.init = true;
    e.baseMat = im0.material.userData?.twinOf || im0.material;
    if (im0.instanceColor) e.colors = im0.instanceColor.array.slice();
    const syncM = m => { if (!m) return; m.material = im0.material; m.receiveShadow = im0.receiveShadow; };
    syncM(im1); syncM(im2);
    if (im1) im1.castShadow = im0.castShadow;
  } else if (!e.fade) {
    const curBase = im0.material.userData?.twinOf || im0.material;
    if (curBase !== e.baseMat) {
      e.baseMat = curBase;
      if (im1) im1.material = curBase;
      if (im2) im2.material = curBase;
    }
    if (im1 && im1.castShadow !== im0.castShadow) im1.castShadow = im0.castShadow;
  }

  if (e.fade) stepInstFade(e, dt);

  const s = lodScale, d1 = LOD_DISTS[1] * s, d2 = LOD_DISTS[2] * s, d3 = maxR < 4 ? LOD_DISTS[3] * s : 1e9;
  const d1_2 = d1 * d1, d2_2 = d2 * d2, d3_2 = d3 * d3;
  const dCenter = Math.hypot(cx - camPos.x, cy - camPos.y, cz - camPos.z);

  let single = -1;
  if (dCenter + groupR < d1) single = 0;
  else if (dCenter - groupR >= d1 && dCenter + groupR < d2) single = im1 ? 1 : 0;
  else if (dCenter - groupR >= d2 && dCenter + groupR < d3) single = im2 ? 2 : (im1 ? 1 : 0);
  else if (dCenter - groupR >= d3) single = 3;

  const b0 = [], b1 = [], b2 = [];
  let changed = force || e.lastS !== s;
  if (single >= 0) {
    if (e.lastSingle !== single || changed) {
      const prevSingle = e.lastSingle;
      changed = true;
      e.lastSingle = single;
      const all = single === 3 ? [] : Array.from({ length: count }, (_, i) => i);
      if (single === 0) b0.push(...all);
      else if (single === 1) b1.push(...all);
      else if (single === 2) b2.push(...all);
      for (let i = 0; i < count; i++) e.lastB[i] = single;

      // Crossfade 262 ms khi cả ô chuyển giữa 2 mức LOD
      if (!force && prevSingle >= 0 && prevSingle !== single && prevSingle < 3) {
        finishInstFade(e);
        const byLvl = [im0, im1, im2];
        const outIm = byLvl[prevSingle], inIm = single < 3 ? byLvl[single] : null;
        if (outIm && outIm.count > 0 && inIm !== outIm) {
          const outBase = outIm.material, inBase = inIm ? inIm.material : null;
          const outEntry = borrowFadeMat(outBase, -1), inEntry = inIm ? borrowFadeMat(inBase, 1) : null;
          if (outEntry) outIm.material = outEntry.mat;
          if (inIm) {
            fillInstLod(inIm, all, mats, e.colors);
            if (inEntry) inIm.material = inEntry.mat;
          }
          e.lastS = s;
          e.fade = { t: 0, outIm, outBase, outEntry, inIm, inBase, inEntry };
          return true;
        }
      }
    }
  } else {
    finishInstFade(e);
    e.lastSingle = -1;
    for (let i = 0; i < count; i++) {
      const dx = pos[i * 3] - camPos.x, dy = pos[i * 3 + 1] - camPos.y, dz = pos[i * 3 + 2] - camPos.z;
      const dq = dx * dx + dy * dy + dz * dz;
      let b = dq < d1_2 ? 0 : dq < d2_2 ? (im1 ? 1 : 0) : dq < d3_2 ? (im2 ? 2 : (im1 ? 1 : 0)) : 3;
      if (e.lastB[i] !== b) { changed = true; e.lastB[i] = b; }
      if (b === 0) b0.push(i);
      else if (b === 1) b1.push(i);
      else if (b === 2) b2.push(i);
    }
  }
  if (!changed) return true;
  finishInstFade(e);
  e.lastS = s;
  fillInstLod(im0, b0, mats, e.colors);
  if (im1) fillInstLod(im1, b1, mats, e.colors);
  if (im2) fillInstLod(im2, b2, mats, e.colors);
  return true;
}

export function updateLods(camPos, force = false, dt = 0.05) {
  if (!instLodList.length) return;
  if (instLodDirty) { force = true; instLodDirty = false; }
  // Bước crossfade 262 ms mỗi khung cho các ô đang chuyển
  for (let i = 0; i < instLodList.length; i++) {
    if (instLodList[i].fade) stepInstFade(instLodList[i], dt);
  }
  const n = force ? instLodList.length : Math.min(instLodList.length, Math.max(4, Math.ceil(instLodList.length / 4)));
  for (let k = 0; k < n && instLodList.length; k++) {
    if (instLodCur >= instLodList.length) instLodCur = 0;
    const e = instLodList[instLodCur];
    if (!updateInstLodItem(e, camPos, force, dt)) {
      instLodList[instLodCur] = instLodList[instLodList.length - 1];
      instLodList.pop();
    } else {
      instLodCur++;
    }
  }
}

export async function scatterModel(scene, name, transforms, cell = 0, opts = {}) {
  if (!transforms.length) return [];
  await lodIdxPromise;
  const allOrigin = transforms.every(t => t[0] === 0 && t[1] === 0 && t[2] === 0);
  const useLod = !opts.noLod && !allOrigin && (hasLod(name, 1) || hasLod(name, 2));
  const [src0, src1, src2] = await Promise.all([
    loadRaw(name),
    useLod && hasLod(name, 1) ? loadRaw(name + '.lod1') : null,
    useLod && hasLod(name, 2) ? loadRaw(name + '.lod2') : null,
  ]);
  if (!src0) return [];
  const collect = s => { s.updateMatrixWorld(true); const p = []; s.traverse(m => { if (m.isMesh) p.push(m); }); return p; };
  const parts0 = bakeParts(name, collect(src0));
  const p1Raw = src1 ? bakeParts(name + '.lod1', collect(src1)) : null;
  const p2Raw = src2 ? bakeParts(name + '.lod2', collect(src2)) : null;
  const parts1 = p1Raw && p1Raw.length === parts0.length ? p1Raw : null;
  const parts2 = p2Raw && p2Raw.length === parts0.length ? p2Raw : null;

  const groups = new Map();
  for (const t of transforms) { const k = cell ? Math.floor(t[0] / cell) + ',' + Math.floor(t[2] / cell) : 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
  const out = [], o = new THREE.Object3D();
  for (let pi = 0; pi < parts0.length; pi++) {
    const mesh0 = parts0[pi], mesh1 = parts1?.[pi] || null, mesh2 = parts2?.[pi] || null;
    if (!mesh0.geometry.boundingSphere) mesh0.geometry.computeBoundingSphere();
    const r0 = mesh0.geometry.boundingSphere.radius * mesh0.matrixWorld.getMaxScaleOnAxis();
    for (const list of groups.values()) {
      const im0 = new THREE.InstancedMesh(mesh0.geometry, mesh0.material, list.length);
      let sMax = 0, cx = 0, cy = 0, cz = 0;
      const pos = (mesh1 || mesh2) ? new Float32Array(list.length * 3) : null;
      list.forEach(([x, y, z, s, ry], i) => {
        o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix();
        im0.setMatrixAt(i, o.matrix.clone().multiply(mesh0.matrixWorld));
        sMax = Math.max(sMax, s);
        if (pos) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; cx += x; cy += y; cz += z; }
      });
      const maxR = r0 * sMax;
      im0.castShadow = im0.receiveShadow = true; im0.userData.itemR = maxR; im0.computeBoundingSphere(); im0.name = 'scatter-' + name;
      scene.add(im0); out.push(im0);

      if (mesh1 || mesh2) {
        cx /= list.length; cy /= list.length; cz /= list.length;
        let groupR = 0;
        for (let i = 0; i < list.length; i++) groupR = Math.max(groupR, Math.hypot(pos[i * 3] - cx, pos[i * 3 + 1] - cy, pos[i * 3 + 2] - cz) + maxR);
        im0.userData._lodAll = { count: list.length, matrix: im0.instanceMatrix.clone() };
        const mkSub = (mesh, suf, sh) => {
          if (!mesh) return null;
          const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
          im.count = 0; im.castShadow = sh; im.receiveShadow = true;
          im.userData.itemR = maxR; im.userData.noCollide = true; im.name = 'scatter-' + name + suf;
          im0.add(im); return im;
        };
        const im1 = mkSub(mesh1, '-lod1', true);
        const im2 = mkSub(mesh2, '-lod2', false);
        instLodList.push({
          im0, im1, im2, mats: im0.instanceMatrix.array.slice(), pos, count: list.length, maxR,
          cx, cy, cz, groupR, init: false, baseMat: im0.material, colors: null,
          lastB: new Uint8Array(list.length), lastSingle: 0, lastS: lodScale, fade: null,
        });
      }
    }
  }
  return out;
}

// Gộp mọi phần của model không texture thành 1 lưới màu đỉnh (giữ normalMap dùng chung nếu có)
const baked = new Map();
function bakeParts(name, parts) {
  if (parts.length < 2) return parts;
  if (baked.has(name)) return baked.get(name);
  const m0 = parts[0].material;
  const ok = parts.every(p => {
    const m = p.material;
    return !Array.isArray(m) && m.isMeshToonMaterial && !m.map && m.normalMap === m0.normalMap && !m.transparent && !m.alphaTest && m.side === m0.side && (!m.emissive || m.emissive.getHex() === 0) && p.geometry.attributes.position;
  });
  if (!ok) { baked.set(name, parts); return parts; }
  const nrm = m0.normalMap || null;
  const uvAttrName = nrm ? (nrm.channel === 1 ? 'uv1' : 'uv') : null;
  if (nrm && !parts.every(p => p.geometry.attributes[uvAttrName])) { baked.set(name, parts); return parts; }
  let nV = 0, nI = 0; for (const p of parts) { const g = p.geometry; nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nV * 3), N = new Float32Array(nV * 3), C = new Float32Array(nV * 3), U = nrm ? new Float32Array(nV * 2) : null, I = new Uint32Array(nI), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const p of parts) {
    const g = p.geometry, pa = g.attributes.position, na = g.attributes.normal, ca = g.attributes.color, ua = uvAttrName ? g.attributes[uvAttrName] : null, col = p.material.color;
    p.updateWorldMatrix(true, false); nm.getNormalMatrix(p.matrixWorld);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(p.matrixWorld); P.set([v.x, v.y, v.z], (vo + i) * 3);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], (vo + i) * 3); }
      C.set(ca ? [col.r * ca.getX(i), col.g * ca.getY(i), col.b * ca.getZ(i)] : [col.r, col.g, col.b], (vo + i) * 3);
      if (U && ua) { U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) I[io + i] = i + vo;
    vo += pa.count; io += g.index ? g.index.count : pa.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (U) geo.setAttribute(uvAttrName, new THREE.BufferAttribute(U, 2));
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  if (parts.some(p => !p.geometry.attributes.normal)) geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const matOpts = { name: 'baked-' + name, color: 0xffffff, vertexColors: true, gradientMap, side: m0.side };
  if (nrm) { matOpts.normalMap = nrm; matOpts.normalScale = m0.normalScale ? m0.normalScale.clone() : new THREE.Vector2(1, 1); }
  const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial(matOpts));
  mesh.geometry.userData.shared = true; const out = [mesh]; baked.set(name, out); return out;
}

function mergeSkinned(root) {
  const groups = new Map();
  root.traverse(o => { if (o.isSkinnedMesh && !o.material.map && !Object.keys(o.geometry.morphAttributes).length) { const k = o.parent.uuid + o.skeleton.bones.map(b => b.uuid).join(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
  const conv = (a, T) => { const n = a.count * a.itemSize, arr = new T(n); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) arr[i * a.itemSize + j] = a.getComponent(i, j); return new THREE.BufferAttribute(arr, a.itemSize); };
  for (const list of groups.values()) {
    const m0 = list[0]; if (list.length < 2 || list.some(m => !m.bindMatrix.equals(m0.bindMatrix) || !m.matrix.equals(m0.matrix) || m.material.side !== m0.material.side)) continue;
    const geos = list.map(m => {
      const g = m.geometry, A = g.attributes, n = A.position.count, c = new Float32Array(n * 3), mc = m.material.color, ca = A.color, out = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) { c[i * 3] = mc.r * (ca ? ca.getX(i) : 1); c[i * 3 + 1] = mc.g * (ca ? ca.getY(i) : 1); c[i * 3 + 2] = mc.b * (ca ? ca.getZ(i) : 1); }
      out.setAttribute('position', conv(A.position, Float32Array)); out.setAttribute('normal', conv(A.normal, Float32Array)); out.setAttribute('color', new THREE.BufferAttribute(c, 3));
      out.setAttribute('skinIndex', conv(A.skinIndex, Uint16Array)); out.setAttribute('skinWeight', conv(A.skinWeight, Float32Array));
      out.setIndex(g.index ? Array.from(g.index.array) : [...Array(n).keys()]); return out;
    });
    const geo = mergeGeometries(geos); if (!geo) continue; geo.computeBoundingSphere();
    const sm = new THREE.SkinnedMesh(geo, new THREE.MeshToonMaterial({ name: 'merged-' + m0.name, vertexColors: true, gradientMap, side: m0.material.side }));
    sm.name = m0.name; sm.position.copy(m0.position); sm.quaternion.copy(m0.quaternion); sm.scale.copy(m0.scale); sm.bind(m0.skeleton, m0.bindMatrix);
    sm.castShadow = m0.castShadow; sm.receiveShadow = m0.receiveShadow; m0.parent.add(sm); for (const m of list) m.parent.remove(m);
  }
}

const animCache = new Map();
export function loadAnimated(name, merge = false) {
  if (!animCache.has(name)) animCache.set(name, new Promise(res => loader.load(`/assets/models/${name}.glb`, g => { toonify(g.scene); if (merge) mergeSkinned(g.scene); share(g.scene); res(g); }, undefined, e => { console.warn('Thiếu model', name, e?.message); res(null); })));
  return animCache.get(name).then(g => {
    if (!g) return null;
    const scene = cloneSkinned(g.scene); scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    return { scene, animations: g.animations };
  });
}

export function animCtl(mixer, actions) {
  let cur = null, mixing = false; const tg = new Map(), live = [];
  return {
    get current() { return cur; },
    play(n, fade = 0.2, once = false) {
      const a = actions[n]; if (!a || (a === cur && !mixing)) return a;
      if (mixing) {
        mixing = false; for (const b of mixer._actions.slice(0, mixer._nActiveActions)) if (b !== a && b !== cur) b.fadeOut(fade);
        if (a === cur) { const w = a.getEffectiveWeight(); a.setEffectiveWeight(1)._scheduleFading(fade, w, 1); return a; }
      }
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
      if (cur) a.crossFadeFrom(cur, fade, false); a.play(); cur = a; return a;
    },
    blend(list, fade, dt) {
      tg.clear(); let best = null, bw = -1;
      for (const [n, w, ts] of list) { const a = actions[n]; if (!a) continue; tg.set(a, w); if (ts != null) a.timeScale = ts; if (w > bw) { bw = w; best = a; }
        if (!a.isScheduled() && w > 0) { a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.setEffectiveWeight(0); a.play(); } }
      if (!best) return null;
      live.length = 0; for (const a of mixer._actions.slice(0, mixer._nActiveActions)) live.push(a);
      const k = dt / Math.max(1e-3, fade); let sum = 0;
      for (const a of live) { const c = a.getEffectiveWeight(), t = tg.get(a) || 0; a._bw = c < t ? Math.min(t, c + k) : Math.max(t, c - k); sum += a._bw; }
      for (const a of live) { if (a._bw <= 1e-3 && !tg.get(a)) { a.stop(); continue; } a.setEffectiveWeight(sum > 0 ? a._bw / sum : 0); }
      mixing = true; cur = best; return best;
    },
  };
}
export function animator(scene, clips, rename = n => n) {
  const mixer = new THREE.AnimationMixer(scene), actions = {};
  for (const c of clips) actions[rename(c.name)] = mixer.clipAction(c);
  const ctl = animCtl(mixer, actions);
  return {
    mixer, actions,
    has: n => !!actions[n],
    play: ctl.play, blend: ctl.blend,
    get current() { return ctl.current; },
    update: dt => mixer.update(dt),
  };
}
