// tools/grand-hall-test.mjs — thử Hội Trường Vạn Đăng (academy/grand-hall.js): vào qua Cổng Gương, chụp ảnh các góc, đo draw call / tam giác,
// thử cầu thang Trượt (đứng chân thang → được chở + lên ban công), lan can ban công, ra lại Đại sảnh.
//   GPU=1 node tools/grand-hall-test.mjs <thư-mục-ảnh> [--port=3721] [--hour=9.5]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = process.argv[2] || 'docs/shots/lau-dai/hoi-truong', arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const PORT = arg('port') || 3721, T = ms => new Promise(r => setTimeout(r, ms)); mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch (e) {} });
await page.goto(`http://localhost:${PORT}/ocean.html`);
await page.waitForSelector('#accBox:not([hidden]) [data-a="guest"]', { timeout: 60000 }); await page.click('#accBox [data-a="guest"]');
await page.waitForFunction(() => window.__island && __island.warmed, null, { timeout: 120000 });
for (let i = 0; i < 12; i++) { await page.keyboard.press('Escape'); await T(250); }
const ev = (f, a) => page.evaluate(f, a);
await ev(h => { const c = __island; c.quality = () => {}; Object.defineProperty(c.sky.state, 'hour', { get: () => h, set() {}, configurable: true }); }, +(arg('hour') || 9.5));
// tới Đại sảnh cũ, cạnh Cổng Gương
const gate = await ev(async () => { const P = await import('/js/island/academy/plan.js'); const L = P.CASTLE_L; const [x, z] = P.toWorld(L.hall.u0 + 5, 6.8); __island.player.teleport(x, z); return [x, z]; });
const rep = { gate, steps: [] }; const step = (n, ok, info) => { rep.steps.push({ n, ok, info }); console.log(ok ? 'ĐẠT ' : 'LỖI ', n, info ? JSON.stringify(info).slice(0, 200) : ''); };
for (let i = 0; i < 60 && !(await ev(() => __island.grandHall && __island.grandHall.built)); i++) await T(1000);
step('dựng sẵn khi tới gần Cổng Gương', await ev(() => !!__island.grandHall.built));
await ev(() => __island.grandHall.enter()); await T(4000);
const ins = await ev(() => ({ inside: __island.grandHall.inside, y: __island.player.pos.y, zone: __island.zoneAt && __island.zoneAt(__island.player.pos.x, __island.player.pos.z) }));
step('vào hội trường (y ≈ 2584)', ins.inside && Math.abs(ins.y - 2584) < 1, ins);
// đo + chụp: camera tự đặt (toạ độ hội trường a, b, y)
await ev(() => { const c = __island, r = c.post.render; c.renderer.info.autoReset = false; c.post.render = function () { c.renderer.info.reset(); r.call(this); window.__ri = { calls: c.renderer.info.render.calls, tris: c.renderer.info.render.triangles }; };
  const pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.p); k.lookAt(...__cam.l); } return o; }; });
const W = await ev(async () => { const P = await import('/js/island/academy/plan.js'); return [P.C[0], P.C[1] + 55]; });
const H = (a, b, y) => [W[0] + b, 2584 + y, W[1] - a];
const VIEWS = [['01-loi-vao', H(3, 0, 2.2), H(60, 0, 14)], ['02-tu-ban-cong', H(8, 31, 10), H(80, -10, 6)], ['03-tran-sao', H(30, 0, 6), H(60, 0, 60)], ['04-buc-giao-vien', H(70, 6, 4), H(105, 0, 8)], ['05-cau-thang', H(30, -12, 6), H(45, -30, 10)], ['06-tuong-tranh', H(14, -26, 3), H(34, -34, 5)], ['07-tranh-ban-cong', H(30, -24, 11), H(40, -34, 14)]];
const rows = [];
for (const [name, p, l] of VIEWS) { await ev(v => { window.__cam = v; }, { p, l }); await T(1800); const ri = await ev(() => window.__ri); rows.push({ name, ...ri }); await page.screenshot({ path: `${OUT}/${name}.png` }); }
await ev(() => { window.__cam = null; });
step('đo khung hình', true, rows);
// cầu thang Trượt tây: đặt người lên bậc giữa, chờ chạy → phải đi theo
const sl = await ev(async () => { const c = __island, p = c.player, A0 = Date.now(); const W0 = [(await import('/js/island/academy/plan.js')).C[0], (await import('/js/island/academy/plan.js')).C[1] + 55];
  // đợi lúc thang đứng yên ở điểm dừng, đặt người lên bậc thứ 5
  const g = c.scene.getObjectByName('academy-grand-hall'); const m = g.children.filter(o => o.isMesh && o.userData.noCollide && o.castShadow)[0];
  const a0 = -m.position.z, b0 = m.position.x; p.teleport(W0[0] + b0, W0[1] - (a0 + 3), 2584 + 2.6);
  const s0 = { a: a0, pa: -(p.pos.z - W0[1]), y: p.pos.y };
  await new Promise(r => setTimeout(r, 22000));
  return { start: s0, endMeshA: -m.position.z, endPlayerA: -(p.pos.z - W0[1]), endY: p.pos.y, b: p.pos.x - W0[0] }; });
step('cầu thang Trượt chở người (lệch người–thang ≤ 1 m)', Math.abs((sl.endPlayerA - sl.endMeshA) - (sl.start.pa - sl.start.a)) < 1.0 && sl.endY > 2584.5, sl);
// lan can ban công 1: đặt trên ban công, đi vào phía giữa → bị giữ
const rail = await ev(async () => { const c = __island, p = c.player, P = await import('/js/island/academy/plan.js'), W0 = [P.C[0], P.C[1] + 55];
  p.teleport(W0[0] - 31, W0[1] - 60, 2584 + 8.45); await new Promise(r => setTimeout(r, 800));
  for (let i = 0; i < 60; i++) { p.pos.x += 0.1; await new Promise(r => requestAnimationFrame(r)); }
  return { b: p.pos.x - W0[0], y: p.pos.y - 2584 }; });
step('lan can ban công 1 giữ người (b ≤ −28,9, y ≈ 8,4)', rail.b <= -28.6 && Math.abs(rail.y - 8.4) < 0.6, rail);
// Vườn Hành Tinh Bay (tranh-cổng "Đêm đầy sao")
await ev(() => __island.grandHall.garden.enter(() => __island.grandHall.enter())); await T(6000);
const gd = await ev(() => ({ inside: __island.grandHall.garden.inside, zone: __island.zoneAt && __island.zoneAt(__island.player.pos.x, __island.player.pos.z), y: __island.player.pos.y }));
step('vào Vườn Hành Tinh Bay qua tranh', gd.inside, gd);
{ const O = await ev(async () => { const P = await import('/js/island/academy/plan.js'); return [P.C[0] + 610, P.C[1]]; }); const Gv = (x, y, z) => [O[0] + x, 2584 + y, O[1] + z];
  await ev(v => { window.__cam = v; }, { p: Gv(0, 7, 31), l: Gv(0, 4, 0) }); await T(1800); rows.push({ name: '08-vuon-hanh-tinh', ...(await ev(() => window.__ri)) }); await page.screenshot({ path: `${OUT}/08-vuon-hanh-tinh.png` });
  await ev(v => { window.__cam = v; }, { p: Gv(-14, 3, 14), l: Gv(0, 6, -28) }); await T(1800); rows.push({ name: '09-lau-ngam-sao', ...(await ev(() => window.__ri)) }); await page.screenshot({ path: `${OUT}/09-lau-ngam-sao.png` });
  await ev(() => { window.__cam = null; }); }
await ev(() => __island.grandHall.enter()); await T(3000);
// ra lại
await ev(() => __island.grandHall.leave()); await T(2500);
const out = await ev(() => ({ inside: __island.grandHall.inside, y: __island.player.pos.y }));
step('ra lại Đại sảnh', !out.inside && out.y < 100, out);
rep.errors = errs.slice(0, 12); step('không lỗi trang', errs.length === 0, errs.slice(0, 3));
writeFileSync(`${OUT}/ket-qua.json`, JSON.stringify(rep, null, 1));
await browser.close();
