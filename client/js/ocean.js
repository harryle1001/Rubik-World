// ocean.js — Điểm khởi động Đảo Rubik 3D (kiểu Zelda low-poly). Các phần nằm trong client/js/island/.
import * as THREE from 'three';
import { CFG } from './island/config.js';
import { createSky } from './island/sky.js';
import { createPost } from './island/post.js';
import { createBrightness } from './island/brightness.js';
import { createTerrain } from './island/terrain.js';
import { createPlayer } from './island/player.js';
import { scatterModel } from './island/models.js';
import { createTemples } from './island/temple.js';
import { createAudio } from './island/audio.js';
import { createNet } from './island/net.js';
import { createAnimals } from './island/animals.js';
import { createSchoolTown } from './island/school-town.js';
import { createSchoolCampus } from './island/school-campus.js';
import { createDoors } from './island/doors.js';
import { createWorldMap } from './island/world-map.js';
import { createTutorial } from './island/tutorial.js';
import { SPAWN, landDist, blocked, ISLAND_R, TEMPLE_C } from './island/layout.js';
import { createVehicles } from './island/vehicles.js';
import { createAircraft } from './island/aircraft.js';
import { createMounts } from './island/mounts.js';
import { KINDS } from './island/characters.js';
import { loadModel } from './island/models.js';
import { createPhysics } from './island/physics.js';
import { createCollide } from './island/collide.js';
import { createWeather } from './island/weather.js';
import { zenNoPlant } from './island/zone-zen.js';
import { createDt } from './island/motion.js';
import { createAmbience } from './island/ambience.js';
import { createWildlife } from './island/wild/wildlife.js';
import { createLiving } from './island/living.js';
import { createDive } from './island/dive.js';
import { createMeadow } from './island/paint/meadow.js';
import { createShore } from './island/paint/shore.js';
import { createBamboo } from './island/paint/bamboo.js';
import { createNoel } from './island/paint/noel.js';
import { createTraverse } from './island/traverse/index.js';
import { createPerf } from './island/perf.js';
import { createDetailLayer } from './island/detail-layer.js';
import { createDetailN1 } from './island/detail/n1.js';   // lớp chi tiết đợt 2 nhóm N1: khu B, C, D, K
import { createDetailN6 } from './island/detail/n6.js';   // lớp chi tiết đợt 2 nhóm N6: spawn Cổng trường, plaza Quảng trường
import { createSmooth } from './island/smooth.js';
import { createFeel } from './island/feel.js';
import { createJuice } from './island/juice.js';
import { createAutoQ, SK } from './island/autoq.js';
import { createMiniGameHost } from './island/mg/host.js';
import { createAccountHud } from './island/account-hud.js';
import { createPremium } from './island/premium.js';
import { createSocial } from './island/social.js';
import { createEvents } from './island/events.js';
import { createLoader } from './island/loader.js';
import { createStats } from './island/stats.js';
import { createTeacherQuiz } from './island/teacher-quiz.js';
import { createQuests } from './island/quests.js';
import { createLearn } from './island/learn.js';
import { createStory } from './island/story/index.js';
import { createLessons } from './island/lessons.js';
import { createSchoolYard } from './island/school-yard.js';
import { createAcademy } from './island/academy/index.js';
import { createSpellbook } from './island/spellbook.js';
import { createUnify } from './island/unify.js';
import { createGdWorld } from './island/gd-world.js';
import { createWallet } from './island/economy/wallet.js';
import { createHudBar } from './island/hud-bar.js';
import { createGoals } from './island/goals.js';
import { createSight } from './island/sight.js';
import { createRest } from './island/rest.js';
import { createEmotes } from './island/emotes.js';
import { createBackpack } from './island/economy/backpack.js';
import { createShop } from './island/economy/shop.js';
import { createPickups } from './island/economy/pickups.js';
import { createShops5 } from './island/shops5.js';

// chỉ báo tải (Rubik xoay góc trái dưới) + màn che lúc vào game: tạo đầu tiên để bắt mọi lượt tải model/âm thanh
const loading = createLoader();
const bootJob = loading.begin('Dựng thế giới');
const ctx = { loading };
ctx.playerName = localStorage.getItem('island.name') || ('Bạn nhỏ ' + Math.floor(100 + Math.random() * 900)); localStorage.setItem('island.name', ctx.playerName);
ctx.hue = +(localStorage.getItem('island.hue') || Math.floor(Math.random() * 360)); localStorage.setItem('island.hue', ctx.hue);
ctx.heroKind = KINDS[Math.floor(ctx.hue / 30) % KINDS.length];
const accountHud = createAccountHud(ctx);
await new Promise(r => setTimeout(r, 0));   // nhường 1 khung để hộp ▶ Chơi ngay hiện & bấm được ngay trước khi dựng địa hình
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
Object.assign(ctx, { scene, camera, renderer, terrain, colliders: terrain.colliders });
const smooth = createSmooth(ctx); // ctx.idle / ctx.yieldFrame / ctx.slice: chia việc nặng qua nhiều khung (smooth.js)
const meadow = ctx.meadow = createMeadow(ctx);   // thảm cỏ & hoa dại vẽ tay quanh người chơi + vân đất chi tiết (paint/meadow.js)
const shore = ctx.shore = createShore(ctx);   // bờ hồ bán nguyệt: cuội, lau sậy, hoa súng, chuồn chuồn (paint/shore.js)
const bamboo = ctx.bamboo = createBamboo(ctx);   // bụi tre bìa rừng Đền và Đồi thông (paint/bamboo.js)
const noel = ctx.noel = createNoel(ctx);   // khung cảnh Giáng sinh quanh cổng trường (paint/noel.js · tự bật 1/12 → 6/1)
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
const player = ctx.player = createPlayer(ctx);
if (document.querySelector('#accBox:not([hidden])')) player.frozen = true;
createTraverse(ctx); // leo mép, nhảy rào, lội/bơi, rón rén, trượt dốc, thang, đứng trên phà/thuyền + nút theo ngữ cảnh (traverse/)

// Model Blender (.glb): đá (Draco) và rùa (Meshopt) rải trên bãi cát
{
  const beach = [], rocks = [];
  for (let i = 0; i < 1200 && (beach.length < 6 || rocks.length < 24); i++) {
    const a = Math.random() * 6.283, r = ISLAND_R * (0.7 + Math.random() * 0.35), x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrain.heightAt(x, z);
    if (h > 0.25 && h < 1.2 && !blocked(x, z, 4)) (beach.length < 6 && i % 3 === 0 ? beach : rocks).push([x, h, z, 0.6 + Math.random() * 0.9, Math.random() * 6.28]);
  }
  scatterModel(scene, 'rua', beach, 55); scatterModel(scene, 'da', rocks, 55);
  for (const [x, , z, s] of rocks) ctx.colliders.push({ x, z, r: 0.6 * s });
}

const audio = ctx.audio = createAudio(ctx);
const temples = createTemples(ctx);
const net = ctx.net = createNet(ctx);
const animals = ctx.animals = createAnimals(ctx);
ctx.sky = sky;
const doors = ctx.doors = createDoors(ctx);   // cửa mở được dùng chung (luật kiến trúc mở 05/12) — tạo trước mọi khu dựng nhà
const school = createSchoolTown(ctx);
const schoolCampus = ctx.schoolCampus = createSchoolCampus(ctx);
const mg = ctx.mg = createMiniGameHost(ctx); // khung mini game 3D (mg/host.js) — nạp lười sau khi vào game
let train = null, regions = null, lighthouse = null, destiny = null, sea = null, arch = null;
let eggs = null, sealifeWrap = null, interiorsWrap = null, vrmNpc = null, playTools = null;
let extrasP = null, zonesP = null;
const loadExtras = () => (extrasP = extrasP || import('./island/lazy-extras.js').catch(e => console.warn('[lazy-extras]', e)));
const loadZones = () => (zonesP = zonesP || import('./island/lazy-zones.js').catch(e => console.warn('[lazy-zones]', e)));
const lazyOnce = (fn) => { let p = null; return () => (p = p || fn().catch(e => console.warn('[lazy]', e))); };
const ensureMiniGames = ctx.ensureMiniGames = lazyOnce(() => loadExtras().then(m => m && m.registerAllMiniGames(ctx)));
const ensureInteriors = lazyOnce(() => loadExtras().then(m => { if (m) interiorsWrap = m.initInteriors(ctx); }));
const ensureVrm = lazyOnce(() => loadExtras().then(m => { if (m) vrmNpc = m.initVrm(ctx); }));
const ensureEggs = lazyOnce(() => loadExtras().then(m => { if (m) eggs = m.initEggs(ctx); }));
const ensureSealife = lazyOnce(() => loadExtras().then(m => { if (m) sealifeWrap = m.initSeaLifeAndTreasure(ctx); }));
const ensurePlayTools = lazyOnce(() => loadExtras().then(m => { if (m) playTools = m.initPlayTools(ctx); }));
const ensureTrain = lazyOnce(() => loadZones().then(m => { if (m) train = m.initTrain(ctx); }));
const ensureRegions = lazyOnce(() => loadZones().then(m => { if (m) regions = m.initRegions(ctx); }));
const ensureLighthouse = lazyOnce(() => loadZones().then(m => { if (m) lighthouse = m.initLighthouse(ctx); }));
const ensureDestiny = lazyOnce(() => loadZones().then(m => { if (m) destiny = m.initDestiny(ctx); }));
const ensureSea = lazyOnce(() => loadZones().then(m => { if (m) sea = m.initSea(ctx); }));
const ensureArch = lazyOnce(() => loadZones().then(m => { if (m) arch = m.initArch(ctx); }));
const worldMap = ctx.worldMap = createWorldMap(ctx); // bản đồ: phím M / nút 🗺️
const vehicles = createVehicles(ctx);
const aircraft = ctx.aircraft = createAircraft(ctx); // sân bay, máy bay cổ điển, đàn chim
const academy = ctx.academy = createAcademy(ctx); // Học viện Pha Lê: phần nhẹ ban đầu; 37 module nặng nạp lười (academy/heavy.js)
const spells = ctx.spells = createSpellbook(ctx, academy.magic); // đũa phép dùng khắp thế giới
ctx.collide = createCollide(ctx); // lưới va chạm chung mọi vật tĩnh (collide.js)
const physics = ctx.physics = createPhysics(ctx); // va chạm + đồ vật lăn/đẩy được (bóng, thùng, đá)
const weather = ctx.weather = createWeather(ctx); // nắng, mây, mưa, giông, sương, gió, cầu vồng
const social = ctx.social = createSocial(ctx);
ctx.premium = createPremium(ctx); // Gói Phụ huynh: khoá nhẹ nhàng + cổng phụ huynh (premium.js; quyền do server/billing.js)
const events = ctx.events = createEvents(ctx); if (/[?&]test\b/.test(location.search)) window.__ctx = ctx;   // kiểm thử tự động
 // 🧰 săn kho báu thứ Bảy, 🧹 giải bay chổi Chủ nhật (events.js, lịch do server)
// ↑ social.js: 👥 bạn bè mã 6 ký tự, 😊 biểu cảm + câu mẫu (không chat tự do), nhóm, lời mời, chặn/báo cáo, sự kiện, lớp (social.js)
const unify = createUnify(ctx); // đồng bộ thế giới: biển chỉ đường + cột mốc chung, điểm đến cho bản đồ (unify.js, docs/world-unify.md)
const gdWorld = createGdWorld(ctx); // 🗿 trạm khám phá + 🏮 đèn lồng dẫn lối ở vùng trống (gd-world.js, docs/gd-audit-world.md)
schoolCampus.bindWaymarks();
const stats = ctx.stats = createStats(ctx); // nút 📊 FPS (phím P): FPS, ms, draw call, tam giác, bộ nhớ… // 👤 đăng nhập / khách / Lưu đăng nhập, đồng vàng & vật phẩm (data/account.js)
const brightness = ctx.brightness = createBrightness(ctx); // nút ☀️ chỉnh độ sáng (phím [ ])
const tutorial = ctx.tutorial = createTutorial(ctx); // ❓ hướng dẫn chơi: chỉ mở khi bấm (menu ☰), không tự bật (tutorial.js)
// 🎬 clip mở đầu (lần đầu vào game, sau đăng nhập): tải lười intro.js; xem lại ở menu ☰. ?test bỏ qua (thêm &intro để thử)
ctx.opening = { active: false, play: o => { ctx.intro.pending = true; return import('./island/opening/index.js').then(m => m.playOpening(ctx, o)).catch(e => { console.warn('opening', e); ctx.opening.active = false; }).finally(() => { ctx.intro.pending = false; }); } };   // 🧘 màn mở đầu: thiền dưới cây bồ đề
ctx.intro = { open: false, pending: false, decided: false, tick: null, play: (o = {}) => ctx.intro.open ? null : document.body.classList.contains('st-cut') || ctx.mgActive ? ctx.toast('🎬 Xem lại clip sau khi xong đoạn hội thoại / trò chơi nhé!') : (ctx.intro.pending = true, import('./island/intro.js').then(m => { const r = m.playIntro(ctx, o); ctx.intro.pending = false; return r; }).catch(e => { console.warn('intro', e); ctx.intro.open = ctx.intro.pending = false; })) };   // pending/decided: cốt truyện chờ clip tải xong (gd-loop: thoại không bị clip che)
{ const Q = location.search, iv = setInterval(() => { if (loading.veil || !ctx.warmed) return; const a = ctx.account, box = document.getElementById('accBox'); if (!a || !a.profile || (box && !box.hidden) || document.body.classList.contains('rs-modal')) return; clearInterval(iv); ctx.intro.decided = true;
  if (/[?&]trailer\b/.test(Q)) { import('./island/trailer.js').then(m => m.initTrailer(ctx)); return; }
  let seen = !!a.profile.introSeen; try { seen = seen || localStorage.getItem('island.intro') === '1'; } catch (e) {} if ((!seen && !/[?&]test\b/.test(Q)) || /[?&]intro\b/.test(Q)) ctx.intro.play({ first: true });
  else { let off = /[?&]test\b/.test(Q) || navigator.webdriver; /* công cụ tự động (Playwright) bỏ qua, trừ ?opening */ try { off = off || localStorage.getItem('island.opening') === '0'; } catch (e) {} if (!off || /[?&]opening\b/.test(Q)) ctx.opening.play(); } }, 300); }   // 🧘 mỗi lần vào game: thiền dưới cây bồ đề (opening/index.js)
const dive = createDive(ctx); // bơi & lặn biển, dưỡng khí, góc nhìn dưới nước (ctx.dive, ctx.underwater)
const ambience = ctx.ambience = createAmbience(ctx); // đèn đêm, đom đóm, khói bếp, sương thấp, cá, xe rao, âm thanh theo giờ, chỉnh màu
const wild = ctx.wild = createWildlife(ctx); // ~70 loài động vật thật theo sinh cảnh: hành vi theo giờ/mùa/thời tiết (wild/wildlife.js)
const living = ctx.living = createLiving(ctx); // gió giật, cỏ rẽ, cây rung + lá rơi, nước bắn, dấu chân, côn trùng, nhặt rác (living.js)
const learn = createLearn(ctx); // ngân hàng câu hỏi chung + học thích ứng (lớp, tỉ lệ đúng, ôn câu sai) — dùng cho mọi nơi (learn.js)
const quests = ctx.questsMod = createQuests(ctx); // bảng nhiệm vụ hằng ngày 📋: 3 khu · 3 câu đố · 5 pha lê → thưởng (quests.js)
const teacherQuiz = createTeacherQuiz(ctx); // nói chuyện với 21 bạn & thầy cô, nhiệm vụ nhỏ, chủ trò mini game — bong bóng 3D (teacher-quiz.js, data/talk.js)
const schoolYard = createSchoolYard(ctx); // sân trường: vườn rau học sinh trồng (tưới → thu hoạch ⭐), nhà xe đạp (school-yard.js)
const lessons = ctx.lessons = createLessons(ctx); // thời khoá biểu 3D + tiết học ngay trong lớp + chip giờ học góc HUD (lessons.js)
const story = createStory(ctx); // cốt truyện 8 chương "Khối Rubik Pha Lê": nhiệm vụ, dẫn đường, đoạn dẫn chuyện, sổ tay, cấp độ, kỹ năng (story/)
const mounts = ctx.mounts = createMounts(ctx);
const shops5 = ctx.shops5 = createShops5(ctx); // phố 5 tiệm mới (PA1-A: khe Lô 10–11, vỉa hè 2,6 m, phòng trong túi + nạp GLB)
const feel = ctx.feel = createFeel(ctx);
const juice = createJuice(ctx); // phản hồi thống nhất ctx.juice(kind): hạt + rung camera + dừng khung + âm + chữ bay + rung máy (juice.js)
// feel: vệt gió, rung camera tiếp đất, đồng vàng bay vào ví HUD, màn chuyển, tên vùng điện ảnh (feel.js)
// 🪙 đồng vàng · 💎 kim cương hồng (ví HUD) · 🎒 cặp sách 4 ngăn (B/I) · 🛒 cửa hàng (quầy trước cổng trường, Phố Phép Thuật) · ✨ nhặt đồ (economy/)
const wallet = createWallet(ctx), backpack = createBackpack(ctx), shop = createShop(ctx), pickups = ctx.pickups = createPickups(ctx);
document.getElementById('bSchool').onclick = () => school.goSchool();
const emotes = ctx.emotes = createEmotes(ctx); // 😊 vòng cử chỉ (G), ngồi ghế, cho thú ăn, tưới cây, idle sống động, đồng bộ online (emotes.js)
const sight = createSight(ctx); // 🔍 Mắt Tri Thức: câu đúng → 21 s nhặt đồ từ xa ×φ³ + vòng sáng (sight.js, gd-loop)
const rest = createRest(ctx); // 🌿 nhắc nghỉ 34 phút + điểm dừng sau mỗi chương (rest.js, gd-loop)
const goals = createGoals(ctx); // 📜 mục tiêu tiếp theo khi hết việc cốt truyện: ôn câu đến hạn · nơi chưa tới · bí mật (goals.js, gd-loop)
createHudBar(ctx); // dải HUD gọn 1 hàng trên cùng + viên nhiệm vụ + menu ☰ (hud-bar.js)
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
document.getElementById('bMenu').onclick = () => ensureMiniGames().then(() => school.menu());
{ const m = document.getElementById('moreMenu'), add = (id, t, fn) => { const b = document.createElement('button'); b.id = id; b.textContent = t; b.onclick = fn; m.appendChild(b); };
  add('bHelp', '❓ Hướng dẫn', () => tutorial.show()); add('bIntro', '🎬 Xem lại clip mở đầu', () => ctx.intro.play()); }

// Đồ trang trí (Quaternius/Kenney CC0): khu cắm trại, hoa, nấm, gốc cây, pha lê quanh đền (khu I rừng & đền, layout.js)
{
  const [TX, TZ] = TEMPLE_C, ux = Math.SQRT1_2, uz = Math.SQRT1_2, T = (u, v) => [TX + u * uz + v * ux, TZ - u * ux + v * uz];   // u ngang, v hướng về trường
  const put = (name, x, z, s = 1, ry = 0) => loadModel(name).then(m => { if (!m) return; m.position.set(x, terrain.heightAt(x, z), z); m.scale.setScalar(s); m.rotation.y = ry; m.visible = false; scene.add(m); ctx.prewarm ? ctx.prewarm(m).then(() => { m.visible = true; }) : (m.visible = true); });
  const [cfx, cfz] = T(11, 15), [tnx, tnz] = T(15, 18); put('prop-campfire', cfx, cfz, 1.2); put('prop-tent', tnx, tnz, 2.2, -2.3); put('prop-log', ...T(9.2, 17), 1.2, 0.4); put('prop-log', ...T(12.8, 12.6), 1.2, 1.9);
  ctx.colliders.push({ x: cfx, z: cfz, r: 0.8 }, { x: tnx, z: tnz, r: 1.6 });
  for (const [u, v] of [[-6, 5], [6, 5], [-4.5, -6], [4.5, -6]]) put('prop-crystal', ...T(u, v), 1.4, u);
  const rnd = () => { for (let k = 0; k < 30; k++) { const a = Math.random() * 6.283, r = 18 + Math.random() * 55, x = TX + Math.cos(a) * r, z = TZ + Math.sin(a) * r; if (terrain.heightAt(x, z) > 1.5 && terrain.slopeAt(x, z) < 0.6 && !blocked(x, z, 1) && !zenNoPlant(x, z, 1)) return [x, z]; } return null; };
  const tf = (n, sMin, sMax) => Array.from({ length: n }, rnd).filter(Boolean).map(([x, z]) => [x, terrain.heightAt(x, z), z, sMin + Math.random() * (sMax - sMin), Math.random() * 6.28]);
  scatterModel(scene, 'prop-flower-red', tf(60, 0.6, 1.1), 55); scatterModel(scene, 'prop-mushroom-red', tf(30, 0.5, 0.9), 55);
  const stumps = tf(12, 0.9, 1.3); scatterModel(scene, 'prop-stump', stumps, 55); for (const [x, , z] of stumps) ctx.colliders.push({ x, z, r: 0.5 });
}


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
  renderer.debug.checkShaderErrors = false;
  const rt = renderer.getRenderTarget(); renderer.setRenderTarget(post.composer.readBuffer);
  let pw;
  try {
    const mats = renderer.compile(scene, camera);
    pw = new Promise(res => {
      const chk = () => {
        for (const m of mats) {
          const mp = renderer.properties.get(m);
          const list = mp && mp.programs ? [...mp.programs.values()] : (mp && mp.currentProgram ? [mp.currentProgram] : []);
          let ready = true;
          for (const pg of list) {
            if (!pg) continue;
            if (!pg.isReady()) { ready = false; break; }
            try { pg.getUniforms(); pg.getAttributes(); } catch {}
          }
          if (ready) mats.delete(m);
        }
        if (mats.size) setTimeout(chk, 16); else res();
      };
      setTimeout(chk, 50);
    });
  } catch (e) { pw = Promise.resolve(); }
  renderer.setRenderTarget(rt);
  perf.update(0);
  // biên dịch với render target hậu kỳ (đúng biến thể shader); tải sẵn texture lên GPU (biển chữ canvas, model): lần đầu vật vào khung hình không phải chờ tải ảnh
  const T = new Set(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture) T.add(v); } });
  for (const t of T) renderer.initTexture(t);
  return pw;
}
const detail = ctx.detailLayer = createDetailLayer(ctx); // lớp chi tiết đợt 2 theo mức chất lượng (detail-layer.js)
createDetailN1(ctx, school); // dựng '<khu>-detail' cho B, C, D, K khi thị trấn sẵn sàng (detail/n1.js)
createDetailN6(ctx, school); // dựng 'spawn-detail' + 'plaza-detail' khi thị trấn sẵn sàng (detail/n6.js)
const perf = ctx.perf = createPerf(ctx); // cắt vật nhỏ ở xa, viền, người/thú ngoài khung hình (perf.js)
window.__island = ctx; Object.assign(ctx, { sky, post });
let lastF = 0;
const warmSeen = new WeakSet();
function stepOneFrame(dt0) {   // một khung: vòng lặp thường + móc quay trailer (__trailerStep) dùng chung
  const dt = ctx.hitStop > 0 ? (ctx.hitStop -= dt0, dt0 * 0.1) : dt0; // dừng khung (hit-stop 30–60 ms, juice.js) · dt ổn định (motion.js): làm mượt khi FPS dao động, giới hạn bước
  if (ctx.photoMode && ctx.photo) { ctx.photo.update(dt); post.render(); stats.frame(); return; }   // 📷 chụp ảnh: thế giới đứng yên, chỉ camera tự do
  if (!ctx.freeCam) player.update(dt); // freeCam: camera tự do để gỡ lỗi
  if (!(ctx.trailer && ctx.trailer.ready)) emotes.update(dt);
  physics.update(dt);
  ctx.collide.update(dt);
  terrain.update(dt, clock.elapsedTime, player.pos);
  meadow.update(); shore.update(); bamboo.update(); noel.update(dt);
  temples.update(dt, clock.elapsedTime);
  audio.update(dt, { night: sky.state.night, school: !!ctx.schoolHours });
  net.update(dt); events.update(dt);
  animals.update(dt);
  school.update(dt, clock.elapsedTime);
  schoolCampus.update(dt, clock.elapsedTime);
  doors.update(dt);
  vehicles.update(dt);
  aircraft.update(dt, clock.elapsedTime);
  mounts.update(dt);
  vrmNpc && vrmNpc.update(dt);
  backpack.update(dt); shop.update(dt); pickups.update(dt);
  academy.update(dt);
  spells.update(dt); // sau thị trấn/học viện: Bay Lên cộng độ cao lên người đã đặt vị trí
  train && train.update(dt);
  regions && regions.update(dt);
  lighthouse && lighthouse.update(dt);
  sky.update(dt, camera, player.pos);
  weather.update(dt, clock.elapsedTime);
  eggs && eggs.update(dt, clock.elapsedTime);
  ambience.update(dt);
  living.update(dt);
  dive.update(dt); // sau ambience: ghi đè sương/màu khi dưới nước
  unify.update(dt); gdWorld.update(dt);
  destiny && destiny.update(dt, clock.elapsedTime); // sau weather/ambience: sương đặc trong bãi sương
  mg.update(dt, clock.elapsedTime);
  wild.update(dt);
  sealifeWrap && sealifeWrap.update(dt);
  sea && sea.update(dt, clock.elapsedTime);
  ctx.traverse.late(dt); // sau khi tàu thuyền di chuyển: người đứng trên boong đi theo
  teacherQuiz.update(dt);
  interiorsWrap && interiorsWrap.update(dt);
  arch && arch.update(dt);
  // Nạp lười các khu xa ngay nếu người chơi tới gần hoặc dịch chuyển tới
  { const px = player.pos.x, pz = player.pos.z, r2 = px * px + pz * pz;
    if (!destiny && pz < -100) ensureDestiny();
    if (!train && px < -100 && pz < 50) ensureTrain();
    if (!lighthouse && px < -90 && pz > 90) ensureLighthouse();
    if (!regions && r2 > 200 * 200) ensureRegions();
    if (!sea && r2 > 170 * 170) ensureSea();
    if (!arch && r2 > 80 * 80) ensureArch(); }
  schoolYard.update(dt);
  lessons.update(dt);
  quests.update(dt);
  playTools && playTools.update(dt);
  feel.update(dt); juice.update(dt0);
  learn.update();
  story.update(dt); goals.update(dt); sight.update(dt); rest.update(dt);
  ctx.flushOffer();
  brightness.update();
  tutorial.update(dt);
  if (ctx.intro.tick) ctx.intro.tick();   // 🎬 clip mở đầu: camera điện ảnh (sau mọi cập nhật, trước khi vẽ)
  if (ctx.trailer && ctx.trailer.ready && ctx.trailer._sceneMode) ctx.trailer.tickScene(dt);
  perf.update(dt); detail.update(dt);
  unfreezeGuard(dt);
  // biên dịch trước mọi shader của thế giới (song song nếu GPU hỗ trợ KHR_parallel_shader_compile) khi trường dựng xong
  // → không khựng lần đầu khi quay camera/đi tới khu mới (three chỉ biên dịch lúc vật thể lần đầu vào khung hình)
  // làm ngay sau khi trường dựng xong + nhân vật đã nạp, khi màn che còn phủ (người chơi không thấy khựng), rồi mới mở màn che
  // biên dịch ĐÚNG biến thể: cảnh vẽ vào render target hậu kỳ (warm()). Sau đó: mỗi 1,6 s, nếu cảnh có vật mới (khu/model nạp thêm,
  // đèn đêm bật…) → biên dịch trước phần mới.
  if (!ctx._warmStarted && school.ready && (player.hero || player.heroFailed) && (ctx.warmT = (ctx.warmT || 0) + dt) > 0.382) { ctx._warmStarted = true; ctx.warmT = 0; const wj = loading.begin('Chuẩn bị hình ảnh'); loading.end(bootJob); warm().finally(() => { renderer.debug.checkShaderErrors = false; ctx.warmed = true; ctx.qHold = 2; for (const ch of scene.children) warmSeen.add(ch); loading.end(wj); requestAnimationFrame(() => requestAnimationFrame(() => loading.lift())); }); setTimeout(() => { renderer.debug.checkShaderErrors = false; ctx.warmed = true; loading.lift(); }, 8000); }   // máy chậm: tối đa 8 s rồi mở màn che
  else if (ctx.warmed && !ctx.zoneBusy && (ctx.warmT += dt) > 1.618) { ctx.warmT = 0; const sig = scene.children.length + ':' + (sky.state.night > 0.5); if (sig !== ctx.warmSig && !ctx.mgActive) { const full = ctx.warmSig && ctx.warmSig.split(':')[1] !== sig.split(':')[1]; ctx.warmSig = sig; if (full) { for (const ch of scene.children) warmSeen.add(ch); ctx.prewarm(scene, true); } else { const added = scene.children.filter(ch => !warmSeen.has(ch)); for (const ch of added) warmSeen.add(ch); if (added.length) ctx.prewarm(added, false); } } }   // chỉ phần CHƯA biên dịch, chia nhiều khung (smooth.js); đổi đêm/ngày: xét lại hết (đèn → biến thể mới)   // đang chơi mini game: không biên dịch đồ của game (thoát game dispose vật liệu giữa lúc compileAsync → lỗi isReady)
  // bóng đổ thưa (điện thoại): vẽ lại bản đồ bóng mỗi 2 khung (cây/nhà đứng yên; người/xe ở 30 Hz vẫn mượt) → pass bóng tốn ½
  if (ctx.shadowHold) renderer.shadowMap.autoUpdate = false;   // trong không gian kín (Đại sảnh phép): giữ nguyên bóng, không vẽ lại cả thế giới
  else if (CFG.isMobile) { renderer.shadowMap.autoUpdate = false; if ((ctx.shF = (ctx.shF || 0) + 1) % 2 === 1) renderer.shadowMap.needsUpdate = true; }
  else renderer.shadowMap.autoUpdate = true;
  if (!worldMap.open && !loading.veil && !(ctx.veiled && ctx.zoneBusy > 0 && smooth.pending)) post.render(); // màn chuyển đang che khu dựng dở (feel.js): không vẽ, dồn CPU dựng khu // bản đồ / màn che lúc vào game phủ kín → không vẽ 3D (dồn CPU cho nạp nhân vật, dựng thị trấn)
  worldMap.update();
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
  if (!worldMap.open && !(ctx.trailer && ctx.trailer.ready) && !document.body.classList.contains('rs-modal') && !document.querySelector('#dstWish, #dstBreath, #quiz:not([hidden]), #eggBook:not([hidden]), #townInfo:not([hidden]), #accBox:not([hidden]), #schoolMenu:not([hidden])')) player.frozen = false;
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
  const grassF = L >= 2 ? 0.6 : 1, treeF = L >= 2 ? 0.7 : 1;
  if (terrain.state.grassDist !== base.grass * grassF || terrain.state.treeDist !== base.tree * treeF) {
    terrain.state.grassDist = base.grass * grassF; terrain.state.treeDist = base.tree * treeF; terrain.state.relayoutAll(player.pos);
  }
  const ss = L >= 2 ? 512 : CFG.quality.shadowSize; if (sky.sun.shadow.mapSize.x !== ss) { sky.sun.shadow.mapSize.set(ss, ss); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; }
  if (!renderer.shadowMap.enabled) { renderer.shadowMap.enabled = true; }   // không tắt shadow giữa chừng (tránh biên dịch lại 90 shader → đơ > 8 s)
  ctx.qualityLevel = L; terrain.water.setQuality(L);   // máy yếu: ít lớp sóng hơn
  ctx.perfScale = [1, 1, 0.786, 0.618][L];   // perf.js: vật nhỏ ẩn sớm hơn ở mức thấp (1/√φ, 1/φ)
}
// mỗi 0,5 s: FPS = 1000 / trung vị thời gian khung (khung khựng lẻ không làm hạ chất lượng)
let tq = 0, tPrev = 0; const dts = [];
function quality(dt) {
  // lúc vào game (màn che + 2 s sau) FPS tụt do dựng thị trấn/biên dịch shader → không tính, kẻo hạ chất lượng oan rồi biên dịch lại (giật)
  if (loading.veil || ctx.zoneBusy > 0 || (smooth && smooth.pending) || (ctx.qHold = (ctx.qHold ?? 2) - dt) > 0) { dts.length = 0; tPrev = 0; tq = 0; return; }
  const now = performance.now(); if (tPrev) dts.push(now - tPrev); tPrev = now;
  if ((tq += dt) < 0.5) return; tq = 0;
  dts.sort((a, b) => a - b); const fps = 1000 / (dts[dts.length >> 1] || 16.7); dts.length = 0; ctx.fps = Math.round(fps);
  if (qLock || worldMap.open || document.hidden) return;
  const prevL = Q.level;
  if (AQ.feed(fps, now / 1000)) { if (Q.level >= 3) Q.level = Math.min(2, prevL); applyQuality(); }
}
// gỡ lỗi/đo: __island.setQuality(L, khoá, k) — khoá = không tự đổi nữa
ctx.setQuality = (L, lock = true, k = 0) => { Q.level = L; Q.k = k; qLock = lock; applyQuality(); };   // k: bậc độ phân giải động (0..8)
// nút ☀️ (brightness.js): 'auto' · 'fast' ⚡ Mượt · 'pretty' ✨ Đẹp
ctx.setQualityMode = m => { qLock = false; AQ.setMode(m, CFG.isMobile ? 1 : 0); ctx.qualityMode = m; applyQuality(); };
ctx.qualityMode = 'auto';
if (new URLSearchParams(location.search).has('low')) Q.level = 2; // ?low: bắt đầu ở chất lượng thấp
else Q.level = CFG.isMobile ? 1 : 0; // điện thoại: bắt đầu ở mức 1 (không bloom, độ phân giải vừa) rồi tự lên/xuống theo FPS
applyQuality();

// ---------- Cache để mở nhanh/offline + nạp lười phần phụ & khu xa sau khi vào game ----------
{
  let postScheduled = false;
  const swIv = setInterval(() => {
    if (!ctx.warmed || loading.veil) return;
    clearInterval(swIv);
    if ('serviceWorker' in navigator && !window.ISLAND_SERVER) {
      navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(reg => {
        const urls = performance.getEntriesByType('resource').map(e => e.name)
          .filter(u => u.startsWith(location.origin) && !/\/(socket\.io|api|pay|school)\//.test(new URL(u).pathname));
        if (reg.active && urls.length) reg.active.postMessage({ type: 'CACHE_URLS', urls });
      }).catch(() => {});
    }
    if (postScheduled) return; postScheduled = true;
    setTimeout(ensurePlayTools, 382);
    setTimeout(ensureMiniGames, 618);
    setTimeout(ensureInteriors, 1100);
    setTimeout(ensureVrm, 1618);
    setTimeout(ensureEggs, 2100);
    setTimeout(ensureSealife, 2618);
    setTimeout(ensureDestiny, 3400);
    setTimeout(ensureTrain, 4236);
    setTimeout(() => academy.ensureHeavy && academy.ensureHeavy(), 4800);
    setTimeout(ensureLighthouse, 5500);
    setTimeout(ensureRegions, 6200);
    setTimeout(ensureSea, 6854);
    setTimeout(ensureArch, 7600);
  }, 300);
}
