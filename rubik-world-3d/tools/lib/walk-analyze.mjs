// tools/lib/walk-analyze.mjs — phân tích lưới đi bộ (walk-bot.mjs): thành phần liên thông 8 hướng, khoảng cách đi bộ (Dial 10/14),
// cạnh phà/thuyền/tàu (bến ↔ bến), ảnh PNG 2 m/điểm ảnh. Chạy lại riêng: node tools/lib/walk-analyze.mjs <thư-mục-cache> <out> [tag]
import fs from 'fs'; import zlib from 'zlib';
const STEP = 1.1, NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
function png(w, h, rgb) {   // PNG RGB tối giản (zlib)
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
export function analyze(CACHE, OUT, TAG = '', errors = [], t0 = Date.now(), links = null) {
  const M = JSON.parse(fs.readFileSync(`${CACHE}/meta.json`)), { W, H, X0, Z0, WL, A } = M, N = W * H;
  const sb = fs.readFileSync(`${CACHE}/s.bin`), S = new Float32Array(sb.buffer, sb.byteOffset, N), BLK = fs.readFileSync(`${CACHE}/blk.bin`), SEEN = fs.readFileSync(`${CACHE}/seen.bin`);
  const ok = new Uint8Array(N); for (let i = 0; i < N; i++) ok[i] = S[i] > WL - 0.3 && !BLK[i] ? 1 : 0;
  const pass = (i, j, w) => Math.abs(S[j] - S[i]) <= STEP * (w > 10 ? 1.414 : 1);
  // thành phần
  const comp = new Int32Array(N).fill(-1), q = new Int32Array(N), sizes = [];
  for (let s0 = 0; s0 < N; s0++) { if (comp[s0] >= 0 || !ok[s0]) continue; const id = sizes.length; let h = 0, t = 0; q[t++] = s0; comp[s0] = id;
    while (h < t) { const i = q[h++], x = i % W, z = (i / W) | 0;
      for (const [dx, dz, w] of NB) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (comp[j] >= 0 || !ok[j]) continue;
        if (w > 10 && (!ok[z * W + X] || !ok[Z * W + x])) continue; if (!pass(i, j, w)) continue; comp[j] = id; q[t++] = j; } }
    sizes.push(t); }
  const cell = (x, z) => (Math.floor(z) - Z0) * W + Math.floor(x) - X0;
  const snap = (x, z, r) => { let best = null; const cx = Math.floor(x) - X0, cz = Math.floor(z) - Z0;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (comp[j] < 0) continue;
      const sc = Math.log(sizes[comp[j]]) * 3 - Math.hypot(dx, dz) * 0.1; if (!best || sc > best.sc) best = { sc, j, d: Math.hypot(dx, dz) }; }
    return best; };
  // khoảng cách đi bộ từ cổng trường (Dial: chi phí 10 / 14 mỗi ô)
  const dist = new Int32Array(N).fill(-1), sp = snap(A[0].x, A[0].z, A[0].r);
  if (sp) { const buckets = new Map(); const put = (d, i) => { let b = buckets.get(d); if (!b) buckets.set(d, b = []); b.push(i); }; dist[sp.j] = 0; put(0, sp.j); let d = 0, left = 1;
    while (left > 0) { const b = buckets.get(d); if (!b) { d++; continue; } buckets.delete(d);
      for (const i of b) { left--; if (dist[i] !== d) continue; const x = i % W, z = (i / W) | 0;
        for (const [dx, dz, w] of NB) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (comp[j] !== comp[i]) continue;
          if (w > 10 && (comp[z * W + X] !== comp[i] || comp[Z * W + x] !== comp[i])) continue; if (!pass(i, j, w)) continue; const nd = d + w; if (dist[j] < 0 || nd < dist[j]) { dist[j] = nd; put(nd, j); left++; } } }
      d++; } }
  const home = sp ? comp[sp.j] : -2;
  // cạnh phà/thuyền/tàu: nối thành phần (bến ↔ bến)
  const L = (links || M.links || []).map(k => { const a = snap(k.a[0], k.a[1], 13), b = snap(k.b[0], k.b[1], 13); return { ...k, ca: a ? comp[a.j] : -1, cb: b ? comp[b.j] : -1 }; });
  const reach = new Set([home]); for (let changed = true; changed;) { changed = false; for (const k of L) { if (k.ca < 0 || k.cb < 0) continue; if (reach.has(k.ca) !== reach.has(k.cb)) { reach.add(k.ca); reach.add(k.cb); changed = true; } } }
  const rows = A.map(a => { const s = snap(a.x, a.z, a.r); const c = s ? comp[s.j] : -1;
    return { id: a.id, n: a.n, x: a.x, z: a.z, comp: c, walk: c === home && s && dist[s.j] >= 0 ? Math.round(dist[s.j] / 10) : null, ferry: c !== home && reach.has(c), snapD: s ? +s.d.toFixed(1) : null, seen: s ? SEEN[s.j] : 0 }; });
  for (const r of rows) r.ok = r.comp === home && r.comp >= 0;
  // ảnh
  const P = 2, cw = Math.ceil(W / P), ch = Math.ceil(H / P), rgb = Buffer.alloc(cw * ch * 3), pal = [[230, 160, 60], [200, 90, 200], [60, 150, 230], [220, 70, 70], [150, 110, 60], [90, 200, 200]];
  for (let pz = 0; pz < ch; pz++) for (let px = 0; px < cw; px++) { const i = Math.min(H - 1, pz * P) * W + Math.min(W - 1, px * P), o = (pz * cw + px) * 3; let c;
    if (S[i] < WL - 0.3) c = S[i] < -8 ? [24, 70, 110] : [40, 110, 150]; else if (BLK[i]) c = [60, 50, 60]; else if (comp[i] === home) c = [120, 200, 110]; else if (comp[i] >= 0 && reach.has(comp[i])) c = [110, 190, 200]; else if (comp[i] >= 0 && sizes[comp[i]] > 400) c = pal[comp[i] % pal.length]; else c = [170, 165, 150];
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2]; }
  for (const r of rows) { const px = Math.round((r.x - X0) / P), pz = Math.round((r.z - Z0) / P); for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { if (dx * dx + dz * dz > 9) continue; const X = px + dx, Z = pz + dz; if (X < 0 || Z < 0 || X >= cw || Z >= ch) continue; const o = (Z * cw + X) * 3; const c = r.ok ? [255, 255, 255] : r.ferry ? [255, 255, 0] : [255, 0, 0]; rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2]; } }
  fs.writeFileSync(`${OUT}/walk-map${TAG}.png`, png(cw, ch, rgb));
  const big = sizes.map((s, i) => [i, s]).filter(q => q[1] > 2000).sort((a, b) => b[1] - a[1]).slice(0, 21);
  const okN = rows.filter(r => r.ok).length, fN = rows.filter(r => r.ferry).length;
  const report = { at: new Date().toISOString(), ok: okN, ferry: fN, total: rows.length, home, comps: big, links: L, rows, errors: errors.slice(0, 10), sec: ((Date.now() - t0) / 1000) | 0 };
  fs.writeFileSync(`${OUT}/walk-bot${TAG}.json`, JSON.stringify(report, null, 1));
  console.log(`ĐI BỘ từ cổng trường: ${okN}/${rows.length} · thêm ${fN} khu qua phà/thuyền/tàu`);
  for (const r of rows) console.log(`${r.ok ? '✅' : r.ferry ? '⛴️' : '❌'} ${r.n.padEnd(34)} tp ${r.comp} · ${r.walk != null ? r.walk + ' m' : '—'} · lệch ${r.snapD}${r.seen ? '' : ' (chưa quét va chạm)'}`);
  return report;
}
if (process.argv[1] && process.argv[1].endsWith('walk-analyze.mjs')) analyze(process.argv[2], process.argv[3] || process.argv[2], process.argv[4] || '');
