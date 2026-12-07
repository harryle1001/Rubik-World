// tools/perf-gate.mjs — Cổng hiệu năng tự động (chặn thụt lùi trước khi gộp).
// Đo cùng điều kiện cả --base=<nhánh/cổng> và --head=<nhánh/cổng> ở 12 điểm × 2 khổ (desk 1280×720, port 390×844 CPU 4×):
//   FPS · p95/p99 thời gian khung (ms) · draw call · tris · heap JS (MB) · texture GPU (MB).
// Thoát mã 1 nếu bản head tệ hơn base > 10 % (hoặc --threshold=N) ở bất kỳ điểm nào; in bảng + ghi JSON.
//
// Dùng:
//   node tools/perf-gate.mjs --base=claude/elegant-archimedes-mdknl3 --head=gop/tong-0712
//   node tools/perf-gate.mjs --base=3687 --head=3688 --json=docs/perf/gate-latest.json
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boot } from './lib/boot.mjs';
import { USE_SWIFTSHADER } from './lib/launch-args.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const arg = k => {
  const f = argv.find(a => a.startsWith(`--${k}=`));
  return f ? f.slice(k.length + 3) : null;
};

const BASE_SPEC = arg('base');
const HEAD_SPEC = arg('head');
if (!BASE_SPEC || !HEAD_SPEC) {
  console.error('Dùng: node tools/perf-gate.mjs --base=<nhánh|cổng|url> --head=<nhánh|cổng|url> [--json=đường/dẫn.json] [--threshold=10] [--only=cong,B] [--sample-ms=3000]');
  process.exit(64);
}

const THRESHOLD = Number(arg('threshold') ?? 10);
const SAMPLE_MS = Number(arg('sample-ms') ?? 2000);
const MAX_SAMPLE_MS = Math.max(SAMPLE_MS + 6000, 9000);
const MIN_FRAMES = Number(arg('min-frames') ?? 8);
const ONLY = arg('only') ? arg('only').split(',').map(s => s.trim()).filter(Boolean) : null;
const JSON_OUT = path.resolve(ROOT, arg('json') || 'docs/perf/gate-latest.json');
const MARKS_PATH = path.resolve(ROOT, arg('marks') || 'docs/shots/unify/walk-bot.json');

const activeCleanups = new Set();
let cleaningUp = false;
async function cleanupAllAndExit(code) {
  if (cleaningUp) return;
  cleaningUp = true;
  for (const fn of [...activeCleanups]) {
    try { await fn(); } catch {}
  }
  process.exit(code);
}
process.on('SIGINT', () => { cleanupAllAndExit(130); });
process.on('SIGTERM', () => { cleanupAllAndExit(143); });

// 12 điểm cố định lấy toạ độ từ walk-bot.json (cùng nguồn với tools/unify-shots.mjs).
const GATE_SPOTS = [
  { key: 'cong',      label: 'Cổng',         id: 'spawn',                fallback: [-65.6, 9],      lazy: false },
  { key: 'quang-trg', label: 'Quảng trường', id: 'plaza',                fallback: [-88.6, 9],      lazy: false },
  { key: 'B',         label: 'B',            id: 'B',                    fallback: [0, -223],       lazy: false },
  { key: 'C',         label: 'C',            id: 'C',                    fallback: [157.7, -157.7], lazy: false },
  { key: 'hoc-vien',  label: 'Học viện',     id: 'acad-castle',          fallback: [-811.8, -805.8],lazy: true },
  { key: 'lang',      label: 'Làng',         id: 'reg:village',          fallback: [-660, 140],     lazy: true },
  { key: 'thien',     label: 'Thiền',        id: 'zen',                  fallback: [-157.7, -157.7],lazy: false },
  { key: 'dinh-menh', label: 'Định mệnh',    id: 'destiny',              fallback: [-180, -280],    lazy: false },
  { key: 'hai-dang',  label: 'Hải đăng',     id: 'mp:Hải đăng Mũi Sóng', fallback: [-363.4, 396.7], lazy: true },
  { key: 'lang-chai', label: 'Làng chài',    id: 'mp:Làng chài Vịnh Én', fallback: [230.6, 97.9],   lazy: false },
  { key: 'san-bay',   label: 'Sân bay',      id: 'K',                    fallback: [157.7, 157.7],  lazy: false },
  { key: 'ga',        label: 'Ga',           id: 'trainA',               fallback: [-234, -108.6],  lazy: false },
];

const VIEWPORTS = [
  { mode: 'desk', label: 'desk 1280×720',       mobile: false, w: 1280, h: 720, cpuThrottle: 1 },
  { mode: 'port', label: 'port 390×844 CPU 4×', mobile: true,  w: 390,  h: 844, cpuThrottle: 4 },
];

function loadSpots() {
  let rows = [];
  try {
    rows = JSON.parse(fs.readFileSync(MARKS_PATH, 'utf8')).rows || [];
  } catch (e) {
    console.warn(`[perf-gate] Không đọc được ${MARKS_PATH}, dùng toạ độ dự phòng: ${e.message}`);
  }
  const byId = new Map(rows.map(r => [r.id, r]));
  const all = GATE_SPOTS.map(s => {
    const m = byId.get(s.id);
    return {
      key: s.key,
      label: s.label,
      id: s.id,
      x: m && Number.isFinite(m.x) ? m.x : s.fallback[0],
      z: m && Number.isFinite(m.z) ? m.z : s.fallback[1],
      lazy: s.lazy,
    };
  });
  if (!ONLY) return all;
  return all.filter(s => ONLY.includes(s.key) || ONLY.includes(s.id) || ONLY.includes(s.label));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function isPortFree(port) {
  return new Promise(resolve => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', () => resolve(false));
    srv.listen(port, () => srv.close(() => resolve(true)));
  });
}

async function findFreePort(start = 3687) {
  for (let p = start; p < start + 80; p++) {
    if (await isPortFree(p)) return p;
  }
  throw new Error(`Không tìm được cổng trống từ ${start}`);
}

function waitHttpOk(url, timeoutMs = 30000) {
  const t0 = Date.now();
  return new Promise((resolve, reject) => {
    const probe = () => {
      if (Date.now() - t0 > timeoutMs) return reject(new Error(`Server không phản hồi sau ${timeoutMs} ms: ${url}`));
      const req = http.get(url, res => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) return resolve();
        setTimeout(probe, 250);
      });
      req.on('error', () => setTimeout(probe, 250));
      req.setTimeout(2000, () => { req.destroy(); setTimeout(probe, 250); });
    };
    probe();
  });
}

function killProc(proc) {
  if (!proc || proc.exitCode !== null) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {}
}

function normalizeUrl(raw) {
  const u = new URL(raw);
  if (u.pathname === '/' || u.pathname === '') u.pathname = '/ocean.html';
  return u.toString();
}

function validateGitRef(ref) {
  let sha;
  try {
    sha = execFileSync('git', ['-C', ROOT, 'rev-parse', '--verify', `${ref}^{commit}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    throw new Error(`Không tìm thấy nhánh/commit git "${ref}" trong ${ROOT}`);
  }
  for (const reqFile of ['server/index.js', 'client/ocean.html']) {
    try {
      execFileSync('git', ['-C', ROOT, 'cat-file', '-e', `${sha}:${reqFile}`], { stdio: 'ignore' });
    } catch {
      throw new Error(`Nhánh/commit "${ref}" (${sha.slice(0, 8)}) thiếu ${reqFile} — không thể khởi chạy Đảo Rubik 3D (gợi ý: dùng nhánh gốc phát triển như claude/elegant-archimedes-mdknl3 hoặc số cổng).`);
    }
  }
  return sha;
}

/**
 * Chuẩn bị đối tượng cần đo (worktree tạm + server riêng nếu là nhánh git, hoặc nối thẳng URL/cổng).
 */
async function acquireTarget(role, spec, portHint) {
  if (/^https?:\/\//i.test(spec)) {
    const url = normalizeUrl(spec);
    await waitHttpOk(url, 5000);
    return { role, spec, kind: 'url', url, commit: null, cleanup: async () => {} };
  }
  if (/^:?\d+$/.test(spec)) {
    const port = Number(spec.replace(':', ''));
    const url = `http://localhost:${port}/ocean.html`;
    await waitHttpOk(url, 5000);
    return { role, spec, kind: 'port', url, commit: null, cleanup: async () => {} };
  }

  const sha = validateGitRef(spec);
  const wtDir = path.join(os.tmpdir(), `rw-perf-gate-${role}-${process.pid}-${Date.now()}`);
  const port = await findFreePort(portHint);
  let proc = null;

  const cleanup = async () => {
    activeCleanups.delete(cleanup);
    killProc(proc);
    proc = null;
    await sleep(300);
    // Gỡ junction node_modules và thư mục dữ liệu tạm trước khi remove worktree để không sót thư mục rỗng trên Windows
    try {
      const nm = path.join(wtDir, 'node_modules');
      if (fs.existsSync(nm)) fs.rmdirSync(nm);
    } catch {}
    try { fs.rmSync(path.join(wtDir, '.tmp-gate-data'), { recursive: true, force: true }); } catch {}
    try {
      execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', wtDir], { stdio: 'ignore' });
    } catch {
      try { fs.rmSync(wtDir, { recursive: true, force: true }); } catch {}
      try { execFileSync('git', ['-C', ROOT, 'worktree', 'prune'], { stdio: 'ignore' }); } catch {}
    }
  };
  activeCleanups.add(cleanup);

  try {
    console.log(`[perf-gate] Tạo worktree tạm cho ${role}=${spec} (${sha.slice(0, 8)})...`);
    execFileSync('git', ['-C', ROOT, 'worktree', 'add', '--detach', wtDir, sha], { stdio: 'pipe' });
    const nmSrc = path.join(ROOT, 'node_modules');
    const nmDst = path.join(wtDir, 'node_modules');
    if (fs.existsSync(nmSrc) && !fs.existsSync(nmDst)) {
      fs.symlinkSync(nmSrc, nmDst, 'junction');
    }

    const logChunks = [];
    proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
      cwd: wtDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PORT: String(port), DATA_DIR: path.join(wtDir, '.tmp-gate-data') },
    });
    proc.stdout.on('data', d => logChunks.push(d.toString()));
    proc.stderr.on('data', d => logChunks.push(d.toString()));

    const earlyExit = new Promise((_, rej) => {
      proc.once('exit', code => rej(new Error(`Server ${role} thoát sớm (mã ${code}): ${logChunks.join('').slice(-400)}`)));
    });
    const baseUrl = `http://localhost:${port}/ocean.html`;
    await Promise.race([waitHttpOk(baseUrl, 30000), earlyExit]);
    console.log(`[perf-gate] Server ${role} sẵn sàng tại :${port} (${sha.slice(0, 8)})`);
    return { role, spec, kind: 'git', commit: sha, port, url: baseUrl, cleanup };
  } catch (err) {
    await cleanup();
    throw err;
  }
}

// Hook đếm byte texture WebGL2 trực tiếp ngay từ khi trang tải (cùng cơ chế với tools/perf-gpu.mjs).
const initGpuMemHook = () => {
  if (window.top !== window) return;
  const G = window.__gmem = {
    tex: new Map(),
    sum() { let t = 0; for (const v of this.tex.values()) t += v; return { tex: t }; },
  };
  const P = WebGL2RenderingContext.prototype;
  const bound = new WeakMap();
  const curTex = gl => bound.get(gl) || {};
  const BPP = t => ({ 0x1401: 4, 0x1406: 16, 0x140b: 8, 0x8d61: 8 })[t] || 4;
  const IFMT = f => ({ 0x8058: 4, 0x881a: 8, 0x8814: 16, 0x822e: 4, 0x8230: 8, 0x8229: 1, 0x822b: 2, 0x81a6: 3, 0x88f0: 4, 0x8cac: 4, 0x8c43: 4, 0x8051: 3 })[f] || 4;
  const ob = P.bindTexture;
  P.bindTexture = function (t, x) { const b = bound.get(this) || {}; b[t] = x; bound.set(this, b); return ob.call(this, t, x); };
  const ad = (gl, target, w, h, d, bpp, lv) => {
    const x = curTex(gl)[target === 0x8513 || (target >= 0x8515 && target <= 0x851a) ? 0x8513 : target];
    if (!x) return;
    const k = x.__k || (x.__k = {});
    k[target + ':' + lv] = w * h * d * bpp;
    let s = 0;
    for (const q in k) s += k[q];
    G.tex.set(x, s);
  };
  const ti = P.texImage2D;
  P.texImage2D = function (t, lv, ifmt, a, b, c, d, e) {
    let w, h, ty;
    if (arguments.length >= 8) { w = a; h = b; ty = e; }
    else { const src = c; w = (src && (src.width || src.videoWidth)) || 0; h = (src && (src.height || src.videoHeight)) || 0; ty = b; }
    ad(this, t, w, h, 1, IFMT(ifmt) || BPP(ty), lv);
    return ti.apply(this, arguments);
  };
  const ts = P.texStorage2D;
  P.texStorage2D = function (t, lv, ifmt, w, h) {
    let s = 0;
    for (let i = 0; i < lv; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i);
    ad(this, t, s, 1, t === 0x8513 ? 6 : 1, IFMT(ifmt), 'st');
    return ts.apply(this, arguments);
  };
  const t3 = P.texImage3D;
  P.texImage3D = function (t, lv, ifmt, w, h, d) { ad(this, t, w, h, d, IFMT(ifmt), lv); return t3.apply(this, arguments); };
  const ct = P.compressedTexImage2D;
  P.compressedTexImage2D = function (t, lv, f, w, h, b, data) { ad(this, t, (data && data.byteLength) || w * h, 1, 1, 1, lv); return ct.apply(this, arguments); };
  const dt = P.deleteTexture;
  P.deleteTexture = function (x) { G.tex.delete(x); return dt.call(this, x); };
};

async function measureViewport(target, vp, spots) {
  console.log(`[perf-gate] Đo ${target.role} (${target.spec}) — ${vp.label}...`);
  const { browser, page, errors } = await boot({
    mobile: vp.mobile,
    w: vp.w,
    h: vp.h,
    hour: 13,
    url: target.url,
    args: ['--js-flags=--expose-gc'],
    init: initGpuMemHook,
    verbose: true,
  });

  const rows = [];
  try {
    // Chờ warm-up shader xong (tối đa 15s) + khoá mức chất lượng đồng nhất (0 desk, 1 mobile) trước khi đo
    await page.waitForFunction(() => !!__island.warmed, null, { timeout: 15000 }).catch(() => {});
    await page.evaluate(isMob => {
      const c = __island;
      if (c.setQuality) c.setQuality(isMob ? 1 : 0, true);
      if (c.sky && c.sky.state) c.sky.state.lock = 13;
    }, vp.mobile);
    // Đợi shader/shadowMap biên dịch lại xong sau setQuality trước khi đo điểm đầu tiên
    await page.waitForTimeout(1500);

    if (vp.cpuThrottle > 1) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: vp.cpuThrottle });
    }

    // Bọc post.render để đo đồng bộ FPS, p95/p99, draw call, tris chỉ trên khung ĐÃ VẼ THẬT (tránh đếm rAF rỗng khi đang che màn)
    await page.evaluate(() => {
      const c = __island, R = c.renderer;
      R.info.autoReset = false;
      const G = window.__pgate = { on: false, frames: [], calls: 0, tris: 0, rn: 0, last: 0 };
      const origRender = c.post.render.bind(c.post);
      c.post.render = function (...a) {
        R.info.reset();
        const out = origRender(...a);
        if (G.on) {
          const now = performance.now();
          if (G.last > 0) G.frames.push(now - G.last);
          G.last = now;
          G.rn++;
          G.calls += R.info.render.calls;
          G.tris += R.info.render.triangles;
        }
        return out;
      };
    });

    const calm = () => page.evaluate(() => {
      const c = __island, p = c.player;
      for (const b of document.querySelectorAll('[data-s], #stSay button.nx')) { try { b.click(); } catch {} }
      document.body.classList.remove('st-cut');
      if (c.worldMap && c.worldMap.open && c.worldMap.toggle) c.worldMap.toggle();
      c.freeCam = false;
      p.frozen = false;
    });

    for (const spot of spots) {
      await calm();
      await page.evaluate(([x, z]) => {
        const c = __island, p = c.player;
        p.vehicle = null;
        p.teleport(x, z);
        p.cam.yaw = 0.3;
        p.cam.pitch = 0.25;
        p.cam.dist = 11;
        if (p.snapCamera) p.snapCamera();
      }, [spot.x, spot.z]);

      // Chờ qua ngưỡng warmT (1.618s) và chờ vùng lười tải + màn chuyển feel.js mở hẳn trước khi lấy mẫu
      await page.waitForTimeout(spot.lazy ? 2500 : 1800);
      await page.waitForFunction(
        () => !__island.zoneBusy && !__island.veiled && !(__island.loading && __island.loading.veil) && !(__island.worldMap && __island.worldMap.open),
        null,
        { timeout: spot.lazy ? 45000 : 18000 },
      ).catch(() => {});
      await calm();
      await page.waitForTimeout(400);

      // Dọn GC rồi bắt đầu lấy mẫu khung trong 1 lượt chờ duy nhất (giảm nghẽn round-trip)
      await page.evaluate(() => {
        if (window.gc) window.gc();
        const G = window.__pgate;
        G.frames.length = 0;
        G.calls = 0;
        G.tris = 0;
        G.rn = 0;
        G.last = 0;
        G.t0 = performance.now();
        G.on = true;
      });

      await page.waitForFunction(
        ([minF, minMs]) => {
          const G = window.__pgate;
          return G.rn >= minF + 1 && G.frames.length >= minF && (performance.now() - G.t0) >= minMs;
        },
        [MIN_FRAMES, SAMPLE_MS],
        { timeout: MAX_SAMPLE_MS },
      ).catch(async () => {
        // Nếu khung quá chậm chưa đủ mẫu, chờ thêm tối đa 8s để có ít nhất 2 khung vẽ đo được khoảng thời gian khung
        await page.waitForFunction(() => window.__pgate.frames.length >= 2, null, { timeout: 8000 }).catch(() => {});
      });

      const m = await page.evaluate(() => {
        const G = window.__pgate;
        G.on = false;
        if (window.gc) window.gc();
        const c = __island;
        const f = G.frames.slice();
        const sorted = [...f].sort((a, b) => a - b);
        const pct = q => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0;
        const sumMs = f.reduce((a, b) => a + b, 0);
        const fps = sumMs > 0 ? (f.length * 1000) / sumMs : 0;
        const rn = G.rn;
        const unrendered = rn === 0;
        const texBytes = window.__gmem ? window.__gmem.sum().tex : 0;
        const heapMB = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0;
        return {
          rn,
          frames: f.length,
          unrendered,
          fps: +fps.toFixed(1),
          p95: +pct(0.95).toFixed(1),
          p99: +pct(0.99).toFixed(1),
          calls: rn > 0 ? Math.round(G.calls / rn) : 0,
          tris: rn > 0 ? Math.round(G.tris / rn) : 0,
          heapMB: +heapMB.toFixed(1),
          texMB: +(texBytes / 1048576).toFixed(2),
          texCount: c.renderer.info.memory.textures,
        };
      });

      rows.push({ key: spot.key, label: spot.label, id: spot.id, mode: vp.mode, ...m });
      console.log(`  [${target.role} · ${vp.mode}] ${spot.label.padEnd(13)} FPS=${m.fps} p95=${m.p95}ms p99=${m.p99}ms calls=${m.calls} tris=${m.tris} heap=${m.heapMB}MB tex=${m.texMB}MB (${m.frames}fr/${m.rn}rn${m.unrendered ? ' UNRENDERED' : ''})`);
    }
  } finally {
    await browser.close();
  }
  return { mode: vp.mode, rows, errors: errors.slice(0, 20) };
}

function pctChange(baseVal, headVal, higherIsBetter) {
  if (!Number.isFinite(baseVal) || baseVal <= 0) return { pct: 0, worsePct: 0 };
  const pct = ((headVal - baseVal) / baseVal) * 100;
  const worsePct = higherIsBetter ? -pct : pct;
  return { pct: +pct.toFixed(1), worsePct: +worsePct.toFixed(1) };
}

const METRICS = [
  { key: 'fps',    name: 'FPS',      higherIsBetter: true,  unit: '' },
  { key: 'p95',    name: 'p95',      higherIsBetter: false, unit: 'ms' },
  { key: 'p99',    name: 'p99',      higherIsBetter: false, unit: 'ms' },
  { key: 'calls',  name: 'Calls',    higherIsBetter: false, unit: '' },
  { key: 'tris',   name: 'Tris',     higherIsBetter: false, unit: '' },
  { key: 'heapMB', name: 'Heap MB',  higherIsBetter: false, unit: 'MB' },
  { key: 'texMB',  name: 'Tex MB',   higherIsBetter: false, unit: 'MB' },
];

function compareResults(baseRuns, headRuns) {
  const index = runs => {
    const map = new Map();
    for (const run of runs) {
      for (const r of run.rows) map.set(`${r.mode}:${r.key}`, r);
    }
    return map;
  };
  const bMap = index(baseRuns);
  const hMap = index(headRuns);
  const comparisons = [];
  const regressions = [];

  for (const [k, b] of bMap.entries()) {
    const h = hMap.get(k);
    if (!h) continue;
    const diffs = {};
    const failedMetrics = [];
    if (h.unrendered || h.rn === 0) {
      failedMetrics.push({ metric: 'Render', base: b.rn ?? b.frames, head: 0, worsePct: 100 });
      regressions.push({
        mode: b.mode,
        key: b.key,
        label: b.label,
        metric: 'Render',
        base: b.rn ?? b.frames,
        head: 0,
        worsePct: 100,
      });
    }
    for (const m of METRICS) {
      const { pct, worsePct } = pctChange(b[m.key], h[m.key], m.higherIsBetter);
      diffs[m.key] = { base: b[m.key], head: h[m.key], pct, worsePct };
      if (worsePct > THRESHOLD) {
        failedMetrics.push({ metric: m.name, base: b[m.key], head: h[m.key], worsePct });
        regressions.push({
          mode: b.mode,
          key: b.key,
          label: b.label,
          metric: m.name,
          base: b[m.key],
          head: h[m.key],
          worsePct,
        });
      }
    }
    comparisons.push({
      mode: b.mode,
      key: b.key,
      label: b.label,
      base: b,
      head: h,
      diffs,
      ok: failedMetrics.length === 0,
      failedMetrics,
    });
  }
  return { comparisons, regressions };
}

async function runSide(role, spec, portHint, spots) {
  const target = await acquireTarget(role, spec, portHint);
  try {
    const runs = [];
    for (const vp of VIEWPORTS) {
      runs.push(await measureViewport(target, vp, spots));
    }
    return { meta: { role, spec, kind: target.kind, commit: target.commit }, runs };
  } finally {
    await target.cleanup();
  }
}

async function main() {
  const t0 = Date.now();
  const spots = loadSpots();
  if (!spots.length) throw new Error('Danh sách điểm đo rỗng (kiểm tra --only)');
  console.log(`[perf-gate] Bắt đầu đo ${spots.length} điểm × ${VIEWPORTS.length} khổ · ngưỡng thụt lùi: > ${THRESHOLD}% · backend=${USE_SWIFTSHADER ? 'SwiftShader' : 'GPU D3D11'}`);

  const baseData = await runSide('base', BASE_SPEC, 3687, spots);
  const headData = await runSide('head', HEAD_SPEC, 3689, spots);
  const { comparisons, regressions } = compareResults(baseData.runs, headData.runs);
  const durationSec = +((Date.now() - t0) / 1000).toFixed(1);

  const fmtCell = (d, digits = 1) => {
    const b = digits === 0 ? Math.round(d.base) : d.base.toFixed(digits);
    const h = digits === 0 ? Math.round(d.head) : d.head.toFixed(digits);
    const sign = d.pct > 0 ? '+' : '';
    return `${b}→${h} (${sign}${d.pct}%)`;
  };

  console.log('\n=== BẢNG CỔNG HIỆU NĂNG (base → head) ===');
  console.table(comparisons.map(c => ({
    'Khổ': c.mode,
    'Điểm': c.label,
    'FPS': fmtCell(c.diffs.fps, 1),
    'p95(ms)': fmtCell(c.diffs.p95, 1),
    'p99(ms)': fmtCell(c.diffs.p99, 1),
    'Calls': fmtCell(c.diffs.calls, 0),
    'Tris': fmtCell(c.diffs.tris, 0),
    'Heap(MB)': fmtCell(c.diffs.heapMB, 1),
    'Tex(MB)': fmtCell(c.diffs.texMB, 1),
    'KQ': c.ok ? 'OK' : `FAIL (${c.failedMetrics.map(f => f.metric).join(',')})`,
  })));

  const report = {
    at: new Date().toISOString(),
    durationSec,
    thresholdPct: THRESHOLD,
    gpuBackend: USE_SWIFTSHADER ? 'swiftshader' : 'd3d11',
    base: baseData.meta,
    head: headData.meta,
    spots: spots.map(s => ({ key: s.key, label: s.label, id: s.id, x: s.x, z: s.z })),
    baseRuns: baseData.runs,
    headRuns: headData.runs,
    comparisons,
    regressions,
    passed: regressions.length === 0,
  };

  fs.mkdirSync(path.dirname(JSON_OUT), { recursive: true });
  fs.writeFileSync(JSON_OUT, JSON.stringify(report, null, 2));
  console.log(`[perf-gate] Đã ghi JSON: ${JSON_OUT} (tổng ${durationSec}s)`);

  if (regressions.length) {
    console.error(`\n❌ THỤT LÙI (> ${THRESHOLD}%): ${regressions.length} mục vượt ngưỡng:`);
    for (const r of regressions) {
      console.error(`  - [${r.mode}] ${r.label} · ${r.metric}: ${r.base} → ${r.head} (tệ hơn ${r.worsePct}%)`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(`\n✅ ĐẠT CỔNG HIỆU NĂNG: 0/${comparisons.length} điểm thụt lùi > ${THRESHOLD}%.`);
}

main().catch(err => {
  console.error(`[perf-gate] LỖI: ${err && err.stack ? err.stack : err}`);
  process.exitCode = 1;
});
