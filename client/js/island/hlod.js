// hlod.js — HLOD (Hierarchical Level of Detail) gộp cụm nhà / công trình xa thành 1 mesh proxy nhẹ (~15% tam giác, 1 draw call)
// Ưu tiên nạp file .hlod.glb đã nướng sẵn bằng Blender GPU (không dựng trên CPU khi tải trang); fallback CPU chỉ khi thiếu file.
// Chuyển mức ở ngưỡng ~110 m (68·φ) × lodScale với crossfade 262 ms (không nháy), ẩn hẳn sau sương mù (fogFar + 20 m).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { gradientMap, isOutlineMat, borrowFadeMat, releaseFadeMat, toonify } from './style.js';
import { getLodScale, CROSSFADE_S } from './models.js';

const HLOD_DIST_DEFAULT = 110;   // ≈ 68 * φ
const clusters = [];
const _m4 = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _c = new THREE.Color();
const _box = new THREE.Box3(), _sph = new THREE.Sphere();
const _managed = new WeakSet();

const draco = new DRACOLoader().setDecoderPath('/lib/three/examples/jsm/libs/draco/gltf/');
const hlodLoader = new GLTFLoader().setDRACOLoader(draco);
let hlodIdx = null;
const hlodIdxPromise = (typeof window !== 'undefined' && typeof fetch === 'function')
  ? fetch('/assets/models/hlod/hlod-index.json').then(r => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : {})).catch(() => ({}))
  : Promise.resolve({});
hlodIdxPromise.then(j => { hlodIdx = j || {}; });
export const hlodReady = hlodIdxPromise;
const pendingHlodLoads = new Set();
export function waitHlodLoads() { return Promise.all([...pendingHlodLoads]); }

export function isHlodManaged(o) { return _managed.has(o); }

// Lấy hình học thật của mesh (hỗ trợ cả mesh đã bị split.js tách thành _sp.kids)
function sourceGeo(m) {
  if (m.userData._sp && m.userData._sp.g) return m.userData._sp.g;
  return m.geometry;
}

// Gom + đơn giản hoá tam giác (vertex clustering theo ô + hướng pháp tuyến) → 1 BufferGeometry duy nhất
function buildProxyGeometry(meshes, cellStep) {
  const buckets = new Map();
  const posList = [], nrmList = [], colList = [], idxList = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3();

  const quantDir = (nx, ny, nz) => {
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    if (ax >= ay && ax >= az) return nx >= 0 ? 0 : 1;
    if (ay >= ax && ay >= az) return ny >= 0 ? 2 : 3;
    return nz >= 0 ? 4 : 5;
  };

  const getCell = (wx, wy, wz, nx, ny, nz, r, g, b) => {
    const ix = Math.round(wx / cellStep);
    const iy = Math.round(wy / cellStep);
    const iz = Math.round(wz / cellStep);
    const dir = quantDir(nx, ny, nz);
    const key = `${ix},${iy},${iz},${dir}`;
    let id = buckets.get(key);
    if (id === undefined) {
      id = posList.length / 3;
      buckets.set(key, id);
      posList.push(wx, wy, wz);
      nrmList.push(nx, ny, nz);
      colList.push(r, g, b);
    } else {
      const o3 = id * 3;
      posList[o3] = (posList[o3] + wx) * 0.5;
      posList[o3 + 1] = (posList[o3 + 1] + wy) * 0.5;
      posList[o3 + 2] = (posList[o3 + 2] + wz) * 0.5;
      nrmList[o3] += nx; nrmList[o3 + 1] += ny; nrmList[o3 + 2] += nz;
      colList[o3] = (colList[o3] + r) * 0.5;
      colList[o3 + 1] = (colList[o3 + 1] + g) * 0.5;
      colList[o3 + 2] = (colList[o3 + 2] + b) * 0.5;
    }
    return id;
  };

  for (const m of meshes) {
    const g = sourceGeo(m);
    if (!g || !g.attributes.position || g.attributes.position.count === 0) continue;
    m.updateWorldMatrix(true, false);
    _m4.copy(m.matrixWorld);
    _nm.getNormalMatrix(_m4);
    const pa = g.attributes.position;
    const na = g.attributes.normal;
    const ca = g.attributes.color;
    const ix = g.index;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    _c.set(mat && mat.color ? mat.color : 0xffffff);
    const count = ix ? ix.count : pa.count;
    const triCount = (count / 3) | 0;
    const mapped = new Int32Array(pa.count).fill(-1);

    const mapVert = vi => {
      if (mapped[vi] >= 0) return mapped[vi];
      p.fromBufferAttribute(pa, vi).applyMatrix4(_m4);
      if (na) n.fromBufferAttribute(na, vi).applyMatrix3(_nm).normalize();
      else n.set(0, 1, 0);
      const r = _c.r * (ca ? ca.getX(vi) : 1);
      const gg = _c.g * (ca ? ca.getY(vi) : 1);
      const b = _c.b * (ca ? ca.getZ(vi) : 1);
      return (mapped[vi] = getCell(p.x, p.y, p.z, n.x, n.y, n.z, r, gg, b));
    };

    for (let t = 0; t < triCount; t++) {
      const i0 = ix ? ix.getX(t * 3) : t * 3;
      const i1 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
      const a = mapVert(i0), b = mapVert(i1), c = mapVert(i2);
      if (a !== b && b !== c && a !== c) idxList.push(a, b, c);
    }
  }

  if (idxList.length < 3) return null;
  for (let i = 0; i < nrmList.length; i += 3) {
    const l = Math.hypot(nrmList[i], nrmList[i + 1], nrmList[i + 2]) || 1;
    nrmList[i] /= l; nrmList[i + 1] /= l; nrmList[i + 2] /= l;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posList, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrmList, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colList, 3));
  geo.setIndex(posList.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idxList, 1) : new THREE.Uint16BufferAttribute(idxList, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function removeClusterAt(idx) {
  const c = clusters[idx];
  finishClusterFade(c);
  if (c.proxy && c.proxy.parent) c.proxy.parent.remove(c.proxy);
  if (c.proxy && c.proxy.geometry) c.proxy.geometry.dispose();
  if (c.proxyMat) c.proxyMat.dispose();
  clusters.splice(idx, 1);
}

export function unregisterHlodCluster(name) {
  for (let i = clusters.length - 1; i >= 0; i--) {
    if (clusters[i].name === name) removeClusterAt(i);
  }
}

function attachProxyObj(entry, proxyObj, scene, source, initMs) {
  let proxyMesh = null;
  proxyObj.traverse(o => { if (!proxyMesh && o.isMesh) proxyMesh = o; });
  if (!proxyMesh) return;
  if (proxyObj !== proxyMesh) {
    proxyMesh.geometry.applyMatrix4(proxyMesh.matrixWorld);
  }
  const baseMat = new THREE.MeshToonMaterial({
    name: 'hlod-' + entry.name,
    color: 0xffffff,
    vertexColors: !!proxyMesh.geometry.attributes.color,
    map: proxyMesh.material?.map || null,
    gradientMap,
  });
  const proxy = new THREE.Mesh(proxyMesh.geometry, baseMat);
  proxy.name = 'hlod-' + entry.name;
  proxy.castShadow = false;
  proxy.receiveShadow = false;
  proxy.visible = entry.state === 1;
  proxy.matrixAutoUpdate = false;
  proxy.userData.noCollide = true;
  proxy.userData.noSplit = true;
  proxy.userData.isHlod = true;
  scene.add(proxy);
  entry.proxy = proxy;
  entry.proxyMat = baseMat;
  entry.proxyTris = ((proxy.geometry.index ? proxy.geometry.index.count : proxy.geometry.attributes.position.count) / 3) | 0;
  entry.source = source;
  entry.initMs = +initMs.toFixed(2);
}

/**
 * Đăng ký 1 cụm công trình vào hệ thống HLOD.
 * @param {string} name Tên cụm (vd. 'town-eastC', 'zone-zen', 'alley-buildings')
 * @param {THREE.Object3D|THREE.Object3D[]} target Root hoặc mảng mesh thuộc cụm
 * @param {{ scene: THREE.Scene, dist?: number, maxRadius?: number, minTris?: number }} opts
 */
export function registerHlodCluster(name, target, opts = {}) {
  const tStart = performance.now();
  const scene = opts.scene;
  if (!scene || !target) return null;
  unregisterHlodCluster(name);

  const list = Array.isArray(target) ? target : [target];
  const meshes = [];
  for (const root of list) {
    if (!root) continue;
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      if (o.userData.outline || o.userData.shadowOnly || o.userData.isHlod || isOutlineMat(o.material)) return;
      if (/^(ground|seafloor|ocean|sky|water)/i.test(o.name)) return;
      const g = sourceGeo(o);
      if (!g || !g.attributes.position) return;
      meshes.push(o);
    });
  }
  if (!meshes.length) return null;

  for (const m of meshes) _managed.add(m);
  const entry = {
    name,
    meshes,
    origMats: meshes.map(m => m.material),
    origVis: meshes.map(m => m.visible),
    proxy: null,
    proxyMat: null,
    center: new THREE.Vector3(),
    radius: 0,
    dist: opts.dist || HLOD_DIST_DEFAULT,
    origTris: 0,
    proxyTris: 0,
    state: 0, // 0: chi tiết, 1: HLOD proxy, 2: ẩn sau sương
    fade: null,
    source: 'pending',
    initMs: +(performance.now() - tStart).toFixed(2),
  };

  const setupCpuFallback = () => {
    const t0 = performance.now();
    _box.makeEmpty();
    let origTris = 0;
    for (const m of meshes) {
      m.updateWorldMatrix(true, false);
      const g = sourceGeo(m);
      if (!g.boundingBox) g.computeBoundingBox();
      _box.union(g.boundingBox.clone().applyMatrix4(m.matrixWorld));
      origTris += ((g.index ? g.index.count : g.attributes.position.count) / 3) | 0;
    }
    if (_box.isEmpty() || origTris < (opts.minTris || 250)) { unregisterHlodCluster(name); return; }
    _box.getBoundingSphere(_sph);
    const maxR = opts.maxRadius || 125;
    if (_sph.radius > maxR) { unregisterHlodCluster(name); return; }
    const step = opts.cellStep || Math.max(0.85, Math.min(2.618, _sph.radius / 21));
    const geo = buildProxyGeometry(meshes, step);
    if (!geo) { unregisterHlodCluster(name); return; }
    entry.center.copy(_sph.center);
    entry.radius = _sph.radius;
    entry.origTris = origTris;
    const baseMat = new THREE.MeshToonMaterial({ name: 'hlod-' + name, color: 0xffffff, vertexColors: true, gradientMap });
    const proxy = new THREE.Mesh(geo, baseMat);
    proxy.name = 'hlod-' + name;
    proxy.castShadow = false;
    proxy.receiveShadow = false;
    proxy.visible = entry.state === 1;
    proxy.matrixAutoUpdate = false;
    proxy.userData.noCollide = true;
    proxy.userData.noSplit = true;
    proxy.userData.isHlod = true;
    scene.add(proxy);
    entry.proxy = proxy;
    entry.proxyMat = baseMat;
    entry.proxyTris = ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) | 0;
    entry.source = 'cpu-fallback';
    entry.initMs = +(performance.now() - t0).toFixed(2);
  };

  const initFromIndex = (idx) => {
    const meta = idx && idx[name];
    if (!meta || !meta.file) { setupCpuFallback(); return; }
    entry.center.set(meta.center[0], meta.center[1], meta.center[2]);
    entry.radius = meta.radius;
    entry.origTris = meta.origTris || 0;
    entry.proxyTris = meta.proxyTris || 0;
    entry.source = 'glb-blender';
    const p = new Promise(resolve => {
      const tL = performance.now();
      hlodLoader.load(`/assets/models/hlod/${meta.file}`, gltf => {
        if (!clusters.includes(entry)) { resolve(); return; }
        const tCpu = performance.now();
        toonify(gltf.scene);
        gltf.scene.updateMatrixWorld(true);
        entry.fetchMs = +(tCpu - tL).toFixed(1);
        attachProxyObj(entry, gltf.scene, scene, 'glb-blender', performance.now() - tCpu);
        resolve();
      }, undefined, () => {
        if (clusters.includes(entry)) setupCpuFallback();
        resolve();
      });
    });
    pendingHlodLoads.add(p);
    p.finally(() => pendingHlodLoads.delete(p));
  };

  clusters.push(entry);
  if (hlodIdx) initFromIndex(hlodIdx);
  else {
    const p = hlodIdxPromise.then(idx => {
      if (clusters.includes(entry)) initFromIndex(idx);
    });
    pendingHlodLoads.add(p);
    p.finally(() => pendingHlodLoads.delete(p));
  }
  return entry;
}

function setMeshMat(m, mat) {
  m.material = mat;
  if (m.userData._sp && m.userData._sp.kids) {
    for (const k of m.userData._sp.kids) k.material = mat;
  }
}

function finishClusterFade(c) {
  if (!c.fade) return;
  const f = c.fade;
  for (let i = 0; i < c.meshes.length; i++) setMeshMat(c.meshes[i], c.origMats[i]);
  if (c.proxy) c.proxy.material = c.proxyMat;
  for (const e of f.entries) releaseFadeMat(e);
  const showDetail = c.state === 0;
  const showProxy = c.state === 1;
  for (let i = 0; i < c.meshes.length; i++) c.meshes[i].visible = showDetail ? c.origVis[i] : false;
  if (c.proxy) c.proxy.visible = showProxy;
  c.fade = null;
}

export function updateHlod(camPos, dt = 0.016, fogFar = 300) {
  if (!clusters.length) return;
  const s = getLodScale();
  const cullFar = fogFar + 20;
  for (let i = clusters.length - 1; i >= 0; i--) {
    const c = clusters[i];
    if (!c.meshes.some(m => m.parent)) { removeClusterAt(i); continue; }
    if (!c.proxy) continue;
    if (c.fade) {
      c.fade.t = Math.min(1, c.fade.t + dt / CROSSFADE_S);
      const t = c.fade.t;
      for (const e of c.fade.outE) e.u.uLodFade.value = 1 - t;
      for (const e of c.fade.inE) e.u.uLodFade.value = t;
      if (t >= 1) finishClusterFade(c);
    }

    const d = Math.max(0, c.center.distanceTo(camPos) - c.radius);
    const hlodD = c.dist * s;
    const hys = c.state === 1 ? 8 : 0;
    let target = 0;
    if (d >= cullFar) target = 2;
    else if (d >= hlodD - hys) target = 1;

    if (target === c.state) continue;
    const prev = c.state;
    c.state = target;
    finishClusterFade(c);

    // Chuyển giữa chi tiết (0) và HLOD proxy (1) dùng crossfade 262 ms không nháy
    if ((prev === 0 && target === 1) || (prev === 1 && target === 0)) {
      const entries = [], inE = [], outE = [];
      const toProxy = target === 1;
      for (let k = 0; k < c.meshes.length; k++) c.meshes[k].visible = c.origVis[k];
      c.proxy.visible = true;

      const pEntry = borrowFadeMat(c.proxyMat, toProxy ? 1 : -1);
      if (pEntry) {
        c.proxy.material = pEntry.mat;
        entries.push(pEntry);
        (toProxy ? inE : outE).push(pEntry);
      }
      for (let k = 0; k < c.meshes.length; k++) {
        if (!c.origVis[k]) continue;
        const bm = c.origMats[k];
        if (!bm || Array.isArray(bm)) continue;
        const me = borrowFadeMat(bm, toProxy ? -1 : 1);
        if (me) {
          setMeshMat(c.meshes[k], me.mat);
          entries.push(me);
          (toProxy ? outE : inE).push(me);
        }
      }
      c.fade = { t: 0, entries, inE, outE };
    } else {
      for (let k = 0; k < c.meshes.length; k++) c.meshes[k].visible = (target === 0) ? c.origVis[k] : false;
      c.proxy.visible = (target === 1);
    }
  }
}

export function _getHlodClusters() { return clusters; }

export function hlodStats() {
  return clusters.map(c => ({
    name: c.name,
    state: c.state,
    source: c.source,
    initMs: c.initMs,
    meshes: c.meshes.length,
    origTris: c.origTris,
    proxyTris: c.proxyTris,
    radius: Math.round(c.radius),
  }));
}
