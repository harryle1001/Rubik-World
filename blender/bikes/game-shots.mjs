// game-shots.mjs — kiểm vỏ Blender xe 00–06 TRONG GAME (Chromium GPU d3d11): lên xe, đạp (bánh + đùi đĩa quay), bẻ lái
// (ghi đông xoay), xuống xe (chân chống dựng), chụp đỗ + đang đạp; đo FPS khi đạp. Chạy: máy chủ PORT=3100 rồi
//   GPU=4060 node blender/bikes/game-shots.mjs <thư-mục-ảnh> --size=port|land [--ids=0,1,..] [--no-skin] [--url=http://localhost:3100]
// --no-skin: chặn tải .glb (đo FPS "trước" với hình code). Ghi <thư-mục>/<size>[-noskin]-game.json.
import { createRequire } from 'module';
import fs from 'fs';
import { launchArgs } from '../../tools/lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const OUT = process.argv[2], SIZE = arg('size') || 'port', BASE = arg('url') || 'http://localhost:3100', NOSKIN = process.argv.includes('--no-skin');
const SPOT = (arg('spot') || '-64.9044,12.939,3.14159').split(',').map(Number);   // mặt bằng tools/bike-test.mjs (SPOTS.flat): làn thẳng 70 m
const IDS = (arg('ids') || '0,1,2,3,4,5,6').split(',').map(Number);
const VIEW = { desk: [1280, 720], port: [390, 844], land: [844, 390] }[SIZE];
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: launchArgs() });
const bctx = await browser.newContext({ viewport: { width: VIEW[0], height: VIEW[1] }, isMobile: SIZE !== 'desk', hasTouch: SIZE !== 'desk', deviceScaleFactor: 1 });
const page = await bctx.newPage();
if (NOSKIN) await page.route(/\/assets\/models\/bikes\/\d\d\.glb/, r => r.abort());
await page.addInitScript(() => { try { localStorage.setItem('island.intro', '1'); localStorage.setItem('island.tut', '1'); } catch (e) {} });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|net::/.test(m.text())) errs.push(m.text().slice(0, 200)); });
const T = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
await page.goto(BASE + '/');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 400000 });
const unfreeze = async () => { for (let k = 0; k < 40; k++) {
  const busy = await ev(() => { const v = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (v(g)) { g.click(); return 1; }
    for (const s of ['#intro .sk', '#stSay button.nx', '[data-s]']) { const e = document.querySelector(s); if (v(e)) { e.click(); return 1; } }
    const b = [...document.querySelectorAll('button')].find(e => v(e) && /^(Bỏ qua|Tiếp|Đã hiểu|OK|Bắt đầu|Đóng|✕|×)/.test(e.textContent.trim())); if (b) { b.click(); return 1; }
    return document.body.classList.contains('st-cut') || (__island.player.frozen && !__island.freeCam) ? 1 : 0; });
  if (!busy) return; await T(500); } };
await unfreeze();
await ev(() => { if (__island.tutorial && __island.tutorial.done) try { __island.tutorial.done(); } catch (e) {} if (__island.eco) __island.eco.owns = () => true;
  if (__island.sky) { __island.sky.state.lock = 9.5; __island.sky.state.hour = 9.5; }   // chụp ban ngày
  const c = __island, p = c.player; window.__pd = { on: false, steer: 0 };
  const loop = () => { if (__pd.on) { p.input.z = 1; p.input.x = __pd.steer; } else if (__pd.was) { p.input.x = p.input.z = 0; } __pd.was = __pd.on; requestAnimationFrame(loop); };
  requestAnimationFrame(loop); });
const skins = await ev(() => window.__bikeSkins ? window.__bikeSkins() : null);
const L = await ev(async () => (await import('/js/island/layout.js')).SPAWN);
const shot = async n => { const f = `${OUT}/${SIZE}${NOSKIN ? '-noskin' : ''}-${n}.jpg`; await T(350); await page.screenshot({ path: f, type: 'jpeg', quality: 82 }); return f; };
// camera tự do cạnh xe: góc yo so với đầu xe (−π/2 = bên xích phải xe), cách d m
const cam = (yo, d, h = 0.75) => ev(([yo, d, h]) => { const c = __island, p = c.player;   // xe đang chạy gắn theo người chơi → lấy vị trí thế giới của người chơi
  const pos = p.pos.clone(), a = p.rot + yo; c.freeCam = true; pos.y += h;
  c.camera.position.set(pos.x + Math.sin(a) * d, pos.y + 0.45, pos.z + Math.cos(a) * d); c.camera.lookAt(pos); c.camera.updateMatrixWorld(); }, [yo, d, h]);
const rows = [];
for (const id of IDS) {
  const row = { id };
  await ev(([x, z, a]) => { const c = __island, p = c.player, V = c.vehicles; if (V.current) V.forceOff(); p.vehicle = null; p.teleport(x, z); p.setRot(a); p.cam.yaw = a + Math.PI; }, SPOT);
  await T(700); await unfreeze();
  await ev(id => __island.vehicles.toggleBike(id), id); await T(1200); await unfreeze();
  Object.assign(row, await ev(() => { const B = __island.vehicles.current; return { riding: __island.vehicles.riding, style: B && B.style, skinned: !!(B && B.skinned), parts: B && B.skin ? B.skin.parts : [] }; }));
  const r0 = await ev(() => { const B = __island.vehicles.current; return { w: B.wheels.map(w => w.m.rotation.x), cr: B.crank.rotation.x }; });
  await ev(() => { __pd.on = true; __pd.steer = 0; }); await T(900);
  await cam(-Math.PI / 2 + 0.25, 3.0); await shot(`${String(id).padStart(2, '0')}-dap`); await ev(() => { __island.freeCam = false; }); await T(400);
  // FPS khi đang đạp (3 s)
  row.fps = await ev(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(+(n * 1000 / (performance.now() - t0)).toFixed(1)); }; requestAnimationFrame(f); }));
  await ev(() => { __pd.steer = 0.8; }); await T(350);
  await ev(() => { __pd.steer = 0; });
  row.steerRot = await ev(() => { const s = __island.vehicles.current.ride.steer; return s ? +s.rotation.y.toFixed(3) : null; });
  await ev(() => { __pd.steer = 0; });
  const r1 = await ev(() => { const B = __island.vehicles.current; return { w: B.wheels.map(w => w.m.rotation.x), cr: B.crank.rotation.x, sp: __island.player.speed }; });
  row.wheelTurn = r1.w.map((v, i) => +Math.abs(v - r0.w[i]).toFixed(2)); row.crankTurn = +Math.abs(r1.cr - r0.cr).toFixed(2); row.speed = +r1.sp.toFixed(2);
  await ev(() => { __pd.on = false; __island.vehicles.held && (__island.vehicles.held.brake = true); }); await T(1600);
  await ev(() => { __island.vehicles.held && (__island.vehicles.held.brake = false); __island.vehicles.toggleBike(); }); await T(1300); await unfreeze();
  const parked = await ev(() => { const V = __island.vehicles, b = V.all.filter(v => v.type === 'bike' && v.group.parent === __island.scene).sort((a, b) => a.group.position.distanceTo(__island.player.pos) - b.group.position.distanceTo(__island.player.pos))[0];
    if (!b) return null; const c = __island, p = c.player; p.teleport(b.group.position.x + Math.sin(b.group.rotation.y + 1.2) * 2.2, b.group.position.z + Math.cos(b.group.rotation.y + 1.2) * 2.2);
    return { stand: b.stand ? +b.stand.rotation.x.toFixed(2) : null, skinned: !!b.skinned, rotY: b.group.rotation.y, pos: b.group.position.toArray() }; });
  row.parked = parked;
  if (parked) {
    await T(500);
    await ev(([pos, ry]) => { const c = __island, a = ry - Math.PI / 2 + 0.55; c.freeCam = true; c.camera.position.set(pos[0] + Math.sin(a) * 2.7, pos[1] + 1.25, pos[2] + Math.cos(a) * 2.7); c.camera.lookAt(pos[0], pos[1] + 0.55, pos[2]); c.camera.updateMatrixWorld(); }, [parked.pos, parked.rotY]);
    await shot(`${String(id).padStart(2, '0')}-do`); await ev(() => { __island.freeCam = false; });
  }
  row.ok = row.riding === 'bike' && row.style === id && (NOSKIN || row.skinned) && row.crankTurn > 0.5 && row.wheelTurn.every(v => v > 0.5) && (!parked || parked.stand === null || Math.abs(parked.stand) < 0.05);
  console.log(JSON.stringify(row)); rows.push(row);
}
fs.writeFileSync(`${OUT}/${SIZE}${NOSKIN ? '-noskin' : ''}-game.json`, JSON.stringify({ size: SIZE, noskin: NOSKIN, skins, rows, errs }, null, 1));
console.log('__bikeSkins:', JSON.stringify(skins)); console.log(errs.length ? 'Lỗi console:\n' + errs.join('\n') : 'Không lỗi console');
console.log(rows.every(r => r.ok) ? 'GAME-SHOTS PASS' : 'GAME-SHOTS FAIL');
await browser.close();
