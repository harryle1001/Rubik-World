// tools/npc-qa.mjs — KIỂM TRA NPC SỐNG ĐỘNG (cử chỉ) trong game thật: nhóm bạn nói chuyện, đuổi bắt, ăn trưa ở ghế đá,
// NPC thị trấn vẫy lại khi người chơi vẫy, bạn đứng nói chuyện có cử chỉ, giáo viên giảng bài có cử chỉ.
// Chạy: PORT=3400 node server/index.js &  rồi  node tools/npc-qa.mjs [--size=desk|port|land] [--out=docs/shots/npc-qa]
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const SIZE = arg('size') || 'desk', VIEW = { desk: [1280, 720], port: [390, 844], land: [844, 390] }[SIZE], TOUCH = SIZE !== 'desk';
const OUT = arg('out') || 'docs/shots/npc-qa', BASE = arg('url') || 'http://localhost:3400';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext(TOUCH ? { viewport: { width: VIEW[0], height: VIEW[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: VIEW[0], height: VIEW[1] } })).newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_/.test(m.text())) errs.push(m.text().slice(0, 200)); });
const T = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a), res = [];
const check = (id, ok, note) => { res.push({ id, ok, note }); console.log(`${ok ? '✅' : '❌'} [${SIZE}] ${id} — ${note}`); };
const shot = n => page.screenshot({ path: `${OUT}/${SIZE}-${n}.jpg` });
// camera nhìn vào điểm (x,z) từ phía người chơi
const look = (x, z, dist = 6.5, pitch = 0.32) => ev(([x, z, d, pi]) => { const p = __island.player, dx = x - p.pos.x, dz = z - p.pos.z; p.cam.yaw = Math.atan2(-dx, -dz); p.cam.pitch = pi; if (p.cam.dist != null) p.cam.dist = d; }, [x, z, dist, pitch]);
const tp = (x, z) => ev(([x, z]) => { const p = __island.player; __island.sky.state.lock = 12; p.teleport(x, z); p.snapCamera && p.snapCamera(); }, [x, z]);
const clip = h => h && h.anim && h.anim.current ? h.anim.current.getClip().name : null;

await page.addInitScript(() => { try { localStorage.setItem('island.intro', '1'); } catch (e) {} });   // bỏ clip mở đầu (cuối clip trả giờ về cũ)
await page.goto(BASE + '/');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 600000 });
await page.click('#accBox [data-a="guest"]', { timeout: 30000 }).catch(() => {});
await T(1500); await page.click('#intro .sk', { timeout: 8000 }).catch(() => {});
for (let i = 0; i < 30; i++) { const b = await ev(() => { const v = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? s : null; }; return v('#stSay button.nx') || v('[data-s]'); }); if (!b) break; await page.click(b).catch(() => {}); await T(600); }
await ev(() => { const s = __island.sky.state; __island.setQuality && __island.setQuality(1, true); s.lock = 12; s.hour = 12; if (__island.weather && __island.weather.set) try { __island.weather.set('clear'); } catch (e) {} });

// 1) sân trường: nhóm nói chuyện · đuổi bắt · ăn trưa
const Y = await ev(() => { const y = __island.ambience.yard; return y && y.spots; });
if (!Y || !Y.group) check('yard', false, 'yard-life không có điểm nhóm/đuổi bắt/ghế: ' + JSON.stringify(Y));
else {
  await tp(Y.group[0] + 4.2, Y.group[1] + 2.6); await T(3000); await look(Y.group[0], Y.group[1], 5.5);
  const seen = new Set(); for (let i = 0; i < 30; i++) { (await ev(() => __island.ambience.yard.group.kids.map(k => k.anim.current && k.anim.current.getClip().name))).forEach(n => seen.add(n)); await T(500); }
  await shot('nhom-noi-chuyen');
  const g = [...seen].filter(n => /Talk|Head_Yes|Laugh|Wave/.test(n));
  check('group-talk', g.length >= 1, `3 bạn nói chuyện, cử chỉ thấy trong 8 s: ${[...seen].join(',')}`);
  if (Y.chase) {
    await tp(Y.chase[0] + 7, Y.chase[1] + 2); await T(2000); await look(Y.chase[0], Y.chase[1], 8, 0.4);
    const a = await ev(() => __island.ambience.yard.chase.kids.map(k => [k.model.position.x, k.model.position.z, k.anim.current && k.anim.current.getClip().name]));
    await T(4000); await shot('duoi-bat');
    const b = await ev(() => __island.ambience.yard.chase.kids.map(k => [k.model.position.x, k.model.position.z]));
    const pp = await ev(() => { const p = __island.player.pos, c = __island.ambience.yard.spots.chase; return { d: +Math.hypot(p.x - c[0], p.z - c[1]).toFixed(1), h: +__island.sky.state.hour.toFixed(2), vis: __island.ambience.yard.root.visible }; });
    const mv = a.map((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1]));
    check('chase', a.length === 3 && mv.every(m => m > 0.2), `3 bạn chạy (${a.map(q => q[2]).join(',')}), quãng 4 s (máy ảo ~1–5 FPS): ${mv.map(m => m.toFixed(1)).join(', ')} m ${JSON.stringify(pp)}`);
  } else check('chase', false, 'không tìm được chỗ trống cho đuổi bắt');
  if (Y.lunch) {
    await tp(Y.lunch[0] + 2.4, Y.lunch[1] + 2.6); await T(2000); await look(Y.lunch[0], Y.lunch[1], 4, 0.3); await T(800); await shot('an-trua');
    const l = await ev(() => { const y = __island.ambience.yard; return { kids: y.lunch.kids.map(k => k.anim.current && k.anim.current.getClip().name), box: y.lunch.boxes.map(b => b.visible) }; });
    check('lunch', l.kids.length === 2 && l.kids.every(n => /Sit/.test(n)) && l.box.every(Boolean), `ghế đá: ${JSON.stringify(l)}`);
  } else check('lunch', false, 'không tìm được chỗ đặt ghế');
}
// 2) NPC thị trấn đáp lại cử chỉ người chơi (ra quảng trường đông người)
await ev(async () => { const c = __island, q = await import('/js/island/sample/plaza.js').then(m => [m.PLAZA.x, m.PLAZA.z]); if (q) { c.player.teleport(q[0] + 5, q[1] + 3); c.player.snapCamera && c.player.snapCamera(); } }); await T(5000);
const npc = await ev(async () => {
  const c = __island, pool = c.townPeople || [];
  for (let k = 0; k < 240; k++) { const e = pool.filter(e => e.a && !e.seat && !e.a.cycling && !e.a.boat && !e.a._floor && e.d < 55).sort((a, b) => (a.a.moving - b.a.moving) || a.d - b.d)[0]; if (e) return [e.px, e.pz]; await new Promise(r => setTimeout(r, 250)); }
  return null;
});
if (!npc) check('wave-back', false, 'không thấy NPC thị trấn đứng yên gần');
else {
  await tp(npc[0] + 3.4, npc[1] + 1.6); await T(2500);
  const r = await ev(async () => { const c = __island, P = c.player.pos, near = c.townPeople.filter(e => e.a && Math.hypot(e.px - P.x, e.pz - P.z) < 8 && !e.seat);
    if (c.emotes && c.emotes.play) c.emotes.play('wave'); else c.player.emote('wave');   // vòng cử chỉ 😊 (emotes.js) nếu có
    const seen = new Set(); for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 200)); for (const e of near) { const n = e.hero.anim.current && e.hero.anim.current.getClip().name; if (n) seen.add(n); } }
    return { n: near.length, seen: [...seen] }; });
  await look(npc[0], npc[1], 5); await T(300); await shot('vay-lai');
  check('wave-back', r.n > 0 && r.seen.includes('Wave'), `người chơi vẫy → ${r.n} NPC trong 8 m, clip: ${r.seen.join(',')}`);
}
// 3) bạn đứng nói chuyện trong sân trường giờ ra chơi (đồng hồ trường 9:05): cử chỉ (đo 20 s)
{
  await ev(async () => { const c = __island, l = await import('/js/island/layout.js'), [x, z] = l.to3(1000, 380); c.sky.state.lock = 9.1; c.player.teleport(x, z); c.player.snapCamera && c.player.snapCamera(); }); await T(15000);
  await page.waitForFunction(() => __island.townPeople.some(e => e.a && e.partner), null, { timeout: 90000, polling: 500 }).catch(() => {});
  const r = await ev(async () => { const seen = {}, diag = { pairs: 0, still: 0, n: 0 }; for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 500)); const P = __island.townPeople.filter(e => e.a); diag.n = Math.max(diag.n, P.length); const S = P.filter(e => !e.a.moving && !e.seat); diag.still = Math.max(diag.still, S.length); for (const a of S) for (const b of S) if (a !== b) diag.min = Math.min(diag.min ?? 99, +Math.hypot(a.px - b.px, a.pz - b.pz).toFixed(2)); diag.h = __island.sky.state.hour;
    for (const e of P) if (e.partner) { diag.pairs++; const n = e.hero.anim.current && e.hero.anim.current.getClip().name; if (n) seen[n] = (seen[n] || 0) + 1; } } return { seen, diag }; });
  const g = Object.keys(r.seen).filter(n => /Talk|Head_Yes|Laugh|Head_No/.test(n));
  const pr = await ev(() => { const e = __island.townPeople.find(e => e.a && e.partner && e.partner.a); return e && [e.px, e.pz, e.partner.px, e.partner.pz]; });
  if (pr) { await tp(pr[0] + (pr[1] - pr[3]) * 2.2 + 1, pr[1] + (pr[2] - pr[0]) * 2.2 + 1); await ev(() => { __island.sky.state.lock = 9.1; }); await T(2500); await look((pr[0] + pr[2]) / 2, (pr[1] + pr[3]) / 2, 4.5, 0.25); await T(1500); }
  await shot('cap-noi-chuyen');
  check('pair-talk', g.length >= 1, `cặp đứng nói chuyện: ${JSON.stringify(r)}`);
}
// 4) giáo viên giảng bài (Học viện: hàm teacher() trong lớp; Trường: crew trong lớp học) — kiểm tra clip có trên VRM + chibi
{
  const r = await ev(async () => { const { loadHero, emote } = await import('/js/island/characters.js'); const h = await loadHero('student-female-c', 1.62, { role: 'teacher' }); const st = {}; emote(h, st, 'lecture'); h.anim.update(0.5); return [h.anim.current.getClip().name, Object.keys(h.anim.actions).filter(n => /Lecture|Talk|Wave|Laugh|Head_Yes/.test(n))]; });
  check('teacher-clip', r[0] === 'Lecture' && r[1].length === 5, `thầy cô: ${JSON.stringify(r)}`);
}
check('console', !errs.length, errs.length ? errs.slice(0, 5).join(' | ') : 'không lỗi console');
fs.writeFileSync(`${OUT}/${SIZE}-npc-qa.json`, JSON.stringify(res, null, 1));
await browser.close(); process.exit(res.every(r => r.ok) ? 0 : 1);
