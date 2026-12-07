// tools/render-sunset-20261207.mjs
// Render sản phẩm ngày 2026-12-07 — Rubik World 3D: "Bờ biển và Hải đăng lúc hoàng hôn"
// Chạy qua gpu-chay.mjs:
//   --preview  : chụp 6 khung đại diện (1920x1080) vào thư mục chỉ định để kiểm tra bố cục
//   --stills   : chụp 6 ảnh tĩnh 4K gốc (3840x2160, deviceScaleFactor=2) vào E:/CLAUDE CODE/san-pham-ngay/2026-12-07/rubik-3d/
//   --video    : quay đủ 6 cảnh @ 60 fps (1920x1080) rồi ghép NVENC (hevc_nvenc -cq 19 -b:v 0 -preset p6)
import { createRequire } from 'module';
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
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

const MODE = hasFlag('--video') ? 'video' : hasFlag('--stills') ? 'stills' : 'preview';
const PORT = +(getArg('--port', '3177'));
const OUT_DIR = getArg('--out', 'E:/CLAUDE CODE/san-pham-ngay/2026-12-07/rubik-3d');
const FRAMES_DIR = getArg('--frames', 'C:/Users/Admin/.gemini/antigravity/brain/24e82ca1-86b7-4ad1-953d-0a47c8f4e18b/scratch/frames');
const PREVIEW_DIR = getArg('--preview-dir', 'C:/Users/Admin/.gemini/antigravity/brain/24e82ca1-86b7-4ad1-953d-0a47c8f4e18b/scratch/preview');

// 6 cảnh: mỗi cảnh 5.4 s @ 60 fps (324 khung), 5 chuyển cảnh xfade=fade 0.48 s -> tổng đúng 30.00 s (1800 khung)
const FPS = 60;
const SCENE_DUR = 5.4;
const XFADE_DUR = 0.48;
const SCENE_FRAMES = Math.round(SCENE_DUR * FPS); // 324

const SCENES = [
  { id: 'resort-beach', hour: 17.52, warm: 90, title: 'BỜ BIỂN & HẢI ĐĂNG', sub: 'Hoàng hôn trên Đảo Rubik', stillName: '01-bai-bien-hoang-hon-4k.png', stillT: 2.6 },
  { id: 'main-pier',    hour: 17.68, warm: 90, cap: 'Bến thuyền Mũi Sóng · Nắng chiều trải vàng mặt biển', stillName: '02-ben-thuyen-mui-song-4k.png', stillT: 2.7 },
  { id: 'ocean-waves',  hour: 17.82, warm: 90, cap: 'Vượt sóng ngoài khơi · 233 mét hướng Tây Nam', stillName: '03-vuot-song-hoang-hon-4k.png', stillT: 2.7 },
  { id: 'isle-stairs',  hour: 17.95, warm: 110, cap: 'Đảo đá Mũi Sóng · Bến gỗ & 21 bậc đá cổ', stillName: '04-ben-go-hai-dang-4k.png', stillT: 2.8 },
  { id: 'tower-dusk',   hour: 18.08, warm: 110, cap: 'Tháp Hải đăng 34 m · Chùm sáng đầu tiên lúc chạng vạng', stillName: '05-thap-hai-dang-rang-chieu-4k.png', stillT: 2.8 },
  { id: 'lantern-top',  hour: 18.24, warm: 110, title: 'HẢI ĐĂNG MŨI SÓNG', sub: 'Ánh sáng dẫn đường giữa đại dương', stillName: '06-dinh-hai-dang-chang-vang-4k.png', stillT: 2.5 },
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

  await page.goto(`http://localhost:${PORT}/ocean.html?trailer&weather=clear&season=ha`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 240000 });
  await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 120000 }).catch(() => {});

  // Đóng hộp đăng nhập nếu có rồi đợi initTrailer hoàn tất hẳn trước khi tắt _sceneMode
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

  // Dựng bộ điều khiển quay cảnh bờ biển & hải đăng hoàng hôn
  await page.evaluate(({ hideText }) => {
    const ctx = window.__island;
    if (ctx.trailer) {
      ctx.trailer._sceneMode = false;
      const tui = document.getElementById('trailerUI');
      if (tui) tui.remove();
    }
    ctx.setQuality(0, true, 0);
    if (ctx.weather && ctx.weather.set) ctx.weather.set('clear');
    ctx.freeCam = true;
    ctx.player.frozen = true;

    // Ẩn toàn bộ HUD game
    const st = document.createElement('style');
    st.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Bungee&family=Be+Vietnam+Pro:wght@700;800;900&display=swap');
      body > *:not(canvas):not(#sunsetUI) { display: none !important; opacity: 0 !important; visibility: hidden !important; }
      #sunsetUI { position: fixed; inset: 0; z-index: 95; pointer-events: none; overflow: hidden; font-family: 'Be Vietnam Pro', system-ui, sans-serif; ${hideText ? 'display:none!important;' : ''} }
      #sunsetUI .card { position: absolute; left: 68px; right: 68px; top: 38.2%; display: flex; flex-direction: column; align-items: center; text-align: center; opacity: 0; }
      #sunsetUI .title { font-family: 'Bungee', 'Arial Black', system-ui, sans-serif; font-size: 68px; line-height: 1.08; letter-spacing: 0.04em; color: #ffe39a;
        -webkit-text-stroke: 4px #3d2b3f; paint-order: stroke fill;
        text-shadow: 0 4px 0 #3d2b3f, -2px -2px 0 #3d2b3f, 2px -2px 0 #3d2b3f, -2px 2px 0 #3d2b3f, 2px 2px 0 #3d2b3f, 0 10px 26px rgba(27,22,38,.62); }
      #sunsetUI .sub { margin-top: 10px; font-weight: 800; font-size: 26px; line-height: 1.3; color: #fffaf0;
        -webkit-text-stroke: 2.5px #3d2b3f; paint-order: stroke fill;
        text-shadow: 0 3px 0 #3d2b3f, 0 6px 16px rgba(27,22,38,.65); }
      #sunsetUI .cap { position: absolute; left: 68px; right: 68px; bottom: 68px; text-align: center; font-weight: 800; font-size: 26px; line-height: 1.3; color: #fffaf0; opacity: 0;
        -webkit-text-stroke: 2.5px #3d2b3f; paint-order: stroke fill;
        text-shadow: 0 3px 0 #3d2b3f, 0 6px 14px rgba(27,22,38,.7); }
    `;
    document.head.appendChild(st);

    const ui = document.createElement('div');
    ui.id = 'sunsetUI';
    ui.innerHTML = `<div class="card" id="ssCard"><div class="title" id="ssTitle"></div><div class="sub" id="ssSub"></div></div><div class="cap" id="ssCap"></div>`;
    document.body.appendChild(ui);

    // Cho phép nhìn xa hơn khi quay bờ biển & hải đăng (vẫn giữ vòm trời bên trong far)
    ctx.camera.far = 560;
    ctx.camera.updateProjectionMatrix();
    ctx.scene.fog.near = 210;
    ctx.scene.fog.far = 460;

    // Cài hàm định vị cảnh & camera mượt
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
    const fadeWin = (t, t0, t1, fIn = 0.262, fOut = 0.262) => (t < t0 || t > t1) ? 0 : Math.min(clamp((t - t0) / fIn), clamp((t1 - t) / fOut));

    // Đường cong mượt 3 điểm bằng Catmull-Rom tự viết nhẹ trên mảng [x,y,z]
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

    const lh = ctx.lighthouse;
    const toW = (e, n) => lh.toWorld(e, n);
    const [cx, cz] = lh.C;
    const [mpx, mpz] = lh.pier.main; // bến thuyền đảo chính
    const [ipx, ipz] = lh.pier.isle; // bến gỗ đảo hải đăng

    // Các điểm tham chiếu cảnh (tất cả ở bờ Tây / Tây Nam & Hải đăng Mũi Sóng)
    const camTrack = (id, u) => {
      if (id === 'resort-beach') {
        // Resort Biển Xanh (H): cx=-223, cz=0, x0=-285.5, bến ở z=+6, sx~-295
        // Đặt camera trên bãi cát/mép sóng phía nam nhìn chéo qua chòi lá, hàng dừa, cầu tàu & thuyền buồm ra mặt trời lặn (-x, +z)
        const camPts = [
          [-268, 3.6, -24],
          [-279, 4.1, -13],
          [-290, 4.7, -3],
        ];
        const lookPts = [
          [-298, 2.2, 6],
          [-306, 2.3, 9],
          [-316, 2.5, 13],
        ];
        return { cam: catmull(camPts, u), look: catmull(lookPts, u), fov: 50, player: [-260, -28] };
      }
      if (id === 'main-pier') {
        // Bến thuyền ra Hải đăng ở bờ Tây Nam: nhìn dọc cầu gỗ có đèn lồng & thuyền máy bobbing ra phía Hải đăng Mũi Sóng & mặt trời lặn
        const p0 = toW(235, 10), p1 = toW(226, 6.5), p2 = toW(216, 4.2);
        const l0 = toW(160, -1), l1 = toW(80, -3), l2 = toW(0, -4);
        return {
          cam: catmull([[p0[0], 4.2, p0[1]], [p1[0], 4.5, p1[1]], [p2[0], 5.0, p2[1]]], u),
          look: catmull([[l0[0], 3.8, l0[1]], [l1[0], 6.5, l1[1]], [l2[0], 11.0, l2[1]]], u),
          fov: 48,
          player: [mpx + 20, mpz - 15],
        };
      }
      if (id === 'ocean-waves') {
        // Lướt sát mặt sóng giữa eo biển hướng về Hải đăng Mũi Sóng, đón vệt nắng hoàng hôn phản chiếu trên sóng Gerstner
        const p0 = toW(145, 22), p1 = toW(112, 16), p2 = toW(82, 11);
        const l0 = toW(0, -3), l1 = toW(-4, -2), l2 = toW(-8, 0);
        return {
          cam: catmull([[p0[0], 3.2, p0[1]], [p1[0], 3.8, p1[1]], [p2[0], 4.6, p2[1]]], u),
          look: catmull([[l0[0], 12.5, l0[1]], [l1[0], 14.0, l1[1]], [l2[0], 15.5, l2[1]]], u),
          fov: 48,
          player: toW(90, 0),
        };
      }
      if (id === 'isle-stairs') {
        // Bến gỗ, thuyền con, bọt sóng chân đá, 21 bậc đá, nhà người gác đèn & tháp sọc đỏ trắng
        const p0 = toW(48, 17), p1 = toW(38, 19), p2 = toW(28, 17);
        const l0 = toW(14, -1), l1 = toW(8, -2.5), l2 = toW(2, -3.5);
        return {
          cam: catmull([[p0[0], 4.8, p0[1]], [p1[0], 6.8, p1[1]], [p2[0], 9.2, p2[1]]], u),
          look: catmull([[l0[0], 6.5, l0[1]], [l1[0], 10.5, l1[1]], [l2[0], 14.5, l2[1]]], u),
          fov: 50,
          player: toW(18, 4),
        };
      }
      if (id === 'tower-dusk') {
        // Vòng cung quanh mỏm đá CRAG (phía tây bắc/tây) và tháp hải đăng 34 m: tháp ở đường 0.618, hoàng hôn rực rỡ phía biển + hải âu + chùm đèn bắt đầu quét
        const p0 = toW(16, -38), p1 = toW(32, -28), p2 = toW(44, -12);
        const l0 = toW(-4, 3), l1 = toW(-2, 4), l2 = toW(0, 5);
        return {
          cam: catmull([[p0[0], 16.0, p0[1]], [p1[0], 21.5, p1[1]], [p2[0], 26.0, p2[1]]], u),
          look: catmull([[l0[0], 21.0, l0[1]], [l1[0], 23.0, l1[1]], [l2[0], 25.0, l2[1]]], u),
          fov: 50,
          player: toW(10, 0),
        };
      }
      // lantern-top: từ gần buồng đèn Fresnel lùi ra toàn cảnh đảo đá + chùm sáng quét biển lúc chạng vạng
      const p0 = toW(14, -11), p1 = toW(32, -22), p2 = toW(58, -32);
      const l0 = toW(0, 0), l1 = toW(-4, 2), l2 = toW(-10, 4);
      return {
        cam: catmull([[p0[0], 33.8, p0[1]], [p1[0], 36.5, p1[1]], [p2[0], 41.0, p2[1]]], u),
        look: catmull([[l0[0], 31.8, l0[1]], [l1[0], 27.0, l1[1]], [l2[0], 21.0, l2[1]]], u),
        fov: 52,
        player: toW(12, 0),
      };
    };

    window.__sunset = {
      sceneCfg: null,
      enter(cfg) {
        this.sceneCfg = cfg;
        ctx.sky.state.lock = cfg.hour;
        ctx.sky.state.hour = cfg.hour;
        ctx.sky.state.real = cfg.hour;
        ctx.freeCam = true;
        ctx.player.frozen = true;
        const tr0 = camTrack(cfg.id, 0);
        // Đặt player gần khu vực để load đầy đủ địa hình, đảo hải đăng & kit model, nhưng không chắn khung hình
        const py = Math.max(0.5, ctx.terrain.heightAt(tr0.player[0], tr0.player[1]));
        ctx.player.teleport(tr0.player[0], tr0.player[1], py);
        ctx.player.root.visible = false; // quay phong cảnh bờ biển & hải đăng thuần điện ảnh
        if (ctx.post) {
          if (ctx.post.bloom) {
            ctx.post.bloom.enabled = true;
            ctx.post.bloom.strength = cfg.hour >= 18.0 ? 0.28 : 0.22;
            ctx.post.bloom.radius = 0.50;
            ctx.post.bloom.threshold = 0.86;
          }
          if (ctx.post.grade) {
            ctx.post.grade.uWarm.value = cfg.hour >= 18.0 ? 0.08 : 0.095;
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
        const u = smooth(t / dur);
        const tr = camTrack(cfg.id, u);
        if (Math.abs(ctx.camera.fov - tr.fov) > 0.05) {
          ctx.camera.fov = tr.fov;
          ctx.camera.updateProjectionMatrix();
        }
        ctx.camera.up.set(0, 1, 0);
        ctx.camera.position.set(...tr.cam);
        ctx.camera.lookAt(...tr.look);
        ctx.camera.updateMatrixWorld(true);

        // Chữ tiêu đề / chú thích theo tỉ lệ vàng (tắt trong lúc warmup)
        const card = document.getElementById('ssCard');
        const ttl = document.getElementById('ssTitle');
        const sub = document.getElementById('ssSub');
        const cap = document.getElementById('ssCap');
        if (isWarmup) {
          card.style.opacity = 0;
          cap.style.opacity = 0;
          return;
        }
        if (cfg.title) {
          const fIn = cfg.id === 'resort-beach' ? 0.382 : 0.55;
          const tEnd = cfg.id === 'lantern-top' ? dur + 1 : dur - 0.52;
          const op = fadeWin(t, fIn, tEnd, 0.382, 0.262);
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
  }, { hideText: MODE === 'stills' });

  await page.evaluate(() => {
    window.__trailerPauseLoop();
    window.__vClock.now = window.__vClock.origNow();
    window.__vClock.active = true;
  });

  return { page, errors };
}

async function warmupScene(page, cfg, steps = 110) {
  await page.evaluate(c => window.__sunset.enter(c), cfg);
  for (let i = 0; i < steps; i++) {
    await page.evaluate(() => {
      window.__vClock.now += 1000 / 60;
      window.__sunset.applyPose(0, true);
      window.__trailerStep(1 / 60);
    });
  }
  // Đảm bảo pose tại t=0 sau warmup
  await page.evaluate(() => {
    window.__sunset.applyPose(0, false);
    window.__island.post.render();
  });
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
      for (const cfg of SCENES) {
        const s0 = Date.now();
        await warmupScene(page, cfg, cfg.warm);
        const fTarget = Math.round(cfg.stillT * FPS);
        for (let f = 0; f <= fTarget; f++) {
          const t = f / FPS;
          await page.evaluate(t => {
            window.__vClock.now += 1000 / 60;
            window.__sunset.applyPose(t, false);
            window.__trailerStep(1 / 60);
          }, t);
        }
        const outPath = path.join(PREVIEW_DIR, `${cfg.id}.png`);
        await page.screenshot({ path: outPath });
        const stats = await page.evaluate(() => {
          const ctx = window.__island;
          return {
            hour: ctx.sky.state.hour,
            night: Number(ctx.sky.state.night.toFixed(3)),
            lhLoaded: ctx.lighthouse.loaded,
            lhLit: Number(ctx.lighthouse.light.lit.toFixed(3)),
            calls: ctx.renderer.info.render.calls,
            tris: ctx.renderer.info.render.triangles,
            cam: ctx.camera.position.toArray().map(v => Number(v.toFixed(1))),
          };
        });
        console.log(`[preview] ${cfg.id} (${((Date.now() - s0) / 1000).toFixed(1)}s):`, JSON.stringify(stats));
      }
      if (errors.length) console.log('[console errors]', [...new Set(errors)].slice(0, 10));
      await page.close();
    } else if (MODE === 'stills') {
      const { page, errors } = await setupPage(browser, { dpr: 2, hideText: true });
      for (const cfg of SCENES) {
        const s0 = Date.now();
        await warmupScene(page, cfg, cfg.warm);
        const fTarget = Math.round(cfg.stillT * FPS);
        for (let f = 0; f <= fTarget; f++) {
          const t = f / FPS;
          await page.evaluate(t => {
            window.__vClock.now += 1000 / 60;
            window.__sunset.applyPose(t, true);
            window.__trailerStep(1 / 60);
          }, t);
        }
        const outPath = path.join(OUT_DIR, cfg.stillName);
        await page.screenshot({ path: outPath });
        console.log(`[4K still] ${cfg.stillName} (${((Date.now() - s0) / 1000).toFixed(1)}s)`);
      }
      if (errors.length) console.log('[console errors]', [...new Set(errors)].slice(0, 10));
      await page.close();
    } else if (MODE === 'video') {
      const { page, errors } = await setupPage(browser, { dpr: 1, hideText: false });
      for (let si = 0; si < SCENES.length; si++) {
        const cfg = SCENES[si];
        const sDir = path.join(FRAMES_DIR, `${String(si + 1).padStart(2, '0')}-${cfg.id}`);
        fs.mkdirSync(sDir, { recursive: true });
        const s0 = Date.now();
        await warmupScene(page, cfg, cfg.warm);
        for (let f = 0; f < SCENE_FRAMES; f++) {
          const t = f / FPS;
          await page.evaluate(t => {
            window.__vClock.now += 1000 / 60;
            window.__sunset.applyPose(t, false);
            window.__trailerStep(1 / 60);
          }, t);
          const fPath = path.join(sDir, `f_${String(f).padStart(4, '0')}.png`);
          await page.screenshot({ path: fPath });
        }
        console.log(`[video frames] ${cfg.id}: ${SCENE_FRAMES} frames in ${((Date.now() - s0) / 1000).toFixed(1)}s`);
      }
      if (errors.length) console.log('[console errors]', [...new Set(errors)].slice(0, 10));
      await page.close();
    }
  } finally {
    if (browser) await browser.close();
    try { serverProc.kill(); } catch {}
    console.log(`[done] mode=${MODE} total=${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}

run().catch(e => { console.error(e); process.exit(1); });
