// tools/slope-shot.mjs — Ảnh trước/sau sửa dốc: đặt nhân vật dưới chân dốc, cho đi lên (vòng game thật) rồi chụp + ghi độ cao leo được.
// Chạy: node tools/slope-shot.mjs <thư-mục> <hậu-tố> [--url=http://localhost:3000]   (bản cũ: chạy server nhánh cũ ở cổng khác)
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const OUT = process.argv[2] || 'docs/shots/slope', SFX = process.argv[3] || 'sau';
const URL = (process.argv.find(a => a.startsWith('--url=')) || '--url=http://localhost:3000').slice(6);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch (e) {} });
await page.goto(URL + '/ocean.html');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => { document.getElementById('accBox') && document.getElementById('accBox').remove(); Object.defineProperty(__island.sky.state, 'hour', { get: () => 10, set() {}, configurable: true }); });
await page.evaluate(() => setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(6000);
// [tên, điểm đầu (x,z), điểm đích (x,z), hướng camera]: chỗ trước đây kẹt
const SPOTS = await page.evaluate(async () => {
  const RG = await import('/js/island/regions/plan.js'), d = await import('/js/island/destiny-plan.js'), V = RG.REGIONS.find(r => r.id === 'village'), S = RG.REGIONS.find(r => r.id === 'snow');
  return [
    ['lang-co-ruong-bac-thang', V.toWorld(-40, 10), V.toWorld(-62, 10)],
    ['rung-thien-dinh-khe-doc', [d.STONES[1][0], d.STONES[1][1] + 0.4], [d.RAMP.x, d.RAMP.z1 + 2]],
    ['nui-tuyet-suon-nui', S.toWorld(0, 75), S.toWorld(0, 40)],
  ];
});
const rows = [];
for (const [name, a, b] of SPOTS) {
  const r = await page.evaluate(async ({ a, b }) => {
    const c = __island, P = c.player, sup = (x, z, y) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, y) : -99), sleep = ms => new Promise(r => setTimeout(r, ms));
    P.teleport(a[0], a[1], sup(a[0], a[1], 99)); P.snapCamera(); await sleep(2500);
    const y0 = P.pos.y, ux = b[0] - a[0], uz = b[1] - a[1], L = Math.hypot(ux, uz); P.cam.yaw = Math.atan2(-ux, -uz); P.snapCamera();
    const U = P.update; P.update = () => {};   // mô phỏng đồng bộ 1/30 s (máy ảo chậm: không phụ thuộc FPS), rồi trả lại vòng game để camera theo
    for (let i = 0; i < 300; i++) { if (P.frozen) P.frozen = false; const q = P.pos, l = Math.hypot(b[0] - q.x, b[1] - q.z); if (l < 1) break; P.cam.yaw = Math.atan2(-ux, -uz); P.input.x = 0; P.input.z = -0.9; U(1 / 30); }
    P.input.z = 0; P.update = U; P.snapCamera(); await sleep(1500); const q = P.pos; return { climb: +(q.y - y0).toFixed(2), left: +Math.hypot(b[0] - q.x, b[1] - q.z).toFixed(1), of: +L.toFixed(1) };
  }, { a, b });
  await page.screenshot({ path: `${OUT}/${name}-${SFX}.png` });
  rows.push({ name, ...r }); console.log(name, JSON.stringify(r));
}
fs.writeFileSync(`${OUT}/shots-${SFX}.json`, JSON.stringify(rows, null, 1));
await browser.close();
