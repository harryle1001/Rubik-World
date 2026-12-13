// kiem-v93.mjs · CỔNG CHẤM v93 "24 MÀN CỐT TRUYỆN CHƠI NGAY TRÊN CẢNH" (lõi do Claude viết · Codex/Anti KHÔNG sửa file này)
// Đề: docs/v93-man-tren-canh/LENH-CODEX-v93.md
// Chạy (máy chủ thử đang mở ở 8761):  node tools/build/kiem-v93.mjs [--cong http://localhost:8761]
// Ra: tools/build/v93-out/{<id>.png × 6, ket-qua.json} · mã thoát 0 = ĐẠT. Điện thoại ngang 844×390, nhân vật thử.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const DIR = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(DIR, 'v93-out');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CONG = arg('--cong', 'http://localhost:8761').replace(/\/$/, '');
const VW = 844, VH = 390;

// đo lớp phủ khi một màn đang chạy (chạy trong trang)
const DO = `(() => {
  const hien = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .05 ? r : null; };
  const goc = [...document.querySelectorAll('[id^="v78l"],[id^="v93"]')].filter(e => !e.parentElement.closest('[id^="v78l"],[id^="v93"]'));
  let dt = 0, tran = 0; const ten = [];
  for (const e of goc) { const r = hien(e); if (!r) continue; const bg = getComputedStyle(e).backgroundColor, trong = /rgba\\(.*, *0\\)|transparent/.test(bg);
    if (trong) { for (const c of e.querySelectorAll('*')) { const q = hien(c); if (q && c.childElementCount === 0) dt += q.width * q.height; } } else dt += r.width * r.height;
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) tran++; ten.push(e.id); }
  const che = [[5, 5], [innerWidth - 6, 5], [5, innerHeight - 6], [innerWidth / 2, innerHeight / 2]].filter(p => { const e = document.elementFromPoint(p[0], p[1]); return e && e.closest('[id^="v78l"],[id^="v93"]'); }).length;
  const s = typeof V93 === 'object' && V93 ? V93.san : null, p = (() => { try { return v46Pos(PLAYER); } catch (e) { return null; } })();
  const trongSan = s && p ? p[0] >= s.x - 16 && p[0] <= s.x + s.w + 16 && p[1] >= s.y - 16 && p[1] <= s.y + s.h + 16 : false;
  const nho = [...document.querySelectorAll('[id^="v78l"] button,[id^="v93"] button')].filter(b => { const r = hien(b); return r && (r.width < 44 || r.height < 44); }).length;
  return { dt: +(dt / (innerWidth * innerHeight)).toFixed(3), che, tran, ten: ten.join(','), san: s ? [Math.round(s.x), Math.round(s.y), s.w, s.h, s.T] : null, trongSan, nho, on: !!V78L.on, st: V78L.st, kieu: V78L.L && V78L.L.type };
})()`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(); let ma = 1;
  try {
    const loi = [], muc = [];
    const mo = async q => { const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      page.on('pageerror', e => loi.push(String(e.message).slice(0, 200)));
      await page.route(u => !u.href.startsWith(CONG), r => r.abort());
      await page.goto(CONG + '/' + q, { waitUntil: 'load' });
      await page.waitForFunction(() => typeof window.__dbg === 'function' && window.__dbg('typeof enterGame') === 'function', null, { timeout: 90000 });
      await page.waitForTimeout(2600);
      await page.evaluate(() => window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
      await page.addStyleTag({ content: '#v70sDlg,#v78sCard,#toast,#mentor{display:none!important}' });
      await page.waitForTimeout(4200); return page; };
    const page = await mo('?nov78r');
    const dbg = c => page.evaluate(c => { try { return window.__dbg(c); } catch (e) { return 'ERR ' + e.message; } }, c);
    const ghi = (ten, dat, so) => muc.push({ ten, dat: !!dat, so: String(typeof so === 'string' ? so : JSON.stringify(so)).slice(0, 260) });
    ghi('Có công tắc V93.on', await dbg('typeof V93 === "object" && V93.on === true') === true, await dbg('typeof V93'));
    const ds = await dbg('V78L_LV.map(l => [l.id, l.type])');
    ghi('Vẫn đủ 24 màn', Array.isArray(ds) && ds.length === 24, Array.isArray(ds) ? ds.length : ds);
    const hong = { phu: [], che: [], san: [], dung: [], nut: [], thang: [], luu: [] }; let chup = 0;
    for (const [id, kieu] of Array.isArray(ds) ? ds : []) {
      await dbg(`window.__v93kq = null; v78lStart('${id}', {skipIntro: true}).then(r => window.__v93kq = r); 1`);
      await page.waitForTimeout(1300);
      const d = await dbg(DO);
      if (typeof d !== 'object' || !d) { hong.phu.push(id + ':' + d); await dbg('try { v78lClose(false); } catch (e) {} 1'); continue; }
      if (!d.on || d.dt > .382 || d.tran) hong.phu.push(`${id}:${(d.dt * 100).toFixed(0)}%${d.tran ? ' tràn' : ''}${d.on ? '' : ' không chạy'}`);
      if (d.che) hong.che.push(id + ':' + d.che);
      if (!d.san || d.san[4] % 16 !== 0 || d.san[2] < 32 || d.san[3] < 32) hong.san.push(id + ':' + JSON.stringify(d.san));
      if (['maze', 'push', 'run'].includes(kieu) && !d.trongSan) hong.dung.push(id);
      if (d.nho) hong.nut.push(id + ':' + d.nho);
      if (chup < 6 && ['c1-1', 'c1-2', 'c1-3', 'c1-boss', 'c2-1', 'c2-2'].includes(id)) { await page.screenshot({ path: path.join(OUT, id + '.png') }); chup++; }
      // thắng màn bằng hàm thắng có sẵn của lõi (boss: thắng lần lượt các chặng)
      let the = ''; for (let i = 0; i < 20; i++) { const st = await dbg('V78L.on ? V78L.st : "off"'); if (st === 'off' || await dbg('!!window.__v93kq')) break;
        await dbg('try { if (V78L.st === "play") v78lStageWin(V78L.sub && V78L.sub.mode && V78L.sub.mode.stat ? V78L.sub.mode.stat(V78L.sub.S) : {}); } catch (e) {} 1'); await page.waitForTimeout(450);
        const d2 = await dbg(DO); if (typeof d2 === 'object' && d2 && (d2.dt > .382 || d2.che)) the = `${id}: thẻ kết quả ${(d2.dt * 100).toFixed(0)}%, che ${d2.che}`;
        await page.evaluate(() => { const b = [...document.querySelectorAll('[id^="v78l"] button,[id^="v93"] button')].filter(b => b.getBoundingClientRect().width > 0); const go = b.find(x => x.classList.contains('go') && /tiếp/i.test(x.textContent)) || b.find(x => /tiếp/i.test(x.textContent)); if (go) go.click(); });
        await page.waitForTimeout(450); }
      if (the) hong.thang.push(the);
      const kq = await dbg('window.__v93kq'), luu = await dbg(`!!(PROF.v78l && PROF.v78l['${id}'] && PROF.v78l['${id}'].s >= 1)`);
      if (!kq || kq.ok !== true || !(kq.stars >= 1)) hong.thang.push(id + ':' + JSON.stringify(kq));
      if (luu !== true) hong.luu.push(id);
      await dbg('try { if (V78L.on) v78lClose(false); } catch (e) {} 1'); await page.waitForTimeout(350);
    }
    const g = (ten, a) => ghi(ten, a.length === 0, a.length ? a.length + ' màn: ' + a.slice(0, 6).join(' · ') : '24/24');
    g('Cả 24 màn chạy ngay trên cảnh: lớp phủ ≤ 38,2% màn hình, không tràn mép', hong.phu);
    g('Không che cảnh: 3 góc và giữa màn hình vẫn là thế giới', hong.che);
    g('Mỗi màn có sân trên bản đồ (V93.san: x, y, w, h, ô T là bội của 16)', hong.san);
    g('Màn mê cung, đẩy khối, vượt chướng ngại: nhân vật thật đứng trong sân', hong.dung);
    g('Nút trong màn ≥ 44px', hong.nut);
    g('Thắng màn: thẻ kết quả nhỏ trên cảnh, trả {ok, stars}', hong.thang);
    g('Lưu kỷ lục PROF.v78l như cũ', hong.luu);
    // vuốt thật điều khiển màn mê cung
    await dbg(`v78lStart('c1-1', {skipIntro: true}); 1`); await page.waitForTimeout(1300);
    const a = await dbg('[V78L.sub.S.px, V78L.sub.S.py, V78L.sub.S.steps]'); const cdp = await page.context().newCDPSession(page);
    const cham = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { await cham('touchStart', 420, 200); for (let i = 1; i <= 8; i++) { await cham('touchMove', 420 + dx * i * 10, 200 + dy * i * 10); await page.waitForTimeout(40); } await cham('touchEnd', 420 + dx * 80, 200 + dy * 80); await page.waitForTimeout(350); }
    const b = await dbg('[V78L.sub.S.px, V78L.sub.S.py, V78L.sub.S.steps]');
    ghi('Vuốt trên cảnh điều khiển được màn mê cung (không cần bàn phím ảo)', Array.isArray(a) && Array.isArray(b) && b[2] > a[2], [a, b]);
    const pad = await page.evaluate(() => [...document.querySelectorAll('.v78lPad')].filter(e => e.getBoundingClientRect().width > 0).length);
    ghi('Không còn bàn phím mũi tên ảo trên màn', pad === 0, pad);
    await dbg('try { v78lClose(false); } catch (e) {} 1'); await page.waitForTimeout(400);
    const sau = await dbg('(() => { const p = v46Pos(PLAYER); return [PLAYER.controlled !== false, V78L.on, !!V93.san]; })()');
    ghi('Rời màn: trả điều khiển cho người chơi, sân biến mất', Array.isArray(sau) && sau[0] && !sau[1] && !sau[2], sau);
    await page.close();
    const p2 = await mo('?nov78r&nov93');
    const tat = await p2.evaluate(async () => { try { window.__dbg("v78lStart('c1-1', {skipIntro: true}); 1"); await new Promise(r => setTimeout(r, 1200)); const e = document.getElementById('v78lOv'), r = e && e.getBoundingClientRect(); const ok = !!r && r.width >= innerWidth - 2 && r.height >= innerHeight - 2; window.__dbg('v78lClose(false); 1'); return ok; } catch (e) { return String(e.message); } });
    await p2.close();
    muc.unshift({ ten: 'Không lỗi trang (bật và tắt v93)', dat: !loi.length, so: loi.slice(0, 3).join(' | ') || '0 lỗi' }, { ten: '?nov93 trả màn chơi về kiểu toàn màn hình cũ', dat: tat === true, so: String(tat) });
    const kq = { luc: new Date().toISOString(), dat: muc.every(m => m.dat), muc };
    fs.writeFileSync(path.join(OUT, 'ket-qua.json'), JSON.stringify(kq, null, 1));
    for (const m of muc) console.log((m.dat ? 'ĐẠT   ' : 'TRƯỢT ') + m.ten + ' → ' + m.so);
    console.log(kq.dat ? '\nKẾT QUẢ: ĐẠT' : `\nKẾT QUẢ: TRƯỢT (${muc.filter(m => !m.dat).length}/${muc.length} mục)`);
    ma = kq.dat ? 0 : 1;
  } catch (e) { console.error('LỖI CHẠY CỔNG: ' + e.message); ma = 2; }
  await browser.close(); process.exit(ma);
})();
