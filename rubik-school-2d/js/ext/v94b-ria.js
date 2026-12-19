// v94b · RÌA KHỐI NỔI: lan can/trụ đá, cột đèn, ánh sáng điểm ấm, cầu ván + lan can + vòm đá ở mối nối.
// Đề: E:/CLAUDE CODE/antigravity-viec/viec/20261218-2330-thi-cong-v94b-ria.md
// Chỉ thêm lớp vẽ NƯỚNG (V94.hook.sau), dữ liệu lấy từ V94.khoi / V94.cau, màu chỉ lấy từ V90.BANG.
// Không sửa v94a; mọi thứ tắt theo V94.on. Không blur, không gradient, dither Bayer 4×4.
const V94B = { on: typeof V94 === 'object' && V94.on === true, PHI: 1.61803, ready: false,
  r: { tau: 24, d: 4, post: 8, endp: 10, pier: 14, lamp: 68, lampStep: 178, pShort: 68, pLong: 110,
       bwMin: 16, bwMax: 21, plank: 10, rail: 5, dither: 4, glow: [26, 42, 68] }, b: [], runs: [], piers: [], lights: [], stat: { ps: 0 } };

(function(){
  if(!V94B.on) return;
  const R = V94B.r, BAY = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  const CG = i => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) || '#000000';
  const bay = (x, y) => BAY[((y >> 2) & 3) * 4 + ((x >> 2) & 3)];
  // bảng màu (chỉ số trong V90.BANG)
  const P = { ink: 0, stoneD: 15, stoneM: 16, stoneL: 17, stoneH: 18, stoneW: 19,
    woodD: 8, woodM: 9, wood: 10, woodL: 11, sand: 12, sandL: 14, warm: 38, sun1: 27, sun2: 26, sun3: 25 };

  // ---------- chỉ mục không gian ----------
  let blkH = null, segH = null;
  const hk = (cx, cy) => cx + ',' + cy;
  function addHash(map, cell, x0, y0, x1, y1, v){
    const a = Math.floor(x0 / cell), b = Math.floor(x1 / cell), c = Math.floor(y0 / cell), d = Math.floor(y1 / cell);
    for(let gx = a; gx <= b; gx++) for(let gy = c; gy <= d; gy++){ const k = hk(gx, gy); let L = map.get(k); if(!L) map.set(k, L = []); L.push(v); }
  }
  function blkAt(x, y, pad){
    pad = pad || 0; const L = blkH && blkH.get(hk(Math.floor(x / 128), Math.floor(y / 128))); if(!L) return null;
    for(const b of L) if(x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad) return b;
    return null;
  }
  // khối có bo góc bán kính R.tau (v94RR); tránh vẽ đè ra trời ở góc bo
  function inRound(b, x, y, r){
    const qx = x < b.x0 + r ? b.x0 + r - x : x > b.x1 - r ? x - (b.x1 - r) : 0;
    const qy = y < b.y0 + r ? b.y0 + r - y : y > b.y1 - r ? y - (b.y1 - r) : 0;
    return qx * qx + qy * qy <= r * r;
  }
  function nearCau(x, y, e){
    if(!segH) return false; const L = segH.get(hk(Math.floor(x / 192), Math.floor(y / 192))); if(!L) return false;
    for(const s of L){ const dx = s.x2 - s.x1, dy = s.y2 - s.y1, d2 = dx*dx + dy*dy; let t = d2 ? ((x - s.x1)*dx + (y - s.y1)*dy) / d2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      if(Math.hypot(x - s.x1 - t*dx, y - s.y1 - t*dy) <= s.hw + e) return true; }
    return false;
  }
  const decoH = new Map();
  function nearDeco(x, y, r){
    for(let gx = Math.floor((x - r) / 64); gx <= Math.floor((x + r) / 64); gx++) for(let gy = Math.floor((y - r) / 64); gy <= Math.floor((y + r) / 64); gy++){
      const L = decoH.get(hk(gx, gy)); if(!L) continue;
      for(const t of L) if(Math.abs(t[0] - x) <= r && Math.abs(t[1] - y) <= r) return true;
    }
    return false;
  }
  function build(){
    if(V94B.ready || !V94.ready) return V94B.ready;
    const t0 = performance.now();
    blkH = new Map(); segH = new Map(); decoH.clear();
    V94.khoi.forEach(b => addHash(blkH, 128, b.x0 - 1, b.y0 - 1, b.x1 + 1, b.y1 + 1, b));
    V94.cau.forEach(s => addHash(segH, 192, Math.min(s.x1, s.x2) - s.hw - 40, Math.min(s.y1, s.y2) - s.hw - 40, Math.max(s.x1, s.x2) + s.hw + 40, Math.max(s.y1, s.y2) + s.hw + 40, s));
    try { if(typeof V46T === 'object' && V46T.deco) for(const t of V46T.deco){ const p = [t.x, t.y]; addHash(decoH, 64, t.x - 1, t.y - 1, t.x + 1, t.y + 1, p); } } catch(e){}

    // ---------- 1. rìa khối: lan can + trụ + cột đèn ----------
    for(const b of V94.khoi){
      const bd = { id: b.id, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, runs: [], posts: [], piers: [] };
      const x0 = b.x0, y0 = b.y0, x1 = b.x1, y1 = b.y1, d = R.d, rr = R.tau, step = 4;
      // 4 góc: trụ lớn
      for(const [cx, cy, ox, oy] of [[x0 + 15, y0 + 15, -1, -1], [x1 - 15, y0 + 15, 1, -1], [x0 + 15, y1 - 15, -1, 1], [x1 - 15, y1 - 15, 1, 1]]){
        const px = cx + ox * 16, py = cy + oy * 16;
        if(!blkAt(px, py, 0) && !nearCau(px, py, 3)) bd.piers.push({ x: cx, y: cy, s: R.pier });
      }
      const sides = [
        { h: 1, a: x0 + rr, b: x1 - rr, c: y0 + d, ox: 0, oy: -1 },   // trên
        { h: 1, a: x0 + rr, b: x1 - rr, c: y1 - d, ox: 0, oy: 1 },    // dưới
        { h: 0, a: y0 + rr, b: y1 - rr, c: x0 + d, ox: -1, oy: 0 },   // trái
        { h: 0, a: y0 + rr, b: y1 - rr, c: x1 - d, ox: 1, oy: 0 }     // phải
      ];
      for(const sd of sides){
        if(sd.b - sd.a < 24) continue;
        const n = Math.floor((sd.b - sd.a) / step); let st = -1;
        for(let i = 0; i <= n + 1; i++){
          let open = false; const u = i <= n ? sd.a + i * step : sd.b;
          if(i <= n){
            const x = sd.h ? u : sd.c, y = sd.h ? sd.c : u;
            const px = x + sd.ox * 12, py = y + sd.oy * 12;
            open = !blkAt(px, py, 0) && !nearCau(px, py, 10) && !nearDeco(x, y, 12);
          }
          if(open && st < 0) st = i;
          if(!open && st >= 0){
            const a = sd.a + st * step, bb = sd.a + (i - 1) * step + (i > n ? sd.b - (sd.a + n * step) : 0);
            st = -1; if(bb - a < 16) continue;
            const run = { h: sd.h, a, b: bb, c: sd.c, ox: sd.ox, oy: sd.oy, len: bb - a };
            bd.runs.push(run);
            // trụ chính cách nhau 68 (cạnh ngắn) hoặc 110 (cạnh dài); hai đầu có trụ chặn
            const S = run.len >= 420 ? R.pLong : R.pShort, cnt = Math.floor(run.len / S), rem = run.len - cnt * S;
            const pt = (u) => ({ x: sd.h ? u : sd.c, y: sd.h ? sd.c : u });
            if(!nearDeco(pt(a).x, pt(a).y, 9)) bd.posts.push(Object.assign(pt(a), { s: R.endp }));
            if(!nearDeco(pt(bb).x, pt(bb).y, 9)) bd.posts.push(Object.assign(pt(bb), { s: R.endp }));
            // trụ giữa cách đúng S, căn giữa đoạn (không đặt trụ ra ngoài đoạn ngắn)
            for(let k = 0; k < cnt; k++){ const u = a + rem / 2 + (k + 0.5) * S, p = pt(u); if(nearDeco(p.x, p.y, 9)) continue; bd.posts.push(Object.assign(p, { s: R.post })); }
            // cột đèn mỗi 178 px, ánh sáng hắt vào phía trong khối
            for(let u = a + 89; u <= bb - 20; u += R.lampStep){ const p = pt(u); if(nearDeco(p.x, p.y, 18)) continue; bd.posts.push(Object.assign(p, { s: R.endp, lamp: 1 }));
              const L = { x: p.x, y: p.y, ix: -sd.ox, iy: -sd.oy, b, lod: 0 }; V94B.lights.push(L); bd.lights = bd.lights || []; bd.lights.push(L); }
          }
        }
      }
      V94B.b.push(bd);
    }

    // ---------- 2. cầu: đoạn ngoài khối (trên trời) → ván + lan can + vòm đá ở mối nối ----------
    const inRectT = (ax, ay, dx, dy, b) => {
      let t0 = 0, t1 = 1, ta, tb;
      if(Math.abs(dx) < 1e-9){ if(ax < b.x0 || ax > b.x1) return null; }
      else { ta = (b.x0 - ax) / dx; tb = (b.x1 - ax) / dx; if(ta > tb){ const q = ta; ta = tb; tb = q; } if(ta > t0) t0 = ta; if(tb < t1) t1 = tb; if(t0 >= t1) return null; }
      if(Math.abs(dy) < 1e-9){ if(ay < b.y0 || ay > b.y1) return null; }
      else { ta = (b.y0 - ay) / dy; tb = (b.y1 - ay) / dy; if(ta > tb){ const q = ta; ta = tb; tb = q; } if(ta > t0) t0 = ta; if(tb < t1) t1 = tb; if(t0 >= t1) return null; }
      return [t0, t1];
    };
    for(const s of V94.cau){
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy); if(len < 8) continue;
      const tx = dx / len, ty = dy / len, bw = Math.max(R.bwMin, Math.min(R.bwMax, s.hw));
      // các khoảng bị khối che
      const ints = [], seen = new Set();
      const bx0 = Math.min(s.x1, s.x2), bx1 = Math.max(s.x1, s.x2), by0 = Math.min(s.y1, s.y2), by1 = Math.max(s.y1, s.y2);
      for(let gx = Math.floor(bx0 / 128); gx <= Math.floor(bx1 / 128); gx++) for(let gy = Math.floor(by0 / 128); gy <= Math.floor(by1 / 128); gy++){
        const L = blkH.get(hk(gx, gy)); if(!L) continue;
        for(const b of L){ if(seen.has(b)) continue; seen.add(b); const iv = inRectT(s.x1, s.y1, dx, dy, b); if(iv) ints.push(iv); }
      }
      ints.sort((p, q) => p[0] - q[0]);
      const merged = []; for(const iv of ints){ const last = merged[merged.length - 1]; if(last && iv[0] <= last[1] + 1e-6){ if(iv[1] > last[1]) last[1] = iv[1]; } else merged.push(iv.slice()); }
      const sky = []; let cur = 0; for(const iv of merged){ if(iv[0] - cur > 1e-6) sky.push([cur, iv[0]]); cur = Math.max(cur, iv[1]); } if(cur < 1 - 1e-6) sky.push([cur, 1]);
      for(const [a, b] of sky){
        const Ls = (b - a) * len; if(Ls < 6) continue;
        const px = s.x1 + dx * a, py = s.y1 + dy * a, qx = s.x1 + dx * b, qy = s.y1 + dy * b;
        const j0 = inBlockPt(px - tx * 4, py - ty * 4), j1 = inBlockPt(qx + tx * 4, qy + ty * 4);
        const run = { x: px, y: py, ang: Math.atan2(ty, tx), len: Ls, bw, j0, j1, bbox: null };
        const pad = bw + 22; run.bbox = [Math.min(px, qx) - pad, Math.min(py, qy) - pad, Math.max(px, qx) + pad, Math.max(py, qy) + pad];
        V94B.runs.push(run);
        if(j0) V94B.piers.push({ x: px, y: py, ang: Math.atan2(ty, tx), bw });
        if(j1) V94B.piers.push({ x: qx, y: qy, ang: Math.atan2(-ty, -tx), bw });
      }
    }
    V94B.ready = true; V94B.stat.build = Math.round(performance.now() - t0);
    return true;
  }
  function inBlockPt(x, y){ return !!blkAt(x, y, 0); }

  // ---------- 3. vẽ ----------
  function glow(g, L, lod){
    const b = L.b, cx = L.x + L.ix * 8, cy = L.y + L.iy * 8, D = R.dither, Rr = R.glow[2];
    const x0 = Math.max(b.x0 + 2, cx - Rr), x1 = Math.min(b.x1 - 2, cx + Rr), y0 = Math.max(b.y0 + 2, cy - Rr), y1 = Math.min(b.y1 - 2, cy + Rr);
    if(x1 <= x0 || y1 <= y0) return;
    const gx0 = Math.floor(x0 / D) * D, gy0 = Math.floor(y0 / D) * D, r1 = R.glow[0], r2 = R.glow[1];
    // vòng chấm dither 3 bậc (trong ấm sáng → giữa vàng → ngoài cam), chỉ vẽ điểm nằm trong khối
    for(let gy = gy0; gy < y1; gy += D) for(let gx = gx0; gx < x1; gx += D){
      const mx = gx + D / 2, my = gy + D / 2; if(mx < x0 || mx > x1 || my < y0 || my > y1) continue;
      if(!inRound(b, mx, my, R.tau)) continue;
      const dd = Math.hypot(mx - cx, my - cy); if(dd > Rr) continue;
      const bv = bay(gx, gy); let idx = -1, dens = 0;
      if(dd <= r1){ idx = P.warm; dens = lod ? 11 : 12; }
      else if(dd <= r2){ idx = P.sun1; dens = lod ? 7 : 8; }
      else if(!lod){ idx = P.sun2; dens = 4; }
      if(idx < 0 || bv >= dens) continue;
      g.fillStyle = CG(idx); g.fillRect(gx, gy, D - 1, D - 1);
    }
    if(lod) return;
    // bóng tối nhẹ phía đối diện (bên ngoài khoảng hở của cột đèn): chấm dither thưa
    const sx = L.x - L.ix * 10, sy = L.y - L.iy * 10, sr = 26, sr0 = 12;
    const s0x = Math.max(b.x0 + 2, sx - sr), s1x = Math.min(b.x1 - 2, sx + sr), s0y = Math.max(b.y0 + 2, sy - sr), s1y = Math.min(b.y1 - 2, sy + sr);
    for(let gy = Math.floor(s0y / D) * D; gy < s1y; gy += D) for(let gx = Math.floor(s0x / D) * D; gx < s1x; gx += D){
      const mx = gx + D / 2, my = gy + D / 2, dd = Math.hypot(mx - sx, my - sy); if(dd < sr0 || dd > sr || bay(gx + 2, gy) >= 5) continue;
      if(mx < s0x || mx > s1x || my < s0y || my > s1y) continue;
      if(!inRound(b, mx, my, R.tau)) continue;
      if(Math.hypot(mx - cx, my - cy) <= r1 + 4) continue; // không chấm tối đè lên lõi sáng ấm
      g.fillStyle = CG(P.stoneD); g.fillRect(gx, gy, D - 1, D - 1);
    }
  }
  function railRun(g, r, lod){
    const T = lod ? 3 : 5, hl = lod ? 1 : 2, ml = 1;
    if(r.h){
      const y = r.c - (T >> 1), x0 = r.a - 1, w = r.b - r.a + 2;
      g.fillStyle = CG(P.stoneD); g.fillRect(x0 - 1, y - 1, w + 2, T + 2);
      g.fillStyle = CG(P.stoneH); g.fillRect(x0, y, w, hl);
      g.fillStyle = CG(P.stoneL); g.fillRect(x0, y + hl, w, ml);
      g.fillStyle = CG(P.stoneM); g.fillRect(x0, y + hl + ml, w, T - hl - ml);
      if(!lod && w > 26){ g.fillStyle = CG(P.stoneD); g.fillRect(r.a + 8, y, 2, T); g.fillRect(r.b - 10, y, 2, T); }
    } else {
      const x = r.c - (T >> 1), y0 = r.a - 1, h = r.b - r.a + 2;
      g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y0 - 1, T + 2, h + 2);
      g.fillStyle = CG(P.stoneH); g.fillRect(x, y0, hl, h);
      g.fillStyle = CG(P.stoneL); g.fillRect(x + hl, y0, ml, h);
      g.fillStyle = CG(P.stoneM); g.fillRect(x + hl + ml, y0, T - hl - ml, h);
      if(!lod && h > 26){ g.fillStyle = CG(P.stoneD); g.fillRect(x, r.a + 8, T, 2); g.fillRect(x, r.b - 10, T, 2); }
    }
    if(lod) return;
    // con tiện nhỏ giữa các trụ (chấm đá sáng mỗi 16 px)
    const pt = u => r.h ? [u, r.c] : [r.c, u];
    for(let u = r.a + 8; u <= r.b - 8; u += 16){
      const p = pt(u);
      if(nearP(p[0], p[1], 7)) continue;
      g.fillStyle = CG(P.stoneM); g.fillRect(Math.round(p[0]) - 2, Math.round(p[1]) - 2, 4, 4);
      g.fillStyle = CG(P.stoneW); g.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 2, 2, 2);
    }
  }
  function nearP(x, y, r){ for(const p of curPosts){ if(Math.abs(p.x - x) <= r && Math.abs(p.y - y) <= r) return true; } return false; }
  let curPosts = [];
  function post(g, p, lod){
    const s = p.s, x = Math.round(p.x - s / 2), y = Math.round(p.y - s / 2);
    if(p.lamp){
      // cột đèn: bệ đá + lồng đèn vàng ấm
      g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
      g.fillStyle = CG(P.stoneL); g.fillRect(x, y, s, s);
      g.fillStyle = CG(P.stoneH); g.fillRect(x, y, s, 2);
      const cx = Math.round(p.x), cy = Math.round(p.y);
      g.fillStyle = CG(P.woodD); g.fillRect(cx - 4, cy - 4, 8, 8);
      g.fillStyle = CG(P.warm); g.fillRect(cx - 3, cy - 3, 6, 6);
      g.fillStyle = CG(P.sun1); g.fillRect(cx - 3, cy + 1, 6, 2);
      g.fillStyle = CG(P.sandL); g.fillRect(cx - 2, cy - 2, 2, 2);
      if(!lod){ g.fillStyle = CG(P.woodM); g.fillRect(cx - 4, cy - 4, 2, 2); g.fillRect(cx + 2, cy - 4, 2, 2); g.fillRect(cx - 4, cy + 2, 2, 2); g.fillRect(cx + 2, cy + 2, 2, 2); }
      return;
    }
    g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
    g.fillStyle = CG(P.stoneL); g.fillRect(x, y, s, s);
    g.fillStyle = CG(P.stoneH); g.fillRect(x, y, s, 2); g.fillRect(x, y, 2, s);
    g.fillStyle = CG(P.stoneM); g.fillRect(x + 2, y + s - 2, s - 2, 2); g.fillRect(x + s - 2, y + 2, 2, s - 2);
    if(!lod){ g.fillStyle = CG(P.stoneW); g.fillRect(x + 2, y + 2, Math.max(2, s - 4), Math.max(2, s - 4)); g.fillStyle = CG(P.stoneL); g.fillRect(x + 3, y + 3, Math.max(1, s - 6), Math.max(1, s - 6)); }
    // bóng đổ pixel về dưới-phải
    if(!lod){ g.fillStyle = CG(P.stoneD); for(let i = 0; i < 2; i++) for(let j = 0; j < 2; j++) if(bay(x + s + i * 4, y + s + j * 4) < 7) g.fillRect(x + s + i * 4, y + s + j * 4, 2, 2); }
  }
  function pier(g, q, lod){
    const s = q.s, x = Math.round(q.x - s / 2), y = Math.round(q.y - s / 2);
    // bóng dither dưới chân trụ lớn
    if(!lod){ g.fillStyle = CG(P.stoneD); for(let i = 0; i < 3; i++) for(let j = 0; j < 2; j++){ const gx = x + s - 4 + i * 4, gy = y + s - 2 + j * 4; if(bay(gx, gy) < 6) g.fillRect(gx, gy, 3, 3); } }
    g.fillStyle = CG(P.stoneD); g.fillRect(x - 1, y - 1, s + 2, s + 2);
    g.fillStyle = CG(P.stoneL); g.fillRect(x, y, s, s);
    g.fillStyle = CG(P.stoneH); g.fillRect(x, y, s, 3); g.fillRect(x, y, 3, s);
    g.fillStyle = CG(P.stoneM); g.fillRect(x + 3, y + s - 3, s - 3, 3); g.fillRect(x + s - 3, y + 3, 3, s - 3);
    if(!lod){ g.fillStyle = CG(P.stoneW); g.fillRect(x + 3, y + 3, s - 6, s - 6); g.fillStyle = CG(P.stoneH); g.fillRect(x + 4, y + 4, s - 8, 2); g.fillStyle = CG(P.stoneL); g.fillRect(x + 5, y + 5, 4, 4); }
  }

  // ---- cầu ván ----
  function bridgeRun(g, r, lod){
    const L = r.len, bw = r.bw;
    g.save(); g.translate(r.x, r.y); g.rotate(r.ang);
    if(lod === 2){ g.fillStyle = CG(P.woodD); g.fillRect(-2, -bw - 1, L + 4, 2 * bw + 2); g.fillStyle = CG(P.wood); g.fillRect(0, -bw + 1, L, 2 * bw - 2); g.restore(); return; }
    const rw = R.rail, plank = R.plank;
    // nền tối viền gỗ + lòng cầu
    g.fillStyle = CG(P.woodD); g.fillRect(-1, -bw - 1, L + 2, 2 * bw + 2);
    const dy0 = -bw + rw, dh = 2 * (bw - rw);
    g.fillStyle = CG(P.woodD); g.fillRect(0, dy0, L, dh);
    const step = lod ? 16 : plank, pw = lod ? step - 4 : step - 2;
    for(let x = 0, i = 0; x < L; x += step, i++){
      const w = Math.min(pw, L - x); if(w <= 0) break;
      const seed = ((Math.floor((r.x + x) / 7) * 2654435761) >>> 0) % 100;
      g.fillStyle = CG(i & 1 ? P.woodL : P.wood); g.fillRect(x + 1, dy0 + 1, w, dh - 2);
      if(!lod && seed < 38){ g.fillStyle = CG(P.wood); g.fillRect(x + 2, dy0 + 2, w - 1, 2); g.fillStyle = CG(P.woodL); g.fillRect(x + 1, dy0 + 4, w, 1); }
      else if(!lod){ g.fillStyle = CG(P.sand); g.fillRect(x + 2, dy0 + 2, 2, 2); }
    }
    if(!lod){
      // đường vân dọc + chấm đinh ở đầu ván
      for(let x = 0; x < L; x += step){ g.fillStyle = CG(P.woodD); g.fillRect(x, dy0, 2, 3); g.fillRect(x, dy0 + dh - 3, 2, 3); }
      // bóng dither của lan can hai bên đổ vào lòng cầu (dưới-phải)
      g.fillStyle = CG(P.woodD);
      for(let x = 0; x < L; x += 4){
        if(bay(x + 8, 4) < 6) g.fillRect(x, bw - rw - 8, 4, 4);
        if(bay(x, 8) < 6) g.fillRect(x, -bw + rw + 4, 4, 4);
      }
    }
    // lan can hai bên
    for(const sgn of [-1, 1]){
      const y0 = sgn < 0 ? -bw : bw - rw;
      g.fillStyle = CG(P.woodD); g.fillRect(-1, y0 - (sgn > 0 ? 0 : 1) - 0, L + 2, rw + 1);
      g.fillStyle = CG(P.woodM); g.fillRect(0, y0 + 1, L, rw - 2);
      g.fillStyle = CG(P.woodL); g.fillRect(0, y0 + 1, L, 1);
      // trụ lan can mỗi 16 px (lod1: 26 px)
      const ps = lod ? 26 : 16, sz = 6;
      for(let x = 0; x <= L - sz; x += ps){
        const px = Math.min(x, L - sz), py = y0 + (rw - sz) / 2;
        g.fillStyle = CG(P.woodD); g.fillRect(px - 1, py - 1, sz + 2, sz + 2);
        g.fillStyle = CG(P.sand); g.fillRect(px, py, sz, sz);
        g.fillStyle = CG(P.sandL); g.fillRect(px + 1, py + 1, sz - 2, 2);
      }
      g.fillStyle = CG(P.woodD); g.fillRect(0, sgn < 0 ? y0 - 1 : y0 + rw, L, 1);
    }
    g.restore();
  }
  function archPier(g, q, lod){
    const bw = q.bw;
    const outer = (x0, y0, x1, y1, idx) => { g.fillStyle = CG(idx); g.fillRect(x0, y0, x1 - x0, y1 - y0); };
    g.save(); g.translate(q.x, q.y); g.rotate(q.ang);
    // vai đá + mố cầu bắc qua mối nối (phía trong khối 8 px, phía cầu 16 px)
    outer(-9, -bw - 7, 17, bw + 7, P.stoneD);
    outer(-7, -bw - 5, 15, bw + 5, P.stoneL);
    outer(-7, -bw - 5, -3, bw + 5, P.stoneH);
    outer(11, -bw - 5, 15, bw + 5, P.stoneM);
    // hai trụ lớn kẹp hai bên mối nối
    for(const sgn of [-1, 1]){
      const cy = sgn * (bw + 1), py = Math.round(cy - 6), px = 0;
      outer(px - 1, py - 1, px + 15, py + 15, P.stoneD);
      outer(px, py, px + 14, py + 14, P.stoneM);
      outer(px, py, px + 14, py + 4, P.stoneH);
      outer(px + 2, py + 2, px + 12, py + 10, P.stoneL);
      if(!lod){ outer(px + 4, py + 4, px + 8, py + 8, P.stoneW); }
    }
    if(!lod){
      // vòm đá: các viên đá xếp theo cung nửa vòng ở cửa cầu (pixel vuông 4 px)
      const cx = 0, Rr = bw - 2, n = 10;
      for(let i = 0; i <= n; i++){
        const a = -Math.PI / 2 + (i / n) * Math.PI, ax = Math.round(cx + Math.cos(a) * Rr), ay = Math.round(Math.sin(a) * Rr);
        outer(ax - 3, ay - 3, ax + 3, ay + 3, P.stoneD);
      }
      for(let i = 0; i <= n; i++){
        const a = -Math.PI / 2 + (i / n) * Math.PI, ax = Math.round(cx + Math.cos(a) * (Rr - 2)), ay = Math.round(Math.sin(a) * (Rr - 2));
        outer(ax - 2, ay - 2, ax + 2, ay + 2, i & 1 ? P.stoneL : P.stoneH);
        if(i === 0 || i === n) outer(ax - 1, ay - 1, ax + 1, ay + 1, P.stoneW);
      }
    } else { outer(-2, -bw + 3, 3, bw - 3, P.stoneM); }
    g.restore();
    // bóng đổ dither ra nền khối phía dưới-phải mối nối
    if(!lod){
      const sh = 22, sx = q.x + 8, sy = q.y + 10, D = 4;
      for(let gy = Math.floor((sy - bw - sh) / D) * D; gy < sy + bw + sh; gy += D) for(let gx = Math.floor((sx - bw - sh) / D) * D; gx < sx + bw + sh; gx += D){
        const mx = gx + 2, my = gy + 2; if(Math.hypot(mx - q.x, my - q.y) > bw + 18) continue;
        const b = blkAt(mx, my, -2); if(!b || bay(gx, gy) >= 5) continue;
        g.fillStyle = CG(P.stoneD); g.fillRect(gx, gy, D - 1, D - 1);
      }
    }
  }

  function paint(g, x0, y0, w, h, lod){
    if(!V94.on) return; if(!V94B.ready && !build()) return;
    const x1 = x0 + w, y1 = y0 + h, l2 = lod === 2, lo = lod === 0, hi = lod === 1;
    // 1) rìa từng khối
    for(const bd of V94B.b){
      if(bd.x1 < x0 - 80 || bd.x0 > x1 + 80 || bd.y1 < y0 - 80 || bd.y0 > y1 + 80) continue;
      // ánh sáng điểm ấm (dưới cùng, trên nền khối)
      if(bd.lights && !l2) for(const L of bd.lights){ if(L.x < x0 - 80 || L.x > x1 + 80 || L.y < y0 - 80 || L.y > y1 + 80) continue; glow(g, L, hi ? 1 : 0); }
      if(l2){
        // tầm xa: chỉ mảng lớn — dải đá mảnh ở cạnh + trụ góc
        curPosts = bd.posts;
        for(const r of bd.runs) railRun(g, r, 1);
        for(const p of bd.piers) pier(g, p, 1);
        curPosts = [];
        continue;
      }
      curPosts = bd.posts;
      for(const r of bd.runs) railRun(g, r, hi ? 1 : 0);
      for(const p of bd.posts) post(g, p, hi ? 1 : 0);
      curPosts = [];
      for(const p of bd.piers) pier(g, p, hi ? 1 : 0);
    }
    // 2) cầu
    for(const r of V94B.runs){
      const bb = r.bbox; if(bb[2] < x0 || bb[0] > x1 || bb[3] < y0 || bb[1] > y1) continue;
      bridgeRun(g, r, lod);
    }
    if(!l2) for(const q of V94B.piers){
      const rad = q.bw + 24; if(q.x + rad < x0 || q.x - rad > x1 || q.y + rad < y0 || q.y - rad > y1) continue;
      archPier(g, q, hi ? 1 : 0);
    }
  }

  V94.hook.sau.push(function(g, x0, y0, w, h, lod){
    try { paint(g, x0, y0, w, h, lod >>> 0); } catch(e){ if(!V94B.err){ V94B.err = 1; console.warn('v94b', e); } }
  });
})();
try { window.V94B = V94B; } catch (e) {}
