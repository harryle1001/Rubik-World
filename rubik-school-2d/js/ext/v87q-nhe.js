// ================= v87q · LÕI MƯỢT 2: BỚT VIỆC KHI ĐANG ĐI TRÊN MÁY YẾU =================
// Đo khi đi bộ (điện thoại giả lập, CPU ×4): không có một chỗ nặng duy nhất; ba việc dưới đây là việc "không ai thấy" mà vẫn tốn khung.
// 1. Nướng trước ô nền (v72pStep) chạy cả lúc máy đang đuối: 8–12% thời gian khung khi đi. Máy chậm + đang đi → giãn nhịp nướng trước
//    từ 3 khung lên 13 khung (đứng yên thì nướng bù như cũ). Ô trong màn hình vẫn nướng ngay như trước, chỉ ô "đón đầu" đi chậm lại.
// 2. Dò cỏ cao (v82bStep) đọc ngược 1 điểm ảnh từ ảnh toàn cảnh 1024² mỗi 424 ms (đọc ngược từ bộ nhớ hình = khựng theo nhịp).
//    Giờ chụp ảnh toàn cảnh một lần vào bảng nhớ 256² ở CPU rồi tra bảng; chụp lại khi ảnh toàn cảnh đổi hoặc lúc đứng yên.
// 3. Nút bấm mờ nền (backdrop-filter) nằm trên khung vẽ đổi mỗi khung → máy cảm ứng phải làm mờ lại mỗi khung. Tắt mờ nền trên máy cảm ứng.
// Tắt thử: thêm ?nov87q vào địa chỉ. Tên toàn cục tiền tố v87q / V87Q.
const V87Q = {on: !/[?&]nov87q/.test(location.search), slow:false, ema:0, t0:0, bad:0, good:0, gap:0, K:4, tab:null, tw:0, th:0, src:null, at:0, stat:{skip:0, snap:0, look:0}};
const V87Q_GAP = 13, V87Q_SLOW = 30, V87Q_FAST = 21;      // khung: giãn nướng trước · ms: ngưỡng chậm (< 33 FPS) · ngưỡng hồi

function v87qPace(){
  const now = performance.now(), dt = V87Q.t0 ? now - V87Q.t0 : 16; V87Q.t0 = now; if(dt > 500 || document.hidden) return;
  V87Q.ema = V87Q.ema ? V87Q.ema*.95 + dt*.05 : dt;
  if(!V87Q.slow){ V87Q.bad = V87Q.ema > V87Q_SLOW ? V87Q.bad + dt : 0; if(V87Q.bad > 1618){ V87Q.slow = true; V87Q.good = 0; } }
  else { V87Q.good = V87Q.ema < V87Q_FAST ? V87Q.good + dt : 0; if(V87Q.good > 4236){ V87Q.slow = false; V87Q.bad = 0; } }
}
function v87qMoving(){ return typeof PLAYER !== 'undefined' && PLAYER && !!PLAYER.moving; }

// ---------- 2) bảng nhớ ảnh toàn cảnh ----------
function v87qSnap(ov){
  const K = V87Q.K, w = Math.max(1, Math.round(ov.width/K)), h = Math.max(1, Math.round(ov.height/K));
  const c = V87Q.cv || (V87Q.cv = document.createElement('canvas')); if(c.width !== w || c.height !== h){ c.width = w; c.height = h; V87Q.g = null; }
  const g = V87Q.g || (V87Q.g = c.getContext('2d', {willReadFrequently: true}));
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h); g.drawImage(ov, 0, 0, w, h);
  V87Q.tab = g.getImageData(0, 0, w, h).data; V87Q.tw = w; V87Q.th = h; V87Q.src = ov; V87Q.at = performance.now(); V87Q.stat.snap++;
}
function v87qFakeOverview(real){
  return function(){
    const ov = real.apply(this, arguments); if(!ov || !ov.width) return ov;
    const age = performance.now() - V87Q.at;
    if(V87Q.src !== ov || !V87Q.tab || age > 110000 || (age > 26000 && !v87qMoving())) v87qSnap(ov);
    const K = V87Q.K, T = V87Q.tab, w = V87Q.tw, h = V87Q.th;
    const G = {getImageData(x, y){ const i = Math.min(w - 1, Math.max(0, Math.floor(x/K))), j = Math.min(h - 1, Math.max(0, Math.floor(y/K))), o = (j*w + i)*4; V87Q.stat.look++;
      return {data: [T[o], T[o + 1], T[o + 2], T[o + 3]]}; }};
    return {width: ov.width, height: ov.height, getContext(){ return G; }};
  };
}

function v87qInit(){
  if(!V87Q.on) return;
  // 1) giãn nướng trước khi máy chậm và đang đi
  if(typeof v72pStep === 'function' && typeof V72P === 'object'){ const s0 = v72pStep; v72pStep = function(){
    if(!V87Q.on) return s0.apply(this, arguments);
    v87qPace();
    const hold = (V87Q.slow || (typeof V87P !== 'undefined' && V87P.lite)) && v87qMoving() && ++V87Q.gap < V87Q_GAP;
    if(!hold){ V87Q.gap = 0; return s0.apply(this, arguments); }
    const keep = V72P.pre; V72P.pre = false; V87Q.stat.skip++;
    try { return s0.apply(this, arguments); } finally { V72P.pre = keep; } }; }
  // 2) dò cỏ cao bằng bảng nhớ
  if(typeof v82bStep === 'function' && typeof v46Overview === 'function'){ const b0 = v82bStep; v82bStep = function(){
    if(!V87Q.on) return b0.apply(this, arguments);
    const real = v46Overview; v46Overview = v87qFakeOverview(real);
    try { return b0.apply(this, arguments); } finally { v46Overview = real; } }; }
  // 3) máy cảm ứng: bỏ mờ nền sau nút (nền nút vẫn giữ màu bán trong)
  const st = document.createElement('style'); st.id = 'v87qCss';
  st.textContent = 'body.touchdev *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
  document.head.appendChild(st);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v87q = V87Q;
}
if(typeof v87pInit === 'function'){ const v87qPrev = v87pInit; v87pInit = function(){ const r = v87qPrev.apply(this, arguments); try { v87qInit(); } catch(e){ console.warn('v87q', e); } return r; }; }
