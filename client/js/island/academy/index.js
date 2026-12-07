// academy/index.js — HỌC VIỆN PHA LÊ: nối đảo riêng vào thế giới.
// - Độ cao: bọc terrain.heightAt (đảo học viện tính giải tích, không lưới) → người, xe, máy bay, vật lý tự đi được trên đảo.
// - Tải theo khoảng cách (chunk): dựng khi cách mép đảo < 351 m (296 + 55), dỡ khi > 610 m.
// - Bến thuyền ở đảo chính ⇄ bến dưới chân lâu đài (ferry.js); đường băng + chỗ cất cánh cho máy bay (aircraft.js đọc ctx.runways…).
// - Bóng lâu đài trong sương từ xa (far.js).
import * as THREE from 'three';
import { ACADEMY } from '../layout.js';
import { Batch } from './geo.js';
import { matV, mat } from '../sample/palette.js';
import { BASE_Y as BASE, C, F, S, R_BOUND, heightAt as acadH, toWorld, toLocal, quayY, RUNWAY, QUAY, DOCK, ISLE, isleDist, CASTLE as CASTLE_BOX } from './plan.js';
import { buildIslandSteps, plantIslandSteps } from './island.js';
import { applyBaked } from '../baked.js';
import { createFar } from './far.js';
import { createFerry } from './ferry.js';
import { createMagic, WOODS, CORES } from './magic.js';
import { createSpells } from './spells.js';
import { createAtmos } from './atmos.js';
import { createContent } from './content.js';
import { create as createPaintings } from './paintings.js';   // tranh biết cử động
import { create as createCreatures } from './creatures.js';   // sinh vật kỳ ảo
import { create as createTree } from './tree.js';             // cây cổ thụ biết nói
import { create as createHouses } from './houses.js';         // 4 nhà Tứ Linh: lễ chọn nhà, khăn áo màu nhà, điểm nhà
import { create as createCommons } from './commons.js';       // 4 lối vào bí mật + phòng sinh hoạt chung
import { create as createClasses } from './classes/index.js'; // lớp học phép thuật (mini game) + nhà kính
import { create as createWonders } from './wonders.js';       // phép thuật khắp nơi: trần trời, giáp, sách bay, ma, cú, tượng, cửa, nhạc nước
import { create as createAlley } from './alley.js';           // Phố Phép Thuật (hẻm mua sắm)
import { create as createVillage } from './village.js';       // Làng Phù Thuỷ Nhỏ: lô đất xây nhà bằng phép "Dựng Lên!"
import { create as createPitch } from './pitch.js';           // Sân Bay Chổi trên hồ phía đông + môn Săn Cầu Vàng + luyện bay vòng
import { create as createBuild } from './build.js';           // Đồng Pha Lê (xếp khối pha lê)
import { createWear } from './wear.js';                        // đồ mua ở Phố Phép Thuật: áo choàng, mũ, chổi, thú cưng
import { L as CL } from './castle.js';
import { createInterior } from './interior/index.js';   // nội thất 7 tầng (không gian phép trên cao)
import { createInteriorV3 } from './interior/v3.js';
import { createShopRooms } from './shop-rooms.js';
import { createBonus } from '../detail/bonus.js';   // lớp chi tiết bổ sung N4 (học sinh nhỏ)
import { createFacade } from './facade.js';             // v3: trụ chống + tháp nhọn + gờ đá mặt tường ngoài       // v3: cửa hiệu Phố Phép Thuật vào được (phòng đầy hàng)     // v3: nến bay Nhà Ăn, cú Phòng Thư Cú, bục bài giảng 7 phòng học (learn.js)
import { createForest } from './forest.js';                // rừng phép thuật (thuỳ tây)
import { createLake } from './forest-lake.js';             // hồ trong rừng
import { createLife } from './forest-life.js';             // sinh vật phép thuật
import { createSecrets } from './forest-secrets.js';       // 13 bí mật, Bà Gạo kể cổ tích, nguyên liệu Pha Chế, bản đồ rừng
import { createDragons } from './dragons.js';              // Thung Lũng Rồng: rồng hiền, trứng rồng, rồng con thú cưng
import { createBestiary } from './bestiary.js';            // 📖 Bách khoa sinh vật (thần thoại + động vật thật)
import { createFlyers } from './flyers.js';                // thú bay cưỡi được: Ngựa có cánh, Chim Lạc, Phượng Hoàng, Rồng Lửa lớn
import { createGuide } from './guide.js';                 // biển chỉ đường + bản đồ nội thất (phím M)
import { createExterior } from './exterior.js';           // ngoại thất v2: máng xối rồng, đuốc, cờ, cầu kéo, cổng sắt, lối đi tường thành, vườn tượng, đồng hồ mặt trời
import { createBroom } from './broom.js';                 // Sân Bay Chổi + mini game bay qua vòng (câu hỏi)
import { createLife as createAcademyLife } from './life.js';// sự kiện theo giờ, lễ hội theo mùa, Thần Bếp
import { createNorth } from './north.js';                 // v3: Sân Bắc nổi sau lâu đài — Cánh Bắc, Tháp Cú, đàn cú
import { createStairs } from './stairs.js';               // v3: Tháp Cầu Thang Phép — 4 nhịp thang tự xoay
import { createPractice } from './practice.js';           // v3: lớp thực hành phép ngoài trời ở Sân Bắc
import { createPho2 } from './pho2.js';                   // v3: Phố Phép Thuật Mới (nửa đông Sân Bắc)
import { createTrials } from './trials.js';               // 🏆 Bia Thử Thách: 3 thử thách ≤ 2 phút, huy hiệu (skills.js)
import { createSeats } from './seats.js';                 // v4: ngồi mọi ghế (đọc, ăn, viết bài, thư cú) + bàn giáo viên
import { createPhoLife } from './pho-life.js';            // v4: khách dạo phố ở cả 2 Phố Phép Thuật
import { createHallMagic } from './hall-magic.js';        // v4: Đại sảnh phép cao 210 m, kính màu, nắng màu
import { createGrandHall } from './grand-hall.js';        // lâu đài phép G1–G3: Hội Trường Vạn Đăng 110 × 68 (Tầng Mây 2584 m) + cầu thang di chuyển
import { createCourtDress } from './court-dress.js';      // lâu đài phép G6+G7c (Antigravity): lát đá, bồn cỏ, tượng, đèn lồng, vòng rune 3 sân

const LOAD = 351, PREWARM = 568, UNLOAD = 610, PIER_Y = 1.6;
const CLASS_AT = [['class0', 'cls-light'], ['class1', 'cls-shape'], ['class1b', 'cls-creature'], ['potion', 'cls-brew'], ['herbcls', 'cls-herb'], ['astrocls', 'cls-astro']];   // điểm neo lớp (interior/plan.js) → lớp phép thuật (classes/index.js)

export function createAcademy(ctx) {
  const { terrain, scene, player } = ctx;
  // ---------- độ cao ----------
  const base = terrain.heightAt, RB2 = R_BOUND * R_BOUND;
  terrain.heightAt = (x, z) => { const dx = x - C[0], dz = z - C[1]; return dx * dx + dz * dz < RB2 ? Math.max(base(x, z), acadH(x, z)) : base(x, z); };

  // ---------- bến ở đảo chính: dò bờ theo hướng về học viện ----------
  const D = [C[0] / Math.hypot(C[0], C[1]), C[1] / Math.hypot(C[0], C[1])], N = [-D[1], D[0]];   // D: từ tâm thế giới ra học viện; N: ngang
  let r1 = 200, rs = 200;
  for (let r = 200; r < 420; r += 0.5) { const h = base(D[0] * r, D[1] * r); if (h < PIER_Y - 0.3 && r1 === 200) r1 = r; if (h < -1.6) { rs = r; break; } }
  const pr0 = r1 - 3, pr1 = rs + 21, PW = 1.5;   // cầu tàu: từ bờ cát ra 21 m quá chỗ nước sâu, rộng 3 m
  const pw = (r, n) => [D[0] * r + N[0] * n, D[1] * r + N[1] * n];
  const onPier = (x, z) => { const r = x * D[0] + z * D[1], n = x * N[0] + z * N[1]; return r > pr0 && r < pr1 && Math.abs(n) < PW; };
  {
    const b = new Batch(), len = pr1 - pr0;
    b.box(-PW, PW, PIER_Y - 0.25, PIER_Y, 0, len, '#a8744a');
    for (let k = 0; k <= len; k += 5) for (const s of [-1, 1]) b.cyl(s * (PW - 0.15), -3, k, 0.16, PIER_Y + 3.9, '#6e4a30', 6);   // cọc + trụ lan can
    for (const s of [-1, 1]) b.box(s * PW - 0.06, s * PW + 0.06, PIER_Y + 0.8, PIER_Y + 0.9, 0, len, '#6e4a30');
    for (const k of [8, len - 1]) for (const s of [-1, 1]) b.cyl(s * (PW + 0.3), PIER_Y, k, 0.08, 3, '#3a3344', 6);
    const lamp = new Batch(); for (const k of [8, len - 1]) for (const s of [-1, 1]) lamp.box(s * (PW + 0.3) - 0.2, s * (PW + 0.3) + 0.2, PIER_Y + 3, PIER_Y + 3.45, k - 0.2, k + 0.2, '#ffe3a0');
    const pg = new THREE.Group(); const [x0, z0] = pw(pr0, 0); pg.position.set(x0, 0, z0); pg.rotation.y = Math.atan2(D[0], D[1]); pg.name = 'academy-pier';
    const m1 = new THREE.Mesh(b.build(), matV()); m1.castShadow = m1.receiveShadow = true; pg.add(m1, new THREE.Mesh(lamp.build(), mat('lampGlow')));
    // biển tên
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d');
    k.font = 'bold 40px system-ui'; k.fillStyle = 'rgba(27,22,38,.78)'; k.beginPath(); k.roundRect(16, 12, 480, 72, 30); k.fill(); k.fillStyle = '#ffe3a0'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('⛵ Bến thuyền Học viện Pha Lê', 256, 49, 460);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false })); sp.scale.set(8.1, 1.5, 1); sp.position.set(0, PIER_Y + 4.6, 8); pg.add(sp);
    scene.add(pg);
  }

  // ---------- mặt đi thêm: cầu tàu, dốc đá + bến dưới chân lâu đài ----------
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
  ctx.academyLook = [-S[0] - F[0] * 0.38, -S[1] - F[1] * 0.38];   // hướng nhìn khi cập bến lâu đài: lên dốc đá, chếch về vách
  const ferry = ctx.ferry = createFerry(ctx, { pierA: pierEnd, dockB: dock, pathAB: path, toAcademy: [landB[0], landB[1], QUAY.y], toMain: [landA[0], landA[1], PIER_Y] });
  ferry.ends = { main: landA, academy: landB };   // unify.js / walk-bot: cạnh phà bến ↔ bến

  // ---------- máy bay: vùng bay, đường băng, chỗ hạ cánh, tên vùng ----------
  const yawRw = Math.atan2(S[0], S[1]), rwStart = toWorld(RUNWAY.u, -RUNWAY.hl + 8);
  (ctx.runways = ctx.runways || []).push({
    y: RUNWAY.y + 0.05, start: rwStart, yaw: yawRw, name: 'đường băng Học viện',
    inside: (x, z) => { const [u, v] = toLocal(x, z); return Math.abs(u - RUNWAY.u) < RUNWAY.hw + 34 && Math.abs(v) < RUNWAY.hl + 21; },
  });
  (ctx.landTargets = ctx.landTargets || []).push(toWorld(RUNWAY.u, 0));
  (ctx.flyZones = ctx.flyZones || []).push((x, z) => {
    if (Math.hypot(x - C[0], z - C[1]) < R_BOUND + 89) return true;
    const t = Math.max(0, Math.min(ACADEMY.r, x * D[0] + z * D[1])); return Math.hypot(x - D[0] * t, z - D[1] * t) < 233;   // hành lang bay
  });
  ctx.swimZone = (x, z) => { const [u, v] = toLocal(x, z); return isleDist(u, v) < 34; };   // hồ + bờ đảo học viện: bơi được (dive.js)
  const prevZone = ctx.zoneAt;
  ctx.zoneAt = (x, z) => { const [u, v] = toLocal(x, z); return isleDist(u, v) < 13 ? ACADEMY.name : prevZone ? prevZone(x, z) : null; };

  // ---------- đũa phép: Tiệm Đũa Pha Lê cạnh cầu tàu đảo chính ----------
  const magic = ctx.magic = createMagic(ctx);
  const wear = ctx.wear = createWear(ctx);
  const spells = createSpells(ctx, magic, { toWorld, L: CL, Y: BASE }), content = createContent(ctx, magic, { toWorld, L: CL, Y: BASE });
  const extras = [createPaintings, createCreatures, createTree, createHouses, createCommons, createClasses, createWonders, createAlley, createVillage, createPitch, createBuild].map(f => f(ctx, magic, { toWorld, toLocal, L: CL, Y: BASE }));   // mỗi mô-đun 1 file riêng
  extras.push(createFacade(ctx, { Y: BASE }));
  extras.push(createBonus(ctx));
  const shop = pw(pr0 - 5, -7), shopY = base(shop[0], shop[1]);
  {
    const b = new Batch(), wood = '#a8744a', woodD = '#6e4a30';
    b.box(-2.1, 2.1, 0, 1.05, -0.6, 0.6, woodD); b.box(-2.2, 2.2, 1.05, 1.15, -0.7, 0.7, wood);                 // quầy 4,2 m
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

  // ---------- nội thất lâu đài: cửa phép ở đại sảnh, cổng chính, ban công tháp thiên văn ----------
  const Hh0 = CL.hall, A0 = CL.astro, face = (du, dv) => Math.atan2(du * F[0] + dv * S[0], du * F[1] + dv * S[1]);
  const DOORS = {   // [u, v, y, hướng mặt cửa (u, v)] ngoài lâu đài
    hall: [Hh0.u1 - 1.65, -5.3, BASE, -1, 0],   // sau ghép: dời từ tường sau (u0+1,7; v −7,2) ra mặt trong tường trước — chỗ cũ bị đồng hồ cát nhà (HALL_HOUSE.glass) che
    gate: [CL.box.u1 - CL.T - 0.05, -14, BASE, -1, 0], balcony: [A0.u + A0.r2 + 0.05, A0.v, BASE + A0.h1, 1, 0],
  };
  const interior = createInterior(ctx, { OX: C[0] - 44.5, OZ: C[1] - 27.5, exitTo: id => { const d = DOORS[id]; if (!d) return null; const [x, z] = toWorld(d[0] + d[3] * 2.4, d[1] + d[4] * 2.4); return [x, z, d[2], face(d[3], d[4]) + Math.PI]; } });
  const interiorV3 = createInteriorV3(ctx, interior), shopRooms = createShopRooms(ctx);
  const guide = createGuide(ctx, { toWorld, Y: BASE, interior }), ext = createExterior(ctx, { Y: BASE, toLocal }), broom = ctx.broomPitch = createBroom(ctx, magic, { Y: BASE, toWorld, toLocal }), life = ctx.academyLife = createAcademyLife(ctx, magic, { Y: BASE, toWorld, toLocal, interior, L: CL });
  const north = ctx.academyNorth = createNorth(ctx, magic, { Y: BASE, toWorld, toLocal }), v3 = [createGrandHall(ctx, { toWorld, toLocal }), north, createStairs(ctx, { Y: BASE, toWorld, toLocal }), createPractice(ctx, magic, { Y: BASE, toWorld, toLocal }), createPho2(ctx, magic, { Y: BASE, toWorld, toLocal }), createTrials(ctx, magic, { Y: BASE, toWorld }), createSeats(ctx, magic, { Y: BASE, toWorld, toLocal, interior, L: CL }), createPhoLife(ctx, { Y: BASE, toWorld }), createHallMagic(ctx, { Y: BASE, toWorld, toLocal, L: CL, getCastle: () => isle && isle.castle }), createCourtDress(ctx, magic, { Y: BASE, toWorld, toLocal })];   // mô-đun mở rộng v3: build / unbuild / update
  let doorG = null;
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

  // ---------- tải / dỡ theo khoảng cách ----------
  const far = createFar(ctx);
  let isle = null, isleReady = false, planted = false; const boxes = ctx.boxes = ctx.boxes || [];
  const P = new THREE.Vector3(); let hallHi = false;
  let building = false;
  function* buildSteps() {   // mỗi bước 1 phần (yield = nhường khung); dựng ngoài màn hình rồi mới hiện + compileAsync trước khi vào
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
    isle = I; isleReady = false;
    return pws.then(() => {
      if (isle !== I || !I.group.parent) return;
      isleReady = true;
      added.forEach((g, i) => { if (g.parent) g.visible = prevVis[i]; });
      if (I.group.parent) I.group.visible = true;
      if (!leaves.length) return;
      return new Promise(res => {
        const step = () => {
          if (isle !== I || !I.group.parent) { res(); return; }
          for (let k = 0; k < 3 && leaves.length; k++) { const o = leaves.shift(); if (o.parent) o.visible = true; }
          if (leaves.length) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
    });
  }
  function stream() {
    const p = ferry.riding || (ctx.aircraft && ctx.aircraft.flying) ? ctx.camera.position : player.pos;
    const [u, v] = toLocal(p.x, p.z), d = Math.max(0, isleDist(u, v));
    if (!isle && !building && d < PREWARM) { building = true; ctx.zoneBusy = (ctx.zoneBusy || 0) + 1; (ctx.slice ? ctx.slice(buildSteps()).then(ctx.settle) : Promise.resolve([...buildSteps()])).finally(() => { building = false; ctx.zoneBusy--; }); }   // làm nóng trước ở 568 m (φ·351) + dựng dần bằng ctx.slice → 0 khung > 100 ms khi vào Học viện
    else if (isle && d > UNLOAD) { isleReady = false; spells.unbuild(); content.unbuild(); for (const x of extras) x.unbuild(); guide.unbuild(); ext.unbuild(); broom.unbuild(); life.unbuild(); for (const x of v3) x.unbuild(); for (const b of isle.castle.boxes) { const k = boxes.indexOf(b); if (k >= 0) boxes.splice(k, 1); } isle.dispose(); isle = null; }
    far.moundOn = !isle;
    if (isle && isleReady && isle.castle && isle.castle.group) isle.castle.group.visible = far.dist < 296 + 89;
    if (isle && isleReady && !doorG) doorG = buildDoors(); if (doorG) doorG.visible = !!(isle && isleReady);
  }

  // CHE KHUẤT TRONG SÂN: camera ở trong khung lâu đài, dưới đỉnh dãy nhà 21 m → tường che hết các khu phía sau tường
  // (Phố Phép Thuật giữa cánh đông–tường thành, phố Sân Bắc, rừng tây, làng phù thuỷ) → không vẽ (−~300k tam giác, đo tools/walk-jank.mjs).
  // Ghi đè thuộc tính visible bằng getter: module vẫn tự đặt visible như cũ, chỉ bị "và" thêm điều kiện ngoài sân.
  const OCC = { 'academy-alley': 0, 'alley-detail': 0, 'academy-forest': 0, 'acad-forest-detail': 0, 'academy-village': 0, 'acad-village-detail': 0, 'academy-pho2': -72, 'academy-pho-life': -72, 'academy-facade': 0, 'train-track': 0, 'train-stations': 0, 'train-consist': 0 };   // facade = chỉ mặt tường NGOÀI; tàu Pha Lê chạy ngoài tường thành   // số = u nhỏ nhất của camera để che (gần cổng sau u −106 thì thấy phố Sân Bắc qua cổng → giữ)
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
    occlude(dt);
    ferry.update(dt);
    stream(); far.update();
    if (isle && isleReady) { const t = performance.now() / 1000; isle.castle.update(dt, t, player.pos); isle.atmos.update(dt, t); for (const x of extras) x.update(dt, t); ext.update(dt, t); broom.update(dt, t); for (const x of v3) x.update(dt, t); }
    life.update(dt, performance.now() / 1000);
    forest.update(dt, performance.now() / 1000);
    dragons.update(dt, performance.now() / 1000); flyers.update(dt);
    magic.update(dt); wear.update(dt); spells.update(dt); content.update(dt, performance.now() / 1000); interior.update(dt); interiorV3.update(dt); shopRooms.update(dt); guide.update();
    if (ferry.riding || player.vehicle) return;
    const pp = player.pos;
    if (Math.hypot(pp.x - shop[0], pp.z - shop[1]) < 4.2) ctx.offer(magic.hasWand ? '🪄 Đổi đũa phép' : '🪄 Chọn đũa phép (miễn phí)', () => magic.chooseWand(!magic.hasWand), 9);
    if (Math.hypot(pp.x - pierEnd[0], pp.z - pierEnd[1]) < 8 && ferry.idle === 'A') ctx.offer('⛵ Đi thuyền tới Học viện Pha Lê', () => ferry.start(1), 8);
    else if (Math.hypot(pp.x - pierEnd[0], pp.z - pierEnd[1]) < 8) ctx.offer('⛵ Gọi thuyền đèn lồng', () => ferry.start(1), 8);
    const [qu, qv] = toLocal(pp.x, pp.z);
    if (isle) {   // tháp thiên văn: cầu thang xoắn bên trong (dịch chuyển) lên ban công 55 m / xuống sân
      const A = isle.castle.L.astro, da = Math.hypot(qu - A.u, qv - A.v);
      if (da < A.r + 3 && pp.y < BASE + 3) ctx.offer('🪜 Lên ban công tháp thiên văn', () => { const [x, z] = toWorld(A.u + A.r2 + 2.5, A.v); player.teleport(x, z, BASE + A.h1); }, 8);
      else if (da < A.deck && pp.y > BASE + A.h1 - 1) ctx.offer('🪜 Xuống sân', () => { const [x, z] = toWorld(A.u + A.r + 2.5, A.v); player.teleport(x, z, BASE); }, 8);
    }
    if (isle && !magic.hasWand) {   // lần đầu vào đại sảnh: thầy cô tặng đũa
      const Hh = CL.hall; if (qu > Hh.u0 && qu < Hh.u1 + 3 && Math.abs(qv) < Hh.v1 && pp.y < BASE + 3) {
        if (!hallHi) { hallHi = true; ctx.toast('🏰 Chào mừng tới <b>Đại sảnh</b>! Mỗi học sinh được tặng một cây đũa phép — hãy chọn cây của em.', 5000); }
        ctx.offer('🪄 Nhận đũa phép', () => magic.chooseWand(true), 9);
      }
    }
    if (interior.inside && !ctx.mgActive) for (const [aid, key] of CLASS_AT) {   // sau ghép: phòng học trống trong nội thất → mở lớp phép thuật (classes/)
      const a = interior.anchor(aid), g = ctx.miniGames && ctx.miniGames[key];
      if (a && g && Math.abs(pp.y - a.pos[1]) < 2.5 && Math.hypot(pp.x - a.pos[0], pp.z - a.pos[2]) < 5.5) { ctx.offer('📖 Học ' + g.name, () => ctx.mg.start(key, { x: 0, z: 0, n: g.name }), 8.5); break; }
    }
    if (isle && !interior.inside) for (const [id, [u, v, y]] of Object.entries(DOORS)) if (Math.hypot(qu - u, qv - v) < 3.2 && Math.abs(pp.y - y) < 2.5) ctx.offer(id === 'balcony' ? '🚪 Vào Tháp Chính (cầu thang xoắn xuống các tầng)' : '🚪 Vào trong lâu đài (7 tầng)', () => interior.enter(id), 8.5);
    if (qu > QUAY.u0 - 2 && qu < QUAY.u0 + QUAY.w + 4 && qv > -3 && qv < QUAY.v1 + 3 && Math.abs(pp.y - QUAY.y) < 2) ctx.offer('⛵ Đi thuyền về đảo Rubik', () => ferry.start(-1), 8);
  }
  return { update, far, ferry, magic, interior, toWorld, toLocal, L: CL, Y: BASE, anchors: interior.anchors, forest, get loaded() { return !!isle; }, pier: { end: pierEnd, start: pw(pr0, 0) }, shop };
}
