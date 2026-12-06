// tools/detail-measure.mjs — đo LẦN VẼ + TAM GIÁC của lớp chi tiết đợt 2 (group '<khu>-detail') theo khu: có / không có lớp, mức 0 và ?low.
// Chạy: node tools/detail-measure.mjs --url=http://localhost:3644/ocean.html [--low] [--only=reg:snow,trainA] [--out=file.json]
// Ghi chú: "trước" = gỡ tạm group chi tiết khỏi cảnh; "sau" = có group (mức 0). Với --low, lớp chi tiết phải tắt → sau = trước.
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const LOW = process.argv.includes('--low'), ONLY = arg('only') ? arg('only').split(',') : null;
const base = arg('url') || 'http://localhost:3000/ocean.html';
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: base + (LOW ? (base.includes('?') ? '&' : '?') + 'low' : '') });
const B = (fn, a) => page.evaluate(fn, a);
const MK = JSON.parse(fs.readFileSync('docs/shots/unify/walk-bot.json', 'utf8')).rows.filter(r => /^(reg:(snow|village|future)|trainA)$/.test(r.id) && (!ONLY || ONLY.includes(r.id)));
await B(() => { const r = __island.renderer; r.info.autoReset = false; const pr = __island.post.render.bind(__island.post); __island.post.render = function () { r.info.reset(); const o = pr(...arguments); window.__ri = { calls: r.info.render.calls, tris: r.info.render.triangles }; return o; }; });
if (LOW) await B(() => __island.setQuality(2, true));   // khoá mức 2 (Thấp) như ?low, không cho tự lên lại
const res = [];
for (const m of MK) {
  await B(([x, z]) => { const P = __island.player; P.frozen = false; P.teleport(x, z); }, [m.x, m.z]);
  await page.waitForTimeout(6000);
  const r = await B(async nm => {
    const sc = __island.scene, gs = []; sc.traverse(o => { if (o.userData && o.userData.detail && o.name === nm) gs.push(o); });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await wait(600); const after = { ...window.__ri }, vis = gs.map(g => g.visible), lvl = __island.qualityLevel || 0;
    const ps = gs.map(g => g.parent); gs.forEach((g, i) => ps[i] && ps[i].remove(g)); await wait(600); const before = { ...window.__ri }; gs.forEach((g, i) => ps[i] && ps[i].add(g));
    let tris = 0, meshes = 0; gs.forEach(g => g.traverse(o => { if (o.isMesh) { meshes++; const gm = o.geometry, n = gm.index ? gm.index.count / 3 : gm.attributes.position.count / 3; tris += n * (o.isInstancedMesh ? o.count : 1); } }));
    return { groups: gs.map(g => g.name), vis, lvl, before, after, meshes, detailTris: Math.round(tris) };
  }, m.id.replace(':', '_') + '-detail');
  res.push({ id: m.id, ...r }); console.log(m.id, JSON.stringify(r));
}
const o = { low: LOW, res, errors: errors.slice(0, 10) }; if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify(o, null, 1));
console.log('errors:', errors.length, errors.slice(0, 3)); await browser.close();
