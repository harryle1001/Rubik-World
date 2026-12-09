// tools/post-ab.mjs — So sánh A/B hậu kỳ ở chế độ ĐIỆN THOẠI (390×844, DPR 2, UA iPhone): bản cũ (không bloom, không ấm/lạnh) vs mới (bloom nhẹ post.setGlow + ấm sáng/lạnh tối uSplit).
// Chạy: node server/index.js &  rồi  node tools/post-ab.mjs [--out=thu/muc/anh] [--q=1] [--glow=0.382]
// Mỗi điểm (cổng trường 13h · quảng trường 18h giờ vàng · bến 21h đèn): ms/khung đồng bộ GPU (20 lần post.render + readPixels 1 px chặn tới khi GPU xong),
// FPS thực (rAF, 144 khung), 1% low; ảnh <điểm>-truoc.png / <điểm>-sau.png. Đo trên card PC → chỉ so tương đối (% tăng), không phải FPS máy thật.
import { createRequire } from 'module';
import fs from 'fs';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3000/ocean.html', OUT = arg('out'), Q = +(arg('q') ?? 1), GLOW = +(arg('glow') ?? 0.382);
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(URL);
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
const fr = page.frames().find(f => f.url().includes('/school/'));
if (fr) { const b = fr.getByText('Chỉ xem, chưa chơi'); if (await b.count().catch(() => 0)) await b.first().click({ force: true, timeout: 5000 }).catch(() => {}); }
await page.waitForFunction(() => !__island.player.frozen, null, { timeout: 30000 }).catch(() => {});
await page.locator('button.go[data-a="guest"]').first().click({ timeout: 5000 }).catch(() => {});   // ▶ Chơi ngay (khách) → ảnh không bị hộp đăng nhập che
for (let i = 0; i < 6; i++) { await page.waitForTimeout(1500); const b = page.getByText(/Bỏ qua/); const n = await b.count().catch(() => 0); for (let k = 0; k < n; k++) await b.nth(k).click({ timeout: 1500, force: true }).catch(() => {}); }   // bỏ đoạn mở đầu + hướng dẫn Coach Ru
await page.evaluate(q => __island.setQuality(q, true), Q);
const L = await page.evaluate(async () => { const l = await import('/js/island/layout.js'), p = await import('/js/island/sample/plaza.js'); return { spawn: l.SPAWN, plaza: [p.PLAZA.x, p.PLAZA.z] }; });
const G = -Math.PI / 2 + 0.75;   // hướng nhìn cổng trường (như perf-mobile.mjs)
const spots = [['cong-truong-13h', L.spawn, G, 13], ['cong-truong-18h', L.spawn, G, 18], ['cong-truong-21h', L.spawn, G, 21], ['quang-truong-13h', L.plaza, Math.PI / 2, 13]];
const measure = () => page.evaluate(async () => {
  const c = __island, gl = c.renderer.getContext(), px = new Uint8Array(4), gpu = [];
  for (let i = 0; i < 23; i++) { const s = performance.now(); c.post.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i >= 3) gpu.push(performance.now() - s); }   // 3 khung đầu: biên dịch shader
  gpu.sort((a, b) => a - b);
  const dts = []; let last = 0; await new Promise(r => { const f = t => { if (last) dts.push(t - last); last = t; dts.length < 144 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  dts.sort((a, b) => a - b); const avg = dts.reduce((s, x) => s + x, 0) / dts.length, p99 = dts[Math.floor(dts.length * 0.99)];
  return { gpuMs: +gpu[gpu.length >> 1].toFixed(2), fps: +(1000 / avg).toFixed(1), low1: +(1000 / p99).toFixed(1) };
});
const rows = [];
for (const [name, [x, z], yaw, hour] of spots) {
  await page.evaluate(([x, z, yaw, hour]) => { const c = __island, p = c.player; c.sky.state.lock = hour; p.teleport(x, z); p.cam.yaw = yaw; p.cam.pitch = 0.3; p.cam.dist = 11; p.snapCamera(); }, [x, z, yaw, hour]);
  await page.waitForTimeout(4000);
  for (const [tag, g] of [['truoc', 0], ['sau', GLOW]]) {
    await page.evaluate(g => { __island.post.setGlow(g); __island.post.grade.uSplit.value = g ? 0.382 : 0; }, g); await page.waitForTimeout(500);
    const m = await measure();
    if (OUT) await page.screenshot({ path: `${OUT}/${name}-${tag}.png` });
    rows.push({ diem: name, glow: g, ...m, bloomUnreal: await page.evaluate(() => __island.post.bloom.enabled) });
  }
}
// Chi phí RIÊNG glow 1/8 + pass chỉnh màu (đo xen kẽ tắt/bật 9 vòng × 30 lần, lấy trung vị → ít nhiễu khi card đang chạy việc khác)
const passCost = await page.evaluate(g => {
  const c = __island, P = c.post, gl = c.renderer.getContext(), px = new Uint8Array(4), pass = P.composer.passes[P.composer.passes.length - 1], gp = P.composer.passes[P.composer.passes.length - 2], rb = P.composer.readBuffer;
  const run = v => { P.setGlow(v); P.grade.uSplit.value = v ? 0.382 : 0; const s = performance.now(); for (let i = 0; i < 30; i++) { gp.render(c.renderer, null, rb); pass.render(c.renderer, null, rb, 0, false); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - s) / 30; };
  run(0); run(g); const a = [], b = []; for (let k = 0; k < 9; k++) { a.push(run(0)); b.push(run(g)); }
  const med = x => x.sort((p, q) => p - q)[x.length >> 1]; P.setGlow(g);
  return { truocMs: +med(a).toFixed(3), sauMs: +med(b).toFixed(3), px: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
}, GLOW);
console.log(`Pass chỉnh màu (${passCost.px.join('×')} px): ${passCost.truocMs} → ${passCost.sauMs} ms/khung (+${(passCost.sauMs - passCost.truocMs).toFixed(3)} ms)`);
console.table(rows);
for (let i = 0; i < rows.length; i += 2) console.log(`${rows[i].diem}: GPU ${rows[i].gpuMs} → ${rows[i + 1].gpuMs} ms (${(((rows[i + 1].gpuMs / rows[i].gpuMs) - 1) * 100).toFixed(1)}%)`);
rows.push({ diem: 'pass-rieng', ...passCost });
console.log(errors.length ? 'LỖI CONSOLE:\n' + errors.join('\n') : 'Không lỗi console');
if (OUT) fs.writeFileSync(`${OUT}/ket-qua.json`, JSON.stringify({ rows, errors }, null, 1));
await browser.close();
