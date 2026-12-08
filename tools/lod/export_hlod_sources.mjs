// Xuất các cụm HLOD thô từ game (dùng ?nosplit để giữ nguyên lưới gốc) ra thư mục tạm để Blender GPU nướng .hlod.glb.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchArgs } from '../lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(ROOT, 'tools', 'lod', '_hlod_src');
fs.mkdirSync(OUT_DIR, { recursive: true });

const URL = process.argv[2] || 'http://localhost:3456/ocean.html?nosplit';
const browser = await chromium.launch({ args: launchArgs() });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
const page = await context.newPage();
page.on('framenavigated', f => { if (f === page.mainFrame()) console.log('[export_hlod] navigated:', f.url()); });
page.on('console', m => { if (m.type() === 'error') console.error('[export_hlod console.error]', m.text()); });
page.on('pageerror', e => console.error('[export_hlod pageerror]', e.message));
await page.addInitScript(() => {
  try { localStorage.setItem('island.tut', '1'); localStorage.setItem('island.intro', '1'); localStorage.setItem('academy.nightGate', '1'); } catch {}
});
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction(() => window.__island && __island.school && __island.school.ready, null, { timeout: 300000 });
const fr = page.frames().find(f => f.url().includes('/school/'));
if (fr) { const b = fr.getByText('Chỉ xem, chưa chơi'); if (await b.count().catch(() => 0)) await b.first().click({ force: true, timeout: 5000 }).catch(() => {}); }
await page.waitForFunction(() => !__island.loading.veil, null, { timeout: 60000 }).catch(() => {});
await page.waitForFunction(() => !__island.player.frozen, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(2000);

// Dịch chuyển tới Phố Phép Thuật để kích hoạt build alley-buildings & pho2-buildings
await page.evaluate(async () => {
  const p = __island.player;
  const vc = v => 127.4 + 1.6 * Math.sin(v / 13);
  p.vehicle = null;
  p.frozen = false;
  p.teleport(-811 + vc(8), -828 + 8);
});
await page.waitForTimeout(5000);

const clusterCount = await page.evaluate(async () => {
  const { _getHlodClusters } = await import('/js/island/hlod.js');
  return _getHlodClusters().length;
});
console.log(`Found ${clusterCount} HLOD clusters to inspect`);

const meta = {};
for (let idx = 0; idx < clusterCount; idx++) {
  const item = await page.evaluate(async (ci) => {
    const THREE = await import('three');
    const { GLTFExporter } = await import('/lib/three/examples/jsm/exporters/GLTFExporter.js');
    const { _getHlodClusters } = await import('/js/island/hlod.js');
    const c = _getHlodClusters()[ci];
    if (!c) return null;
    const grp = new THREE.Group();
    const box = new THREE.Box3();
    const tmpGeos = [];
    let origTris = 0;
    for (const m of c.meshes) {
      const g0 = (m.userData._sp && m.userData._sp.g) ? m.userData._sp.g : m.geometry;
      if (!g0 || !g0.attributes.position) continue;
      m.updateWorldMatrix(true, false);
      const posA = g0.attributes.position, nrmA = g0.attributes.normal, colA = g0.attributes.color;
      const ix = g0.index;
      const g = new THREE.BufferGeometry();
      const nV = posA.count;
      const P = new Float32Array(nV * 3), N = new Float32Array(nV * 3), C = new Float32Array(nV * 3);
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      const mc = (mat && mat.color) ? mat.color : new THREE.Color(0xffffff);
      for (let i = 0; i < nV; i++) {
        P[i * 3] = posA.getX(i); P[i * 3 + 1] = posA.getY(i); P[i * 3 + 2] = posA.getZ(i);
        if (nrmA) { N[i * 3] = nrmA.getX(i); N[i * 3 + 1] = nrmA.getY(i); N[i * 3 + 2] = nrmA.getZ(i); }
        else { N[i * 3] = 0; N[i * 3 + 1] = 1; N[i * 3 + 2] = 0; }
        C[i * 3] = mc.r * (colA ? colA.getX(i) : 1);
        C[i * 3 + 1] = mc.g * (colA ? colA.getY(i) : 1);
        C[i * 3 + 2] = mc.b * (colA ? colA.getZ(i) : 1);
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      if (ix) {
        const idxArr = new (nV > 65535 ? Uint32Array : Uint16Array)(ix.count);
        for (let i = 0; i < ix.count; i++) idxArr[i] = ix.getX(i);
        g.setIndex(new THREE.BufferAttribute(idxArr, 1));
      }
      g.applyMatrix4(m.matrixWorld);
      g.computeBoundingBox();
      box.union(g.boundingBox);
      origTris += ((ix ? ix.count : nV) / 3) | 0;
      tmpGeos.push(g);
      grp.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })));
    }
    const disposeTmp = () => {
      for (const g of tmpGeos) g.dispose();
      for (const ch of grp.children) ch.material.dispose();
    };
    if (!grp.children.length || box.isEmpty() || origTris < 250) { disposeTmp(); return { skip: c.name, reason: `tris=${origTris}` }; }
    const sph = box.getBoundingSphere(new THREE.Sphere());
    if (sph.radius > 165) { disposeTmp(); return { skip: c.name, reason: `r=${sph.radius.toFixed(1)}` }; }
    const exporter = new GLTFExporter();
    const ab = await new Promise((res, rej) => exporter.parse(grp, res, rej, { binary: true }));
    disposeTmp();
    const b64 = await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result.split(',')[1]);
      fr.readAsDataURL(new Blob([ab]));
    });
    return {
      name: c.name,
      center: [+sph.center.x.toFixed(3), +sph.center.y.toFixed(3), +sph.center.z.toFixed(3)],
      radius: +sph.radius.toFixed(3),
      origTris,
      b64,
    };
  }, idx);
  if (!item) continue;
  if (item.skip) { console.log(`Skipped HLOD source: ${item.skip} (${item.reason})`); continue; }
  const glbPath = path.join(OUT_DIR, `${item.name}.glb`);
  fs.writeFileSync(glbPath, Buffer.from(item.b64, 'base64'));
  meta[item.name] = { name: item.name, src: glbPath, center: item.center, radius: item.radius, origTris: item.origTris };
  console.log(`Exported HLOD source: ${item.name} (${item.origTris} tris, r=${item.radius}m)`);
}
fs.writeFileSync(path.join(OUT_DIR, 'sources.json'), JSON.stringify(meta, null, 2));
await browser.close();
console.log(`Total exported HLOD sources: ${Object.keys(meta).length}`);
