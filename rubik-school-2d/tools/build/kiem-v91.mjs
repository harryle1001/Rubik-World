// kiem-v91.mjs · CỔNG CHẤM v91 "HỌC QUA VIỆC LÀM" (lõi do Claude viết · Codex/Anti KHÔNG sửa file này)
// Đề: docs/v91-hoc-qua-viec/LENH-CODEX-v91.md
// Chạy (máy chủ thử đang mở ở 8761):  node tools/build/kiem-v91.mjs [--cong http://localhost:8761]
// Ra: tools/build/v91-out/{so.png, ket-qua.json} · mã thoát 0 = ĐẠT, 1 = TRƯỢT. Chơi bằng nhân vật thử, chặn mạng ngoài, không tạo tài khoản.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const DIR = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(DIR, 'v91-out');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CONG = arg('--cong', 'http://localhost:8761').replace(/\/$/, '');

// chạy TRONG trang (qua __dbg → eval trong phạm vi game)
const THU = `(async () => {
  const kq = [], ghi = (ten, dat, so) => kq.push({ ten, dat: !!dat, so: String(so).slice(0, 220) });
  const thu = async (ten, f) => { try { const r = await f(); ghi(ten, r[0], r[1]); } catch (e) { ghi(ten, false, 'lỗi: ' + e.message); } };
  const cho = ms => new Promise(r => setTimeout(r, ms));
  const DAU = /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i;
  await thu('Có công tắc V91.on', () => [typeof V91 === 'object' && V91.on === true, typeof V91 === 'object' ? JSON.stringify({ on: V91.on }) : 'không có V91']);
  await thu('Thẻ kiến thức: ≥ 55 thẻ, id không trùng, chữ ≤ 110 ký tự có dấu tiếng Việt', () => {
    const T = V91_THE, ids = new Set(T.map(t => t.id)), dai = T.filter(t => !t.chu || t.chu.length > 110 || !DAU.test(t.chu));
    return [T.length >= 55 && ids.size === T.length && !dai.length, T.length + ' thẻ, ' + (T.length - ids.size) + ' trùng, ' + dai.length + ' sai chữ' + (dai[0] ? ' (' + dai[0].id + ')' : '')]; });
  await thu('Thẻ trải ≥ 5 môn và ≥ 6 hoạt động, mỗi hoạt động ≥ 5 thẻ', () => {
    const mon = {}, ng = {}; V91_THE.forEach(t => { mon[t.mon] = (mon[t.mon] || 0) + 1; ng[t.nguon] = (ng[t.nguon] || 0) + 1; });
    const it = Object.values(ng).filter(n => n < 5).length;
    return [Object.keys(mon).length >= 5 && Object.keys(ng).length >= 6 && !it, JSON.stringify(mon) + ' ' + JSON.stringify(ng)]; });
  await thu('≥ 21 thẻ có câu hỏi lựa chọn hợp lệ (2–3 đáp án, có đáp án đúng, có lời giải thích)', () => {
    const H = V91_THE.filter(t => t.hoi), sai = H.filter(t => !t.hoi.q || !Array.isArray(t.hoi.a) || t.hoi.a.length < 2 || t.hoi.a.length > 3 || !(t.hoi.dung >= 0 && t.hoi.dung < t.hoi.a.length) || !t.hoi.vi);
    return [H.length >= 21 && !sai.length, H.length + ' câu, ' + sai.length + ' sai khuôn']; });
  await thu('Mở thẻ: v91Mo(id) lần đầu true, lần sau false, lưu PROF.v91.the', () => {
    const id = V91_THE[0].id, a = v91Mo(id), b = v91Mo(id);
    return [a === true && b === false && !!(PROF.v91 && PROF.v91.the && PROF.v91.the[id]), a + ' / ' + b]; });
  await thu('Việc làm mở thẻ: v91SuKien(nguon, khoa) mở đúng thẻ gắn với vật đó', () => {
    const t = V91_THE.find(t => t.khoa && !(PROF.v91.the || {})[t.id]); if (!t) return [false, 'không thẻ nào có khoa'];
    v91SuKien(t.nguon, t.khoa); return [!!PROF.v91.the[t.id], t.id + ' ← ' + t.nguon + ':' + t.khoa]; });
  await thu('Bộ góp: ≥ 8 bộ, mỗi bộ 3–5 món, có thưởng', () => {
    const sai = V91_BO.filter(b => !b.ten || !Array.isArray(b.can) || b.can.length < 3 || b.can.length > 5 || !(b.thuong && b.thuong.tien > 0));
    return [V91_BO.length >= 8 && !sai.length, V91_BO.length + ' bộ, ' + sai.length + ' sai khuôn']; });
  await thu('Góp đủ một bộ: trừ đồ trong túi, đánh dấu xong, cộng đúng tiền thưởng', () => {
    const b = V91_BO[0], t0 = PROF.money || 0; b.can.forEach(c => bagAdd(c.id, c.n));
    b.can.forEach(c => { for (let i = 0; i < c.n; i++) v91Gop(b.id, c.id); });
    const con = b.can.reduce((s, c) => s + ((PROF.bag || {})[c.id] || 0), 0), st = (PROF.v91.bo || {})[b.id] || {};
    return [con === 0 && st.xong && (PROF.money || 0) - t0 >= b.thuong.tien, 'còn ' + con + ' món, xong ' + !!st.xong + ', tiền +' + ((PROF.money || 0) - t0) + '/' + b.thuong.tien]; });
  await thu('Góp thừa không mất đồ: bộ đã xong thì v91Gop trả false và túi giữ nguyên', () => {
    const b = V91_BO[0], c = b.can[0]; bagAdd(c.id, 1); const r = v91Gop(b.id, c.id), n = (PROF.bag || {})[c.id] || 0; bagAdd(c.id, -1);
    return [r === false && n === 1, r + ', túi ' + n]; });
  await thu('3 việc hôm nay: sáng mới sinh 3 việc khác nhau gắn sự kiện có thật', async () => {
    window.dispatchEvent(new CustomEvent('v86:sang', { detail: { ngay: 99, tien: 0, gat: false } })); await cho(300);
    const G = v91HomNay(), ok = G.length === 3 && new Set(G.map(g => g.id)).size === 3 && G.every(g => /^v8[56]:/.test(g.su_kien) && g.can >= 1 && g.can <= 5 && g.ten);
    return [ok, JSON.stringify(G.map(g => [g.id, g.su_kien, g.can]))]; });
  await thu('Làm xong việc hôm nay: bắn đủ sự kiện → xong + thưởng; xong cả 3 → thưởng thêm', async () => {
    const t0 = PROF.money || 0, G = v91HomNay();
    for (const g of G) for (let i = 0; i < g.can; i++) window.dispatchEvent(new CustomEvent(g.su_kien, { detail: g.mau || {} }));
    await cho(300); const H = v91HomNay();
    return [H.every(g => g.xong) && (PROF.money || 0) > t0 && !!PROF.v91.ngay && PROF.v91.ngay.du3 === true, 'xong ' + H.filter(g => g.xong).length + '/3, tiền +' + ((PROF.money || 0) - t0)]; });
  await thu('Bài học cùng thầy cô: ≥ 8 cảnh, đúng NPC có thật, gắn thẻ có thật', () => {
    const ids = new Set(V91_THE.map(t => t.id)), sai = V91_BAI.filter(b => !V86B_DL[b.npc] || !(b.tim >= 1 && b.tim <= 5) || !ids.has(b.the) || !Array.isArray(b.loi) || b.loi.length < 3);
    return [V91_BAI.length >= 8 && !sai.length, V91_BAI.length + ' cảnh, ' + sai.length + ' sai' + (sai[0] ? ' (' + sai[0].npc + ')' : '')]; });
  await thu('Không thêm gì nổi trên màn chơi (luật v89a): mọi phần tử v91 ẩn khi chưa mở', () => {
    const hien = [...document.querySelectorAll('[id^="v91"]')].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0; });
    return [hien.length === 0, hien.map(e => e.id).join(', ') || 'sạch']; });
  await thu('Câu hỏi hiện ngay trên cảnh: lớp phủ ≤ 38,2% màn hình, trong màn hình, không nền che, nút ≥ 44px, đóng được', async () => {
    const t = V91_THE.find(t => t.hoi); v91Hoi(t.id); await cho(700); const el = document.getElementById('v91Hoi'); if (!el) return [false, 'không có #v91Hoi'];
    const r = el.getBoundingClientRect(), dt = r.width * r.height / (innerWidth * innerHeight);
    const goc = [[4, 4], [innerWidth - 5, 4], [4, innerHeight - 5], [innerWidth / 2, 4]].filter(p => { const e = document.elementFromPoint(p[0], p[1]); return e && e.closest('[id^="v91"]'); }).length;
    const nut = [...el.querySelectorAll('button')], nho = nut.filter(b => { const q = b.getBoundingClientRect(); return q.width < 44 || q.height < 44; }).length;
    const trong = r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    v91Dong(); await cho(500); const e2 = document.getElementById('v91Hoi'), dong = !e2 || e2.getBoundingClientRect().width === 0 || getComputedStyle(e2).visibility === 'hidden' || +getComputedStyle(e2).opacity === 0;
    return [r.width > 0 && dt <= .382 && !goc && nut.length >= 2 && !nho && trong && dong, 'diện tích ' + (dt * 100).toFixed(1) + '%, góc bị che ' + goc + ', nút ' + nut.length + ' (nhỏ ' + nho + '), trong màn ' + trong + ', đóng ' + dong]; });
  await thu('Sổ Khám Phá mở được: chữ ≥ 16px, nút ≥ 44px, không tràn ngang, đếm đúng số thẻ đã mở', async () => {
    v91So(); await cho(700); const el = document.getElementById('v91So'); if (!el) return [false, 'không có #v91So'];
    const r = el.getBoundingClientRect(), nho = [...el.querySelectorAll('*')].filter(e => e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 16).length;
    const nut = [...el.querySelectorAll('button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && (q.width < 44 || q.height < 44); }).length;
    const mo = Object.keys(PROF.v91.the).length, co = el.textContent.includes(mo + '/' + V91_THE.length);
    return [r.width > 0 && r.right <= innerWidth + 1 && r.left >= -1 && !nho && !nut && co, 'rộng ' + Math.round(r.width) + ', chữ nhỏ ' + nho + ', nút nhỏ ' + nut + ', có "' + mo + '/' + V91_THE.length + '": ' + co]; });
  return kq;
})()`;

async function vao(browser, q, loi) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => loi.push(String(e.message).slice(0, 200)));
  await page.route(u => !u.href.startsWith(CONG), r => r.abort());
  await page.goto(CONG + '/' + q, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.__dbg === 'function' && window.__dbg('typeof enterGame') === 'function', null, { timeout: 90000 });
  await page.waitForTimeout(2600);
  await page.evaluate(() => window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
  await page.waitForTimeout(4200);
  return page;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(); let ma = 1;
  try {
    const loi = [], page = await vao(browser, '?nov78r', loi);
    let muc = await page.evaluate(c => { try { return window.__dbg(c); } catch (e) { return [{ ten: 'Chạy bộ thử', dat: false, so: e.message }]; } }, THU);
    await page.screenshot({ path: path.join(OUT, 'so.png') });
    await page.close();
    const loi2 = [], p2 = await vao(browser, '?nov78r&nov91', loi2);
    const tat = await p2.evaluate(() => { try { return window.__dbg('typeof V91 !== "object" || V91.on === false'); } catch (e) { return false; } });
    await p2.close();
    muc = [{ ten: 'Không lỗi trang (bật và tắt v91)', dat: !loi.length && !loi2.length, so: loi.concat(loi2).slice(0, 3).join(' | ') || '0 lỗi' },
      { ten: '?nov91 tắt được cả lớp', dat: tat === true, so: String(tat) }].concat(muc);
    const kq = { luc: new Date().toISOString(), dat: muc.every(m => m.dat), muc };
    fs.writeFileSync(path.join(OUT, 'ket-qua.json'), JSON.stringify(kq, null, 1));
    for (const m of muc) console.log((m.dat ? 'ĐẠT   ' : 'TRƯỢT ') + m.ten + ' → ' + m.so);
    console.log(kq.dat ? '\nKẾT QUẢ: ĐẠT' : `\nKẾT QUẢ: TRƯỢT (${muc.filter(m => !m.dat).length}/${muc.length} mục)`);
    ma = kq.dat ? 0 : 1;
  } catch (e) { console.error('LỖI CHẠY CỔNG: ' + e.message); ma = 2; }
  await browser.close(); process.exit(ma);
})();
