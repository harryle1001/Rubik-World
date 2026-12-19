// v94d · KIẾN TRÚC RỘNG RÃI (Rubik School 2D) — nạp ngay sau v94a-khoi.js, KHÔNG sửa v94a.
// Việc: quanh mỗi khối thêm sân lát đá (apron 42–68 px), cầu rộng hơn (ring/radial 64 px, spoke 52 px),
// thêm quảng trường nhỏ (68/110 px) ở chỗ nhiều cầu gặp nhau. Phong cách mở cổ điển châu Âu quý tộc:
// gờ đá + dải kem chạm vàng + phiến lát 16px chấm Bayer + trụ góc + chân cột cổng + đài phun giữa quảng trường.
// Mọi số từ thang φ: 16, 26, 42, 68, 110. Tắt theo V94.on. Chỉ vẽ nền nướng qua V94.hook.sau (không vẽ mỗi khung).
// Không che ô đất/bảng/NPC: sân chỉ vẽ ở VÀNH MỚI (khối mới trừ mọi khối cũ + quảng trường giữa đảo), cắt lỗ ở mọi khối cũ.
(function(){
  if(typeof V94 !== 'object' || !V94 || !V94.on) return;
  const PHI = V94.PHI || 1.61803, G4 = V94.GRID || 4, TAU = Math.PI * 2;
  const q4 = v => Math.round(v / G4) * G4;
  // thang φ: 16 · 26 · 42 · 68 · 110
  const AP_KHU = 68, AP_V83 = 42;            // bề rộng sân lát đá
  const HW_MAIN = 32, HW_SPOKE = 26;          // nửa bề rộng cầu: 64 px đoạn chính, 52 px nhánh
  const PLZ_S = 68, PLZ_L = 110;              // bán kính quảng trường nhỏ
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // bảng màu V90.BANG (chỉ dùng màu trong bảng)
  const C0 = '#4a5066', C1 = '#6e7690', C2 = '#9aa2b8', C3 = '#c8cedd', C4 = '#e4ecf4',
        SAND = '#b07a4c', CREAM = '#f2dfac', GOLD = '#f4c04e', GOLD2 = '#ffe58a',
        WATER = '#4aa3e0', WATER2 = '#8fd3f4', WHITE = '#ffffff';
  // quảng trường nhỏ ở các giao cầu ngoài khối (toạ độ giao của V46R.lines trong đảo; bán kính 68 / 110)
  const PLZ_AT = [
    [12200, 9297, PLZ_L], [10642, 9750, PLZ_L], [14504, 10434, PLZ_L], [13623, 11109, PLZ_L],
    [13411, 13522, PLZ_L], [11693, 15058, PLZ_L],
    [14162, 14338, PLZ_S], [13931, 12665, PLZ_S], [9306, 11946, PLZ_S], [10414, 12042, PLZ_S],
    [15743, 10539, PLZ_L], [10870, 10999, PLZ_S], [15038, 11589, PLZ_S], [8275, 11416, PLZ_L],
    [11448, 8258, PLZ_L], [15795, 13988, PLZ_S], [12158, 13992, PLZ_L], [12116, 15102, PLZ_S],
    [8410, 13739, PLZ_L], [11083, 9520, PLZ_S],
    [13730, 11026, PLZ_S], [13065, 11537, PLZ_S], [13137, 12460, PLZ_S], [13543, 13661, PLZ_S]
  ];
  const D = { on: true, applied: false, blocks: [], plazas: [], orig: [], oldCau: [], signHoles: [], stat: { hook: 0, ms: 0 } };
  try { window.V94D = D; } catch (e) {}
  function hash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ---- mở rộng khối + cầu + dựng lại lưới ô ----
  function rebuildGrid(){
    const C = V94.C || 96, g = new Map(), cau = V94.cau;
    for(let n = 0; n < cau.length; n++){ const s = cau[n], hw = s.hw;
      const gx0 = Math.floor((Math.min(s.x1, s.x2) - hw) / C), gx1 = Math.floor((Math.max(s.x1, s.x2) + hw) / C),
            gy0 = Math.floor((Math.min(s.y1, s.y2) - hw) / C), gy1 = Math.floor((Math.max(s.y1, s.y2) + hw) / C);
      for(let gx = gx0; gx <= gx1; gx++) for(let gy = gy0; gy <= gy1; gy++){ const k = gx + ',' + gy; let c = g.get(k); if(!c) g.set(k, c = []); c.push(n); }
    }
    V94.grid = g;
  }
  // tìm điểm đoạn cắt mép khối mới (để đặt chân cột cổng hai bên lối cầu)
  function segRect(s, r){
    const ax = s.x1, ay = s.y1, dx = s.x2 - ax, dy = s.y2 - ay;
    let t0 = 0, t1 = 1; const p = [-dx, dx, -dy, dy], q = [ax - r.x0, r.x1 - ax, ay - r.y0, r.y1 - ay];
    for(let i = 0; i < 4; i++){
      if(Math.abs(p[i]) < 1e-9){ if(q[i] < 0) return null; }
      else { const u = q[i] / p[i]; if(p[i] < 0){ if(u > t1) return null; if(u > t0) t0 = u; } else { if(u < t0) return null; if(u < t1) t1 = u; } }
    }
    if(t0 >= t1) return null;
    const out = [];
    if(t0 > 1e-4) out.push({ x: ax + t0 * dx, y: ay + t0 * dy });
    if(t1 < 1 - 1e-4) out.push({ x: ax + t1 * dx, y: ay + t1 * dy });
    return out;
  }
  function nearCau(cau, x, y, pad){
    for(const s of cau){
      const hw = s.hw + pad;
      if(x < Math.min(s.x1, s.x2) - hw || x > Math.max(s.x1, s.x2) + hw || y < Math.min(s.y1, s.y2) - hw || y > Math.max(s.y1, s.y2) + hw) continue;
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, d2 = dx * dx + dy * dy; let t = d2 ? ((x - s.x1) * dx + (y - s.y1) * dy) / d2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      if(Math.hypot(x - s.x1 - t * dx, y - s.y1 - t * dy) <= hw) return true;
    }
    return false;
  }
  function spaced(a, b, step, minLen){
    const len = b - a; if(len < minLen) return [];
    let n = Math.floor(len / step); if(n < 1) n = 1;
    const mid = (a + b) / 2, out = [];
    for(let i = 0; i < n; i++) out.push(q4(mid + (i - (n - 1) / 2) * step));
    return out;
  }
  function apply(fromDeco){
    if(D.applied) return true;
    if(!V94.ready && !(typeof v94Build === 'function' && v94Build())) return false;
    const khoi = V94.khoi, cau = V94.cau;
    D.orig = khoi.map(b => ({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }));
    D.oldCau = cau.map(s => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2, hw: s.hw, k: s.k }));
    // 1. mở rộng từng khối (giữ nguyên tham chiếu phần tử để v94Vach/v94Khoi dùng ngay)
    for(let i = 0; i < khoi.length; i++){
      const b = khoi[i], o = D.orig[i], ap = b.k === 'v83f' ? AP_V83 : AP_KHU;
      b.x0 = q4(o.x0 - ap); b.y0 = q4(o.y0 - ap); b.x1 = q4(o.x1 + ap); b.y1 = q4(o.y1 + ap);
      D.blocks.push({ b, ox0: o.x0, oy0: o.y0, ox1: o.x1, oy1: o.y1, ap, seed: hash(String(b.id || i)), piers: [], posts: [], gates: [] });
    }
    // 2. cầu rộng hơn
    for(const s of cau) s.hw = s.k === 'spoke' ? HW_SPOKE : HW_MAIN;
    // 3. quảng trường nhỏ: đoạn suy biến (điểm) trong V94.cau → mask tròn (lineCap round) + v94Cau/v94Walk tự nhận
    const realCau = cau.slice();
    for(const [x, y, r] of PLZ_AT){
      // đoạn ngắn 1px (Chrome không vẽ nét dài 0 dù lineCap round) → nét tròn bán kính r thành hình tròn
      const seg = { x1: x - 0.5, y1: y, x2: x + 0.5, y2: y, hw: r, k: 'plaza' };
      cau.push(seg); D.plazas.push({ x, y, r, seg, seed: hash(x + ':' + y) });
    }
    rebuildGrid();
    // 4. trang trí tĩnh: trụ góc, con tiêu cách đều 110, chân cột cổng tại lối cầu
    for(const k of D.blocks){
      const b = k.b, nx0 = b.x0, ny0 = b.y0, nx1 = b.x1, ny1 = b.y1;
      k.piers = [{ x: nx0, y: ny0 }, { x: nx1 - 26, y: ny0 }, { x: nx0, y: ny1 - 26 }, { x: nx1 - 26, y: ny1 - 26 }];
      const P = k.posts;
      for(const x of spaced(nx0 + 42, nx1 - 42, 110, PLZ_S)){ // cạnh trên / dưới
        const cx = x + 5;
        if(!nearCau(realCau, cx, ny0 + 5, 22)) P.push({ x, y: ny0 });
        if(!nearCau(realCau, cx, ny1 - 5, 22)) P.push({ x, y: ny1 - 10 });
      }
      for(const y of spaced(ny0 + 42, ny1 - 42, 110, PLZ_S)){ // cạnh trái / phải
        const cy = y + 5;
        if(!nearCau(realCau, nx0 + 5, cy, 22)) P.push({ x: nx0, y });
        if(!nearCau(realCau, nx1 - 5, cy, 22)) P.push({ x: nx1 - 10, y });
      }
      const G = k.gates;
      for(const s of realCau){
        if(Math.max(s.x1, s.x2) < nx0 || Math.min(s.x1, s.x2) > nx1 || Math.max(s.y1, s.y2) < ny0 || Math.min(s.y1, s.y2) > ny1) continue;
        const pts = segRect(s, { x0: nx0, y0: ny0, x1: nx1, y1: ny1 }); if(!pts) continue;
        for(const p of pts){
          const dL = Math.abs(p.x - nx0), dR = Math.abs(p.x - nx1), dT = Math.abs(p.y - ny0), dB = Math.abs(p.y - ny1);
          let nx = 0, ny = 0, corner;
          if(dL <= dR && dL <= dT && dL <= dB){ nx = 1; corner = Math.min(Math.abs(p.y - ny0), Math.abs(p.y - ny1)); }
          else if(dR <= dT && dR <= dB){ nx = -1; corner = Math.min(Math.abs(p.y - ny0), Math.abs(p.y - ny1)); }
          else if(dT <= dB){ ny = 1; corner = Math.min(Math.abs(p.x - nx0), Math.abs(p.x - nx1)); }
          else { ny = -1; corner = Math.min(Math.abs(p.x - nx0), Math.abs(p.x - nx1)); }
          if(corner < 42) continue;
          const tx = -ny, ty = nx, off = s.hw + 13, ix = p.x + nx * 13, iy = p.y + ny * 13;
          for(const sg of [-1, 1]){
            const cx = q4(ix + tx * off * sg), cy = q4(iy + ty * off * sg);
            if(G.some(g => Math.hypot(g.cx - cx, g.cy - cy) < 26)) continue;
            G.push({ cx, cy, x: cx - 8, y: cy - 8 });
          }
        }
      }
    }
    D.applied = true;
    if(fromDeco && typeof V46T === 'object' && V46T){ V46T.key = ''; }   // để nướng lại ô với khối mới
    return true;
  }
  // chỗ đi được theo bản CŨ (trước khi mở rộng) — giữ cây/bảng cũ đúng chỗ
  function oldWalk(x, y){
    const p = V94.pl; if(p && Math.hypot(x - p.x, y - p.y) <= p.r) return true;
    for(const o of D.orig) if(x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) return true;
    for(const s of D.oldCau){ const dx = s.x2 - s.x1, dy = s.y2 - s.y1, d2 = dx * dx + dy * dy; let t = d2 ? ((x - s.x1) * dx + (y - s.y1) * dy) / d2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      if(Math.hypot(x - s.x1 - t * dx, y - s.y1 - t * dy) <= s.hw) return true; }
    return false;
  }
  function plazaAt(x, y){ for(const p of D.plazas) if(Math.hypot(x - p.x, y - p.y) <= p.r + 2) return p; return null; }
  // lọc lại V46T.deco sau khi v94a lọc: bỏ cây/bụi/hoa nằm trong sân đá & diện tích mới; bảng tên (k=9) trong sân thì chừa lỗ
  function trimDeco(){
    if(!Array.isArray(V46T.deco)) return;
    const keep = [], holes = [], mc = document.createElement('canvas').getContext('2d');
    mc.font = "700 15px 'Be Vietnam Pro', Nunito, sans-serif";
    for(const t of V46T.deco){
      if(!oldWalk(t.x, t.y)) continue;
      const inPl = plazaAt(t.x, t.y);
      keep.push(t);
      if(t.k >= 9 && inPl){
        const nm = (V46.ZI && V46.ZI[t.z] && typeof R === 'object' && R[V46.ZI[t.z].id] && R[V46.ZI[t.z].id].name) || '';
        const w = Math.max(48, (nm ? mc.measureText(nm).width : 120) + 18);
        holes.push({ x: q4(t.x - w / 2 - 4), y: q4(t.y - 56), w: q4(w + 8), h: 64 });
      }
    }
    V46T.deco = keep; D.signHoles = holes;
  }

  // ---- vẽ nền nướng (hook.sau) ----
  const Dcv = { c: null };
  function scratch(w, h){ let c = Dcv.c; if(!c) c = Dcv.c = document.createElement('canvas'); if(c.width !== w || c.height !== h){ c.width = w; c.height = h; } return c; }
  function dApron(sg, k, x0, y0, x1, y1, lod){
    const b = k.b, nx0 = b.x0, ny0 = b.y0, nx1 = b.x1, ny1 = b.y1, ox0 = k.ox0, oy0 = k.oy0, ox1 = k.ox1, oy1 = k.oy1;
    const nw = nx1 - nx0, nh = ny1 - ny0, ow = ox1 - ox0, oh = oy1 - oy0;
    sg.save();
    sg.beginPath(); v94RR(sg, nx0, ny0, nw, nh, 24); v94RR(sg, ox0, oy0, ow, oh, 24);
    sg.clip('evenodd');
    sg.fillStyle = C3; sg.fillRect(nx0, ny0, nw, nh);
    if(lod >= 2){
      // lod 2 (tầm xa): chỉ mảng lớn — gờ tối ngoài + dải kem sát khối
      sg.fillStyle = C0; sg.fillRect(nx0, ny0, nw, 6); sg.fillRect(nx0, ny1 - 6, nw, 6); sg.fillRect(nx0, ny0, 6, nh); sg.fillRect(nx1 - 6, ny0, 6, nh);
      sg.fillStyle = CREAM;
      sg.fillRect(ox0 - 14, oy0 - 14, ow + 28, 14); sg.fillRect(ox0 - 14, oy1, ow + 28, 14);
      sg.fillRect(ox0 - 14, oy0, 14, oh); sg.fillRect(ox1, oy0, 14, oh);
      sg.restore(); return;
    }
    // phiến lát 16px: nền sáng C3, ~38,2% phiến C2 theo chấm Bayer 4×4, mạch vữa C1 1px
    const bx0 = Math.floor(nx0 / 16) * 16, by0 = Math.floor(ny0 / 16) * 16;
    sg.fillStyle = C2;
    for(let gy = by0; gy < ny1; gy += 16){ const iy = ((gy / 16) | 0) & 3;
      for(let gx = bx0; gx < nx1; gx += 16){ const ix = ((gx / 16) | 0) & 3; if(BAYER[(iy << 2) | ix] < 6) sg.fillRect(gx, gy, 16, 16); } }
    sg.fillStyle = C1;
    for(let gx = Math.ceil(nx0 / 16) * 16; gx < nx1; gx += 16) sg.fillRect(gx, ny0, 1, nh);
    for(let gy = Math.ceil(ny0 / 16) * 16; gy < ny1; gy += 16) sg.fillRect(nx0, gy, nw, 1);
    // dải kem trong 12px quanh khối cũ: kem 8px + chỉ nâu 1px hai bên + mép tối 2px sát khối
    sg.fillStyle = CREAM;
    sg.fillRect(ox0 - 12, oy0 - 12, ow + 24, 12); sg.fillRect(ox0 - 12, oy1, ow + 24, 12);
    sg.fillRect(ox0 - 12, oy0, 12, oh); sg.fillRect(ox1, oy0, 12, oh);
    sg.fillStyle = C2;
    sg.fillRect(ox0 - 12, oy0 - 12, ow + 24, 2); sg.fillRect(ox0 - 12, oy1 + 10, ow + 24, 2);
    sg.fillRect(ox0 - 12, oy0 - 10, 2, oh + 20); sg.fillRect(ox1 + 10, oy0 - 10, 2, oh + 20);
    sg.fillStyle = SAND;
    sg.fillRect(ox0 - 10, oy0 - 7, ow + 20, 1); sg.fillRect(ox0 - 10, oy1 + 6, ow + 20, 1);
    sg.fillRect(ox0 - 7, oy0 - 10, 1, oh + 20); sg.fillRect(ox1 + 6, oy0 - 10, 1, oh + 20);
    sg.fillStyle = C0;
    sg.fillRect(ox0 - 2, oy0 - 2, ow + 4, 2); sg.fillRect(ox0 - 2, oy1, ow + 4, 2);
    sg.fillRect(ox0 - 2, oy0, 2, oh); sg.fillRect(ox1, oy0, 2, oh);
    // gạch vàng chạm trên dải kem cách đều 68
    for(const x of spaced(ox0 + 16, ox1 - 16, PLZ_S, 68)){
      if(x > x0 - 4 && x < x1 + 4){ sg.fillStyle = GOLD; sg.fillRect(x - 2, oy0 - 8, 4, 4); sg.fillRect(x - 2, oy1 + 4, 4, 4); }
    }
    for(const y of spaced(oy0 + 16, oy1 - 16, PLZ_S, 68)){
      if(y > y0 - 4 && y < y1 + 4){ sg.fillStyle = GOLD; sg.fillRect(ox0 - 8, y - 2, 4, 4); sg.fillRect(ox1 + 4, y - 2, 4, 4); }
    }
    // gờ đá ngoài 10px: sáng C4 ở giữa, tối C0 3px ngoài cùng, xám C2 2px phía trong
    sg.fillStyle = C4;
    sg.fillRect(nx0, ny0, nw, 10); sg.fillRect(nx0, ny1 - 10, nw, 10);
    sg.fillRect(nx0, ny0 + 10, 10, nh - 20); sg.fillRect(nx1 - 10, ny0 + 10, 10, nh - 20);
    sg.fillStyle = C0;
    sg.fillRect(nx0, ny0, nw, 3); sg.fillRect(nx0, ny1 - 3, nw, 3); sg.fillRect(nx0, ny0, 3, nh); sg.fillRect(nx1 - 3, ny0, 3, nh);
    sg.fillStyle = C2;
    sg.fillRect(nx0, ny0 + 8, nw, 2); sg.fillRect(nx0, ny1 - 10, nw, 2); sg.fillRect(nx0 + 8, ny0, 2, nh); sg.fillRect(nx1 - 10, ny0, 2, nh);
    // trụ góc 26×26 (bị cắt tròn theo mép khối r=24)
    for(const pt of k.piers){
      if(pt.x + 26 < x0 || pt.x > x1 || pt.y + 26 < y0 || pt.y > y1) continue;
      sg.fillStyle = C0; sg.fillRect(pt.x, pt.y, 26, 26);
      sg.fillStyle = C3; sg.fillRect(pt.x + 2, pt.y + 2, 22, 22);
      sg.fillStyle = C4; sg.fillRect(pt.x + 5, pt.y + 5, 16, 16);
      sg.fillStyle = C2; sg.fillRect(pt.x + 5, pt.y + 17, 16, 4);
      sg.fillStyle = SAND; sg.fillRect(pt.x + 9, pt.y + 9, 8, 8);
      sg.fillStyle = GOLD; sg.fillRect(pt.x + 10, pt.y + 10, 6, 6);
      if(lod === 0){ sg.fillStyle = GOLD2; sg.fillRect(pt.x + 10, pt.y + 10, 3, 3); }
    }
    // chân cột cổng 16×16 hai bên lối cầu vào khối
    for(const g of k.gates){
      if(g.x + 16 < x0 || g.x > x1 || g.y + 16 < y0 || g.y > y1) continue;
      sg.fillStyle = C0; sg.fillRect(g.x, g.y, 16, 16);
      sg.fillStyle = C3; sg.fillRect(g.x + 2, g.y + 2, 12, 12);
      sg.fillStyle = C4; sg.fillRect(g.x + 4, g.y + 4, 8, 8);
      sg.fillStyle = GOLD; sg.fillRect(g.x + 6, g.y + 6, 4, 4);
    }
    // con tiêu/đèn đá 10×10 dọc gờ ngoài, cách đều 110
    for(const p of k.posts){
      if(p.x + 10 < x0 || p.x > x1 || p.y + 10 < y0 || p.y > y1) continue;
      sg.fillStyle = C0; sg.fillRect(p.x, p.y, 10, 10);
      sg.fillStyle = C4; sg.fillRect(p.x + 2, p.y + 2, 6, 6);
      if(lod === 0){ sg.fillStyle = GOLD; sg.fillRect(p.x + 3, p.y + 3, 4, 4); }
    }
    sg.restore();
  }
  function dPlaza(sg, p, lod){
    const x = p.x, y = p.y, r = p.r, m = Math.round(r / PHI / PHI);          // huy hiệu giữa: 42 / 26
    sg.fillStyle = C3; sg.beginPath(); sg.arc(x, y, r, 0, TAU); sg.fill();
    if(lod >= 2){
      sg.strokeStyle = C0; sg.lineWidth = 8; sg.beginPath(); sg.arc(x, y, r - 4, 0, TAU); sg.stroke();
      sg.fillStyle = C2; sg.beginPath(); sg.arc(x, y, m, 0, TAU); sg.fill();
      sg.fillStyle = WATER; sg.beginPath(); sg.arc(x, y, Math.round(m / PHI), 0, TAU); sg.fill();
      return;
    }
    const inner = m + 13, outer = r - 12, n = 12, step = TAU / n;
    if(lod === 0){
      // 12 múi lát xen kẽ (6 múi C2) + mạch tỏa + rãnh đồng tâm
      sg.fillStyle = C2;
      for(let i = 0; i < n; i += 2){
        const a0 = i * step, a1 = a0 + step;
        sg.beginPath();
        sg.moveTo(x + Math.cos(a0) * inner, y + Math.sin(a0) * inner);
        sg.lineTo(x + Math.cos(a0) * outer, y + Math.sin(a0) * outer);
        sg.arc(x, y, outer, a0, a1);
        sg.lineTo(x + Math.cos(a1) * inner, y + Math.sin(a1) * inner);
        sg.arc(x, y, inner, a1, a0, true);
        sg.closePath(); sg.fill();
      }
      sg.strokeStyle = C1; sg.lineWidth = 1; sg.beginPath();
      for(let i = 0; i < n; i++){ const a = i * step; sg.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner); sg.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer); }
      sg.stroke();
      sg.strokeStyle = C1; sg.lineWidth = 2; sg.beginPath(); sg.arc(x, y, (inner + outer) / 2, 0, TAU); sg.stroke();
    }
    // dải kem quanh huy hiệu + chỉ nâu hai mép
    sg.strokeStyle = CREAM; sg.lineWidth = 8; sg.beginPath(); sg.arc(x, y, m + 9, 0, TAU); sg.stroke();
    sg.strokeStyle = SAND; sg.lineWidth = 1; sg.beginPath(); sg.arc(x, y, m + 5, 0, TAU); sg.stroke();
    sg.beginPath(); sg.arc(x, y, m + 13, 0, TAU); sg.stroke();
    // gờ đá ngoài 3 lớp: tối · sáng · xám
    sg.strokeStyle = C0; sg.lineWidth = 4; sg.beginPath(); sg.arc(x, y, r - 2, 0, TAU); sg.stroke();
    sg.strokeStyle = C4; sg.lineWidth = 4; sg.beginPath(); sg.arc(x, y, r - 7, 0, TAU); sg.stroke();
    sg.strokeStyle = C2; sg.lineWidth = 2; sg.beginPath(); sg.arc(x, y, r - 11, 0, TAU); sg.stroke();
    // huy hiệu giữa + sao vàng 8 cánh (lod 0)
    sg.fillStyle = C2; sg.beginPath(); sg.arc(x, y, m, 0, TAU); sg.fill();
    sg.strokeStyle = C0; sg.lineWidth = 3; sg.beginPath(); sg.arc(x, y, m - 1.5, 0, TAU); sg.stroke();
    if(lod === 0){
      const ro = Math.round(m * 0.86), ri = Math.round(m * 0.42);
      sg.fillStyle = GOLD; sg.beginPath();
      for(let i = 0; i < 16; i++){ const a = i * Math.PI / 8 - Math.PI / 2, rr = i & 1 ? ri : ro; if(!i) sg.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else sg.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      sg.closePath(); sg.fill();
      sg.fillStyle = GOLD2; sg.beginPath(); sg.arc(x, y, Math.round(ri * 0.7), 0, TAU); sg.fill();
    }
    // đài phun nước giữa: bóng chấm Bayer lệch xuống-phải, thành đá, nước, giọt sáng
    const f = Math.round(r / PHI / PHI / PHI);                                 // 26 / 16
    if(lod === 0){
      sg.fillStyle = C1;
      for(let dx = -f; dx <= f; dx += 4) for(let dy = -f; dy <= f; dy += 4){
        if((((dx / 4) + (dy / 4)) & 1)) continue; if(dx * dx + dy * dy <= f * f) sg.fillRect(x + dx + 4, y + dy + 4, 4, 4);
      }
    }
    sg.fillStyle = C3; sg.beginPath(); sg.arc(x, y, f, 0, TAU); sg.fill();
    sg.strokeStyle = C0; sg.lineWidth = 3; sg.beginPath(); sg.arc(x, y, f - 1.5, 0, TAU); sg.stroke();
    sg.fillStyle = WATER; sg.beginPath(); sg.arc(x, y, Math.max(4, f - 6), 0, TAU); sg.fill();
    if(lod === 0){
      sg.fillStyle = WATER2; sg.beginPath(); sg.arc(x - 3, y - 3, Math.max(2, (f - 6) * 0.45), 0, TAU); sg.fill();
      sg.fillStyle = C4; sg.fillRect(x - 2, y - 2, 4, 4);
      sg.fillStyle = WHITE; sg.fillRect(x - 1, y - 1, 2, 2);
    } else {
      sg.fillStyle = WATER2; sg.beginPath(); sg.arc(x, y, Math.max(3, (f - 6) * 0.4), 0, TAU); sg.fill();
    }
  }
  function v94dPaint(g, x0, y0, w, h, lod){
    const t = performance.now();
    if(!D.applied && !apply(false)) return;
    const x1 = x0 + w, y1 = y0 + h;
    let any = false;
    for(const k of D.blocks){ const b = k.b; if(b.x1 < x0 - 2 || b.x0 > x1 + 2 || b.y1 < y0 - 2 || b.y0 > y1 + 2) continue; any = true; break; }
    if(!any) for(const p of D.plazas){ if(p.x + p.r < x0 - 2 || p.x - p.r > x1 + 2 || p.y + p.r < y0 - 2 || p.y - p.r > y1 + 2) continue; any = true; break; }
    if(!any) return;
    const cv = g.canvas, sc = scratch(cv.width, cv.height), sg = sc.getContext('2d'), T = g.getTransform();
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, sc.width, sc.height); sg.setTransform(T);
    for(const k of D.blocks){ const b = k.b; if(b.x1 < x0 - 2 || b.x0 > x1 + 2 || b.y1 < y0 - 2 || b.y0 > y1 + 2) continue; dApron(sg, k, x0, y0, x1, y1, lod); }
    for(const p of D.plazas){ if(p.x + p.r < x0 - 2 || p.x - p.r > x1 + 2 || p.y + p.r < y0 - 2 || p.y - p.r > y1 + 2) continue; dPlaza(sg, p, lod); }
    // cắt bỏ mọi khối cũ + quảng trường giữa đảo + lỗ chừa bảng tên: không bao giờ che ô đất/bảng cũ
    sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = '#000'; sg.beginPath();
    for(const k of D.blocks){ if(k.ox1 < x0 || k.ox0 > x1 || k.oy1 < y0 || k.oy0 > y1) continue; v94RR(sg, k.ox0, k.oy0, k.ox1 - k.ox0, k.oy1 - k.oy0, 24); }
    const P = V94.pl; if(P && P.x + P.r > x0 && P.x - P.r < x1 && P.y + P.r > y0 && P.y - P.r < y1){ sg.moveTo(P.x + P.r, P.y); sg.arc(P.x, P.y, P.r, 0, TAU); }
    sg.fill();
    for(const hl of D.signHoles){ if(hl.x + hl.w < x0 || hl.x > x1 || hl.y + hl.h < y0 || hl.y > y1) continue; sg.fillRect(hl.x, hl.y, hl.w, hl.h); }
    sg.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sc, 0, 0); g.restore();
    D.stat.hook++; D.stat.ms += performance.now() - t;
  }

  // ---- móc vào game (chỉ khi V94.on) ----
  V94.hook.sau.push(v94dPaint);
  D.apply = apply; D.trimDeco = trimDeco; D.oldWalk = oldWalk;
  if(typeof v46Deco === 'function'){
    const d1 = v46Deco;
    v46Deco = function(){
      d1();
      if(apply(true)) trimDeco();
    };
  }
})();
