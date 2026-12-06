// tools/wear-probe.mjs — đo xương nhân vật VRM (toạ độ trong player.root) để dựng đồ mặc (economy/wear-art.js)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:3100/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
page.on('pageerror', e => console.log('pageerror', e.message));
await page.goto(URL + '?test');
await page.waitForFunction(() => window.__island && __island.player && __island.player.hero && __island.player.hero.vrm, null, { timeout: 300000 });
await page.waitForTimeout(3000);
const r = await page.evaluate(() => {
  const c = __island, h = c.player.hero, root = c.player.root, H = h.vrm.humanoid, out = {}; root.updateMatrixWorld(true);
  for (const b of ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToes', 'rightFoot']) {
    const n = H.getRawBoneNode(b); if (!n) { out[b] = null; continue; }
    const p = root.worldToLocal(n.getWorldPosition(new n.position.constructor())); out[b] = [p.x, p.y, p.z].map(v => +v.toFixed(3));
  }
  const fit = h.fit || {}; out.headTop = fit.headTop; out.S = fit.S; out.height = h.height; out.rootRot = root.rotation.y; out.kinds = [];
  h.model.traverse(o => { if (o.isMesh && o.userData.vrmKind && !out.kinds.includes(o.userData.vrmKind)) out.kinds.push(o.userData.vrmKind); });
  return out;
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
