// node tools/asset-lint.mjs [--baseline] [--json]
// KIỂM MODEL .glb (GĐ 0, docs/ke-hoach-nang-cap-do-hoa.md mục 3): đọc thẳng GLB (không cần thư viện), đo
//   tam giác (tính cả số lần node dùng lại lưới) · số vật liệu · dung lượng · có texture · chiều cao thật (m, theo biến đổi node)
//   · độ lệch màu vật liệu so với bảng PAL (khoảng cách sRGB 0–441, chỉ vật liệu không texture).
// Lần chạy đầu (chưa có client/assets/manifest.json): ghi mọi model hiện có thành model cũ (cu:true — giữ nguyên, KHÔNG bắt sửa,
//   luật "không vẽ lại"). Về sau: model MỚI phải có mục nguồn trong manifest ({"nguon": "...", "giay_phep": "CC0"}) và đạt ngân sách
//   docs/perf/budget.md — thiếu/vượt → thoát mã 1. --baseline: ghi số đo model mới đã đạt + model cũ đã đổi file vào manifest.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODELS = path.join(ROOT, 'client/assets/models'), MANIFEST = path.join(ROOT, 'client/assets/manifest.json');
const BUDGET = { tris: 5000, trisHouse: 13000, mats: 3, kb: 600, dPal: 60 };   // docs/perf/budget.md (dPal: lệch màu tối đa)
const HOUSE = /house|building|nha|hangar|castle|tower|church|temple|dinh/i;

// ---- bảng màu chuẩn: đọc hex từ sample/palette.js (không import để khỏi kéo style.js/DOM) ----
const palSrc = fs.readFileSync(path.join(ROOT, 'client/js/island/sample/palette.js'), 'utf8');
const PAL = [...palSrc.matchAll(/^\s*(\w+):\s*\['(#[0-9a-fA-F]{6})'/gm)].map(m => ({ name: m[1], rgb: hex(m[2]) }));
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const lin2s = v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
function nearestPal(rgb) { let best = null, d = 1e9; for (const p of PAL) { const e = Math.hypot(rgb[0] - p.rgb[0], rgb[1] - p.rgb[1], rgb[2] - p.rgb[2]); if (e < d) { d = e; best = p.name; } } return [best, d]; }

// ---- đọc GLB ----
function readGlb(file) {
  const b = fs.readFileSync(file); if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('không phải GLB');
  let off = 12, json = null, bin = null;
  while (off < b.length) { const len = b.readUInt32LE(off), type = b.readUInt32LE(off + 4);
    if (type === 0x4e4f534a) json = JSON.parse(b.slice(off + 8, off + 8 + len).toString('utf8')); else if (type === 0x004e4942) bin = b.slice(off + 8, off + 8 + len);
    off += 8 + len; }
  return { json, bin, bytes: b.length };
}
function analyse(file) {
  const { json: g, bin, bytes } = readGlb(file), acc = g.accessors || [];
  const mat4At = (ai, idx) => { const a = acc[ai], bv = g.bufferViews[a.bufferView]; if (!bin || bv.extensions || a.componentType !== 5126) return null;
    const o = (bv.byteOffset || 0) + (a.byteOffset || 0) + idx * 64; return new THREE.Matrix4().fromArray([...Array(16)].map((_, k) => bin.readFloatLE(o + k * 4))); };
  const primTris = m => (g.meshes[m].primitives || []).reduce((s, p) => { const mode = p.mode ?? 4; if (mode !== 4) return s;
    const n = p.indices != null ? acc[p.indices].count : acc[p.attributes.POSITION].count; return s + Math.floor(n / 3); }, 0);
  let tris = 0, skinNoSize = false; const box = new THREE.Box3(), v = new THREE.Vector3(), nodes = g.nodes || [], world = [], parentOf = [];
  nodes.forEach((n, i) => (n.children || []).forEach(c => { parentOf[c] = i; }));
  const local = n => { const L = new THREE.Matrix4(); if (n.matrix) L.fromArray(n.matrix); else L.compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1]))); return L; };
  const W = i => i == null ? new THREE.Matrix4() : world[i] || (world[i] = W(parentOf[i]).clone().multiply(local(nodes[i])));
  // toạ độ nén (KHR_mesh_quantization, normalized): min/max là số nguyên → chia cho giá trị lớn nhất của kiểu
  const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
  const addBox = (p, M) => { const a = acc[p.attributes.POSITION]; if (!a || !a.min) return; const s = a.normalized ? 1 / (NORM[a.componentType] || 1) : 1;
    for (let k = 0; k < 8; k++) { v.set((k & 1 ? a.max[0] : a.min[0]) * s, (k & 2 ? a.max[1] : a.min[1]) * s, (k & 4 ? a.max[2] : a.min[2]) * s).applyMatrix4(M); box.expandByPoint(v); } };
  const used = new Set(); const mark = i => { used.add(i); for (const c of nodes[i].children || []) mark(c); };
  const scene = (g.scenes || [])[g.scene ?? 0]; if (scene) for (const r of scene.nodes || []) mark(r);
  nodes.forEach((n, i) => { if (n.mesh == null || (scene && !used.has(i))) return; tris += primTris(n.mesh);
    // lưới có xương: glTF bỏ biến đổi của node lưới; tư thế gốc = thế giới(khớp đầu) × nghịch đảo tư thế gốc (IBM) của khớp đó
    let M = W(i);
    if (n.skin != null) { const sk = g.skins[n.skin], j0 = sk.joints[0], ibm = sk.inverseBindMatrices != null ? mat4At(sk.inverseBindMatrices, 0) : null;
      if (!ibm) { skinNoSize = true; return; }   // IBM nén meshopt: không đo được khi không giải nén → bỏ chiều cao
      M = W(j0).clone().multiply(ibm); }
    for (const p of g.meshes[n.mesh].primitives || []) addBox(p, M); });
  if (!nodes.length) (g.meshes || []).forEach((_, i) => { tris += primTris(i); });
  const mats = g.materials || [];
  let dPal = 0, tex = (g.textures || []).length > 0;
  for (const m of mats) { const pbr = m.pbrMetallicRoughness || {}; if (pbr.baseColorTexture) continue;
    const f = pbr.baseColorFactor || [1, 1, 1, 1], [, d] = nearestPal(f.slice(0, 3).map(lin2s)); dPal = Math.max(dPal, d); }
  const sz = box.isEmpty() ? [0, 0, 0] : box.getSize(v).toArray();
  return { tris, mats: mats.length, kb: Math.round(bytes / 1024), tex, anim: (g.animations || []).length, skin: (g.skins || []).length > 0,
    h: skinNoSize ? null : +sz[1].toFixed(2), w: skinNoSize ? null : +Math.max(sz[0], sz[2]).toFixed(2), dPal: Math.round(dPal), sz: bytes };
}

// ---- chạy ----
const files = [], derived = [];
(function scan(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) scan(p);
    else if (e.name.endsWith('.glb')) {
      if (/\.(lod[12]|hlod)\.glb$/i.test(e.name)) derived.push(p);
      else files.push(p);
    }
  }
})(MODELS);
const rel = f => path.relative(path.join(ROOT, 'client/assets'), f).split(path.sep).join('/');
const first = !fs.existsSync(MANIFEST);   // lập lần đầu: mọi model hiện có = model cũ (cu:true)
const man = first ? { _ghi_chu: '', models: {} } : JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const baseline = process.argv.includes('--baseline'), asJson = process.argv.includes('--json');
const errs = [], warns = [], rows = {}, derivedRows = {};
for (const f of files) { const k = rel(f); let a; try { a = analyse(f); } catch (e) { errs.push(`${k}: đọc lỗi (${e.message})`); continue; } rows[k] = a;
  const old = man.models[k], isOld = old && old.cu;
  if (first) { man.models[k] = { ...a, cu: true }; continue; }
  if (!isOld) {   // model mới: phải có nguồn CC0 + đạt ngân sách (cả khi chạy --baseline)
    const e0 = errs.length, lim = HOUSE.test(k) ? BUDGET.trisHouse : BUDGET.tris;
    if (!old || !old.nguon) errs.push(`${k}: model mới chưa có nguồn — thêm vào manifest "${k}": {"nguon": "<link>", "giay_phep": "CC0"}`);
    else if (old.giay_phep !== 'CC0') errs.push(`${k}: giấy phép ${old.giay_phep || '(trống)'} — chỉ nhận CC0`);
    if (a.tris > lim) errs.push(`${k}: ${a.tris} tam giác > ${lim}`);
    if (a.mats > BUDGET.mats) errs.push(`${k}: ${a.mats} vật liệu > ${BUDGET.mats}`);
    if (a.kb > BUDGET.kb) errs.push(`${k}: ${a.kb} KB > ${BUDGET.kb} (nén meshopt)`);
    if (!a.tex && a.dPal > BUDGET.dPal) errs.push(`${k}: màu lệch bảng PAL ${a.dPal} > ${BUDGET.dPal} (chạy asset-normalize)`);
    if (baseline && errs.length === e0) man.models[k] = { ...old, ...a, cu: false };
  } else if (old.sz !== a.sz) { if (baseline) man.models[k] = { ...old, ...a }; else warns.push(`${k}: file cũ đã đổi (${old.kb} → ${a.kb} KB) — chạy --baseline nếu cố ý`); }
}
// Kiểm tra mọi file dẫn xuất .lod1.glb, .lod2.glb, .hlod.glb (hợp lệ, dung lượng, số tam giác không vượt gốc/ngân sách)
for (const f of derived) {
  const k = rel(f);
  let a; try { a = analyse(f); } catch (e) { errs.push(`${k}: đọc lỗi (${e.message})`); continue; }
  derivedRows[k] = a;
  if (a.kb > BUDGET.kb) errs.push(`${k}: ${a.kb} KB > ${BUDGET.kb}`);
  if (/\.hlod\.glb$/i.test(k)) {
    if (a.tris > BUDGET.trisHouse) errs.push(`${k}: ${a.tris} tam giác > ${BUDGET.trisHouse}`);
    if (a.mats > BUDGET.mats) errs.push(`${k}: ${a.mats} vật liệu > ${BUDGET.mats}`);
  } else {
    const parent = rows[k.replace(/\.lod[12]\.glb$/i, '.glb')];
    const maxMats = parent ? Math.max(BUDGET.mats, parent.mats) : BUDGET.mats;
    if (a.mats > maxMats) errs.push(`${k}: ${a.mats} vật liệu > ${maxMats}`);
    if (parent && a.tris > parent.tris) errs.push(`${k}: ${a.tris} tam giác > gốc ${parent.tris}`);
    if (!parent && a.tris > BUDGET.trisHouse) errs.push(`${k}: ${a.tris} tam giác > ${BUDGET.trisHouse}`);
  }
}
if (first) man._ghi_chu = 'Sinh bởi tools/asset-lint.mjs. cu:true = model có trước nâng cấp đồ hoạ (giữ nguyên, không bắt sửa). Model mới: thêm "nguon" + "giay_phep": "CC0" rồi chạy --baseline.';
for (const k of Object.keys(man.models)) if (!rows[k] && !errs.some(e => e.startsWith(k))) warns.push(`${k}: có trong manifest nhưng không còn file`);
if (baseline || first) fs.writeFileSync(MANIFEST, JSON.stringify(man, null, 1) + '\n');

const all = Object.values(rows), derAll = Object.values(derivedRows), sum = (arr, fn) => arr.reduce((s, a) => s + fn(a), 0);
const over = all.filter(a => a.tris > BUDGET.trisHouse).length, tex = all.filter(a => a.tex).length, offPal = all.filter(a => !a.tex && a.dPal > BUDGET.dPal).length;
if (asJson) console.log(JSON.stringify({ files: all.length, derived: derAll.length, errs, warns }, null, 1));
else {
  console.log(`asset-lint: ${all.length} model gốc (${Math.round(sum(all, a => a.kb) / 1024)} MB · ${sum(all, a => a.tris).toLocaleString('vi')} tam giác) + ${derAll.length} LOD/HLOD (${Math.round(sum(derAll, a => a.kb) / 1024)} MB · ${sum(derAll, a => a.tris).toLocaleString('vi')} tam giác) · ${tex} có texture · ${offPal} lệch màu PAL > ${BUDGET.dPal} · ${over} > ${BUDGET.trisHouse} tam giác`);
  if (baseline) console.log(`đã ghi ${path.relative(ROOT, MANIFEST)} (${Object.keys(man.models).length} mục)`);
  for (const w of warns.slice(0, 20)) console.log('  ! ' + w);
  for (const e of errs) console.log('  ✗ ' + e);
  if (!errs.length) console.log('  ✓ không có lỗi');
}
process.exit(errs.length ? 1 : 0);
