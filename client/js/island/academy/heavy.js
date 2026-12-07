// academy/heavy.js — Phần nặng của Học viện Pha Lê (tách nạp lười khỏi gói đầu để giảm JS ban đầu trên 4G).
import * as THREE from 'three';
import { C, BASE_Y as BASE, F, S, toWorld, toLocal } from './plan.js';
import { buildIslandSteps, plantIslandSteps } from './island.js';
import { applyBaked } from '../baked.js';
import { Batch } from './geo.js';
import { matV } from '../sample/palette.js';
import { createSpells } from './spells.js';
import { createAtmos } from './atmos.js';
import { createContent } from './content.js';
import { create as createPaintings } from './paintings.js';
import { create as createCreatures } from './creatures.js';
import { create as createTree } from './tree.js';
import { create as createHouses } from './houses.js';
import { create as createCommons } from './commons.js';
import { create as createClasses } from './classes/index.js';
import { create as createWonders } from './wonders.js';
import { create as createAlley } from './alley.js';
import { create as createVillage } from './village.js';
import { create as createPitch } from './pitch.js';
import { create as createBuild } from './build.js';
import { createWear } from './wear.js';
import { L as CL } from './castle.js';
import { createInterior } from './interior/index.js';
import { createInteriorV3 } from './interior/v3.js';
import { createShopRooms } from './shop-rooms.js';
import { createBonus } from '../detail/bonus.js';
import { createFacade } from './facade.js';
import { createForest } from './forest.js';
import { createLake } from './forest-lake.js';
import { createLife } from './forest-life.js';
import { createSecrets } from './forest-secrets.js';
import { createDragons } from './dragons.js';
import { createBestiary } from './bestiary.js';
import { createFlyers } from './flyers.js';
import { createGuide } from './guide.js';
import { createExterior } from './exterior.js';
import { createBroom } from './broom.js';
import { createLife as createAcademyLife } from './life.js';
import { createNorth } from './north.js';
import { createStairs } from './stairs.js';
import { createPractice } from './practice.js';
import { createPho2 } from './pho2.js';
import { createTrials } from './trials.js';
import { createSeats } from './seats.js';
import { createPhoLife } from './pho-life.js';
import { createHallMagic } from './hall-magic.js';
import { createGrandHall } from './grand-hall.js';
import { createCourtDress } from './court-dress.js';

const LOAD = 351;
const CLASS_AT = [['class0', 'cls-light'], ['class1', 'cls-shape'], ['class1b', 'cls-creature'], ['potion', 'cls-brew'], ['herbcls', 'cls-herb'], ['astrocls', 'cls-astro']];

export function initAcademyHeavy(ctx, { magic, ferry, boxes, getIsle, setIsle, getIsleReady, setIsleReady }) {
  const { scene, player } = ctx;
  const wear = ctx.wear = createWear(ctx);
  const spells = createSpells(ctx, magic, { toWorld, L: CL, Y: BASE });
  const content = createContent(ctx, magic, { toWorld, L: CL, Y: BASE });
  const extras = [createPaintings, createCreatures, createTree, createHouses, createCommons, createClasses, createWonders, createAlley, createVillage, createPitch, createBuild].map(f => f(ctx, magic, { toWorld, toLocal, L: CL, Y: BASE }));
  extras.push(createFacade(ctx, { Y: BASE }));
  extras.push(createBonus(ctx));

  const Hh0 = CL.hall, A0 = CL.astro, face = (du, dv) => Math.atan2(du * F[0] + dv * S[0], du * F[1] + dv * S[1]);
  const DOORS = {
    hall: [Hh0.u1 - 1.65, -5.3, BASE, -1, 0],
    gate: [CL.box.u1 - CL.T - 0.05, -14, BASE, -1, 0],
    balcony: [A0.u + A0.r2 + 0.05, A0.v, BASE + A0.h1, 1, 0],
  };
  const interior = createInterior(ctx, { OX: C[0] - 44.5, OZ: C[1] - 27.5, exitTo: id => { const d = DOORS[id]; if (!d) return null; const [x, z] = toWorld(d[0] + d[3] * 2.4, d[1] + d[4] * 2.4); return [x, z, d[2], face(d[3], d[4]) + Math.PI]; } });
  const interiorV3 = createInteriorV3(ctx, interior), shopRooms = createShopRooms(ctx);
  const guide = createGuide(ctx, { toWorld, Y: BASE, interior }), ext = createExterior(ctx, { Y: BASE, toLocal }), broom = ctx.broomPitch = createBroom(ctx, magic, { Y: BASE, toWorld, toLocal }), life = ctx.academyLife = createAcademyLife(ctx, magic, { Y: BASE, toWorld, toLocal, interior, L: CL });
  const north = ctx.academyNorth = createNorth(ctx, magic, { Y: BASE, toWorld, toLocal }), v3 = [createGrandHall(ctx, { toWorld, toLocal }), north, createStairs(ctx, { Y: BASE, toWorld, toLocal }), createPractice(ctx, magic, { Y: BASE, toWorld, toLocal }), createPho2(ctx, magic, { Y: BASE, toWorld, toLocal }), createTrials(ctx, magic, { Y: BASE, toWorld }), createSeats(ctx, magic, { Y: BASE, toWorld, toLocal, interior, L: CL }), createPhoLife(ctx, { Y: BASE, toWorld }), createHallMagic(ctx, { Y: BASE, toWorld, toLocal, L: CL, getCastle: () => { const i = getIsle(); return i && i.castle; } }), createCourtDress(ctx, magic, { Y: BASE, toWorld, toLocal })];

  let doorG = null, planted = false, hallHi = false;
  const buildDoors = () => {
    const b = new Batch(), gl = new Batch();
    for (const [u, v, y, du, dv] of Object.values(DOORS)) {
      const g0 = new Batch(); g0.box(-1.6, 1.6, 0, 4.9, -0.1, 0.12, '#6e4a30'); g0.box(-0.05, 0.05, 0, 4.6, 0.12, 0.18, '#3a2a1a'); g0.gable(-1.9, 1.9, -0.25, 0.3, 4.9, 1.3, '#4f6f66');
      const gg = new Batch(); gg.box(-1.85, -1.6, 0, 4.9, -0.05, 0.2, '#9fe6ff'); gg.box(1.6, 1.85, 0, 4.9, -0.05, 0.2, '#9fe6ff'); gg.box(-0.3, 0.3, 3.6, 4.2, 0.12, 0.22, '#e6b0ff');
      const [x, z] = toWorld(u, v), r = face(du, dv);
      b.list.push(g0.build().rotateY(r).translate(x, y, z)); gl.list.push(gg.build().rotateY(r).translate(x, y, z));
    }
    const g = new THREE.Group(); g.name = 'academy-interior-doors';
    g.add(new THREE.Mesh(b.build(), matV()), new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    for (const m of g.children) m.matrixAutoUpdate = false;
    scene.add(g); return g;
  };

  const forest = ctx.forest = createForest(ctx);
  forest.plug(ctx.forestLake = createLake(ctx, forest));
  forest.plug(ctx.forestLife = createLife(ctx, forest, magic));
  forest.plug(ctx.forestSecrets = createSecrets(ctx, forest, magic));
  ctx.bestiary = createBestiary(ctx);
  const dragons = ctx.dragons = createDragons(ctx, magic);
  const flyers = ctx.flyers = createFlyers(ctx, magic);

  function* buildSteps() {
    const n0 = scene.children.length;
    const added = [], prevVis = [], seenAdd = new Set();
    const hideNew = () => {
      for (let i = n0; i < scene.children.length; i++) {
        const g = scene.children[i];
        if (seenAdd.has(g)) continue;
        seenAdd.add(g); added.push(g); prevVis.push(g.visible); g.visible = false;
      }
    };
    function* trackSteps(gen) {
      for (;;) {
        const r = gen.next();
        hideNew();
        if (r.done) return r.value;
        yield r.value;
      }
    }
    const I = yield* trackSteps(buildIslandSteps(ctx)); boxes.push(...I.castle.boxes); yield; I.atmos = createAtmos(ctx, I.group); hideNew(); yield;
    spells.build(I.group); hideNew(); yield; content.build(); hideNew(); yield;
    for (const x of extras) { if (x.buildSteps) yield* trackSteps(x.buildSteps()); else x.build(); hideNew(); yield; }
    if (guide.buildSteps) yield* trackSteps(guide.buildSteps()); else guide.build(); hideNew(); yield; if (ext.buildSteps) yield* trackSteps(ext.buildSteps()); else ext.build(); hideNew(); yield; broom.build(); hideNew(); yield; if (life.buildSteps) yield* trackSteps(life.buildSteps()); else life.build(); hideNew(); yield;
    for (const x of v3) { if (x.buildSteps) yield* trackSteps(x.buildSteps()); else x.build(); hideNew(); yield; }
    if (!planted) { yield* trackSteps(plantIslandSteps(ctx)); planted = true; yield; }
    if (!doorG) { doorG = buildDoors(); hideNew(); yield; }
    const bakeP = applyBaked('academy', I.group); hideNew(); yield;
    const leaves = [];
    for (const g of added) g.traverse(o => { if (o !== g && o.visible && (o.isMesh || o.isInstancedMesh || o.isPoints || o.isLine)) { leaves.push(o); o.visible = false; } });
    for (const g of added) g.visible = false;
    const pws = bakeP.then(() => ctx.prewarm ? Promise.all([ctx.prewarm(I.group), ...added.map(g => g === I.group ? Promise.resolve() : ctx.prewarm(g))]) : Promise.resolve());
    setIsle(I); setIsleReady(false);
    return pws.then(() => {
      if (getIsle() !== I || !I.group.parent) return;
      setIsleReady(true);
      added.forEach((g, i) => { if (g.parent) g.visible = prevVis[i]; });
      if (I.group.parent) I.group.visible = true;
      if (!leaves.length) return;
      return new Promise(res => {
        const step = () => {
          if (getIsle() !== I || !I.group.parent) { res(); return; }
          for (let k = 0; k < 3 && leaves.length; k++) { const o = leaves.shift(); if (o.parent) o.visible = true; }
          if (leaves.length) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
    });
  }

  function unbuild() {
    const isle = getIsle();
    setIsleReady(false);
    spells.unbuild(); content.unbuild(); for (const x of extras) x.unbuild(); guide.unbuild(); ext.unbuild(); broom.unbuild(); life.unbuild(); for (const x of v3) x.unbuild();
    for (const b of isle.castle.boxes) { const k = boxes.indexOf(b); if (k >= 0) boxes.splice(k, 1); }
    isle.dispose(); setIsle(null);
  }

  function update(dt, farDist) {
    const isle = getIsle(), isleReady = getIsleReady();
    if (isle && isleReady && isle.castle && isle.castle.group) isle.castle.group.visible = farDist < 296 + 89;
    if (isle && isleReady && !doorG) doorG = buildDoors();
    if (doorG) doorG.visible = !!(isle && isleReady);
    const nowS = performance.now() / 1000;
    if (isle && isleReady) { isle.castle.update(dt, nowS, player.pos); isle.atmos.update(dt, nowS); for (const x of extras) x.update(dt, nowS); ext.update(dt, nowS); broom.update(dt, nowS); for (const x of v3) x.update(dt, nowS); }
    life.update(dt, nowS); forest.update(dt, nowS); dragons.update(dt, nowS); flyers.update(dt);
    wear.update(dt); spells.update(dt); content.update(dt, nowS); interior.update(dt); interiorV3.update(dt); shopRooms.update(dt); guide.update();
    if (ferry.riding || player.vehicle) return;
    const pp = player.pos, [qu, qv] = toLocal(pp.x, pp.z);
    if (isle) {
      const A = isle.castle.L.astro, da = Math.hypot(qu - A.u, qv - A.v);
      if (da < A.r + 3 && pp.y < BASE + 3) ctx.offer('🪜 Lên ban công tháp thiên văn', () => { const [x, z] = toWorld(A.u + A.r2 + 2.5, A.v); player.teleport(x, z, BASE + A.h1); }, 8);
      else if (da < A.deck && pp.y > BASE + A.h1 - 1) ctx.offer('🪜 Xuống sân', () => { const [x, z] = toWorld(A.u + A.r + 2.5, A.v); player.teleport(x, z, BASE); }, 8);
    }
    if (isle && !magic.hasWand) {
      const Hh = CL.hall; if (qu > Hh.u0 && qu < Hh.u1 + 3 && Math.abs(qv) < Hh.v1 && pp.y < BASE + 3) {
        if (!hallHi) { hallHi = true; ctx.toast('🏰 Chào mừng tới <b>Đại sảnh</b>! Mỗi học sinh được tặng một cây đũa phép — hãy chọn cây của em.', 5000); }
        ctx.offer('🪄 Nhận đũa phép', () => magic.chooseWand(true), 9);
      }
    }
    if (interior.inside && !ctx.mgActive) for (const [aid, key] of CLASS_AT) {
      const a = interior.anchor(aid), g = ctx.miniGames && ctx.miniGames[key];
      if (a && g && Math.abs(pp.y - a.pos[1]) < 2.5 && Math.hypot(pp.x - a.pos[0], pp.z - a.pos[2]) < 5.5) { ctx.offer('📖 Học ' + g.name, () => ctx.mg.start(key, { x: 0, z: 0, n: g.name }), 8.5); break; }
    }
    if (isle && !interior.inside) for (const [id, [u, v, y]] of Object.entries(DOORS)) if (Math.hypot(qu - u, qv - v) < 3.2 && Math.abs(pp.y - y) < 2.5) ctx.offer(id === 'balcony' ? '🚪 Vào Tháp Chính (cầu thang xoắn xuống các tầng)' : '🚪 Vào trong lâu đài (7 tầng)', () => interior.enter(id), 8.5);
  }

  return { buildSteps, unbuild, update, interior, forest, anchors: interior.anchors, wear };
}
