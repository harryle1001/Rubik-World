// tools/do-lag.mjs — Đo "vào game có lag không" trên BẢN ĐÓNG GÓI (artifact) như người chơi thật: điện thoại tầm trung giả lập
// (Android 412×915 DPR 2,625, CPU chậm 4×, mạng 4G), KHÔNG khoá chất lượng (để bộ tự chỉnh chạy như thật).
// Chạy: node tools/do-lag.mjs --dir=<thư-mục build-artifact> [--cpu=4] [--net=4g|none] [--secs=30] [--json=file] [--pc] [--shot=file.png]
// In: thời gian tải (khung đầu, mở màn che), dung lượng, khựng lúc tải, rồi FPS/khung khựng/draw call/tam giác/texture/heap/GPU ms
// ở 3 chặng: đứng yên sau khi vào · đi bộ 21 s · quảng trường.
import { createRequire } from 'module';
import fs from 'fs'; import http from 'http'; import path from 'path';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const DIR = arg('dir'), CPU = +arg('cpu', 4), NETK = arg('net', '4g'), SECS = +arg('secs', 30), PC = process.argv.includes('--pc');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', wasm: 'application/wasm', ktx2: 'image/ktx2' };
let URL0 = arg('url');
let srv;
if (!URL0) {
  srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIR, p); if (!f.startsWith(path.resolve(DIR)) && !f.startsWith(DIR)) { r.writeHead(403); return r.end(); }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) { r.writeHead(404); return r.end(); }
      const h = { 'Content-Type': MIME[path.extname(f).slice(1)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' };
      const rg = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
      if (rg) { const a = +rg[1], b = rg[2] ? +rg[2] : st.size - 1; h['Content-Range'] = `bytes ${a}-${b}/${st.size}`; h['Content-Length'] = b - a + 1; r.writeHead(206, h); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
      r.writeHead(200, h); fs.createReadStream(f).pipe(r);
    });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
}
const browser = await chromium.launch({ args: launchArgs('--enable-precise-memory-info') });
const page = await browser.newPage(PC ? { viewport: { width: 1366, height: 768 } } : {
  viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A346E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
});
const errors = []; page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); }); page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(-90)); }); page.on('requestfailed', r => errors.push('hỏng: ' + r.url().slice(-90)));
const TMO = +arg('timeout', 240) * 1000, die = async (w, e) => { console.log('KHÔNG VÀO ĐƯỢC GAME (' + w + '): ' + e.message.split('\n')[0]); console.log(errors.slice(0, 30).join('\n')); if (arg('shot')) await page.screenshot({ path: arg('shot') }).catch(() => {}); await browser.close(); if (srv) srv.close(); process.exit(2); };
const cdp = await page.context().newCDPSession(page);
if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
const NET = { '4g': [85, 9e6], '3g': [150, 1.6e6] }[NETK];
if (NET) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: NET[0], downloadThroughput: NET[1] / 8, uploadThroughput: 0.75e6 / 8 }); }
await page.addInitScript(() => {
  try { performance.setResourceTimingBufferSize(4000); } catch (e) {}
  const L = window.__lt = { n: 0, sum: 0, max: 0 };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) { L.n++; L.sum += e.duration; L.max = Math.max(L.max, e.duration); } }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  // thời gian luồng chính bị chặn bởi GPU: chờ liên kết shader (getProgramParameter/getUniformLocation…) và readPixels; tách trước/sau khi mở màn che
  const G = window.__gl = { programs: 0, shPre: 0, shPost: 0, rdPre: 0, rdPost: 0, rdN: 0, worst: 0, who: {} }, post = () => !!(window.__island && __island.loading && !__island.loading.veil);
  const wrap = (name, pre, pst) => { const f = WebGL2RenderingContext.prototype[name]; WebGL2RenderingContext.prototype[name] = function () { const t = performance.now(), r = f.apply(this, arguments), d = performance.now() - t; if (d > 0.3) { G[post() ? pst : pre] += d; if (post()) G.worst = Math.max(G.worst, d); if (d > 8) { const st = (new Error().stack || '').split('\n').slice(2).map(l => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\//, '(')).filter(l => !/three\.module|three-vrm/.test(l)).slice(0, 3).join(' < ') || '(three)'; let sn = ''; try { if (arguments[0] instanceof WebGLProgram) { const src = this.getShaderSource(this.getAttachedShaders(arguments[0])[1]) || ''; sn = ' [' + ((/#define SHADER_TYPE (\w+)/.exec(src) || [])[1] || '') + ' ' + ((/#define SHADER_NAME (.+)/.exec(src) || [])[1] || '') + (/USE_SKINNING/.test(src) ? ' skin' : '') + (/USE_INSTANCING/.test(src) ? ' inst' : '') + (/#define USE_SHADOWMAP/.test(src) ? ' shadow' : '') + ' L' + src.length + ']'; } } catch (e) {} const k = (post() ? 'SAU ' : 'trước ') + name + sn + ' ' + st; G.who[k] = (G.who[k] || 0) + d; } } return r; }; };
  for (const n of ['getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getAttribLocation', 'useProgram']) wrap(n, 'shPre', 'shPost');
  wrap('readPixels', 'rdPre', 'rdPost'); const lp = WebGL2RenderingContext.prototype.linkProgram; WebGL2RenderingContext.prototype.linkProgram = function (p) { G.programs++; try { const sh = this.getAttachedShaders(p); (G.srcs ||= []).push({ post: post(), st: post() ? (new Error().stack || '').split('\n').slice(2).map(l => (/at (\S+)/.exec(l) || [])[1] || '').filter(n => n && !/^(http|new$|WebGL|getProgram|setProgram|acquire)/.test(n)).slice(0, 7).join('<') : '', v: this.getShaderSource(sh[0]), f: this.getShaderSource(sh[1]) }); } catch (e) {} return lp.call(this, p); };
  const F = window.__fr = { on: false, d: [], last: 0 };
  const loop = t => { if (F.on) { if (F.last) F.d.push(t - F.last); F.last = t; } else F.last = 0; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {}
});
const PROF = process.argv.includes('--prof-load'); if (PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
const t0 = Date.now();
await page.goto(URL0, { waitUntil: 'commit', timeout: 120000 });
await page.waitForFunction(() => window.__island, null, { timeout: TMO }).catch(e => die('khung đầu', e)); const tFirst = (Date.now() - t0) / 1000;
await page.waitForFunction(() => __island.school && __island.school.ready, null, { timeout: TMO }).catch(e => die('trường', e)); const tSchool = (Date.now() - t0) / 1000;
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 20000 }).catch(() => {});
await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: TMO }).catch(e => die('màn che', e)); const tPlay = (Date.now() - t0) / 1000;
const net = await page.evaluate(() => { let t = 0, d = 0, n = 0; const big = []; for (const e of performance.getEntriesByType('resource')) { t += e.transferSize || 0; d += e.decodedBodySize || 0; n++; big.push([Math.round((e.transferSize || e.decodedBodySize || 0) / 1024), e.name.split('/').slice(-2).join('/')]); } big.sort((a, b) => b[0] - a[0]); return { files: n, transferMB: +(t / 1048576).toFixed(1), decodedMB: +(d / 1048576).toFixed(1), top: big.slice(0, 12), lt: { ...__lt } }; });
const out = { cpu: CPU, net: NETK, pc: PC, load: { firstFrameS: tFirst, schoolReadyS: tSchool, playableS: tPlay, files: net.files, transferMB: net.transferMB, decodedMB: net.decodedMB, longTasks: net.lt.n, longTaskSumS: +(net.lt.sum / 1000).toFixed(1), longTaskMaxMs: Math.round(net.lt.max) }, top: net.top, stages: [] };
console.log('TẢI', JSON.stringify(out.load)); console.log('FILE TO NHẤT (KB)', JSON.stringify(net.top));
// bọc post.render: draw call, tam giác, CPU ms/khung, GPU ms (EXT_disjoint_timer_query_webgl2 nếu có)
await page.evaluate(() => {
  const c = __island, P = window.__pm = { n: 0, calls: 0, tris: 0, ms: 0, gpu: 0, gn: 0 }; c.renderer.info.autoReset = false;
  const gl = c.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let q = null, pend = [];
  const r = c.post.render; c.post.render = function () {
    c.renderer.info.reset(); const s = performance.now();
    if (ext && !q) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    r.call(this);
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); pend.push(q); q = null; }
    for (let i = pend.length - 1; i >= 0; i--) if (gl.getQueryParameter(pend[i], gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { P.gpu += gl.getQueryParameter(pend[i], gl.QUERY_RESULT) / 1e6; P.gn++; } gl.deleteQuery(pend[i]); pend.splice(i, 1); }
    P.ms += performance.now() - s; P.n++; P.calls += c.renderer.info.render.calls; P.tris += c.renderer.info.render.triangles;
  };
});
async function stage(name, secs) {
  await page.evaluate(() => { Object.assign(__pm, { n: 0, calls: 0, tris: 0, ms: 0, gpu: 0, gn: 0 }); __fr.d.length = 0; __fr.on = true; });
  const pm = async () => { try { await cdp.send('Performance.enable'); return Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); } catch (e) { return null; } }, pm0 = await pm();
  await page.waitForTimeout(secs * 1000);
  const pm1 = await pm();
  const m = await page.evaluate(() => {
    __fr.on = false; const d = __fr.d.slice().sort((a, b) => a - b), n = d.length || 1, sum = d.reduce((s, v) => s + v, 0), c = __island, P = __pm, pn = P.n || 1;
    const seen = new Set(); let texMB = 0, texN = 0, big = [];
    c.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k]; if (t && t.isTexture && !seen.has(t.uuid)) { seen.add(t.uuid); const im = t.image; if (im && im.width) { const mb = im.width * im.height * 4 * (t.generateMipmaps ? 1.333 : 1) / 1048576; texMB += mb; texN++; big.push([+mb.toFixed(1), im.width + 'x' + im.height, (t.name || o.name || k).slice(0, 30)]); } } } });
    big.sort((a, b) => b[0] - a[0]);
    const g = c.renderer.getContext(), Q = c.quality || {};
    return { fps: +(1000 * n / sum).toFixed(1), p50: +d[n >> 1].toFixed(1), p95: +d[Math.floor(n * 0.95)].toFixed(1), p99: +d[Math.floor(n * 0.99)].toFixed(1), maxMs: Math.round(d[n - 1]), jankPct: +(100 * d.filter(v => v > 50).length / n).toFixed(1),
      calls: Math.round(P.calls / pn), tris: Math.round(P.tris / pn), renderMs: +(P.ms / pn).toFixed(1), gpuMs: P.gn ? +(P.gpu / P.gn).toFixed(2) : null,
      level: c.qualityLevel, pr: +c.renderer.getPixelRatio().toFixed(2), buf: g.drawingBufferWidth + 'x' + g.drawingBufferHeight, fpsGame: c.fps,
      geo: c.renderer.info.memory.geometries, tex: c.renderer.info.memory.textures, programs: c.renderer.info.programs.length, texMB: Math.round(texMB), texN, texTop: big.slice(0, 8),
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, objs: (() => { let n = 0, v = 0; c.scene.traverse(o => { n++; if (o.visible && o.isMesh) v++; }); return n + '/' + v; })() };
  });
  if (pm0 && pm1) { const fN = Math.max(1, m.fps * secs), d = k => +(1000 * (pm1[k] - pm0[k]) / fN).toFixed(1); m.main = { task: d('TaskDuration'), script: d('ScriptDuration'), layout: d('LayoutDuration'), style: d('RecalcStyleDuration'), layouts: +((pm1.LayoutCount - pm0.LayoutCount) / fN).toFixed(2), styles: +((pm1.RecalcStyleCount - pm0.RecalcStyleCount) / fN).toFixed(2) }; }   // ms luồng chính mỗi khung
  m.name = name; out.stages.push(m); m.gl = await page.evaluate(() => { const g = __gl, r = { programs: g.programs, shaderWaitPreMs: Math.round(g.shPre), shaderWaitPostMs: Math.round(g.shPost), readPixPreMs: Math.round(g.rdPre), readPixPostMs: Math.round(g.rdPost), worstMs: Math.round(g.worst) }; return r; });
  const { texTop, ...row } = m; console.log(name, JSON.stringify(row)); if (out.stages.length === 1) console.log('TEXTURE TO NHẤT (MB)', JSON.stringify(texTop));
}
const pk = () => page.evaluate(() => __island.renderer.info.programs.map(p => p.id + '|' + p.name + '|' + p.cacheKey.replace(/\s+/g, ' ').slice(0, 150)));
const pg0 = process.argv.includes('--stacks') ? await pk() : null;
await stage('vua-vao', 8);
// --boot-list=<file>: ghi tên model được gọi từ lúc mở trang tới hết 8 s đầu trong game → scripts/build-artifact.sh xếp chúng vào gói tải đầu
if (arg('boot-list')) { const L = await page.evaluate(() => [...new Set(globalThis.__packLog || [])]); if (L.length) { fs.writeFileSync(arg('boot-list'), '# Model cần ngay lúc vào game (tự sinh: node tools/do-lag.mjs --dir=<gói> --boot-list=<file này>). Mỗi dòng một tên trong assets/models, không đuôi .glb\n' + L.join('\n') + '\n'); console.log('BOOT LIST', L.length, 'model →', arg('boot-list')); } }
if (pg0) console.log('SHADER SAU KHI VÀO KHÁC GÌ BẢN TRƯỚC\n' + (await page.evaluate(() => { const S = __gl.srcs || [], pre = S.filter(x => !x.post), out = [];
  for (const x of S.filter(x => x.post)) { const nm = ((/#define SHADER_TYPE (\w+)/.exec(x.f) || [])[1] || '?') + ' ' + ((/#define SHADER_NAME (.+)/.exec(x.f) || [])[1] || ''); let best = null, bd = 1e9;
    const A = x.v.split('\n').concat(x.f.split('\n')); for (const y of pre) { if (Math.abs(y.f.length - x.f.length) + Math.abs(y.v.length - x.v.length) > 400) continue; const Bs = new Set(y.v.split('\n').concat(y.f.split('\n'))); const d = A.filter(l => !Bs.has(l)); if (d.length < bd) { bd = d.length; best = d; } }
    out.push('   ' + nm + ' L' + x.f.length + ' [' + x.st + ']: ' + (best ? (best.length ? best.slice(0, 5).map(l => l.trim().slice(0, 110)).join(' ¦ ') : 'GIỐNG HỆT (chỉ khác thứ tự/khoá cache)') : 'không có bản gần giống')); }
  return out.join('\n'); })));
if (pg0) { const had = new Set(pg0.map(l => l.split('|')[0])), now = await pk(); console.log('SHADER MỚI SAU KHI VÀO GAME (' + pg0.length + ' → ' + now.length + ')\n' + now.filter(l => !had.has(l.split('|')[0])).map(l => '   ' + l).join('\n')); }
if (PROF) {   // hồ sơ CPU từ lúc mở trang tới 8 s sau khi vào game: theo hàm (tự thân) và theo file
  const { profile } = await cdp.send('Profiler.stop'); const self = {}, file = {}, dtv = profile.timeDeltas, idn = new Map(profile.nodes.map(n => [n.id, n]));
  profile.samples.forEach((id, i) => { const f = idn.get(id).callFrame, u = f.url.split('/').slice(-2).join('/') || '(gốc)', k = (f.functionName || '(anon)') + ' ' + u + ':' + f.lineNumber, v = (dtv[i] || 0) / 1000; self[k] = (self[k] || 0) + v; file[u] = (file[u] || 0) + v; });
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => '   ' + Math.round(v) + ' ' + k).join('\n');
  console.log('CPU LÚC TẢI theo hàm (ms)\n' + top(self, 45)); console.log('CPU LÚC TẢI theo file (ms)\n' + top(file, 40));
}
await stage('dung-yen', SECS);
if (process.argv.includes('--stacks')) console.log('AI CHẶN LUỒNG CHÍNH (ms)\n' + (await page.evaluate(() => Object.entries(__gl.who).sort((a, b) => b[1] - a[1]).slice(0, 28).map(([k, v]) => '   ' + Math.round(v) + ' ' + k.slice(0, 330)))).join('\n'));

if (process.argv.includes('--diag')) {
  // tam giác theo nhóm (vật đang hiện, chưa tính cắt khung nhìn) + phần của pass bóng + hồ sơ CPU 6 s
  const d = await page.evaluate(async () => {
    const c = __island, by = {}; let total = 0, sk = 0, skN = 0;
    const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    c.scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !vis(o)) return; const g = o.geometry; if (!g) return; let n = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3; if (g.drawRange.count !== Infinity) n = Math.min(n, g.drawRange.count / 3); if (o.isInstancedMesh) n *= o.count; if (o.isSkinnedMesh) { sk += n; skN++; }
      let top = o; while (top.parent && top.parent !== c.scene) top = top.parent; const k = (top.name || top.type) + ' > ' + (o.name || o.type) + (o.isInstancedMesh ? ' ×' + o.count : '') + (o.castShadow ? ' [bóng]' : ''); by[k] = (by[k] || 0) + n; total += n; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [Math.round(v / 1000) + 'k', k.slice(0, 90)]);
    const one = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(c.renderer.info.render.triangles))));
    const withS = await one(); const en = c.renderer.shadowMap.enabled; c.sky.sun.castShadow = false; await one(); const noS = await one(); c.sky.sun.castShadow = true;
    return { totalK: Math.round(total / 1000), skinnedK: Math.round(sk / 1000), skinnedN: skN, frameTris: withS, frameTrisNoShadow: noS, shadowEnabled: en, top };
  });
  console.log('TAM GIÁC', JSON.stringify({ ...d, top: undefined })); for (const r of d.top) console.log('  ', r[0], r[1]);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); await page.waitForTimeout(6000);
  const { profile } = await cdp.send('Profiler.stop'); const self = {}; const dtv = profile.timeDeltas, idn = new Map(profile.nodes.map(n => [n.id, n]));
  profile.samples.forEach((id, i) => { const n = idn.get(id), f = n.callFrame, k = (f.functionName || '(anon)') + ' ' + f.url.split('/').slice(-2).join('/') + ':' + f.lineNumber; self[k] = (self[k] || 0) + (dtv[i] || 0) / 1000; });
  const tot = Object.values(self).reduce((a, b) => a + b, 0);
  { const par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id); const inc = {}, fil = {};   // gộp cả hàm con: ai (hàm của game) gánh bao nhiêu
    profile.samples.forEach((id, i) => { const v = (dtv[i] || 0) / 1000, seen = new Set(); const f0 = idn.get(id).callFrame, u0 = f0.url.split('/').slice(-2).join('/') || '(gốc)'; fil[u0] = (fil[u0] || 0) + v;
      for (let x = id; x; x = par.get(x)) { const f = idn.get(x).callFrame; if (!/\/js\//.test(f.url)) continue; const k = (f.functionName || '(anon)') + ' ' + f.url.split('/').slice(-2).join('/') + ':' + f.lineNumber; if (seen.has(k)) continue; seen.add(k); inc[k] = (inc[k] || 0) + v; } });
    console.log('CPU 6 s theo file (tự thân)'); for (const [k, v] of Object.entries(fil).sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log('  ', Math.round(v), k);
    console.log('CPU 6 s GỘP hàm con (hàm của game)'); for (const [k, v] of Object.entries(inc).sort((a, b) => b[1] - a[1]).slice(0, 70)) console.log('  ', Math.round(v), k); }
  console.log('CPU 6 s (ms tự thân, tổng ' + Math.round(tot) + ')'); for (const [k, v] of Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 32)) console.log('  ', Math.round(v), k);
}
if (arg('eval')) { console.log('EVAL', JSON.stringify(await page.evaluate(fs.readFileSync(arg('eval'), 'utf8')), null, 1)); if (arg('shot')) await page.screenshot({ path: arg('shot') }); await browser.close(); if (srv) srv.close(); process.exit(0); }   // thí nghiệm: chạy 1 file JS trong trang rồi thoát
// đi bộ: giữ phím W + xoay camera nhẹ
await page.evaluate(() => { window.__wk = setInterval(() => { const p = __island.player; if (p.cam) p.cam.yaw += 0.01; }, 50); });
await page.keyboard.down('KeyW'); await stage('di-bo', 21); await page.keyboard.up('KeyW'); await page.evaluate(() => clearInterval(__wk));
await page.evaluate(async () => { const p = await import('./js/island/sample/plaza.js'); __island.player.teleport(p.PLAZA.x, p.PLAZA.z); __island.player.snapCamera && __island.player.snapCamera(); }).catch(e => errors.push('teleport: ' + e.message));
await page.waitForTimeout(3000); await stage('quang-truong', 13);
if (arg('shot')) await page.screenshot({ path: arg('shot') });
const mem = await cdp.send('Performance.getMetrics').catch(() => null);
out.errors = errors.slice(0, 20); console.log(errors.length ? 'LỖI CONSOLE (' + errors.length + '):\n' + errors.slice(0, 8).join('\n') : 'Không lỗi console');
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out, null, 1));
await browser.close(); if (srv) srv.close();
