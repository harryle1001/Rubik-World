// v95a · SỐNG ĐỘNG (Rubik School 2D) — LÕI Claude viết, Anti nhân ra các khu. Cảnh chill/indie: cỏ, cây, nước, bướm, đom đóm có sức sống; nhân vật thở, chớp mắt, bụi chân.
// Nạp NGAY SAU v94d (trước js/main.js). Tắt: ?nov95. Không đụng baked tile: mọi chuyển động là lớp phủ rẻ, vẽ mỗi khung nhưng CÓ NGÂN SÁCH và tự hạ cấp khi máy yếu.
// Số đo φ: 6,10,16,26,42,68; chu kỳ 1.618s / 2.618s / 4.236s; ngân sách theo bậc V95.q (2 đầy · 1 vừa · 0 chỉ nhân vật).
// Điểm móc cho khu (Anti): V95.khu.push({id, ve(g, t, q, vb)}) — vẽ trong toạ độ thế giới, chỉ khi khu nằm trong khung nhìn, PHẢI tự giữ ngân sách (≤ V95.cap.khu mục/khung).
const V95 = { on: !/[?&]nov95\b/.test(location.search), PHI: 1.61803, q: 2, dt: 16, ema: 16, t: 0, khu: [], nuoc: [], cap: { co: 90, cay: 36, nuoc: 70, bay: 18, khu: 40 }, stat: { co: 0, cay: 0, nuoc: 0, bay: 0, ms: 0 }, bui: [], la: [], bay: [], nhan: new WeakMap() };
(function(){
  if(!V95.on || typeof V46T !== 'object') return;
  const TAU = Math.PI * 2, PHI = V95.PHI, sin = Math.sin, cos = Math.cos, fl = Math.floor;
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const gioTrung = () => { try { return isNight(); } catch(e){ return false; } };
  const gach = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  // ---- nước: các vũng nước (ellipse trong khu hồ/ao). Dữ liệu: V95.nuoc = [{cx,cy,rx,ry}] ; khu nào có nước thì push thêm.
  function timNuoc(){
    if(V95.nuoc.length || !V46 || !V46.ZI) return;
    [['lake', .36, .34], ['pond', .30, .30], ['lotus', .30, .28], ['harbor', 0, 0]].forEach(([id, fx, fy]) => { const z = V46.ZI[id]; if(!z || !fx) return; const n = z.n; V95.nuoc.push({ id, cx: (n.x0 + n.x1) / 2, cy: (n.y0 + n.y1) / 2, rx: (n.x1 - n.x0) * fx, ry: (n.y1 - n.y0) * fy }); });
  }
  function veNuoc(vb, t, n){
    const night = gioTrung(), sparkle = night ? '#cfe3ff' : '#ffffff', deep = night ? 'rgba(160,190,255,.35)' : 'rgba(255,255,255,.45)';
    V95.nuoc.forEach(w => {
      if(w.cx + w.rx < vb.x0 || w.cx - w.rx > vb.x1 || w.cy + w.ry < vb.y0 || w.cy - w.ry > vb.y1) return;
      const k = Math.min(n, 28);
      for(let i = 0; i < k; i++){
        const a = hash(i, 11) * TAU, r = Math.sqrt(hash(i, 13)), x = w.cx + cos(a) * r * w.rx, y = w.cy + sin(a) * r * w.ry;
        if(x < vb.x0 || x > vb.x1 || y < vb.y0 || y > vb.y1) continue;
        const ph = (t / (PHI * 1.618) + hash(i, 17) * 7) % 1;                         // chu kỳ 2.618s
        if(ph < .5){ const wd = 4 + Math.round(ph * 2) * 2; ctx.globalAlpha = .55 * (1 - ph * 2); gach(deep, x - wd, y, wd * 2, 1); gach(deep, x - wd + 2, y + 2, wd * 2 - 4, 1); }
        else if(ph < .62){ ctx.globalAlpha = 1; gach(sparkle, x, y, 2, 2); }              // lấp lánh
        V95.stat.nuoc++;
      }
      ctx.globalAlpha = 1;
      // bèo / lá sen trôi chậm
      for(let i = 0; i < 6; i++){ const x = w.cx + sin(t * .09 + i * 1.7) * w.rx * .72, y = w.cy + cos(t * .07 + i * 2.3) * w.ry * .66; if(x < vb.x0 || x > vb.x1 || y < vb.y0 || y > vb.y1) continue; gach(night ? '#2a6a58' : '#3fa66a', x - 5, y, 10, 3); gach(night ? '#3a8a70' : '#6fcf8a', x - 3, y - 1, 6, 1); }
    });
  }

  // ---- cỏ + hoa đung đưa (vẽ đè lên deco k=3..8 gần máy ảnh). Gió theo thời tiết WEATHERS[weather].wind.
  let idxD = null, idxSrc = null;
  function chiMucDeco(){ if(idxSrc === V46T.deco) return; idxSrc = V46T.deco; idxD = []; const d = V46T.deco || []; for(let i = 0; i < d.length; i++){ const k = d[i].k; if(k >= 3 && k <= 5) idxD.push(i); } }
  function veCo(vb, t, n, wind){
    chiMucDeco(); const d = V46T.deco; if(!d || !d.length) return 0;
    const night = gioTrung(); let c = 0;
    // nhị phân theo y (deco đã sắp theo y) → chỉ duyệt vùng nhìn thấy
    let lo = 0, hi = d.length; while(lo < hi){ const m = (lo + hi) >> 1; if(d[m].y < vb.y0 - 12) lo = m + 1; else hi = m; }
    const stepAll = (V95.q >= 2 ? 1 : 2);
    for(let i = lo; i < d.length && c < n; i += stepAll){ const o = d[i]; if(o.y > vb.y1 + 12) break; if(o.k < 3 || o.k > 5 || o.x < vb.x0 - 8 || o.x > vb.x1 + 8) continue;
      const ph = t * (1.2 + wind * 1.6) + o.x * .031 + o.y * .017, sw = sin(ph) * (1.4 + wind * 3.2), x = Math.round(o.x), y = Math.round(o.y);
      const g1 = night ? '#2f6a4a' : '#4fae56', g2 = night ? '#3d7f5a' : '#7fd16a';
      gach(g1, x - 4 + sw * .6, y - 6, 1, 6); gach(g2, x - 1 + sw, y - 9, 1, 8); gach(g1, x + 3 + sw * .7, y - 7, 1, 7);
      if(o.k >= 4){ const f = ['#ff8fc4', '#ffd23f', '#ffffff', '#b06bff'][fl(o.c * 4) & 3]; gach(f, x - 1 + sw, y - 11, 3, 3); gach('#ffd23f', x + sw, y - 10, 1, 1); }
      c++; }
    return c;
  }

  // ---- tán cây lung linh + lá rơi
  function veCay(vb, t, n, wind){
    const d = V46T.deco; if(!d) return 0; const night = gioTrung(), mua = (typeof season === 'string' ? season : 'ha'); let c = 0;
    let lo = 0, hi = d.length; while(lo < hi){ const m = (lo + hi) >> 1; if(d[m].y < vb.y0 - 10) lo = m + 1; else hi = m; }
    const hl = night ? 'rgba(180,220,255,.14)' : (mua === 'thu' ? 'rgba(255,220,120,.30)' : mua === 'xuan' ? 'rgba(255,200,230,.28)' : 'rgba(210,255,170,.30)');
    for(let i = lo; i < d.length && c < n; i++){ const o = d[i]; if(o.y > vb.y1 + 90) break; if(o.k > 2 || o.x < vb.x0 - 30 || o.x > vb.x1 + 30 || o.y - 60 > vb.y1) continue;
      const s = o.s || 1, sw = sin(t * (.8 + wind * 1.6) + o.x * .02) * (1 + wind * 2.5), top = o.k === 1 ? 40 : 34;
      ctx.fillStyle = hl; ctx.fillRect(Math.round(o.x - 12 * s + sw), Math.round(o.y - top * s), Math.round(10 * s), 3); ctx.fillRect(Math.round(o.x + 2 * s + sw), Math.round(o.y - (top - 8) * s), Math.round(8 * s), 3);
      const ph = (t / 4.236 + hash(i, 5)) % 1; if(ph < .3 && V95.q >= 2){ const fy = o.y - 28 * s + ph * 70, fx = o.x + sin(ph * 14 + i) * 10 + sw; gach(mua === 'xuan' ? '#ffb3d1' : mua === 'thu' ? '#e0832d' : '#6fcf6a', fx, fy, 2, 2); }
      c++; }
    return c;
  }

  // ---- sinh vật bay: bướm ngày, đom đóm đêm (quanh máy ảnh, ≤ cap.bay)
  function veBay(vb, t, n, dt){
    const night = gioTrung(), want = Math.min(n, V95.q >= 2 ? 18 : 8); const B = V95.bay;
    while(B.length < want) B.push({ x: vb.x0 + Math.random() * (vb.x1 - vb.x0), y: vb.y0 + Math.random() * (vb.y1 - vb.y0), a: Math.random() * TAU, v: 10 + Math.random() * 12, c: fl(Math.random() * 4), s: Math.random() * 9 });
    while(B.length > want) B.pop();
    B.forEach(b => {
      b.a += (Math.random() - .5) * 2.2 * dt; b.x += cos(b.a) * b.v * dt; b.y += sin(b.a) * b.v * dt * .6;
      if(b.x < vb.x0 - 40 || b.x > vb.x1 + 40 || b.y < vb.y0 - 40 || b.y > vb.y1 + 40){ b.x = vb.x0 + Math.random() * (vb.x1 - vb.x0); b.y = vb.y0 + Math.random() * (vb.y1 - vb.y0); }
      if(typeof V94 === 'object' && V94.on && V94.walk && !V94.walk(b.x, b.y)) return;             // chỉ bay phía trên khối đất, không lang thang ngoài trời trống
      if(night){ const f = .5 + .5 * sin(t * 2.4 + b.s); ctx.globalAlpha = .25 + .75 * f; gach('#e8ff8a', b.x, b.y, 2, 2); ctx.globalAlpha = .25 * f; gach('#e8ff8a', b.x - 2, b.y - 2, 6, 6); ctx.globalAlpha = 1; }
      else { const f = sin(t * 14 + b.s) > 0 ? 3 : 1, cl = ['#ffb347', '#ff8fc4', '#fff27a', '#9ad0ff'][b.c]; gach(cl, b.x - f, b.y, f, 2); gach(cl, b.x + 1, b.y, f, 2); gach('#5a3b2e', b.x, b.y, 1, 3); }
    });
  }

  // ---- bụi chân + lá bay do nhân vật (toạ độ thế giới)
  function veBui(t, dt){
    const B = V95.bui; for(let i = B.length - 1; i >= 0; i--){ const p = B[i]; p.l -= dt; if(p.l <= 0){ B.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.max(0, p.l / p.L) * .55; gach(p.c, p.x, p.y, p.r, p.r); }
    ctx.globalAlpha = 1;
  }

  // ---- khung lớp phủ: bọc v46Shore (gọi mỗi khung sau mặt đất, trước công trình/nhân vật)
  const shore0 = v46Shore;
  v46Shore = function(VBn){
    shore0.apply(this, arguments);
    if(!V95.on || cam.z < .45) return;
    const t0 = performance.now(), t = (typeof realT === 'number' ? realT : t0 / 1000), dt = Math.min(.1, Math.max(.001, t - (V95.t || t))); V95.t = t;
    V95.ema += (dt * 1000 - V95.ema) * .05; V95.q = V95.ema > 30 ? 0 : V95.ema > 21 ? 1 : 2;       // máy yếu → hạ bậc
    if(V95.q <= 0){ veBui(t, dt); return; }
    const wd = (typeof WEATHERS === 'object' && WEATHERS[weather]) ? WEATHERS[weather].wind : 0, f = V95.q >= 2 ? 1 : .5, vb = VBn, S = V95.stat;
    S.co = S.cay = S.nuoc = 0; timNuoc(); ctx.save(); ctx.imageSmoothingEnabled = false;
    veNuoc(vb, t, Math.round(V95.cap.nuoc * f));
    S.co = veCo(vb, t, Math.round(V95.cap.co * f), wd); S.cay = veCay(vb, t, Math.round(V95.cap.cay * f), wd);
    veBay(vb, t, V95.cap.bay, dt); veBui(t, dt);
    for(const k of V95.khu){ try { k.ve(ctx, t, V95.q, vb); } catch(e){} }
    ctx.restore(); S.ms = performance.now() - t0;
  };

  // ---- NHÂN VẬT: bọc drawBody — thở, chớp mắt, má hồng, bóng mềm, bụi chân. (drawBody đã ở toạ độ chân = (0,0))
  const body0 = drawBody;
  drawBody = function(a, swim){
    if(!V95.on || a.lion){ return body0.apply(this, arguments); }
    const t = (typeof realT === 'number' ? realT : 0), s = V95.nhan.get(a) || { o: Math.random() * 9, d: 0 }; V95.nhan.set(a, s);
    const ma = a.moving, thở = ma ? 0 : sin(t * (TAU / 2.618) + s.o) * .012;                      // thở 2.618s
    ctx.save();
    if(thở){ ctx.translate(0, 0); ctx.scale(1, 1 + thở); }
    // bóng mềm hai lớp thay cho vệt thô
    if(!swim && V95.q >= 1){ ctx.fillStyle = 'rgba(20,30,50,.10)'; ctx.fillRect(-10, -3, 20, 5); }
    body0.apply(this, arguments);
    if(!swim){
      const by = (ma && (Math.floor(a.walk * 1.5) % 6 === 1 || Math.floor(a.walk * 1.5) % 6 === 4)) ? -1 : 0, dir = a.dir > 0;
      const blink = ((t + s.o) % 4.236) < .13;                                                         // chớp mắt mỗi 4.236s
      if(blink){ gach(a.skin, dir ? 0 : -3, -27 + by, 2, 2); gach(a.skin, dir ? 3 : 0, -27 + by, 2, 2); gach('#2a1a14', dir ? 0 : -3, -26 + by, 2, 1); gach('#2a1a14', dir ? 3 : 0, -26 + by, 2, 1); }
      ctx.globalAlpha = .28; gach('#ff7a8a', -4, -24 + by, 2, 2); gach('#ff7a8a', 3, -24 + by, 2, 2); ctx.globalAlpha = 1;
      gach('rgba(255,255,255,.22)', -4, -32 + by, 5, 1);                                              // ánh tóc
    }
    ctx.restore();
    // bụi chân khi bước (phát theo chu kỳ bước, toạ độ thế giới)
    if(ma && !swim && V95.q >= 1){ const stp = Math.floor(a.walk); if(stp !== s.d){ s.d = stp; if(V95.bui.length < 40){ const p = (typeof v46Pos === 'function') ? v46Pos(a) : [a.x, a.y]; V95.bui.push({ x: p[0] + (Math.random() - .5) * 6, y: p[1] - 2, vx: (Math.random() - .5) * 8 - (a.dir > 0 ? 6 : -6), vy: -6 - Math.random() * 6, l: .42, L: .42, r: 2 + (Math.random() > .6 ? 2 : 0), c: isNight() ? '#8896b0' : '#e9ddc0' }); } } }
  };
  V95.ok = true;
})();
