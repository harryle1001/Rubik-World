// tools/c3d-capture-8vat.mjs — Chụp 8 vật concept3d trong game (dọc 390×844 + ngang 844×390) và đo draw call trước/sau trên GPU.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { launchArgs } from './lib/launch-args.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const URL = process.argv[2] || 'http://localhost:3088/ocean.html';
const OUT = process.argv[3] || 'E:/CLAUDE CODE/antigravity-viec/ket-qua/20261206-171048-thi-cong-rubik-3d-dung-8-vat-blender-theo-concept/shots';
fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.intro', '1'); } catch (e) {} });

await page.goto(URL);
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.c3dProps && __island.c3dProps.loaded === 8, null, { timeout: 120000 });
for (let k = 0; k < 20; k++) {
  const busy = await page.evaluate(() => {
    const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click();
    const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click();
    for (const b of document.querySelectorAll('button')) {
      if (/Bỏ qua|Chơi ngay|Xong/.test(b.textContent) && b.offsetParent) b.click();
    }
    return !!g || document.body.classList.contains('st-cut') || (__island.player && __island.player.frozen);
  });
  if (!busy) break;
  await page.waitForTimeout(500);
}
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 60000 }).catch(() => {});

// Đo draw call & triangles trước/sau khi bật c3dProps tại Quảng trường
const metrics = await page.evaluate(() => {
  const c = __island;
  c.sky.state.lock = 14;
  c.freeCam = true;
  const [px, pz] = [-26, 0];
  c.camera.position.set(px + 25, 16, pz + 28);
  c.camera.lookAt(px - 8, 3, pz);
  c.renderer.info.autoReset = false;
  const measure = (vis) => {
    c.c3dProps.group.visible = vis;
    c.renderer.info.reset();
    c.renderer.render(c.scene, c.camera);
    return { calls: c.renderer.info.render.calls, tris: c.renderer.info.render.triangles };
  };
  const before = measure(false);
  const after = measure(true);
  c.renderer.info.autoReset = true;
  return { loaded: c.c3dProps.loaded, before, after, deltaCalls: after.calls - before.calls, pctCalls: +(((after.calls - before.calls) / Math.max(1, before.calls)) * 100).toFixed(1), ids: Object.keys(c.c3dProps.items) };
});

// Bật freeCam (không bật photoMode để tránh photo.update ghi đè camera) + tắt veil/HUD
await page.evaluate(() => {
  const c = __island;
  c.photoMode = false;
  c.freeCam = true;
  c.sky.state.lock = 14;
  document.body.classList.remove('veil-on');
  for (const sel of ['#veil', '#hud', '#ldr', '#stSay', '#bMore', '.hud', '#ctrl', '#accBox']) {
    document.querySelectorAll(sel).forEach(el => { el.style.display = 'none'; });
  }
});

for (const [tag, vp] of [['doc', { width: 390, height: 844 }], ['ngang', { width: 844, height: 390 }]]) {
  await page.setViewportSize(vp);
  for (const id of metrics.ids) {
    const dataUrl = await page.evaluate(({ id, width, height }) => {
      const c = __island;
      c.freeCam = true;
      c.sky.state.lock = 14;
      c.camera.aspect = width / height;
      c.camera.updateProjectionMatrix();
      c.renderer.setSize(width, height);
      const it = c.c3dProps.items[id];
      const [cx, cy, cz] = it.center;
      const d = it.camDist;
      const offMap = { '04-cong-truong': -Math.PI * 0.72, '06-cay-dua': Math.PI * 0.45 };
      const a = it.obj.rotation.y + (offMap[id] ?? -Math.PI * 0.22);
      c.camera.position.set(cx + Math.sin(a) * d, cy + d * 0.25, cz + Math.cos(a) * d);
      c.camera.lookAt(cx, cy, cz);
      c.renderer.setRenderTarget(null);
      c.renderer.render(c.scene, c.camera);
      return c.renderer.domElement.toDataURL('image/png');
    }, { id, width: vp.width, height: vp.height });
    fs.writeFileSync(path.join(OUT, `${id}-${tag}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
  }
}

fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify({ metrics, errors }, null, 2));
console.log(JSON.stringify({ metrics, errorCount: errors.length }, null, 2));
await browser.close();
