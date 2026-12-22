// v94g · KIẾN TRÚC NỔI NHÓM THIÊN NHIÊN (Rubik School 2D)
// 10 khu: field, flowerfield, farm, garden, picnic, lotus, lake, pond, botanic, dalat.
// Phong cách: kiến trúc nổi cổ điển châu Âu quý tộc, nhìn chiều sâu 3/4, mở (hàng cột, vòm, cổng, bậc lên cầu),
// nền móng đá giật cấp + đổ bóng Bayer 4×4, ánh sáng điểm ấm bằng dither (không blur), bảng 40 màu V90.BANG, số đo theo φ.
// Chỉ cài móc khi V94.on === true; chỉ vẽ nền nướng qua V94.hook.sau; mọi thay đổi đi được qua V94.walk.
(function(){
  if(typeof V94 !== 'object' || !V94 || !V94.on) return;

  const ZONES = ['field', 'flowerfield', 'farm', 'garden', 'picnic', 'lotus', 'lake', 'pond', 'botanic', 'dalat'];
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const G4 = V94.GRID || 4;
  const q4 = v => Math.round(v / G4) * G4;
  const C = i => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) || '#000000';

  // Bảng vật liệu 40 màu V90.BANG
  const P = {
    ink: 0, gD: 1, gM: 2, wD: 8, wM: 9, wL: 10, wH: 11,
    sand: 12, cream: 13, creamL: 14,
    stD: 15, stM: 16, stL: 17, stH: 18, stW: 19, white: 20,
    skyD: 21, skyM: 22, sky: 23, skyL: 24,
    terH: 25, sun2: 26, gold: 27, red: 28, pink: 29, purp: 30, plum: 31,
    redD: 32, terM: 33, rose: 34, jadeL: 36, jadeD: 37, warm: 38
  };
  const THEMES = {
    terracotta: { rHi: P.terH, rMid: P.terM, rSh: P.wD, rRim: P.wH, rLine: P.wD, wF: P.cream, wHi: P.creamL, wSd: P.sand, wSh: P.wL, wLine: P.wM, acc: P.red },
    slate:      { rHi: P.stL,  rMid: P.stM,  rSh: P.stD, rRim: P.stH, rLine: P.stD, wF: P.stH,   wHi: P.stW,    wSd: P.stL,  wSh: P.stM, wLine: P.stD, acc: P.sky },
    jade:       { rHi: P.jadeL,rMid: P.jadeD,rSh: P.gD,  rRim: P.skyL,rLine: P.gD,  wF: P.creamL,wHi: P.white,  wSd: P.stH,  wSh: P.stM, wLine: P.stD, acc: P.pink }
  };

  const G = {
    ready: false,
    zones: [],     // { id, theme, b, o, zn, piers, pavs, arches, curbs, stairs, plinths, lights, bbox }
    solids: [],    // [x0, y0, x1, y1]
    solidHash: new Map(),
    boxes: [],     // vùng công trình để lọc cây/bụi ngẫu nhiên
    stat: { built: 0, tiles: 0, ms: 0 }
  };
  try { window.V94G = G; } catch (e) {}

  // ---------- Bayer 4×4 dither & va chạm ----------
  function bay(x, y, cs){
    const s = cs || 4;
    return BAY[(((y / s) | 0) & 3) * 4 + (((x / s) | 0) & 3)];
  }
  function ditherBox(g, x, y, w, h, colIdx, thr, step){
    if(w <= 0 || h <= 0) return;
    const s = step || 4, xr = x + w, yr = y + h;
    g.fillStyle = C(colIdx);
    for(let gy = Math.floor(y / s) * s; gy < yr; gy += s){
      const ty = Math.max(gy, y), th = Math.min(gy + s, yr) - ty; if(th <= 0) continue;
      const row = (((gy / s) | 0) & 3) * 4;
      for(let gx = Math.floor(x / s) * s; gx < xr; gx += s){
        if(BAY[row + (((gx / s) | 0) & 3)] >= thr) continue;
        const tx = Math.max(gx, x), tw = Math.min(gx + s, xr) - tx;
        if(tw > 0) g.fillRect(tx, ty, tw, th);
      }
    }
  }
  function glowPool(g, cx, cy, rOut, bBox, lod){
    if(lod >= 2) return;
    const D = lod ? 8 : 4, r1 = Math.min(26, rOut * 0.382), r2 = Math.min(42, rOut * 0.618);
    const x0 = Math.max(bBox.x0 + 4, cx - rOut), x1 = Math.min(bBox.x1 - 4, cx + rOut);
    const y0 = Math.max(bBox.y0 + 4, cy - rOut), y1 = Math.min(bBox.y1 - 4, cy + rOut);
    if(x1 <= x0 || y1 <= y0) return;
    for(let gy = Math.floor(y0 / D) * D; gy < y1; gy += D){
      for(let gx = Math.floor(x0 / D) * D; gx < x1; gx += D){
        const dd = Math.hypot(gx + D / 2 - cx, gy + D / 2 - cy);
        if(dd > rOut) continue;
        const bv = bay(gx, gy, D);
        let idx = -1, thr = 0;
        if(dd <= r1){ idx = P.warm; thr = lod ? 10 : 11; }
        else if(dd <= r2){ idx = P.gold; thr = lod ? 6 : 7; }
        else if(!lod){ idx = P.sun2; thr = 4; }
        if(idx < 0 || bv >= thr) continue;
        g.fillStyle = C(idx);
        g.fillRect(gx, gy, D - (lod ? 2 : 1), D - (lod ? 2 : 1));
      }
    }
  }

  function addSolid(x0, y0, x1, y1){
    const r = [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)];
    G.solids.push(r);
    const a = Math.floor(r[0] / 128), b = Math.floor(r[2] / 128), c = Math.floor(r[1] / 128), d = Math.floor(r[3] / 128);
    for(let gx = a; gx <= b; gx++) for(let gy = c; gy <= d; gy++){
      const k = gx + ',' + gy; let L = G.solidHash.get(k); if(!L) G.solidHash.set(k, L = []); L.push(r);
    }
  }
  function inSolid(x, y){
    if(!G.ready) return false;
    const L = G.solidHash.get(Math.floor(x / 128) + ',' + Math.floor(y / 128));
    if(!L) return false;
    for(const r of L) if(x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return true;
    return false;
  }

  // ---------- Kiểm tra tránh biển tên / đèn / NPC / cầu ----------
  function nearPointList(pts, x, y, w, h, pad){
    for(const p of pts){
      if(p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad) return true;
    }
    return false;
  }
  function collectHazards(b){
    const signs = [], lamps = [], npcsArr = [], gates = [];
    try {
      if(typeof V46T === 'object' && Array.isArray(V46T.deco)){
        for(const t of V46T.deco){
          if(t.x < b.x0 - 80 || t.x > b.x1 + 80 || t.y < b.y0 - 80 || t.y > b.y1 + 80) continue;
          if(t.k >= 9) signs.push({ x: t.x, y: t.y });
          else if(t.k === 8) lamps.push({ x: t.x, y: t.y });
        }
      }
    } catch (e) {}
    try {
      if(typeof npcs !== 'undefined' && Array.isArray(npcs) && typeof v46Pos === 'function'){
        for(const n of npcs){
          const pt = v46Pos(n);
          if(pt[0] >= b.x0 - 40 && pt[0] <= b.x1 + 40 && pt[1] >= b.y0 - 40 && pt[1] <= b.y1 + 40){
            npcsArr.push({ x: pt[0], y: pt[1] });
          }
        }
      }
    } catch (e) {}
    try {
      if(typeof V94D === 'object' && Array.isArray(V94D.blocks)){
        const db = V94D.blocks.find(x => x.b.id === b.id);
        if(db && Array.isArray(db.gates)) for(const gt of db.gates) gates.push({ x: gt.cx, y: gt.cy });
      }
    } catch (e) {}
    return { signs, lamps, npcs: npcsArr, gates };
  }

  // ---------- Bố cục từng khu (10 khu nhóm thiên nhiên) ----------
  function addZoneSpec(id){
    const b = V94.khoi.find(k => k.id === id);
    const z = (typeof V46 === 'object' && V46.ZI) ? V46.ZI[id] : null;
    if(!b || !z) return null;
    const db = (typeof V94D === 'object' && Array.isArray(V94D.blocks)) ? V94D.blocks.find(x => x.b.id === id) : null;
    const o = db ? { x0: db.ox0, y0: db.oy0, x1: db.ox1, y1: db.oy1 } : { x0: b.x0 + 68, y0: b.y0 + 68, x1: b.x1 - 68, y1: b.y1 - 68 };
    const zn = { x0: Math.round(z.n.x0), y0: Math.round(z.n.y0), x1: Math.round(z.n.x1), y1: Math.round(z.n.y1) };
    const hz = collectHazards(b);

    const themeName = (id === 'botanic' || id === 'field' || id === 'pond') ? 'slate'
      : (id === 'lotus' || id === 'lake') ? 'jade' : 'terracotta';
    const spec = {
      id, theme: themeName, b, o, zn,
      piers: [], pavs: [], arches: [], curbs: [], stairs: [], plinths: [], lights: [],
      bbox: [b.x0 - 32, b.y0 - 32, b.x1 + 32, b.y1 + 32]
    };

    const safe = (x, y, w, h, padS) => !nearPointList(hz.signs, x, y, w, h, padS ?? 32)
      && !nearPointList(hz.lamps, x, y, w, h, 14)
      && !nearPointList(hz.npcs, x, y, w, h, 16)
      && !nearPointList(hz.gates, x, y, w, h, 12);

    const pushPav = (x, y, w, h, opts) => {
      x = q4(x); y = q4(y); w = q4(w); h = q4(h);
      if(x < o.x0 + 4 || x + w > o.x1 - 4 || y < o.y0 + 4 || y + h > o.y1 - 4) return;
      if(!safe(x, y, w, h, 26)) return;
      spec.pavs.push(Object.assign({ x, y, w, h, theme: themeName }, opts || {}));
      G.boxes.push([x - 16, y - 16, x + w + 16, y + h + 16]);
      // Chặn phần lõi tường hậu/cột nhỏ, giữ lối vòm & bậc thềm trước đi qua được
      const d = (opts && opts.dir) || 's';
      if(d === 's') addSolid(x + 6, y + 6, x + w - 6, y + 18);
      else if(d === 'n') addSolid(x + 6, y + h - 18, x + w - 6, y + h - 6);
      else if(d === 'e') addSolid(x + 6, y + 6, x + 20, y + h - 6);
      else if(d === 'w') addSolid(x + w - 20, y + 6, x + w - 6, y + h - 6);
      spec.lights.push({ x: x + w / 2, y: y + (d === 's' ? h + 4 : d === 'n' ? -4 : h / 2), r: 42 });
    };

    const pushArch = (cx, cy, span, orient, acc) => {
      cx = q4(cx); cy = q4(cy);
      const pw = orient === 'h' ? span : 26, ph = orient === 'h' ? 26 : span;
      if(!safe(cx - pw / 2, cy - ph / 2, pw, ph, 18)) return;
      spec.arches.push({ cx, cy, span, orient, theme: themeName, acc });
      G.boxes.push([cx - pw / 2 - 18, cy - ph / 2 - 18, cx + pw / 2 + 18, cy + ph / 2 + 18]);
      if(orient === 'h'){
        addSolid(cx - span / 2 - 14, cy - 10, cx - span / 2 + 2, cy + 10);
        addSolid(cx + span / 2 - 2, cy - 10, cx + span / 2 + 14, cy + 10);
        spec.lights.push({ x: cx - span / 2 - 6, y: cy + 8, r: 42 });
        spec.lights.push({ x: cx + span / 2 + 6, y: cy + 8, r: 42 });
      } else {
        addSolid(cx - 10, cy - span / 2 - 14, cx + 10, cy - span / 2 + 2);
        addSolid(cx - 10, cy + span / 2 - 2, cx + 10, cy + span / 2 + 14);
        spec.lights.push({ x: cx, y: cy - span / 2 - 6, r: 42 });
        spec.lights.push({ x: cx, y: cy + span / 2 + 6, r: 42 });
      }
    };

    // 1. 4 trụ góc ở mép khối gốc (orig)
    const corners = [
      [o.x0 + 8, o.y0 + 8], [o.x1 - 34, o.y0 + 8],
      [o.x0 + 8, o.y1 - 34], [o.x1 - 34, o.y1 - 34]
    ];
    for(const [px, py] of corners){
      if(!safe(px, py, 26, 26, 22)) continue;
      spec.piers.push({ x: q4(px), y: q4(py), s: 26, theme: themeName });
      G.boxes.push([px - 10, py - 10, px + 36, py + 36]);
      addSolid(px + 4, py + 4, px + 22, py + 22);
      spec.lights.push({ x: px + 13, y: py + 13, r: 42 });
    }

    // 2. Bậc lên cầu tại mỗi cặp trụ cổng v94d
    if(db && db.gates.length){
      const pairs = [];
      for(let i = 0; i < db.gates.length; i += 2){
        const g1 = db.gates[i], g2 = db.gates[i + 1];
        if(g2 && Math.hypot(g1.cx - g2.cx, g1.cy - g2.cy) < 130){
          pairs.push({ x: (g1.cx + g2.cx) / 2, y: (g1.cy + g2.cy) / 2 });
        } else {
          pairs.push({ x: g1.cx, y: g1.cy });
          if(g2) pairs.push({ x: g2.cx, y: g2.cy });
        }
      }
      for(const gt of pairs){
        const dL = Math.abs(gt.x - b.x0), dR = Math.abs(gt.x - b.x1), dT = Math.abs(gt.y - b.y0), dB = Math.abs(gt.y - b.y1);
        let side = 'b';
        if(dL <= dR && dL <= dT && dL <= dB) side = 'l';
        else if(dR <= dT && dR <= dB) side = 'r';
        else if(dT <= dB) side = 't';
        const sx = side === 'l' ? o.x0 - 16 : side === 'r' ? o.x1 - 10 : q4(gt.x - 34);
        const sy = side === 't' ? o.y0 - 16 : side === 'b' ? o.y1 - 10 : q4(gt.y - 34);
        const sw = (side === 't' || side === 'b') ? 68 : 26;
        const sh = (side === 'l' || side === 'r') ? 68 : 26;
        spec.stairs.push({ x: sx, y: sy, w: sw, h: sh, side });
        spec.lights.push({ x: sx + sw / 2, y: sy + sh / 2, r: 42 });
      }
    }

    // 3. Viền thềm đá (curbs) ôm quanh zn với khoảng hở rõ ràng cho lối đi/biển/NPC
    const addCurbSet = (gaps) => {
      const cx0 = zn.x0 - 8, cy0 = zn.y0 - 8, cx1 = zn.x1 + 8, cy1 = zn.y1 + 8;
      spec.curbs.push({ x0: cx0, y0: cy0, x1: cx1, y1: cy1, gaps: gaps || [] });
    };

    // 4. Kiến trúc riêng từng khu trong 10 khu thiên nhiên
    if(id === 'field'){
      addCurbSet([
        { side: 't', a: 13740, b: 13860 },
        { side: 'b', a: 13540, b: 13860 },
        { side: 'l', a: 13060, b: 13180 }
      ]);
      spec.plinths.push({ x: zn.x0 - 6, y: zn.y0 - 14, w: 220, h: 14, steps: 2 });
      spec.plinths.push({ x: zn.x1 - 214, y: zn.y0 - 14, w: 220, h: 14, steps: 2 });
      pushPav(13448, 12848, 140, 68, { dir: 's', bays: 3 });
      pushPav(14004, 12848, 140, 68, { dir: 's', bays: 3 });
      pushPav(14104, 12980, 68, 220, { dir: 'w', bays: 4 });
      pushPav(13920, 13320, 178, 68, { dir: 'n', bays: 4 });
    }
    else if(id === 'flowerfield'){
      const midX = 12110;
      addCurbSet([
        { side: 't', a: midX - 52, b: midX + 52 },
        { side: 'b', a: midX - 60, b: midX + 110 }
      ]);
      pushArch(midX, 9620, 68, 'h', P.pink);
      pushArch(midX, 10348, 68, 'h', P.gold);
      pushPav(11524, 9592, 178, 68, { dir: 's', bays: 4, floral: 1 });
      pushPav(12516, 9592, 178, 68, { dir: 's', bays: 4, floral: 1 });
      pushPav(11488, 9760, 68, 262, { dir: 'e', bays: 5, floral: 1 });
      pushPav(12660, 9760, 68, 262, { dir: 'w', bays: 5, floral: 1 });
      pushPav(11524, 10312, 178, 68, { dir: 'n', bays: 4, floral: 1 });
      pushPav(12516, 10312, 178, 68, { dir: 'n', bays: 4, floral: 1 });
    }
    else if(id === 'farm'){
      addCurbSet([
        { side: 'b', a: 14020, b: 14580 },
        { side: 'l', a: 10980, b: 11100 }
      ]);
      // Nền móng đá bệ chuồng lớn (chân tường phía trước & hông, nằm dưới lớp nhà)
      spec.plinths.push({ x: 14260, y: 11008, w: 224, h: 16, steps: 2 });
      pushPav(13920, 10752, 178, 68, { dir: 's', bays: 4 });
      pushPav(14652, 10752, 178, 68, { dir: 's', bays: 4 });
      pushPav(14872, 10940, 68, 262, { dir: 'w', bays: 5 });
      pushPav(13816, 11420, 128, 68, { dir: 'n', bays: 3 });
      pushPav(14740, 11420, 128, 68, { dir: 'n', bays: 3 });
    }
    else if(id === 'garden'){
      addCurbSet([
        { side: 't', a: 11480, b: 11640 },
        { side: 'r', a: 14060, b: 14250 },
        { side: 'b', a: 11460, b: 11580 }
      ]);
      pushPav(11220, 13884, 178, 68, { dir: 's', bays: 4, floral: 1 });
      pushPav(11676, 13884, 160, 68, { dir: 's', bays: 3, floral: 1 });
      pushPav(11176, 13996, 68, 240, { dir: 'e', bays: 4, floral: 1 });
      pushPav(11240, 14318, 224, 68, { dir: 'n', bays: 5, floral: 1 });
      pushPav(11548, 14318, 178, 68, { dir: 'n', bays: 4, floral: 1 });
    }
    else if(id === 'picnic'){
      addCurbSet([
        { side: 'b', a: 9120, b: 9220 },
        { side: 'r', a: 11160, b: 11280 }
      ]);
      pushPav(9036, 10976, 262, 68, { dir: 's', bays: 5, floral: 1 });
      pushPav(8936, 11092, 68, 178, { dir: 'e', bays: 3, floral: 1 });
      pushPav(8980, 11322, 128, 68, { dir: 'n', bays: 3 });
      pushPav(9240, 11322, 128, 68, { dir: 'n', bays: 3 });
    }
    else if(id === 'lotus'){
      const midX = 8140;
      addCurbSet([
        { side: 't', a: midX - 48, b: midX + 48 },
        { side: 'b', a: midX - 48, b: midX + 48 },
        { side: 'r', a: 11810, b: 11920 }
      ]);
      pushArch(midX, 11708, 68, 'h', P.pink);
      pushArch(midX, 12140, 68, 'h', P.pink);
      pushPav(7864, 11676, 178, 68, { dir: 's', bays: 4 });
      pushPav(7836, 11820, 68, 208, { dir: 'e', bays: 4 });
      pushPav(7864, 12102, 178, 68, { dir: 'n', bays: 4 });
      pushPav(8372, 11940, 68, 136, { dir: 'w', bays: 3 });
    }
    else if(id === 'lake'){
      const midX = 9340, midY = 12332;
      addCurbSet([
        { side: 't', a: midX - 60, b: midX + 60 },
        { side: 'b', a: midX - 60, b: midX + 60 },
        { side: 'l', a: midY - 48, b: midY + 48 },
        { side: 'r', a: midY - 48, b: midY + 48 }
      ]);
      pushArch(midX, 12004, 68, 'h', P.gold);
      pushArch(midX, 12648, 68, 'h', P.gold);
      pushPav(8976, 11974, 224, 68, { dir: 's', bays: 5 });
      pushPav(9520, 11974, 224, 68, { dir: 's', bays: 5 });
      pushPav(8836, 12080, 68, 178, { dir: 'e', bays: 3 });
      pushPav(8836, 12400, 68, 178, { dir: 'e', bays: 3 });
      pushPav(9836, 12092, 68, 160, { dir: 'w', bays: 3 });
      pushPav(9836, 12400, 68, 178, { dir: 'w', bays: 3 });
      pushPav(8976, 12616, 224, 68, { dir: 'n', bays: 5 });
      pushPav(9520, 12616, 224, 68, { dir: 'n', bays: 5 });
    }
    else if(id === 'pond'){
      addCurbSet([
        { side: 'l', a: 9360, b: 9880 },
        { side: 'b', a: 13480, b: 13840 }
      ]);
      pushPav(13312, 9236, 424, 68, { dir: 's', bays: 7 });
      pushPav(13860, 9420, 68, 262, { dir: 'w', bays: 5 });
      pushPav(13196, 9904, 160, 68, { dir: 'n', bays: 3 });
    }
    else if(id === 'botanic'){
      addCurbSet([
        { side: 'l', a: 12900, b: 13000 },
        { side: 'b', a: 9910, b: 10020 },
        { side: 'r', a: 13040, b: 13200 }
      ]);
      // Nền móng đá giật cấp ôm chân trước các công trình đài thiên văn (không đè lên mặt nhà/sân gỗ)
      let X = zn.x0 + 30, Y = zn.y0 + 20;
      try {
        if(typeof R === 'object' && R.botanic && typeof v46N === 'function'){
          const pt = v46N(z, R.botanic.x, R.botanic.y); X = pt[0]; Y = pt[1];
        }
      } catch (e) {}
      spec.plinths.push({ x: X + 360 - 134, y: Y + 200 + 58, w: 268, h: 14, steps: 2 });  // chân Đại kính thiên văn
      spec.plinths.push({ x: X + 590 - 104, y: Y + 360 + 42, w: 208, h: 14, steps: 2 });  // chân Cung thiên văn
      spec.plinths.push({ x: X + 110 - 44,  y: Y + 110 + 46, w: 88,  h: 12, steps: 2 });  // chân Tháp kính khúc xạ
      spec.plinths.push({ x: X + 620 - 30,  y: Y + 150 + 46, w: 60,  h: 12, steps: 2 });  // chân Tháp mặt trời
      spec.plinths.push({ x: X + 120 - 48,  y: Y + 330 + 42, w: 96,  h: 12, steps: 2 });  // chân Kính vô tuyến
      // Nhà kính bách thảo mái vòm kính cổ điển ở rìa khối
      pushPav(9560, 12676, 262, 68, { dir: 's', bays: 5, glass: 1 });
      pushPav(10040, 12676, 262, 68, { dir: 's', bays: 5, glass: 1 });
      pushPav(9476, 12772, 68, 124, { dir: 'e', bays: 2, glass: 1 });
      pushPav(9476, 13016, 68, 262, { dir: 'e', bays: 5, glass: 1 });
      pushPav(9560, 13352, 262, 68, { dir: 'n', bays: 5, glass: 1 });
      pushPav(10380, 12772, 68, 178, { dir: 'w', bays: 3, glass: 1 });
    }
    else if(id === 'dalat'){
      addCurbSet([
        { side: 't', a: 8780, b: 9010 },
        { side: 'b', a: 8550, b: 8680 }
      ]);
      // Dải thềm đá giật cấp dọc trước vỉa hè phố Đà Lạt (giữ nguyên thảm cỏ xanh & vỉa hè kem giữa phố)
      spec.plinths.push({ x: 8692, y: zn.y1 - 4, w: zn.x1 - 8688, h: 14, steps: 2 });
      // Thềm bậc thang trước cửa 7 nhà
      for(let i = 0; i < 7; i++){
        const hx = zn.x0 + 68 + i * 170;
        spec.stairs.push({ x: hx, y: zn.y1 + 6, w: 42, h: 16, side: 'b' });
      }
      // Hàng cột dạo bắc-nam & Tháp đồng hồ trung tâm
      pushPav(8500, 9982, 240, 68, { dir: 's', bays: 5, floral: 1 });
      pushPav(9040, 9982, 360, 68, { dir: 's', bays: 7, floral: 1 });
      pushPav(9480, 9982, 300, 68, { dir: 's', bays: 6, floral: 1 });
      pushPav(8720, 10274, 262, 68, { dir: 'n', bays: 5, floral: 1 });
      pushPav(9060, 10268, 178, 74, { dir: 'n', bays: 3, tower: 1 });
      pushPav(9320, 10274, 424, 68, { dir: 'n', bays: 7, floral: 1 });
      pushPav(8450, 10092, 68, 148, { dir: 'e', bays: 3, floral: 1 });
      pushPav(9790, 10092, 68, 148, { dir: 'w', bays: 3, floral: 1 });
    }

    return spec;
  }

  function build(){
    if(G.ready) return true;
    if(!V94.ready && !(typeof v94Build === 'function' && v94Build())) return false;
    if(typeof V94D === 'object' && V94D.apply && !V94D.applied) V94D.apply(false);
    G.zones = []; G.solids = []; G.solidHash.clear(); G.boxes = [];
    for(const id of ZONES){
      const sp = addZoneSpec(id);
      if(sp) G.zones.push(sp);
    }
    G.ready = true;
    G.stat.built = G.zones.length;
    return true;
  }

  function inBoxes(x, y, pad){
    const p = pad || 0;
    for(const bx of G.boxes){
      if(x >= bx[0] - p && x <= bx[2] + p && y >= bx[1] - p && y <= bx[3] + p) return true;
    }
    return false;
  }

  // ---------- Lọc cây/bụi/nấm ngẫu nhiên trùng lên công trình v94g ----------
  function trimDeco(){
    if(!G.ready && !build()) return;
    if(typeof V46T === 'object' && Array.isArray(V46T.deco)){
      V46T.deco = V46T.deco.filter(t => t.k >= 8 || !inBoxes(t.x, t.y, 0));
    }
  }
  function trimV83N(){
    if(!G.ready && !build()) return;
    if(typeof V83N !== 'object' || !V83N) return;
    if(Array.isArray(V83N.list)){
      V83N.list = V83N.list.filter(t => !inBoxes(t.x, t.y, 6));
      if(V83N.tallGrid && typeof V83N.tallGrid.clear === 'function'){
        V83N.tallGrid.clear();
        for(const t of V83N.list){
          if(!t.tall) continue;
          const k = Math.floor(t.x / 256) + ',' + Math.floor(t.y / 256);
          let a = V83N.tallGrid.get(k); if(!a) V83N.tallGrid.set(k, a = []); a.push(t);
        }
      }
    }
    if(Array.isArray(V83N.anim)){
      V83N.anim = V83N.anim.filter(t => !inBoxes(t.x, t.y, 4));
      if(V83N.animGrid && typeof V83N.animGrid.clear === 'function'){
        V83N.animGrid.clear();
        for(const t of V83N.anim){
          const k = Math.floor(t.x / 512) + ',' + Math.floor(t.y / 512);
          let a = V83N.animGrid.get(k); if(!a) V83N.animGrid.set(k, a = []); a.push(t);
        }
      }
    }
  }

  // ---------- Hàm vẽ kiến trúc 3/4 pixel art (nướng vào tile, hỗ trợ LOD 0/1/2) ----------
  function drawPlinth(g, pl, lod){
    const { x, y, w, h, steps } = pl, n = steps || 2;
    if(lod === 2){
      g.fillStyle = C(P.stD); g.fillRect(x, y, w, h);
      g.fillStyle = C(P.stH); g.fillRect(x + 2, y + 2, w - 4, Math.max(2, h - 4));
      return;
    }
    ditherBox(g, x + 6, y + h, w, 6, P.stD, lod ? 6 : 8, lod ? 8 : 4);
    ditherBox(g, x + w, y + 4, 6, h, P.stD, lod ? 6 : 8, lod ? 8 : 4);
    for(let i = 0; i < n; i++){
      const ins = i * 3, sx = x + ins, sy = y + ins, sw = w - ins * 2, sh = h - ins * 2;
      if(sw <= 8 || sh <= 4) break;
      g.fillStyle = C(P.stD); g.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
      g.fillStyle = C(i % 2 === 0 ? P.stL : P.stH); g.fillRect(sx, sy, sw, sh);
      g.fillStyle = C(P.stW); g.fillRect(sx, sy, sw, 2); g.fillRect(sx, sy, 2, sh);
      g.fillStyle = C(P.stM); g.fillRect(sx + 2, sy + sh - 2, sw - 2, 2); g.fillRect(sx + sw - 2, sy + 2, 2, sh - 2);
    }
  }

  function drawCurb(g, cb, lod){
    const { x0, y0, x1, y1, gaps } = cb;
    const drawSeg = (x, y, w, h) => {
      if(w <= 2 || h <= 2) return;
      if(lod === 2){ g.fillStyle = C(P.stL); g.fillRect(x, y, w, h); return; }
      g.fillStyle = C(P.stD); g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = C(P.stH); g.fillRect(x, y, w, h);
      g.fillStyle = C(P.stW); g.fillRect(x, y, w, Math.min(2, h));
      g.fillStyle = C(P.stM); g.fillRect(x, y + h - 2, w, 2);
      if(!lod){
        const step = 42;
        if(w > h){
          for(let px = x + 16; px < x + w - 16; px += step){
            g.fillStyle = C(P.stD); g.fillRect(px - 4, y - 2, 8, h + 4);
            g.fillStyle = C(P.stW); g.fillRect(px - 3, y - 1, 6, h + 2);
            g.fillStyle = C(P.gold); g.fillRect(px - 1, y + 1, 2, 2);
          }
        } else {
          for(let py = y + 16; py < y + h - 16; py += step){
            g.fillStyle = C(P.stD); g.fillRect(x - 2, py - 4, w + 4, 8);
            g.fillStyle = C(P.stW); g.fillRect(x - 1, py - 3, w + 2, 6);
            g.fillStyle = C(P.gold); g.fillRect(x + 1, py - 1, 2, 2);
          }
        }
      }
    };
    const emit = (side, a, b, c) => {
      const gs = gaps.filter(gp => gp.side === side).sort((u, v) => u.a - v.a);
      let cur = a;
      for(const gp of gs){
        const ga = Math.max(a, gp.a), gb = Math.min(b, gp.b);
        if(ga - cur > 16){
          if(side === 't' || side === 'b') drawSeg(cur, c, ga - cur, 6);
          else drawSeg(c, cur, 6, ga - cur);
        }
        cur = Math.max(cur, gb);
      }
      if(b - cur > 16){
        if(side === 't' || side === 'b') drawSeg(cur, c, b - cur, 6);
        else drawSeg(c, cur, 6, b - cur);
      }
    };
    emit('t', x0, x1, y0);
    emit('b', x0, x1, y1 - 6);
    emit('l', y0 + 6, y1 - 6, x0);
    emit('r', y0 + 6, y1 - 6, x1 - 6);
  }

  function drawStair(g, st, lod){
    const { x, y, w, h, side } = st;
    if(lod === 2){ g.fillStyle = C(P.stH); g.fillRect(x, y, w, h); return; }
    g.fillStyle = C(P.stD); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = C(P.stL); g.fillRect(x, y, w, h);
    const steps = 4;
    if(side === 't' || side === 'b'){
      const sh = Math.max(3, Math.floor(h / steps));
      for(let i = 0; i < steps; i++){
        const sy = side === 'b' ? y + i * sh : y + h - (i + 1) * sh;
        g.fillStyle = C(i & 1 ? P.stW : P.stH); g.fillRect(x + 2, sy, w - 4, sh - 1);
        g.fillStyle = C(P.stM); g.fillRect(x + 2, sy + sh - 1, w - 4, 1);
      }
      g.fillStyle = C(P.stD); g.fillRect(x - 4, y - 2, 8, h + 4); g.fillRect(x + w - 4, y - 2, 8, h + 4);
      g.fillStyle = C(P.stW); g.fillRect(x - 3, y - 1, 6, h + 2); g.fillRect(x + w - 3, y - 1, 6, h + 2);
      g.fillStyle = C(P.gold); g.fillRect(x - 1, y + 2, 2, 2); g.fillRect(x + w - 1, y + 2, 2, 2);
    } else {
      const sw = Math.max(3, Math.floor(w / steps));
      for(let i = 0; i < steps; i++){
        const sx = side === 'r' ? x + i * sw : x + w - (i + 1) * sw;
        g.fillStyle = C(i & 1 ? P.stW : P.stH); g.fillRect(sx, y + 2, sw - 1, h - 4);
        g.fillStyle = C(P.stM); g.fillRect(sx + sw - 1, y + 2, 1, h - 4);
      }
      g.fillStyle = C(P.stD); g.fillRect(x - 2, y - 4, w + 4, 8); g.fillRect(x - 2, y + h - 4, w + 4, 8);
      g.fillStyle = C(P.stW); g.fillRect(x - 1, y - 3, w + 2, 6); g.fillRect(x - 1, y + h - 3, w + 2, 6);
      g.fillStyle = C(P.gold); g.fillRect(x + 2, y - 1, 2, 2); g.fillRect(x + 2, y + h - 1, 2, 2);
    }
  }

  function drawPier(g, pr, lod){
    const { x, y, s } = pr, th = THEMES[pr.theme] || THEMES.slate;
    if(lod === 2){ g.fillStyle = C(P.stH); g.fillRect(x, y, s, s); return; }
    if(!lod) ditherBox(g, x + 6, y + s, s, 8, P.stD, 7, 4);
    g.fillStyle = C(P.stD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
    g.fillStyle = C(P.stL); g.fillRect(x, y, s, s);
    g.fillStyle = C(P.stW); g.fillRect(x, y, s, 3); g.fillRect(x, y, 3, s);
    g.fillStyle = C(P.stM); g.fillRect(x + 3, y + s - 3, s - 3, 3); g.fillRect(x + s - 3, y + 3, 3, s - 3);
    const cx = x + 6, cy = y - 6, cw = s - 12, ch = s - 2;
    g.fillStyle = C(th.wLine); g.fillRect(cx - 1, cy - 1, cw + 2, ch + 2);
    g.fillStyle = C(th.wF); g.fillRect(cx, cy, cw, ch);
    g.fillStyle = C(th.wHi); g.fillRect(cx, cy, Math.ceil(cw * 0.618), 4);
    g.fillStyle = C(th.wSd); g.fillRect(cx + cw - 4, cy + 2, 4, ch - 2);
    g.fillStyle = C(P.wD); g.fillRect(cx + 3, cy - 6, cw - 6, 6);
    g.fillStyle = C(P.warm); g.fillRect(cx + 4, cy - 5, cw - 8, 4);
    if(!lod){ g.fillStyle = C(P.gold); g.fillRect(cx + cw / 2 - 2, cy - 8, 4, 2); }
  }

  function drawArchGate(g, ar, lod){
    const { cx, cy, span, orient, acc } = ar, th = THEMES[ar.theme] || THEMES.terracotta;
    if(lod === 2){
      g.fillStyle = C(th.rMid);
      if(orient === 'h') g.fillRect(cx - span / 2 - 14, cy - 10, span + 28, 16);
      else g.fillRect(cx - 10, cy - span / 2 - 14, 16, span + 28);
      return;
    }
    const drawPillar = (px, py, pw, ph) => {
      if(!lod) ditherBox(g, px + 4, py + ph, pw, 8, P.stD, 7, 4);
      g.fillStyle = C(P.stD); g.fillRect(px - 1, py - 1, pw + 2, ph + 2);
      g.fillStyle = C(th.wF); g.fillRect(px, py, pw, ph);
      g.fillStyle = C(th.wHi); g.fillRect(px, py, 4, ph);
      g.fillStyle = C(th.wSd); g.fillRect(px + pw - 4, py, 4, ph);
      g.fillStyle = C(P.stH); g.fillRect(px - 2, py + ph - 4, pw + 4, 4);
      g.fillStyle = C(P.gold); g.fillRect(px + pw / 2 - 2, py + 4, 4, 4);
    };
    if(orient === 'h'){
      const lx = cx - span / 2 - 14, rx = cx + span / 2;
      drawPillar(lx, cy - 12, 14, 26);
      drawPillar(rx, cy - 12, 14, 26);
      const ax = lx - 2, aw = span + 32, ay = cy - 28;
      g.fillStyle = C(th.rLine); g.fillRect(ax - 1, ay - 1, aw + 2, 18);
      g.fillStyle = C(th.rHi); g.fillRect(ax, ay, aw, 10);
      g.fillStyle = C(th.rMid); g.fillRect(ax, ay + 10, aw, 6);
      g.fillStyle = C(th.rRim); g.fillRect(ax + 4, ay + 2, aw - 8, 2);
      g.fillStyle = C(th.rLine); g.fillRect(cx - 18, ay - 7, 36, 7);
      g.fillStyle = C(th.wHi); g.fillRect(cx - 16, ay - 6, 32, 5);
      g.fillStyle = C(acc || P.gold); g.fillRect(cx - 4, ay - 4, 8, 3);
      if(!lod){
        g.fillStyle = C(acc || P.pink);
        for(let fx = lx + 16; fx < rx - 4; fx += 12) g.fillRect(fx, ay + 12, 4, 3);
      }
    } else {
      const ty = cy - span / 2 - 14, by = cy + span / 2;
      drawPillar(cx - 10, ty, 20, 14);
      drawPillar(cx - 10, by, 20, 14);
      const ax = cx - 14, ay = ty - 4, ah = span + 36;
      g.fillStyle = C(th.rLine); g.fillRect(ax - 1, ay - 1, 14, ah + 2);
      g.fillStyle = C(th.rHi); g.fillRect(ax, ay, 8, ah);
      g.fillStyle = C(th.rMid); g.fillRect(ax + 8, ay, 4, ah);
      g.fillStyle = C(P.gold); g.fillRect(ax + 2, cy - 4, 6, 8);
    }
  }

  function drawPavilion(g, pv, lod){
    const { x, y, w, h, bays, dir, glass, tower, floral } = pv;
    const th = THEMES[pv.theme] || THEMES.terracotta;
    const horiz = w >= h;
    if(lod === 2){
      g.fillStyle = C(th.rLine); g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle = C(glass ? P.sky : th.rHi); g.fillRect(x, y, w, h);
      g.fillStyle = C(th.rSh); g.fillRect(x + Math.round(w * 0.618), y, w - Math.round(w * 0.618), h);
      return;
    }

    // 1. Bóng đổ Bayer xuống bãi cỏ (lệch dưới-phải)
    ditherBox(g, x + 8, y + h, w, 10, P.stD, lod ? 6 : 8, lod ? 8 : 4);
    ditherBox(g, x + w, y + 8, 10, h, P.stD, lod ? 6 : 8, lod ? 8 : 4);

    // 2. Nền móng đá (stepped stone plinth + bậc thềm lối vào)
    g.fillStyle = C(P.stD); g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = C(P.stH); g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = C(P.stW); g.fillRect(x - 2, y - 2, w + 4, 2); g.fillRect(x - 2, y - 2, 2, h + 4);
    g.fillStyle = C(P.stM); g.fillRect(x - 2, y + h, w + 4, 2);

    const stX = dir === 'e' ? x + w + 2 : dir === 'w' ? x - 8 : x + Math.round(w * 0.382);
    const stY = dir === 's' ? y + h + 2 : dir === 'n' ? y - 8 : y + Math.round(h * 0.382);
    const stW = (dir === 's' || dir === 'n') ? Math.round(w * 0.236) : 6;
    const stH = (dir === 'e' || dir === 'w') ? Math.round(h * 0.236) : 6;
    g.fillStyle = C(P.stD); g.fillRect(stX - 1, stY - 1, stW + 2, stH + 2);
    g.fillStyle = C(P.stW); g.fillRect(stX, stY, stW, stH);

    // 3. Công trình ngang (w >= h): mặt trước + mặt hông phải + hàng cột vòm + mái dốc 3/4
    if(horiz){
      const sideW = Math.max(12, Math.min(26, Math.round(w * 0.16)));
      const frontW = w - sideW;
      const wallTop = y + Math.round(h * 0.42);
      const wallH = y + h - wallTop;

      g.fillStyle = C(th.wLine); g.fillRect(x - 1, wallTop - 1, w + 2, wallH + 2);
      g.fillStyle = C(th.wF); g.fillRect(x, wallTop, frontW, wallH);
      g.fillStyle = C(th.wSd); g.fillRect(x + frontW, wallTop, sideW, wallH);
      g.fillStyle = C(th.wHi); g.fillRect(x, wallTop, frontW, 3);
      g.fillStyle = C(th.wSh); g.fillRect(x + frontW, wallTop + wallH - 4, sideW, 4);

      if(!lod && sideW >= 12 && wallH >= 14){
        g.fillStyle = C(th.wLine); g.fillRect(x + frontW + 4, wallTop + 5, sideW - 8, Math.min(12, wallH - 9));
        g.fillStyle = C(glass ? P.skyL : P.ink); g.fillRect(x + frontW + 5, wallTop + 6, sideW - 10, Math.min(10, wallH - 11));
        if(!glass){ g.fillStyle = C(P.warm); g.fillRect(x + frontW + 6, wallTop + 8, Math.max(2, sideW - 12), 4); }
      }

      const nb = bays || 4, spanW = frontW - 8, stepB = spanW / nb;
      for(let i = 0; i < nb; i++){
        const bx = Math.round(x + 4 + i * stepB + 2), bw = Math.max(8, Math.round(stepB - 6));
        const by = wallTop + 4, bh = Math.max(10, wallH - 6);
        g.fillStyle = C(th.wLine); g.fillRect(bx - 1, by - 1, bw + 2, bh + 1);
        g.fillStyle = C(glass ? P.sky : P.stD); g.fillRect(bx, by, bw, bh);
        g.fillStyle = C(glass ? P.skyL : P.ink); g.fillRect(bx + 2, by + 2, bw - 4, Math.max(4, bh - 4));
        if(!lod && !glass) ditherBox(g, bx + 2, by + Math.floor(bh / 2), bw - 4, Math.ceil(bh / 2) - 2, P.warm, 6, 4);
        g.fillStyle = C(th.wHi); g.fillRect(bx, by, bw, 2); g.fillRect(bx + 2, by - 2, Math.max(2, bw - 4), 2);
        g.fillStyle = C(P.stW); g.fillRect(bx - 3, wallTop + 2, 3, wallH - 2);
      }
      g.fillStyle = C(P.stW); g.fillRect(x + frontW - 4, wallTop + 2, 3, wallH - 2);

      // Mái dốc 3/4 nhìn từ trên-xiên
      const rx = x - 3, ry = y - 2, rw = w + 6, rh = wallTop - y + 6;
      const rFrontW = Math.round(rw * 0.80);
      g.fillStyle = C(th.rLine); g.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
      if(glass){
        g.fillStyle = C(P.sky); g.fillRect(rx, ry, rFrontW, rh);
        g.fillStyle = C(P.skyM); g.fillRect(rx + rFrontW, ry, rw - rFrontW, rh);
        g.fillStyle = C(P.skyL); g.fillRect(rx + 2, ry + 2, rFrontW - 4, Math.max(4, Math.round(rh * 0.45)));
        if(!lod){ g.fillStyle = C(P.stW); for(let gx = rx + 16; gx < rx + rw - 8; gx += 26) g.fillRect(gx, ry, 2, rh); }
      } else {
        g.fillStyle = C(th.rHi); g.fillRect(rx, ry, rFrontW, rh);
        g.fillStyle = C(th.rMid); g.fillRect(rx, ry + Math.round(rh * 0.5), rFrontW, rh - Math.round(rh * 0.5));
        g.fillStyle = C(th.rSh); g.fillRect(rx + rFrontW, ry, rw - rFrontW, rh);
        if(!lod) ditherBox(g, rx, ry + Math.round(rh * 0.35), rFrontW, Math.round(rh * 0.35), th.rMid, 6, 4);
      }
      const ridgeY = ry + Math.max(3, Math.round(rh * 0.24));
      g.fillStyle = C(th.rRim); g.fillRect(rx + 6, ridgeY, rw - 12, 3);
      g.fillStyle = C(th.rLine); g.fillRect(rx, ry + rh - 2, rw, 2);

      if(tower){
        const tx = x + Math.round(frontW / 2) - 16, ty = y - 14;
        g.fillStyle = C(th.rLine); g.fillRect(tx - 1, ty - 1, 34, 24);
        g.fillStyle = C(th.wHi); g.fillRect(tx, ty, 24, 22);
        g.fillStyle = C(th.wSd); g.fillRect(tx + 24, ty, 8, 22);
        g.fillStyle = C(th.rHi); g.fillRect(tx - 2, ty - 6, 36, 7);
        g.fillStyle = C(P.gold); g.fillRect(tx + 14, ty - 9, 4, 3);
        g.fillStyle = C(P.ink); g.fillRect(tx + 6, ty + 5, 12, 12);
        g.fillStyle = C(P.white); g.fillRect(tx + 7, ty + 6, 10, 10);
        g.fillStyle = C(P.ink); g.fillRect(tx + 11, ty + 7, 2, 5); g.fillRect(tx + 11, ty + 11, 4, 2);
      }
      if(!lod && floral){
        for(let fx = x + 8; fx < x + frontW - 8; fx += 26){
          g.fillStyle = C(P.gM); g.fillRect(fx, y + h - 3, 6, 3);
          g.fillStyle = C(th.acc); g.fillRect(fx + 1, y + h - 4, 4, 2);
        }
      }
      return;
    }

    // 4. Hành lang cột dọc (h > w): mái dốc chạy dọc + mặt tiền vòm mở xếp dọc nhìn vào sân
    const faceRight = dir === 'e';
    const roofW = Math.round(w * 0.618);
    const colW = w - roofW;
    const wallX = faceRight ? x + roofW : x;
    const roofX = faceRight ? x - 2 : x + colW - 2;
    const endCapH = 16;

    // Thân mặt bên có hàng vòm mở xếp dọc
    g.fillStyle = C(th.wLine); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = C(th.wF); g.fillRect(wallX, y + 6, colW, h - endCapH - 6);
    g.fillStyle = C(th.wSd); g.fillRect(x, y + h - endCapH, w, endCapH);
    g.fillStyle = C(th.wSh); g.fillRect(x, y + h - 4, w, 4);

    // Các nhịp vòm dọc
    const nb = bays || Math.max(2, Math.round((h - endCapH) / 46));
    const spanH = h - endCapH - 12, stepB = spanH / nb;
    for(let i = 0; i < nb; i++){
      const by = Math.round(y + 8 + i * stepB), bh = Math.max(12, Math.round(stepB - 6));
      const bx = wallX + 4, bw = Math.max(10, colW - 8);
      g.fillStyle = C(th.wLine); g.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      g.fillStyle = C(glass ? P.sky : P.stD); g.fillRect(bx, by, bw, bh);
      g.fillStyle = C(glass ? P.skyL : P.ink); g.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      if(!lod && !glass) ditherBox(g, bx + 2, by + 2, bw - 4, bh - 4, P.warm, 6, 4);
      g.fillStyle = C(P.stW); g.fillRect(wallX + 1, by - 3, colW - 2, 3);
      if(!lod && floral){
        g.fillStyle = C(P.gM); g.fillRect(faceRight ? wallX + colW - 4 : wallX + 1, by + Math.round(bh / 2), 3, 5);
        g.fillStyle = C(th.acc); g.fillRect(faceRight ? wallX + colW - 4 : wallX + 1, by + Math.round(bh / 2) + 1, 2, 3);
      }
    }

    // Mái dốc chạy dọc (nửa trái sáng, nửa phải tối, có nóc dọc + sườn đầu hồi phía dưới)
    const rFullW = roofW + 4, rH = h - endCapH + 4;
    g.fillStyle = C(th.rLine); g.fillRect(roofX - 1, y - 3, rFullW + 2, rH + 2);
    if(glass){
      const lw = Math.round(rFullW * 0.56);
      g.fillStyle = C(P.skyL); g.fillRect(roofX, y - 2, lw, rH);
      g.fillStyle = C(P.sky); g.fillRect(roofX + lw, y - 2, rFullW - lw, rH);
      if(!lod){ g.fillStyle = C(P.stW); for(let gy = y + 16; gy < y + rH - 8; gy += 26) g.fillRect(roofX, gy, rFullW, 2); }
    } else {
      const lw = Math.round(rFullW * 0.56);
      g.fillStyle = C(th.rHi); g.fillRect(roofX, y - 2, lw, rH);
      g.fillStyle = C(th.rMid); g.fillRect(roofX + lw, y - 2, rFullW - lw, rH);
      if(!lod) ditherBox(g, roofX + Math.round(lw * 0.4), y, Math.round(rFullW * 0.45), rH - 4, th.rMid, 6, 4);
    }
    g.fillStyle = C(th.rRim); g.fillRect(roofX + Math.round(rFullW * 0.5), y + 4, 3, rH - 8);
    // Mặt đầu hồi phía nam (chiều sâu 3/4)
    g.fillStyle = C(th.wLine); g.fillRect(x + 4, y + h - endCapH + 3, w - 8, endCapH - 5);
    g.fillStyle = C(glass ? P.sky : P.ink); g.fillRect(x + 6, y + h - endCapH + 5, w - 12, endCapH - 9);
    if(!lod && !glass){ g.fillStyle = C(P.warm); g.fillRect(x + Math.round(w / 2) - 4, y + h - endCapH + 6, 8, 4); }
  }

  // ---------- Vẽ chính (móc vào V94.hook.sau) ----------
  function paint(g, x0, y0, w, h, lod){
    if(!V94.on) return;
    if(!G.ready && !build()) return;
    const t0 = performance.now();
    const x1 = x0 + w, y1 = y0 + h;

    for(const sp of G.zones){
      const bb = sp.bbox;
      if(bb[2] < x0 || bb[0] > x1 || bb[3] < y0 || bb[1] > y1) continue;

      if(lod < 2){
        for(const L of sp.lights){
          if(L.x + L.r < x0 || L.x - L.r > x1 || L.y + L.r < y0 || L.y - L.r > y1) continue;
          glowPool(g, L.x, L.y, L.r, sp.b, lod);
        }
      }
      for(const pl of sp.plinths){
        if(pl.x + pl.w + 16 < x0 || pl.x - 16 > x1 || pl.y + pl.h + 16 < y0 || pl.y - 16 > y1) continue;
        drawPlinth(g, pl, lod);
      }
      for(const cb of sp.curbs){
        if(cb.x1 < x0 - 10 || cb.x0 > x1 + 10 || cb.y1 < y0 - 10 || cb.y0 > y1 + 10) continue;
        drawCurb(g, cb, lod);
      }
      for(const st of sp.stairs){
        if(st.x + st.w + 8 < x0 || st.x - 8 > x1 || st.y + st.h + 8 < y0 || st.y - 8 > y1) continue;
        drawStair(g, st, lod);
      }
      for(const pr of sp.piers){
        if(pr.x + pr.s + 12 < x0 || pr.x - 12 > x1 || pr.y + pr.s + 12 < y0 || pr.y - 12 > y1) continue;
        drawPier(g, pr, lod);
      }
      for(const pv of sp.pavs){
        if(pv.x + pv.w + 16 < x0 || pv.x - 16 > x1 || pv.y + pv.h + 16 < y0 || pv.y - 20 > y1) continue;
        drawPavilion(g, pv, lod);
      }
      for(const ar of sp.arches){
        if(ar.cx + ar.span + 24 < x0 || ar.cx - ar.span - 24 > x1 || ar.cy + ar.span + 24 < y0 || ar.cy - ar.span - 24 > y1) continue;
        drawArchGate(g, ar, lod);
      }
    }

    G.stat.tiles++;
    G.stat.ms += performance.now() - t0;
  }

  // ---------- Cài móc an toàn (chỉ khi V94.on) ----------
  V94.hook.sau.push(function(g, x0, y0, w, h, lod){
    try { paint(g, x0, y0, w, h, lod >>> 0); }
    catch(e){ if(!G.err){ G.err = 1; console.warn('v94g', e); } }
  });

  const walkPrev = V94.walk;
  const gWalk = function(x, y){
    if(walkPrev && !walkPrev(x, y)) return false;
    if(!G.ready && !build()) return true;
    return !inSolid(x, y);
  };
  V94.walk = gWalk;
  if(typeof v46Walk === 'function'){
    const w0 = v46Walk;
    v46Walk = function(x, y){ return w0(x, y) && !inSolid(x, y); };
  }
  if(typeof v46Deco === 'function'){
    const d0 = v46Deco;
    v46Deco = function(){ d0(); trimDeco(); };
  }
  if(typeof v80aFinish === 'function'){
    const vf0 = v80aFinish;
    v80aFinish = function(J){
      if(V94.on && J){
        if(!G.ready) build();
        if(Array.isArray(J.it)) J.it = J.it.filter(p => /lamp/i.test(p[2]) || !inBoxes(p[1], p[0], 10));
        if(Array.isArray(J.extra)) J.extra = J.extra.filter(p => /lamp/i.test(p[2]) || !inBoxes(p[1], p[0], 10));
        if(typeof V83N === 'object' && V83N && Array.isArray(V83N.list) && V83N._gTrim !== V83N.list){
          trimV83N(); V83N._gTrim = V83N.list;
        }
      }
      return vf0.apply(this, arguments);
    };
  }
  if(typeof v83nBuild === 'function'){
    const b0 = v83nBuild;
    v83nBuild = function(){
      const had = !!(typeof V83N === 'object' && V83N && V83N.list);
      const r = b0.apply(this, arguments);
      if(!had && typeof V83N === 'object' && V83N && Array.isArray(V83N.list)) trimV83N();
      return r;
    };
  }
  if(typeof v78wdBuild === 'function'){
    const wd0 = v78wdBuild;
    v78wdBuild = function(){
      const prevLen = (typeof V78WD === 'object' && V78WD && Array.isArray(V78WD.list)) ? V78WD.list.length : -1;
      const list = wd0.apply(this, arguments);
      if(Array.isArray(list) && list.length !== prevLen){
        if(!G.ready && !build()) return list;
        for(let i = list.length - 1; i >= 0; i--){
          const t = list[i];
          if(inBoxes(t.x, t.y, (t.r || 14) + 4)) list.splice(i, 1);
        }
      }
      return list;
    };
  }

  G.build = build;
  G.trimDeco = trimDeco;
  G.trimV83N = trimV83N;
  G.inSolid = inSolid;
})();
