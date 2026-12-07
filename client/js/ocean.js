// ocean.js — Điểm khởi động Đảo Rubik 3D (kiểu Zelda low-poly). Các phần nằm trong client/js/island/.
import * as THREE from 'three';
import { CFG } from './island/config.js';
import { createSky } from './island/sky.js';
import { createPost } from './island/post.js';
import { createBrightness } from './island/brightness.js';
import { createTerrain, natureMat } from './island/terrain.js';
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
import { createGlider } from './island/glider.js';
import { createMounts } from './island/mounts.js';
import { createBrooms } from './island/brooms.js';
import { createSilverBoard } from './island/silver-board.js';
import { KINDS } from './island/characters.js';
import { loadModel } from './island/models.js';
import { createPhysics } from './island/physics.js';
import { createCollide } from './island/collide.js';
import { createWeather } from './island/weather.js';
import { createEasterEggs } from './island/easter-eggs.js';
import { zenNoPlant } from './island/zone-zen.js';
import { createDt } from './island/motion.js';
import { createAmbience } from './island/ambience.js';
import { createSealife } from './island/sealife.js';
import { createWildlife } from './island/wild/wildlife.js';
import { createNaturalist } from './island/wild/naturalist.js';
import { createTreasure } from './island/treasure.js';
import { createLiving } from './island/living.js';
import { createSkyshow } from './island/skyshow.js';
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
import { createPhoto } from './island/photo.js';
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
import { createSchoolInterior, cutawayMat } from './island/school-interior.js';
import { createPockets } from './island/interiors/pockets.js';
import { createShopInteriors } from './island/interiors/shops.js';
import { createHomeInteriors } from './island/interiors/homes.js';
import { cutawayMat as intCutawayMat } from './island/interiors/build.js';
import { createStationHall } from './island/interiors/station-hall.js';
import { createAirportHall } from './island/interiors/airport.js';
import { createSchoolYard } from './island/school-yard.js';
import { createAcademy, warmAcademyShaders } from './island/academy/index.js';
import { createSpellbook } from './island/spellbook.js';
import { createTrain } from './island/train/index.js';
import { createRegions } from './island/regions/index.js';
import { createDestiny } from './island/zone-destiny.js';
import { buildDetail as detailDestiny } from './island/detail/destiny.js';
import { createUnify } from './island/unify.js';
import { createGdWorld } from './island/gd-world.js';
import { createSea } from './island/sea/index.js';
import { createLighthouse } from './island/lighthouse/index.js';
import { createArch } from './island/rooms/index.js';
// mini game 3D: mỗi nhóm 1 dòng import register (xem mg/host.js)
import { createVrmNpc } from './island/vrm/vrm-npc.js';
import { createPlayerVrm } from './island/vrm/player-vrm.js';
import { createCreator } from './island/vrm/creator.js';
import { register as regBoard } from './island/mg/board/index.js';
import { register as registerArts } from './island/mg/arts/index.js';
import { register as registerSport } from './island/mg/sport/index.js';
import { register as registerVisit } from './island/mg/visit/index.js';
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
import { stoneMaterial, lookChoice, winMaterial, glassMaterial } from './island/academy/castle.js';
import { runeMaterial } from './island/academy/court-dress.js';
import { archMat } from './island/arch-tex.js';
import { matV } from './island/sample/palette.js';
import { toon, instancedTwin } from './island/style.js';

// chỉ báo tải (Rubik xoay góc trái dưới) + màn che lúc vào game: tạo đầu tiên để bắt mọi lượt tải model/âm thanh
const loading = createLoader();
const bootJob = loading.begin('Dựng thế giới');
const _bootOcean = () => {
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
// tên & màu áo người chơi (lưu trên máy)
ctx.playerName = localStorage.getItem('island.name') || ('Bạn nhỏ ' + Math.floor(100 + Math.random() * 900)); localStorage.setItem('island.name', ctx.playerName);
ctx.hue = +(localStorage.getItem('island.hue') || Math.floor(Math.random() * 360)); localStorage.setItem('island.hue', ctx.hue);
ctx.heroKind = KINDS[Math.floor(ctx.hue / 30) % KINDS.length]; // học sinh (12 kiểu) theo màu đã chọn
const player = ctx.player = createPlayer(ctx);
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
const mg = ctx.mg = createMiniGameHost(ctx); // khung mini game 3D (mg/host.js); mỗi nhóm đăng ký game của mình:
regBoard(ctx);
const worldMap = ctx.worldMap = createWorldMap(ctx); // bản đồ: phím M / nút 🗺️
const vehicles = createVehicles(ctx);
const aircraft = ctx.aircraft = createAircraft(ctx); // sân bay, máy bay cổ điển, đàn chim
const academy = ctx.academy = createAcademy(ctx); // Học viện Pha Lê: đảo riêng, bến thuyền đèn lồng, đường băng, bóng lâu đài trong sương
const spells = ctx.spells = createSpellbook(ctx, academy.magic); // đũa phép dùng khắp thế giới: hô thần chú, phép mới, đồng bộ mạng, áo choàng chủ game
const train = ctx.train = createTrain(ctx); // Tàu Pha Lê: tàu hơi nước từ ga bờ tây bắc qua đảo Đồi Thông, hầm, cầu cạn vòm đá tới cao nguyên Học viện
const regions = ctx.regions = createRegions(ctx); // 4 vùng mới: Núi Tuyết (cầu), Làng Cổ (cầu), Quần đảo San Hô (thuyền), Thành phố Tương lai (thuyền + đường băng) — tải theo chunk
const lighthouse = ctx.lighthouse = createLighthouse(ctx); // Hải đăng Mũi Sóng: đảo đá tây nam 233 m ngoài khơi, tháp 34 m đi vào được (144 bậc), chùm sáng quét đêm, ông Bảy gác đèn
ctx.collide = createCollide(ctx); // lưới va chạm chung mọi vật tĩnh (collide.js)
const physics = ctx.physics = createPhysics(ctx); // va chạm + đồ vật lăn/đẩy được (bóng, thùng, đá)
const weather = ctx.weather = createWeather(ctx); // nắng, mây, mưa, giông, sương, gió, cầu vồng
const eggs = ctx.eggs = createEasterEggs(ctx); // 21 bí mật: khối Rubik vàng, pháo hoa π, cá voi, Tháp Hà Nội… (📖 Sổ bí mật)
const accountHud = createAccountHud(ctx);
const social = ctx.social = createSocial(ctx);
ctx.premium = createPremium(ctx); // Gói Phụ huynh: khoá nhẹ nhàng + cổng phụ huynh (premium.js; quyền do server/billing.js)
const events = ctx.events = createEvents(ctx); if (/[?&]test\b/.test(location.search)) window.__ctx = ctx;   // kiểm thử tự động
 // 🧰 săn kho báu thứ Bảy, 🧹 giải bay chổi Chủ nhật (events.js, lịch do server)
// ↑ social.js: 👥 bạn bè mã 6 ký tự, 😊 biểu cảm + câu mẫu (không chat tự do), nhóm, lời mời, chặn/báo cáo, sự kiện, lớp (social.js)
const unify = createUnify(ctx); // đồng bộ thế giới: biển chỉ đường + cột mốc chung, điểm đến cho bản đồ (unify.js, docs/world-unify.md)
const gdWorld = createGdWorld(ctx); // 🗿 trạm khám phá + 🏮 đèn lồng dẫn lối ở vùng trống (gd-world.js, docs/gd-audit-world.md)
schoolCampus.bindWaymarks();
const destiny = createDestiny(ctx); // Rừng Thiên Định: khu rừng ẩn ngoài vịnh bắc, lối mòn bí mật, cây ước nguyện (zone-destiny.js)
try { detailDestiny(ctx, destiny.root); } catch (e) { console.warn('[detail destiny]', e); }   // lớp chi tiết đợt 2 (detail/destiny.js), nằm trong root khu → hiện/ẩn cùng khu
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
const sealife = ctx.sealife = createSealife(ctx); // thế giới biển: san hô, đàn cá, sứa, rùa, cá đuối, cá heo, Bách khoa biển
const wild = ctx.wild = createWildlife(ctx); // ~70 loài động vật thật theo sinh cảnh: hành vi theo giờ/mùa/thời tiết (wild/wildlife.js)
const naturalist = ctx.naturalist = createNaturalist(ctx); // 📔 Sổ tay thiên nhiên, 🔭 ống nhòm, 📷 chụp ảnh, nhiệm vụ nhà sinh vật học nhí (wild/naturalist.js)
const treasure = ctx.treasure = createTreasure(ctx); // 13 rương kho báu dưới đáy biển + câu đố biển + mảnh bản đồ (HUD 🧰)
const skyshow = ctx.skyshow = createSkyshow(ctx); // chòm sao thật, mưa sao băng, mây ti, chế độ ngắm trời ⭐ (skyshow.js)
const living = ctx.living = createLiving(ctx); // gió giật, cỏ rẽ, cây rung + lá rơi, nước bắn, dấu chân, côn trùng, nhặt rác (living.js)
const learn = createLearn(ctx); // ngân hàng câu hỏi chung + học thích ứng (lớp, tỉ lệ đúng, ôn câu sai) — dùng cho mọi nơi (learn.js)
const quests = ctx.questsMod = createQuests(ctx); // bảng nhiệm vụ hằng ngày 📋: 3 khu · 3 câu đố · 5 pha lê → thưởng (quests.js)
const teacherQuiz = createTeacherQuiz(ctx); // nói chuyện với 21 bạn & thầy cô, nhiệm vụ nhỏ, chủ trò mini game — bong bóng 3D (teacher-quiz.js, data/talk.js)
const schoolInterior = ctx.schoolInterior = createSchoolInterior(ctx); // Toà học tập 3 tầng: vào qua cửa Văn phòng, lớp học/phòng chức năng, tiết học có thầy cô & bạn (school-interior.js)
const pockets = createPockets(ctx), shopIn = createShopInteriors(ctx), homeIn = createHomeInteriors(ctx); createStationHall(ctx); createAirportHall(ctx); // nội thất vào được: tiệm thị trấn, nhà ga, sảnh sân bay (interiors/, docs/arch-school.md)
const schoolYard = createSchoolYard(ctx); // sân trường: vườn rau học sinh trồng (tưới → thu hoạch ⭐), nhà xe đạp (school-yard.js)
const lessons = ctx.lessons = createLessons(ctx); // thời khoá biểu 3D + tiết học ngay trong lớp + chip giờ học góc HUD (lessons.js)
const story = createStory(ctx); // cốt truyện 8 chương "Khối Rubik Pha Lê": nhiệm vụ, dẫn đường, đoạn dẫn chuyện, sổ tay, cấp độ, kỹ năng (story/)
registerArts(ctx); // mini game 3D nhóm Mỹ thuật · Thư viện · Thiên văn (mg/arts/)
registerSport(ctx); // mini game 3D nhóm Thể thao: Olympics, Arcade, Câu cá (mg/sport/)
registerVisit(ctx); // mini game 3D ghé thăm: Tham quan nhà, BBQ, Trung tâm thương mại, Coach Ru (mg/visit/) — sau registerArts (gắn cửa Nông trại vào garden)
const mounts = ctx.mounts = createMounts(ctx);
const vrmNpc = ctx.vrmNpc = createVrmNpc(ctx); ctx.playerVrm = createPlayerVrm(ctx); ctx.creator = createCreator(ctx); // nhân vật anime VRM: NPC gần (LOD), người chơi (nạp sau), 🎨 trình tạo nhân vật (vrm/)
const brooms = ctx.brooms = createBrooms(ctx); // 🧹 chổi bay cưỡi khắp đảo (nút 🧹 / phím J), giá chổi ở Sân Đại Sảnh Học viện
const photo = createPhoto(ctx); // 📷 chế độ chụp ảnh: dừng thời gian, camera tự do, bộ lọc, lưu ảnh có khung logo (photo.js)
const sea = ctx.sea = createSea(ctx); // thế giới đại dương: đội tàu thuyền theo tuyến, làng chài, ngư dân, lái thuyền buồm/ca nô, phà, cá heo/cá voi (sea/)
const arch = ctx.arch = createArch(ctx); // nâng cấp kiến trúc biển – rừng – đền – vùng mới: nội thất vào được (phòng trong túi) + phần ngoài mới (rooms/)
const shops5 = ctx.shops5 = createShops5(ctx); // phố 5 tiệm mới (PA1-A: khe Lô 10–11, vỉa hè 2,6 m, phòng trong túi + nạp GLB)
const feel = ctx.feel = createFeel(ctx);
const juice = createJuice(ctx); // phản hồi thống nhất ctx.juice(kind): hạt + rung camera + dừng khung + âm + chữ bay + rung máy (juice.js)
// feel: vệt gió, rung camera tiếp đất, đồng vàng bay vào ví HUD, màn chuyển, tên vùng điện ảnh (feel.js)
const glider = createGlider(ctx); // Diều Lượn Rubik: rơi từ cao tự bung, cột khí nóng, 3·5·8 vòng, nút đỏ nhảy khỏi máy bay (glider.js)
const silverBoard = ctx.silverBoard = createSilverBoard(ctx); // 🏄 Ván bạc bay (phím U) + đua ván (mg/sport/board-race.js)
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
document.getElementById('bMenu').onclick = () => school.menu();
{ const m = document.getElementById('moreMenu'), add = (id, t, fn) => { const b = document.createElement('button'); b.id = id; b.textContent = t; b.onclick = fn; m.appendChild(b); };
  add('bHelp', '❓ Hướng dẫn', () => tutorial.show()); add('bIntro', '🎬 Xem lại clip mở đầu', () => ctx.intro.play()); }

// Đồ trang trí (Quaternius/Kenney CC0): khu cắm trại, hoa, nấm, gốc cây, pha lê quanh đền (khu I rừng & đền, layout.js)
{
  const [TX, TZ] = TEMPLE_C, ux = Math.SQRT1_2, uz = Math.SQRT1_2, T = (u, v) => [TX + u * uz + v * ux, TZ - u * ux + v * uz];   // u ngang, v hướng về trường
  const put = (name, x, z, s = 1, ry = 0) => loadModel(name).then(m => { if (!m) return; m.position.set(x, terrain.heightAt(x, z), z); m.scale.setScalar(s); m.rotation.y = ry; scene.add(m); });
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
  // chuẩn bị trước các shader nặng của Học viện ngay trong lúc hiện màn che khởi động → khi vào sân Học viện không khựng biên dịch
  const preGrp = new THREE.Group();
  preGrp.name = 'prewarm-academy';
  const preGeo = new THREE.BufferGeometry();
  preGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], 3));
  preGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  preGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  preGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
  const px1 = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); px1.needsUpdate = true;
  const nx1 = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); nx1.needsUpdate = true;
  const pm1 = toon('#ffffff', { vertexColors: true, map: px1, normalMap: nx1, unique: true });
  const pm1b = toon('#ffffff', { map: px1, unique: true });
  const pmAlpha = toon('#ffffff', { map: px1, alphaTest: 0.3, side: THREE.DoubleSide, unique: true });
  const pmToonDS = toon('#ffffff', { side: THREE.DoubleSide });
  const pmToonVCT = toon('#ffffff', { vertexColors: true, transparent: true, opacity: 0.6 });
  const pm2 = new THREE.MeshStandardMaterial({ color: '#a78bfa', emissive: '#a78bfa', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1 });
  const pm3 = glassMaterial();
  const pm4 = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const pm5 = toon('#ffffff');
  const pm6 = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const pm7 = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6 });
  const pmBasic = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const pmBasicMap = new THREE.MeshBasicMaterial({ map: px1, toneMapped: false });
  const pmBasicMapDS = new THREE.MeshBasicMaterial({ map: px1, side: THREE.DoubleSide, toneMapped: false });
  const pmBasicBack = new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.BackSide });
  const pm8 = new THREE.MeshLambertMaterial({ map: px1, emissiveMap: px1, emissive: 0xffffff });
  const pmLamb = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const pmLambVCT = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const pmPhong = new THREE.MeshPhongMaterial({ map: px1 });
  const pmPt = new THREE.PointsMaterial({ size: 1, map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pmPtPlain = new THREE.PointsMaterial({ size: 1 });
  const pmPtVC = new THREE.PointsMaterial({ size: 1, vertexColors: true, transparent: true });
  const pmSprite = new THREE.SpriteMaterial({ map: px1, depthWrite: false });
  const preAlphaF = toon('#ffffff', { map: px1, alphaTest: 0.3, unique: true });
  const preAlphaB = toon('#ffffff', { map: px1, alphaTest: 0.3, side: THREE.BackSide, unique: true });
  const pmAlphaT = toon('#ffffff', { map: px1, alphaTest: 0.3, transparent: true, unique: true });
  const pmAlphaTB = toon('#ffffff', { map: px1, alphaTest: 0.3, transparent: true, side: THREE.BackSide, unique: true });
  const pmToonUVVC = toon('#ffffff', { map: px1, vertexColors: true, unique: true });
  const pmToonUVEM = toon('#ffffff', { map: px1, emissiveMap: px1, emissive: '#ffffff', vertexColors: true, unique: true });
  const pmWet1 = weather.patchWet(toon('#ffffff', { vertexColors: true, unique: true }));
  const pmWet2 = weather.patchWet(toon('#ffffff', { vertexColors: true, transparent: true, opacity: 0.9, unique: true }));
  const pmWet3 = weather.patchWet(toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide, unique: true }));
  const pmWet4 = weather.patchWet(toon('#ffffff', { map: px1, emissiveMap: px1, emissive: '#ffffff', vertexColors: true, unique: true }));
  const pmWet5 = weather.patchWet(toon('#ffffff', { map: px1, vertexColors: true, unique: true }));
  const pmWet6 = weather.patchWet(toon('#ffffff', { map: px1, normalMap: nx1, emissiveMap: px1, emissive: '#ffffff', vertexColors: true, unique: true }));
  const pmWet7 = weather.patchWet(toon('#ffffff', { map: px1, normalMap: nx1, vertexColors: true, unique: true }));
  const pmCut = cutawayMat({ uP: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() } });
  const pmBasicNF = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, side: THREE.BackSide });
  const pmBasicNFT = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true });
  const pmBasicNFTB = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, side: THREE.BackSide });
  const pmBasicT = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true });
  const pmBasicDS = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const pmBasicVCTDS = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const pmBasicBackT = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, side: THREE.BackSide });
  const pmBasicMapT = new THREE.MeshBasicMaterial({ map: px1, transparent: true, toneMapped: false });
  const pmBasicMapTone = new THREE.MeshBasicMaterial({ map: px1 });
  const pmBasicMapToneDS = new THREE.MeshBasicMaterial({ map: px1, side: THREE.DoubleSide });
  const pmBasicMapToneT = new THREE.MeshBasicMaterial({ map: px1, transparent: true });
  const pmBasicMapToneTDW = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false });
  const pmBasicMapToneTAdd = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pmBasicMapToneAT = new THREE.MeshBasicMaterial({ map: px1, transparent: true, alphaTest: 0.5 });
  const pmBasicMapBackNF = new THREE.MeshBasicMaterial({ map: px1, side: THREE.BackSide, fog: false });
  const pmBasicMapTDSAddNF = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const pmBasicMapTDSAddNF0 = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const pmBasicMapTNF = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false, fog: false });
  const pmBasicMapTAddNF = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pmBasicMapDSAdd = new THREE.MeshBasicMaterial({ map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const pmPtMapNormal = new THREE.PointsMaterial({ size: 1, map: px1, transparent: true, depthWrite: false });
  const pmPtMapNoFogAdd = new THREE.PointsMaterial({ size: 1, map: px1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pmLambVCTB = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.BackSide });
  const pmLambVCTF = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
  const pmPhongPlain = new THREE.MeshPhongMaterial({ color: '#ffffff' });
  const pmPtNoFog = new THREE.PointsMaterial({ size: 1, transparent: true, fog: false });
  const pmPtT = new THREE.PointsMaterial({ size: 1, transparent: true });
  const preStone = stoneMaterial(lookChoice());
  const px = player.pos.x, py = player.pos.y + 0.5, pz = player.pos.z, cWhite = new THREE.Color('#ffffff');
  const mats = [preStone, pm1, pm1b, pmAlpha, preAlphaF, preAlphaB, pmAlphaT, pmAlphaTB, pmToonUVVC, pmToonUVEM, pmWet1, pmWet2, pmWet3, pmWet4, pmWet5, pmWet6, pmWet7, pmCut, intCutawayMat(), pmToonDS, pmToonVCT, pm2, pm3, matV(), archMat({ ground: -99 }), winMaterial(), pm4, pm5, pm6, pm7, pmBasic, pmBasicNF, pmBasicNFT, pmBasicNFTB, pmBasicT, pmBasicDS, pmBasicVCTDS, pmBasicBackT, pmBasicMap, pmBasicMapT, pmBasicMapTone, pmBasicMapToneDS, pmBasicMapToneT, pmBasicMapToneTDW, pmBasicMapToneTAdd, pmBasicMapToneAT, pmBasicMapBackNF, pmBasicMapTDSAddNF, pmBasicMapTDSAddNF0, pmBasicMapTNF, pmBasicMapTAddNF, pmBasicMapDSAdd, pmBasicMapDS, pmBasicBack, pm8, pmLamb, pmLambVCT, pmLambVCTB, pmLambVCTF, pmPhong, pmPhongPlain];
  const keepMats = [...mats, pmPt, pmPtPlain, pmPtVC, pmPtNoFog, pmPtT, pmPtMapNormal, pmPtMapNoFogAdd, pmSprite, px1, nx1];
  for (const m of mats) {
    const o = new THREE.Mesh(preGeo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; preGrp.add(o);
    const mt = instancedTwin(m); keepMats.push(mt);
    const im = new THREE.InstancedMesh(preGeo, mt, 1); im.position.set(px, py, pz); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; preGrp.add(im);
    const imc = new THREE.InstancedMesh(preGeo, mt, 1); imc.position.set(px, py, pz); imc.castShadow = imc.receiveShadow = true; imc.frustumCulled = false; imc.setColorAt(0, cWhite); preGrp.add(imc);
  }
  const skPlain = preGeo.clone();
  skPlain.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
  skPlain.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const skGeo = skPlain.clone();
  skGeo.morphAttributes.position = [preGeo.attributes.position.clone()];
  const skPlainVA = skPlain.clone();
  skPlainVA.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 4));
  const skBone = new THREE.Bone(); skBone.position.set(px, py, pz); preGrp.add(skBone);
  const skel = new THREE.Skeleton([skBone]);
  for (const [g, m] of [[skGeo, pm1b], [skGeo, pmAlpha], [skGeo, pmBasicBack], [skPlain, pm1b], [skPlain, preAlphaF], [skPlain, pmAlpha], [skPlain, preAlphaB], [skPlain, pmToonVCT], [skPlain, pmBasicBackT], [skPlainVA, pmToonUVVC]]) {
    const sm = new THREE.SkinnedMesh(g, m);
    sm.bind(skel);
    sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false; preGrp.add(sm);
  }
  { const rim = new THREE.InstancedMesh(preGeo, runeMaterial(), 1); rim.position.set(px, py, pz); rim.frustumCulled = false; keepMats.push(rim.material); preGrp.add(rim); }
  const acadWarm = warmAcademyShaders(preGeo, px1, sky.U);
  for (const ao of acadWarm.objs) { ao.position.set(px, py, pz); ao.frustumCulled = false; if (ao.material) keepMats.push(ao.material); preGrp.add(ao); }
  for (const pm of [pmPt, pmPtPlain, pmPtVC, pmPtNoFog, pmPtT, pmPtMapNormal, pmPtMapNoFogAdd]) { const pt = new THREE.Points(preGeo, pm); pt.position.set(px, py, pz); pt.frustumCulled = false; preGrp.add(pt); }
  const natGeo = preGeo.clone(); natGeo.setAttribute('tint', new THREE.Float32BufferAttribute([1, 1, 1], 1));
  for (const nm of [natureMat(0.02, 0), natureMat(0.08, 0.8), natureMat(0.12, 0.5), natureMat(0.14, 0.5)]) {
    keepMats.push(nm);
    const im = new THREE.InstancedMesh(natGeo, nm, 1); im.position.set(px, py, pz); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.setColorAt(0, cWhite); preGrp.add(im);
  }
  { const sp = new THREE.Sprite(pmSprite); sp.position.set(px, py, pz); sp.scale.setScalar(0.01); sp.frustumCulled = false; preGrp.add(sp); }
  scene.add(preGrp);
  ctx._warmMats = keepMats;   // giữ material sống để Three.js không releaseProgram → gl.deleteProgram ngay sau warm()
  const cleanupPre = () => {
    scene.remove(preGrp); preGeo.dispose(); natGeo.dispose(); skPlain.dispose(); skPlainVA.dispose(); skGeo.dispose(); skel.dispose();
    for (const g of acadWarm.geos) g.dispose();
  };
  const rt = renderer.getRenderTarget(); renderer.setRenderTarget(post.composer.readBuffer); let pw; try { const compiled = renderer.compile(scene, camera); pw = new Promise(res => { const chk = () => { for (const m of compiled) { const pg = renderer.properties.get(m).currentProgram; if (!pg || pg.isReady()) compiled.delete(m); } if (compiled.size) setTimeout(chk, 10); else res(); }; chk(); }); } catch (e) { pw = Promise.resolve(); } renderer.setRenderTarget(rt);   // như compileAsync nhưng bỏ qua vật liệu bị huỷ giữa chừng (three: currentProgram undefined → lỗi isReady)
  pw = pw.then(() => { try { if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true; post.render(); } catch (e) {} }).finally(cleanupPre);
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
function stepOneFrame(dt0) {   // một khung: vòng lặp thường + móc quay trailer (__trailerStep) dùng chung
  ctx.frameT0 = performance.now();
  const dt = ctx.hitStop > 0 ? (ctx.hitStop -= dt0, dt0 * 0.1) : dt0; // dừng khung (hit-stop 30–60 ms, juice.js) · dt ổn định (motion.js): làm mượt khi FPS dao động, giới hạn bước
  if (ctx.photoMode) { photo.update(dt); post.render(); stats.frame(); return; }   // 📷 chụp ảnh: thế giới đứng yên, chỉ camera tự do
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
  vrmNpc.update(dt);
  brooms.update(dt);
  glider.update(dt);
  silverBoard.update(dt);
  backpack.update(dt); shop.update(dt); pickups.update(dt);
  academy.update(dt);
  spells.update(dt); // sau thị trấn/học viện: Bay Lên cộng độ cao lên người đã đặt vị trí
  train.update(dt);
  regions.update(dt);
  lighthouse.update(dt);
  sky.update(dt, camera, player.pos);
  weather.update(dt, clock.elapsedTime);
  eggs.update(dt, clock.elapsedTime);
  ambience.update(dt);
  living.update(dt);
  skyshow.update(dt); // sau player/sky: chế độ ngắm trời đặt lại camera
  dive.update(dt); // sau ambience: ghi đè sương/màu khi dưới nước
  unify.update(dt); gdWorld.update(dt);
  destiny.update(dt, clock.elapsedTime); // sau weather/ambience: sương đặc trong bãi sương
  mg.update(dt, clock.elapsedTime);
  sealife.update(dt);
  wild.update(dt);
  treasure.update(dt);
  sea.update(dt, clock.elapsedTime);
  ctx.traverse.late(dt); // sau khi tàu thuyền di chuyển: người đứng trên boong đi theo
  teacherQuiz.update(dt);
  schoolInterior.update(dt); shopIn.update(); homeIn.update(); pockets.update(dt);
  arch.update(dt);
  schoolYard.update(dt);
  lessons.update(dt);
  quests.update(dt);
  naturalist.update(dt); // sau player/skyshow: ống nhòm đặt lại camera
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
  if (!ctx.warmed && school.ready && (player.hero || player.heroFailed) && (ctx.warmT = (ctx.warmT || 0) + dt) > 0.382) { ctx.warmed = true; ctx.warmT = 0; const wj = loading.begin('Chuẩn bị hình ảnh'); loading.end(bootJob); warm().finally(() => { loading.end(wj); requestAnimationFrame(() => requestAnimationFrame(() => loading.lift())); }); setTimeout(() => loading.lift(), 8000); }   // máy chậm: tối đa 8 s rồi mở màn che
  else if (!ctx.zoneBusy && ctx.warmed && (ctx.warmT += dt) > 2.618) { ctx.warmT = 0; const sig = scene.children.length + ':' + (sky.state.night > 0.5); if (sig !== ctx.warmSig && !ctx.mgActive) { const full = ctx.warmSig && ctx.warmSig.split(':')[1] !== sig.split(':')[1]; ctx.warmSig = sig; ctx.prewarm(scene, full); } }   // chỉ phần CHƯA biên dịch, chia nhiều khung (smooth.js); đổi đêm/ngày: xét lại hết (đèn → biến thể mới); bỏ perf.list.length để splitStep không kích hoạt quét lại cả cảnh   // đang chơi mini game: không biên dịch đồ của game (thoát game dispose vật liệu giữa lúc compileAsync → lỗi isReady)
  // bóng đổ thưa (điện thoại): vẽ lại bản đồ bóng mỗi 2 khung (cây/nhà đứng yên; người/xe ở 30 Hz vẫn mượt) → pass bóng tốn ½
  if (ctx.shadowHold) renderer.shadowMap.autoUpdate = false;   // trong không gian kín (Đại sảnh phép): giữ nguyên bóng, không vẽ lại cả thế giới
  else if (CFG.isMobile) { renderer.shadowMap.autoUpdate = false; if ((ctx.shF = (ctx.shF || 0) + 1) % 2 === 1) renderer.shadowMap.needsUpdate = true; }
  else renderer.shadowMap.autoUpdate = true;
  if (!worldMap.open && !loading.veil && !(ctx.veiled && ctx.zoneBusy > 0 && !ctx.settling)) post.render(); // màn chuyển đang che khu dựng dở (feel.js): không vẽ (trừ 2 khung settle cuối), dồn CPU dựng khu & tránh chạm shader đang biên dịch // bản đồ / màn che lúc vào game phủ kín → không vẽ 3D (dồn CPU cho nạp nhân vật, dựng thị trấn)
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
const AQ = createAutoQ({ low: CFG.quality.lowFps, high: CFG.quality.highFps, prl: [pr, Math.min(pr, 1.15), 1.0, 0.85], step: CFG.isMobile ? 2 : 1, crit: 2.618, cap: CFG.isMobile }), Q = AQ.q;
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
let tq = 0, tPrev = 0, qLastX = 1e9, qLastZ = 1e9, lastCap = false; const dts = [];
function quality(dt) {
  // lúc vào game / chuyển cảnh / dựng khu / dịch chuyển xa: FPS tụt nhất thời → giữ nguyên mức chất lượng để không hạ oan rồi biên dịch lại
  const px = player.pos.x, pz = player.pos.z;
  if (Math.hypot(px - qLastX, pz - qLastZ) > 25) { qLastX = px; qLastZ = pz; ctx.qHold = Math.max(ctx.qHold ?? 0, 2.5); }
  else { qLastX = px; qLastZ = pz; }
  if (loading.veil || ctx.veiled || (ctx.zoneBusy || 0) > 0 || (ctx.qHold = (ctx.qHold ?? 2) - dt) > 0) { dts.length = 0; tPrev = 0; tq = 0; return; }
  if (lastCap !== Q.cap30) { lastCap = Q.cap30; dts.length = 0; tPrev = 0; tq = 0; lastF = 0; }
  const now = performance.now(); if (tPrev) dts.push(now - tPrev); tPrev = now;
  if ((tq += dt) < 0.5) return; tq = 0;
  dts.sort((a, b) => a - b); const fps = 1000 / (dts[dts.length >> 1] || 16.7); dts.length = 0; ctx.fps = Math.round(fps);
  if (qLock || worldMap.open || document.hidden) return;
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
};
if (document.readyState === 'complete') setTimeout(_bootOcean, 0);
else addEventListener('load', () => setTimeout(_bootOcean, 0), { once: true });
