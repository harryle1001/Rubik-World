// node tools/bake/test-memleak.mjs --url=http://localhost:3691 --out=<dir> [--mobile]
// Kiểm tra rò bộ nhớ JS + GPU textures khi dịch chuyển liên tục qua nhiều khu & chuyển ngày ↔ đêm qua 3 vòng.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { launchArgs } from '../lib/launch-args.mjs';

const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const has = k => process.argv.includes(`--${k}`);
const BASE = (arg('url') || 'http://localhost:3691').replace(/\/$/, '');
const OUT = arg('out') || 'E:/CLAUDE CODE/Rubik-World-lm-ngay-dem/tools/bake/logs';
const MOBILE = has('mobile');
fs.mkdirSync(OUT, { recursive: true });

const VIEW_OPTS = MOBILE ? {
  viewport: { width: 390, height: 844 },
  isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
} : { viewport: { width: 1280, height: 720 } };

const errors = [], failedReqs = [];
const browser = await chromium.launch({ args: launchArgs('--enable-precise-memory-info', '--js-flags=--expose-gc') });
const ctx = await browser.newContext(VIEW_OPTS);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');

page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_INTERNET/.test(m.text())) errors.push(m.text().slice(0, 200)); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) failedReqs.push(`HTTP ${r.status()} ${r.url().replace(BASE, '')}`); });

await page.addInitScript(() => { try { performance.setResourceTimingBufferSize(5000); localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '3'); } catch {} });
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 180000 });
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 180000 });
await page.locator('#accBox [data-a="guest"]').click({ force: true }).catch(() => {});
await page.waitForTimeout(2000);
for (let i = 0; i < 15; i++) {
  await page.locator('#intro .sk').click({ timeout: 250 }).catch(() => {});
  const frozen = await page.evaluate(() => document.body.classList.contains('st-cut') || (__island.player && __island.player.frozen)).catch(() => false);
  if (!frozen) break;
  await page.waitForTimeout(300);
}

const spots = await page.evaluate(async () => {
  const l = await import('/js/island/layout.js');
  const A = await import('/js/island/academy/plan.js');
  const S = await import('/js/island/sea/site.js');
  const D = await import('/js/island/destiny-plan.js');
  const lh = await import('/js/island/lighthouse/plan.js');
  const e = l.EXTRA.find(x => x.id === 'K').r;
  const wLh = lh.toWorld(lh.T.R0 - 1.5, 0);
  return [
    { name: 'cong-truong', x: l.SPAWN[0], z: l.SPAWN[1], hour: 13 },
    { name: 'san-bay', x: (e[0] + e[2]) / 2, z: (e[1] + e[3]) / 2, hour: 22 },
    { name: 'hai-dang', x: wLh[0], z: wLh[1], y: lh.Y0 + lh.T.DECK + 0.1, hour: 22 },
    { name: 'hoc-vien', x: A.toWorld(-8, -40)[0], z: A.toWorld(-8, -40)[1], hour: 13 },
    { name: 'lang-chai', x: S.toW(12, S.PIER_V)[0], z: S.toW(12, S.PIER_V)[1], y: S.DECK_Y + 0.1, hour: 22 },
    { name: 'thien-dinh', x: D.LAKE.x, z: D.LAKE.z + D.LAKE.r + 4, hour: 13 },
    { name: 'cong-truong-dem', x: l.SPAWN[0], z: l.SPAWN[1], hour: 22 },
  ];
});

async function snap(label) {
  await page.evaluate(() => { if (window.gc) window.gc(); });
  await page.waitForTimeout(300);
  const perf = await cdp.send('Performance.getMetrics');
  const cdpHeap = (perf.metrics.find(m => m.name === 'JSHeapUsedSize') || {}).value;
  const info = await page.evaluate(async () => {
    const B = await import('/js/island/baked.js');
    let ktxBytes = 0, ktxCount = 0;
    for (const e of performance.getEntriesByType('resource')) {
      if (/\.ktx2(\?|$)/i.test(e.name)) { ktxBytes += e.transferSize || 0; ktxCount++; }
    }
    return {
      activeZones: B.bakedDebug.activeZones,
      registered: B.bakedDebug.registered,
      loads: B.bakedDebug.loads,
      unloads: B.bakedDebug.unloads,
      nightLoads: B.bakedDebug.nightLoads,
      nightUnloads: B.bakedDebug.nightUnloads,
      textures: __island.renderer.info.memory.textures,
      geometries: __island.renderer.info.memory.geometries,
      programs: __island.renderer.info.programs?.length ?? null,
      usedJSHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      ktxCount,
      ktxMB: +(ktxBytes / 1048576).toFixed(2),
    };
  });
  return { label, cdpHeapMB: cdpHeap ? +(cdpHeap / 1048576).toFixed(1) : null, ...info };
}

const timeline = [];
await page.evaluate(async () => { const B = await import('/js/island/baked.js'); await B.waitBakedIdle(15000); });
timeline.push(await snap('initial-spawn'));

// Warmup 1 vòng (cycle 0) để các model/NPC/phòng nạp lười lần đầu xong trước khi đo rò rỉ 3 vòng
for (const sp of spots) {
  await page.evaluate(async (sp) => {
    if (__island.sky?.state) { __island.sky.state.lock = sp.hour; __island.sky.state.hour = sp.hour; }
    __island.player.teleport(sp.x, sp.z, sp.y ?? undefined);
    const B = await import('/js/island/baked.js');
    B.updateBaked(4, __island.player.pos);
  }, sp);
  await page.waitForTimeout(1400);
  await page.evaluate(async () => {
    const B = await import('/js/island/baked.js');
    B.updateBaked(4, __island.player.pos);
    await B.waitBakedIdle(15000);
  });
}
await page.evaluate(async () => {
  const l = await import('/js/island/layout.js');
  if (__island.sky?.state) { __island.sky.state.lock = 13; __island.sky.state.hour = 13; }
  __island.player.teleport(l.SPAWN[0], l.SPAWN[1]);
  const B = await import('/js/island/baked.js');
  B.updateBaked(4, __island.player.pos);
});
await page.waitForTimeout(3800);
await page.evaluate(async () => {
  const B = await import('/js/island/baked.js');
  B.updateBaked(4, __island.player.pos);
  await B.waitBakedIdle(15000);
});
timeline.push(await snap('c0-warmup-day'));

const cycleEnds = [];
for (let cycle = 1; cycle <= 3; cycle++) {
  for (const sp of spots) {
    await page.evaluate(async (sp) => {
      if (__island.sky?.state) { __island.sky.state.lock = sp.hour; __island.sky.state.hour = sp.hour; }
      __island.player.teleport(sp.x, sp.z, sp.y ?? undefined);
      const B = await import('/js/island/baked.js');
      B.updateBaked(4, __island.player.pos);
    }, sp);
    await page.waitForTimeout(1400);
    await page.waitForFunction(() => !__island.zoneBusy, null, { timeout: 15000 }).catch(() => {});
    await page.evaluate(async () => {
      const B = await import('/js/island/baked.js');
      B.updateBaked(4, __island.player.pos);
      await B.waitBakedIdle(15000);
    });
    if (cycle >= 2 || sp.name === 'hai-dang' || sp.name === 'cong-truong') {
      timeline.push(await snap(`c${cycle}-${sp.name}-h${sp.hour}`));
    }
  }
  // Quay về cổng trường ban ngày và đợi > 3.5s để bản đêm tự dỡ
  await page.evaluate(async () => {
    const l = await import('/js/island/layout.js');
    if (__island.sky?.state) { __island.sky.state.lock = 13; __island.sky.state.hour = 13; }
    __island.player.teleport(l.SPAWN[0], l.SPAWN[1]);
    const B = await import('/js/island/baked.js');
    B.updateBaked(4, __island.player.pos);
  });
  await page.waitForTimeout(3800);
  await page.evaluate(async () => {
    const B = await import('/js/island/baked.js');
    B.updateBaked(4, __island.player.pos);
    await B.waitBakedIdle(15000);
  });
  const endSnap = await snap(`c${cycle}-end-day`);
  timeline.push(endSnap);
  cycleEnds.push(endSnap);
}

const c1 = cycleEnds[0], c3 = cycleEnds[2];
const texGrowth = c3.textures - c1.textures;
const heapGrowthMB = +(c3.usedJSHeapMB - c1.usedJSHeapMB).toFixed(1);
const pass = errors.length === 0 && failedReqs.length === 0 && c3.unloads > 0 && c3.nightUnloads > 0 && texGrowth <= 15 && heapGrowthMB <= 120;

const out = { mobile: MOBILE, pass, texGrowth, heapGrowthMB, errors, failedReqs, cycleEnds, timeline };
const outFile = path.join(OUT, MOBILE ? 'memleak-mobile.json' : 'memleak.json');
fs.writeFileSync(outFile, JSON.stringify(out, null, 2));
console.log(JSON.stringify({ mobile: MOBILE, pass, texGrowth, heapGrowthMB, errors: errors.length, failedReqs: failedReqs.length, cycleEnds }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
