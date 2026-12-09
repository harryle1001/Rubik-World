// tools/render-train-20261208.mjs
// Render sản phẩm ngày 2026-12-08 — Rubik World 3D: "Tàu hoả chạy qua đường ray" (Tàu Pha Lê lúc bình minh)
// Chạy qua gpu-chay.mjs:
//   --preview  : chụp 6 khung đại diện (1920x1080) vào thư mục chỉ định để kiểm tra bố cục
//   --stills   : chụp 6 ảnh tĩnh 4K gốc (3840x2160, deviceScaleFactor=2) vào E:/CLAUDE CODE/san-pham-ngay/2026-12-08/rubik-3d/
//   --video    : quay đủ 6 cảnh @ 60 fps (1920x1080) rồi ghép NVENC (hevc_nvenc -cq 19 -b:v 0 -preset p6)
import { createRequire } from 'module';
import { execFileSync, spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import { launchArgs } from './lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const hasFlag = k => args.includes(k);
const getArg = (k, def) => {
  const a = args.find(x => x.startsWith(k + '='));
  return a ? a.slice(k.length + 1) : def;
};

const MODE = hasFlag('--all') ? 'all' : hasFlag('--stills-encode') ? 'stills-encode' : hasFlag('--video') ? 'video' : hasFlag('--stills') ? 'stills' : 'preview';
const PORT = +(getArg('--port', '3188'));
const ONLY = getArg('--only', '').split(',').filter(Boolean);
const OUT_DIR = getArg('--out', 'E:/CLAUDE CODE/san-pham-ngay/2026-12-08/rubik-3d');
const TMP_BASE = path.join(os.tmpdir(), 'rubik3d-train-20261208');
const FRAMES_DIR = getArg('--frames', path.join(TMP_BASE, 'frames'));
const PREVIEW_DIR = getArg('--preview-dir', path.join(TMP_BASE, 'preview'));

// 6 cảnh: mỗi cảnh 5.4 s @ 60 fps (324 khung), 5 chuyển cảnh xfade=fade 0.48 s -> tổng đúng 30.00 s (1800 khung)
const FPS = 60;
const SCENE_DUR = 5.4;
const SCENE_FRAMES = Math.round(SCENE_DUR * FPS); // 324

const SCENES = [
  {
    id: 'station-depart',
    hour: 6.08,
    tStart: 0.2,
    warm: 60,
    cheer: true,
    title: 'TÀU PHA LÊ',
    sub: 'Chuyến tàu bình minh qua những nhịp cầu',
    stillName: '01-ga-dao-rubik-khoi-hanh-4k.png',
    stillT: 2.6,
  },
  {
    id: 'coastal-arch',
    hour: 6.22,
    tStart: 21.5,
    warm: 210,
    cap: 'Cầu vòm ven biển · Lướt trên sóng sớm bình minh',
    stillName: '02-cau-vom-ven-bien-4k.png',
    stillT: 2.8,
  },
  {
    id: 'pine-tunnel-in',
    hour: 6.42,
    tStart: 37.0,
    warm: 210,
    cap: 'Đảo Đồi Thông · Leo dốc xuyên rừng hướng tới cổng gỗ',
    stillName: '03-doi-thong-cong-go-4k.png',
    stillT: 2.6,
  },
  {
    id: 'tunnel-exit',
    hour: 6.65,
    tStart: 50.2,
    warm: 210,
    cap: 'Vượt hầm Đồi Thông · Phóng ra cầu cạn giữa biển trời',
    stillName: '04-ra-ham-cau-can-4k.png',
    stillT: 2.6,
  },
  {
    id: 'viaduct-strait',
    hour: 6.84,
    tStart: 72.0,
    warm: 210,
    cap: 'Cầu cạn 21 mét · Nối liền Đảo Rubik và Học viện Pha Lê',
    stillName: '05-cau-can-vuot-bien-4k.png',
    stillT: 2.8,
  },
  {
    id: 'academy-arrival',
    hour: 7.05,
    tStart: 120.5,
    warm: 240,
    cheer: true,
    title: 'GA HỌC VIỆN PHA LÊ',
    sub: 'Hành trình đường sắt Đảo Rubik',
    stillName: '06-tien-vao-hoc-vien-4k.png',
    stillT: 2.8,
  },
];

function startServer(port) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, ['server/index.js'], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let done = false;
    const check = () => {
      http.get(`http://localhost:${port}/ocean.html`, res => {
        res.resume();
        if (!done) { done = true; resolve(proc); }
      }).on('error', () => {
        if (!done) setTimeout(check, 250);
      });
    };
    proc.on('exit', code => {
      if (!done) { done = true; reject(new Error(`Server exited early (${code})`)); }
    });
    setTimeout(check, 300);
    setTimeout(() => { if (!done) { done = true; reject(new Error('Server timeout')); } }, 20000);
  });
}

async function setupPage(browser, { dpr = 1, hideText = false } = {}) {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: dpr,
  });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  await page.addInitScript(() => {
    try {
      localStorage.setItem('island.tut', '1');
      localStorage.setItem('island.intro', '1');
      localStorage.setItem('island.opening', '0');
      localStorage.setItem('academy.nightGate', '1');
    } catch {}
    const origNow = performance.now.bind(performance);
    window.__vClock = { active: false, now: 0, origNow };
    performance.now = () => (window.__vClock.active ? window.__vClock.now : origNow());
  });

  await page.goto(`http://localhost:${PORT}/ocean.html?trailer&weather=clear&season=ha`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.train, null, { timeout: 240000 });
  await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 120000 }).catch(() => {});

  for (let k = 0; k < 15; k++) {
    const busy = await page.evaluate(() => {
      const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]');
      if (g) g.click();
      const s = document.querySelector('[data-s]');
      if (s && s.offsetParent) s.click();
      return !!g;
    });
    if (!busy) break;
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => window.__island && window.__island.trailer && window.__island.trailer.ready, null, { timeout: 30000 });
  await page.waitForTimeout(500);

  await page.evaluate(async ({ hideText }) => {
    const ctx = window.__island;
    // Chỉ thay hình khói trong phiên quay, giữ nguyên đồ họa và chi phí lúc chơi.
    const THREE = await import('three');
    const smoke = ctx.train.consist.smoke;
    smoke.geometry.dispose();
    smoke.geometry = new THREE.SphereGeometry(1, 16, 12);
    smoke.material = smoke.material.clone();
    smoke.material.opacity = 0.72;
    if (ctx.trailer && ctx.trailer.destroy) ctx.trailer.destroy();
    ctx.trailer = { ready: true, _sceneMode: false };

    for (let i = 0; i < 6; i++) {
      const b = document.querySelector('[data-s]');
      if (!b) break;
      b.click();
    }
    if (ctx.story && ctx.story.state) {
      const stS = ctx.story.state();
      stS.started = true;
      stS.ch = 8;
      stS.ti = 0;
    }
    ctx.setQuality(0, true, 0);
    if (ctx.weather && ctx.weather.set) ctx.weather.set('clear');
    // Tắt đồng bộ server WebSocket để tàu chạy tất định theo đồng hồ ảo khi quay
    ctx.train.ride.net = null;
    ctx.train.ride.netState = () => {};
    ctx.freeCam = true;
    ctx.player.frozen = true;
    ctx.camera.clearViewOffset();

    // Đo chính xác draw calls / triangles
    ctx.renderer.info.autoReset = false;
    const origPostRender = ctx.post.render.bind(ctx.post);
    ctx.post.render = function () {
      ctx.renderer.info.reset();
      origPostRender();
      window.__ri = { calls: ctx.renderer.info.render.calls, tris: ctx.renderer.info.render.triangles };
    };

    const st = document.createElement('style');
    st.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Bungee&family=Be+Vietnam+Pro:wght@700;800;900&display=swap');
      body > *:not(canvas):not(#trainUI) { display: none !important; opacity: 0 !important; visibility: hidden !important; }
      #trainUI { position: fixed; inset: 0; z-index: 95; pointer-events: none; overflow: hidden; font-family: 'Be Vietnam Pro', system-ui, sans-serif; ${hideText ? 'display:none!important;' : ''} }
      #trainUI .card { position: absolute; left: 68px; right: 68px; top: 38.2%; display: flex; flex-direction: column; align-items: center; text-align: center; opacity: 0; }
      #trainUI .title { font-family: 'Bungee', 'Arial Black', system-ui, sans-serif; font-size: 68px; line-height: 1.08; letter-spacing: 0.04em; color: #ffe39a;
        -webkit-text-stroke: 4px #3d2b3f; paint-order: stroke fill;
        text-shadow: 0 4px 0 #3d2b3f, -2px -2px 0 #3d2b3f, 2px -2px 0 #3d2b3f, -2px 2px 0 #3d2b3f, 2px 2px 0 #3d2b3f, 0 10px 26px rgba(27,22,38,.62); }
      #trainUI .sub { margin-top: 10px; font-weight: 800; font-size: 26px; line-height: 1.3; color: #fffaf0;
        -webkit-text-stroke: 2.5px #3d2b3f; paint-order: stroke fill;
        text-shadow: 0 3px 0 #3d2b3f, 0 6px 16px rgba(27,22,38,.65); }
      #trainUI .cap { position: absolute; left: 68px; right: 68px; bottom: 68px; text-align: center; font-weight: 800; font-size: 26px; line-height: 1.3; color: #fffaf0; opacity: 0;
        -webkit-text-stroke: 2.5px #3d2b3f; paint-order: stroke fill;
        text-shadow: 0 3px 0 #3d2b3f, 0 6px 14px rgba(27,22,38,.7); }
    `;
    document.head.appendChild(st);

    const ui = document.createElement('div');
    ui.id = 'trainUI';
    ui.innerHTML = `<div class="card" id="trCard"><div class="title" id="trTitle"></div><div class="sub" id="trSub"></div></div><div class="cap" id="trCap"></div>`;
    document.body.appendChild(ui);

    ctx.camera.far = 620;
    ctx.camera.updateProjectionMatrix();

    // Tải trực tiếp route.js và academy/plan.js từ client đang chạy
    const route = await import('/js/island/train/route.js');
    const acadPlan = await import('/js/island/academy/plan.js');

    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
    const fadeWin = (t, t0, t1, fIn = 0.262, fOut = 0.262) => (t < t0 || t > t1) ? 0 : Math.min(clamp((t - t0) / fIn), clamp((t1 - t) / fOut));

    const catmull = (pts, u) => {
      const n = pts.length - 1;
      const f = clamp(u) * n;
      const i = Math.min(n - 1, Math.floor(f));
      const t = f - i;
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[Math.min(n, i + 1)];
      const p3 = pts[Math.min(n, i + 2)];
      const t2 = t * t, t3 = t2 * t;
      return [0, 1, 2].map(k => 0.5 * (
        (2 * p1[k]) +
        (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3
      ));
    };

    // Chuyển [s, lat, dy] (hoặc absY) sang toạ độ thế giới theo tuyến đường sắt
    const onTrack = ([s, lat, yOff], absY = false) => {
      const p = route.at(s);
      return [p.x - p.tz * lat, absY ? yOff : p.y + yOff, p.z + p.tx * lat];
    };
    const acadPt = ([u, v, y]) => {
      const [x, z] = acadPlan.toWorld(u, v);
      return [x, y, z];
    };

    const distAt = (st, t) => {
      const DUR = 144, TA = 21, TD = 21;
      if (t <= TA) return 0.5 * st.vmax / TA * t * t;
      if (t <= DUR - TD) return 0.5 * st.vmax * TA + st.vmax * (t - TA);
      const r = DUR - t; return st.L - 0.5 * st.vmax / TD * r * r;
    };

    const camTrack = (id, u) => {
      if (id === 'station-depart') {
        const camPts = [[134, 29, 8.2], [140, 27, 8.6], [146, 25, 9.0]].map(p => onTrack(p));
        const lookPts = [[102, -2.0, 2.6], [108, -1.8, 2.6], [114, -1.5, 2.7]].map(p => onTrack(p));
        return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 52, playerS: 115 };
      }
      if (id === 'coastal-arch') {
        const camPts = [[254, 24, 4.4], [277, 22, 5.0], [300, 20, 5.6]].map(p => onTrack(p));
        const lookPts = [[210, 0, 2.0], [235, 0, 2.0], [260, 0, 2.0]].map(p => onTrack(p));
        return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 48, playerS: 250 };
      }
      if (id === 'pine-tunnel-in') {
        const camPts = [[366, 17.5, 8.2], [382, 16.0, 8.8], [398, 14.5, 9.4]].map(p => onTrack(p));
        const lookPts = [[384, 0, 2.5], [400, 0, 2.6], [416, 0, 2.8]].map(p => onTrack(p));
        return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 50, playerS: 395 };
      }
      if (id === 'tunnel-exit') {
        const camPts = [[536, 19.5, 5.2], [551, 23.0, 6.4], [566, 26.5, 7.6]].map(p => onTrack(p));
        const lookPts = [[500, 0, 2.5], [517, 0, 2.4], [534, 0, 2.3]].map(p => onTrack(p));
        return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 50, playerS: 525 };
      }
      if (id === 'viaduct-strait') {
        const camPts = [[702, 52, 26.5], [734, 48, 29.5], [766, 44, 32.5]].map(p => onTrack(p, true));
        const lookPts = [[682, 0, 1.5], [708, 0, 1.5], [734, 0, 1.5]].map(p => onTrack(p));
        return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 50, playerS: 735 };
      }
      // academy-arrival: từ ngoài góc Tây Nam cao nguyên nhìn đoàn tàu qua cổng tường thành hướng về tháp lâu đài Học viện Pha Lê
      const camPts = [[120, -174, 70.5], [104, -169, 70.0], [88, -164, 69.5]].map(acadPt);
      const lookPts = [[64, -118, 65.5], [40, -114, 67.0], [16, -110, 68.5]].map(acadPt);
      return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 54, playerS: 1210 };
    };

    const unfreezeConsist = () => {
      ctx.train.consist.group.visible = true;
      ctx.train.consist.group.traverse(o => {
        o.matrixAutoUpdate = true;
        o.matrixWorldNeedsUpdate = true;
        if (o.layers.mask === 0) o.layers.mask = 1;
      });
    };

    const hiddenDecor = new Set();
    const scanDecor = () => {
      ctx.scene.traverse(o => {
        if (o.isSprite) {
          hiddenDecor.add(o);
          return;
        }
        if (o.geometry && o.geometry.type === 'TorusGeometry') {
          const rad = o.geometry.parameters && o.geometry.parameters.radius;
          if (rad >= 2.2) hiddenDecor.add(o);
        }
      });
    };
    const hideDecor = (rescan = false) => {
      if (rescan) scanDecor();
      for (const o of hiddenDecor) {
        o.visible = false;
        o.layers.set(31);
      }
    };
    window.__hideWorldDecor = hideDecor;

    // Đọc thông tin GPU thực tế từ WebGL context
    let gpuRenderer = 'unknown';
    try {
      const gl = ctx.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpuRenderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch {}
    window.__gpuRenderer = gpuRenderer;

    window.__trainRender = {
      sceneCfg: null,
      enter(cfg) {
        this.sceneCfg = cfg;
        ctx.sky.state.lock = cfg.hour;
        ctx.sky.state.hour = cfg.hour;
        ctx.sky.state.real = cfg.hour;
        ctx.freeCam = true;
        ctx.player.frozen = true;
        if (ctx.weather && ctx.weather.set) ctx.weather.set('clear');

        // Khởi động chuyến tàu tại đúng mốc thời gian tWarm (trước tStart đúng warm/60 s)
        const ride = ctx.train.ride;
        const st = ride.state;
        st.aboard = false;
        st.at = 'B';
        st.dir = 1;
        st.phase = 'wait';
        ride.relocate('A');
        st.phase = 'board';
        ride.depart();
        const tWarm = Math.max(0, cfg.tStart - cfg.warm / 60);
        st.t = tWarm;
        const sWarm = st.s0 + st.dir * distAt(st, tWarm);
        st.sHead = sWarm;
        unfreezeConsist();
        ctx.train.consist.place(sWarm, 1);
        ctx.train.consist.setHideGlow(-1);
        if (cfg.cheer) ctx.train.stations.cheer();
        window.__hideWorldDecor(true);

        const tr0 = camTrack(cfg.id, 0);
        const pp = route.at(tr0.playerS);
        const py = Math.max(pp.y, ctx.terrain.heightAt(pp.x, pp.z));
        ctx.player.teleport(pp.x, pp.z, py);
        ctx.player.root.visible = false;

        if (ctx.post) {
          if (ctx.post.bloom) {
            ctx.post.bloom.enabled = true;
            ctx.post.bloom.strength = cfg.hour < 6.4 ? 0.28 : 0.22;
            ctx.post.bloom.radius = 0.52;
            ctx.post.bloom.threshold = 0.85;
          }
          if (ctx.post.grade) {
            ctx.post.grade.uWarm.value = cfg.hour < 6.5 ? 0.095 : 0.075;
            ctx.post.grade.uSat0.value = 1.15;
            ctx.post.grade.uAmt.value = 0.16;
            ctx.post.grade.uDof.value = 0;
          }
        }
        this.applyPose(0, true);
      },
      applyPose(t, isWarmup = false) {
        const cfg = this.sceneCfg;
        const dur = 5.4;
        const u = isWarmup ? 0 : smooth(t / dur);
        const tr = camTrack(cfg.id, u);
        if (ctx.weather && ctx.weather.state && ctx.weather.state.type !== 'clear') ctx.weather.set('clear');
        ctx.scene.fog.near = 240;
        ctx.scene.fog.far = 520;
        if (Math.abs(ctx.camera.fov - tr.fov) > 0.05) {
          ctx.camera.fov = tr.fov;
          ctx.camera.updateProjectionMatrix();
        }
        ctx.camera.clearViewOffset();
        ctx.camera.up.set(0, 1, 0);
        ctx.camera.position.set(...tr.cam);
        ctx.camera.lookAt(...tr.look);
        ctx.camera.updateMatrixWorld(true);
        unfreezeConsist();
        window.__hideWorldDecor(false);

        const card = document.getElementById('trCard');
        const ttl = document.getElementById('trTitle');
        const sub = document.getElementById('trSub');
        const cap = document.getElementById('trCap');
        if (isWarmup) {
          card.style.opacity = 0;
          cap.style.opacity = 0;
          return;
        }
        if (cfg.title) {
          const fIn = cfg.id === 'station-depart' ? 0.382 : 0.55;
          const tEnd = cfg.id === 'academy-arrival' ? dur + 1 : dur - 0.52;
          const op = fadeWin(t, fIn, tEnd, 0.382, 0.262);
          card.style.top = cfg.id === 'academy-arrival' ? '14.6%' : '38.2%';
          card.style.opacity = op;
          const dy = lerp(16, 0, smooth((t - fIn) / 0.618));
          card.style.transform = `translateY(calc(-50% + ${dy.toFixed(1)}px))`;
          ttl.textContent = cfg.title;
          sub.textContent = cfg.sub || '';
          cap.style.opacity = 0;
        } else {
          card.style.opacity = 0;
          cap.textContent = cfg.cap || '';
          cap.style.opacity = fadeWin(t, 0.55, dur - 0.52, 0.262, 0.262);
        }
      },
    };
  }, { hideText });

  await page.evaluate(() => {
    window.__trailerPauseLoop();
    window.__vClock.now = window.__vClock.origNow();
    window.__vClock.active = true;
  });
  await page.evaluate(() => document.fonts.ready.catch(() => {}));

  return { page, errors };
}

async function warmupScene(page, cfg, steps = 210) {
  await page.evaluate(c => window.__trainRender.enter(c), cfg);
  // Đợi track chunks + academy castle hoàn tất xây dựng nếu đang load
  for (let i = 0; i < steps; i++) {
    await page.evaluate(() => {
      window.__vClock.now += 1000 / 60;
      window.__trainRender.applyPose(0, true);
      window.__trailerStep(1 / 60);
    });
  }
  // Đảm bảo track & academy zone không còn job dang dở (step nhẹ thêm nếu cần, giữ nguyên train tStart)
  for (let extra = 0; extra < 40; extra++) {
    const busy = await page.evaluate(() => {
      const ctx = window.__island;
      return !ctx.train.track.ready || (ctx.zoneBusy || 0) > 0;
    });
    if (!busy) break;
    await page.waitForTimeout(30);
    await page.evaluate(() => {
      window.__trainRender.applyPose(0, true);
      window.__island.train.track.update();
    });
  }
  // Đặt chính xác tStart cho frame 0
  await page.evaluate(tStart => {
    const ctx = window.__island;
    const st = ctx.train.ride.state;
    st.t = tStart;
    window.__hideWorldDecor(true);
    window.__trainRender.applyPose(0, false);
    ctx.scene.fog.near = 240;
    ctx.scene.fog.far = 520;
    ctx.post.render();
  }, cfg.tStart);
}

async function renderStills(browser) {
  const t0 = Date.now();
  const oldTunnelStill = path.join(OUT_DIR, '03-doi-thong-cua-ham-4k.png');
  if (fs.existsSync(oldTunnelStill)) fs.rmSync(oldTunnelStill, { force: true });
  const { page, errors } = await setupPage(browser, { dpr: 2, hideText: true });
  const gpu = await page.evaluate(() => window.__gpuRenderer);
  console.log(`[gpu] stills WebGL=${gpu} C3D_GPU=${process.env.C3D_GPU || 'none'} CUDA=${process.env.CUDA_VISIBLE_DEVICES || 'none'}`);
  for (const cfg of SCENES.filter(s => !ONLY.length || ONLY.includes(s.id))) {
    const s0 = Date.now();
    await warmupScene(page, cfg, cfg.warm);
    const fTarget = Math.round(cfg.stillT * FPS);
    for (let f = 0; f <= fTarget; f++) {
      const t = f / FPS;
      await page.evaluate(t => {
        window.__vClock.now += 1000 / 60;
        window.__trainRender.applyPose(t, false);
        window.__trailerStep(1 / 60);
        window.__hideWorldDecor(false);
        window.__island.scene.fog.near = 240;
        window.__island.scene.fog.far = 520;
      }, t);
    }
    await page.evaluate(() => { window.__hideWorldDecor(false); window.__island.post.render(); });
    const outPath = path.join(OUT_DIR, cfg.stillName);
    await page.screenshot({ path: outPath, animations: 'disabled' });
    console.log(`[4K still] ${cfg.stillName} (${((Date.now() - s0) / 1000).toFixed(1)}s)`);
  }
  if (errors.length) console.log('[console errors]', [...new Set(errors)].slice(0, 10));
  await page.close();
  console.log(`[stills done] ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

async function renderVideoFrames(browser) {
  const t0 = Date.now();
  if (!ONLY.length && fs.existsSync(FRAMES_DIR)) fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
  const { page, errors } = await setupPage(browser, { dpr: 1, hideText: false });
  const gpu = await page.evaluate(() => window.__gpuRenderer);
  console.log(`[gpu] video WebGL=${gpu} C3D_GPU=${process.env.C3D_GPU || 'none'} CUDA=${process.env.CUDA_VISIBLE_DEVICES || 'none'}`);
  for (let si = 0; si < SCENES.length; si++) {
    const cfg = SCENES[si];
    if (ONLY.length && !ONLY.includes(cfg.id)) continue;
    const sDir = path.join(FRAMES_DIR, `${String(si + 1).padStart(2, '0')}-${cfg.id}`);
    fs.mkdirSync(sDir, { recursive: true });
    const s0 = Date.now();
    await warmupScene(page, cfg, cfg.warm);
    for (let f = 0; f < SCENE_FRAMES; f++) {
      const t = f / FPS;
      await page.evaluate(t => {
        window.__vClock.now += 1000 / 60;
        window.__trainRender.applyPose(t, false);
        window.__trailerStep(1 / 60);
        window.__hideWorldDecor(false);
        window.__island.scene.fog.near = 240;
        window.__island.scene.fog.far = 520;
        window.__island.post.render();
      }, t);
      const fPath = path.join(sDir, `f_${String(f).padStart(4, '0')}.png`);
      await page.screenshot({ path: fPath, animations: 'disabled' });
    }
    console.log(`[video frames] ${cfg.id}: ${SCENE_FRAMES} frames in ${((Date.now() - s0) / 1000).toFixed(1)}s`);
  }
  if (errors.length) console.log('[console errors]', [...new Set(errors)].slice(0, 10));
  await page.close();
  console.log(`[video frames done] ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (MODE === 'preview') fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  if (MODE === 'video') fs.mkdirSync(FRAMES_DIR, { recursive: true });

  const serverProc = await startServer(PORT);
  const t0 = Date.now();
  let browser;
  try {
    browser = await chromium.launch({ args: launchArgs() });

    if (MODE === 'preview') {
      const { page, errors } = await setupPage(browser, { dpr: 1, hideText: false });
      for (const cfg of SCENES.filter(s => !ONLY.length || ONLY.includes(s.id))) {
        const s0 = Date.now();
        await warmupScene(page, cfg, cfg.warm);
        const fTarget = Math.round(cfg.stillT * FPS);
        for (let f = 0; f <= fTarget; f++) {
          const t = f / FPS;
          await page.evaluate(t => {
            window.__vClock.now += 1000 / 60;
            window.__trainRender.applyPose(t, false);
            window.__trailerStep(1 / 60);
            window.__island.scene.fog.near = 240;
            window.__island.scene.fog.far = 520;
          }, t);
        }
        await page.evaluate(() => window.__island.post.render());
        const outPath = path.join(PREVIEW_DIR, `${cfg.id}.png`);
        await page.screenshot({ path: outPath });
        const stats = await page.evaluate(() => {
          const ctx = window.__island;
          const st = ctx.train.ride.state;
          return {
            hour: ctx.sky.state.hour,
            sHead: Number(st.sHead.toFixed(1)),
            speed: Number(st.speed.toFixed(2)),
            trackReady: ctx.train.track.ready,
            zoneBusy: ctx.zoneBusy || 0,
            calls: window.__ri?.calls ?? ctx.renderer.info.render.calls,
            tris: window.__ri?.tris ?? ctx.renderer.info.render.triangles,
            cam: ctx.camera.position.toArray().map(v => Number(v.toFixed(1))),
          };
        });
        console.log(`[preview] ${cfg.id} (${((Date.now() - s0) / 1000).toFixed(1)}s):`, JSON.stringify(stats));
      }
      if (errors.length) console.log('[console errors]', [...new Set(errors)].slice(0, 10));
      await page.close();
    } else if (MODE === 'stills' || MODE === 'stills-encode') {
      await renderStills(browser);
    } else if (MODE === 'video') {
      await renderVideoFrames(browser);
    } else if (MODE === 'all') {
      await renderStills(browser);
      await renderVideoFrames(browser);
    }
  } finally {
    if (browser) await browser.close();
    try { serverProc.kill(); } catch {}
    console.log(`[done] mode=${MODE} total=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  if (MODE === 'all' || MODE === 'stills-encode') {
    const outMp4 = path.join(OUT_DIR, 'rubik-3d-tau-pha-le-binh-minh-1080p60.mp4');
    execFileSync(process.execPath, [path.join(ROOT, 'tools/encode-train-20261208.mjs'), FRAMES_DIR, outMp4], { stdio: 'inherit' });
  }
}

run().catch(e => { console.error(e); process.exit(1); });
