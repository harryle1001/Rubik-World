// v94i · NHẸ FPS: giảm giá nướng v94a–d + chống nghẽn v80a + bỏ vẽ biển/bờ thừa trên điện thoại.
// Không vẽ thêm; không sửa v94a–d; tắt hoàn toàn theo V94.on (?nov94).
const V94I = {
  on: typeof V94 === 'object' && V94.on === true,
  ready: false,
  CELL: 512,
  cells: new Map(),
  vachCache: null,
  bayerPat: new Map(),
  pavPat: null,
  glowPat: null,
  stat: { skyTile: 0, fullTile: 0, landTile: 0, v94Ms: 0, jobsDropped: 0 }
};
try { window.V94I = V94I; } catch (e) {}

(function () {
  if (!V94I.on) return;

  const G = V94.GRID || 4, TAU = Math.PI * 2;
  const q4 = v => Math.round(v / G) * G;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const BANG = (typeof V90 === 'object' && V90.BANG) ? V90.BANG : null;
  const CB = (i, d) => (BANG && BANG[i]) ? BANG[i] : d;
  const hk = (cx, cy) => cx + ',' + cy;

  // ---------- 1. Cached Bayer / Paving / Glow CanvasPatterns ----------
  function makePattern(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    return g.createPattern(c, 'repeat');
  }

  // Pattern dither 8px (cho v94Troi & v94c)
  function pat8(col, thr) {
    const key = col + '|' + thr;
    let p = V94I.bayerPat.get(key);
    if (p) return p;
    p = makePattern(32, 32, (g) => {
      g.fillStyle = col;
      for (let by = 0; by < 4; by++) {
        for (let bx = 0; bx < 4; bx++) {
          if (BAYER[by * 4 + bx] < thr) g.fillRect(bx * 8, by * 8, 8, 8);
        }
      }
    });
    V94I.bayerPat.set(key, p);
    return p;
  }

  // Pattern phiến lát 16px + mạch vữa C1 (cho v94d dApron) — khớp 100% toạ độ thế giới mod 64
  function getPavPat() {
    if (V94I.pavPat) return V94I.pavPat;
    const C1 = '#6e7690', C2 = '#9aa2b8';
    V94I.pavPat = makePattern(64, 64, (g) => {
      g.fillStyle = C2;
      for (let iy = 0; iy < 4; iy++) {
        for (let ix = 0; ix < 4; ix++) {
          if (BAYER[(iy << 2) | ix] < 6) g.fillRect(ix * 16, iy * 16, 16, 16);
        }
      }
      g.fillStyle = C1;
      for (let k = 0; k < 64; k += 16) {
        g.fillRect(k, 0, 1, 64);
        g.fillRect(0, k, 64, 1);
      }
    });
    return V94I.pavPat;
  }

  // Pattern ánh sáng đèn 4px (cho v94b glow) — kích thước 16×16, ô 3×3 giống fillRect(gx, gy, 3, 3)
  function getGlowPats() {
    if (V94I.glowPat) return V94I.glowPat;
    const mk = (col, thr, ox) => makePattern(16, 16, (g) => {
      g.fillStyle = col;
      for (let iy = 0; iy < 4; iy++) {
        for (let ix = 0; ix < 4; ix++) {
          const bix = (ix + ox) & 3;
          if (BAYER[(iy << 2) | bix] < thr) g.fillRect(ix * 4, iy * 4, 3, 3);
        }
      }
    });
    V94I.glowPat = {
      w0: mk(CB(38, '#ffe58a'), 12, 0), w1: mk(CB(38, '#ffe58a'), 11, 0),
      s10: mk(CB(27, '#f4c04e'), 8, 0), s11: mk(CB(27, '#f4c04e'), 7, 0),
      s20: mk(CB(26, '#e8913a'), 4, 0),
      sh: mk(CB(15, '#4a5066'), 5, 2) // bay(gx+2, gy) ≈ dịch 0..2 theo D=4: thực tế (gx+2)>>2 == gx>>2 nên cùng phase; giữ đủ tối nhẹ
    };
    return V94I.glowPat;
  }

  // ---------- 2. Spatial index + Precomputed Vach geometry ----------
  function ensureCell(cx, cy) {
    const k = hk(cx, cy);
    let c = V94I.cells.get(k);
    if (!c) {
      c = { hasLand: false, full: false, khoi: [], cau: [], cliffs: [], bItems: [], bRuns: [], bPiers: [], dBlocks: [], dPlazas: [], dHoles: [] };
      V94I.cells.set(k, c);
    }
    return c;
  }

  function addRectToCells(x0, y0, x1, y1, fn) {
    const C = V94I.CELL;
    const cx0 = Math.floor(x0 / C), cx1 = Math.floor(x1 / C);
    const cy0 = Math.floor(y0 / C), cy1 = Math.floor(y1 / C);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) fn(ensureCell(cx, cy), cx, cy);
    }
  }

  function precomputeVach(b) {
    const H = V94.CAO, rnd = v94Rnd(((b.x0 * 73856093) ^ (b.y0 * 19349663)) >>> 0 || 7);
    const w = b.x1 - b.x0, yv = b.y1, X0 = b.x0 + 12, X1 = b.x1 - 12, Y0 = yv + 8, Y1 = Y0 + H - 14, t = v94q(Math.min(w * 0.18, 56));
    const sy = Y1 + 44, hb = Y1 - Math.round(H * 0.382);
    const strata = [], hi = [], ledges = [], cracks = [], stals = [];
    for (let k = 1; k < 4; k++) {
      const yy = Y0 + Math.round(H * 0.24 * k) + ((rnd() * 8) | 0), ins = Math.round(t * (yy - Y0) / (Y1 - Y0));
      strata.push([X0 + ins + 6 + ((rnd() * 20) | 0), yy, 30 + ((rnd() * 60) | 0), 4]);
    }
    for (let k = 0; k < 3; k++) {
      const yy = Y0 + 16 + ((rnd() * (H - 44)) | 0);
      hi.push([X0 + t / 2 + ((rnd() * (w - 70)) | 0), yy, 14, 4]);
    }
    for (let k = 0; k < 2; k++) {
      const bw = 40 + ((rnd() * 70) | 0), bx = X0 + t + ((rnd() * Math.max(8, w - 24 - 2 * t - bw)) | 0), by = Y0 + 14 + ((rnd() * 30) | 0);
      ledges.push([bx, by, bw]);
    }
    for (let k = 0; k < 3; k++) {
      const cx = X0 + t + ((rnd() * Math.max(8, w - 24 - 2 * t)) | 0), cy = Y0 + 20 + ((rnd() * 20) | 0);
      cracks.push([cx, cy, 26 + ((rnd() * 40) | 0)]);
    }
    let x = X0 + t;
    while (x < X1 - t - 20) {
      const bw = v94q(16 + rnd() * 26), bd = v94q(16 + rnd() * 44);
      stals.push([x, bw, bd]);
      x += bw;
    }
    return { b, w, yv, X0, X1, Y0, Y1, t, sy, hb, strata, hi, ledges, cracks, stals };
  }

  function build() {
    if (V94I.ready) return true;
    if (!V94.ready && !(typeof v94Build === 'function' && v94Build())) return false;
    if (typeof V94D === 'object' && V94D.apply && !V94D.applied) V94D.apply(false);
    if (typeof V94B === 'object' && !V94B.ready && V94B.b) {
      // kích hoạt build() của v94b nếu chưa chạy
      try {
        const tmp = document.createElement('canvas'); tmp.width = tmp.height = 1;
        const g = tmp.getContext('2d');
        if (origHooks.v94b) origHooks.v94b(g, -999999, -999999, 1, 1, 2);
      } catch (e) {}
    }

    V94I.cells.clear();
    V94I.vachCache = new Map();

    // 1. Khoi & cliffs
    for (const b of V94.khoi) {
      V94I.vachCache.set(b, precomputeVach(b));
      addRectToCells(b.x0 - 4, b.y0 - 4, b.x1 + 4, b.y1 + 4, (c) => {
        c.hasLand = true;
        c.khoi.push(b);
      });
      // Cliff + shadow range: y from b.y1 - 8 to b.y1 + CAO + 76
      addRectToCells(b.x0, b.y1 - 8, b.x1, b.y1 + V94.CAO + 76, (c) => {
        c.cliffs.push(b);
      });
    }

    // 2. Plaza trung tâm
    if (V94.pl) {
      const P = V94.pl;
      addRectToCells(P.x - P.r - 4, P.y - P.r - 4, P.x + P.r + 4, P.y + P.r + 4, (c) => { c.hasLand = true; });
      addRectToCells(P.x - P.r, P.y, P.x + P.r, P.y + V94.CAO + 72, (c) => { c.hasPlazaCliff = true; });
    }

    // 3. Cau
    for (const s of V94.cau) {
      const pad = s.hw + 4;
      addRectToCells(Math.min(s.x1, s.x2) - pad, Math.min(s.y1, s.y2) - pad, Math.max(s.x1, s.x2) + pad, Math.max(s.y1, s.y2) + pad, (c) => {
        c.hasLand = true;
        c.cau.push(s);
      });
    }

    // 4. V94B items
    if (typeof V94B === 'object' && V94B.ready) {
      for (const bd of V94B.b) {
        addRectToCells(bd.x0 - 80, bd.y0 - 80, bd.x1 + 80, bd.y1 + 80, (c) => { c.bItems.push(bd); });
      }
      for (const r of V94B.runs) {
        const bb = r.bbox;
        addRectToCells(bb[0], bb[1], bb[2], bb[3], (c) => { c.bRuns.push(r); });
      }
      for (const q of V94B.piers) {
        const rad = q.bw + 24;
        addRectToCells(q.x - rad, q.y - rad, q.x + rad, q.y + rad, (c) => { c.bPiers.push(q); });
      }
    }

    // 5. V94D items
    if (typeof V94D === 'object' && V94D.applied) {
      for (const k of V94D.blocks) {
        const b = k.b;
        addRectToCells(b.x0 - 2, b.y0 - 2, b.x1 + 2, b.y1 + 2, (c) => { c.dBlocks.push(k); });
      }
      for (const p of V94D.plazas) {
        addRectToCells(p.x - p.r - 2, p.y - p.r - 2, p.x + p.r + 2, p.y + p.r + 2, (c) => { c.dPlazas.push(p); });
      }
      for (const hl of V94D.signHoles) {
        addRectToCells(hl.x, hl.y, hl.x + hl.w, hl.y + hl.h, (c) => { c.dHoles.push(hl); });
      }
    }

    // 6. Đánh dấu ô nằm hoàn toàn bên trong một khối (không cần sky/mask/cliff/v94c/v94d)
    const C = V94I.CELL;
    for (const [key, c] of V94I.cells) {
      if (c.cliffs.length || c.hasPlazaCliff || c.bRuns.length || c.bPiers.length || c.dPlazas.length) continue;
      const [cx, cy] = key.split(',').map(Number);
      const x0 = cx * C, y0 = cy * C, x1 = x0 + C, y1 = y0 + C;
      // Nếu có bItems (lamp glow có thể tràn vào 76px từ mép b) → không skip hoàn toàn nếu cạnh gần
      let edgeNear = false;
      for (const bd of c.bItems) {
        if (!(x0 >= bd.x0 + 84 && x1 <= bd.x1 - 84 && y0 >= bd.y0 + 84 && y1 <= bd.y1 - 84)) { edgeNear = true; break; }
      }
      if (edgeNear) continue;
      for (const b of c.khoi) {
        if (x0 >= b.x0 + 28 && x1 <= b.x1 - 28 && y0 >= b.y0 + 28 && y1 <= b.y1 - 28) {
          c.full = true;
          break;
        }
      }
    }

    V94I.ready = true;
    return true;
  }

  function queryBox(x0, y0, w, h) {
    const C = V94I.CELL;
    const cx0 = Math.floor(x0 / C), cx1 = Math.floor((x0 + w - 0.01) / C);
    const cy0 = Math.floor(y0 / C), cy1 = Math.floor((y0 + h - 0.01) / C);
    if (cx0 === cx1 && cy0 === cy1) {
      return V94I.cells.get(hk(cx0, cy0)) || null;
    }
    const res = { hasLand: false, full: false, hasPlazaCliff: false, khoi: [], cau: [], cliffs: [], bItems: [], bRuns: [], bPiers: [], dBlocks: [], dPlazas: [], dHoles: [] };
    const seen = new Set();
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const c = V94I.cells.get(hk(cx, cy));
        if (!c) continue;
        if (c.hasLand) res.hasLand = true;
        if (c.hasPlazaCliff) res.hasPlazaCliff = true;
        for (const v of c.khoi) if (!seen.has(v)) { seen.add(v); res.khoi.push(v); }
        for (const v of c.cau) if (!seen.has(v)) { seen.add(v); res.cau.push(v); }
        for (const v of c.cliffs) { const ck = 'cl_' + v.id + '_' + v.x0; if (!seen.has(ck)) { seen.add(ck); res.cliffs.push(v); } }
        for (const v of c.bItems) if (!seen.has(v)) { seen.add(v); res.bItems.push(v); }
        for (const v of c.bRuns) if (!seen.has(v)) { seen.add(v); res.bRuns.push(v); }
        for (const v of c.bPiers) if (!seen.has(v)) { seen.add(v); res.bPiers.push(v); }
        for (const v of c.dBlocks) if (!seen.has(v)) { seen.add(v); res.dBlocks.push(v); }
        for (const v of c.dPlazas) if (!seen.has(v)) { seen.add(v); res.dPlazas.push(v); }
        for (const v of c.dHoles) if (!seen.has(v)) { seen.add(v); res.dHoles.push(v); }
      }
    }
    return res;
  }

  // ---------- 3. Vẽ nhanh v94a (trời + vách đá cắt theo tile) ----------
  function fastTroi(g, x0, y0, w, h, lod) {
    const H = V46L.H, bang = ['#4aa3e0', '#69b9e8', '#8fd3f4', '#c6e8f6'];
    const k = y => Math.min(3, Math.max(0, Math.floor((1 - y / H) * 4 - 0.0001)));
    g.fillStyle = bang[k(y0 + h / 2)];
    g.fillRect(x0, y0, w, h);
    if (lod !== 0) return;
    for (let i = 0; i < 4; i++) {
      const yb = H * (1 - i / 4);
      if (yb < y0 - 16 || yb > y0 + h + 16) continue;
      const col = bang[Math.max(0, k(yb - 8))];
      // V94a vẽ ô 8×8 lệch chéo tại yb-8..yb+8 theo chu kỳ 16×16
      const key = 'troi_' + col;
      let p = V94I.bayerPat.get(key);
      if (!p) {
        p = makePattern(16, 16, (pg) => { pg.fillStyle = col; pg.fillRect(0, 8, 8, 8); pg.fillRect(8, 0, 8, 8); });
        V94I.bayerPat.set(key, p);
      }
      g.fillStyle = p;
      g.fillRect(x0, yb - 8, w, 16);
    }
  }

  function fastVach(g, b, x0, x1, lod) {
    const V = V94I.vachCache.get(b);
    if (!V) { v94Vach(g, b, lod); return; }
    const { w, yv, X0, X1, Y0, Y1, t, sy, hb, strata, hi, ledges, cracks, stals } = V;
    const cx0 = Math.max(X0, x0 - 4), cx1 = Math.min(X1, x1 + 4);
    const bx0 = Math.max(b.x0 + 8, x0), bx1 = Math.min(b.x1 - 8, x1);

    // Bóng đổ xuống tầng mây
    g.fillStyle = '#3b8bc7';
    g.beginPath(); g.moveTo(X0 + t, sy); g.lineTo(X1 - t, sy); g.lineTo(X1 - t - 34, sy + 26); g.lineTo(X0 + t + 34, sy + 26); g.closePath(); g.fill();
    if (lod === 0) {
      const dx0 = Math.max(X0 + t + 34, Math.floor(x0 / 16) * 16), dx1 = Math.min(X1 - t - 34, x1);
      if (dx1 > dx0) {
        let p = V94I.bayerPat.get('shad_4a');
        if (!p) { p = makePattern(16, 8, (pg) => { pg.fillStyle = '#4aa3e0'; pg.fillRect(0, 0, 8, 8); }); V94I.bayerPat.set('shad_4a', p); }
        g.fillStyle = p;
        // khớp toạ độ X0+t+34 theo step 16
        const phase = ((X0 + t + 34) & 15);
        if (phase === 0) g.fillRect(dx0, sy + 26, dx1 - dx0, 8);
        else for (let x = X0 + t + 34; x < dx1; x += 16) if (x + 8 > dx0) g.fillRect(x, sy + 26, 8, 8);
      }
    }

    if (bx1 > bx0) {
      g.fillStyle = '#5a3b2e'; g.fillRect(bx0, yv - 6, bx1 - bx0, 14);
      g.fillStyle = '#84553a'; g.fillRect(bx0, yv - 6, bx1 - bx0, 6);
    }

    g.fillStyle = '#6e7690'; g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1, Y0); g.lineTo(X1 - t, Y1); g.lineTo(X0 + t, Y1); g.closePath(); g.fill();
    g.fillStyle = '#4a5066'; g.beginPath(); g.moveTo(X0 + (X1 - X0) * 0.618, Y0); g.lineTo(X1, Y0); g.lineTo(X1 - t, Y1); g.lineTo(X0 + t + (X1 - X0 - 2 * t) * 0.618, Y1); g.closePath(); g.fill();
    if (cx1 > cx0) { g.fillStyle = '#9aa2b8'; g.fillRect(cx0, Y0, cx1 - cx0, 4); }

    if (lod < 2) {
      g.fillStyle = '#4a5066';
      for (const s of strata) if (s[0] + s[2] >= x0 && s[0] <= x1) g.fillRect(s[0], s[1], s[2], s[3]);
      g.fillStyle = '#9aa2b8';
      for (const s of hi) if (s[0] + s[2] >= x0 && s[0] <= x1) g.fillRect(s[0], s[1], s[2], s[3]);
    }

    g.fillStyle = '#3a4058';
    g.beginPath(); g.moveTo(X0 + Math.round(t * (hb - Y0) / (Y1 - Y0)), hb); g.lineTo(X1 - Math.round(t * (hb - Y0) / (Y1 - Y0)), hb); g.lineTo(X1 - t, Y1); g.lineTo(X0 + t, Y1); g.closePath(); g.fill();

    if (lod < 2) {
      for (const l of ledges) {
        if (l[0] + l[2] < x0 || l[0] > x1) continue;
        g.fillStyle = '#6e7690'; g.fillRect(l[0], l[1], l[2], 16);
        g.fillStyle = '#9aa2b8'; g.fillRect(l[0], l[1], l[2], 4);
        g.fillStyle = '#2b3042'; g.fillRect(l[0], l[1] + 16, l[2], 6);
      }
      g.fillStyle = '#2b3042';
      for (const cr of cracks) {
        if (cr[0] + 8 < x0 || cr[0] > x1) continue;
        g.fillRect(cr[0], cr[1], 4, cr[2]);
        g.fillRect(cr[0] + 4, cr[1] + 20, 4, 14);
      }
      const hx0 = Math.max(X0 + t, x0 - 16), hx1 = Math.min(X1 - t, x1 + 16);
      if (hx1 > hx0) {
        const startX = X0 + t + Math.max(0, Math.floor((hx0 - (X0 + t)) / 16)) * 16;
        g.fillStyle = '#2b3042';
        for (let x = startX; x < hx1; x += 16) { g.fillRect(x, hb - 8, 8, 8); g.fillRect(x + 8, hb, 8, 8); }
      }
    }
    if (cx1 > cx0) { g.fillStyle = '#e8c08a'; g.fillRect(cx0, Y0, cx1 - cx0, 2); }

    g.fillStyle = '#4a5066';
    g.beginPath();
    let hasStal = false;
    for (const s of stals) {
      if (s[0] + s[1] < x0 || s[0] > x1) continue;
      hasStal = true;
      g.moveTo(s[0], Y1 - 2); g.lineTo(s[0] + s[1], Y1 - 2); g.lineTo(s[0] + s[1] / 2, Y1 + s[2]); g.closePath();
    }
    if (hasStal) g.fill();
    if (lod === 0) {
      const lx0 = Math.max(X0 + t, x0), lx1 = Math.min(X1 - t, x1);
      if (lx1 > lx0) { g.fillStyle = '#1f2433'; g.fillRect(lx0, Y1 - 3, lx1 - lx0, 2); }
    }
  }

  // ---------- 4. Fast v94c (pat8 dither + shape cache + skip scratch khi không đè vách) ----------
  const shapeCache = new Map();
  const cBayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function cHash(a, b, c) {
    let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function cRndOf(s) { s = (s >>> 0) || 7; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  const COL94C = {
    white: CB(20, '#ffffff'), snow: CB(19, '#e4ecf4'), pale: CB(18, '#c8cedd'), line: CB(17, '#9aa2b8'),
    rockS: CB(16, '#6e7690'), rockD: CB(15, '#4a5066'),
    grass: CB(4, '#7fc25c'), grassM: CB(3, '#5aa24d'), grassD: CB(2, '#3e8045'),
    red: CB(28, '#d8483e'), gold: CB(27, '#f4c04e'), purple: CB(30, '#8b5fc0'), pink: CB(29, '#ff9fc0'),
    orange: CB(26, '#e8913a'), plum: CB(31, '#6b2f4a')
  };
  const TIERS94C = [
    { id: 1, C: 424, pct: 618, wMin: 110, wMax: 262, hMin: 16, hMax: 26, rows: 3, pal: 0 },
    { id: 2, C: 688, pct: 618, wMin: 178, wMax: 424, hMin: 26, hMax: 42, rows: 4, pal: 1 },
    { id: 3, C: 1112, pct: 382, wMin: 424, wMax: 686, hMin: 42, hMax: 68, rows: 4, pal: 2 }
  ];
  const PALS94C = [
    { body: COL94C.snow, hi: COL94C.white, sh: COL94C.pale, deep: COL94C.pale, line: COL94C.pale },
    { body: COL94C.white, hi: COL94C.white, sh: COL94C.snow, deep: COL94C.pale, line: COL94C.line },
    { body: COL94C.white, hi: COL94C.white, sh: COL94C.snow, deep: COL94C.pale, line: COL94C.line }
  ];
  function fastCloudShape(hh, t, lod) {
    const key = 'c_' + hh + '_' + t.id + '_' + (lod === 2 ? 2 : 0);
    let c = shapeCache.get(key);
    if (c) return c;
    const rnd = cRndOf(hh ^ 0x51ed270b);
    let sw, sh;
    if (lod === 2) { sw = q4(t.wMax * (0.618 + rnd() * 0.382)); sh = q4(t.hMax * (0.618 + rnd() * 0.382)); }
    else { sw = q4(t.wMin + ((hh >>> 5) % (t.wMax - t.wMin + G))); sh = q4(t.hMin + ((hh >>> 13) % (t.hMax - t.hMin + G))); }
    sw = Math.max(26, sw); sh = Math.max(12, sh);
    const hs = [Math.max(G, q4(sh * 0.382))];
    if (hs[0] > sh - G) hs[0] = Math.max(G, sh - G);
    let rest = sh - hs[0];
    const maxRows = lod === 2 ? 2 : t.rows;
    while (rest >= G && hs.length < maxRows) {
      let h = hs.length === maxRows - 1 ? rest : Math.max(G, q4(sh * 0.262));
      if (h > rest) h = rest;
      if (h < G) break;
      hs.push(h); rest -= h;
    }
    if (rest > 0) hs[hs.length - 1] += rest;
    const slabs = [];
    let y = sh - hs[0];
    slabs.push([0, y, sw, hs[0]]);
    let w = sw;
    for (let i = 1; i < hs.length; i++) {
      let w2 = Math.max(G * 3, q4(w * (0.74 + rnd() * 0.24)));
      if (w2 > w) w2 = w;
      const off = q4((sw - w2) * (0.2 + rnd() * 0.6));
      y -= hs[i]; slabs.push([off, y, w2, hs[i]]); w = w2;
    }
    if (lod !== 2 && sw >= 178 && rnd() < 0.62) {
      const bw = Math.max(G * 4, q4(sw * (0.262 + rnd() * 0.1))), bh = Math.max(G, q4(sh * 0.262));
      const bx = q4((sw - bw) * (rnd() < 0.5 ? 0.12 : 0.88)), by = sh - hs[0] - bh;
      if (by >= 0) slabs.push([bx, by, bw, bh]);
    }
    c = { w: sw, h: sh, slabs };
    if (shapeCache.size > 600) shapeCache.clear();
    shapeCache.set(key, c);
    return c;
  }
  function fastRockShape(hh, lod) {
    const key = 'r_' + hh + '_' + (lod === 2 ? 2 : 0);
    let c = shapeCache.get(key);
    if (c) return c;
    const rnd = cRndOf(hh ^ 0x2f8b3c1d);
    const sizes = lod === 2 ? [110, 178] : [42, 68, 110, 178];
    const sw = sizes[(hh >>> 5) % sizes.length];
    const sh0 = Math.max(G * 3, q4(sw * (0.618 + rnd() * 0.382)));
    const hs = [Math.max(G, q4(sh0 * 0.262)), Math.max(G, q4(sh0 * 0.382)), Math.max(G, q4(sh0 * 0.236)), Math.max(G, q4(sh0 * 0.146))];
    hs[1] += sh0 - (hs[0] + hs[1] + hs[2] + hs[3]);
    if (hs[1] < G) { hs[0] += hs[1] - G; hs[1] = G; }
    const sh = hs[0] + hs[1] + hs[2] + hs[3], wf = [0.618, 1, 0.618, 0.382], slabs = [];
    let y = 0;
    for (let i = 0; i < 4; i++) {
      let wi = Math.max(G * 2, q4(sw * wf[i])); if (wi > sw) wi = sw;
      let x = q4((sw - wi) / 2);
      if (i !== 1) { const jt = q4((rnd() - 0.5) * sw * 0.08); x = Math.max(0, Math.min(sw - wi, x + jt)); }
      slabs.push([x, y, wi, hs[i]]); y += hs[i];
    }
    const pebbles = [], np = sw >= 110 ? 2 : 1;
    for (let i = 0; i < np; i++) {
      if (rnd() < 0.3) continue;
      const ps = [G, 8, 12][(rnd() * 3) | 0], side = rnd() < 0.5 ? 0.08 : 0.58;
      pebbles.push([q4(sw * side + rnd() * sw * 0.25), sh + 8 + q4(rnd() * 18), ps, ps]);
    }
    const top = slabs[0];
    const cap = top[2] >= 16 ? [top[0] + q4((top[2] - q4(top[2] * 0.8)) / 2), Math.max(G * 3, q4(top[2] * 0.8))] : null;
    c = { sw, sh: sh + 40, slabs, pebbles, cap };
    if (shapeCache.size > 600) shapeCache.clear();
    shapeCache.set(key, c);
    return c;
  }

  let v94cSc = null;
  function fastV94c(g, x0, y0, w, h, lod, info) {
    const t0 = performance.now();
    const cliffs = info ? info.cliffs : V94.khoi;
    const hasPlaza = info ? info.hasPlazaCliff : !!V94.pl;
    const x1 = x0 + w, y1 = y0 + h;
    let needMask = hasPlaza;
    if (!needMask) {
      for (const b of cliffs) {
        if (!(b.x1 < x0 || b.x0 > x1 || b.y1 + V94.CAO + 76 < y0 || b.y1 + 4 > y1)) { needMask = true; break; }
      }
    }
    const sg = g;
    let clipped = false;
    if (needMask) {
      // Cắt lỗ vùng vách đá bằng clip evenodd (giống hệt vùng destination-out của v94c) — không cần canvas nháp 512²/2048²
      sg.save();
      sg.beginPath();
      sg.rect(x0 - 4, y0 - 4, w + 8, h + 8);
      // Nếu <= 1 vách cắt qua tile thì dùng clip evenodd trực tiếp; nhiều vách chồng thì dùng canvas nháp nhưng chỉ clear/draw vùng (px0,py0,pw,ph)
      let clipCnt = hasPlaza && V94.pl ? 1 : 0;
      const rects = [];
      for (const b of cliffs) {
        if (b.x1 < x0 || b.x0 > x1 || b.y1 + V94.CAO + 76 < y0 || b.y1 + 4 > y1) continue;
        rects.push([b.x0, b.y1 + 4, b.x1 - b.x0, V94.CAO + 72]);
        clipCnt++;
      }
      if (clipCnt <= 1) {
        for (const r of rects) sg.rect(r[0], r[1], r[2], r[3]);
        if (hasPlaza && V94.pl) { const P = V94.pl; sg.rect(P.x - P.r, P.y, P.r * 2, V94.CAO + 72); }
        sg.clip('evenodd');
        needMask = false;
        clipped = true;
      } else {
        sg.restore();
      }
    }
    let sc = null, dstG = sg, T = null, px0 = 0, py0 = 0, pw = 0, ph = 0;
    if (needMask) {
      const cv = g.canvas; T = g.getTransform();
      px0 = Math.max(0, Math.floor(T.a * x0 + T.e) - 1);
      py0 = Math.max(0, Math.floor(T.d * y0 + T.f) - 1);
      const px1 = Math.min(cv.width, Math.ceil(T.a * x1 + T.e) + 1);
      const py1 = Math.min(cv.height, Math.ceil(T.d * y1 + T.f) + 1);
      pw = Math.max(1, px1 - px0); ph = Math.max(1, py1 - py0);
      sc = v94cSc || (v94cSc = document.createElement('canvas'));
      if (sc.width !== cv.width || sc.height !== cv.height) { sc.width = cv.width; sc.height = cv.height; }
      dstG = sc.getContext('2d');
      dstG.setTransform(1, 0, 0, 1, 0, 0); dstG.globalCompositeOperation = 'source-over'; dstG.clearRect(px0, py0, pw, ph);
      dstG.setTransform(T);
    }

    const outG = dstG;
    // draw clouds/rocks/birds/kites onto outG
    const drawCloudsTier = (t, seed) => {
      const Cc = t.C, span = Math.max(G, Cc - t.wMax - 16), pal = PALS94C[t.pal];
      const cx0 = Math.floor((x0 - t.wMax - 16) / Cc), cx1 = Math.floor((x1 + 16) / Cc);
      const cy0 = Math.floor((y0 - t.hMax - 24) / Cc), cy1 = Math.floor((y1 + 24) / Cc);
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        const hh = cHash(cx, cy, seed); if (hh % 1000 >= t.pct) continue;
        const c = fastCloudShape(hh, t, lod);
        const px = q4(cx * Cc + ((hh >>> 8) % span)), py = q4(cy * Cc + ((((hh >>> 18) & 1023) / 1024) * span));
        if (px + c.w < x0 - 4 || px > x1 + 4 || py + c.h < y0 - 4 || py > y1 + 4) continue;
        const S = c.slabs, sh = c.h;
        if (lod === 2) {
          outG.fillStyle = pal.body; for (const s of S) outG.fillRect(px + s[0], py + s[1], s[2], s[3]);
          const s0 = S[0], bh = Math.max(G, q4(s0[3] * 0.382));
          outG.fillStyle = pal.sh; outG.fillRect(px + s0[0], py + s0[1] + s0[3] - bh, s0[2], bh);
        } else {
          const o = lod ? 2 : 1;
          outG.fillStyle = pal.line; for (const s of S) outG.fillRect(px + s[0] - o, py + s[1] - o, s[2] + o * 2, s[3] + o * 2);
          outG.fillStyle = pal.body; for (const s of S) outG.fillRect(px + s[0], py + s[1], s[2], s[3]);
          if (pal.hi !== pal.body) { outG.fillStyle = pal.hi; for (let i = 1; i < S.length; i++) { const s = S[i]; outG.fillRect(px + s[0], py + s[1], s[2], G); } }
          for (const s of S) {
            if (s[1] + s[3] !== sh) continue;
            const bx = px + s[0], by = py + s[1], bw = s[2], bhS = s[3];
            const tSh = Math.min(bhS, Math.max(G, q4(bhS * 0.618))), dH = Math.min(tSh, Math.max(G, q4(tSh * 0.382))), sH = Math.max(0, tSh - dH);
            outG.fillStyle = pal.deep; outG.fillRect(bx, by + bhS - dH, bw, dH);
            if (sH > 0) { outG.fillStyle = pal.sh; outG.fillRect(bx, by + bhS - tSh, bw, sH); }
            const dbH = Math.min(bhS - tSh, G * 2);
            if (dbH > 0) { outG.fillStyle = pat8(pal.sh, 8); outG.fillRect(bx, by + bhS - tSh - dbH, bw, dbH); }
          }
        }
        if (typeof V94C === 'object') V94C.clouds++;
      }
    };

    drawCloudsTier(TIERS94C[0], 0x94c1);

    // Rocks
    {
      const Cc = 1112, pct = lod === 2 ? 262 : 382, pad = 208;
      const cx0 = Math.floor((x0 - pad) / Cc), cx1 = Math.floor((x1 + pad) / Cc);
      const cy0 = Math.floor((y0 - pad) / Cc), cy1 = Math.floor((y1 + pad) / Cc);
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        const hh = cHash(cx, cy, 913); if (hh % 1000 >= pct) continue;
        const c = fastRockShape(hh, lod);
        const sx = Math.max(G, Cc - c.sw - 48), sy = Math.max(G, Cc - c.sh - 48);
        const px = q4(cx * Cc + 24 + ((hh >>> 8) % sx)), py = q4(cy * Cc + 24 + ((((hh >>> 18) & 1023) / 1024) * sy));
        if (px + c.sw < x0 - 8 || px > x1 + 8 || py + c.sh < y0 - 8 || py > y1 + 8) continue;
        const S = c.slabs;
        if (lod === 2) {
          outG.fillStyle = COL94C.line; for (const s of S) outG.fillRect(px + s[0], py + s[1], s[2], s[3]);
          const t = S[0]; outG.fillStyle = COL94C.pale; outG.fillRect(px + t[0], py + t[1], t[2], t[3]);
          const b = S[3]; outG.fillStyle = COL94C.rockS; outG.fillRect(px + b[0], py + b[1], b[2], b[3]);
        } else {
          const o = lod ? 2 : 1;
          outG.fillStyle = COL94C.rockS;
          for (const s of S) outG.fillRect(px + s[0] - o, py + s[1] - o, s[2] + o * 2, s[3] + o * 2);
          for (const p of c.pebbles) outG.fillRect(px + p[0] - o, py + p[1] - o, p[2] + o * 2, p[3] + o * 2);
          outG.fillStyle = COL94C.line;
          for (const s of S) outG.fillRect(px + s[0], py + s[1], s[2], s[3]);
          for (const p of c.pebbles) outG.fillRect(px + p[0], py + p[1], p[2], p[3]);
          const t = S[0], m = S[1];
          outG.fillStyle = COL94C.pale;
          outG.fillRect(px + t[0], py + t[1], q4(t[2] * 0.618), t[3]);
          outG.fillRect(px + m[0], py + m[1], q4(m[2] * 0.382), Math.max(G, q4(m[3] * 0.382)));
          outG.fillStyle = COL94C.rockS;
          for (let i = 1; i < 4; i++) { const s = S[i], sw2 = Math.max(G, q4(s[2] * 0.196)); outG.fillRect(px + s[0] + s[2] - sw2, py + s[1], sw2, s[3]); }
          const b = S[3]; outG.fillRect(px + b[0], py + b[1], b[2], b[3]);
          const l2 = S[2]; outG.fillStyle = pat8(COL94C.rockS, 6); outG.fillRect(px + l2[0], py + l2[1], l2[2], l2[3]);
          if (c.cap) {
            const cp = c.cap;
            outG.fillStyle = COL94C.grass; outG.fillRect(px + cp[0], py, cp[1], G);
            outG.fillStyle = COL94C.grassM; outG.fillRect(px + cp[0] + G, py + G, Math.max(G, cp[1] - G * 2), G);
            outG.fillStyle = COL94C.grassD; outG.fillRect(px + cp[0], py + G * 2, G, G);
          }
          outG.fillStyle = COL94C.pale;
          for (const p of c.pebbles) outG.fillRect(px + p[0], py + p[1], p[2], Math.max(2, q4(p[3] * 0.382)));
        }
        if (typeof V94C === 'object') V94C.rocks++;
      }
    }

    drawCloudsTier(TIERS94C[1], 0x94c2);
    drawCloudsTier(TIERS94C[2], 0x94c3);

    if (lod <= 1) {
      const Cc = 1112, pad = 64, offs = [[0, 0], [24, -12], [-20, 8]];
      for (let cx = Math.floor((x0 - pad) / Cc); cx <= Math.floor((x1 + pad) / Cc); cx++) {
        for (let cy = Math.floor((y0 - pad) / Cc); cy <= Math.floor((y1 + pad) / Cc); cy++) {
          const hh = cHash(cx, cy, 577); if (hh % 1000 >= 382) continue;
          const n = 1 + ((hh >>> 8) % 3), rnd = cRndOf(hh ^ 0x77aa1234);
          const bx = q4(cx * Cc + 24 + ((hh >>> 11) % (Cc - 80))), by = q4(cy * Cc + 24 + ((((hh >>> 20) & 1023) / 1024) * (Cc - 80)));
          if (bx + 36 < x0 || bx - 36 > x1 || by + 28 < y0 || by - 24 > y1) continue;
          outG.fillStyle = ((hh >>> 3) & 1) ? COL94C.rockS : COL94C.rockD;
          for (let i = 0; i < n; i++) {
            const x = bx + offs[i][0] + q4((rnd() - 0.5) * 12), y = by + offs[i][1] + q4((rnd() - 0.5) * 8);
            if (x + 16 < x0 || x - 16 > x1 || y + 12 < y0 || y - 8 > y1) continue;
            outG.fillRect(x - 8, y - 4, 4, 4); outG.fillRect(x - 4, y, 4, 4); outG.fillRect(x, y + 4, 4, 4); outG.fillRect(x + 4, y, 4, 4); outG.fillRect(x + 8, y - 4, 4, 4);
            if (typeof V94C === 'object') V94C.birds++;
          }
        }
      }
      const KC = 1792, KP = [[COL94C.red, COL94C.gold, COL94C.plum], [COL94C.purple, COL94C.pink, COL94C.rockD], [COL94C.orange, COL94C.gold, COL94C.plum]];
      const rows = [[4, 0], [12, 4], [12, 8], [4, 12]];
      for (let cx = Math.floor((x0 - pad) / KC); cx <= Math.floor((x1 + pad) / KC); cx++) {
        for (let cy = Math.floor((y0 - pad) / KC); cy <= Math.floor((y1 + pad) / KC); cy++) {
          const hh = cHash(cx, cy, 733); if (hh % 1000 >= 382) continue;
          const kx = q4(cx * KC + 40 + ((hh >>> 8) % (KC - 120))), ky = q4(cy * KC + 40 + ((((hh >>> 18) & 1023) / 1024) * (KC - 120)));
          if (kx + 24 < x0 || kx - 24 > x1 || ky + 48 < y0 || ky - 16 > y1) continue;
          const pal = KP[(hh >>> 5) % 3];
          outG.fillStyle = pal[2];
          outG.fillRect(kx + 3, ky + 10, 2, 10); outG.fillRect(kx - 3, ky + 20, 2, 10); outG.fillRect(kx + 2, ky + 30, 2, 10);
          outG.fillStyle = pal[0]; outG.fillRect(kx + 2, ky + 14, 8, 4); outG.fillRect(kx - 8, ky + 24, 8, 4);
          outG.fillStyle = pal[1]; outG.fillRect(kx + 4, ky + 34, 8, 4);
          outG.fillStyle = pal[2];
          for (let i = 0; i < 4; i++) { const r = rows[i], wR = r[0]; outG.fillRect(kx - wR / 2 - 1, ky - 8 + r[1] - 1, wR + 2, 6); }
          for (let i = 0; i < 4; i++) {
            const r = rows[i], wR = r[0], xR = kx - wR / 2, yR = ky - 8 + r[1];
            outG.fillStyle = i < 2 ? pal[0] : pal[1]; outG.fillRect(xR, yR, wR / 2, 4);
            outG.fillStyle = i < 2 ? pal[1] : pal[0]; outG.fillRect(xR + wR / 2, yR, wR / 2, 4);
          }
          if (typeof V94C === 'object') V94C.kites++;
        }
      }
    }

    if (needMask) {
      outG.globalCompositeOperation = 'destination-out';
      for (const b of cliffs) {
        if (b.x1 < x0 || b.x0 > x1 || b.y1 + V94.CAO + 76 < y0 || b.y1 + 4 > y1) continue;
        outG.fillRect(b.x0, b.y1 + 4, b.x1 - b.x0, V94.CAO + 72);
      }
      if (hasPlaza && V94.pl) { const P = V94.pl; outG.fillRect(P.x - P.r, P.y, P.r * 2, V94.CAO + 72); }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
      g.drawImage(sc, px0, py0, pw, ph, px0, py0, pw, ph);
      g.restore();
    }
    if (clipped) sg.restore();
    if (typeof V94C === 'object') { V94C.tiles++; V94C.ms += performance.now() - t0; }
  }

  // ---------- 5. Fast v94b (glow pattern + spatial culling + clamp runs) ----------
  function fastV94b(g, x0, y0, w, h, lod, info) {
    if (typeof V94B !== 'object' || !V94B.on) return;
    if (!V94B.ready) return;
    const x1 = x0 + w, y1 = y0 + h, l2 = lod === 2, hi = lod === 1;
    const CG = i => (BANG && BANG[i]) || '#000000';
    const P = { ink: 0, stoneD: 15, stoneM: 16, stoneL: 17, stoneH: 18, stoneW: 19, woodD: 8, woodM: 9, wood: 10, woodL: 11, sand: 12, sandL: 14, warm: 38, sun1: 27, sun2: 26 };
    const gp = getGlowPats();
    const bItems = info ? info.bItems : V94B.b;
    const bRuns = info ? info.bRuns : V94B.runs;
    const bPiers = info ? info.bPiers : V94B.piers;

    const fastGlow = (L, glod) => {
      const b = L.b, cx = L.x + L.ix * 8, cy = L.y + L.iy * 8, Rr = 68;
      const gx0 = Math.max(b.x0 + 2, cx - Rr, x0), gx1 = Math.min(b.x1 - 2, cx + Rr, x1);
      const gy0 = Math.max(b.y0 + 2, cy - Rr, y0), gy1 = Math.min(b.y1 - 2, cy + Rr, y1);
      if (gx1 <= gx0 || gy1 <= gy0) return;
      g.save();
      g.beginPath(); g.rect(gx0, gy0, gx1 - gx0, gy1 - gy0); g.clip();
      if (!glod) {
        g.fillStyle = gp.s20; g.beginPath(); g.arc(cx, cy, 68, 0, TAU); g.arc(cx, cy, 42, 0, TAU, true); g.fill('evenodd');
      }
      g.fillStyle = glod ? gp.s11 : gp.s10; g.beginPath(); g.arc(cx, cy, 42, 0, TAU); g.arc(cx, cy, 26, 0, TAU, true); g.fill('evenodd');
      g.fillStyle = glod ? gp.w1 : gp.w0; g.beginPath(); g.arc(cx, cy, 26, 0, TAU); g.fill();
      if (!glod) {
        const sx = L.x - L.ix * 10, sy = L.y - L.iy * 10;
        const s0x = Math.max(b.x0 + 2, sx - 26, x0), s1x = Math.min(b.x1 - 2, sx + 26, x1);
        const s0y = Math.max(b.y0 + 2, sy - 26, y0), s1y = Math.min(b.y1 - 2, sy + 26, y1);
        if (s1x > s0x && s1y > s0y) {
          g.beginPath(); g.rect(s0x, s0y, s1x - s0x, s1y - s0y); g.clip();
          g.fillStyle = gp.sh; g.beginPath(); g.arc(sx, sy, 26, 0, TAU); g.arc(sx, sy, 12, 0, TAU, true); g.fill('evenodd');
        }
      }
      g.restore();
    };

    const fastRailRun = (r, rlod, posts) => {
      const T = rlod ? 3 : 5, hl = rlod ? 1 : 2, ml = 1;
      if (r.h) {
        if (r.c + T + 4 < y0 || r.c - T - 4 > y1 || r.b < x0 - 4 || r.a > x1 + 4) return;
        const y = r.c - (T >> 1), xa = Math.max(r.a - 1, x0 - 2), xb = Math.min(r.b + 1, x1 + 2), ww = xb - xa;
        if (ww > 0) {
          g.fillStyle = CG(P.stoneD); g.fillRect(xa - 1, y - 1, ww + 2, T + 2);
          g.fillStyle = CG(P.stoneH); g.fillRect(xa, y, ww, hl);
          g.fillStyle = CG(P.stoneL); g.fillRect(xa, y + hl, ww, ml);
          g.fillStyle = CG(P.stoneM); g.fillRect(xa, y + hl + ml, ww, T - hl - ml);
          if (!rlod && r.b - r.a + 2 > 26) {
            g.fillStyle = CG(P.stoneD);
            if (r.a + 10 >= x0 && r.a + 8 <= x1) g.fillRect(r.a + 8, y, 2, T);
            if (r.b - 8 >= x0 && r.b - 10 <= x1) g.fillRect(r.b - 10, y, 2, T);
          }
        }
      } else {
        if (r.c + T + 4 < x0 || r.c - T - 4 > x1 || r.b < y0 - 4 || r.a > y1 + 4) return;
        const x = r.c - (T >> 1), ya = Math.max(r.a - 1, y0 - 2), yb = Math.min(r.b + 1, y1 + 2), hh = yb - ya;
        if (hh > 0) {
          g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, ya - 1, T + 2, hh + 2);
          g.fillStyle = CG(P.stoneH); g.fillRect(x, ya, hl, hh);
          g.fillStyle = CG(P.stoneL); g.fillRect(x + hl, ya, ml, hh);
          g.fillStyle = CG(P.stoneM); g.fillRect(x + hl + ml, ya, T - hl - ml, hh);
          if (!rlod && r.b - r.a + 2 > 26) {
            g.fillStyle = CG(P.stoneD);
            if (r.a + 10 >= y0 && r.a + 8 <= y1) g.fillRect(x, r.a + 8, T, 2);
            if (r.b - 8 >= y0 && r.b - 10 <= y1) g.fillRect(x, r.b - 10, T, 2);
          }
        }
      }
      if (rlod) return;
      const lo = r.h ? Math.max(r.a + 8, x0 - 4) : Math.max(r.a + 8, y0 - 4);
      const hiB = r.h ? Math.min(r.b - 8, x1 + 4) : Math.min(r.b - 8, y1 + 4);
      const startU = r.a + 8 + Math.max(0, Math.floor((lo - (r.a + 8)) / 16)) * 16;
      for (let u = startU; u <= hiB; u += 16) {
        const px = r.h ? u : r.c, py = r.h ? r.c : u;
        let hit = false;
        for (const p of posts) { if (Math.abs(p.x - px) <= 7 && Math.abs(p.y - py) <= 7) { hit = true; break; } }
        if (hit) continue;
        const rx = Math.round(px), ry = Math.round(py);
        g.fillStyle = CG(P.stoneM); g.fillRect(rx - 2, ry - 2, 4, 4);
        g.fillStyle = CG(P.stoneW); g.fillRect(rx - 1, ry - 2, 2, 2);
      }
    };

    const fastPost = (p, plod) => {
      const s = p.s;
      if (p.x + s + 10 < x0 || p.x - s - 4 > x1 || p.y + s + 10 < y0 || p.y - s - 4 > y1) return;
      const x = Math.round(p.x - s / 2), y = Math.round(p.y - s / 2);
      if (p.lamp) {
        g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
        g.fillStyle = CG(P.stoneL); g.fillRect(x, y, s, s);
        g.fillStyle = CG(P.stoneH); g.fillRect(x, y, s, 2);
        const cx = Math.round(p.x), cy = Math.round(p.y);
        g.fillStyle = CG(P.woodD); g.fillRect(cx - 4, cy - 4, 8, 8);
        g.fillStyle = CG(P.warm); g.fillRect(cx - 3, cy - 3, 6, 6);
        g.fillStyle = CG(P.sun1); g.fillRect(cx - 3, cy + 1, 6, 2);
        g.fillStyle = CG(P.sandL); g.fillRect(cx - 2, cy - 2, 2, 2);
        if (!plod) { g.fillStyle = CG(P.woodM); g.fillRect(cx - 4, cy - 4, 2, 2); g.fillRect(cx + 2, cy - 4, 2, 2); g.fillRect(cx - 4, cy + 2, 2, 2); g.fillRect(cx + 2, cy + 2, 2, 2); }
        return;
      }
      g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
      g.fillStyle = CG(P.stoneL); g.fillRect(x, y, s, s);
      g.fillStyle = CG(P.stoneH); g.fillRect(x, y, s, 2); g.fillRect(x, y, 2, s);
      g.fillStyle = CG(P.stoneM); g.fillRect(x + 2, y + s - 2, s - 2, 2); g.fillRect(x + s - 2, y + 2, 2, s - 2);
      if (!plod) {
        g.fillStyle = CG(P.stoneW); g.fillRect(x + 2, y + 2, Math.max(2, s - 4), Math.max(2, s - 4));
        g.fillStyle = CG(P.stoneL); g.fillRect(x + 3, y + 3, Math.max(1, s - 6), Math.max(1, s - 6));
        g.fillStyle = CG(P.stoneD);
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          if (BAYER[(((y + s + j * 4) >> 2) & 3) * 4 + (((x + s + i * 4) >> 2) & 3)] < 7) g.fillRect(x + s + i * 4, y + s + j * 4, 2, 2);
        }
      }
    };

    const fastPier = (q, qlod) => {
      const s = q.s;
      if (q.x + s + 10 < x0 || q.x - s - 4 > x1 || q.y + s + 10 < y0 || q.y - s - 4 > y1) return;
      const x = Math.round(q.x - s / 2), y = Math.round(q.y - s / 2);
      if (!qlod) {
        g.fillStyle = CG(P.stoneD);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
          const gx = x + s - 4 + i * 4, gy = y + s - 2 + j * 4;
          if (BAYER[((gy >> 2) & 3) * 4 + ((gx >> 2) & 3)] < 6) g.fillRect(gx, gy, 3, 3);
        }
      }
      g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
      g.fillStyle = CG(P.stoneL); g.fillRect(x, y, s, s);
      g.fillStyle = CG(P.stoneH); g.fillRect(x, y, s, 3); g.fillRect(x, y, 3, s);
      g.fillStyle = CG(P.stoneM); g.fillRect(x + 3, y + s - 3, s - 3, 3); g.fillRect(x + s - 3, y + 3, 3, s - 3);
      if (!qlod) { g.fillStyle = CG(P.stoneW); g.fillRect(x + 3, y + 3, s - 6, s - 6); g.fillStyle = CG(P.stoneH); g.fillRect(x + 4, y + 4, s - 8, 2); g.fillStyle = CG(P.stoneL); g.fillRect(x + 5, y + 5, 4, 4); }
    };

    for (const bd of bItems) {
      if (bd.x1 < x0 - 80 || bd.x0 > x1 + 80 || bd.y1 < y0 - 80 || bd.y0 > y1 + 80) continue;
      if (bd.lights && !l2) for (const L of bd.lights) { if (L.x >= x0 - 80 && L.x <= x1 + 80 && L.y >= y0 - 80 && L.y <= y1 + 80) fastGlow(L, hi ? 1 : 0); }
      if (l2) {
        for (const r of bd.runs) fastRailRun(r, 1, bd.posts);
        for (const p of bd.piers) fastPier(p, 1);
        continue;
      }
      for (const r of bd.runs) fastRailRun(r, hi ? 1 : 0, bd.posts);
      for (const p of bd.posts) fastPost(p, hi ? 1 : 0);
      for (const p of bd.piers) fastPier(p, hi ? 1 : 0);
    }

    // Cầu: clamp x trong đoạn chiếu của tile [x0, y0, x1, y1] lên trục cầu
    for (const r of bRuns) {
      const bb = r.bbox;
      if (bb[2] < x0 || bb[0] > x1 || bb[3] < y0 || bb[1] > y1) continue;
      const L = r.len, bw = r.bw, cs = Math.cos(r.ang), sn = Math.sin(r.ang);
      const p0 = (x0 - r.x) * cs + (y0 - r.y) * sn, p1 = (x1 - r.x) * cs + (y0 - r.y) * sn;
      const p2 = (x0 - r.x) * cs + (y1 - r.y) * sn, p3 = (x1 - r.x) * cs + (y1 - r.y) * sn;
      const uMin = Math.max(0, Math.min(p0, p1, p2, p3) - bw - 12), uMax = Math.min(L, Math.max(p0, p1, p2, p3) + bw + 12);
      if (uMax <= uMin) continue;
      g.save(); g.translate(r.x, r.y); g.rotate(r.ang);
      if (lod === 2) {
        const sA = Math.max(-2, uMin - 2), sB = Math.min(L + 2, uMax + 2);
        g.fillStyle = CG(P.woodD); g.fillRect(sA, -bw - 1, sB - sA, 2 * bw + 2);
        g.fillStyle = CG(P.wood); g.fillRect(uMin, -bw + 1, uMax - uMin, 2 * bw - 2);
        g.restore(); continue;
      }
      const rw = 5, step = lod ? 16 : 10, pw = lod ? step - 4 : step - 2;
      const dy0 = -bw + rw, dh = 2 * (bw - rw);
      const xA = Math.max(0, Math.floor(uMin / step) * step), xB = Math.min(L, uMax);
      g.fillStyle = CG(P.woodD); g.fillRect(Math.max(-1, uMin - 1), -bw - 1, Math.min(L + 1, uMax + 1) - Math.max(-1, uMin - 1), 2 * bw + 2);
      g.fillStyle = CG(P.woodD); g.fillRect(uMin, dy0, uMax - uMin, dh);
      for (let x = xA, i = Math.round(xA / step); x < xB; x += step, i++) {
        const ww = Math.min(pw, L - x); if (ww <= 0) break;
        const seed = ((Math.floor((r.x + x) / 7) * 2654435761) >>> 0) % 100;
        g.fillStyle = CG(i & 1 ? P.woodL : P.wood); g.fillRect(x + 1, dy0 + 1, ww, dh - 2);
        if (!lod && seed < 38) { g.fillStyle = CG(P.wood); g.fillRect(x + 2, dy0 + 2, ww - 1, 2); g.fillStyle = CG(P.woodL); g.fillRect(x + 1, dy0 + 4, ww, 1); }
        else if (!lod) { g.fillStyle = CG(P.sand); g.fillRect(x + 2, dy0 + 2, 2, 2); }
      }
      if (!lod) {
        g.fillStyle = CG(P.woodD);
        for (let x = xA; x < xB; x += step) { g.fillRect(x, dy0, 2, 3); g.fillRect(x, dy0 + dh - 3, 2, 3); }
        const sxA = Math.max(0, Math.floor(uMin / 4) * 4);
        for (let x = sxA; x < xB; x += 4) {
          if (BAYER[4 + ((x + 8 >> 2) & 3)] < 6) g.fillRect(x, bw - rw - 8, 4, 4);
          if (BAYER[8 + ((x >> 2) & 3)] < 6) g.fillRect(x, -bw + rw + 4, 4, 4);
        }
      }
      for (const sgn of [-1, 1]) {
        const ry0 = sgn < 0 ? -bw : bw - rw;
        g.fillStyle = CG(P.woodD); g.fillRect(Math.max(-1, uMin - 1), ry0 - (sgn > 0 ? 0 : 1), Math.min(L + 1, uMax + 1) - Math.max(-1, uMin - 1), rw + 1);
        g.fillStyle = CG(P.woodM); g.fillRect(uMin, ry0 + 1, uMax - uMin, rw - 2);
        g.fillStyle = CG(P.woodL); g.fillRect(uMin, ry0 + 1, uMax - uMin, 1);
        const ps = lod ? 26 : 16, sz = 6, pxA = Math.max(0, Math.floor(uMin / ps) * ps);
        for (let x = pxA; x <= Math.min(L - sz, xB); x += ps) {
          const px = Math.min(x, L - sz), py = ry0 + (rw - sz) / 2;
          g.fillStyle = CG(P.woodD); g.fillRect(px - 1, py - 1, sz + 2, sz + 2);
          g.fillStyle = CG(P.sand); g.fillRect(px, py, sz, sz);
          g.fillStyle = CG(P.sandL); g.fillRect(px + 1, py + 1, sz - 2, 2);
        }
        g.fillStyle = CG(P.woodD); g.fillRect(uMin, sgn < 0 ? ry0 - 1 : ry0 + rw, uMax - uMin, 1);
      }
      g.restore();
    }

    if (!l2) {
      const outer = (xA, yA, xB, yB, idx) => { g.fillStyle = CG(idx); g.fillRect(xA, yA, xB - xA, yB - yA); };
      for (const q of bPiers) {
        const rad = q.bw + 24;
        if (q.x + rad < x0 || q.x - rad > x1 || q.y + rad < y0 || q.y - rad > y1) continue;
        const bw = q.bw;
        g.save(); g.translate(q.x, q.y); g.rotate(q.ang);
        outer(-9, -bw - 7, 17, bw + 7, P.stoneD);
        outer(-7, -bw - 5, 15, bw + 5, P.stoneL);
        outer(-7, -bw - 5, -3, bw + 5, P.stoneH);
        outer(11, -bw - 5, 15, bw + 5, P.stoneM);
        for (const sgn of [-1, 1]) {
          const cy = sgn * (bw + 1), py = Math.round(cy - 6);
          outer(-1, py - 1, 15, py + 15, P.stoneD);
          outer(0, py, 14, py + 14, P.stoneM);
          outer(0, py, 14, py + 4, P.stoneH);
          outer(2, py + 2, 12, py + 10, P.stoneL);
          if (!hi) outer(4, py + 4, 8, py + 8, P.stoneW);
        }
        if (!hi) {
          const Rr = bw - 2, n = 10;
          for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI, ax = Math.round(Math.cos(a) * Rr), ay = Math.round(Math.sin(a) * Rr); outer(ax - 3, ay - 3, ax + 3, ay + 3, P.stoneD); }
          for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI, ax = Math.round(Math.cos(a) * (Rr - 2)), ay = Math.round(Math.sin(a) * (Rr - 2)); outer(ax - 2, ay - 2, ax + 2, ay + 2, i & 1 ? P.stoneL : P.stoneH); if (i === 0 || i === n) outer(ax - 1, ay - 1, ax + 1, ay + 1, P.stoneW); }
        } else outer(-2, -bw + 3, 3, bw - 3, P.stoneM);
        g.restore();
        if (!hi) {
          const sh = 22, sx = q.x + 8, sy = q.y + 10, D = 4;
          const gy0 = Math.max(Math.floor((sy - bw - sh) / D) * D, Math.floor(y0 / D) * D), gy1 = Math.min(sy + bw + sh, y1);
          const gx0 = Math.max(Math.floor((sx - bw - sh) / D) * D, Math.floor(x0 / D) * D), gx1 = Math.min(sx + bw + sh, x1);
          g.fillStyle = CG(P.stoneD);
          for (let gy = gy0; gy < gy1; gy += D) for (let gx = gx0; gx < gx1; gx += D) {
            const mx = gx + 2, my = gy + 2;
            if ((mx - q.x) * (mx - q.x) + (my - q.y) * (my - q.y) > (bw + 18) * (bw + 18)) continue;
            if (BAYER[((gy >> 2) & 3) * 4 + ((gx >> 2) & 3)] >= 5) continue;
            // kiểm nhanh có nằm trong khối của tile
            let inB = false;
            for (const b of (info ? info.khoi : V94.khoi)) if (mx >= b.x0 + 2 && mx <= b.x1 - 2 && my >= b.y0 + 2 && my <= b.y1 - 2) { inB = true; break; }
            if (inB) g.fillRect(gx, gy, 3, 3);
          }
        }
      }
    }
  }

  // ---------- 6. Fast v94d (pavPat pattern + clamp to tile + skip interior) ----------
  let v94dSc = null;
  function fastV94d(g, x0, y0, w, h, lod, info) {
    if (typeof V94D !== 'object' || !V94D.on) return;
    if (!V94D.applied && V94D.apply && !V94D.apply(false)) return;
    const t = performance.now();
    const x1 = x0 + w, y1 = y0 + h;
    const blocks = info ? info.dBlocks : V94D.blocks;
    const plazas = info ? info.dPlazas : V94D.plazas;
    const holes = info ? info.dHoles : V94D.signHoles;
    const C0 = '#4a5066', C1 = '#6e7690', C2 = '#9aa2b8', C3 = '#c8cedd', C4 = '#e4ecf4',
      SAND = '#b07a4c', CREAM = '#f2dfac', GOLD = '#f4c04e', GOLD2 = '#ffe58a',
      WATER = '#4aa3e0', WATER2 = '#8fd3f4', WHITE = '#ffffff';
    const PHI = V94.PHI || 1.61803;

    // Lọc khối thực sự có phần vành giao với tile
    const visB = [];
    for (const k of blocks) {
      const b = k.b;
      if (b.x1 < x0 - 2 || b.x0 > x1 + 2 || b.y1 < y0 - 2 || b.y0 > y1 + 2) continue;
      if (x0 >= k.ox0 + 24 && x1 <= k.ox1 - 24 && y0 >= k.oy0 + 24 && y1 <= k.oy1 - 24) continue; // nằm hoàn toàn trong lỗ cắt
      visB.push(k);
    }
    const visP = [];
    for (const p of plazas) {
      if (p.x + p.r < x0 - 2 || p.x - p.r > x1 + 2 || p.y + p.r < y0 - 2 || p.y - p.r > y1 + 2) continue;
      visP.push(p);
    }
    if (!visB.length && !visP.length) return;

    const cv = g.canvas, T = g.getTransform();
    const px0 = Math.max(0, Math.floor(T.a * x0 + T.e) - 1), py0 = Math.max(0, Math.floor(T.d * y0 + T.f) - 1);
    const px1 = Math.min(cv.width, Math.ceil(T.a * x1 + T.e) + 1), py1 = Math.min(cv.height, Math.ceil(T.d * y1 + T.f) + 1);
    const pw = Math.max(1, px1 - px0), ph = Math.max(1, py1 - py0);
    const sc = v94dSc || (v94dSc = document.createElement('canvas'));
    if (sc.width !== cv.width || sc.height !== cv.height) { sc.width = cv.width; sc.height = cv.height; }
    const sg = sc.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(px0, py0, pw, ph);
    sg.setTransform(T);

    const pavPat = getPavPat();
    const clampR = (x, y, rw, rh) => {
      const rx0 = Math.max(x, x0 - 2), ry0 = Math.max(y, y0 - 2), rx1 = Math.min(x + rw, x1 + 2), ry1 = Math.min(y + rh, y1 + 2);
      if (rx1 > rx0 && ry1 > ry0) sg.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    };
    const spaced = (a, b, step, minLen) => {
      const len = b - a; if (len < minLen) return [];
      const n = Math.max(1, Math.floor(len / step)), mid = (a + b) / 2, out = [];
      for (let i = 0; i < n; i++) out.push(q4(mid + (i - (n - 1) / 2) * step));
      return out;
    };

    for (const k of visB) {
      const b = k.b, nx0 = b.x0, ny0 = b.y0, nx1 = b.x1, ny1 = b.y1, ox0 = k.ox0, oy0 = k.oy0, ox1 = k.ox1, oy1 = k.oy1;
      const nw = nx1 - nx0, nh = ny1 - ny0, ow = ox1 - ox0, oh = oy1 - oy0;
      sg.save();
      sg.beginPath(); v94RR(sg, nx0, ny0, nw, nh, 24); v94RR(sg, ox0, oy0, ow, oh, 24);
      sg.clip('evenodd');
      sg.fillStyle = C3; clampR(nx0, ny0, nw, nh);
      if (lod >= 2) {
        sg.fillStyle = C0; clampR(nx0, ny0, nw, 6); clampR(nx0, ny1 - 6, nw, 6); clampR(nx0, ny0, 6, nh); clampR(nx1 - 6, ny0, 6, nh);
        sg.fillStyle = CREAM; clampR(ox0 - 14, oy0 - 14, ow + 28, 14); clampR(ox0 - 14, oy1, ow + 28, 14); clampR(ox0 - 14, oy0, 14, oh); clampR(ox1, oy0, 14, oh);
        sg.restore(); continue;
      }
      // Phiến lát + mạch vữa bằng 1 pattern fill đã clamp vào tile!
      sg.fillStyle = pavPat; clampR(nx0, ny0, nw, nh);

      sg.fillStyle = CREAM; clampR(ox0 - 12, oy0 - 12, ow + 24, 12); clampR(ox0 - 12, oy1, ow + 24, 12); clampR(ox0 - 12, oy0, 12, oh); clampR(ox1, oy0, 12, oh);
      sg.fillStyle = C2; clampR(ox0 - 12, oy0 - 12, ow + 24, 2); clampR(ox0 - 12, oy1 + 10, ow + 24, 2); clampR(ox0 - 12, oy0 - 10, 2, oh + 20); clampR(ox1 + 10, oy0 - 10, 2, oh + 20);
      sg.fillStyle = SAND; clampR(ox0 - 10, oy0 - 7, ow + 20, 1); clampR(ox0 - 10, oy1 + 6, ow + 20, 1); clampR(ox0 - 7, oy0 - 10, 1, oh + 20); clampR(ox1 + 6, oy0 - 10, 1, oh + 20);
      sg.fillStyle = C0; clampR(ox0 - 2, oy0 - 2, ow + 4, 2); clampR(ox0 - 2, oy1, ow + 4, 2); clampR(ox0 - 2, oy0, 2, oh); clampR(ox1, oy0, 2, oh);

      sg.fillStyle = GOLD;
      for (const x of spaced(ox0 + 16, ox1 - 16, 68, 68)) if (x > x0 - 4 && x < x1 + 4) { sg.fillRect(x - 2, oy0 - 8, 4, 4); sg.fillRect(x - 2, oy1 + 4, 4, 4); }
      for (const y of spaced(oy0 + 16, oy1 - 16, 68, 68)) if (y > y0 - 4 && y < y1 + 4) { sg.fillRect(ox0 - 8, y - 2, 4, 4); sg.fillRect(ox1 + 4, y - 2, 4, 4); }

      sg.fillStyle = C4; clampR(nx0, ny0, nw, 10); clampR(nx0, ny1 - 10, nw, 10); clampR(nx0, ny0 + 10, 10, nh - 20); clampR(nx1 - 10, ny0 + 10, 10, nh - 20);
      sg.fillStyle = C0; clampR(nx0, ny0, nw, 3); clampR(nx0, ny1 - 3, nw, 3); clampR(nx0, ny0, 3, nh); clampR(nx1 - 3, ny0, 3, nh);
      sg.fillStyle = C2; clampR(nx0, ny0 + 8, nw, 2); clampR(nx0, ny1 - 10, nw, 2); clampR(nx0 + 8, ny0, 2, nh); clampR(nx1 - 10, ny0, 2, nh);

      for (const pt of k.piers) {
        if (pt.x + 26 < x0 || pt.x > x1 || pt.y + 26 < y0 || pt.y > y1) continue;
        sg.fillStyle = C0; sg.fillRect(pt.x, pt.y, 26, 26);
        sg.fillStyle = C3; sg.fillRect(pt.x + 2, pt.y + 2, 22, 22);
        sg.fillStyle = C4; sg.fillRect(pt.x + 5, pt.y + 5, 16, 16);
        sg.fillStyle = C2; sg.fillRect(pt.x + 5, pt.y + 17, 16, 4);
        sg.fillStyle = SAND; sg.fillRect(pt.x + 9, pt.y + 9, 8, 8);
        sg.fillStyle = GOLD; sg.fillRect(pt.x + 10, pt.y + 10, 6, 6);
        if (lod === 0) { sg.fillStyle = GOLD2; sg.fillRect(pt.x + 10, pt.y + 10, 3, 3); }
      }
      for (const gg of k.gates) {
        if (gg.x + 16 < x0 || gg.x > x1 || gg.y + 16 < y0 || gg.y > y1) continue;
        sg.fillStyle = C0; sg.fillRect(gg.x, gg.y, 16, 16);
        sg.fillStyle = C3; sg.fillRect(gg.x + 2, gg.y + 2, 12, 12);
        sg.fillStyle = C4; sg.fillRect(gg.x + 4, gg.y + 4, 8, 8);
        sg.fillStyle = GOLD; sg.fillRect(gg.x + 6, gg.y + 6, 4, 4);
      }
      for (const p of k.posts) {
        if (p.x + 10 < x0 || p.x > x1 || p.y + 10 < y0 || p.y > y1) continue;
        sg.fillStyle = C0; sg.fillRect(p.x, p.y, 10, 10);
        sg.fillStyle = C4; sg.fillRect(p.x + 2, p.y + 2, 6, 6);
        if (lod === 0) { sg.fillStyle = GOLD; sg.fillRect(p.x + 3, p.y + 3, 4, 4); }
      }
      sg.restore();
    }

    for (const p of visP) {
      const x = p.x, y = p.y, r = p.r, m = Math.round(r / PHI / PHI);
      sg.fillStyle = C3; sg.beginPath(); sg.arc(x, y, r, 0, TAU); sg.fill();
      if (lod >= 2) {
        sg.strokeStyle = C0; sg.lineWidth = 8; sg.beginPath(); sg.arc(x, y, r - 4, 0, TAU); sg.stroke();
        sg.fillStyle = C2; sg.beginPath(); sg.arc(x, y, m, 0, TAU); sg.fill();
        sg.fillStyle = WATER; sg.beginPath(); sg.arc(x, y, Math.round(m / PHI), 0, TAU); sg.fill();
        continue;
      }
      const inner = m + 13, outer = r - 12, n = 12, step = TAU / n;
      if (lod === 0) {
        sg.fillStyle = C2;
        for (let i = 0; i < n; i += 2) {
          const a0 = i * step, a1 = a0 + step;
          sg.beginPath(); sg.moveTo(x + Math.cos(a0) * inner, y + Math.sin(a0) * inner); sg.lineTo(x + Math.cos(a0) * outer, y + Math.sin(a0) * outer);
          sg.arc(x, y, outer, a0, a1); sg.lineTo(x + Math.cos(a1) * inner, y + Math.sin(a1) * inner); sg.arc(x, y, inner, a1, a0, true); sg.closePath(); sg.fill();
        }
        sg.strokeStyle = C1; sg.lineWidth = 1; sg.beginPath();
        for (let i = 0; i < n; i++) { const a = i * step; sg.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner); sg.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer); }
        sg.stroke();
        sg.strokeStyle = C1; sg.lineWidth = 2; sg.beginPath(); sg.arc(x, y, (inner + outer) / 2, 0, TAU); sg.stroke();
      }
      sg.strokeStyle = CREAM; sg.lineWidth = 8; sg.beginPath(); sg.arc(x, y, m + 9, 0, TAU); sg.stroke();
      sg.strokeStyle = SAND; sg.lineWidth = 1; sg.beginPath(); sg.arc(x, y, m + 5, 0, TAU); sg.stroke();
      sg.beginPath(); sg.arc(x, y, m + 13, 0, TAU); sg.stroke();
      sg.strokeStyle = C0; sg.lineWidth = 4; sg.beginPath(); sg.arc(x, y, r - 2, 0, TAU); sg.stroke();
      sg.strokeStyle = C4; sg.lineWidth = 4; sg.beginPath(); sg.arc(x, y, r - 7, 0, TAU); sg.stroke();
      sg.strokeStyle = C2; sg.lineWidth = 2; sg.beginPath(); sg.arc(x, y, r - 11, 0, TAU); sg.stroke();
      sg.fillStyle = C2; sg.beginPath(); sg.arc(x, y, m, 0, TAU); sg.fill();
      sg.strokeStyle = C0; sg.lineWidth = 3; sg.beginPath(); sg.arc(x, y, m - 1.5, 0, TAU); sg.stroke();
      if (lod === 0) {
        const ro = Math.round(m * 0.86), ri = Math.round(m * 0.42);
        sg.fillStyle = GOLD; sg.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = i & 1 ? ri : ro; if (!i) sg.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else sg.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        sg.closePath(); sg.fill();
        sg.fillStyle = GOLD2; sg.beginPath(); sg.arc(x, y, Math.round(ri * 0.7), 0, TAU); sg.fill();
      }
      const f = Math.round(r / PHI / PHI / PHI);
      if (lod === 0) {
        sg.fillStyle = C1;
        for (let dx = -f; dx <= f; dx += 4) for (let dy = -f; dy <= f; dy += 4) {
          if (((dx / 4) + (dy / 4)) & 1) continue;
          if (dx * dx + dy * dy <= f * f) sg.fillRect(x + dx + 4, y + dy + 4, 4, 4);
        }
      }
      sg.fillStyle = C3; sg.beginPath(); sg.arc(x, y, f, 0, TAU); sg.fill();
      sg.strokeStyle = C0; sg.lineWidth = 3; sg.beginPath(); sg.arc(x, y, f - 1.5, 0, TAU); sg.stroke();
      sg.fillStyle = WATER; sg.beginPath(); sg.arc(x, y, Math.max(4, f - 6), 0, TAU); sg.fill();
      if (lod === 0) {
        sg.fillStyle = WATER2; sg.beginPath(); sg.arc(x - 3, y - 3, Math.max(2, (f - 6) * 0.45), 0, TAU); sg.fill();
        sg.fillStyle = C4; sg.fillRect(x - 2, y - 2, 4, 4);
        sg.fillStyle = WHITE; sg.fillRect(x - 1, y - 1, 2, 2);
      } else { sg.fillStyle = WATER2; sg.beginPath(); sg.arc(x, y, Math.max(3, (f - 6) * 0.4), 0, TAU); sg.fill(); }
    }

    sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = '#000'; sg.beginPath();
    for (const k of blocks) {
      if (k.ox1 < x0 || k.ox0 > x1 || k.oy1 < y0 || k.oy0 > y1) continue;
      v94RR(sg, k.ox0, k.oy0, k.ox1 - k.ox0, k.oy1 - k.oy0, 24);
    }
    const P = V94.pl;
    if (P && P.x + P.r > x0 && P.x - P.r < x1 && P.y + P.r > y0 && P.y - P.r < y1) {
      sg.moveTo(P.x + P.r, P.y); sg.arc(P.x, P.y, P.r, 0, TAU);
    }
    sg.fill();
    for (const hl of holes) { if (hl.x + hl.w < x0 || hl.x > x1 || hl.y + hl.h < y0 || hl.y > y1) continue; sg.fillRect(hl.x, hl.y, hl.w, hl.h); }
    sg.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sc, px0, py0, pw, ph, px0, py0, pw, ph); g.restore();
    V94D.stat.hook++; V94D.stat.ms += performance.now() - t;
  }

  // ---------- 7. Ghi nhận & thay thế hook v94b / v94c / v94d ----------
  const origHooks = {
    v94c: V94.hook.truoc[0] || null,
    v94b: V94.hook.sau[0] || null,
    v94d: V94.hook.sau[1] || null
  };
  let curInfo = null;
  if (origHooks.v94c) {
    V94.hook.truoc[0] = function (g, x0, y0, w, h, lod) {
      fastV94c(g, x0, y0, w, h, lod, curInfo);
    };
  }
  if (origHooks.v94b) {
    V94.hook.sau[0] = function (g, x0, y0, w, h, lod) {
      fastV94b(g, x0, y0, w, h, lod, curInfo);
    };
  }
  if (origHooks.v94d) {
    V94.hook.sau[1] = function (g, x0, y0, w, h, lod) {
      fastV94d(g, x0, y0, w, h, lod, curInfo);
    };
  }

  // ---------- 8. Lớp vẽ hợp nhất v94iPaint0 (dùng spatial grid + bỏ mask/trời khi fullLand) ----------
  function v94iPaint0(g, x0, y0, w, h, lod, info) {
    const t0 = performance.now();
    const x1 = x0 + w, y1 = y0 + h, P = V94.pl;
    curInfo = info;
    try {
      if (info && !info.hasLand) {
        // Ô thuần trời / chỉ có vách đá ló xuống từ khối trên
        fastTroi(g, x0, y0, w, h, lod);
        v94Xa(g, x0, y0, w, h, lod);
        for (const b of info.cliffs) fastVach(g, b, x0, x1, lod);
        if (info.hasPlazaCliff && P) { g.fillStyle = '#6e7690'; g.fillRect(P.x - P.r, P.y, P.r * 2, V94.CAO); }
        for (const f of V94.hook.truoc) try { f(g, x0, y0, w, h, lod); } catch (e) {}
        return;
      }
      if (info && info.full) {
        // Ô nằm lọt hoàn toàn trong một khối: bỏ toàn bộ mask/sky/vách/hook.truoc
        for (const f of V94.hook.sau) try { f(g, x0, y0, w, h, lod); } catch (e) {}
        return;
      }

      const cv = g.canvas, T = g.getTransform(), m = v94Scratch(cv.width, cv.height), mg = m.getContext('2d');
      const px0 = Math.max(0, Math.floor(T.a * x0 + T.e) - 1), py0 = Math.max(0, Math.floor(T.d * y0 + T.f) - 1);
      const px1 = Math.min(cv.width, Math.ceil(T.a * x1 + T.e) + 1), py1 = Math.min(cv.height, Math.ceil(T.d * y1 + T.f) + 1);
      const pw = Math.max(1, px1 - px0), ph = Math.max(1, py1 - py0);
      mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(px0, py0, pw, ph); mg.setTransform(T);
      mg.fillStyle = '#fff'; mg.strokeStyle = '#fff'; mg.lineCap = 'round'; mg.lineJoin = 'round';
      const caus = info ? info.cau : V94.cau;
      const khois = info ? info.khoi : V94.khoi;
      const cliffs = info ? info.cliffs : V94.khoi;
      mg.beginPath();
      for (const s of caus) {
        if (Math.max(s.x1, s.x2) + s.hw < x0 || Math.min(s.x1, s.x2) - s.hw > x1 || Math.max(s.y1, s.y2) + s.hw < y0 || Math.min(s.y1, s.y2) - s.hw > y1) continue;
        mg.lineWidth = s.hw * 2; mg.moveTo(s.x1, s.y1); mg.lineTo(s.x2, s.y2);
      }
      mg.stroke();
      mg.beginPath();
      for (const b of khois) {
        if (b.x1 < x0 || b.x0 > x1 || b.y0 > y1 || b.y1 < y0) continue;
        v94RR(mg, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 24);
      }
      mg.fill();
      if (P && P.x + P.r > x0 && P.x - P.r < x1 && P.y + P.r > y0 && P.y - P.r < y1) {
        mg.beginPath(); mg.arc(P.x, P.y, P.r, 0, TAU); mg.fill();
      }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, px0, py0, pw, ph, px0, py0, pw, ph); g.restore();

      const L = v94Scratch(cv.width, cv.height, 1), lg = L.getContext('2d');
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(px0, py0, pw, ph); lg.setTransform(T);
      fastTroi(lg, x0, y0, w, h, lod);
      v94Xa(lg, x0, y0, w, h, lod);
      for (const b of cliffs) {
        if (b.x1 < x0 || b.x0 > x1 || b.y0 > y1 || b.y1 + V94.CAO + 40 < y0) continue;
        fastVach(lg, b, x0, x1, lod);
      }
      if ((info ? info.hasPlazaCliff : true) && P && P.x + P.r > x0 && P.x - P.r < x1 && P.y + V94.CAO > y0 && P.y < y1) {
        lg.fillStyle = '#6e7690'; lg.fillRect(P.x - P.r, P.y, P.r * 2, V94.CAO);
      }
      for (const f of V94.hook.truoc) try { f(lg, x0, y0, w, h, lod); } catch (e) {}
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'destination-out'; lg.drawImage(m, px0, py0, pw, ph, px0, py0, pw, ph); lg.globalCompositeOperation = 'source-over';
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(L, px0, py0, pw, ph, px0, py0, pw, ph); g.restore();
      for (const f of V94.hook.sau) try { f(g, x0, y0, w, h, lod); } catch (e) {}
    } finally {
      curInfo = null;
      const dt = performance.now() - t0;
      V94I.stat.v94Ms += dt;
      V94.stat.tile++;
      V94.stat.ms += dt;
    }
  }

  // ---------- 9. Tích hợp v46Tile + v80a + v84w + v46DrawGround + tắt biển/bờ thừa ----------
  function installHooks() {
    if (V94I._hooked) return;
    V94I._hooked = true;

    // A) Tắt các lớp vẽ biển/chim biển của v55s (không tồn tại ở v94), GIỮ NGUYÊN v46Shore vì v53c/v83n/v89b bọc vào đó!
    if (typeof v55sLayer === 'function') v55sLayer = function () {};
    if (typeof v55sTop === 'function') v55sTop = function () {};
    if (typeof v55sNight === 'function') v55sNight = function () {};
    if (typeof v55sSeaPaint === 'function') v55sSeaPaint = function () {};

    // A2) Trong v94 không có biển ngoài đảo: v80aWaterZones chỉ kiểm hồ trong khu, tránh v80aWarp chạy sin() trên 90% ô
    if (typeof v80aWaterZones === 'function' && typeof V80A_WATERZ !== 'undefined') {
      v80aWaterZones = function (x0, y0, w, h) {
        const r = [];
        for (let i = 0; i < V80A_WATERZ.length; i++) {
          const z = V46.ZI && V46.ZI[V80A_WATERZ[i]];
          if (!z) continue;
          const n = z.n;
          if (n.x1 + 20 < x0 || n.x0 - 20 > x0 + w || n.y1 + 20 < y0 || n.y0 - 20 > y0 + h) continue;
          r.push([n.x0 - 20, n.y0 - 20, n.x1 + 20, n.y1 + 20]);
        }
        return r.length ? { sea: false, R2: 1e18, cx: 0, cy: 0, r } : null;
      };
    }

    // A3) Tăng tốc v80aRun: dải 128 hàng (giảm giật mỗi khung), ngân sách 4 ms (8 ms khi L0 < 4)
    if (typeof v80aRun === 'function' && typeof v80aStrip === 'function') {
      v80aRun = function (J) {
        try {
          const bud = (typeof V46T === 'object' && V46T.L0 && V46T.L0.size < 4) ? 8 : 4;
          while (!J.done && V80A.spent < bud) {
            const t = performance.now();
            if (v80aStrip(J, 128)) v80aFinish(J);
            V80A.spent += performance.now() - t;
          }
        } catch (e) { J.done = true; }
      };
    }

    // Kiểm tra ô có dính nền cũ (V46.Z / quảng trường / landmark) cần v80aStrip không khi V84W đã bật
    function tileHasOldGround(x0, y0, w, h) {
      const x1 = x0 + w, y1 = y0 + h;
      const L = V46L;
      if (x1 > L.CX - 340 && x0 < L.CX + 340 && y1 > L.CY - 340 && y0 < L.CY + 340) return true;
      for (const z of V46.Z) {
        const n = z.n;
        if (n.x1 + 8 >= x0 && n.x0 - 8 <= x1 && n.y1 + 8 >= y0 && n.y0 - 8 <= y1) return true;
      }
      if (typeof v53cIds === 'function' && typeof v53cGeo === 'function') {
        for (const id of v53cIds()) {
          const G = v53cGeo(id);
          if (G.x1 + 24 >= x0 && G.x0 - 24 <= x1 && G.y1 + 44 >= y0 && G.y0 - 10 <= y1) return true;
        }
      }
      return false;
    }

    // B) Tăng nhẹ cap tile trên điện thoại (15 -> 24) để không bị đẩy cache khi đi dọc
    if (typeof v74lTier === 'function') {
      const t0 = v74lTier;
      v74lTier = function () {
        const r = t0.apply(this, arguments);
        if (typeof v78pIsPhone === 'function' && v78pIsPhone()) return { cap: [24, 10], pool: 4 };
        return r;
      };
      if (typeof V74L === 'object') { V74L.tier = v74lTier(); if (typeof v74lCaps === 'function') v74lCaps(); }
    }

    // C) Tìm hàm innerPaint dưới v94 bao() để gọi cho land layer khi nướng tile
    let innerPaint = null;
    const findInnerPaint = () => {
      if (typeof v46Paint !== 'function') return null;
      return v46Paint;
    };

    // Ghi đè v46Paint giữ nguyên thuộc tính .v94=true nhưng dùng v94iPaint0 nhanh
    const wrapV94Paint = (baseInner) => {
      const W = function (g, x0, y0, w, h, lod) {
        if (V94._d > 0) return baseInner(g, x0, y0, w, h, lod);
        if (!V94I.ready) build();
        const info = (!V94I._landOnly && V94I.ready) ? queryBox(x0, y0, w, h) : null;
        if (!V94I._landOnly && info && !info.hasLand) {
          v94iPaint0(g, x0, y0, w, h, lod, info);
          return;
        }
        V94._d++;
        try { baseInner(g, x0, y0, w, h, lod); }
        finally { V94._d--; }
        if (!V94I._landOnly) v94iPaint0(g, x0, y0, w, h, lod, info);
      };
      W.v94 = true;
      W._v94iBase = baseInner;
      return W;
    };

    V94.nap = function () {
      if (v46Paint.v94 && v46Paint._v94iBase) return false;
      v46Paint = wrapV94Paint(v46Paint);
      return true;
    };

    if (!v46Paint.v94 || !v46Paint._v94iBase) {
      v46Paint = wrapV94Paint(v46Paint);
    }

    // D) Thay v46Tile khi V94.on để:
    //    1) Ô thuần trời → vẽ 1 phát < 0.5 ms, không qua v80a/v84w/v55s
    //    2) Ô có đất → nâng giới hạn V80A.jobs lên 48 (hết thrashing trên 1920x1080 & 390x844!)
    //    3) Chạy v80a -> v84wPaintBase -> v94iPaint0 đúng thứ tự qua v80aFinish
    const v80aCapMax = 48;
    const tilePoolGet = () => {
      const pool = (typeof V72P === 'object' && V72P.pool) ? V72P.pool : null;
      let c = pool && pool.pop(), g;
      if (c) {
        c._v84w = 0; c._v94Done = 0;
        g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
        if (typeof V72P === 'object') V72P.stat.reuse = (V72P.stat.reuse || 0) + 1;
      } else {
        c = document.createElement('canvas'); c.width = c.height = V46T.TS; g = c.getContext('2d');
      }
      return [c, g];
    };
    const tileStore = (M, lod, k, c) => {
      M.set(k, c);
      const cap = (typeof V72P === 'object' && V72P.cap) ? V72P.cap[lod ? 1 : 0] : (lod ? 16 : 26);
      const pool = (typeof V72P === 'object' && V72P.pool) ? V72P.pool : null;
      const pCap = (typeof V74L === 'object' && V74L.tier) ? V74L.tier.pool : 12;
      while (M.size > cap) {
        const ok = M.keys().next().value, old = M.get(ok); M.delete(ok);
        if (old && old.width === V46T.TS && pool && pool.length < pCap) pool.push(old);
        else if (old && typeof v78pCvFree === 'function') v78pCvFree(old);
      }
    };
    const finishTilePost = (c, lod, i, j, info) => {
      if (c._v94Done) return;
      c._v94Done = 1;
      const span = V46T.TS * (lod ? 2 : 1), sc = 1 / (lod ? 2 : 1);
      const g = c.getContext('2d');
      if (typeof V84W === 'object' && V84W.on && V84W.ok && !c._v84w && typeof v84wPaintBase === 'function') {
        c._v84w = 1;
        g.setTransform(sc, 0, 0, sc, -i * span * sc, -j * span * sc);
        try { v84wPaintBase(g, i * span, j * span, span, span, lod); } catch (e) {}
      }
      g.setTransform(sc, 0, 0, sc, -i * span * sc, -j * span * sc);
      const prev = ctx; ctx = g;
      try { v94iPaint0(g, i * span, j * span, span, span, lod, info); } finally { ctx = prev; }
    };

    if (typeof v80aFinish === 'function') {
      const f0 = v80aFinish;
      v80aFinish = function (J) {
        f0.apply(this, arguments);
        if (J && J.c && J.v94Tagged && !J.c._v94Done) {
          finishTilePost(J.c, J.lod, J.v94I, J.v94J, J.v94Info);
        }
      };
    }

    v46Tile = function (lod, i, j) {
      if (typeof V61F === 'object' && V61F.job) {
        const M = lod ? V46T.L1 : V46T.L0, c = M.get(i + ',' + j);
        if (c) { M.delete(i + ',' + j); M.set(i + ',' + j, c); }
        return c || null;
      }
      if (typeof V74L === 'object') V74L.lastTile = performance.now();
      const M = lod ? V46T.L1 : V46T.L0, k = i + ',' + j;
      let c = M.get(k);
      if (c) { M.delete(k); M.set(k, c); return c; }

      if (!V94I.ready) build();
      const span = V46T.TS * (lod ? 2 : 1), sc = 1 / (lod ? 2 : 1), x0 = i * span, y0 = j * span;
      const info = V94I.ready ? queryBox(x0, y0, span, span) : null;

      // Fast path 1: ô thuần trời (không có khối/cầu/quảng trường)
      if (info && !info.hasLand) {
        if (V46T.budget <= 0) return null;
        V46T.budget--;
        if (typeof V74R === 'object' && V74R.inDG) V74R.stat.inDG = (V74R.stat.inDG || 0) + 1;
        const [tc, tg] = tilePoolGet();
        tg.imageSmoothingEnabled = false;
        tg.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
        const prev = ctx; ctx = tg;
        try { v94iPaint0(tg, x0, y0, span, span, lod, info); } finally { ctx = prev; }
        tc._v94Done = 1;
        V94I.stat.skyTile++;
        tileStore(M, lod, k, tc);
        return tc;
      }

      // Land tile: quản lý V80A.jobs với cap 48 và v94iPaint0 chạy SAU v80aFinish
      const useV80 = typeof V80A === 'object' && V80A.ok;
      if (useV80) {
        if (typeof v80aHookMaps === 'function') v80aHookMaps();
        const jKey = lod + '|' + k;
        let J = V80A.jobs.get(jKey);
        if (J && (J.map !== M || J.se !== season)) { v80aDropRw(J, false); V80A.jobs.delete(jKey); J = null; }
        if (J) {
          v80aRun(J);
          if (!J.done) return null;
          V80A.jobs.delete(jKey);
          finishTilePost(J.c, lod, i, j, J.v94Info || info);
          tileStore(M, lod, k, J.c);
          return J.c;
        }
      }

      if (V46T.budget <= 0) return null;
      V46T.budget--;
      if (typeof V74R === 'object' && V74R.inDG) V74R.stat.inDG = (V74R.stat.inDG || 0) + 1;

      const [tc, tg] = tilePoolGet();
      tg.imageSmoothingEnabled = false;
      tg.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
      const prev = ctx; ctx = tg;
      if (useV80) { V80A.defer = true; V80A.newJob = null; }
      V94I._landOnly = !!v46Paint._v94iBase;
      V94._d++;
      try {
        if (v46Paint._v94iBase) v46Paint._v94iBase(tg, x0, y0, span, span, lod);
        else v46Paint(tg, x0, y0, span, span, lod);
        if (lod === 0) v46TileStatics(tg, x0, y0, span);
      } catch (e) { console.warn('v94i tile', e); }
      finally {
        V94._d--;
        V94I._landOnly = false;
        if (useV80) V80A.defer = false;
        ctx = prev;
      }

      if (info && info.full) V94I.stat.fullTile++;
      else V94I.stat.landTile++;

      if (useV80 && V80A.newJob && V80A.newJob.g.canvas === tc) {
        const N = V80A.newJob; V80A.newJob = null;
        N.c = tc; N.map = M; N.ij = k; N.se = season; N.v94Info = info; N.v94I = i; N.v94J = j; N.v94Tagged = true;
        // Nếu V84W đã tắt v46Paint cũ và ô không chứa V46.Z / quảng trường / landmark → không cần v80aStrip (getImageData)!
        if (typeof V84W === 'object' && V84W.on && V84W.ok && !tileHasOldGround(x0, y0, span, span)) {
          v80aFinish(N);
          tileStore(M, lod, k, tc);
          return tc;
        }
        v80aRun(N);
        if (N.done) {
          finishTilePost(tc, lod, i, j, info);
          tileStore(M, lod, k, tc);
          return tc;
        }
        const jKey = lod + '|' + k;
        V80A.jobs.set(jKey, N);
        while (V80A.jobs.size > v80aCapMax) {
          const fk = V80A.jobs.keys().next().value;
          v80aDropRw(V80A.jobs.get(fk), false);
          V80A.jobs.delete(fk);
          V94I.stat.jobsDropped++;
        }
        return null;
      }

      finishTilePost(tc, lod, i, j, info);
      tileStore(M, lod, k, tc);
      return tc;
    };

    // E) Thay nền lót khi thiếu ô trong v46DrawGround: bỏ vẽ biển v55sFar, tô trời sáng thay sea2
    const dgPrev = v46DrawGround;
    v46DrawGround = function (VBn) {
      if (typeof V80A === 'object') V80A.spent = 0;
      if (V94.nap()) { V46T.key = ''; V94.stat.nap = (V94.stat.nap || 0) + 1; }
      if (!V94I.ready) build();
      const z = cam.z;
      if (typeof V74R !== 'object' || !V74R.on || z < 0.2) return dgPrev(VBn);
      v46CheckCaches();
      // Hạn chế nướng quá nhiều ô đất trong 1 khung trên điện thoại (tránh spike > 50 ms)
      const isPhone = typeof v78pIsPhone === 'function' && v78pIsPhone();
      V46T.budget = V46T.L0.size < 4 ? (isPhone ? 2 : 4) : 1;
      const lod = z >= 0.55 ? 0 : 1, span = V46T.TS * (lod ? 2 : 1);
      const X = typeof V55S === 'object' && V55S.on ? V55S : null;
      const tx0 = Math.max(X ? X.X0 : 0, VBn.x0), ty0 = Math.max(X ? X.Y0 : 0, VBn.y0);
      const tx1 = Math.min(X ? X.X1 : V46L.W, VBn.x1), ty1 = Math.min(X ? X.Y1 : V46L.H, VBn.y1);
      V74R.inDG = true;
      const L = V74R.tl; L.length = 0;
      let ok = tx0 === VBn.x0 && ty0 === VBn.y0 && tx1 === VBn.x1 && ty1 === VBn.y1;
      for (let j = Math.floor(ty0 / span); j * span < ty1; j++) {
        for (let i = Math.floor(tx0 / span); i * span < tx1; i++) {
          const t = v46Tile(lod, i, j);
          if (t) { L.push(t, i * span, j * span); } else ok = false;
        }
      }
      V74R.inDG = false;
      if (!ok) {
        V74R.stat.full++;
        const ov = v46Overview(), s = V46T.OVS;
        ctx.fillStyle = '#69b9e8';
        ctx.fillRect(VBn.x0, VBn.y0, VBn.x1 - VBn.x0, VBn.y1 - VBn.y0);
        const ax = Math.max(0, VBn.x0), ay = Math.max(0, VBn.y0), bx = Math.min(V46L.W, VBn.x1), by = Math.min(V46L.H, VBn.y1);
        if (bx > ax && by > ay) ctx.drawImage(ov, ax * s, ay * s, (bx - ax) * s, (by - ay) * s, ax, ay, bx - ax, by - ay);
      } else {
        V74R.stat.skip++;
      }
      for (let k = 0; k < L.length; k += 3) ctx.drawImage(L[k], L[k + 1], L[k + 2], span + 1, span + 1);
      L.length = 0;
      // Chạy bước v72p và v74rZoneWarm giống bản gốc
      try {
        if (typeof V72P === 'object' && typeof v72pStep === 'function') {
          const cx = cam.x, cy = cam.y;
          if (V72P.lx != null) { const k = 0.15; V72P.vx = V72P.vx * (1 - k) + (cx - V72P.lx) * 60 * k; V72P.vy = V72P.vy * (1 - k) + (cy - V72P.ly) * 60 * k; }
          V72P.lx = cx; V72P.ly = cy;
          const now = performance.now(), dt = V72P.lt ? now - V72P.lt : 16; V72P.lt = now;
          v72pStep(VBn, dt);
        }
        if (typeof v74rZoneWarm === 'function') v74rZoneWarm(VBn);
      } catch (e) {}
    };

    // F) Khi cần xoá cache (đổi mùa, v.v.), rebuild spatial grid nếu cần
    const clr0 = typeof v78pClearTiles === 'function' ? v78pClearTiles : null;
    if (clr0) {
      v78pClearTiles = function () {
        if (typeof V80A === 'object' && V80A.jobs) {
          for (const J of V80A.jobs.values()) v80aDropRw(J, false);
          V80A.jobs.clear();
        }
        return clr0.apply(this, arguments);
      };
    }
  }

  // Cài đặt sau khi toàn bộ extFinalInit() (v80aInit, v84wInit, v78hInit...) chạy xong
  if (typeof v78hInit === 'function') {
    const h0 = v78hInit;
    v78hInit = function () {
      const r = h0.apply(this, arguments);
      try { installHooks(); } catch (e) { console.warn('v94i init', e); }
      return r;
    };
  } else {
    setTimeout(() => { try { installHooks(); } catch (e) { console.warn('v94i init', e); } }, 0);
  }
})();
