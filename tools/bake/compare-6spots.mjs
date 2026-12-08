// node tools/bake/compare-6spots.mjs --url=http://localhost:3691 --out=<dir> [--mobile]
// So sánh 6 điểm của bot-choi-thu/rubik-3d (trước ?nolm vs sau lightmap KTX2 ngày+đêm) + đỉnh Hải đăng + đo FPS & VRAM.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { launchArgs } from '../lib/launch-args.mjs';

const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const has = k => process.argv.includes(`--${k}`);
const BASE = (arg('url') || 'http://localhost:3691').replace(/\/$/, '');
const OUT = arg('out') || 'E:/CLAUDE CODE/Rubik-World-lm-ngay-dem/tools/bake/logs/compare';
const MOBILE = has('mobile');
fs.mkdirSync(OUT, { recursive: true });

const VIEW_OPTS = MOBILE ? {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
} : { viewport: { width: 1280, height: 720 } };

async function runPass(label, query) {
  const errors = [];
  const failedReqs = [];
  const browser = await chromium.launch({ args: launchArgs('--enable-precise-memory-info') });
  const ctx = await browser.newContext(VIEW_OPTS);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_INTERNET/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) failedReqs.push(`HTTP ${r.status()} ${r.url().replace(BASE, '')}`); });
  await page.addInitScript(() => { try { performance.setResourceTimingBufferSize(5000); localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch {} });
  await page.goto(`${BASE}/${query}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 180000 });
  await page.locator('#accBox [data-a="guest"]').click({ force: true }).catch(() => {});
  const clearCutscenes = async () => {
    for (let i = 0; i < 30; i++) {
      const busy = await page.evaluate(() => {
        const sk = document.querySelector('#intro .sk');
        if (sk && sk.getBoundingClientRect().width > 0) { sk.click(); return true; }
        const ss = document.querySelector('#stSay button[data-s]') || document.querySelector('#stSay button.nx') || document.querySelector('[data-s]');
        if (ss && ss.getBoundingClientRect().width > 0) { ss.click(); return true; }
        if (document.getElementById('stSay')) {
          dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
          return true;
        }
        return document.body.classList.contains('st-cut') || (__island.player && __island.player.frozen);
      }).catch(() => false);
      if (!busy) break;
      await page.waitForTimeout(400);
    }
  };
  await page.waitForTimeout(3500);
  await clearCutscenes();
  await page.waitForTimeout(800);
  await clearCutscenes();
  await page.evaluate((mob) => {
    if (__island.setQuality) __island.setQuality(mob ? 1 : 0, true, 0);
  }, MOBILE);
  await page.waitForTimeout(500);
  const glInfo = await page.evaluate(() => {
    const r = __island.renderer, gl = r.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown',
      pixelRatio: r.getPixelRatio(),
      quality: __island.qualityLevel ?? null,
      viewport: { width: innerWidth, height: innerHeight },
    };
  });
  await page.evaluate(async () => {
    const B = await import('/js/island/baked.js');
    await B.waitBakedIdle(15000);
    const c = __island;
    c.renderer.info.autoReset = false;
    const P = window.__bench = { n: 0, calls: 0, tris: 0, ms: 0, fr: [], last: performance.now() };
    const r = c.post.render;
    c.post.render = function () {
      c.renderer.info.reset();
      const s = performance.now(); r.call(this);
      P.ms += performance.now() - s; P.n++;
      P.calls += c.renderer.info.render.calls; P.tris += c.renderer.info.render.triangles;
    };
    (function loop() { const now = performance.now(); P.fr.push(now - P.last); P.last = now; requestAnimationFrame(loop); })();
  });

  const spots = await page.evaluate(async () => {
    const l = await import('/js/island/layout.js');
    const p = await import('/js/island/sample/plaza.js');
    const A = await import('/js/island/academy/plan.js');
    const S = await import('/js/island/sea/site.js');
    const D = await import('/js/island/destiny-plan.js');
    const lh = await import('/js/island/lighthouse/plan.js');
    const e = l.EXTRA.find(x => x.id === 'K').r;
    const cLh = lh.toWorld(0, 0);
    const wLh = lh.toWorld(lh.T.R0 - 1.5, 0);
    const yawLh = Math.atan2(wLh[0] - cLh[0], wLh[1] - cLh[1]);
    const yawPier = Math.atan2(-S.BAY.D[0], -S.BAY.D[1]) + 0.18;
    return [
      ['01-cong-truong', l.SPAWN, -Math.PI / 2 + 0.75, 0.3, 11, null],
      ['02-quang-truong', [p.PLAZA.x - 8.5, p.PLAZA.z + 2.0], -Math.PI / 2 + 0.18, 0.24, 10, null],
      ['03-san-bay', [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], 0, 0.3, 11, null],
      ['04-hoc-vien-san', A.toWorld(-8, -40), 0, 0.25, 12, null],
      ['05-lang-chai', S.toW(12, S.PIER_V), yawPier, 0.26, 9, S.DECK_Y + 0.1],
      ['06-rung-thien-dinh', [D.LAKE.x, D.LAKE.z + D.LAKE.r + 4], 0, 0.25, 11, null],
      ['07-hai-dang-dinh', [wLh[0], wLh[1]], yawLh, 0.22, 8, lh.Y0 + lh.T.DECK + 0.1],
    ];
  });

  const measureFps = async () => {
    await page.waitForTimeout(1800);
    await page.evaluate(() => Object.assign(__bench, { n: 0, calls: 0, tris: 0, ms: 0, fr: [] }));
    const wt0 = Date.now();
    await page.waitForFunction(() => __bench.n >= 75, null, { timeout: 45000 }).catch(() => {});
    const wall = (Date.now() - wt0) / 1000;
    const m = await page.evaluate(() => {
      const fr = [...__bench.fr].sort((a, b) => a - b);
      const p99Ms = fr.length ? +fr[Math.min(fr.length - 1, Math.floor(fr.length * 0.99))].toFixed(1) : null;
      return {
        n: __bench.n,
        calls: Math.round(__bench.calls / Math.max(1, __bench.n)),
        tris: Math.round(__bench.tris / Math.max(1, __bench.n)),
        renderMs: +(__bench.ms / Math.max(1, __bench.n)).toFixed(2),
        p99Ms,
        quality: __island.qualityLevel ?? null,
        pixelRatio: __island.renderer.getPixelRatio(),
        textures: __island.renderer.info.memory.textures,
        usedJSHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      };
    });
    m.fps = +(m.n / Math.max(0.1, wall)).toFixed(1);
    return m;
  };

  const sampleRgb = async (pngBuf) => page.evaluate(async (b64) => {
    const res = await fetch('data:image/png;base64,' + b64);
    const bmp = await createImageBitmap(await res.blob());
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
    const ctx2 = cv.getContext('2d'); ctx2.drawImage(bmp, 0, 0);
    let r = 0, g = 0, b = 0, n = 0;
    for (const [fx, fy] of [[0.5, 0.5], [0.35, 0.45], [0.65, 0.45], [0.5, 0.65]]) {
      const d = ctx2.getImageData(Math.floor(bmp.width * fx), Math.floor(bmp.height * fy), 1, 1).data;
      r += d[0]; g += d[1]; b += d[2]; n++;
    }
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  }, pngBuf.toString('base64'));

  const tag = MOBILE ? `${label}-mob` : label;
  const rows = [];
  for (const [sname, [x, z], yaw, pitch, dist, yOpt] of spots) {
    await page.evaluate(async ([x, z, yaw, pitch, dist, yOpt]) => {
      const p = __island.player;
      p.vehicle = null;
      if (__island.sky?.state) { __island.sky.state.lock = 13; __island.sky.state.hour = 13; }
      p.teleport(x, z, yOpt ?? undefined);
      p.cam.yaw = yaw; p.cam.pitch = pitch; p.cam.dist = dist;
      p.snapCamera && p.snapCamera();
      const B = await import('/js/island/baked.js');
      B.updateBaked(1, p.pos);
    }, [x, z, yaw, pitch, dist, yOpt]);
    await page.waitForTimeout(1600);
    await clearCutscenes();
    await page.evaluate(async () => {
      const B = await import('/js/island/baked.js');
      await B.waitBakedIdle(15000);
    });
    const dayM = await measureFps();
    const dayBuf = await page.screenshot({ path: path.join(OUT, `${sname}-${tag}-ngay.png`) });
    const dayRgb = await sampleRgb(dayBuf);

    // Đêm (22h)
    await page.evaluate(async () => {
      if (__island.sky?.state) { __island.sky.state.lock = 22; __island.sky.state.hour = 22; }
    });
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
      const B = await import('/js/island/baked.js');
      B.updateBaked(1, __island.player.pos);
      await B.waitBakedIdle(15000);
    });
    await page.waitForTimeout(800);
    const nightM = await measureFps();
    const nightBuf = await page.screenshot({ path: path.join(OUT, `${sname}-${tag}-dem.png`) });
    const nightRgb = await sampleRgb(nightBuf);

    const activeLm = await page.evaluate(async () => {
      const B = await import('/js/island/baked.js');
      return B.bakedDebug.activeZones;
    });
    rows.push({
      spot: sname, dayFps: dayM.fps, dayRenderMs: dayM.renderMs, dayP99Ms: dayM.p99Ms, dayCalls: dayM.calls, dayQuality: dayM.quality, dayPr: dayM.pixelRatio, dayRgb, dayTextures: dayM.textures,
      nightFps: nightM.fps, nightRenderMs: nightM.renderMs, nightP99Ms: nightM.p99Ms, nightQuality: nightM.quality, nightPr: nightM.pixelRatio, nightRgb, nightTextures: nightM.textures, activeLm,
    });
  }

  const endInfo = await page.evaluate(async () => {
    const B = await import('/js/island/baked.js');
    let ktxBytes = 0, ktxCount = 0;
    for (const e of performance.getEntriesByType('resource')) {
      if (/\.ktx2(\?|$)/i.test(e.name)) { ktxBytes += e.transferSize || 0; ktxCount++; }
    }
    return {
      registeredZones: B.bakedDebug.registered,
      activeZones: B.bakedDebug.activeZones,
      loads: B.bakedDebug.loads,
      unloads: B.bakedDebug.unloads,
      nightLoads: B.bakedDebug.nightLoads,
      nightUnloads: B.bakedDebug.nightUnloads,
      ktxCount,
      ktxKB: Math.round(ktxBytes / 1024),
      textures: __island.renderer.info.memory.textures,
      usedJSHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    };
  });

  await browser.close();
  return { label: tag, mobile: MOBILE, glInfo, errors, failedReqs, rows, endInfo };
}

const before = await runPass('truoc', '?nolm');
const after = await runPass('sau', '');
const report = { mobile: MOBILE, before, after };
const outJson = MOBILE ? 'so-sanh-mobile.json' : 'so-sanh.json';
fs.writeFileSync(path.join(OUT, outJson), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
