// tools/ual-strip.mjs — Rút bộ khung xương + vài hoạt ảnh cử chỉ từ Quaternius "Universal Animation Library" 1 & 2 (CC0)
//   → client/assets/models/ual-emotes.glb (chỉ xương, không mesh/ngón tay; kênh hằng còn 2 khung; tên clip thêm tiền tố "U_").
//   Góc xoay lưu int16 chuẩn hoá (glTF lõi cho phép) → nhỏ ½.
// Chạy: node tools/ual-strip.mjs <UAL1_Standard.glb> <UAL2_Standard.glb> [ra=client/assets/models/ual-emotes.glb]
// Nguồn: https://quaternius.com/packs/universalanimationlibrary.html (CC0) — ghi trong client/assets/CREDITS.txt
import fs from 'fs';
const [A1, A2, OUT = 'client/assets/models/ual-emotes.glb'] = process.argv.slice(2);
const KEEP = {
  [A1]: ['Dance_Loop', 'Sitting_Enter', 'Sitting_Idle_Loop', 'Sitting_Exit', 'Interact', 'PickUp_Table', 'Spell_Simple_Shoot', 'Idle_Talking_Loop', 'Crouch_Idle_Loop'],
  [A2]: ['Farm_Watering', 'Farm_PlantSeed', 'Idle_FoldArms_Loop', 'Idle_No_Loop', 'Yes', 'Idle_Rail_Loop', 'Idle_Rail_Call', 'Idle_TalkingPhone_Loop', 'LayToIdle', 'Chest_Open'],
};
const SKIP = /^(index|middle|pinky|ring|thumb)_|_leaf/;   // ngón tay: VRM tự khép ngón bằng code (vrm-hero.js)
const NC = { SCALAR: 1, VEC3: 3, VEC4: 4 };
function open(f) {
  const g = fs.readFileSync(f), jl = g.readUInt32LE(12), J = JSON.parse(g.subarray(20, 20 + jl)), bo = 20 + jl + 8, BIN = g.subarray(bo, bo + g.readUInt32LE(20 + jl));
  const read = ai => { const a = J.accessors[ai], v = J.bufferViews[a.bufferView], n = NC[a.type], st = v.byteStride || n * 4, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = BIN.readFloatLE(o + i * st + k * 4); return out; };
  return { J, read };
}
const S = open(A1);
// nút xương giữ lại (bỏ mesh Mannequin, ngón tay), đánh lại chỉ số
const keepN = S.J.nodes.map((n, i) => !n.mesh && !SKIP.test(n.name)), map = new Map(); S.J.nodes.forEach((n, i) => { if (keepN[i]) map.set(i, map.size); });
const nodes = S.J.nodes.filter((_, i) => keepN[i]).map(n => { const o = { name: n.name }; for (const k of ['rotation', 'translation']) if (n[k]) o[k] = n[k];
  const ch = (n.children || []).filter(c => map.has(c)).map(c => map.get(c)); if (ch.length) o.children = ch; return o; });
const byName = new Map(nodes.map((n, i) => [n.name, i]));
const parts = [], accessors = [], bufferViews = []; let len = 0; const tKey = new Map();
function put(arr, type, mm) {
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); bufferViews.push({ buffer: 0, byteOffset: len, byteLength: b.length }); parts.push(b); len += b.length;
  const a = { bufferView: bufferViews.length - 1, componentType: arr instanceof Int16Array ? 5122 : 5126, normalized: arr instanceof Int16Array || undefined, count: arr.length / NC[type], type }; if (mm) { a.min = [arr[0]]; a.max = [arr[arr.length - 1]]; }
  accessors.push(a); return accessors.length - 1;
}
const times = t => { const k = t.join(','); if (!tKey.has(k)) tKey.set(k, put(t, 'SCALAR', true)); return tKey.get(k); };
const animations = [];
for (const f of [A1, A2]) {
  const G = f === A1 ? S : open(f);
  for (const name of KEEP[f]) {
    const A = G.J.animations.find(a => a.name === name); if (!A) throw new Error('thiếu clip ' + name);
    const samplers = [], channels = [];
    for (const c of A.channels) {
      const nn = G.J.nodes[c.target.node].name, ni = byName.get(nn); if (ni == null || c.target.path === 'scale') continue;
      if (c.target.path === 'translation' && nn !== 'pelvis') continue;   // chỉ hông được dời chỗ
      const sm = A.samplers[c.sampler], t = G.read(sm.input), v = G.read(sm.output), n = c.target.path === 'rotation' ? 4 : 3;
      let flat = true; for (let i = n; i < v.length && flat; i++) if (Math.abs(v[i] - v[i % n]) > 1e-5) flat = false;
      const tt = flat ? new Float32Array([t[0], t[t.length - 1]]) : t, vv = flat ? new Float32Array([...v.subarray(0, n), ...v.subarray(0, n)]) : v;
      samplers.push({ input: times(tt), output: n === 4 ? put(Int16Array.from(vv, x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)), 'VEC4') : put(vv, 'VEC3'), interpolation: 'LINEAR' });
      channels.push({ sampler: samplers.length - 1, target: { node: ni, path: c.target.path } });
    }
    animations.push({ name: 'U_' + name, samplers, channels });
  }
}
const root = nodes.findIndex(n => n.name === 'Armature');
const J = { asset: { version: '2.0', generator: 'ual-strip (Quaternius UAL, CC0)' }, scene: 0, scenes: [{ nodes: [root] }], nodes, animations, accessors, bufferViews, buffers: [{ byteLength: len }] };
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const bin = Buffer.concat(parts), head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const h1 = Buffer.alloc(8); h1.writeUInt32LE(js.length, 0); h1.write('JSON', 4); const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4);
fs.writeFileSync(OUT, Buffer.concat([head, h1, js, h2, bin]));
console.log(OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB', animations.length + ' clip', nodes.length + ' xương');
