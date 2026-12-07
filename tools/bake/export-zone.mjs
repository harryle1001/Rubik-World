// node tools/bake/export-zone.mjs --zone=<khu> [--url=http://localhost:3621] [--r=<bán kính che m>]
// BƯỚC 1 NƯỚNG SÁNG (trình duyệt — chạy GPU D3D11): mở game (?test), đưa người chơi tới khu để khu dựng xong, xuất:
//   bake__<i>  = lưới cần nướng (client/js/island/baked.js bakeable), toạ độ THẾ GIỚI, giữ nguyên thứ tự đỉnh;
//   occ__<i>   = vật che quanh khu trong bán kính r (đất, nhà, cây instanced ≤ 233 bản) — chỉ để tính bóng, không nướng;
//   emit__<i>  = đèn/cửa sổ phát sáng quanh khu — phát sáng ấm trong pass đêm;
//   <khu>.lights.json = danh sách đèn đường, đèn lồng, cửa sổ sáng, đèn trong nhà (cho pass đêm Cycles GI).
// Ra: tools/bake/in/<khu>.glb + <khu>.keys.json + <khu>.lights.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { launchArgs } from '../lib/launch-args.mjs';
import { ZONES } from './zones.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function exportZoneFromPage(page, zone, Z, outDir, customR = null) {
  const R = +(customR || Z.r);
  const already = await page.evaluate(n => !!window.__island?.scene?.getObjectByName(n), Z.ready);
  if (!already) {
    await page.evaluate(`(${Z.go.toString()})()`);
    await page.waitForFunction(n => !!window.__island?.scene?.getObjectByName(n) && !window.__island.zoneBusy, Z.ready, { timeout: 120000, polling: 250 });
  } else {
    await page.evaluate(`(${Z.go.toString()})()`);
  }
  await page.waitForTimeout(already ? 1200 : 3000);   // chờ model nạp lười trong khu

  const res = await page.evaluate(async ({ zone, root, R }) => {
    const THREE = await import('three');
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const B = await import('/js/island/baked.js');
    const decor = await import('/js/island/decor.js').catch(() => ({ LIGHTS: [], GLOW_MATS: [] }));
    const archTex = await import('/js/island/arch-tex.js').catch(() => ({ archWash: null }));
    const scene = window.__island.scene, rootObj = scene.getObjectByName(root);
    if (!rootObj) throw new Error('Không thấy root ' + root);
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rootObj);
    const ctr = box.getCenter(new THREE.Vector3()), out = new THREE.Scene();
    const glowMatSet = new Set(decor.GLOW_MATS || []);

    const strip = (g, M, mat) => {
      g = g.index ? g.toNonIndexed() : g.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
      g.morphAttributes = {};
      if (g.attributes.color && g.attributes.color.itemSize !== 3) {
        const c = g.attributes.color, a = new Float32Array(c.count * 3);
        for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      }
      if (!g.attributes.color) {
        const m0 = Array.isArray(mat) ? mat[0] : mat, col = (m0 && m0.color) || new THREE.Color(0.5, 0.5, 0.5), n = g.attributes.position.count, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      }
      return g.applyMatrix4(M);
    };

    const keys = B.bakeKeys(rootObj), mine = new Set(keys.map(k => k.mesh));
    const lampPts = [], winPts = [];
    const collectWarmOrWindow = (g, isGlowMesh = false) => {
      const p = g.attributes.position.array, c = g.attributes.color?.array;
      if (!c) return;
      for (let t = 0; t < p.length; t += 9) {
        const cx = (p[t] + p[t + 3] + p[t + 6]) / 3, cy = (p[t + 1] + p[t + 4] + p[t + 7]) / 3, cz = (p[t + 2] + p[t + 5] + p[t + 8]) / 3;
        const dx = cx - ctr.x, dz = cz - ctr.z;
        if (dx * dx + dz * dz > (R + 10) * (R + 10)) continue;
        const r = (c[t] + c[t + 3] + c[t + 6]) / 3, gr = (c[t + 1] + c[t + 4] + c[t + 7]) / 3, b = (c[t + 2] + c[t + 5] + c[t + 8]) / 3;
        const isWarmLamp = isGlowMesh || (r > 0.93 && gr > 0.58 && b < 0.56 && (r - b) > 0.38);
        const isGlassWin = !isGlowMesh && (b > r * 1.45 && gr > r * 1.3 && r < 0.35);
        if (!isWarmLamp && !isGlassWin) continue;
        // tính pháp tuyến tam giác để đẩy nhẹ nguồn sáng ra khỏi mặt tường
        const ax = p[t + 3] - p[t], ay = p[t + 4] - p[t + 1], az = p[t + 5] - p[t + 2];
        const bx = p[t + 6] - p[t], by = p[t + 7] - p[t + 1], bz = p[t + 8] - p[t + 2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        if (isWarmLamp) lampPts.push({ x: cx, y: cy, z: cz, r, g: gr, b, nx, ny, nz, kind: 'lamp' });
        else winPts.push({ x: cx + nx * 0.45, y: cy + ny * 0.25, z: cz + nz * 0.45, r: 1.0, g: 0.78, b: 0.44, nx, ny, nz, kind: 'window' });
      }
    };

    keys.forEach(({ mesh }, i) => {
      const sg = strip(mesh.geometry, mesh.matrixWorld, mesh.material);
      collectWarmOrWindow(sg, false);
      const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true }));
      m.name = 'bake__' + i;
      out.add(m);
    });

    // vật che & vật phát sáng quanh khu
    let oi = 0, ei = 0;
    const v = new THREE.Vector3(), M = new THREE.Matrix4();
    const crop = g => {
      const p = g.attributes.position.array, c = g.attributes.color.array, keep = [], kc = [];
      for (let t = 0; t < p.length; t += 9) {
        const cx = (p[t] + p[t + 3] + p[t + 6]) / 3 - ctr.x, cz = (p[t + 2] + p[t + 5] + p[t + 8]) / 3 - ctr.z;
        if (cx * cx + cz * cz < R * R) for (let k = 0; k < 9; k++) { keep.push(p[t + k]); kc.push(c[t + k]); }
      }
      if (!keep.length) return null;
      const n = new THREE.BufferGeometry();
      n.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
      n.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3));
      n.computeVertexNormals();
      return n;
    };
    const addOcc = g => { if (g) { const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); mm.name = 'occ__' + oi++; out.add(mm); } };
    const addEmit = g => { if (g) { const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); mm.name = 'emit__' + ei++; out.add(mm); } };

    scene.traverse(o => {
      if (!o.isMesh || mine.has(o) || !o.visible || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.userData.outline || o.userData.shadowOnly || (o.layers && !(o.layers.mask & 1))) return;
      const m = o.material;
      const isGlowObj = glowMatSet.has(m) || /-glow$|^(lighthouse-(lamp|win-out|win-in))$/i.test(o.name);
      if (isGlowObj && !o.isInstancedMesh) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
        if (v.distanceTo(ctr) <= R + o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() + 10) {
          const eg = crop(strip(o.geometry, o.matrixWorld, o.material));
          if (eg) { collectWarmOrWindow(eg, true); addEmit(eg); }
        }
        return;
      }
      if (!m || (!Array.isArray(m) && (m.transparent || m.depthWrite === false || m.side === THREE.BackSide))) return;
      if (/sky|ocean|water|foam|cloud|beam|glass|far|gull|outline/i.test(o.name)) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const s = o.geometry.boundingSphere;
      if (o.isInstancedMesh) {
        if (o.count > 233) return;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, M); M.premultiply(o.matrixWorld);
          v.copy(s.center).applyMatrix4(M);
          if (v.distanceTo(ctr) < R + s.radius) addOcc(crop(strip(o.geometry, M, o.material)));
        }
        return;
      }
      v.copy(s.center).applyMatrix4(o.matrixWorld);
      if (v.distanceTo(ctr) > R + s.radius * o.matrixWorld.getMaxScaleOnAxis()) return;
      const cg = crop(strip(o.geometry, o.matrixWorld, o.material));
      if (cg) { collectWarmOrWindow(cg, false); addOcc(cg); }
    });

    // Gom các điểm đèn thành danh sách PointLight sạch (tránh trùng dày)
    const cluster = (pts, distThresh, maxCount, defEnergy, defRadius) => {
      const clusters = [];
      for (const p of pts) {
        let hit = null;
        for (const cl of clusters) {
          if (Math.hypot(cl.x - p.x, cl.y - p.y, cl.z - p.z) < distThresh) { hit = cl; break; }
        }
        if (hit) {
          const n = hit.n++;
          hit.x = (hit.x * n + p.x) / (n + 1);
          hit.y = (hit.y * n + p.y) / (n + 1);
          hit.z = (hit.z * n + p.z) / (n + 1);
        } else {
          clusters.push({ x: p.x, y: p.y, z: p.z, r: p.r, g: p.g, b: p.b, kind: p.kind, energy: defEnergy, radius: defRadius, n: 1 });
        }
      }
      clusters.sort((a, b) => Math.hypot(a.x - ctr.x, a.z - ctr.z) - Math.hypot(b.x - ctr.x, b.z - ctr.z));
      return clusters.slice(0, maxCount);
    };

    const rawDecorLights = [];
    for (const p of (decor.LIGHTS || [])) {
      if (Math.hypot(p.x - ctr.x, p.z - ctr.z) <= R + 12) {
        rawDecorLights.push({ x: p.x, y: Math.max(p.y - 0.15, 0.5), z: p.z, r: 1.0, g: 0.78, b: 0.45, kind: 'streetlamp' });
      }
    }
    if (archTex.archWash && archTex.archWash.n?.value > 0) {
      const arr = archTex.archWash.lights.value;
      for (let i = 0; i < archTex.archWash.n.value; i++) {
        const L = arr[i];
        if (Math.hypot(L.x - ctr.x, L.z - ctr.z) <= R + 12) {
          rawDecorLights.push({ x: L.x, y: L.y + (L.w < 0.5 ? 1.2 : 0), z: L.z, r: 1.0, g: 0.74, b: 0.40, kind: 'wash' });
        }
      }
    }

    const lights = [
      ...cluster(rawDecorLights, 1.5, 32, 220, 0.45),
      ...cluster(lampPts, 1.8, 24, 180, 0.40),
      ...cluster(winPts, 2.5, 24, 95, 0.55),
    ];

    // Bổ sung đèn trong tháp Hải đăng để các tầng trong nhà & buồng đèn sáng ấm
    if (zone === 'lighthouse') {
      const pl = await import('/js/island/lighthouse/plan.js');
      for (const f of pl.FLOORS) {
        const [wx, wz] = pl.toWorld(0, 0);
        lights.push({ x: wx, y: pl.Y0 + f + 2.3, z: wz, r: 1.0, g: 0.80, b: 0.46, kind: 'indoor', energy: 240, radius: 0.55 });
      }
      const [lx, lz] = pl.toWorld(0, 0);
      lights.push({ x: lx, y: pl.Y0 + pl.T.DECK + 1.8, z: lz, r: 1.0, g: 0.88, b: 0.60, kind: 'indoor', energy: 360, radius: 0.7 });
      const [bx, bz] = pl.toWorld(pl.T.R1 + 0.9, 0);
      lights.push({ x: bx, y: pl.Y0 + pl.T.DECK + 1.9, z: bz, r: 1.0, g: 0.86, b: 0.58, kind: 'indoor', energy: 260, radius: 0.6 });
    }

    // Chốt khử trùng lặp tổng & giới hạn 72 nguồn
    const finalLights = [];
    for (const L of lights) {
      if (finalLights.some(q => Math.hypot(q.x - L.x, q.y - L.y, q.z - L.z) < 1.1)) continue;
      finalLights.push({
        x: +L.x.toFixed(3), y: +L.y.toFixed(3), z: +L.z.toFixed(3),
        color: [+Math.min(1, L.r).toFixed(3), +Math.min(1, L.g).toFixed(3), +Math.min(1, L.b).toFixed(3)],
        energy: L.energy, radius: L.radius, kind: L.kind,
      });
      if (finalLights.length >= 72) break;
    }

    const glb = await new GLTFExporter().parseAsync(out, { binary: true });
    let s = ''; const u8 = new Uint8Array(glb);
    for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return {
      glb: btoa(s),
      keys: keys.map(({ key, mesh }, i) => ({ i, key, hash: B.geoHash(mesh.geometry), n: mesh.geometry.attributes.position.count })),
      occ: oi,
      emit: ei,
      lights: finalLights,
      center: [+ctr.x.toFixed(2), +ctr.y.toFixed(2), +ctr.z.toFixed(2)],
    };
  }, { zone, root: Z.root, R });

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${zone}.glb`), Buffer.from(res.glb, 'base64'));
  fs.writeFileSync(path.join(outDir, `${zone}.keys.json`), JSON.stringify({ zone, keys: res.keys }, null, 1));
  fs.writeFileSync(path.join(outDir, `${zone}.lights.json`), JSON.stringify({ zone, center: res.center, lights: res.lights }, null, 1));
  console.log(`✓ xuất ${zone}: ${res.keys.length} lưới (${res.keys.reduce((s, k) => s + k.n, 0)} đỉnh), ${res.occ} che, ${res.emit} phát sáng, ${res.lights.length} đèn → tools/bake/in/${zone}.glb`);
  return res;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const opt = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
  const zone = opt('zone'), Z = ZONES[zone];
  if (!Z) { console.log('Khu nướng được:', Object.keys(ZONES).join(', ')); process.exit(2); }
  const url = (opt('url') || `http://localhost:${process.env.PORT || 3621}`).replace(/\/$/, '');
  const browser = await chromium.launch({ args: launchArgs() });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => console.log('[lỗi trang]', e.message));
  await page.goto(`${url}/?test`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__island && window.__island.player && window.__island.scene && (!window.__island.school || window.__island.school.ready), null, { timeout: 180000, polling: 250 });
  await exportZoneFromPage(page, zone, Z, path.join(ROOT, 'tools/bake/in'), opt('r'));
  await browser.close();
}
