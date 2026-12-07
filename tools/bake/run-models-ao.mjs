// node tools/bake/run-models-ao.mjs [--only=wild/cow.glb,kit/house_city_a.glb] [--samples=512] [--ao-k=0.618] [--max-tri-inc=0.30] [--out-dir=...] [--dry-run]
// Nuong AO vao mau dinh cho tat ca mo hinh .glb trong client/assets/models/** (bo qua 11 mo hinh trang 20261207-000749-* va file 0 luoi).
// - Chay Blender Cycles GPU qua E:\CLAUDE CODE\scripts\gpu-chay.mjs (1 phien Blender duy nhat cho ca lo).
// - Mo hinh co xuong: giu nguyen xuong/clip/khung goc, chi cap nhat COLOR_0 + nen meshopt.
// - Mo hinh tinh: Blender chia nho mat lon <= 30 % tam giac + nuong AO + xuat GLB -> Node nen meshopt.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MODELS_DIR = path.join(ROOT, 'client/assets/models');
const MANIFEST_PATH = path.join(ROOT, 'client/assets/manifest.json');
const BLENDER = process.env.BLENDER || 'E:/Apps/Blender-5.3/blender.exe';
const GPU_CHAY = 'E:/CLAUDE CODE/scripts/gpu-chay.mjs';

// 11 mo hinh trang thuoc viec rieng 20261207-000749-* (bo qua)
export const SKIP_11 = new Set([
  'kit/prop_inner_tube.glb',
  'kit/prop_umbrella_cute.glb',
  'kit/sport_ball_volley.glb',
  'kit/school_chair.glb',
  'kit/school_desk.glb',
  'kit/vehicle_bicycle.glb',
  'kit/music_drums.glb',
  'kit/music_guitar.glb',
  'kit/music_guitar_electric.glb',
  'wild/goat.glb',
  'wild/hen.glb',
]);

const args = process.argv.slice(2);
const opt = (k, d = null) => {
  const f = args.find(a => a.startsWith(`--${k}=`));
  return f ? f.slice(k.length + 3) : d;
};
const has = k => args.includes(`--${k}`);

// Tim goi @gltf-transform & meshoptimizer trong npx cache (hoac node_modules)
function findGltfTransformDir() {
  const local = path.join(ROOT, 'node_modules/@gltf-transform/core');
  if (fs.existsSync(local)) return path.join(ROOT, 'node_modules');
  const npxRoot = path.join(process.env.LOCALAPPDATA || '', 'npm-cache/_npx');
  if (fs.existsSync(npxRoot)) {
    for (const d of fs.readdirSync(npxRoot)) {
      const cand = path.join(npxRoot, d, 'node_modules');
      if (fs.existsSync(path.join(cand, '@gltf-transform/core/dist/index.js')) &&
          fs.existsSync(path.join(cand, 'meshoptimizer/meshopt_encoder.js'))) {
        return cand;
      }
    }
  }
  throw new Error('Khong tim thay @gltf-transform/core + meshoptimizer (chay npx -y @gltf-transform/cli@4 --version truoc)');
}

function readGlbHeader(file) {
  const b = fs.readFileSync(file);
  let off = 12;
  while (off < b.length) {
    const len = b.readUInt32LE(off);
    const type = b.readUInt32LE(off + 4);
    if (type === 0x4e4f534a) {
      const g = JSON.parse(b.slice(off + 8, off + 8 + len).toString('utf8'));
      return {
        bytes: b.length,
        meshes: (g.meshes || []).length,
        rigged: Boolean((g.skins || []).length || (g.animations || []).length),
        webp: (g.extensionsUsed || []).includes('EXT_texture_webp'),
      };
    }
    off += 8 + len;
  }
  return { bytes: b.length, meshes: 0, rigged: false, webp: false };
}

function scanModels() {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.glb')) {
        const rel = path.relative(MODELS_DIR, p).split(path.sep).join('/');
        out.push({ abs: p, rel });
      }
    }
  })(MODELS_DIR);
  return out.sort((a, b) => a.rel.localeCompare(b.rel));
}

function stripOpaqueColorAlpha(doc) {
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const col = prim.getAttribute('COLOR_0');
      if (!col || col.getElementSize() < 4) continue;
      const n = col.getCount(), tmp = [1, 1, 1, 1];
      let hasAlpha = false;
      for (let i = 0; i < n; i++) {
        col.getElement(i, tmp);
        if (tmp[3] < 0.99) { hasAlpha = true; break; }
      }
      if (hasAlpha) continue;
      const out = new Uint8Array(n * 3);
      for (let i = 0; i < n; i++) {
        col.getElement(i, tmp);
        out[i * 3] = Math.max(0, Math.min(255, Math.round(tmp[0] * 255)));
        out[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(tmp[1] * 255)));
        out[i * 3 + 2] = Math.max(0, Math.min(255, Math.round(tmp[2] * 255)));
      }
      const acc = doc.createAccessor().setType('VEC3').setNormalized(true).setArray(out);
      prim.setAttribute('COLOR_0', acc);
      if (col.listParents().length <= 1) col.dispose();
    }
  }
}

function patchRiggedAo(doc, aoData) {
  const entries = aoData.meshes || [];
  if (!entries.length) return { matched: 0, total: 0 };

  const root = doc.getRoot();
  const meshToNodes = new Map();
  for (const node of root.listNodes()) {
    const m = node.getMesh();
    if (!m) continue;
    let list = meshToNodes.get(m);
    if (!list) { list = []; meshToNodes.set(m, list); }
    list.push(node);
  }

  let matched = 0, total = 0;
  const usedEntries = new Set();
  for (const mesh of root.listMeshes()) {
    const prims = mesh.listPrimitives();
    const totalMeshVerts = prims.reduce((s, p) => s + (p.getAttribute('POSITION')?.getCount() || 0), 0);
    const nodes = meshToNodes.get(mesh) || [];
    const nodeNames = new Set(nodes.map(n => n.getName()).filter(Boolean));
    const meshName = mesh.getName();

    // Tim entry khop ten node / ten mesh + dung so dinh
    let entry = entries.find((e, idx) => !usedEntries.has(idx) && e.n_verts === totalMeshVerts && nodeNames.has(e.node));
    if (!entry) entry = entries.find((e, idx) => !usedEntries.has(idx) && e.n_verts === totalMeshVerts && e.mesh === meshName);
    if (!entry) entry = entries.find((e, idx) => !usedEntries.has(idx) && e.n_verts === totalMeshVerts);
    if (!entry) entry = entries.find(e => e.n_verts === totalMeshVerts);
    if (entry) usedEntries.add(entries.indexOf(entry));

    let offset = 0;
    for (const prim of prims) {
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const oldCol = prim.getAttribute('COLOR_0');
      const n = pos.getCount();
      const cTmp = [1, 1, 1, 1];
      let keepAlpha = false;
      if (oldCol && oldCol.getElementSize() >= 4) {
        for (let i = 0; i < n; i++) {
          oldCol.getElement(i, cTmp);
          if (cTmp[3] < 0.99) { keepAlpha = true; break; }
        }
      }
      const stride = keepAlpha ? 4 : 3;
      const out = new Uint8Array(n * stride);
      const canIndex = entry && entry.f && (offset + n <= entry.f.length);
      for (let i = 0; i < n; i++) {
        const f = canIndex ? entry.f[offset + i] : 1.0;
        total++;
        if (canIndex) matched++;
        if (oldCol) {
          oldCol.getElement(i, cTmp);
          if (oldCol.getElementSize() < 4) cTmp[3] = 1;
        } else {
          cTmp[0] = cTmp[1] = cTmp[2] = cTmp[3] = 1;
        }
        out[i * stride] = Math.max(0, Math.min(255, Math.round(cTmp[0] * f * 255)));
        out[i * stride + 1] = Math.max(0, Math.min(255, Math.round(cTmp[1] * f * 255)));
        out[i * stride + 2] = Math.max(0, Math.min(255, Math.round(cTmp[2] * f * 255)));
        if (keepAlpha) out[i * stride + 3] = Math.max(0, Math.min(255, Math.round(cTmp[3] * 255)));
      }
      offset += n;
      const acc = doc.createAccessor().setType(keepAlpha ? 'VEC4' : 'VEC3').setNormalized(true).setArray(out);
      prim.setAttribute('COLOR_0', acc);
    }
  }
  return { matched, total };
}

async function main() {
  const samples = Number(opt('samples', '512'));
  const aoK = Number(opt('ao-k', '0.618'));
  const maxTriInc = Number(opt('max-tri-inc', '0.30'));
  const onlyList = opt('only') ? new Set(opt('only').split(',').map(s => s.trim().replace(/\\/g, '/'))) : null;
  const outDir = opt('out-dir') ? path.resolve(opt('out-dir')) : MODELS_DIR;
  const card = opt('card'); // optional: '1080' or '4060', omit to let gpu-chay auto-balance
  const shardArg = opt('shard');
  let shardIdx = 0, shardTotal = 1;
  if (shardArg) {
    const [a, b] = shardArg.split('/').map(Number);
    if (Number.isInteger(a) && Number.isInteger(b) && b > 1 && a >= 0 && a < b) {
      shardIdx = a; shardTotal = b;
    }
  }

  let manifest = null;
  try { manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')); } catch {}

  const all = scanModels();
  const todo = [];
  const skipped = [];
  let eligibleIdx = 0;
  for (const item of all) {
    if (SKIP_11.has(item.rel)) { skipped.push({ rel: item.rel, why: 'skip_11_white' }); continue; }
    if (onlyList && !onlyList.has(item.rel)) continue;
    const h = readGlbHeader(item.abs);
    if (h.meshes === 0) { skipped.push({ rel: item.rel, why: 'no_meshes' }); continue; }
    if (eligibleIdx++ % shardTotal !== shardIdx) continue;
    const manEntry = manifest?.models?.['models/' + item.rel];
    const maxTrisCap = (manEntry && !manEntry.cu) ? (/house|building|nha|hangar|castle|tower|church|temple|dinh/i.test(item.rel) ? 13000 : 5000) : 0;
    todo.push({ ...item, ...h, maxTrisCap });
  }

  console.log(`Quet ${all.length} .glb -> xu ly: ${todo.length}, bo qua: ${skipped.length}`);
  if (has('dry-run')) {
    for (const s of skipped) console.log(`  skip ${s.rel}: ${s.why}`);
    return;
  }
  if (!todo.length) { console.log('Khong co model nao can xu ly.'); return; }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'model-ao-'));
  const jobs = todo.map((t, i) => {
    const outFile = path.join(outDir, t.rel);
    if (t.rigged) {
      return { in: t.abs, ao_out: path.join(tmpDir, `${i}.ao.json`), subdiv: false, max_tris: t.maxTrisCap };
    }
    return { in: t.abs, out: path.join(tmpDir, `${i}.raw.glb`), subdiv: true, max_tris: t.maxTrisCap };
  });
  const jobsFile = path.join(tmpDir, 'jobs.json');
  const summaryFile = path.join(tmpDir, 'summary.json');
  fs.writeFileSync(jobsFile, JSON.stringify(jobs));

  const gpuArgs = [GPU_CHAY];
  if (card) gpuArgs.push('--card', card);
  gpuArgs.push('--vram', '2', '--ten', `r3d-model-ao-${todo.length}`, '--',
    BLENDER, '-b', '--factory-startup', '--python', path.join(ROOT, 'tools/bake/model_ao.py'),
    '--', `--batch=${jobsFile}`, `--summary=${summaryFile}`,
    `--samples=${samples}`, `--ao-k=${aoK}`, `--max-tri-inc=${maxTriInc}`
  );
  execFileSync(process.execPath, gpuArgs, { stdio: 'inherit' });

  // Tai @gltf-transform + meshoptimizer de nen meshopt va ghep AO vao model co xuong
  const modDir = findGltfTransformDir();
  const { NodeIO } = await import(pathToFileURL(path.join(modDir, '@gltf-transform/core/dist/index.js')).href);
  const { ALL_EXTENSIONS } = await import(pathToFileURL(path.join(modDir, '@gltf-transform/extensions/dist/index.js')).href);
  const { meshopt, prune } = await import(pathToFileURL(path.join(modDir, '@gltf-transform/functions/dist/index.js')).href);
  const { MeshoptDecoder, MeshoptEncoder } = await import(pathToFileURL(path.join(modDir, 'meshoptimizer/index.js')).href);
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

  const summary = JSON.parse(fs.readFileSync(summaryFile, 'utf8'));
  let origBytes = 0, newBytes = 0, okCount = 0, errCount = 0;
  const rows = [];
  for (let i = 0; i < todo.length; i++) {
    const t = todo[i], j = jobs[i], r = summary.results[i];
    if (!r || r.error) {
      errCount++;
      console.error(`Loi Blender ${t.rel}:`, r?.error);
      continue;
    }
    const dst = path.join(outDir, t.rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const doc = await io.read(t.rigged ? t.abs : j.out);
    if (t.rigged) {
      const aoData = JSON.parse(fs.readFileSync(j.ao_out, 'utf8'));
      const mInfo = patchRiggedAo(doc, aoData);
      r.matched = mInfo.matched; r.verts = mInfo.total;
    } else {
      stripOpaqueColorAlpha(doc);
      await doc.transform(prune());
    }
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    await io.write(dst, doc);
    const szAfter = fs.statSync(dst).size;
    origBytes += t.bytes;
    newBytes += szAfter;
    okCount++;
    rows.push({
      rel: t.rel,
      rigged: t.rigged,
      tris_before: r.tris_before,
      tris_after: r.tris_after,
      ao_dist: r.ao_dist,
      ao_mean: r.ao_mean,
      kb_before: +(t.bytes / 1024).toFixed(1),
      kb_after: +(szAfter / 1024).toFixed(1),
      pct_size: +((szAfter - t.bytes) / t.bytes * 100).toFixed(1),
      secs: r.secs,
    });
  }

  const pctTotal = origBytes ? ((newBytes - origBytes) / origBytes * 100).toFixed(2) : '0';
  const reportOut = opt('report-json');
  if (reportOut) {
    fs.writeFileSync(path.resolve(reportOut), JSON.stringify({
      device: summary.device, samples, okCount, errCount,
      origBytes, newBytes, pctTotal: Number(pctTotal), rows,
    }, null, 1));
  }
  console.log(`XONG: ${okCount}/${todo.length} model (${errCount} loi) · ${(origBytes / 1048576).toFixed(2)} MB -> ${(newBytes / 1048576).toFixed(2)} MB (${pctTotal}%)`);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

main().catch(e => { console.error(e); process.exit(1); });
