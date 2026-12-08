// Kiểm chứng crossfade 262 ms trên cả 3 hệ thống:
// 1) THREE.LOD (loadModel)
// 2) scatterModel nhánh vắt ngang ngưỡng (single === -1, per-instance crossfade bằng aLodFade)
// 3) HLOD cluster (.hlod.glb từ Blender, nguồn + thời gian khởi tạo + crossfade 262 ms)
// Lưu JSON + ảnh chụp trước/giữa/sau crossfade vào --out=<thư mục>.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { launchArgs } from '../lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3456/ocean.html';
const OUT = arg('out') || 'tools/lod/_verify_out';
fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => {
  try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch {}
});
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
const fr = page.frames().find(f => f.url().includes('/school/'));
if (fr) { const b = fr.getByText('Chỉ xem, chưa chơi'); if (await b.count().catch(() => 0)) await b.first().click({ force: true, timeout: 5000 }).catch(() => {}); }
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 60000 }).catch(() => {});
await page.addStyleTag({ content: '#accBox, #loading, .tut-card, .dlg-box { display: none !important; }' }).catch(() => {});

// Dựng cảnh kiểm thử cô lập trên trời (y = 260 m) để chụp rõ ràng từng loại crossfade
await page.evaluate(async () => {
  const THREE = await import('three');
  const { loadModel, scatterModel, setLodScale } = await import('/js/island/models.js');
  const { hlodStats } = await import('/js/island/hlod.js');
  const c = __island;
  setLodScale(1);
  c.freeCam = true;
  c.player.frozen = true;

  // 1) THREE.LOD
  const lod = await loadModel('kit/building_a');
  lod.position.set(0, 260, 0);
  lod.scale.setScalar(2);
  c.scene.add(lod);

  // 2) scatterModel ô vắt ngang ngưỡng (6 bản sao từ z=0 tới z=45 → chắc chắn vào nhánh single===-1)
  const transforms = [0, 10, 20, 30, 40, 45].map(z => [50, 260, z, 1.5, 0]);
  const ims = await scatterModel(c.scene, 'kit/prop_cart', transforms, 0);

  window.__cfTest = { THREE, lod, im0: ims[0], hlodStats };
});
await page.waitForTimeout(1000);

const snapCam = async (x, y, z, lx, ly, lz) => {
  await page.evaluate(([x, y, z, lx, ly, lz]) => {
    const c = __island, cam = c.camera;
    c.freeCam = true;
    c.player.frozen = true;
    c.loading.veil = false;
    c.veiled = false;
    cam.position.set(x, y, z);
    cam.lookAt(lx, ly, lz);
    cam.updateMatrixWorld(true);
    c.post.render();
  }, [x, y, z, lx, ly, lz]);
};

const flushFrame = async () => {
  await page.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => {
    const c = __island;
    c.veiled = false;
    c.loading.veil = false;
    c.post.render();
    res();
  }))));
};

// --- Test 1: THREE.LOD crossfade ---
await snapCam(0, 263, 20, 0, 262, 0); // dist = 20 / 2 = 10 m < 26 m (LOD0)
await page.waitForTimeout(450);
await flushFrame();
const lodStart = await page.evaluate(() => ({
  vis: __cfTest.lod.levels.map(l => l.object.visible),
  nrmCount: __cfTest.lod.levels.filter((l, i) => i > 0 && l.object.children.some(o => o.material?.normalMap)).length,
}));
await page.screenshot({ path: path.join(OUT, 'cf-lod-start.png') });

await snapCam(0, 263, 70, 0, 262, 0); // dist = 70 / 2 = 35 m (26..68 m → LOD1)
const lodMid = await page.evaluate(() => new Promise(res => {
  setTimeout(() => {
    const c = __island;
    c.veiled = false;
    c.loading.veil = false;
    c.post.render();
    const lod = __cfTest.lod;
    res({
      vis: lod.levels.map(l => l.object.visible),
      cfT: +(lod.userData._cf?.t ?? -1).toFixed(3),
    });
  }, 110);
}));
await page.screenshot({ path: path.join(OUT, 'cf-lod-mid.png') });

await page.waitForTimeout(300);
await flushFrame();
const lodEnd = await page.evaluate(() => ({
  vis: __cfTest.lod.levels.map(l => l.object.visible),
  cfT: +(__cfTest.lod.userData._cf?.t ?? -1).toFixed(3),
}));
await page.screenshot({ path: path.join(OUT, 'cf-lod-end.png') });

// --- Test 2: scatterModel straddling cell (single === -1) per-instance crossfade ---
await snapCam(50, 263, -8, 50, 261, 20); // bản sao ở z=20 cách 28m (>26m), z=10 cách 18m (<26m) → vắt ngang ngưỡng!
await page.waitForTimeout(450);
await flushFrame();
const instStart = await page.evaluate(() => {
  const im0 = __cfTest.im0, im1 = im0.children.find(x => x.name.endsWith('-lod1'));
  return { c0: im0.count, c1: im1 ? im1.count : -1, hasFadeAttr: !!im0.geometry.attributes.aLodFade };
});
await page.screenshot({ path: path.join(OUT, 'cf-inst-start.png') });

// Dịch lùi sang z=-17 → bản sao z=10 (24m -> 30m) vượt ngưỡng!
await snapCam(50, 263, -17, 50, 261, 20);
const instMid = await page.evaluate(() => new Promise(res => {
  const t0 = performance.now();
  const step = () => {
    const c = __island;
    c.veiled = false;
    c.loading.veil = false;
    c.post.render();
    const im0 = __cfTest.im0, im1 = im0.children.find(x => x.name.endsWith('-lod1'));
    const readFades = im => {
      if (!im || !im.userData._fadeAttr) return [];
      const a = im.userData._fadeAttr.array, r = [];
      for (let i = 0; i < im.count; i++) r.push([+a[i * 2].toFixed(3), a[i * 2 + 1]]);
      return r;
    };
    const f0 = readFades(im0), f1 = readFades(im1);
    const hasMid = f0.some(x => x[0] < 0.99) || f1.some(x => x[0] < 0.99);
    if (hasMid || performance.now() - t0 > 600) {
      res({ c0: im0.count, c1: im1 ? im1.count : -1, f0, f1 });
    } else {
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);
}));
await page.screenshot({ path: path.join(OUT, 'cf-inst-mid.png') });

await page.waitForTimeout(280);
await flushFrame();
const instEnd = await page.evaluate(() => {
  const im0 = __cfTest.im0, im1 = im0.children.find(x => x.name.endsWith('-lod1'));
  return { c0: im0.count, c1: im1 ? im1.count : -1 };
});
await page.screenshot({ path: path.join(OUT, 'cf-inst-end.png') });

// --- Test 3: HLOD cluster ---
const hlodReport = await page.evaluate(() => __cfTest.hlodStats());
const targetCluster = hlodReport.find(h => h.name === 'town-gate' || h.name === 'zone-zen') || hlodReport[0];
let hlodResult = null;
if (targetCluster) {
  const cMeta = await page.evaluate(n => {
    // lấy toạ độ từ hlodStats / _getHlodClusters
    return import('/js/island/hlod.js').then(h => {
      const c = h._getHlodClusters().find(x => x.name === n);
      return { cx: c.center.x, cy: c.center.y, cz: c.center.z, r: c.radius, dist: c.dist };
    });
  }, targetCluster.name);
  await snapCam(cMeta.cx, cMeta.cy + 14, cMeta.cz + cMeta.r + 40, cMeta.cx, cMeta.cy + 4, cMeta.cz);
  await page.waitForTimeout(400);
  await flushFrame();
  const hStart = await page.evaluate(n => import('/js/island/hlod.js').then(h => { const c = h._getHlodClusters().find(x => x.name === n); return { state: c.state, proxyVis: c.proxy?.visible, meshVis: c.meshes[0]?.visible }; }), targetCluster.name);
  await page.screenshot({ path: path.join(OUT, 'cf-hlod-start.png') });

  await snapCam(cMeta.cx, cMeta.cy + 20, cMeta.cz + cMeta.r + cMeta.dist + 25, cMeta.cx, cMeta.cy + 4, cMeta.cz);
  const hMid = await page.evaluate(n => new Promise(res => {
    setTimeout(async () => {
      const c = __island;
      c.veiled = false;
      c.loading.veil = false;
      c.post.render();
      const h = await import('/js/island/hlod.js');
      const cl = h._getHlodClusters().find(x => x.name === n);
      res({ state: cl.state, fadeT: +(cl.fade?.t ?? -1).toFixed(3), proxyVis: cl.proxy?.visible, meshVis: cl.meshes[0]?.visible });
    }, 90);
  }), targetCluster.name);
  await page.screenshot({ path: path.join(OUT, 'cf-hlod-mid.png') });

  await page.waitForTimeout(280);
  await flushFrame();
  const hEnd = await page.evaluate(n => import('/js/island/hlod.js').then(h => { const c = h._getHlodClusters().find(x => x.name === n); return { state: c.state, proxyVis: c.proxy?.visible, meshVis: c.meshes[0]?.visible }; }), targetCluster.name);
  await page.screenshot({ path: path.join(OUT, 'cf-hlod-end.png') });
  hlodResult = { cluster: targetCluster, hStart, hMid, hEnd };
}

const result = {
  threeLod: { lodStart, lodMid, lodEnd },
  instStraddling: { instStart, instMid, instEnd },
  hlodResult,
  hlodAllCount: hlodReport.length,
  hlodGlbCount: hlodReport.filter(h => h.source === 'glb-blender').length,
  hlodMaxInitMs: Math.max(0, ...hlodReport.map(h => h.initMs || 0)),
  hlodSummary: hlodReport,
  errors,
};
fs.writeFileSync(path.join(OUT, 'crossfade-verify.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ threeLod: result.threeLod, instStraddling: result.instStraddling, hlodGlbCount: result.hlodGlbCount, hlodAllCount: result.hlodAllCount, hlodMaxInitMs: result.hlodMaxInitMs, errors }, null, 2));
await browser.close();
