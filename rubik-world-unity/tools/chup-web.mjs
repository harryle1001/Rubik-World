// tools/chup-web.mjs — chụp bản WEB (Three.js) đúng 5 góc của bản Unity (DieuPhoi.GOC), mỗi góc giờ vàng 16:48 và đêm 22:00.
// Máy chủ web chạy từ worktree riêng D:\CLAUDE CODE\RubikWorld-web-sosanh (commit dd7c6a8, nhánh gộp 3h), cổng 3021:
//   cd "D:/CLAUDE CODE/RubikWorld-web-sosanh" && PORT=3021 node server/index.js
//   node tools/chup-web.mjs <thư-mục-ra> [--url=http://localhost:3021] [--w=1600 --h=900]
// Camera: khoá vị trí/điểm nhìn mỗi khung (giống tools/unify-shots.mjs), fov 42° như Unity, ẩn HUD.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/CLAUDE CODE/RubikWorld-web-sosanh/package.json');
const { chromium } = require('playwright');
const A = process.argv.slice(2), OUT = A[0] || 'Shots/so-sanh';
const arg = k => (A.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3021', W = +(arg('w') || 1600), H = +(arg('h') || 900);
fs.mkdirSync(OUT, { recursive: true });
// cùng bảng với Assets/RubikWorld/Scripts/DieuPhoi.cs (toạ độ web)
const GOC = [
  ['1-bo-de-nhin-ra', [-110.6, 2.2, 12.6], [-80, 5.4, 8]],
  ['2-bung-binh', [-70, 9.5, -13], [-88.14, 4.5, 9]],
  ['3-cong-truong', [-72.5, 2.4, 9], [-30, 8, 9]],
  ['4-duong-vong', [-66.5, 2.6, -63.5], [-88, 2.4, -26]],
  ['5-tren-cao', [-196, 89, 108], [-48, 2, -4]],
];
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const loi = []; page.on('pageerror', e => loi.push(e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.grade', '3'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.opening', '1'); } catch (e) {} });
await page.goto(URL + '/ocean.html');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 30000 }).catch(() => {});
await page.waitForTimeout(600);
await page.evaluate(() => {
  document.getElementById('accBox')?.remove();
  const st = document.createElement('style');
  st.textContent = 'body > *:not(canvas) { visibility: hidden !important; } canvas { visibility: visible !important; }';
  document.head.appendChild(st);
  const c = __island, pr = c.post.render.bind(c.post);
  // đặt camera ngay trước khi vẽ (không phụ thuộc chế độ camera / đoạn dẫn chuyện đang chạy)
  c.post.render = function () { if (window.__cam) { const k = c.camera; k.fov = 42; k.updateProjectionMatrix(); k.position.set(...__cam.cam); k.lookAt(...__cam.look); k.updateMatrixWorld(); } return pr(...arguments); };
  setInterval(() => { if (document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400);
  window.__gio = 16.8;
  Object.defineProperty(c.sky.state, 'hour', { get: () => window.__gio, set() {}, configurable: true });
});
const info = [];
for (const [ten, gio] of [['ngay', 16.8], ['dem', 22]]) {
  await page.evaluate(g => { window.__gio = g; }, gio);
  for (const [id, cam, look] of GOC) {
    await page.evaluate(([cam, look]) => { window.__cam = { cam, look }; __island.player.frozen = true; }, [cam, look]);
    await page.waitForTimeout(4200);
    const f = `${OUT}/web-${id}-${ten}.png`;
    await page.screenshot({ path: f });
    const ri = await page.evaluate(() => { const r = __island.renderer.info.render; return { calls: r.calls, tris: r.triangles }; });
    info.push({ id, ten, ...ri }); console.log('chụp', f, JSON.stringify(ri));
  }
}
fs.writeFileSync(`${OUT}/web-info.json`, JSON.stringify({ url: URL, loi, info }, null, 1));
await browser.close();
console.log('XONG', loi.length, 'lỗi trang');
