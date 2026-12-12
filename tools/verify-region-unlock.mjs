// Chạy qua gpu-chay.mjs; server đang phục vụ nhánh cần kiểm tại URL truyền vào.
import { createRequire } from 'node:module';
import { launchArgs } from './lib/launch-args.mjs';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('E:/CLAUDE CODE/node_modules/playwright');
const url = process.argv[2] || 'http://127.0.0.1:3690';
const browser = await chromium.launch({args: launchArgs()});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url + '/?test');
  await page.waitForFunction(() => window.__island?.warmed && window.__island?.regions, null, {timeout: 180000});
  const result = await page.evaluate(() => {
    const c = window.__island, p = c.player.pos, R = c.regions.regions.find(r => !c.regionUnlocked(r.id));
    if (!R) throw new Error('Không có vùng khoá để kiểm');
    const original = {x:p.x,y:p.y,z:p.z};
    const place = () => {p.set(R.c[0], c.terrain.heightAt(...R.c), R.c[1]); c.player.root.position.copy(p);};
    const delta = () => Math.hypot(p.x - R.c[0], p.z - R.c[1]);
    const oldAircraft = c.aircraft, oldChute = c.chute;
    if (!c.aircraft || !c.chute) throw new Error('Thiếu trạng thái máy bay hoặc dù');
    try {
      c.aircraft = { flying: true }; c.chute = { active: false }; place(); c.regions.update(0); const flying = delta();
      c.aircraft = { flying: false }; c.chute = { active: true }; place(); c.regions.update(0); const chute = delta();
      c.chute = { active: false }; place(); c.regions.update(0); const ground = delta();
      return {region:R.id, radius:R.R, flying, chute, ground};
    } finally {
      c.aircraft = oldAircraft; c.chute = oldChute; p.set(original.x,original.y,original.z); c.player.root.position.copy(p);
    }
  });
  assert.equal(result.flying, 0); assert.equal(result.chute, 0); assert.ok(result.ground > result.radius);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({result, errors}, null, 2));
} finally { await browser.close(); }

