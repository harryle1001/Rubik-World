// Kiểm tra hồi quy kẹt ở Làng Chài. Truyền URL máy chủ và thư mục bằng chứng.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { launchArgs } from './lib/launch-args.mjs';

process.env.GPU = process.env.GPU || '1080';
const [url, outArg, mode] = process.argv.slice(2);
assert(url && outArg, 'Cần URL máy chủ và thư mục bằng chứng');
const baseline = mode === '--truoc';
const out = resolve(outArg);
await mkdir(out, { recursive: true });
assert(!process.env.SWIFTSHADER || process.env.SWIFTSHADER === '0');
const { chromium, devices } = createRequire(import.meta.url)(
  process.env.RUBIK_PLAYWRIGHT || 'playwright',
);
const browser = await chromium.launch({ args: launchArgs('--disable-software-rasterizer') });
const phi = 1.61803;
const warmupMs = Math.round(phi ** 2 * 1000);
const sustainedMs = 65000; // Cùng thời lượng lượt đi dài của bot 24h.
const configs = [
  ['pixel7-doc', devices['Pixel 7']],
  ['pixel7-ngang', { ...devices['Pixel 7'], viewport: { width: 915, height: 412 } }],
  ['mobile-doc', { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }],
  ['mobile-ngang', { ...devices['Pixel 7'], viewport: { width: 844, height: 390 } }],
  ['may-tinh', { viewport: { width: 1366, height: 768 } }],
];
const report = {};

async function scenario(name, config) {
  const entry = report[name] = { loi: [], kiemTra: [] };
  const context = await browser.newContext(config);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  page.on('pageerror', e => entry.loi.push(e.message));
  page.on('console', m => { if (m.type() === 'error') entry.loi.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) entry.loi.push(`HTTP ${r.status()} ${r.url()}`); });
  const requireCheck = (condition, label) => {
    entry.kiemTra.push({ muc: label, dat: Boolean(condition) });
    assert(condition, label);
  };
  const state = () => page.evaluate(() => {
    const c = __island, p = c.player;
    return {
      pos: p.pos.toArray(), frozen: p.frozen, rsModal: document.body.classList.contains('rs-modal'),
      premium: !!document.querySelector('#pmBox:not([hidden])'), map: c.worldMap.open,
      tocDo: p.speed, ga: p.mag, boi: c.dive.swimming,
    };
  });
  const shot = label => page.screenshot({ path: join(out, `${name}-${label}.png`) });
  const dismiss = () => config.hasTouch
    ? page.locator('#pmBox [data-a="no"]').tap()
    : page.keyboard.press('Escape');
  const { width, height } = config.viewport;
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const start = async () => {
    if (!config.hasTouch) return page.keyboard.down('KeyW');
    const p = { x: width * 0.2, y: height * 0.78, id: 1 }; // Tọa độ và độ kéo của bot 24h.
    await touch('touchStart', [p]);
    await touch('touchMove', [{ ...p, y: p.y - 44 }]);
  };
  const end = () => config.hasTouch ? touch('touchEnd', []) : page.keyboard.up('KeyW');

  try {
    await page.addInitScript(() => {
      localStorage.setItem('island.tut', '1');
      localStorage.setItem('island.intro', '1');
      localStorage.setItem('island.grade', '3');
    });
    await page.goto(url + '/?test', { waitUntil: 'domcontentloaded', timeout: 120000 });
    const guest = page.locator('#accBox:not([hidden]) [data-a="guest"]');
    await guest.waitFor({ state: 'visible', timeout: 120000 });
    await guest.evaluate(button => button.click());
    await page.waitForFunction(() => __island?.school?.ready && __island?.warmed && __island?.account?.profile && !__island?.loading?.veil, null, { timeout: 120000 });
    const readyBy = Date.now() + 60000;
    for (;;) {
      const ready = await page.evaluate(() => {
        const next = document.querySelector('#stSay button.nx, #stSay button[data-s]');
        if (next) { next.click(); return false; }
        return __island.intro.decided && !__island.player.frozen;
      });
      if (ready) break;
      if (Date.now() > readyBy) throw Error('Còn bảng chặn sau khi bấm Chơi ngay');
      await page.waitForTimeout(Math.round(phi * 100));
    }
    entry.renderer = await page.evaluate(() => {
      const gl = __island.renderer.getContext();
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    });
    requireCheck(/GTX 1080 Ti.*Direct3D11/.test(entry.renderer), 'GTX 1080 Ti qua Direct3D11');
    entry.dichChuyen = await page.evaluate(async () => {
      const { toW, BAY, PIER_V, DECK_Y } = await import('/js/island/sea/site.js');
      const c = __island, p = c.player, [x, z] = toW(12, PIER_V); // Điểm của bot 24h.
      c.sky.state.lock = 13;
      p.teleport(x, z);
      p.cam.yaw = -1.5707963267948966; // Hướng gốc của bot.
      p.snapCamera();
      return { pos: p.pos.toArray(), deck: DECK_Y, huong: Math.atan2(-BAY.D[0], -BAY.D[1]) };
    });
    if (!baseline) requireCheck(entry.dichChuyen.pos[1] === entry.dichChuyen.deck, 'Đặt chân lên mặt cầu tàu');
    // Chờ đoạn dẫn chuyện Chương 1 (nếu tự bật sau 3s đứng yên) rồi bỏ qua; ở bản sửa, st-cut cũng phải giữ player.frozen = true.
    await page.locator('#stSay button[data-s], #stSay button.nx').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    if (await page.locator('#stSay').isVisible().catch(() => false)) {
      if (!baseline) requireCheck((await state()).frozen, 'Giữ khóa khi đang dẫn chuyện (st-cut)');
      for (let i = 0; i < 12; i++) {
        const busy = await page.evaluate(() => {
          const btn = document.querySelector('#stSay button[data-s], #stSay button.nx');
          if (btn) { btn.click(); return true; }
          return document.body.classList.contains('st-cut') || __island.player.frozen;
        });
        if (!busy) break;
        await page.waitForTimeout(Math.round(phi * 100));
      }
    }
    await page.evaluate(() => __island.mg.start('cls-creature', __island.mg.doorOf('cls-creature')));
    await page.locator('#pmBox:not([hidden]) [data-a="no"]').waitFor({ timeout: 30000 });
    entry.khiMo = await state();
    await page.waitForTimeout(warmupMs);
    entry.sauKhiCho = await state();
    await page.evaluate(() => __island.worldMap.toggle(true));
    entry.thuMoBanDo = await state();
    if (entry.thuMoBanDo.map) await page.evaluate(() => __island.worldMap.toggle(false));
    const beforeBlocked = await state();
    await start();
    await page.waitForTimeout(warmupMs);
    await end();
    const afterBlocked = await state();
    entry.quangDuongKhiBangMo = Math.hypot(afterBlocked.pos[0] - beforeBlocked.pos[0], afterBlocked.pos[2] - beforeBlocked.pos[2]);
    await shot('bang-phu-huynh');

    if (baseline) {
      requireCheck(entry.dichChuyen.pos[1] < entry.dichChuyen.deck, 'Bản gốc đặt chân dưới mặt cầu');
      requireCheck(entry.khiMo.frozen && !entry.sauKhiCho.frozen && entry.thuMoBanDo.map, 'Tái hiện bảng còn mở nhưng cờ khóa bị nhả');
      requireCheck(entry.quangDuongKhiBangMo < 1 / phi, 'Tái hiện bot không đi được khi bảng còn mở');
      return;
    }
    requireCheck(entry.sauKhiCho.frozen && entry.sauKhiCho.rsModal, 'Giữ khóa khi còn bảng Gói Phụ huynh');
    requireCheck(!entry.thuMoBanDo.map, 'Bản đồ không phủ lên bảng Gói Phụ huynh');
    requireCheck(entry.quangDuongKhiBangMo < 1 / phi, 'Lệnh đi bị chặn khi bảng đang mở');
    await dismiss();
    entry.sauKhiDong = await state();
    requireCheck(!entry.sauKhiDong.premium && !entry.sauKhiDong.frozen && !entry.sauKhiDong.rsModal, 'Đóng bảng trả lại điều khiển');
    await page.evaluate(() => __island.worldMap.toggle(true));
    requireCheck((await state()).map && (await state()).frozen, 'Mở bản đồ sau khi đóng bảng');
    await page.evaluate(() => __island.worldMap.toggle(false));
    requireCheck(!(await state()).frozen, 'Đóng bản đồ trả lại điều khiển');

    // Kiểm tra đi đúng hướng gốc của bot (-π/2, đi chéo vào mép lan can cầu tàu): phải trượt mượt qua mốc (258.4, 91.35), không kẹt.
    await page.evaluate(() => {
      __island.player.cam.yaw = -1.5707963267948966;
      __island.player.snapCamera();
    });
    const botDiagStart = await state();
    let botDiagDist = 0, botDiagPrev = botDiagStart.pos, botDiagIdle = 0, botDiagLastMove = Date.now();
    await start();
    try {
      const tEnd = Date.now() + Math.round(phi ** 2 * 1000);
      while (Date.now() < tEnd) {
        await page.waitForTimeout(Math.round(phi * 100));
        const s = await state(), dw = Math.hypot(s.pos[0] - botDiagPrev[0], s.pos[2] - botDiagPrev[2]);
        botDiagDist += dw;
        if (dw > 1 / phi ** 5) { botDiagIdle = Math.max(botDiagIdle, Date.now() - botDiagLastMove); botDiagLastMove = Date.now(); }
        botDiagPrev = s.pos;
      }
    } finally { await end(); }
    const botDiagEnd = await state();
    entry.diCheoBot = { met: botDiagDist, dungLauNhatMs: Math.max(botDiagIdle, Date.now() - botDiagLastMove), p1: botDiagEnd.pos };
    requireCheck(botDiagDist > phi && entry.diCheoBot.dungLauNhatMs < warmupMs, 'Hướng bot (-π/2) trượt qua mép cầu tàu không kẹt');

    // Đưa về điểm đầu cầu rồi kiểm tra đi liên tục theo trục cầu (65s trên pixel7-doc).
    await page.evaluate(async yaw => {
      const { toW, PIER_V } = await import('/js/island/sea/site.js');
      const [x, z] = toW(12, PIER_V);
      __island.player.teleport(x, z);
      __island.player.cam.yaw = yaw;
      __island.player.snapCamera();
    }, entry.dichChuyen.huong);
    const initial = await state();
    const heading = entry.dichChuyen.huong;
    const elapsedLimit = name === 'pixel7-doc' ? sustainedMs : warmupMs;
    let direction = 1, total = 0, previous = initial.pos, lastMove = Date.now(), longestIdle = 0;
    let minY = initial.pos[1], frozen = false, swimming = false;
    await page.evaluate(() => {
      const frames = [];
      const tick = now => {
        frames.push(now);
        if (window.__pierFrames === frames) requestAnimationFrame(tick);
      };
      window.__pierFrames = frames;
      requestAnimationFrame(tick);
    });
    await start();
    const started = Date.now();
    try {
      do {
        await page.waitForTimeout(Math.round(phi * 100));
        const now = Date.now(), sample = await state(), p = sample.pos;
        const walked = Math.hypot(p[0] - previous[0], p[2] - previous[2]);
        total += walked;
        if (walked > 1 / phi ** 5) { longestIdle = Math.max(longestIdle, now - lastMove); lastMove = now; }
        previous = p;
        minY = Math.min(minY, p[1]);
        frozen ||= sample.frozen;
        swimming ||= sample.boi;
        // Đổi hướng trên trục cầu khi vẫn giữ joystick, để kiểm tra quá 60 giây trên mặt ván.
        const along = -(p[0] - initial.pos[0]) * Math.sin(heading) - (p[2] - initial.pos[2]) * Math.cos(heading);
        if (direction * (along - phi ** 4) > phi ** 3) {
          direction *= -1;
          await page.evaluate(yaw => { __island.player.cam.yaw = yaw; }, heading + (direction < 0 ? Math.PI : 0));
        }
      } while (Date.now() - started < elapsedLimit);
    } finally { await end(); }
    const frames = await page.evaluate(() => { const frames = window.__pierFrames; delete window.__pierFrames; return frames; });
    const longFrames = frames.slice(1).filter((f, i) => f - frames[i] > 50).length;
    entry.diBo = { ms: Date.now() - started, met: total, dungLauNhatMs: Math.max(longestIdle, Date.now() - lastMove),
      minY, frozen, swimming, fps: (frames.length - 1) * 1000 / (frames.at(-1) - frames[0]), khungQua50Ms: longFrames, soKhung: frames.length };
    await shot('sau-khi-di');
    requireCheck(total > phi && entry.diBo.dungLauNhatMs < warmupMs, 'Joystick hoặc phím W di chuyển liên tục');
    requireCheck(!frozen && !swimming && minY >= initial.pos[1] - 1 / phi, 'Không bị khóa và không rơi khỏi cầu');
    JSON.stringify(entry);
  } catch (e) {
    entry.thatBai = e.message;
    entry.trangThai = await page.evaluate(() => ({
      url: location.href, guest: !!__island?.account?.guest, frozen: __island?.player?.frozen,
      bang: Array.from(document.querySelectorAll('[id]')).filter(el => !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).position === 'fixed' && /box|card|intro|say|scr/i.test(el.id)).map(el => el.id),
    })).catch(() => null);
    await shot('loi').catch(() => {});
    throw e;
  } finally {
    await context.close();
    console.log(name, JSON.stringify(entry));
  }
}
try {
  for (const [name, config] of baseline ? configs.slice(0, 1) : configs) await scenario(name, config);
  assert(Object.values(report).every(entry => !entry.loi.length), 'Có lỗi trình duyệt hoặc HTTP');
} finally {
  await browser.close();
  await writeFile(join(out, 'ket-qua.json'), JSON.stringify(report, null, 2) + '\n');
}

