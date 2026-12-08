// town-people.js — Người trong thị trấn trường (đọc từ lớp dữ liệu riêng data/people.js qua RS.agents / RS.npcs):
//   - Học sinh: đồng phục áo trắng, khăn quàng đỏ, cặp theo màu của từng bạn.
//   - Thầy cô: áo dài / váy / sơ mi màu riêng, cầm sách; bảo vệ & nhân viên: mũ, bảng kẹp, máy quay…
//   - Người dân, khách du lịch (NPC): đồ thường theo màu shirt/pants của NPC, vật dụng theo việc (cần câu, mũ cói…).
// Pool tối đa POOL người gần nhất; ai gần mới cập nhật animation mỗi khung hình. Đứng gần: quay mặt, gật/vẫy, hiện tên.
import * as THREE from 'three';
import { loadHero, driveHero, emote, setOutline, lookAtTarget, LOD, actorLod, stepAnim } from './characters.js';
import { CFG } from './config.js';
import { toon } from './style.js';
import { T, damp, dampAngle } from './motion.js';
import { makeBike } from './bikes.js';
import { ridePose, rideReset, cadence } from './ride-pose.js';
import { remember, goal } from './npc-memory.js';   // gd-world: NPC nhớ người chơi + mục tiêu theo tiết

const V = 'abcdef', SEAT_Y = 0.56; // mặt ghế đá (town-buildings.js: chân 0.42 + mặt 0.14)
const NPC_NAME = { swim: 'Người tắm biển', surf: 'Bạn lướt sóng', sun: 'Khách du lịch', bike: 'Người đạp xe', camp: 'Bạn cắm trại', picnic: 'Gia đình dã ngoại', fishing: 'Bác câu cá', walk: 'Người đi dạo', kite: 'Bạn thả diều' };
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

// Trang phục người dân đa dạng theo việc đang làm (cố định theo idx): áo thun sọc, quần đùi, váy liền, người già tóc bạc
const STRIPE = ['#ffffff', '#ffd23f', '#2b6cb0', '#e0564a', null];
function npcStyle(a, female) {
  const i = a.idx || 0, beach = /swim|surf|sun/.test(a.kind);
  return { tee: beach || a.kind === 'bike' || a.kind === 'kite' || i % 3 === 0, stripe: STRIPE[i % 5], shorts: beach || a.kind === 'kite' || (a.kind === 'camp' && i % 2), dress: female && (a.kind === 'picnic' || a.kind === 'walk') && i % 2 === 0, old: (a.kind === 'fishing' || a.kind === 'walk') && i % 5 === 2 };
}
// Phân loại 1 người → model + trang phục (key: người có cùng key dùng lại được model của nhau)
function lookOf(a) {
  const female = !!(a.long || a.skirt || a.aodai);
  const kind = `student-${female ? 'female' : 'male'}-${V[(a.kind ? a.idx : hash(a.id || a.name)) % 6]}`;
  let look;
  if (a.kind) { // NPC: người dân / khách
    look = { role: 'adult', shirt: a.shirt, pants: a.pants, prop: a.kind === 'fishing' ? 'rod' : null, hat: a.kind === 'sun' || a.kind === 'fishing' || (a.kind === 'walk' && a.idx % 2) ? '#e8c873' : null, hatStyle: a.kind === 'fishing' || (a.kind === 'walk' && a.idx % 4 === 1) ? 'nonla' : null, sun: a.kind === 'sun', ...npcStyle(a, female) };
  } else if (a.student !== false) {
    const hs = hash(a.id || a.name), girl = !!a.long, r = hs % 10; // phụ kiện cố định theo từng bạn
    look = { role: 'student', bag: a.bag, acc: girl ? (r < 5 ? 'bow' : r < 7 ? 'clip' : r < 8 ? 'glasses' : null) : (r < 2 ? 'glasses' : null), bowColor: ['#ff5a8a', '#ffd23f', '#7fd1ff', '#ff8a2b', '#b06bff'][hs % 5] };
  } else {
    const teacher = /giáo viên|giám hiệu|văn thư/i.test(a.role || '');
    const prop = { cube: 'book', bolt: 'book', eye: 'book', paper: 'clip', clip: 'clip', camcorder: 'cam' }[a.icon] || null;
    look = { role: teacher ? 'teacher' : 'adult', shirt: a.shirt, pants: a.pants, aodai: !!a.aodai, skirt: !!a.skirt && !a.aodai, cap: a.cap || null, brim: a.brim || null, glasses: !!a.glasses, prop, propColor: a.shirt, tie: teacher && !female && hash(a.id || a.name) % 2 ? '#b03a3a' : null };
  }
  const h = look.role === 'student' ? 1.48 + (hash(a.id || a.name) % 3) * 0.05 : a.kind ? 1.7 + (a.idx % 3) * 0.06 : 1.78; // học sinh 1.48–1.58 m, người lớn 1.7–1.82 m
  return { kind, look, h, key: kind + JSON.stringify(look) + h };
}
const nameOf = a => a.kind ? (NPC_NAME[a.kind] || 'Người dân') : a.student !== false ? a.name : `${a.name} · ${String(a.role || '').split(',')[0]}`;

export function createTownPeople(ctx, { P, Y_MIN, Y_MAX = 1e9, TOWN_Y, POOL }) { // eslint-disable-line
  POOL = Math.min(POOL, CFG.isMobile ? 20 : 24);   // điện thoại: tối đa 20 người cùng lúc
  const scene = ctx.scene, pool = [], loading = new Set(); ctx.townPeople = pool; // gỡ lỗi: __island.townPeople
  const NEAR_ANIM = 35;                            // trong 35 m: nói chuyện, gật đầu (animation/viền/bóng: LOD trong characters.js)
  const MAX_FULL = CFG.isMobile ? 13 : 21;         // tối đa số người vẽ đầy đủ (gần nhất); còn lại dùng hình khối LOD (1 draw call chung)
  const rank = [], byD = (a, b) => a.d - b.d; let near = [], selT = 0;
  // Ghế đá trong sân trường (cùng toạ độ 2D với town-buildings.js): người đứng chờ gần ghế sẽ ngồi xuống
  const seats = []; for (const [x2, y2] of [[200, 435], [500, 435], [1100, 435], [870, 700], [1180, 735], [1640, 700]]) { const [x, z] = P(x2, y2); for (const k of [-0.45, 0.45]) seats.push({ x: x + k, z, by: null }); }
  // Bong bóng chào / nói chuyện: vài sprite dùng chung
  const bubbles = Array.from({ length: 4 }, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true })); sp.scale.set(1.6, 0.6, 1); sp.visible = false; sp.renderOrder = 6; scene.add(sp); return { sp, c, t: 0, e: null }; });
  const say = (e, text) => {
    const b = bubbles.find(b => b.e === e) || bubbles.find(b => b.t <= 0) || bubbles.reduce((m, b) => b.t < m.t ? b : m); const k = b.c.getContext('2d');
    k.clearRect(0, 0, 256, 96); k.font = 'bold 34px system-ui'; const w = Math.min(248, k.measureText(text).width + 34);
    k.fillStyle = '#fffaf0'; k.strokeStyle = '#3a2a16'; k.lineWidth = 4; k.beginPath(); k.roundRect((256 - w) / 2, 6, w, 62, 26); k.fill(); k.stroke();
    k.beginPath(); k.moveTo(118, 66); k.lineTo(128, 88); k.lineTo(140, 66); k.fill(); k.fillStyle = '#3a2a16'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 128, 38, 230);
    b.sp.material.map.needsUpdate = true; b.t = 2.2; b.e = e; b.sp.visible = true;
  };
  const GREET = { student: ['👋 Chào bạn!', '😊 Hi!', '🧩 Chơi Rubik không?', '✌️ Chào!'], teacher: ['📚 Chào em!', '😊 Học vui nhé!', '👋 Chào em!'], adult: ['👋 Xin chào!', '😊 Chào cháu!', '🌞 Trời đẹp quá!'] };
  const TALK = ['💬', '😄', '🤔', '🎵', '👍'];
  // cử chỉ khi nói chuyện (people-model.js GESTURES): khoát tay > gật đầu > cười > lắc đầu; người nghe gật/cười đáp lại
  const CHAT = [['talk', 0.4, '💬'], ['nod', 0.25, '👍'], ['laugh', 0.2, '😄'], ['no', 0.15, '🤔']];
  const pickChat = () => { let r = Math.random(); for (const c of CHAT) if ((r -= c[1]) <= 0) return c; return CHAT[0]; };
  // người chơi làm cử chỉ → NPC trong 8 m (tối đa 5 người gần nhất) đáp lại sau 0,2–1,2 s (lần lượt, không đồng loạt)
  const REPLY = { wave: ['wave', '👋'], cheer: ['wave', '👋'], hello: ['wave', '👋'], hi: ['wave', '👋'], nod: ['nod', '👍'], bow: ['nod', '🙇'], laugh: ['laugh', '😄'], clap: ['laugh', '👏'], dance: ['laugh', '🎶'], heart: ['wave', '💖'], no: ['no', '🤔'], talk: ['nod', '💬'], thumb: ['nod', '👍'], joy: ['laugh', '😄'], celebrate: ['laugh', '🎉'], dance1: ['laugh', '🎶'], dance2: ['laugh', '🎶'], dance3: ['laugh', '🎶'], yes: ['nod', '🙆'], point: ['nod', '👀'], selfie: ['wave', '📸'] };   // + id vòng cử chỉ (emotes.js)
  let peSeen = 0;
  let talkT = 0, perfMs = 0, perfN = 0; ctx.perfPeople = () => perfN ? perfMs / perfN : 0;
  // Bảng tên: 1 sprite dùng chung, vẽ lại khi đổi người
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 80;
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tc), depthWrite: false, transparent: true }));
  tag.scale.set(3.2, 0.5, 1); tag.visible = false; tag.renderOrder = 5; scene.add(tag); let tagFor = null;
  const drawTag = (text, color) => {
    const k = tc.getContext('2d'); k.clearRect(0, 0, 512, 80); k.font = 'bold 38px system-ui'; const w = Math.min(504, k.measureText(text).width + 44);
    k.fillStyle = 'rgba(27,22,38,.78)'; k.beginPath(); k.roundRect((512 - w) / 2, 8, w, 64, 28); k.fill();
    k.fillStyle = color; k.beginPath(); k.arc((512 - w) / 2 + 22, 40, 8, 0, 7); k.fill();
    k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 262, 41, 440); tag.material.map.needsUpdate = true;
  };
  const groundY = (x, z) => { const g = ctx.groundExtra(x, z, 9); return g > -50 ? g : TOWN_Y; };
  // LOD xa (> 34 m, điện thoại > 21 m, Fibonacci): người đứng/đi thay bằng hình khối đơn giản (chân · áo · mặt · tóc = 4 khúc trụ 8 cạnh),
  // tất cả gộp vào 1 InstancedMesh → mọi người ở xa chỉ tốn 1 draw call (trước: 1–3 call mỗi người). Người ngồi vẫn dùng model đầy đủ.
  const LOD_D = CFG.isMobile ? 21 : 34, imp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0), toon('#ffffff'), POOL * 4);
  imp.count = 0; imp.visible = false; imp.frustumCulled = false; imp.name = 'person-lod'; imp.castShadow = false; imp.receiveShadow = true; scene.add(imp);
  const _io = new THREE.Object3D(), SKIN = '#f2c9a0', HAIR = '#2a1d17';
  const impPart = (i, x, y, z, yaw, y0, hh, w, d, col) => { _io.position.set(x, y + y0, z); _io.rotation.set(0, yaw, 0); _io.scale.set(w, hh, d); _io.updateMatrix(); imp.setMatrixAt(i, _io.matrix); imp.setColorAt(i, col); };
  function impPut(e, x, y, z, yaw, bob) {
    const L = e.a._look3d, h = L.h || 1.6, lk = L.look, i = imp.count; if (i + 4 > POOL * 4) return;
    const C = L.ic || (L.ic = (() => {   // màu quần · áo · da · tóc/mũ: tính 1 lần mỗi người (không phân tích chuỗi màu mỗi khung)
      const stu = lk.role === 'student', shirt = stu ? '#f4f4f0' : lk.aodai ? (lk.shirt || '#f4f4f0') : (lk.shirt || '#7fa7d9'), pants = stu ? '#2b3a67' : lk.aodai ? shirt : (lk.pants || '#3a3f55');
      return [pants, shirt, SKIN, lk.cap || HAIR].map(c => new THREE.Color(c)); })());
    impPart(i, x, y, z, yaw, 0, h * 0.47 + bob, h * 0.17, h * 0.12, C[0]);
    impPart(i + 1, x, y, z, yaw, h * 0.45 + bob, h * 0.33, h * 0.26, h * 0.16, C[1]);
    impPart(i + 2, x, y, z, yaw, h * 0.78 + bob, h * 0.15, h * 0.15, h * 0.15, C[2]);
    impPart(i + 3, x, y, z, yaw, h * 0.9 + bob, h * 0.07, h * 0.17, h * 0.17, C[3]);
    imp.count = i + 4;
  }

  // ---------- NPC dẫn đường theo A* (ctx.townPeopleGuide) ----------
  const guideState = { active: false, e: null, tx: 0, tz: 0, sp: 3.4, arriveR: 0.75, arrived: false, stuckT: 0, nav: null };
  ctx.townPeopleGuide = {
    start(x0, z0, x1, z1, opts = {}) {
      const e = guideState.e && guideState.e.a ? guideState.e : pool.find(q => q.a && !q.seat && !q.a.boat);
      if (guideState.nav && guideState.nav.req) guideState.nav.req.cancel();
      guideState.active = true; guideState.e = e || null; guideState.tx = x1; guideState.tz = z1;
      guideState.sp = opts.sp || 3.6; guideState.arriveR = opts.arriveR || 0.75; guideState.arrived = false; guideState.stuckT = 0;
      guideState.nav = { x: x0, z: z0, rot: Math.atan2(x1 - x0, z1 - z0), sp: 0, path: null };
      if (e) { e.px = x0; e.pz = z0; e.kx.v = e.kz.v = 0; e.hero.model.visible = true; }
      return guideState;
    },
    step(dt) {
      if (!guideState.active) return guideState;
      if (!guideState.e && ctx.collide && ctx.collide.stepNavAgent) {
        const y = groundY(guideState.nav.x, guideState.nav.z);
        const st = ctx.collide.stepNavAgent(guideState.nav, guideState.tx, guideState.tz, y, guideState.sp, dt, { radius: 0.32, arriveR: guideState.arriveR });
        guideState.arrived = !!st.arrived; guideState.stuckT = st.stuckT || 0;
      }
      return guideState;
    },
    stop() { guideState.active = false; if (guideState.nav && guideState.nav.req) guideState.nav.req.cancel(); guideState.e = null; },
    get state() { return guideState; },
  };
  // bỏ 1 người khỏi pool: giải phóng texture xương trên GPU (mỗi SkinnedMesh/Skeleton 1 DataTexture) + hoạt ảnh
  // (trước: chỉ gỡ khỏi cảnh → mỗi lần đổi người rò 1–2 texture, đi vòng đảo vài lần tăng hàng chục texture)
  const dropHero = h => { scene.remove(h.model); const sk = new Set(); h.model.traverse(o => { if (o.isSkinnedMesh) sk.add(o.skeleton); }); for (const k of sk) k.dispose(); const mx = h.anim && h.anim.mixer; if (mx) { mx.stopAllAction(); mx.uncacheRoot(h.model); } };
  return function updatePeople(dt, RS) {
    const t0 = performance.now(), p = ctx.player.pos;
    if ((selT -= dt) <= 0) {   // chọn POOL người gần nhất: tính thưa 0,25 s/lần (người đi chậm, không cần mỗi khung)
      selT = 0.25;
      const list = []; for (const a of RS.agents) if (a.visible && !a.inSub) list.push(a); for (const n of RS.npcs) if (RS.npcShown(n)) list.push(n);
      near = list.filter(a => a.y > Y_MIN && a.y < Y_MAX).map(a => { const [x, z] = P(a.x, a.y); return [a, Math.hypot(x - p.x, z - p.z)]; }).filter(q => q[1] < 70).sort((a, b) => a[1] - b[1]).slice(0, POOL).map(q => q[0]);
      const want = new Set(near); if (ctx.talkHold && ctx.talkHold.a) want.add(ctx.talkHold.a); if (guideState && guideState.e && guideState.e.a) want.add(guideState.e.a);   // đang nói chuyện / dẫn đường: không đổi người trong pool
      for (const e of pool) if (e.a && !want.has(e.a)) { if (e.nav && e.nav.req) e.nav.req.cancel(); e.nav = null; e.a = null; e.hero.model.visible = false; if (e.seat) { e.seat.by = null; e.seat = null; } }
      for (const a of near) {
        if (pool.some(e => e.a === a)) continue;
        const L = a._look3d || (a._look3d = lookOf(a));
        let e = pool.find(e => !e.a && e.key === L.key);
        // dựng LẦN LƯỢT từng người (tối đa 1 người đang dựng): tới khu đông người không còn ~24 người dựng xong cùng 1 khung (giật 40–80 ms)
        if (!e && loading.size) continue;
        if (!e && pool.length + loading.size >= POOL) { // pool đầy: bỏ 1 model rảnh khác kiểu để nạp kiểu mới
          const i = pool.findIndex(e => !e.a); if (i >= 0) { dropHero(pool[i].hero); pool.splice(i, 1); }
        }
        if (!e && pool.length + loading.size < POOL) {
          const id = Symbol(); loading.add(id);
          loadHero(L.kind, L.h, L.look).then(h => { loading.delete(id); if (!h) return; h.npc = true; h.model.visible = false; scene.add(h.model); pool.push({ hero: h, key: L.key, a: null, st: {}, an: {}, d: 99, full: false, px: 0, pz: 0, yaw: 0, greet: 0, tick: 0, spd: 0, kx: { v: 0 }, kz: { v: 0 }, ky: { v: 0 }, ox: 0, oz: 0, kox: { v: 0 }, koz: { v: 0 } }); });
          continue;
        }
        if (e) { e.a = a; e.nav = null; [e.px, e.pz] = P(a.x, a.y); e.d = Math.hypot(e.px - p.x, e.pz - p.z); e.kx.v = e.kz.v = e.ky.v = e.ox = e.oz = e.kox.v = e.koz.v = 0; e.yaw = a.dir < 0 ? -Math.PI / 2 : Math.PI / 2; e.hero.model.visible = true; }
      }
      rank.length = 0; for (const e of pool) if (e.a) rank.push(e); rank.sort(byD); for (let i = 0; i < rank.length; i++) rank[i].full = i < MAX_FULL;
    }
    let best = null, bd = 4.5; const now = performance.now(); talkT -= dt; imp.count = 0;
    const doTalk = talkT <= 0; if (doTalk) talkT = 0.6;
    // tránh nhau: người đang đi lách nhẹ khỏi người gần (≤ 1/φ m mỗi bên), độ lệch qua lò xo nên không giật
    for (const e of pool) { if (!e.a) continue; e.sx = 0; e.sz = 0; }
    const pe = ctx.playerEmote; if (pe && pe.t > peSeen) { peSeen = pe.t; const r = REPLY[pe.name]; if (r && now - pe.t < 1500) { let k = 0; for (const e of rank) { if (k >= 5) break; if (e.d > 8 || e.seat) continue; e.react = { g: r[0], b: r[1], at: now + 200 + k * 233 + Math.random() * 150 }; k++; } } }
    for (let i = 0; i < pool.length; i++) { const A = pool[i]; if (!A.a || A.seat) continue;
      for (let j = i + 1; j < pool.length; j++) { const B = pool[j]; if (!B.a || B.seat) continue;
        const ex = A.px - B.px, ez = A.pz - B.pz, d2 = ex * ex + ez * ez; if (d2 > 0.81 || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = (0.9 - d) * 0.5 / d;
        A.sx += ex * k; A.sz += ez * k; B.sx -= ex * k; B.sz -= ez * k; } }
    for (const e of pool) {
      if (!e.a) continue; const a = e.a;
      // toạ độ 3D đệm theo vị trí 2D (người đứng yên/ngồi không đổi → không gọi to3, không tạo mảng mới mỗi khung)
      if (a._px !== a.x || a._py !== a.y) { a._p3 = P(a.x, a.y); a._px = a.x; a._py = a.y; } let x = a._p3[0], z = a._p3[1], dx = 0, dz = 0;
      // vị trí hiển thị: đi theo đường A* (collide.js) khi có tường/hồ/cây chắn giữa vị trí 3D và đích 2D, còn đường thoáng thì damp mượt
      const hold = ctx.talkHold === e;   // đang nói chuyện với người chơi (teacher-quiz.js): đứng lại, quay mặt về phía người chơi
      const nav = ctx.collide && ctx.collide.stepNavAgent ? ctx.collide : null;
      if (hold) { x = e.px; z = e.pz; e.kx.v = e.kz.v = 0; }
      else if (guideState && guideState.active && guideState.e === e) {
        const g = guideState, st = nav ? nav.stepNavAgent(g.nav, g.tx, g.tz, groundY(e.px, e.pz), g.sp, dt, { radius: 0.32, arriveR: g.arriveR }) : null;
        if (st) { x = st.x; z = st.z; dx = (x - e.px) / Math.max(dt, 1e-3); dz = (z - e.pz) / Math.max(dt, 1e-3); e.kx.v = dx; e.kz.v = dz; g.arrived = !!st.arrived; g.stuckT = st.stuckT || 0; }
      } else {
        const d2D = Math.hypot(x - e.px, z - e.pz), aquatic = a.boat || a.kind === 'swim' || a.kind === 'surf';
        if (d2D > 28) { e.kx.v = e.kz.v = 0; if (e.nav) { if (e.nav.req) e.nav.req.cancel(); e.nav = null; } }
        else if (nav && !aquatic && !a._floor && d2D > 0.25 && ((e.nav && ((e.nav.path && e.nav.path.length) || e.nav.req)) || d2D > 4 || (d2D > 1.2 && (((e.tick = (e.tick + 1) | 0) & 3) === 0) && !nav.navLineClear(e.px, e.pz, x, z, 0.28)))) {
          if (!e.nav) e.nav = { x: e.px, z: e.pz, rot: e.yaw }; else { e.nav.x = e.px; e.nav.z = e.pz; }
          const st = nav.stepNavAgent(e.nav, x, z, groundY(e.px, e.pz), a.cycling ? 6.2 : d2D > 4 ? 4.2 : 3.2, dt, { radius: 0.3, arriveR: 0.35 });
          x = st.x; z = st.z; dx = (x - e.px) / Math.max(dt, 1e-3); dz = (z - e.pz) / Math.max(dt, 1e-3); e.kx.v = dx; e.kz.v = dz;
          if (Math.hypot(a._p3[0] - x, a._p3[1] - z) < 0.45) e.nav.path = null;
        } else {
          if (d2D > 4) { e.kx.v = e.kz.v = 0; } else { x = damp(e.px, x, e.kx, T.soft, dt); z = damp(e.pz, z, e.kz, T.soft, dt); }
          if (nav && !aquatic && !a._floor && d2D <= 4) { const r = nav.resolve(e.px, e.pz, x, z, groundY(x, z), 0.28, groundY); x = r.x; z = r.z; }
          dx = e.kx.v; dz = e.kz.v;
        }
      }
      e.spd = Math.min(9, Math.hypot(dx, dz));
      e.ox = damp(e.ox, Math.max(-0.618, Math.min(0.618, e.sx)), e.kox, T.slow, dt); e.oz = damp(e.oz, Math.max(-0.618, Math.min(0.618, e.sz)), e.koz, T.slow, dt);
      const dist = e.d = Math.hypot(x - p.x, z - p.z), moving = !hold && (a.moving || (guideState && guideState.active && guideState.e === e && !guideState.arrived)) && e.spd > 0.2;
      if (a._kc !== a.kind) { a._kc = a.kind; a._floor = /sun|picnic|camp|fishing/.test(a.kind || ''); }
      let sit = a.cycling || a.boat || a.kind === 'bike' ? 'drive' : a._floor ? 'floor' : false; // floor: ngồi bệt trên cát/cỏ
      // ghế đá: đứng yên gần ghế trống → ngồi; đi tiếp → đứng dậy
      if (moving || sit) { if (e.seat) { e.seat.by = null; e.seat = null; } }
      else if (!e.seat && doTalk && !a.kind && !(guideState.active && guideState.e === e)) { const st = seats.find(q => !q.by && Math.hypot(q.x - x, q.z - z) < 2.2); if (st) { st.by = e; e.seat = st; } }
      let gx = x + e.ox, gz = z + e.oz, face = null;
      if (e.seat) { sit = 'sit'; gx = e.seat.x; gz = e.seat.z; face = 0; }
      else if (e.spd > 0.25) face = Math.atan2(dx, dz);
      else if (e.partner && e.partner.a && !(e.react && !e.react.quiet) && now >= (e.faceT || 0)) face = Math.atan2(e.partner.px - x, e.partner.pz - z); // nói chuyện: quay vào nhau
      else if ((dist < 4 || (e.react && !e.react.quiet) || now < (e.faceT || 0)) && !sit) face = Math.atan2(p.x - x, p.z - z); // đứng gần / đang đáp lại cử chỉ → quay về phía người chơi
      if (face !== null) e.yaw = dampAngle(e.yaw, face, e.ky, T.soft, dt, 2 * Math.PI); else e.ky.v = 0; // rẽ mềm, quay tối đa 1 vòng/s
      e.px = x; e.pz = z; const m = e.hero.model, gy = groundY(gx, gz); m.position.set(gx, gy + (e.seat ? SEAT_Y : 0), gz); m.rotation.y = e.yaw; m.visible = !(ctx.mgHide && ctx.mgHide(gx, gz));   // khu mini game: ẩn người đi ngang
      // người đạp xe: gắn xe đạp thật dưới người (bù tỉ lệ model), nâng người lên yên; bánh + bàn đạp quay theo tốc độ
      const bk = sit === 'drive' && !a.boat; if (bk && !e.bike) { e.bike = makeBike([0, 2, 4, 5, 7, 15][(e.tick + pool.indexOf(e)) % 6]); e.bike.group.name = 'npc-bike'; m.add(e.bike.group); }
      if (e.bike) { const B = e.bike, M = B.mode, s = m.scale.x; if (B.group.visible && !bk) rideReset(e.hero); B.group.visible = bk; if (bk) { B.group.scale.setScalar(1 / s); B.group.position.set(0, -M.seat / s, -M.seatZ / s); m.position.y += M.seat;
        const v = moving ? e.spd : 0; for (const w of B.wheels) w.m.rotation.x += v * dt / w.r; B.crank.rotation.x += cadence(v, B.wheels[B.ride.drive].r, B.ride.gear) * 2 * Math.PI * dt; } }
      // đứng nói chuyện: 2 người đứng yên cách nhau < 1.8 m (kiểm tra thưa, 0.6 s/lần)
      if (doTalk) {
        e.partner = null;
        if (!moving && !sit && dist < NEAR_ANIM) for (const o of pool) if (o !== e && o.a && !o.seat && Math.hypot(o.px - x, o.pz - z) < 2.1 && !(o.a.moving && o.spd > 0.2)) { e.partner = o; break; }
        if (e.partner && dist < 21 && Math.random() < 0.13 && !(e.st.oneShot && e.st.oneShot.until > now)) {   // nói chuyện: khoát tay / gật / cười / lắc đầu; bạn nghe đáp lại
          const c = pickChat(); emote(e.hero, e.st, c[0]); if (Math.random() < 0.4) say(e, Math.random() < 0.5 ? c[2] : TALK[(Math.random() * TALK.length) | 0]);
          const o = e.partner; if (c[0] === 'talk' && !o.react && !(o.st.oneShot && o.st.oneShot.until > now)) o.react = { g: Math.random() < 0.6 ? 'nod' : 'laugh', at: now + 900 + Math.random() * 600, quiet: true };
        }
      }
      // người chơi lại gần (≤3 m) → gật đầu / vẫy tay + bong bóng chào, 25 giây 1 lần
      if (dist < 3 && !moving && !sit && now > e.greet) { const role = a._look3d.look.role; e.greet = now + 25000; emote(e.hero, e.st, role === 'teacher' ? 'nod' : 'wave'); say(e, remember(a.id || a.name || nameOf(a), ctx.playerName || 'bạn')); e.goalAt = now + 2600; e.goalRole = role; }
      if (e.goalAt && now >= e.goalAt) { e.goalAt = 0; if (dist < 5) { const ck = ctx.school && ctx.school.clock; say(e, goal(a, e.goalRole, ck ? ck.period() : 'dem')); } }   // mục tiêu: bong bóng thứ 2
      if (e.react && now >= e.react.at) { const r = e.react; e.react = null; if (!sit) { emote(e.hero, e.st, r.g); if (!r.quiet) { say(e, r.b); e.greet = Math.max(e.greet, now + 8000); e.faceT = now + 2600; } } }   // đáp lại cử chỉ (người chơi / bạn đang nói)
      if ((dist > LOD_D || !e.full) && !sit && !e.seat && m.visible) {   // xa / quá số người vẽ đầy đủ: hình khối LOD, bỏ qua animation (dồn thời gian cho lúc lại gần)
        m.visible = false; impPut(e, gx, gy, gz, e.yaw, moving ? Math.abs(Math.sin(now * 0.012 + e.tick)) * 0.05 : 0); e.an.acc = Math.min(1, (e.an.acc || 0) + dt);
        setOutline(e.hero, false); continue;
      }
      const dv = e.dv || (e.dv = { speed: 0, grounded: true, walk: 5.5, sitting: false, oneShot: null }); dv.speed = moving ? e.spd : 0; dv.sitting = sit; dv.oneShot = e.st.oneShot; driveHero(e.hero, dv);   // dùng lại 1 đối tượng
      // LOD (characters.js): animation mỗi khung < 13 m (điện thoại), 1/2 khung < 21 m, xa hơn 1/4; viền & bóng đổ chỉ cho người gần
      const up = stepAnim(e.hero.anim, e.an, dist, dt); if (up && e.bike && e.bike.group.visible) ridePose(e.hero, m, e.bike.ride);   // tư thế đạp xe (sau animation)
      if (up && dist < LOD.a1) { let lt = null; if (dist < 6 && !e.seat) lt = p; else if (e.partner && dist < 15) { lt = e.lp || (e.lp = { x: 0, z: 0 }); lt.x = e.partner.px; lt.z = e.partner.pz; } lookAtTarget(e.hero, lt, e.st, dt); }
      actorLod(e.hero, m, dist);
      if (dist < bd) { bd = dist; best = e; }
    }
    imp.visible = imp.count > 0; if (imp.count) { imp.instanceMatrix.needsUpdate = true; imp.instanceColor.needsUpdate = true; }
    for (const b of bubbles) if (b.t > 0) { b.t -= dt; const e = b.e; if (!e || !e.a) { b.t = 0; } else { b.sp.position.set(e.hero.model.position.x, e.hero.model.position.y + e.a._look3d.h + 0.95 + (2.2 - b.t) * 0.12, e.hero.model.position.z); b.sp.material.opacity = Math.min(1, b.t * 2.5); } if (b.t <= 0) { b.sp.visible = false; b.e = null; } }
    ctx.nearNpc = best && bd < 2.6 ? { d: bd, id: best.a.id, kind: best.a.kind, name: nameOf(best.a), role: best.a._look3d.look.role, female: !!(best.a.long || best.a.skirt || best.a.aodai), e: best } : null;   // teacher-quiz.js: bấm E nói chuyện / hỏi đố
    // tên trên đầu người gần nhất
    if (best) {
      if (tagFor !== best.a) { tagFor = best.a; const L = best.a._look3d; drawTag(nameOf(best.a), L.look.role === 'teacher' ? '#ffd23f' : L.look.role === 'student' ? '#ff5a5a' : '#7fd1ff'); }
      tag.position.set(best.px, best.hero.model.position.y + best.a._look3d.h + 0.45, best.pz); tag.visible = true;
    } else { tag.visible = false; tagFor = null; }
    perfMs += performance.now() - t0; perfN++; if (perfN > 600) { perfMs /= 2; perfN /= 2; }
    if (guideState.active && (!guideState.e || !guideState.e.a)) ctx.townPeopleGuide.step(dt);
  };
}
