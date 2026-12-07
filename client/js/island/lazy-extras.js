// lazy-extras.js — Các hệ thống phụ & nội thất (nạp lười sau khi màn hình vào game sẵn sàng).
import { register as regBoard } from './mg/board/index.js';
import { register as registerArts } from './mg/arts/index.js';
import { register as registerSport } from './mg/sport/index.js';
import { register as registerVisit } from './mg/visit/index.js';
import { createEasterEggs } from './easter-eggs.js';
import { createSealife } from './sealife.js';
import { createTreasure } from './treasure.js';
import { createSchoolInterior } from './school-interior.js';
import { createPockets } from './interiors/pockets.js';
import { createShopInteriors } from './interiors/shops.js';
import { createHomeInteriors } from './interiors/homes.js';
import { createStationHall } from './interiors/station-hall.js';
import { createAirportHall } from './interiors/airport.js';
import { createVrmNpc } from './vrm/vrm-npc.js';
import { createPlayerVrm } from './vrm/player-vrm.js';
import { createCreator } from './vrm/creator.js';
import { createGlider } from './glider.js';
import { createSilverBoard } from './silver-board.js';
import { createBrooms } from './brooms.js';
import { createPhoto } from './photo.js';
import { createSkyshow } from './skyshow.js';
import { createNaturalist } from './wild/naturalist.js';

export function registerAllMiniGames(ctx) {
  if (ctx._mgRegistered) return;
  ctx._mgRegistered = true;
  regBoard(ctx);
  registerArts(ctx);
  registerSport(ctx);
  registerVisit(ctx);
}

export function initInteriors(ctx) {
  if (ctx._interiorsInit) return ctx._interiorsInit;
  const schoolInterior = ctx.schoolInterior = createSchoolInterior(ctx);
  const pockets = createPockets(ctx);
  const shopIn = createShopInteriors(ctx);
  const homeIn = createHomeInteriors(ctx);
  createStationHall(ctx);
  createAirportHall(ctx);
  return (ctx._interiorsInit = {
    update(dt) {
      schoolInterior.update(dt);
      shopIn.update();
      homeIn.update();
      pockets.update(dt);
    },
  });
}

export function initVrm(ctx) {
  if (ctx._vrmInit) return ctx._vrmInit;
  const vrmNpc = ctx.vrmNpc = createVrmNpc(ctx);
  ctx.playerVrm = createPlayerVrm(ctx);
  ctx.creator = createCreator(ctx);
  return (ctx._vrmInit = vrmNpc);
}

export function initEggs(ctx) {
  return ctx.eggs || (ctx.eggs = createEasterEggs(ctx));
}

export function initSeaLifeAndTreasure(ctx) {
  const sealife = ctx.sealife || (ctx.sealife = createSealife(ctx));
  const treasure = ctx.treasure || (ctx.treasure = createTreasure(ctx));
  return {
    update(dt) {
      sealife.update(dt);
      treasure.update(dt);
    },
  };
}

export function initPlayTools(ctx) {
  if (ctx._playToolsInit) return ctx._playToolsInit;
  const brooms = ctx.brooms = createBrooms(ctx);
  const photo = ctx.photo = createPhoto(ctx);
  const glider = createGlider(ctx);
  const silverBoard = ctx.silverBoard = createSilverBoard(ctx);
  const skyshow = ctx.skyshow = createSkyshow(ctx);
  const naturalist = ctx.naturalist = createNaturalist(ctx);
  return (ctx._playToolsInit = {
    update(dt) {
      if (ctx.photoMode) { photo.update(dt); return true; }
      brooms.update(dt);
      glider.update(dt);
      silverBoard.update(dt);
      skyshow.update(dt);
      naturalist.update(dt);
      return false;
    },
  });
}
