// tools/perf-smooth.mjs — Đo ĐỘ MƯỢT khi CHUYỂN CẢNH (khựng), điện thoại 390×844, CPU chậm 4×.
// Chạy: node server/index.js &  rồi  node tools/perf-smooth.mjs --json=docs/perf/smooth/truoc.json [--only=a,b] [--px=0.25] [--throttle=4]
// Mỗi ca: chạy hành động (quay camera lần đầu, đi vào khu, mở bảng, bắt đầu mini game, lên xe…) rồi ghi mọi khung trong N giây:
//   JS/khung TB · p95 · p99 · max · số khung > 50 / > 100 ms · long task (PerformanceObserver) · thời gian phản hồi chạm · số shader (renderer.info.programs).
// Chỉ tính khung THẤY ĐƯỢC (không bị màn chuyển feel.js / màn tải che); khung bị che ghi riêng (hidden, hidMax).
// Ca 'spin0' chạy NGAY khi màn che mở (trước mọi ca khác) để đo khựng quay camera lần đầu.
// Khi chạy SWIFTSHADER=1 (GPU giả lập; mặc định nay là card thật) → giảm điểm ảnh (--px) để đo đúng phần JS/CPU; ms chỉ so TRƯỚC/SAU trên cùng máy.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3000/ocean.html', JSONF = arg('json'), THR = +(arg('throttle') ?? 4), PX = +(arg('px') ?? 0.25);
const SIZE = arg('size') || 'port', VIEW = { desk: [1280, 720], port: [390, 844], land: [844, 390] }[SIZE] || [390, 844], TOUCH = SIZE !== 'desk';
const ONLY = arg('only') ? arg('only').split(',') : null, PROF = arg('prof');   // --prof=thư-mục: lưu .cpuprofile + in hàm tốn nhất mỗi ca
const errors = [];
const browser = await chromium.launch({ args: launchArgs('--js-flags=--expose-gc') });
const page = await browser.newPage(TOUCH ? {
  viewport: { width: VIEW[0], height: VIEW[1] }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
} : { viewport: { width: VIEW[0], height: VIEW[1] }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { if (window.top !== window) return; try { localStorage.setItem('island.intro', '1'); } catch (e) {}
  // ghi khung từ đầu (cả lúc màn che): thời điểm + độ dài JS của vòng lặp chính
  const F = window.__sm = { on: false, js: [], t: [], v: [], lt: [], marks: [], caseName: 'boot', seenProg: new Set(), progEvents: [] };
  const raf = window.requestAnimationFrame; window.requestAnimationFrame = cb => raf(ts => { if (cb.name !== 'onAnimationFrame') return cb(ts); const s = performance.now(); cb(ts); const dur = performance.now() - s; const c = window.__island;
    const progs = c && c.renderer && c.renderer.info && c.renderer.info.programs;
    if (progs && progs.length > F.seenProg.size) {
      for (const pg of progs) {
        if (F.seenProg.has(pg.id)) continue;
        F.seenProg.add(pg.id);
        F.progEvents.push({ caseName: F.caseName, frameMs: +dur.toFixed(1), id: pg.id, type: pg.type, name: pg.name || '' });
      }
    }
    if (F.on) { F.js.push(dur); F.t.push(s); F.v.push(c && (c.veiled || (c.loading && c.loading.veil)) ? 1 : 0); } });
  try { new PerformanceObserver(l => { if (F.on) for (const e of l.getEntries()) F.lt.push(e.duration); }).observe({ type: 'longtask', buffered: false }); } catch (e) {}
});
const cdp = await page.context().newCDPSession(page);
const t0 = Date.now();
await page.goto(URL, { timeout: 120000, waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
const fr = page.frames().find(f => f.url().includes('/school/'));
if (fr) { const b = fr.getByText('Chỉ xem, chưa chơi'); if (await b.count().catch(() => 0)) await b.first().click({ force: true, timeout: 5000 }).catch(() => {}); }
for (let k = 0; k < 20; k++) { const busy = await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click(); const n = document.querySelector('#stSay button.nx'); if (n && n.offsetParent) n.click(); return !!g || document.body.classList.contains('st-cut') || __island.player.frozen; }); if (!busy) break; await page.waitForTimeout(700); }
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 120000 }).catch(() => {});
const tPlay = (Date.now() - t0) / 1000;
await page.evaluate(px => { const c = __island; c.renderer.setPixelRatio(px); c.post.setSize(innerWidth, innerHeight); c.sky.state.lock = 13; }, PX);
const L = await page.evaluate(async () => { const p = await import('/js/island/sample/plaza.js'), l = await import('/js/island/layout.js'), s = await import('/js/island/sea/site.js');
  return { plaza: [p.PLAZA.x, p.PLAZA.z], acad: l.ACADEMY.c, village: s.STOPS[0].land, spawn: l.SPAWN }; });
await page.evaluate(L => { __island.__L = L; }, L);

// ca: [giây đo, hàm chạy trong trang]. Hàm trả về số (ms) phản hồi nếu có.
const CASES = {
  spin0: [6, () => { const c = __island; let k = 0; const iv = setInterval(() => { c.player.cam.yaw += 0.105; c.player.cam.drag = performance.now(); if (++k > 60) clearInterval(iv); }, 50); }],
  'vao-hoc-vien': [10, () => { const c = __island, [x, z] = c.__L.acad; c.player.teleport(x + 8, z); c.player.snapCamera(); }],
  've-thi-tran': [8, () => { const c = __island, [x, z] = c.__L.plaza; c.player.teleport(x + 8, z); c.player.snapCamera(); }],
  'lang-chai': [8, () => { const c = __island, [x, z] = c.__L.village; c.player.teleport(x, z); c.player.snapCamera(); }],
  'spin-lang': [5, () => { const c = __island; let k = 0; const iv = setInterval(() => { c.player.cam.yaw += 0.105; c.player.cam.drag = performance.now(); if (++k > 60) clearInterval(iv); }, 50); }],
  'mo-cap': [3, () => __island.backpack.open()], 'dong-cap': [2, () => __island.backpack.close()],
  'mo-shop': [3, () => __island.shop.open('wear')], 'dong-shop': [2, () => __island.shop.close()],
  'mo-ban-do': [3, () => __island.worldMap.toggle()], 'dong-ban-do': [2, () => __island.worldMap.toggle()],
  'so-tay': [3, () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyY' })); setTimeout(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })), 1500); }],
  'mini-game': [8, () => { const c = __island, [x, z] = c.__L.plaza; c.player.teleport(x + 8, z); if (!c.mg.start('caro', c.mg.doorOf('caro'))) console.error('mini game không vào được'); setTimeout(() => c.mg.skipFly && c.mg.skipFly(), 600); }],
  'thoat-mg': [5, () => __island.mg.exit(true)],
  'xe-dap': [4, () => __island.vehicles.toggleBike()], 'xuong-xe': [2, () => __island.vehicles.toggleBike()],
  'may-bay': [8, () => __island.aircraft.board()],
  'roi-may-bay': [5, () => { const c = __island; try { if (c.aircraft.eject()) c.player.vehicle = null; } catch (e) {} const [x, z] = c.__L.plaza; c.player.teleport(x + 8, z); }],
  'weather-rain': [4, () => __island.weather.set('rain', true)],
  'weather-storm': [4, () => __island.weather.set('storm', true)],
  'weather-snow': [4, () => __island.weather.set('snow', true)],
  'weather-clear': [3, () => __island.weather.set('clear', true)],
  'chay-xa': [12, () => { const c = __island; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' })); setTimeout(() => { dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft' })); }, 11500); }],
};
const pct = (a, q) => a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * q))].toFixed(1) : 0;
// phản hồi chạm: bấm nút HUD thật (pointer) → đo tới khung vẽ kế tiếp xong
async function tap(sel) { return page.evaluate(sel => new Promise(res => { const b = document.querySelector(sel); if (!b) return res(null); const s = performance.now(); b.click(); requestAnimationFrame(() => setTimeout(() => res(+(performance.now() - s).toFixed(1)), 0)); }), sel); }
const rows = [], allJs = [];
for (const [name, [sec, fn]] of Object.entries(CASES)) {
  if (ONLY && !ONLY.includes(name) && name !== 'spin0') continue;
  for (let k = 0; k < 6; k++) { const busy = await page.evaluate(() => { for (const b of document.querySelectorAll('#stSay button')) if (/Bỏ qua|Xong|Tiếp/.test(b.textContent) && b.offsetParent) b.click(); return document.body.classList.contains('st-cut'); }); if (!busy) break; await page.waitForTimeout(500); }   // hộp thoại cốt truyện
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR });
  await page.evaluate(name => { const F = __sm; F.caseName = name; F.js.length = F.t.length = F.v.length = F.lt.length = 0; F.on = true; }, name);
  const p0 = await page.evaluate(() => __island.renderer.info.programs ? __island.renderer.info.programs.length : 0);
  if (PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await page.evaluate(src => { (0, eval)('(' + src + ')')(); }, fn.toString()).catch(e => errors.push(name + ': ' + e.message));
  await page.waitForTimeout(sec * 1000);
  if (PROF) { const { profile } = await cdp.send('Profiler.stop'); fs.mkdirSync(PROF, { recursive: true }); fs.writeFileSync(`${PROF}/${name}.cpuprofile`, JSON.stringify(profile));
    // tổng thời gian (gồm hàm con) theo hàm của mã game (bỏ three) → biết khối dựng nào gây khựng
    const byId = new Map(profile.nodes.map(q => [q.id, q])), par = new Map(); for (const q of profile.nodes) for (const c of q.children || []) par.set(c, q.id);
    const tot = new Map(), dts = profile.timeDeltas; for (let i = 0; i < profile.samples.length; i++) { const seen = new Set(); let id = profile.samples[i]; const d = (dts[i + 1] || 0) / 1000;
      while (id) { const cf = byId.get(id).callFrame; if (/\/js\//.test(cf.url) && !/three/.test(cf.url)) { const k = `${cf.functionName || '(anon)'} ${cf.url.replace(/^.*\/js\//, '')}:${cf.lineNumber + 1}`; if (!seen.has(k)) { seen.add(k); tot.set(k, (tot.get(k) || 0) + d); } } id = par.get(id); } }
    console.log('  ' + [...tot].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v)}`).join('\n  ')); }
  const P = await page.evaluate(() => { const F = __sm; F.on = false; return { js: F.js.filter((_, i) => !F.v[i]), hid: F.js.filter((_, i) => F.v[i]), lt: F.lt.slice(), p1: __island.renderer.info.programs ? __island.renderer.info.programs.length : 0 }; });   // js = khung THẤY ĐƯỢC; hid = dưới màn chuyển/màn tải
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const js = [...P.js].sort((a, b) => a - b); allJs.push(...P.js);
  const r = { name, frames: js.length, p0, p1: P.p1, newP: P.p1 - p0, jsAvg: +(js.reduce((a, b) => a + b, 0) / (js.length || 1)).toFixed(1), p95: pct(js, 0.95), p99: pct(js, 0.99), max: Math.round(js.at(-1) || 0),
    over50: js.filter(t => t > 50).length, over100: js.filter(t => t > 100).length, hidden: P.hid.length, hidMax: Math.round(Math.max(0, ...P.hid)), longTasks: P.lt.length, longMax: Math.round(Math.max(0, ...P.lt)) };
  rows.push(r); console.log(JSON.stringify(r));
  await page.waitForTimeout(800);
}
// phản hồi chạm (CPU 4×): nút ☰, 🎒 (nếu có), đóng lại
await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR });
const taps = {}; for (const s of ['#bMore', '#bMore']) { const v = await tap(s); (taps[s] ||= []).push(v); await page.waitForTimeout(600); }
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
const all = [...allJs].sort((a, b) => a - b);
const progEvents = await page.evaluate(() => {
  const c = __island, progs = c?.renderer?.info?.programs || [], byId = new Map(progs.map(p => [p.id, p])), gl = c?.renderer?.getContext();
  return __sm.progEvents.map(e => {
    const pg = byId.get(e.id); let defs = [];
    if (pg && gl) try {
      const src = (pg.vertexShader ? gl.getShaderSource(pg.vertexShader) : '') + '\n' + (pg.fragmentShader ? gl.getShaderSource(pg.fragmentShader) : '');
      const ds = new Set(); for (const ln of src.split('\n')) if (ln.startsWith('#define ')) { const d = ln.slice(8).trim(); if (/^(USE_|SHADOWMAP|DOUBLE_SIDED|FLIP_SIDED|TOON|LAMBERT|PHONG|STANDARD)/.test(d)) ds.add(d); } defs = [...ds];
    } catch {}
    return { ...e, defs };
  });
});
const lateProgs = progEvents.filter(e => e.caseName !== 'boot');
const total = { frames: all.length, programs: rows.at(-1)?.p1 || 0, latePrograms: lateProgs.length, p95: pct(all, 0.95), p99: pct(all, 0.99), max: Math.round(all.at(-1) || 0), over50: all.filter(t => t > 50).length, over100: all.filter(t => t > 100).length };
console.table(rows); console.log('TỔNG', JSON.stringify(total), 'vào chơi', tPlay, 's', 'chạm', JSON.stringify(taps));
if (lateProgs.length) console.log('SHADER SINH MUỘN (' + lateProgs.length + '):\n' + lateProgs.slice(0, 30).map(e => `  [${e.caseName}] id=${e.id} ${e.frameMs}ms ${e.type} ${e.name} (${e.defs.join(',')})`).join('\n'));
if (JSONF) { fs.mkdirSync(path.dirname(JSONF), { recursive: true }); fs.writeFileSync(JSONF, JSON.stringify({ tPlay, total, rows, taps, lateProgs, errors }, null, 1)); }
console.log(errors.length ? 'LỖI:\n' + errors.slice(0, 20).join('\n') : 'Không lỗi console');
await browser.close();
