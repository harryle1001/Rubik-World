// Đo 8 cảnh PC cố định (1618×1000, Q=2, 45 khung) — dùng để so Before vs After cùng cấu hình & cùng card GPU.
// Chạy: node tools/lod/bench_pc.mjs [--url=http://localhost:3456/ocean.html] [--frames=45] [--json=out.json] [--out=dir]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { launchArgs } from '../lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const URL = arg('url') || 'http://localhost:3456/ocean.html';
const FRAMES = +(arg('frames') || 45);
const JSON_OUT = arg('json');
const OUT = arg('out');
if (OUT) fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({ viewport: { width: 1618, height: 1000 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));

await page.addInitScript(() => {
  try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch {}
  const raf = window.requestAnimationFrame.bind(window);
  window.__rafMs = 0;
  window.requestAnimationFrame = cb => raf(t => { const s = performance.now(); cb(t); window.__rafMs += performance.now() - s; });
});

await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
const fr = page.frames().find(f => f.url().includes('/school/'));
if (fr) { const b = fr.getByText('Chỉ xem, chưa chơi'); if (await b.count().catch(() => 0)) await b.first().click({ force: true, timeout: 5000 }).catch(() => {}); }
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 60000 }).catch(() => {});
await page.waitForFunction(() => !__island.player.frozen, null, { timeout: 30000 }).catch(() => {});

const gpuInfo = await page.evaluate(() => {
  const c = __island, R = c.renderer, gl = R.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  c.setQuality(2, true);
  c.sky.state.lock = 13;
  R.info.autoReset = false;
  const P = window.__pc = { n: 0, calls: 0, tris: 0, ms: 0, raf0: 0 };
  const r = c.post.render;
  c.post.render = function () {
    R.info.reset();
    const s = performance.now();
    r.call(this);
    P.ms += performance.now() - s;
    P.n++;
    P.calls += R.info.render.calls;
    P.tris += R.info.render.triangles;
  };
  return { gpu, w: innerWidth, h: innerHeight, pr: R.getPixelRatio() };
});

const L = await page.evaluate(async () => {
  const l = await import('/js/island/layout.js');
  const p = await import('/js/island/sample/plaza.js');
  const A = await import('/js/island/academy/plan.js');
  const K = l.EXTRA.find(e => e.id === 'K').r;
  const B = l.BLOCKS.find(b => b.id === 'B');
  const vc = v => 127.4 + 1.6 * Math.sin(v / 13);
  return {
    spawn: l.SPAWN,
    plaza: [p.PLAZA.x, p.PLAZA.z],
    town: B.c,
    alley: [-811 + vc(8), -828 + 8],
    future: [660, -60 + 34],
    village: [-660 + 34, 140 - 21],
    air: [(K[0] + K[2]) / 2, (K[1] + K[3]) / 2],
    yard: A.toWorld(-8, -40),
  };
});

const spots = [
  ['cong-truong', L.spawn, -Math.PI / 2 + 0.75, 4000],
  ['quang-truong', L.plaza, Math.PI / 2, 4000],
  ['thi-tran', L.town, 0.4, 4500],
  ['pho-phep-thuat', L.alley, 0.3, 8000],
  ['vung-tuong-lai', L.future, 0.3, 7000],
  ['vung-lang-co', L.village, 0.3, 7000],
  ['san-bay', L.air, 0, 4000],
  ['hv-san', L.yard, 0.3, 7000],
];

const rows = [];
for (const [name, [x, z], yaw, wait] of spots) {
  await page.evaluate(([x, z, yaw]) => {
    const c = __island, p = c.player;
    p.vehicle = null;
    p.frozen = false;
    p.teleport(x, z);
    p.cam.yaw = yaw; p.cam.pitch = 0.3; p.cam.dist = 11;
    p.snapCamera && p.snapCamera();
  }, [x, z, yaw]);
  await page.waitForTimeout(wait);
  await page.evaluate(() => { Object.assign(__pc, { n: 0, calls: 0, tris: 0, ms: 0 }); __pc.raf0 = __rafMs; });
  const t0 = Date.now();
  await page.waitForFunction(f => __pc.n >= f, FRAMES, { timeout: 300000 });
  const wall = (Date.now() - t0) / 1000;
  const m = await page.evaluate(() => ({
    calls: Math.round(__pc.calls / __pc.n),
    tris: Math.round(__pc.tris / __pc.n),
    renderMs: +(__pc.ms / __pc.n).toFixed(2),
    jsMs: +(Math.max(0, __rafMs - __pc.raf0 - __pc.ms) / __pc.n).toFixed(2),
    n: __pc.n,
  }));
  m.fps = +(m.n / wall).toFixed(1);
  if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` });
  rows.push({ name, ...m });
}

let hlod = [];
try {
  hlod = await page.evaluate(async () => {
    const h = await import('/js/island/hlod.js');
    return h.hlodStats ? h.hlodStats() : [];
  });
} catch {}

console.log('GPU:', JSON.stringify(gpuInfo));
console.table(rows);
console.log(errors.length ? 'LỖI CONSOLE:\n' + errors.join('\n') : 'Không lỗi console');
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ gpuInfo, rows, hlod, errors }, null, 2));
await browser.close();
