// node tools/bake/compare-6spots.mjs --url=http://localhost:3691 --out=<dir> [--zones=...]
// So sánh 6 điểm của bot-choi-thu/rubik-3d (trước ?nobake/?nolm vs sau lightmap 4096 KTX2 ngày+đêm) + đỉnh Hải đăng + đo FPS không tụt.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { launchArgs } from '../lib/launch-args.mjs';

const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const BASE = (arg('url') || 'http://localhost:3691').replace(/\/$/, '');
const OUT = arg('out') || 'C:/Users/Admin/.gemini/antigravity/brain/06bec8b2-33f0-4c97-b496-cd0a779849eb/scratch/compare';
fs.mkdirSync(OUT, { recursive: true });

async function runPass(label, query) {
  const errors = [];
  const browser = await chromium.launch({ args: launchArgs('--enable-precise-memory-info') });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_INTERNET/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
  await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch {} });
  await page.goto(`${BASE}/${query}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 180000 });
  await page.locator('#accBox [data-a="guest"]').click({ force: true }).catch(() => {});
  await page.waitForTimeout(3500);
  for (let i = 0; i < 20; i++) {
    await page.locator('#intro .sk').click({ timeout: 250 }).catch(() => {});
    const skipBtn = page.locator('#stSay button', { hasText: /Bỏ qua|Tiếp/i }).first();
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click({ force: true }).catch(() => {});
      await page.waitForTimeout(350);
    } else {
      const frozen = await page.evaluate(() => document.body.classList.contains('st-cut') || (__island.player && __island.player.frozen)).catch(() => false);
      if (!frozen) break;
      await page.waitForTimeout(350);
    }
  }
  await page.evaluate(() => {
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
    const yawLh = Math.atan2(wLh[0] - cLh[0], wLh[1] - cLh[1]) + Math.PI;
    return [
      ['01-cong-truong', l.SPAWN, -Math.PI / 2 + 0.75, 0.3, 11, null],
      ['02-quang-truong', [p.PLAZA.x, p.PLAZA.z], Math.PI / 2, 0.3, 11, null],
      ['03-san-bay', [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], 0, 0.3, 11, null],
      ['04-hoc-vien-san', A.toWorld(-8, -40), 0, 0.25, 12, null],
      ['05-lang-chai', S.toW(12, S.PIER_V), -Math.PI / 2, 0.25, 11, null],
      ['06-rung-thien-dinh', [D.LAKE.x, D.LAKE.z + D.LAKE.r + 4], 0, 0.25, 11, null],
      ['07-hai-dang-dinh', [wLh[0], wLh[1]], yawLh, 0.15, 7, lh.Y0 + lh.T.DECK + 0.1],
    ];
  });

  const measureFps = async () => {
    await page.waitForTimeout(2200);
    await page.evaluate(() => Object.assign(__bench, { n: 0, calls: 0, tris: 0, ms: 0, fr: [] }));
    const wt0 = Date.now();
    await page.waitForFunction(() => __bench.n >= 75, null, { timeout: 45000 }).catch(() => {});
    const wall = (Date.now() - wt0) / 1000;
    const m = await page.evaluate(() => ({
      n: __bench.n,
      calls: Math.round(__bench.calls / Math.max(1, __bench.n)),
      tris: Math.round(__bench.tris / Math.max(1, __bench.n)),
      renderMs: +(__bench.ms / Math.max(1, __bench.n)).toFixed(2),
    }));
    m.fps = +(m.n / Math.max(0.1, wall)).toFixed(1);
    return m;
  };

  const sampleRgb = async (pngBuf) => page.evaluate(async (b64) => {
    const res = await fetch('data:image/png;base64,' + b64);
    const bmp = await createImageBitmap(await res.blob());
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
    const ctx = cv.getContext('2d'); ctx.drawImage(bmp, 0, 0);
    let r = 0, g = 0, b = 0, n = 0;
    for (const [fx, fy] of [[0.5, 0.5], [0.35, 0.45], [0.65, 0.45], [0.5, 0.28]]) {
      const d = ctx.getImageData(Math.floor(bmp.width * fx), Math.floor(bmp.height * fy), 1, 1).data;
      r += d[0]; g += d[1]; b += d[2]; n++;
    }
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  }, pngBuf.toString('base64'));

  const rows = [];
  for (const [sname, [x, z], yaw, pitch, dist, yOpt] of spots) {
    await page.evaluate(([x, z, yaw, pitch, dist, yOpt]) => {
      const p = __island.player;
      p.vehicle = null;
      if (__island.sky?.state) { __island.sky.state.lock = 13; __island.sky.state.hour = 13; }
      p.teleport(x, z, yOpt ?? undefined);
      p.cam.yaw = yaw; p.cam.pitch = pitch; p.cam.dist = dist;
      p.snapCamera && p.snapCamera();
    }, [x, z, yaw, pitch, dist, yOpt]);
    await page.waitForTimeout(800);
    const dayM = await measureFps();
    const dayBuf = await page.screenshot({ path: path.join(OUT, `${sname}-${label}-ngay.png`) });
    const dayRgb = await sampleRgb(dayBuf);

    // Đêm (22h)
    await page.evaluate(() => {
      if (__island.sky?.state) { __island.sky.state.lock = 22; __island.sky.state.hour = 22; }
    });
    await page.waitForTimeout(2400);
    const nightM = await measureFps();
    const nightBuf = await page.screenshot({ path: path.join(OUT, `${sname}-${label}-dem.png`) });
    const nightRgb = await sampleRgb(nightBuf);

    rows.push({ spot: sname, dayFps: dayM.fps, dayCalls: dayM.calls, dayRgb, nightFps: nightM.fps, nightRgb });
  }

  const stats = await page.evaluate(async () => {
    const B = await import('/js/island/baked.js');
    return B.bakedStats;
  });

  await browser.close();
  return { label, errors, rows, bakedZones: Object.keys(stats).length };
}

const before = await runPass('truoc', '?nolm');
const after = await runPass('sau', '');
const report = { before, after };
fs.writeFileSync(path.join(OUT, 'so-sanh.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
