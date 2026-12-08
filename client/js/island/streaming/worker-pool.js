// streaming/worker-pool.js — Hàng đợi ưu tiên + pool Web Worker nạp GLB (Draco/Meshopt) + KTX2.
// Tự tích hợp DRACOLoader + KTX2Loader (Basis Universal worker pool) + texPlugin dùng ImageBitmap từ Worker.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CFG } from '../config.js';
import { texPlugin, setNextPredecoded } from '../gltf-tex.js';
import { MAX_WORKERS } from './constants.js';

export function createWorkerPool() {
  const draco = new DRACOLoader().setDecoderPath('/lib/three/examples/jsm/libs/draco/gltf/');
  const ktx2 = new KTX2Loader().setTranscoderPath('/lib/three/examples/jsm/libs/basis/');
  const gltfLoader = new GLTFLoader()
    .setDRACOLoader(draco)
    .setKTX2Loader(ktx2)
    .setMeshoptDecoder(MeshoptDecoder)
    .register(texPlugin);

  let ktx2Ready = false;
  let seq = 0;
  const queue = [];
  const active = new Map();
  const workers = [];
  let workersFailed = false;

  const stats = {
    workers: 0,
    glbLoaded: 0,
    ktx2Loaded: 0,
    meshoptDecoded: 0,
    dracoLoaded: 0,
    ktx2InGlb: 0,
    aborted: 0,
    errors: 0,
    bytesLoaded: 0,
  };

  function ensureWorkers() {
    if (workersFailed || workers.length || typeof Worker === 'undefined') return;
    for (let i = 0; i < MAX_WORKERS; i++) {
      try {
        const w = new Worker('/js/island/streaming/glb-worker.js', { type: 'module' });
        const slot = { worker: w, busy: false, jobId: null };
        w.onmessage = e => onWorkerMsg(slot, e.data);
        w.onerror = err => onWorkerErr(slot, err);
        workers.push(slot);
      } catch (err) {
        workersFailed = true;
        console.warn('[worker-pool] Không khởi tạo được module worker, chuyển sang fallback:', err?.message);
        break;
      }
    }
    stats.workers = workers.length;
  }

  function onWorkerMsg(slot, data) {
    slot.busy = false;
    const job = active.get(data.id);
    active.delete(data.id);
    slot.jobId = null;
    pump();

    if (!job) return;
    if (data.ok) {
      job.resolve(data);
    } else if (data.aborted) {
      stats.aborted++;
      job.reject(new DOMException('Aborted', 'AbortError'));
    } else {
      stats.errors++;
      job.reject(new Error(data.error || 'Worker load failed'));
    }
  }

  function onWorkerErr(slot, err) {
    slot.busy = false;
    const job = slot.jobId != null ? active.get(slot.jobId) : null;
    if (slot.jobId != null) active.delete(slot.jobId);
    slot.jobId = null;
    pump();
    if (job) {
      stats.errors++;
      job.reject(new Error(err?.message || 'Worker error'));
    }
  }

  function pump() {
    if (!queue.length) return;
    const free = workers.find(s => !s.busy);
    if (!free) return;
    queue.sort((a, b) => a.priority - b.priority);
    const job = queue.shift();
    if (job.aborted) {
      stats.aborted++;
      job.reject(new DOMException('Aborted', 'AbortError'));
      pump();
      return;
    }
    free.busy = true;
    free.jobId = job.id;
    active.set(job.id, job);
    free.worker.postMessage({
      id: job.id,
      type: job.type,
      url: job.url,
      maxTexSize: job.maxTexSize,
    });
  }

  function dispatch(type, url, opts = {}) {
    ensureWorkers();
    if (workersFailed || !workers.length) return Promise.resolve(null);
    const id = ++seq;
    const maxTexSize = opts.maxTexSize ?? (CFG.isMobile ? 512 : 4096);
    return new Promise((resolve, reject) => {
      const job = { id, type, url, priority: opts.priority ?? 100, chunkKey: opts.chunkKey ?? null, maxTexSize, aborted: false, resolve, reject };
      if (opts.signal) {
        if (opts.signal.aborted) {
          stats.aborted++;
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        opts.signal.addEventListener('abort', () => {
          job.aborted = true;
          const idx = queue.indexOf(job);
          if (idx >= 0) {
            queue.splice(idx, 1);
            stats.aborted++;
            reject(new DOMException('Aborted', 'AbortError'));
          } else if (active.has(id)) {
            for (const s of workers) {
              if (s.jobId === id) { s.worker.postMessage({ type: 'abort', id }); break; }
            }
          }
        }, { once: true });
      }
      queue.push(job);
      pump();
    });
  }

  function init(renderer) {
    if (renderer && !ktx2Ready) {
      ktx2.detectSupport(renderer);
      ktx2Ready = true;
    }
    ensureWorkers();
  }

  async function loadGLB(url, opts = {}) {
    const M = THREE.DefaultLoadingManager;
    const trackMgr = opts.trackManager !== false;
    if (trackMgr) M.itemStart(url);
    try {
      const res = await dispatch('fetch-glb', url, opts);
      if (!res) {
        // Fallback if Web Workers disabled
        return await new Promise((resolve, reject) => {
          gltfLoader.load(url, g => resolve({ gltf: g, meta: { fallback: true } }), undefined, reject);
        });
      }
      const { buffer, images, meta } = res;
      stats.glbLoaded++;
      stats.bytesLoaded += meta.bytes || buffer.byteLength;
      if (meta.meshopt) stats.meshoptDecoded++;
      if (meta.draco) stats.dracoLoaded++;
      if (meta.ktx2) stats.ktx2InGlb++;

      const localMap = new Map();
      if (images && images.length) {
        for (const it of images) localMap.set(it.si, it);
      }
      setNextPredecoded(localMap.size ? localMap : null);
      const basePath = url.slice(0, url.lastIndexOf('/') + 1);
      const gltf = await new Promise((resolve, reject) => {
        try {
          gltfLoader.parse(buffer, basePath, resolve, reject);
        } finally {
          setNextPredecoded(null);
        }
      }).finally(() => {
        for (const it of localMap.values()) {
          if (!it._used && it.bitmap && it.bitmap.close) it.bitmap.close();
        }
      });
      if (trackMgr) M.itemEnd(url);
      return { gltf, meta };
    } catch (err) {
      setNextPredecoded(null);
      if (trackMgr) {
        if (err && err.name === 'AbortError') M.itemEnd(url);
        else M.itemError(url);
      }
      throw err;
    }
  }

  async function loadKTX2(url, opts = {}) {
    const M = THREE.DefaultLoadingManager;
    const trackMgr = opts.trackManager !== false;
    if (trackMgr) M.itemStart(url);
    try {
      const res = await dispatch('fetch-ktx2', url, opts);
      let tex;
      if (!res) {
        tex = await ktx2.loadAsync(url);
      } else {
        tex = await new Promise((resolve, reject) => {
          ktx2.parse(res.buffer, resolve, reject);
        });
      }
      stats.ktx2Loaded++;
      if (trackMgr) M.itemEnd(url);
      return tex;
    } catch (err) {
      if (trackMgr) {
        if (err && err.name === 'AbortError') M.itemEnd(url);
        else M.itemError(url);
      }
      throw err;
    }
  }

  function reprioritize(matchFn, newPriority) {
    for (const j of queue) {
      if (matchFn(j)) j.priority = newPriority;
    }
  }

  function dispose() {
    for (const s of workers) s.worker.terminate();
    workers.length = 0;
    queue.length = 0;
    active.clear();
    draco.dispose();
    ktx2.dispose();
  }

  return {
    init,
    loadGLB,
    loadKTX2,
    reprioritize,
    dispose,
    gltfLoader,
    ktx2Loader: ktx2,
    dracoLoader: draco,
    stats: () => ({
      ...stats,
      queued: queue.length,
      inFlight: active.size,
      ktx2Ready,
    }),
  };
}
