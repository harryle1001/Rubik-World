// ================= v85m · ÂM THANH CHILL (A14) =================
// Tệp CC0 trong assets/sfx/v85/ (OpenGameArt CC0 1.0):
//   chim-sang.mp3 (chim hót sáng) · ve-sau.mp3 (ve sầu trưa hè) · de-dem.mp3 (dế đêm)
//   gio.mp3 (gió) · song-bien.mp3 (sóng biển gần bờ) · mua.mp3 (mưa)
//   buoc-co.mp3 (bước chân cỏ) · buoc-da.mp3 (bước chân đá) · buoc-go.mp3 (bước chân gỗ)
// Phát nhẹ nhàng theo giờ / mùa / thời tiết / vùng, tôn trọng cài đặt tắt tiếng & âm lượng sẵn có của game (AMB.on, AMB.vol, V39S.vol.sfx).
// Thử: __dbg("v85mState()") xem trạng thái lớp âm thanh · ?nov85m tắt lớp.
const V85M_PHI = 1.61803;
const V85M_DIR = 'assets/sfx/v85/';
const V85M_AMB = ['chim-sang', 've-sau', 'de-dem', 'gio', 'song-bien', 'mua'];
const V85M_STEP = {grass:'buoc-co', stone:'buoc-da', wood:'buoc-go'};
const V85M_MAX = {'chim-sang':.24, 've-sau':.18, 'de-dem':.20, gio:.22, 'song-bien':.28, mua:.24};
const V85M_RAIN = new Set(['mua', 'muaphun', 'bao', 'loc', 'sieubao', 'samset', 'muada']);
const V85M_WIND = new Set(['gio', 'bao', 'sieubao', 'loc', 'baotuyet']);
const V85M = {on:true, dir:V85M_DIR, buf:{}, loading:{}, loops:{}, bus:null, targets:{}, lastZone:'', surf:'grass', timer:0, muted:false};

function v85mAmbEnabled(){
  try {
    if(!V85M.on || document.hidden) return false;
    if(typeof AMB === 'object' && (!AMB.on || !AMB.started)) return false;
    if(typeof musicOn !== 'undefined' && musicOn) return false;
    return true;
  } catch(e){ return false; }
}
function v85mAmbVol(){
  try {
    if(!v85mAmbEnabled()) return 0;
    const sv = typeof V39S === 'object' && V39S.vol ? V39S.vol.amb : .6;
    const av = (typeof AMB === 'object' && typeof AMB.vol === 'number') ? AMB.vol : sv*.5;
    return Math.max(0, Math.min(1, av));
  } catch(e){ return 0; }
}
function v85mSfxVol(){
  try {
    if(!V85M.on || document.hidden) return 0;
    return (typeof V39S === 'object' && V39S.vol) ? Math.max(0, Math.min(1, V39S.vol.sfx)) : .8;
  } catch(e){ return 0; }
}
function v85mBus(){
  if(typeof AC === 'undefined' || !AC || AC.state !== 'running') return null;
  if(!V85M.bus){
    V85M.bus = AC.createGain();
    V85M.bus.gain.value = v85mAmbVol();
    V85M.bus.connect(AC.destination);
  }
  return V85M.bus;
}
function v85mLoad(name){
  if(V85M.buf[name]) return Promise.resolve(V85M.buf[name]);
  if(V85M.loading[name]) return V85M.loading[name];
  if(typeof AC === 'undefined' || !AC) return Promise.resolve(null);
  V85M.loading[name] = fetch(V85M_DIR + name + '.mp3')
    .then(r => r.ok ? r.arrayBuffer() : null)
    .then(ab => ab ? new Promise((ok, no) => AC.decodeAudioData(ab, ok, no)) : null)
    .then(b => { if(b) V85M.buf[name] = b; return b; })
    .catch(() => null);
  return V85M.loading[name];
}

// ---------- tính cường độ từng lớp theo giờ / mùa / thời tiết / vùng ----------
function v85mContext(){
  const c = typeof clock === 'number' ? ((clock % 1440) + 1440) % 1440 : 720;
  const se = typeof season === 'string' ? season : 'ha';
  const w = typeof weather === 'string' ? weather : 'nang';
  const P = typeof PLAYER !== 'undefined' ? PLAYER : null;
  let px = typeof cam === 'object' ? cam.x : 0, py = typeof cam === 'object' ? cam.y : 0;
  let rg = 'yard', inside = false, boat = false, harbor = false;
  if(P && P.visible){
    try { const pos = v46Pos(P); px = pos[0]; py = pos[1]; } catch(e){}
    boat = !!P.boat;
    harbor = P._z === 'harbor';
    try {
      if(!v46Raw(P.x)){
        rg = regionAt(P.x, P.y);
        inside = !!indoor(P);
      } else {
        rg = 'road';
      }
    } catch(e){}
  }
  // gần biển? (đang ngắm biển, đi thuyền, bến tàu, vành cát đảo, hoặc gần bờ đất liền)
  let nearSea = 0;
  if(typeof V85C === 'object' && V85C.mo){
    nearSea = V85C.bien ? 1 : 0;
  } else if(boat || harbor || rg === 'beach'){
    nearSea = 1;
  } else if(typeof V46L === 'object'){
    const d = Math.hypot(px - V46L.CX, py - V46L.CY);
    if(d >= V46L.GRASS - 40 && d <= V46L.ISLAND + 900) nearSea = Math.min(1, .45 + (d - (V46L.GRASS - 40))/420);
    else if(typeof v52wPolar === 'function' && typeof V52W === 'object' && V52W.on){
      const [r, a] = v52wPolar(px, py), ri = v52wRin(a), ro = v52wRout(a);
      if(r < ri + 240 && r > V46L.ISLAND) nearSea = Math.max(0, Math.min(1, 1 - (r - ri)/240));
      else if(r > ro - 360) nearSea = Math.max(0, Math.min(1, 1 - (ro - r)/360));
    }
  }
  const high = rg === 'hills' || rg === 'ski' || rg === 'opera' || rg === 'bpad';
  const nature = ['pond', 'flowerfield', 'garden', 'picnic', 'lotus', 'lake', 'forest', 'hills', 'ski', 'dalat', 'botanic', 'zen', 'farm', 'art', 'opera', 'rubikpark', 'giantchess'].includes(rg);
  const rain = V85M_RAIN.has(w) && !(se === 'dong' && w === 'mua');
  const storm = w === 'bao' || w === 'sieubao' || w === 'loc' || w === 'samset';
  const wind = V85M_WIND.has(w);
  const morning = c >= 330 && c < 600;     // 5:30 – 10:00
  const noon = c >= 630 && c < 990;        // 10:30 – 16:30
  const night = c < 330 || c >= 1110;      // 18:30 – 5:30
  return {c, se, w, rg, inside, boat, nearSea, high, nature, rain, storm, wind, morning, noon, night, chill:typeof V85C === 'object' && !!V85C.mo};
}

function v85mTargets(ctx){
  const t = {'chim-sang':0, 've-sau':0, 'de-dem':0, gio:0, 'song-bien':0, mua:0};
  const modalMute = (typeof openModal !== 'undefined' && openModal && !ctx.chill) ? .25 : 1;
  const inF = ctx.inside ? .18 : 1;

  // 1. Sóng biển gần bờ
  if(ctx.nearSea > 0) t['song-bien'] = ctx.nearSea * (ctx.inside ? .15 : 1) * modalMute;

  // 2. Mưa
  if(ctx.rain){
    const rk = ctx.w === 'muaphun' ? .38 : ctx.storm ? .95 : .68;
    t.mua = rk * (ctx.inside ? .25 : 1) * modalMute;
  }

  // 3. Gió (mạnh hơn khi thời tiết gió/bão, trên đồi cao, mùa đông, hoặc đang ngắm cảnh)
  if(!ctx.inside){
    let wk = ctx.wind ? .75 : ctx.high ? .48 : ctx.se === 'dong' ? .36 : (ctx.nature || ctx.chill) ? .24 : .1;
    if(ctx.nearSea > .5 && !ctx.wind) wk = Math.max(wk, .26);
    t.gio = wk * modalMute;
  }

  // 4. Chim hót sáng (buổi sáng, không bão/mưa lớn, ngoài trời)
  if(ctx.morning && !ctx.inside && !ctx.rain && !ctx.storm && ctx.w !== 'baotuyet'){
    t['chim-sang'] = (ctx.nature || ctx.chill ? .9 : .45) * (ctx.se === 'dong' ? .4 : 1) * modalMute;
  }

  // 5. Ve sầu trưa hè (mùa hạ + buổi trưa/chiều + không mưa + ngoài trời)
  if(ctx.se === 'ha' && ctx.noon && !ctx.inside && !ctx.rain && !ctx.storm){
    t['ve-sau'] = (ctx.nature || ctx.chill ? .85 : .42) * modalMute;
  }

  // 6. Dế đêm (ban đêm + không mưa/bão/đông lạnh + ngoài trời đất)
  if(ctx.night && !ctx.inside && !ctx.rain && !ctx.storm && ctx.se !== 'dong' && !ctx.boat){
    t['de-dem'] = (ctx.nature || ctx.chill ? .85 : .48) * (ctx.nearSea > .7 ? .35 : 1) * modalMute;
  }

  for(const k of V85M_AMB) t[k] = Math.max(0, Math.min(1, t[k] * inF));
  return t;
}

function v85mEnsureLoop(name){
  if(V85M.loops[name] || typeof AC === 'undefined' || !AC || AC.state !== 'running') return;
  const buf = V85M.buf[name];
  if(!buf){ v85mLoad(name); return; }
  const bus = v85mBus(); if(!bus) return;
  const src = AC.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const g = AC.createGain();
  g.gain.value = 0;
  src.connect(g);
  g.connect(bus);
  src.start(0, Math.random()*Math.max(.1, buf.duration*.5));
  V85M.loops[name] = {src, g};
}

function v85mStopAll(){
  for(const k of Object.keys(V85M.loops)){
    const l = V85M.loops[k];
    try { l.src.stop(); l.src.disconnect(); l.g.disconnect(); } catch(e){}
    delete V85M.loops[k];
  }
}

function v85mApplyBus(){
  if(typeof AC === 'undefined' || !AC) return;
  const v = v85mAmbVol();
  if(V85M.bus) V85M.bus.gain.setTargetAtTime(v, AC.currentTime, .25);
  V85M.muted = v <= 0;
  if(V85M.muted){
    for(const k of Object.keys(V85M.loops)) V85M.loops[k].g.gain.setTargetAtTime(0, AC.currentTime, .18);
  }
}

function v85mTick(){
  if(!V85M.on) return;
  const ambV = v85mAmbVol();
  if(V85M.bus && typeof AC !== 'undefined' && AC) V85M.bus.gain.setTargetAtTime(ambV, AC.currentTime, .35);
  if(ambV <= 0 || typeof AC === 'undefined' || !AC || AC.state !== 'running'){
    V85M.muted = true;
    return;
  }
  V85M.muted = false;
  const ctx = v85mContext();
  const tg = v85mTargets(ctx);
  V85M.targets = tg;
  V85M.lastZone = ctx.rg;
  for(const k of V85M_AMB){
    const want = tg[k] * (V85M_MAX[k] || .22);
    if(want > .004){
      v85mEnsureLoop(k);
      const l = V85M.loops[k];
      if(l) l.g.gain.setTargetAtTime(want, AC.currentTime, .618);
    } else if(V85M.loops[k]){
      const l = V85M.loops[k];
      l.g.gain.setTargetAtTime(0, AC.currentTime, .618);
    }
  }
}

// ---------- bước chân theo nền (cỏ / đá / gỗ) ----------
function v85mSurface(P){
  if(!P) return 'grass';
  try {
    if(!v46Raw(P.x) && P._z === 'harbor' && typeof onPier === 'function' && onPier(P.x, P.y)) return 'wood';
    if(v46Raw(P.x) && typeof v52wOnBridge === 'function'){
      const p = v46Pos(P);
      if(v52wOnBridge(p[0], p[1])) return 'wood';
    }
    if(typeof v70fSurf === 'function') return v70fSurf(P);
  } catch(e){}
  return 'grass';
}

function v85mPlayStep(sf){
  const k = V85M_STEP[sf]; if(!k) return false;
  const sv = v85mSfxVol(); if(sv <= 0) return true;
  if(typeof AC === 'undefined' || !AC || AC.state !== 'running') return false;
  const b = V85M.buf[k];
  if(!b){ v85mLoad(k); return false; }
  try {
    const out = typeof v39Bus === 'function' ? v39Bus() : AC.destination;
    const s = AC.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = .92 + Math.random()*.16;
    const g = AC.createGain();
    g.gain.value = sf === 'wood' ? .26 : sf === 'stone' ? .24 : .22;
    s.connect(g); g.connect(out); s.start();
    V85M.surf = sf;
    return true;
  } catch(e){ return false; }
}

function v85mState(){
  const ctx = v85mContext();
  return {
    on: V85M.on,
    ambEnabled: v85mAmbEnabled(),
    ambVol: +v85mAmbVol().toFixed(3),
    sfxVol: +v85mSfxVol().toFixed(3),
    zone: ctx.rg,
    nearSea: +ctx.nearSea.toFixed(2),
    inside: ctx.inside,
    surf: V85M.surf,
    loaded: Object.keys(V85M.buf),
    active: Object.keys(V85M.loops),
    targets: V85M.targets
  };
}

function v85mInit(){
  if(/[?&]nov85m/.test(location.search)){ V85M.on = false; return; }
  window.__v85m = {V85M, v85mState, v85mTick, v85mContext, v85mTargets, v85mStopAll};

  // Móc bước chân vào v70fStep (dùng mẫu CC0 cho cỏ/đá/gỗ; còn lại dùng âm gốc)
  if(typeof v70fStep === 'function'){
    const st0 = v70fStep;
    v70fStep = function(sf){
      const P = typeof PLAYER !== 'undefined' ? PLAYER : null;
      const realSf = (sf === 'grass' || sf === 'sand' || sf === 'stone' || sf === 'wood') ? v85mSurface(P) : sf;
      V85M.surf = realSf;
      if(V85M.on && V85M_STEP[realSf] && v85mPlayStep(realSf)) return;
      return st0.apply(this, arguments);
    };
  }

  // Tôn trọng tắt tiếng & thanh kéo âm lượng ngay lập tức
  if(typeof ambToggle === 'function'){
    const at0 = ambToggle;
    ambToggle = function(on){
      const r = at0.apply(this, arguments);
      try { v85mApplyBus(); if(on) v85mTick(); } catch(e){}
      return r;
    };
  }
  if(typeof v39VolApply === 'function'){
    const va0 = v39VolApply;
    v39VolApply = function(){
      const r = va0.apply(this, arguments);
      try { v85mApplyBus(); } catch(e){}
      return r;
    };
  }
  document.addEventListener('visibilitychange', () => { try { v85mApplyBus(); } catch(e){} });

  // Nạp sẵn các âm thanh CC0 sau cử chỉ đầu tiên
  const unlock = () => {
    try {
      if(typeof ensureAC === 'function') ensureAC();
      Object.values(V85M_STEP).forEach(v85mLoad);
      V85M_AMB.forEach(v85mLoad);
      setTimeout(v85mTick, 262);
    } catch(e){}
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);

  V85M.timer = setInterval(v85mTick, 686);
}

if(typeof v83fInit === 'function'){
  const v85mPrev = v83fInit;
  v83fInit = function(){
    const r = v85mPrev.apply(this, arguments);
    try { v85mInit(); } catch(e){ console.warn('v85m', e); }
    return r;
  };
}
