// emotes.js — 😊 Cử chỉ & hành động của nhân vật người chơi (nút 😊 cạnh joystick / phím G):
//  · Vòng cử chỉ 21 ô (Fibonacci) xếp theo xoắn ốc hoa hướng dương (góc vàng 137,5° = 360°/φ²): vẫy tay, cúi chào, vỗ tay, 3 điệu nhảy…
//  · Hành động tương tác: nhặt đồ, mở/gõ cửa (khi bấm ✋ ở cửa), ngồi ghế/băng đá gần nhất, tựa lan can, cho thú ăn, tưới cây.
//  · Idle sống động: đứng yên 8 s → vươn vai / chỉnh tóc / nhìn quanh / đổi chân (cách nhau 13–21 s).
//  · Online: chỉ gửi SỐ THỨ TỰ cử chỉ ('emo'), máy chủ giới hạn tần suất; người khác thấy cùng cử chỉ (net.js).
// Hoạt ảnh: VRM → vrm/vrm-emote.js (UAL CC0 + dựng bằng code); nhân vật chibi (máy yếu) → clip KayKit gần nghĩa nhất + bong bóng biểu tượng.
import * as THREE from 'three';
import { addEmoteClips } from './vrm/vrm-emote.js';

const PHI = 1.618033988749895, GOLD = 2 * Math.PI / (PHI * PHI);
// Thứ tự = mã gửi qua mạng (chỉ THÊM vào cuối). wheel: hiện trong vòng · loop: giữ tới khi đi · ch: clip chibi thay thế
export const EMOTES = [
  { id: 'wave', icon: '👋', name: 'Vẫy tay', clip: 'Wave', ch: 'interact', wheel: 1 },
  { id: 'bow', icon: '🙇', name: 'Cúi chào', clip: 'Bow', ch: 'no', wheel: 1 },
  { id: 'clap', icon: '👏', name: 'Vỗ tay', clip: 'E_clap', ch: 'cheer', wheel: 1 },
  { id: 'thumb', icon: '👍', name: 'Tuyệt!', clip: 'E_thumb', ch: 'cheer', mood: 'happy', wheel: 1 },
  { id: 'cheer', icon: '🎉', name: 'Ăn mừng', clip: 'Celebrate', ch: 'cheer', happy: 1, wheel: 1 },
  { id: 'dance1', icon: '💃', name: 'Nhảy Sóng Biển', clip: 'U_Dance_Loop', ch: 'cheer', loop: 1, happy: 1, wheel: 1 },
  { id: 'dance2', icon: '🕺', name: 'Nhảy Sóng Lúa', clip: 'E_dance2', ch: 'cheer', loop: 1, happy: 1, wheel: 1 },
  { id: 'dance3', icon: '🎶', name: 'Nhảy Rubik Xoay', clip: 'E_dance3', ch: 'cheer', loop: 1, happy: 1, wheel: 1 },
  { id: 'point', icon: '👉', name: 'Chỉ tay', clip: 'E_point', ch: 'interact', wheel: 1 },
  { id: 'think', icon: '🤔', name: 'Suy nghĩ', clip: 'E_think', ch: 'use', mood: 'calm', wheel: 1 },
  { id: 'yawn', icon: '🥱', name: 'Ngáp', clip: 'E_yawn', ch: 'cheer', mood: 'yawn', wheel: 1 },
  { id: 'read', icon: '📖', name: 'Đọc sách', clip: 'Read', ch: 'use', loop: 1, wheel: 1 },   // sách: vrm-hero.js tự hiện khi chơi 'Read'
  { id: 'selfie', icon: '🤳', name: 'Tự sướng', clip: 'E_selfie', ch: 'use', loop: 1, prop: 'phone', happy: 1, wheel: 1 },
  { id: 'wand', icon: '🪄', name: 'Vung đũa phép', clip: 'Cast', ch: 'use', fx: 'magic', wheel: 1 },   // đũa: vrm-hero.js tự cầm khi chơi 'Cast'
  { id: 'sad', icon: '😢', name: 'Buồn', clip: 'E_sad', ch: 'hit', loop: 1, mood: 'sad', wheel: 1 },
  { id: 'pout', icon: '😤', name: 'Giận dỗi', clip: 'U_Idle_FoldArms_Loop', ch: 'no', loop: 1, mood: 'angry', wheel: 1 },
  { id: 'sitFloor', icon: '🧘', name: 'Ngồi bệt', clip: 'Sit_Floor_Idle', ch: 'floor', loop: 1, wheel: 1 },
  { id: 'sitChair', icon: '🪑', name: 'Ngồi ghế', clip: 'U_Sit_Hold', ch: 'sit', loop: 1, seat: 1, wheel: 1 },
  { id: 'lay', icon: '🌌', name: 'Nằm ngắm sao', clip: 'U_Lay', ch: 'floor', loop: 1, mood: 'calm', wheel: 1 },
  { id: 'lean', icon: '🌅', name: 'Tựa lan can', clip: 'U_Idle_Rail_Loop', ch: 'idle', loop: 1, rail: 1, wheel: 1 },
  { id: 'joy', icon: '🤸', name: 'Nhảy vui', clip: 'Joy_Jump', ch: 'cheer', happy: 1, wheel: 1 },
  // hành động (không nằm trong vòng)
  { id: 'no', icon: '🙅', name: 'Lắc đầu', clip: 'U_Idle_No_Loop', ch: 'no' },
  { id: 'knock', icon: '✊', name: 'Gõ cửa', clip: 'E_knock', ch: 'interact', fx: 'knock' },
  { id: 'open', icon: '🚪', name: 'Mở cửa', clip: 'U_Interact', ch: 'interact' },
  { id: 'pick', icon: '✨', name: 'Nhặt đồ', clip: 'PickUp', ch: 'pickup' },
  { id: 'feed', icon: '🥕', name: 'Cho thú ăn', clip: 'U_Farm_PlantSeed', ch: 'pickup' },
  { id: 'water', icon: '💧', name: 'Tưới cây', clip: 'U_Farm_Watering', ch: 'use', prop: 'can', fx: 'water' },
  { id: 'stretch', icon: '🙆', name: 'Vươn vai', clip: 'E_stretch', ch: 'cheer', idle: 1 },
  { id: 'hair', icon: '💇', name: 'Chỉnh tóc', clip: 'E_hair', ch: 'interact', idle: 1 },
  { id: 'look', icon: '👀', name: 'Nhìn quanh', clip: 'E_look', ch: 'idle', idle: 1 },
  { id: 'shift', icon: '🧍', name: 'Đổi chân', clip: 'E_shift', ch: 'idle', idle: 1 },
  { id: 'yes', icon: '🙆', name: 'Đồng ý', clip: 'U_Yes', ch: 'interact' },
];
const BY = Object.fromEntries(EMOTES.map((e, i) => [e.id, Object.assign(e, { n: i })]));
const CH = { interact: 'Interact', cheer: 'Cheer', no: 'Head_No', use: 'Use_Item', hit: 'Hit_A', floor: 'Sit_Floor_Idle', sit: 'Sit_Chair', pickup: 'PickUp', idle: 'Idle' };

// ---------- đạo cụ: điện thoại, bình tưới (sách + đũa: vrm-hero.js) (gắn vào xương chuẩn hoá VRM; VRM 0.x đảo x, z) ----------
export function emoteProps(hero) {
  const out = { set() {} }; if (!hero || !hero.isVrm) return out;
  const H = hero.vrm.humanoid, v0 = hero.vrm.meta.metaVersion === '0', made = {};
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const at = (bone, o, p, r) => { const b = H.getNormalizedBoneNode(bone); if (!b) return o; o.position.set(v0 ? -p[0] : p[0], p[1], v0 ? -p[2] : p[2]); o.rotation.set(r[0], v0 ? r[1] + Math.PI : r[1], r[2]); o.visible = false; b.add(o); return o; };
  const make = k => {
    const g = new THREE.Group();
    if (k === 'phone') { const p = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.012), mat('#3a7bd5')), s = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: '#cfefff' })); s.position.z = 0.007; p.add(s); g.add(p);
      return at('rightHand', g, [-0.09, 0.0, 0.03], [0, -Math.PI / 2, Math.PI / 2]); }
    if (k === 'can') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.15, 12), mat('#4aa3d8')), sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.2, 6), mat('#4aa3d8')); sp.position.set(0, 0.03, 0.11); sp.rotation.x = 1.0; g.add(b, sp);
      return at('rightHand', g, [-0.1, -0.08, 0], [0, 0, 0]); }
    return null;
  };
  out.set = k => { for (const [n, o] of Object.entries(made)) if (o) o.visible = n === k; if (k && !(k in made)) { made[k] = make(k); if (made[k]) made[k].visible = true; } };
  return out;
}

// Chơi cử chỉ trên 1 nhân vật bất kỳ (người chơi hoặc bạn online). st: { oneShot } như characters.js
export function playOn(hero, st, E, fade = 0.25) {
  if (!hero || !E) return 0;
  const vrm = hero.isVrm && hero.anim.has(E.clip), name = vrm ? E.clip : (CH[E.ch] || E.ch);
  let act = hero.anim.actions[name]; if (!act) return 0;
  if (hero.anim.current === act) act.reset(); else act = hero.anim.play(name, fade, !E.loop);
  if (!act) return 0;
  act.timeScale = 1; if (E.loop) act.setLoop(THREE.LoopRepeat, Infinity);
  const dur = act.getClip().duration;
  st.oneShot = { until: E.loop ? Infinity : performance.now() + dur * 1000 - 150, emo: E };
  if (E.happy && 'happyUntil' in hero) hero.happyUntil = E.loop ? Infinity : st.oneShot.until;
  setMood(hero, E.mood, E.loop ? 1e6 : dur); if (hero._props) hero._props.set(E.prop || null);
  return dur;
}
// biểu cảm mặt: hero.feel() của vrm-hero.js (claude/up-char) — 'happy' | 'sad' | 'angry' | 'calm' | 'surprised' | 'yawn'
function setMood(hero, m, sec) { if (hero.feel && (m || hero._mood)) hero.feel(m || null, m ? sec : 0); hero._mood = m || null; }
// kết thúc cử chỉ (đi tiếp / cử chỉ khác): bỏ khoá hoạt ảnh, mặt + đạo cụ về bình thường
export function endOn(hero, st) {
  if (!hero) return; if (st.oneShot && st.oneShot.emo) st.oneShot = null;
  if (hero.happyUntil === Infinity) hero.happyUntil = 0; setMood(hero, null); if (hero._props) hero._props.set(null);
}
export const emoteByIndex = i => EMOTES[i] || null;

export function createEmotes(ctx) {
  const pl = ctx.player, st = pl.animState, E0 = { st, hero: null };
  let held = null, cur = null, ready = false, idleT = 0, idleNext = 8, wheel = null, wheelWasMoving = false, seatsAt = 0, seatList = [], lastSend = 0;
  const net = ctx.net;
  // nhân vật đổi (VRM nạp xong / đổi mẫu) → gắn clip cử chỉ + đạo cụ
  function prep() {
    const h = pl.hero; if (!h || h === E0.hero) return; E0.hero = h; ready = !h.isVrm;
    if (h.isVrm) { h._props = h._props || emoteProps(h); addEmoteClips(h).then(ok => { if (pl.hero === h) ready = ok; }); }
  }
  function toast(t) { ctx.toast && ctx.toast(t, 2600); }
  function send(E) { if (!net || !net.send) return; const n = performance.now(); if (n - lastSend < 700 && E) return; lastSend = n; net.send('emo', E ? E.n : -1); }
  // ---------- bắt đầu / dừng ----------
  function play(id, opt = {}) {
    prep(); const h = pl.hero, E = typeof id === 'string' ? BY[id] : id; if (!h || !E) return false;
    if (pl.vehicle || ctx.mgActive || (pl.glide && pl.glide.on)) { if (!opt.quiet) toast('😊 Xuống xe / dừng bay rồi mới làm cử chỉ nhé!'); return false; }
    if ((!pl.grounded || pl.frozen) && !opt.force) return false;   // trên không / đang mở bảng, đoạn phim
    if (h.isVrm && !h.anim.has(E.clip) && !opt.retry) { addEmoteClips(h).then(() => play(id, { ...opt, retry: 1 })); return true; }   // lần đầu: chờ nạp clip (~140 KB)
    stop(true);
    if (E.seat && !opt.seat) return sitNearest();
    if (E.id === 'lay' && ctx.skyshow && ctx.skyshow.gaze && !opt.local) { ctx.skyshow.gaze(true); send(E); return true; }   // 🌌 = chế độ ngắm trời có sẵn (skyshow.js: nằm ngửa, camera ngửa lên, sao băng, ước điều)
    if (E.rail && !opt.force && !railAhead()) { toast('🌅 Đứng sát lan can / hàng rào rồi chọn <b>Tựa lan can</b> nhé!'); return false; }
    const dur = playOn(h, st, E); if (!dur) return false;
    cur = E; held = E.loop ? E : null; idleT = 0;
    if (!h.isVrm && net && net.bubble && net.id) net.bubble(net.id, E.icon, true);   // nhân vật chibi: thêm bong bóng cho rõ nghĩa
    fx(E, h); if (!E.idle && !opt.local) { send(E); ctx.playerEmote = { name: E.id, t: performance.now() }; }   // NPC gần đó đáp lại (town-people.js)
    return true;
  }
  function stop(silent) {
    const h = pl.hero; if (!cur) return; const was = cur; cur = held = null;
    endOn(h, st); pl.emoOff.set(0, 0, 0);
    if (!silent && !was.idle) send(null);
  }
  // ---------- hiệu ứng nhỏ ----------
  function fx(E, h) {
    const m = ctx.magic, p = pl.pos;
    if (E.fx === 'magic' && m && m.burst) setTimeout(() => { const f = new THREE.Vector3(Math.sin(pl.rot), 0, Math.cos(pl.rot)); m.burst(p.clone().addScaledVector(f, 1.2).setY(p.y + 1.3), f, '#ffd36e', 34, 4, 1); ctx.sfx && ctx.sfx('magic'); }, 260);
    if (E.fx === 'water' && m && m.burst) for (let i = 0; i < 5; i++) setTimeout(() => { if (cur !== E) return; const f = new THREE.Vector3(Math.sin(pl.rot), 0, Math.cos(pl.rot)); m.burst(p.clone().addScaledVector(f, 0.9).setY(p.y + 0.5), new THREE.Vector3(0, -1, 0), '#7fc8ff', 13, 1.5, 0.6); }, 900 + i * 450);
    if (E.fx === 'knock' && ctx.note) for (let i = 0; i < 3; i++) setTimeout(() => ctx.note(196, 0.22, 0.09), 600 + i * 320);
    if (E.id === 'selfie') setTimeout(() => { if (cur !== E) return; ctx.sfx && ctx.sfx('ui'); const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:.55;pointer-events:none;z-index:40;transition:opacity .38s'; document.body.appendChild(f); requestAnimationFrame(() => { f.style.opacity = 0; }); setTimeout(() => f.remove(), 420); }, 1300);
  }
  // ---------- ngồi ghế / băng đá gần nhất ----------
  const SEAT_RE = /^kit-(prop_bench|sport_bench|school_chair|furn_chair|furn_chair_wood|furn_chair_wood_b|furn_stool|furn_armchair|bench)$/, SEAT_N = /bench|seat|ghe|chair|stool/i;
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), ray = new THREE.Raycaster(), DN = new THREE.Vector3(0, -1, 0);
  function seats() {   // quét cảnh (≤ 1 lần/8 s, chỉ khi cần): ghế kit (InstancedMesh) + mesh tên ghế/băng
    const now = performance.now(); if (now - seatsAt < 8000) return seatList; seatsAt = now; seatList = []; const seen = new Set();
    ctx.scene.traverse(o => { if (!o.visible) return; if (o.isInstancedMesh && SEAT_RE.test(o.name)) { if (seen.has(o.name + o.count + o.parent.uuid)) return; seen.add(o.name + o.count + o.parent.uuid); seatList.push(o); } else if (o.isMesh && !o.isInstancedMesh && SEAT_N.test(o.name)) seatList.push(o); });
    return seatList;
  }
  function nearestSeat(maxD = 3.4) {
    const p = pl.pos; let best = null, bd = maxD;
    for (const o of seats()) {
      o.updateWorldMatrix(true, false);
      const n = o.isInstancedMesh ? o.count : 1;
      for (let i = 0; i < n; i++) {
        if (o.isInstancedMesh) { o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld); } else _m.copy(o.matrixWorld);
        _p.setFromMatrixPosition(_m); const d = Math.hypot(_p.x - p.x, _p.z - p.z); if (d < bd && Math.abs(_p.y - p.y) < 1.6) { bd = d; best = { o, i, x: _p.x, y: _p.y, z: _p.z }; }
      }
    }
    if (!best) return null;
    // mặt ghế: tia từ trên xuống đúng tâm ghế
    ray.set(new THREE.Vector3(best.x, best.y + 2.2, best.z), DN); ray.far = 3;
    const hits = ray.intersectObject(best.o, false).filter(h => !best.o.isInstancedMesh || h.instanceId === best.i);
    best.top = hits.length ? hits[hits.length > 1 && hits[0].point.y - best.y > 0.75 ? 1 : 0].point.y : best.y + 0.45;   // tựa lưng cao → lấy mặt dưới
    return best;
  }
  let sitK = null;   // hông khi ngồi so với đứng (đo 1 lần từ clip, m): dy, dz
  function sitOffsets(h) {
    if (sitK && sitK.h === h) return sitK;
    const H = h.vrm.humanoid, hips = H.getNormalizedBoneNode('hips'), v0 = h.vrm.meta.metaVersion === '0', s = h.model.children[0] ? h.model.children[0].scale.y : 1;
    const tr = (n, c) => { const a = h.anim.actions[c]; const t = a && a.getClip().tracks.find(t => t.name === hips.name + '.position'); return t ? t.values.slice(n === 'last' ? t.values.length - 3 : 0) : null; };
    const a = tr('first', 'U_Sit_Hold'), b = tr('first', 'Idle'), y0 = (b ? b[1] : hips.position.y) * s;
    sitK = { h, hy: a ? a[1] * s : y0 - 0.4, dz: a && b ? (a[2] - b[2]) * s * (v0 ? -1 : 1) : -0.25 };
    return sitK;
  }
  function sitNearest() {
    const S = nearestSeat(); if (!S) { toast('🪑 Gần đây chưa có ghế/băng đá — em <b>ngồi bệt</b> nghỉ chân nhé!'); return play('sitFloor'); }
    const p = pl.pos; let dx = p.x - S.x, dz = p.z - S.z, d = Math.hypot(dx, dz); if (d < 0.05) { dx = Math.sin(pl.rot); dz = Math.cos(pl.rot); d = 1; }
    dx /= d; dz /= d; const yaw = Math.atan2(dx, dz), FRONT = 0.62;   // đứng trước ghế 0,62 m (ngoài vật cản), quay lưng vào ghế
    const fx = S.x + dx * FRONT, fz = S.z + dz * FRONT, T = ctx.terrain, gx = ctx.groundExtra;   // mặt đất thật chỗ đứng (ghế có thể đặt trên bục/sàn)
    const G = Math.max(T && T.heightAt ? T.heightAt(fx, fz) : -1e9, gx ? gx(fx, fz, S.top + 0.5) : -1e9); S.y = G > -1e8 && G < S.top + 0.2 && G > S.top - 1.5 ? G : S.y;
    pl.teleport(fx, fz, S.y); pl.setRot && pl.setRot(yaw);
    const h = pl.hero; if (!play('sitChair', { seat: 1 })) return false;
    if (h.isVrm) { const K = sitOffsets(h); pl.emoOff.set(0, S.top + 0.09 - S.y - K.hy, -FRONT + 0.06 - K.dz); }
    else pl.emoOff.set(0, S.top - S.y - 0.42, -FRONT + 0.15);
    ctx.sfx && ctx.sfx('ui'); return true;
  }
  // ---------- tựa lan can: có vật chắn ngang ngực ngay trước mặt ----------
  function railAhead() {
    const C = ctx.collide, p = pl.pos; if (!C || !C.blocked) return true;
    const sx = Math.sin(pl.rot), sz = Math.cos(pl.rot);
    for (const d of [0.45, 0.65, 0.85]) if (C.blocked(p.x + sx * d, p.z + sz * d, p.y + 0.95, p.y)) return true;
    return false;
  }
  // ---------- gợi ý hành động (nút ✋): cho thú ăn · tưới cây ----------
  const PLANT_RE = /^kit-(flower|bush|plant_(flower|bush|lily)|crop)|prop-flower/i;   // hoa, bụi cây, hoa súng (không tính cỏ, cọ, hàng rào cây)
  let plants = [], plantsAt = -1e9, scanT = 0, near = null;
  function scanNear() {
    near = null; const p = pl.pos;
    const an = ctx.animals && ctx.animals.list; if (an) for (const A of an) { const q = A.root && A.root.position; if (!q || A.root.visible === false || A.ride) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 2.6 && Math.abs(q.y - p.y) < 1.5) { near = { k: 'feed', A, x: q.x, z: q.z }; return; } }
    const now = performance.now(); if (now - plantsAt > 13000) { plantsAt = now; plants = []; ctx.scene.traverse(o => { if (o.isInstancedMesh && o.visible && PLANT_RE.test(o.name)) plants.push(o); }); }
    for (const o of plants) { o.updateWorldMatrix(true, false); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld); _p.setFromMatrixPosition(_m); if (Math.abs(_p.x - p.x) < 1.9 && Math.abs(_p.z - p.z) < 1.9 && Math.abs(_p.y - p.y) < 1.2) { near = { k: 'water', x: _p.x, z: _p.z }; return; } } }
  }
  function face(x, z) { const p = pl.pos; pl.setRot && pl.setRot(Math.atan2(x - p.x, z - p.z)); }
  function doNear(n) {
    if (!n) return; face(n.x, n.z);
    if (n.k === 'feed') { play('feed'); const A = n.A; if (A) { A.target = null; A.wait = 4; } setTimeout(() => { net && net.bubble && net.id && net.bubble(net.id, '💖', true); toast('🥕 Bạn thú ăn ngon lành và quý em hơn rồi! 💖'); ctx.sfx && ctx.sfx('ok'); }, 1500); }
    else if (n.k === 'water') { play('water'); setTimeout(() => toast('💧 Cây được tưới mát rồi! Cây cần <b>nước, ánh sáng, đất</b> để lớn đó.'), 2400); }
  }
  // ---------- nút ✋ ở cửa: mở cửa (🚪) · gõ cửa (nhà trong thị trấn) ----------
  ctx.onAct = label => {
    if (!pl.hero || pl.vehicle) return;
    const doors = ctx.school && ctx.school.doors, p = pl.pos;
    if (doors && doors.some(q => Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 2.2)) return play('knock', { quiet: 1 });
    if (/^\s*🚪/u.test(label)) return play('open', { quiet: 1 });
    if (/^\s*(✨|🪙|🎁|💎)/u.test(label)) return play('pick', { quiet: 1 });
  };

  // ---------- vòng cử chỉ (xoắn ốc góc vàng) ----------
  const css = document.createElement('style');
  css.textContent = `#bEmo{position:fixed;z-index:26;left:max(16px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:52px;height:52px;padding:0;border-radius:50%;border:2px solid #fff8;background:#1b1626aa;color:#fff;font-size:26px;line-height:1;touch-action:manipulation;cursor:pointer;box-shadow:0 3px 8px #0004}
#bEmo.on{background:#f0a23a;border-color:#fff}#bEmo kbd{position:absolute;right:-4px;top:-4px;font:800 10px/1 system-ui;background:#fff;color:#2a1a0a;border-radius:5px;padding:2px 4px}
@media (pointer:coarse){#bEmo kbd{display:none}}body.rs-modal #bEmo,body.mg-on #bEmo,body.st-cut #bEmo{display:none}
#emoWheel{position:fixed;inset:0;z-index:38;background:radial-gradient(circle,#1b162688 0,#1b162644 61.8%,#0000 100%);pointer-events:none}
#emoWheel .w{position:absolute;left:50%;top:50%;width:0;height:0}
#emoWheel button{position:absolute;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;border:2px solid #fff;background:#fff8ee;box-shadow:0 3px 8px #0005;font-size:calc(var(--d)*.5);line-height:1;padding:0;cursor:pointer;pointer-events:auto;touch-action:manipulation;transform:scale(.2);opacity:0;transition:transform .24s cubic-bezier(.2,1.4,.5,1),opacity .2s}
#emoWheel.open button{transform:scale(1);opacity:1}#emoWheel button:active,#emoWheel button.cur{background:#f0a23a}
#emoWheel button span{position:absolute;left:50%;top:calc(100% + 1px);transform:translateX(-50%);white-space:nowrap;font:700 10px/1.2 system-ui;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none}
#emoWheel .tip{position:absolute;left:50%;bottom:max(13px,env(safe-area-inset-bottom));transform:translateX(-50%);font:700 13px system-ui;color:#fff;background:#1b1626cc;padding:5px 13px;border-radius:13px;white-space:nowrap;pointer-events:none}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'bEmo'; btn.title = 'Cử chỉ (G)'; btn.innerHTML = '😊<kbd>G</kbd>'; document.body.appendChild(btn);
  const W = EMOTES.filter(e => e.wheel);   // 21 ô = số Fibonacci
  // Đóng vòng khi chạm ngoài nút (capture, không chặn lan truyền → chạm vùng joystick/xoay camera đi luôn được ở lần chạm đầu tiên)
  const onWheelOut = e => { if (!wheel) return; if (e.target.closest('#emoWheel button') || e.target.closest('#bEmo')) return; closeWheel(); };
  function openWheel() {
    if (wheel) return closeWheel();
    if (pl.frozen || ctx.mgActive || document.body.classList.contains('rs-modal') || document.body.classList.contains('st-cut')) return;
    prep();
    const el = document.createElement('div'); el.id = 'emoWheel'; const R = Math.min(innerWidth, innerHeight) / 2 - 30;
    const d = Math.round(Math.max(40, Math.min(58, R / 3.6))), c = Math.min((R - d / 2) / Math.sqrt(W.length - 0.5), d * 0.86);   // r_n = c·√n (Vogel)
    el.innerHTML = `<div class="w" style="--d:${d}px">${W.map((e, i) => { const a = i * GOLD - Math.PI / 2, r = c * Math.sqrt(i + 0.5);
      return `<button data-e="${e.id}" class="${cur === e ? 'cur' : ''}" style="left:${(Math.cos(a) * r).toFixed(1)}px;top:${(Math.sin(a) * r).toFixed(1)}px;transition-delay:${(i * 13)}ms" title="${e.name}">${e.icon}<span>${e.name}</span></button>`; }).join('')}</div>
      <div class="tip">${matchMedia('(pointer:coarse)').matches ? 'Chạm 1 cử chỉ · đi để dừng' : 'Bấm 1 cử chỉ (hoặc phím 1–9) · đi để dừng · G/Esc đóng'}</div>`;
    el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) e.stopPropagation(); });
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closeWheel(); play(b.dataset.e); });
    document.body.appendChild(el); wheel = el; wheelWasMoving = pl.mag > 0.12; btn.classList.add('on');
    addEventListener('pointerdown', onWheelOut, true);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
    ctx.sfx && ctx.sfx('ui');
  }
  function closeWheel() { if (!wheel) return; removeEventListener('pointerdown', onWheelOut, true); wheel.remove(); wheel = null; btn.classList.remove('on'); }
  btn.addEventListener('click', e => { e.stopPropagation(); openWheel(); });
  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'KeyG' && !e.repeat) { if (!pl.frozen || wheel) openWheel(); }
    else if (e.code === 'Escape' && wheel) closeWheel();
    else if (wheel && /^Digit[1-9]$/.test(e.code)) { const E = W[+e.code.slice(5) - 1]; closeWheel(); if (E) play(E.id); }
  });

  // ---------- mỗi khung hình ----------
  function update(dt) {
    if (wheel) {
      const moving = pl.mag > 0.12;
      if ((moving && !wheelWasMoving) || pl.frozen || ctx.mgActive || document.body.classList.contains('rs-modal') || document.body.classList.contains('st-cut')) closeWheel();
      wheelWasMoving = moving;
    }
    prep(); const h = pl.hero; if (!h) return;
    if (cur) {
      const moving = pl.mag > 0.12 || pl.speed > 0.6 || !pl.grounded || pl.vehicle || ctx.mgActive;
      if (moving) stop();
      else if (st.oneShot && st.oneShot.emo === cur && st.oneShot.until < performance.now()) stop(true);   // cử chỉ 1 lần đã xong (không gửi: người khác tự hết)
      else if (st.oneShot && st.oneShot.emo !== cur) { cur = held = null; pl.emoOff.set(0, 0, 0); }      // hệ khác (reo khi trả lời đúng…) chen vào
    }
    // idle sống động: đứng yên 8 s → 1 động tác nhỏ, rồi cách 13–21 s (Fibonacci)
    const busy = st.oneShot && st.oneShot.until > performance.now();   // hệ khác đang cho làm động tác (chào bạn, reo…): tạm ngừng đếm, không đếm lại từ đầu
    const still = !cur && !pl.vehicle && pl.grounded && pl.speed < 0.1 && !pl.frozen && !ctx.mgActive && !wheel && !(ctx.dive && ctx.dive.swimming);
    idleT = still ? (busy ? idleT : idleT + dt) : 0;
    if (idleT > idleNext && !busy && (!h.isVrm || ready)) { idleT = 0; idleNext = 13 + Math.random() * 8; const I = ['stretch', 'hair', 'look', 'shift', 'look']; play(I[(Math.random() * I.length) | 0], { local: 1, quiet: 1 }); }
    // gợi ý ✋ cho thú ăn / tưới cây (quét 2 lần/giây)
    if (!pl.vehicle && !ctx.mgActive) { if ((scanT -= dt) <= 0) { scanT = 0.5; scanNear(); } if (near) { const n = near; ctx.offer(n.k === 'feed' ? '🥕 Cho bạn thú ăn' : '💧 Tưới cây', () => doNear(n), -1); } }
  }
  // ---------- bạn online làm cử chỉ ----------
  if (net && net.on) net.on('emo', d => {
    const [id, i] = d || []; const o = net.others && net.others.get(id); if (!o) return;
    o.est = o.est || {}; const E = emoteByIndex(i);
    if (!E) { endOn(o.hero, o.est); return; }
    if (!o.hero) return;
    if (o.hero.isVrm && !o.hero.anim.has(E.clip)) { o.hero._props = o.hero._props || emoteProps(o.hero); addEmoteClips(o.hero).then(() => playOn(o.hero, o.est, E)); return; }
    o.hero._props = o.hero._props || emoteProps(o.hero); playOn(o.hero, o.est, E);
    if (!o.hero.isVrm && net.bubble) net.bubble(id, E.icon, true);
  });
  const api = { update, play, stop, open: openWheel, close: closeWheel, list: EMOTES, get current() { return cur; }, nearestSeat, get ready() { return ready; }, get idleT() { return idleT; } };
  return api;
}
