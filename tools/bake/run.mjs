// node tools/bake/run.mjs --zone=<khu> [--url=http://localhost:3621] [--mau=1024] [--co=4096] [--lm] [--mode=both|day|night] [--chi-nuong] [--log-dir=...]
// node tools/bake/run.mjs --changed [--url=http://localhost:3621] [--mau=1024] [--co=4096] [--lm] [--chi-nuong] [--gpus=1080,4060] [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { ZONES, ZONE_VRAM } from './zones.mjs';
import { launchArgs } from '../lib/launch-args.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BLENDER = process.env.BLENDER || 'E:/Apps/Blender-5.3/blender.exe';
const GPU_CHAY = 'E:/CLAUDE CODE/scripts/gpu-chay.mjs';
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const has = k => process.argv.includes(`--${k}`);

const DETAIL_TO_ZONE = {
  'B-detail': 'zone-B',
  'C-detail': 'zone-C',
  'D-detail': 'zone-D',
  'K-detail': 'airport',
  'F-detail': 'zone-F',
  'G-detail': 'zone-G',
  'H-detail': 'zone-H',
  'I-detail': 'temple-extra',
  'zen-detail': 'zen',
  'destiny-detail': 'destiny',
  'school-front-detail': 'school-front',
  'gate-detail': 'gate',
  'acad-castle-detail': 'academy',
  'acad-quay-detail': 'academy',
  'alley-detail': 'academy',
  'acad-forest-detail': 'academy-forest',
  'acad-village-detail': 'academy-village',
  'trainA-detail': 'train-stations',
  'trainB-detail': 'train-stations',
  'reg_snow-detail': 'region-snow',
  'reg_village-detail': 'region-village',
  'reg_future-detail': 'region-future',
};

function runBlenderViaQueue(zone, pyArgs) {
  const inQueue = !!process.env.C3D_GPU;
  const blenderArgs = ['-b', '--factory-startup', '--python-exit-code', '1', '--python', path.join(ROOT, pyArgs[0]), '--', ...pyArgs.slice(1)];
  if (inQueue) {
    const r = spawnSync(BLENDER, blenderArgs, { encoding: 'utf8', maxBuffer: 64 << 20 });
    return { status: r.status ?? 1, out: (r.stdout || '') + '\n' + (r.stderr || '') };
  }
  const vram = String(ZONE_VRAM[zone] || 2);
  const gpus = opt('gpus') || '1080';
  const cardFlag = gpus.includes(',') ? [] : ['--card', gpus];
  const r = spawnSync(
    process.execPath,
    [GPU_CHAY, ...cardFlag, '--vram', vram, '--ten', `bake:${zone}`, '--', BLENDER, ...blenderArgs],
    { encoding: 'utf8', maxBuffer: 64 << 20 }
  );
  return { status: r.status ?? 1, out: (r.stdout || '') + '\n' + (r.stderr || '') };
}

function saveBakeLog(zone, text, extra = '') {
  const logDir = opt('log-dir') || path.join(ROOT, 'tools/bake/logs');
  fs.mkdirSync(logDir, { recursive: true });
  const header = `=== BAKE LOG: ${zone} | ${new Date().toISOString()} | C3D_GPU=${process.env.C3D_GPU || 'queue'} | CUDA_VISIBLE_DEVICES=${process.env.CUDA_VISIBLE_DEVICES ?? 'auto'} ===\n${extra ? extra + '\n' : ''}`;
  fs.writeFileSync(path.join(logDir, `${zone}.log`), header + text, 'utf8');
}

function bakeOne(zone) {
  if (!has('chi-nuong')) {
    execFileSync(process.execPath, [path.join(ROOT, 'tools/bake/export-zone.mjs'), `--zone=${zone}`, ...(opt('url') ? [`--url=${opt('url')}`] : [])], { stdio: 'inherit' });
  }
  const inp = path.join(ROOT, 'tools/bake/in', zone);
  const outDir = path.join(ROOT, 'client/assets/baked');
  const LM = has('lm');
  const samples = LM ? String(Math.max(1024, Number(opt('mau') || 1024))) : (opt('mau') || '64');
  const py = LM
    ? ['tools/bake/bake_lm.py', inp + '.glb', inp + '.keys.json', outDir, zone, samples, opt('co') || '4096', opt('mode') || 'both']
    : ['tools/bake/bake.py', inp + '.glb', inp + '.keys.json', outDir, zone, samples, opt('tam') || '1.618'];

  let out = '', line = null;
  for (let lan = 1; lan <= 3 && !line; lan++) {
    const res = runBlenderViaQueue(zone, py);
    out = res.out;
    line = out.split('\n').find(l => l.startsWith('BAKE_JSON ') || l.startsWith('LM_JSON '));
    if (!line && lan < 3) {
      const reason = /out of (GPU )?memory/i.test(out) ? 'hết bộ nhớ card' : 'lỗi khác';
      console.log(`! nướng lần ${lan} hỏng (${reason}): ${out.slice(-600).replace(/\s+/g, ' ')} — thử lại sau 13 s`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 13000);
    }
  }
  saveBakeLog(zone, out);
  if (!line) { console.error(out.slice(-3000)); console.error('✗ nướng hỏng sau 3 lần'); process.exit(1); }
  if (line.startsWith('LM_JSON ')) {
    const r = JSON.parse(line.slice(8));
    console.log(`✓ lightmap ${zone}: ${r.meshes} lưới, ${r.verts} đỉnh, ${r.size}px × ${r.samples} mẫu, ngày TB ${r.mean} (${r.kb_day} KB) · đêm TB ${r.night_mean} (${r.kb_night} KB, ${r.lights} đèn) (${r.device}) · UV ${r.giay_uv}s, ngày ${r.giay_ngay}s, đêm ${r.giay_dem}s, tổng ${r.giay}s`);
    return;
  }
  const r = JSON.parse(line.slice(10));
  console.log(`✓ nướng ${zone}: ${r.meshes} lưới, ${r.verts} đỉnh, AO trung bình ${r.ao_tb} (${r.device}) → client/assets/baked/${zone}.bin${r.bo_qua_kin.length ? ` · bỏ ${r.bo_qua_kin.length} lưới trong không gian kín: ${r.bo_qua_kin.join(', ')}` : ''}`);
}

async function detectChangedZones(url) {
  let browser = null, page = null;
  const reasons = new Map();
  const mark = (z, why) => {
    if (!ZONES[z]) return;
    if (!reasons.has(z)) reasons.set(z, new Set());
    reasons.get(z).add(why);
  };
  async function openPage() {
    if (page) await page.close().catch(() => {});
    if (!browser || !browser.isConnected()) {
      if (browser) await browser.close().catch(() => {});
      browser = await chromium.launch({ args: launchArgs() });
    }
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('console', m => {
      const mm = m.text().match(/\[baked\]\s+([^\s:]+):.*lưới đã đổi hình/);
      if (mm) mark(mm[1], 'cảnh báo [baked]');
    });
    await page.goto(`${url}/?test`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForFunction(() => window.__island && window.__island.player && window.__island.scene && (!window.__island.school || window.__island.school.ready), null, { timeout: 180000, polling: 250 });
    await page.waitForTimeout(800);
  }
  try {
    await openPage();
    const entries = Object.entries(ZONES);
    for (let idx = 0; idx < entries.length; idx++) {
      const [zone, Z] = entries[idx];
      for (let tries = 0; tries < 2; tries++) {
        try {
          const already = await page.evaluate(r => !!window.__island.scene.getObjectByName(r), Z.ready);
          if (!already) {
            await page.evaluate(`(${Z.go.toString()})()`);
            await page.waitForFunction(r => !!window.__island.scene.getObjectByName(r) && !window.__island.zoneBusy, Z.ready, { timeout: 45000, polling: 250 }).catch(() => false);
          }
          await page.waitForTimeout(already ? 700 : 1800);
          const info = await page.evaluate(async ({ zone, root, hasLmFlag }) => {
            const B = await import('/js/island/baked.js');
            const scene = window.__island.scene, r = scene.getObjectByName(root);
            const sceneDetails = [];
            scene.traverse(o => { if (/-detail$/.test(o.name) || o.userData?.detail) sceneDetails.push(o.name); });
            if (!r) return { stale: 0, hasDetail: false, sceneDetails };
            let hasDetail = false;
            const checkSub = obj => obj.traverse(o => { if (/-detail$/.test(o.name) || o.userData?.detail) hasDetail = true; });
            checkSub(r);
            if (!hasDetail && r.parent && r.parent !== scene) checkSub(r.parent);
            const keys = B.bakeKeys(r);
            let stale = 0;
            try {
              const rlm = await fetch(`/assets/baked/${zone}.lm.json`);
              if (rlm.ok) {
                const lmm = await rlm.json();
                if (lmm.fmt !== 'ktx2' || !lmm.night) stale = Math.max(stale, 1);
                for (const { key, mesh } of keys) {
                  const e = lmm.meshes?.[key];
                  if (!e || e.n !== mesh.geometry.attributes.position.count || e.hash !== B.geoHash(mesh.geometry)) stale++;
                }
              } else {
                stale = Math.max(stale, keys.length);
              }
              if (!hasLmFlag) {
                const res = await fetch(`/assets/baked/${zone}.json`);
                if (res.ok) {
                  const meta = await res.json();
                  for (const { key, mesh } of keys) {
                    const e = meta.meshes?.[key];
                    if (e && (e.n !== mesh.geometry.attributes.position.count || e.hash !== B.geoHash(mesh.geometry))) stale++;
                  }
                } else {
                  stale = Math.max(stale, keys.length);
                }
              }
            } catch { stale = Math.max(stale, keys.length); }
            return { stale, hasDetail, sceneDetails };
          }, { zone, root: Z.root, hasLmFlag: has('lm') });
          if (info.stale > 0) mark(zone, `đổi hình (${info.stale} lưới)`);
          if (!has('lm')) {
            if (info.hasDetail) mark(zone, 'có *-detail');
            for (const dName of info.sceneDetails) if (DETAIL_TO_ZONE[dName]) mark(DETAIL_TO_ZONE[dName], `có ${dName}`);
          }
          break;
        } catch (e) {
          console.warn(`! lỗi rà ${zone} (lần ${tries + 1}), mở lại trang:`, e.message.split('\n')[0]);
          if (browser) await browser.close().catch(() => {});
          browser = null; page = null;
          await openPage();
        }
      }
      if ((idx + 1) % 10 === 0 || idx + 1 === entries.length) console.log(`  [${idx + 1}/${entries.length}] đã rà tới ${zone}`);
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
  return Object.keys(ZONES).filter(z => reasons.has(z)).map(z => ({ zone: z, why: [...reasons.get(z)].join(', ') }));
}

if (has('changed')) {
  const url = (opt('url') || `http://localhost:${process.env.PORT || 3621}`).replace(/\/$/, '');
  console.log(`→ Đang rà soát ${Object.keys(ZONES).length} khu tại ${url}…`);
  const list = await detectChangedZones(url);
  if (!list.length) { console.log('✓ không có khu nào có cảnh báo [baked] hay Group *-detail'); process.exit(0); }
  console.log(`→ Cần nướng ${list.length} khu:`);
  for (const item of list) console.log(`  · ${item.zone}: ${item.why}`);
  if (has('dry-run')) process.exit(0);
  const gpus = opt('gpus') || (process.env.BAKE_GPU ? process.env.BAKE_GPU : '1080,4060');
  const pass = process.argv.slice(2).filter(a => !/^--(changed|dry-run|gpus=)/.test(a));
  if (list.length > 1 && !process.env.BAKE_GPU) {
    execFileSync(process.execPath, [path.join(ROOT, 'tools/bake/run-many.mjs'), `--zones=${list.map(x => x.zone).join(',')}`, ...(gpus ? [`--gpus=${gpus}`] : []), ...pass], { stdio: 'inherit' });
  } else {
    for (const item of list) bakeOne(item.zone);
  }
} else {
  const zone = opt('zone');
  if (!zone) { console.log('Dùng: node tools/bake/run.mjs --zone=lighthouse [--lm] [--mau=1024] [--co=4096] [--chi-nuong]  hoặc  --changed'); process.exit(2); }
  bakeOne(zone);
}
