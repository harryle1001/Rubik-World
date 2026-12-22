// v94e · KIẾN TRÚC NỔI NHÓM HỌC ĐƯỜNG (10 khu): rubik, chess, music, hall, rubikyard, office, attend, elec, academy, hall2p.
// Nền móng đá (bệ/bậc thang ôm chân, mặt đứng đá 3/4, đổ bóng Bayer xuống mặt khối, trụ góc), chiều sâu 3/4 (mặt trước + mặt hông + mái),
// chi tiết mở (vòm, hàng cột, lan can con tiện, cổng vòm, bậc lên cầu, ánh sáng điểm ấm Bayer), bảng 40 màu V90.BANG, số đo φ (6,10,16,26,42,68,110).
// Chỉ cài móc khi V94.on; chỉ vẽ nền nướng qua V94.hook.sau; chỉ chỉnh đi được qua V94.walk; không đè chữ/NPC/ô đất/cửa vào.
const V94E = { on: typeof V94 === 'object' && V94.on === true, ready: false, zones: [], solids: [], stat: { hook: 0, ms: 0 } };
try { window.V94E = V94E; } catch (e) {}

(function(){
  if(!V94E.on) return;
  const ZIDS = ['rubik', 'chess', 'music', 'hall', 'rubikyard', 'office', 'attend', 'elec', 'academy', 'hall2p'];
  const BAY = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  const CG = i => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) || '#4a5066';
  const P = {
    ink:0, stD:15, stM:16, stL:17, stH:18, stW:19, white:20,
    wdD:8, wdM:9, wdL:10, crmD:12, crmM:13, crmL:14,
    gold:27, warm:38, amb:26, sun:25,
    redD:32, brick:33, red:28, blueD:21, blue:22, sky:23, skyL:24,
    purD:35, pur:30, pink:29, tealD:37, teal:36, plum:31
  };
  const THEMES = {
    rubik:     { roofD:P.redD,  roofM:P.brick, roofL:P.red,   trim:P.gold, win:P.sky,  carpet:P.redD,  style:'hall' },
    chess:     { roofD:P.ink,   roofM:P.stD,   roofL:P.stL,   trim:P.crmM, win:P.skyL, carpet:P.stD,   style:'hall' },
    music:     { roofD:P.purD,  roofM:P.pur,   roofL:P.pink,  trim:P.gold, win:P.warm, carpet:P.purD,  style:'hall' },
    hall:      { roofD:P.redD,  roofM:P.red,   roofL:P.amb,   trim:P.gold, win:P.skyL, carpet:P.redD,  style:'palace' },
    rubikyard: { roofD:P.tealD, roofM:P.teal,  roofL:P.skyL,  trim:P.gold, win:P.skyL, carpet:P.tealD, style:'cloister' },
    office:    { roofD:P.blueD, roofM:P.blue,  roofL:P.sky,   trim:P.crmM, win:P.skyL, carpet:P.blueD, style:'hall' },
    attend:    { roofD:P.brick, roofM:P.sun,   roofL:P.gold,  trim:P.gold, win:P.warm, carpet:P.redD,  style:'forum' },
    elec:      { roofD:P.blueD, roofM:P.tealD, roofL:P.teal,  trim:P.stW,  win:P.skyL, carpet:P.blueD, style:'hall' },
    academy:   { roofD:P.purD,  roofM:P.blue,  roofL:P.pur,   trim:P.gold, win:P.skyL, carpet:P.purD,  style:'grand' },
    hall2p:    { roofD:P.plum,  roofM:P.purD,  roofL:P.pur,   trim:P.gold, win:P.warm, carpet:P.purD,  style:'arcade' }
  };
  // Lề an toàn quanh z.nr (theo thang φ: 16, 26, 42) — tránh đụng công trình lân cận
  const PADS = {
    rubik:     { l:36, t:26, r:20, b:42 },
    chess:     { l:42, t:26, r:42, b:42 },
    music:     { l:42, t:26, r:42, b:40 },
    hall:      { l:26, t:26, r:36, b:42 },
    rubikyard: { l:42, t:42, r:42, b:42 },
    office:    { l:42, t:42, r:16, b:42 },
    attend:    { l:26, t:26, r:26, b:22 },
    elec:      { l:42, t:26, r:42, b:32 },
    academy:   { l:42, t:26, r:42, b:42 },
    hall2p:    { l:42, t:26, r:42, b:42 }
  };

  // ---- mẫu Bayer 4×4 + gạch đá + quầng đèn gọn nướng sẵn 1 lần ----
  let patSh = null, patSt = null, glowSpr = null;
  function ensureAssets(g){
    if(!patSh){
      const c = document.createElement('canvas'); c.width = c.height = 16;
      const q = c.getContext('2d'); q.fillStyle = CG(P.ink);
      for(let gy = 0; gy < 16; gy += 4) for(let gx = 0; gx < 16; gx += 4){
        if(BAY[((gy >> 2) & 3) * 4 + ((gx >> 2) & 3)] < 6) q.fillRect(gx, gy, 3, 3);
      }
      patSh = g.createPattern(c, 'repeat');
    }
    if(!patSt){
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const q = c.getContext('2d');
      q.fillStyle = CG(P.stH); q.fillRect(0, 0, 32, 32);
      q.fillStyle = CG(P.stL); q.fillRect(16, 0, 16, 16); q.fillRect(0, 16, 16, 16);
      q.fillStyle = CG(P.stW); q.fillRect(1, 1, 13, 2); q.fillRect(17, 17, 13, 2);
      q.fillStyle = CG(P.stM); q.fillRect(0, 15, 32, 1); q.fillRect(15, 0, 1, 32); q.fillRect(0, 31, 32, 1); q.fillRect(31, 0, 1, 32);
      patSt = g.createPattern(c, 'repeat');
    }
    if(!glowSpr){
      // quầng đèn Bayer gọn (r = 22 px, vàng ấm sáng → vàng dịu, không văng chấm cam lên cỏ)
      const S = 48, R = 20, c = document.createElement('canvas'); c.width = c.height = S;
      const q = c.getContext('2d'), cx = S / 2, cy = S / 2;
      for(let gy = 2; gy < S - 2; gy += 4) for(let gx = 2; gx < S - 2; gx += 4){
        const d = Math.hypot(gx + 2 - cx, gy + 2 - cy); if(d > R) continue;
        const bv = BAY[((gy >> 2) & 3) * 4 + ((gx >> 2) & 3)];
        let idx = -1, thr = 0;
        if(d <= 10){ idx = P.warm; thr = 12; }
        else { idx = P.gold; thr = 6; }
        if(bv < thr){ q.fillStyle = CG(idx); q.fillRect(gx, gy, 3, 3); }
      }
      glowSpr = c;
    }
  }

  function q4(v){ return Math.round(v / 4) * 4; }
  function build(){
    if(V94E.ready || !V94.ready) return V94E.ready;
    if(typeof V46 !== 'object' || !V46.ready) return false;
    const zones = [], solids = [];
    for(const id of ZIDS){
      const z = V46.ZI && V46.ZI[id], r = typeof R === 'object' && R[id];
      if(!z || !r || !z.nr) continue;
      const nr = z.nr, pad = PADS[id], th = THEMES[id];
      const bx0 = q4(nr.x0 - pad.l), by0 = q4(nr.y0 - pad.t), bx1 = q4(nr.x1 + pad.r), by1 = q4(nr.y1 + pad.b);
      const dw = r.dw ? v46N(z, r.dw[0], r.dw[1]) : null;
      const ent = z.entry ? [z.entry[0], z.entry[1]] : null;
      let spokeEnd = ent;
      if(typeof V46R === 'object' && Array.isArray(V46R.lines)){
        const sp = V46R.lines.find(l => l.k === 'spoke' && l.z === id);
        if(sp && sp.P && sp.P.length >= 2) spokeEnd = sp.P[sp.P.length - 1];
      }
      // Xác định hướng cổng chính & cầu nối
      let doorSide = r.side || 'b', doorPt = dw, bridgeSide = doorSide, bridgePt = null;
      if(id === 'academy'){
        doorSide = 'b'; doorPt = [Math.round((nr.x0 + nr.x1) / 2), nr.y1];
        bridgeSide = 'r'; bridgePt = [nr.x1, ent ? Math.round(ent[1]) : Math.round((nr.y0 + nr.y1) / 2)];
      } else if(id === 'hall2p'){
        doorSide = 'b'; doorPt = [Math.round((nr.x0 + nr.x1) / 2), nr.y1 - 40];
        bridgeSide = 't'; bridgePt = [ent ? Math.round(ent[0]) : Math.round((nr.x0 + nr.x1) / 2), nr.y0];
      } else if(id === 'rubikyard'){
        doorSide = 't'; doorPt = dw;
        bridgeSide = 'r'; bridgePt = [nr.x1, ent ? Math.round(ent[1]) : Math.round((nr.y0 + nr.y1) / 2)];
      } else if(id === 'attend'){
        doorSide = 'tb'; doorPt = [Math.round((nr.x0 + nr.x1) / 2), nr.y1];
        bridgeSide = null; bridgePt = null; // tránh đè biển "Khu điểm danh" dưới cổng nam
      } else {
        bridgePt = doorPt;
      }

      const corners = [
        { x: bx0 - 4, y: by0 - 4 },
        { x: bx1 - 22, y: by0 - 4 },
        { x: bx0 - 4, y: by1 - 22 },
        { x: bx1 - 22, y: by1 - 22 }
      ];
      const lamps = corners.map(c => ({ x: c.x + 13, y: c.y + 13 }));
      if(doorPt){
        if(doorSide === 'l') lamps.push({ x: doorPt[0] - 12, y: doorPt[1] - 34 }, { x: doorPt[0] - 12, y: doorPt[1] + 34 });
        else if(doorSide === 't') lamps.push({ x: doorPt[0] - 34, y: doorPt[1] - 12 }, { x: doorPt[0] + 34, y: doorPt[1] - 12 });
        else if(doorSide === 'tb'){
          lamps.push({ x: doorPt[0] - 36, y: nr.y0 - 10 }, { x: doorPt[0] + 36, y: nr.y0 - 10 });
          lamps.push({ x: doorPt[0] - 36, y: nr.y1 + 10 }, { x: doorPt[0] + 36, y: nr.y1 + 10 });
        } else lamps.push({ x: doorPt[0] - 34, y: doorPt[1] + 12 }, { x: doorPt[0] + 34, y: doorPt[1] + 12 });
      }
      for(const c of corners){
        solids.push({ x0: c.x + 4, y0: c.y + 4, x1: c.x + 22, y1: c.y + 22 });
      }
      const ax0 = bx0 - 48, ay0 = by0 - 68, ax1 = bx1 + 56, ay1 = by1 + 68;
      zones.push({ id, nr, th, pad, bx0, by0, bx1, by1, ax0, ay0, ax1, ay1, doorSide, doorPt, bridgeSide, bridgePt, ent, spokeEnd, corners, lamps });
    }
    V94E.zones = zones;
    V94E.solids = solids;
    V94E.ready = true;
    return true;
  }

  // ---- móc V94.walk cho chân trụ góc kiên cố ----
  const walk0 = V94.walk;
  if(typeof walk0 === 'function'){
    V94.walk = function(x, y){
      if(!walk0(x, y)) return false;
      if(!V94E.on || !V94E.ready) return true;
      for(let i = 0; i < V94E.solids.length; i++){
        const s = V94E.solids[i];
        if(x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return false;
      }
      return true;
    };
  }

  const R1 = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  function drawCornerPier(g, x, y, th, lod){
    if(lod >= 2){ R1(g, x, y, 26, 26, CG(P.stM)); R1(g, x + 4, y + 4, 18, 18, CG(th.roofM)); return; }
    R1(g, x + 6, y + 8, 24, 24, patSh || CG(P.stD));
    R1(g, x, y, 26, 26, CG(P.stD));
    R1(g, x + 1, y + 1, 24, 24, CG(P.stH));
    R1(g, x + 1, y + 1, 24, 3, CG(P.stW));
    R1(g, x + 1, y + 21, 24, 4, CG(P.stM));
    R1(g, x + 4, y + 4, 18, 18, CG(P.wdD));
    R1(g, x + 5, y + 5, 16, 16, CG(P.crmM));
    R1(g, x + 7, y + 7, 12, 12, CG(th.roofD));
    R1(g, x + 8, y + 8, 10, 10, CG(th.roofM));
    if(lod === 0){
      R1(g, x + 8, y + 8, 6, 6, CG(th.roofL));
      R1(g, x + 10, y + 10, 6, 6, CG(P.wdD));
      R1(g, x + 11, y + 11, 4, 4, CG(P.warm));
    }
  }

  function drawBalustrade(g, bx0, by0, bx1, by1, gaps, lod){
    // Lan can con tiện đá cổ điển dọc mép bệ, chừa rộng 68px tại cửa/lối đi
    if(lod) return;
    const hitGap = (axis, v) => gaps.some(gp => gp[0] === axis && Math.abs(v - gp[1]) < 38);
    // ngang (trên & dưới)
    for(const y of [by0 + 2, by1 - 6]){
      for(let x = bx0 + 28; x < bx1 - 32; x += 12){
        if(hitGap('h', x + 5)) continue;
        R1(g, x, y, 8, 5, CG(P.stD));
        R1(g, x + 1, y + 1, 6, 3, CG(P.stW));
      }
    }
    // dọc (trái & phải)
    for(const x of [bx0 + 2, bx1 - 6]){
      for(let y = by0 + 28; y < by1 - 32; y += 12){
        if(hitGap('v', y + 5)) continue;
        R1(g, x, y, 5, 8, CG(P.stD));
        R1(g, x + 1, y + 1, 3, 6, CG(P.stW));
      }
    }
  }

  function drawSideColonnade(g, x, y0, y1, side, th, lod){
    // Mặt hông 3/4 rộng 26 px (mái dốc + hàng cột + cửa sổ vòm)
    const h = y1 - y0; if(h < 42) return;
    const w = 26;
    if(lod >= 2){ R1(g, x, y0, w, h, CG(th.roofM)); return; }
    const rx = side < 0 ? x : x + 12, wx = side < 0 ? x + 12 : x;
    R1(g, x, y0, w, h, CG(P.stD));
    R1(g, wx, y0 + 1, 14, h - 2, CG(P.crmM));
    R1(g, wx + (side < 0 ? 10 : 1), y0 + 1, 3, h - 2, CG(P.crmD));
    // mái nghiêng 3/4 (3 bậc màu từ đỉnh → hiên)
    R1(g, rx, y0 + 1, 14, h - 2, CG(th.roofD));
    R1(g, rx + (side < 0 ? 2 : 1), y0 + 2, 11, h - 4, CG(th.roofM));
    R1(g, rx + (side < 0 ? 3 : 6), y0 + 2, 5, h - 4, CG(th.roofL));
    if(lod === 0){
      for(let yy = y0 + 16; yy < y1 - 24; yy += 42){
        // cửa sổ vòm cổ điển
        R1(g, wx + 2, yy, 10, 18, CG(P.stD));
        R1(g, wx + 3, yy + 2, 8, 14, CG(th.win));
        R1(g, wx + 4, yy + 3, 3, 6, CG(P.white));
        R1(g, wx + 3, yy + 1, 8, 2, CG(P.crmL));
        // trụ cột nổi giữa các nhịp vòm
        R1(g, x - 1, yy - 12, w + 2, 8, CG(P.stD));
        R1(g, x, yy - 11, w, 6, CG(P.stW));
        R1(g, x + 4, yy - 9, w - 8, 2, CG(th.trim));
      }
    }
  }

  function drawTopRoofCrown(g, x0, x1, y0, h, th, skipMid, lod){
    const w = x1 - x0; if(w < 64) return;
    if(lod >= 2){ R1(g, x0, y0, w, h, CG(th.roofM)); return; }
    const seg = (sx, sw) => {
      if(sw < 20) return;
      R1(g, sx, y0, sw, h, CG(P.stD));
      R1(g, sx + 1, y0 + 1, sw - 2, h - 6, CG(th.roofD));
      R1(g, sx + 1, y0 + 2, sw - 2, Math.max(4, h - 9), CG(th.roofM));
      R1(g, sx + 2, y0 + 2, sw - 4, Math.max(2, Math.floor(h * 0.35)), CG(th.roofL));
      R1(g, sx + 1, y0 + h - 5, sw - 2, 4, CG(P.crmM));
      if(lod === 0){
        for(let px = sx + 16; px < sx + sw - 12; px += 26){
          R1(g, px, y0 + 2, 2, h - 7, CG(th.roofD));
          R1(g, px - 1, y0 + h - 5, 4, 3, CG(th.trim));
        }
      }
    };
    if(skipMid){
      const cx = (x0 + x1) / 2;
      seg(x0, Math.floor(cx - 140 - x0));
      seg(Math.ceil(cx + 140), Math.floor(x1 - (cx + 140)));
    } else seg(x0, w);
  }

  function drawStairs(g, cx, cy, dir, span, th, lod){
    // Bậc thang đá 3 cấp (26→42→68) + thảm dẫn quý tộc ở giữa + cặp cột portico
    const w0 = span || 68;
    if(lod >= 2){
      if(dir === 'b') R1(g, cx - w0 / 2, cy, w0, 24, CG(P.stH));
      else if(dir === 't') R1(g, cx - w0 / 2, cy - 24, w0, 24, CG(P.stH));
      else if(dir === 'l') R1(g, cx - 24, cy - w0 / 2, 24, w0, CG(P.stH));
      else if(dir === 'r') R1(g, cx, cy - w0 / 2, 24, w0, CG(P.stH));
      return;
    }
    for(let i = 0; i < 3; i++){
      const wi = w0 - (2 - i) * 8, off = i * 8;
      if(dir === 'b' || dir === 't'){
        const sx = Math.round(cx - wi / 2), sy = dir === 'b' ? cy + off : cy - 8 - off;
        R1(g, sx - 1, sy, wi + 2, 9, CG(P.stD));
        R1(g, sx, sy, wi, 6, CG(P.stH));
        R1(g, sx, sy, wi, 2, CG(P.stW));
        R1(g, sx, sy + 6, wi, 2, CG(P.stM));
        if(lod === 0){
          R1(g, cx - 10, sy + 1, 20, 5, CG(th.carpet));
          R1(g, cx - 10, sy + 1, 2, 5, CG(P.gold));
          R1(g, cx + 8, sy + 1, 2, 5, CG(P.gold));
        }
      } else {
        const sx = dir === 'r' ? cx + off : cx - 8 - off, sy = Math.round(cy - wi / 2);
        R1(g, sx - 1, sy - 1, 9, wi + 2, CG(P.stD));
        R1(g, sx, sy, 6, wi, CG(P.stH));
        R1(g, sx, sy, 2, wi, CG(P.stW));
        R1(g, sx + 6, sy, 2, wi, CG(P.stM));
        if(lod === 0){
          R1(g, sx + 1, cy - 10, 5, 20, CG(th.carpet));
          R1(g, sx + 1, cy - 10, 5, 2, CG(P.gold));
          R1(g, sx + 1, cy + 8, 5, 2, CG(P.gold));
        }
      }
    }
    if(lod === 0){
      const colP = (px, py) => {
        R1(g, px - 6, py - 6, 12, 12, CG(P.stD));
        R1(g, px - 5, py - 5, 10, 10, CG(P.crmM));
        R1(g, px - 4, py - 4, 8, 8, CG(P.stW));
        R1(g, px - 2, py - 2, 4, 4, CG(P.gold));
      };
      if(dir === 'b'){ colP(cx - w0 / 2 - 4, cy + 4); colP(cx + w0 / 2 + 4, cy + 4); }
      else if(dir === 't'){ colP(cx - w0 / 2 - 4, cy - 4); colP(cx + w0 / 2 + 4, cy - 4); }
      else if(dir === 'l'){ colP(cx - 4, cy - w0 / 2 - 4); colP(cx - 4, cy + w0 / 2 + 4); }
      else if(dir === 'r'){ colP(cx + 4, cy - w0 / 2 - 4); colP(cx + 4, cy + w0 / 2 + 4); }
    }
  }

  function drawWalkway(g, a, b, lod){
    if(!a || !b) return;
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if(len < 12) return;
    g.save();
    g.translate(a[0], a[1]); g.rotate(Math.atan2(dy, dx));
    if(lod >= 2){ R1(g, 0, -14, len, 28, CG(P.stH)); g.restore(); return; }
    R1(g, -2, -18, len + 4, 36, CG(P.stD));
    R1(g, 0, -16, len, 32, CG(P.crmM));
    R1(g, 0, -13, len, 26, patSt || CG(P.stH));
    if(lod === 0){ R1(g, 0, -13, len, 2, CG(P.stW)); R1(g, 0, 11, len, 2, CG(P.stM)); }
    g.restore();
  }

  function stairFoot(pt, side, pad){
    if(!pt) return null;
    const d = 24 + (pad || 0);
    if(side === 'b') return [pt[0], pt[1] + d];
    if(side === 't') return [pt[0], pt[1] - d];
    if(side === 'l') return [pt[0] - d, pt[1]];
    if(side === 'r') return [pt[0] + d, pt[1]];
    return pt;
  }

  function drawZone(g, z, lod){
    const { id, nr, th, bx0, by0, bx1, by1, doorSide, doorPt, bridgeSide, bridgePt, spokeEnd, corners, lamps } = z;
    const bw = bx1 - bx0, bh = by1 - by0;
    const ix0 = nr.x0, iy0 = id === 'hall2p' ? nr.y0 + 36 : (id === 'academy' ? nr.y0 - 20 : nr.y0);
    const ix1 = nr.x1, iy1 = id === 'hall2p' ? nr.y1 - 36 : nr.y1;

    // 1. Lối đá dẫn ra cầu (bắt đầu từ chân bậc thang phía ngoài, KHÔNG đâm chéo qua sân)
    if(bridgePt && spokeEnd){
      const wf = stairFoot(bridgePt, bridgeSide, 10);
      drawWalkway(g, wf, spokeEnd, lod);
    }

    // Bảo vệ lòng công trình ở MỌI mức LOD (kể cả lod === 2)
    g.save();
    g.beginPath();
    g.rect(bx0 - 60, by0 - 80, bw + 120, bh + 160);
    g.rect(ix0, iy0, ix1 - ix0, iy1 - iy0);
    g.clip('evenodd');

    if(lod >= 2){
      R1(g, bx0 + 8, by0 + 12, bw, bh, CG(P.stD));
      R1(g, bx0, by0, bw, bh, CG(P.stH));
      g.restore();
      if(th.style !== 'forum' && th.style !== 'cloister'){
        const ry = id === 'hall2p' ? nr.y0 + 6 : nr.y0 - 24;
        const rh = id === 'hall2p' ? 30 : 20;
        if(id !== 'academy') drawTopRoofCrown(g, nr.x0 - 24, nr.x1 + 24, ry, rh, th, id === 'hall2p', 2);
      }
      return;
    }

    // 2. Bóng đổ Bayer lệch dưới-phải (+10, +16) xuống mặt khối
    R1(g, bx0 + 10, by0 + 16, bw, bh, patSh || CG(P.stD));

    // 3. Nền móng đá (bệ đá cổ điển nhiều bậc + mặt đứng chân bệ 14px phía trước)
    R1(g, bx0 - 1, by0 - 1, bw + 2, bh + 15, CG(P.stD));
    R1(g, bx0, by1, bw, 13, CG(P.stM));
    R1(g, bx0, by1 + 8, bw, 5, CG(P.stD));
    if(lod === 0){
      for(let x = bx0 + 16; x < bx1 - 8; x += 26) R1(g, x, by1 + 1, 1, 11, CG(P.stD));
      R1(g, bx0, by1, bw, 2, CG(P.stL));
    }
    R1(g, bx0, by0, bw, bh, patSt || CG(P.stH));
    R1(g, bx0, by0, bw, 3, CG(P.stW));
    R1(g, bx0, by0, 3, bh, CG(P.stW));
    const mx0 = ix0 - 10, my0 = iy0 - 10, mw = (ix1 - ix0) + 20, mh = (iy1 - iy0) + 20;
    R1(g, mx0 - 1, my0 - 1, mw + 2, mh + 2, CG(P.wdD));
    R1(g, mx0, my0, mw, mh, CG(P.crmM));
    if(lod === 0){
      R1(g, mx0 + 2, my0 + 2, mw - 4, mh - 4, CG(P.crmD));
      g.fillStyle = CG(th.trim);
      for(let x = bx0 + 26; x < bx1 - 26; x += 42){ g.fillRect(x, by0 + 6, 4, 4); g.fillRect(x, by1 - 10, 4, 4); }
      for(let y = by0 + 26; y < by1 - 26; y += 42){ g.fillRect(bx0 + 6, y, 4, 4); g.fillRect(bx1 - 10, y, 4, 4); }
    }
    g.restore();

    // 4. Hàng cột hông 3/4 rộng 26 px + mái 3/4 + lan can con tiện mở
    const gaps = [];
    if(doorPt){
      if(doorSide === 'tb'){ gaps.push(['h', doorPt[0]]); }
      else if(doorSide === 'l' || doorSide === 'r') gaps.push(['v', doorPt[1]]);
      else gaps.push(['h', doorPt[0]]);
    }
    if(bridgePt && bridgePt !== doorPt){
      if(bridgeSide === 'l' || bridgeSide === 'r') gaps.push(['v', bridgePt[1]]);
      else gaps.push(['h', bridgePt[0]]);
    }
    drawBalustrade(g, bx0, by0, bx1, by1, gaps, lod);

    if(th.style === 'cloister' || th.style === 'forum'){
      if(lod === 0){
        for(let x = bx0 + 34; x < bx1 - 34; x += 42){
          if(gaps.some(gp => gp[0] === 'h' && Math.abs(x - gp[1]) < 42)) continue;
          R1(g, x - 5, by0 + 6, 10, 10, CG(P.stD)); R1(g, x - 4, by0 + 7, 8, 8, CG(P.stW)); R1(g, x - 2, by0 + 9, 4, 4, CG(th.trim));
          R1(g, x - 5, by1 - 16, 10, 10, CG(P.stD)); R1(g, x - 4, by1 - 15, 8, 8, CG(P.stW)); R1(g, x - 2, by1 - 13, 4, 4, CG(th.trim));
        }
      }
    } else {
      const yRoofTop = id === 'hall2p' ? nr.y0 + 36 : nr.y0 - 6;
      const yWallBot = id === 'hall2p' ? nr.y1 - 36 : nr.y1;
      if(doorSide !== 'l' && bridgeSide !== 'l') drawSideColonnade(g, nr.x0 - 26, yRoofTop, yWallBot, -1, th, lod);
      else if(doorSide !== 'l'){
        drawSideColonnade(g, nr.x0 - 26, yRoofTop, bridgePt[1] - 36, -1, th, lod);
        drawSideColonnade(g, nr.x0 - 26, bridgePt[1] + 36, yWallBot, -1, th, lod);
      }
      if(doorSide !== 'r' && bridgeSide !== 'r') drawSideColonnade(g, nr.x1, yRoofTop, yWallBot, 1, th, lod);
      else if(doorSide !== 'r'){
        drawSideColonnade(g, nr.x1, yRoofTop, bridgePt[1] - 36, 1, th, lod);
        drawSideColonnade(g, nr.x1, bridgePt[1] + 36, yWallBot, 1, th, lod);
      }
      if(id === 'hall2p'){
        // mái mansard 3/4 phía trên Nhà game 2 người (chừa giữa cho bảng tên khi V65D vẽ)
        drawTopRoofCrown(g, nr.x0 - 26, nr.x1 + 26, nr.y0 + 6, 30, th, false, lod);
      } else if(id !== 'academy'){
        drawTopRoofCrown(g, nr.x0 - 26, nr.x1 + 26, nr.y0 - 44, 18, th, false, lod);
      }
      if(id !== 'academy'){
        const fy = yWallBot;
        R1(g, nr.x0, fy, nr.x1 - nr.x0, 10, CG(P.stD));
        R1(g, nr.x0 + 1, fy + 1, nr.x1 - nr.x0 - 2, 7, CG(P.crmM));
        if(doorPt && doorSide === 'b') R1(g, doorPt[0] - 26, fy, 52, 10, CG(P.stH));
      }
    }

    // 5. Bậc thang đá tại cửa chính (và cửa phụ nối cầu cho academy/rubikyard)
    if(doorPt){
      if(doorSide === 'tb'){
        drawStairs(g, doorPt[0], nr.y0 - 10, 't', 68, th, lod);
        drawStairs(g, doorPt[0], nr.y1 + 10, 'b', 68, th, lod);
      } else if(doorSide === 'l'){
        drawStairs(g, nr.x0 - 10, doorPt[1], 'l', 68, th, lod);
      } else if(doorSide === 't'){
        drawStairs(g, doorPt[0], nr.y0 - 10, 't', 68, th, lod);
      } else {
        const sy = id === 'hall2p' ? nr.y1 - 36 : nr.y1 + 10;
        drawStairs(g, doorPt[0], sy, 'b', 68, th, lod);
      }
    }
    if(bridgePt && bridgePt !== doorPt){
      drawStairs(g, bridgePt[0] + (bridgeSide === 'r' ? 10 : bridgeSide === 'l' ? -10 : 0),
                    bridgePt[1] + (bridgeSide === 't' ? -10 : bridgeSide === 'b' ? 10 : 0),
                    bridgeSide, 52, th, lod);
    }

    // 6. Trụ / cột góc + quầng đèn ấm Bayer gọn
    for(const c of corners) drawCornerPier(g, c.x, c.y, th, lod);
    if(glowSpr) for(const L of lamps) g.drawImage(glowSpr, Math.round(L.x - 24), Math.round(L.y - 24));
  }

  function paint(g, x0, y0, w, h, lod){
    if(!V94.on) return;
    if(!V94E.ready && !build()) return;
    const t0 = performance.now();
    ensureAssets(g);
    const x1 = x0 + w, y1 = y0 + h;
    for(let i = 0; i < V94E.zones.length; i++){
      const z = V94E.zones[i];
      if(z.ax1 < x0 || z.ax0 > x1 || z.ay1 < y0 || z.ay0 > y1) continue;
      drawZone(g, z, lod >>> 0);
    }
    V94E.stat.hook++;
    V94E.stat.ms += performance.now() - t0;
  }

  V94.hook.sau.push(function(g, x0, y0, w, h, lod){
    try { paint(g, x0, y0, w, h, lod); } catch(e){ if(!V94E.err){ V94E.err = 1; console.warn('v94e', e); } }
  });
})();
