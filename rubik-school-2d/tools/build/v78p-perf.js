// v78p · ĐO HIỆU NĂNG ỔN ĐỊNH + NGÂN SÁCH (budget)
// Vì sao cần: game chạy theo GIỜ THẬT — giờ trong ngày, mùa (6 giờ/lần) và thời tiết (15 phút/lần) đổi theo đồng hồ,
// nên hai lần chạy phonecheck cách nhau vài giờ có thể gặp "đêm + bão tuyết" và "trưa nắng" → FPS khác hẳn dù code không đổi.
// Công cụ này CỐ ĐỊNH giờ (giả đồng hồ Date) và thời tiết, chạy nhiều lần, lấy trung vị.
//
// Dùng (máy chủ đang chạy: node tools/build/serve.js . 8761):
//   node tools/build/v78p-perf.js --budget              # NGÂN SÁCH: điện thoại dọc, đêm bão tuyết + ngày nắng, khoá mức "Cân bằng",
//                                                       # 3 lần lấy trung vị → FAIL (mã thoát 1) nếu FPS < 50 hoặc khung chậm nhất > 50 ms
//   node tools/build/v78p-perf.js --budget --cpu=2      # như trên nhưng CPU chậm ×2 (giả lập điện thoại tầm trung; dùng trên máy mạnh)
//   node tools/build/v78p-perf.js --scene=all --cpu=2 --pin=1   # bảng đủ 5 tình huống
// Tình huống (--scene): ngay-nang, dem-nang, dem-mua, ngay-baotuyet, dem-baotuyet (hoặc --at=<giờ ISO> --weather=<mã>)
// Tuỳ chọn: --url --view=portrait|landscape|desktop --runs=3 --cpu=4 --ms=4000 (thời gian đo) --settle=6000 (chờ ổn định sau khi hạ CPU)
//   --pin=0|1|2   khoá mức đồ hoạ Mượt/Cân bằng/Đẹp (tắt tự hạ, tắt tự giảm độ nét) — so sánh công bằng giữa các bản
//   --timeline=20 FPS từng giây kể từ lúc vào game (thấy được giai đoạn khởi động, lúc game tự hạ mức)
//   --profile [--profIdle] [--top=30]  hàm JS tốn CPU nhất (tự thân + gồm hàm con) · --diag: DOM bị ghi + hẹn giờ tốn nhất
//   --overdraw    mỗi hàm tô bao nhiêu "màn hình" mỗi khung · --trace=file.json: trace Chrome · --eval="code" chạy thử trong game
//   --shot=file.png chụp màn hình (dừng mô phỏng) · --json=out.json
// Chỉ số: fps (đứng/đi), chậm nhất (khung lâu nhất, ms), js (ms JavaScript mỗi khung), taskMs (ms CPU mỗi khung, xem dòng "mỗi khung").
const { chromium } = require('playwright');
const fs = require('fs');
const A = Object.fromEntries(process.argv.slice(2).map(s => { const m = s.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [s, true]; }));
// --budget: mặc định đo tình huống xấu nhất (đêm + bão tuyết) và ngày nắng, khoá mức "Cân bằng" (không cho game tự hạ để che lỗi)
if (A.budget) { if (A.scene == null) A.scene = 'dem-baotuyet,ngay-nang'; if (A.pin == null) A.pin = '1'; if (A.cpu == null) A.cpu = '1'; }
const URL = A.url || 'http://localhost:8761/';
const RUNS = +(A.runs || 3), CPU = +(A.cpu || 4), MS = +(A.ms || 4000);
const VIEWS = { portrait: { w: 390, h: 844, touch: true }, landscape: { w: 844, h: 390, touch: true }, desktop: { w: 1440, h: 900, touch: false } };
const SCENES = { // tình huống chuẩn (giờ VN)
  'ngay-nang': { at: '2026-12-02T10:00:00+07:00', weather: 'nang' },
  'dem-mua': { at: '2026-12-02T21:30:00+07:00', weather: 'mua' },
  'dem-baotuyet': { at: '2026-12-02T21:30:00+07:00', weather: 'baotuyet' },
  'dem-nang': { at: '2026-12-02T21:30:00+07:00', weather: 'nang' },
  'ngay-baotuyet': { at: '2026-12-02T10:00:00+07:00', weather: 'baotuyet' },
};
const BUDGET = { fps: 50, worstMs: 50 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };

// chạy trong trang: giả đồng hồ + đo thời gian JS trong mỗi khung (rAF + setInterval/setTimeout)
function initScript({ at, pin }) {
  if (pin != null) try { localStorage.setItem('truong-v70f-gfx', JSON.stringify({ q: +pin, auto: false })); } catch (e) {}
  if (at) { const off = Date.parse(at) - Date.now(), D = Date;
    class FD extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }
    window.Date = FD; }
  const P = window.__v78pM = { raf: 0, tmr: 0, tmrN: 0, frames: 0 };
  const now = () => performance.now();
  const rq = window.requestAnimationFrame.bind(window);
  P.ft = []; window.requestAnimationFrame = cb => rq(t => { if (P.ft.length < 20000 && P.ft[P.ft.length - 1] !== t) P.ft.push(t); const s = now(); try { cb(t); } finally { P.raf += now() - s; } });
  const wrapT = orig => function (fn, ms, ...rest) { if (typeof fn !== 'function') return orig(fn, ms, ...rest);
    const key = (ms | 0) + 'ms ' + String(fn).slice(0, 90).replace(/\s+/g, ' ');
    return orig(function () { const s = now(); try { return fn.apply(this, arguments); } finally { const d = now() - s; P.tmr += d; P.tmrN++; if (P.diag) { const e = P.diag.t[key] || (P.diag.t[key] = [0, 0]); e[0]++; e[1] += d; } } }, ms, ...rest); };
  window.setInterval = wrapT(window.setInterval.bind(window)); window.setTimeout = wrapT(window.setTimeout.bind(window));
}
const fpsFor = (page, ms) => page.evaluate(ms => new Promise(res => { const P = window.__v78pM; const r0 = P.raf, t0r = P.tmr; let n = 0, worst = 0; const t0 = performance.now(); let last = t0;
  const f = t => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else res({ fps: Math.round(n * 1000 / (t - t0)), worstMs: Math.round(worst), js: +((P.raf - r0 + P.tmr - t0r) / n).toFixed(2), tmr: +((P.tmr - t0r) / ((t - t0) / 1000)).toFixed(1) }); };
  requestAnimationFrame(f); }), ms);
async function moveFor(page, v, ms) {
  if (v.touch) {
    const box = await page.locator('#mJoy').boundingBox().catch(() => null);
    if (box) { const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + box.width * 0.4, cy, { steps: 5 }); await sleep(ms / 2);
      await page.mouse.move(cx, cy - box.height * 0.4, { steps: 5 }); await sleep(ms / 2); await page.mouse.up(); return; }
    const w = await page.locator('#world').boundingBox().catch(() => null);
    if (w) { const cdp = await page.context().newCDPSession(page);
      const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
      const cx = w.x + w.width / 2, cy = w.y + w.height / 2; await touch('touchStart', cx, cy);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', cx + i * 11, cy); await sleep(16); } await sleep(ms / 2);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', cx + 88, cy - i * 11); await sleep(16); } await sleep(ms / 2);
      await touch('touchEnd'); await cdp.detach(); return; }
  }
  await page.keyboard.down('KeyD'); await sleep(ms / 2); await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyW'); await sleep(ms / 2); await page.keyboard.up('KeyW');
}

async function once(browser, v, sc, profile) {
  const ctx = await browser.newContext({ timezoneId: 'Asia/Ho_Chi_Minh', viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.touch ? 2 : 1, isMobile: v.touch, hasTouch: v.touch,
    userAgent: v.touch ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' : undefined });
  await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
  await ctx.addInitScript(initScript, { at: sc.at || null, pin: A.pin != null ? A.pin : null });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 160)));
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 }); await sleep(2500);
  await page.locator('#cv-cover').click({ timeout: 5000 }).catch(() => {}); await sleep(800);
  await page.locator('#lgGuest').click({ timeout: 8000 }).catch(() => {}); await sleep(1200);
  let cdp0 = null; if (A.timeline) { cdp0 = await ctx.newCDPSession(page); if (CPU > 1) await cdp0.send('Emulation.setCPUThrottlingRate', { rate: CPU }); }
  const tEnter = await page.evaluate(() => performance.now());
  const ok = await page.evaluate(() => { try { return window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); !!PLAYER'); } catch (e) { return 'ERR ' + e.message; } });
  if (ok !== true) errors.push('không vào được game: ' + ok);
  if (A.pin != null) await page.evaluate(PIN => { try { window.__dbg('V70F.auto = false; v70fSet(' + PIN + '); v26Res = function(){}; V25.low = false;'); } catch (e) {} }, +A.pin); // khoá độ nét: đo đúng chi phí vẽ
  if (A.timeline) { // FPS từng giây kể từ lúc vào game (không đóng bảng chào, không đổi thời tiết)
    if (sc.weather) await page.evaluate(w => { try { window.__dbg(`SETTINGS.weatherHourly = false; setWeather(${JSON.stringify(w)}, false); weatherUntil = 1e9;`); } catch (e) {} }, sc.weather);
    await sleep(+A.timeline * 1000);
    const ft = await page.evaluate(() => window.__v78pM.ft); const per = [];
    for (let s = 0; s < +A.timeline; s++) { const a = tEnter + s * 1000, b = a + 1000; const f = ft.filter(t => t >= a && t < b); let w = 0; for (let i = 1; i < f.length; i++) w = Math.max(w, f[i] - f[i - 1]); per.push(f.length + (w > 50 ? '(' + Math.round(w) + ')' : '')); }
    const st = await page.evaluate(() => { try { return window.__dbg('({dpr: V26.dpr, li: V26.li, q: V70F.q, low: V25.low, cw: cvs.width})'); } catch (e) { return null; } });
    await ctx.close(); return { timeline: per, state: st, errors };
  }
  await sleep(2500);
  for (let i = 0; i < 8; i++) { const hit = await page.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const b = [...document.querySelectorAll('button, [role=button], a')].find(b => vis(b) && /^\W*(Bỏ qua|Để sau\b.*)$/.test(b.textContent.trim())) || [...document.querySelectorAll('[aria-label="Đóng"], .mclose')].find(vis);
      if (!b) return false; b.click(); return true; });
    if (!hit) { if (i < 7) { await sleep(1200); continue; } break; } await sleep(600); }
  await page.keyboard.press('Escape').catch(() => {});
  if (sc.weather) await page.evaluate(w => { try { window.__dbg(`SETTINGS.weatherHourly = false; setWeather(${JSON.stringify(w)}, false); weatherUntil = 1e9;`); } catch (e) {} }, sc.weather);
  if (A.eval) await page.evaluate(c => { try { window.__dbg(c); } catch (e) { console.warn(e); } }, A.eval);   // thử nghiệm: chạy đoạn code trong game trước khi đo
  await sleep(1500);
  const state = await page.evaluate(() => { try { return window.__dbg('({clock: Math.round(clock), weather, season, dpr: (typeof V26 !== "undefined" ? V26.dpr : 0), low: (typeof V25 !== "undefined" ? V25.low : null), cw: cvs.width, ch: cvs.height})'); } catch (e) { return null; } });
  if (A.overdraw) { // mỗi hàm tô bao nhiêu "màn hình" mỗi khung trên canvas chính (chỉ để chẩn đoán, rất chậm)
    const od = await page.evaluate(n => new Promise(res => { const g = window.__dbg('mainCtx'), cv = g.canvas, S = cv.width * cv.height, agg = {}; let on = true;
      const who = () => { const l = (new Error().stack || '').split('\n').slice(3, 6).map(x => (x.match(/at (?:Object\.)?([\w$.]+) /) || [, '?'])[1]).filter(x => x !== 'apply' && x !== 'call'); return l.slice(0, 2).join('<'); };
      const clip = (x, y, w, h) => { const t = g.getTransform(); let X0 = t.a * x + t.e, Y0 = t.d * y + t.f, X1 = t.a * (x + w) + t.e, Y1 = t.d * (y + h) + t.f; if (X0 > X1) [X0, X1] = [X1, X0]; if (Y0 > Y1) [Y0, Y1] = [Y1, Y0];
        return Math.max(0, Math.min(cv.width, X1) - Math.max(0, X0)) * Math.max(0, Math.min(cv.height, Y1) - Math.max(0, Y0)); };
      const area = (m, a) => { if (m === 'fillRect' || m === 'clearRect') return clip(a[0], a[1], a[2], a[3]);
        if (m === 'drawImage') { if (a.length >= 9) return clip(a[5], a[6], a[7], a[8]); if (a.length >= 5) return clip(a[1], a[2], a[3], a[4]); return clip(a[1], a[2], a[0].width, a[0].height); } return 0; };
      const orig = {}; ['fillRect', 'drawImage', 'clearRect', 'fill', 'stroke', 'fillText'].forEach(m => { orig[m] = g[m]; g[m] = function () { if (on) { const k = m + ' ' + who(); const e = agg[k] || (agg[k] = [0, 0]); e[0]++; e[1] += area(m, arguments) / S; } return orig[m].apply(this, arguments); }; });
      let f = 0; const tick = () => { if (++f < n) requestAnimationFrame(tick); else { on = false; Object.keys(orig).forEach(m => delete g[m]); res(Object.entries(agg).map(([k, v]) => [k, v[0] / n, v[1] / n]).sort((a, b) => b[2] - a[2]).slice(0, 30)); } };
      requestAnimationFrame(tick); }), 60);
    console.log('    vẽ đè mỗi khung (số lệnh, số màn hình):\n      ' + od.map(([k, c, a]) => a.toFixed(2).padStart(6) + '  ' + c.toFixed(0).padStart(5) + '×  ' + k).join('\n      '));
    let tot = 0; od.forEach(x => tot += x[2]); console.log('    tổng (30 dòng đầu): ' + tot.toFixed(2) + ' màn hình/khung');
  }
  if (A.shot) { await page.evaluate(() => { try { window.__dbg('paused = true; realT = 1000;'); } catch (e) {} }); await sleep(400); await page.screenshot({ path: A.shot }); await page.evaluate(() => { try { window.__dbg('paused = false;'); } catch (e) {} }); }
  const cdp = await ctx.newCDPSession(page);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await sleep(A.settle != null ? +A.settle : 6000);   // chờ game tự thích nghi (độ nét, mức đồ hoạ) sau khi hạ CPU
  await cdp.send('Performance.enable');
  const pm = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const pdiff = (a, b, n) => { const d = k => b[k] - a[k]; return { layoutN: +(d('LayoutCount') / n).toFixed(2), styleN: +(d('RecalcStyleCount') / n).toFixed(2), layoutMs: +(d('LayoutDuration') * 1000 / n).toFixed(2), styleMs: +(d('RecalcStyleDuration') * 1000 / n).toFixed(2), scriptMs: +(d('ScriptDuration') * 1000 / n).toFixed(2), taskMs: +(d('TaskDuration') * 1000 / n).toFixed(2) }; };
  let m0 = await pm();
  if (A.trace) await browser.startTracing(page, { path: A.trace, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'blink', 'cc', 'gpu', 'disabled-by-default-v8.gc'] });
  if (profile && A.profIdle) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const z0 = await page.evaluate(() => { try { return window.__dbg('cam.z'); } catch (e) { return null; } });
  const idle = await fpsFor(page, MS);
  if (profile && A.profIdle) { const { profile: p } = await cdp.send('Profiler.stop'); console.log('    CPU khi ĐỨNG:\n      ' + topFns(p).join('\n      ')); }
  idle.z = z0;
  if (A.trace) await browser.stopTracing();
  let m1 = await pm(); idle.perf = pdiff(m0, m1, idle.fps * MS / 1000); m0 = m1;
  if (profile && A.profIdle) { /* đo profile lúc đứng */ }
  if (profile && !A.profIdle) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const [moving] = await Promise.all([fpsFor(page, MS), moveFor(page, v, MS - 400)]);
  m1 = await pm(); moving.perf = pdiff(m0, m1, moving.fps * MS / 1000);
  let top = null;
  if (A.diag) { await page.evaluate(() => { const P = window.__v78pM; P.diag = { t: {}, m: {} };
      const lab = e => e.nodeType === 1 ? (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '') + (e.parentElement && e.parentElement.id ? '<#' + e.parentElement.id : '')) : '#text<' + lab(e.parentElement);
      P.mo = new MutationObserver(l => l.forEach(r => { const k = r.type + ' ' + (r.attributeName || '') + ' ' + lab(r.target); P.diag.m[k] = (P.diag.m[k] || 0) + 1; }));
      P.mo.observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true }); });
    await sleep(MS);
    const d = await page.evaluate(() => { const P = window.__v78pM; P.mo.disconnect(); return P.diag; });
    console.log('    DOM đổi trong ' + MS / 1000 + ' s (đứng):\n      ' + Object.entries(d.m).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => n + '× ' + k).join('\n      '));
    console.log('    hẹn giờ (lần, tổng ms):\n      ' + Object.entries(d.t).sort((a, b) => b[1][1] - a[1][1]).slice(0, 20).map(([k, v]) => v[0] + '× ' + v[1].toFixed(1) + 'ms ' + k).join('\n      ')); }
  if (profile && !A.profIdle) { const { profile: p } = await cdp.send('Profiler.stop'); top = topFns(p); }
  moving.z = await page.evaluate(() => { try { return window.__dbg('cam.z'); } catch (e) { return null; } });
  await ctx.close();
  return { idle, moving, state, errors, top };
}
function topFns(p) {
  // self + inclusive (total) time per function; inclusive counts each function once per stack (no double count on recursion)
  const byId = new Map(p.nodes.map(n => [n.id, n])), parent = new Map();
  p.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
  const key = n => { const cf = n.callFrame; return `${cf.functionName || '(anon)'} ${(cf.url || '').split('/').slice(-1)[0]}:${cf.lineNumber + 1}`; };
  const self = new Map(), incl = new Map(); let total = 0;
  p.samples.forEach((id, i) => { const us = p.timeDeltas[i] || 0; total += us; const n = byId.get(id); const k = key(n); self.set(k, (self.get(k) || 0) + us);
    const seen = new Set(); for (let cur = id; cur != null; cur = parent.get(cur)) { const kk = key(byId.get(cur)); if (seen.has(kk)) continue; seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + us); } });
  const f = m => [...m].filter(([k]) => !/^\((root|program|idle|garbage collector)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, +(A.top || 30)).map(([k, us]) => `${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`);
  return ['-- tự thân (self):', ...f(self).slice(0, 15), '-- gồm cả hàm con (inclusive):', ...f(incl)];
}
(async () => {
  const views = (A.view || 'portrait').split(',');
  const scenes = A.scene === 'all' ? Object.keys(SCENES) : A.scene ? A.scene.split(',') : null;
  const list = scenes ? scenes.map(k => [k, SCENES[k]]) : [['tuy-chon', { at: A.at || SCENES['dem-baotuyet'].at, weather: A.weather || (A.at ? null : 'baotuyet') }]];
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const out = []; let fail = false;
  for (const vn of views) for (const [sn, sc] of list) {
    const v = VIEWS[vn], rs = [];
    for (let i = 0; i < RUNS; i++) { const r = await once(browser, v, sc, A.profile && i === 0);
      if (r.timeline) { console.log(`  ${vn}/${sn} lần ${i + 1} fps từng giây sau khi vào game (khung chậm >50ms trong ngoặc): ${r.timeline.join(' ')} · cuối: ${JSON.stringify(r.state)}`); continue; }
      rs.push(r);
      console.log(`  ${vn}/${sn} lần ${i + 1}: đứng ${r.idle.fps} fps (js ${r.idle.js} ms, chậm nhất ${r.idle.worstMs}) · đi ${r.moving.fps} fps (js ${r.moving.js} ms, chậm nhất ${r.moving.worstMs})` + (r.errors.length ? ' · LỖI ' + r.errors.join(' | ') : ''));
      console.log('    mỗi khung (đứng | đi):', JSON.stringify(r.idle.perf), '|', JSON.stringify(r.moving.perf));
      console.log('    zoom đứng/đi:', r.idle.z, r.moving.z);
      if (i === 0 && r.state) console.log('    trạng thái:', JSON.stringify(r.state));
      if (r.top) console.log('    CPU khi đi (self time):\n      ' + r.top.join('\n      ')); }
    if (!rs.length) continue;
    const m = k => ({ fps: med(rs.map(r => r[k].fps)), worstMs: med(rs.map(r => r[k].worstMs)), js: med(rs.map(r => r[k].js)) });
    const row = { view: vn, scene: sn, at: sc.at, weather: sc.weather, cpu: CPU, runs: RUNS, idle: m('idle'), moving: m('moving') };
    const bad = vn === 'portrait' && (Math.min(row.idle.fps, row.moving.fps) < BUDGET.fps || Math.max(row.idle.worstMs, row.moving.worstMs) > BUDGET.worstMs);
    row.pass = !bad; if (bad) fail = true; out.push(row);
    console.log(`${vn}/${sn} TRUNG VỊ: đứng ${row.idle.fps} fps / js ${row.idle.js} ms / chậm nhất ${row.idle.worstMs} ms · đi ${row.moving.fps} fps / js ${row.moving.js} ms / chậm nhất ${row.moving.worstMs} ms` + (A.budget && vn === 'portrait' ? (bad ? '  ❌ FAIL' : '  ✅ ĐẠT') : ''));
  }
  await browser.close();
  if (A.json) fs.writeFileSync(A.json, JSON.stringify(out, null, 2));
  if (A.budget) { console.log(fail ? `\nNGÂN SÁCH: FAIL — điện thoại dọc cần ≥ ${BUDGET.fps} fps và khung chậm nhất ≤ ${BUDGET.worstMs} ms (CPU ×${CPU}).` : '\nNGÂN SÁCH: ĐẠT'); process.exit(fail ? 1 : 0); }
})();
