// unify.js — ĐỒNG BỘ TOÀN THẾ GIỚI (docs/world-unify.md): 1 danh sách điểm đến cho cả đảo → biển chỉ đường (waymarks.js),
// bản đồ M (ctx.mapPlaces + lớp tuyến tàu/phà), bot kiểm tra đi bộ (tools/walk-bot.mjs) dùng CHUNG số liệu, không vẽ tay.
import { BLOCKS, EXTRA, RADIALS, RING_ROAD_R, ROAD_W, SPAWN, GATE3, TEMPLE_C, LIGHTHOUSE, TOWN_Y, zoneAngle } from './layout.js';
import { toWorld as acadW, DOCK, PLAT, QUAY, FOREST, VILLAGE } from './academy/plan.js';
import { REGIONS } from './regions/plan.js';
import { X as TX, Z as TZ, S_A, S_B, STEP as TSTEP, ISLET } from './train/route.js';
import { O as DESTINY } from './destiny-plan.js';
import { NAME as BAY_NAME, BAY, toW as bayW, PIER_V, STOPS } from './sea/site.js';
import { CFG } from './config.js';
import { createWaymarks } from './waymarks.js';
import { createLinks } from './links.js';

const ICON = { B: '🌲', C: '📚', D: '⚽', K: '🛫', F: '🦒', G: '🌺', H: '🏖️', I: '⛩️', E: '🛶' };

export function createUnify(ctx) {
  const wm = ctx.waymarks = createWaymarks(ctx);
  // ---------- điểm đến ----------
  wm.place('school', 'Trường Rubik', '🏫', ...GATE3);
  for (const b of BLOCKS.slice(1)) wm.place(b.id, b.name, ICON[b.id], (b.r[0] + b.r[2]) / 2, (b.r[1] + b.r[3]) / 2);
  for (const e of EXTRA) wm.place(e.id, e.name, ICON[e.id], (e.r[0] + e.r[2]) / 2, (e.r[1] + e.r[3]) / 2);
  wm.place('bay', BAY_NAME, '⚓', ...bayW(0, PIER_V));
  wm.place('lighthouse', LIGHTHOUSE.name, '🗼', ...LIGHTHOUSE.c);
  wm.place('destiny', 'Rừng Thiên Định', '🌳', ...DESTINY);
  wm.place('academy', 'Học viện Pha Lê', '🏰', ...acadW(PLAT.u, 0));
  wm.place('alley', 'Phố Phép Thuật', '🪄', ...acadW(-14, 127));
  wm.place('mforest', 'Rừng Phép Thuật', '🍄', ...acadW(FOREST.u, FOREST.v));
  wm.place('avillage', 'Làng Học viện', '🏘️', ...acadW(VILLAGE.u0 + 10, VILLAGE.v0 + 10));
  wm.place('quay', 'Bến thuyền Học viện', '⛵', ...acadW(DOCK[0], DOCK[1]));
  { const i = Math.round(S_A / TSTEP), j = Math.round(S_B / TSTEP); wm.place('trainA', 'Ga Tàu Pha Lê', '🚂', TX[i], TZ[i]); wm.place('trainB', 'Ga Học viện', '🚉', TX[j], TZ[j]); }
  wm.place('islet', 'Đảo Đồi Thông', '🌲', ...ISLET.c);
  for (const R of REGIONS) wm.place('reg-' + R.id, R.name, R.icon, ...R.c);

  // ---------- biển chỉ đường trên mạng đường chính ----------
  const ZID = 'BCDKFGHI';
  for (const R of RADIALS) {
    const id = ZID[R.k], nb = [ZID[(R.k + 1) % 8], ZID[(R.k + 7) % 8]];
    const off = ROAD_W / 2 + 1.2, px = -R.s * off, pz = R.c * off;   // lề phải đường
    // ngã tư đường vòng × tia: chỉ ra khu, về trường, sang 2 khu bên cạnh
    wm.sign(R.c * (RING_ROAD_R + 5) + px, R.s * (RING_ROAD_R + 5) + pz, [id, 'school', ...nb]);
    // cuối tia (cổng khu): về trường + điểm xa nhất cùng hướng
    wm.sign(R.c * (R.r1 - 3) + px, R.s * (R.r1 - 3) + pz, ['school', id, ...nb]);
  }
  wm.sign(SPAWN[0] - 3, SPAWN[1] + 4, ['school', 'K', 'bay', 'lighthouse']);
  // ---------- cầu bộ hành nối đảo phụ (links.js) ----------
  const links = ctx.links = createLinks(ctx);
  // Đảo Đồi Thông: trước chỉ có Tàu Pha Lê chạy xuyên qua (không ga) → cầu 201 m từ bãi tây bắc, băng qua đường ray ngang mặt ray ở km 0,146
  // (cách đuôi tàu đỗ ở ga ≥ 25 m: tàu dài 99 m, sân ga s 22–77); lệch 2,5 m tránh cột đèn khu resort ở bãi (-274,5, -23,3)
  links.bridge([-248.5, -7], [-408.5, -129], { id: 'islet', hump: 3, signs: [['islet', 'trainA', 'school'], ['school', 'trainA', 'islet']] });
  { const i = Math.round(S_A / TSTEP); wm.sign(TX[i] + 9, TZ[i] + 5, ['trainA', 'islet', 'school', 'academy']); }
  // Phố Phép Thuật: gờ tường thấp 0,5 m (u 44–46,2) dọc mặt nam lâu đài chắn cổng hẻm → 2 bậc đá 0,25 m mỗi bên ở trục hẻm (v 123,6–131,2)
  links.steps([[acadW(46.19, 123.6), acadW(47.4, 131.2), 55.65], [acadW(43.99, 123.6), acadW(46.19, 131.2), 55.9], [acadW(42.8, 123.6), acadW(43.99, 131.2), 55.65]]);
  wm.sign(...acadW(49, 133), ['alley', 'academy', 'quay']); wm.sign(...acadW(49, -8), ['academy', 'alley', 'quay']);
  // ---------- cạnh nối đảo (bến ↔ bến): phà, thuyền, tàu — bản đồ + bot đi bộ đọc chung ----------
  function linkList() {
    const L = [], at = (n, kind, a, b) => a && b && L.push({ n, kind, a: [+a[0].toFixed(1), +a[1].toFixed(1)], b: [+b[0].toFixed(1), +b[1].toFixed(1)] });
    if (ctx.ferry && ctx.ferry.ends) at('Phà đèn lồng → Học viện', 'ferry', ctx.ferry.ends.main, ctx.ferry.ends.academy);
    { const i = Math.round(S_A / TSTEP), j = Math.round(S_B / TSTEP); at('Tàu Pha Lê', 'train', [TX[i], TZ[i]], [TX[j], TZ[j]]); }
    for (const bt of (ctx.regions && ctx.regions.boats) || []) at('Thuyền → ' + bt.k.R.name, 'boat', bt.land[0], bt.land[1]);
    for (let k = 1; k < STOPS.length; k++) at('Phà vòng ' + STOPS[0].name + ' → ' + STOPS[k].name, 'ferry', STOPS[0].land, STOPS[k].land);
    const lh = (ctx.mapPlaces || []).find(q => /Bến thuyền ra Hải đăng/.test(q.n)); if (lh) at('Thuyền ra Hải đăng', 'boat', [lh.x, lh.z], LIGHTHOUSE.c);
    return L;
  }
  // ---------- bản đồ M: địa danh ngoài khơi + tuyến tàu / phà / cầu (cùng số liệu với thế giới, không vẽ tay) ----------
  const MP = ctx.mapPlaces = ctx.mapPlaces || [], has = n => MP.some(q => q.n === n);
  const WL = CFG.island.waterLevel;
  const lhR = Math.hypot(LIGHTHOUSE.c[0], LIGHTHOUSE.c[1]) || 1;
  const lhDoor = [LIGHTHOUSE.c[0] + (-LIGHTHOUSE.c[0] / lhR) * 7, LIGHTHOUSE.c[1] + (-LIGHTHOUSE.c[1] / lhR) * 7, 5];
  const REG_LAND = {
    snow: REGIONS[0].toWorld(-21, 120),
    ancient: REGIONS[1].toWorld(34, -10),
    coral: REGIONS[2].toWorld(-4, 4),
    future: REGIONS[3].toWorld(0, 13),
  };
  const trainI = Math.round(S_A / TSTEP), trainJ = Math.round(S_B / TSTEP);
  const LANDING = new Map([
    ['school', [SPAWN[0], SPAWN[1], TOWN_Y]],
    ['Trường Rubik', [SPAWN[0], SPAWN[1], TOWN_Y]],
    ['Cổng trường', [SPAWN[0], SPAWN[1], TOWN_Y]],
    ['E', STOPS[1] ? [STOPS[1].land[0], STOPS[1].land[1], 1.1] : [254.9, 253.9, 1.1]],
    ['Làng nổi trên biển', STOPS[1] ? [STOPS[1].land[0], STOPS[1].land[1], 1.1] : [254.9, 253.9, 1.1]],
    ['I', [TEMPLE_C[0], TEMPLE_C[1] + 13]],
    ['Rừng & Đền Tri Thức', [TEMPLE_C[0], TEMPLE_C[1] + 13]],
    ['Đền Tri Thức', [TEMPLE_C[0], TEMPLE_C[1] + 13]],
    ['academy', [...acadW(PLAT.u, 0), PLAT.y]],
    ['Học viện Pha Lê', [...acadW(PLAT.u, 0), PLAT.y]],
    ['quay', [...acadW(QUAY.u0 + 2.5, 10), QUAY.y]],
    ['Bến thuyền Học viện', [...acadW(QUAY.u0 + 2.5, 10), QUAY.y]],
    ['alley', [...acadW(-14, 127), PLAT.y]],
    ['Phố Phép Thuật', [...acadW(-14, 127), PLAT.y]],
    ['mforest', acadW(FOREST.u, FOREST.v + 55)],
    ['Rừng Phép Thuật', acadW(FOREST.u, FOREST.v + 55)],
    ['avillage', [...acadW(VILLAGE.u0 + 10, VILLAGE.v0 + 10), VILLAGE.y]],
    ['Làng Học viện', [...acadW(VILLAGE.u0 + 10, VILLAGE.v0 + 10), VILLAGE.y]],
    ['bay', [BAY.O[0] - BAY.D[0] * 8, BAY.O[1] - BAY.D[1] * 8]],
    [BAY_NAME, [BAY.O[0] - BAY.D[0] * 8, BAY.O[1] - BAY.D[1] * 8]],
    ['Bến phà Làng chài', STOPS[0] ? [STOPS[0].land[0], STOPS[0].land[1], 1.1] : [BAY.O[0] - BAY.D[0] * 8, BAY.O[1] - BAY.D[1] * 8]],
    ['Bến phà Làng nổi', STOPS[1] ? [STOPS[1].land[0], STOPS[1].land[1], 1.1] : [254.9, 253.9, 1.1]],
    ['Bến phà Tây (cầu Làng Cổ)', STOPS[2] ? [STOPS[2].land[0], STOPS[2].land[1], 1.3] : [-230, 130, 1.3]],
    ['Lồng bè nuôi cá', STOPS[0] ? [STOPS[0].land[0], STOPS[0].land[1], 1.1] : [BAY.O[0] - BAY.D[0] * 8, BAY.O[1] - BAY.D[1] * 8]],
    ['lighthouse', lhDoor],
    [LIGHTHOUSE.name, lhDoor],
    ['destiny', [DESTINY[0], DESTINY[1] + 8]],
    ['Rừng Thiên Định', [DESTINY[0], DESTINY[1] + 8]],
    ['Cây Thiên Định', [DESTINY[0], DESTINY[1] + 8]],
    ['trainA', [TX[trainI] + 6, TZ[trainI] + 4]],
    ['Ga Tàu Pha Lê', [TX[trainI] + 6, TZ[trainI] + 4]],
    ['trainB', [TX[trainJ], TZ[trainJ] + 8]],
    ['Ga Học viện', [TX[trainJ], TZ[trainJ] + 8]],
    ['islet', [ISLET.c[0], ISLET.c[1]]],
    ['Đảo Đồi Thông', [ISLET.c[0], ISLET.c[1]]],
  ]);
  for (const R of REGIONS) { const p = REG_LAND[R.id] || R.c; LANDING.set('reg-' + R.id, p); LANDING.set(R.name, p); LANDING.set(R.name.toUpperCase(), p); }
  for (const id of ['academy', 'alley', 'islet', 'trainA', 'trainB', 'avillage', 'quay']) {
    const P = wm.places.get(id); if (P && !has(P.n)) MP.push({ id, n: P.n, x: P.x, z: P.z, ic: P.ic, land: LANDING.get(id) });
  }
  for (const R of REGIONS) {
    if (!has(R.name)) { const p = REG_LAND[R.id] || R.c; MP.push({ id: 'reg-' + R.id, n: R.name, x: p[0], z: p[1], ic: R.icon, land: p, zone: true }); }
  }

  const groundAt = (x, z, yHint) => Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, yHint ?? 999) : -99);
  function isSpotClear(x, z, g) {
    if (!Number.isFinite(x + z + g) || g <= WL + 0.15) return false;
    const near = ctx.grid ? ctx.grid.near(x, z) : { cols: ctx.colliders || [], boxes: ctx.boxes || [] };
    for (const b of near.boxes) if (x > b.x0 - 0.55 && x < b.x1 + 0.55 && z > b.z0 - 0.55 && z < b.z1 + 0.55 && (b.top == null || b.top > g + 0.45) && (b.y0 == null || b.y0 < g + 1.8)) return false;
    for (const c of near.cols) if (Math.hypot(c.x - x, c.z - z) < c.r + 0.55) return false;
    if (ctx.collide && ctx.collide.blocked && ctx.collide.blocked(x, z, g, g)) return false;
    return true;
  }
  function safeSpot(x0, z0, yHint) {
    const g0 = groundAt(x0, z0, yHint);
    if (isSpotClear(x0, z0, g0)) return [x0, z0, yHint != null ? Math.max(yHint, g0) : g0];
    for (const r of [2.5, 4.5, 7, 10, 14]) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, g = groundAt(x, z, yHint);
      if (isSpotClear(x, z, g) && Math.abs(g - g0) < 6) return [x, z, g];
    }
    return null;
  }
  function resolveLanding(target) {
    if (!target) return null;
    if (Array.isArray(target.land)) return target.land;
    const byId = target.id && LANDING.get(target.id); if (byId) return byId;
    const raw = String(target.n || '').replace(/\s*\([^)]*\)\s*$/g, '').trim();
    const byName = LANDING.get(raw) || LANDING.get(raw.replace(/^[^\p{L}\p{N}]+/u, '').trim());
    if (byName) return byName;
    for (const [k, v] of LANDING) if (k.length > 2 && raw.toUpperCase() === k.toUpperCase()) return v;
    return [target.wx ?? target.x, target.wz ?? target.z, target.y];
  }
  function lockReason() {
    if (ctx.mgActive || (ctx.mg && ctx.mg.active)) return '🎮 Không thể dịch chuyển nhanh khi đang chơi mini game!';
    if (ctx.trials && ctx.trials.running) return '🏆 Không thể dịch chuyển nhanh khi đang làm thử thách!';
    if ((ctx.teacherQuiz && ctx.teacherQuiz.open && ctx.teacherQuiz.open())
      || (typeof document !== 'undefined' && document.querySelector('#rwQ:not([hidden]), #lnCard:not([hidden]), #stSay:not([hidden]), #quiz:not([hidden]), #seaQuiz:not([hidden]), #regCard:not([hidden]), #dstWish:not([hidden]), #dstBreath:not([hidden])'))) {
      return '📝 Không thể dịch chuyển nhanh khi đang làm bài thi / câu hỏi!';
    }
    const busy = ctx.ferry && ctx.ferry.riding ? '⛵ thuyền'
      : ctx.regions && ctx.regions.riding ? '⛵ thuyền'
      : ctx.aircraft && ctx.aircraft.flying ? '✈️ máy bay'
      : ctx.chute && ctx.chute.active ? '🪂 dù'
      : ctx.train && ctx.train.ride && ctx.train.ride.riding ? '🚂 tàu'
      : ctx.sea && ctx.sea.pilot && ctx.sea.pilot.aboard ? '⛴️ phà'
      : ctx.lighthouse && ctx.lighthouse.ride && ctx.lighthouse.ride.active ? '⛵ thuyền'
      : ctx.player.vehicle && (ctx.player.vehicle.ferry || ctx.player.vehicle.boat) ? '⛵ thuyền'
      : ctx.player.vehicle && ctx.player.vehicle.plane && !ctx.player.vehicle.board ? '✈️ máy bay'
      : null;
    if (busy) return `⏳ Em đang đi ${busy} — tới nơi rồi dịch chuyển nhé!`;
    return null;
  }
  function warp(target) {
    const why = lockReason();
    if (why) { ctx.toast && ctx.toast(why, 3200); return false; }
    const pt = resolveLanding(target);
    if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) return false;
    const landing = safeSpot(pt[0], pt[1], pt[2]);
    if (!landing) { ctx.toast && ctx.toast('Không tìm thấy bãi đáp an toàn!', 3200); return false; }
    // Thoát phòng kín / phương tiện / ván bạc / diều lượn an toàn trước khi dịch chuyển
    if (ctx.indoorExit) ctx.indoorExit();
    if (ctx.silverBoard && ctx.silverBoard.riding && ctx.silverBoard.finish) ctx.silverBoard.finish();
    if (ctx.vehicles && ctx.vehicles.riding && ctx.vehicles.forceOff) ctx.vehicles.forceOff();
    if (ctx.player.glide && ctx.player.glide.on) ctx.player.glide.on = false;
    if (ctx.player.vehicle) { ctx.player.vehicle = null; if (ctx.player.root) { ctx.player.root.rotation.x = 0; ctx.player.root.rotation.z = 0; } }
    if (ctx.dive) ctx.dive.swimming = ctx.dive.diving = false;
    const [tx, tz, ty] = landing;
    const p0 = ctx.player.pos, dist = Math.hypot(tx - p0.x, tz - p0.z);
    if (ctx.feel && ctx.feel.transition) ctx.feel.transition();
    ctx.player.teleport(tx, tz, ty);
    ctx.player.snapCamera && ctx.player.snapCamera();
    if (ctx.player.vel) ctx.player.vel.set(0, 0, 0);
    ctx.player.vy = 0;
    ctx.player.frozen = false;
    // Dời thú cưng đi theo ngay dưới màn chuyển
    if (ctx.wear && ctx.wear.update) ctx.wear.update(0.016);
    if (dist <= 21 && ctx.prewarm && ctx.warmed) ctx.prewarm(ctx.scene);
    // Sau khi collide.warm / stream hoàn tất ở chỗ mới, kiểm tra lại để chắc chắn không kẹt vật cản
    const recheckSafe = () => {
      const pp = ctx.player && ctx.player.pos; if (!pp) return;
      if (!isSpotClear(pp.x, pp.z, pp.y)) {
        const safe = safeSpot(pp.x, pp.z, pp.y);
        if (safe) { const [fx, fz, fy] = safe; if (fx !== pp.x || fz !== pp.z) { ctx.player.teleport(fx, fz, fy); ctx.player.snapCamera && ctx.player.snapCamera(); } }
      }
    };
    let tries = 0;
    const waitSafe = () => {
      recheckSafe();
      if (ctx.zoneBusy > 0 && ++tries < 15) setTimeout(waitSafe, 200);
    };
    setTimeout(recheckSafe, 280);
    setTimeout(waitSafe, 850);
    const label = (target && (target.n || target.name)) || 'điểm đến';
    ctx.toast && ctx.toast(`⚡ Đã dịch chuyển tới <b>${label}</b>!`, 3200);
    ctx.sfx && ctx.sfx('magic');
    return true;
  }

  const rail = []; for (let i = 0; i < TX.length; i += 13) rail.push([TX[i], TZ[i]]);
  (ctx.mapLayers = ctx.mapLayers || []).push(({ g, sx, sy, zoom }) => {
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#4a3a3f'; g.lineWidth = Math.max(2, 1.4 * zoom); g.setLineDash([Math.max(4, 3 * zoom), Math.max(3, 2 * zoom)]);   // đường ray
    g.beginPath(); rail.forEach(([x, z], k) => k ? g.lineTo(sx(x), sy(z)) : g.moveTo(sx(x), sy(z))); g.stroke();
    g.setLineDash([]); g.strokeStyle = '#b07f4e'; g.lineWidth = Math.max(2, 3 * zoom);   // cầu bộ hành (links.js)
    for (const d of links.decks) { g.beginPath(); g.moveTo(sx(d.A[0]), sy(d.A[1])); g.lineTo(sx(d.A[0] + d.D[0] * d.L), sy(d.A[1] + d.D[1] * d.L)); g.stroke(); }
    if (ctx.ferry && ctx.ferry.ends) { const [a, b] = [ctx.ferry.ends.main, ctx.ferry.ends.academy]; g.strokeStyle = 'rgba(255,243,214,.85)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(sx(a[0]), sy(a[1])); g.lineTo(sx(b[0]), sy(b[1])); g.stroke(); }
    g.restore();
  });
  ctx.unify = { wm, links: linkList, bridges: links, safeSpot, resolveLanding, lockReason, warp };
  return { update: dt => wm.update(dt), wm };
}
