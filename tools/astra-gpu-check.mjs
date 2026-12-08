// Đo GPU và FPS ở cổng trường; chạy qua gpu-chay, không dùng phần mềm giả lập.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { launchArgs } from './lib/launch-args.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const phi = 1.61803, duration = Math.round(phi * 10000);
const url = process.argv[2], output = process.argv[3];
const browser = await chromium.launch({ args: launchArgs() });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.school?.ready && __island.warmed && !__island.loading?.veil, null, { timeout: 600000 });
  await page.locator('button[data-a="guest"]').click({ timeout: 30000 }).catch(() => {});
  for (let i = 0; i < 20; i++) {
    const busy = await page.evaluate(() => {
      const s = document.querySelector('#intro .sk, #stSay button.nx, [data-s]');
      if (s && s.offsetParent) s.click();
      return document.body.classList.contains('st-cut') || __island.player.frozen || !!document.getElementById('intro');
    });
    if (!busy) break;
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(duration); // để dựng cảnh và tải tài nguyên ổn định trước khi lấy mẫu
  const result = await page.evaluate(async duration => {
    const c = __island, R = c.renderer, gl = R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
    R.info.autoReset = false;
    let calls = 0, tris = 0, rN = 0;
    const origR = c.post.render;
    c.post.render = function () { R.info.reset(); origR.call(this); rN++; calls += R.info.render.calls; tris += R.info.render.triangles; };
    const frames = []; let start;
    await new Promise(resolve => { function tick(t) { if (start === undefined) start = t; frames.push(t); if (t - start >= duration) resolve(); else requestAnimationFrame(tick); } requestAnimationFrame(tick); });
    c.post.render = origR;
    const intervals = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
    const dur = frames.at(-1) - frames[0];
    return {
      renderer,
      qLevel: c.qualityLevel,
      pr: +R.getPixelRatio().toFixed(2),
      calls: Math.round(calls / Math.max(1, rN)),
      trisK: Math.round(tris / Math.max(1, rN) / 1000),
      frames: intervals.length,
      durationMs: dur,
      fps: intervals.length * 1000 / dur,
      p95Ms: intervals[Math.floor(intervals.length * 0.95)],
      p99Ms: intervals[Math.floor(intervals.length * 0.99)],
      hidden: document.hidden
    };
  }, duration);
  writeFileSync(output, JSON.stringify(result, null, 2)); console.log(JSON.stringify(result));
  if (!/1080 Ti/i.test(result.renderer || '') || /swiftshader/i.test(result.renderer || '')) process.exitCode = 1;
} finally { await browser.close(); }
