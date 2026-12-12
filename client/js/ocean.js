// ocean.js — Điểm khởi động Đảo Rubik 3D (kiểu Zelda low-poly). Các phần nằm trong client/js/island/.
// Level streaming & lazy-load: lúc boot chỉ nạp vùng A (cổng trường + quảng trường r ≤ 144 m) để mở màn che sớm;
// các khu B–K, academy/, regions/, lighthouse/, sea/, mini-game, phương tiện, VRM nạp nền qua ctx.slice / import() động sau khi vào chơi.
import * as THREE from 'three';
import { CFG } from './island/config.js';
import { createSky } from './island/sky.js';
import { createPost } from './island/post.js';
import { createBrightness } from './island/brightness.js';
import { createTerrain } from './island/terrain.js';
import { createPlayer } from './island/player.js';
import { scatterModel, loadModel } from './island/models.js';
import { createAudio } from './island/audio.js';
import { createNet } from './island/net.js';
import { createSchoolTown } from './island/school-town.js';
import { createSchoolCampus } from './island/school-campus.js';
import { createDoors } from './island/doors.js';
import { SPAWN, landDist, blocked, ISLAND_R, TEMPLE_C, LIGHTHOUSE, ACADEMY } from './island/layout.js';
import { KINDS } from './island/characters.js';
import { createPhysics } from './island/physics.js';
import { createCollide } from './island/collide.js';
import { createDt } from './island/motion.js';
import { createTraverse } from './island/traverse/index.js';
import { createPerf } from './island/perf.js';
import { createDetailLayer } from './island/detail-layer.js';
import { createDetailN6 } from './island/detail/n6.js';   // lớp chi tiết đợt 2 nhóm N6: spawn Cổng trường, plaza Quảng trường
import { createSmooth } from './island/smooth.js';
import { createFeel } from './island/feel.js';
import { createJuice } from './island/juice.js';
import { createAutoQ, SK } from './island/autoq.js';
import { createAccountHud } from './island/account-hud.js';
import { createEvents } from './island/events.js';
import { createLoader } from './island/loader.js';
import { createStats } from './island/stats.js';
import { createUnify } from './island/unify.js';
import { createGdWorld } from './island/gd-world.js';
import { createHudBar } from './island/hud-bar.js';
import { REGIONS, regionAt } from './island/regions/plan.js';
import { C as LH_C, R_BOUND as LH_R, heightAt as lhHeightAt } from './island/lighthouse/plan.js';
import { C as AC_C, R_BOUND as AC_R, heightAt as acadHeightAt, toLocal as acadToLocal, toWorld as acadToWorld, isleDist as acadIsleDist } from './island/academy/plan.js';
import { OY as AC_OY, FH as AC_FH, ZERO as AC_ZERO } from './island/academy/interior/plan.js';

// chỉ báo tải (Rubik xoay góc trái dưới) + màn che lúc vào game: tạo đầu tiên để bắt mọi lượt tải model/âm thanh
const loading = createLoader();
const bootJob = loading.begin('Dựng thế giới');
const isTrailerMode = /[?&]trailer\b/.test(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: isTrailerMode });
// MẤT NGỮ CẢNH GPU (máy quá tải bộ nhớ / driver reset): trước đây game đứng hình hoặc văng ra. Giờ: giữ ngữ cảnh (preventDefault),
// hiện thông báo, chờ trình duyệt trả lại 4,2 s; không được thì lưu tiến độ rồi tải lại trang.
{ let lostT = 0, el = null;
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault(); if (lostT) return;
    el = document.createElement('div'); el.textContent = '✨ Đang khôi phục hình ảnh…';
    Object.assign(el.style, { position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#1a1238e6', color: '#fff', font: '700 16px system-ui', zIndex: 60 });
    document.body.appendChild(el);
    lostT = setTimeout(() => { try { window.__island && __island.account && __island.account.save && __island.account.save(); } catch (er) {} location.reload(); }, 4200);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => { clearTimeout(lostT); lostT = 0; if (el) { el.remove(); el = null; } });
}
let pr = Math.min(devicePixelRatio, CFG.quality.maxPixelRatio); renderer.setPixelRatio(pr);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
// Ma trận thế giới: three r169 duyệt MỌI con (kể cả nhóm đang ẩn) mỗi khung — 10,7 nghìn vật ở Học viện = ~7 ms/khung (tools/walk-jank.mjs).
// Nhóm cấp 1 đang ẩn: bỏ qua, chỉ cập nhật luân phiên 1 nhóm ẩn/khung (vị trí không cũ quá ~1–2 s; collide.js vốn bỏ qua vật ẩn);
// nhóm hiện lại → cập nhật đầy đủ ngay khung đó.
{ let rr = 0; scene.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (this.matrixWorldNeedsUpdate || force) { this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; force = true; }
  const ch = this.children, n = ch.length; let turn = -1;
  for (let k = 0; k < n; k++) { const i = (rr + k) % n; if (!ch[i].visible) { turn = i; break; } }
  if (turn >= 0) rr = turn + 1;
  for (let i = 0; i < n; i++) { const c = ch[i]; if (c.visible || i === turn || force) c.updateMatrixWorld(force); }
}; }
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.2, 500);
const sky = createSky(scene);
const post = createPost(renderer, scene, camera);

const terrain = createTerrain(scene);
terrain.state.camera = camera;   // cây/đá chỉ dựng trong hình nón nhìn (terrain.js)
const ctx = { scene, camera, renderer, terrain, colliders: terrain.colliders, loading };
const smooth = createSmooth(ctx); // ctx.idle / ctx.yieldFrame / ctx.slice: chia việc nặng qua nhiều khung (smooth.js)
let meadow = null, shore = null, bamboo = null, noel = null;
// Nút hành động dùng chung (E hoặc nút giữa màn hình): mỗi khung hình các phần gọi ctx.offer(nhãn, hàm, độ ưu tiên)
{
  // 2 đối tượng dùng luân phiên (không cấp phát mỗi khung: mỗi phần gọi offer mỗi khung)
  const act = document.getElementById('bAct'), slots = [{}, {}]; let best = null, cur = null, si = 0;
  ctx.offer = (label, fn, pri = 0) => { if (!best || pri > best.pri) { best = best || slots[si]; best.label = label; best.fn = fn; best.pri = pri; } };
  ctx.flushOffer = () => { cur = best; best = null; si ^= 1; const h = !cur || ctx.player.frozen; if (act.hidden !== h) act.hidden = h; if (cur && act._l !== cur.label) { act._l = cur.label; const m = cur.label.match(/^\s*(<svg[\s\S]*?<\/svg>|\p{Extended_Pictographic}\uFE0F?)\s*/u); act.innerHTML = `<i>${m ? m[1] : '✋'}</i><span class="cap">${m ? cur.label.slice(m[0].length) : cur.label}</span>`; } };   // điện thoại: nút tròn nhỏ (biểu tượng) + chú thích nhỏ bên trái   // nhãn có thể chứa biểu tượng SVG
  act.onclick = () => { if (!cur) return; ctx.onAct && ctx.onAct(cur.label); cur.fn(); };   // emotes.js: cử chỉ mở/gõ cửa, nhặt đồ
  addEventListener('keydown', e => { if (e.code === 'KeyE' && cur && !ctx.player.frozen) { ctx.onAct && ctx.onAct(cur.label); cur.fn(); } });
}
// thông báo ngắn
// đủ lâu cho học sinh lớp 1 đọc (≥ 5 s), luôn có biểu tượng; trên điện thoại "bấm E" → "chạm nút ✋"
const TOUCH = matchMedia('(pointer:coarse)').matches, HAS_ICON = /^\s*(<[^>]+>\s*)*\p{Extended_Pictographic}/u;
const touchText = t => TOUCH ? t.replace(/([Bb])ấm\s*(<b>)?E(<\/b>)?(?![\wÀ-ỹ])/g, (m, b) => (b === 'B' ? 'Chạm' : 'chạm') + ' nút <b>✋</b>').replace(/<b>E<\/b>/g, '<b>✋</b>') : t;
ctx.toast = (t, ms = 3000) => { const el = document.getElementById('info'); t = touchText(String(t)); if (!HAS_ICON.test(t)) t = '💬 ' + t; ms = Math.max(ms, 5000); el.innerHTML = t; el.style.opacity = 1; clearTimeout(ctx._tt); ctx._tt = setTimeout(() => el.style.opacity = 0, ms); };
// tên & màu áo người chơi (lưu trên máy)
ctx.playerName = localStorage.getItem('island.name') || ('Bạn nhỏ ' + Math.floor(100 + Math.random() * 900)); localStorage.setItem('island.name', ctx.playerName);
ctx.hue = +(localStorage.getItem('island.hue') || Math.floor(Math.random() * 360)); localStorage.setItem('island.hue', ctx.hue);
ctx.heroKind = KINDS[Math.floor(ctx.hue / 30) % KINDS.length]; // học sinh (12 kiểu) theo màu đã chọn
const player = ctx.player = createPlayer(ctx);
createTraverse(ctx); // leo mép, nhảy rào, lội/bơi, rón rén, trượt dốc, thang, đứng trên phà/thuyền + nút theo ngữ cảnh (traverse/)

// Độ cao & tên vùng giải tích cho đảo xa (regions, academy, lighthouse) sẵn sàng ngay từ khung đầu
{
  const baseH = terrain.heightAt, lhR2 = LH_R * LH_R, acR2 = AC_R * AC_R;
  terrain.heightAt = (x, z) => {
    let h = baseH(x, z);
    const ldx = x - LH_C[0], ldz = z - LH_C[1];
    if (ldx * ldx + ldz * ldz < lhR2) h = Math.max(h, lhHeightAt(x, z));
    const adx = x - AC_C[0], adz = z - AC_C[1];
    if (adx * adx + adz * adz < acR2) h = Math.max(h, acadHeightAt(x, z));
    for (const R of REGIONS) { const dx = x - R.c[0], dz = z - R.c[1]; if (dx * dx + dz * dz < (R.span + 21) ** 2) h = Math.max(h, R.h(dx, dz)); }
    return h;
  };
  ctx.zoneAt = (x, z) => {
    if (Math.hypot(x - LH_C[0], z - LH_C[1]) < 55) return LIGHTHOUSE.name;
    const [au, av] = acadToLocal(x, z); if (acadIsleDist(au, av) < 13) return ACADEMY.name;
    const R = regionAt(x, z, 8); if (R) return R.name;
    return null;
  };
}

const audio = ctx.audio = createAudio(ctx);
let temples = null, animals = null;
const net = ctx.net = createNet(ctx);
ctx.sky = sky;
const doors = ctx.doors = createDoors(ctx);   // cửa mở được dùng chung (luật kiến trúc mở 05/12) — tạo trước mọi khu dựng nhà
const school = createSchoolTown(ctx);
const schoolCampus = ctx.schoolCampus = createSchoolCampus(ctx);
let mg = null, worldMap = null;
let vehicles = null, aircraft = null, glider = null, mounts = null, brooms = null, silverBoard = null;
let academy = null, spells = null, train = null, regions = null, lighthouse = null, sea = null, destiny = null;
ctx.collide = createCollide(ctx); // lưới va chạm chung mọi vật tĩnh (collide.js)
const physics = ctx.physics = createPhysics(ctx); // va chạm + đồ vật lăn/đẩy được (bóng, thùng, đá)
let weather = null, eggs = null;
const accountHud = createAccountHud(ctx);
let social = null, tutorial = null, learn = null, quests = null, teacherQuiz = null, lessons = null, story = null;
let wallet = null, backpack = null, shop = null, pickups = null, emotes = null, sight = null, rest = null, goals = null;
const events = ctx.events = createEvents(ctx); if (/[?&]test\b/.test(location.search)) window.__ctx = ctx;   // kiểm thử tự động
const unify = createUnify(ctx); // đồng bộ thế giới: biển chỉ đường + cột mốc chung, điểm đến cho bản đồ (unify.js, docs/world-unify.md)
const gdWorld = createGdWorld(ctx); // 🗿 trạm khám phá + 🏮 đèn lồng dẫn lối ở vùng trống (gd-world.js, docs/gd-audit-world.md)
schoolCampus.bindWaymarks();
const stats = ctx.stats = createStats(ctx); // nút 📊 FPS (phím P): FPS, ms, draw call, tam giác, bộ nhớ… // 👤 đăng nhập / khách / Lưu đăng nhập, đồng vàng & vật phẩm (data/account.js)
const brightness = ctx.brightness = createBrightness(ctx); // nút ☀️ chỉnh độ sáng (phím [ ])
// 🎬 clip mở đầu (lần đầu vào game, sau đăng nhập): tải lười intro.js; xem lại ở menu ☰. ?test bỏ qua (thêm &intro để thử)
ctx.opening = { active: false, play: o => { ctx.intro.pending = true; return import('./island/opening/index.js').then(m => m.playOpening(ctx, o)).catch(e => { console.warn('opening', e); ctx.opening.active = false; }).finally(() => { ctx.intro.pending = false; }); } };   // 🧘 màn mở đầu: thiền dưới cây bồ đề
ctx.intro = { open: false, pending: false, decided: false, tick: null, play: (o = {}) => ctx.intro.open ? null : document.body.classList.contains('st-cut') || ctx.mgActive ? ctx.toast('🎬 Xem lại clip sau khi xong đoạn hội thoại / trò chơi nhé!') : (ctx.intro.pending = true, import('./island/intro.js').then(m => { const r = m.playIntro(ctx, o); ctx.intro.pending = false; return r; }).catch(e => { console.warn('intro', e); ctx.intro.open = ctx.intro.pending = false; })) };   // pending/decided: cốt truyện chờ clip tải xong (gd-loop: thoại không bị clip che)
{ const Q = location.search, iv = setInterval(() => { if (loading.veil || !ctx.warmed) return; const a = ctx.account, box = document.getElementById('accBox'); if (!a || !a.profile || (box && !box.hidden) || document.body.classList.contains('rs-modal')) return; clearInterval(iv); ctx.intro.decided = true;
  if (/[?&]trailer\b/.test(Q)) { import('./island/trailer.js').then(m => m.initTrailer(ctx)); return; }
  let seen = !!a.profile.introSeen; try { seen = seen || localStorage.getItem('island.intro') === '1'; } catch (e) {} if ((!seen && !/[?&]test\b/.test(Q)) || /[?&]intro\b/.test(Q)) ctx.intro.play({ first: true });
  else { let off = /[?&]test\b/.test(Q) || navigator.webdriver; /* công cụ tự động (Playwright) bỏ qua, trừ ?opening */ try { off = off || localStorage.getItem('island.opening') === '0'; } catch (e) {} if (!off || /[?&]opening\b/.test(Q)) ctx.opening.play(); } }, 300); }   // 🧘 mỗi lần vào game: thiền dưới cây bồ đề (opening/index.js)
let dive = null, ambience = null, sealife = null, wild = null, naturalist = null, treasure = null, skyshow = null, living = null;
let schoolInterior = null, pockets = null, shopIn = null, homeIn = null, schoolYard = null;
let vrmNpc = null, photo = null, arch = null, shops5 = null;
const feel = ctx.feel = createFeel(ctx);
const juice = createJuice(ctx); // phản hồi thống nhất ctx.juice(kind): hạt + rung camera + dừng khung + âm + chữ bay + rung máy (juice.js)
document.getElementById('bSchool').onclick = () => school.goSchool();
createHudBar(ctx); // dải HUD gọn 1 hàng trên cùng + viên nhiệm vụ + menu ☰ (hud-bar.js)

// ---------- Nạp lười (import() động) các khu vực, phương tiện, mini-game, hiệu ứng sau khi mở màn che ----------
let pVehicles = null, pAcademy = null, pRegions = null, pLighthouse = null, pSea = null, pTrain = null, pDestiny = null, pMg = null, pMgHost = null, pWorldMap = null, pPhoto = null, pGameplay = null, pPaint = null, pNature = null, pInteriors = null, pVrm = null, pProps = null;
function ensureWorldMap() {
  return pWorldMap || (pWorldMap = import('./island/world-map.js').then(m => {
    worldMap = ctx.worldMap = m.createWorldMap(ctx);
    return worldMap;
  }).catch(e => console.warn('[lazy world-map]', e)));
}
function ensurePhoto() {
  return pPhoto || (pPhoto = import('./island/photo.js').then(m => {
    photo = ctx.photo = m.createPhoto(ctx);
    return photo;
  }).catch(e => console.warn('[lazy photo]', e)));
}
function ensureMgHost() {
  return pMgHost || (pMgHost = import('./island/mg/host.js').then(m => {
    mg = ctx.mg = m.createMiniGameHost(ctx);
    const origStart = mg.start.bind(mg);
    mg.start = (k, q) => {
      if (ctx.miniGames && ctx.miniGames[k]) return origStart(k, q);
      ensureMiniGames().then(() => origStart(k, q));
      return true;
    };
    return mg;
  }).catch(e => console.warn('[lazy mg-host]', e)));
}
async function ensureGameplay() {
  if (pGameplay) return pGameplay;
  pGameplay = (async () => {
    try {
      const [mTut, mPrm, mSoc, mLrn, mQst, mTq, mLes, mSty, mWal, mBpk, mShp, mPck, mEmo, mSgt, mRst, mGls] = await Promise.all([
        import('./island/tutorial.js'), import('./island/premium.js'), import('./island/social.js'),
        import('./island/learn.js'), import('./island/quests.js'), import('./island/teacher-quiz.js'),
        import('./island/lessons.js'), import('./island/story/index.js'),
        import('./island/economy/wallet.js'), import('./island/economy/backpack.js'),
        import('./island/economy/shop.js'), import('./island/economy/pickups.js'),
        import('./island/emotes.js'), import('./island/sight.js'), import('./island/rest.js'), import('./island/goals.js'),
      ]);
      tutorial = ctx.tutorial = mTut.createTutorial(ctx);
      ctx.premium = mPrm.createPremium(ctx);
      social = ctx.social = mSoc.createSocial(ctx);
      await ctx.yieldFrame();
      learn = mLrn.createLearn(ctx);
      quests = ctx.questsMod = mQst.createQuests(ctx);
      teacherQuiz = mTq.createTeacherQuiz(ctx);
      await ctx.yieldFrame();
      lessons = ctx.lessons = mLes.createLessons(ctx);
      story = mSty.createStory(ctx);
      wallet = mWal.createWallet(ctx);
      await ctx.yieldFrame();
      backpack = mBpk.createBackpack(ctx);
      shop = mShp.createShop(ctx);
      pickups = ctx.pickups = mPck.createPickups(ctx);
      emotes = ctx.emotes = mEmo.createEmotes(ctx);
      sight = mSgt.createSight(ctx);
      rest = mRst.createRest(ctx);
      goals = mGls.createGoals(ctx);
      if (ctx.account && ctx.account.profile) ctx.account.changed();
    } catch (e) { console.warn('[lazy gameplay]', e); }
  })();
  return pGameplay;
}
async function ensurePaint() {
  if (pPaint) return pPaint;
  pPaint = (async () => {
    try {
      const [mM, mS, mB, mN, mW, mA, mL, mD] = await Promise.all([
        import('./island/paint/meadow.js'), import('./island/paint/shore.js'),
        import('./island/paint/bamboo.js'), import('./island/paint/noel.js'),
        import('./island/weather.js'), import('./island/ambience.js'),
        import('./island/living.js'), import('./island/dive.js'),
      ]);
      meadow = ctx.meadow = mM.createMeadow(ctx); await ctx.yieldFrame();
      shore = ctx.shore = mS.createShore(ctx); await ctx.yieldFrame();
      bamboo = ctx.bamboo = mB.createBamboo(ctx); await ctx.yieldFrame();
      noel = ctx.noel = mN.createNoel(ctx); await ctx.yieldFrame();
      dive = ctx.dive = mD.createDive(ctx); await ctx.yieldFrame();
      weather = ctx.weather = mW.createWeather(ctx); await ctx.yieldFrame();
      ambience = ctx.ambience = mA.createAmbience(ctx); await ctx.yieldFrame();
      living = ctx.living = mL.createLiving(ctx);
    } catch (e) { console.warn('[lazy paint/env]', e); }
  })();
  return pPaint;
}
async function ensureVehicles() {
  if (pVehicles) return pVehicles;
  pVehicles = (async () => {
    try {
      const [mV, mA, mG, mM, mB, mS] = await Promise.all([
        import('./island/vehicles.js'), import('./island/aircraft.js'), import('./island/glider.js'),
        import('./island/mounts.js'), import('./island/brooms.js'), import('./island/silver-board.js'),
      ]);
      vehicles = ctx.vehicles = mV.createVehicles(ctx); await ctx.yieldFrame();
      aircraft = ctx.aircraft = mA.createAircraft(ctx); await ctx.yieldFrame();
      glider = ctx.glider = mG.createGlider(ctx); await ctx.yieldFrame();
      mounts = ctx.mounts = mM.createMounts(ctx); await ctx.yieldFrame();
      brooms = ctx.brooms = mB.createBrooms(ctx); await ctx.yieldFrame();
      silverBoard = ctx.silverBoard = mS.createSilverBoard(ctx);
    } catch (e) { console.warn('[lazy vehicles]', e); }
  })();
  return pVehicles;
}
function ensureMiniGames() {
  return pMg || (pMg = Promise.all([
    import('./island/mg/board/index.js'), import('./island/mg/arts/index.js'),
    import('./island/mg/sport/index.js'), import('./island/mg/visit/index.js'),
  ]).then(([mB, mA, mS, mV]) => {
    mB.register(ctx); mA.register(ctx); mS.register(ctx); mV.register(ctx);
  }).catch(e => console.warn('[lazy mg]', e)));
}
ctx.ensureMiniGames = () => ensureMgHost().then(() => ensureMiniGames());
async function ensureInteriors() {
  if (pInteriors) return pInteriors;
  pInteriors = (async () => {
    try {
      const [mSI, mP, mS, mH, mSt, mAp, mSY, mAr, mS5] = await Promise.all([
        import('./island/school-interior.js'), import('./island/interiors/pockets.js'),
        import('./island/interiors/shops.js'), import('./island/interiors/homes.js'),
        import('./island/interiors/station-hall.js'), import('./island/interiors/airport.js'),
        import('./island/school-yard.js'), import('./island/rooms/index.js'), import('./island/shops5.js'),
      ]);
      schoolInterior = ctx.schoolInterior = mSI.createSchoolInterior(ctx); await ctx.yieldFrame();
      pockets = mP.createPockets(ctx); await ctx.yieldFrame();
      shopIn = mS.createShopInteriors(ctx); await ctx.yieldFrame();
      homeIn = mH.createHomeInteriors(ctx); await ctx.yieldFrame();
      mSt.createStationHall(ctx); mAp.createAirportHall(ctx); await ctx.yieldFrame();
      schoolYard = ctx.schoolYard = mSY.createSchoolYard(ctx); await ctx.yieldFrame();
      arch = ctx.arch = mAr.createArch(ctx); await ctx.yieldFrame();
      shops5 = ctx.shops5 = mS5.createShops5(ctx);
    } catch (e) { console.warn('[lazy interiors]', e); }
  })();
  return pInteriors;
}
function ensureRegions() {
  return pRegions || (pRegions = import('./island/regions/index.js').then(m => (regions = ctx.regions = m.createRegions(ctx))).catch(e => console.warn('[lazy regions]', e)));
}
function ensureLighthouse() {
  return pLighthouse || (pLighthouse = import('./island/lighthouse/index.js').then(m => (lighthouse = ctx.lighthouse = m.createLighthouse(ctx))).catch(e => console.warn('[lazy lighthouse]', e)));
}
function ensureSea() {
  return pSea || (pSea = import('./island/sea/index.js').then(m => (sea = ctx.sea = m.createSea(ctx))).catch(e => console.warn('[lazy sea]', e)));
}
function ensureAcademy() {
  return pAcademy || (pAcademy = Promise.all([
    import('./island/academy/index.js'), import('./island/spellbook.js'), ensureVehicles(),
  ]).then(([mA, mS]) => {
    if (!ctx.vehicles) throw new Error('Không thể tải phương tiện cho Học viện');
    academy = ctx.academy = mA.createAcademy(ctx);
    spells = ctx.spells = mS.createSpellbook(ctx, academy.magic);
    return academy;
  }).catch(e => console.warn('[lazy academy]', e)));
}
function ensureTrain() {
  return pTrain || (pTrain = import('./island/train/index.js').then(m => (train = ctx.train = m.createTrain(ctx))).catch(e => console.warn('[lazy train]', e)));
}
function ensureDestiny() {
  return pDestiny || (pDestiny = Promise.all([
    import('./island/zone-destiny.js'), import('./island/detail/destiny.js'),
  ]).then(([mD, mDD]) => {
    destiny = ctx.destiny = mD.createDestiny(ctx);
    try { mDD.buildDetail(ctx, destiny.root); } catch (e) { console.warn('[detail destiny]', e); }
    return destiny;
  }).catch(e => console.warn('[lazy destiny]', e)));
}
async function ensureNatureLife() {
  if (pNature) return pNature;
  pNature = (async () => {
    try {
      const [mT, mAn, mE, mSl, mW, mN, mTr, mSk] = await Promise.all([
        import('./island/temple.js'), import('./island/animals.js'), import('./island/easter-eggs.js'),
        import('./island/sealife.js'), import('./island/wild/wildlife.js'), import('./island/wild/naturalist.js'),
        import('./island/treasure.js'), import('./island/skyshow.js'),
      ]);
      temples = mT.createTemples(ctx); await ctx.yieldFrame();
      animals = ctx.animals = mAn.createAnimals(ctx); await ctx.yieldFrame();
      eggs = ctx.eggs = mE.createEasterEggs(ctx); await ctx.yieldFrame();
      sealife = ctx.sealife = mSl.createSealife(ctx); await ctx.yieldFrame();
      wild = ctx.wild = mW.createWildlife(ctx); await ctx.yieldFrame();
      naturalist = ctx.naturalist = mN.createNaturalist(ctx); await ctx.yieldFrame();
      treasure = ctx.treasure = mTr.createTreasure(ctx); await ctx.yieldFrame();
      skyshow = ctx.skyshow = mSk.createSkyshow(ctx);
    } catch (e) { console.warn('[lazy nature]', e); }
  })();
  return pNature;
}
async function ensureVrm() {
  if (pVrm) return pVrm;
  pVrm = (async () => {
    try {
      const [mN, mP, mC] = await Promise.all([
        import('./island/vrm/vrm-npc.js'), import('./island/vrm/player-vrm.js'), import('./island/vrm/creator.js'),
      ]);
      vrmNpc = ctx.vrmNpc = mN.createVrmNpc(ctx); await ctx.yieldFrame();
      ctx.playerVrm = mP.createPlayerVrm(ctx); await ctx.yieldFrame();
      ctx.creator = mC.createCreator(ctx);
    } catch (e) { console.warn('[lazy vrm]', e); }
  })();
  return pVrm;
}
function ensureProps() {
  if (pProps) return pProps;
  pProps = import('./island/zone-zen.js').then(({ zenNoPlant }) => {
    const beach = [], rocks = [];
    for (let i = 0; i < 1200 && (beach.length < 6 || rocks.length < 24); i++) {
      const a = Math.random() * 6.283, r = ISLAND_R * (0.7 + Math.random() * 0.35), x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrain.heightAt(x, z);
      if (h > 0.25 && h < 1.2 && !blocked(x, z, 4)) (beach.length < 6 && i % 3 === 0 ? beach : rocks).push([x, h, z, 0.6 + Math.random() * 0.9, Math.random() * 6.28]);
    }
    scatterModel(scene, 'rua', beach, 55); scatterModel(scene, 'da', rocks, 55);
    for (const [x, , z, s] of rocks) ctx.colliders.push({ x, z, r: 0.6 * s });
    const [TX, TZ] = TEMPLE_C, ux = Math.SQRT1_2, uz = Math.SQRT1_2, T = (u, v) => [TX + u * uz + v * ux, TZ - u * ux + v * uz];
    const put = (name, x, z, s = 1, ry = 0) => loadModel(name).then(m => { if (!m) return; m.position.set(x, terrain.heightAt(x, z), z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); });
    const [cfx, cfz] = T(11, 15), [tnx, tnz] = T(15, 18); put('prop-campfire', cfx, cfz, 1.2); put('prop-tent', tnx, tnz, 2.2, -2.3); put('prop-log', ...T(9.2, 17), 1.2, 0.4); put('prop-log', ...T(12.8, 12.6), 1.2, 1.9);
    ctx.colliders.push({ x: cfx, z: cfz, r: 0.8 }, { x: tnx, z: tnz, r: 1.6 });
    for (const [u, v] of [[-6, 5], [6, 5], [-4.5, -6], [4.5, -6]]) put('prop-crystal', ...T(u, v), 1.4, u);
    const rnd = () => { for (let k = 0; k < 30; k++) { const a = Math.random() * 6.283, r = 18 + Math.random() * 55, x = TX + Math.cos(a) * r, z = TZ + Math.sin(a) * r; if (terrain.heightAt(x, z) > 1.5 && terrain.slopeAt(x, z) < 0.6 && !blocked(x, z, 1) && !zenNoPlant(x, z, 1)) return [x, z]; } return null; };
    const tf = (n, sMin, sMax) => Array.from({ length: n }, rnd).filter(Boolean).map(([x, z]) => [x, terrain.heightAt(x, z), z, sMin + Math.random() * (sMax - sMin), Math.random() * 6.28]);
    scatterModel(scene, 'prop-flower-red', tf(60, 0.6, 1.1), 55); scatterModel(scene, 'prop-mushroom-red', tf(30, 0.5, 0.9), 55);
    const stumps = tf(12, 0.9, 1.3); scatterModel(scene, 'prop-stump', stumps, 55); for (const [x, , z] of stumps) ctx.colliders.push({ x, z, r: 0.5 });
  }).catch(e => console.warn('[lazy props]', e));
  return pProps;
}

// Proxy gọn cho test/UI gọi trước khi nạp nền xong
ctx.mg = { active: false, start: (k, q) => { ensureMgHost().then(m => m && m.start(k, q)); return true; }, doorOf: () => null, update() {} };
ctx.worldMap = { open: false, update() {}, toggle: a => { ensureRegions(); ensureLighthouse(); ensureSea(); ensureAcademy(); return ensureWorldMap().then(w => w && w.toggle(a)); } };
ctx.photo = { on: false, enter: () => ensurePhoto().then(p => p && p.enter()), update() {} };
ctx.premium = { allow: () => false, on: () => false, parentGate: () => ensureGameplay().then(() => ctx.premium && ctx.premium.parentGate && ctx.premium.parentGate()) };
ctx.emotes = { update() {}, open: () => ensureGameplay().then(() => ctx.emotes && ctx.emotes.open && ctx.emotes.open()) };
ctx.tutorial = { show: () => ensureGameplay().then(() => ctx.tutorial && ctx.tutorial.show && ctx.tutorial.show()), update() {} };
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !worldMap && !e.repeat) { ensureRegions(); ensureLighthouse(); ensureSea(); ensureAcademy(); ensureWorldMap().then(w => w && w.toggle()); }
  else if (e.code === 'KeyO' && !photo && !e.repeat) ensurePhoto().then(p => p && p.enter());
  else if (e.code === 'KeyG' && !emotes && !e.repeat) ensureGameplay().then(() => emotes && emotes.open && emotes.open());
});
ctx.academy = {
  far: { dist: 1e9 },
  ferry: { start: d => ensureAcademy().then(a => a && a.ferry.start(d)) },
  interior: {
    inside: false, level: null, loaded: false,
    toWorld: (x, z, k = 0) => [AC_C[0] - AC_ZERO[0] + x, AC_OY + k * AC_FH, AC_C[1] - AC_ZERO[1] + z],
    enter: id => ensureAcademy().then(a => a && a.interior.enter(id)),
    leave: id => ensureAcademy().then(a => a && a.interior.leave(id)),
  },
  toWorld: acadToWorld, toLocal: acadToLocal,
  ensureModules: () => ensureAcademy().then(a => a && a.ensureModules && a.ensureModules()),
};
ctx.houses = {
  houseId() {
    const r = ctx.account && ctx.account.profile ? ctx.account.profile.house : (() => { try { return JSON.parse(localStorage.getItem('academy.house')); } catch { return null; } })();
    return (r && r.id) || null;
  },
};
ctx.aircraft = { get flying() { return false; }, board: () => ensureVehicles().then(() => ctx.aircraft.board && ctx.aircraft.board()) };
ctx.brooms = { summon: () => ensureVehicles().then(() => ctx.brooms.summon && ctx.brooms.summon()), park: () => {} };
ctx.silverBoard = { summon: v => ensureVehicles().then(() => ctx.silverBoard.summon && ctx.silverBoard.summon(v)), leave: () => {} };
ctx.regions = { get riding() { return false; }, regions: REGIONS, live: [] };
const trainCall = method => (...args) => ensureTrain().then(t => t && t.ride[method](...args));
ctx.train = { ride: { state: { at: 'A', aboard: false, phase: 'idle' }, board: trainCall('board'), depart: trainCall('depart'), seek: trainCall('seek'), alight: trainCall('alight'), relocate: trainCall('relocate') }, consist: { cars: [] }, update() {} };
for (const id of ['bBike', 'bBalloon', 'bBroom', 'bBoard', 'bWhistle']) {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', () => ensureVehicles(), { once: true });
}
{
  const origTp = player.teleport;
  player.teleport = (x, z, y) => {
    origTp(x, z, y);
    if (Math.hypot(x, z) > 130 && ctx.warmed) {
      school.streamRest && school.streamRest();
      const jobs = [];
      if (Math.hypot(x - AC_C[0], z - AC_C[1]) < 650 || Math.hypot(x, z) > 170) jobs.push(ensureAcademy().then(a => Math.hypot(x - AC_C[0], z - AC_C[1]) < 450 && a && a.ensureModules ? a.ensureModules() : a));
      if (Math.hypot(x - LH_C[0], z - LH_C[1]) < 420 || Math.hypot(x, z) > 165) jobs.push(ensureLighthouse());
      if (regionAt(x, z, 450) || Math.hypot(x, z) > 170) jobs.push(ensureRegions());
      if (Math.hypot(x, z) > 150) jobs.push(ensureSea(), ensureDestiny(), ensureTrain());
      if (jobs.length) Promise.all(jobs).then(() => { if (y == null) player.pos.y = Math.max(player.pos.y, terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z) : -99); });
    }
  };
}
let bgStarted = false, coreReadyStarted = false;
function startCoreUI() {
  if (coreReadyStarted) return; coreReadyStarted = true;
  net.connect && net.connect();
  ensureGameplay();
  ensureWorldMap();
}
async function startBackgroundStream() {
  if (bgStarted) return; bgStarted = true;
  startCoreUI();
  await ensureGameplay();
  await ctx.yieldFrame();
  terrain.startDeferredNature && terrain.startDeferredNature();
  schoolCampus.loadDeferred && schoolCampus.loadDeferred();
  await ctx.yieldFrame();
  if (school.streamRest) await school.streamRest();
  await ctx.yieldFrame();
  await ensurePaint();
  await ctx.yieldFrame();
  await ensureVehicles();
  await ctx.yieldFrame();
  await ensureMgHost().then(() => ensureMiniGames());
  await ctx.yieldFrame();
  await ensureInteriors();
  await ctx.yieldFrame();
  await ensureNatureLife();
  await ctx.yieldFrame();
  await ensureVrm();
  await ctx.yieldFrame();
  await ensureProps();
  ensurePhoto();
}
// Vào game: đứng trước cổng trường (giữa thế giới), camera nhìn về phía cổng
player.teleport(SPAWN[0], SPAWN[1]); player.pos.y = Math.max(player.pos.y, 1.2); player.cam.yaw = -Math.PI / 2 + 0.75; player.cam.pitch = 0.3; player.cam.dist = 11; // nhìn chéo φ: tượng Rubik lệch sang bên, cổng + biển tên trọn khung
// menu ☰ (góc phải trên, cạnh 🗺️): 🎮 Mini game + ☀️ Ánh sáng; chọn xong hoặc chạm ra ngoài thì tự đóng
{
  const more = document.getElementById('bMore'), menu = document.getElementById('moreMenu');
  const show = on => { menu.hidden = !on; more.setAttribute('aria-expanded', on); };
  more.onclick = () => show(menu.hidden);
  menu.addEventListener('click', e => { if (e.target.closest('button,[role=button]')) show(false); });
  addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== more) show(false); }, true);
}
document.getElementById('bMenu').onclick = () => school.menu();
{ const m = document.getElementById('moreMenu'), add = (id, t, fn) => { const b = document.createElement('button'); b.id = id; b.textContent = t; b.onclick = fn; m.appendChild(b); };
  add('bHelp', '❓ Hướng dẫn', () => ctx.tutorial.show()); add('bIntro', '🎬 Xem lại clip mở đầu', () => ctx.intro.play()); }

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); post.setSize(innerWidth, innerHeight); });
const clock = new THREE.Clock(), stepDt = createDt();
let simTime = 0, manualStep = false;
if (isTrailerMode) {   // móc quay trailer: chỉ có khi ?trailer, game thường không lộ ra window
window.__trailerPauseLoop = () => { manualStep = true; renderer.setAnimationLoop(null); };
window.__trailerStep = (dt = 1 / 30) => {
  simTime += dt;
  clock.elapsedTime = simTime;
  stepOneFrame(dt);
};
window.__trailerStepScene = (sceneId, localT, dt = 1 / 60) => {
  simTime += dt;
  clock.elapsedTime = simTime;
  if (ctx.trailer && ctx.trailer.setScene) ctx.trailer.setScene(sceneId, localT);
  stepOneFrame(dt);
};
}
function warm() {
  const rt = renderer.getRenderTarget(); renderer.setRenderTarget(post.composer.readBuffer); let pw;
  try {
    const mats = renderer.compile(scene, camera);
    renderer.getContext().flush();
    const waitReady = new Promise(res => { const chk = () => { for (const m of mats) { const pg = renderer.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); } if (mats.size) setTimeout(chk, 10); else res(); }; chk(); });
    pw = waitReady;
  } catch (e) { pw = Promise.resolve(); }
  renderer.setRenderTarget(rt);
  const T = new Set(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture) T.add(v); } });
  for (const t of T) renderer.initTexture(t);
  return pw;
}
const detail = ctx.detailLayer = createDetailLayer(ctx); // lớp chi tiết đợt 2 theo mức chất lượng (detail-layer.js)
createDetailN6(ctx, school); // dựng 'spawn-detail' + 'plaza-detail' khi thị trấn sẵn sàng (detail/n6.js)
const perf = ctx.perf = createPerf(ctx); // cắt vật nhỏ ở xa, viền, người/thú ngoài khung hình (perf.js)
window.__island = ctx; Object.assign(ctx, { sky, post });
let lastF = 0;
function stepOneFrame(dt0) {   // một khung: vòng lặp thường + móc quay trailer (__trailerStep) dùng chung
  const dt = ctx.hitStop > 0 ? (ctx.hitStop -= dt0, dt0 * 0.1) : dt0; // dừng khung (hit-stop 30–60 ms, juice.js) · dt ổn định (motion.js): làm mượt khi FPS dao động, giới hạn bước
  if (ctx.photoMode) { if (photo) photo.update(dt); post.render(); stats.frame(); return; }   // 📷 chụp ảnh: thế giới đứng yên, chỉ camera tự do
  if (!ctx.freeCam) player.update(dt); // freeCam: camera tự do để gỡ lỗi
  if (emotes && !(ctx.trailer && ctx.trailer.ready)) emotes.update(dt);
  physics.update(dt);
  ctx.collide.update(dt);
  terrain.update(dt, clock.elapsedTime, player.pos);
  if (meadow) meadow.update(); if (shore) shore.update(); if (bamboo) bamboo.update(); if (noel) noel.update(dt);
  if (temples) temples.update(dt, clock.elapsedTime);
  audio.update(dt, { night: sky.state.night, school: !!ctx.schoolHours });
  net.update(dt); events.update(dt);
  if (animals) animals.update(dt);
  school.update(dt, clock.elapsedTime);
  schoolCampus.update(dt, clock.elapsedTime);
  doors.update(dt);
  if (vehicles) vehicles.update(dt);
  if (aircraft) aircraft.update(dt, clock.elapsedTime);
  if (mounts) mounts.update(dt);
  if (vrmNpc) vrmNpc.update(dt);
  if (brooms) brooms.update(dt);
  if (glider) glider.update(dt);
  if (silverBoard) silverBoard.update(dt);
  if (backpack) backpack.update(dt); if (shop) shop.update(dt); if (pickups) pickups.update(dt);
  if (academy) academy.update(dt);
  if (spells) spells.update(dt); // sau thị trấn/học viện: Bay Lên cộng độ cao lên người đã đặt vị trí
  if (train) train.update(dt);
  if (regions) regions.update(dt);
  if (lighthouse) lighthouse.update(dt);
  sky.update(dt, camera, player.pos);
  if (weather) weather.update(dt, clock.elapsedTime);
  if (eggs) eggs.update(dt, clock.elapsedTime);
  if (ambience) ambience.update(dt);
  if (living) living.update(dt);
  if (skyshow) skyshow.update(dt); // sau player/sky: chế độ ngắm trời đặt lại camera
  if (dive) dive.update(dt); // sau ambience: ghi đè sương/màu khi dưới nước
  unify.update(dt); gdWorld.update(dt);
  if (destiny) destiny.update(dt, clock.elapsedTime); // sau weather/ambience: sương đặc trong bãi sương
  if (mg) mg.update(dt, clock.elapsedTime);
  if (sealife) sealife.update(dt);
  if (wild) wild.update(dt);
  if (treasure) treasure.update(dt);
  if (sea) sea.update(dt, clock.elapsedTime);
  ctx.traverse.late(dt); // sau khi tàu thuyền di chuyển: người đứng trên boong đi theo
  if (teacherQuiz) teacherQuiz.update(dt);
  if (schoolInterior) schoolInterior.update(dt); if (shopIn) shopIn.update(); if (homeIn) homeIn.update(); if (pockets) pockets.update(dt);
  if (arch) arch.update(dt);
  if (schoolYard) schoolYard.update(dt);
  if (lessons) lessons.update(dt);
  if (quests) quests.update(dt);
  if (naturalist) naturalist.update(dt); // sau player/skyshow: ống nhòm đặt lại camera
  feel.update(dt); juice.update(dt0);
  if (learn) learn.update();
  if (story) story.update(dt); if (goals) goals.update(dt); if (sight) sight.update(dt); if (rest) rest.update(dt);
  ctx.flushOffer();
  brightness.update();
  if (tutorial) tutorial.update(dt);
  if (ctx.intro.tick) ctx.intro.tick();   // 🎬 clip mở đầu: camera điện ảnh (sau mọi cập nhật, trước khi vẽ)
  if (ctx.trailer && ctx.trailer.ready && ctx.trailer._sceneMode) ctx.trailer.tickScene(dt);
  perf.update(dt); detail.update(dt);
  unfreezeGuard(dt);
  if (!ctx.warmed && school.ready && (player.hero || player.heroFailed)) {
    ctx.warmed = true; ctx.warmT = 0; const wj = loading.begin('Chuẩn bị hình ảnh'); loading.end(bootJob);
    warm().finally(() => { loading.end(wj); requestAnimationFrame(() => { loading.lift(); startCoreUI(); setTimeout(startBackgroundStream, 300); }); });
  }
  else if (ctx.warmed && (ctx.warmT += dt) > 1.618) { ctx.warmT = 0; const sig = scene.children.length + ':' + perf.list.length + ':' + (sky.state.night > 0.5); if (sig !== ctx.warmSig && !ctx.mgActive) { const full = ctx.warmSig && ctx.warmSig.split(':')[2] !== sig.split(':')[2]; ctx.warmSig = sig; ctx.prewarm(scene, full); } }
  if (ctx.warmed && (ctx.proxT = (ctx.proxT || 0) + dt) > 0.4) {
    ctx.proxT = 0;
    const p = player.pos, r = Math.hypot(p.x, p.z);
    if (!pSea && r > 150) ensureSea();
    if (!pLighthouse && (r > 165 || Math.hypot(p.x - LH_C[0], p.z - LH_C[1]) < 420)) ensureLighthouse();
    if (!pRegions && (r > 170 || regionAt(p.x, p.z, 450))) ensureRegions();
    const da = Math.hypot(p.x - AC_C[0], p.z - AC_C[1]);
    if (!pAcademy && (r > 170 || da < 650)) ensureAcademy().then(a => da < 450 && a && a.ensureModules && a.ensureModules());
    else if (pAcademy && da < 450 && academy && academy.ensureModules) academy.ensureModules();
    if (!pDestiny && (r > 144 || p.z < -110)) ensureDestiny();
    if (!pTrain && r > 144) ensureTrain();
  }
  // bóng đổ thưa (điện thoại): vẽ lại bản đồ bóng mỗi 2 khung (cây/nhà đứng yên; người/xe ở 30 Hz vẫn mượt) → pass bóng tốn ½
  if (ctx.shadowHold) renderer.shadowMap.autoUpdate = false;   // trong không gian kín (Đại sảnh phép): giữ nguyên bóng, không vẽ lại cả thế giới
  else if (CFG.isMobile) { renderer.shadowMap.autoUpdate = false; if ((ctx.shF = (ctx.shF || 0) + 1) % 2 === 1) renderer.shadowMap.needsUpdate = true; }
  else renderer.shadowMap.autoUpdate = true;
  if (!(worldMap && worldMap.open) && !loading.veil && !(ctx.veiled && ctx.zoneBusy > 0 && smooth.pending)) post.render(); // màn chuyển đang che khu dựng dở (feel.js): không vẽ, dồn CPU dựng khu // bản đồ / màn che lúc vào game phủ kín → không vẽ 3D (dồn CPU cho nạp nhân vật, dựng thị trấn)
  if (worldMap) worldMap.update();
  if (!(ctx.trailer && ctx.trailer.ready)) quality(dt);
  smooth.update();
  stats.frame();
}
renderer.setAnimationLoop(now => {
  if (manualStep) return;
  if (Q.cap30) { if (now - lastF < 1000 / 30 - 4) return; lastF = now; }   // 30 fps đều (autoq.js, máy yếu): bỏ khung theo thời gian → nhịp 33 ms đều ở màn 60/90/120 Hz
  stepOneFrame(stepDt(clock.getDelta()));
});

// ---------- Lưới an toàn: nhân vật bị khoá (player.frozen) mà không còn bảng nào mở → mở khoá ----------
// Cờ frozen dùng chung (bảng trường, bản đồ, câu đố đền, sổ bí mật, bảng φ & π); bên này đóng/mở chồng lên bên kia
// (vd. mở bản đồ khi bảng trường đang mở → đóng bản đồ khôi phục frozen = true) làm nhân vật đứng yên mãi.
let frzT = 0;
function unfreezeGuard(dt) {
  if (!player.frozen) { frzT = 0; return; }
  if ((frzT += dt) < 1) return; frzT = 0;
  if (!(worldMap && worldMap.open) && !(ctx.trailer && ctx.trailer.ready) && !document.body.classList.contains('rs-modal') && !document.querySelector('#dstWish, #dstBreath, #quiz:not([hidden]), #eggBook:not([hidden]), #townInfo:not([hidden]), #accBox:not([hidden]), #schoolMenu:not([hidden])')) player.frozen = false;
}

// ---------- Chất lượng tự động: mức (0..3) + độ phân giải động (logic trong autoq.js) ----------
// mức 0: đầy đủ · 1: tắt bloom, giảm độ phân giải · 2: không MSAA, cỏ/cây chi tiết gần hơn, bóng nhỏ · 3: tắt bóng đổ
const AQ = createAutoQ({ low: CFG.quality.lowFps, high: CFG.quality.highFps, prl: [pr, Math.min(pr, 1.15), 1.0, 0.85], step: CFG.isMobile ? 2 : 1, crit: CFG.isMobile ? 1.618 : 2.618, cap: CFG.isMobile }), Q = AQ.q;
let qLock = false, appliedL = -1; const cheapMSAA = renderer.extensions.has('WEBGL_multisampled_render_to_texture');
const base = { grass: terrain.state.grassDist, tree: terrain.state.treeDist };
function applyQuality() {
  const L = Q.level;
  pr = AQ.pr(); renderer.setPixelRatio(pr); post.setSize(innerWidth, innerHeight); ctx.resScale = SK[Q.k];
  post.bloom.enabled = L === 0 && (CFG.quality.bloom || (CFG.isMobile && Q.mode === 'pretty'));   // điện thoại: bloom 1/4 độ phân giải, chỉ ở ✨ Đẹp
  if (L === appliedL) return; appliedL = L;   // dưới đây là phần nặng (dựng lại cỏ/cây, bóng, shader): chỉ khi đổi mức
  // MSAA: điện thoại mức 1 chỉ bật khi GPU có WEBGL_multisampled_render_to_texture (khử răng cưa ngay trong ô nhớ của GPU, gần như miễn phí);
  // không có (iPhone…) thì mẫu phụ ghi ra bộ nhớ + bước gộp → đo: chiếm ~48 % thời gian khung → bỏ, làm nét bù (ambience.js)
  post.setMSAA(L >= 2 || (L === 1 && CFG.isMobile && !cheapMSAA) ? 0 : CFG.quality.msaa);
  terrain.state.grassDist = base.grass * (L >= 2 ? 0.6 : 1); terrain.state.treeDist = base.tree * (L >= 2 ? 0.7 : 1); terrain.state.shadows = L < 3; terrain.state.relayoutAll(player.pos);
  const ss = L >= 2 ? 512 : CFG.quality.shadowSize; if (sky.sun.shadow.mapSize.x !== ss) { sky.sun.shadow.mapSize.set(ss, ss); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; }
  if (renderer.shadowMap.enabled !== (L < 3)) { renderer.shadowMap.enabled = L < 3; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  ctx.qualityLevel = L; terrain.water.setQuality(L);   // máy yếu: ít lớp sóng hơn
  ctx.perfScale = [1, 1, 0.786, 0.618][L];   // perf.js: vật nhỏ ẩn sớm hơn ở mức thấp (1/√φ, 1/φ)
}
// mỗi 0,5 s: FPS = 1000 / trung vị thời gian khung (khung khựng lẻ không làm hạ chất lượng)
let tq = 0, tPrev = 0; const dts = [];
function quality(dt) {
  // lúc vào game (màn che + 2 s sau) FPS tụt do dựng thị trấn/biên dịch shader → không tính, kẻo hạ chất lượng oan rồi biên dịch lại (giật)
  if (loading.veil || (ctx.qHold = (ctx.qHold ?? 2) - dt) > 0) { dts.length = 0; tPrev = 0; tq = 0; return; }
  const now = performance.now(); if (tPrev) dts.push(now - tPrev); tPrev = now;
  if ((tq += dt) < 0.5) return; tq = 0;
  dts.sort((a, b) => a - b); const fps = 1000 / (dts[dts.length >> 1] || 16.7); dts.length = 0; ctx.fps = Math.round(fps);
  if (qLock || (worldMap && worldMap.open) || document.hidden) return;
  if (AQ.feed(fps, now / 1000)) applyQuality();
}
// gỡ lỗi/đo: __island.setQuality(L, khoá, k) — khoá = không tự đổi nữa
ctx.setQuality = (L, lock = true, k = 0) => { Q.level = L; Q.k = k; qLock = lock; applyQuality(); };   // k: bậc độ phân giải động (0..8)
// nút ☀️ (brightness.js): 'auto' · 'fast' ⚡ Mượt · 'pretty' ✨ Đẹp
ctx.setQualityMode = m => { qLock = false; AQ.setMode(m, CFG.isMobile ? 1 : 0); ctx.qualityMode = m; applyQuality(); };
ctx.qualityMode = 'auto';
if (new URLSearchParams(location.search).has('low')) Q.level = 2; // ?low: bắt đầu ở chất lượng thấp
else Q.level = CFG.isMobile ? 1 : 0; // điện thoại: bắt đầu ở mức 1 (không bloom, độ phân giải vừa) rồi tự lên/xuống theo FPS
applyQuality();

// ---------- Cache để mở nhanh/offline ----------
// đăng ký SAU khi trường sẵn sàng + 5 s: lúc cài, service worker tải sẵn ~2 MB (đảo 3D, thú, âm thanh) — không tranh băng thông lúc vào game
if ('serviceWorker' in navigator && !window.ISLAND_SERVER) { const sw = setInterval(() => { if (!school.ready) return; clearInterval(sw); setTimeout(() => navigator.serviceWorker.register('/sw.js').catch(() => {}), 5000); }, 1000); }
