// Automated verification for v86 cores: v86b (NPC), v86n (House), v86c (Crafting), v86k (Cave)
// Run via GPU queue:
//   node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 0.5 --ten v86-bnck -- node "E:/CLAUDE CODE/rubikschool2d/tools/build/kiem-v86-bnck.mjs" --out="..."

import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const require = createRequire('E:/CLAUDE CODE/package.json');
const { chromium } = require('playwright');

const argv = Object.fromEntries(process.argv.slice(2).map(s => {
  const m = s.match(/^--([^=]+)(?:=(.*))?$/);
  return m ? [m[1], m[2] ?? true] : [s, true];
}));

const DIR = path.resolve(argv.dir || 'E:/CLAUDE CODE/rubikschool2d');
const PORT = Number(argv.port || 8879);
const OUT = path.resolve(argv.out || path.join(DIR, 'tools/build/v86-bnck-out'));
const BUNDLE = argv.bundle === '1' || argv.bundle === true;
const URL_BASE = `http://localhost:${PORT}/` + (BUNDLE ? '?bundle=1' : '');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function getGpuLuid() {
  try {
    const raw = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'E:/CLAUDE CODE/scripts/gpu-luid.ps1'], { encoding: 'utf8', timeout: 10000 });
    const list = JSON.parse(raw.trim());
    return list.find(x => /1080/.test(x.name)) || list[0];
  } catch { return null; }
}

function startServer(dir, port) {
  const srvPath = path.join(dir, 'tools/build/serve.js');
  const p = spawn('node', [srvPath, dir, String(port)], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    const poll = () => {
      http.get(`http://localhost:${port}/`, res => { res.resume(); resolve(p); })
        .on('error', () => Date.now() - t0 > 15000 ? reject(new Error('Server timeout')) : setTimeout(poll, 200));
    };
    p.on('exit', code => reject(new Error('Server exited ' + code)));
    poll();
  });
}

async function loginFresh(page, uname) {
  await page.goto(URL_BASE, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__RS_RAN && (!document.getElementById('cv-cover') || document.getElementById('cv-cover').style.opacity === '0' || !!document.getElementById('v78fTitle')), null, { timeout: 90000 }).catch(() => {});
  await page.locator('#cv-cover').click({ timeout: 2500 }).catch(() => {});
  await page.locator('#v78fTitle').waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  if (await page.locator('#v78fTitle').isVisible().catch(() => false)) {
    await page.locator('#v78fTitle .v78ft-skip, #v78fTitle [data-v="go"]').first().click({ timeout: 4000 }).catch(() => {});
    await page.locator('#v78fTitle').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  }
  await page.locator('#mLogin').waitFor({ state: 'visible', timeout: 8000 });
  await page.fill('#lgName', uname);
  await page.fill('#lgPass', 'qa12345');
  await page.click('#lgNew');
  await page.locator('#crDone').waitFor({ state: 'visible', timeout: 8000 });
  await page.click('#crDone');
  await sleep(1600);
  await page.evaluate(() => {
    document.querySelectorAll('#v70sDlg .v70sSk, #v78sCard').forEach(e => e.click());
  }).catch(() => {});
  await page.keyboard.press('Escape').catch(() => {});
  await sleep(500);
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true });
  const gpuInfo = getGpuLuid();
  const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...(gpuInfo ? [`--use-adapter-luid=${gpuInfo.luid}`] : [])];
  const srv = await startServer(DIR, PORT);
  const browser = await chromium.launch({ headless: true, args });
  const gitCommit = (() => { try { return execFileSync('git', ['-C', DIR, 'log', '-n', '1', '--oneline'], { encoding: 'utf8' }).trim(); } catch { return '?'; } })();
  const report = { url: URL_BASE, commit: gitCommit, bundle: null, errors: [], checks: {} };

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await ctx.route(/gstatic\.com|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => report.errors.push('pageerror: ' + e.message));
    page.on('console', m => {
      const t = m.text();
      const u = (m.location() || {}).url || '';
      if (m.type() === 'error') {
        if (/gstatic|googleapis|firebase|AudioContext|willReadFrequently/.test(t)) return;
        if (/Failed to load resource/.test(t) && /gstatic|googleapis|firebase/.test(u)) return;
        report.errors.push('console.error: ' + t + (u ? ' @ ' + u : ''));
      }
      if (m.type() === 'warning' && /v83f: không có vật/.test(t)) report.errors.push(t);
    });
    page.on('requestfailed', q => {
      if (/gstatic|googleapis|firebase/.test(q.url())) return;
      report.errors.push(`requestfailed: ${q.url()} (${(q.failure() || {}).errorText || 'failed'})`);
    });
    page.on('response', r => {
      if (r.status() >= 400 && !/gstatic|googleapis|firebase/.test(r.url())) report.errors.push(`HTTP ${r.status()} ${r.url()}`);
    });

    const uname = 'qa4loi' + (Date.now() % 10000);
    await loginFresh(page, uname);
    report.bundle = await page.evaluate(() => window.V61L_BUILD || null);

    // 1. Check V86B (NPC Friendship)
    const bRes = await page.evaluate(() => window.__dbg(`(() => {
      const ids = Object.keys(V86B_DL);
      const c1 = v86bNoiChuyen('co-lan');
      const c2 = v86bNoiChuyen('co-lan');
      PROF.money = 12000;
      v85bThem('tao-sp', 5, 1);
      v85bThem('rubik-3x3', 3, 1);
      v85bThem('moi-giun', 3, 1);
      const gHate = v86bTangQua('co-lan', 'moi-giun');
      const g2SameDay = v86bTangQua('co-lan', 'rubik-3x3');
      // Đặt ngày đúng sinh nhật Cô Lan (Xuân 6 -> i=5)
      v86lDat(5);
      const gBday = v86bTangQua('co-lan', 'rubik-3x3'); // +42 * 2 = +84 -> tổng 13 + 84 = 97 -> tim 1 (>= 68)!
      const tim = v86bTim('co-lan');
      const opened = v86bMoCanh('co-lan', 1);
      return {
        npcCount: ids.length,
        c1Cong: c1.cong,
        c2Cong: c2.cong,
        gHateCong: gHate.cong,
        g2Ok: g2SameDay.ok,
        gBdayCong: gBday.cong,
        gBdaySn: gBday.sn,
        tim,
        opened,
        extraCount: v86bExtras().length
      };
    })()`));
    await sleep(300);
    await page.screenshot({ path: path.join(OUT, 'v86b-canh.png') });
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__dbg(`v86bMo('co-lan')`));
    await sleep(300);
    await page.screenshot({ path: path.join(OUT, 'v86b-so-ban-be.png') });
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__dbg(`v86lMoLich()`));
    await sleep(250);
    const lichCheck = await page.evaluate(() => {
      const w = document.getElementById('v86lLich');
      return { hasBdayIcon: !!(w && w.textContent.includes('🎂')), hasFriendBtn: !!(w && w.querySelector('[data-v86b]')) };
    });
    await page.screenshot({ path: path.join(OUT, 'v86b-lich-sn.png') });
    await page.keyboard.press('Escape');
    report.checks.v86b = { ...bRes, ...lichCheck, ok: bRes.npcCount === 16 && bRes.c1Cong === 13 && bRes.c2Cong === 0 && bRes.gHateCong === 0 && !bRes.g2Ok && bRes.gBdayCong === 84 && bRes.gBdaySn && bRes.tim >= 1 && bRes.opened && lichCheck.hasBdayIcon && lichCheck.hasFriendBtn };

    // 2. Check V86N (House 3 tiers + Tiled + Greenhouse)
    await page.evaluate(() => window.__dbg(`v86nVao()`));
    await sleep(600);
    await page.screenshot({ path: path.join(OUT, 'v86n-choi.png') });
    const n1 = await page.evaluate(() => window.__dbg(`(() => ({
      bac: v86nBac(),
      file: V86N.cur && V86N.cur.m && V86N.cur.m.file,
      w: V86N.cur && V86N.cur.m && V86N.cur.m.W,
      h: V86N.cur && V86N.cur.m && V86N.cur.m.H
    }))()`));
    const nUp = await page.evaluate(() => window.__dbg(`(() => {
      const u2 = v86nNangCap();
      const u3 = v86nNangCap();
      const u4 = v86nNangCap();
      return { u2, u3, u4, bac: v86nBac(), kinh: v86nCoKinh() };
    })()`));
    await page.evaluate(() => window.__dbg(`v86nVao('nha-2-tang-t2.tmj')`));
    await sleep(600);
    await page.screenshot({ path: path.join(OUT, 'v86n-nha2tang.png') });
    const t2Point = await page.evaluate(() => window.__dbg(`(() => {
      const lbl = v86nDiemLabel({loai:'cau-do'});
      v85bThem('hat-hoa-tulip', 2, 1);
      v86lDat(84);
      v86nThucHienDiem({loai:'cau-do'});
      return { lbl, modalOpen: !!document.getElementById('v86nKinhModal') };
    })()`));
    await sleep(300);
    await page.selectOption('#v86nHatSel', 'hoa-tulip');
    await page.locator('#v86nKinhModal [data-pot="0"][data-act="gieo"]').click();
    await sleep(250);
    await page.screenshot({ path: path.join(OUT, 'v86n-nhakinh.png') });
    const potOk = await page.evaluate(() => window.__dbg(`!!(PROF.v86.nha.pots[0] && PROF.v86.nha.pots[0].c === 'hoa-tulip')`));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    // Kiểm tra Bếp (tầng 1) và Phòng ngủ / Giường (tầng 2) của Nhà 2 tầng
    await page.evaluate(() => window.__dbg(`v86nVao('nha-2-tang-t1.tmj')`));
    await sleep(450);
    const bepCheck = await page.evaluate(() => window.__dbg(`(() => {
      const hasBep = !!(V86N.cur && V86N.cur.m && V86N.cur.m.diem.some(d => d.loai === 'bep'));
      const lbl = v86nDiemLabel({loai:'bep'});
      v86nThucHienDiem({loai:'bep'});
      const cookOpen = !!document.querySelector('#v85kM.on, #mCook:not([hidden])');
      return { hasBep, lbl, cookOpen };
    })()`));
    await sleep(250);
    if (bepCheck.cookOpen) await page.screenshot({ path: path.join(OUT, 'v86n-bep.png') });
    await page.evaluate(() => { try { window.__dbg('if(typeof v85kDong==="function") v85kDong()'); } catch {} }).catch(() => {});
    await page.evaluate(() => window.__dbg(`v86nVao('nha-2-tang-t2.tmj')`));
    await sleep(450);
    await page.screenshot({ path: path.join(OUT, 'v86n-phongngu.png') });
    const nguCheck = await page.evaluate(async () => {
      const r1 = window.__dbg(`(() => {
        const hasGiuong = !!(V86N.cur && V86N.cur.m && V86N.cur.m.diem.some(d => d.loai === 'giuong'));
        const lbl = v86nDiemLabel({loai:'giuong'});
        if (typeof V86D_NGU_TU === 'number' && typeof clock === 'number' && clock < V86D_NGU_TU) clock = V86D_NGU_TU + 15;
        v86dDoiSuc(-40, 'test-bed');
        const sucBefore = v86dSuc();
        const dayBefore = v86lHom().i;
        v86nThucHienDiem({loai:'giuong'});
        return { hasGiuong, lbl, sucBefore, dayBefore };
      })()`);
      await new Promise(r => setTimeout(r, 900));
      const r2 = window.__dbg(`(() => ({ sucAfter: v86dSuc(), dayAfter: v86lHom().i }))()`);
      try { document.querySelectorAll('#v86dMan .v86dBtn, #v86dMan').forEach(e => e.click && e.click()); } catch {}
      try { const man = document.getElementById('v86dMan'); if (man) man.remove(); if (typeof V86D === 'object') V86D.busy = false; } catch {}
      return { ...r1, ...r2 };
    });
    await sleep(250);
    const bepOk = !!(bepCheck.hasBep && bepCheck.lbl === '🍳 Nấu ăn' && bepCheck.cookOpen);
    const nguOk = !!(nguCheck.hasGiuong && nguCheck.lbl === '🛏️ Đi ngủ tới sáng' && nguCheck.sucAfter > nguCheck.sucBefore);
    report.checks.v86n = { n1, nUp, t2Point, potOk, bepCheck, nguCheck, bepOk, nguOk, ok: n1.bac === 1 && n1.file === 'choi.tmj' && nUp.u2.ok && nUp.u3.ok && nUp.u4.ok && nUp.bac === 3 && nUp.kinh && t2Point.lbl === '🌿 Nhà kính 4 mùa' && t2Point.modalOpen && potOk && bepOk && nguOk };

    // 3. Check V86C (Crafting + Auto-watering + Jam + Fresh Box)
    const cRes = await page.evaluate(() => window.__dbg(`(() => {
      v86lDat(7); // Ngày 8 để mở các công thức ngày 5..7
      v85bThem('quang-dong', 30, 1); v85bThem('than-da', 10, 1); v85bThem('da', 20, 1); v85bThem('go', 40, 1);
      v85bThem('thoi-sat', 5, 1); v85bThem('da-quy-lam-ngoc', 2, 1); v85bThem('thuy-tinh', 5, 1);
      v85bThem('tao-sp', 6, 1); v85bThem('hoa-cuc-sp', 5, 1); v85bThem('hu-mat', 2, 1);
      const rIngot = v86cChe('luyen-thoi-dong', 5);
      const rSprink = v86cChe('binh-tuoi-tu-dong-1', 1);
      const rJam = v86cChe('may-lam-mut', 1);
      const rBox = v86cChe('hop-giu-tuoi', 1);
      const rWood = v86cNhatGo();
      // Đặt bình tưới lên ruộng & kiểm tra tưới tự động
      const px = V46L.CX + 1945, py = V46L.CY - 660;
      const gx = Math.floor(px / V85F_O), gy = Math.floor(py / V85F_O);
      PROF.v85f.o[gx + ',' + gy] = { c:'ca-rot', p:0, t:v85fNow(), w:0 };
      const placed = v86cDatMay('binh-tuoi-tu-dong-1', px, py);
      const watered = v86cTuoiTuDong();
      const wVal = PROF.v85f.o[gx + ',' + gy].w;
      const placedJam = v86cDatMay('may-lam-mut', px + 60, py);
      const jamOk = v86cLamMut();
      const jamCount = v85bCo('mut-trai-cay');
      // Kiểm tra hộp giữ tươi hồi thêm +5 sức khi ăn
      v86dDoiSuc(-40, 'test');
      const sBefore = v86dSuc();
      v85bAn('mut-trai-cay');
      const sAfter = v86dSuc();
      return {
        ctCount: V86C_CT.length,
        vatRegistered: Object.keys(V86_VAT).every(id => !!V85B.do[id]),
        rIngot: rIngot.ok, rSprink: rSprink.ok, rJam: rJam.ok, rBox: rBox.ok, rWood,
        placed: placed.ok, watered, wValOk: wVal > 0,
        placedJam: placedJam.ok, jamOk, jamCount,
        sucGain: sAfter - sBefore
      };
    })()`));
    await page.evaluate(() => window.__dbg(`v86cMo()`));
    await sleep(300);
    await page.screenshot({ path: path.join(OUT, 'v86c-che-tao.png') });
    await page.keyboard.press('Escape');
    report.checks.v86c = { ...cRes, ok: cRes.ctCount === 25 && cRes.vatRegistered && cRes.rIngot && cRes.rSprink && cRes.rJam && cRes.rBox && cRes.rWood && cRes.watered >= 1 && cRes.wValOk && cRes.jamOk && cRes.jamCount >= 1 && cRes.sucGain >= 39 };

    // 4. Check V86K (21-floor Cave + Mining + Chest/Ore/Ladder persistence + Random floor + All 4 Puzzles via real UI clicks)
    const kSpace = await page.evaluate(() => window.__dbg(`({
      trong: v83fTrong(V86K_KHU.dx, V86K_KHU.dy, V86K_KHU.w, V86K_KHU.h),
      quai: V86K.quy_tac.quai,
      thua: V86K.quy_tac.thua,
      tangCount: V86K.tang.length
    })`));
    await page.evaluate(() => window.__dbg(`v86kVao(1)`));
    await sleep(600);
    await page.screenshot({ path: path.join(OUT, 'v86k-hang1.png') });
    const kPlay = await page.evaluate(() => window.__dbg(`(() => {
      const dao = v86kDao(0);
      const ruong = v86kMoRuong(1);
      const rocks = V86K_RT.cur && V86K_RT.cur.m && V86K_RT.cur.m.rocks || 0;
      const layout1 = V86K_RT.cur && V86K_RT.cur.m ? [V86K_RT.cur.m.file, V86K_RT.cur.m.flipX, V86K_RT.cur.m.flipY, rocks].join('|') : '';
      return { daoOk: dao.ok, got: dao.got, ruong, rocks, layout1 };
    })()`));
    // Kiểm tra chống mở rương vô hạn & chống đào mỏ lại trong cùng ngày, nhưng mỏ hồi sang ngày mới
    await page.evaluate(() => window.__dbg(`(v86kDong(), v86kVao(1))`));
    const kAntiFarm = await page.evaluate(() => window.__dbg(`(() => {
      const ruongLai = v86kMoRuong(1);
      const daoLaiCungNgay = v86kDao(0).ok;
      const homTruoc = v86kNgayIdx();
      v86lDat(homTruoc + 1);
      return { ruongLai, daoLaiCungNgay };
    })()`));
    await page.evaluate(() => window.__dbg(`(v86kDong(), v86kVao(1))`));
    const kNextDay = await page.evaluate(() => window.__dbg(`(() => {
      const daoNgayMoi = v86kDao(0).ok;
      const ruongNgayMoi = v86kMoRuong(1);
      return { daoNgayMoi, ruongNgayMoi };
    })()`));

    // Giải thật 4 dạng câu đố qua giao diện UI (#v86kPuzModal)
    async function solveCurrentPuzzleUI() {
      await page.evaluate(() => window.__dbg(`v86kMoCauDo()`));
      await page.locator('#v86kPuzModal').waitFor({ state: 'visible', timeout: 3000 });
      const meta = await page.evaluate(() => window.__dbg(`({
        tang: V86K_RT.cur && V86K_RT.cur.tang,
        loai: V86K_RT.cur && V86K_RT.cur.t && V86K_RT.cur.t.cau_do && V86K_RT.cur.t.cau_do.loai,
        title: document.querySelector('#v86kPuzModal h3')?.textContent?.trim() || ''
      })`));
      if (meta.loai === 'tim-mau') {
        const total = await page.locator('#v86kPuzModal [data-i]').count();
        const seen = new Map();
        for (let i = 0; i < total; i++) {
          const isOk = await page.locator(`#v86kPuzModal [data-i="${i}"]`).evaluate(b => b.classList.contains('ok'));
          if (isOk) continue;
          await page.locator(`#v86kPuzModal [data-i="${i}"]`).click();
          const matchedNow = await page.locator(`#v86kPuzModal [data-i="${i}"]`).evaluate(b => b.classList.contains('ok'));
          if (matchedNow) continue;
          const bg = await page.locator(`#v86kPuzModal [data-i="${i}"]`).evaluate(b => getComputedStyle(b).backgroundColor);
          if (seen.has(bg) && seen.get(bg) !== i) {
            const j = seen.get(bg);
            const jOk = await page.locator(`#v86kPuzModal [data-i="${j}"]`).evaluate(b => b.classList.contains('ok'));
            if (!jOk) {
              await page.locator(`#v86kPuzModal [data-i="${j}"]`).click();
              const bothOk = await page.locator(`#v86kPuzModal [data-i="${i}"]`).evaluate(b => b.classList.contains('ok'));
              if (!bothOk) await page.locator(`#v86kPuzModal [data-i="${i}"]`).click();
            }
          } else {
            seen.set(bg, i);
          }
        }
        // Fallback nếu cặp đầu bị chọn lệch pha
        const rem = await page.evaluate(() => [...document.querySelectorAll('#v86kPuzModal [data-i]:not(.ok)')].map(b => +b.dataset.i));
        if (rem.length) {
          const pairs = new Map();
          for (const idx of rem) {
            await page.locator(`#v86kPuzModal [data-i="${idx}"]`).click();
            const bg = await page.locator(`#v86kPuzModal [data-i="${idx}"]`).evaluate(b => getComputedStyle(b).backgroundColor);
            if (!pairs.has(bg)) pairs.set(bg, []);
            pairs.get(bg).push(idx);
          }
          for (const [, idxs] of pairs) {
            if (idxs.length >= 2) {
              await page.locator(`#v86kPuzModal [data-i="${idxs[0]}"]`).click();
              await page.locator(`#v86kPuzModal [data-i="${idxs[1]}"]`).click();
            }
          }
        }
      } else if (meta.loai === 'xep-hinh') {
        const total = await page.locator('#v86kPuzModal [data-i]').count();
        for (let i = 0; i < total; i++) {
          for (let k = 0; k < 4; k++) {
            const isOk = await page.locator(`#v86kPuzModal [data-i="${i}"]`).evaluate(b => b.classList.contains('ok'));
            if (isOk) break;
            await page.locator(`#v86kPuzModal [data-i="${i}"]`).click();
          }
        }
      } else if (meta.loai === 'rubik-2x2' || meta.loai === 'rubik-3x3-1mat') {
        const moves = await page.evaluate(() => {
          const box = document.getElementById('v86kPuzModal');
          const spans = [...box.querySelectorAll('div[style*="inline-grid"] span')];
          const n = Math.round(Math.sqrt(spans.length));
          const tgt = spans.map(s => s.style.backgroundColor);
          const cells = [...box.querySelectorAll('.v86k-rcell')].map(c => c.style.backgroundColor);
          const slide = (arr, row, idx, dir) => {
            const a = arr.slice();
            if (row) {
              const s = idx * n;
              if (dir > 0) { const last = a[s + n - 1]; for (let x = n - 1; x > 0; x--) a[s + x] = a[s + x - 1]; a[s] = last; }
              else { const first = a[s]; for (let x = 0; x < n - 1; x++) a[s + x] = a[s + x + 1]; a[s + n - 1] = first; }
            } else {
              if (dir > 0) { const last = a[(n - 1) * n + idx]; for (let y = n - 1; y > 0; y--) a[y * n + idx] = a[(y - 1) * n + idx]; a[idx] = last; }
              else { const first = a[idx]; for (let y = 0; y < n - 1; y++) a[y * n + idx] = a[(y + 1) * n + idx]; a[(n - 1) * n + idx] = first; }
            }
            return a;
          };
          const ops = [];
          for (let i = 0; i < n; i++) { ops.push(['r', i, -1], ['r', i, 1], ['c', i, -1], ['c', i, 1]); }
          const goal = tgt.join('|');
          const start = cells.join('|');
          if (start === goal) return [];
          const vis = new Set([start]);
          const q = [{ st: cells, path: [] }];
          for (let qi = 0; qi < q.length && qi < 15000; qi++) {
            const cur = q[qi];
            if (cur.path.length >= 4) continue;
            for (const op of ops) {
              const nx = slide(cur.st, op[0] === 'r', op[1], op[2]);
              const key = nx.join('|');
              if (vis.has(key)) continue;
              const np = cur.path.concat([op.join(',')]);
              if (key === goal) return np;
              vis.add(key);
              q.push({ st: nx, path: np });
            }
          }
          return null;
        });
        if (!Array.isArray(moves)) throw new Error('Không tìm thấy lời giải BFS cho ' + meta.loai);
        for (const mv of moves) {
          await page.locator(`#v86kPuzModal [data-mv="${mv}"]`).click();
        }
      }
      if (meta.tang === 1) await page.screenshot({ path: path.join(OUT, 'v86k-caudo.png') });
      if (meta.tang === 9) await page.screenshot({ path: path.join(OUT, 'v86k-caudo-3x3.png') });
      await page.locator('#v86kPuzModal [data-win]').waitFor({ state: 'visible', timeout: 2000 });
      await page.locator('#v86kPuzModal [data-win]').click();
      const solved = await page.evaluate(t => window.__dbg(`!!v86kS().giai[${t}]`), meta.tang);
      return { ...meta, solved };
    }

    const puzTypes = [];
    for (const fl of [1, 2, 3, 9]) {
      if (fl > 1) {
        await page.evaluate(f => window.__dbg(`v86kVao(${f})`), fl);
        await sleep(350);
      }
      puzTypes.push(await solveCurrentPuzzleUI());
    }
    // Kiểm tra trừ 1 Thang dây khi vượt cửa tầng khoá (tầng 4 -> tầng 5)
    await page.evaluate(() => window.__dbg(`v86kVao(4)`));
    await sleep(350);
    const ladderCheck = await page.evaluate(async () => {
      const a = window.__dbg(`(() => {
        v85bThem('thang-day', 1, 1);
        const before = v86kCo('thang-day');
        v86kThucHienNear({kind:'diem', d:{loai:'loi-ra'}});
        return { before, after: v86kCo('thang-day'), unlocked4: !!v86kS().giai[4] };
      })()`);
      await new Promise(r => setTimeout(r, 450));
      const newTang = window.__dbg(`V86K_RT.cur && V86K_RT.cur.tang`);
      return { ...a, newTang };
    });
    await sleep(300);

    await page.evaluate(() => window.__dbg(`v86kVao(21)`));
    await sleep(500);
    await page.screenshot({ path: path.join(OUT, 'v86k-hang21.png') });
    const k21 = await page.evaluate(() => window.__dbg(`({
      tang: V86K_RT.cur && V86K_RT.cur.tang,
      chuDe: V86K_RT.cur && V86K_RT.cur.t && V86K_RT.cur.t.chu_de,
      cao: v86kS().cao,
      rocks: V86K_RT.cur && V86K_RT.cur.m && V86K_RT.cur.m.rocks || 0,
      layout21: V86K_RT.cur && V86K_RT.cur.m ? [V86K_RT.cur.m.file, V86K_RT.cur.m.flipX, V86K_RT.cur.m.flipY, V86K_RT.cur.m.rocks].join('|') : ''
    })`));
    await page.keyboard.press('Escape');
    const antiFarmOk = !kAntiFarm.ruongLai && !kAntiFarm.daoLaiCungNgay && kNextDay.daoNgayMoi && !kNextDay.ruongNgayMoi;
    const ladderOk = ladderCheck.before === 1 && ladderCheck.after === 0 && ladderCheck.newTang === 5 && ladderCheck.unlocked4;
    const puzOk = puzTypes.length === 4 && ['tim-mau', 'xep-hinh', 'rubik-2x2', 'rubik-3x3-1mat'].every((t, i) => puzTypes[i].loai === t && puzTypes[i].solved);
    report.checks.v86k = { ...kSpace, ...kPlay, kAntiFarm, kNextDay, antiFarmOk, ladderCheck, ladderOk, puzTypes, puzOk, k21, ok: kSpace.trong && !kSpace.quai && !kSpace.thua && kSpace.tangCount === 21 && kPlay.daoOk && kPlay.ruong && antiFarmOk && ladderOk && puzOk && k21.tang === 21 && k21.chuDe === 'long-nui-lua-nguoi' && kPlay.rocks >= 1 && kPlay.layout1 !== k21.layout21 };

    // 5. Mobile portrait responsive check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(300);
    const mobCheck = await page.evaluate(() => {
      const ov = document.documentElement.scrollWidth - innerWidth;
      return { overflowX: ov };
    });
    await page.evaluate(() => window.__dbg(`v86cMo()`));
    await sleep(250);
    const mobModal = await page.evaluate(() => {
      const b = document.querySelector('#v86cModal .v86c-box');
      const btns = [...document.querySelectorAll('#v86cModal button')];
      const small = btns.filter(x => { const r = x.getBoundingClientRect(); return r.width > 0 && (r.width < 43.5 || r.height < 43.5); }).length;
      return { fits: b ? b.getBoundingClientRect().width <= innerWidth : false, smallBtns: small };
    });
    await page.keyboard.press('Escape');
    report.checks.mobile = { ...mobCheck, ...mobModal, ok: mobCheck.overflowX === 0 && mobModal.fits && mobModal.smallBtns === 0 };

    // 6. Reload persistence check
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { try { saveProfile(); } catch {} });
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => !!window.__RS_RAN && (!document.getElementById('cv-cover') || document.getElementById('cv-cover').style.opacity === '0' || !!document.getElementById('v78fTitle')), null, { timeout: 90000 }).catch(() => {});
    await page.locator('#cv-cover').click({ timeout: 2500 }).catch(() => {});
    await page.locator('#v78fTitle').waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    if (await page.locator('#v78fTitle').isVisible().catch(() => false)) {
      await page.locator('#v78fTitle .v78ft-skip, #v78fTitle [data-v="go"]').first().click({ timeout: 4000 }).catch(() => {});
      await page.locator('#v78fTitle').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    }
    await page.locator('#mLogin').waitFor({ state: 'visible', timeout: 8000 });
    await page.fill('#lgName', uname);
    await page.fill('#lgPass', 'qa12345');
    await page.click('#lgGo');
    await sleep(1600);
    const persist = await page.evaluate(() => window.__dbg(`({
      banTim: v86bTim('co-lan'),
      nhaBac: v86nBac(),
      nhaKinh: v86nCoKinh(),
      cheTong: v86cS().tong,
      hangCao: v86kS().cao
    })`));
    report.checks.persist = { ...persist, ok: persist.banTim >= 1 && persist.nhaBac === 3 && persist.nhaKinh && persist.cheTong >= 4 && persist.hangCao === 21 };

    await ctx.close();
  } finally {
    await browser.close();
    try { srv.kill(); } catch {}
  }

  report.allOk = report.errors.length === 0 && Object.values(report.checks).every(c => c && c.ok);
  fs.writeFileSync(path.join(OUT, 'kiem-bnck.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (!report.allOk) process.exit(1);
}

run().catch(e => { console.error(e); process.exit(1); });
