// ================= v78p · HIỆU NĂNG: ban đêm rẻ hơn, khởi động không tự hạ đồ hoạ oan, chế độ Mượt / Cân bằng / Đẹp =================
// Đo bằng tools/build/v78p-perf.js (giả đồng hồ + ép thời tiết, lấy trung vị). Nguyên nhân FPS "tụt" trong phonecheck:
// game chạy theo giờ thật → buổi tối luôn gặp ĐÊM (lớp tối + đèn) và thời tiết ngẫu nhiên; ban đêm tô cả màn hình nhiều lần hơn.
// Tên toàn cục tiền tố v78p / V78P.
const V78P = {vig:null, vigKey:'', t0:0, warm:6000, win:5000, acc:0, n:0, checked:false, pool:[], poolCap:8, trimT:0};

// ---------- 1. viền tối ban đêm (v70fSky): vẽ sẵn 1 lần ở nửa độ phân giải, mỗi khung chỉ chép 4 dải mép (giữa trong suốt) ----------
// Trước: mỗi khung phóng ảnh 256×256 lên 124% màn hình (lọc song tuyến cả màn hình). Giờ: 1/4 bộ nhớ canvas, bỏ ~17% giữa.
function v78pVig(g, img, a){
  const Wd = cvs.width, Hd = cvs.height, vw = Math.max(1, Wd >> 1), vh = Math.max(1, Hd >> 1);
  const key = vw + 'x' + vh + ':' + cw + 'x' + ch + ':' + DPR;
  if(V78P.vigKey !== key){
    const c = V78P.vig || (V78P.vig = document.createElement('canvas')); c.width = vw; c.height = vh;
    const x = c.getContext('2d'); x.setTransform(vw/cw, 0, 0, vh/ch, 0, 0); x.drawImage(img, -cw*.12, -ch*.12, cw*1.24, ch*1.24); V78P.vigKey = key;
  }
  const x0 = Math.floor(Wd*.3), x1 = Math.ceil(Wd*.7), y0 = Math.floor(Hd*.3), y1 = Math.ceil(Hd*.7);
  const sx0 = Math.floor(vw*.3), sx1 = Math.ceil(vw*.7), sy0 = Math.floor(vh*.3), sy1 = Math.ceil(vh*.7), c = V78P.vig;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
  g.drawImage(c, 0, 0, vw, sy0, 0, 0, Wd, y0); g.drawImage(c, 0, sy1, vw, vh - sy1, 0, y1, Wd, Hd - y1);
  g.drawImage(c, 0, sy0, sx0, sy1 - sy0, 0, y0, x0, y1 - y0); g.drawImage(c, sx1, sy0, vw - sx1, sy1 - sy0, x1, y0, Wd - x1, y1 - y0);
  g.restore();
}

// ---------- 2. gộp 2 lớp phủ màu đặc (A rồi B, cùng kiểu "source-over") thành 1 màu: alpha = a + b − ab ----------
var V78P_TINT;
function v78pTint(a, b){
  if(!b) return a; if(!V78P_TINT) V78P_TINT = new Map(); const k = a + '|' + b; let r = V78P_TINT.get(k); if(r) return r;
  const p = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); const v = m ? m[1].split(',').map(Number) : [0, 0, 0, 0]; if(v.length < 4) v[3] = 1; return v; };
  const A = p(a), B = p(b), al = A[3] + B[3] - A[3]*B[3];
  if(al <= 0) r = 'rgba(0,0,0,0)';
  else { const c = i => Math.round((B[i]*B[3] + A[i]*A[3]*(1 - B[3]))/al); r = `rgba(${c(0)},${c(1)},${c(2)},${+al.toFixed(4)})`; }
  if(V78P_TINT.size > 64) V78P_TINT.clear(); V78P_TINT.set(k, r); return r;
}

// ---------- 3. chỉ ghi DOM khi giá trị đổi (updatePanel cũ ghi ~90 nút + chữ mỗi 0,3 s → tính lại CSS liên tục) ----------
function v78pText(el, v){ if(el && el.textContent !== v) el.textContent = v; }
function v78pAttr(el, k, v){ v = String(v); if(el && el.getAttribute(k) !== v) el.setAttribute(k, v); }
var V78P_HTML;   // var: các hàm này được gọi cả trước khi file này chạy tới (updatePanel lúc tải game)
function v78pHtml(el, v){ if(!el) return; const m = V78P_HTML || (V78P_HTML = new WeakMap()), o = m.get(el);
  if(o && o.v === v && el.innerHTML === o.h) return;   // chỗ khác có sửa ô này thì vẫn ghi lại
  el.innerHTML = v; m.set(el, {v, h:el.innerHTML}); }

// ---------- 4. đồ hoạ tự động: Mượt / Cân bằng / Đẹp (dùng lại bộ v70f) ----------
// Lỗi cũ: vừa vào game, máy bận dựng bộ nhớ đệm các khu (3–5 giây chậm) → v70f tưởng máy yếu, hạ mức đồ hoạ VÀ LƯU LẠI
// → lần sau vào game vẫn ở mức thấp (canvas mờ) dù máy chạy tốt. Sửa:
//  a) 6 giây đầu sau khi vào game là thời gian khởi động: không tự hạ (v70f) và không giảm độ nét (v26).
//  b) Sau đó đo 5 giây: FPS trung bình < 45 → hạ 1 mức (Đẹp → Cân bằng → Mượt). Sau đó v70f vẫn theo dõi như cũ.
//  c) Mức do máy TỰ hạ không lưu; chỉ lưu mức người chơi tự chọn → mỗi lần vào game máy được đo lại công bằng.
const V78P_PICK = 'truong-v78p-gfx-pick';
function v78pReady(now){
  if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible){ V78P.t0 = 0; return false; }
  if(!V78P.t0) V78P.t0 = now; return now - V78P.t0 > V78P.warm;
}
function v78pGfxInit(){
  if(typeof V70F !== 'object' || typeof v70fSet !== 'function') return;
  V70F_QN[0] = 'Mượt'; V70F_QN[1] = 'Cân bằng'; V70F_QN[2] = 'Đẹp';
  let pick = null; try { pick = localStorage.getItem(V78P_PICK); } catch(e){}
  // máy từng bị hạ oan (bản cũ lưu mức tự hạ): người chơi chưa tự chọn lần nào → đo lại từ mức đoán theo máy
  if(V70F.auto && !pick && typeof v70fGuess === 'function'){ const g = v70fGuess(); if(g !== V70F.q){ V70F.q = g; try { v70fApply(); } catch(e){} } }
  const set0 = v70fSet; v70fSet = function(q, auto){ V78P.noSave = !!auto; if(!auto) try { localStorage.setItem(V78P_PICK, '1'); } catch(e){}
    try { return set0.apply(this, arguments); } finally { V78P.noSave = false; } };
  const sv0 = v70fSave; v70fSave = function(){ if(V78P.noSave) return; return sv0.apply(this, arguments); };
  const tk0 = v70fTick; v70fTick = function(now){ const r = tk0.apply(this, arguments);
    if(!v78pReady(now)){ V70F.slow = 0; V78P.acc = 0; V78P.n = 0; return r; }
    if(!V78P.checked && V70F.auto && V70F.on && !document.hidden && !(typeof openModal !== 'undefined' && openModal)){
      const dt = now - (V78P.last || now); V78P.last = now; if(dt > 0 && dt < 250){ V78P.acc += dt; V78P.n++; }
      if(V78P.acc >= V78P.win){ V78P.checked = true; V78P.fps5 = V78P.n*1000/V78P.acc; if(V78P.fps5 < 45 && V70F.q > 0){ V70F.down = now; V70F.slow = 0; v70fSet(V70F.q - 1, true); } }
    } else V78P.last = now;
    return r; };
  if(typeof v26Res === 'function'){ const r0 = v26Res; v26Res = function(){ if(!v78pReady(performance.now())) return; return r0.apply(this, arguments); }; }
}

// ---------- 5. pool canvas dùng lại & giải phóng canvas khu không dùng (giảm bộ nhớ ≤ 150 MB) ----------
function v78pCvFree(c){ if(c && c.width){ c.width = c.height = 1; } }
function v78pCvGet(w, h){
  const P = V78P.pool;
  for(let i = P.length - 1; i >= 0; i--){
    const c = P[i];
    if(c.width === w && c.height === h){ P.splice(i, 1); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); return c; }
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function v78pCvPut(c){
  if(!c || !c.width) return;
  if(c.width*c.height <= 512*512 && V78P.pool.length < V78P.poolCap){ V78P.pool.push(c); return; }
  v78pCvFree(c);
}
function v78pClearTiles(){
  if(typeof V46T !== 'object') return;
  const pool = typeof V72P === 'object' && Array.isArray(V72P.pool) ? V72P.pool : V78P.pool;
  const cap = typeof V74L === 'object' && V74L.tier ? V74L.tier.pool : V78P.poolCap;
  for(const M of [V46T.L0, V46T.L1]){
    if(!M) continue;
    for(const c of M.values()){
      if(c && c.width === V46T.TS && pool.length < cap) pool.push(c);
      else v78pCvFree(c);
    }
    M.clear();
  }
}
function v78pIsPhone(){ return typeof innerWidth === 'number' && Math.min(innerWidth, innerHeight) < 700; }

function v78pTrim(){
  if(typeof V46 !== 'object' || !V46.on) return;
  const rt = typeof realT === 'number' ? realT : 0;
  const phone = v78pIsPhone();
  // 1) bỏ starCache (35 MB) khi không ở chế độ bầu trời
  if(!V46.sky && typeof starCache !== 'undefined' && starCache){ v78pCvFree(starCache); starCache = null; }
  // 2) khi mọi khu dùng ground/north đã có patch trong V47W.pc → giải phóng groundCache + northCache (~56 MB)
  // v65e-lib tự vẽ library & academy bằng v65eSpr mà không ghi V47W.pc nên không cần giữ groundCache/northCache
  const hasPatch = z => !!(V47W.pc[z.id] || (typeof V65E === 'object' && V65E.ok && (z.id === 'library' || z.id === 'academy') && typeof R === 'object' && R[z.id]));
  const dropWorld = () => {
    V47W.bakedSeason = season;
    if(typeof groundCache !== 'undefined' && groundCache){ v78pCvFree(groundCache); groundCache = null; }
    if(typeof northCache !== 'undefined' && northCache){ v78pCvFree(northCache); northCache = null; }
    if(typeof V46T === 'object'){ V46T.gc = 1; V46T.nc = 1; }
  };
  const busy = (typeof V61F === 'object' && (V61F.job || V61F.ovJob)) || (typeof V61L === 'object' && V61L.warm);
  if(!busy && V46.ready && typeof V47W === 'object' && V47W.bakedSeason !== season && Array.isArray(V46.Z)){
    let miss = 0;
    for(const z of V46.Z){ if(!z.flip && !hasPatch(z)){ miss++; if(typeof V61F === 'object' && !V47W._qBg){ V47W._qBg = 1; V61F.bg.push((function*(){ for(const zz of V46.Z){ if(!zz.flip && !hasPatch(zz)){ try { v47wPatch(zz); } catch(e){} yield; } } V47W._qBg = 0; try { if(!V46.Z.some(zz => !zz.flip && !hasPatch(zz))) dropWorld(); } catch(e){} })()); } break; } }
    if(miss === 0) dropWorld();
  }
  // 3) giải phóng canvas khu cũ (V46ZC) không thấy > 16.18 s hoặc vượt trần LRU
  if(typeof V46ZC === 'object'){
    const cap = phone ? 5 : 14;
    const entries = Object.entries(V46ZC).map(([id, c]) => ({id, c, t:c && c.seenT != null ? c.seenT : rt}));
    entries.sort((a, b) => a.t - b.t);
    for(let i = 0; i < entries.length; i++){
      const {id, c, t} = entries[i];
      if(entries.length - i > cap || rt - t > 16.18){
        if(c && c.cv) v78pCvFree(c.cv);
        delete V46ZC[id];
        if(typeof V83F === 'object' && V83F._baked) delete V83F._baked[id];
      }
    }
  }
  // 4) giải phóng phòng lâu đài (V48C.cache) không vẽ > 6.18 s (điện thoại) hoặc vượt trần LRU
  if(typeof V48C === 'object' && V48C.cache){
    const list = Object.entries(V48C.cache).map(([id, c]) => ({id, c, t:c && c.seenT != null ? c.seenT : rt})).sort((a, b) => a.t - b.t);
    const cap = phone ? 2 : 6, ttl = phone ? 6.18 : 10.18;
    for(let i = 0; i < list.length; i++){
      const {id, c, t} = list[i];
      if(list.length - i > cap || rt - t > ttl){ if(c && c.cv) v78pCvFree(c.cv); delete V48C.cache[id]; }
    }
  }
  if(typeof V61F === 'object' && V61F.lastOv && typeof V46T === 'object' && V46T.ov && V61F.lastOv !== V46T.ov){
    v78pCvFree(V61F.lastOv); V61F.lastOv = null;
  }
  // 5) ban ngày: giải phóng canvas chỉ dùng ban đêm (vig, SPR.dc, v53c twg, v83f winSpr + scanCv)
  let dl = 0; try { dl = typeof lightLevel === 'function' ? lightLevel() : 0; } catch(e){}
  if(dl <= .08){
    if(V78P.vig){ v78pCvFree(V78P.vig); V78P.vig = null; V78P.vigKey = ''; }
    if(typeof SPR === 'object' && SPR.dc && SPR.dc.width > 1) v78pCvFree(SPR.dc);
    if(typeof V53C === 'object' && V53C.spr && V53C.spr.twg){ v78pCvFree(V53C.spr.twg); V53C.spr.twg = null; }
    if(typeof V83F === 'object'){
      if(V83F.winSpr) for(const k in V83F.winSpr){ v78pCvFree(V83F.winSpr[k]); delete V83F.winSpr[k]; }
      if(V83F.scanCv){ v78pCvFree(V83F.scanCv); V83F.scanCv = null; }
    }
  }
  // 6) giải phóng sheet mùa cũ / ít dùng của V83F và sprite landmark khi camera ở xa
  if(typeof V83F === 'object' && V83F.timg){
    for(const k in V83F.timg){
      const used = (V83F.timgT && V83F.timgT[k]) || 0;
      if(!k.endsWith('|' + season) || rt - used > 26.18){ v78pCvFree(V83F.timg[k]); delete V83F.timg[k]; if(V83F.timgT) delete V83F.timgT[k]; }
    }
  }
  if(typeof V53C === 'object' && V53C.spr && typeof cam === 'object' && typeof v53cGeo === 'function'){
    for(const id of ['tower81', 'fire', 'police']){
      try {
        const G = v53cGeo(id);
        if(Math.hypot(G.cx - cam.x, G.cy - cam.y) > 2600){
          const ks = id === 'tower81' ? ['tw' + season, 'twha', 'twxuan', 'twthu', 'twdong', 'twg'] : [id + season, id + 'ha', id + 'xuan', id + 'thu', id + 'dong'];
          for(const k of ks) if(V53C.spr[k]){ v78pCvFree(V53C.spr[k]); delete V53C.spr[k]; }
        }
      } catch(e){}
    }
  }
  if(typeof V66T === 'object' && V66T.spr && V66T.spr.full && typeof v66tGeo === 'function' && typeof cam === 'object'){
    try { const G = v66tGeo(); if(Math.hypot(G.bx - cam.x, G.by - cam.y) > 2600){ v78pCvFree(V66T.spr.full); V66T.spr.full = null; V66T.spr.se = ''; } } catch(e){}
  }
  // 7) điện thoại đang zoom gần (>= 0.45): L1 (zoom xa) không vẽ → thu hồi bớt để dưới trần 150 MB
  if(phone && typeof V46T === 'object' && typeof cam === 'object' && cam.z >= .45 && typeof v74lTrim === 'function'){
    if(V46T.L1 && V46T.L1.size) v74lTrim(V46T.L1, 0);
    if(typeof V74L === 'object' && V74L.tier){
      if(V46T.L0 && V46T.L0.size > V74L.tier.cap[0]) v74lTrim(V46T.L0, V74L.tier.cap[0]);
      if(typeof V72P === 'object' && V72P.pool) while(V72P.pool.length > V74L.tier.pool) v78pCvFree(V72P.pool.pop());
    }
  }
}

function v78pMemInit(){
  // không dựng sẵn starCache 35 MB trừ khi đang ở chế độ bầu trời
  if(typeof v61fStars === 'function'){
    const s0 = v61fStars;
    v61fStars = function(){ if(typeof V46 === 'object' && V46.on && !V46.sky) return (function*(){})(); return s0.apply(this, arguments); };
  }
  // gom tile pool + co canvas bị xoá ngay thay vì chờ GC
  if(typeof v74lTier === 'function'){
    const t0 = v74lTier;
    v74lTier = function(){
      const r = t0.apply(this, arguments);
      if(v78pIsPhone()) return {cap:[15, 6], pool:2};
      return r;
    };
    if(typeof V74L === 'object'){ V74L.tier = v74lTier(); if(typeof v74lCaps === 'function') v74lCaps(); }
  }
  if(typeof v74lTrim === 'function'){
    v74lTrim = function(M, keep){
      let n = 0; const pool = typeof V72P === 'object' && V72P.pool ? V72P.pool : V78P.pool;
      const cap = typeof V74L === 'object' && V74L.tier ? V74L.tier.pool : 6;
      while(M.size > keep){ const k = M.keys().next().value, c = M.get(k); M.delete(k); if(c && typeof V46T === 'object' && c.width === V46T.TS && pool.length < cap) pool.push(c); else v78pCvFree(c); n++; }
      return n;
    };
  }
  if(typeof v46Tile === 'function' && typeof V72P === 'object'){
    const vt0 = v46Tile;
    v46Tile = function(lod, i, j){
      const c = vt0.apply(this, arguments);
      const pool = V72P.pool, cap = (typeof V74L === 'object' && V74L.tier) ? V74L.tier.pool : 6;
      if(pool && pool.length > cap) while(pool.length > cap) v78pCvFree(pool.pop());
      return c;
    };
  }
  // giảm bộ nhớ đệm tile khi thu hồi ở v74lMem
  if(typeof v74lMem === 'function'){
    const m0 = v74lMem;
    v74lMem = function(){
      const p = typeof V72P === 'object' ? V72P.pool : null;
      if(p && typeof V74L === 'object' && V74L.tier) while(p.length > V74L.tier.pool) v78pCvFree(p.pop());
      return m0.apply(this, arguments);
    };
  }
  setInterval(() => { try { v78pTrim(); } catch(e){ console.warn('v78p trim', e); } }, 2618);
}

function v78pInit(){
  try { v78pGfxInit(); } catch(e){ console.warn('v78p gfx', e); }
  try { v78pMemInit(); } catch(e){ console.warn('v78p mem', e); }
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v78p = V78P;
}
