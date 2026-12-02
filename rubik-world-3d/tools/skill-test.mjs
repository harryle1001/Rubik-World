// tools/skill-test.mjs — Kiểm thử CÂY KỸ NĂNG + CẤP PHÉP + THỬ THÁCH + màn lên cấp (skills.js, academy/trials.js).
// node server/index.js & rồi: node tools/skill-test.mjs docs/shots/skill [--size=desk|port|land] [--only=tree,spell,trial]
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const OUT = process.argv[2] || 'docs/shots/skill', SIZE = (process.argv.find(a => a.startsWith('--size=')) || '--size=port').split('=')[1];
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '--only=tree,spell,trial').split('=')[1].split(',');
fs.mkdirSync(OUT, { recursive: true });
const VP = { desk: { viewport: { width: 1280, height: 800 } },
  port: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' },
  land: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile' } }[SIZE];
const errors = [], log = {};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(VP);
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('island.grade', '4'); } catch (e) {} });
await page.goto('http://localhost:3000/ocean.html?test');
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.player.hero, null, { timeout: 300000 });
await page.locator('#accBox button[data-a="guest"]').first().click({ timeout: 60000 }).catch(() => {});
await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('accBox') && document.getElementById('accBox').remove());
await page.evaluate(() => setInterval(() => { if (document.getElementById('stSay') && document.body.classList.contains('st-cut')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }, 400));
await page.waitForTimeout(8000);
await page.waitForFunction(() => !document.body.classList.contains('st-cut') && !__island.player.frozen && !__island.loading.veil, null, { timeout: 60000 }).catch(() => {});
await page.evaluate(() => Object.defineProperty(__island.sky.state, 'hour', { get: () => window.__hour ?? 10, set() {}, configurable: true }));
const B = (fn, a) => page.evaluate(fn, a);
const shot = async n => { await page.screenshot({ path: `${OUT}/${n}-${SIZE}.jpg`, type: "jpeg", quality: 72 }); console.log('ảnh', n); };
const J = () => B(() => __island.story.journal);

if (ONLY.includes('tree')) {
  // 1. lên cấp bằng XP → màn lên cấp
  log.lv0 = await B(() => __island.account.profile.level);
  await B(() => __island.story.journal.addXP(1200, 'kiểm thử'));
  await page.waitForTimeout(1500); log.screen = await B(() => !!document.getElementById('luScr')); await page.waitForTimeout(900); await shot('01-man-len-cap');
  await B(() => { const b = document.querySelector('#luScr [data-lu="tree"]'); b && b.click(); }); await page.waitForTimeout(700);
  log.lv1 = await B(() => __island.account.profile.level); log.pts = await B(() => __island.skills.points());
  await shot('02-cay-phep-thuat');
  // 2. học kỹ năng: Pha Lê Phép + Tầm Xa
  await B(() => { const s = __island.skills; s.learnNode('mana'); s.learnNode('reach'); __island.story.journal.open('skill'); }); await page.waitForTimeout(500);
  log.tiers = await B(() => ({ mana: __island.skills.tier('mana'), reach: __island.skills.tier('reach') }));
  await shot('03-hoc-ky-nang');
  for (const [k, n] of [['fly', '04-nhanh-bay-luon'], ['nature', '05-nhanh-kham-pha']]) { await B(k => { __island.skills.sub = k; __island.story.journal.open('skill'); }, k); await page.waitForTimeout(400); await shot(n); }
  // 3. học thuật: trả lời đúng (giả lập learn.record) để lên hạng
  await B(async () => { const L = __island.learn; await L.ready; for (let i = 0; i < 14; i++) { const x = L.pick('kh'); L.record(x, true); } for (let i = 0; i < 6; i++) L.record(L.pick('toan'), true); });
  await page.waitForTimeout(2500); log.rankKh = await B(() => __island.skills.rank('kh'));
  await B(() => { __island.skills.sub = 'acad'; __island.story.journal.open('skill'); }); await page.waitForTimeout(500); await shot('06-hoc-thuat');
  await B(() => __island.story.journal.close());
}
if (ONLY.includes('spell')) {
  // 4. đũa + cấp phép
  await B(() => { const m = __island.magic; m.setWand('thong', 'tim'); m.setMana(100); __island.premium && (__island.premium.allow = () => true); });   // gói phụ huynh: bỏ qua khi kiểm thử
  await B(() => { const c = __island.story.state(); c.casts = Object.assign(c.casts || {}, { light: 13, wind: 6, grow: 5 }); });
  await B(() => { __island.skills.sub = 'spell'; __island.story.journal.open('skill'); }); await page.waitForTimeout(500); await shot('07-cap-phep');
  log.up = await B(() => [__island.skills.upgrade('light'), __island.skills.upgrade('light'), __island.skills.upgrade('grow')]);
  log.lv = await B(() => ({ light: __island.skills.spellLv('light'), grow: __island.skills.spellLv('grow') }));
  await page.waitForTimeout(400); await B(() => __island.story.journal.open('skill')); await page.waitForTimeout(300); await shot('08-sau-nang-cap');
  await B(() => __island.story.journal.close());
  // 5. Sáng lên cấp 3 lúc đêm (đèn thật quanh em)
  await B(() => { window.__hour = 22; }); await page.waitForTimeout(1500);
  await B(() => { __island.magic.select('light', true); __island.magic.cast(); }); await page.waitForTimeout(1300); await shot('09-sang-len-cap3-dem');
  log.lamp = await B(() => { let n = 0; __island.scene.traverse(o => { if (o.isPointLight && o.intensity > 0) n++; }); return n; });
  await B(() => { window.__hour = 10; }); await page.waitForTimeout(800);
  // 6. Mọc lên cấp 2: 13 bông
  await B(() => { __island.magic.setMana(100); __island.magic.select('grow', true); __island.magic.cast(); }); await page.waitForTimeout(1600); await shot('10-moc-len-cap2');
  // 7. Mọc cầu (cần hạng Khoa học ≥ 1): ra bờ biển nam, nhìn ra biển
  log.vineOk = await B(() => !!__island.magic.list.find(s => s.id === 'vine'));
  await B(() => { const p = __island.player; p.teleport(40, 300); });
  await page.waitForTimeout(1500);
  log.vine = await B(() => { const c = __island, p = c.player; for (let a = 0; a < 6.28; a += 0.2) { const B = c.spells.planBridge(p.pos.x, p.pos.z, Math.sin(a), Math.cos(a), 34); if (B) { p.setRot(a); c.player.cam.yaw = a + Math.PI; c.magic.setMana(100); c.magic.select('vine', true); c.magic.cast(); return { a: +a.toFixed(2), n: c.spells.bridges.length }; } } return null; });
  await page.waitForTimeout(2200); await shot('11-moc-cau');
}
if (ONLY.includes('trial')) {
  // 8. thử thách Học viện: menu + chơi nhanh mỗi trò (tự trả lời)
  log.trials = await B(() => !!__island.trials);
  if (log.trials) {
    await B(() => __island.trials.menu()); await page.waitForTimeout(600); await shot('12-menu-thu-thach');
    await B(() => __island.trials.start('quick')); await page.waitForTimeout(900); await shot('13-do-nhanh');
    await B(() => __island.trials.auto(8)); await page.waitForTimeout(12500); await B(() => __island.trials.finish()); await page.waitForTimeout(900); await shot('14-ket-qua-huy-hieu');
    await B(() => __island.trials.close && __island.trials.close());
    await B(() => __island.trials.start('aim')); await page.waitForTimeout(1500); await shot('15-luyen-ngam');
    for (let i = 0; i < 6; i++) { await B(() => __island.trials.auto(2)); await page.waitForTimeout(700); } await B(() => __island.trials.finish()); await page.waitForTimeout(900); await shot('16-ket-qua-ngam');
    await B(() => __island.trials.close && __island.trials.close());
    await B(() => __island.trials.start('word')); await page.waitForTimeout(900); await shot('17-ghep-chu');
    await B(() => __island.trials.auto(5)); await page.waitForTimeout(8000); await B(() => __island.trials.finish()); await page.waitForTimeout(900);
    await B(() => __island.trials.close && __island.trials.close());
    await B(() => { __island.skills.sub = 'trial'; __island.story.journal.open('skill'); }); await page.waitForTimeout(500); await shot('18-huy-hieu');
    log.badges = await B(() => __island.story.state().badges);
    await B(() => __island.story.journal.close());
    log.stone = await B(() => __island.trials.goStone ? __island.trials.goStone() : null); await page.waitForTimeout(3500); await shot('19-bia-thu-thach');
  }
}
log.errors = errors.slice(0, 13);
console.log(JSON.stringify(log, null, 1));
await browser.close();
