// tools/test-onboarding.mjs — Kiểm thử tự động Mục 13: Hướng dẫn lồng trong chơi theo ngữ cảnh (Contextual Onboarding).
// Kiểm tra trên cả PC (1280x720) và Mobile (390x844, cảm ứng):
//   1. Tài khoản mới vào game không bị modal che, player.frozen === false.
//   2. 4 gợi ý ngữ cảnh 1 lần (move → act → shop → swim) hiện & hoàn tất trong < 60 s, không đè HUD (overlaps: []).
//   3. Reload giữ nguyên 4 cờ localStorage (island.tut.<id>), không lặp lại.
//   4. Mở ❓ Hướng dẫn (3 bước) trong menu ☰ rồi bấm Bỏ qua/Chơi thôi KHÔNG tắt các gợi ý ngữ cảnh chưa xem.
//   5. Người chơi cũ có sẵn cờ island.tut='1' vẫn thấy các gợi ý ngữ cảnh mới.
//   6. player.walkDist không cộng khi đi xe (xe đạp), chỉ cộng khi đi bộ/bơi.
// Chạy qua hàng đợi GPU:
//   node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 0.8 --ten "test-onboarding" -- node tools/test-onboarding.mjs --out=...

import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchArgs } from './lib/launch-args.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
async function getFreePort() {
  return new Promise((res, rej) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
    s.on('error', rej);
  });
}
const PORT = arg('port') ? Number(arg('port')) : await getFreePort();
const BASE = arg('url') || `http://localhost:${PORT}`;
const OUT = arg('out') ? path.resolve(arg('out')) : path.join(REPO, 'artifacts', 'onboarding');
const SHOT_DIR = path.join(OUT, 'anh');
const ONLY = arg('only') || 'all';
const SAVE_SHOTS = !process.argv.includes('--no-shots');

fs.mkdirSync(OUT, { recursive: true });
if (SAVE_SHOTS) fs.mkdirSync(SHOT_DIR, { recursive: true });

const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require(path.resolve('E:/CLAUDE CODE/node_modules/playwright'));

async function waitServer(url, timeoutMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { const r = await fetch(url); if (r.ok) return true; } catch {}
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error('Server không phản hồi tại ' + url);
}

let serverProc = null;
process.on('exit', () => { if (serverProc) try { serverProc.kill(); } catch {} });
if (!arg('url')) {
  let up = false;
  try { const r = await fetch(BASE + '/'); if (r.ok) up = true; } catch {}
  if (!up) {
    serverProc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
      cwd: REPO, env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    await waitServer(BASE + '/');
  }
}

function gameUrl() {
  const sep = BASE.includes('?') ? '&' : '?';
  return `${BASE.replace(/\/$/, '')}/${sep}test&guest=1`;
}

async function diagState(page) {
  return page.evaluate(() => ({
    warmed: !!window.__ctx?.warmed,
    frozen: !!window.__ctx?.player?.frozen,
    freeCam: !!window.__ctx?.freeCam,
    walkDist: +(window.__ctx?.player?.walkDist || 0).toFixed(2),
    activeTip: window.__ctx?.tutorial?.activeTip ?? null,
    seen: window.__ctx?.tutorial?.seen || null,
    tutOpen: !!window.__ctx?.tutorial?.open,
    actOffer: window.__ctx?.actOffer ?? null,
    swimming: !!window.__ctx?.dive?.swimming,
    storyStarted: !!window.__ctx?.story?.state?.()?.started,
    storyBusy: !!window.__ctx?.story?.busy,
    bodyClass: document.body.className,
    hasStSay: !!document.getElementById('stSay'),
    hasEcoShop: !!document.getElementById('ecoShop'),
    intro: window.__ctx?.intro ? { open: window.__ctx.intro.open, pending: window.__ctx.intro.pending, decided: window.__ctx.intro.decided } : null,
    opening: window.__ctx?.opening ? { active: window.__ctx.opening.active } : null,
  })).catch(e => ({ evalErr: e.message }));
}

async function waitCond(page, fn, label, timeout = 15000) {
  try {
    await page.waitForFunction(fn, null, { timeout });
  } catch (e) {
    const st = await diagState(page);
    throw new Error(`${label} timeout (${timeout}ms): ${JSON.stringify(st)}`);
  }
}

async function enterAsGuest(page) {
  console.log('[onb] goto', gameUrl());
  await page.goto(gameUrl(), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__ctx && __ctx.school && __ctx.school.ready, null, { timeout: 240000 });
  console.log('[onb] school.ready');
  const acc = page.locator('#accBox:not([hidden])');
  await acc.waitFor({ timeout: 10000 }).catch(() => {});
  if (await acc.count()) {
    await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); });
    console.log('[onb] clicked guest');
  }
  await waitCond(page, () => window.__ctx && __ctx.warmed && (!__ctx.loading || !__ctx.loading.veil) && __ctx.account?.profile, 'warmed+profile', 60000);
  // Chờ cốt truyện mở đầu (tự kích hoạt sau ~3 s nếu chưa started) rồi bỏ qua ngay để không ngắt quãng lúc đo đi bộ
  const tWait = Date.now();
  while (Date.now() - tWait < 12000) {
    const st = await page.evaluate(() => {
      const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click();
      const n = document.querySelector('#stSay button.nx'); if (n && n.offsetParent) n.click();
      return {
        started: !!__ctx.story?.state?.()?.started,
        busy: document.body.classList.contains('st-cut') || !!__ctx.freeCam || !!__ctx.player?.frozen || !!document.getElementById('stSay') || !!__ctx.story?.busy,
      };
    });
    if (st.started && !st.busy) break;
    await page.waitForTimeout(350);
  }
  await waitCond(page, () => !__ctx.player.frozen && !__ctx.freeCam && !document.body.classList.contains('st-cut') && !document.getElementById('stSay'), 'worldReady', 30000);
  console.log('[onb] worldReady', JSON.stringify(await diagState(page)));
}

async function checkTipOverlaps(page) {
  await page.waitForTimeout(420);
  return page.evaluate(() => {
    const tip = document.querySelector('#tutTip.on');
    if (!tip) return { visible: false, overlaps: ['tutTip-not-visible'], tipRect: null };
    const tr = tip.getBoundingClientRect();
    const selectors = ['#hudPill', '#bMore', '#bAct', '#joy', '.btns', '.vbtns', '#ldr', '#ecoShop .hd'];
    const overlaps = [];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || el.hidden || parseFloat(st.opacity) < 0.05) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        const ox = Math.max(0, Math.min(tr.right, r.right) - Math.max(tr.left, r.left));
        const oy = Math.max(0, Math.min(tr.bottom, r.bottom) - Math.max(tr.top, r.top));
        if (ox > 2 && oy > 2) overlaps.push({ sel, ox: Math.round(ox), oy: Math.round(oy) });
      }
    }
    const xb = tip.querySelector('.x')?.getBoundingClientRect() || null;
    return {
      visible: true,
      tipRect: { x: Math.round(tr.x), y: Math.round(tr.y), w: Math.round(tr.width), h: Math.round(tr.height) },
      closeBtn: xb ? { w: Math.round(xb.width), h: Math.round(xb.height) } : null,
      overlaps,
      frozen: !!__ctx.player?.frozen,
      modalOpen: document.body.classList.contains('rs-modal'),
    };
  });
}

async function walkMeters(page, mobile, meters = 5.5, maxMs = 15000) {
  const startWalk = await page.evaluate(() => __ctx.player.walkDist || 0);
  const t0 = Date.now();
  if (mobile) {
    await page.evaluate(() => {
      const cv = __ctx.renderer.domElement;
      const cx = 100, cy = 660;
      const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 17, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true }));
      mk('pointerdown', cx, cy);
      window.__onbWalkMove = () => mk('pointermove', cx, cy - 64);
      window.__onbWalkUp = () => mk('pointerup', cx, cy - 64);
      window.__onbWalkMove();
    });
    while (Date.now() - t0 < maxMs) {
      await page.evaluate(() => window.__onbWalkMove());
      await page.waitForTimeout(200);
      const cur = await page.evaluate(() => __ctx.player.walkDist || 0);
      if (cur - startWalk >= meters) break;
    }
    await page.evaluate(() => window.__onbWalkUp());
  } else {
    await page.keyboard.down('KeyW');
    while (Date.now() - t0 < maxMs) {
      await page.waitForTimeout(200);
      const cur = await page.evaluate(() => __ctx.player.walkDist || 0);
      if (cur - startWalk >= meters) break;
    }
    await page.keyboard.up('KeyW');
  }
  return await page.evaluate(s => +((__ctx.player.walkDist || 0) - s).toFixed(2), startWalk);
}

async function shot(page, name) {
  if (!SAVE_SHOTS) return null;
  const p = path.join(SHOT_DIR, name);
  await page.screenshot({ path: p, type: 'jpeg', quality: 88, timeout: 60000 }).catch(() => {});
  return name;
}

async function runViewport(browser, isMobile) {
  const tag = isMobile ? 'mobile' : 'pc';
  const context = await browser.newContext(
    isMobile
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1,
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }
      : { viewport: { width: 1280, height: 720 } }
  );
  const page = await context.newPage();
  const consoleErrors = [], failures = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(e.message));

  // Đảm bảo localStorage sạch hoàn toàn trước khi vào game
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__onbCleared')) {
      localStorage.clear();
      sessionStorage.setItem('__onbCleared', '1');
    }
  });

  await enterAsGuest(page);
  const tStart = Date.now();
  const secSinceStart = () => +((Date.now() - tStart) / 1000).toFixed(2);

  // Kiểm tra vào game không có modal che và không khoá điều khiển
  const entryState = await page.evaluate(() => ({
    frozen: !!__ctx.player?.frozen,
    rsModal: document.body.classList.contains('rs-modal'),
    tutModalOpen: !!document.querySelector('#tut.on'),
  }));
  const noModalBlocking = !entryState.frozen && !entryState.rsModal && !entryState.tutModalOpen;
  if (!noModalBlocking) failures.push(`${tag}: vào game bị khoá/modal ${JSON.stringify(entryState)}`);

  const tips = {};

  // 1. Gợi ý move
  await waitCond(page, () => !document.body.classList.contains('st-cut') && !__ctx.freeCam && __ctx.tutorial?.activeTip === 'move', `${tag}-move-show`, 15000);
  console.log(`[onb] ${tag} move tip shown`);
  const moveShowSec = secSinceStart();
  const moveOv = await checkTipOverlaps(page);
  if (moveOv.overlaps.length || moveOv.frozen || moveOv.modalOpen) failures.push(`${tag}: move tip lỗi ${JSON.stringify(moveOv)}`);
  await shot(page, `${tag}-tip-move.jpg`);

  // Hướng camera ra phía quảng trường thoáng (+Z) để đi thử 5 m không vướng quầy/NPC
  await page.evaluate(() => {
    const P = __ctx.player;
    P.cam.yaw = Math.PI; P.cam.yawV = 0; P.snapCamera && P.snapCamera();
  });
  const walked = await walkMeters(page, isMobile, 5.5, 15000);
  console.log(`[onb] ${tag} walked=${walked}`);
  await page.waitForFunction(() => __ctx.tutorial?.seen?.move === true, null, { timeout: 10000 });
  console.log(`[onb] ${tag} move tip done`);
  tips.move = { shownAtSec: moveShowSec, doneAtSec: secSinceStart(), frozen: moveOv.frozen, modalOpen: moveOv.modalOpen, overlaps: moveOv.overlaps };

  // 2. Gợi ý act (lại gần quầy cửa hàng)
  await page.evaluate(() => {
    const [kx, kz] = __ctx.shop.kiosk;
    __ctx.player.teleport(kx - 2.2, kz - 1.2);
  });
  await page.waitForFunction(() => !!__ctx.actOffer && __ctx.tutorial?.activeTip === 'act', null, { timeout: 10000 });
  const actShowSec = secSinceStart();
  const actOv = await checkTipOverlaps(page);
  if (actOv.overlaps.length || actOv.frozen || actOv.modalOpen) failures.push(`${tag}: act tip lỗi ${JSON.stringify(actOv)}`);
  await shot(page, `${tag}-tip-act.jpg`);

  // Tương tác mở cửa hàng: bấm E (PC) hoặc chạm #bAct (Mobile) → hoàn tất act & chuyển ngay sang shop
  if (isMobile) await page.locator('#bAct').tap();
  else await page.keyboard.press('KeyE');

  // 3. Gợi ý shop
  await page.waitForFunction(() => __ctx.tutorial?.seen?.act === true && __ctx.tutorial?.activeTip === 'shop', null, { timeout: 10000 });
  const actDoneSec = secSinceStart();
  const shopShowSec = actDoneSec;
  const shopOv = await checkTipOverlaps(page);
  // Khi mở shop thì bản thân cửa hàng là rs-modal, nhưng #tutTip.shop không được đè lên .ecoSheet .hd / nút đóng
  const shopBadOverlaps = shopOv.overlaps.filter(o => o.sel !== '#bMore' && o.sel !== '#hudPill');
  if (shopBadOverlaps.length) failures.push(`${tag}: shop tip đè UI ${JSON.stringify(shopBadOverlaps)}`);
  await shot(page, `${tag}-tip-shop.jpg`);

  await page.waitForTimeout(1800); // qua minShow 1.618 s
  await page.locator('#ecoShop [data-a="x"]').click();
  await page.waitForFunction(() => !document.getElementById('ecoShop') && __ctx.tutorial?.seen?.shop === true, null, { timeout: 10000 });
  tips.act = { shownAtSec: actShowSec, doneAtSec: actDoneSec, frozen: actOv.frozen, modalOpen: actOv.modalOpen, overlaps: actOv.overlaps };
  tips.shop = { shownAtSec: shopShowSec, doneAtSec: secSinceStart(), overlaps: shopBadOverlaps };

  // Kiểm tra lỗi #3 đã sửa: mở ❓ Hướng dẫn 3 bước trong menu ☰ rồi bấm Bỏ qua KHÔNG làm tắt gợi ý swim chưa xem!
  await page.locator('#bMore').click();
  await page.locator('#bHelp').click();
  await page.waitForFunction(() => document.querySelector('#tut.on') && __ctx.tutorial?.open === true, null, { timeout: 5000 });
  const helpStepCount = await page.locator('#tut .dots i').count();
  await shot(page, `${tag}-help-3steps.jpg`);
  await page.locator('#tut .skip').click();
  await page.waitForFunction(() => !document.querySelector('#tut.on') && __ctx.tutorial?.open === false, null, { timeout: 5000 });
  const swimStillUnseenBeforeSwim = await page.evaluate(() => __ctx.tutorial?.seen?.swim === false);
  if (!swimStillUnseenBeforeSwim) failures.push(`${tag}: mở ❓ Hướng dẫn rồi bấm Bỏ qua làm tắt nhầm gợi ý swim!`);

  // 4. Gợi ý swim (tìm điểm nước sâu vừa phải gần đảo và đưa người chơi xuống nước)
  const waterSpot = await page.evaluate(() => {
    for (let r = 90; r <= 260; r += 10) {
      for (let a = 0; a < 16; a++) {
        const th = (a / 16) * Math.PI * 2, x = Math.cos(th) * r, z = Math.sin(th) * r;
        const h = __ctx.terrain.heightAt(x, z);
        if (h < -1.8 && h > -6) return [x, z];
      }
    }
    return [0, -180];
  });
  await page.evaluate(([wx, wz]) => {
    __ctx.player.teleport(wx, wz);
    __ctx.player.pos.y = 0.2;
  }, waterSpot);
  await page.waitForFunction(() => __ctx.dive?.swimming === true && __ctx.tutorial?.activeTip === 'swim', null, { timeout: 10000 });
  const swimShowSec = secSinceStart();
  const swimOv = await checkTipOverlaps(page);
  if (swimOv.overlaps.length || swimOv.frozen || swimOv.modalOpen) failures.push(`${tag}: swim tip lỗi ${JSON.stringify(swimOv)}`);
  await shot(page, `${tag}-tip-swim.jpg`);

  if (isMobile) {
    if (!swimOv.closeBtn || swimOv.closeBtn.w < 44 || swimOv.closeBtn.h < 44) {
      failures.push(`${tag}: nút ✕ gợi ý nhỏ hơn 44px (${JSON.stringify(swimOv.closeBtn)})`);
    }
    await page.locator('#tutTip .x').tap();
  } else {
    await page.keyboard.down('KeyQ');
    await page.waitForFunction(() => __ctx.tutorial?.seen?.swim === true, null, { timeout: 10000 });
    await page.keyboard.up('KeyQ');
  }
  await page.waitForFunction(() => __ctx.tutorial?.seen?.swim === true, null, { timeout: 10000 });
  const swimDoneSec = secSinceStart();
  tips.swim = { shownAtSec: swimShowSec, doneAtSec: swimDoneSec, frozen: swimOv.frozen, modalOpen: swimOv.modalOpen, overlaps: swimOv.overlaps };

  const totalOnboardingSec = swimDoneSec;
  if (totalOnboardingSec >= 60) failures.push(`${tag}: tổng thời gian onboarding ${totalOnboardingSec}s >= 60s`);

  // 5. Kiểm tra reload không lặp lại gợi ý
  await enterAsGuest(page);
  await page.waitForTimeout(2000);
  const reloadCheck = await page.evaluate(() => ({
    activeTipAfterReload: __ctx.tutorial?.activeTip ?? null,
    seenAfterReload: __ctx.tutorial?.seen || null,
  }));
  if (reloadCheck.activeTipAfterReload !== null || !Object.values(reloadCheck.seenAfterReload || {}).every(Boolean)) {
    failures.push(`${tag}: sau reload gợi ý bị lặp hoặc mất cờ ${JSON.stringify(reloadCheck)}`);
  }

  // 6. Kiểm tra lỗi #3 trường hợp người chơi cũ còn cờ island.tut = '1'
  await page.evaluate(() => {
    localStorage.setItem('island.tut', '1');
    localStorage.removeItem('island.tut.move');
  });
  await enterAsGuest(page);
  await page.waitForFunction(() => __ctx.tutorial?.activeTip === 'move', null, { timeout: 10000 }).catch(() => {});
  const moveShownForReturningPlayer = await page.evaluate(() => __ctx.tutorial?.activeTip === 'move');
  if (!moveShownForReturningPlayer) failures.push(`${tag}: người chơi cũ có island.tut='1' không thấy gợi ý move mới`);

  // 7. Kiểm tra lỗi #4 (player.walkDist không cộng khi đi xe đạp)
  await page.evaluate(() => { __ctx.player.teleport(0, 12); });
  await page.waitForTimeout(300);
  const walkDeltaOnFoot = await walkMeters(page, isMobile, 1.5, 6000);
  if (walkDeltaOnFoot <= 0.2) failures.push(`${tag}: walkDist không tăng khi đi bộ (${walkDeltaOnFoot})`);

  // Lên xe đạp (#bBike) và chạy
  await page.locator('#bBike').click();
  await page.waitForFunction(() => !!__ctx.player?.vehicle, null, { timeout: 5000 }).catch(() => {});
  const onBike = await page.evaluate(() => !!__ctx.player?.vehicle);
  const wBeforeBike = await page.evaluate(() => __ctx.player.walkDist);
  const posBeforeBike = await page.evaluate(() => ({ x: __ctx.player.pos.x, z: __ctx.player.pos.z }));
  await walkMeters(page, isMobile, 999, 1500);
  const wAfterBike = await page.evaluate(() => __ctx.player.walkDist);
  const bikeMoved = await page.evaluate(p0 => +Math.hypot(__ctx.player.pos.x - p0.x, __ctx.player.pos.z - p0.z).toFixed(2), posBeforeBike);
  const walkDeltaOnBike = +(wAfterBike - wBeforeBike).toFixed(3);
  if (!onBike || bikeMoved <= 0.5 || walkDeltaOnBike > 0.001) failures.push(`${tag}: walkDist cộng cả khi đi xe (onBike=${onBike}, bikeMoved=${bikeMoved}, delta=${walkDeltaOnBike})`);

  await context.close();
  return {
    viewport: isMobile ? '390x844' : '1280x720',
    noModalBlocking,
    totalOnboardingSec,
    tips,
    mobileCloseBtn: isMobile ? swimOv.closeBtn : undefined,
    help3StepsFixCheck: { opened3Steps: helpStepCount === 3, stepsCount: helpStepCount, swimStillUnseenBeforeSwim },
    reloadCheck,
    returningPlayerOldKeyCheck: { moveShownForReturningPlayer },
    walkDistVehicleCheck: { onBike, bikeMoved, walkDeltaOnFoot, walkDeltaOnBike },
    consoleErrors,
    failures,
  };
}

let commit = '';
try { commit = execSync('git rev-parse --short HEAD', { cwd: REPO, encoding: 'utf8' }).trim(); } catch {}

const browser = await chromium.launch({ args: launchArgs() });
const results = {};
try {
  if (ONLY === 'all' || ONLY === 'pc') results.pc = await runViewport(browser, false);
  if (ONLY === 'all' || ONLY === 'mobile') results.mobile = await runViewport(browser, true);
} finally {
  await browser.close();
  if (serverProc) serverProc.kill();
}

const allFailures = Object.values(results).flatMap(r => [...r.failures, ...r.consoleErrors.map(e => 'console: ' + e)]);
const report = {
  ranAt: new Date().toISOString(),
  commit,
  passed: allFailures.length === 0,
  failures: allFailures,
  results,
};

const outJson = path.join(OUT, 'onboarding-report.json');
fs.writeFileSync(outJson, JSON.stringify(report, null, 2));
console.log('Saved report:', outJson);
console.log(JSON.stringify({ passed: report.passed, failures: report.failures, pcSec: results.pc?.totalOnboardingSec, mobileSec: results.mobile?.totalOnboardingSec }, null, 2));
if (!report.passed) process.exit(1);
