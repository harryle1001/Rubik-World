// streaming/index.js — Điểm nối lõi Chunk Streaming (110/178 m) + Web Worker GLB/Draco/Meshopt/KTX2 + Floating Origin (> 2 km).
import { createWorkerPool } from './worker-pool.js';
import { createChunkStream } from './chunk-stream.js';
import { createFloatingOrigin } from './floating-origin.js';

export * from './constants.js';
export { createWorkerPool, createChunkStream, createFloatingOrigin };

export function createStreaming(ctx, modelFns = {}) {
  const workerPool = modelFns.workerPool || createWorkerPool();
  if (ctx.renderer) workerPool.init(ctx.renderer);

  const floatingOrigin = createFloatingOrigin(ctx);
  const chunkStream = createChunkStream(ctx, {
    workerPool,
    loadModel: modelFns.loadModel,
    evictModels: modelFns.evictModels,
    buildScatter: modelFns.buildScatter,
  });

  // Bọc player.teleport để tự động nạp trước vùng đệm quanh điểm đích khi dịch chuyển nhanh
  if (ctx.player && ctx.player.teleport && !ctx.player.teleport.__csWrapped) {
    const origTp = ctx.player.teleport;
    ctx.player.teleport = function (x, z, y) {
      const px = ctx.player.pos.x;
      const pz = ctx.player.pos.z;
      if (Number.isFinite(x) && Number.isFinite(z) && ((x - px) ** 2 + (z - pz) ** 2 > 55 * 55)) {
        chunkStream.prefetch(x, z, ctx.player.cam ? ctx.player.cam.yaw : null);
      }
      const res = origTp.call(this, x, z, y);
      floatingOrigin.update(ctx.player.pos);
      chunkStream.evaluateChunks(true);
      return res;
    };
    ctx.player.teleport.__csWrapped = true;
  }

  return {
    workerPool,
    chunkStream,
    floatingOrigin,
    update(dt) {
      if (ctx.player) floatingOrigin.update(ctx.player.pos);
      chunkStream.update(dt);
    },
    stats: () => ({
      chunk: chunkStream.stats(),
      origin: floatingOrigin.stats(),
    }),
  };
}
