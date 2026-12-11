// ================= v85c · NGẮM CẢNH (lõi + nâng cấp) =================
// Điểm E kiểu 'ngam' (v85e) → nhân vật nằm xuống, sau 1,6 s máy quay lướt lên trời (686 ms), giao diện ẩn:
// màu trời theo giờ (bình minh, trưa, hoàng hôn, đêm), mây 3 lớp thị sai theo thời tiết, mặt trời / trăng, sao, chim bay, mưa,
// cỏ ven màn hình lay theo gió, chữ thơ ngắn tiếng Việt, nhạc nền nhẹ (nối v78fMusic / v85m);
// điểm có {bien:1} thì 38,2% dưới là mặt biển lấp lánh. Thoát: E, chạm màn hình, đi, Esc.
// Sổ "Khoảnh khắc": lần đầu thấy cầu vồng, sao băng, trăng tròn, hoàng hôn, bình minh, đàn chim, mây hình thú, ngắm dưới mưa → +$26 + ghi sổ.
// Ảnh chụp (nút 📷) lưu localStorage 'v85c-anh' (tối đa 13 ảnh 288 px) + phát 'v85:anh' cho album.
// Ảnh Flow tuỳ chọn (Anti): atlas 'v85-troi' — 'may-1..5', 'mat-troi', 'trang', 'chim-1|2', 'cau-vong'; chưa có thì vẽ bằng code.
// API: v85cMo({bien}) / v85cDong() · v85cSo() sổ khoảnh khắc · thử: __dbg("v85cMo({bien:1})"), __dbg("v85cThu('sao-bang')").
const V85C_PHI = 1.61803;
const V85C_KK = {'binh-minh':'🌅 Bình minh đầu tiên', 'hoang-hon':'🌇 Hoàng hôn rực rỡ', 'sao-bang':'🌠 Một ngôi sao băng!', 'cau-vong':'🌈 Cầu vồng sau mưa', 'trang-tron':'🌕 Trăng tròn',
  'dan-chim':'🐦 Đàn chim bay về tổ', 'may-thu':'☁️ Đám mây hình chú thỏ', 'duoi-mua':'🌧️ Nằm nghe mưa rơi', 'dem-sao':'✨ Trời đầy sao', 'bien-dem':'🌊 Biển đêm lấp lánh'};
const V85C_THO = {
  chung:['Gió thổi mát rượi…', 'Mây trắng lững lờ trôi ngang trời.', 'Chẳng cần vội, cứ nằm đây một lát.', 'Bầu trời hôm nay rộng thật đấy.'],
  bm:['Bình minh thức dậy thật khẽ…', 'Tia nắng đầu ngày chạm nhẹ mái ngói.'],
  hh:['Hoàng hôn nhuộm hồng cả chân trời…', 'Chiều buông chậm rãi trên đảo Rubik.'],
  dem:['Đêm nay sao sáng quá…', 'Gió đêm thì thầm qua kẽ lá.'],
  mua:['Tiếng mưa rơi tí tách thật bình yên…', 'Nằm nghe mưa hát trên mái hiên.'],
  bien:['Nghe tiếng sóng vỗ nhẹ ngoài xa…', 'Mặt biển lấp lánh ánh trời êm đềm.']
};
const V85C = {on:true, mo:false, cv:null, g:null, raf:0, t:0, last:0, bien:false, may:[], chim:null, bang:null, mua:[], sao:[], co:[],
  hop:0, cho:0, kk:null, nut:null, camBtn:null, poemEl:null, noteEl:null, noteT:0, troi:null, pan:0, prevMu:null, lastMua:null, lastW:'', grSky:null, grSea:null, poemI:0, poemT:0};

function v85cRM(){ try { return typeof v78fRM === 'function' ? v78fRM() : !!(typeof RM === 'object' && RM && RM.matches); } catch(e){ return false; } }
function v85cKK(){
  let base = {};
  try { base = JSON.parse(localStorage.getItem('v85c-kk') || '{}') || {}; } catch(e){ base = {}; }
  if(V85C.kk) Object.assign(base, V85C.kk);
  if(typeof PROF !== 'undefined' && PROF && PROF.v85c) Object.assign(base, PROF.v85c);
  return (V85C.kk = base);
}
function v85cNote(msg){
  if(!msg) return;
  try { toast(msg); } catch(e){}
  const el = V85C.noteEl;
  if(el && V85C.mo){
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(V85C.noteT);
    V85C.noteT = setTimeout(() => { if(V85C.noteEl) V85C.noteEl.classList.remove('on'); }, 2618);
  }
}
function v85cThu(id){
  const K = v85cKK(); if(K[id] || !V85C_KK[id]) return false;
  K[id] = Date.now();
  try { localStorage.setItem('v85c-kk', JSON.stringify(K)); } catch(e){}
  try {
    if(typeof PROF !== 'undefined' && PROF){
      PROF.v85c = Object.assign(PROF.v85c || {}, {[id]:K[id]});
      PROF.money = (PROF.money || 0) + 26;
      if(typeof saveProfile === 'function') saveProfile();
      if(typeof renderProfile === 'function') renderProfile();
    }
  } catch(e){}
  v85cNote('Khoảnh khắc mới: ' + V85C_KK[id] + ' · +$26');
  try { if(typeof v78fSfx === 'function') v78fSfx('sparkle'); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v85:khoanh-khac', {detail:{id}})); } catch(e){}
  return true;
}
function v85cSo(){ const K = v85cKK(); return Object.keys(V85C_KK).map(k => (K[k] ? '✅ ' : '⬜ ') + V85C_KK[k]).join('\n'); }

// ---------- màu trời & thời tiết ----------
function v85cMix(a, b, k){ const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v)*k).toString(16).padStart(2, '0')).join(''); }
function v85cMau(){
  const c = typeof clock === 'number' ? ((clock % 1440) + 1440) % 1440 : 720;
  const M = [[0, '#0b1030', '#1b2350'], [300, '#1b2350', '#3a3a6a'], [360, '#4a5a9a', '#ffb48a'], [420, '#6fb6ff', '#ffe2b0'], [600, '#4aa3ff', '#bfe6ff'],
    [960, '#5aaeff', '#d6f0ff'], [1050, '#5a6ab8', '#ffb070'], [1110, '#3a3a7a', '#ff8a6a'], [1170, '#16204a', '#3a3a6a'], [1440, '#0b1030', '#1b2350']];
  let i = 0; while(i < M.length - 2 && c >= M[i + 1][0]) i++; const a = M[i], b = M[i + 1], k = (c - a[0])/(b[0] - a[0]);
  let tren = v85cMix(a[1], b[1], k), duoi = v85cMix(a[2], b[2], k);
  if(v85cMua()){ tren = v85cMix(tren, '#5a6470', .618); duoi = v85cMix(duoi, '#8a949e', .618); }
  return {c, tren, duoi, dem:c < 330 || c > 1150, hh:c >= 1040 && c <= 1120, bm:c >= 330 && c <= 400};
}
function v85cMua(){ try { const w = WEATHERS[weather]; return !!(w && (w.rain || /mưa|bão|giông/i.test(w.name || ''))); } catch(e){ return false; } }
function v85cWind(){ try { const w = WEATHERS[weather]; return w && typeof w.wind === 'number' ? w.wind : .15; } catch(e){ return .15; } }
function v85cMayN(){ try { const w = WEATHERS[weather], n = (w && w.name) || ''; return /mưa|bão|âm u|nhiều mây/i.test(n) ? 13 : /nắng|quang/i.test(n) ? 3 : 6; } catch(e){ return 6; } }

// ---------- bố cục kích thước & cỏ ven màn hình ----------
function v85cSize(){
  const cv = V85C.cv; if(!cv) return;
  const q = Math.max(2, Math.ceil(Math.max(innerWidth, innerHeight)/480));
  const nw = Math.ceil(innerWidth/q), nh = Math.ceil(innerHeight/q);
  if(cv.width !== nw || cv.height !== nh || V85C.q !== q){
    cv.width = nw; cv.height = nh; V85C.q = q; V85C.grSky = null; V85C.grSea = null;
    v85cCoInit(nw, nh);
  }
  if(V85C.camBtn){
    const r = V85C.camBtn.getBoundingClientRect();
    if(r.width > 0) V85C.nut = [r.left, r.top, r.width];
  }
}
function v85cCoInit(W, H){
  V85C.co = [];
  const step = V85C.bien ? 6 : 5;
  for(let x = 0; x < W; x += step){
    if(V85C.bien && x > W*.18 && x < W*.82) continue;   // bờ biển chỉ có bụi cỏ hai góc dưới
    const edge = V85C.bien ? 1 : (x < W*.14 || x > W*.86 ? 1.25 : .85);
    const h = Math.round((7 + ((x*37) % 10))*edge);
    V85C.co.push([x, h, (x*.23) % 6.28, (x*13) % 19 === 0]);
  }
}

// ---------- mây nhiều lớp thị sai ----------
function v85cMay1(x, layer){
  const cv = V85C.cv, l = layer != null ? layer : Math.floor(Math.random()*3);
  const sc = l === 0 ? .618 : l === 1 ? 1 : 1.382;
  const yMax = V85C.bien ? .42 : .68;
  const yBand = l === 0 ? .04 + Math.random()*(yMax*.45) : l === 1 ? .10 + Math.random()*(yMax*.6) : .18 + Math.random()*(yMax*.72);
  return {x, y:4 + cv.height*yBand, w:(28 + Math.random()*34)*sc, v:(1.8 + Math.random()*1.4)*(l === 0 ? .45 : l === 1 ? .85 : 1.35),
    k:Math.floor(Math.random()*5) + 1, l, thu:l >= 1 && Math.random() < .09};
}
function v85cSortMay(){ V85C.may.sort((a, b) => a.l - b.l); }

// ---------- chữ thơ ngắn ----------
function v85cChonTho(){
  const m = v85cMau(), mua = v85cMua();
  const pool = [...V85C_THO.chung];
  if(m.bm) pool.push(...V85C_THO.bm);
  if(m.hh) pool.push(...V85C_THO.hh);
  if(m.dem) pool.push(...V85C_THO.dem);
  if(mua) pool.push(...V85C_THO.mua);
  if(V85C.bien) pool.push(...V85C_THO.bien);
  return pool[(V85C.poemI++) % pool.length];
}
function v85cPoemTick(dt){
  const el = V85C.poemEl; if(!el) return;
  V85C.poemT += dt;
  const cyc = 8.5, ph = V85C.poemT % cyc;
  if(V85C.poemT > 1.618 && ph < 4.24){
    if(!el.classList.contains('on')){ el.textContent = v85cChonTho(); el.classList.add('on'); }
  } else if(el.classList.contains('on')){ el.classList.remove('on'); }
}

// ---------- UI lớp phủ (CSS + nút 📷 + chữ thơ + thông báo) ----------
function v85cEnsureUI(){
  if(!document.getElementById('v85cCss')){
    const st = document.createElement('style'); st.id = 'v85cCss';
    st.textContent =
      'body.v85c-on #v85bBar,body.v85c-on #v85ePill,body.v85c-on #v83fCard{opacity:0;pointer-events:none;transition:opacity 424ms}' +
      'html body.v85c-on #mentor.mentor{display:none!important}' +
      '#v85cSky{position:fixed;inset:0;width:100vw;height:100vh;z-index:58;opacity:0;transition:opacity 424ms ease,transform 686ms cubic-bezier(.22,1,.36,1);image-rendering:pixelated;touch-action:none;transform:translateY(26px)}' +
      '#v85cSky.open{opacity:1;transform:translateY(0)}' +
      '#v85cCam{position:fixed;top:max(16px,calc(env(safe-area-inset-top,0px) + 12px));right:max(16px,calc(env(safe-area-inset-right,0px) + 12px));' +
      'width:44px;height:44px;border-radius:12px;border:2px solid rgba(255,248,230,.45);background:rgba(40,28,16,.58);color:#fff8e6;font-size:22px;line-height:1;' +
      'display:none;place-items:center;z-index:60;cursor:pointer;padding:0;box-shadow:0 2px 10px rgba(0,0,0,.28);opacity:0;transition:opacity 424ms ease,transform 162ms ease}' +
      'body.v85c-on #v85cCam{display:grid;opacity:1}#v85cCam:active{transform:scale(.92)}' +
      '#v85cPoem{position:fixed;left:50%;bottom:max(42px,calc(env(safe-area-inset-bottom,0px) + 26px));transform:translate(-50%,6px);' +
      'max-width:min(377px,84vw);padding:6px 16px;border-radius:16px;background:rgba(20,16,28,.38);color:#fff8e6;' +
      'font:600 16px/1.618 Nunito,sans-serif;text-align:center;text-shadow:0 1px 4px rgba(0,0,0,.6);pointer-events:none;z-index:59;opacity:0;transition:opacity 686ms ease,transform 686ms ease}' +
      '#v85cPoem.on{opacity:1;transform:translate(-50%,0)}' +
      '#v85cNote{position:fixed;top:max(16px,calc(env(safe-area-inset-top,0px) + 12px));left:50%;transform:translate(-50%,-10px);' +
      'max-width:calc(100vw - 140px);padding:8px 16px;border-radius:16px;background:rgba(40,28,16,.84);border:1px solid rgba(255,210,63,.55);color:#fff8e6;' +
      'font:700 14px/1.4 Nunito,sans-serif;text-align:center;pointer-events:none;z-index:61;opacity:0;transition:opacity 262ms ease,transform 262ms ease}' +
      '#v85cNote.on{opacity:1;transform:translate(-50%,0)}';
    document.head.appendChild(st);
  }
  if(!V85C.cv){
    const cv = V85C.cv = document.createElement('canvas');
    cv.id = 'v85cSky'; cv.setAttribute('aria-label', 'Bầu trời');
    cv.addEventListener('click', () => v85cThoat());
    document.body.appendChild(cv);
    V85C.g = cv.getContext('2d');
  }
  if(!V85C.camBtn){
    const b = V85C.camBtn = document.createElement('button');
    b.id = 'v85cCam'; b.type = 'button'; b.textContent = '📷'; b.setAttribute('aria-label', 'Chụp ảnh bầu trời');
    b.addEventListener('click', e => { e.stopPropagation(); v85cChup(); });
    document.body.appendChild(b);
  }
  if(!V85C.poemEl){
    const p = V85C.poemEl = document.createElement('div');
    p.id = 'v85cPoem'; p.setAttribute('aria-live', 'polite');
    document.body.appendChild(p);
  }
  if(!V85C.noteEl){
    const n = V85C.noteEl = document.createElement('div');
    n.id = 'v85cNote'; n.setAttribute('role', 'status');
    document.body.appendChild(n);
  }
}

// ---------- mở / đóng ----------
function v85cMo(o){
  if(V85C.mo) return;
  V85C.mo = true; V85C.tay = true; V85C.cvT = 0; V85C.thuT = 0; V85C.bien = !!(o && o.bien);
  V85C.t = 0; V85C.hop = 0; V85C.pan = v85cRM() ? 1 : 0; V85C.poemT = 0;
  V85C.mua0 = v85cMua(); V85C.lastMua = V85C.mua0; V85C.lastW = typeof weather === 'string' ? weather : '';
  v85cEnsureUI();
  V85C.cv.style.display = 'block';
  document.body.classList.add('v85c-on');
  v85cSize();
  V85C.may = []; const n = v85cMayN();
  for(let i = 0; i < n; i++) V85C.may.push(v85cMay1(Math.random()*V85C.cv.width, i % 3));
  v85cSortMay();
  V85C.mua = V85C.mua0 ? Array.from({length:68}, () => [Math.random()*V85C.cv.width, Math.random()*V85C.cv.height, 2 + Math.random()*3]) : [];
  V85C.sao = Array.from({length:110}, () => [Math.random(), Math.random()*(V85C.bien ? .58 : .95), Math.random()]);
  V85C.poemEl.classList.remove('on');
  requestAnimationFrame(() => { if(V85C.mo && V85C.cv){ V85C.cv.classList.add('open'); v85cSize(); } });
  // nối nhạc nền chill sẵn có
  try {
    if(typeof ensureAC === 'function') ensureAC();
    V85C.prevMu = (typeof V78F === 'object' && V78F.mu) ? V78F.mu.key : null;
    if(typeof v85mChill === 'function') v85mChill(true);
    else if(typeof v78fMusic === 'function' && !V85C.prevMu) v78fMusic(6);
  } catch(e){}
  V85C.last = performance.now();
  v85cVong();
  v85cCheckMoments(v85cMau());
}
function v85cCheckMoments(m){
  if(m.hh) v85cThu('hoang-hon');
  if(m.bm) v85cThu('binh-minh');
  if(V85C.mua.length) v85cThu('duoi-mua');
  if(m.dem) v85cThu(V85C.bien ? 'bien-dem' : 'dem-sao');
  try { const d = (typeof day === 'number' ? day : 0) % 30; if(m.dem && d === 15) v85cThu('trang-tron'); } catch(e){}
}
function v85cThoat(){ if(typeof V85E === 'object' && V85E.cur) v85eLeave(); v85cDong(); }
function v85cDong(){
  if(!V85C.mo) return;
  V85C.mo = false; V85C.tay = false; V85C.cho = 0; V85C.cho0 = 0;
  if(V85C.poemEl) V85C.poemEl.classList.remove('on');
  if(V85C.noteEl) V85C.noteEl.classList.remove('on');
  const cv = V85C.cv;
  if(cv){ cv.classList.remove('open'); setTimeout(() => { if(!V85C.mo) cv.style.display = 'none'; }, 424); }
  document.body.classList.remove('v85c-on');
  try {
    if(typeof v85mChill === 'function') v85mChill(false);
    else if(typeof v78fMusic === 'function' && !V85C.prevMu && typeof V78F === 'object' && V78F.mu && V78F.mu.key === '6') v78fMusic(null);
  } catch(e){}
}

// ---------- vẽ ----------
function v85cVong(){
  if(!V85C.mo){ V85C.raf = 0; return; }
  V85C.raf = requestAnimationFrame(now => {
    const rawDt = Math.max(0, (now - V85C.last)/1000), dt = Math.min(.05, rawDt);
    V85C.last = now; V85C.t += dt;
    try { v85cVe(dt, rawDt); } catch(e){ console.warn('v85c', e); }
    v85cVong();
  });
}
function v85cSpr(n){ const A = typeof V83F === 'object' && V83F.at && V83F.at['v85-troi'], im = V83F.img && V83F.img['v85-troi']; return A && im && A.spr[n] ? [im, A.spr[n]] : null; }
function v85cSyncWeather(W, H){
  const wStr = typeof weather === 'string' ? weather : '', muaNow = v85cMua();
  if(muaNow !== V85C.lastMua || wStr !== V85C.lastW){
    V85C.lastMua = muaNow; V85C.lastW = wStr;
    if(muaNow){
      V85C.mua0 = true;
      if(!V85C.mua.length) V85C.mua = Array.from({length:68}, () => [Math.random()*W, Math.random()*H, 2 + Math.random()*3]);
    } else {
      V85C.mua = [];
    }
    const want = v85cMayN();
    while(V85C.may.length < want) V85C.may.push(v85cMay1(Math.random()*W, V85C.may.length % 3));
    if(V85C.may.length > want) V85C.may.length = want;
    v85cSortMay();
  }
}
function v85cVe(dt, rawDt){
  const g = V85C.g, W = V85C.cv.width, H = V85C.cv.height, m = v85cMau(), hz = V85C.bien ? H*.618 : H, T = V85C.t;
  const wallDt = rawDt != null ? Math.min(.5, rawDt) : dt;
  g.imageSmoothingEnabled = false;
  v85cSyncWeather(W, H);
  v85cCheckMoments(m);
  v85cPoemTick(wallDt);
  // máy quay lướt lên trời mượt (686 ms)
  if(V85C.pan < 1) V85C.pan = v85cRM() ? 1 : Math.min(1, V85C.pan + wallDt/.686);
  const pan = 1 - Math.pow(1 - V85C.pan, 3), panY = (1 - pan)*hz*.48;

  // nền trời (cache gradient khi màu không đổi)
  if(!V85C.grSky || V85C.grSkyKey !== m.tren + m.duoi + hz){
    const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, m.tren); gr.addColorStop(1, m.duoi);
    V85C.grSky = gr; V85C.grSkyKey = m.tren + m.duoi + hz;
  }
  g.fillStyle = V85C.grSky; g.fillRect(0, 0, W, hz);

  // sao + sao băng (không tạo chuỗi rgba mỗi khung hình)
  if(m.dem){
    g.fillStyle = '#fffadc';
    for(const s of V85C.sao){
      g.globalAlpha = .4 + .6*Math.abs(Math.sin(T*(.6 + s[2]) + s[2]*9));
      const sz = s[2] > .85 ? 2 : 1;
      g.fillRect(Math.floor(s[0]*W), Math.floor(s[1]*hz + panY*.25), sz, sz);
    }
    g.globalAlpha = 1;
    if(!V85C.bang && Math.random() < dt/13) V85C.bang = {x:Math.random()*W*.7 + W*.2, y:Math.random()*hz*.3, t:0};
    if(V85C.bang){
      const b = V85C.bang; b.t += dt; const k = b.t/.686;
      g.strokeStyle = '#ffffff'; g.globalAlpha = Math.max(0, 1 - k); g.lineWidth = 1;
      g.beginPath(); g.moveTo(b.x - k*68, b.y + k*26 + panY*.3); g.lineTo(b.x - k*68 + 16, b.y + k*26 - 6 + panY*.3); g.stroke();
      g.globalAlpha = 1;
      if(k >= 1){ V85C.bang = null; v85cThu('sao-bang'); }
    }
  }

  // mặt trời / trăng (đi theo cung trời)
  const c = m.c, ngay = c >= 360 && c <= 1110, k = ngay ? (c - 360)/750 : ((c + 1440 - 1110) % 1440)/690;
  const sx = W*(.1 + .8*k), sy = hz*(.9 - Math.sin(Math.PI*k)*.75) + panY*.4;
  const sp = v85cSpr(ngay ? 'mat-troi' : 'trang');
  if(sp){
    const q = sp[1], maxSz = ngay ? 32 : 26, sc = Math.min(1, maxSz/Math.max(q[2], q[3]));
    const dw = Math.round(q[2]*sc), dh = Math.round(q[3]*sc);
    g.drawImage(sp[0], q[0], q[1], q[2], q[3], Math.round(sx - dw/2), Math.round(sy - dh/2), dw, dh);
  } else {
    g.fillStyle = ngay ? (m.hh ? '#ff9a4a' : '#ffe27a') : '#f4f1e0';
    g.beginPath(); g.arc(sx, sy, ngay ? 10 : 8, 0, Math.PI*2); g.fill();
    if(ngay){ g.fillStyle = 'rgba(255,226,122,.22)'; g.beginPath(); g.arc(sx, sy, 16, 0, Math.PI*2); g.fill(); }
  }

  // cầu vồng: vừa tạnh mưa lúc ban ngày hoặc thời tiết cầu vồng
  const hasRainbow = (V85C.mua0 && !V85C.lastMua && ngay) || (V85C.lastW === 'cauvong' && ngay);
  if(hasRainbow){
    const cv = v85cSpr('cau-vong');
    if(cv){ const q = cv[1]; g.globalAlpha = .75; g.drawImage(cv[0], q[0], q[1], q[2], q[3], Math.round(W*.2), Math.round(hz*.18 + panY*.45), Math.round(W*.6), Math.round(W*.6*q[3]/q[2])); g.globalAlpha = 1; }
    else ['#ff5a5a', '#ffa04a', '#ffe04a', '#5ad06a', '#4aa0ff', '#8a6aff'].forEach((col, i) => {
      g.strokeStyle = col; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.arc(W/2, hz*.95 + panY*.45, W*.36 - i*2, Math.PI, 0); g.stroke(); g.globalAlpha = 1;
    });
    if(!V85C.cvT){ V85C.cvT = 1; v85cThu('cau-vong'); }
  }

  // mây 3 lớp thị sai
  for(const mm of V85C.may){
    mm.x += mm.v*dt;
    if(mm.x - mm.w > W){ Object.assign(mm, v85cMay1(-mm.w, mm.l)); v85cSortMay(); }
    const py = panY*(mm.l === 0 ? .35 : mm.l === 1 ? .58 : .85);
    const layerA = mm.l === 0 ? .58 : mm.l === 1 ? .85 : .95;
    const x = Math.round(mm.x), y = Math.round(mm.y + py), w = Math.round(mm.w);
    const s = v85cSpr('may-' + mm.k);
    if(s){
      const q = s[1], sc = mm.w/q[2], dw = Math.round(q[2]*sc), dh = Math.round(q[3]*sc);
      g.globalAlpha = (m.dem ? .45 : 1)*layerA;
      g.drawImage(s[0], q[0], q[1], q[2], q[3], x, y, dw, dh);
      if(mm.thu){
        g.fillStyle = m.dem ? '#9aa6d2' : '#ffffff';
        g.fillRect(x + Math.round(dw*.25), y - 5, 3, 6);
        g.fillRect(x + Math.round(dw*.40), y - 6, 3, 7);
      }
      g.globalAlpha = 1;
    } else {
      g.fillStyle = m.dem ? '#a0aad2' : V85C.lastMua ? '#c8cdd4' : '#ffffff';
      g.globalAlpha = (m.dem ? .35 : .88)*layerA;
      const h = Math.round(w/V85C_PHI/2.6);
      g.fillRect(x, y + h*.4, w, h*.6); g.fillRect(x + w*.15, y, w*.382, h); g.fillRect(x + w*.5, y + h*.15, w*.3, h*.85);
      if(mm.thu){ g.fillRect(x + w*.2, y - h*.7, 3, h*.8); g.fillRect(x + w*.32, y - h*.7, 3, h*.8); }
      g.globalAlpha = 1;
    }
    if(mm.thu && !m.dem && !V85C.thuT && mm.x > W*.2 && mm.x < W*.8){ V85C.thuT = 1; v85cThu('may-thu'); }
  }

  // chim bay (sprite chim-1 / chim-2 hoặc vẽ pixel)
  if(!V85C.chim && Math.random() < dt/21 && !m.dem) V85C.chim = {x:-20, y:hz*(.15 + Math.random()*.3), n:3 + Math.floor(Math.random()*5)};
  if(V85C.chim){
    const b = V85C.chim; b.x += 26*dt;
    for(let i = 0; i < b.n; i++){
      const x = Math.round(b.x - i*10), y = Math.round(b.y + Math.abs(i - b.n/2)*4 + panY*.5), flap = Math.sin(T*9 + i) > 0;
      const cs = v85cSpr(flap ? 'chim-1' : 'chim-2');
      if(cs){ const q = cs[1], sc = Math.min(1, 14/Math.max(q[2], q[3])); g.drawImage(cs[0], q[0], q[1], q[2], q[3], x - Math.round(q[2]*sc/2), y - Math.round(q[3]*sc/2), Math.round(q[2]*sc), Math.round(q[3]*sc)); }
      else { const f = flap ? 1 : 0; g.fillStyle = '#2a2a3a'; g.fillRect(x - 3, y - f, 3, 1); g.fillRect(x + 1, y - f, 3, 1); g.fillRect(x, y, 1, 1); }
    }
    if(b.x - b.n*10 > W){ V85C.chim = null; if(b.n >= 5 || m.hh) v85cThu('dan-chim'); }
  }

  // đường chân trời trượt xuống khi máy quay lướt lên trời
  if(pan < .99){
    const hy = Math.round(hz + pan*H*.35);
    if(hy < H + 20){
      g.fillStyle = m.dem ? '#111c24' : '#2d5a3a';
      for(let x = 0; x < W; x += 14){
        const th = 8 + ((x*19) % 12);
        g.fillRect(x, hy - th, 15, th + H);
      }
    }
  }

  // biển (38,2% dưới khi bien:1)
  if(V85C.bien){
    if(!V85C.grSea || V85C.grSeaKey !== m.duoi + m.dem + hz + H){
      const gb = g.createLinearGradient(0, hz, 0, H);
      gb.addColorStop(0, v85cMix(m.duoi, '#1a6aa8', .618));
      gb.addColorStop(1, m.dem ? '#081a30' : '#0e4a80');
      V85C.grSea = gb; V85C.grSeaKey = m.duoi + m.dem + hz + H;
    }
    g.fillStyle = V85C.grSea; g.fillRect(0, hz, W, H - hz);
    g.fillStyle = m.dem ? '#fffadc' : '#ffffff'; g.globalAlpha = m.dem ? .5 : .55;
    for(let r = 0; r < 13; r++){
      const y = hz + 3 + r*r*.9; if(y > H) break;
      for(let x = (r*37 + T*(6 + r*2)) % 42 - 42; x < W; x += 42) g.fillRect(Math.round(x + Math.sin(T + r)*4), Math.round(y), 6 + r, 1);
    }
    g.fillStyle = m.dem ? '#f4f1e0' : '#ffe27a'; g.globalAlpha = .35;
    for(let i = 0; i < 9; i++) g.fillRect(Math.round(sx - 6 + Math.sin(T*2 + i)*4), Math.round(hz + 2 + i*4), 12 - i, 1);
    g.globalAlpha = 1;
  }

  // gió làm cỏ ven màn hình lay
  if(V85C.co.length){
    const wind = v85cWind(), spd = 1.2 + wind*2.2, amp = 1.1 + wind*4.2;
    const baseCol = m.dem ? '#162820' : m.hh ? '#2b4a2e' : '#3a6b35';
    const tipCol = m.dem ? '#244032' : m.hh ? '#547842' : '#65a346';
    g.fillStyle = baseCol;
    for(const c0 of V85C.co){
      const x = c0[0], h = c0[1], sw = Math.sin(T*spd + c0[2])*amp;
      g.fillRect(x, H - Math.round(h*.5), 2, Math.round(h*.5));
      g.fillRect(x + Math.round(sw*.5), H - Math.round(h*.85), 2, Math.round(h*.4));
    }
    g.fillStyle = tipCol;
    for(const c0 of V85C.co){
      const x = c0[0], h = c0[1], sw = Math.sin(T*spd + c0[2])*amp;
      g.fillRect(x + Math.round(sw), H - h, 2, Math.max(2, Math.round(h*.3)));
      if(c0[3]){ g.fillStyle = '#ffe27a'; g.fillRect(x + Math.round(sw), H - h - 1, 2, 2); g.fillStyle = tipCol; }
    }
  }

  // mưa
  if(V85C.mua.length){
    g.fillStyle = '#d2e1f0'; g.globalAlpha = .55;
    for(const d of V85C.mua){
      d[1] += 168*dt*(d[2]/3); d[0] -= 26*dt;
      if(d[1] > H){ d[1] = -6; d[0] = Math.random()*W; }
      g.fillRect(Math.round(d[0]), Math.round(d[1]), 1, d[2]);
    }
    g.globalAlpha = 1;
  }
}

function v85cChup(){
  try {
    const cv = V85C.cv, w = 288, h = Math.round(w*cv.height/cv.width), c = document.createElement('canvas');
    c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, w, h);
    const url = c.toDataURL('image/jpeg', .7);
    let L = []; try { L = JSON.parse(localStorage.getItem('v85c-anh') || '[]'); } catch(e){}
    L.unshift({t:Date.now(), u:url}); L = L.slice(0, 13);
    try { localStorage.setItem('v85c-anh', JSON.stringify(L)); }
    catch(q){ L = L.slice(0, 6); try { localStorage.setItem('v85c-anh', JSON.stringify(L)); } catch(e2){} }
    window.dispatchEvent(new CustomEvent('v85:anh', {detail:{u:url}}));
    v85cNote('📷 Đã chụp! Ảnh nằm trong album.');
    if(typeof v78fSfx === 'function') v78fSfx('pop');
  } catch(e){ v85cNote('Chưa chụp được ảnh.'); }
}

// ---------- nối với điểm E kiểu 'ngam' ----------
function v85cKey(e){
  if(!V85C.mo) return;
  if(e.code === 'Escape' || e.code === 'KeyE' || /^(Arrow|Key[WASD]$)/.test(e.code)){
    e.preventDefault(); e.stopImmediatePropagation(); v85cThoat();
  }
}
window.addEventListener('keydown', v85cKey, true);

function v85cInit(){
  if(/[?&]nov85c/.test(location.search)){ V85C.on = false; return; }
  // tạm khai 1 điểm E kiểu 'ngam' tại Sân Rubik để kiểm thử khi chưa có dữ liệu A13
  if(typeof v85Act === 'function' && typeof V85E === 'object' && !V85E.list.some(a => a.kieu === 'ngam')){
    v85Act({id:'v85c-thu-ngam', khu:'rubikyard', u:.5, v:.86, kieu:'ngam', nhan:'Nằm ngắm trời', loi:'Gió thổi mát rượi, nằm ngắm mây trôi nào…'});
  }
  if(typeof v85eLeave === 'function'){
    const v85cL0 = v85eLeave;
    v85eLeave = function(){ const r = v85cL0.apply(this, arguments); if(V85C.mo && !V85C.tay) v85cDong(); return r; };
  }
  setInterval(() => {
    const c = typeof V85E === 'object' && V85E.cur;
    if(c && c.q && c.q.k === 'ngam'){
      if(!V85C.mo){
        if(!V85C.cho0) V85C.cho0 = Date.now();
        V85C.cho = (Date.now() - V85C.cho0)/1000;
        if(V85C.cho >= 1.6){ v85cMo({bien:!!c.q.a.bien}); V85C.tay = false; }
      }
    } else {
      V85C.cho = 0; V85C.cho0 = 0;
      if(V85C.mo && !V85C.tay) v85cDong();
    }
  }, 162);
  // mở ảnh Flow trời khi có
  const t = setInterval(() => {
    if(typeof V83F !== 'object' || !V83F.at) return;
    clearInterval(t);
    if(V83F.at['v85-troi'] && !V83F.img['v85-troi']){
      const im = new Image(); im.onload = () => { V83F.img['v85-troi'] = im; }; im.src = V83F.dir + 'v85-troi.png';
    }
  }, 686);
  window.addEventListener('resize', () => { if(V85C.mo) v85cSize(); });
}
if(typeof v79kWorld === 'function'){
  const v85cW0 = v79kWorld;
  v79kWorld = function(){
    if(V85C.mo && V85C.cv){
      const pe = V85C.cv.style.pointerEvents;
      V85C.cv.style.pointerEvents = 'none';
      try { return v85cW0.apply(this, arguments); } finally { V85C.cv.style.pointerEvents = pe; }
    }
    return v85cW0.apply(this, arguments);
  };
}
if(typeof v83fInit === 'function'){
  const v85cPrev = v83fInit;
  v83fInit = function(){
    const r = v85cPrev.apply(this, arguments);
    try { v85cInit(); } catch(e){ console.warn('v85c', e); }
    return r;
  };
}
