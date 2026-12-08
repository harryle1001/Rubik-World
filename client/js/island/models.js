// models.js — Nạp model Blender (.glb) từ client/assets/models/ qua Web Worker (+ Draco, Meshopt, KTX2) và quản lý LRU cache.
// Quy trình làm model: xem docs/blender-glb.md
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonify, gradientMap } from './style.js';
import { createWorkerPool } from './streaming/worker-pool.js';

const workerPool = createWorkerPool();
const cache = new Map();
const lru = new Map(); // name -> lastUsedMs
const PINNED_RE = /^(hero-|student-|kit\/)/;

export function initModelLoaders(renderer) { workerPool.init(renderer); }
export function getWorkerPool() { return workerPool; }
export function loadKTX2(url, opts) { return workerPool.loadKTX2(url, opts); }

// lưới trong bộ đệm model dùng chung mọi bản sao → đánh dấu: dỡ khu / thoát mini game không dispose (free.js, mg/host.js)
const share = r => { if (r) r.traverse(o => { if (o.geometry) o.geometry.userData.shared = true; for (const m of [].concat(o.material || [])) if (m) for (const k in m) { const t = m[k]; if (t && t.isTexture) t.userData.shared = true; } }); return r; };

// Nạp 1 model (có cache + Web Worker). Trả về scene của model đã chuyển sang vật liệu toon, hoặc null nếu thiếu file.
export function loadModel(name, opts = {}) {
  lru.set(name, performance.now());
  if (!cache.has(name)) {
    const url = `/assets/models/${name}.glb`;
    const p = workerPool.loadGLB(url, opts)
      .then(({ gltf }) => share(toonify(gltf.scene)))
      .catch(e => {
        if (e && e.name === 'AbortError') { cache.delete(name); throw e; }
        console.warn('Thiếu model', name, e?.message);
        return null;
      });
    cache.set(name, p);
  }
  return cache.get(name).then(m => { lru.set(name, performance.now()); return m && m.clone(); });
}

// Dọn bớt model LRU khỏi bộ đệm khi RAM gần ngưỡng giới hạn (giữ nguyên hero/student/kit đang dùng)
export function evictModels(keepMax = 24, inUse = null) {
  let evicted = 0;
  if (cache.size <= keepMax) return 0;
  const entries = [...lru.entries()].filter(([n]) => !PINNED_RE.test(n) && !(inUse && inUse.has(n))).sort((a, b) => a[1] - b[1]);
  for (const [name] of entries) {
    if (cache.size <= keepMax) break;
    const p = cache.get(name);
    cache.delete(name);
    lru.delete(name);
    if (baked.has(name)) {
      const bList = baked.get(name);
      baked.delete(name);
      for (const bm of bList) { if (bm.geometry && bm.geometry.dispose) bm.geometry.dispose(); }
    }
    if (p) p.then(r => {
      if (!r) return;
      r.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        for (const m of [].concat(o.material || [])) {
          if (!m) continue;
          for (const k in m) { const t = m[k]; if (t && t.isTexture && t !== gradientMap && !t.isRenderTargetTexture) t.dispose(); }
          m.dispose && m.dispose();
        }
      });
    }).catch(() => {});
    evicted++;
  }
  return evicted;
}

// Rải nhiều bản sao 1 model bằng InstancedMesh (mỗi phần/vật liệu của model = 1 InstancedMesh).
// cell > 0: chia theo ô cell×cell m (vd. 55, Fibonacci) → camera cắt bỏ ô ngoài khung hình, perf.js ẩn ô xa (chỉ số instance
// khi đó tính trong từng ô — đừng dùng khi cần setColorAt/getMatrixAt theo chỉ số của cả danh sách).
// userData.itemR = bán kính 1 vật lớn nhất trong mesh (perf.js dùng để ẩn vật nhỏ ở xa, tắt bóng vật < 1 m).
export async function scatterModel(scene, name, transforms, cell = 0, opts = {}) {
  const src = await loadModel(name, opts); if (!src || !transforms.length) return [];
  src.updateMatrixWorld(true);
  const groups = new Map();
  for (const t of transforms) { const k = cell ? Math.floor(t[0] / cell) + ',' + Math.floor(t[2] / cell) : 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
  const out = [], o = new THREE.Object3D(), parts = [];
  src.traverse(m => { if (m.isMesh) parts.push(m); });
  for (const mesh of bakeParts(name, parts)) {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const r0 = mesh.geometry.boundingSphere.radius * mesh.matrixWorld.getMaxScaleOnAxis();
    for (const list of groups.values()) {
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length); let sMax = 0;
      list.forEach(([x, y, z, s, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix.clone().multiply(mesh.matrixWorld)); sMax = Math.max(sMax, s); });
      im.castShadow = im.receiveShadow = true; im.userData.itemR = r0 * sMax; im.computeBoundingBox(); im.computeBoundingSphere(); im.name = 'scatter-' + name; if (scene) scene.add(im); out.push(im);
    }
  }
  return out;
}

// Gộp mọi phần của model (thân + tán, bánh + thùng xe…) thành 1 lưới, màu vật liệu nướng vào màu đỉnh → 1 InstancedMesh
// = 1 draw call / ô (trước: 1 draw call cho MỖI vật liệu, cả ở pass bóng). Chỉ gộp khi các phần không có texture,
// không trong suốt, không phát sáng, cùng mặt vẽ → hình ảnh y hệt (toon nhân màu vật liệu × màu đỉnh như nhau).
const baked = new Map();
function bakeParts(name, parts) {
  if (parts.length < 2) return parts;
  if (baked.has(name)) return baked.get(name);
  const m0 = parts[0].material, ok = parts.every(p => { const m = p.material; return !Array.isArray(m) && m.isMeshToonMaterial && !m.map && !m.transparent && !m.alphaTest && m.side === m0.side && (!m.emissive || m.emissive.getHex() === 0) && p.geometry.attributes.position; });
  if (!ok) { baked.set(name, parts); return parts; }
  let nV = 0, nI = 0; for (const p of parts) { const g = p.geometry; nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nV * 3), N = new Float32Array(nV * 3), C = new Float32Array(nV * 3), I = new Uint32Array(nI), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const p of parts) {
    const g = p.geometry, pa = g.attributes.position, na = g.attributes.normal, ca = g.attributes.color, col = p.material.color; p.updateWorldMatrix(true, false); nm.getNormalMatrix(p.matrixWorld);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(p.matrixWorld); P.set([v.x, v.y, v.z], (vo + i) * 3);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], (vo + i) * 3); }
      C.set(ca ? [col.r * ca.getX(i), col.g * ca.getY(i), col.b * ca.getZ(i)] : [col.r, col.g, col.b], (vo + i) * 3);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) I[io + i] = i + vo;
    vo += pa.count; io += g.index ? g.index.count : pa.count;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  if (parts.some(p => !p.geometry.attributes.normal)) geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ name: 'baked-' + name, color: 0xffffff, vertexColors: true, gradientMap, side: m0.side }));
  mesh.geometry.userData.shared = true; const out = [mesh]; baked.set(name, out); return out;
}

// Gộp các SkinnedMesh cùng bộ xương, cùng biến đổi, không texture (thú Quaternius: mỗi vật liệu 1 lưới, 4–7 lưới/con)
// thành 1 lưới màu theo đỉnh (màu vật liệu × màu đỉnh gốc) → 1 lần vẽ + 1 viền + 1 bóng mỗi con thay vì 4–7 mỗi loại.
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

// Nạp model có xương + animation (nhân vật, thú). Mỗi lần gọi trả về 1 bản sao riêng và danh sách animation.
// merge: gộp các lưới có xương thành 1 (mergeSkinned) — chỉ cho model không cần ẩn/hiện từng phần (thú).
const animCache = new Map();
export function loadAnimated(name, merge = false, opts = {}) {
  if (!animCache.has(name)) {
    const url = `/assets/models/${name}.glb`;
    const p = workerPool.loadGLB(url, opts)
      .then(({ gltf }) => { toonify(gltf.scene); if (merge) mergeSkinned(gltf.scene); share(gltf.scene); return gltf; })
      .catch(e => {
        if (e && e.name === 'AbortError') { animCache.delete(name); throw e; }
        console.warn('Thiếu model', name, e?.message);
        return null;
      });
    animCache.set(name, p);
  }
  return animCache.get(name).then(g => {
    if (!g) return null;
    const scene = cloneSkinned(g.scene); scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    return { scene, animations: g.animations };
  });
}

// Bộ điều khiển animation dùng chung (KayKit + VRM): play(n) chuyển mượt (crossfade) · blend(list) trộn nhiều clip theo trọng số
// (blend space đứng/đi/chạy): trọng số đổi tuyến tính trong `fade` giây, luôn chuẩn hoá tổng = 1 → không lộ tư thế nghỉ (T-pose).
export function animCtl(mixer, actions) {
  let cur = null, mixing = false; const tg = new Map(), live = [];
  return {
    get current() { return cur; },
    play(n, fade = 0.2, once = false) {
      const a = actions[n]; if (!a || (a === cur && !mixing)) return a;
      if (mixing) {   // đang trộn → mọi clip khác mờ dần từ trọng số hiện tại (fadeOut nhân với weight) — tổng vẫn = 1
        mixing = false; for (const b of mixer._actions.slice(0, mixer._nActiveActions)) if (b !== a && b !== cur) b.fadeOut(fade);
        if (a === cur) { const w = a.getEffectiveWeight(); a.setEffectiveWeight(1)._scheduleFading(fade, w, 1); return a; }
      }
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
      if (cur) a.crossFadeFrom(cur, fade, false); a.play(); cur = a; return a;
    },
    // list: [[tên, trọng số, timeScale?], …] (tổng trọng số = 1) · gọi mỗi khung hình với dt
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
