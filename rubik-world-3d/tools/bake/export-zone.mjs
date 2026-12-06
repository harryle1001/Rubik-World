// node tools/bake/export-zone.mjs --zone=<khu> [--url=http://localhost:3621] [--r=<bán kính che m>]
// BƯỚC 1 NƯỚNG SÁNG (trình duyệt — Antigravity chạy): mở game (?test), đưa người chơi tới khu để khu dựng xong, xuất .glb gồm
//   bake__<i>  = lưới cần nướng (client/js/island/baked.js bakeable), toạ độ THẾ GIỚI, giữ nguyên thứ tự đỉnh;
//   occ__<i>   = vật che quanh khu trong bán kính r (đất, nhà, cây instanced ≤ 233 bản) — chỉ để tính bóng, không nướng.
// Ra: tools/bake/in/<khu>.glb + <khu>.keys.json ({zone, keys:[{i,key,hash,n}]}). Vẽ bằng card NVIDIA (d3d11).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { launchArgs } from '../lib/launch-args.mjs';
import { ZONES } from './zones.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const zone = opt('zone'), Z = ZONES[zone];
if (!Z) { console.log('Khu nướng được:', Object.keys(ZONES).join(', ')); process.exit(2); }
const url = (opt('url') || `http://localhost:${process.env.PORT || 3621}`).replace(/\/$/, ''), R = +(opt('r') || Z.r);

const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', e => console.log('[lỗi trang]', e.message));
await page.goto(`${url}/?test`, { waitUntil: 'domcontentloaded', timeout: 180000 });
await page.waitForFunction(() => window.__island && window.__island.player && window.__island.scene && (!window.__island.school || window.__island.school.ready), null, { timeout: 180000, polling: 250 });
await page.evaluate(`(${Z.go.toString()})()`);
await page.waitForFunction(n => !!window.__island.scene.getObjectByName(n), Z.ready, { timeout: 120000, polling: 250 });
await page.waitForTimeout(3000);   // chờ model nạp lười trong khu
const res = await page.evaluate(async ({ root, R }) => {
  const THREE = await import('three');
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const B = await import('/js/island/baked.js');
  const scene = window.__island.scene, rootObj = scene.getObjectByName(root);
  scene.updateMatrixWorld(true);
  const ctr = new THREE.Box3().setFromObject(rootObj).getCenter(new THREE.Vector3()), out = new THREE.Scene();
  // giữ màu đỉnh (albedo cho ánh dội của bake_lm.py); vật không có màu đỉnh → tô đều màu vật liệu
  const strip = (g, M, mat) => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); g.morphAttributes = {};
    if (g.attributes.color && g.attributes.color.itemSize !== 3) { const c = g.attributes.color, a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    if (!g.attributes.color) { const m0 = Array.isArray(mat) ? mat[0] : mat, col = (m0 && m0.color) || new THREE.Color(0.5, 0.5, 0.5), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    return g.applyMatrix4(M); };
  const keys = B.bakeKeys(rootObj), mine = new Set(keys.map(k => k.mesh));
  keys.forEach(({ mesh }, i) => { const m = new THREE.Mesh(strip(mesh.geometry, mesh.matrixWorld, mesh.material), new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = 'bake__' + i; out.add(m); });
  // vật che: chỉ giữ tam giác có trọng tâm trong bán kính R (mặt phẳng ngang) quanh tâm khu
  let oi = 0; const v = new THREE.Vector3(), M = new THREE.Matrix4();
  const crop = g => { const p = g.attributes.position.array, c = g.attributes.color.array, keep = [], kc = [];
    for (let t = 0; t < p.length; t += 9) { const cx = (p[t] + p[t + 3] + p[t + 6]) / 3 - ctr.x, cz = (p[t + 2] + p[t + 5] + p[t + 8]) / 3 - ctr.z; if (cx * cx + cz * cz < R * R) for (let k = 0; k < 9; k++) { keep.push(p[t + k]); kc.push(c[t + k]); } }
    if (!keep.length) return null; const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); n.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3)); n.computeVertexNormals(); return n; };
  const addOcc = g => { if (g) { const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); mm.name = 'occ__' + oi++; out.add(mm); } };
  scene.traverse(o => {
    if (!o.isMesh || mine.has(o) || !o.visible || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
    if (o.userData.outline || o.userData.shadowOnly || (o.layers && !(o.layers.mask & 1))) return;
    const m = o.material; if (!m || (!Array.isArray(m) && (m.transparent || m.depthWrite === false || m.side === THREE.BackSide))) return;
    if (/sky|ocean|water|foam|cloud|beam|glass|far|gull|outline/i.test(o.name)) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.geometry.boundingSphere;
    if (o.isInstancedMesh) { if (o.count > 233) return;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); v.copy(s.center).applyMatrix4(M); if (v.distanceTo(ctr) < R + s.radius) addOcc(crop(strip(o.geometry, M, o.material))); }
      return; }
    v.copy(s.center).applyMatrix4(o.matrixWorld); if (v.distanceTo(ctr) > R + s.radius * o.matrixWorld.getMaxScaleOnAxis()) return;
    addOcc(crop(strip(o.geometry, o.matrixWorld, o.material)));
  });
  const glb = await new GLTFExporter().parseAsync(out, { binary: true });
  let s = ''; const u8 = new Uint8Array(glb); for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return { glb: btoa(s), keys: keys.map(({ key, mesh }, i) => ({ i, key, hash: B.geoHash(mesh.geometry), n: mesh.geometry.attributes.position.count })), occ: oi };
}, { root: Z.root, R });
await browser.close();
const dir = path.join(ROOT, 'tools/bake/in'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, `${zone}.glb`), Buffer.from(res.glb, 'base64'));
fs.writeFileSync(path.join(dir, `${zone}.keys.json`), JSON.stringify({ zone, keys: res.keys }, null, 1));
console.log(`✓ xuất ${zone}: ${res.keys.length} lưới cần nướng (${res.keys.reduce((s, k) => s + k.n, 0)} đỉnh), ${res.occ} vật che → tools/bake/in/${zone}.glb`);
