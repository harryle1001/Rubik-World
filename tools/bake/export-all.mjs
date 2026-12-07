// node tools/bake/export-all.mjs [--url=http://localhost:3621] [--zones=a,b,c]
// Xuất toàn bộ các khu trong zones.mjs trong MỘT phiên trình duyệt GPU (nhanh ~1.5 s/khu).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { launchArgs } from '../lib/launch-args.mjs';
import { ZONES } from './zones.mjs';
import { exportZoneFromPage } from './export-zone.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const url = (opt('url') || `http://localhost:${process.env.PORT || 3621}`).replace(/\/$/, '');
const list = opt('zones') ? opt('zones').split(',').filter(z => ZONES[z]) : Object.keys(ZONES);
const outDir = path.join(ROOT, 'tools/bake/in');

let browser = null, page = null;
async function openPage() {
  if (page) await page.close().catch(() => {});
  if (!browser || !browser.isConnected()) {
    if (browser) await browser.close().catch(() => {});
    browser = await chromium.launch({ args: launchArgs() });
  }
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => console.log('[lỗi trang]', e.message));
  await page.goto(`${url}/?test`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__island && window.__island.player && window.__island.scene && (!window.__island.school || window.__island.school.ready), null, { timeout: 180000, polling: 250 });
  await page.waitForTimeout(1000);
}

const bad = [];
try {
  await openPage();
  for (let i = 0; i < list.length; i++) {
    const z = list[i];
    let ok = false;
    for (let t = 0; t < 2 && !ok; t++) {
      try {
        await exportZoneFromPage(page, z, ZONES[z], outDir);
        ok = true;
      } catch (e) {
        console.warn(`! lỗi xuất ${z} (lần ${t + 1}):`, e.message.split('\n')[0]);
        if (browser) await browser.close().catch(() => {});
        browser = null; page = null;
        await openPage();
      }
    }
    if (!ok) bad.push(z);
  }
} finally {
  if (browser) await browser.close().catch(() => {});
}
console.log(`xong xuất ${list.length - bad.length}/${list.length} khu${bad.length ? ' · lỗi: ' + bad.join(', ') : ''}`);
process.exit(bad.length ? 1 : 0);
