// tools/opening-shot.mjs — chụp màn mở đầu (thiền dưới cây bồ đề → mở mắt → đứng dậy → nhìn ra bùng binh + trường) — docs/nang-cap-3h-mo-dau.md
// Chạy: PORT=3000 node server/index.js &  rồi  node tools/opening-shot.mjs <thư-mục> [--mobile] [--top] [--stats] [--url=http://localhost:3000]
//   mặc định: chạy màn mở đầu thật (?opening), chụp 4 khung theo pha + 1 khung sau khi trao quyền; kiểm: hết đóng băng, đứng ở bệ thiền
//   --top: chụp thêm bố cục trên cao, cận cây bồ đề, toàn cảnh bùng binh · --stats: draw call / tam giác / fps
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
import { launchArgs } from './lib/launch-args.mjs';
const { chromium } = require('playwright'); import fs from 'fs';
const A = process.argv.slice(2), OUT = A[0] || 'docs/shots/opening', MOBILE = A.includes('--mobile'), TOP = A.includes('--top'), STATS = A.includes('--stats');
const URL = (A.find(a => a.startsWith('--url=')) || '--url=http://localhost:3000').slice(6);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.grade', '3'); localStorage.setItem('island.intro', '1'); localStorage.removeItem('island.opening'); } catch (e) {} });
await page.goto(URL + '/ocean.html?opening');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(400); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => { Object.defineProperty(__island.sky.state, 'hour', { get: () => 7.5, set() {}, configurable: true }); });
// chương 1 coi như đã mở: cốt truyện tự bật đoạn Coach Ru ~3 s sau khi trao quyền, che phím W/Esc → kết quả tuỳ tốc độ máy (Anti chạy 0/3)
await page.evaluate(() => { const S = __island.story; if (S && S.jump && !S.state().started) S.jump(1, 0); });
const shot = async n => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log('chụp', n); };
const res = { phases: {}, ok: true };
// đoạn dẫn chuyện của cốt truyện (không phải màn mở đầu) → Esc như các tool khác
await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut') && !(__island.opening && __island.opening.active)) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
const ok = await page.waitForFunction(() => __island.opening && __island.opening.active, null, { timeout: 120000 }).then(() => true).catch(() => false);
if (ok) {
  // bước thời gian cố định 1/30 s → khung hình đúng pha kể cả khi khung vẽ chậm/không đều (GPU hay SWIFTSHADER=1)
  await page.evaluate(() => { window.__openDt = 1 / 6; });
  if (STATS) await page.evaluate(() => { const c = __island, R = c.renderer, P = window.__pg = { calls: 0, tris: 0, n: 0 }; R.info.autoReset = false;
    const r = c.post.render; c.post.render = function () { R.info.reset(); r.call(this); P.n++; P.calls = Math.max(P.calls, R.info.render.calls); P.tris = Math.max(P.tris, R.info.render.triangles); }; });
  for (const [ph, name, at] of [['meditate', '1-thien', 3.5], ['open', '2-mo-mat', 6.7], ['rise', '3-dung-day', 8.9], ['look', '4-nhin-quang-truong', 12.8]]) {
    const seen = await page.waitForFunction(([p, a]) => { if (__island.opening.t < a) return false; window.__openDt = 1e-6; return true; }, [ph, at], { timeout: 300000, polling: 50 }).then(() => page.evaluate(p => __island.opening.phase === p, ph)).catch(e => (console.log('lỗi chờ', e.message.slice(0, 160)), false));
    if (!seen) { console.log('không thấy pha', ph, await page.evaluate(() => [__island.opening.t, __island.opening.phase])); res.ok = false; }
    await page.evaluate(() => { window.__openDt = 1e-6; });   // dừng thời gian để chụp
    await page.waitForTimeout(1200); await shot(name); res.phases[ph] = seen;
    await page.evaluate(() => { window.__openDt = 1 / 6; });
  }
  const done = await page.waitForFunction(() => !__island.opening.active, null, { timeout: 120000 }).then(() => true).catch(() => false);
  await page.evaluate(() => { delete window.__openDt; });
  await page.waitForTimeout(2500);
  const st = await page.evaluate(async () => { const c = __island, L = await import('/js/island/layout.js'), p = c.player.pos;
    return { done: !c.opening.active, frozen: c.player.frozen, freeCam: !!c.freeCam, stCut: document.body.classList.contains('st-cut'), introOpen: c.intro.open,
      pos: [p.x, p.y, p.z].map(v => +v.toFixed(2)), seatDist: +Math.hypot(p.x - L.BODHI.seat[0], p.z - L.BODHI.seat[1]).toFixed(2), yaw: +c.player.cam.yaw.toFixed(2), bodhiTris: c.bodhi && c.bodhi.tris }; });
  Object.assign(res, st); console.log('sau mở đầu', JSON.stringify(st));
  res.ok = res.ok && done && !st.frozen && !st.freeCam && !st.stCut && !st.introOpen && st.seatDist < 2;
  // điều khiển được: giữ phím đi tới 4 s → nhân vật phải rời chỗ (thời gian dư cho máy chậm / SWIFTSHADER=1)
  await page.keyboard.down('KeyW'); await page.waitForTimeout(4000); await page.keyboard.up('KeyW');
  const moved = await page.evaluate(p0 => { const p = __island.player.pos; return +Math.hypot(p.x - p0[0], p.z - p0[2]).toFixed(2); }, st.pos);
  res.moved = moved; res.ok = res.ok && moved > 0.5; console.log('đi được', moved, 'm');
  await shot('5-dieu-khien');
  // bỏ qua: chạy lại rồi bấm Esc → phải trả quyền ngay
  await page.evaluate(() => __island.opening.play());
  await page.waitForFunction(() => __island.opening.active, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(800); await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }))); await page.waitForTimeout(1500);
  res.skip = await page.evaluate(() => !__island.opening.active && !__island.player.frozen && !__island.freeCam);
  res.ok = res.ok && res.skip; console.log('bỏ qua bằng Esc', res.skip);
} else { console.log('KHÔNG thấy __island.opening.active'); res.ok = false; }
if (TOP) {
  const S = await page.evaluate(async () => { const L = await import('/js/island/layout.js'); return { seat: L.BODHI.seat, tree: [L.BODHI.x, L.BODHI.z], c: L.PLAZA_C, RO: L.PLAZA_RO, gate: L.GATE3, y: __island.terrain.heightAt(L.PLAZA_C[0], L.PLAZA_C[1]) }; });
  const cams = {
    'top-bo-cuc': [[S.c[0] - 12, S.y + 120, S.c[1] + 0.01], [S.c[0] - 12, S.y, S.c[1]]],
    'cay-bo-de': [[S.tree[0] + 13, S.y + 4.2, S.tree[1] + 11], [S.tree[0], S.y + 5, S.tree[1]]],
    'quang-truong': [[S.c[0] - 26, S.y + 17, S.c[1] + 26], [S.c[0] + 2, S.y + 1, S.c[1]]],
    'tu-cho-thien': [[S.seat[0] - 2.2, S.y + 1.9, S.seat[1] + 0.7], [S.gate[0], S.y + 3, S.gate[1]]],
  };
  // vật lạ trong bùng binh / gốc bồ đề (mesh hoặc instance của hệ khác đứng trong vùng nearOpening)
  res.intruders = await page.evaluate(async () => { const L = await import('/js/island/layout.js'), T = window.THREE || null, out = {}, v = { x: 0, y: 0, z: 0 };
    const add = (n, x, z) => { if (!L.nearOpening(x, z, -0.3)) return; const k = n || '?'; out[k] = (out[k] || 0) + 1; };
    __island.scene.traverse(o => { if (!o.visible || /^(plaza|bodhi|town-plaza)/.test(o.name)) return; let p = o; while (p) { if (p.name === 'bodhi') return; p = p.parent; }
      if (o.isInstancedMesh) { const m = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const e = new o.matrixWorld.constructor().fromArray(m, i * 16).premultiply(o.matrixWorld).elements; add(o.name || o.geometry.name, e[12], e[14]); } }
      else if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere; if (s.radius > 25) return; const c = s.center.clone().applyMatrix4(o.matrixWorld); add(o.name, c.x, c.z); } });
    return out; });
  console.log('vật trong bùng binh/gốc cây:', JSON.stringify(res.intruders));
  for (const [n, [p, l]] of Object.entries(cams)) {
    await page.evaluate(([p, l]) => { const c = __island; c.player.teleport(l[0] + 3, l[2] + 3); c.freeCam = true; c.camera.position.set(...p); c.camera.lookAt(...l); c.camera.updateMatrixWorld(); }, [p, l]);
    await page.waitForTimeout(5000);
    await page.evaluate(([p, l]) => { const c = __island; c.camera.position.set(...p); c.camera.lookAt(...l); }, [p, l]); await page.waitForTimeout(400); await shot(n);
  }
}
if (STATS) { const s = await page.evaluate(() => { const P = window.__pg; return P ? { calls: P.calls, tris: P.tris, frames: P.n } : null; }); console.log('stats', JSON.stringify(s)); res.stats = s; }
res.errors = errors; console.log('lỗi console:', errors.length ? errors.slice(0, 10) : 'không');
console.log(res.ok && !errors.length ? 'ĐẠT' : 'CHƯA ĐẠT');
fs.writeFileSync(`${OUT}/result.json`, JSON.stringify(res, null, 1));
await browser.close();
