// tools/events-test.mjs — Kiểm thử tự động hệ thống Sự kiện động cục bộ hằng ngày & offline (P1 #14).
// Chạy qua GPU:
//   node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 0.8 --ten "r3d-events-test" -- node tools/events-test.mjs [--out=...]
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { launchArgs } from './lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const arg = k => {
  const hit = process.argv.find(a => a.startsWith('--' + k + '='));
  return hit ? hit.slice(k.length + 3) : null;
};

const OUT_DIR = path.resolve(arg('out') || path.join(REPO, 'tmp-events-test'));
const SHOTS_DIR = path.join(OUT_DIR, 'anh-su-kien');
const RESULT_JSON = path.join(OUT_DIR, 'ket-qua-events-test.json');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function findFreePort(start = 3510) {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', () => (start < 3800 ? resolve(findFreePort(start + 1)) : reject(new Error('No free port'))));
    srv.listen(start, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitServer(url, timeoutMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Server timeout: ' + url);
}

let serverProc = null;
const customUrl = arg('url');
const PORT = customUrl ? Number(new URL(customUrl).port || 3000) : await findFreePort(3510);
const BASE = customUrl ? customUrl.replace(/\/+$/, '') : `http://127.0.0.1:${PORT}`;

if (!customUrl) {
  serverProc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
    cwd: REPO,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitServer(BASE + '/');
}

const checks = [];
const screenshots = [];
const errors = [];
const record = (name, ok, detail) => {
  checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} · ${name}:`, JSON.stringify(detail));
};

async function bootGame(page, urlQuery = '/?test=1') {
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => {
    try {
      localStorage.setItem('island.tut', '1');
      localStorage.setItem('island.intro', '1');
      localStorage.setItem('island.grade', '3');
    } catch {}
  });
  await page.goto(BASE + urlQuery, { timeout: 120000, waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__island && window.__ctx && __island.school && __island.school.ready && __island.warmed && (!__ctx.loading || !__ctx.loading.veil), null, { timeout: 180000 });
  await page.locator('#accBox:not([hidden]) [data-a="guest"]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  await page.locator('#accBox:not([hidden]) [data-a="guest"]').click({ force: true }).catch(() => {});
  await page.waitForFunction(() => __ctx.account && __ctx.account.profile, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]');
    if (g) g.click();
    const sk = document.querySelector('#intro .sk');
    if (sk) sk.click();
    for (let i = 0; i < 16; i++) {
      document.querySelector('#stSay button.nx')?.click();
      document.querySelector('[data-s]')?.click();
    }
    if (__ctx.opening && __ctx.opening.active && __ctx.opening.skip) __ctx.opening.skip();
  });
  await page.waitForTimeout(1000);
  for (let k = 0, calm = 0; k < 30 && calm < 5; k++) {
    await page.waitForTimeout(500);
    const busy = await page.evaluate(() => {
      const sk = document.querySelector('#intro .sk');
      if (sk && sk.offsetParent) { sk.click(); return true; }
      const nx = document.querySelector('#stSay button.nx');
      if (nx && nx.offsetParent) { nx.click(); return true; }
      const ds = document.querySelector('[data-s]');
      if (ds && ds.offsetParent) { ds.click(); return true; }
      if (__ctx.opening && __ctx.opening.active && __ctx.opening.skip) { __ctx.opening.skip(); return true; }
      return document.body.classList.contains('st-cut') ||
        document.body.classList.contains('rs-modal') ||
        (__ctx.mg && __ctx.mg.active) ||
        (__ctx.intro && __ctx.intro.open) ||
        (__ctx.opening && __ctx.opening.active) ||
        !!(__ctx.player && __ctx.player.frozen);
    });
    calm = busy ? 0 : calm + 1;
    if (busy && k > 8) {
      await page.evaluate(() => {
        document.body.classList.remove('st-cut', 'rs-modal');
        if (__ctx.player) __ctx.player.frozen = false;
      });
    }
  }
  await page.waitForFunction(() => {
    const busy = document.body.classList.contains('st-cut') || document.body.classList.contains('rs-modal') ||
      (__ctx.mg && __ctx.mg.active) || (__ctx.intro && __ctx.intro.open) || (__ctx.opening && __ctx.opening.active);
    return !busy && __ctx.account && __ctx.account.profile && (!__ctx.loading || !__ctx.loading.veil) && !__ctx.player.frozen;
  }, null, { timeout: 90000 }).catch(() => {});
}

async function measureActiveFps(page, settleMs = 1500) {
  await page.evaluate(() => {
    const c = __island;
    if (!window.__evBench) {
      c.renderer.info.autoReset = false;
      const P = window.__evBench = { n: 0, calls: 0, tris: 0, ms: 0, fr: [], last: performance.now() };
      const r = c.post.render;
      c.post.render = function () {
        c.renderer.info.reset();
        const s = performance.now();
        r.call(this);
        P.ms += performance.now() - s;
        P.n++;
        P.calls += c.renderer.info.render.calls;
        P.tris += c.renderer.info.render.triangles;
      };
      (function loop() {
        const now = performance.now();
        P.fr.push(now - P.last);
        P.last = now;
        requestAnimationFrame(loop);
      })();
    }
  });
  await page.waitForTimeout(settleMs);
  await page.evaluate(() => Object.assign(__evBench, { n: 0, calls: 0, tris: 0, ms: 0, fr: [] }));
  const wt0 = Date.now();
  await page.waitForFunction(() => __evBench.n >= 90, null, { timeout: 60000 }).catch(() => {});
  const wall = (Date.now() - wt0) / 1000;
  return page.evaluate(wallS => {
    const sorted = [...__evBench.fr].slice(1).sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
    const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
    return {
      n: __evBench.n,
      fps: +(__evBench.n / Math.max(0.1, wallS)).toFixed(1),
      calls: Math.round(__evBench.calls / Math.max(1, __evBench.n)),
      tris: Math.round(__evBench.tris / Math.max(1, __evBench.n)),
      renderMs: +(__evBench.ms / Math.max(1, __evBench.n)).toFixed(2),
      p95FrameMs: +p95.toFixed(1),
      p99FrameMs: +p99.toFixed(1),
    };
  }, wall);
}

let browser;
try {
  browser = await chromium.launch({ args: launchArgs('--enable-precise-memory-info') });

  // =========================================================================
  // PHẦN 1: PC 1280×720 (Offline + 30p chu kỳ + 4 sự kiện + Modal + FPS)
  // =========================================================================
  const ctxPc = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctxPc.newPage();
  let offlineForced = false;
  page.on('console', m => {
    const t = m.text();
    if (m.type() !== 'error') return;
    if (/favicon|ERR_INTERNET|net::ERR_ABORTED|Failed to fetch/.test(t)) return;
    if (offlineForced && /net::ERR_FAILED/.test(t)) return;
    errors.push('pc-console: ' + t);
  });
  page.on('pageerror', e => errors.push('pc-pageerror: ' + e.message));

  await bootGame(page, '/?test=1');
  offlineForced = true;
  await ctxPc.setOffline(true);
  await page.waitForTimeout(300);

  // 1) Offline & initial wait timer (89–144s)
  const offInit = await page.evaluate(() => ({
    online: navigator.onLine,
    waitLeft: +__ctx.events.waitLeft.toFixed(1),
    coins: __ctx.account.coins | 0,
    exp: __ctx.account.profile ? (__ctx.account.profile.exp | 0) : 0,
    level: __ctx.account.profile ? (__ctx.account.profile.level | 0) : 0,
  }));
  record('Offline & initial wait timer', !offInit.online && offInit.waitLeft > 60 && offInit.waitLeft <= 145, offInit);

  // 2) Auto-spawn timer & chip
  await page.evaluate(() => {
    document.body.classList.remove('st-cut', 'rs-modal');
    if (__ctx.intro) __ctx.intro.open = false;
    if (__ctx.opening) __ctx.opening.active = false;
    __ctx.events.setWait(0.3);
  });
  await page.waitForFunction(() => __ctx.events.local.active, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(200);
  const autoSpawn = await page.evaluate(() => {
    const chip = document.getElementById('evLocalChip');
    return {
      active: __ctx.events.local.active,
      kind: __ctx.events.local.kind,
      title: __ctx.events.local.title,
      chipText: chip ? chip.textContent : '',
      chipHidden: chip ? chip.hidden : true,
    };
  });
  record('Auto-spawn timer & chip', autoSpawn.active && !autoSpawn.chipHidden && autoSpawn.chipText.length > 0, autoSpawn);

  // 3) Mô phỏng 30 phút (1800s) bảo đảm mỗi 10 phút (600s) có >= 1 sự kiện kể cả có modal xen kẽ
  await page.evaluate(() => __ctx.events.stopLocal('reset'));
  const sim30 = await page.evaluate(() => {
    document.body.classList.remove('st-cut', 'rs-modal');
    if (__ctx.intro) __ctx.intro.open = false;
    if (__ctx.opening) __ctx.opening.active = false;
    const ev = __ctx.events;
    const baseLen = ev.history.length;
    const t0 = ev.playSec;
    const step = 0.5;
    // Mô phỏng 1800s chơi, xen kẽ mở rs-modal ở vài đoạn (20s mỗi lần) và hoàn thành sớm ở một vài sự kiện
    for (let s = 0; s < 1800; s += step) {
      const modalOpen = (s >= 250 && s < 270) || (s >= 780 && s < 800) || (s >= 1320 && s < 1340);
      if (modalOpen) document.body.classList.add('rs-modal');
      else document.body.classList.remove('rs-modal');
      ev.update(step);
      // Hoàn thành sớm sự kiện ở mốc s ≈ 620..650 để kiểm tra trường hợp kết thúc sớm
      if (ev.local.active && s > 600 && s < 660 && ev.local.elapsed > 20) {
        ev.stopLocal('completed');
      }
    }
    document.body.classList.remove('rs-modal');
    if (ev.local.active) ev.stopLocal('reset');

    const times = ev.history.slice(baseLen).map(h => +(h.playAt - t0).toFixed(2));
    const gaps = [];
    for (let i = 1; i < times.length; i++) gaps.push(+(times[i] - times[i - 1]).toFixed(2));
    let worstWindowCount = 999;
    let worstWindowAt = 0;
    for (let w = 0; w <= 1200; w += 10) {
      const cnt = times.filter(t => t >= w && t <= w + 600).length;
      if (cnt < worstWindowCount) { worstWindowCount = cnt; worstWindowAt = w; }
    }
    return {
      count: times.length,
      startTimesSec: times,
      startToStartGapsSec: gaps,
      maxGapSec: gaps.length ? Math.max(...gaps) : 999,
      worstWindowCount,
      worstWindowAt,
    };
  });
  record(
    '30-min simulation (>= 1 event per 10 min)',
    sim30.count >= 3 && sim30.maxGapSec <= 600 && sim30.worstWindowCount >= 1,
    sim30
  );

  // 4) Meteor event full flow + FPS during meteor + map marker screenshot
  await page.evaluate(() => {
    if (__ctx.sky && __ctx.sky.state) __ctx.sky.state.lock = 22.5;
    if (__ctx.sky && __ctx.sky.update) {
      __ctx.sky.update(2.0, __ctx.camera, __ctx.player.pos);
      __ctx.sky.update(0.1, __ctx.camera, __ctx.player.pos);
    }
    __ctx.events.triggerLocal('meteor');
    const L = __ctx.events.local;
    const s0 = L.shards[0];
    __ctx.player.teleport(s0.x - 4, s0.z - 4);
    __ctx.player.snapCamera && __ctx.player.snapCamera();
  });
  const meteorFps = await measureActiveFps(page, 1200);
  const sh1 = path.join(SHOTS_DIR, '01-su-kien-mua-sao-bang.png');
  await page.screenshot({ path: sh1 });
  screenshots.push(sh1);

  await page.evaluate(() => __ctx.worldMap && __ctx.worldMap.toggle && __ctx.worldMap.toggle(true));
  await page.waitForTimeout(800);
  const mapHasMarker = await page.evaluate(() => !!(__ctx.mapPlaces || []).find(p => p.dynamicEvent));
  const sh2 = path.join(SHOTS_DIR, '02-ban-do-ghim-su-kien.png');
  await page.screenshot({ path: sh2 });
  screenshots.push(sh2);
  await page.evaluate(() => __ctx.worldMap && __ctx.worldMap.toggle && __ctx.worldMap.toggle(false));
  await page.waitForTimeout(300);

  const meteorRes = await page.evaluate(async () => {
    const acc = __ctx.account;
    const c0 = acc.coins | 0;
    const lv0 = acc.profile.level | 0;
    const L = __ctx.events.local;
    for (const s of L.shards) {
      __ctx.player.teleport(s.x, s.z);
      await new Promise(r => setTimeout(r, 150));
      __ctx.events.update(0.05);
    }
    return {
      shards: L.shards.length,
      night: +(__ctx.sky && __ctx.sky.state ? __ctx.sky.state.night : 0).toFixed(2),
      coinGain: (acc.coins | 0) - c0,
      lvBefore: lv0,
      lvAfter: acc.profile.level | 0,
      activeAfterAll: __ctx.events.local.active,
      mapMarkerCleared: !(__ctx.mapPlaces || []).some(p => p.dynamicEvent),
    };
  });
  record(
    'Meteor event full flow',
    meteorRes.shards === 5 && meteorRes.coinGain === 38 && !meteorRes.activeAfterAll && meteorRes.mapMarkerCleared,
    { ...meteorRes, fpsDuringEvent: meteorFps }
  );

  // 5) Dolphin & whale bay event
  await page.evaluate(() => {
    if (__ctx.sky && __ctx.sky.state) __ctx.sky.state.lock = 10.5;
    if (__ctx.sky && __ctx.sky.update) {
      __ctx.sky.update(2.0, __ctx.camera, __ctx.player.pos);
      __ctx.sky.update(0.1, __ctx.camera, __ctx.player.pos);
    }
    __ctx.events.triggerLocal('pod');
    const a = __ctx.sea.wild.bayAnchor;
    __ctx.player.teleport(a.x, a.z);
    const pC = __ctx.sea.wild.podCenter;
    __ctx.player.cam.yaw = Math.atan2(pC.x - a.x, pC.z - a.z);
    __ctx.player.cam.pitch = 0.25;
    __ctx.player.snapCamera && __ctx.player.snapCamera();
  });
  await page.waitForTimeout(2000);
  const sh3 = path.join(SHOTS_DIR, '03-su-kien-ca-heo-ca-voi.png');
  await page.screenshot({ path: sh3 });
  screenshots.push(sh3);
  const podBefore = await page.evaluate(() => ({
    active: __ctx.events.local.active,
    bayActive: __ctx.sea.wild.bayEvent.active,
    dolVisible: __ctx.sea.wild.dol.visible,
    whaleVisible: __ctx.sea.wild.whale.visible,
    coinsBefore: __ctx.account.coins | 0,
  }));
  await page.waitForFunction(() => {
    const b = document.getElementById('bAct');
    return b && !b.hidden && /cá|Ngắm/.test(b.textContent || '');
  }, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => { if (__ctx.player) __ctx.player.frozen = false; document.getElementById('bAct')?.click(); });
  await page.waitForTimeout(400);
  const podAfter = await page.evaluate(() => ({
    claimed: __ctx.events.local.claimed,
    coinsAfter: __ctx.account.coins | 0,
  }));
  await page.evaluate(() => __ctx.events.stopLocal('done'));
  record(
    'Dolphin & whale bay event',
    podBefore.active && podBefore.bayActive && podBefore.dolVisible && podBefore.whaleVisible && podAfter.claimed && podAfter.coinsAfter - podBefore.coinsBefore === 8,
    { ...podBefore, ...podAfter }
  );

  // 6) Promo cart gift & discounted purchase (offline) + closeCartModal preserving rs-modal
  await page.evaluate(() => {
    __ctx.events.triggerLocal('cart');
    const L = __ctx.events.local;
    __ctx.player.teleport(L.x + 2, L.z + 2);
    __ctx.player.cam.yaw = Math.atan2(-2, -2);
    __ctx.player.cam.pitch = 0.25;
    __ctx.player.snapCamera && __ctx.player.snapCamera();
  });
  const cartFps = await measureActiveFps(page, 1000);
  const sh4 = path.join(SHOTS_DIR, '04-su-kien-xe-hang-quang-truong.png');
  await page.screenshot({ path: sh4 });
  screenshots.push(sh4);

  await page.waitForFunction(() => {
    const b = document.getElementById('bAct');
    return b && !b.hidden && /Xe hàng/.test(b.textContent || '');
  }, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => { if (__ctx.player) __ctx.player.frozen = false; document.getElementById('bAct')?.click(); });
  await page.waitForSelector('#evCartModal', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(300);
  const sh5 = path.join(SHOTS_DIR, '05-su-kien-xe-hang-modal.png');
  await page.screenshot({ path: sh5 });
  screenshots.push(sh5);

  // Test closeCartModal when another modal is also open (rs-modal must stay on body!)
  const modalPreserve = await page.evaluate(() => {
    const dummy = document.createElement('div');
    dummy.id = 'ecoShop';
    document.body.appendChild(dummy);
    document.body.classList.add('rs-modal');
    document.querySelector('#evCartModal [data-a="close"]').click();
    const stillHasRsModal = document.body.classList.contains('rs-modal');
    dummy.remove();
    document.body.classList.remove('rs-modal');
    if (__ctx.player) __ctx.player.frozen = false;
    return { stillHasRsModal };
  });

  // Re-open cart modal and test gift + offline discounted buy
  await page.evaluate(() => {
    const L = __ctx.events.local;
    __ctx.player.teleport(L.x + 1.5, L.z + 1.5);
    __ctx.player.frozen = false;
  });
  await page.waitForFunction(() => {
    const b = document.getElementById('bAct');
    return b && !b.hidden && /Xe hàng/.test(b.textContent || '');
  }, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => document.getElementById('bAct')?.click());
  await page.waitForSelector('#evCartModal', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(200);

  const coinsBeforeCart = await page.evaluate(() => __ctx.account.coins | 0);
  await page.locator('#evCartModal [data-a="gift"]').click();
  await page.waitForTimeout(300);
  const coinsAfterGift = await page.evaluate(() => __ctx.account.coins | 0);
  const dealInfo = await page.evaluate(() => {
    const idx = __ctx.events.local.cartDeals.findIndex(d => d.it.tab !== 'use' && d.sale <= (__ctx.account.coins | 0));
    const d = __ctx.events.local.cartDeals[idx];
    return d ? { idx, id: d.it.id, orig: d.orig, sale: d.sale } : null;
  });
  if (dealInfo) {
    await page.locator(`#evCartModal [data-deal="${dealInfo.idx}"]`).click();
    await page.waitForTimeout(400);
  }
  const cartEnd = await page.evaluate(id => ({
    coinsAfterBuy: __ctx.account.coins | 0,
    owns: id ? __ctx.eco.owns(id) : false,
    giftClaimed: __ctx.events.local.giftClaimed,
  }), dealInfo ? dealInfo.id : null);
  await page.locator('#evCartModal [data-a="close"]').click();
  await page.evaluate(() => __ctx.events.stopLocal('done'));
  record(
    'Promo cart gift, offline buy & rs-modal preservation',
    modalPreserve.stillHasRsModal &&
      coinsAfterGift - coinsBeforeCart === 5 &&
      dealInfo &&
      cartEnd.owns &&
      coinsAfterGift - cartEnd.coinsAfterBuy === dealInfo.sale,
    { modalPreserve, coinsBeforeCart, coinsAfterGift, dealInfo, cartEnd, fpsDuringEvent: cartFps }
  );

  // 7) Updraft glider event: mid-air catch + auto-stopLocal('completed') on 3/3 + cleanup
  await page.evaluate(() => {
    __ctx.events.triggerLocal('updraft');
  });
  await page.waitForTimeout(600);
  const upStart = await page.evaluate(() => {
    const L = __ctx.events.local;
    return {
      active: L.active,
      count: L.updrafts.length,
      u0: L.updrafts[0],
      u1: L.updrafts[1],
      u2: L.updrafts[2],
      evWind: __ctx.weather.st.evWind,
      thermalsCount: __ctx.glider.thermals.filter(t => t._ev).length,
      coinsBefore: __ctx.account.coins | 0,
    };
  });
  await page.evaluate(u0 => {
    __ctx.player.teleport(u0.x, u0.z);
    __ctx.events.update(0.05);
  }, upStart.u0);
  await page.waitForFunction(() => !!(__ctx.glider && __ctx.glider.on), null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(u1 => {
    __ctx.player.pos.set(u1.x, u1.y + 18, u1.z);
    __ctx.events.update(0.05);
  }, upStart.u1);
  const upMid = await page.evaluate(() => ({
    progress: __ctx.events.local.progress,
    gliderOn: !!(__ctx.glider && __ctx.glider.on),
    coinsMid: __ctx.account.coins | 0,
    py: Math.round(__ctx.player.pos.y),
  }));
  const updraftFps = await measureActiveFps(page, 600);
  const sh6 = path.join(SHOTS_DIR, '06-su-kien-cot-gio-loc-dieu.png');
  await page.screenshot({ path: sh6 });
  screenshots.push(sh6);

  // Catch 3rd updraft -> must auto-call stopLocal('completed') and clean up!
  await page.evaluate(u2 => {
    __ctx.player.pos.set(u2.x, u2.y + 3, u2.z);
    __ctx.events.update(0.05);
  }, upStart.u2);
  await page.waitForTimeout(300);
  const upAfter3 = await page.evaluate(() => ({
    active: __ctx.events.local.active,
    evWindAfterComplete: __ctx.weather.st.evWind,
    thermalsAfterComplete: __ctx.glider.thermals.filter(t => t._ev).length,
    coinsFinal: __ctx.account.coins | 0,
  }));
  record(
    'Updraft glider event, mid-air catch, auto-complete & cleanup',
    upStart.active &&
      upStart.count === 3 &&
      upStart.evWind === 0.786 &&
      upStart.thermalsCount === 3 &&
      upMid.progress === 2 &&
      upMid.gliderOn &&
      !upAfter3.active &&
      upAfter3.evWindAfterComplete === 0 &&
      upAfter3.thermalsAfterComplete === 0 &&
      upAfter3.coinsFinal - upStart.coinsBefore === 23,
    { upStart, upMid, upAfter3, fpsDuringEvent: updraftFps }
  );

  // =========================================================================
  // PHẦN 2: ONLINE AUTHENTICATED + VƯỢT TRẦN 144 🪙/NGÀY MUA XE HÀNG
  // =========================================================================
  const ctxOnline = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pageOn = await ctxOnline.newPage();
  pageOn.on('console', m => {
    const t = m.text();
    if (m.type() === 'error' && !/favicon|ERR_INTERNET|net::ERR_ABORTED/.test(t)) errors.push('online-console: ' + t);
  });
  pageOn.on('pageerror', e => errors.push('online-pageerror: ' + e.message));

  await bootGame(pageOn, '/?test=1');
  const uname = 'evbot' + (Date.now() % 100000);
  const onlineSetup = await pageOn.evaluate(async name => {
    const acc = __ctx.account;
    const regErr = await acc.register(name, '123456', true);
    if (regErr) return { error: regErr };
    // Đẩy lượng xu đã kiếm trong ngày vượt trần 144 (200 xu) qua /wallet/sync
    await acc.api('/wallet/sync', { d: 144 });
    await new Promise(r => setTimeout(r, 50));
    const w0 = await acc.api('/wallet');
    // Mua 1 món để số dư còn thấp hơn orig (vd: giữ số dư sao cho vừa đủ sale nhưng < orig, hoặc kiểm tra trừ đúng sale!)
    // Ở đây tài khoản mới có 34 + 144 = 178 gold; ép coinDay trên client >= 150 để kiểm tra cả client cap lẫn server!
    if (acc.profile) {
      const d = new Date();
      acc.profile.coinDay = { d: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, n: 200, w: 3 };
    }
    __ctx.events.triggerLocal('cart');
    const L = __ctx.events.local;
    __ctx.player.teleport(L.x + 1.5, L.z + 1.5);
    return {
      online: __ctx.eco.online,
      goldStart: w0.wallet.gold,
      deals: L.cartDeals.map(x => ({ id: x.it.id, tab: x.it.tab, orig: x.orig, sale: x.sale })),
    };
  }, uname);

  await pageOn.waitForFunction(() => {
    const b = document.getElementById('bAct');
    return b && !b.hidden && /Xe hàng/.test(b.textContent || '');
  }, null, { timeout: 10000 }).catch(() => {});
  await pageOn.evaluate(() => { if (__ctx.player) __ctx.player.frozen = false; document.getElementById('bAct')?.click(); });
  await pageOn.waitForSelector('#evCartModal', { timeout: 10000 }).catch(() => {});
  await pageOn.waitForTimeout(200);

  const onlineBuyRes = await pageOn.evaluate(async () => {
    const acc = __ctx.account;
    const idx = __ctx.events.local.cartDeals.findIndex(d => d.it.tab !== 'use' && !__ctx.eco.owns(d.it.id));
    if (idx < 0) return { error: 'no deal' };
    const d = __ctx.events.local.cartDeals[idx];
    const wBefore = (await acc.api('/wallet')).wallet.gold;
    const btn = document.querySelector(`#evCartModal [data-deal="${idx}"]`);
    btn.click();
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 100));
      if (d.bought) break;
    }
    await __ctx.eco.pull();
    const wAfter = (await acc.api('/wallet')).wallet;
    return {
      id: d.it.id,
      orig: d.orig,
      sale: d.sale,
      bought: d.bought,
      wBefore,
      wAfterGold: wAfter.gold,
      clientGold: __ctx.eco.gold(),
      deducted: wBefore - wAfter.gold,
      serverOwns: wAfter.own.includes(d.it.id),
    };
  });
  await pageOn.locator('#evCartModal [data-a="close"]').click().catch(() => {});
  await ctxOnline.close();
  record(
    'Online promo buy over 144/day cap (server deducts exact sale)',
    onlineSetup.online &&
      onlineBuyRes.bought &&
      onlineBuyRes.serverOwns &&
      onlineBuyRes.deducted === onlineBuyRes.sale &&
      onlineBuyRes.clientGold === onlineBuyRes.wAfterGold,
    { onlineSetup, onlineBuyRes }
  );

  // =========================================================================
  // PHẦN 3: MOBILE 390×844 (HUD chip + 44px touch targets + FPS lúc chạy sự kiện)
  // =========================================================================
  const ctxMob = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  const pageMob = await ctxMob.newPage();
  pageMob.on('console', m => {
    const t = m.text();
    if (m.type() === 'error' && !/favicon|ERR_INTERNET|net::ERR_ABORTED/.test(t)) errors.push('mob-console: ' + t);
  });
  pageMob.on('pageerror', e => errors.push('mob-pageerror: ' + e.message));

  await bootGame(pageMob, '/?test=1');
  await pageMob.evaluate(() => {
    __ctx.events.triggerLocal('cart');
    const L = __ctx.events.local;
    __ctx.player.teleport(L.x + 2, L.z + 2);
  });
  const mobEventFps = await measureActiveFps(pageMob, 1000);
  const sh7 = path.join(SHOTS_DIR, '07-mobile-chip-su-kien.png');
  await pageMob.screenshot({ path: sh7 });
  screenshots.push(sh7);

  const mobLayout = await pageMob.evaluate(() => {
    const box = id => {
      const e = document.getElementById(id);
      if (!e || e.hidden || getComputedStyle(e).display === 'none') return null;
      const r = e.getBoundingClientRect();
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const over = (a, b) => !!(a && b && Math.min(a.r, b.r) > Math.max(a.l, b.l) + 1 && Math.min(a.b, b.b) > Math.max(a.t, b.t) + 1);
    const chip = box('evLocalChip'), pill = box('hudPill'), bar = box('hudBar');
    return {
      chip,
      pill,
      bar,
      overlapPill: over(chip, pill),
      overlapBar: over(chip, bar),
      fitsViewport: !!chip && chip.l >= 0 && chip.r <= innerWidth && chip.b <= innerHeight,
    };
  });

  await pageMob.waitForFunction(() => {
    const b = document.getElementById('bAct');
    return b && !b.hidden && /Xe hàng/.test(b.textContent || '');
  }, null, { timeout: 10000 }).catch(() => {});
  await pageMob.evaluate(() => { if (__ctx.player) __ctx.player.frozen = false; document.getElementById('bAct')?.click(); });
  await pageMob.waitForSelector('#evCartModal', { timeout: 10000 }).catch(() => {});
  await pageMob.waitForTimeout(200);
  const touchTargets = await pageMob.evaluate(() =>
    [...document.querySelectorAll('#evCartModal button')].map(b => {
      const r = b.getBoundingClientRect();
      return { txt: b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) };
    })
  );
  await ctxMob.close();
  record(
    'Mobile 390x844 HUD chip, 44px touch targets & event FPS',
    !mobLayout.overlapPill && !mobLayout.overlapBar && mobLayout.fitsViewport && touchTargets.length >= 4 && touchTargets.every(t => t.w >= 44 && t.h >= 44),
    { mobLayout, touchTargets, fpsDuringEvent: mobEventFps }
  );

  // 10) Zero console errors
  record('Zero console errors', errors.length === 0, { count: errors.length, errors });

  const outPayload = { ranAt: new Date().toISOString(), mapHasMarker, checks, errors, screenshots };
  fs.writeFileSync(RESULT_JSON, JSON.stringify(outPayload, null, 2));
  const allOk = checks.every(c => c.ok);
  console.log(`\nSUMMARY: ${checks.filter(c => c.ok).length}/${checks.length} passed`);
  process.exit(allOk ? 0 : 1);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (serverProc) try { serverProc.kill(); } catch {}
}
