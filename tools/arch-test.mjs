// tools/arch-test.mjs — kiểm thử nâng cấp kiến trúc biển – rừng – đền – vùng mới (client/js/island/rooms/).
// node server/index.js & rồi: node tools/arch-test.mjs <thư-mục-ra> [--mobile] [--only=lh-house,fish-market] [--grey] [--tag=sau]
// Với mỗi phòng: tới trước cửa (ảnh NGOÀI), vào phòng qua cửa thật (đi bộ qua ngưỡng), chụp TRONG từ 2 góc, đo draw call + tam giác,
// thử đi hết phòng (va chạm tường), ra lại qua cửa. In JSON kết quả + lỗi console.
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const MOBILE = process.argv.includes('--mobile'), GREY = process.argv.includes('--grey'), BEFORE = process.argv.includes('--before'), OUT = process.argv[2] || 'docs/shots/arch-coast', ONLY = arg('only', ''), TAG = arg('tag', 'sau');
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } });
const builds = []; page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); else if (/\[(rooms|arch)\] dựng/.test(m.text())) builds.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); } catch (e) {} });
await page.goto(`http://localhost:3000/ocean.html?test${GREY ? '&greybox' : ''}${BEFORE ? '&noarch' : ''}`);
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.waitForFunction(() => !__island.player.frozen, null, { timeout: 30000 }).catch(() => {});
await page.evaluate(() => Object.defineProperty(__island.sky.state, 'hour', { get: () => 10, set() {}, configurable: true }));
await page.waitForFunction(() => __island.arch && __island.rooms && __island.rooms.list.length > 0, null, { timeout: 120000 }).catch(async e => { console.log('state', await page.evaluate(() => [!!__island.arch, !!__island.rooms, __island.rooms && __island.rooms.list.length])); throw e; });
await page.evaluate(() => __island.arch.ready);
async function clearUi(max = 30) {   // bấm qua thoại cốt truyện/hướng dẫn (như full-playtest.mjs)
  for (let k = 0; k < max; k++) {
    const st = await page.evaluate(() => { const v = s => { const e = document.querySelector(s); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' ? s : null; };
      return { sk: v('#intro .sk'), nx: v('#stSay button.nx'), ds: v('[data-s]'), cut: document.body.classList.contains('st-cut'), fr: __island.player.frozen, intro: !!document.getElementById('intro') }; });
    const sel = st.sk || st.nx || st.ds; if (sel) await page.locator(sel).first().click({ timeout: 2000 }).catch(() => {}); else if (!st.cut && !st.fr && !st.intro) return true;
    await page.waitForTimeout(600);
  }
  return false;
}
await clearUi();
const sfx = (MOBILE ? '-dt' : '') + (GREY ? '-grey' : '');
const shot = async n => page.screenshot({ path: `${OUT}/${n}${sfx}.jpg`, quality: 78, type: 'jpeg' });
// đếm draw call/tam giác trung bình qua post.render
const meter = async () => {
  await page.evaluate(() => { const c = __island; if (!c.__at) { c.__at = { n: 0, calls: 0, tris: 0 }; c.renderer.info.autoReset = false; const r = c.post.render; c.post.render = function () { c.renderer.info.reset(); r.apply(this, arguments); c.__at.n++; c.__at.calls += c.renderer.info.render.calls; c.__at.tris += c.renderer.info.render.triangles; }; } Object.assign(c.__at, { n: 0, calls: 0, tris: 0 }); });
  await page.waitForTimeout(1500);
  return page.evaluate(() => { const a = __island.__at, n = Math.max(1, a.n); return { calls: Math.round(a.calls / n), tris: Math.round(a.tris / n) }; });
};
const ids = await page.evaluate(() => __island.rooms.list.map(R => R.id));
const res = [];
for (const id of ids) {
  if (ONLY && !ONLY.split(',').includes(id)) continue;
  const r = { id };
  try {
    await clearUi(8);
    // 1) đứng trước cửa, nhìn vào nhà (ảnh ngoài)
    await page.evaluate(id => { const c = __island, R = c.rooms.list.find(q => q.id === id), d = R.door, V = Object.assign({ back: 9, yaw: 0, dist: 13, pitch: 0.32 }, R.shot), ox = Math.sin(d.ry), oz = Math.cos(d.ry); c.player.teleport(d.x - ox * V.back, d.z - oz * V.back, d.y + 0.3); c.player.cam.yaw = d.ry + Math.PI + V.yaw; c.player.cam.pitch = V.pitch; c.player.cam.dist = V.dist; c.player.snapCamera && c.player.snapCamera(); }, id);
    await page.waitForTimeout(5500);
    r.door = await page.evaluate(id => { const c = __island, R = c.rooms.list.find(q => q.id === id), d = R.door; return { x: +d.x.toFixed(1), z: +d.z.toFixed(1), y: +d.y.toFixed(2), ground: +c.terrain.heightAt(d.x, d.z).toFixed(2), py: +c.player.pos.y.toFixed(2) }; }, id);
    r.out = await meter(); await shot(`${id}-ngoai-${TAG}`);
    if (BEFORE) { console.log(JSON.stringify(r)); res.push(r); continue; }
    // 2) đi bộ vào cửa (giữ phím W tới khi vào phòng)
    await page.evaluate(id => { const c = __island, R = c.rooms.list.find(q => q.id === id), d = R.door, ox = Math.sin(d.ry), oz = Math.cos(d.ry); c.player.teleport(d.x - ox * 2.4, d.z - oz * 2.4, d.y + 0.2); c.player.cam.yaw = d.ry + Math.PI; c.player.snapCamera && c.player.snapCamera(); }, id);
    await page.waitForTimeout(600);
    await page.keyboard.down('KeyW'); for (let i = 0; i < 30; i++) { await page.waitForTimeout(100); if (await page.evaluate(() => !!__island.rooms.cur)) break; } await page.keyboard.up('KeyW');
    r.walkedIn = await page.evaluate(() => !!__island.rooms.cur);
    if (!r.walkedIn) await page.evaluate(id => { __island.player.vehicle = null; __island.rooms.go(id); }, id);
    await page.waitForTimeout(2500);
    // 3) ảnh trong: góc cửa nhìn vào + góc cao chéo
    await page.evaluate(() => { const c = __island, R = c.rooms.cur.R || c.rooms.cur; c.player.cam.pitch = 0.5; c.player.cam.dist = 9; });
    await page.waitForTimeout(1200); r.in = await meter(); await shot(`${id}-trong-${TAG}`);
    await page.evaluate(() => { const c = __island, R = c.rooms.cur; c.player.teleport(R.O[0] + R.W * 0.5, R.O[2] + R.D * 0.55, R.O[1] + 0.1); c.player.cam.yaw = Math.PI + 0.7; c.player.cam.pitch = 0.75; c.player.cam.dist = Math.max(R.W, R.D) * 0.9; c.player.snapCamera && c.player.snapCamera(); });
    await page.waitForTimeout(1500); await shot(`${id}-trong2-${TAG}`);
    // 4) va chạm: chạy thẳng về tường sau 4 s → không được ra khỏi phòng
    await page.evaluate(() => { const c = __island, R = c.rooms.cur; c.player.teleport(R.O[0] + R.W * 0.3, R.O[2] + R.D * 0.4, R.O[1] + 0.1); c.player.cam.yaw = Math.PI; c.player.snapCamera && c.player.snapCamera(); });
    await page.keyboard.down('KeyW'); await page.waitForTimeout(4000); await page.keyboard.up('KeyW');
    r.wall = await page.evaluate(() => { const c = __island, R = c.rooms.cur, p = c.player.pos; return R ? { lz: +(p.z - R.O[2]).toFixed(2), D: R.D, lx: +(p.x - R.O[0]).toFixed(2), ly: +(p.y - R.O[1]).toFixed(2), inside: p.z - R.O[2] < R.D && p.z - R.O[2] > 0 } : 'left'; });
    r.hots = await page.evaluate(() => __island.rooms.cur ? __island.rooms.cur.S.hots.length : -1);
    // 5) ra qua cửa
    await page.evaluate(() => { const c = __island, R = c.rooms.cur; c.player.teleport(R.O[0] + (R.exitX ?? R.W / 2), R.O[2] + 0.5, R.O[1] + 0.1); });
    await page.waitForTimeout(800); r.exited = await page.evaluate(() => !__island.rooms.cur);
    if (!r.exited) await page.evaluate(() => __island.rooms.exit());
  } catch (e) { r.err = e.message.slice(0, 200); await page.evaluate(() => __island.rooms.exit()).catch(() => {}); }
  console.log(JSON.stringify(r)); res.push(r);
}
fs.writeFileSync(`${OUT}/result${sfx}-${TAG}.json`, JSON.stringify({ res, builds, errors: errors.slice(0, 30) }, null, 1));
console.log('builds', builds.join(' | '));
console.log('errors', errors.length, errors.slice(0, 8));
await browser.close();
