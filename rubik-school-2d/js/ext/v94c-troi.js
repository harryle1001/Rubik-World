// v94c · TRỜI CÓ CHIỀU SÂU: mây pixel nhiều tầng (dải tối giản, viền 1px cùng tông, dither Bayer 4×4),
// vài khối đá nổi nhỏ ở xa (bảng màu nhạt, không blur, không đi được — chỉ là cảnh nền), chim & diều nhỏ.
// Đề: E:/CLAUDE CODE/antigravity-viec/viec/20261218-2330-thi-cong-v94c-troi.md · Tắt theo V94.on (?nov94)
// Nướng sẵn qua V94.hook.truoc (không thêm lệnh vẽ mỗi khung hình). LOD 2 (toàn cảnh) chỉ mảng lớn, phẳng 2 tông.
(function(){
  if(typeof V94 !== 'object' || !V94.on || !V94.hook || !Array.isArray(V94.hook.truoc)) return;
  const G = V94.GRID || 4;
  const BANG = (typeof V90 === 'object' && V90.BANG) ? V90.BANG : null;
  const C = (i, d) => (BANG && BANG[i]) ? BANG[i] : d;
  const COL = {
    white: C(20, '#ffffff'), snow: C(19, '#e4ecf4'), pale: C(18, '#c8cedd'), line: C(17, '#9aa2b8'),
    rockS: C(16, '#6e7690'), rockD: C(15, '#4a5066'),
    grass: C(4, '#7fc25c'), grassM: C(3, '#5aa24d'), grassD: C(2, '#3e8045'),
    red: C(28, '#d8483e'), gold: C(27, '#f4c04e'), purple: C(30, '#8b5fc0'), pink: C(29, '#ff9fc0'),
    orange: C(26, '#e8913a'), plum: C(31, '#6b2f4a')
  };
  const V94C = { clouds: 0, rocks: 0, birds: 0, kites: 0, tiles: 0, ms: 0 };
  try { window.V94C = V94C; } catch (e) {}

  // ---- băm tất định theo ô thế giới + dither Bayer 4×4 (ô 2× lưới = 8 px, căn toạ độ thế giới nên mọi ô nướng khớp nhau) ----
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hash(a, b, c){
    let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function rndOf(s){ s = (s >>> 0) || 7; return function(){ s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  const q4 = v => Math.round(v / G) * G;
  function dither(g, x, y, w, h, col, thr){
    if(w <= 0 || h <= 0) return;
    const cs = G * 2, xr = x + w, yr = y + h;
    g.fillStyle = col;
    for(let by = Math.floor(y / cs) * cs; by < yr; by += cs){
      const ty = Math.max(by, y), th = Math.min(by + cs, yr) - ty; if(th <= 0) continue;
      const row = ((by / cs) & 3) * 4;
      for(let bx = Math.floor(x / cs) * cs; bx < xr; bx += cs){
        if(BAYER[row + ((bx / cs) & 3)] >= thr) continue;
        const tx = Math.max(bx, x), tw = Math.min(bx + cs, xr) - tx; if(tw > 0) g.fillRect(tx, ty, tw, th);
      }
    }
  }
  // thang φ: 110 · 178 · 262 · 424 · 688 · 1112 · 1792 · 2904 (bội 8 cho khớp ô dither/lưới)
  const TIERS = [
    { id: 1, C: 424,  pct: 618, wMin: 110, wMax: 262, hMin: 16, hMax: 26, rows: 3, pal: 0 },
    { id: 2, C: 688,  pct: 618, wMin: 178, wMax: 424, hMin: 26, hMax: 42, rows: 4, pal: 1 },
    { id: 3, C: 1112, pct: 382, wMin: 424, wMax: 686, hMin: 42, hMax: 68, rows: 4, pal: 2 }
  ];
  const PALS = [
    { body: COL.snow,  hi: COL.white, sh: COL.pale, deep: COL.pale, line: COL.pale },  // xa: nhạt, chìm vào trời
    { body: COL.white, hi: COL.white, sh: COL.snow, deep: COL.pale, line: COL.line },  // vừa
    { body: COL.white, hi: COL.white, sh: COL.snow, deep: COL.pale, line: COL.line }   // gần: dải lớn
  ];
  // ---- mây: các tấm ngang xếp bậc (dải tối giản), viền 1px cùng tông, đáy tối 3 bậc + dither Bayer ----
  function cloudShape(hh, t, lod){
    const rnd = rndOf(hh ^ 0x51ed270b);
    let sw, sh;
    if(lod === 2){   // toàn cảnh: chỉ mảng lớn, dáng 2 tấm
      sw = q4(t.wMax * (0.618 + rnd() * 0.382));
      sh = q4(t.hMax * (0.618 + rnd() * 0.382));
    } else {
      sw = q4(t.wMin + ((hh >>> 5) % (t.wMax - t.wMin + G)));
      sh = q4(t.hMin + ((hh >>> 13) % (t.hMax - t.hMin + G)));
    }
    sw = Math.max(26, sw); sh = Math.max(12, sh);
    const hs = [Math.max(G, q4(sh * 0.382))];
    if(hs[0] > sh - G) hs[0] = Math.max(G, sh - G);
    let rest = sh - hs[0];
    const maxRows = lod === 2 ? 2 : t.rows;
    while(rest >= G && hs.length < maxRows){
      let h = hs.length === maxRows - 1 ? rest : Math.max(G, q4(sh * 0.262));
      if(h > rest) h = rest;
      if(h < G) break;
      hs.push(h); rest -= h;
    }
    if(rest > 0) hs[hs.length - 1] += rest;
    const slabs = [];
    let y = sh - hs[0];
    slabs.push([0, y, sw, hs[0]]);
    let w = sw;
    for(let i = 1; i < hs.length; i++){
      let w2 = Math.max(G * 3, q4(w * (0.74 + rnd() * 0.24)));
      if(w2 > w) w2 = w;
      const off = q4((sw - w2) * (0.2 + rnd() * 0.6));
      y -= hs[i];
      slabs.push([off, y, w2, hs[i]]);
      w = w2;
    }
    // bướu vai nhỏ (dải mây bất đối xứng)
    if(lod !== 2 && sw >= 178 && rnd() < 0.62){
      const bw = Math.max(G * 4, q4(sw * (0.262 + rnd() * 0.1)));
      const bh = Math.max(G, q4(sh * 0.262));
      const bx = q4((sw - bw) * (rnd() < 0.5 ? 0.12 : 0.88));
      const by = sh - hs[0] - bh;
      if(by >= 0) slabs.push([bx, by, bw, bh]);
    }
    return { w: sw, h: sh, slabs: slabs };
  }
  function drawCloud(g, x, y, c, pal, lod){
    const S = c.slabs, sh = c.h;
    if(lod === 2){
      g.fillStyle = pal.body; for(let i = 0; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0], y + s[1], s[2], s[3]); }
      const s0 = S[0], bh = Math.max(G, q4(s0[3] * 0.382));
      g.fillStyle = pal.sh; g.fillRect(x + s0[0], y + s0[1] + s0[3] - bh, s0[2], bh);
      return;
    }
    const o = lod ? 2 : 1;
    g.fillStyle = pal.line;
    for(let i = 0; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0] - o, y + s[1] - o, s[2] + o * 2, s[3] + o * 2); }
    g.fillStyle = pal.body;
    for(let i = 0; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0], y + s[1], s[2], s[3]); }
    if(pal.hi !== pal.body){
      g.fillStyle = pal.hi;
      for(let i = 1; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0], y + s[1], s[2], G); }
    }
    // bậc tối của những tấm chạm đáy mây: đậm sát đáy → vừa → dither 50% lên trên
    for(let i = 0; i < S.length; i++){
      const s = S[i]; if(s[1] + s[3] !== sh) continue;
      const bx = x + s[0], by = y + s[1], bw = s[2], bhS = s[3];
      const tSh = Math.min(bhS, Math.max(G, q4(bhS * 0.618)));
      const dH = Math.min(tSh, Math.max(G, q4(tSh * 0.382)));
      const sH = Math.max(0, tSh - dH);
      g.fillStyle = pal.deep; g.fillRect(bx, by + bhS - dH, bw, dH);
      if(sH > 0){ g.fillStyle = pal.sh; g.fillRect(bx, by + bhS - tSh, bw, sH); }
      const dbH = Math.min(bhS - tSh, G * 2);
      if(dbH > 0) dither(g, bx, by + bhS - tSh - dbH, bw, dbH, pal.sh, 8);
    }
  }
  function drawClouds(g, x0, y0, w, h, lod, t, seed){
    const Cc = t.C, span = Math.max(G, Cc - t.wMax - 16);
    const cx0 = Math.floor((x0 - t.wMax - 16) / Cc), cx1 = Math.floor((x0 + w + 16) / Cc);
    const cy0 = Math.floor((y0 - t.hMax - 24) / Cc), cy1 = Math.floor((y0 + h + 24) / Cc);
    for(let cx = cx0; cx <= cx1; cx++) for(let cy = cy0; cy <= cy1; cy++){
      const hh = hash(cx, cy, seed);
      if(hh % 1000 >= t.pct) continue;
      const c = cloudShape(hh, t, lod);
      const px = q4(cx * Cc + ((hh >>> 8) % span));
      const py = q4(cy * Cc + ((((hh >>> 18) & 1023) / 1024) * span));
      if(px + c.w < x0 - 4 || px > x0 + w + 4 || py + c.h < y0 - 4 || py > y0 + h + 4) continue;
      drawCloud(g, px, py, c, PALS[t.pal], lod);
      V94C.clouds++;
    }
  }
  // ---- đá nổi xa: 4 tầng thuôn, bảng màu nhạt (sáng hơn vách đảo), không blur; chỏm cỏ + sỏi bay ----
  const ROCK = { C: 1112, pct: 382, pctOv: 262, sizes: [42, 68, 110, 178], seed: 913 };
  function rockShape(hh, lod){
    const rnd = rndOf(hh ^ 0x2f8b3c1d);
    const sizes = lod === 2 ? [110, 178] : ROCK.sizes;
    const sw = sizes[(hh >>> 5) % sizes.length];
    const sh0 = Math.max(G * 3, q4(sw * (0.618 + rnd() * 0.382)));
    const hs = [Math.max(G, q4(sh0 * 0.262)), Math.max(G, q4(sh0 * 0.382)), Math.max(G, q4(sh0 * 0.236)), Math.max(G, q4(sh0 * 0.146))];
    const tot = hs[0] + hs[1] + hs[2] + hs[3];
    hs[1] += sh0 - tot;
    if(hs[1] < G){ hs[0] += hs[1] - G; hs[1] = G; }
    const sh = hs[0] + hs[1] + hs[2] + hs[3];
    const wf = [0.618, 1, 0.618, 0.382];
    const slabs = [];
    let y = 0;
    for(let i = 0; i < 4; i++){
      let wi = Math.max(G * 2, q4(sw * wf[i]));
      if(wi > sw) wi = sw;
      let x = q4((sw - wi) / 2);
      if(i !== 1){ const jt = q4((rnd() - 0.5) * sw * 0.08); x = Math.max(0, Math.min(sw - wi, x + jt)); }
      slabs.push([x, y, wi, hs[i]]);
      y += hs[i];
    }
    const pebbles = [];
    const np = sw >= 110 ? 2 : 1;
    for(let i = 0; i < np; i++){
      if(rnd() < 0.3) continue;
      const ps = [G, 8, 12][(rnd() * 3) | 0];
      const side = rnd() < 0.5 ? 0.08 : 0.58;
      pebbles.push([q4(sw * side + rnd() * sw * 0.25), sh + 8 + q4(rnd() * 18), ps, ps]);
    }
    const top = slabs[0];
    const cap = top[2] >= 16 ? [top[0] + q4((top[2] - q4(top[2] * 0.8)) / 2), Math.max(G * 3, q4(top[2] * 0.8))] : null;
    return { sw: sw, sh: sh + 40, slabs: slabs, pebbles: pebbles, cap: cap };
  }
  function drawRock(g, x, y, c, lod){
    const S = c.slabs;
    if(lod === 2){
      g.fillStyle = COL.line; for(let i = 0; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0], y + s[1], s[2], s[3]); }
      const t = S[0]; g.fillStyle = COL.pale; g.fillRect(x + t[0], y + t[1], t[2], t[3]);
      const b = S[3]; g.fillStyle = COL.rockS; g.fillRect(x + b[0], y + b[1], b[2], b[3]);
      return;
    }
    const o = lod ? 2 : 1;
    g.fillStyle = COL.rockS;
    for(let i = 0; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0] - o, y + s[1] - o, s[2] + o * 2, s[3] + o * 2); }
    for(let i = 0; i < c.pebbles.length; i++){ const p = c.pebbles[i]; g.fillRect(x + p[0] - o, y + p[1] - o, p[2] + o * 2, p[3] + o * 2); }
    g.fillStyle = COL.line;
    for(let i = 0; i < S.length; i++){ const s = S[i]; g.fillRect(x + s[0], y + s[1], s[2], s[3]); }
    for(let i = 0; i < c.pebbles.length; i++){ const p = c.pebbles[i]; g.fillRect(x + p[0], y + p[1], p[2], p[3]); }
    // mặt sáng trên-trái (tầng đỉnh + góc trái tầng giữa)
    const t = S[0], m = S[1];
    g.fillStyle = COL.pale;
    g.fillRect(x + t[0], y + t[1], q4(t[2] * 0.618), t[3]);
    g.fillRect(x + m[0], y + m[1], q4(m[2] * 0.382), Math.max(G, q4(m[3] * 0.382)));
    // bóng phải-dưới: cột phải các tầng giữa/dưới + đáy
    g.fillStyle = COL.rockS;
    for(let i = 1; i < 4; i++){ const s = S[i]; const sw2 = Math.max(G, q4(s[2] * 0.196)); g.fillRect(x + s[0] + s[2] - sw2, y + s[1], sw2, s[3]); }
    const b = S[3]; g.fillStyle = COL.rockS; g.fillRect(x + b[0], y + b[1], b[2], b[3]);
    // dither Bayer chuyển bóng tầng giữa-dưới
    const l2 = S[2]; dither(g, x + l2[0], y + l2[1], l2[2], l2[3], COL.rockS, 6);
    // chỏm cỏ trên đỉnh
    if(c.cap){ const cp = c.cap;
      g.fillStyle = COL.grass; g.fillRect(x + cp[0], y, cp[1], G);
      g.fillStyle = COL.grassM; g.fillRect(x + cp[0] + G, y + G, Math.max(G, cp[1] - G * 2), G);
      g.fillStyle = COL.grassD; g.fillRect(x + cp[0], y + G * 2, G, G);
    }
    // sỏi bay: mặt sáng trên
    g.fillStyle = COL.pale;
    for(let i = 0; i < c.pebbles.length; i++){ const p = c.pebbles[i]; g.fillRect(x + p[0], y + p[1], p[2], Math.max(2, q4(p[3] * 0.382))); }
  }
  function drawRocks(g, x0, y0, w, h, lod){
    const Cc = ROCK.C, pct = lod === 2 ? ROCK.pctOv : ROCK.pct, pad = 208;
    const cx0 = Math.floor((x0 - pad) / Cc), cx1 = Math.floor((x0 + w + pad) / Cc);
    const cy0 = Math.floor((y0 - pad) / Cc), cy1 = Math.floor((y0 + h + pad) / Cc);
    for(let cx = cx0; cx <= cx1; cx++) for(let cy = cy0; cy <= cy1; cy++){
      const hh = hash(cx, cy, ROCK.seed);
      if(hh % 1000 >= pct) continue;
      const c = rockShape(hh, lod);
      const sx = Math.max(G, Cc - c.sw - 48), sy = Math.max(G, Cc - c.sh - 48);
      const px = q4(cx * Cc + 24 + ((hh >>> 8) % sx));
      const py = q4(cy * Cc + 24 + ((((hh >>> 18) & 1023) / 1024) * sy));
      if(px + c.sw < x0 - 8 || px > x0 + w + 8 || py + c.sh < y0 - 8 || py > y0 + h + 8) continue;
      drawRock(g, px, py, c, lod);
      V94C.rocks++;
    }
  }
  // ---- chim nhỏ (chữ V pixel, đàn 1–3 con) và diều giấy nhỏ ----
  const BIRD = { C: 1112, pct: 382, seed: 577 };
  function bird(g, bx, by, col){
    g.fillStyle = col;
    g.fillRect(bx - 8, by - 4, 4, 4); g.fillRect(bx - 4, by, 4, 4);
    g.fillRect(bx, by + 4, 4, 4);
    g.fillRect(bx + 4, by, 4, 4); g.fillRect(bx + 8, by - 4, 4, 4);
  }
  function drawBirds(g, x0, y0, w, h, seed){
    const Cc = BIRD.C, pad = 64, offs = [[0, 0], [24, -12], [-20, 8]];
    const cx0 = Math.floor((x0 - pad) / Cc), cx1 = Math.floor((x0 + w + pad) / Cc);
    const cy0 = Math.floor((y0 - pad) / Cc), cy1 = Math.floor((y0 + h + pad) / Cc);
    for(let cx = cx0; cx <= cx1; cx++) for(let cy = cy0; cy <= cy1; cy++){
      const hh = hash(cx, cy, seed);
      if(hh % 1000 >= BIRD.pct) continue;
      const n = 1 + ((hh >>> 8) % 3);
      const rnd = rndOf(hh ^ 0x77aa1234);
      const bx = q4(cx * Cc + 24 + ((hh >>> 11) % (Cc - 80)));
      const by = q4(cy * Cc + 24 + ((((hh >>> 20) & 1023) / 1024) * (Cc - 80)));
      const col = ((hh >>> 3) & 1) ? COL.rockS : COL.rockD;
      if(bx + 36 < x0 || bx - 36 > x0 + w || by + 28 < y0 || by - 24 > y0 + h) continue;
      for(let i = 0; i < n; i++){
        const x = bx + offs[i][0] + q4((rnd() - 0.5) * 12), y = by + offs[i][1] + q4((rnd() - 0.5) * 8);
        if(x + 16 < x0 || x - 16 > x0 + w || y + 12 < y0 || y - 8 > y0 + h) continue;
        bird(g, x, y, col); V94C.birds++;
      }
    }
  }
  const KITE = { C: 1792, pct: 382, seed: 733 };
  const KITE_PAL = [
    [COL.red, COL.gold, COL.plum],
    [COL.purple, COL.pink, COL.rockD],
    [COL.orange, COL.gold, COL.plum]
  ];
  function kite(g, kx, ky, pal){
    // đuôi: dây 2px gấp khúc + nơ
    g.fillStyle = pal[2];
    g.fillRect(kx + 3, ky + 10, 2, 10); g.fillRect(kx - 3, ky + 20, 2, 10); g.fillRect(kx + 2, ky + 30, 2, 10);
    g.fillStyle = pal[0]; g.fillRect(kx + 2, ky + 14, 8, 4); g.fillRect(kx - 8, ky + 24, 8, 4);
    g.fillStyle = pal[1]; g.fillRect(kx + 4, ky + 34, 8, 4);
    // cánh diều: 4 tấm úp thành hình thoi, nửa trái sáng, nửa phải tối; viền 1px cùng tông đậm
    const rows = [[4, 0], [12, 4], [12, 8], [4, 12]];
    g.fillStyle = pal[2];
    for(let i = 0; i < 4; i++){ const r = rows[i], wR = r[0]; g.fillRect(kx - wR / 2 - 1, ky - 8 + r[1] - 1, wR + 2, 6); }
    for(let i = 0; i < 4; i++){
      const r = rows[i], wR = r[0], xR = kx - wR / 2, yR = ky - 8 + r[1];
      g.fillStyle = i < 2 ? pal[0] : pal[1]; g.fillRect(xR, yR, wR / 2, 4);
      g.fillStyle = i < 2 ? pal[1] : pal[0]; g.fillRect(xR + wR / 2, yR, wR / 2, 4);
    }
  }
  function drawKites(g, x0, y0, w, h, seed){
    const Cc = KITE.C, pad = 64;
    const cx0 = Math.floor((x0 - pad) / Cc), cx1 = Math.floor((x0 + w + pad) / Cc);
    const cy0 = Math.floor((y0 - pad) / Cc), cy1 = Math.floor((y0 + h + pad) / Cc);
    for(let cx = cx0; cx <= cx1; cx++) for(let cy = cy0; cy <= cy1; cy++){
      const hh = hash(cx, cy, seed);
      if(hh % 1000 >= KITE.pct) continue;
      const kx = q4(cx * Cc + 40 + ((hh >>> 8) % (Cc - 120)));
      const ky = q4(cy * Cc + 40 + ((((hh >>> 18) & 1023) / 1024) * (Cc - 120)));
      if(kx + 24 < x0 || kx - 24 > x0 + w || ky + 48 < y0 || ky - 16 > y0 + h) continue;
      kite(g, kx, ky, KITE_PAL[(hh >>> 5) % KITE_PAL.length]);
      V94C.kites++;
    }
  }
  // ---- móc vào lõi: vẽ cảnh nền SAU vách đá, TRƯỚC khi lõi cắt khối/cầu/quảng trường ----
  // Vẽ mây/đá/chim/diều ra canvas nháp cùng cỡ ô, cắt (destination-out) vùng dưới khối (vách + bóng đổ) và gốc đá
  // quảng trường rồi mới ghép lên lớp nền. Không dùng clip evenodd vì các khối v94a chồng lên nhau (53 khối, nhiều cặp
  // giao nhau) — chồng 2 lần sẽ đảo chẵn lẻ và để mây lọt lên vách; destination-out từng hình chữ nhật thì cắt đúng hợp.
  const v94cCv = [null];
  function v94cNhap(w, h){ let c = v94cCv[0]; if(!c) c = v94cCv[0] = document.createElement('canvas'); if(c.width !== w || c.height !== h){ c.width = w; c.height = h; } return c; }
  function v94cVe(g, x0, y0, w, h, lod){
    if(!V94.on) return;
    const t0 = (typeof performance === 'object' && performance.now) ? performance.now() : 0;
    const P = V94.pl, x1 = x0 + w, y1 = y0 + h, cv = g.canvas, T = g.getTransform();
    const sc = v94cNhap(cv.width, cv.height), sg = sc.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, sc.width, sc.height);
    sg.setTransform(T);
    drawClouds(sg, x0, y0, w, h, lod, TIERS[0], 0x94c1);
    drawRocks(sg, x0, y0, w, h, lod);
    drawClouds(sg, x0, y0, w, h, lod, TIERS[1], 0x94c2);
    drawClouds(sg, x0, y0, w, h, lod, TIERS[2], 0x94c3);
    if(lod <= 1){ drawBirds(sg, x0, y0, w, h, BIRD.seed); drawKites(sg, x0, y0, w, h, KITE.seed); }
    sg.globalCompositeOperation = 'destination-out';
    for(const b of V94.khoi){
      if(b.x1 < x0 || b.x0 > x1 || b.y1 + V94.CAO + 76 < y0 || b.y1 + 4 > y1) continue;
      sg.fillRect(b.x0, b.y1 + 4, b.x1 - b.x0, V94.CAO + 72);
    }
    if(P) sg.fillRect(P.x - P.r, P.y, P.r * 2, V94.CAO + 72);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(sc, 0, 0); g.restore();
    V94C.tiles++;
    if(t0) V94C.ms += (performance.now() - t0);
  }
  V94.hook.truoc.push(v94cVe);
})();
