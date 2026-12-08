// streaming/constants.js — Hằng số tỷ lệ vàng φ cho hệ thống chunk streaming + floating origin.
import { CFG } from '../config.js';
import { PHI } from '../layout.js';

const S = CFG.streaming || {};

export const CELL_SIZE = S.cellSize || 110;          // cạnh ô chuẩn (m) ≈ 68·φ
export const OUTER_SIZE = S.outerSize || 178;        // vòng ngoài / ô lớn (m) ≈ 110·φ
export const LOAD_RADIUS = S.loadRadius || 178;      // bán kính nạp 360° quanh camera (m)
export const FRONT_RADIUS = S.frontRadius || 288;    // bán kính ưu tiên phía trước hướng nhìn (m) ≈ 178·φ
export const UNLOAD_RADIUS = S.unloadRadius || (CFG.isMobile ? 398 : 466); // ngưỡng dỡ hysteresis (m)
export const PREFETCH_RADIUS = S.prefetchRadius || 178;
export const ORIGIN_THRESHOLD = S.originThreshold || 2000; // 2 km = 2000 m
export const ORIGIN_HYSTERESIS = CELL_SIZE;          // bước nhảy làm tròn bội số 110 m (chống giật ở ranh 2 km)
export const MAX_WORKERS = S.maxWorkers || (CFG.isMobile ? 2 : 3);
export const MOUNT_BUDGET_MS = S.mountBudgetMs || (CFG.isMobile ? 2.5 : 4);
export const RAM_SOFT_MB = S.ramSoftMB || (CFG.isMobile ? 380 : 520);
export const RAM_HARD_MB = S.ramHardMB || (CFG.isMobile ? 540 : 720);
export const GOLDEN = PHI;

export const chunkCoord = v => Math.floor(v / CELL_SIZE);
export const chunkKey = (cx, cz) => `${cx},${cz}`;
export const parseChunkKey = key => {
  const i = key.indexOf(',');
  return [Number(key.slice(0, i)), Number(key.slice(i + 1))];
};
