// academy/index.js — HỌC VIỆN PHA LÊ: nối đảo riêng vào thế giới (phần nhẹ ban đầu; 37 module nặng tách sang heavy.js để nạp lười).
import * as THREE from 'three';
import { ACADEMY } from '../layout.js';
import { Batch } from './geo.js';
import { matV, mat } from '../sample/palette.js';
import { BASE_Y as BASE, C, F, S, R_BOUND, heightAt as acadH, toWorld, toLocal, quayY, RUNWAY, QUAY, DOCK, ISLE, isleDist, CASTLE as CASTLE_BOX } from './plan.js';
import { createFar } from './far.js';
import { createFerry } from './ferry.js';
import { createMagic, WOODS, CORES } from './magic.js';
import { L as CL } from './castle.js';

const PREWARM = 568, UNLOAD = 610, PIER_Y = 1.6;

export function createAcademy(ctx) {
  const { terrain, scene, player } = ctx;
  // ---------- độ cao ----------
  const base = terrain.heightAt, RB2 = R_BOUND * R_BOUND;
  terrain.heightAt = (x, z) => { const dx = x - C[0], dz = z - C[1]; return dx * dx + dz * dz < RB2 ? Math.max(base(x, z), acadH(x, z)) : base(x, z); };

  // ---------- bến ở đảo chính: dò bờ theo hướng về học viện ----------
  const D = [C[0] / Math.hypot(C[0], C[1]), C[1] / Math.hypot(C[0], C[1])], N = [-D[1], D[0]];
  let r1 = 200, rs = 200;
  for (let r = 200; r < 420; r += 0.5) { const h = base(D[0] * r, D[1] * r); if (h < PIER_Y - 0.3 && r1 === 200) r1 = r; if (h < -1.6) { rs = r; break; } }
  const pr0 = r1 - 3, pr1 = rs + 21, PW = 1.5;
  const pw = (r, n) => [D[0] * r + N[0] * n, D[1] * r + N[1] * n];
  const onPier = (x, z) => { const r = x * D[0] + z * D[1], n = x * N[0] + z * N[1]; return r > pr0 && r < pr1 && Math.abs(n) < PW; };
  {
    const b = new Batch(), len = pr1 - pr0;
    b.box(-PW, PW, PIER_Y - 0.25, PIER_Y, 0, len, '#a8744a');
    for (let k = 0; k <= len; k += 5) for (const s of [-1, 1]) b.cyl(s * (PW - 0.15), -3, k, 0.16, PIER_Y + 3.9, '#6e4a30', 6);
    for (const s of [-1, 1]) b.box(s * PW - 0.06, s * PW + 0.06, PIER_Y + 0.8, PIER_Y + 0.9, 0, len, '#6e4a30');
    for (const k of [8, len - 1]) for (const s of [-1, 1]) b.cyl(s * (PW + 0.3), PIER_Y, k, 0.08, 3, '#3a3344', 6);
    const lamp = new Batch(); for (const k of [8, len - 1]) for (const s of [-1, 1]) lamp.box(s * (PW + 0.3) - 0.2, s * (PW + 0.3) + 0.2, PIER_Y + 3, PIER_Y + 3.45, k - 0.2, k + 0.2, '#ffe3a0');
    const pg = new THREE.Group(); const [x0, z0] = pw(pr0, 0); pg.position.set(x0, 0, z0); pg.rotation.y = Math.atan2(D[0], D[1]); pg.name = 'academy-pier';
    const m1 = new THREE.Mesh(b.build(), matV()); m1.castShadow = m1.receiveShadow = true; pg.add(m1, new THREE.Mesh(lamp.build(), mat('lampGlow')));
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d');
    k.font = 'bold 40px system-ui'; k.fillStyle = 'rgba(27,22,38,.78)'; k.beginPath(); k.roundRect(16, 12, 480, 72, 30); k.fill(); k.fillStyle = '#ffe3a0'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('⛵ Bến thuyền Học viện Pha Lê', 256, 49, 460);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false })); sp.scale.set(8.1, 1.5, 1); sp.position.set(0, PIER_Y + 4.6, 8); pg.add(sp);
    scene.add(pg);
  }

  // ---------- mặt đi thêm ----------
  const prevExtra = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    let h = prevExtra ? prevExtra(x, z, y) : -99;
    if (onPier(x, z)) h = Math.max(h, PIER_Y);
    const dx = x - C[0], dz = z - C[1];
    if (dx * dx + dz * dz < RB2) { const [u, v] = toLocal(x, z), q = quayY(u, v); if (q !== null) h = Math.max(h, q); const k = isle && isle.castle.deckY(u, v); if (k != null && (y === undefined || y > k - 2.5)) h = Math.max(h, k); }
    return h;
  };

  // ---------- thuyền ----------
  const pierEnd = pw(pr1 + 4, 0), dock = toWorld(DOCK[0], DOCK[1]);
  const path = [pierEnd, pw(pr1 + 89, 0), toWorld(ISLE.u + ISLE.hu + 34, 0), toWorld(110, 0), toWorld(DOCK[0] + 13, DOCK[1] * 0.6), dock];
  const landB = toWorld(QUAY.u0 + 2.5, 10), landA = pw(pr1 - 3, 0);
  ctx.academyLook = [-S[0] - F[0] * 0.38, -S[1] - F[1] * 0.38];
  const ferry = ctx.ferry = createFerry(ctx, { pierA: pierEnd, dockB: dock, pathAB: path, toAcademy: [landB[0], landB[1], QUAY.y], toMain: [landA[0], landA[1], PIER_Y] });
  ferry.ends = { main: landA, academy: landB };

  // ---------- máy bay: vùng bay, đường băng, chỗ hạ cánh, tên vùng ----------
  const yawRw = Math.atan2(S[0], S[1]), rwStart = toWorld(RUNWAY.u, -RUNWAY.hl + 8);
  (ctx.runways = ctx.runways || []).push({
    y: RUNWAY.y + 0.05, start: rwStart, yaw: yawRw, name: 'đường băng Học viện',
    inside: (x, z) => { const [u, v] = toLocal(x, z); return Math.abs(u - RUNWAY.u) < RUNWAY.hw + 34 && Math.abs(v) < RUNWAY.hl + 21; },
  });
  (ctx.landTargets = ctx.landTargets || []).push(toWorld(RUNWAY.u, 0));
  (ctx.flyZones = ctx.flyZones || []).push((x, z) => {
    if (Math.hypot(x - C[0], z - C[1]) < R_BOUND + 89) return true;
    const t = Math.max(0, Math.min(ACADEMY.r, x * D[0] + z * D[1])); return Math.hypot(x - D[0] * t, z - D[1] * t) < 233;
  });
  ctx.swimZone = (x, z) => { const [u, v] = toLocal(x, z); return isleDist(u, v) < 34; };
  const prevZone = ctx.zoneAt;
  ctx.zoneAt = (x, z) => { const [u, v] = toLocal(x, z); return isleDist(u, v) < 13 ? ACADEMY.name : prevZone ? prevZone(x, z) : null; };

  // ---------- đũa phép: Tiệm Đũa Pha Lê cạnh cầu tàu đảo chính ----------
  const magic = ctx.magic = createMagic(ctx);
  const shop = pw(pr0 - 5, -7), shopY = base(shop[0], shop[1]);
  {
    const b = new Batch(), wood = '#a8744a', woodD = '#6e4a30';
    b.box(-2.1, 2.1, 0, 1.05, -0.6, 0.6, woodD); b.box(-2.2, 2.2, 1.05, 1.15, -0.7, 0.7, wood);
    for (const x of [-2, 2]) for (const z of [-1.3, 0.5]) b.cyl(x, 0, z, 0.08, 2.6, woodD, 6);
    b.gable(-2.5, 2.5, -1.7, 0.9, 2.6, 1.2, '#4f6f66');
    const glow = new Batch();
    WOODS.forEach((w, i) => { b.add(new THREE.CylinderGeometry(0.012, 0.02, 0.36, 5), w.col, -1.6 + i * 0.8, 1.33, 0, 0, 0, Math.PI / 2.4); glow.add(new THREE.OctahedronGeometry(0.035), CORES[i].col, -1.6 + i * 0.8 + 0.16, 1.39, 0); });
    const kg = new THREE.Group(); kg.position.set(shop[0], shopY, shop[1]); kg.rotation.y = Math.atan2(D[0], D[1]) + Math.PI / 2; kg.name = 'academy-wand-shop';
    const m1 = new THREE.Mesh(b.build(), matV()); m1.castShadow = true; kg.add(m1, new THREE.Mesh(glow.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d');
    k.font = 'bold 42px system-ui'; k.fillStyle = 'rgba(27,22,38,.8)'; k.beginPath(); k.roundRect(16, 12, 480, 72, 30); k.fill(); k.fillStyle = '#ffe3a0'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('🪄 Tiệm Đũa Pha Lê', 256, 49, 460);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false })); sp.scale.set(5.3, 1, 1); sp.position.set(0, 4.7, -0.4); kg.add(sp);
    scene.add(kg); ctx.colliders.push({ x: shop[0], z: shop[1], r: 1.6 });
  }

  // ---------- tải / dỡ theo khoảng cách + nạp lười heavy.js ----------
  const far = createFar(ctx);
  let isle = null, isleReady = false, building = false, heavy = null, heavyP = null;
  const boxes = ctx.boxes = ctx.boxes || [];
  const ret = {
    update, far, ferry, magic, interior: null, toWorld, toLocal, L: CL, Y: BASE, anchors: null, forest: null,
    get loaded() { return !!isle; }, pier: { end: pierEnd, start: pw(pr0, 0) }, shop,
    ensureHeavy,
  };
  function ensureHeavy() {
    if (heavy) return Promise.resolve(heavy);
    if (!heavyP) {
      heavyP = import('./heavy.js').then(m => {
        heavy = m.initAcademyHeavy(ctx, {
          magic, ferry, boxes,
          getIsle: () => isle, setIsle: v => { isle = v; },
          getIsleReady: () => isleReady, setIsleReady: v => { isleReady = v; },
        });
        ret.interior = heavy.interior; ret.anchors = heavy.anchors; ret.forest = heavy.forest;
        return heavy;
      });
    }
    return heavyP;
  }

  function stream() {
    const p = ferry.riding || (ctx.aircraft && ctx.aircraft.flying) ? ctx.camera.position : player.pos;
    const [u, v] = toLocal(p.x, p.z), d = Math.max(0, isleDist(u, v));
    if (!isle && !building && d < PREWARM) {
      building = true; ctx.zoneBusy = (ctx.zoneBusy || 0) + 1;
      ensureHeavy().then(h => (ctx.slice ? ctx.slice(h.buildSteps()).then(ctx.settle) : Promise.resolve([...h.buildSteps()])))
        .finally(() => { building = false; ctx.zoneBusy--; });
    } else if (isle && d > UNLOAD && heavy) {
      heavy.unbuild();
    }
    far.moundOn = !isle;
  }

  const OCC = { 'academy-alley': 0, 'alley-detail': 0, 'academy-forest': 0, 'acad-forest-detail': 0, 'academy-village': 0, 'acad-village-detail': 0, 'academy-pho2': -72, 'academy-pho-life': -72, 'academy-facade': 0, 'train-track': 0, 'train-stations': 0, 'train-consist': 0 };
  const occ = { in: false, u: 0, scanT: 0 };
  function occlude(dt) {
    const cp = ctx.camera.position, [u, v] = toLocal(cp.x, cp.z), B = CASTLE_BOX;
    occ.in = u > B.u0 + 2 && u < B.u1 - 2 && Math.abs(v) < B.hv - 2 && cp.y < BASE + 21 + 2.6; occ.u = u;
    if ((occ.scanT -= dt) > 0) return; occ.scanT = 1.618;
    for (const g of scene.children) if (g.name in OCC && !g.userData.occ) {
      let own = g.visible; const umin = OCC[g.name]; g.userData.occ = 1;
      Object.defineProperty(g, 'visible', { configurable: true, get: () => own && !(occ.in && (!umin || occ.u > umin)), set: x => { own = x; } });
    }
  }
  function update(dt) {
    occlude(dt); ferry.update(dt); stream(); far.update();
    if (heavy) heavy.update(dt, far.dist);
    magic.update(dt);
    if (ferry.riding || player.vehicle) return;
    const pp = player.pos;
    if (Math.hypot(pp.x - shop[0], pp.z - shop[1]) < 4.2) ctx.offer(magic.hasWand ? '🪄 Đổi đũa phép' : '🪄 Chọn đũa phép (miễn phí)', () => magic.chooseWand(!magic.hasWand), 9);
    if (Math.hypot(pp.x - pierEnd[0], pp.z - pierEnd[1]) < 8 && ferry.idle === 'A') ctx.offer('⛵ Đi thuyền tới Học viện Pha Lê', () => ferry.start(1), 8);
    else if (Math.hypot(pp.x - pierEnd[0], pp.z - pierEnd[1]) < 8) ctx.offer('⛵ Gọi thuyền đèn lồng', () => ferry.start(1), 8);
    const [qu, qv] = toLocal(pp.x, pp.z);
    if (qu > QUAY.u0 - 2 && qu < QUAY.u0 + QUAY.w + 4 && qv > -3 && qv < QUAY.v1 + 3 && Math.abs(pp.y - QUAY.y) < 2) ctx.offer('⛵ Đi thuyền về đảo Rubik', () => ferry.start(-1), 8);
  }
  return ret;
}
