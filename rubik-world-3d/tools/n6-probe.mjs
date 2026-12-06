// probe nhóm N6: in hộp/vật cản quanh spawn + plaza
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const { browser, page, errors } = await boot({ w: 1024, h: 640, url: 'http://localhost:3646/ocean.html' });
const r = await page.evaluate(() => {
  const c = __island, R = [-115, -30, -35, 50];
  const f = (x, z) => x > R[0] && x < R[2] && z > R[1] && z < R[3];
  return { boxes: c.boxes.filter(b => f((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)).map(b => [b.x0, b.x1, b.z0, b.z1, b.top].map(v => +v.toFixed(2))),
    cols: c.colliders.filter(q => f(q.x, q.z)).map(q => [+q.x.toFixed(2), +q.z.toFixed(2), q.r]),
    ql: c.qualityLevel, season: c.season, weather: c.weather && c.weather.state, ground: c.terrain.heightAt(-70, 9) };
});
fs.writeFileSync(process.argv[2], JSON.stringify(r));
console.log(r.boxes.length, r.cols.length, r.ql, r.ground, errors.slice(0, 5));
await browser.close();
