// tools/unify-shots.mjs — KIỂM KÊ PHONG CÁCH: chụp mọi khu từ trên cao (chéo 55 m) + mặt đất (camera người chơi)
// và đo draw call / tam giác ở mỗi khu. Ảnh: <out>/<id>-top.jpg · <id>-ground.jpg; số liệu: <out>/shots.json
// Chạy: node server/index.js &  rồi  node tools/unify-shots.mjs [--out=docs/shots/unify/before] [--only=id1,id2] [--mobile]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/unify/before', ONLY = arg('only') ? arg('only').split(',') : null, MOBILE = process.argv.includes('--mobile');
fs.mkdirSync(OUT, { recursive: true });
const { browser, page, errors } = await boot({ mobile: MOBILE, w: 1024, h: 640, hour: +(arg('hour') || 10), url: arg('url') || 'http://localhost:3000/ocean.html' });
const B = (fn, a) => page.evaluate(fn, a);
if (process.argv.includes('--clear')) await B(() => { const w = __island.weather; w.set('clear', true); Object.assign(w.cur, { c: 0.05, r: 0, w: 0.1, f: 0, wet: 0, snow: 0, hail: 0 }); setInterval(() => w.set('clear', true), 3000); });   // trời quang để so màu với concept
// mốc: lấy từ walk-bot.json (chạy tools/walk-bot.mjs trước); bỏ bến phà / lồng bè (đã có khu cha)
const MK = JSON.parse(fs.readFileSync(arg('marks') || 'docs/shots/unify/walk-bot.json', 'utf8')).rows.filter(r => !/^mp:(Bến|Lồng)/.test(r.id));
const A = MK.filter(r => !ONLY || ONLY.includes(r.id));
await B(() => { const c = __island, pu = c.player.update; c.player.update = function (dt) { const o = pu.call(this, dt); if (window.__cam) { const k = c.camera; k.position.set(...__cam.cam); k.lookAt(...__cam.look); } return o; };
  const r = c.renderer; r.info.autoReset = false; const pr = c.post.render.bind(c.post); c.post.render = function () { r.info.reset(); const o = pr(...arguments); window.__ri = { calls: r.info.render.calls, tris: r.info.render.triangles }; return o; }; });
const CLEAR = process.argv.includes('--clear');   // trời quang: ctx.weather.set('clear') + giờ khoá 10 h (ảnh so concept không dính mưa/tuyết)
const clear = () => CLEAR && B(() => { const c = __island; if (c.weather) { c.weather.set('clear', true); Object.assign(c.weather.cur, { c: 0.05, r: 0, w: 0.1, f: 0, snow: 0, hail: 0, hot: 0, wet: 0, cov: 0 }); } if (c.sky && c.sky.state) { c.sky.state.lock = 10; c.sky.state.hour = 10; } });
const res = [];
for (const a of A) {
  const m = a;
  await B(([x, z]) => { window.__cam = null; const P = __island.player; P.frozen = false; P.teleport(x, z); }, [m.x, m.z]);
  await clear(); await page.waitForTimeout(3500);
<<<<<<< HEAD
  // nhóm N3: đặt góc mặt đất khớp khung concept (tránh kẹt trong vòm E, vách đá islet, và khớp góc nội thất Hải đăng / bãi biển Làng chài & San hô)
  if (a.id === 'E') { await B(async () => { const { EXTRA } = await import('/js/island/layout.js'), E = EXTRA.find(e => e.id === 'E');
    const [x0, z0, x1, z1] = E.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, l = Math.hypot(cx, cz), ux = -cx / l, uz = -cz / l, rx = -uz, rz = ux;
    const W = (a, f) => [cx + rx * a + ux * f, cz + rz * a + uz * f], c = W(-38, -26), lk = W(2, 2);
    window.__cam = { cam: [c[0], 19, c[1]], look: [lk[0], 1.8, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'islet') { await B(async () => { const r = await import('/js/island/train/route.js'), s0 = r.TUNNEL.s0, p = r.at(s0 - 44), q = r.at(s0 - 2);
    const c = [p.x - p.tz * -5.2, p.z + p.tx * -5.2], lk = [q.x - q.tz * 7.2, q.z + q.tx * 7.2];
    window.__cam = { cam: [c[0], p.y + 6.5, c[1]], look: [lk[0], q.y + 3.8, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'mp:Hải đăng Mũi Sóng') { await B(async () => { const lp = await import('/js/island/lighthouse/plan.js');
    const off = lp.toWorld(-3.2, -2.0); __island.player.teleport(off[0], off[1]);
    const c = lp.toWorld(-2.7, 0.05), lk = lp.toWorld(3.8, 0.55);
    window.__cam = { cam: [c[0], lp.Y0 + 1.78, c[1]], look: [lk[0], lp.Y0 + 1.48, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'mp:Làng chài Vịnh Én') { await B(async () => { const s = await import('/js/island/sea/site.js'), H = __island.terrain.heightAt;
    const c = s.toW(-10.5, 4.5), lk = s.toW(12.0, -24.0);
    window.__cam = { cam: [c[0], Math.max(2, H(...c)) + 4.8, c[1]], look: [lk[0], 1.8, lk[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'reg:coral') { await B(async () => { const { REGIONS } = await import('/js/island/regions/plan.js'), R = REGIONS.find(r => r.id === 'coral');
    const c = R.toWorld(-22.5, 24.5), lk = R.toWorld(-21.5, -22), y0 = R.h(-22.5, 24.5);
    window.__cam = { cam: [c[0], y0 + 4.0, c[1]], look: [lk[0], 1.4, lk[1]] }; }); await page.waitForTimeout(2500); }
  // N6 (spawn, plaza): giữ mức 0 (Cao) tránh tự hạ tắt lớp detail khi đo, đặt camera khớp khung concept, ẩn bảng chỉ đường che hình
  if (a.id === 'spawn' || a.id === 'plaza') {
    await B(id => {
      const c = __island, P = c.player;
      if (c.setQuality) c.setQuality(0, true);
      P.teleport(-120, 9);
      for (const el of document.querySelectorAll('body > div, body > aside, #stSay, .toast')) {
        const tx = el.textContent || '';
        if (/Biển chỉ đường|Nói chuyện với Coach|Loài mới trong Sổ tay|Bí mật/.test(tx)) el.style.display = 'none';
      }
      window.__cam = id === 'spawn'
        ? { cam: [-78.8, 5.2, 18.6], look: [-60.5, 3.2, 1.5] }
        : { cam: [-105.5, 7.2, 22.0], look: [-87.5, 2.3, 4.2] };
    }, a.id);
    await page.waitForTimeout(2500);
  }
  // B & C: chỉnh góc mặt đất trùng khung concept
  if (a.id === 'B') { await B(() => { window.__cam = { cam: [-32, 8.8, -184.0], look: [14, 3.2, -195.8] }; }); await page.waitForTimeout(2000); }
  if (a.id === 'C') { await B(() => { window.__cam = { cam: [147.5, 7.6, -158.0], look: [167.5, 3.0, -178.0] }; }); await page.waitForTimeout(2000); }
  if (a.id === 'D') { await B(() => { __island.setQuality && __island.setQuality(0, true); const y = Math.max(__island.terrain.heightAt(223, 0), 1.2); window.__cam = { cam: [217.9, y + 6.4, 5.8], look: [233.5, y + 2.2, -7.0] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'K') { await B(() => { __island.setQuality && __island.setQuality(0, true); const y = Math.max(__island.terrain.heightAt(157.7, 157.7), 1.2); window.__cam = { cam: [148.5, y + 5.8, 173.5], look: [173.5, y + 5.2, 143.5] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'F') { await B(() => { __island.player.teleport(8.5, 236); window.__cam = { cam: [7.5, 4.4, 245], look: [20, 2.2, 196] }; }); await clear(); await page.waitForTimeout(2500); }
  if (a.id === 'H') { await B(() => { __island.player.teleport(-233, 6); window.__cam = { cam: [-246, 10.2, 14.5], look: [-194, 2.8, -11.5] }; }); await clear(); await page.waitForTimeout(2500); }
  if (a.id === 'G') { await B(([x, z]) => { __island.setQuality(0, true); const fz = z - 8, y = __island.terrain.heightAt(x, fz); __island.player.teleport(x + 1.0, fz + 7.2);
    window.__cam = { cam: [x - 8.2, y + 4.7, fz + 9.0], look: [x + 8.5, y + 1.9, fz - 3.2] }; }, [m.x, m.z]); await page.waitForTimeout(2500); }
  if (a.id === 'I') { await B(async () => { __island.setQuality(0, true); const { TF } = await import('/js/island/detail/kit-n2.js'), [px, pz] = TF.W(0.2, 6.2), [cx, cz] = TF.W(-14.6, 9.6), [lx, lz] = TF.W(2.0, -3.2);
    __island.player.teleport(px, pz); const cy = __island.terrain.heightAt(cx, cz), ly = __island.terrain.heightAt(lx, lz);
    window.__cam = { cam: [cx, cy + 5.0, cz], look: [lx, ly + 1.9, lz] }; }); await page.waitForTimeout(2500); }
  if (/^(acad-castle|acad-quay|alley)$/.test(a.id)) { await B(() => __island.setQuality && __island.setQuality(0, true)); await page.waitForFunction(() => !__island.zoneBusy, null, { timeout: 30000 }).catch(() => {}); }
  if (a.id === 'acad-castle') { await B(async () => { const { C, PLAT } = await import('/js/island/academy/plan.js'); __island.player.teleport(C[0] + 6, C[1] + 12, PLAT.y); window.__cam = { cam: [C[0] - 20, PLAT.y + 7.2, C[1] + 18], look: [C[0] + 10, PLAT.y + 4.8, C[1] - 26] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'acad-quay') { await B(async () => { const { C, QUAY } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] - 2.0, QUAY.y + 6.2, C[1] + 72.5], look: [C[0] + 14.5, QUAY.y + 2.5, C[1] + 58.0] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'acad-forest') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const pl = await import('/js/island/academy/plan.js'), c = pl.toWorld(-31, -268), l = pl.toWorld(-34, -346), H = (x, z) => __island.terrain.heightAt(x, z);
    window.__cam = { cam: [c[0], H(c[0], c[1]) + 3.8, c[1]], look: [l[0], H(l[0], l[1]) + 2.4, l[1]] }; }); await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(3000); }
  if (a.id === 'acad-village') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const pl = await import('/js/island/academy/plan.js'), c = pl.toWorld(176, 48), l = pl.toWorld(131, 36), y = pl.VILLAGE.y;
    window.__cam = { cam: [c[0], y + 3.4, c[1]], look: [l[0], y + 3.0, l[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'trainB') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const r = await import('/js/island/train/route.js'), p = r.at(r.S_B - 6.8), q = r.at(r.S_B + 5), tp = r.YB + r.PLAT_H;
    const W = (pt, lat) => [pt.x - pt.tz * lat, pt.z + pt.tx * lat], c = W(p, 2.25), l = W(q, 3.6);
    window.__cam = { cam: [c[0], tp + 2.15, c[1]], look: [l[0], tp + 2.55, l[1]] }; }); await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(2500);
    await B(async () => { const t = __island.train, r = await import('/js/island/train/route.js'); if (t && t.consist) { t.consist.place(r.S_B + 4, -1); t.consist.group.visible = true; } }); await page.waitForTimeout(250); }
  // reg:snow: camera mặt đất nhìn trọn sân đỉnh + nhà đài + tháp gió + lều; trainA: góc cao công viên
  if (a.id === 'reg:snow') {
    await B(([x, z]) => {
      window.__cam = { cam: [x + 2.2, 55 + 3.8, z + 12.6], look: [x - 0.5, 55 + 2.4, z - 2.2] };
    }, [m.x, m.z]);
    await page.waitForTimeout(2500);
  }
  if (a.id === 'trainA') {
    await B(async () => {
      const r = await import('/js/island/train/route.js'), p = r.at(r.S_A + 36), q = r.at(r.S_A + 4), tp = r.YA + r.PLAT_H;
      window.__cam = { cam: [p.x - p.tz * -48, tp + 22, p.z + p.tx * -48], look: [q.x - q.tz * -6, tp + 6.5, q.z + q.tx * -6] };
    });
    await page.waitForTimeout(2500);
  }
  if (a.id === 'reg:future') { await B(([x, z]) => { const y = 2.6; window.__cam = { cam: [x + 8.0, y + 6.8, z + 20.0], look: [x - 14, y + 9.0, z - 48] }; }, [m.x, m.z]); await page.waitForTimeout(1800); }
  if (a.id === 'reg:village') { await B(([x, z]) => { const y = 1.6; window.__cam = { cam: [x - 9.5, y + 5.8, z + 7.5], look: [x + 35, y + 2.2, z - 18] }; }, [m.x, m.z]); await page.waitForTimeout(1800); }
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-ground.jpg`, type: 'jpeg', quality: 72 });
  if (a.id === 'mp:Hải đăng Mũi Sóng') await B(async () => { const lp = await import('/js/island/lighthouse/plan.js'), p = lp.toWorld(16, 4); __island.player.teleport(p[0], p[1]); });
  if (a.id === 'G') await B(([x, z]) => { const y = __island.terrain.heightAt(x, z); window.__cam = { cam: [x + 24, y + 47, z + 40], look: [x - 12, y, z + 2] }; }, [m.x, m.z]);
  else if (a.id === 'I') await B(async () => { const { TF } = await import('/js/island/detail/kit-n2.js'), [cx, cz] = TF.W(0, 56), [lx, lz] = TF.W(0, -4), ly = __island.terrain.heightAt(lx, lz);
    window.__cam = { cam: [cx, ly + 42, cz], look: [lx, ly, lz] }; });
  else if (a.id === 'acad-castle') await B(async () => { const { C, PLAT } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] - 40, PLAT.y + 54, C[1] + 26], look: [C[0] + 4, PLAT.y + 6, C[1] - 20] }; });
  else if (a.id === 'acad-quay') await B(async () => { const { C, QUAY } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] - 16, QUAY.y + 22, C[1] + 82], look: [C[0] + 10, QUAY.y + 4.5, C[1] + 58] }; });
  else if (a.id === 'alley') await B(async () => { const { C, PLAT } = await import('/js/island/academy/plan.js'); window.__cam = { cam: [C[0] + 158, PLAT.y + 34, C[1] + 32], look: [C[0] + 124, PLAT.y + 5, C[1] - 26] }; });
  else if (a.id === 'acad-forest') { await B(async () => { const pl = await import('/js/island/academy/plan.js'), c = pl.toWorld(2, -275), l = pl.toWorld(-36, -352), H = (x, z) => __island.terrain.heightAt(x, z);
    window.__cam = { cam: [c[0], H(c[0], c[1]) + 50, c[1]], look: [l[0], H(l[0], l[1]) + 2.0, l[1]] }; }); }
  else if (a.id === 'acad-village') { await B(async () => { const pl = await import('/js/island/academy/plan.js'), c = pl.toWorld(196, 14), l = pl.toWorld(140, 78), y = pl.VILLAGE.y;
    window.__cam = { cam: [c[0], y + 44, c[1]], look: [l[0], y + 2.0, l[1]] }; }); }
  else if (a.id === 'trainB') { await B(async () => { const r = await import('/js/island/train/route.js'), p = r.at(r.S_B - 34), q = r.at(r.S_B + 6), tp = r.YB + r.PLAT_H;
    const W = (pt, lat) => [pt.x - pt.tz * lat, pt.z + pt.tx * lat], c = W(p, -24), l = W(q, 6);
    window.__cam = { cam: [c[0], tp + 31, c[1]], look: [l[0], tp + 5.0, l[1]] }; }); }
  else if (a.id === 'reg:snow') {
    await B(([x, z]) => { window.__cam = { cam: [x + 15, 55 + 18, z + 49], look: [x + 1, 55 - 5, z - 1] }; }, [m.x, m.z]);
  } else if (a.id === 'reg:village') {
    await B(([x, z]) => { const y = 1.6; window.__cam = { cam: [x + 48, y + 21, z - 5], look: [x + 21, y + 2.0, z - 28] }; }, [m.x, m.z]);
  } else if (a.id === 'trainA') {
    await B(async () => {
      const r = await import('/js/island/train/route.js'), p = r.at(r.S_A + 18), q = r.at(r.S_A + 2), tp = r.YA + r.PLAT_H;
      window.__cam = { cam: [p.x - p.tz * -64, tp + 34, p.z + p.tx * -64], look: [q.x - q.tz * -8, tp + 5, q.z + q.tx * -8] };
    });
  } else await B(([x, z, id]) => {
    const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0);
    if (id === 'D') window.__cam = { cam: [x + 43, y + 56, z + 46], look: [x - 3, y + 1, z - 1] };
    else if (id === 'F') window.__cam = { cam: [42, y + 48, 268], look: [-4, y, 218] };
    else if (id === 'H') window.__cam = { cam: [-176, y + 55, 48], look: [-228, y, -2] };
    else window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] };
  }, [m.x, m.z, a.id]);
=======
  // trainA: camera người chơi kẹt trong tường nhà ga → đặt camera mặt đất từ phía phố (lat −34 m, cao 2,2 m) nhìn vào cửa ga
  if (a.id === 'trainA') { await B(async () => { const r = await import('/js/island/train/route.js'), p = r.at(r.S_A - 8), q = r.at(r.S_A), tp = r.YA + r.PLAT_H, P = lat => [p.x - p.tz * lat, p.z + p.tx * lat], c = P(-36), l = [q.x - q.tz * -19, q.z + q.tx * -19];
    window.__cam = { cam: [c[0], tp + 2.4, c[1]], look: [l[0], tp + 4.5, l[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'zen') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const l = await import('/js/island/layout.js'), [TX, TZ] = l.TEMPLE_C, R = Math.PI / 4, C = Math.cos(R), S = Math.sin(R), W = (u, v) => [TX + u * C + v * S, TZ - u * S + v * C], y = __island.terrain.heightAt(TX, TZ), p0 = W(5.6, 3.8), p1 = W(14.8, -6.4);
    window.__cam = { cam: [p0[0], y + 3.2, p0[1]], look: [p1[0], y + 1.5, p1[1]] }; }); await page.waitForTimeout(2500); }
  if (a.id === 'destiny') { await B(async () => { __island.setQuality && __island.setQuality(0, true); const P = await import('/js/island/destiny-plan.js'), [OX, OZ] = P.O, y = __island.terrain.heightAt(OX, OZ);
    window.__cam = { cam: [OX - 5, y + 5.2, OZ + 23], look: [OX - 3, y + 6.0, OZ - 16] }; }); await page.waitForTimeout(2500); }
  const g = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-ground.jpg`, type: 'jpeg', quality: 72 });
  await B(([x, z, id]) => { const c = __island, y = Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0);
    if (id === 'zen') { c.setQuality && c.setQuality(0, true); window.__cam = { cam: [x + 36, y + 44, z + 36], look: [x - 1, y + 1, z - 1] }; }
    else if (id === 'destiny') { c.setQuality && c.setQuality(0, true); window.__cam = { cam: [x - 12, y + 94, z + 32], look: [x + 1, y + 4, z - 5] }; }
    else window.__cam = { cam: [x + 42, y + 55, z + 42], look: [x, y, z] }; }, [m.x, m.z, a.id]);
>>>>>>> antigravity/20261206-204757-thi-cong-rubik-3d-dot2-mat-do-zd-gpu
  await clear(); await page.waitForTimeout(2500);
  if (a.id === 'trainB') { await B(async () => { const t = __island.train, r = await import('/js/island/train/route.js'); if (t && t.consist) { t.consist.place(r.S_B - 4, -1); t.consist.group.visible = true; } }); await page.waitForTimeout(200); }
  const t = await B(() => ({ ...window.__ri }));
  await page.screenshot({ path: `${OUT}/${a.id.replace(/[:\s]/g, '_')}-top.jpg`, type: 'jpeg', quality: 72 });
  res.push({ id: a.id, n: a.n, ground: g, top: t }); console.log(a.id, JSON.stringify(g), JSON.stringify(t));
}
fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify({ res, errors: errors.slice(0, 10) }, null, 1));
await browser.close();
