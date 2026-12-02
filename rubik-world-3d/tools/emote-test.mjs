// tools/emote-test.mjs — Chụp ảnh từng cử chỉ VRM trên trang thử /emote-lab.html (không cần vào game) → <thư-mục>/<id>.png
// Chạy: PORT=3000 node server/index.js & rồi node tools/emote-test.mjs [docs/shots/emote] [--base=victoria] [--only=wave,bow] [--view=three]
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const OUT = process.argv.slice(2).find(a => !a.startsWith('--')) || 'docs/shots/emote', BASE = arg('base') || 'victoria', ONLY = arg('only'), VIEW = arg('view');
fs.mkdirSync(OUT, { recursive: true });
// id, clip, thời điểm chụp (s), góc, tuỳ chọn (đạo cụ, mặt, ghế…)
const SHOTS = [
  ['wave', 'E_wave', 0.83], ['bow', 'E_bow', 1.0, 'side'], ['clap', 'E_clap', 0.64], ['thumb', 'E_thumb', 1.0, 'front', { mood: { happy: 0.6 } }], ['cheer', 'Cheer', 0.5, 'front', { happy: 1 }],
  ['dance1', 'U_Dance_Loop', 0.25, 'three', { happy: 1 }], ['dance2', 'E_dance2', 0.5, 'front', { happy: 1 }], ['dance3', 'E_dance3', 0.4, 'three', { happy: 1 }],
  ['point', 'E_point', 1.0, 'three'], ['think', 'E_think', 1.6, 'front', { mood: { relaxed: 0.3 } }], ['yawn', 'E_yawn', 1.6, 'front', { mood: { aa: 0.7 } }],
  ['read', 'E_read', 1.0, 'three', { prop: 'book' }], ['selfie', 'E_selfie', 1.0, 'three', { prop: 'phone', happy: 1 }], ['wand', 'U_Spell_Simple_Shoot', 0.2, 'three', { wand: 1 }],
  ['sad', 'E_sad', 1.0, 'front', { mood: { sad: 0.8 } }], ['pout', 'U_Idle_FoldArms_Loop', 1.0, 'front', { mood: { angry: 0.45 } }], ['sitFloor', 'Sit_Floor_Idle', 0.5, 'three'],
  ['sitChair', 'U_Sit_Hold', 0.2, 'side', { chair: 1 }], ['lay', 'U_Lay', 0.2, 'top', { mood: { relaxed: 0.6 } }], ['lean', 'U_Idle_Rail_Loop', 1.0, 'side', { rail: 1 }], ['yes', 'U_Yes', 0.6, 'side'],
  ['no', 'U_Idle_No_Loop', 0.8, 'front'], ['knock', 'E_knock', 0.66, 'side'], ['open', 'U_Interact', 0.8, 'side'], ['pick', 'PickUp', 0.6, 'side'], ['feed', 'U_Farm_PlantSeed', 1.2, 'three'],
  ['water', 'U_Farm_Watering', 1.6, 'three', { prop: 'can' }], ['stretch', 'E_stretch', 1.3, 'front'], ['hair', 'E_hair', 0.9, 'front'], ['look', 'E_look', 1.2, 'front'], ['shift', 'E_shift', 1.2, 'front'],
];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 420, height: 560 } });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${process.env.PORT || 3000}/emote-lab.html?base=${BASE}`);
await page.waitForFunction(() => window.lab, null, { timeout: 120000 });
const res = [];
for (const [id, clip, t, view = 'three', opt = {}] of SHOTS) {
  if (ONLY && !ONLY.split(',').includes(id)) continue;
  const r = await page.evaluate(([c, t, v, o]) => window.lab.show(c, t, v, o), [clip, t, VIEW || view, opt]);
  await page.screenshot({ path: `${OUT}/${id}${BASE !== 'victoria' ? '-' + BASE : ''}.png` }); res.push([id, clip, r]);
}
console.table(res); if (errors.length) console.log('LỖI:', errors.slice(0, 8));
await browser.close();
