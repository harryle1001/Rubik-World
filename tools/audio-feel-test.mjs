// tools/audio-feel-test.mjs — Kiểm âm thanh cảm giác chơi: đủ 6 mặt đất (tiếng bước chân), crossfade nhạc khu, 3 bus + lưu Cài đặt, âm nền khu mới Đợt 2 + Phố 5 tiệm.
// Chạy: node tools/audio-feel-test.mjs [docs/shots/gd-feel] [--url=http://localhost:3198/ocean.html]  → audio-feel.json
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const args = process.argv.slice(2);
const urlArg = args.find(a => a.startsWith('--url='))?.slice(6);
const OUT = args.find(a => !a.startsWith('--')) || 'docs/shots/gd-feel';
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot(urlArg ? { url: urlArg } : {});
const ev = (f, a) => page.evaluate(f, a);
await ev(() => { const P = __island.post; P._r ??= P.render; P.render = () => {}; __island.audio.start(); });
const res = await ev(async () => {
  const c = __island, p = c.player, w = ms => new Promise(r => setTimeout(r, ms));
  const L = await import('/js/island/layout.js'), RP = await import('/js/island/regions/plan.js');
  const out = [];
  const at = async (name, x, z, want, yForce = null) => {
    p.teleport(x, z, yForce);
    await w(900);
    out.push({ name, x: +x.toFixed(1), z: +z.toFixed(1), y: +p.pos.y.toFixed(2), surf: c.stepSurface(), want, ok: !want || want.includes(c.stepSurface()) });
  };

  // 1. Kiểm đủ 6 loại mặt đất bước chân: stone, grass, sand, wood, gravel, mud
  await at('cổng trường (sân)', L.SPAWN[0], L.SPAWN[1], ['stone']);
  for (let r = 30; r < 200; r += 7) { const x = L.SPAWN[0] + r, z = L.SPAWN[1] + r * 0.5; if (c.surfaceAt(x, z) === 'grass' && Math.abs(c.terrain.heightAt(x, z) - (c.groundExtra ? Math.max(c.terrain.heightAt(x, z), c.groundExtra(x, z, 400)) : 0)) < 0.1) { await at('đồi cỏ', x, z, ['grass']); break; } }
  sand: for (let a = 0; a < 6.28; a += 0.2) for (let r = 60; r < 330; r += 4) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = c.terrain.heightAt(x, z); if (h > 0.4 && c.surfaceAt(x, z, h) === 'sand') { await at('bãi cát', x, z, ['sand']); break sand; } }
  { const I0 = c.indoor; c.indoor = { floor: 1 }; out.push({ name: 'trong nhà (giả lập ctx.indoor)', surf: c.stepSurface(), want: ['wood'], ok: c.stepSurface() === 'wood' }); c.indoor = I0; }
  if (L.MEADOWS[0]) { const mp = L.MEADOWS[0].path; await at('lối sỏi vườn tròn', (mp.ax + mp.bx) / 2, (mp.az + mp.bz) / 2, ['gravel']); }
  { const vl = RP.REGIONS.find(r => r.id === 'village'); const [mx, mz] = vl.toWorld(-45, 0); await at('ruộng bậc thang Làng Cổ (bùn)', mx, mz, ['mud']); }
  { const s5x = ((L.SHOPS5.t0 + L.SHOPS5.t1) / 2) * L.SHOPS5.ux, s5z = ((L.SHOPS5.t0 + L.SHOPS5.t1) / 2) * L.SHOPS5.uz; await at('Phố 5 tiệm (vỉa hè đá)', s5x, s5z, ['stone']); }

  // 2. Kiểm crossfade nhạc khu đạt 90% (home -> meadow)
  p.teleport(4, 12); await w(4000); const t0 = performance.now(); p.teleport(30, 25); let t90 = null, log = [];
  for (let i = 0; i < 40; i++) { await w(150); const m = c.audio.music; log.push(m); const mm = /bgm-meadow:([\d.]+)/.exec(m); if (mm && +mm[1] >= 0.9 * 0.32 && t90 == null) t90 = performance.now() - t0; }

  // 3. Kiểm 3 bus (music, sfx, ambience) + UI #mixBox + lưu localStorage
  const has3Bus = !!(c.audio.bus.music && c.audio.bus.sfx && c.audio.bus.ambience);
  const sliders = [...document.querySelectorAll('#mixBox input[type=range]')].map(el => el.dataset.k);
  c.audio.setMix('music', 0.62); c.audio.setMix('sfx', 0.78); c.audio.setMix('ambience', 0.45);
  await w(120);
  const savedMix = JSON.parse(localStorage.getItem('island.mix') || '{}');
  const busOk = has3Bus && sliders.join(',') === 'music,sfx,ambience'
    && Math.abs(savedMix.music - 0.62) < 0.01 && Math.abs(savedMix.sfx - 0.78) < 0.01 && Math.abs(savedMix.ambience - 0.45) < 0.01;
  c.audio.setMix('music', 1); c.audio.setMix('sfx', 1); c.audio.setMix('ambience', 1);

  // 4. Kiểm bảng khu mới Đợt 2 + Phố 5 tiệm + đổi khu nhanh không vỡ/kẹt
  const zoneChecks = [];
  const checkZone = async (id, x, z, wantBgm, minZones = 1) => {
    p.teleport(x, z);
    await w(1600);
    const m = c.audio.music;
    const nearAmb = c.audio.zones.filter(q => Math.hypot(q.x - x, q.z - z) < 55).length + c.audio.spots.filter(q => Math.hypot(q.x - x, q.z - z) < 55).length;
    const activeTracks = m.split('·')[0].trim().split(/\s+/).filter(Boolean);
    const okBgm = m.includes(wantBgm + ':');
    const noNaN = !/NaN|Infinity/.test(m);
    zoneChecks.push({ id, x: +x.toFixed(1), z: +z.toFixed(1), wantBgm, nearAmb, music: m, ok: okBgm && noNaN && nearAmb >= minZones && activeTracks.length <= 4 });
  };
  const s5c = [((L.SHOPS5.t0 + L.SHOPS5.t1) / 2) * L.SHOPS5.ux, ((L.SHOPS5.t0 + L.SHOPS5.t1) / 2) * L.SHOPS5.uz];
  await checkZone('Phố 5 tiệm', s5c[0], s5c[1], 'bgm-shops', 2);
  for (const [id, want] of [['E', 'bgm-village'], ['K', 'bgm-explore'], ['F', 'bgm-meadow'], ['G', 'bgm-garden'], ['H', 'bgm-resort']]) {
    const e = L.EXTRA.find(q => q.id === id);
    await checkZone('EXTRA-' + id, (e.r[0] + e.r[2]) / 2, (e.r[1] + e.r[3]) / 2, want, 1);
  }
  const REG_BGM = { snow: 'bgm-snow', village: 'bgm-ancient', coral: 'bgm-coral', future: 'bgm-future' };
  for (const R of RP.REGIONS) await checkZone('region-' + R.id, R.c[0], R.c[1], REG_BGM[R.id], R.id === 'snow' ? 0 : 1);
  await checkZone('Hải đăng Mũi Sóng', L.LIGHTHOUSE.c[0], L.LIGHTHOUSE.c[1], 'bgm-explore', 2);

  return { out, crossfade90: t90, musicLog: log.filter((_, i) => i % 5 === 0), busOk, sliders, zoneChecks };
});

console.log('== audio-feel ==');
for (const r of res.out) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}: ${r.surf}${r.y != null ? ` (y ${r.y})` : ''}`);
console.log('chuyển nhạc khu đạt 90 %:', res.crossfade90 == null ? '—' : Math.round(res.crossfade90) + ' ms');
console.log(`${res.busOk ? 'PASS' : 'FAIL'} 3 bus (${res.sliders.join('/')}) + lưu localStorage`);
for (const z of res.zoneChecks) console.log(`${z.ok ? 'PASS' : 'FAIL'} ${z.id}: ${z.wantBgm} (amb=${z.nearAmb}) | ${z.music}`);
console.log(res.musicLog.slice(0, 4).join('\n'));
fs.writeFileSync(`${OUT}/audio-feel.json`, JSON.stringify({ ...res, errors: errors.slice(0, 5) }, null, 1));
const allOk = res.out.every(r => r.ok) && res.busOk && res.crossfade90 != null && res.crossfade90 < 2600 && res.zoneChecks.every(z => z.ok) && errors.length === 0;
await browser.close();
if (!allOk) process.exit(1);
