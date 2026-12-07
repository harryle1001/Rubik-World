// lazy-zones.js — Các khu ở xa (Tàu Pha Lê, 4 Vùng mới, Hải đăng, Rừng Thiên Định, Đại dương, Kiến trúc phòng) nạp lười sau khi vào game.
import { createTrain } from './train/index.js';
import { createRegions } from './regions/index.js';
import { createLighthouse } from './lighthouse/index.js';
import { createDestiny } from './zone-destiny.js';
import { buildDetail as detailDestiny } from './detail/destiny.js';
import { createSea } from './sea/index.js';
import { createArch } from './rooms/index.js';

export function initTrain(ctx) { return ctx.train || (ctx.train = createTrain(ctx)); }
export function initRegions(ctx) { return ctx.regions || (ctx.regions = createRegions(ctx)); }
export function initLighthouse(ctx) { return ctx.lighthouse || (ctx.lighthouse = createLighthouse(ctx)); }
export function initDestiny(ctx) {
  if (ctx.destiny) return ctx.destiny;
  const d = createDestiny(ctx);
  try { detailDestiny(ctx, d.root); } catch (e) { console.warn('[detail destiny]', e); }
  return d;
}
export function initSea(ctx) { return ctx.sea || (ctx.sea = createSea(ctx)); }
export function initArch(ctx) { return ctx.arch || (ctx.arch = createArch(ctx)); }
