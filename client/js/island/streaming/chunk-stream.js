// streaming/chunk-stream.js — Lõi Chunk Streaming thế giới mở (110/178 m theo φ).
// - Chia thế giới thành lưới ô 110×110 m (vòng nạp 178 m, ưu tiên trước mặt camera tới 288 m, dỡ hysteresis 288/466 m).
// - Nạp nền GLB (Draco/Meshopt) + KTX2 qua Web Worker theo độ ưu tiên vị trí + hướng nhìn camera.
// - Vùng đệm + nạp trước khi dịch chuyển nhanh (prefetch).
// - Giới hạn ngân sách gắn/dỡ mỗi khung (ms) → không khựng > 50 ms; tự dọn LRU giữ RAM < 600 MB.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { freeAll } from '../free.js';
import {
  CELL_SIZE,
  OUTER_SIZE,
  LOAD_RADIUS,
  FRONT_RADIUS,
  UNLOAD_RADIUS,
  PREFETCH_RADIUS,
  MOUNT_BUDGET_MS,
  RAM_SOFT_MB,
  RAM_HARD_MB,
  chunkCoord,
  chunkKey,
} from './constants.js';

const SKIP_AUTO = /^(sky|ground|seafloor|ocean|player|hero|lighthouse-light|academy-far|streak|dust|meadow|shore|bamboo|noel|region-snow|region-old|region-coral|region-future)/i;
const STREAM_NAME = /^(scatter-|kit-|town-|school-|zone-|detail$|.*-detail$|site-extras|region-bridge-|region-pier-|academy-pier|academy-wand-shop|destiny-out)/i;
const CUTOUT_KIT = /^(plant_qt_|sport_goal$)/;

export function createChunkStream(ctx, opts = {}) {
  const { scene, camera, player } = ctx;
  const workerPool = opts.workerPool;
  const loadModelFn = opts.loadModel;
  const evictModelsFn = opts.evictModels;
  const bakeScatterFn = opts.buildScatter;

  const chunks = new Map();
  const indexedObjs = new WeakSet();
  const mountQueue = [];
  const unloadQueue = [];
  const camPos = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const lastCamPos = new THREE.Vector3(1e9, 0, 1e9);
  const lastCamDir = new THREE.Vector3(0, 0, -1);
  const _box = new THREE.Box3();
  const _cen = new THREE.Vector3();

  let scanTimer = 0.5;
  let evalTimer = 0;
  let memTimer = 0;
  let maxInflight = CFG.isMobile ? 4 : 6;
  let memPressure = 0; // 0: bình thường, 1: mềm (> RAM_SOFT_MB), 2: cao (> RAM_HARD_MB)

  const telemetry = {
    cellSize: CELL_SIZE,
    outerSize: OUTER_SIZE,
    loaded: 0,
    loading: 0,
    unloaded: 0,
    totalChunks: 0,
    evictions: 0,
    prefetches: 0,
    abortedLoads: 0,
    mountsTotal: 0,
    unloadsTotal: 0,
    lastEvalMs: 0,
    lastMountMs: 0,
    ramMB: 0,
    gpuEstMB: 0,
  };

  function getOrCreateChunk(cx, cz) {
    const key = chunkKey(cx, cz);
    let ch = chunks.get(key);
    if (!ch) {
      ch = {
        key,
        cx,
        cz,
        minX: cx * CELL_SIZE,
        maxX: (cx + 1) * CELL_SIZE,
        minZ: cz * CELL_SIZE,
        maxZ: (cz + 1) * CELL_SIZE,
        centerX: (cx + 0.5) * CELL_SIZE,
        centerZ: (cz + 0.5) * CELL_SIZE,
        assets: [],
        sceneObjs: [],
        group: null,
        state: 'unloaded', // 'unloaded' | 'loading' | 'loaded'
        abortCtl: null,
        queuedUnload: false,
        priority: 1e9,
        dist: 1e9,
        dot: 0,
        lastSeen: performance.now(),
        prefetchUntil: 0,
      };
      chunks.set(key, ch);
      telemetry.totalChunks = chunks.size;
    }
    return ch;
  }

  // Đăng ký tài sản nạp nền vào ô 110×110 m (GLB Draco/Meshopt, KTX2, hoặc scatter transforms)
  function registerAsset(spec) {
    const x = spec.x ?? 0;
    const z = spec.z ?? 0;
    const cx = chunkCoord(x);
    const cz = chunkCoord(z);
    const ch = getOrCreateChunk(cx, cz);
    ch.assets.push(spec);
    return ch;
  }

  // Đăng ký danh sách transforms scatterModel chia đúng theo ô 110 m
  function registerScatter(name, transforms, extra = {}) {
    if (!transforms || !transforms.length) return [];
    const byCell = new Map();
    for (const t of transforms) {
      const cx = chunkCoord(t[0]);
      const cz = chunkCoord(t[2]);
      const key = chunkKey(cx, cz);
      let arr = byCell.get(key);
      if (!arr) byCell.set(key, arr = { cx, cz, list: [] });
      arr.list.push(t);
    }
    const touched = [];
    for (const entry of byCell.values()) {
      const ch = getOrCreateChunk(entry.cx, entry.cz);
      ch.assets.push({
        type: 'scatter',
        modelName: name,
        transforms: entry.list,
        ...extra,
      });
      touched.push(ch);
    }
    return touched;
  }

  // Gắn object sẵn có vào ô 110 m (chỉ quản lý ẩn/hiện theo tầm + áp lực bộ nhớ, không tự ý dispose object của hệ khác)
  function registerObject(obj, cx, cz) {
    if (!obj || indexedObjs.has(obj)) return null;
    obj.updateWorldMatrix(true, false);
    if (obj.isMesh && obj.geometry && obj.geometry.boundingBox && obj.children.length === 0) {
      _box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    } else {
      _box.setFromObject(obj);
    }
    if (_box.isEmpty()) {
      _cen.copy(obj.position);
      obj.userData._csBounds = [_cen.x, _cen.x, _cen.z, _cen.z];
    } else {
      _box.getCenter(_cen);
      obj.userData._csBounds = [_box.min.x, _box.max.x, _box.min.z, _box.max.z];
    }
    if (cx == null || cz == null) {
      cx = chunkCoord(_cen.x);
      cz = chunkCoord(_cen.z);
    }
    indexedObjs.add(obj);
    const ch = getOrCreateChunk(cx, cz);
    ch.sceneObjs.push(obj);
    return ch;
  }

  function scanScene() {
    for (const obj of scene.children) {
      const ud = obj.userData;
      if (ud && (ud.noStream || ud.global || ud.occ)) continue;
      if (obj.isLight || obj.isCamera) continue;
      if (SKIP_AUTO.test(obj.name || '')) continue;
      // Nếu mesh lớn đã được split.js tách thành _sp.kids → đăng ký từng ô con thay cho mesh cha
      if (ud && ud._sp && Array.isArray(ud._sp.kids)) {
        for (const kid of ud._sp.kids) {
          if (!indexedObjs.has(kid)) registerObject(kid);
        }
        continue;
      }
      if (indexedObjs.has(obj)) continue;
      if (!ud?.streamable && !STREAM_NAME.test(obj.name || '')) continue;
      registerObject(obj);
    }
  }

  function chunkDistanceAndDot(ch, px, pz, fx, fz) {
    const dx = Math.max(ch.minX - px, 0, px - ch.maxX);
    const dz = Math.max(ch.minZ - pz, 0, pz - ch.maxZ);
    const dist = Math.hypot(dx, dz);
    const vx = ch.centerX - px;
    const vz = ch.centerZ - pz;
    const len = Math.hypot(vx, vz);
    const dot = len < CELL_SIZE * 0.5 ? 1 : (vx * fx + vz * fz) / len;
    return { dist, dot };
  }

  function computePriority(ch, dist, dot, now) {
    const lookBoost = dot > 0 ? dot * CELL_SIZE : dot * (CELL_SIZE * 0.5);
    const prefetchBoost = ch.prefetchUntil > now ? 600 : 0;
    return dist - lookBoost - prefetchBoost;
  }

  function estimateMemoryMB() {
    const heapMB = typeof performance !== 'undefined' && performance.memory
      ? performance.memory.usedJSHeapSize / 1048576
      : 0;
    const info = ctx.renderer && ctx.renderer.info ? ctx.renderer.info.memory : { geometries: 0, textures: 0 };
    // Ước lượng VRAM (geometry ~96 KB trung bình, texture ~512 KB trên mobile / ~1.2 MB desktop)
    const texWeightMB = CFG.isMobile ? 0.5 : 1.1;
    const gpuEstMB = info.geometries * 0.095 + info.textures * texWeightMB;
    telemetry.ramMB = Math.round(heapMB || gpuEstMB);
    telemetry.gpuEstMB = Math.round(gpuEstMB);

    const gpuSoft = CFG.isMobile ? 320 : 480, gpuHard = CFG.isMobile ? 420 : 620;
    const gSoft = 1050, gSoftExit = 900, gHard = 1400, gHardExit = 1220;
    const tSoft = 420, tSoftExit = 360, tHard = 520, tHardExit = 460;
    const isHard = heapMB > RAM_HARD_MB || gpuEstMB > gpuHard || info.geometries > gHard || info.textures > tHard;
    const isSoft = heapMB > RAM_SOFT_MB || gpuEstMB > gpuSoft || info.geometries > gSoft || info.textures > tSoft;
    const keepHard = heapMB > RAM_HARD_MB - 40 || gpuEstMB > gpuHard - 40 || info.geometries > gHardExit || info.textures > tHardExit;
    const keepSoft = heapMB > RAM_SOFT_MB - 40 || gpuEstMB > gpuSoft - 40 || info.geometries > gSoftExit || info.textures > tSoftExit;

    if (isHard) memPressure = 2;
    else if (memPressure === 2) { if (!keepHard) memPressure = keepSoft ? 1 : 0; }
    else if (memPressure === 1) { if (!keepSoft) memPressure = 0; }
    else if (isSoft) memPressure = 1;
    return { heapMB, gpuEstMB, memPressure };
  }

  async function loadChunkAsync(ch) {
    const ctl = new AbortController();
    ch.abortCtl = ctl;
    ch.state = 'loading';
    const signal = ctl.signal;
    const built = [];

    try {
      for (const spec of ch.assets) {
        if (signal.aborted) return;
        if (spec.type === 'scatter' && bakeScatterFn) {
          const meshes = await bakeScatterFn(null, spec.modelName, spec.transforms, 0, {
            priority: ch.priority,
            signal,
            chunkKey: ch.key,
          });
          if (signal.aborted) {
            for (const m of meshes) m.dispose && m.dispose();
            return;
          }
          for (const m of meshes) {
            m.userData._chunkOwned = true;
            if (spec.shadow === false) m.castShadow = false;
            if (spec.recolorMap && m.material && m.material.color) {
              const hex = m.material.color.getHexString();
              if (spec.recolorMap[hex]) {
                m.material = m.material.clone();
                m.material.color.set(spec.recolorMap[hex]);
              }
            }
            if (spec.cutout && m.material && m.material.map && !m.material.alphaTest) {
              m.material = m.material.clone();
              m.material.alphaTest = 0.3;
              m.material.side = THREE.DoubleSide;
              m.material.needsUpdate = true;
            }
            if (spec.kitName) m.name = 'kit-' + spec.kitName;
            built.push(m);
          }
        } else if (spec.type === 'glb' && workerPool) {
          const res = await workerPool.loadGLB(spec.url, { priority: ch.priority, signal, chunkKey: ch.key });
          if (signal.aborted) return;
          const obj = res.gltf.scene;
          if (spec.x != null) obj.position.set(spec.x, spec.y || 0, spec.z);
          if (spec.s != null) obj.scale.setScalar(spec.s);
          if (spec.ry != null) obj.rotation.y = spec.ry;
          built.push(obj);
        } else if (spec.type === 'ktx2' && workerPool) {
          const tex = await workerPool.loadKTX2(spec.url, { priority: ch.priority, signal, chunkKey: ch.key });
          if (signal.aborted) { tex.dispose && tex.dispose(); return; }
          if (spec.onLoad) {
            const node = spec.onLoad(tex);
            if (node) built.push(node);
          }
        } else if (spec.type === 'model' && loadModelFn) {
          const obj = await loadModelFn(spec.modelName, { priority: ch.priority, signal, chunkKey: ch.key });
          if (signal.aborted) return;
          if (obj) {
            if (spec.x != null) obj.position.set(spec.x, spec.y || 0, spec.z);
            if (spec.s != null) obj.scale.setScalar(spec.s);
            if (spec.ry != null) obj.rotation.y = spec.ry;
            built.push(obj);
          }
        } else if (spec.build) {
          const node = await spec.build(ctx, signal);
          if (signal.aborted) return;
          if (node) built.push(node);
        }
      }

      if (signal.aborted || ch.abortCtl !== ctl) {
        for (const n of built) {
          n.traverse && n.traverse(o => { if (o.isInstancedMesh && o.dispose) o.dispose(); });
          freeAll(n);
        }
        return;
      }
      mountQueue.push({ ch, built, ctl });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        telemetry.abortedLoads++;
      } else {
        console.warn('[chunk-stream] Lỗi nạp chunk', ch.key, err?.message || err);
      }
      if (ch.state === 'loading') ch.state = 'unloaded';
      ch.abortCtl = null;
    }
  }

  function mountChunkItem(item) {
    const { ch, built, ctl } = item;
    if (ctl.signal.aborted || ch.abortCtl !== ctl || ch.state !== 'loading') {
      for (const n of built) {
        n.traverse && n.traverse(o => { if (o.isInstancedMesh && o.dispose) o.dispose(); });
        freeAll(n);
      }
      return;
    }
    if (!ch.group) {
      ch.group = new THREE.Group();
      ch.group.name = 'chunk-' + ch.key;
      ch.group.userData.noStream = true;
    }
    for (const n of built) ch.group.add(n);
    const veilUp = !!(ctx.veiled || (ctx.loading && ctx.loading.veil));
    let needWarm = false;
    if (!veilUp && ctx.prewarm && ctx.renderer) {
      const P = ctx.renderer.properties;
      ch.group.traverse(o => {
        if (needWarm || !o.material) return;
        for (const m of [].concat(o.material)) {
          if (m && !P.get(m).currentProgram) { needWarm = true; break; }
        }
      });
    }
    if (needWarm) ch.group.visible = false;
    if (!ch.group.parent) scene.add(ch.group);
    ch.state = 'loaded';
    ch.abortCtl = null;
    ch.queuedUnload = false;
    ch.lastSeen = performance.now();
    telemetry.mountsTotal++;
    if (needWarm) {
      const grp = ch.group;
      ctx.prewarm(grp, false).then(() => {
        if (ch.group === grp && ch.state === 'loaded') grp.visible = true;
      });
    }
  }

  function unloadChunkNow(ch) {
    ch.queuedUnload = false;
    if (ch.abortCtl) {
      ch.abortCtl.abort();
      ch.abortCtl = null;
      telemetry.abortedLoads++;
    }
    if (ch.group) {
      if (ch.group.parent) ch.group.parent.remove(ch.group);
      ch.group.traverse(o => { if (o.isInstancedMesh && o.dispose) o.dispose(); });
      freeAll(ch.group);
      ch.group = null;
    }
    for (const obj of ch.sceneObjs) {
      if (obj.visible) {
        obj.userData._csHid = true;
        obj.visible = false;
      }
    }
    ch.state = 'unloaded';
    telemetry.unloadsTotal++;
  }

  function objDist(obj, px, pz) {
    const b = obj.userData && obj.userData._csBounds;
    if (!b) return 1e9;
    return Math.hypot(Math.max(b[0] - px, 0, px - b[1]), Math.max(b[2] - pz, 0, pz - b[3]));
  }

  function setChunkObjectsVisible(ch, vis, refX = 0, refZ = 0, unloadR = 0) {
    for (const obj of ch.sceneObjs) {
      if (vis) {
        if (obj.userData._csHid) {
          obj.visible = true;
          delete obj.userData._csHid;
        }
      } else if (obj.visible) {
        if (unloadR > 0 && obj.userData._csBounds && objDist(obj, refX, refZ) <= unloadR) continue;
        obj.userData._csHid = true;
        obj.visible = false;
      }
    }
  }

  function evaluateChunks(force = false) {
    const t0 = performance.now();
    camera.getWorldPosition(camPos);
    camera.getWorldDirection(camDir);
    const fl = Math.hypot(camDir.x, camDir.z) || 1;
    const fx = camDir.x / fl;
    const fz = camDir.z / fl;
    const px = player ? player.pos.x : camPos.x;
    const pz = player ? player.pos.z : camPos.z;
    // Dùng điểm giữa camera & player khi player gần camera, ưu tiên camera để quay camera nạp ô trước mặt ngay
    const refX = Math.hypot(camPos.x - px, camPos.z - pz) < 60 ? camPos.x : px;
    const refZ = Math.hypot(camPos.x - px, camPos.z - pz) < 60 ? camPos.z : pz;

    const moved = Math.hypot(refX - lastCamPos.x, refZ - lastCamPos.z);
    const turned = fx * lastCamDir.x + fz * lastCamDir.z;
    if (!force && moved < 6 && turned > 0.985 && (t0 - evalTimer) < 250) return;

    lastCamPos.set(refX, camPos.y, refZ);
    lastCamDir.set(fx, 0, fz);
    evalTimer = t0;

    const memScale = memPressure === 2 ? 0.65 : memPressure === 1 ? 0.82 : 1.0;
    const wantLoad = [];
    let loadedCount = 0;
    let loadingCount = 0;
    let unloadedCount = 0;

    for (const ch of chunks.values()) {
      const { dist, dot } = chunkDistanceAndDot(ch, refX, refZ, fx, fz);
      ch.dist = dist;
      ch.dot = dot;
      ch.priority = computePriority(ch, dist, dot, t0);

      const loadR = (dot > 0.2 ? FRONT_RADIUS : LOAD_RADIUS) * memScale;
      const unloadR = Math.max(loadR + CELL_SIZE * 0.618, (dot < -0.15 ? FRONT_RADIUS : UNLOAD_RADIUS) * memScale);
      if (ch.prefetchUntil > 0 && dist > Math.max(unloadR, PREFETCH_RADIUS + CELL_SIZE * 1.5)) {
        ch.prefetchUntil = 0;
      }
      const prefetched = ch.prefetchUntil > t0;
      const shouldLoad = prefetched || dist <= loadR;
      const shouldUnload = !prefetched && dist > unloadR;

      if (ch.state === 'loaded') {
        if (shouldUnload) {
          if (!ch.queuedUnload) {
            ch.queuedUnload = true;
            unloadQueue.push(ch);
          }
        } else {
          ch.lastSeen = t0;
          setChunkObjectsVisible(ch, true, refX, refZ, unloadR);
          loadedCount++;
        }
      } else if (ch.state === 'loading') {
        if (shouldUnload) {
          unloadChunkNow(ch);
          unloadedCount++;
        } else {
          loadingCount++;
          if (workerPool) workerPool.reprioritize(j => j.chunkKey === ch.key, ch.priority);
        }
      } else {
        if (shouldLoad && ch.assets.length > 0) {
          wantLoad.push(ch);
        } else {
          if (ch.sceneObjs.length) {
            if (shouldLoad) setChunkObjectsVisible(ch, true, refX, refZ, unloadR);
            else if (shouldUnload) setChunkObjectsVisible(ch, false, refX, refZ, unloadR);
          }
          unloadedCount++;
        }
      }
    }

    wantLoad.sort((a, b) => a.priority - b.priority);
    const slots = Math.max(0, maxInflight - loadingCount);
    for (let i = 0; i < Math.min(slots, wantLoad.length); i++) {
      loadChunkAsync(wantLoad[i]);
      loadingCount++;
      unloadedCount = Math.max(0, unloadedCount - 1);
    }

    telemetry.loaded = loadedCount;
    telemetry.loading = loadingCount;
    telemetry.unloaded = unloadedCount;
    telemetry.lastEvalMs = +(performance.now() - t0).toFixed(2);
  }

  function processQueues() {
    const veilUp = !!(ctx.veiled || (ctx.loading && ctx.loading.veil));
    const mountBudget = veilUp ? 25 : MOUNT_BUDGET_MS;
    const t0 = performance.now();
    let mounted = 0;
    while (mountQueue.length && (mounted === 0 || performance.now() - t0 < mountBudget)) {
      mountChunkItem(mountQueue.shift());
      mounted++;
      if (!veilUp && mounted >= 2) break;
    }
    telemetry.lastMountMs = +(performance.now() - t0).toFixed(2);

    const unloadBudget = veilUp ? 10 : 1.5;
    const u0 = performance.now();
    let dropped = 0;
    while (unloadQueue.length && (dropped === 0 || performance.now() - u0 < unloadBudget)) {
      const ch = unloadQueue.shift();
      ch.queuedUnload = false;
      if (ch.state === 'loaded' || ch.state === 'loading') {
        unloadChunkNow(ch);
        dropped++;
      }
      if (!veilUp && dropped >= 2) break;
    }
  }

  function enforceMemoryBudget() {
    const { memPressure: mp } = estimateMemoryMB();
    if (mp === 0) return;

    // Dọn bớt các chunk đã tải ở xa / ít dùng nhất (LRU) ngoài bán kính giữ (không dỡ ô đang nằm trước mặt hay mới xem < 4,5 s)
    const now = performance.now();
    const minKeepR = mp === 2 ? LOAD_RADIUS : FRONT_RADIUS;
    const candidates = [];
    for (const ch of chunks.values()) {
      if (ch.state === 'loaded' && ch.dist > minKeepR && (now - ch.lastSeen > 4500)) candidates.push(ch);
    }
    candidates.sort((a, b) => (b.dist - a.dist) || (a.lastSeen - b.lastSeen));
    const dropN = mp === 2 ? Math.min(candidates.length, 6) : Math.min(candidates.length, 2);
    for (let i = 0; i < dropN; i++) {
      unloadChunkNow(candidates[i]);
      telemetry.evictions++;
    }

    if (evictModelsFn) {
      const inUse = new Set();
      for (const ch of chunks.values()) {
        if (ch.state === 'unloaded') continue;
        for (const spec of ch.assets) {
          if (spec.modelName) inUse.add(spec.modelName);
        }
      }
      const evicted = evictModelsFn(mp === 2 ? 28 : 48, inUse);
      telemetry.evictions += evicted;
    }
  }

  // Nạp trước vùng đệm quanh điểm đích dịch chuyển nhanh (bản đồ M, cổng trường, phà…)
  function prefetch(x, z, yaw = null, radius = PREFETCH_RADIUS) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return Promise.resolve();
    telemetry.prefetches++;
    const now = performance.now();
    const fx = yaw != null ? -Math.sin(yaw) : 0;
    const fz = yaw != null ? -Math.cos(yaw) : 0;

    const urgent = [];
    for (const ch of chunks.values()) {
      const d = Math.hypot(ch.centerX - x, ch.centerZ - z);
      if (d > radius + CELL_SIZE * 0.71) {
        if (ch.prefetchUntil > now) ch.prefetchUntil = 0;
        continue;
      }
      ch.prefetchUntil = now + 4500;
      if (ch.state === 'unloaded' && ch.assets.length > 0) {
        const dot = yaw != null ? ((ch.centerX - x) * fx + (ch.centerZ - z) * fz) / Math.max(1, d) : 0.5;
        ch.priority = -1000 + d - dot * 110;
        urgent.push(ch);
      } else if (ch.sceneObjs.length) {
        setChunkObjectsVisible(ch, true);
      }
    }

    urgent.sort((a, b) => a.priority - b.priority);
    const promises = urgent.slice(0, 8).map(ch => loadChunkAsync(ch));
    if (!promises.length) return Promise.resolve();
    return Promise.race([
      Promise.allSettled(promises).then(() => processQueues()),
      new Promise(r => setTimeout(r, 900)),
    ]);
  }

  function update(dt) {
    if ((scanTimer -= dt) <= 0) {
      scanTimer = 3.0;
      scanScene();
    }
    evaluateChunks(false);
    processQueues();
    if ((memTimer += dt) >= 2.5) {
      memTimer = 0;
      enforceMemoryBudget();
    }
  }

  return {
    registerAsset,
    registerScatter,
    registerObject,
    scanScene,
    evaluateChunks,
    prefetch,
    update,
    chunks,
    estimateMemoryMB,
    enforceMemoryBudget,
    stats: () => ({
      ...telemetry,
      memPressure,
      mountQueue: mountQueue.length,
      unloadQueue: unloadQueue.length,
      worker: workerPool ? workerPool.stats() : null,
    }),
  };
}
