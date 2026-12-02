// tools/char-game-test.mjs — Nhân vật VRM TRONG GAME: người chơi anime nạp xong, 6 hoạt ảnh mới qua player.emote, biểu cảm khi trả lời
// đúng/sai (sự kiện learn:answer), NPC anime gần (vrm-npc.js) quay đầu nhìn + vẫy tay. Chụp ảnh vào thư mục ra.
// Chạy: node server/index.js &  rồi  node tools/char-game-test.mjs docs/shots/char [--mobile]
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const OUT = process.argv[2] || 'docs/shots/char', MOBILE = process.argv.includes('--mobile'), TAG = MOBILE ? 'dt' : 'mt';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(MOBILE ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch (e) {} });
await p.goto('http://localhost:3000/'); await p.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 420000 }).catch(e => { console.log('TẢI LỖI', errs.slice(0, 5)); process.exit(1); });
await p.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); });
for (let k = 0, calm = 0; k < 40 && calm < 6; k++) { await p.waitForTimeout(700); const busy = await p.evaluate(() => { const s = document.querySelector('[data-s]'); if (s && s.offsetParent) s.click(); const n = document.querySelector('#stSay button.nx'); if (n && n.offsetParent) n.click(); return document.body.classList.contains('st-cut') || !!__island.freeCam || __island.player.frozen; }); calm = busy ? 0 : calm + 1; }
const ok = await p.waitForFunction(() => __island.player.hero && __island.player.hero.isVrm, null, { timeout: 120000 }).then(() => true).catch(() => false);
const R = { vrmPlayer: ok, emotes: {}, feel: {}, npc: null };
if (ok) {
  // camera nhìn chính diện nhân vật
  // xoay người chơi quay mặt về camera (không đụng camera)
  const face = () => p.evaluate(() => { const c = __island, pl = c.player, cp = c.camera.position; pl.setRot && pl.setRot(Math.atan2(cp.x - pl.pos.x, cp.z - pl.pos.z)); });
  for (const n of ['wave', 'joy', 'read', 'cast', 'celebrate', 'bow']) {
    await face(); await p.evaluate(n => __island.player.emote(n), n); await p.waitForTimeout(MOBILE ? 900 : 700);
    R.emotes[n] = await p.evaluate(() => { const h = __island.player.hero, a = h.anim.current; return a ? a.getClip().name : null; });
    await p.screenshot({ path: `${OUT}/game-${TAG}-${n}.jpg` });
  }
  for (const ok2 of [true, false]) {
    await p.evaluate(o => dispatchEvent(new CustomEvent('learn:answer', { detail: { ok: o } })), ok2); await p.waitForTimeout(400);
    R.feel[ok2 ? 'dung' : 'sai'] = await p.evaluate(() => { const h = __island.player.hero, e = h.vrm.expressionManager; return { happy: +e.getValue('happy').toFixed(2), surprised: +e.getValue('Surprised').toFixed(2) }; });
  }
  // NPC anime: dịch tới cạnh 1 bạn học sinh ở sân trường
  R.npc = await p.evaluate(async () => {
    const c = __island, V = c.vrmNpc; if (!V) return 'không có vrmNpc';
    if (c.sky && c.sky.state) c.sky.state.lock = 9.75;   // giờ ra chơi: học sinh ở sân
    const l = await import('/js/island/layout.js'), sc = l.to3(1000, 380); c.player.teleport(sc[0], sc[1]);   // sân trường
    let tp = null; for (let k = 0; k < 40 && !tp; k++) { await new Promise(r => setTimeout(r, 1000)); tp = c.townPeople && c.townPeople.find(e => e.a && e.a.student !== false && !e.a.kind && !e.seat && e.hero.model.visible); }
    if (!tp) return 'không thấy học sinh';
    c.player.teleport(tp.px + 1.6, tp.pz + 1.6); await new Promise(r => setTimeout(r, 13000));
    const e = V.reg.find(r => r.hero === tp.hero); return { attached: V.attached, vrmOn: !!tp.hero.vrmOn, d: e && +e.d.toFixed(1), look: e && e.lk && +(e.lk.look || 0).toFixed(2) };
  });
  await face(); await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/game-${TAG}-npc.jpg` });
}
R.errors = errs.slice(0, 8); console.log(JSON.stringify(R, null, 1)); await b.close();
