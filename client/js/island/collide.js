// collide.js — Lưới va chạm CHUNG cho mọi vật tĩnh (cây, ghế đá, cột đèn, hàng rào, sạp, đồ nội thất, tượng, đá…).
// Không cần từng file đăng ký: quét cảnh mỗi φ/2 s, mesh/InstancedMesh nào ĐỨNG YÊN qua 2 lần quét thì "vẽ" các MẶT ĐỨNG
// (pháp tuyến nghiêng > 45°) của nó vào lưới ô 0,25 m (chunk 16 m, nạp dần theo khoảng cách người chơi, gỡ khi vật biến mất/di chuyển).
// Mỗi ô giữ ≤ 2 khoảng độ cao [lo, hi] → biết vật thấp (bước qua), vật treo cao (đi bên dưới), thân cây (chặn) mà tán cây trên đầu không chặn.
// Dùng: player.js (đi/chạy/xe đạp/thú cưỡi), silver-board.js (ván sát đất), camera (không chui vào thân cây/cột).
// Rẻ: tra 3×3–4×4 ô quanh nhân vật, không cấp phát mỗi khung; vẽ lưới chia nhỏ ≤ BUDGET ms/khung, vật gần trước.
import * as THREE from 'three';
import { CFG } from './config.js';
import { isOutlineMat } from './style.js';
import { S, TOWN_Y, to3, lagoonDist } from './layout.js';
import { POND, LAKE, LOTUS } from './data/map.js';

export const CS = 0.25;                 // cạnh ô (m)
const CN = 64, CM = CS * CN, Q = 32;    // ô/chunk · cạnh chunk (16 m) · lượng tử độ cao 1/32 m (Int16)
export const LOW = 0.3, HEAD = 1.4;     // vật/mép cao ≤ 0,3 m trên chân (cỏ, hoa, nấm, gờ thấp): bước qua · đáy vật cao hơn đầu 1,4 m: đi dưới
const GAP = 1.7 * Q, SCAN = 0.809, BUDGET = CFG.isMobile ? 0.25 : 0.5;   // ms/khung cho việc nền (lập chỉ mục, vẽ chunk)
// nature-*: cây/đá/bụi của terrain.js đổi bản sao theo khoảng cách người chơi → đã có collider tròn riêng (terrain.js), không quét
// person-*: người (NPC) đứng/ngồi yên vẫn là vật động — không đăng ký
const SKIP_NAME = /^(ground|seafloor|ocean|sky|nature-|person)|water|grass|flower|fern|reed|vine|ivy|moss|kelp|seaweed/i, EMPTY_LO = 32767, EMPTY_HI = -32768;
const ck = (ci, cj) => (ci + 32768) * 65536 + (cj + 32768);

export function createCollide(ctx) {
  const chunks = new Map(), dirty = new Set(), byKey = new Map(), src = new Map(), dead = new WeakSet(), local = new WeakMap();
  let scanId = 0, clipKey = -1, lastKey = -1, lastCh = null;
  const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), stack = [];

  // ---------- ghi 1 đoạn độ cao vào ô (x, z) ----------
  function mark(x, z, y0, y1) {
    const ci = Math.floor(x / CS), cj = Math.floor(z / CS), key = ck(ci >> 6, cj >> 6);
    if (key !== clipKey) return;
    if (key !== lastKey) { lastKey = key; lastCh = chunks.get(key); } const ch = lastCh; if (!ch) return;
    const a = ch.a, i = (((cj & 63) << 6) | (ci & 63)) << 2;
    let lo = Math.floor((y0 - ch.y0) * Q), hi = Math.ceil((y1 - ch.y0) * Q);   // độ cao TƯƠNG ĐỐI gốc chunk (Int16 1/32 m chỉ ±1000 m — nội thất Học viện ở ~1600 m)
    lo = lo < -32000 ? -32000 : lo > 32000 ? 32000 : lo; hi = hi < -32000 ? -32000 : hi > 32000 ? 32000 : hi;
    if (a[i] > a[i + 1]) { a[i] = lo; a[i + 1] = hi; ch.n++; return; }
    if (lo <= a[i + 1] + GAP && hi >= a[i] - GAP) { if (lo < a[i]) a[i] = lo; if (hi > a[i + 1]) a[i + 1] = hi; return; }
    if (a[i + 2] > a[i + 3]) { a[i + 2] = lo; a[i + 3] = hi; return; }
    if (lo <= a[i + 3] + GAP && hi >= a[i + 2] - GAP) { if (lo < a[i + 2]) a[i + 2] = lo; if (hi > a[i + 3]) a[i + 3] = hi; return; }
    // đầy 2 khoảng mà gặp dải thứ 3 cách xa (nhà nhiều tầng, nội thất trên cao trùng chỗ lâu đài bên dưới, dây đèn treo…):
    // giữ 2 dải GẦN CHÂN NGƯỜI CHƠI nhất (ry = độ cao lúc dựng chunk), bỏ dải xa nhất; người lên/xuống xa → dựng lại chunk (ch.ov)
    ch.ov = true; const ry = ch.ry, dn = lo > ry ? lo - ry : ry > hi ? ry - hi : 0, d0 = a[i] > ry ? a[i] - ry : ry > a[i + 1] ? ry - a[i + 1] : 0, d1 = a[i + 2] > ry ? a[i + 2] - ry : ry > a[i + 3] ? ry - a[i + 3] : 0;
    if (dn >= d0 && dn >= d1) return; const j = d0 >= d1 ? i : i + 2; a[j] = lo; a[j + 1] = hi;
  }
  // cạnh tam giác chiếu xuống mặt phẳng ngang, mỗi bước ≤ ½ ô; mỗi bước ghi khoảng độ cao cạnh đi qua
  function edge(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / (CS * 0.5)));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, y0 = ay + dy * k / n, y1 = ay + dy * (k + 1) / n; mark(ax + dx * t, az + dz * t, y0 < y1 ? y0 : y1, y0 < y1 ? y1 : y0); }
  }
  function tri(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l2 = nx * nx + ny * ny + nz * nz;
    if (l2 < 1e-12 || ny * ny > 0.5 * l2) return;   // mặt gần nằm ngang (sàn, mặt ghế, tán phẳng): không chặn
    const y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy); if (y1 - y0 < 0.03) return;
    { const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz), ci = Math.floor(clipKey / 65536) - 32768, cj = clipKey % 65536 - 32768;
      if (x1 < ci * CM - CS || x0 > (ci + 1) * CM + CS || z1 < cj * CM - CS || z0 > (cj + 1) * CM + CS) return; }
    edge(ax, ay, az, bx, by, bz); edge(bx, by, bz, cx, cy, cz); edge(cx, cy, cz, ax, ay, az);
  }
  // tam giác mặt đứng của 1 geometry (toạ độ cục bộ) — chỉ cho InstancedMesh (geometry nhỏ, dùng chung mọi bản sao)
  function localTris(g) {
    let L = local.get(g); if (L) return L;
    const p = g.attributes.position, ix = g.index, n = ((ix ? ix.count : p.count) / 3) | 0, out = [];
    for (let t = 0; t < n; t++) {
      const a = ix ? ix.getX(t * 3) : t * 3, b = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, c = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
      const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a), bx = p.getX(b), by = p.getY(b), bz = p.getZ(b), cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c);
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l2 = nx * nx + ny * ny + nz * nz;
      if (l2 < 1e-14 || ny * ny > 0.7 * l2) continue;
      out.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    }
    L = new Float32Array(out); local.set(g, L); return L;
  }
  // ---------- 1 nguồn = 1 Mesh hoặc 1 InstancedMesh ----------
  // lập chỉ mục 1 lần: chunk → danh sách tam giác (Mesh) / bản sao (InstancedMesh) chạm chunk đó; vẽ thật chỉ khi chunk được nạp
  const V = new Float32Array(9);
  function vert(p, e, i, k) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); V[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; V[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
  function loadTri(g, e, t) { const ix = g.index, p = g.attributes.position; for (let k = 0; k < 3; k++) vert(p, e, ix ? ix.getX(t * 3 + k) : t * 3 + k, k * 3); }
  function addB(s, key, v) { let b = s.b.get(key); if (!b) { s.b.set(key, b = []); let S = byKey.get(key); if (!S) byKey.set(key, S = new Set()); S.add(s); } b.push(v); }
  function indexStep(s, until) {   // trả true khi xong
    const o = s.o, g = o.geometry;
    if (o.isInstancedMesh) {
      const bb = g.boundingBox, hy = bb.max.y - bb.min.y, r0 = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2;
      if (!localTris(g).length) return true;
      for (; s.ti < o.count; s.ti++) {
        o.getMatrixAt(s.ti, _m); _w.multiplyMatrices(o.matrixWorld, _m); const e = _w.elements, sy = Math.hypot(e[4], e[5], e[6]), sx = Math.hypot(e[0], e[1], e[2]);
        if (hy * sy < LOW * 0.75) continue;   // cỏ, hoa, nấm nhỏ: đi qua
        const x = e[0] * cx + e[8] * cz + e[12], z = e[2] * cx + e[10] * cz + e[14], r = r0 * sx + CS;
        for (let i = Math.floor((x - r) / CM); i <= Math.floor((x + r) / CM); i++) for (let j = Math.floor((z - r) / CM); j <= Math.floor((z + r) / CM); j++) addB(s, ck(i, j), s.ti);
        if ((s.ti & 31) === 31 && performance.now() > until) { s.ti++; return false; }
      }
      return true;
    }
    const e = o.matrixWorld.elements, n = (((g.index ? g.index.count : g.attributes.position.count) / 3) | 0);
    for (; s.ti < n; s.ti++) {
      loadTri(g, e, s.ti);
      const ux = V[3] - V[0], uy = V[4] - V[1], uz = V[5] - V[2], vx = V[6] - V[0], vy = V[7] - V[1], vz = V[8] - V[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l2 = nx * nx + ny * ny + nz * nz;
      if (l2 < 1e-12 || ny * ny > 0.5 * l2 || Math.max(V[1], V[4], V[7]) - Math.min(V[1], V[4], V[7]) < 0.03) continue;
      const x0 = Math.min(V[0], V[3], V[6]) - CS, x1 = Math.max(V[0], V[3], V[6]) + CS, z0 = Math.min(V[2], V[5], V[8]) - CS, z1 = Math.max(V[2], V[5], V[8]) + CS;
      for (let i = Math.floor(x0 / CM); i <= Math.floor(x1 / CM); i++) for (let j = Math.floor(z0 / CM); j <= Math.floor(z1 / CM); j++) addB(s, ck(i, j), s.ti);
      if ((s.ti & 255) === 255 && performance.now() > until) { s.ti++; return false; }
    }
    return true;
  }
  // vẽ phần của nguồn s nằm trong chunk key (job.p: vị trí trong danh sách)
  function rasterStep(jb, until) {
    const s = jb.s, o = s.o, g = o.geometry, list = s.b.get(jb.key); if (!list) return true;
    clipKey = jb.key; lastKey = -1;
    if (o.isInstancedMesh) {
      const L = localTris(g), nT = L.length;
      for (; jb.p < list.length; jb.p++) {
        o.getMatrixAt(list[jb.p], _m); _w.multiplyMatrices(o.matrixWorld, _m); const e = _w.elements;
        for (let b = 0; b < nT; b += 9) {
          for (let k = 0; k < 9; k += 3) { const x = L[b + k], y = L[b + k + 1], z = L[b + k + 2]; V[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; V[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
          tri(V[0], V[1], V[2], V[3], V[4], V[5], V[6], V[7], V[8]);
        }
        if (performance.now() > until) { jb.p++; clipKey = -1; return false; }
      }
    } else {
      const e = o.matrixWorld.elements;
      for (; jb.p < list.length; jb.p++) {
        loadTri(g, e, list[jb.p]); tri(V[0], V[1], V[2], V[3], V[4], V[5], V[6], V[7], V[8]);
        if ((jb.p & 127) === 127 && performance.now() > until) { jb.p++; clipKey = -1; return false; }
      }
    }
    clipKey = -1; return true;
  }

  // ---------- quét cảnh: tìm mesh tĩnh mới, gỡ mesh đã mất/di chuyển ----------
  const solid = m => m && m.visible !== false && !isOutlineMat(m) && !(m.transparent && (m.depthWrite === false || m.opacity < 0.6));
  const sig = o => { const e = o.matrixWorld.elements; return e[0] * 3.1 + e[2] * 5.3 + e[5] * 7.7 + e[12] * 11.3 + e[13] * 13.1 + e[14] * 17.9 + (o.isInstancedMesh ? o.instanceMatrix.version * 19.7 + o.count * 23.3 : 0); };
  function unregister(s) {
    for (const key of s.b.keys()) { const S = byKey.get(key); if (S) { S.delete(s); if (!S.size) byKey.delete(key); } if (chunks.has(key)) { dirty.add(key); invalidateNavChunk(key); } }
    s.b.clear(); s.state = 0; s.ti = 0;
  }
  // InstancedMesh: khoảng cách tới bản sao gần nhất (mesh rải khắp đảo không còn chen trước vật ngay cạnh người chơi)
  function instD(o, e, P) { const a = o.instanceMatrix.array, n = o.count; let m = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(e[12] + a[i * 16 + 12] - P.x, e[14] + a[i * 16 + 14] - P.z); if (d < m) m = d; } return Math.max(0, m - 3); }
  // vật mới xuất hiện trong 60 m quanh người chơi (InstancedMesh rải rộng: luôn tính là gần)
  const _bs = new THREE.Sphere();
  function nearNew(o) { const P = ctx.player && ctx.player.pos; if (!P || o.isInstancedMesh) return true; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    _bs.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return Math.hypot(_bs.center.x - P.x, _bs.center.z - P.z) - _bs.radius < 60; }
  function scan() {
    scanId++; const skipRoot = ctx.player && ctx.player.root;
    stack.length = 0; stack.push(ctx.scene);
    while (stack.length) {
      const o = stack.pop();
      if (!o.visible || o === skipRoot || o.isBone || o.isSkinnedMesh || o.userData.outline || o.userData.noCollide || dead.has(o) || SKIP_NAME.test(o.name)) continue;
      for (let i = 0; i < o.children.length; i++) stack.push(o.children[i]);
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || (Array.isArray(o.material) ? !o.material.every(solid) : !solid(o.material))) continue;
      if (o.isInstancedMesh && o.count === 0) continue;
      let s = src.get(o); const sg = sig(o);
      if (!s) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); src.set(o, s = { o, sg, seen: scanId, state: 0, moves: 0, b: new Map(), ti: 0 });
        if (nearNew(o)) { s.state = 1; pending.push(s); }   // vật mới gần người chơi: đăng ký NGAY (không chờ lần quét 2) — vật động sẽ tự bị gỡ khi đổi chỗ
        continue; }
      s.seen = scanId; if (s.hid) { s.hid = false; if (s.sg === sg) { s.state = 1; s.ti = 0; pending.push(s); continue; } }   // hiện lại, không đổi chỗ: đăng ký ngay
      if (s.sg !== sg) {   // vừa di chuyển / đổi bản sao (cây nạp theo ô đất…): gỡ rồi đăng ký lại; đổi ở 3 lần quét LIÊN TIẾP → vật động (người, xe, thuyền, chim…) bỏ hẳn
        s.sg = sg; if (s.state) unregister(s); if (++s.moves >= 3) { dead.add(o); src.delete(o); } continue;
      }
      s.moves = 0;
      if (s.state === 0) { s.state = 1; s.ti = 0; pending.push(s); }   // đứng yên qua 2 lần quét → lập chỉ mục
    }
    for (const s of src.values()) if (s.seen !== scanId && !s.hid) { if (s.state) unregister(s); s.hid = true; }   // bị ẩn: gỡ, nhớ chỗ (hiện lại đăng ký ngay) · đã gỡ khỏi cảnh: quên
    for (const s of src.values()) if (s.hid) { let r = s.o; while (r.parent) r = r.parent; if (r !== ctx.scene) src.delete(s.o); }   // nhóm đã rời cảnh (vùng xa gỡ ra): quên hẳn
    { let k = 0; for (const s of pending) if (s.state === 1 && src.get(s.o) === s) pending[k++] = s; pending.length = k; }   // hàng chờ: bỏ nguồn đã gỡ/ẩn (không giữ tham chiếu tới khu đã dỡ)
    // nguồn chờ lập chỉ mục: gần người chơi trước
    const P = ctx.player && ctx.player.pos;
    if (P && pending.length) { for (const q of pending) { const e = q.o.matrixWorld.elements, g = q.o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      q.d = q.o.isInstancedMesh ? instD(q.o, e, P) : Math.max(0, Math.hypot(e[12] + g.boundingSphere.center.x - P.x, e[14] + g.boundingSphere.center.z - P.z) - g.boundingSphere.radius * Math.hypot(e[0], e[1], e[2])); }
      pending.sort((a, b) => a.d - b.d); }
  }
  // nạp chunk trong BUILD m quanh người chơi (gần trước), bỏ chunk xa hơn DROP m
  const BUILD = 40, DROP = 72, want = [];
  function plan() {
    const P = ctx.player && ctx.player.pos; if (!P) return;
    for (const [key, ch] of chunks) { const i = Math.floor(key / 65536) - 32768, j = key % 65536 - 32768; if (Math.hypot((i + 0.5) * CM - P.x, (j + 0.5) * CM - P.z) > DROP) { chunks.delete(key); dirty.delete(key); if (ch === lastCh) { lastKey = -1; lastCh = null; } } }
    for (const [key, ch] of chunks) if ((ch.ov && Math.abs((P.y - ch.y0) * Q - ch.ry) > 6 * Q) || Math.abs(P.y - ch.y0) > 600) dirty.add(key);   // chunk đầy 3 dải: người lên/xuống > 6 m → dựng lại theo độ cao mới
    want.length = 0; const r = Math.ceil(BUILD / CM), pi = Math.floor(P.x / CM), pj = Math.floor(P.z / CM);
    for (let i = pi - r; i <= pi + r; i++) for (let j = pj - r; j <= pj + r; j++) {
      const key = ck(i, j), d = Math.hypot(Math.max(0, Math.abs((i + 0.5) * CM - P.x) - CM / 2), Math.max(0, Math.abs((j + 0.5) * CM - P.z) - CM / 2));
      if (d <= BUILD && (!chunks.has(key) || dirty.has(key))) want.push(Math.floor(d * 16) * 1e10 + key);
    }
    want.sort((a, b) => a - b);
  }
  let bjob = null, navColVer = 0; const pending = [];
  function newChunk(key) { const a = new Int16Array(CN * CN * 4); for (let i = 0; i < a.length; i += 2) { a[i] = EMPTY_LO; a[i + 1] = EMPTY_HI; } const y0 = Math.round((ctx.player && ctx.player.pos.y) || 0), ch = { a, n: 0, ov: false, y0, ry: (((ctx.player && ctx.player.pos.y) || 0) - y0) * Q }; chunks.set(key, ch); if (key === lastKey) lastCh = ch; return ch; }
  function work(budget) {
    const until = performance.now() + budget;
    while (performance.now() < until) {
      if (bjob) {   // đang nạp 1 chunk: vẽ lần lượt các nguồn chạm chunk
        if (bjob.i >= bjob.list.length) { invalidateNavChunk(bjob.key); bjob = null; continue; }
        const jb = bjob.list[bjob.i]; if (jb.s.state !== 2 || rasterStep(jb, until)) bjob.i++;
        continue;
      }
      const w0 = want.length ? want[0] : -1, wNew = w0 >= 0 && w0 < 24 * 16 * 1e10 && !chunks.has(w0 % 1e10);   // chunk cạnh người chơi CHƯA dựng lần nào → dựng trước nguồn ở xa
      if (pending.length && !(wNew && pending[0].d > 8)) {   // nguồn mới: lập chỉ mục; chunk đã nạp mà nguồn chạm tới → đánh dấu dựng lại
        const s = pending[0]; if (s.state !== 1) { pending.shift(); continue; }
        if (indexStep(s, until)) { s.state = 2; pending.shift(); for (const key of s.b.keys()) if (chunks.has(key)) dirty.add(key); }
        continue;
      }
      let key = -1; while (want.length) { const w = want.shift(), k = w % 1e10; if (!chunks.has(k) || dirty.has(k)) { key = k; break; } }
      if (key < 0) return;
      dirty.delete(key); newChunk(key);
      const S = byKey.get(key); bjob = { key, i: 0, list: S ? [...S].filter(s => s.state === 2).map(s => ({ s, key, p: 0 })) : [] };
    }
  }
  // ---------- tra cứu ----------
  let CB = 0;   // gốc độ cao của chunk vừa tra (cellAt) — cellBlocks/camClear trừ đi
  const cellAt = (ci, cj) => { const ch = chunks.get(ck(ci >> 6, cj >> 6)); if (!ch || !ch.n) return null; CB = ch.y0; return ch.a; };
  const idx = (ci, cj) => (((cj & 63) << 6) | (ci & 63)) << 2;
  // ô (ci, cj) có chặn thân người đứng ở chân y, nền đích g không? (vật thấp ≤ LOW trên nền: bước qua; đáy cao hơn đầu: đi dưới)
  function cellBlocks(a, i, y, g) {
    y -= CB; g -= CB;
    const base = (y > g ? y : g) * Q + LOW * Q, head = (y + HEAD) * Q, thin = LOW * Q, top = base + LOW * Q;   // tấm mỏng (lát lối, gờ, bậc ≤ 0,3 m dày) cao hơn chân ≤ 0,6 m → bước qua
    return (a[i] <= a[i + 1] && a[i + 1] > base && a[i] < head && !(a[i + 1] - a[i] <= thin && a[i + 1] <= top)) || (a[i + 2] <= a[i + 3] && a[i + 3] > base && a[i + 2] < head && !(a[i + 3] - a[i + 2] <= thin && a[i + 3] <= top));
  }
  const out = { x: 0, z: 0, hit: false };
  // đẩy vòng tròn bán kính R (tâm nx, nz) ra khỏi các ô chặn; ô đã chồng lên vị trí cũ (ox, oz) thì bỏ qua (vừa lên/xuống xe, dịch chuyển: tự thoát ra được)
  function resolve(ox, oz, nx, nz, y, R, gAt) {
    out.hit = false; let g = null;
    for (let pass = 0; pass < 4; pass++) {
      const i0 = Math.floor((nx - R) / CS), i1 = Math.floor((nx + R) / CS), j0 = Math.floor((nz - R) / CS), j1 = Math.floor((nz + R) / CS); let moved = false, pen = 0;
      for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) {
        const a = cellAt(ci, cj); if (!a) continue; const i = idx(ci, cj); if (a[i] > a[i + 1] && a[i + 2] > a[i + 3]) continue;
        const x0 = ci * CS, z0 = cj * CS, qx = nx < x0 ? x0 : nx > x0 + CS ? x0 + CS : nx, qz = nz < z0 ? z0 : nz > z0 + CS ? z0 + CS : nz;
        let dx = nx - qx, dz = nz - qz, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        if (g === null) g = gAt ? gAt(nx, nz, y) : y;
        if (!cellBlocks(a, i, y, g)) continue;
        if (gAt) { const gc = Math.max(gAt(x0 + CS / 2, z0 + CS / 2, y), gAt(x0 - 0.2, z0 - 0.2, y), gAt(x0 + CS + 0.2, z0 - 0.2, y), gAt(x0 - 0.2, z0 + CS + 0.2, y), gAt(x0 + CS + 0.2, z0 + CS + 0.2, y)); if (gc > g && gc <= y + 1.1 && !cellBlocks(a, i, y, gc)) continue; }   // chỉ bậc với tới (≤ 1,1 m trên chân); mặt đỡ cao hơn = tường (vách tháp hải đăng)   // ô ở mép bậc (tháp xoắn, cầu thang): mặt đỡ cao nhất trong ô ± 0,2 m — mép bậc ≤ 0,3 m trên mặt đó thì bước lên, không chặn
        // vị trí cũ đã chồng ô (vừa lên/xuống xe, dịch chuyển, ô mới nạp): không cho lún sâu thêm, đi ra thì được
        const px = ox < x0 ? x0 : ox > x0 + CS ? x0 + CS : ox, pz = oz < z0 ? z0 : oz > z0 + CS ? z0 + CS : oz, dO = Math.sqrt((ox - px) ** 2 + (oz - pz) ** 2), Rc = dO + 0.02 < R ? dO + 0.02 : R;   // đã lấn: mỗi bước đẩy ra thêm ≤ 2 cm (tự thoát êm)
        let d = Math.sqrt(d2); if (d >= Rc - 1e-4) continue;
        if (d < 1e-5) { if (Rc < 1e-3) continue; dx = ox - (x0 + CS / 2); dz = oz - (z0 + CS / 2); d = Math.hypot(dx, dz); if (d < 1e-4) { dx = nx - ox; dz = nz - oz; d = -Math.hypot(dx, dz) || 1; } d2 = 0; }   // tâm đã lọt vào ô (ô vừa nạp): đẩy về phía VỊ TRÍ CŨ — không đẩy xuyên ra sau tường
        if (Rc - d > pen) pen = Rc - d; const k = d2 ? (Rc - d) / d : (Rc + CS) / d; nx += dx * k; nz += dz * k; out.hit = moved = true; if (out.dbg) out.dbg.push([ci, cj, a[i] / Q + CB, a[i + 1] / Q + CB, a[i + 2] / Q + CB, a[i + 3] / Q + CB, pass]);   // gỡ lỗi: ô đã đẩy (đặt out.dbg = [])
      }
      if (!moved) break;
      if (pass === 3 && pen > 0.03) { nx = ox; nz = oz; }   // sau 4 lượt vẫn bị 2 phía ép > 3 cm: khe hẹp hơn thân người — đứng lại chỗ cũ (lấn ≤ 3 cm ở cửa hẹp: cho đi, không khựng)
    }
    out.x = nx; out.z = nz; return out;
  }
  // chặn tại điểm (x, z) với chân y? (NPC, ván bay…)
  function blocked(x, z, y, g = y) { const ci = Math.floor(x / CS), cj = Math.floor(z / CS), a = cellAt(ci, cj); return !!a && cellBlocks(a, idx(ci, cj), y, g); }
  function blockedCircle(x, z, y, r = 0.28) {
    if (blocked(x, z, y, y)) return true;
    if (r <= 0) return false;
    return blocked(x + r, z, y, y) || blocked(x - r, z, y, y) || blocked(x, z + r, y, y) || blocked(x, z - r, y, y);
  }
  // camera: đi dọc tia điểm nhìn → camera, gặp ô có vật đứng chạm xuống gần điểm nhìn (thân cây, cột, tường) → trả khoảng cách an toàn
  function camClear(px, py, pz, dx, dy, dz, dist) {
    for (let t = 0.75; t < dist; t += CS * 0.75) {
      const x = px + dx * t, y = py + dy * t, z = pz + dz * t, ci = Math.floor(x / CS), cj = Math.floor(z / CS), a = cellAt(ci, cj); if (!a) continue;
      const i = idx(ci, cj), yq = (y - CB) * Q, lim = (py + 0.5 - CB) * Q, m = 0.2 * Q;
      if ((a[i] <= a[i + 1] && a[i] < lim && yq > a[i] - m && yq < a[i + 1] + m) || (a[i + 2] <= a[i + 3] && a[i + 2] < lim && yq > a[i + 2] - m && yq < a[i + 3] + m)) return Math.max(0.5, t - 0.35);
    }
    return dist;
  }
  let nextScan = 0, nextPlan = 0, lastU = 0, wasUp = false, boost = 0, lx = 1e9, lz = 1e9;
  // làm nóng ĐỒNG BỘ quanh người chơi (vừa vào game / dịch chuyển xa): quét + lập chỉ mục vật gần + dựng các chunk trong 40 m ngay trong khung này
  function warm(ms) {
    const until = performance.now() + ms; scan(); plan();
    while (performance.now() < until && (bjob || want.length || (pending.length && pending[0].d < 24))) work(until - performance.now());
    nextPlan = 0;
  }
  function update() {   // theo đồng hồ thật (không theo dt bị kẹp khi khung chậm)
    const now = performance.now(), el = lastU ? now - lastU : 16.7; lastU = now;
    const pl = ctx.player; if (ctx.high && pl && pl.vehicle && pl.vehicle.fly && pl.pos.y - Math.max(ctx.terrain.heightAt(pl.pos.x, pl.pos.z), ctx.groundExtra ? ctx.groundExtra(pl.pos.x, pl.pos.z, pl.pos.y) : -99) > 21) { wasUp = true; return; }   // bay cao (máy bay, chổi, tàu lượn): không đi bộ → nghỉ quét/lập chỉ mục (bay nhanh dựng chunk liên tục, vô ích)
    if (wasUp) { wasUp = false; nextScan = Math.min(nextScan, now); }   // hạ thấp: quét ngay
    // vừa vào game / dịch chuyển > 12 m trong 1 khung: làm nóng ngay (≤ 150 ms điện thoại, 250 ms máy tính — 1 lần lúc dịch chuyển, thường có màn mờ che), rồi 3 s quét dày + ngân sách ×4 (khu vừa dựng xong cũng kịp chặn)
    const P = pl && pl.pos; if (P) { if (Math.abs(P.x - lx) + Math.abs(P.z - lz) > 12) { warm(lastU && lx < 1e8 ? (CFG.isMobile ? 150 : 250) : (CFG.isMobile ? 400 : 600)); boost = now + 3000; nextScan = now + 200; } lx = P.x; lz = P.z; }
    // KHẨN: ô lưới quanh chân (± 2 m) chưa dựng/đang chờ dựng lại, hoặc vật trong 6 m chưa lập chỉ mục → làm ngay trong khung này (không đợi việc nền)
    if (P) { let urgent = pending.length > 0 && pending[0].state === 1 && pending[0].d < 6; for (let dx = -2; dx <= 2 && !urgent; dx += 2) for (let dz = -2; dz <= 2 && !urgent; dz += 2) { const k = ck(Math.floor((P.x + dx) / CM), Math.floor((P.z + dz) / CM)); if (!chunks.has(k) || dirty.has(k)) urgent = true; }
      if (urgent) { plan(); nextPlan = now + 100; work(CFG.isMobile ? 20 : 30); return; } }
    const hot = now < boost;
    if (now >= nextScan) { nextScan = now + (hot ? 200 : nextScan ? SCAN * 1000 : 500); scan(); return; }
    if (now >= nextPlan) { nextPlan = now + (hot ? 100 : 250); plan(); }
    work(BUDGET * Math.min(8, Math.max(1, el / 16.7)) * (hot ? 4 : pending.length > 55 ? 3 : 1));   // máy chậm (khung dài): giữ cùng tỉ lệ ≈ 1,5 % thời gian; hàng chờ dài (vừa vào game/vùng mới) ×3 → vật kịp chặn, không đi xuyên
  }
  const stats = () => { let n = 0, q = 0, idx = 0; for (const s of src.values()) { if (s.state === 2) n++; else if (s.state === 1) q++; for (const b of s.b.values()) idx += b.length; } return { chunks: chunks.size, sources: n, queued: q, idx, want: want.length, kb: chunks.size * CN * CN * 8 / 1024 | 0 }; };
  // ---------- Đồ thị đi bộ 2 m + A* giới hạn ngân sách (≤ 0,5 ms/lượt qua ctx.idle) ----------
  const NAV_CS = 2, NAV_TN = 16, NAV_K = 4096, NAV_OFF = 2048, NAV_BUDGET = CFG.isMobile ? 0.32 : 0.42;
  const SUB_OFF = [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]];
  const WL = CFG.island.waterLevel || 0;
  const navTiles = new Map();
  let navLinks = { bridges: [], pads: [], links: [], roads: [] }, lakeBoxes = null, navPerfMs = 0, navPerfN = 0;
  let deckMap = null, deckVer = -1;
  const setNavLinks = L => { if (L) navLinks = L; deckVer = -1; navColVer++; };
  function invalidateNavChunk(key) {
    if (!navTiles.size || key == null || key < 0) return;
    const ci = Math.floor(key / 65536) - 32768, cj = key % 65536 - 32768;
    const x0 = ci * CM - 1, z0 = cj * CM - 1, x1 = (ci + 1) * CM + 1, z1 = (cj + 1) * CM + 1, tileM = NAV_CS * NAV_TN;
    for (let ti = Math.floor(x0 / tileM); ti <= Math.floor(x1 / tileM); ti++) {
      for (let tj = Math.floor(z0 / tileM); tj <= Math.floor(z1 / tileM); tj++) {
        const t = navTiles.get((ti + 256) * 512 + (tj + 256));
        if (t) { t.cells.fill(0); t.sub.fill(0); t.edge.fill(0); }
      }
    }
  }
  const DECK_CELL = 16;
  const curDeckVer = () => ((ctx.decks && ctx.decks.length) || 0) * 131 + (((ctx.unify && ctx.unify.bridges && ctx.unify.bridges.decks) || []).length) * 17 + (navLinks.pads ? navLinks.pads.length : 0);
  function ensureDeckMap() {
    const dv = curDeckVer();
    if (deckMap && deckVer === dv) return deckMap;
    deckVer = dv;
    deckMap = new Map();
    const put = q => {
      const i0 = Math.floor((q.x0 - 1) / DECK_CELL), i1 = Math.floor((q.x1 + 1) / DECK_CELL);
      const j0 = Math.floor((q.z0 - 1) / DECK_CELL), j1 = Math.floor((q.z1 + 1) / DECK_CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = i * 73856 + j; let arr = deckMap.get(k); if (!arr) deckMap.set(k, arr = []); arr.push(q);
      }
    };
    if (ctx.decks) for (const d of ctx.decks) if (d.y >= TOWN_Y - 0.1) put({ kind: 'box', x0: d.x0, x1: d.x1, z0: d.z0, z1: d.z1, y: d.y });
    const bridges = (ctx.unify && ctx.unify.bridges && ctx.unify.bridges.decks) || [];
    for (const d of bridges) {
      const ex = d.A[0] + d.D[0] * d.L, ez = d.A[1] + d.D[1] * d.L;
      put({ kind: 'bridge', d, x0: Math.min(d.A[0], ex) - d.w - 0.5, x1: Math.max(d.A[0], ex) + d.w + 0.5, z0: Math.min(d.A[1], ez) - d.w - 0.5, z1: Math.max(d.A[1], ez) + d.w + 0.5 });
    }
    if (navLinks.pads) for (const p of navLinks.pads) put({ kind: 'pad', x: p.x, z: p.z, y: p.y, x0: p.x - 1.35, x1: p.x + 1.35, z0: p.z - 1.35, z1: p.z + 1.35 });
    return deckMap;
  }
  const decksNear = (x, z) => ensureDeckMap().get(Math.floor(x / DECK_CELL) * 73856 + Math.floor(z / DECK_CELL)) || null;
  function deckAt(x, z, pad = 0.08) {
    const arr = decksNear(x, z); if (!arr) return -99;
    let best = -99;
    for (const q of arr) {
      if (q.kind === 'box') {
        if (x >= q.x0 - pad && x <= q.x1 + pad && z >= q.z0 - pad && z <= q.z1 + pad && q.y > best) best = q.y;
      } else if (q.kind === 'bridge') {
        const d = q.d, dx = x - d.A[0], dz = z - d.A[1], t = dx * d.D[0] + dz * d.D[1];
        if (t >= -0.35 && t <= d.L + 0.35 && Math.abs(dx * d.N[0] + dz * d.N[1]) <= d.w + pad) {
          const y = d.y(Math.max(0, Math.min(d.L, t))); if (y > best) best = y;
        }
      } else if (q.kind === 'pad') {
        if ((x - q.x) ** 2 + (z - q.z) ** 2 <= (1.35 + pad) ** 2 && q.y > best) best = q.y;
      }
    }
    return best;
  }
  const getLakes = () => {
    if (lakeBoxes) return lakeBoxes;
    lakeBoxes = [POND, LAKE, LOTUS].map(e => { const [cx, cz] = to3(e.cx, e.cy); return [cx, cz, e.rx * S, e.ry * S]; });
    return lakeBoxes;
  };
  const groundAt = (x, z, yRef = 99) => {
    const hT = ctx.terrain ? ctx.terrain.heightAt(x, z) : 0;
    const gEx = ctx.groundExtra ? ctx.groundExtra(x, z, yRef) : -99;
    return { hT, gEx, sup: gEx > hT ? gEx : hT };
  };
  const inWaterBody = (x, z, gEx, onDeck = false) => {
    if (onDeck || gEx > TOWN_Y + 0.18 || deckAt(x, z, 0.05) >= TOWN_Y - 0.1) return false;   // cầu gỗ / cầu hồ / cầu cao bắc qua hồ vẫn đi được
    if (lagoonDist(x, z) < 0.55) return true;
    for (const [cx, cz, rx, rz] of getLakes()) { const dx = (x - cx) / rx, dz = (z - cz) / rz; if (dx * dx + dz * dz < 1.04) return true; }
    return false;
  };
  const navVer = () => (ctx.colliders ? ctx.colliders.length : 0) * 1000003 + (ctx.boxes ? ctx.boxes.length : 0) * 1009 + curDeckVer() * 31 + navColVer * 7;
  const navKey = (ni, nj) => (ni + NAV_OFF) * NAV_K + (nj + NAV_OFF);
  const keyToCell = k => { const ni = Math.floor(k / NAV_K) - NAV_OFF, nj = k - (ni + NAV_OFF) * NAV_K - NAV_OFF; return [ni, nj]; };
  function getTile(ti, tj, ver) {
    const k = (ti + 256) * 512 + (tj + 256); let t = navTiles.get(k);
    if (!t) { t = { cells: new Uint8Array(NAV_TN * NAV_TN), sub: new Uint8Array(NAV_TN * NAV_TN), y: new Float32Array(NAV_TN * NAV_TN), px: new Float32Array(NAV_TN * NAV_TN), pz: new Float32Array(NAV_TN * NAV_TN), edge: new Uint16Array(NAV_TN * NAV_TN), ver }; navTiles.set(k, t); }
    else if (t.ver !== ver) { t.cells.fill(0); t.sub.fill(0); t.edge.fill(0); t.ver = ver; }
    return t;
  }
  const bridgeSupport = (x, z) => deckAt(x, z, 0.08);
  function walkableSup(x, z, pad = 0.32, light = false) {
    const dk = deckAt(x, z, 0.05);
    let { hT, gEx, sup } = groundAt(x, z, 99);
    if (dk > sup) { gEx = sup = dk; }
    const onDeck = dk >= TOWN_Y - 0.1;
    if (sup < WL + 0.15 || inWaterBody(x, z, gEx, onDeck)) return -999;
    if (!light && !onDeck && hT >= gEx - 0.05 && ctx.terrain && ctx.terrain.slopeAt && ctx.terrain.slopeAt(x, z) > 0.95) return -999;
    if (ctx.grid) {
      const N = ctx.grid.near(x, z);
      for (const c of N.cols) {
        if (sup > (ctx.terrain ? ctx.terrain.heightAt(c.x, c.z) : 0) + (c.h || 8)) continue;
        if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2) return -999;
      }
      for (const b of N.boxes) {
        if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad && (b.top == null || b.top > sup + 0.55) && (b.y0 == null || b.y0 < sup + 1.4)) return -999;
      }
    }
    if (light ? blocked(x, z, sup, sup) : blockedCircle(x, z, sup, Math.min(0.3, pad * 0.85))) return -999;
    return sup;
  }
  function isPointBlocked(x, z, pad = 0.34) { return walkableSup(x, z, pad) < -998; }
  function evalCell(ni, nj, ver = navVer()) {
    const ti = ni >> 4, tj = nj >> 4, t = getTile(ti, tj, ver), idx0 = ((nj & 15) << 4) | (ni & 15);
    const cur = t.cells[idx0]; if (cur) return cur;
    const x0 = ni * NAV_CS, z0 = nj * NAV_CS, x1 = x0 + NAV_CS, z1 = z0 + NAV_CS;
    const cx = x0 + NAV_CS * 0.5, cz = z0 + NAV_CS * 0.5;
    let sup = walkableSup(cx, cz, 0.3), px = cx, pz = cz;
    if (sup < -998) {
      // Ưu tiên lấy tâm cầu gỗ / sàn bến / bậc đá giao với ô 2 m (cầu hẹp 1,2–1,8 m vẫn đi xuyên chuẩn)
      const arr = decksNear(cx, cz);
      if (arr) {
        for (const q of arr) {
          if (q.x1 < x0 || q.x0 > x1 || q.z1 < z0 || q.z0 > z1) continue;
          let kx = cx, kz = cz;
          if (q.kind === 'box') {
            kx = Math.max(x0 + 0.15, Math.min(x1 - 0.15, (Math.max(q.x0, x0) + Math.min(q.x1, x1)) * 0.5));
            kz = Math.max(z0 + 0.15, Math.min(z1 - 0.15, (Math.max(q.z0, z0) + Math.min(q.z1, z1)) * 0.5));
          } else if (q.kind === 'bridge') {
            const d = q.d, tt = Math.max(0, Math.min(d.L, (cx - d.A[0]) * d.D[0] + (cz - d.A[1]) * d.D[1]));
            kx = Math.max(x0 + 0.1, Math.min(x1 - 0.1, d.A[0] + d.D[0] * tt));
            kz = Math.max(z0 + 0.1, Math.min(z1 - 0.1, d.A[1] + d.D[1] * tt));
          } else if (q.kind === 'pad') {
            kx = q.x; kz = q.z;
          }
          const s = walkableSup(kx, kz, 0.2);
          if (s > -998) { sup = s; px = kx; pz = kz; break; }
        }
      }
      // Không phải nước trống: thử lệch nhẹ ±0,55 m quanh tâm ô (lối cửa lớp, mép hàng rào/cây)
      if (sup < -998 && (arr || (!inWaterBody(cx, cz, TOWN_Y, false) && (!ctx.terrain || ctx.terrain.heightAt(cx, cz) >= WL + 0.1)))) {
        for (let k = 0; k < SUB_OFF.length; k++) {
          const tx = cx + SUB_OFF[k][0], tz = cz + SUB_OFF[k][1];
          if (walkableSup(tx, tz, 0.26, true) < -998) continue;
          const s = walkableSup(tx, tz, 0.26, false);
          if (s > -998) { sup = s; px = tx; pz = tz; break; }
        }
      }
    }
    if (sup > -998) { t.y[idx0] = sup; t.px[idx0] = px; t.pz[idx0] = pz; t.cells[idx0] = 1; }
    else t.cells[idx0] = 2;
    return t.cells[idx0];
  }
  function cellY(ni, nj, ver = navVer()) {
    const t = getTile(ni >> 4, nj >> 4, ver); return t.y[((nj & 15) << 4) | (ni & 15)];
  }
  function cellPos(ni, nj, ver = navVer()) {
    evalCell(ni, nj, ver);
    const t = getTile(ni >> 4, nj >> 4, ver), i = ((nj & 15) << 4) | (ni & 15);
    return [t.px[i], t.pz[i]];
  }
  // kiểm tra đoạn thẳng cắt hộp (tránh tường mỏng nằm đúng ranh giới ô 2 m)
  function segHitsBox(x0, z0, x1, z1, b, pad) {
    const bx0 = b.x0 - pad, bx1 = b.x1 + pad, bz0 = b.z0 - pad, bz1 = b.z1 + pad;
    const dx = x1 - x0, dz = z1 - z0;
    let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-8) { if (x0 < bx0 || x0 > bx1) return false; }
    else { const inv = 1 / dx; let a = (bx0 - x0) * inv, c = (bx1 - x0) * inv; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false; }
    if (Math.abs(dz) < 1e-8) { if (z0 < bz0 || z0 > bz1) return false; }
    else { const inv = 1 / dz; let a = (bz0 - z0) * inv, c = (bz1 - z0) * inv; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false; }
    return t0 <= t1;
  }
  function canStep(ni0, nj0, y0, ni1, nj1, ver) {
    if (evalCell(ni1, nj1, ver) !== 1) return false;
    const y1 = cellY(ni1, nj1, ver);
    if (Math.abs(y1 - y0) > 1.35) return false;
    const [x0, z0] = cellPos(ni0, nj0, ver), [x1, z1] = cellPos(ni1, nj1, ver);
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5, ym = (y0 + y1) * 0.5;
    const onDk = deckAt(mx, mz, 0.05) >= TOWN_Y - 0.1;
    if (ni1 !== ni0 && nj1 !== nj0 && !onDk && (evalCell(ni1, nj0, ver) !== 1 || evalCell(ni0, nj1, ver) !== 1)) return false;
    if (ctx.grid) {
      const N = ctx.grid.near(mx, mz);
      for (const b of N.boxes) { if ((b.top == null || b.top > ym + 0.55) && (b.y0 == null || b.y0 < ym + 1.4) && segHitsBox(x0, z0, x1, z1, b, 0.26)) return false; }
      for (const c of N.cols) { if (ym <= (ctx.terrain ? ctx.terrain.heightAt(c.x, c.z) : 0) + (c.h || 8) && (mx - c.x) ** 2 + (mz - c.z) ** 2 < (c.r + 0.18) ** 2) return false; }
    }
    if (blocked(mx, mz, ym, ym)) return false;
    if (!onDk && inWaterBody(mx, mz, TOWN_Y, false)) return false;
    return true;
  }
  function canStepCached(ni0, nj0, y0, d, ver) {
    const t0 = getTile(ni0 >> 4, nj0 >> 4, ver), idx0 = ((nj0 & 15) << 4) | (ni0 & 15), m = t0.edge[idx0], bit = 1 << (8 + d);
    if (m & bit) return (m & (1 << d)) !== 0;
    const ok = canStep(ni0, nj0, y0, ni0 + DIRS[d][0], nj0 + DIRS[d][1], ver);
    t0.edge[idx0] = m | bit | (ok ? (1 << d) : 0);
    return ok;
  }
  function navLineClear(x0, z0, x1, z1, pad = 0.34) {
    const L = Math.hypot(x1 - x0, z1 - z0); if (L > 140) return false;
    const n = Math.max(2, Math.ceil(L / 0.35)); let prevY = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const sup = walkableSup(x, z, pad);
      if (sup < -998) return false;
      if (prevY !== null && Math.abs(sup - prevY) > 1.15) return false; prevY = sup;
    }
    return true;
  }
  // Kiểm tra ô không bị nhốt trong hốc kín nhỏ (< 10 ô) cạnh nhà/tường rào
  function pocketEscape(ni, nj, ver, avoidSet) {
    const seen = new Set([navKey(ni, nj)]), q = [[ni, nj]];
    for (let qi = 0; qi < q.length && seen.size < 10; qi++) {
      const [ci, cj] = q[qi], y0 = cellY(ci, cj, ver);
      for (let d = 0; d < 8; d++) {
        const mi = ci + DIRS[d][0], mj = cj + DIRS[d][1], nk = navKey(mi, mj);
        if (seen.has(nk) || !canStepCached(ci, cj, y0, d, ver)) continue;
        seen.add(nk); q.push([mi, mj]);
      }
    }
    if (seen.size >= 10) return true;
    if (avoidSet) for (const k of seen) avoidSet.add(k);
    return false;
  }
  function snapCell(x, z, ver, checkConn = false) {
    const i0 = Math.floor(x / NAV_CS), j0 = Math.floor(z / NAV_CS), avoid = checkConn ? new Set() : null;
    if (evalCell(i0, j0, ver) === 1 && (!checkConn || pocketEscape(i0, j0, ver, avoid))) return [i0, j0];
    let best = null, bd = 1e9;
    for (let r = 1; r <= 12; r++) {
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
        const ni = i0 + di, nj = j0 + dj, nk = navKey(ni, nj);
        if (avoid && avoid.has(nk)) continue;
        if (evalCell(ni, nj, ver) !== 1) continue;
        if (checkConn && !pocketEscape(ni, nj, ver, avoid)) continue;
        const [px, pz] = cellPos(ni, nj, ver), d = px - x, e = pz - z, dd = d * d + e * e;
        if (dd < bd) { bd = dd; best = [ni, nj]; }
      }
      if (best) return best;
    }
    return checkConn ? snapCell(x, z, ver, false) : null;
  }
  function smoothPath(pts) {
    if (pts.length <= 2) return pts.slice(1);
    // bước 1: bỏ các điểm thẳng hàng (0 chi phí tra lưới)
    const simp = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = simp[simp.length - 1], b = pts[i], c = pts[i + 1];
      if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 0.05) simp.push(b);
    }
    simp.push(pts[pts.length - 1]);
    if (simp.length <= 2) return simp.slice(1);
    const out = [], t0 = performance.now(); let i = 0;
    while (i < simp.length - 1) {
      let pick = i + 1;
      if (performance.now() - t0 < 0.14) {
        for (let j = Math.min(simp.length - 1, i + 5); j > i + 1; j--) {
          if (navLineClear(simp[i][0], simp[i][1], simp[j][0], simp[j][1], 0.36)) { pick = j; break; }
        }
      }
      out.push(simp[pick]); i = pick;
    }
    return out;
  }
  function heapPush(hF, hK, f, k) {
    let i = hF.length; hF.push(f); hK.push(k);
    while (i > 0) { const p = (i - 1) >> 1; if (hF[p] <= f) break; hF[i] = hF[p]; hK[i] = hK[p]; i = p; hF[i] = f; hK[i] = k; }
  }
  function heapPop(hF, hK) {
    const top = hK[0], f = hF.pop(), k = hK.pop(), n = hF.length;
    if (n > 0) {
      let i = 0;
      while (true) {
        let l = (i << 1) + 1, r = l + 1, m = i;
        if (l < n && hF[l] < f) m = l;
        if (r < n && hF[r] < (m === i ? f : hF[m])) m = r;
        if (m === i) break; hF[i] = hF[m]; hK[i] = hK[m]; i = m;
      }
      hF[i] = f; hK[i] = k;
    }
    return top;
  }
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  function heur(ni, nj, gi, gj) {
    const dx = Math.abs(ni - gi), dz = Math.abs(nj - gj);
    return (dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz)) * 1.001;
  }
  function buildOut(job, endKey) {
    const raw = []; let k = endKey;
    while (k != null) { const [ni, nj] = keyToCell(k); raw.push(cellPos(ni, nj, job.ver)); k = job.par.get(k); }
    raw.reverse();
    raw[0] = [job.x0, job.z0];
    if (endKey === job.goalKey && !isPointBlocked(job.x1, job.z1, 0.35)) raw[raw.length - 1] = [job.x1, job.z1];
    return smoothPath(raw);
  }
  function initSearch(x0, z0, x1, z1, opts = {}) {
    const ver = navVer(), s = snapCell(x0, z0, ver, true), g = snapCell(x1, z1, ver, true);
    if (!s || !g) return { immediate: [], reached: false };
    // Hai điểm cùng ô vẫn có thể bị một bức tường mỏng ngăn cách.
    if (s[0] === g[0] && s[1] === g[1]) {
      const clear = navLineClear(x0, z0, x1, z1, 0.36);
      return { immediate: clear ? [[x1, z1]] : [], reached: clear };
    }
    if (navLineClear(x0, z0, x1, z1, 0.36)) return { immediate: [[x1, z1]] };
    const startKey = navKey(s[0], s[1]), goalKey = navKey(g[0], g[1]);
    const hF = [], hK = [], gScore = new Map(), par = new Map(), closed = new Set();
    const h0 = heur(s[0], s[1], g[0], g[1]);
    heapPush(hF, hK, h0, startKey); gScore.set(startKey, 0);
    return { x0, z0, x1, z1, gi: g[0], gj: g[1], startKey, goalKey, ver, hF, hK, gScore, par, closed, bestKey: startKey, bestH: h0, nodes: 0, maxNodes: opts.maxNodes || 2400, done: false };
  }
  function stepSearch(job, budgetMs = NAV_BUDGET) {
    const t0 = performance.now(), until = t0 + budgetMs; let it = 0;
    const curVer = navVer(); if (job.ver !== curVer) job.ver = curVer;
    while (job.hK.length && job.nodes < job.maxNodes) {
      if (it++ > 0 && performance.now() >= until) {
        const dt = performance.now() - t0; navPerfMs += dt; navPerfN++; if (navPerfN > 200) { navPerfMs /= 2; navPerfN /= 2; }
        return false;
      }
      const cur = heapPop(job.hF, job.hK);
      if (job.closed.has(cur)) continue;
      if (cur === job.goalKey) { job.done = true; job.reached = true; const dt = performance.now() - t0; navPerfMs += dt; navPerfN++; return true; }
      job.closed.add(cur); job.nodes++;
      const [ni, nj] = keyToCell(cur), y0 = cellY(ni, nj, job.ver), gCur = job.gScore.get(cur);
      for (let d = 0; d < 8; d++) {
        const mi = ni + DIRS[d][0], mj = nj + DIRS[d][1], nk = navKey(mi, mj);
        if (job.closed.has(nk) || !canStepCached(ni, nj, y0, d, job.ver)) continue;
        const ng = gCur + DIRS[d][2], og = job.gScore.get(nk);
        if (og === undefined || ng < og) {
          job.gScore.set(nk, ng); job.par.set(nk, cur);
          const h = heur(mi, mj, job.gi, job.gj);
          if (h < job.bestH) { job.bestH = h; job.bestKey = nk; }
          heapPush(job.hF, job.hK, ng + h, nk);
        }
      }
    }
    job.done = true; const dt = performance.now() - t0; navPerfMs += dt; navPerfN++;
    return true;
  }
  function findPath(x0, z0, x1, z1, opts = {}) {
    const job = initSearch(x0, z0, x1, z1, opts);
    if (job.immediate) return opts.onDone ? (opts.onDone(job.immediate, job.reached !== false), { cancelled: false, cancel() {} }) : job.immediate;
    if (opts.onDone) return runSearchAsync(job, opts.onDone, opts.budgetMs ?? NAV_BUDGET);
    stepSearch(job, opts.budgetMs ?? NAV_BUDGET);
    return buildOut(job, job.reached ? job.goalKey : job.bestKey);
  }
  function runSearchAsync(job, onDone, budgetMs = NAV_BUDGET) {
    const tok = { cancelled: false, cancel() { this.cancelled = true; } };
    const sched = fn => ctx.idle ? ctx.idle(fn) : setTimeout(fn, 0);
    const nextFrame = fn => typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(() => { if (!tok.cancelled) sched(fn); })
      : ctx.yieldFrame ? ctx.yieldFrame().then(() => { if (!tok.cancelled) sched(fn); })
      : setTimeout(() => { if (!tok.cancelled) sched(fn); }, 0);
    const tick = () => {
      if (tok.cancelled) return;
      if (stepSearch(job, budgetMs)) {
        if (!tok.cancelled) onDone(buildOut(job, job.reached ? job.goalKey : job.bestKey), !!job.reached);
      } else nextFrame(tick);
    };
    sched(tick);
    return tok;
  }
  function requestPath(x0, z0, x1, z1, onDone, opts = {}) {
    const job = initSearch(x0, z0, x1, z1, opts);
    if (job.immediate) { onDone(job.immediate, job.reached !== false); return { cancelled: false, cancel() {} }; }
    return runSearchAsync(job, onDone, Math.min(NAV_BUDGET, opts.budgetMs ?? NAV_BUDGET));
  }
  // Bộ điều khiển chung cho thú cưng / NPC đi theo đường A* + trượt vật cản + tự gỡ kẹt (< 3 s)
  function stepNavAgent(st, tx, tz, y, maxSp, dt, opts = {}) {
    if (st.x == null) { st.x = opts.x ?? tx; st.z = opts.z ?? tz; }
    if (st.rot == null) st.rot = opts.rot ?? 0;
    if (!Number.isFinite(st.sp)) st.sp = 0;
    if (!Number.isFinite(st.replanT)) st.replanT = 0;
    if (!Number.isFinite(st.stuckT)) st.stuckT = 0;
    if (st.pi == null) st.pi = 0;
    if (st.tx == null) st.tx = tx;
    if (st.tz == null) st.tz = tz;
    const arriveR = opts.arriveR ?? 0.55, rad = opts.radius ?? 0.32;
    const dxG = tx - st.x, dzG = tz - st.z, distG = Math.hypot(dxG, dzG);
    const goalBlocked = st.path && st.pathFull !== false && st.pi === st.path.length - 1 && distG < 4.5 && (isPointBlocked(tx, tz, rad) || evalCell(Math.floor(tx / NAV_CS), Math.floor(tz / NAV_CS)) !== 1);
    const endDist = st.path && st.pi < st.path.length ? Math.hypot(st.path[st.pi][0] - st.x, st.path[st.pi][1] - st.z) : distG;
    if (distG <= arriveR || (goalBlocked && (endDist < Math.max(1.1, rad * 2.5) || (st.stuckT || 0) > 0.55))) {
      if (st.req) { st.req.cancel(); st.req = null; }
      st.sp = 0; st.arrived = true; st.stuckT = 0; st.path = null; return st;
    }
    st.arrived = false;
    st.replanT = Math.max(0, (st.replanT || 0) - dt);
    st.directT = Math.max(0, (st.directT || 0) - dt);
    const tryDirect = !opts.forcePath && distG < 40 && (st.stuckT || 0) < 0.25 && (!st.path || st.directT <= 0);
    let direct = false;
    if (tryDirect) { st.directT = 0.25; direct = navLineClear(st.x, st.z, tx, tz, rad); }
    if (direct) {
      if (st.req) { st.req.cancel(); st.req = null; }
      st.path = null; st.pathFull = true; st.pi = 0; st.tx = tx; st.tz = tz;
    } else if (!st.path || st.pi >= st.path.length || (st.pathFull === false && !st.req) || Math.hypot(tx - (st.tx ?? tx), tz - (st.tz ?? tz)) > 2.5 || (!st.req && st.stuckT > 1.2) || (st.pathFull !== false && st.pi === st.path.length - 1 && endDist < 0.5 && distG > Math.max(3.7, arriveR * 2))) {
      const movedGoal = Math.hypot(tx - (st.tx ?? tx), tz - (st.tz ?? tz)) > 2.5;
      if ((!st.req || movedGoal) && st.replanT <= 0) {
        st.replanT = 0.45; st.tx = tx; st.tz = tz;
        if (st.req) { st.req.cancel(); st.req = null; }
        const job = initSearch(st.x, st.z, tx, tz, { maxNodes: 2400 });
        if (job.immediate) {
          st.path = job.immediate; st.pathFull = job.reached !== false; st.pi = 0;
        } else if (stepSearch(job, NAV_BUDGET)) {
          st.path = buildOut(job, job.reached ? job.goalKey : job.bestKey);
          st.pathFull = !!job.reached; st.pi = 0;
        } else {
          const hint = buildOut(job, job.bestKey);
          if (!st.path && hint.length) { st.path = hint; st.pathFull = false; st.pi = 0; }
          st.req = runSearchAsync(job, (p, reached) => {
            st.req = null;
            if (p && p.length) { st.path = p; st.pathFull = reached; st.pi = 0; st.stuckT = 0; st.progT = 0; st.progX = st.x; st.progZ = st.z; }
          }, NAV_BUDGET);
        }
      }
    }
    let wx = tx, wz = tz;
    if (st.path && st.pi < st.path.length) {
      const wpReach = deckAt(st.x, st.z, 0.35) >= TOWN_Y - 0.1 ? 0.42 : Math.max(0.85, rad * 2.4);
      while (st.pi < st.path.length - 1 && Math.hypot(st.path[st.pi][0] - st.x, st.path[st.pi][1] - st.z) < wpReach) st.pi++;
      wx = st.path[st.pi][0]; wz = st.path[st.pi][1];
    }
    const dx = wx - st.x, dz = wz - st.z, L = Math.hypot(dx, dz);
    if (st.req && st.pathFull === false && L < 0.35) { st.sp = 0; return st; }
    const want = L > 0.05 ? Math.min(maxSp, Math.max(1.2, L * 2.2)) : 0;
    st.sp += (want - st.sp) * Math.min(1, dt * 6);
    if (L > 1e-4 && st.sp > 0.02) {
      const wantRot = Math.atan2(dx, dz), dr = ((wantRot - st.rot + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      st.rot += dr * Math.min(1, dt * 9);
      const stepD = Math.min(L, st.sp * dt), ox = st.x, oz = st.z;
      let nx = ox + (dx / L) * stepD, nz = oz + (dz / L) * stepD;
      const supFn = (xx, zz) => { const g = groundAt(xx, zz, y).sup; return g < WL + 0.15 ? Math.max(g, bridgeSupport(xx, zz)) : g; };
      const effRad = deckAt(ox, oz, 0.25) >= TOWN_Y - 0.1 ? Math.min(rad, 0.24) : rad;
      if (ctx.grid) {
        const N = ctx.grid.near(nx, nz);
        for (const c of N.cols) {
          if (y > (ctx.terrain ? ctx.terrain.heightAt(c.x, c.z) : 0) + (c.h || 8)) continue;
          const cx = nx - c.x, cz = nz - c.z, rr = c.r + effRad, d2 = cx * cx + cz * cz;
          if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-3; nx = c.x + (cx / d) * rr; nz = c.z + (cz / d) * rr; }
        }
        for (const b of N.boxes) {
          if (nx < b.x0 - effRad || nx > b.x1 + effRad || nz < b.z0 - effRad || nz > b.z1 + effRad || (b.top != null && b.top <= y + 0.55)) continue;
          const inX = ox > b.x0 - effRad && ox < b.x1 + effRad, inZ = oz > b.z0 - effRad && oz < b.z1 + effRad;
          if (!inX) nx = ox < b.x0 ? b.x0 - effRad : b.x1 + effRad;
          else if (!inZ) nz = oz < b.z0 ? b.z0 - effRad : b.z1 + effRad;
          else { const a = [nx - (b.x0 - effRad), (b.x1 + effRad) - nx, nz - (b.z0 - effRad), (b.z1 + effRad) - nz]; const s = a.indexOf(Math.min(...a)); if (s === 0) nx = b.x0 - effRad; else if (s === 1) nx = b.x1 + effRad; else if (s === 2) nz = b.z0 - effRad; else nz = b.z1 + effRad; }
        }
      }
      const r = resolve(ox, oz, nx, nz, y, effRad, supFn); nx = r.x; nz = r.z;
      const gAfter = groundAt(nx, nz, y);
      if ((gAfter.sup < WL + 0.1 || inWaterBody(nx, nz, gAfter.gEx)) && bridgeSupport(nx, nz) < WL + 0.15) { nx = ox; nz = oz; }
      const moved = Math.hypot(nx - ox, nz - oz), wpKey = Math.round(wx * 100) * 100000 + Math.round(wz * 100), newL = Math.hypot(wx - nx, wz - nz);
      if (st.wpKey !== wpKey) { st.wpKey = wpKey; st.bestWpD = L; st.wpT = 0; }
      if (newL < st.bestWpD - 0.32) {
        st.bestWpD = newL; st.wpT = 0; st.stuckT = 0; st.side = 0;
      } else {
        st.wpT = (st.wpT || 0) + dt;
        if ((moved < stepD * 0.2 || st.wpT > 0.55) && dt > 0 && !st.req) st.stuckT = Math.max(st.stuckT || 0, st.wpT);
        // lách mượt theo tiếp tuyến (dùng resolve + giữ hướng st.side để không đảo qua lại) khi chạm góc vật cản
        if ((moved < stepD * 0.25 || st.wpT > 0.35) && st.wpT > 0.2) {
          if (!st.side) st.side = 1;
          const trySlide = s => {
            const tx1 = ox + (-dz / L) * s * stepD * 0.9, tz1 = oz + (dx / L) * s * stepD * 0.9;
            const rs = resolve(ox, oz, tx1, tz1, y, rad, supFn);
            const gS = groundAt(rs.x, rs.z, y);
            if ((gS.sup < WL + 0.1 || inWaterBody(rs.x, rs.z, gS.gEx)) && bridgeSupport(rs.x, rs.z) < WL + 0.15) return null;
            return Math.hypot(rs.x - ox, rs.z - oz) > stepD * 0.2 ? [rs.x, rs.z] : null;
          };
          let sl = trySlide(st.side);
          if (!sl) { st.side = -st.side; sl = trySlide(st.side); }
          if (sl) { nx = sl[0]; nz = sl[1]; }
        }
        // kẹt ngay tại điểm xuất phát (đứng sát bệ cột / gốc cây): nhích mượt ra ô thoáng gần nhất
        if (Math.hypot(nx - ox, nz - oz) < 0.01 && st.stuckT > 0.3 && !st.req) {
          let esc = false;
          for (const dEsc of [0.65, 1.3, 2.0]) {
            for (let a = 0; a < 8; a++) {
              const ang = a * Math.PI / 4, ux = Math.cos(ang), uz = Math.sin(ang);
              if (!isPointBlocked(ox + ux * dEsc, oz + uz * dEsc, rad * 0.9)) { nx = ox + ux * Math.min(0.4, maxSp * dt); nz = oz + uz * Math.min(0.4, maxSp * dt); esc = true; break; }
            }
            if (esc) break;
          }
        }
        if (st.stuckT > 1.0 && st.path && st.pi < st.path.length - 1 && Math.hypot(st.path[st.pi][0] - ox, st.path[st.pi][1] - oz) < 2.2) {
          st.pi++; st.wpT = 0;
        }
        if (st.stuckT > 1.1 && !st.req) {
          st.path = null; st.replanT = 0; st.stuckT = 0; st.wpT = 0;
        }
      }
      st.x = nx; st.z = nz;
    } else if (!st.req) {
      st.stuckT = (st.stuckT || 0) + dt;
    }
    return st;
  }
  const navStats = () => ({ tiles: navTiles.size, avgMs: navPerfN ? +(navPerfMs / navPerfN).toFixed(3) : 0, links: navLinks });
  const nav = ctx.nav = { findPath, requestPath, navLineClear, navWalkable: (x, z) => !isPointBlocked(x, z, 0.35), navBlocked: isPointBlocked, stepNavAgent, setNavLinks, stats: navStats };
  // gỡ lỗi: nguồn nào đang chiếm chunk chứa (x, z) (tên, cha, số lần đổi)
  const srcAt = (x, z) => [...(byKey.get(ck(Math.floor(x / CM), Math.floor(z / CM))) || [])].map(s => { const e = s.o.matrixWorld.elements, bs = s.o.geometry.boundingSphere; return [s.o.name || s.o.type, s.o.parent && s.o.parent.name, s.o.isInstancedMesh ? s.o.count : 'm', bs ? +(Math.hypot(e[12] + bs.center.x - x, e[14] + bs.center.z - z) - bs.radius).toFixed(1) : null]; }).filter(r => r[3] === null || r[3] < 3);
  const debugSrc = o => { const s = src.get(o); return s ? { state: s.state, moves: s.moves, keys: s.b.size, dead: dead.has(o) } : { none: true, dead: dead.has(o) }; };
  return { srcAt, debugSrc, update, warm, resolve, blocked, camClear, stats, scan, work, plan, cellAt, idx, CS, LOW, HEAD, get cb() { return CB; }, findPath, requestPath, navLineClear, navBlocked: isPointBlocked, navWalkable: nav.navWalkable, stepNavAgent, setNavLinks, navStats };   // cb: gốc độ cao chunk của lần cellAt gần nhất (ô lưu độ cao tương đối)
}
