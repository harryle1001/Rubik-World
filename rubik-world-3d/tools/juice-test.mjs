// tools/juice-test.mjs — Kiểm thử phản hồi thống nhất (juice.js): mỗi sự kiện bật ≥ 3 kênh (hạt / nảy nút · rung camera / dừng khung · âm · chữ bay · rung máy)
// Chạy: node tools/juice-test.mjs docs/shots/gd-feel [--mobile]  → ảnh juice-<kind>.jpg + bảng kênh, lỗi console.
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const snap = async f => { await page.evaluate(() => document.getAnimations().forEach(a => { a.pause(); if (a.animationName === 'jxUp' || a.animationName === 'jxOk' || a.animationName === 'jxNo') a.currentTime = 260; })); await page.screenshot({ path: f, type: 'jpeg', quality: 76 }); await page.evaluate(() => document.getAnimations().forEach(a => a.play())); };
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/shots/gd-feel', MOB = process.argv.includes('--mobile');
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ mobile: MOB });
const ev = (f, a) => page.evaluate(f, a), T = ms => page.waitForTimeout(ms);
// ghi lại kênh: bọc rung máy, rung camera, âm tổng hợp, chữ bay
await ev(() => {
  const c = __island; window.__ch = []; let cur = null; const mark = k => cur && cur.add(k);
  c.setVibrate(true); const vb = navigator.vibrate; navigator.vibrate = p => { mark('rung máy'); return true; };
  const cs = c.camShake; c.camShake = a => { mark('rung camera'); cs(a); };
  const ac = c.audio.listener.context, osc = ac.createOscillator.bind(ac); ac.createOscillator = () => { mark('âm'); return osc(); };
  const sf = c.sfx; c.sfx = (k, ...a) => { mark('âm'); return sf(k, ...a); };
  window.__run = (kind, o) => { cur = new Set(); const hs0 = c.hitStop || 0, a0 = c.player && c.juiceAlive;
    const al = c.juiceFx.alive; c.juice(kind, o); if ((c.hitStop || 0) > hs0) cur.add('dừng khung'); if (c.juiceFx.alive > al) cur.add('hạt');
    if (document.querySelector('.jxT.go')) cur.add('chữ bay');
    const r = [...cur]; cur = null; return r; };
});
await ev(() => __island.audio.start && __island.audio.start());
const rows = [];
for (const [kind, o] of [['pickup', { text: '+3 🪙' }], ['quest', {}], ['unlock', { text: '🔓 Chổi bay' }], ['levelup', { text: '⭐ Cấp 5' }], ['bump', {}], ['land', { power: 8 }]]) {
  await ev(() => document.querySelectorAll('.jxT').forEach(e => e.className = 'jxT'));
  const ch = await ev(([k, o]) => __run(k, o), [kind, o]);
  if (ch.length && (kind !== 'land')) { await T(200); await snap(`${OUT}/juice-${kind}${MOB ? '-m' : ''}.jpg`); }
  rows.push([kind, ch]); await T(700);
}
// đúng / sai qua khung câu hỏi thật (quiz-ui.js)
for (const ok of [true, false]) {
  const ch = await ev(async ok => {
    const { qcard } = await import('/js/island/quiz-ui.js'); const c = __island;
    let set; const P = qcard({ q: 'Kiểm thử: 2 + 3 = ?', choices: ['5', '6'], a: 0, next: false, ms: [4000, 4000], onPick: k => { c.sfx('ok'); return ''; } });
    window.__ch = new Set(); const cs = c.camShake, vb = navigator.vibrate, mk = k => __ch.add(k);
    c.camShake = a => { mk('rung camera'); cs(a); }; navigator.vibrate = () => (mk('rung máy'), true);
    const ac = c.audio.listener.context, o0 = ac.createOscillator; ac.createOscillator = function () { mk('âm'); return o0.call(this); };
    document.querySelectorAll('.jxT').forEach(e => e.className = 'jxT'); const al = c.juiceFx.alive;
    P.pick(ok ? 0 : 1); if (c.juiceFx.alive > al) mk('hạt'); const b = P.el.querySelectorAll('.ch button')[ok ? 0 : 1];
    if (b.classList.contains('jxOk') || b.classList.contains('jxNo')) mk('nảy nút'); if (document.querySelector('.jxT.go')) mk('chữ bay'); if (P.el.querySelector('.ex')) mk('chữ giải thích');
    ac.createOscillator = o0; c.camShake = cs; navigator.vibrate = vb; return [...__ch];
  }, ok);
  await T(200); await snap(`${OUT}/juice-${ok ? 'correct' : 'wrong'}${MOB ? '-m' : ''}.jpg`); await ev(() => document.querySelector('#rwQ .qx') && document.querySelector('#rwQ .qx').click()); await T(500);
  rows.push([ok ? 'correct' : 'wrong', ch]);
}
let bad = 0;
console.log('== juice-test ' + (MOB ? 'điện thoại' : 'máy tính') + ' ==');
for (const [k, ch] of rows) { const pass = ch.length >= 3; if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'} ${k.padEnd(8)} ${ch.length} kênh: ${ch.join(', ')}`); }
const errs = errors.filter(e => !/favicon|ERR_/.test(e)); if (errs.length) console.log('lỗi console:', errs.slice(0, 5));
fs.writeFileSync(`${OUT}/juice${MOB ? '-m' : ''}.json`, JSON.stringify({ rows, errors: errs.slice(0, 10) }, null, 1));
await browser.close(); process.exit(bad ? 1 : 0);
