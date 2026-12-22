// v94h · KIẾN TRÚC NỔI NHÓM VĂN HÓA - PHỐ (giantchess, rubikpark, art, houses, library, zen, shopst, plaza, pstreet, harbor).
// Phong cách: cổ điển châu Âu quý tộc, góc nhìn trên-xiên 3/4, viền 1px cùng tông, dither Bayer 4×4, bảng 40 màu V90.BANG.
// Số đo theo thang φ: 6, 10, 16, 26, 42, 68, 110, 178.
// Chỉ cài móc khi typeof V94 === 'object' && V94.on; chỉ vẽ vào nền nướng qua V94.hook.sau (không vẽ mỗi khung, không blur/filter).
// Không đè chữ/NPC/ô đất/cửa vào; giữ ≥ 61,8% diện tích khối đi được; chỉ đổi đi được qua V94.walk.
const V94H = {
  on: typeof V94 === 'object' && V94.on === true,
  ready: false,
  zones: {},
  solids: [],
  stat: { pav: 0, col: 0, stair: 0, ob: 0, lamp: 0, path: 0, ms: 0 }
};
try { window.V94H = V94H; } catch (e) {}

(function () {
  if (!V94H.on || !V94.hook || !Array.isArray(V94.hook.sau)) return;

  const G4 = V94.GRID || 4;
  const q4 = v => Math.round(v / G4) * G4;
  const q2 = v => Math.round(v / 2) * 2;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => BAYER[((y >> 2) & 3) * 4 + ((x >> 2) & 3)];

  // Chỉ lấy màu trong bảng 40 màu V90.BANG
  const C = (i, d) => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) ? V90.BANG[i] : d;
  const PAL = {
    ink: C(0, '#1f2433'),
    gD: C(1, '#2c5e3b'), gM: C(2, '#3e8045'), gL: C(3, '#5aa24d'),
    woodD: C(8, '#5a3b2e'), woodM: C(9, '#84553a'), wood: C(10, '#b07a4c'), woodL: C(11, '#d3a46a'),
    sand: C(12, '#e6c98a'), cream: C(13, '#f2dfac'), ivory: C(14, '#fbf1d3'),
    stD: C(15, '#4a5066'), stM: C(16, '#6e7690'), stL: C(17, '#9aa2b8'), stH: C(18, '#c8cedd'), stW: C(19, '#e4ecf4'), white: C(20, '#ffffff'),
    blueD: C(21, '#1f4f8f'), blueM: C(22, '#2f74c0'), blueL: C(23, '#4aa3e0'), sky: C(24, '#8fd3f4'),
    sunD: C(25, '#c75b2c'), sunM: C(26, '#e8913a'), gold: C(27, '#f4c04e'),
    red: C(28, '#d8483e'), pink: C(29, '#ff9fc0'), purp: C(30, '#8b5fc0'), plum: C(31, '#6b2f4a'),
    redD: C(32, '#a3312f'), brick: C(33, '#a8553a'), rose: C(34, '#d9628f'), purpD: C(35, '#5b3d8f'),
    jade: C(36, '#3fb5a8'), jadeD: C(37, '#23806f'), warm: C(38, '#ffe58a'), peach: C(39, '#f6c9a0')
  };

  // Bảng cấu hình riêng cho 10 khu thuộc nhóm văn hóa - phố
  const Z_CFG = {
    giantchess: { roof: PAL.blueD, roofL: PAL.blueM, roofOut: PAL.ink, wall: PAL.cream, wallS: PAL.sand, wallOut: PAL.woodM, trim: PAL.gold, style: 'marble' },
    rubikpark:  { roof: PAL.brick, roofL: PAL.sunD, roofOut: PAL.woodD, wall: PAL.ivory, wallS: PAL.cream, wallOut: PAL.woodM, trim: PAL.gold, style: 'mosaic' },
    art:        { roof: PAL.redD, roofL: PAL.red, roofOut: PAL.plum, wall: PAL.ivory, wallS: PAL.peach, wallOut: PAL.woodM, trim: PAL.gold, style: 'atelier' },
    houses:     { roof: PAL.brick, roofL: PAL.wood, roofOut: PAL.woodD, wall: PAL.cream, wallS: PAL.woodL, wallOut: PAL.woodM, trim: PAL.gold, style: 'manor' },
    library:    { roof: PAL.blueM, roofL: PAL.blueL, roofOut: PAL.blueD, wall: PAL.cream, wallS: PAL.stH, wallOut: PAL.stD, trim: PAL.gold, style: 'imperial' },
    zen:        { roof: PAL.jadeD, roofL: PAL.jade, roofOut: PAL.stD, wall: PAL.woodL, wallS: PAL.wood, wallOut: PAL.woodD, trim: PAL.warm, style: 'zen' },
    shopst:     { roof: PAL.blueD, roofL: PAL.blueM, roofOut: PAL.ink, wall: PAL.ivory, wallS: PAL.sand, wallOut: PAL.woodM, trim: PAL.gold, style: 'arcade' },
    plaza:      { roof: PAL.redD, roofL: PAL.red, roofOut: PAL.plum, wall: PAL.cream, wallS: PAL.sand, wallOut: PAL.woodM, trim: PAL.gold, style: 'civic' },
    pstreet:    { roof: PAL.purpD, roofL: PAL.purp, roofOut: PAL.ink, wall: PAL.ivory, wallS: PAL.cream, wallOut: PAL.woodM, trim: PAL.gold, style: 'town' },
    harbor:     { roof: PAL.blueD, roofL: PAL.blueL, roofOut: PAL.ink, wall: PAL.stW, wallS: PAL.stH, wallOut: PAL.stD, trim: PAL.gold, style: 'maritime' }
  };

  let bayerPat = null;
  function getBayerPat(g, col, thr, cell) {
    if (!bayerPat) bayerPat = {};
    const k = col + '|' + thr + '|' + (cell || 4);
    if (bayerPat[k]) return bayerPat[k];
    const cs = cell || 4, sz = cs * 4;
    const c = document.createElement('canvas'); c.width = c.height = sz;
    const cg = c.getContext('2d');
    cg.fillStyle = col;
    for (let r = 0; r < 4; r++) {
      for (let q = 0; q < 4; q++) {
        if (BAYER[r * 4 + q] < thr) cg.fillRect(q * cs, r * cs, cs, cs);
      }
    }
    return (bayerPat[k] = g.createPattern(c, 'repeat') || col);
  }

  function bayerRect(g, x, y, w, h, col, thr, cell) {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = getBayerPat(g, col, thr, cell);
    g.fillRect(x, y, w, h);
  }

  function rectOverlap(ax0, ay0, ax1, ay1, bx0, by0, bx1, by1, pad) {
    pad = pad || 0;
    return ax0 < bx1 + pad && ax1 > bx0 - pad && ay0 < by1 + pad && ay1 > by0 - pad;
  }

  function nearCau(x0, y0, x1, y1, pad) {
    if (!V94.cau) return false;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + pad;
    for (const s of V94.cau) {
      const hw = s.hw + r;
      if (cx < Math.min(s.x1, s.x2) - hw || cx > Math.max(s.x1, s.x2) + hw || cy < Math.min(s.y1, s.y2) - hw || cy > Math.max(s.y1, s.y2) + hw) continue;
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, d2 = dx * dx + dy * dy;
      let t = d2 ? ((cx - s.x1) * dx + (cy - s.y1) * dy) / d2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (Math.hypot(cx - s.x1 - t * dx, cy - s.y1 - t * dy) <= hw) return true;
    }
    return false;
  }

  function collectGuards(kh) {
    const signs = [], npcPts = [];
    try {
      if (typeof V46T === 'object' && Array.isArray(V46T.deco)) {
        for (const t of V46T.deco) {
          if (t.k >= 9 && t.x >= kh.x0 - 80 && t.x <= kh.x1 + 80 && t.y >= kh.y0 - 80 && t.y <= kh.y1 + 80) {
            signs.push({ x: t.x, y: t.y });
          }
        }
      }
    } catch (e) {}
    try {
      if (typeof npcs !== 'undefined' && Array.isArray(npcs) && typeof v46ToNew === 'function') {
        for (const n of npcs) {
          const p = v46ToNew(n.x, n.y);
          if (p[0] >= kh.x0 - 40 && p[0] <= kh.x1 + 40 && p[1] >= kh.y0 - 40 && p[1] <= kh.y1 + 40) {
            npcPts.push({ x: p[0], y: p[1] });
          }
        }
      }
    } catch (e) {}
    return { signs, npcPts };
  }

  function canPlace(x, y, w, h, guards, gates, nrBox, blockArea, usedAreaRef) {
    // Luôn giữ ≥ 85% diện tích khối đi được (vượt xa yêu cầu 61,8%)
    if (usedAreaRef.val + w * h > blockArea * 0.14) return false;
    const x0 = x, y0 = y, x1 = x + w, y1 = y + h;
    if (nrBox && rectOverlap(x0, y0, x1, y1, nrBox.x0, nrBox.y0, nrBox.x1, nrBox.y1, 10)) return false;
    if (nearCau(x0, y0, x1, y1, 18)) return false;
    for (const g of gates) {
      if (rectOverlap(x0, y0, x1, y1, g.cx - 34, g.cy - 34, g.cx + 34, g.cy + 34, 0)) return false;
    }
    for (const s of guards.signs) {
      if (rectOverlap(x0, y0, x1, y1, s.x - 58, s.y - 46, s.x + 58, s.y + 18, 0)) return false;
    }
    for (const np of guards.npcPts) {
      if (rectOverlap(x0, y0, x1, y1, np.x - 24, np.y - 24, np.x + 24, np.y + 24, 0)) return false;
    }
    return true;
  }

  // ---- xây dựng bố cục kiến trúc cho 10 khu ----
  function build() {
    if (V94H.ready || !V94.ready || typeof V46 !== 'object' || !V46.ZI) return V94H.ready;
    const t0 = performance.now();
    const dBlocks = (typeof V94D === 'object' && Array.isArray(V94D.blocks)) ? V94D.blocks : [];
    const solids = [];

    for (const id of Object.keys(Z_CFG)) {
      const kh = V94.khoi.find(k => k.id === id);
      const zi = V46.ZI[id];
      if (!kh || !zi) continue;
      const db = dBlocks.find(b => b.b && b.b.id === id);
      const ox0 = db ? db.ox0 : kh.x0;
      const oy0 = db ? db.oy0 : kh.y0;
      const ox1 = db ? db.ox1 : kh.x1;
      const oy1 = db ? db.oy1 : kh.y1;
      const gates = db && Array.isArray(db.gates) ? db.gates : [];
      const cfg = Z_CFG[id];

      const nr = zi.nr || zi.n;
      let core = { x0: nr.x0, y0: nr.y0, x1: nr.x1, y1: nr.y1 };
      let protect = { x0: nr.x0, y0: nr.y0, x1: nr.x1, y1: nr.y1 };
      if (id === 'pstreet') {
        core.y1 = Math.max(nr.y1, oy1 - 12);
        protect.y1 = Math.max(nr.y1, oy1 - 10);
      }
      if (id === 'harbor') {
        core = { x0: ox0 + 16, y0: 7732, x1: ox1 - 16, y1: oy1 - 12 };
        protect = { x0: nr.x0, y0: nr.y0, x1: nr.x1, y1: 7718 };
      }

      const guards = collectGuards(kh);
      const blockArea = (kh.x1 - kh.x0) * (kh.y1 - kh.y0);
      const usedArea = { val: 0 };
      const pavs = [], cols = [], stairs = [], obelisks = [], lamps = [], paths = [];

      // 1) Bậc thang nối cầu + dải đường đá dẫn từ cổng cầu vào bệ trung tâm
      const gatePairs = [];
      const usedGate = new Set();
      for (let i = 0; i < gates.length; i++) {
        if (usedGate.has(i)) continue;
        let best = -1, bd = 130;
        for (let j = i + 1; j < gates.length; j++) {
          if (usedGate.has(j)) continue;
          const d = Math.hypot(gates[i].cx - gates[j].cx, gates[i].cy - gates[j].cy);
          if (d < bd) { bd = d; best = j; }
        }
        if (best >= 0) {
          usedGate.add(i); usedGate.add(best);
          gatePairs.push([gates[i], gates[best]]);
        }
      }
      for (const [ga, gb] of gatePairs) {
        const mx = q4((ga.cx + gb.cx) / 2), my = q4((ga.cy + gb.cy) / 2);
        const horiz = Math.abs(ga.cy - gb.cy) < Math.abs(ga.cx - gb.cx);
        let dir = 'S';
        if (horiz) dir = Math.abs(my - kh.y0) < Math.abs(my - kh.y1) ? 'N' : 'S';
        else dir = Math.abs(mx - kh.x0) < Math.abs(mx - kh.x1) ? 'W' : 'E';
        const span = Math.max(42, Math.min(68, q4(Math.hypot(ga.cx - gb.cx, ga.cy - gb.cy) - 16)));
        stairs.push({ cx: mx, cy: my, dir, span, w: horiz ? span : 26, h: horiz ? 26 : span });
        lamps.push({ x: q4(ga.cx), y: q4(ga.cy) });
        lamps.push({ x: q4(gb.cx), y: q4(gb.cy) });

        const pw = 42;
        if (dir === 'N' && core.y0 - 16 > my + 13) {
          paths.push({ x: q4(mx - pw / 2), y: my + 13, w: pw, h: core.y0 - 16 - (my + 13) });
        } else if (dir === 'S' && my - 13 > core.y1 + 16) {
          paths.push({ x: q4(mx - pw / 2), y: core.y1 + 16, w: pw, h: (my - 13) - (core.y1 + 16) });
        } else if (dir === 'W' && core.x0 - 16 > mx + 13) {
          paths.push({ x: mx + 13, y: q4(my - pw / 2), w: core.x0 - 16 - (mx + 13), h: pw });
        } else if (dir === 'E' && mx - 13 > core.x1 + 16) {
          paths.push({ x: core.x1 + 16, y: q4(my - pw / 2), w: (mx - 13) - (core.x1 + 16), h: pw });
        }
      }

      // 2) Công trình 3/4 cổ điển
      const tryPav = (x, y, w, h, kind) => {
        x = q4(x); y = q4(y);
        if (x < ox0 + 8 || y < oy0 + 8 || x + w > ox1 - 8 || y + h > oy1 - 8) return false;
        for (const p of pavs) if (rectOverlap(x, y, x + w, y + h, p.x, p.y, p.x + p.w, p.y + p.h, 16)) return false;
        if (!canPlace(x, y, w, h, guards, gates, protect, blockArea, usedArea)) return false;
        pavs.push({ x, y, w, h, kind, cfg });
        usedArea.val += w * h;
        solids.push({ x0: x + 6, y0: y + 6, x1: x + w - 6, y1: y + Math.max(16, Math.round(h * 0.618)) });
        lamps.push({ x: x + 6, y: y + h + 2 });
        lamps.push({ x: x + w - 6, y: y + h + 2 });
        return true;
      };

      const tryOb = (x, y) => {
        x = q4(x); y = q4(y);
        const w = 16, h = 16;
        if (x < ox0 + 10 || y < oy0 + 10 || x + w > ox1 - 10 || y + h > oy1 - 10) return false;
        for (const p of pavs) if (rectOverlap(x, y, x + w, y + h, p.x, p.y, p.x + p.w, p.y + p.h, 16)) return false;
        for (const o of obelisks) if (rectOverlap(x, y, x + w, y + h, o.x, o.y, o.x + o.w, o.y + o.h, 26)) return false;
        if (!canPlace(x, y, w, h, guards, gates, protect, blockArea, usedArea)) return false;
        obelisks.push({ x, y, w, h, cfg });
        usedArea.val += w * h;
        solids.push({ x0: x, y0: y, x1: x + w, y1: y + h });
        lamps.push({ x: x + 8, y: y + 8 });
        return true;
      };

      const tryCol = (x, y, w, h, horiz) => {
        x = q4(x); y = q4(y);
        if (x < ox0 + 10 || y < oy0 + 10 || x + w > ox1 - 10 || y + h > oy1 - 10) return false;
        for (const p of pavs) if (rectOverlap(x, y, x + w, y + h, p.x, p.y, p.x + p.w, p.y + p.h, 12)) return false;
        for (const c of cols) if (rectOverlap(x, y, x + w, y + h, c.x, c.y, c.x + c.w, c.y + c.h, 12)) return false;
        if (!canPlace(x, y, w, h, guards, gates, protect, blockArea, usedArea)) return false;
        cols.push({ x, y, w, h, horiz, cfg });
        lamps.push({ x: q4(x + w / 2), y: q4(y + h / 2) });
        return true;
      };

      if (id === 'harbor') {
        tryPav(ox0 + 14, oy0 + 14, 68, 68, 'tower') || tryPav(ox0 + 14, oy0 + 14, 42, 42, 'tower');
        tryPav(ox1 - 82, oy0 + 14, 68, 68, 'tower') || tryPav(ox1 - 56, oy0 + 14, 42, 42, 'tower');
        tryPav(ox0 + 20, oy1 - 58, 68, 42, 'loggia');
        tryPav(ox1 - 88, oy1 - 58, 68, 42, 'loggia');
        tryPav(11200, oy1 - 58, 68, 42, 'portico');
        tryPav(11484, oy1 - 58, 68, 42, 'portico');
        tryCol(10480, oy1 - 42, 178, 16, true);
        tryCol(11820, oy1 - 42, 178, 16, true);
        tryOb(11120, oy1 - 36);
        tryOb(11636, oy1 - 36);
      } else {
        const cx = q4((ox0 + ox1) / 2), cy = q4((oy0 + oy1) / 2);
        const bigKind = (id === 'library' || id === 'plaza') ? 'dome' : 'loggia';
        const botKind = id === 'zen' ? 'tea' : 'portico';

        tryPav(ox0 + 16, oy0 + 16, 110, 68, bigKind) || tryPav(ox0 + 16, oy0 + 16, 68, 42, bigKind);
        tryPav(ox1 - 126, oy0 + 16, 110, 68, bigKind) || tryPav(ox1 - 84, oy0 + 16, 68, 42, bigKind);
        tryPav(ox0 + 16, oy1 - 84, 110, 68, botKind) || tryPav(ox0 + 16, oy1 - 58, 68, 42, botKind);
        tryPav(ox1 - 126, oy1 - 84, 110, 68, botKind) || tryPav(ox1 - 84, oy1 - 58, 68, 42, botKind);

        tryPav(cx - 55, oy0 + 16, 110, 68, 'portico') || tryPav(cx - 34, oy0 + 16, 68, 42, 'portico') || tryCol(cx - 55, oy0 + 26, 110, 16, true);
        if (id !== 'pstreet') {
          tryPav(cx - 55, oy1 - 84, 110, 68, 'portico') || tryPav(cx - 34, oy1 - 58, 68, 42, 'portico') || tryCol(cx - 55, oy1 - 42, 110, 16, true);
        }
        tryPav(ox0 + 16, cy - 34, 68, 68, 'tower') || tryPav(ox0 + 16, cy - 21, 42, 42, 'tower') || tryCol(ox0 + 26, cy - 55, 16, 110, false);
        tryPav(ox1 - 84, cy - 34, 68, 68, 'tower') || tryPav(ox1 - 58, cy - 21, 42, 42, 'tower') || tryCol(ox1 - 42, cy - 55, 16, 110, false);

        tryCol(ox0 + 152, oy0 + 26, 110, 16, true);
        tryCol(ox1 - 262, oy0 + 26, 110, 16, true);
        if (id !== 'pstreet') {
          tryCol(ox0 + 152, oy1 - 42, 110, 16, true);
          tryCol(ox1 - 262, oy1 - 42, 110, 16, true);
        }

        tryOb(ox0 + 132, oy0 + 26);
        tryOb(ox1 - 148, oy0 + 26);
        if (id !== 'pstreet') {
          tryOb(ox0 + 132, oy1 - 42);
          tryOb(ox1 - 148, oy1 - 42);
        }
      }

      const pad = 40;
      V94H.zones[id] = {
        id, cfg, kh, ox0, oy0, ox1, oy1,
        core,
        bx0: kh.x0 - pad, by0: kh.y0 - pad, bx1: kh.x1 + pad, by1: kh.y1 + pad,
        pavs, cols, stairs, obelisks, lamps, paths
      };
      V94H.stat.pav += pavs.length;
      V94H.stat.col += cols.length;
      V94H.stat.stair += stairs.length;
      V94H.stat.ob += obelisks.length;
      V94H.stat.lamp += lamps.length;
      V94H.stat.path += paths.length;
    }

    V94H.solids = solids;
    V94H.ready = true;
    V94H.stat.ms = Math.round(performance.now() - t0);
    return true;
  }

  function v94hWalk(x, y) {
    if (!V94H.ready) return true;
    for (const s of V94H.solids) {
      if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return false;
    }
    return true;
  }

  // ---- các hàm vẽ 3/4 trên-xiên ----

  function drawPlinth(g, z, lod) {
    const r = z.core, cfg = z.cfg;
    const px0 = q4(r.x0 - 16), py0 = q4(r.y0 - 16), px1 = q4(r.x1 + 16), py1 = q4(r.y1 + 16);
    const pw = px1 - px0, ph = py1 - py0;

    if (lod >= 2) {
      // Tầm xa (overview): CHỈ vẽ 4 dải viền bệ đá xung quanh, không bao giờ tô đè lên lòng khu r!
      g.fillStyle = PAL.stH;
      g.fillRect(px0, py0, pw, 16);
      g.fillRect(px0, py1 - 16, pw, 16);
      g.fillRect(px0, py0 + 16, 16, ph - 32);
      g.fillRect(px1 - 16, py0 + 16, 16, ph - 32);
      g.fillStyle = PAL.stD;
      g.fillRect(px0, py0, pw, 3); g.fillRect(px0, py1 - 3, pw, 3);
      g.fillRect(px0, py0, 3, ph); g.fillRect(px1 - 3, py0, 3, ph);
      return;
    }

    if (lod === 0) {
      bayerRect(g, px0 + 10, py1, pw, 10, PAL.stD, 7, 4);
      bayerRect(g, px1, py0 + 10, 10, ph, PAL.stD, 7, 4);
    } else {
      g.fillStyle = PAL.stD;
      g.fillRect(px0 + 6, py1, pw, 6);
      g.fillRect(px1, py0 + 6, 6, ph - 6);
    }

    g.save();
    g.beginPath();
    g.rect(px0, py0, pw, ph);
    if (z.id !== 'harbor') {
      g.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      g.clip('evenodd');
    } else {
      g.clip();
    }

    g.fillStyle = PAL.stH;
    g.fillRect(px0, py0, pw, ph);
    g.fillStyle = PAL.stW;
    g.fillRect(px0 + 2, py0 + 2, pw - 4, 6);
    g.fillRect(px0 + 2, py0 + 2, 6, ph - 4);
    g.fillStyle = PAL.stL;
    g.fillRect(px0 + 2, py1 - 8, pw - 4, 6);
    g.fillRect(px1 - 8, py0 + 2, 6, ph - 4);
    g.fillStyle = cfg.wall;
    g.fillRect(px0 + 8, py0 + 8, pw - 16, 4);
    g.fillRect(px0 + 8, py1 - 12, pw - 16, 4);
    if (lod === 0) {
      g.fillStyle = cfg.trim;
      for (let gx = px0 + 16; gx < px1 - 16; gx += 42) {
        g.fillRect(gx, py0 + 8, 6, 4);
        g.fillRect(gx, py1 - 12, 6, 4);
      }
      g.fillStyle = PAL.stM;
      for (let gx = px0 + 16; gx < px1; gx += 16) g.fillRect(gx, py0, 1, ph);
      for (let gy = py0 + 16; gy < py1; gy += 16) g.fillRect(px0, gy, pw, 1);
    }
    g.fillStyle = PAL.stD;
    g.fillRect(px0, py0, pw, 2); g.fillRect(px0, py1 - 2, pw, 2);
    g.fillRect(px0, py0, 2, ph); g.fillRect(px1 - 2, py0, 2, ph);
    g.restore();

    for (const [cx, cy] of [[px0, py0], [px1 - 16, py0], [px0, py1 - 16], [px1 - 16, py1 - 16]]) {
      g.fillStyle = PAL.stD; g.fillRect(cx - 1, cy - 1, 18, 18);
      g.fillStyle = PAL.stH; g.fillRect(cx, cy, 16, 16);
      g.fillStyle = PAL.stW; g.fillRect(cx, cy, 16, 4); g.fillRect(cx, cy, 4, 16);
      g.fillStyle = PAL.stM; g.fillRect(cx + 4, cy + 12, 12, 4);
      g.fillStyle = cfg.trim; g.fillRect(cx + 5, cy + 5, 6, 6);
    }
  }

  function drawPath(g, pt, cfg, lod) {
    const x = pt.x, y = pt.y, w = pt.w, h = pt.h;
    if (w <= 4 || h <= 4) return;
    if (lod >= 2) {
      g.fillStyle = PAL.stH; g.fillRect(x, y, w, h);
      return;
    }
    g.fillStyle = PAL.stD; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = PAL.stH; g.fillRect(x, y, w, h);
    const horiz = w > h;
    if (horiz) {
      g.fillStyle = cfg.wall; g.fillRect(x, y + 3, w, 4); g.fillRect(x, y + h - 7, w, 4);
      if (lod === 0) {
        g.fillStyle = PAL.stL;
        for (let gx = x + 16; gx < x + w; gx += 16) g.fillRect(gx, y, 1, h);
      }
    } else {
      g.fillStyle = cfg.wall; g.fillRect(x + 3, y, 4, h); g.fillRect(x + w - 7, y, 4, h);
      if (lod === 0) {
        g.fillStyle = PAL.stL;
        for (let gy = y + 16; gy < y + h; gy += 16) g.fillRect(x, gy, w, 1);
      }
    }
  }

  function drawStair(g, st, cfg, lod) {
    const x = q2(st.cx - st.w / 2), y = q2(st.cy - st.h / 2), w = st.w, h = st.h;
    if (lod >= 2) {
      g.fillStyle = PAL.stH; g.fillRect(x, y, w, h);
      return;
    }
    g.fillStyle = PAL.stD; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = PAL.stH; g.fillRect(x, y, w, h);
    const horiz = st.dir === 'N' || st.dir === 'S';
    const n = 4;
    if (horiz) {
      const sh = Math.floor(h / n);
      for (let i = 0; i < n; i++) {
        const sy = y + i * sh;
        g.fillStyle = i & 1 ? PAL.stW : PAL.stH;
        g.fillRect(x + 6, sy, w - 12, sh - 2);
        g.fillStyle = PAL.stM;
        g.fillRect(x + 6, sy + sh - 2, w - 12, 2);
      }
      for (const sx of [x, x + w - 6]) {
        g.fillStyle = PAL.stD; g.fillRect(sx - 1, y - 1, 8, h + 2);
        g.fillStyle = PAL.stL; g.fillRect(sx, y, 6, h);
        g.fillStyle = PAL.stW; g.fillRect(sx, y, 3, h);
        g.fillStyle = cfg.trim; g.fillRect(sx + 1, y + 2, 4, 4); g.fillRect(sx + 1, y + h - 6, 4, 4);
      }
    } else {
      const sw = Math.floor(w / n);
      for (let i = 0; i < n; i++) {
        const sx = x + i * sw;
        g.fillStyle = i & 1 ? PAL.stW : PAL.stH;
        g.fillRect(sx, y + 6, sw - 2, h - 12);
        g.fillStyle = PAL.stM;
        g.fillRect(sx + sw - 2, y + 6, 2, h - 12);
      }
      for (const sy of [y, y + h - 6]) {
        g.fillStyle = PAL.stD; g.fillRect(x - 1, sy - 1, w + 2, 8);
        g.fillStyle = PAL.stL; g.fillRect(x, sy, w, 6);
        g.fillStyle = PAL.stW; g.fillRect(x, sy, w, 3);
        g.fillStyle = cfg.trim; g.fillRect(x + 2, sy + 1, 4, 4); g.fillRect(x + w - 6, sy + 1, 4, 4);
      }
    }
  }

  function drawPavilion34(g, p, lod) {
    const x = p.x, y = p.y, w = p.w, h = p.h, cfg = p.cfg;
    const sideW = w >= 100 ? 22 : w >= 68 ? 16 : 10;
    const frontW = w - sideW;
    const baseH = h >= 60 ? 10 : 6;
    const roofH = Math.round((h - baseH) * 0.44);
    const bodyH = h - baseH - roofH;
    const bodyY = y + roofH;
    const baseY = bodyY + bodyH;

    if (lod >= 2) {
      g.fillStyle = PAL.stD; g.fillRect(x + 4, y + 4, w, h);
      g.fillStyle = cfg.wall; g.fillRect(x, bodyY, frontW, bodyH + baseH);
      g.fillStyle = cfg.wallS; g.fillRect(x + frontW, bodyY, sideW, bodyH + baseH);
      g.fillStyle = cfg.roof; g.fillRect(x - 2, y, w + 4, roofH);
      return;
    }

    if (lod === 0) {
      bayerRect(g, x + 10, y + h, w, 10, PAL.stD, 9, 4);
      bayerRect(g, x + w, y + 10, 10, h - 4, PAL.stD, 9, 4);
    } else {
      g.fillStyle = PAL.stD;
      g.fillRect(x + 6, y + h, w, 6);
      g.fillRect(x + w, y + 6, 6, h - 6);
    }

    g.fillStyle = PAL.stD; g.fillRect(x - 3, baseY - 1, w + 6, baseH + 4);
    g.fillStyle = PAL.stH; g.fillRect(x - 2, baseY, w + 4, baseH);
    g.fillStyle = PAL.stW; g.fillRect(x - 2, baseY, frontW + 2, 3);
    g.fillStyle = PAL.stL; g.fillRect(x + frontW, baseY, sideW + 2, baseH);
    const stepW = Math.min(36, Math.round(frontW * 0.45));
    const stepX = x + Math.round((frontW - stepW) / 2);
    g.fillStyle = PAL.stD; g.fillRect(stepX - 1, baseY + baseH - 1, stepW + 2, 6);
    g.fillStyle = PAL.stW; g.fillRect(stepX, baseY + baseH, stepW, 4);

    g.fillStyle = cfg.wallOut;
    g.fillRect(x - 1, bodyY - 1, w + 2, bodyH + 2);
    g.fillStyle = cfg.wall;
    g.fillRect(x, bodyY, frontW, bodyH);
    g.fillStyle = cfg.wallS;
    g.fillRect(x + frontW, bodyY, sideW, bodyH);
    g.fillStyle = cfg.wallOut;
    g.fillRect(x + frontW - 1, bodyY, 1, bodyH);

    const nBay = frontW >= 78 ? 3 : frontW >= 48 ? 2 : 1;
    const bayW = Math.floor((frontW - 6) / nBay);
    const archH = Math.max(12, bodyH - 4);
    for (let i = 0; i < nBay; i++) {
      const ax = x + 4 + i * bayW;
      const aw = Math.max(10, bayW - 6);
      const ay = baseY - archH;
      g.fillStyle = PAL.ink;
      g.fillRect(ax + 2, ay, aw - 4, 2);
      g.fillRect(ax + 1, ay + 2, aw - 2, 2);
      g.fillRect(ax, ay + 4, aw, archH - 4);
      g.fillStyle = PAL.woodM;
      g.fillRect(ax + 2, ay + 5, aw - 4, archH - 5);
      g.fillStyle = PAL.warm;
      g.fillRect(ax + 3, baseY - 6, aw - 6, 4);
      g.fillStyle = PAL.stW;
      g.fillRect(ax + 1, ay - 1, aw - 2, 2);
    }
    for (let i = 0; i <= nBay; i++) {
      const cx = x + 1 + i * bayW;
      if (cx + 4 > x + frontW) continue;
      g.fillStyle = cfg.wallOut; g.fillRect(cx - 1, bodyY, 6, bodyH);
      g.fillStyle = PAL.stW; g.fillRect(cx, bodyY + 1, 2, bodyH - 2);
      g.fillStyle = PAL.stH; g.fillRect(cx + 2, bodyY + 1, 2, bodyH - 2);
      g.fillStyle = cfg.trim; g.fillRect(cx, bodyY, 4, 2);
    }

    if (sideW >= 10 && bodyH >= 12) {
      const wx = x + frontW + Math.floor((sideW - 6) / 2);
      g.fillStyle = PAL.ink; g.fillRect(wx - 1, bodyY + 4, 8, Math.min(12, bodyH - 8));
      g.fillStyle = PAL.warm; g.fillRect(wx, bodyY + 5, 6, Math.min(10, bodyH - 10));
    }

    const ov = 2;
    g.fillStyle = cfg.roofOut;
    g.fillRect(x - ov - 1, y - 1, w + ov * 2 + 2, roofH + 2);
    g.fillStyle = cfg.roofL;
    g.fillRect(x - ov, y + Math.floor(roofH * 0.45), frontW + ov, roofH - Math.floor(roofH * 0.45));
    g.fillStyle = cfg.roof;
    g.fillRect(x + frontW, y + Math.floor(roofH * 0.45), sideW + ov, roofH - Math.floor(roofH * 0.45));
    const capInset = Math.min(12, Math.floor(frontW * 0.16));
    const topH = Math.max(6, Math.floor(roofH * 0.5));
    g.fillStyle = cfg.roofL;
    g.fillRect(x + capInset, y, frontW - capInset, topH);
    g.fillStyle = cfg.roof;
    g.fillRect(x + frontW - 2, y, Math.max(4, sideW - 2), topH);

    if (lod === 0) {
      bayerRect(g, x, y + Math.floor(roofH * 0.5), frontW, Math.floor(roofH * 0.45), cfg.roof, 6, 4);
      g.fillStyle = cfg.roofOut;
      for (let rx = x + 6; rx < x + frontW; rx += 8) g.fillRect(rx, y + Math.floor(roofH * 0.5), 1, Math.floor(roofH * 0.5));
    }
    g.fillStyle = cfg.trim;
    g.fillRect(x - ov, bodyY - 2, frontW + ov, 2);
    if (p.kind === 'dome' || p.kind === 'tower') {
      const dx = x + Math.floor(frontW / 2) - 5;
      g.fillStyle = cfg.roofOut; g.fillRect(dx - 1, y - 6, 12, 7);
      g.fillStyle = cfg.trim; g.fillRect(dx, y - 5, 10, 5);
      g.fillStyle = PAL.warm; g.fillRect(dx + 3, y - 4, 4, 3);
    } else {
      const fx = x + Math.floor(frontW / 2) - 3;
      g.fillStyle = cfg.trim; g.fillRect(fx, y - 4, 6, 4);
    }
  }

  function drawColonnade(g, c, lod) {
    const x = c.x, y = c.y, w = c.w, h = c.h, cfg = c.cfg;
    if (lod >= 2) {
      g.fillStyle = cfg.wall; g.fillRect(x, y, w, h);
      return;
    }
    g.fillStyle = PAL.stH; g.fillRect(x, y, w, h);
    if (lod === 0) bayerRect(g, x + 4, y + 4, w - 4, h - 4, PAL.stM, 6, 4);
    if (c.horiz) {
      g.fillStyle = cfg.wallOut; g.fillRect(x, y, w, 6);
      g.fillStyle = cfg.wall; g.fillRect(x + 1, y + 1, w - 2, 4);
      g.fillStyle = cfg.trim; g.fillRect(x + 1, y + 1, w - 2, 1);
      for (let px = x; px <= x + w - 10; px += 26) {
        g.fillStyle = PAL.stD; g.fillRect(px - 1, y - 1, 10, 12);
        g.fillStyle = PAL.stW; g.fillRect(px, y, 8, 10);
        g.fillStyle = PAL.stL; g.fillRect(px + 5, y + 2, 3, 8);
        g.fillStyle = cfg.trim; g.fillRect(px + 2, y + 2, 4, 3);
      }
    } else {
      g.fillStyle = cfg.wallOut; g.fillRect(x, y, 6, h);
      g.fillStyle = cfg.wall; g.fillRect(x + 1, y + 1, 4, h - 2);
      for (let py = y; py <= y + h - 10; py += 26) {
        g.fillStyle = PAL.stD; g.fillRect(x - 1, py - 1, 12, 10);
        g.fillStyle = PAL.stW; g.fillRect(x, py, 10, 8);
        g.fillStyle = PAL.stL; g.fillRect(x + 2, py + 5, 8, 3);
        g.fillStyle = cfg.trim; g.fillRect(x + 2, py + 2, 3, 4);
      }
    }
  }

  function drawObelisk(g, o, lod) {
    const x = o.x, y = o.y, cfg = o.cfg;
    if (lod >= 2) {
      g.fillStyle = PAL.stH; g.fillRect(x, y, 16, 16);
      return;
    }
    if (lod === 0) bayerRect(g, x + 6, y + 12, 14, 8, PAL.stD, 8, 4);
    g.fillStyle = PAL.stD; g.fillRect(x - 1, y + 3, 18, 14);
    g.fillStyle = PAL.stH; g.fillRect(x, y + 4, 16, 12);
    g.fillStyle = PAL.stW; g.fillRect(x, y + 4, 10, 4);
    g.fillStyle = PAL.stD; g.fillRect(x + 3, y - 7, 10, 14);
    g.fillStyle = PAL.ivory; g.fillRect(x + 4, y - 6, 5, 12);
    g.fillStyle = PAL.stL; g.fillRect(x + 9, y - 6, 3, 12);
    if (cfg.style === 'mosaic') {
      g.fillStyle = PAL.red; g.fillRect(x + 5, y - 4, 2, 2);
      g.fillStyle = PAL.blueL; g.fillRect(x + 7, y - 4, 2, 2);
      g.fillStyle = PAL.gold; g.fillRect(x + 5, y - 2, 2, 2);
      g.fillStyle = PAL.gL; g.fillRect(x + 7, y - 2, 2, 2);
    } else {
      g.fillStyle = cfg.trim; g.fillRect(x + 5, y - 5, 4, 3);
    }
  }

  const glowCache = [null, null];
  function getGlowStamp(lod) {
    const idx = lod ? 1 : 0;
    if (glowCache[idx]) return glowCache[idx];
    const D = 4, R2 = lod ? 16 : 26, sz = R2 * 2 + D;
    const c = document.createElement('canvas'); c.width = c.height = sz;
    const cg = c.getContext('2d'), mid = sz / 2;
    for (let gy = 0; gy < sz; gy += D) {
      for (let gx = 0; gx < sz; gx += D) {
        const dd = Math.hypot(gx + 2 - mid, gy + 2 - mid);
        if (dd > R2) continue;
        const bv = bay(gx, gy);
        let col = null, thr = 0;
        if (dd <= 10) { col = PAL.warm; thr = lod ? 9 : 11; }
        else if (dd <= 16) { col = PAL.gold; thr = lod ? 5 : 7; }
        else if (!lod) { col = PAL.sunM; thr = 4; }
        if (col && bv < thr) {
          cg.fillStyle = col;
          cg.fillRect(gx, gy, D - 1, D - 1);
        }
      }
    }
    return (glowCache[idx] = { c, half: mid });
  }

  function drawWarmGlow(g, lx, ly, lod) {
    if (lod >= 2) return;
    const st = getGlowStamp(lod);
    g.drawImage(st.c, q4(lx - st.half), q4(ly - st.half));
  }

  function paint(g, x0, y0, w, h, lod) {
    if (!V94H.ready && !build()) return;
    const x1 = x0 + w, y1 = y0 + h;
    for (const id in V94H.zones) {
      const z = V94H.zones[id];
      if (z.bx1 < x0 || z.bx0 > x1 || z.by1 < y0 || z.by0 > y1) continue;
      for (const pt of z.paths) {
        if (pt.x + pt.w < x0 - 4 || pt.x > x1 + 4 || pt.y + pt.h < y0 - 4 || pt.y > y1 + 4) continue;
        drawPath(g, pt, z.cfg, lod);
      }
      drawPlinth(g, z, lod);
      if (lod < 2) {
        for (const l of z.lamps) {
          if (l.x + 28 < x0 || l.x - 28 > x1 || l.y + 28 < y0 || l.y - 28 > y1) continue;
          drawWarmGlow(g, l.x, l.y, lod);
        }
      }
      for (const st of z.stairs) {
        if (st.cx + 48 < x0 || st.cx - 48 > x1 || st.cy + 48 < y0 || st.cy - 48 > y1) continue;
        drawStair(g, st, z.cfg, lod);
      }
      for (const c of z.cols) {
        if (c.x + c.w < x0 - 8 || c.x > x1 + 8 || c.y + c.h < y0 - 8 || c.y > y1 + 8) continue;
        drawColonnade(g, c, lod);
      }
      for (const o of z.obelisks) {
        if (o.x + 24 < x0 || o.x - 8 > x1 || o.y + 24 < y0 || o.y - 16 > y1) continue;
        drawObelisk(g, o, lod);
      }
      for (const p of z.pavs) {
        if (p.x + p.w + 16 < x0 || p.x - 16 > x1 || p.y + p.h + 16 < y0 || p.y - 16 > y1) continue;
        drawPavilion34(g, p, lod);
      }
    }
  }

  V94.hook.sau.push(function (g, x0, y0, w, h, lod) {
    try { paint(g, x0, y0, w, h, lod >>> 0); }
    catch (e) { if (!V94H.err) { V94H.err = 1; console.warn('v94h', e); } }
  });

  const walk0 = V94.walk;
  V94.walk = function (x, y) {
    return walk0(x, y) && v94hWalk(x, y);
  };
  if (typeof v46Walk === 'function') {
    const v46w0 = v46Walk;
    v46Walk = function (x, y) {
      return v46w0(x, y) && v94hWalk(x, y);
    };
  }
})();
