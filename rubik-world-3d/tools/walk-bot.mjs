// tools/walk-bot.mjs — BOT KIỂM TRA ĐI BỘ giữa MỌI CẶP KHU (docs/world-unify.md).
// 1) Dựng lưới 1 m toàn thế giới: nền = max(địa hình, groundExtra), nước = không đi được (bơi không tính),
//    bước cao ≤ 1,1 m/ô (player.js STEP, dốc ≤ 48°), CHẶN = lưới va chạm collide.js (tường, cây, cột…) + hộp ctx.grid + cây tròn.
//    Lưới va chạm chỉ dựng quanh người chơi (40 m) → bot dịch chuyển lần lượt khắp nơi có đất, dựng xong mới đọc.
// 2) Tìm thành phần liên thông (8 hướng) → khu nào cùng thành phần với điểm xuất phát = đi bộ tới được.
//    Cạnh "phà/thuyền/tàu" (bến ↔ bến) được tính riêng: đi bộ + phà vẫn tới được (đảo phụ), nhưng ghi rõ.
// 3) Khoảng cách đi bộ (BFS) từ cổng trường tới từng khu; ảnh bản đồ thành phần → <out>/walk-map.png.
// Chạy: node server/index.js &  rồi  node tools/walk-bot.mjs [--out=docs/shots/unify] [--quick]
import fs from 'fs';
import { boot } from './lib/boot.mjs';
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const OUT = arg('out') || 'docs/shots/unify', QUICK = process.argv.includes('--quick'), TAG = arg('tag') || '';
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const { browser, page, errors } = await boot({ url: arg('url') || `http://localhost:${process.env.PORT || 3000}/ocean.html` });
const B = (fn, a) => page.evaluate(fn, a);

// ---------- 1. điểm mốc mọi khu + vùng quét ----------
const info = await B(async () => {
  const L = await import('/js/island/layout.js'), AP = await import('/js/island/academy/plan.js'), RP = await import('/js/island/regions/plan.js');
  const TR = await import('/js/island/train/route.js'), DP = await import('/js/island/destiny-plan.js'), AL = await import('/js/island/academy/alley.js');
  const c = __island, A = [];
  const add = (id, n, x, z, r = 13) => A.push({ id, n, x: +x.toFixed(1), z: +z.toFixed(1), r });
  add('spawn', 'Cổng trường (xuất phát)', ...L.SPAWN, 5);
  for (const b of L.BLOCKS.slice(1)) add(b.id, b.name, (b.r[0] + b.r[2]) / 2, (b.r[1] + b.r[3]) / 2, 21);
  for (const e of L.EXTRA) add(e.id, e.name, (e.r[0] + e.r[2]) / 2, (e.r[1] + e.r[3]) / 2, e.sea ? 34 : 21);
  add('plaza', 'Quảng trường', L.GATE3[0] - 30, L.GATE3[1], 13);
  const mpLate = [];   // địa danh bản đồ: thêm sau cùng, bỏ cái trùng (≤ 34 m) với mốc khác
  for (const q of c.mapPlaces || []) mpLate.push(['mp:' + q.n, q.n, q.x, q.z, 13]);
  add('zen', 'Rừng Thiền (Đền Tri Thức)', ...L.TEMPLE_C, 13);
  add('destiny', 'Rừng Thiên Định', ...DP.O, 21);
  add('acad-quay', 'Học viện Pha Lê — bến', ...AP.toWorld(AP.DOCK[0] - 8, AP.DOCK[1]), 13);
  add('acad-castle', 'Học viện Pha Lê — lâu đài', ...AP.toWorld(AP.PLAT.u + 40, 0), 21);
  add('alley', 'Phố Phép Thuật', ...AP.toWorld(-14, AL.vc(-14)), 8);
  add('acad-forest', 'Rừng Phép Thuật', ...AP.toWorld(AP.FOREST.u, AP.FOREST.v + 60), 21);
  add('acad-village', 'Làng Học viện', ...AP.toWorld(AP.VILLAGE.u0 + 10, AP.VILLAGE.v0 + 10), 13);
  for (const R of RP.REGIONS) add('reg:' + R.id, R.name, R.c[0], R.c[1], 34);
  for (const m of mpLate) if (!A.some(a => Math.hypot(a.x - m[2], a.z - m[3]) < 34)) add(...m);
  { const i = Math.round(TR.S_A / TR.STEP), j = Math.round(TR.S_B / TR.STEP); add('trainA', 'Ga tàu (đảo chính)', TR.X[i], TR.Z[i], 13); add('trainB', 'Ga tàu (Học viện)', TR.X[j], TR.Z[j], 13); add('islet', 'Đảo Đồi Thông', ...TR.ISLET.c, 34); }
  // vùng quét: đảo chính + mọi đảo phụ
  const boxes = [[L.WORLD.x0, L.WORLD.z0, L.WORLD.x1, L.WORLD.z1]];
  const C = AP.C; boxes.push([C[0] - 560, C[1] - 290, C[0] + 260, C[1] + 220]);
  for (const R of RP.REGIONS) boxes.push([R.c[0] - R.R - 34, R.c[1] - R.R - 34, R.c[0] + R.R + 34, R.c[1] + R.R + 34]);
  boxes.push([L.LIGHTHOUSE.c[0] - 70, L.LIGHTHOUSE.c[1] - 70, L.LIGHTHOUSE.c[0] + 70, L.LIGHTHOUSE.c[1] + 70]);
  boxes.push([TR.ISLET.c[0] - 150, TR.ISLET.c[1] - 150, TR.ISLET.c[0] + 150, TR.ISLET.c[1] + 150]);
  return { A, boxes, links: c.unify ? c.unify.links() : [] };
});
let X0 = 1e9, Z0 = 1e9, X1 = -1e9, Z1 = -1e9; for (const b of info.boxes) { X0 = Math.min(X0, b[0]); Z0 = Math.min(Z0, b[1]); X1 = Math.max(X1, b[2]); Z1 = Math.max(Z1, b[3]); }
X0 = Math.floor(X0); Z0 = Math.floor(Z0); X1 = Math.ceil(X1); Z1 = Math.ceil(Z1);
// tàu đang chạy không phải vật cản cố định (đoàn tàu dài 99 m che chỗ băng ray ~10 s) → cất khỏi cảnh trong lúc bot quét
await B(() => { const t = __island.scene.getObjectByName('train-consist'); if (t) { t.visible = false; t.parent.remove(t); } });
console.log(`mốc: ${info.A.length} · lưới ${X1 - X0} × ${Z1 - Z0} m`);

// ---------- 2. nền (độ cao) + đất ----------
console.log('dựng nền…', ((Date.now() - t0) / 1000) | 0, 's');
await B(({ X0, Z0, X1, Z1, boxes }) => {
  const c = __island, W = X1 - X0, H = Z1 - Z0, G = window.__wb = { X0, Z0, W, H, s: new Float32Array(W * H).fill(-99), blk: new Uint8Array(W * H), seen: new Uint8Array(W * H) };
  const WL = c.CFG ? c.CFG.island.waterLevel : 0;
  for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) {   // cả khung (cầu, cầu cạn băng qua biển giữa các đảo)
    const i = (z - Z0) * W + (x - X0), px = x + 0.5, pz = z + 0.5;
    let h = c.terrain.heightAt(px, pz); const g = c.groundExtra ? c.groundExtra(px, pz, 999) : -99; if (g > h) h = g; G.s[i] = h;
  }
  G.WL = WL;
}, { X0, Z0, X1, Z1, boxes: info.boxes });

console.log('nền xong', ((Date.now() - t0) / 1000) | 0, 's');
// ---------- 3. quét va chạm: dịch chuyển tới từng ô 56 m có đất ----------
const pts = await B(() => { const G = __wb, P = []; const S = 56;
  for (let z = G.Z0 + S / 2; z < G.Z0 + G.H; z += S) for (let x = G.X0 + S / 2; x < G.X0 + G.W; x += S) {
    let land = 0; for (let dz = -28; dz <= 28; dz += 4) for (let dx = -28; dx <= 28; dx += 4) { const i = (Math.floor(z + dz) - G.Z0) * G.W + Math.floor(x + dx) - G.X0; if (G.s[i] > G.WL - 0.3) land++; }
    if (land) P.push([x, z]);
  }
  return P; });
console.log(`điểm quét: ${pts.length}`);
let k = 0;
for (const [x, z] of (QUICK ? pts.filter((_, i) => i % 3 === 0) : pts)) {
  await B(([x, z]) => { const P = __island.player; P.frozen = false; P.teleport(x, z); }, [x, z]);
  await page.waitForTimeout(700);
  await B(async ([x, z]) => {
    const c = __island, C = c.collide, G = __wb, DYN = /train-consist|animal|wild|fauna|bird|fish|boat|ferry|ship|canoe|bike|kart|vehicle|plane|aircraft|balloon|coach|loco|npc|person|people|dragon|broom|mount|horse/i;
    for (let it = 0; it < 30; it++) { C.scan(); C.plan(); C.work(250); const s = C.stats(); if (!s.want && !s.queued) break; await new Promise(r => setTimeout(r, 30)); }
    const CS = C.CS, R = 36;
    // đo lại nền quanh điểm quét: sàn/cầu cạn dựng "lười" khi lại gần (lâu đài, cầu cạn Học viện…) mới có trong groundExtra
    for (let zz = Math.floor(z - R); zz < z + R; zz++) for (let xx = Math.floor(x - R); xx < x + R; xx++) { if (xx < G.X0 || zz < G.Z0 || xx >= G.X0 + G.W || zz >= G.Z0 + G.H) continue;
      const i = (zz - G.Z0) * G.W + xx - G.X0; let h = c.terrain.heightAt(xx + 0.5, zz + 0.5); const g = c.groundExtra ? c.groundExtra(xx + 0.5, zz + 0.5, 999) : -99; G.s[i] = g > h ? g : h; }
    for (let zz = Math.floor(z - R); zz < z + R; zz++) for (let xx = Math.floor(x - R); xx < x + R; xx++) {
      if (xx < G.X0 || zz < G.Z0 || xx >= G.X0 + G.W || zz >= G.Z0 + G.H) continue; const i = (zz - G.Z0) * G.W + xx - G.X0, s = G.s[i]; if (s < G.WL - 0.3) continue;
      let n = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (C.blocked(xx + (a + 0.5) * CS, zz + (b + 0.5) * CS, s, s)) n++;
      let blk = n >= 3;
      // vật động đứng yên lúc quét (thú, thuyền, xe, máy bay…) bị collide.js ghi tạm → không tính là tường
      if (blk) { const src = C.srcAt(xx + 0.5, zz + 0.5); if (src.length && src.every(q => DYN.test((q[0] || '') + '/' + (q[1] || '')))) blk = false; }
      if (!blk && c.grid) { const q = c.grid.near(xx + 0.5, zz + 0.5); for (const o of q.cols) if (Math.hypot(o.x - xx - 0.5, o.z - zz - 0.5) < o.r + 0.2) { blk = true; break; }
        if (!blk) for (const b of q.boxes) if (xx + 0.5 > b.x0 && xx + 0.5 < b.x1 && zz + 0.5 > b.z0 && zz + 0.5 < b.z1 && (b.top == null || b.top > s + 0.6) && (b.y0 == null || b.y0 < s + 1.4)) { blk = true; break; } }
      if (blk) (G.cand = G.cand || []).push(i); G.seen[i] = 1;
    }
  }, [x, z]);
  // lấy mẫu lần 2 sau 1,2 s: vật đang chạy (tàu, thuyền, thú) đã rời chỗ → collide.js gỡ; chỉ giữ ô chặn ở CẢ 2 lần
  await page.waitForTimeout(1200);
  await B(async () => { const c = __island, C = c.collide, G = __wb, CS = C.CS; for (let it = 0; it < 30; it++) { C.scan(); C.plan(); C.work(250); const s = C.stats(); if (!s.want && !s.queued) break; await new Promise(r => setTimeout(r, 30)); }
    for (const i of G.cand || []) { const xx = G.X0 + i % G.W, zz = G.Z0 + ((i / G.W) | 0), s = G.s[i]; let n = 0;
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (C.blocked(xx + (a + 0.5) * CS, zz + (b + 0.5) * CS, s, s)) n++;
      let blk = n >= 3; if (!blk && c.grid) { const q = c.grid.near(xx + 0.5, zz + 0.5); blk = q.cols.some(o => Math.hypot(o.x - xx - 0.5, o.z - zz - 0.5) < o.r + 0.2) || q.boxes.some(b => xx + 0.5 > b.x0 && xx + 0.5 < b.x1 && zz + 0.5 > b.z0 && zz + 0.5 < b.z1 && (b.top == null || b.top > s + 0.6) && (b.y0 == null || b.y0 < s + 1.4)); }
      if (blk) G.blk[i] = 1; }
    G.cand = []; });
  if (++k % 25 === 0) console.log(`  quét ${k}/${pts.length} · ${((Date.now() - t0) / 1000) | 0}s`);
}

// ---------- 4. lấy lưới thô về Node (base64 từng khúc) → lưu cache để phân tích lại không cần quét ----------
const dump = async (k, bytes) => { const parts = []; const n = await B(([k, bytes]) => { const a = __wb[k]; return Math.ceil(a.length * bytes / 4e6); }, [k, bytes]);
  for (let j = 0; j < n; j++) parts.push(Buffer.from(await B(([k, j]) => { const a = __wb[k], u = new Uint8Array(a.buffer, j * 4e6, Math.min(4e6, a.byteLength - j * 4e6)); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, [k, j]), 'base64'));
  return Buffer.concat(parts); };
const meta = await B(() => ({ X0: __wb.X0, Z0: __wb.Z0, W: __wb.W, H: __wb.H, WL: __wb.WL }));
const sBuf = await dump('s', 4), bBuf = await dump('blk', 1), vBuf = await dump('seen', 1);
const CACHE = `${OUT}/walk-grid${TAG}`; fs.mkdirSync(CACHE, { recursive: true });
fs.writeFileSync(`${CACHE}/meta.json`, JSON.stringify({ ...meta, A: info.A, links: info.links })); fs.writeFileSync(`${CACHE}/s.bin`, sBuf); fs.writeFileSync(`${CACHE}/blk.bin`, bBuf); fs.writeFileSync(`${CACHE}/seen.bin`, vBuf);
await browser.close();
const { analyze } = await import('./lib/walk-analyze.mjs');
analyze(CACHE, OUT, TAG, errors, t0);
