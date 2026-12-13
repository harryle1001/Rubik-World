// kiem-v92.mjs · CỔNG CHẤM v92 "GIAO DIỆN CHẠM LÀ LÀM" (lõi do Claude viết · Codex/Anti KHÔNG sửa file này)
// Đề: docs/v92-giao-dien/LENH-CODEX-v92.md
// Chạy (máy chủ thử đang mở ở 8761):  node tools/build/kiem-v92.mjs [--cong http://localhost:8761]
// Ra: tools/build/v92-out/{choi.png, ket-qua.json} · mã thoát 0 = ĐẠT. Điện thoại ngang 844×390, ngón tay thật (touchscreen), nhân vật thử.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const DIR = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(DIR, 'v92-out');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CONG = arg('--cong', 'http://localhost:8761').replace(/\/$/, '');
const VW = 844, VH = 390, PHI = 1.61803;

async function vao(browser, q, loi) {
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => loi.push(String(e.message).slice(0, 200)));
  await page.route(u => !u.href.startsWith(CONG), r => r.abort());
  await page.goto(CONG + '/' + q, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.__dbg === 'function' && window.__dbg('typeof enterGame') === 'function', null, { timeout: 90000 });
  await page.waitForTimeout(2600);
  await page.evaluate(() => window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
  await page.addStyleTag({ content: '#v70sDlg,#v78sCard,#toast,#mentor{display:none!important}' });
  await page.waitForTimeout(4200);
  return page;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(); let ma = 1;
  try {
    const loi = [], page = await vao(browser, '?nov78r', loi), muc = [];
    const dbg = c => page.evaluate(c => { try { return window.__dbg(c); } catch (e) { return 'ERR ' + e.message; } }, c);
    const ghi = (ten, dat, so) => muc.push({ ten, dat: !!dat, so: String(typeof so === 'string' ? so : JSON.stringify(so)).slice(0, 240) });
    const vt = () => dbg('(() => { const p = v46Pos(PLAYER); return [p[0], p[1]]; })()');

    ghi('Có công tắc V92.on', await dbg('typeof V92 === "object" && V92.on === true') === true, await dbg('typeof V92'));

    // --- 1. những gì nằm trên màn khi đang chơi ---
    const hud = await page.evaluate(() => {
      const o = id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e);
        return (r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none') ? { x: r.left, y: r.top, w: r.width, h: r.height, nut: e.querySelectorAll('button').length, chu: e.textContent.trim().slice(0, 40), suc: e.dataset.suc || '' } : null; };
      const cu = ['#prof', '#v32MenuBtn', '#v32MisBtn', '#v32LogBtn', '#v41Col', '#v70sPill', '#v70sIc', '#v75uFab', '#v70eGo', '#v85bBar', '#v86dBar', '#v86lChip', '#zin', '#zout', '#quick', '#v76gChip', '#mBtnJump', '#stage .mjoy']
        .filter(q => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; });
      const nutThanh = [...document.querySelectorAll('#v92Thanh button')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
      return { thanh: o('v92Thanh'), gio: o('v92Gio'), tui: o('v89Btn'), so: o('v92So'), cu, nutThanh };
    });
    const H = ['thanh', 'gio', 'tui', 'so'].map(k => hud[k]);
    ghi('Trên màn có đủ: thanh dụng cụ dọc, đồng hồ + sức, nút túi, nút sổ', H.every(Boolean), { thanh: !!hud.thanh, gio: !!hud.gio, tui: !!hud.tui, so: !!hud.so });
    if (H.every(Boolean)) {
      const trong = H.every(r => r.x >= 0 && r.y >= 0 && r.x + r.w <= VW + 1 && r.y + r.h <= VH + 1);
      const de = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      let chong = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (de(H[i], H[j])) chong++;
      const dt = H.reduce((s, r) => s + r.w * r.h, 0) / (VW * VH);
      ghi(`Giao diện gọn: trong màn hình, không đè nhau, tổng diện tích ≤ ${(100 / PHI ** 4).toFixed(1)}%`, trong && !chong && dt <= 1 / PHI ** 4, `trong màn ${trong}, đè ${chong}, diện tích ${(dt * 100).toFixed(1)}%`);
      ghi('Thanh dụng cụ dọc sát mép: cao hơn rộng, 5 ô, mỗi ô ≥ 44px', hud.thanh.h > hud.thanh.w * PHI && (hud.thanh.x < 26 || hud.thanh.x + hud.thanh.w > VW - 26) && hud.nutThanh.length === 5 && hud.nutThanh.every(n => n[0] >= 44 && n[1] >= 44), { khung: [Math.round(hud.thanh.w), Math.round(hud.thanh.h)], o: hud.nutThanh });
      ghi('Nút túi và nút sổ ≥ 44px', [hud.tui, hud.so].every(r => r.w >= 44 && r.h >= 44), [[hud.tui.w, hud.tui.h], [hud.so.w, hud.so.h]]);
      const gio = await dbg('fmt(clock)'), suc = await dbg('Math.round(v86dSuc())');
      ghi('Đồng hồ + sức nhỏ ở góc trên, đúng giờ game và đúng sức', hud.gio.y < 68 && hud.gio.w * hud.gio.h <= 110 * 68 && hud.gio.chu.includes(String(gio).slice(0, 2)) && String(hud.gio.suc) === String(suc), { chu: hud.gio.chu, gio, suc_hud: hud.gio.suc, suc });
    }
    ghi('Không còn nút nổi cũ (cần điều khiển, nút nhảy, thanh ngang, nút zoom…)', hud.cu.length === 0, hud.cu.join(', ') || 'sạch');

    // --- 2. thanh dụng cụ ---
    const nut = await page.$$('#v92Thanh button');
    if (nut.length === 5) { await nut[3].tap(); await page.waitForTimeout(300); const c3 = await dbg('PROF.v85b.cam'); await nut[1].tap(); await page.waitForTimeout(300); const c1 = await dbg('PROF.v85b.cam');
      ghi('Chạm ô dụng cụ là đổi dụng cụ đang cầm', c3 === 3 && c1 === 1, [c3, c1]); } else ghi('Chạm ô dụng cụ là đổi dụng cụ đang cầm', false, 'không đủ 5 ô');

    // --- 3. chạm là đi tới ---
    let toi = 0; const nk = [];
    for (const [dx, dy] of [[-68, 110], [110, 68], [178, -42]]) {
      const a = await vt(); await page.touchscreen.tap(VW / 2 + dx, VH / 2 + dy); await page.waitForTimeout(4200); const b = await vt();
      if (!Array.isArray(a) || !Array.isArray(b)) { nk.push('không đọc được vị trí'); continue; }
      const z = await dbg('cam.z'), ex = dx / z, ey = dy / z, mx = b[0] - a[0], my = b[1] - a[1], L = Math.hypot(ex, ey), M = Math.hypot(mx, my);
      const cos = M ? (mx * ex + my * ey) / (L * M) : 0, ok = cos >= .8 && M >= L * .618 && M <= L * 1.382; if (ok) toi++;
      nk.push(`(${dx},${dy}) đi ${M.toFixed(0)}/${L.toFixed(0)} cos ${cos.toFixed(2)}`);
    }
    ghi('Chạm 1 lần vào chỗ trống: nhân vật tự đi tới đúng chỗ (≥ 2 trong 3 hướng)', toi >= 2, nk.join(' · '));
    const npc = await dbg(`(() => { const p = v46Pos(PLAYER); let best = null, bd = 1e9; for (const a of agents) { if (a.isPlayer || a.hidden || a === PLAYER) continue; let q; try { q = v46Pos(a); } catch (e) { continue; } const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd && d > 42) { bd = d; best = q; } } if (!best) return null; const r = v92ChamToi(best[0], best[1]); return { d: Math.round(bd), vat: r && r.vat != null ? String(r.vat) : null, dich: r && r.dich }; })()`);
    ghi('Chạm vào người/vật: v92ChamToi nhận ra vật và đặt đích cạnh vật để tự tương tác', npc && typeof npc === 'object' && npc.vat && Array.isArray(npc.dich), npc);

    // --- 4. vuốt và chạm 2 lần vẫn như cũ ---
    await dbg('PLAYER.path = []; 1'); await page.waitForTimeout(600);
    const a = await vt(); const cdp = await page.context().newCDPSession(page);
    const cham = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await cham('touchStart', 300, 200); for (let i = 1; i <= 30; i++) { await cham('touchMove', 300 + Math.min(i * 6, 90), 200); await page.waitForTimeout(50); } await cham('touchEnd', 390, 200);
    await page.waitForTimeout(300); const b = await vt();
    ghi('Vuốt giữ vẫn đi theo hướng vuốt', Array.isArray(a) && Array.isArray(b) && b[0] - a[0] > 42 && Math.abs(b[1] - a[1]) < (b[0] - a[0]) * .618, Array.isArray(b) ? [Math.round(b[0] - a[0]), Math.round(b[1] - a[1])] : b);
    await page.touchscreen.tap(500, 150); await page.waitForTimeout(110); await page.touchscreen.tap(500, 150); await page.waitForTimeout(120);
    const nhay = await dbg('typeof V79K === "object" && V79K.jt >= 0'); await page.waitForTimeout(900); const a2 = await vt(); await page.waitForTimeout(1500); const b2 = await vt();
    ghi('Chạm 2 lần nhanh vẫn nhảy, và không biến thành lệnh đi', nhay === true && Array.isArray(a2) && Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) < 16, { nhay, troi: Array.isArray(a2) ? Math.round(Math.hypot(b2[0] - a2[0], b2[1] - a2[1])) : a2 });

    // --- 5. nút sổ, phím máy tính ---
    await page.screenshot({ path: path.join(OUT, 'choi.png') });
    const so = await page.$('#v92So'); if (so) { await so.tap(); await page.waitForTimeout(700); }
    const mo = await page.evaluate(() => { const e = document.getElementById('v91So') || document.getElementById('v89Tui'); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none'; });
    ghi('Nút sổ mở Sổ Khám Phá (hoặc túi nếu chưa có v91)', mo, mo); await dbg('try { v89Dong(); } catch (e) {} 1');
    await page.keyboard.press('Digit3'); await page.waitForTimeout(250); const k3 = await dbg('PROF.v85b.cam');
    ghi('Máy tính: phím 1–5 chọn ô dụng cụ', k3 === 2, k3);
    await page.close();
    const loi2 = [], p2 = await vao(browser, '?nov78r&nov92', loi2);
    const tat = await p2.evaluate(() => { try { return window.__dbg('(typeof V92 !== "object" || V92.on === false) && !document.getElementById("v92Thanh")'); } catch (e) { return false; } }); await p2.close();
    muc.unshift({ ten: 'Không lỗi trang (bật và tắt v92)', dat: !loi.length && !loi2.length, so: loi.concat(loi2).slice(0, 3).join(' | ') || '0 lỗi' }, { ten: '?nov92 trả giao diện về như trước', dat: tat === true, so: String(tat) });
    const kq = { luc: new Date().toISOString(), dat: muc.every(m => m.dat), muc };
    fs.writeFileSync(path.join(OUT, 'ket-qua.json'), JSON.stringify(kq, null, 1));
    for (const m of muc) console.log((m.dat ? 'ĐẠT   ' : 'TRƯỢT ') + m.ten + ' → ' + m.so);
    console.log(kq.dat ? '\nKẾT QUẢ: ĐẠT' : `\nKẾT QUẢ: TRƯỢT (${muc.filter(m => !m.dat).length}/${muc.length} mục)`);
    ma = kq.dat ? 0 : 1;
  } catch (e) { console.error('LỖI CHẠY CỔNG: ' + e.message); ma = 2; }
  await browser.close(); process.exit(ma);
})();
