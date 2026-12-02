// tools/slope-test.mjs — BOT DÒ DỐC: đi theo lưới điểm khắp đảo + 4 vùng, ở mỗi điểm dốc (và mặt cầu/bậc/dốc công trình)
// cho nhân vật ĐI BỘ / CHẠY lên dốc, CHẠY xuống dốc (khung chậm 1/20 s), XE ĐẠP lên + xuống → ghi chỗ:
//   kẹt (đi được < 40 % quãng mong đợi, phía trước không có vật cản, dốc ≤ 45°), trượt (dốc đi được mà bị tụt lùi),
//   giật (độ cao/hướng đi đổi dấu liên tục), lơ lửng (xuống dốc mà rời mặt đất), dốc gắt > 50° mà vẫn leo được / rung khi trượt.
// Chạy: node server/index.js &  rồi  node tools/slope-test.mjs <thư-mục> [--step=10] [--mobile] [--shots=12] [--only=x0,z0,x1,z1]
// In bảng tổng + ghi <thư-mục>/slope.json (từng chỗ lỗi kèm toạ độ, khu, loại).
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const arg = (k, d) => { const a = process.argv.find(s => s.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/shots/slope';
const STEP = +arg('step', 10), SHOTS = +arg('shots', 12), MOBILE = process.argv.includes('--mobile'), ONLY = arg('only', '');
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto('http://localhost:3000/ocean.html');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(6000);
await page.waitForFunction(() => !__island.player.frozen && !(__island.loading && __island.loading.veil), null, { timeout: 120000 }).catch(() => {});

// ---------- trong trang: bộ dò ----------
const RONLY = process.argv.includes('--routes-only');
const pts = await page.evaluate(async ({ STEP, ONLY, RONLY }) => {
  const c = __island, P = c.player, C = c.collide, W = c.CFG ? c.CFG.island.waterLevel : 0;
  const L = await import('/js/island/layout.js'), RG = await import('/js/island/regions/plan.js');
  const hT = (x, z) => c.terrain.heightAt(x, z), ge = (x, z, y) => c.groundExtra ? c.groundExtra(x, z, y) : -99, sup = (x, z, y) => Math.max(hT(x, z), ge(x, z, y));
  const U = P.update; P.update = () => {};   // vòng chính không cập nhật nhân vật nữa: bot tự gọi với dt cố định
  const S = window.__sl = { U, sup, hT, ge, L };
  S.who = (qx, qz) => { const ob = []; c.scene.traverse(m => { if (!m.isMesh || !m.geometry || m.isSkinnedMesh || ob.length > 5) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = m.matrixWorld.elements, rr = g.boundingSphere.radius * Math.hypot(e[0], e[1], e[2]);
    if (m.isInstancedMesh) { const a = m.instanceMatrix.array; for (let k = 0; k < m.count; k++) if (Math.hypot(e[12] + a[k * 16 + 12] - qx, e[14] + a[k * 16 + 14] - qz) < rr + 0.5) { ob.push((m.name || 'inst') + '<' + (m.parent && m.parent.name)); break; } }
    else if (rr < 30) { const v = g.boundingSphere.center, wx = e[0] * v.x + e[8] * v.z + e[12], wz = e[2] * v.x + e[10] * v.z + e[14]; if (Math.hypot(wx - qx, wz - qz) < rr + 0.3) ob.push((m.name || 'mesh') + '<' + (m.parent && m.parent.name)); } }); return ob.join(';'); };
  // vùng quét: đảo chính + 4 vùng mới
  const areas = [[L.WORLD.x0, L.WORLD.z0, L.WORLD.x1, L.WORLD.z1], ...RG.REGIONS.map(R => [R.c[0] - R.span, R.c[1] - R.span, R.c[0] + R.span, R.c[1] + R.span])];
  if (ONLY) areas.splice(0, areas.length, ONLY.split(',').map(Number)); if (RONLY) areas.length = 0;
  const out = [];
  for (const [x0, z0, x1, z1] of areas) for (let x = x0 + STEP / 2; x < x1; x += STEP) for (let z = z0 + STEP / 2; z < z1; z += STEP) {
    const h = hT(x, z), y = sup(x, z, h + 0.5); if (y < W + 0.4) continue;
    const e = 1, gx = (sup(x + e, z, y + 0.6) - sup(x - e, z, y + 0.6)) / 2, gz = (sup(x, z + e, y + 0.6) - sup(x, z - e, y + 0.6)) / 2, gm = Math.hypot(gx, gz);
    const deck = y > h + 0.05;
    if (gm < (deck ? 0.1 : 0.14)) continue;   // đất/sàn bằng: không phải chỗ dốc (sàn công trình: chỉ dốc, bậc thang, cầu vồng lên)
    const road = L.roadDist(x, z) < L.ROAD_W / 2 + 1.5 || L.pathDist(x, z) < L.PATH_W / 2 + 1.5;
    out.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +y.toFixed(2), deg: +(Math.atan(gm) * 180 / Math.PI).toFixed(1), ux: gm ? gx / gm : 1, uz: gm ? gz / gm : 0, deck, road, zone: (c.zoneAt && c.zoneAt(x, z)) || '' });
  }
  return out;
}, { STEP, ONLY, RONLY });
console.log(`điểm dốc/mặt công trình: ${pts.length}`);

// gom theo ô 48 m (nạp vùng/va chạm 1 lần cho cả ô)
const TILE = 48, tiles = new Map();
for (const p of pts) { const k = Math.floor(p.x / TILE) + ':' + Math.floor(p.z / TILE); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(p); }
const res = [];
let ti = 0;
for (const [k, list] of tiles) {
  ti++; const cx = list.reduce((s, p) => s + p.x, 0) / list.length, cz = list.reduce((s, p) => s + p.z, 0) / list.length;
  await page.evaluate(([x, z]) => { const S = __sl; __island.player.teleport(x, z, S.sup(x, z, S.hT(x, z) + 0.5)); }, [cx, cz]);
  await page.waitForTimeout(1800);   // vùng/khu gần đó tự nạp theo vị trí người chơi; collide.js tự quét ≥ 2 lần
  const r = await page.evaluate(list => {
    const c = __island, P = c.player, C = c.collide, S = __sl, sup = S.sup, W = c.CFG ? c.CFG.island.waterLevel : 0;
    for (let i = 0; i < 3; i++) { C.plan(); C.work(400); }   // lưới va chạm quanh ô dựng xong (KHÔNG gọi scan() liền nhau: thú/NPC đứng yên giữa 2 lần quét đồng bộ sẽ bị tính là vật tĩnh)
    const near = (x, z) => c.grid ? c.grid.near(x, z) : { cols: c.colliders, boxes: c.boxes || [] };
    // vật cản trên đường thẳng (x,z)→ +L theo (ux,uz): trả quãng tới vật cản đầu tiên (hoặc L)
    const clearTo = (x, z, y, ux, uz, Lm) => { let yy = y; for (let s = 0.2; s <= Lm; s += 0.2) { const px = x + ux * s, pz = z + uz * s, g = sup(px, pz, yy + 0.6);
      if (g < W - 0.3) return s; if (C.blocked(px, pz, Math.max(yy, g), g)) return s; const N = near(px, pz);
      if (N.cols.some(q => Math.hypot(q.x - px, q.z - pz) < q.r + 0.3)) return s; if (N.boxes.some(b => px > b.x0 - 0.3 && px < b.x1 + 0.3 && pz > b.z0 - 0.3 && pz < b.z1 + 0.3 && b.top > g + 0.6)) return s;
      if (g - yy > 1.0) return s; yy = g; } return Lm; };
    // dốc lớn nhất (độ) trên đoạn [a, b] dọc hướng (ux,uz), cửa sổ 0,6 m
    const maxDeg = (x, z, y, ux, uz, a, b, w = 0.3) => { let m = 0, yy = sup(x + ux * a, z + uz * a, y + 0.6); for (let s = a + w; s <= b + 1e-6; s += w) { const g = sup(x + ux * s, z + uz * s, yy + 0.6); m = Math.max(m, Math.atan(Math.abs(g - yy) / w) * 180 / Math.PI); yy = g; } return m; };
    const BIKE = { speed: 9.5 * 1.35 * 1.35, accel: 2.6, turn: 5, anim: 'drive', seat: 0, seatZ: 0, camAdd: 1.5 };
    const R0 = {};
    function probe(p, dir, mode, secs, dt) {
      const ux = p.ux * dir, uz = p.uz * dir, y0 = sup(p.x, p.z, S.hT(p.x, p.z) + 0.5);
      P.vehicle = null; P.teleport(p.x, p.z, y0); P.vy = 0;
      for (let i = 0; i < 4; i++) { P.input.x = P.input.z = 0; S.U(1 / 60); }   // đứng yên 1 chút (đặt lại trạng thái)
      P.teleport(p.x, p.z, y0); if (mode === 'bike') P.vehicle = Object.assign({}, BIKE);
      const yaw = Math.atan2(-ux, -uz), sp = mode === 'walk' ? 5.5 * 0.9 : mode === 'run' ? 9.5 : BIKE.speed;
      let air = 0, lastDd = 0, back = 0, lastD = 0, lastDy = 0, yflip = 0, maxAir = 0, n = Math.round(secs / dt), prevY = P.pos.y, ylo = P.pos.y;
      const sx = P.pos.x, sz = P.pos.z;
      for (let i = 0; i < n; i++) {
        if (P.frozen) { P.frozen = false; R0.froze = 1; } P.cam.yaw = yaw; P.input.x = 0; P.input.z = mode === 'walk' ? -0.9 : -1; P.input.run = mode === 'run';
        S.U(dt);
        const q = P.pos, d = (q.x - sx) * ux + (q.z - sz) * uz, dd = d - lastD, dy = q.y - prevY;
        if (i > 3 && Math.abs(dd) > 0.01 && Math.abs(lastDd) > 0.01 && Math.sign(dd) !== Math.sign(lastDd)) back++; if (Math.abs(dd) > 0.01) lastDd = dd;
        if (i > 3 && Math.abs(dy) > 0.03 && Math.abs(lastDy) > 0.03 && Math.sign(dy) !== Math.sign(lastDy)) yflip++;
        if (!P.grounded) { air++; maxAir = Math.max(maxAir, q.y - sup(q.x, q.z, q.y)); }
        lastD = d; lastDy = dy; prevY = q.y;
      }
      const st = [P.frozen ? 'F' : '', P.hover != null ? 'H' : '', P.glide && P.glide.on ? 'G' : '', c.dive && c.dive.swimming ? 'S' : '', c.freeCam ? 'C' : '', c.photoMode ? 'P' : ''].join('');
      P.input.z = 0; P.input.run = false; P.vehicle = null;
      const q = P.pos, reach = (q.x - sx) * ux + (q.z - sz) * uz, expect = sp * secs * 0.8;
      return { reach: +reach.toFixed(2), expect: +expect.toFixed(1), dy: +(q.y - y0).toFixed(2), air, maxAir: +maxAir.toFixed(2), back, yflip, end: [+q.x.toFixed(1), +q.z.toFixed(1)], ux, uz, y0, st };
    }
    const out = [];
    for (const p of list) {
      const R = { p, issues: [] }, y0 = sup(p.x, p.z, S.hT(p.x, p.z) + 0.5), N0 = near(p.x, p.z);
      if ([0, 1, 2, 3, 4, 5, 6, 7, 8].some(k => { const x = p.x + (k ? Math.cos(k * 0.785) * 0.4 : 0), z = p.z + (k ? Math.sin(k * 0.785) * 0.4 : 0); return C.blocked(x, z, y0, sup(x, z, y0 + 0.5)); }) || N0.cols.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 0.4) || N0.boxes.some(b => p.x > b.x0 - 0.4 && p.x < b.x1 + 0.4 && p.z > b.z0 - 0.4 && p.z < b.z1 + 0.4 && b.top > y0 + 0.6)) { R.skip = 1; out.push(R); continue; }   // điểm đặt nằm trong vật (thân cây, tường): bỏ
      for (const [dir, mode, secs, dt] of [[1, 'walk', 1.2, 1 / 30], [1, 'run', 1.2, 1 / 30], [-1, 'run', 1.0, 1 / 20], [1, 'bike', 1.0, 1 / 30], [-1, 'bike', 1.0, 1 / 20]]) {
        const r = probe(p, dir, mode, secs, dt), tag = (dir > 0 ? '↑' : '↓') + mode;
        const free = clearTo(p.x, p.z, r.y0, r.ux, r.uz, Math.min(r.expect, Math.max(0, r.reach) + 1.5));
        const ahead = maxDeg(p.x, p.z, r.y0, r.ux, r.uz, Math.max(0, r.reach - 0.3), Math.max(0, r.reach) + 1.2);   // độ dốc ngay trước chỗ dừng
        const blockedAhead = free < Math.max(0, r.reach) + 1.4;
        if (dir > 0 && r.reach < 0.4 * r.expect && !blockedAhead && ahead <= 45) { const e = r.end, cr = c.physics ? c.physics.bodies.filter(b => !b.dead && Math.hypot(b.pos.x - e[0], b.pos.z - e[1]) < 1.5).map(b => b.kind) : []; const ex = P.pos.x, ez = P.pos.z, ey = P.pos.y, rs = C.resolve(ex, ez, ex + r.ux * 0.3, ez + r.uz * 0.3, ey, 0.35, sup), N2 = near(ex, ez); let why = [rs.hit ? 'lưới' : '', N2.cols.some(q => Math.hypot(q.x - ex, q.z - ez) < q.r + 0.7) ? 'cây' : '', N2.boxes.some(b => ex > b.x0 - 0.7 && ex < b.x1 + 0.7 && ez > b.z0 - 0.7 && ez < b.z1 + 0.7 && b.top > ey + 0.6) ? 'hộp' : '', (c.physics && c.physics.solid.some(b => Math.hypot(b.pos.x - ex, b.pos.z - ez) < 1.2)) ? 'thùng' : ''].join(' ');
          if (rs.hit) { const qx = ex + r.ux * 0.6, qz = ez + r.uz * 0.6, ob = []; c.scene.traverse(m => { if (!m.isMesh || !m.geometry || m.isSkinnedMesh || ob.length > 4) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = m.matrixWorld.elements, rr = g.boundingSphere.radius * Math.hypot(e[0], e[1], e[2]);
            if (m.isInstancedMesh) { const a = m.instanceMatrix.array; for (let k = 0; k < m.count; k++) if (Math.hypot(e[12] + a[k * 16 + 12] - qx, e[14] + a[k * 16 + 14] - qz) < rr + 0.5) { ob.push((m.name || 'inst') + '<' + (m.parent && m.parent.name)); break; } }
            else if (rr < 30) { const v = g.boundingSphere.center, wx = e[0] * v.x + e[8] * v.z + e[12], wz = e[2] * v.x + e[10] * v.z + e[14]; if (Math.hypot(wx - qx, wz - qz) < rr + 0.3) ob.push((m.name || 'mesh') + '<' + (m.parent && m.parent.name)); } }); why += ' [' + ob.join(';') + ']'; }
          R.issues.push({ k: 'kẹt', tag, why, ahead: +ahead.toFixed(0), near: cr.join(',') + '|' + (C.srcAt(e[0] + r.ux * 0.5, e[1] + r.uz * 0.5) || []).slice(0, 4).map(s => s[0] + '<' + s[1]).join(';'), ...r }); }
        if (dir > 0 && r.reach < -0.3 && p.deg <= 45) R.issues.push({ k: 'trượt', tag, ...r });
        if (r.yflip >= 3 || r.back >= 3) R.issues.push({ k: 'giật', tag, ...r });
        const path = maxDeg(p.x, p.z, r.y0, r.ux, r.uz, 0, Math.max(1, r.reach), 1);   // xuống dốc ≤ 50° (không phải mép vực/bậc cao) mà rời đất
        if (dir < 0 && r.air >= 3 && r.maxAir > 0.25 && !blockedAhead && path <= 50) R.issues.push({ k: 'lơ lửng', tag, ...r });
        if (dir > 0 && p.deg > 52 && !p.deck && r.dy > 0.8 && mode !== 'bike') R.issues.push({ k: 'leo dốc gắt', tag, ...r });
      }
      out.push(R);
    }
    return out;
  }, list);
  res.push(...r);
  if (ti % 20 === 0) console.log(`ô ${ti}/${tiles.size} · lỗi tới giờ: ${res.filter(r => r.issues.length).length}`);
}
const bad = res.filter(r => r.issues.length); console.log('bỏ qua (điểm trong vật):', res.filter(r => r.skip).length);
const cnt = {}; for (const r of bad) for (const i of r.issues) cnt[i.k] = (cnt[i.k] || 0) + 1;
const byZone = {}; for (const r of bad) { const z = r.p.zone || (r.p.deck ? 'công trình' : 'đảo chính'); byZone[z] = (byZone[z] || 0) + 1; }
const main = bad.filter(r => r.p.road || r.p.deck);
console.log('Tổng điểm:', res.filter(r => !r.skip).length, '· điểm có lỗi:', bad.length, '· trên đường/công trình:', main.length);
console.log('Theo loại:', JSON.stringify(cnt)); console.log('Theo khu:', JSON.stringify(byZone));
fs.writeFileSync(`${OUT}/slope.json`, JSON.stringify({ total: res.filter(r => !r.skip).length, bad: bad.length, main: main.length, cnt, byZone, list: bad }, null, 1));

// ---------- TUYẾN CHÍNH: đi theo điểm mốc thật (đi bộ + xe đạp), ghi chỗ kẹt (≥ 1,5 s không tiến) ----------
const ROUTES = await page.evaluate(async () => {
  const g = await import('/js/island/academy/plan.js'), d = await import('/js/island/destiny-plan.js'), L = await import('/js/island/layout.js'), RG = await import('/js/island/regions/plan.js'), lp = await import('/js/island/lighthouse/plan.js'), st = await import('/js/island/sea/site.js');
  const W = g.toWorld, F = g.FOREST, LH = __island.lighthouse, R = id => RG.REGIONS.find(r => r.id === id);
  const out = [
    ['Học viện: bến → đường mòn gấp khúc khắc vách (2 nhánh) → cổng → sân → đại sảnh', [W(g.QUAY.u0 + 4, 15), W(g.QUAY.u0 + 4, 0), W(g.QUAY.u0 + 4, g.QUAY.v0 + 4), W(g.QUAY.u0, g.QUAY.v0 - 4), W(g.QUAY.u0 - 4, g.QUAY.v0 + 4), W(g.QUAY.u0 - 4, g.QUAY.v2 - 3), W(g.CASTLE.u1 + 10, -6), W(g.CASTLE.u1 + 10, 0), W(g.CASTLE.u1 - 12, 0), W(-20, 0), W(g.CASTLE_L.hall.u1 + 4, 0)]],
    ['Rừng Học viện: cổng rừng → hồ', [W(F.gate[0], F.gate[1] + 8), W(F.u + 40, F.v), W(F.lake.u + F.lake.ring + 4, F.lake.v)]],
    ['Rừng Thiên Định: bia đá → khe dốc → cầu khỉ → hồ gương', [[d.GUIDE[0][0] + 3, d.GUIDE[0][1] + 3], ...d.GUIDE.slice(1), ...d.TRAIL.slice(2), [d.LAKE.x, d.LAKE.z + d.LAKE.r + 3]]],
    ['Hải đăng: bến → bậc đá → cửa tháp', LH ? [[55, 50, 46, 44, 42, 40].map(e => lp.toWorld(e, 0)).find(p => __sl.sup(p[0], p[1], 99) > 0.4) || lp.toWorld(40, 0), ...[30, 24, 16].map(e => lp.toWorld(e, 0)), LH.door] : []],
    ['Đền Tri Thức: đường → đồi rừng → sân đền', [[L.TEMPLE_C[0] * 0.55, L.TEMPLE_C[1] * 0.55], [L.TEMPLE_C[0] * 0.8, L.TEMPLE_C[1] * 0.8], [L.TEMPLE_C[0] * (1 - 13 / Math.hypot(...L.TEMPLE_C)), L.TEMPLE_C[1] * (1 - 13 / Math.hypot(...L.TEMPLE_C))]]],
    ['Núi Tuyết: chân núi → Đài khí tượng', [R('snow').toWorld(0, 128), R('snow').toWorld(0, 70), R('snow').toWorld(0, 30), R('snow').toWorld(0, 6)]],
    ['Làng Cổ: đình → ruộng bậc thang → đỉnh đồi', [R('village').toWorld(30, 0), R('village').toWorld(-20, 0), R('village').toWorld(-60, 10), R('village').toWorld(-100, 20), R('village').toWorld(-118, 0)]],
    ['Làng chài Vịnh Én: cầu tàu', [st.toW(-12, st.PIER_V), st.toW(30, st.PIER_V)]],
    ...L.MEADOWS.slice(0, 5).map((M, i) => [`Lối vườn tròn ${i + 1}: đường → vườn`, [[M.path.bx, M.path.bz], [M.path.ax, M.path.az]]]),   // (tâm vườn có cây: không đi tới)
  ];
  return out.filter(r => r[1].length > 1).map(([n, w]) => [n, w.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)])]);
});
const routeRes = [];
const RF = arg('route', '');
for (const [name, wps] of ROUTES.filter(r => !RF || r[0].includes(RF))) for (const mode of ['walk', 'bike']) {
  const r = await page.evaluate(async ({ wps, mode }) => {
    const c = __island, P = c.player, C = c.collide, S = __sl, sup = S.sup, sleep = ms => new Promise(r => setTimeout(r, ms));
    const BIKE = { speed: 9.5 * 1.35 * 1.35, accel: 2.6, turn: 5, anim: 'drive', seat: 0, seatZ: 0, camAdd: 1.5 };
    P.vehicle = null; P.teleport(wps[0][0], wps[0][1], sup(wps[0][0], wps[0][1], 99)); await sleep(1800); for (let i = 0; i < 3; i++) { C.plan(); C.work(400); }
    const stuck = [], dt = 1 / 30; let frames = 0, air = 0, dodge = 0;
    for (let k = 1; k < wps.length; k++) {
      const [tx, tz] = wps[k]; let best = 1e9, bestT = 0, t = 0, done = false, side = 0, sgn = 1;
      while (t < 60) {
        if (P.frozen) P.frozen = false; if (mode === 'bike' && !P.vehicle) P.vehicle = Object.assign({}, BIKE);
        const q = P.pos, L = Math.hypot(tx - q.x, tz - q.z); if (L < (mode === 'bike' ? 2.5 : 1.2)) { done = true; break; }
        if (L < best - 0.3) { best = L; bestT = t; } if (t - bestT > 3) break;   // 3 s không tiến (đã thử né) = kẹt
        let ux = (tx - q.x) / L, uz = (tz - q.z) / L;
        if (mode === 'walk' && t - bestT > 0.5 && side <= 0 && !(S.ge(q.x, q.z, q.y + 0.6) > S.hT(q.x, q.z) + 0.5)) {   // trên cầu/sàn cao: không né ngang (rơi khỏi cầu)
          side = 0.7; sgn = -sgn; dodge++; }   // vướng vật nhỏ: né sang bên 0,7 s như người chơi thật
        if (side > 0) { side -= dt; const c1 = Math.cos(1.1 * sgn), s1 = Math.sin(1.1 * sgn); [ux, uz] = [ux * c1 - uz * s1, ux * s1 + uz * c1]; }
        P.cam.yaw = 0; const s = mode === 'walk' ? 0.9 : 1; P.input.x = ux * s; P.input.z = uz * s; P.input.run = false;
        S.U(dt); t += dt; frames++; if (!P.grounded) air++;
        if ((frames & 15) === 0) { C.plan(); C.work(30); }   // lưới va chạm theo kịp khi đi xa
      }
      if (!done) { const q = P.pos, ux = (tx - q.x), uz = (tz - q.z), l = Math.hypot(ux, uz) || 1;
        const deg = Math.atan(Math.abs(sup(q.x + ux / l * 0.8, q.z + uz / l * 0.8, q.y + 0.6) - q.y) / 0.8) * 180 / Math.PI;
        P.input.x = P.input.z = 0; stuck.push({ leg: k, at: [+q.x.toFixed(1), +q.z.toFixed(1), +q.y.toFixed(1)], to: [tx, tz], left: +Math.hypot(ux, uz).toFixed(1), deg: +deg.toFixed(0), wall: C.blocked(q.x + ux / l * 0.5, q.z + uz / l * 0.5, q.y, sup(q.x + ux / l * 0.5, q.z + uz / l * 0.5, q.y + 0.6)), who: S.who(q.x + ux / l * 0.6, q.z + uz / l * 0.6) + " | src:" + JSON.stringify(C.srcAt(q.x + ux / l * 0.6, q.z + uz / l * 0.6)), st: [P.vehicle ? 'V:' + Object.keys(P.vehicle).slice(0, 4).join(',') : '', P.hover != null ? 'H' : '', P.glide && P.glide.on ? 'G' : '', c.dive && c.dive.swimming ? 'S' : '', 'sp' + P.speed.toFixed(2), 'in' + P.input.x.toFixed(2) + ',' + P.input.z.toFixed(2)].join(' ') });
        const yy = P.pos.y; P.vehicle = null; P.teleport(tx, tz, sup(tx, tz, yy + 1.2)); await sleep(600); for (let i = 0; i < 2; i++) { C.plan(); C.work(300); } }
    }
    P.vehicle = null; return { stuck, frames, air, dodge };
  }, { wps, mode });
  routeRes.push({ name, mode, legs: wps.length - 1, ...r });
  console.log(`${r.stuck.length ? '✗' : '✓'} ${name} [${mode}] né ${r.dodge} ${r.stuck.length ? JSON.stringify(r.stuck) : ''}`);
}
fs.writeFileSync(`${OUT}/routes.json`, JSON.stringify(routeRes, null, 1));
console.log(`Tuyến chính: ${routeRes.filter(r => !r.stuck.length).length}/${routeRes.length} thông · chỗ kẹt: ${routeRes.reduce((s, r) => s + r.stuck.length, 0)}`);

// ---------- ảnh chụp các chỗ lỗi nặng nhất (đường chính trước) ----------
const SAME = arg('same', '');   // --same=<slope.json cũ>: chụp lại đúng các chỗ đó (so trước/sau)
const worst = SAME ? JSON.parse(fs.readFileSync(SAME, 'utf8')).list.slice(0, SHOTS) : [...main, ...bad.filter(r => !main.includes(r))].slice(0, SHOTS);
await page.evaluate(() => { __island.player.update = __sl.U; });
for (let i = 0; i < worst.length; i++) {
  const r = worst[i], iss = r.issues[0];
  await page.evaluate(({ p, iss }) => { const P = __island.player; P.teleport(p.x - iss.ux * 2, p.z - iss.uz * 2); P.cam.yaw = Math.atan2(-iss.ux, -iss.uz); P.snapCamera(); }, { p: r.p, iss });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/${String(i + 1).padStart(2, '0')}-${iss.k.replace(/\s/g, '-')}-${Math.round(r.p.x)}_${Math.round(r.p.z)}.png` });
}
console.log(errors.length ? 'LỖI TRANG:\n' + errors.slice(0, 8).join('\n') : 'Không lỗi trang');
await browser.close();
