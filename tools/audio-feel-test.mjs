// tools/audio-feel-test.mjs — Kiểm âm thanh cảm giác chơi: mặt đất dưới chân (tiếng bước) ở nhiều nơi + thời gian chuyển nhạc khu (crossfade).
// Chạy: node tools/audio-feel-test.mjs [docs/shots/gd-feel]  → audio-feel.json
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const OUT = process.argv[2] || 'docs/shots/gd-feel'; fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({});
const ev = (f, a) => page.evaluate(f, a), T = ms => page.waitForTimeout(ms);
await ev(() => { const P = __island.post; P._r ??= P.render; P.render = () => {}; __island.audio.start(); });
const res = await ev(async () => {
  const c = __island, p = c.player, w = ms => new Promise(r => setTimeout(r, ms)), L = await import('/js/island/layout.js'), out = [];
  const at = async (name, x, z, want) => { p.teleport(x, z); await w(900); out.push({ name, x: +x.toFixed(1), z: +z.toFixed(1), y: +p.pos.y.toFixed(2), surf: c.stepSurface(), want, ok: !want || want.includes(c.stepSurface()) }); };
  await at('cổng trường (sân)', L.SPAWN[0], L.SPAWN[1], ['stone']);
  // cỏ: dò điểm cỏ gần (đất trống ≥ 2 m, không công trình)
  for (let r = 30; r < 200; r += 7) { const x = L.SPAWN[0] + r, z = L.SPAWN[1] + r * 0.5; if (c.surfaceAt(x, z) === 'grass' && Math.abs(c.terrain.heightAt(x, z) - (c.groundExtra ? Math.max(c.terrain.heightAt(x, z), c.groundExtra(x, z, 400)) : 0)) < 0.1) { await at('đồi cỏ', x, z, ['grass']); break; } }
  sand: for (let a = 0; a < 6.28; a += 0.2) for (let r = 60; r < 330; r += 4) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = c.terrain.heightAt(x, z); if (h > 0.4 && c.surfaceAt(x, z, h) === 'sand') { await at('bãi cát', x, z, ['sand']); break sand; } }
  { const I0 = c.indoor; c.indoor = { floor: 1 }; out.push({ name: 'trong nhà (giả lập ctx.indoor)', surf: c.stepSurface(), want: ['wood'], ok: c.stepSurface() === 'wood' }); c.indoor = I0; }
  // crossfade: đứng ở bãi xuất phát (nhạc nhà) rồi sang đồi cỏ (meadow) — đo thời gian bản mới đạt 90 %
  p.teleport(4, 12); await w(4000); const t0 = performance.now(); p.teleport(30, 25); let t90 = null, log = [];
  for (let i = 0; i < 40; i++) { await w(150); const m = c.audio.music; log.push(m); const mm = /bgm-meadow:([\d.]+)/.exec(m); if (mm && +mm[1] >= 0.9 * 0.32 && t90 == null) t90 = performance.now() - t0; }
  return { out, crossfade90: t90, musicLog: log.filter((_, i) => i % 5 === 0) };
});
console.log('== audio-feel =='); for (const r of res.out) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}: ${r.surf}${r.y != null ? ` (y ${r.y})` : ''}`);
console.log('chuyển nhạc khu đạt 90 %:', res.crossfade90 == null ? '—' : Math.round(res.crossfade90) + ' ms'); console.log(res.musicLog.slice(0, 4).join('\n'));
fs.writeFileSync(`${OUT}/audio-feel.json`, JSON.stringify({ ...res, errors: errors.slice(0, 5) }, null, 1)); await browser.close();
