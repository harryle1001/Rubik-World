// tools/detail-reach.mjs — LỐI ĐI còn thông không khi có lớp chi tiết đợt 2? (collide.js tự quét mọi mesh tĩnh → vật mới có thể chặn)
// Lấp đầy lưới 0,5 m bán kính 40 m quanh tâm khu từ vị trí xuất phát (người chơi r 0,4 m: ô tự do = 5 điểm đều không bị chặn), so SỐ Ô ĐẾN ĐƯỢC
// và các điểm mốc khi CÓ / KHÔNG có group '<khu>-detail'. node tools/detail-reach.mjs --url=http://localhost:3644/ocean.html [--only=reg:future]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1], ONLY = arg('only') ? arg('only').split(',') : null;
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: arg('url') || 'http://localhost:3000/ocean.html' });
// khu: id marker, tên group, điểm xuất phát (cách tâm 6 m cho khỏi trùng vật), mốc cần tới [dx, dz] so với tâm marker
const ZONES = {
  'reg:future': { g: 'reg_future-detail', start: [6, 6], pois: [[0, 34], [34, 0], [-34, 0], [0, -34], [55, 89 - 60], [-21, 89 - 60]] },
  'reg:village': { g: 'reg_village-detail', start: [6, 6], pois: [[34, -22], [13, 12], [55, 40], [21, 50], [34, 22], [76, 50]] },
  'reg:snow': { g: 'reg_snow-detail', start: [0, 10], pois: [[-3, 9], [8, 12], [0, 20], [-20, 20]] },
  'trainA': { g: 'trainA-detail', start: [20.3, 9.7], pois: [[3.6, 1.7], [24, 12], [28, 4], [12, 6]] },
};
const MK = JSON.parse(fs.readFileSync('docs/shots/unify/walk-bot.json', 'utf8')).rows.filter(r => ZONES[r.id] && (!ONLY || ONLY.includes(r.id)));
const out = [];
for (const m of MK) {
  const Z = ZONES[m.id];
  await page.evaluate(([x, z]) => { const P = __island.player; P.frozen = false; P.teleport(x, z); }, [m.x + Z.start[0], m.z + Z.start[1]]);
  await page.waitForTimeout(9000);
  const run = () => page.evaluate(async ([cx, cz, sx, sz, pois]) => {
    const c = __island, wait = ms => new Promise(r => setTimeout(r, ms)); await wait(4000);   // cho collide.js quét xong
    const H = (x, z) => Math.max(c.terrain.heightAt(x, z), c.groundExtra ? c.groundExtra(x, z, 999) : -99, 0);
    const free = (x, z) => { const y = H(x, z); for (const [dx, dz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if (c.collide.blocked(x + dx, z + dz, y, y)) return false; return true; };
    const S = 0.5, N = 80, key = (i, j) => i * 1000 + j, seen = new Set(), q = [[0, 0]]; let nFree = 0;
    const ox = cx + sx, oz = cz + sz; seen.add(key(0, 0));
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) if (free(ox + i * S, oz + j * S)) nFree++;
    for (let h = 0; h < q.length; h++) { const [i, j] = q[h]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, k = key(a, b); if (Math.abs(a) > N || Math.abs(b) > N || seen.has(k) || !free(ox + a * S, oz + b * S)) continue; seen.add(k); q.push([a, b]); } }
    const reach = pois.map(([dx, dz]) => { const a = Math.round((cx + dx - ox) / S), b = Math.round((cz + dz - oz) / S); for (let r = 0; r <= 4; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (seen.has(key(a + i, b + j))) return true; return false; });
    return { startFree: free(ox, oz), nFree, reached: seen.size, reach };
  }, [m.x, m.z, ...Z.start, Z.pois]);
  const withD = await run();
  const rem = await page.evaluate(nm => { window.__rm = []; __island.scene.traverse(o => { if (o.userData && o.userData.detail && o.name === nm) window.__rm.push([o, o.parent]); }); window.__rm.forEach(([o, p]) => p.remove(o)); return window.__rm.length; }, Z.g);
  const without = await run();
  await page.evaluate(() => window.__rm.forEach(([o, p]) => p.add(o)));
  out.push({ id: m.id, withDetail: withD, withoutDetail: without, removedGroups: rem }); console.log(m.id, JSON.stringify({ withDetail: withD, withoutDetail: without }));
}
if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify(out, null, 1));
console.log('errors:', errors.length); await browser.close();
