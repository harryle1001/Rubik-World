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
  await page.waitForFunction(() => window.__island?.school?.ready && __island.warmed, null, { timeout: 600000 });
  await page.locator('button[data-a="guest"]').click({ timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(duration); // để dựng cảnh và tải tài nguyên ổn định trước khi lấy mẫu
  const result = await page.evaluate(async duration => {
    const c = __island.renderer.getContext(), ext = c.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
    const frames = []; let start;
    await new Promise(resolve => { function tick(t) { if (start === undefined) start = t; frames.push(t); if (t - start >= duration) resolve(); else requestAnimationFrame(tick); } requestAnimationFrame(tick); });
    const intervals = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
    return { renderer, frames: intervals.length, durationMs: frames.at(-1) - frames[0], fps: intervals.length * 1000 / (frames.at(-1) - frames[0]), p99Ms: intervals[Math.floor(intervals.length * 0.99)], hidden: document.hidden };
  }, duration);
  writeFileSync(output, JSON.stringify(result, null, 2)); console.log(JSON.stringify(result));
  if (!/1080 Ti/i.test(result.renderer || '') || /swiftshader/i.test(result.renderer || '')) process.exitCode = 1;
} finally { await browser.close(); }
