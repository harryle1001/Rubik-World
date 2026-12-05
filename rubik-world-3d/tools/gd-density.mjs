// tools/gd-density.mjs — MẬT ĐỘ ĐIỂM QUAN TÂM (skill game-design · level-world §2: đi bộ 30–60 s phải gặp thứ gì đó).
// 1) Mở game, gom mọi điểm quan tâm (POI) có toạ độ: cửa/biển mini game, NPC, rương, trứng bí mật, đá quý nhiệm vụ, điểm ngắm thú,
//    biển chỉ đường, địa danh bản đồ, bia đá, lửa trại, chỗ ngồi thiền… → <out>/poi<tag>.json  (bỏ qua nếu có --poi=<file>)
// 2) Đọc lưới đi bộ của walk-bot (cache walk-grid*/), loang nhiều nguồn (Dial 10/14) từ mọi POI → khoảng đi bộ tới POI gần nhất.
// 3) Ô đi được (cùng thành phần với cổng trường) xa > 30 s / 60 s đi bộ (5,5 m/s = 165 / 330 m) = VÙNG TRỐNG → gom cụm, ảnh PNG.
// Chạy: node tools/gd-density.mjs --grid=docs/shots/gd-world/walk-grid-before --out=docs/shots/gd-world [--tag=-before] [--poi=file]
import fs from 'fs'; import zlib from 'zlib';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const GRID = arg('grid'), OUT = arg('out') || 'docs/shots/gd-world', TAG = arg('tag') || '', WALK = 5.5;
// khoảng cách tới POI gần nhất = ½ khoảng giữa 2 lần gặp → ngưỡng nửa: 15 s (gặp mỗi ~30 s) và 30 s (gặp mỗi ~60 s). Biển chỉ đường là dẫn lối, không phải POI.
const HALF = +(arg('half') || 15), EXCL = new Set((arg('exclude') || 'biển chỉ đường').split(','));
let POI;
if (arg('poi')) POI = JSON.parse(fs.readFileSync(arg('poi')));
else {
  const { boot } = await import('./lib/boot.mjs'); const { browser, page } = await boot({ url: arg('url') || undefined });
  await page.waitForTimeout(8000);
  POI = await page.evaluate(() => { const c = __island, P = [];
    const xz = v => { if (!v) return null; if (v.isVector3) return [v.x, v.z]; if (typeof v.x === 'number' && typeof v.z === 'number') return [v.x, v.z]; if (v.position && v.position.isVector3) return [v.position.x, v.position.z]; if (v.pos && v.pos.isVector3) return [v.pos.x, v.pos.z]; if (Array.isArray(v) && typeof v[0] === 'number' && v.length >= 2 && v.length <= 4) return [v[0], v[v.length === 3 ? 2 : 1]]; return null; };
    const add = (cat, arr) => { for (const v of arr || []) { const p = xz(v); if (p && isFinite(p[0]) && isFinite(p[1])) P.push({ cat, x: +p[0].toFixed(1), z: +p[1].toFixed(1), n: (v.n || v.name || v.label || v.id || '') + '' }); } };
    const get = (o, k) => { try { const v = o && o[k]; return typeof v === 'function' ? v() : v; } catch (e) { return null; } };
    add('cửa', get(c.school, 'doors')); add('mini game', c.mgSigns); add('biển chỉ đường', c.waymarkList); add('địa danh', c.mapPlaces);
    add('lửa trại', c.fires); add('cửa hàng', c.townShopDoors); add('cửa lớn', c.townBigDoors); add('bí mật', get(c.eggs, 'spots')); add('khối Rubik ẩn', get(c.eggs, 'cubes'));
    add('rương', get(c.treasure, 'chests')); add('đá quý nhiệm vụ', get(c.quests, 'gems')); add('vùng mới', get(c.regions, 'spots')); add('Học viện', get(c.academy, 'anchors'));
    add('lô đất', get(c.village, 'lots')); add('thiền', get(c.zen, 'seats')); add('điểm ngắm thú', get(c.wild, 'sites')); add('chòi ngắm', get(c.wild, 'hides')); add('bia đá', get(c.destiny, 'steles'));
    add('nhiệm vụ', get(c.gd, 'pois'));   // POI thêm bởi gd-world.js (sau khi sửa)
    return P; });
  await browser.close();
  fs.writeFileSync(`${OUT}/poi${TAG}.json`, JSON.stringify(POI)); if (process.argv.includes('--poi-only')) { console.log('POI', POI.length); process.exit(0); }
}
POI = POI.filter(p => !EXCL.has(p.cat));
const M = JSON.parse(fs.readFileSync(`${GRID}/meta.json`)), { W, H, X0, Z0, WL, A } = M, N = W * H;
const sb = fs.readFileSync(`${GRID}/s.bin`), S = new Float32Array(sb.buffer, sb.byteOffset, N), BLK = fs.readFileSync(`${GRID}/blk.bin`);
const ok = new Uint8Array(N); for (let i = 0; i < N; i++) ok[i] = S[i] > WL - 0.3 && !BLK[i] ? 1 : 0;
const NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
const pass = (i, j, w) => Math.abs(S[j] - S[i]) <= 1.1 * (w > 10 ? 1.414 : 1);
// thành phần của cổng trường (loang từ mốc đầu tiên)
const home = new Uint8Array(N); { const cx = Math.floor(A[0].x) - X0, cz = Math.floor(A[0].z) - Z0; let s0 = -1;
  for (let r = 0; r < 8 && s0 < 0; r++) for (let dz = -r; dz <= r && s0 < 0; dz++) for (let dx = -r; dx <= r; dx++) { const j = (cz + dz) * W + cx + dx; if (ok[j]) { s0 = j; break; } }
  const q = new Int32Array(N); let h = 0, t = 0; q[t++] = s0; home[s0] = 1;
  while (h < t) { const i = q[h++], x = i % W, z = (i / W) | 0; for (const [dx, dz, w] of NB) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (home[j] || !ok[j] || !pass(i, j, w)) continue; if (w > 10 && (!ok[z * W + X] || !ok[Z * W + x])) continue; home[j] = 1; q[t++] = j; } } }
// loang nhiều nguồn từ POI (Dial) — hàm để chạy lại ở chế độ --greedy
const dist = new Int32Array(N);
function flood(P) { dist.fill(-1); const bk = new Map(), put = (d, i) => { let b = bk.get(d); if (!b) bk.set(d, b = []); b.push(i); }; let src = 0;
  for (const p of P) { const cx = Math.floor(p.x) - X0, cz = Math.floor(p.z) - Z0; let best = -1;
    for (let r = 0; r <= 5 && best < 0; r++) for (let dz = -r; dz <= r && best < 0; dz++) for (let dx = -r; dx <= r; dx++) { const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (home[j]) { best = j; break; } }
    if (best >= 0 && dist[best] !== 0) { dist[best] = 0; put(0, best); src++; } }
  for (let d = 0, left = src; left > 0; d++) { const b = bk.get(d); if (!b) continue; bk.delete(d);
    for (const i of b) { left--; if (dist[i] !== d) continue; const x = i % W, z = (i / W) | 0;
      for (const [dx, dz, w] of NB) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (!home[j] || !pass(i, j, w)) continue; if (w > 10 && (!home[z * W + X] || !home[Z * W + x])) continue;
        const nd = d + w; if (dist[j] < 0 || nd < dist[j]) { dist[j] = nd; put(nd, j); left++; } } } } }
flood(POI);
// --greedy=K: đề xuất K vị trí trạm mới (k-center tham lam: đặt tại ô xa POI nhất, loang lại) → <out>/stations<tag>.json
if (arg('greedy')) { const K = +arg('greedy'), lim = WALK * HALF * 10, add = [], P2 = POI.slice(), IN = +(arg('inland') || 8);
  const dry = new Uint8Array(N); for (let i = 0; i < N; i++) { if (!home[i]) continue; const x = i % W, z = (i / W) | 0; let ok2 = 1;   // ô cách nước ≥ IN m (không mép biển, không mặt cầu)
    for (let dz = -IN; dz <= IN && ok2; dz += 2) for (let dx = -IN; dx <= IN; dx += 2) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H || S[Z * W + X] < WL - 0.3) { ok2 = 0; break; } } dry[i] = ok2; }
  for (let k = 0; k < K; k++) { let far = -1; for (let i = 0; i < N; i++) if (dry[i] && dist[i] > lim && (far < 0 || dist[i] > dist[far])) far = i; if (far < 0) break;
    const st = { x: far % W + X0, z: ((far / W) | 0) + Z0, sec: Math.round(dist[far] / 10 / WALK) }; let nb = null; for (const p of POI) { const d = Math.hypot(p.x - st.x, p.z - st.z); if (!nb || d < nb.d) nb = { d, p }; } st.to = [nb.p.x, nb.p.z, nb.p.cat + ':' + nb.p.n];
    add.push(st); P2.push({ cat: 'trạm', x: st.x, z: st.z }); flood(P2); }
  fs.writeFileSync(`${OUT}/stations${TAG}.json`, JSON.stringify(add, null, 1)); console.log('đề xuất trạm:', JSON.stringify(add)); flood(POI); }
const T30 = WALK * HALF * 10, T60 = WALK * HALF * 2 * 10;
let n = 0, n30 = 0, n60 = 0; for (let i = 0; i < N; i++) if (home[i]) { n++; if (dist[i] >= 0 && dist[i] <= T30) n30++; else if (dist[i] >= 0 && dist[i] <= T60) n60++; }
// cụm vùng trống (> 30 s), lấy tâm + điểm xa nhất
const lab = new Int32Array(N).fill(-1), gaps = [];
for (let s0 = 0; s0 < N; s0++) { if (lab[s0] >= 0 || !home[s0] || !(dist[s0] > T30 || dist[s0] < 0)) continue; const id = gaps.length, q = [s0]; lab[s0] = id; let sx = 0, sz = 0, far = s0;
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, z = (i / W) | 0; sx += x; sz += z; if (dist[i] > dist[far]) far = i;
    for (const [dx, dz] of NB) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = Z * W + X; if (lab[j] < 0 && home[j] && (dist[j] > T30 || dist[j] < 0)) { lab[j] = id; q.push(j); } } }
  gaps.push({ id, cells: q.length, cx: Math.round(sx / q.length + X0), cz: Math.round(sz / q.length + Z0), fx: far % W + X0, fz: ((far / W) | 0) + Z0, maxSec: Math.round(dist[far] / 10 / WALK) }); }
gaps.sort((a, b) => b.cells - a.cells);
const near = (x, z) => { let b = null; for (const a of A) { const d = Math.hypot(a.x - x, a.z - z); if (!b || d < b.d) b = { n: a.n, d: Math.round(d) }; } return b; };
for (const g of gaps) g.near = near(g.fx, g.fz);
// ảnh 2 m/điểm ảnh: xanh = ≤ 30 s, vàng = 30–60 s, đỏ = > 60 s, chấm trắng = POI
const P2 = 2, cw = Math.ceil(W / P2), ch = Math.ceil(H / P2), rgb = Buffer.alloc(cw * ch * 3);
for (let pz = 0; pz < ch; pz++) for (let px = 0; px < cw; px++) { const i = Math.min(H - 1, pz * P2) * W + Math.min(W - 1, px * P2), o = (pz * cw + px) * 3; let c;
  if (S[i] < WL - 0.3) c = [40, 110, 150]; else if (!home[i]) c = BLK[i] ? [60, 50, 60] : [150, 145, 135]; else if (dist[i] >= 0 && dist[i] <= T30) c = [110, 195, 105]; else if (dist[i] >= 0 && dist[i] <= T60) c = [235, 200, 70]; else c = [220, 70, 60];
  rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2]; }
for (const p of POI) { const px = Math.round((p.x - X0) / P2), pz = Math.round((p.z - Z0) / P2); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = px + dx, Z = pz + dz; if (X < 0 || Z < 0 || X >= cw || Z >= ch) continue; rgb.fill(255, (Z * cw + X) * 3, (Z * cw + X) * 3 + 3); } }
function png(w, h, rgb) { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const T = []; for (let k = 0; k < 256; k++) { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[k] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }
fs.writeFileSync(`${OUT}/density${TAG}.png`, png(cw, ch, rgb));
const cats = {}; for (const p of POI) cats[p.cat] = (cats[p.cat] || 0) + 1;
const rep = { poi: POI.length, cats, walkCells: n, pct30: +(100 * n30 / n).toFixed(1), pct60: +(100 * (n30 + n60) / n).toFixed(1), gaps: gaps.filter(g => g.cells >= 233).slice(0, 21) };
fs.writeFileSync(`${OUT}/density${TAG}.json`, JSON.stringify(rep, null, 1));
console.log(`POI ${rep.poi} · ô đi bộ ${n} · gặp POI mỗi ≤ ${HALF * 2} s: ${rep.pct30}% · ≤ ${HALF * 4} s: ${rep.pct60}%`); console.log(cats);
for (const g of rep.gaps) console.log(`trống ${g.cells} m² · tâm (${g.cx}, ${g.cz}) · xa nhất (${g.fx}, ${g.fz}) ${g.maxSec} s · gần ${g.near.n} ${g.near.d} m`);
