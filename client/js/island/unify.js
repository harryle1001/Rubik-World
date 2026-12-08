// unify.js — ĐỒNG BỘ TOÀN THẾ GIỚI (docs/world-unify.md): 1 danh sách điểm đến cho cả đảo → biển chỉ đường (waymarks.js),
// bản đồ M (ctx.mapPlaces + lớp tuyến tàu/phà), bot kiểm tra đi bộ (tools/walk-bot.mjs) dùng CHUNG số liệu, không vẽ tay.
import { BLOCKS, EXTRA, RADIALS, RING_ROAD_R, ROAD_W, SPAWN, GATE3, TEMPLE_C, LIGHTHOUSE, zoneAngle } from './layout.js';
import { toWorld as acadW, DOCK, PLAT, FOREST, VILLAGE } from './academy/plan.js';
import { REGIONS } from './regions/plan.js';
import { X as TX, Z as TZ, S_A, S_B, STEP as TSTEP, ISLET } from './train/route.js';
import { O as DESTINY } from './destiny-plan.js';
import { NAME as BAY_NAME, toW as bayW, PIER_V, STOPS } from './sea/site.js';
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
  for (const id of ['academy', 'alley', 'islet', 'trainA', 'trainB', 'avillage']) { const P = wm.places.get(id); if (P && !has(P.n)) MP.push({ n: P.n, x: P.x, z: P.z, ic: P.ic }); }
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
  // ---------- đồ thị đi bộ (navmesh): cầu bộ hành + bậc đá + đường chính + bến phà/thuyền/tàu ----------
  function navWaypoints() {
    const bridges = links.decks.map(d => {
      const pts = [], n = Math.max(2, Math.ceil(d.L / 13));
      for (let i = 0; i <= n; i++) { const t = (i / n) * d.L; pts.push([+(d.A[0] + d.D[0] * t).toFixed(1), +(d.A[1] + d.D[1] * t).toFixed(1)]); }
      return { a: pts[0], b: pts[pts.length - 1], w: d.w, pts };
    });
    const pads = links.pads.map(p => ({ x: +((p.x0 + p.x1) / 2).toFixed(1), z: +((p.z0 + p.z1) / 2).toFixed(1), y: p.y }));
    const roads = RADIALS.map(R => ({ k: R.k, a: [+(R.c * R.r0).toFixed(1), +(R.s * R.r0).toFixed(1)], b: [+(R.c * R.r1).toFixed(1), +(R.s * R.r1).toFixed(1)] }));
    return { bridges, pads, links: linkList(), roads };
  }
  const syncNav = () => ctx.collide && ctx.collide.setNavLinks && ctx.collide.setNavLinks(navWaypoints());
  syncNav();
  ctx.unify = { wm, links: linkList, bridges: links, navWaypoints, syncNav };
  return { update: dt => wm.update(dt), wm };
}
