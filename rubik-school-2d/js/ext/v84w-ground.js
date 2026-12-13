// ================= v84w · NỀN THẾ GIỚI NÉT FLOW (cỏ 4 mùa, đường đất, đường lát đá, cát, nước nông/sâu) =================
// Đề: docs/art-v83/Y-TUONG-V84.md mục 6 · Tắt thử: ?nov84w
// Bọc v46Paint + v46Tile: ẩn nền phẳng & đường cũ trong bake.js (tới lúc vẽ cổng v46Gate), rồi lót gạch Flow
// bằng globalCompositeOperation='destination-over' sau khi khu/vật/v80a/v83f/v83n đã vẽ xong → không mất vật trang trí,
// không làm sai màu Flow bởi bảng 32 màu v80a. lod 2 (toàn cảnh) dùng màu trung bình của gạch.
const V84W_KEYS = ['co-xuan', 'co-ha', 'co-thu', 'co-dong', 'duong-dat', 'duong-da', 'cat', 'nuoc-nong', 'nuoc-sau'];
const V84W = {dir:V90.on ? 'assets/art-v90/ground/' : 'assets/art-v84/ground/', img:{}, pat:{}, avg:{}, on:true, ok:false, _skip:null, _alpha:1, bakeMs:0, bakeN:0};

function v84wAvgColor(im){
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, n = d.length >> 2;
  c.width = c.height = 1;
  let r = 0, gr = 0, b = 0;
  for(let i = 0; i < d.length; i += 4){ r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
  const h = v => Math.round(v / n).toString(16).padStart(2, '0');
  return '#' + h(r) + h(gr) + h(b);
}

function v84wPat(g, k){
  let p = V84W.pat[k];
  if(!p && V84W.img[k]) p = V84W.pat[k] = g.createPattern(V84W.img[k], 'repeat');
  return p || V84W.avg[k] || '#5cb544';
}

function v84wLineBox(l){
  if(l._box) return l._box;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for(const p of l.P){ if(p[0] < x0) x0 = p[0]; if(p[0] > x1) x1 = p[0]; if(p[1] < y0) y0 = p[1]; if(p[1] > y1) y1 = p[1]; }
  return (l._box = [x0 - l.w - 16, y0 - l.w - 16, x1 + l.w + 16, y1 + l.w + 16]);
}

function v84wPath(g, l){
  g.beginPath();
  for(let i = 0; i < l.P.length; i++){ const p = l.P[i]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
  if(l.closed) g.closePath();
}

function v84wPaintBase(g, x0, y0, w, h, lod){
  const t0 = performance.now();
  const L = V46L, CX = L.CX, CY = L.CY, x1 = x0 + w, y1 = y0 + h, tau = Math.PI*2;
  const seKey = typeof season === 'string' && V84W.avg['co-' + season] ? season : 'ha';
  const dong = seKey === 'dong', grassKey = 'co-' + seKey;
  const avgGrass = V84W.avg[grassKey], avgSand = V84W.avg.cat, avgNong = V84W.avg['nuoc-nong'], avgSau = V84W.avg['nuoc-sau'];
  const avgDa = V84W.avg['duong-da'], avgDat = V84W.avg['duong-dat'];
  const fillOf = k => lod === 2 ? V84W.avg[k] : v84wPat(g, k);
  const edgeCol = dong ? '#c9c4b8' : '#b89864', dashCol = dong ? '#f4f2ec' : '#f3e7c6';

  // Khoảng cách gần nhất & xa nhất từ ô [x0,y0,x1,y1] tới tâm đảo (tỉ lệ vàng: bỏ qua vòng tròn không chạm ô)
  const dxN = Math.max(x0 - CX, 0, CX - x1), dyN = Math.max(y0 - CY, 0, CY - y1);
  const nearR = Math.hypot(dxN, dyN);
  const farR = Math.hypot(Math.max(Math.abs(x0 - CX), Math.abs(x1 - CX)), Math.max(Math.abs(y0 - CY), Math.abs(y1 - CY)));

  const ys = g.imageSmoothingEnabled, comp = g.globalCompositeOperation, ga = g.globalAlpha;
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalCompositeOperation = 'destination-over';
  g.globalAlpha = 1;

  const ring = (r, style) => {
    if(nearR > r) return;
    g.fillStyle = style;
    g.beginPath();
    g.arc(CX, CY, r, 0, tau);
    g.fill();
  };

  // 1. Quảng trường trường học (trên cùng của lớp nền, dưới cổng trường & cây)
  if(nearR <= 306){
    const rIn = 292 / 1.61803 / 1.61803, rMid = 292 / 1.61803;
    if(lod === 0){
      for(let i = 0; i < 12; i++){
        const a = i / 12 * tau;
        g.fillStyle = ['#ff8fc4', '#ffd23f', '#ffffff'][i % 3];
        g.fillRect(CX + Math.cos(a)*(rIn - 14), CY + Math.sin(a)*(rIn - 14), 6, 6);
      }
    }
    ring(rIn, fillOf(grassKey));
    ring(rIn + 4, edgeCol);
    if(lod === 0){
      g.strokeStyle = edgeCol; g.lineWidth = 4;
      g.beginPath(); g.arc(CX, CY, rMid, 0, tau); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 2;
      for(let r = Math.ceil(rIn + 18); r < 292; r += 26){ g.beginPath(); g.arc(CX, CY, r, 0, tau); g.stroke(); }
    }
    ring(292, fillOf('duong-da'));
    ring(300, edgeCol);
  }

  // 2. Đường đảo (destination-over: vẽ vạch đứt trước → đường lát đá → đường đất → viền đường)
  if(nearR <= L.GRASS + 20){
    const lines = (typeof V52W === 'object' && V52W.on && V52W.isle) ? V52W.isle : (V46R && V46R.lines) || [];
    const vis = [];
    for(const l of lines){
      const b = v84wLineBox(l);
      if(b[2] >= x0 && b[0] <= x1 && b[3] >= y0 && b[1] <= y1) vis.push(l);
    }
    if(vis.length){
      g.lineJoin = 'round'; g.lineCap = 'round';
      if(lod === 0){
        g.strokeStyle = dashCol;
        g.setLineDash([10, 26]);
        for(const l of vis){ if(l.k === 'spoke') continue; v84wPath(g, l); g.lineWidth = l.w * .382; g.stroke(); }
        g.setLineDash([]);
      }
      g.strokeStyle = lod === 2 ? avgDa : v84wPat(g, 'duong-da');
      for(const l of vis){ if(l.k === 'spoke') continue; v84wPath(g, l); g.lineWidth = l.w; g.stroke(); }
      g.strokeStyle = lod === 2 ? avgDat : v84wPat(g, 'duong-dat');
      for(const l of vis){ if(l.k !== 'spoke') continue; v84wPath(g, l); g.lineWidth = l.w; g.stroke(); }
      g.strokeStyle = edgeCol;
      for(const l of vis){ v84wPath(g, l); g.lineWidth = l.w + 10; g.stroke(); }
    }
  }

  // 3. Vòng cỏ 4 mùa + ranh giới chuyển sang cát
  if(nearR <= L.GRASS + 20){
    ring(L.GRASS, fillOf(grassKey));
    ring(L.GRASS + 18, v46Mix(avgSand, avgGrass, .5));
  }

  // 4. Vành cát bãi biển
  if(nearR <= L.ISLAND + 4){
    ring(L.ISLAND - 26, fillOf('cat'));
    ring(L.ISLAND, v46Mix(avgSand, '#c9b48a', .22));
  }

  // 5. Nước nông quanh bờ đảo + dải sóng bọt
  if(nearR <= L.ISLAND + 900 && farR >= L.GRASS - 30){
    ring(L.ISLAND + 110, lod === 2 ? v46Mix(avgNong, '#bff3ff', .35) : 'rgba(191,243,255,.28)');
    ring(L.ISLAND + 420, fillOf('nuoc-nong'));
    ring(L.ISLAND + 900, v46Mix(avgSau, avgNong, .55));
  }

  // 6. Nước sâu phủ phần còn lại của ô
  g.fillStyle = fillOf('nuoc-sau');
  g.fillRect(x0, y0, w, h);

  g.restore();
  g.imageSmoothingEnabled = ys;
  g.globalCompositeOperation = comp;
  g.globalAlpha = ga;
  if(g.canvas) g.canvas._v84w = 1;
  V84W.bakeMs += performance.now() - t0;
  V84W.bakeN++;
}

function v84wRebake(){
  try {
    if(typeof V46T === 'object'){ V46T.L0.clear(); V46T.L1.clear(); V46T.ov = null; }
    if(typeof V61F === 'object'){ V61F.lastOv = null; V61F.ovJob = null; V61F.job = null; }
    if(typeof V60T_M === 'object'){ V60T_M.T.clear(); V60T_M.ngDirty = true; }
  } catch(e){}
}

function v84wInit(){
  if(typeof v46Paint !== 'function' || typeof V46 !== 'object' || /[?&]nov84w/.test(location.search)){ V84W.on = false; return; }
  if(typeof v46Gate === 'function'){
    const g0 = v46Gate;
    v46Gate = function(){
      if(V84W._skip){ V84W._skip.globalAlpha = V84W._alpha; V84W._skip = null; }
      return g0.apply(this, arguments);
    };
  }
  if(typeof v64sPaintCampus === 'function' && typeof v64sPlaza === 'function'){
    const c0 = v64sPaintCampus, z0 = v64sPlaza, s0 = typeof v64sPitch === 'function' ? v64sPitch : null;
    v64sPlaza = function(g){
      try { return z0.apply(this, arguments); }
      finally { if(V84W._cSkip === g) g.globalAlpha = V84W._cAlpha; }
    };
    if(s0) v64sPitch = function(g){
      if(V84W._cSkip === g) g.globalAlpha = V84W._cAlpha;
      return s0.apply(this, arguments);
    };
    v64sPaintCampus = function(g){
      if(!V84W.on || !V84W.ok) return c0.apply(this, arguments);
      const prev = V84W._cSkip, prevA = V84W._cAlpha;
      V84W._cSkip = g; V84W._cAlpha = g.globalAlpha; g.globalAlpha = 0;
      try { return c0.apply(this, arguments); }
      finally {
        if(V84W._cSkip === g) g.globalAlpha = V84W._cAlpha;
        V84W._cSkip = prev; V84W._cAlpha = prevA;
      }
    };
  }
  const p0 = v46Paint;
  v46Paint = function(g, x0, y0, w, h, lod){
    if(!V84W.on || !V84W.ok) return p0.apply(this, arguments);
    const outer = !V84W._in;
    if(outer){
      if(g && g.canvas) g.canvas._v84w = 0;
      V84W._in = true;
      V84W._skip = g; V84W._alpha = g.globalAlpha; g.globalAlpha = 0;
    }
    try { p0.apply(this, arguments); }
    finally {
      if(V84W._skip === g){ g.globalAlpha = V84W._alpha; V84W._skip = null; }
      if(outer) V84W._in = false;
    }
    if(outer && !(typeof V80A === 'object' && V80A.ok && V80A.defer)){
      try { v84wPaintBase(g, x0, y0, w, h, lod); } catch(e){ console.warn('v84w paint', e); }
    }
  };
  if(typeof v46Tile === 'function'){
    const t0 = v46Tile;
    v46Tile = function(lod, i, j){
      const c = t0.apply(this, arguments);
      if(!c || !V84W.on || !V84W.ok || c._v84w) return c;
      c._v84w = 1;
      const g = c.getContext('2d'), span = V46T.TS*(lod ? 2 : 1), sc = 1/(lod ? 2 : 1);
      const M = g.getTransform();
      g.setTransform(sc, 0, 0, sc, -i*span*sc, -j*span*sc);
      try { v84wPaintBase(g, i*span, j*span, span, span, lod); } catch(e){ console.warn('v84w tile', e); }
      g.setTransform(M);
      return c;
    };
  }
  let left = V84W_KEYS.length;
  const done = () => { if(--left === 0 && Object.keys(V84W.img).length === V84W_KEYS.length){ V84W.ok = true; v84wRebake(); } };
  (fn => { if(document.readyState === 'complete') setTimeout(fn, 1618); else addEventListener('load', () => setTimeout(fn, 1618), { once: true }); })(() => { for(const k of V84W_KEYS){ // tải dần: gạch nền nạp sau khi trang tải xong
    const im = new Image();
    im.onload = () => { V84W.img[k] = im; V84W.avg[k] = v84wAvgColor(im); done(); };
    im.onerror = () => { console.warn('v84w: thiếu gạch ' + k); done(); };
    im.src = V84W.dir + k + '.png';
  } });
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '127.0.0.2') window.__v84w = V84W;
}

if(typeof v80aInit === 'function'){
  const v84wPrev = v80aInit;
  v80aInit = function(){ try { return v84wPrev.apply(this, arguments); } finally { try { v84wInit(); } catch(e){ console.warn('v84w', e); } } };
}
