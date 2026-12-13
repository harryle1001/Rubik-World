// kiem-v90.mjs · CỔNG CHẤM PHONG CÁCH v90 (lõi do Claude viết · Codex/Anti KHÔNG sửa file này)
// Chuẩn: docs/phong-cach-v90/CHUAN.md · Lệnh thi công: docs/phong-cach-v90/LENH-CODEX-v90a.md
// Chạy (máy chủ thử đang mở ở 8761):  node tools/build/kiem-v90.mjs [--cong http://localhost:8761] [--khu x,y]
// Ra: tools/build/v90-out/{truoc.png, sau.png, ghep-truoc-sau.jpg, ket-qua.json} · mã thoát 0 = ĐẠT, 1 = TRƯỢT.
// "Trước" = cùng bản dựng mở kèm ?nov90 (tắt lớp v90) · "Sau" = mặc định. Cả hai kèm ?nov78r (tắt cảnh cốt truyện mở đầu để đứng yên ở cổng trường). Cùng chỗ đứng, 12h trưa, trời nắng, điện thoại ngang 844×390.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const DIR = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.resolve(DIR, '..', '..');
const OUT = path.join(DIR, 'v90-out');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CONG = arg('--cong', 'http://localhost:8761').replace(/\/$/, '');
const KHU = arg('--khu', '');          // "x,y" toạ độ thế giới; bỏ trống = chỗ nhân vật thử xuất hiện (quảng trường cổng trường)
const PHI = 1.61803;

// ---- ngưỡng (khoá) ----
const NGUONG = {
  mauToiDa: 6000,          // số màu khác nhau trên khung vẽ "sau" (trước v90 đo được 47.000–101.000)
  mauTiLe: 1 / (PHI ** 4), // và ≤ 14,6% so với "trước"
  chuyenMem: 0.382,        // tỉ lệ bước chuyển màu "mềm" giữa 2 điểm ảnh kề nhau (trước v90: 0,71–0,85). Mờ/khử răng cưa làm số này cao
  vienToi: 0.10,           // 4 góc màn hình không tối hơn giữa màn quá 10% (viền tối)
  khungCham: 1.25,         // ms/khung "sau" ≤ "trước" × 1,25 + 1 (headless nhiễu ±20%; cổng FPS thật là bay20.mjs --nhe trên SEVERLAB)
  anhNgoaiBang: 0,         // số điểm ảnh ngoài bảng màu trong assets/art-v90
};

const DO = `(() => {
  const W = cvs.width, H = cvs.height, d = ctx.getImageData(0, 0, W, H).data, s = new Set();
  for (let i = 0; i < d.length; i += 4) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
  let mem = 0, n = 0;
  for (let y = 0; y < H; y += 3) for (let x = 1; x < W; x++) { const i = (y * W + x) * 4, dd = Math.abs(d[i] - d[i - 4]) + Math.abs(d[i + 1] - d[i - 3]) + Math.abs(d[i + 2] - d[i - 2]); if (dd > 0) { n++; if (dd < 24) mem++; } }
  const sang = (x0, y0, w, h) => { let t = 0, c = 0; for (let y = y0; y < y0 + h; y += 2) for (let x = x0; x < x0 + w; x += 2) { const i = (y * W + x) * 4; t += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; c++; } return t / c; };
  const gw = Math.round(W * .1), gh = Math.round(H * .1);
  // Viền tối kiểu vignette làm tối CẢ BỐN góc; cảnh vật (ruộng, cây đậm) chỉ làm tối vài góc.
  // Nên lấy trung bình HAI góc sáng nhất: vignette vẫn trượt, cảnh tối ở một hai góc thì không bị phạt oan.
  const g4 = [sang(0, 0, gw, gh), sang(W - gw, 0, gw, gh), sang(0, H - gh, gw, gh), sang(W - gw, H - gh, gw, gh)].sort((a, b) => b - a);
  const goc = (g4[0] + g4[1]) / 2;
  const giua = sang(Math.round(W * .3), Math.round(H * .3), Math.round(W * .4), Math.round(H * .4));
  const dpr = typeof DPR === 'number' ? DPR : 1, z = typeof cam === 'object' ? cam.z : 1;
  return { W, H, mau: s.size, chuyenMem: +(mem / n).toFixed(3), goc: +goc.toFixed(1), giua: +giua.toFixed(1), dpr, z,
    tiLeDiemAnh: +(dpr * z).toFixed(3), smooth: ctx.imageSmoothingEnabled,
    ema: typeof V70F === 'object' && V70F ? +(+V70F.ema).toFixed(2) : null,
    v90: typeof V90 === 'object' && V90 ? { on: !!V90.on, PX: V90.PX, O: V90.O, bang: (V90.BANG || []).length } : null,
    v82b: typeof V82B === 'object' && V82B ? V82B.stat : null,
    x: PLAYER.x, y: PLAYER.y, clock: Math.round(clock), weather };
})()`;

async function chup(browser, ten, q, dat) {
  // v76t khoá giờ game theo giờ thật (v25SetTime bị thay bằng thông báo), nên cổng dời MÚI GIỜ trình duyệt
  // để giờ máy luôn rơi vào 12 giờ trưa: đo ban ngày, không đổi luật giờ thật của game.
  const gioUTC = new Date().getUTCHours(); let lech = 12 - gioUTC; if (lech > 14) lech -= 24; if (lech < -12) lech += 24;
  const mui = lech === 0 ? 'UTC' : 'Etc/GMT' + (lech > 0 ? '-' : '+') + Math.abs(lech);
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: mui });
  const loi = [], anh = [];
  page.on('pageerror', e => loi.push(String(e.message).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) loi.push(m.text().slice(0, 200)); });
  page.on('request', r => { const u = r.url(); if (u.startsWith(CONG) && /\/assets\/.*\.(png|webp|jpg)/.test(u)) anh.push(u.slice(CONG.length + 1).split('?')[0]); });
  await page.route(u => !u.href.startsWith(CONG), r => r.abort());   // chặn Firebase, phông mạng, CDN: game phải đẹp cả khi không có mạng ngoài
  await page.goto(CONG + '/' + q, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.__dbg === 'function' && window.__dbg('typeof enterGame') === 'function', null, { timeout: 90000 });
  await page.waitForTimeout(2600);
  const dbg = c => page.evaluate(c => { try { return window.__dbg(c); } catch (e) { return 'ERR ' + e.message; } }, c);
  const vao = await dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); !!PLAYER');
  if (vao !== true) throw new Error('không vào được game: ' + vao);
  await page.addStyleTag({ content: '#v70sDlg,#v78sCard,#toast,#mentor{display:none!important}' });   // ẩn thẻ cốt truyện khỏi ảnh chụp
  await page.waitForTimeout(5000);
  await dbg('try { v25SetTime(720, "Trưa"); } catch (e) {} try { weather = "nang"; } catch (e) {} 1');
  if (dat) await dbg(`PLAYER.x = ${dat[0]}; PLAYER.y = ${dat[1]}; PLAYER.v46p = null; PLAYER._z = null; PLAYER.path = []; 1`);
  await page.waitForTimeout(3000);       // đo trước khi cảnh cốt truyện mở đầu (~11 giây) đưa máy quay đi chỗ khác
  const so = await dbg(DO);
  if (typeof so !== 'object' || !so) throw new Error('không đo được khung vẽ (' + ten + '): ' + so);
  await page.screenshot({ path: path.join(OUT, ten + '.png') });
  await page.close();
  return { so, loi, anh: [...new Set(anh)] };
}

// mọi ảnh trong assets/art-v90: chỉ màu thuộc bảng V90.BANG, alpha chỉ 0 hoặc 255
async function kiemAnh(browser, bang) {
  const thu = path.join(GOC, 'assets', 'art-v90');
  const ds = [];
  const di = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) di(p); else if (/\.png$/i.test(f.name)) ds.push(path.relative(GOC, p).replace(/\\/g, '/')); } };
  if (fs.existsSync(thu)) di(thu);
  if (!ds.length || !bang || !bang.length) return { soAnh: ds.length, ngoaiBang: -1, alphaLo: -1, te: [] };
  const page = await browser.newPage();
  await page.goto(CONG + '/robots.txt').catch(() => {});
  const r = await page.evaluate(async ({ ds, bang, CONG }) => {
    const B = new Set(bang.map(h => parseInt(h.replace('#', ''), 16)));
    let ngoai = 0, alpha = 0; const te = [];
    for (const f of ds) {
      const im = new Image(); im.src = CONG + '/' + f;
      try { await im.decode(); } catch (e) { te.push(f + ' (không mở được)'); ngoai++; continue; }
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0, a = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 0) continue; if (d[i + 3] !== 255) { a++; continue; } if (!B.has(d[i] << 16 | d[i + 1] << 8 | d[i + 2])) n++; }
      ngoai += n; alpha += a; if ((n || a) && te.length < 12) te.push(`${f}: ${n} điểm ngoài bảng, ${a} điểm alpha lưng chừng`);
    }
    return { ngoai, alpha, te };
  }, { ds, bang, CONG });
  await page.close();
  return { soAnh: ds.length, ngoaiBang: r.ngoai, alphaLo: r.alpha, te: r.te };
}

async function ghep(browser, kq) {
  const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, f)).toString('base64');
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1 });
  const o = (t, s) => `<figure><img src="${b64(t + '.png')}"><figcaption>${s}</figcaption></figure>`;
  await page.setContent(`<style>body{margin:0;background:#1f2433}#g{background:#1f2433;font:16px/1.618 sans-serif;color:#fbf1d3;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px;width:988px}
    figure{margin:0}img{width:100%;display:block;image-rendering:pixelated}figcaption{padding:6px 10px}h1{grid-column:1/3;margin:0;font-size:16px;padding:6px 10px}</style>
    <div id=g><h1>v90 · ${kq.dat ? 'ĐẠT' : 'TRƯỢT'} · ${kq.muc.filter(m => m.dat).length}/${kq.muc.length} mục</h1>
    ${o('truoc', `TRƯỚC (?nov90) · ${kq.truoc.mau} màu · chuyển mềm ${kq.truoc.chuyenMem} · ${kq.truoc.ema} ms`)}
    ${o('sau', `SAU · ${kq.sau.mau} màu · chuyển mềm ${kq.sau.chuyenMem} · ${kq.sau.ema} ms`)}</div>`);
  const el = await page.$('#g');
  await el.screenshot({ path: path.join(OUT, 'ghep-truoc-sau.jpg'), type: 'jpeg', quality: 82 });
  await page.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let ma = 1;
  try {
    const dat0 = KHU ? KHU.split(',').map(Number) : null;
    const A = await chup(browser, 'truoc', '?nov90&nov78r', dat0);
    const B = await chup(browser, 'sau', '?nov78r', dat0);
    const a = A.so, b = B.so, bang = await (async () => { const p = await browser.newPage(); await p.goto(CONG + '/'); await p.waitForFunction(() => typeof window.__dbg === 'function', null, { timeout: 90000 }).catch(() => {}); const r = await p.evaluate(() => { try { return window.__dbg('typeof V90 === "object" ? V90.BANG : null'); } catch (e) { return null; } }); await p.close(); return r; })();
    const anh = await kiemAnh(browser, bang);
    const cu = B.anh.filter(u => /assets\/(art-v83\/[^/]+\.png|art-v84\/(ground|nen)\/)/.test(u));
    const lech = Math.hypot(a.x - b.x, a.y - b.y);
    const muc = [
      ['Trước và sau chụp cùng một chỗ (lệch ≤ 110)', lech <= 110, lech.toFixed(0)],
      ['Không lỗi console ở bản "sau"', B.loi.length === 0, B.loi.slice(0, 3).join(' | ') || '0 lỗi'],
      ['Có công tắc: V90.on bật mặc định, ?nov90 tắt được', !!(b.v90 && b.v90.on) && !(a.v90 && a.v90.on), JSON.stringify({ sau: b.v90, truoc: a.v90 })],
      ['Một cỡ điểm ảnh: V90.PX = 1, ô V90.O = 32, bảng màu 32–40 màu', !!(b.v90 && b.v90.PX === 1 && b.v90.O === 32 && b.v90.bang >= 32 && b.v90.bang <= 40), JSON.stringify(b.v90)],
      ['Tỉ lệ điểm ảnh ra màn hình là số nguyên (DPR × zoom)', Number.isInteger(b.tiLeDiemAnh) && b.smooth === false, `${b.tiLeDiemAnh}, làm mịn = ${b.smooth}`],
      [`Số màu trên khung vẽ ≤ ${NGUONG.mauToiDa} và ≤ ${(NGUONG.mauTiLe * 100).toFixed(1)}% bản trước`, b.mau <= NGUONG.mauToiDa && b.mau <= a.mau * NGUONG.mauTiLe, `${b.mau} / ${a.mau}`],
      [`Bước chuyển mềm ≤ ${NGUONG.chuyenMem} (không mờ, không khử răng cưa)`, b.chuyenMem <= NGUONG.chuyenMem, `${b.chuyenMem} (trước ${a.chuyenMem})`],
      ['Tắt tilt-shift, sương, tia nắng lúc trưa nắng', !b.v82b || (b.v82b.tilt === false && !b.v82b.fog && !b.v82b.rays), JSON.stringify(b.v82b)],
      [`Không viền tối: góc màn ≥ ${(100 - NGUONG.vienToi * 100)}% độ sáng giữa màn`, b.goc >= b.giua * (1 - NGUONG.vienToi), `góc ${b.goc} / giữa ${b.giua}`],
      ['Ảnh art-v90 chỉ dùng màu trong bảng, alpha 0/255', anh.soAnh > 0 && anh.ngoaiBang === NGUONG.anhNgoaiBang && anh.alphaLo === 0, `${anh.soAnh} ảnh · ${anh.ngoaiBang} điểm ngoài bảng · ${anh.alphaLo} alpha lưng chừng${anh.te.length ? ' · ' + anh.te.slice(0, 3).join('; ') : ''}`],
      ['Khu mẫu không còn tải ảnh Flow chưa chuẩn hoá (art-v83/*.png, art-v84/ground, art-v84/nen)', cu.length === 0, cu.slice(0, 4).join(', ') || 'không tải'],
      [`Không chậm đi: ms/khung ≤ trước × ${NGUONG.khungCham} + 1`, b.ema != null && a.ema != null && b.ema <= a.ema * NGUONG.khungCham + 1, `${b.ema} ms (trước ${a.ema} ms)`],
    ].map(([ten, dat, so]) => ({ ten, dat: !!dat, so }));
    const kq = { luc: new Date().toISOString(), dat: muc.every(m => m.dat), nguong: NGUONG, muc, truoc: a, sau: b, anh };
    fs.writeFileSync(path.join(OUT, 'ket-qua.json'), JSON.stringify(kq, null, 1));
    await ghep(browser, kq);
    for (const m of muc) console.log((m.dat ? 'ĐẠT   ' : 'TRƯỢT ') + m.ten + ' → ' + m.so);
    console.log(kq.dat ? '\nKẾT QUẢ: ĐẠT' : `\nKẾT QUẢ: TRƯỢT (${muc.filter(m => !m.dat).length} mục)`);
    ma = kq.dat ? 0 : 1;
  } catch (e) { console.error('LỖI CHẠY CỔNG: ' + e.message); ma = 2; }
  await browser.close();
  process.exit(ma);
})();
