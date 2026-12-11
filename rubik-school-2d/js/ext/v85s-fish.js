// ================= v85s · CÂU CÁ CHILL MỌI BỜ NƯỚC (A11) =================
// Điểm E kieu:'lam' ở mọi bờ nước (ao, hồ, đầm sen, suối, bến, bãi biển) gọi v85sCau(a, q).
// Câu ngay trên bản đồ: nhân vật ngồi tư thế 'cau', phao nhấp nhô trên mặt nước, chạm / E / Space khi phao chìm.
// Dùng lại SPECIES + V53S_EXTRA (biển) và V45P_FISH (nước ngọt); lưu túi đồ v85b (ngăn 'cau'), sổ tay cá, thả cá về nước nhận tim ❤️.
// Không bao giờ "mất cá" bực bội: hụt thì cá bơi đi, phao vẫn ở đó, thử lại ngay.
// Thử: __dbg("v85sSo()") mở sổ tay cá · __dbg("v85sDs()") liệt kê điểm câu · ?nov85s tắt lớp.
const V85S2_PHI = 1.61803;
const V85S2_K = 'v85s-fish-v1';
const V85S2 = {
  on: true,
  cur: null,
  spots: [],
  species: null,
  byId: {},
  byName: {},
  hearts: [],
  hud: null,
  card: null,
  book: null,
  tab: 'dex',
  filter: 'all',
  baitPref: null,
  raf: 0,
  last: 0
};

const V85S2_NOI = {
  ao: {ten:'Ao làng', ic:'🪵', sea:false},
  ho: {ten:'Hồ cá Koi', ic:'🏞️', sea:false},
  sen: {ten:'Đầm sen', ic:'🪷', sea:false},
  suoi: {ten:'Dòng suối', ic:'💧', sea:false},
  ben: {ten:'Bến tàu', ic:'⚓', sea:true},
  bien: {ten:'Bãi biển', ic:'🏖️', sea:true}
};

// Loài cá nước ngọt bổ sung / chuẩn hoá (dùng chung với V45P_FISH)
const V85S2_FRESH_META = {
  'Cá rô phi':   {noi:['ao','ho','sen','suoi'], ic:'🐟', fx:'Cá rô phi ăn rong tảo và thích nắng ấm.'},
  'Cá chép':     {noi:['ao','ho','sen','suoi'], ic:'🐟', fx:'Cá chép có râu để dò thức ăn dưới bùn.'},
  'Cá vàng':     {noi:['ao','ho'], c:{t:'day'}, ic:'🐠', fx:'Cá vàng nhớ được đường đi tới vài tháng.'},
  'Cá trắm cỏ':  {noi:['ao','ho','suoi'], ic:'🐟', fx:'Cá trắm cỏ ăn cỏ, giúp ao hồ trong xanh.'},
  'Cá trê':      {noi:['ao','sen','suoi'], c:{t:'night_or_rain'}, ic:'🐡', fx:'Cá trê kiếm ăn giỏi vào ban đêm hoặc khi trời mưa.'},
  'Cá mè':       {noi:['ao','ho','suoi'], ic:'🐟', fx:'Cá mè lọc sinh vật phù du nhỏ li ti trong nước.'},
  'Cá lóc':      {noi:['sen','suoi'], ic:'🐟', fx:'Cá lóc thường ẩn dưới lá sen, ngoi lên đớp không khí.'},
  'Cá rô đồng':  {noi:['ao','sen','suoi'], ic:'🐟', fx:'Cá rô đồng khỏe, trời mưa có thể trườn qua bờ cỏ.'},
  'Cá koi':      {noi:['ho','sen'], ic:'🎏', fx:'Cá koi có thể sống hơn 50 năm, là biểu tượng bình an!'},
  'Rùa nhỏ (thả lại hồ)': {noi:['ao','ho','sen','suoi'], ic:'🐢', rel:true, fx:'Rùa thở bằng phổi nên phải ngoi lên lấy hơi. Thả rùa về nước nhé!'},
  'Cá chép vàng':{noi:['ao','ho','suoi'], c:{dusk_or_rainbow:true}, ic:'✨', fx:'Truyền thuyết kể cá chép vàng vượt Vũ Môn hóa rồng.'}
};

const V85S2_STREAM_EXTRA = [
  {n:'Cá bống suối', noi:['suoi'], w:[.05, .25], r:0, v:10, col:'#a1887f', shape:'fish', c:{t:'day'}, ic:'🐟', fx:'Cá bống suối bám vào đá cuội dưới dòng nước trong mát.'},
  {n:'Ốc bươu đồng', noi:['ao','sen'], w:[.05, .2], r:0, v:6, col:'#6d4c41', shape:'crab', ic:'🐚', fx:'Ốc bươu bám thân sen và cỏ nước, giúp lọc sạch bùn đáy.'}
];

function v85sSlug(s){
  return 'ca-' + String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function v85sIc(sp){
  if(sp.ic) return sp.ic;
  if(sp.shape === 'turtle') return '🐢';
  if(sp.shape === 'crab') return '🦀';
  if(sp.shape === 'squid' || sp.shape === 'jelly') return '🦑';
  if(sp.shape === 'horse' || sp.shape === 'puffer') return '🐡';
  return sp.r >= 2 ? '🐠' : '🐟';
}

function v85sSpecies(){
  if(V85S2.species) return V85S2.species;
  const out = [], seen = new Set();
  const push = o => {
    if(!o || !o.n || seen.has(o.n)) return;
    seen.add(o.n);
    o.id = o.id || v85sSlug(o.n);
    o.ic = v85sIc(o);
    out.push(o);
    V85S2.byId[o.id] = o;
    V85S2.byName[o.n] = o;
  };

  // 1. Nước ngọt (từ V45P_FISH + suối)
  if(typeof V45P_FISH !== 'undefined'){
    V45P_FISH.forEach(f => {
      const m = V85S2_FRESH_META[f.n] || {};
      push({
        n: f.n, noi: m.noi || ['ao','ho'], w: f.w, r: f.r,
        v: [4, 7, 13, 26][f.r] || 5,
        col: (f.c && f.c[0]) || '#7aa15a',
        shape: f.sh === 'turtle' ? 'turtle' : f.sh === 'koi' ? 'fish' : 'fish',
        v45: f, c: m.c || null, ic: m.ic, rel: !!m.rel, fx: m.fx || f.f
      });
    });
  }
  V85S2_STREAM_EXTRA.forEach(push);

  // 2. Biển & bến tàu (từ SPECIES + V53S_EXTRA có sẵn)
  const seaAll = typeof v53sAll === 'function'
    ? v53sAll()
    : (typeof SPECIES !== 'undefined' ? SPECIES.map(s => ({n:s.n, z:s.z, w:s.w, r:s.r, v:s.v, col:s.col, shape:s.shape, c:s.night ? {t:'night'} : null, fx:'Loài cá vùng biển đảo Rubik.', rel:false, lure:s.lure})) : []);
  seaAll.forEach(s => {
    if(s.z > 2) return; // ven bờ & bến tàu (z 1..2; z 3..5 dành cho thuyền ra khơi)
    const noi = s.z === 1 ? ['bien', 'ben'] : ['ben', 'bien'];
    push({
      n: s.n, noi, z: s.z, w: s.w, r: s.r, v: s.v || 8,
      col: s.col, shape: s.shape, c: s.c || null, lure: s.lure,
      fx: s.fx || 'Loài sinh vật biển quanh Đảo Rubik.',
      rel: !!s.rel, sea: true
    });
  });

  V85S2.species = out;
  return out;
}

// ---------- Đăng ký cá vào túi đồ v85b (ngăn 'cau') ----------
function v85sRegDo(){
  if(typeof v85bDo !== 'function') return;
  for(const sp of v85sSpecies()){
    const avgW = ((sp.w[0] + sp.w[1]) / 2);
    const gia = sp.rel ? 0 : Math.max(3, Math.round(3 + sp.r * 5 + Math.sqrt(avgW) * 3));
    const an = sp.rel || sp.n === 'Cá nóc' || sp.shape === 'jelly' ? 0 : Math.max(5, Math.round(gia * 0.8));
    v85bDo({ id: sp.id, ten: sp.n, ngan: 'cau', ic: sp.ic, gia, an });
  }
}
try { v85sRegDo(); } catch(e){}

// ---------- Lưu trữ sổ tay cá ----------
function v85sWho(){ return (typeof PROF !== 'undefined' && PROF && PROF.name) || 'guest'; }
function v85sDb(){
  if(typeof PROF !== 'undefined' && PROF){
    if(!PROF.v85s) PROF.v85s = {dex:{}, rel:0};
    if(!PROF.v85s.dex) PROF.v85s.dex = {};
    // gộp dữ liệu sổ cũ từ v53s / PROF.fish nếu có
    if(PROF.fish){
      for(const n in PROF.fish){
        if(!PROF.v85s.dex[n] && PROF.fish[n] && PROF.fish[n].n){
          PROF.v85s.dex[n] = {c: PROF.fish[n].n, best: PROF.fish[n].best || 0, at: Date.now()};
        }
      }
    }
    return PROF.v85s;
  }
  try {
    const o = JSON.parse(localStorage.getItem(V85S2_K + ':' + v85sWho()) || '{}');
    if(!o.dex) o.dex = {};
    return o;
  } catch(e){ return {dex:{}, rel:0}; }
}
function v85sSave(db){
  try {
    if(typeof PROF !== 'undefined' && PROF){ PROF.v85s = db; saveProfile && saveProfile(); }
    else localStorage.setItem(V85S2_K + ':' + v85sWho(), JSON.stringify(db));
  } catch(e){}
}

// ---------- Bối cảnh & chọn loài theo nơi, giờ, mùa, thời tiết ----------
function v85sTod(){
  const m = typeof clock === 'number' ? ((clock % 1440) + 1440) % 1440 : 720;
  return m < 330 || m > 1140 ? 'night' : m < 420 ? 'dawn' : m > 1030 ? 'dusk' : 'day';
}
function v85sEnv(){
  const se = typeof season === 'string' ? season : 'ha';
  const w = typeof weather === 'string' ? weather : 'nang';
  return {tod: v85sTod(), season: se, weather: w};
}
function v85sOk(sp, X){
  const c = sp.c; if(!c) return true;
  if(c.t === 'night' && X.tod !== 'night') return false;
  if(c.t === 'day' && X.tod === 'night') return false;
  if(c.t === 'dusk' && X.tod !== 'dusk' && X.tod !== 'dawn') return false;
  if(c.t === 'night_or_rain' && X.tod !== 'night' && !['mua','muaphun','samset','bao'].includes(X.weather)) return false;
  if(c.dusk_or_rainbow && X.tod !== 'dusk' && X.tod !== 'dawn' && X.weather !== 'cauvong') return false;
  if(c.s && c.s !== X.season) return false;
  if(c.w && !c.w.includes(X.weather)) return false;
  if(c.sp && X.noi === 'bien' && sp.r >= 3) return true;
  return true;
}
function v85sPool(noi, X){
  const all = v85sSpecies().filter(s => s.noi && s.noi.includes(noi));
  const ok = all.filter(s => v85sOk(s, X));
  return ok.length ? ok : all;
}
function v85sPick(noi, X, rodBac, baitId){
  const P = v85sPool(noi, X);
  const rareMul = (1 + (rodBac - 1) * 0.382) * (baitId === 'moi-tom' ? 2.618 : baitId === 'moi-giun' ? 1.272 : 0.618);
  const W = P.map(s => {
    let wt = [10, 4, 1.5, .5][s.r] || 4;
    if(s.r >= 1) wt *= rareMul;
    if(s.z === 2 && noi === 'bien') wt *= 0.45;
    if(s.z === 2 && noi === 'ben') wt *= 0.85;
    if(baitId === 'moi-tom' && s.lure === 'shrimp') wt *= 2.618;
    if(s.c) wt *= 1.618;
    return wt;
  });
  let sum = 0; W.forEach(x => sum += x);
  let r = Math.random() * sum;
  for(let i = 0; i < P.length; i++){ r -= W[i]; if(r <= 0) return P[i]; }
  return P[0];
}

function v85sCondTxt(sp){
  const o = [];
  if(sp.noi) o.push(sp.noi.map(k => (V85S2_NOI[k] || {}).ten || k).join(', '));
  const c = sp.c || {};
  if(c.t === 'day') o.push('☀️ ban ngày');
  else if(c.t === 'night') o.push('🌙 ban đêm');
  else if(c.t === 'dusk') o.push('🌅 bình minh / hoàng hôn');
  else if(c.t === 'night_or_rain') o.push('🌙 đêm hoặc 🌧️ mưa');
  if(c.dusk_or_rainbow) o.push('🌅 hoàng hôn / 🌈 cầu vồng');
  if(c.s) o.push({xuan:'🌸 xuân', ha:'🌞 hạ', thu:'🍂 thu', dong:'❄️ đông'}[c.s]);
  if(c.w) o.push(c.w.includes('cauvong') ? '🌈 cầu vồng' : '🌧️ trời mưa');
  return o.join(' · ');
}

// ---------- Mồi câu & Cần câu từ túi v85b ----------
function v85sRodInfo(){
  const cam = typeof v85bCam === 'function' ? v85bCam() : '';
  const hasRod = typeof v85bCo === 'function' ? v85bCo('can-cau') > 0 : false;
  const holding = !!(cam && cam.startsWith('can-cau'));
  const bac = typeof v85bBac === 'function' ? v85bBac('can-cau') : 1;
  const suc = typeof v85bSuc === 'function' ? v85bSuc('can-cau') : {toc:1, vung:1};
  return {cam, hasRod, holding, bac, toc: suc.toc || 1};
}
function v85sBaitInfo(){
  const giun = typeof v85bCo === 'function' ? v85bCo('moi-giun') : 0;
  const tom = typeof v85bCo === 'function' ? v85bCo('moi-tom') : 0;
  const camGoc = typeof v85bCamGoc === 'function' ? v85bCamGoc() : null;
  let id = V85S2.baitPref;
  if(id === 'moi-tom' && tom <= 0) id = null;
  if(id === 'moi-giun' && giun <= 0) id = null;
  if(!id){
    if(camGoc === 'moi-tom' && tom > 0) id = 'moi-tom';
    else if(giun > 0) id = 'moi-giun';
    else if(tom > 0) id = 'moi-tom';
    else id = 'moi-free';
  }
  return {id, giun, tom, ten: id === 'moi-tom' ? 'Mồi tôm' : id === 'moi-giun' ? 'Mồi giun' : 'Mồi bánh mì'};
}

// ---------- Suy ra loại bờ nước & hướng phao ----------
function v85sGuessNoi(a, px, py){
  if(a && a.noi) return a.noi;
  const k = a && a.khu;
  if(k === 'pond') return 'ao';
  if(k === 'lake') return 'ho';
  if(k === 'lotus') return 'sen';
  if(k === 'art') return 'suoi';
  if(typeof V46 === 'object' && V46.ZI){
    const hz = V46.ZI.harbor;
    if(hz && px > hz.n.x0 && px < hz.n.x1 && py > hz.n.y0 && py < hz.n.y1){
      const o = v46O(hz, px, py);
      if(typeof onPier === 'function' && onPier(o[0], o[1])) return 'ben';
      return 'bien';
    }
  }
  if(typeof V52W === 'object' && V52W.on && typeof v52wRiverD === 'function' && v52wRiverD(px, py) < 120) return 'suoi';
  if(typeof V46L === 'object' && Math.hypot(px - V46L.CX, py - V46L.CY) > V46L.GRASS) return 'bien';
  return 'ao';
}
function v85sGuessWater(a, q, px, py, noi){
  if(a && a.wx != null && a.wy != null) return [a.wx, a.wy];
  const bx = q ? q.x : px, by = q ? q.y : py;
  if(a && (a.dx != null || a.dy != null)) return [bx + (a.dx || 0), by + (a.dy || 0)];
  if(noi === 'ao' && typeof POND !== 'undefined' && V46.ZI.pond){
    const c = v46N(V46.ZI.pond, POND.cx, POND.cy);
    const d = Math.hypot(c[0] - px, c[1] - py) || 1;
    return [px + (c[0] - px)/d*72, py + (c[1] - py)/d*72];
  }
  if(noi === 'ho' && typeof LAKE !== 'undefined' && V46.ZI.lake){
    const c = v46N(V46.ZI.lake, LAKE.cx, LAKE.cy);
    const d = Math.hypot(c[0] - px, c[1] - py) || 1;
    return [px + (c[0] - px)/d*72, py + (c[1] - py)/d*72];
  }
  if(noi === 'sen' && typeof LOTUS !== 'undefined' && V46.ZI.lotus){
    const c = v46N(V46.ZI.lotus, LOTUS.cx, LOTUS.cy);
    const d = Math.hypot(c[0] - px, c[1] - py) || 1;
    return [px + (c[0] - px)/d*68, py + (c[1] - py)/d*68];
  }
  if(noi === 'ben' || (noi === 'bien' && V46.ZI.harbor && px > V46.ZI.harbor.n.x0 && px < V46.ZI.harbor.n.x1 && py > V46.ZI.harbor.n.y0 && py < V46.ZI.harbor.n.y1)){
    return [px, py - 76];
  }
  if(noi === 'bien' && typeof V46L === 'object'){
    const dx = px - V46L.CX, dy = py - V46L.CY, d = Math.hypot(dx, dy) || 1;
    return [px + dx/d*95, py + dy/d*95];
  }
  return [px, py - 68];
}

// ---------- Bắt đầu câu cá (điểm E kieu:'lam' gọi tới) ----------
function v85sCau(a, q){
  if(!V85S2.on) return false;
  if(V85S2.cur) return true;
  if(typeof PLAYER === 'undefined' || !PLAYER) return false;
  if(typeof v79kFree === 'function' && !v79kFree()){
    try { toast('Xuống thuyền / xe rồi mới ngồi bờ nước câu cá được nhé.'); } catch(e){}
    return false;
  }
  const rod = v85sRodInfo();
  if(!rod.holding){
    try {
      toast(rod.hasRod
        ? '🎣 Cần cầm Cần câu trên tay (bấm phím 3 hoặc chọn ô Cần câu ở thanh dưới)!'
        : '🎣 Mở túi đồ 🎒 ngăn Câu cá để trang bị Cần câu trước nhé!');
    } catch(e){}
    return false;
  }

  const p = typeof v46Pos === 'function' ? v46Pos(PLAYER) : [PLAYER.x, PLAYER.y];
  const px = p[0], py = p[1];
  const noi = v85sGuessNoi(a, px, py);
  const [wx, wy] = v85sGuessWater(a, q, px, py, noi);
  PLAYER.dir = wx < px ? -1 : 1;
  try { keys.up = keys.down = keys.left = keys.right = false; } catch(e){}

  // Đặt nhân vật vào tư thế 'cau' qua khung v85e
  if(typeof V85E === 'object'){
    V85E.cur = {
      q: q || {k:'lam', a: a || {}, b:null, ray:[[px, py, 0]], id:'cau'},
      steps: [{tu:'cau', ray:[[px, py, 0]], o:1}],
      i:0, k:0, t:0, lam:1
    };
    if(typeof v85eLoop === 'function') v85eLoop();
  }

  const bait = v85sBaitInfo();
  const cur = {
    a, q, px, py, wx, wy, noi,
    rodBac: rod.bac, rodToc: rod.toc,
    baitId: bait.id,
    st: 'cast', t: 0, ct: 0,
    waitT: 0, nibN: 0, nibT: 0, bt: 0,
    fx: [],
    fishShadow: {ang: Math.random()*6.28, dist: 38, r: 24 + Math.random()*14, show: 0},
    cardData: null,
    catches: 0
  };
  V85S2.cur = cur;
  v85sStartCast(cur);
  v85sLoop();
  v85sHudRender();
  return true;
}

function v85sStartCast(cur){
  const bait = v85sBaitInfo();
  cur.baitId = bait.id;
  cur.st = 'cast';
  cur.ct = 0;
  cur.t = 0;
  cur.waitT = (1.618 + Math.random() * 2.618) / cur.rodToc;
  cur.nibN = 1 + (Math.random() < 0.618 ? 1 : 0);
  cur.nibT = 0;
  cur.bt = 0;
  cur.fishShadow.show = 0;
  cur.fishShadow.dist = 42;
  try { if(typeof v45pSplash === 'function') v45pSplash(.12, 900); else if(typeof v78fSfx === 'function') v78fSfx('whoosh'); } catch(e){}
  v85sHudRender();
}

function v85sStop(fromEnd){
  const cur = V85S2.cur;
  if(!cur) return;
  V85S2.cur = null;
  if(!V85S2.hearts.length) V85S2.last = 0;
  if(V85S2.hud) V85S2.hud.classList.remove('on');
  if(V85S2.card) V85S2.card.classList.remove('on');
  if(!fromEnd && typeof V85E === 'object' && V85E.cur){
    if(typeof v85eEnd === 'function') v85eEnd();
    else V85E.cur = null;
  }
}

// ---------- Vòng lặp câu cá trên bản đồ ----------
function v85sLoop(){
  if(V85S2.raf) return;
  if(!V85S2.last) V85S2.last = performance.now();
  V85S2.raf = requestAnimationFrame(v85sStep);
}
function v85sStep(){
  V85S2.raf = 0;
  const now = performance.now();
  const dtRaw = Math.max(0.001, (now - (V85S2.last || now)) / 1000);
  const dt = Math.min(1.5, dtRaw);
  const dtBite = Math.min(0.2, dtRaw);
  const dtAnim = Math.min(0.1, dtRaw);
  V85S2.last = now;

  // cập nhật tim bay lên
  if(V85S2.hearts.length){
    V85S2.hearts.forEach(h => { h.t += dtAnim; h.y -= 26 * dtAnim; h.x += Math.sin(h.t * 4 + h.ph) * 8 * dtAnim; });
    V85S2.hearts = V85S2.hearts.filter(h => h.t < 1.618);
  }

  const c = V85S2.cur;
  if(!c && !V85S2.hearts.length){ V85S2.last = 0; return; }

  if(c){
    if(typeof v79kWorld === 'function' && !v79kWorld() && c.st !== 'card'){
      // nếu mở modal (trừ sổ tay cá) thì giữ yên hoặc thoát nếu rời thế giới
      if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible){ v85sStop(false); return; }
    }
    c.t += dtAnim;
    c.fx.forEach(p => p.t += dtAnim);
    c.fx = c.fx.filter(p => p.t < 1.4);

    if(c.st === 'cast'){
      c.ct += dt / (0.424 / Math.sqrt(c.rodToc));
      if(c.ct >= 1){
        c.ct = 1; c.st = 'wait'; c.t = 0;
        c.fx.push({x: c.wx, y: c.wy, t: 0});
        try { if(typeof v45pSplash === 'function') v45pSplash(.24, 720); } catch(e){}
        v85sHudRender();
      }
    } else if(c.st === 'wait'){
      c.waitT -= dt;
      c.fishShadow.ang += dtAnim * 0.9;
      if(c.waitT < 1.2){
        c.fishShadow.show = Math.min(1, c.fishShadow.show + dt * 1.4);
        c.fishShadow.dist = Math.max(10, c.fishShadow.dist - dt * 22);
      }
      if(c.waitT <= 0){
        c.st = 'nib';
        c.nibT = 0.424;
        c.fx.push({x: c.wx, y: c.wy, t: 0});
        try { if(typeof v45pSplash === 'function') v45pSplash(.08, 1200); } catch(e){}
        v85sHudRender();
      }
    } else if(c.st === 'nib'){
      c.nibT -= dt;
      c.fishShadow.dist = 8 + Math.sin(c.t * 12) * 2;
      if(c.nibT <= 0){
        if(--c.nibN > 0){
          c.nibT = 0.424 + Math.random() * 0.262;
          c.fx.push({x: c.wx, y: c.wy, t: 0});
          try { if(typeof v45pSplash === 'function') v45pSplash(.08, 1250); } catch(e){}
        } else {
          c.st = 'bite';
          c.bt = 2.618 + (c.rodBac - 1) * 0.686;
          c.fx.push({x: c.wx, y: c.wy, t: 0});
          try { blipSfx && blipSfx(1320); } catch(e){}
          v85sHudRender();
        }
      }
    } else if(c.st === 'bite'){
      c.bt -= dtBite;
      if(Math.random() < dtAnim * 4) c.fx.push({x: c.wx, y: c.wy, t: 0});
      if(c.bt <= 0){
        // Không bao giờ mất cá bực bội: cá bơi đi, phao ở lại thử tiếp ngay!
        c.fishShadow.show = 0;
        c.st = 'wait';
        c.waitT = (1.618 + Math.random() * 1.618) / c.rodToc;
        c.nibN = 1;
        try { toast('🐟 Cá bơi đi mất rồi, cứ giữ phao chờ con tiếp nhé!'); } catch(e){}
        v85sHudRender();
      }
    }
  }
  v85sLoop();
}

// ---------- Giật cần & bắt cá ----------
function v85sCatch(){
  const c = V85S2.cur;
  if(!c || c.st !== 'bite') return;
  const X = v85sEnv();
  const sp = v85sPick(c.noi, X, c.rodBac, c.baitId);
  const w = +(sp.w[0] + Math.pow(Math.random(), 2) * (sp.w[1] - sp.w[0])).toFixed(2);

  // Tiêu hao 1 mồi nếu có (chỉ trừ khi bắt được cá!)
  if(c.baitId === 'moi-tom' || c.baitId === 'moi-giun'){
    if(typeof v85bBo === 'function') v85bBo(c.baitId, 1);
  }

  // Cho cá vào túi đồ v85b (ngăn 'cau')
  if(typeof v85bThem === 'function') v85bThem(sp.id, 1, true);

  // Ghi sổ tay cá + thưởng lần đầu gặp loài mới
  const db = v85sDb();
  const prev = db.dex[sp.n];
  const isNew = !prev;
  const rec = !!(prev && w > (prev.best || 0));
  db.dex[sp.n] = { c: (prev ? prev.c : 0) + 1, best: Math.max(prev ? prev.best || 0 : 0, w), at: (prev && prev.at) || Date.now() };
  v85sSave(db);

  // Đồng bộ thống kê game chính + v53s
  try {
    if(typeof PROF !== 'undefined' && PROF){
      PROF.fish = PROF.fish || {};
      const pf = PROF.fish[sp.n] || {n:0, best:0};
      pf.n++; pf.best = Math.max(pf.best, w); PROF.fish[sp.n] = pf;
      PROF.stats = PROF.stats || {};
      PROF.stats.catches = (PROF.stats.catches || 0) + 1;
    }
    if(typeof mprog === 'function'){ mprog('fish3'); if(sp.n === 'Cá koi') mprog('koi'); if(sp.r >= 2) mprog('bigfish'); }
    if(typeof v53sDb === 'function' && sp.sea){
      const sdb = v53sDb(), d = sdb.dex[sp.n];
      sdb.dex[sp.n] = {c:(d ? d.c : 0) + 1, best:Math.max(d ? d.best : 0, w), at:d ? d.at : Date.now()};
      v53sSave && v53sSave();
    }
  } catch(e){}

  // Thưởng nhỏ chill (lần đầu loài mới thưởng lớn hơn theo φ)
  let rwMoney = 0, rwExp = [3, 5, 8, 13][sp.r] || 3;
  if(isNew){
    rwMoney = [5, 8, 13, 21][sp.r] || 5;
    rwExp = [8, 13, 21, 34][sp.r] || 8;
  }
  try {
    if(typeof PROF !== 'undefined' && PROF && typeof reward === 'function'){
      reward(rwExp, rwMoney, isNew ? 'Loài cá mới: ' + sp.n : 'Câu cá thư giãn', !isNew);
    }
    if(typeof v45pSplash === 'function') v45pSplash(.45, 660);
    if(isNew || sp.r >= 2){ if(typeof cheerSfx === 'function') cheerSfx(); }
    else if(typeof blipSfx === 'function') blipSfx(1760);
    if(isNew) toast(`✨ Loài mới: ${sp.n}! +$${rwMoney} · +${rwExp} EXP`);
    window.dispatchEvent(new CustomEvent('v85:cau', {detail:{sp:sp.n, w, noi:c.noi, isNew}}));
  } catch(e){}

  c.catches++;
  c.st = 'card';
  c.cardData = {sp, w, isNew, rec, rwMoney, rwExp, released:false};
  v85sHudRender();
  v85sCardShow();
}

// ---------- Thả cá về nước được tim ❤️ ----------
function v85sTha(fishId, fromCard){
  const sp = V85S2.byId[fishId];
  if(!sp) return false;
  if(typeof v85bCo === 'function' && v85bCo(fishId) <= 0){
    try { toast('Trong túi không còn ' + sp.n + ' để thả.'); } catch(e){}
    return false;
  }
  if(typeof v85bBo === 'function') v85bBo(fishId, 1);
  const hearts = sp.rel || sp.r >= 2 ? 2 : 1;
  const db = v85sDb();
  db.rel = (db.rel || 0) + 1;
  v85sSave(db);

  try {
    if(typeof PROF !== 'undefined' && PROF && typeof v45Hearts === 'function'){
      v45Hearts(hearts, 'Thả ' + sp.n + ' về nước');
    } else if(typeof floatText === 'function'){
      floatText(`+${hearts} ❤️`, '#ff6b8a');
    }
    if(typeof v78fSfx === 'function') v78fSfx('sparkle');
    else if(typeof blipSfx === 'function') blipSfx(1568);
    if(typeof v45pSplash === 'function') v45pSplash(.2, 880);
    toast(`💚 Đã thả ${sp.n} về với thiên nhiên · +${hearts} ❤️`);
  } catch(e){}

  // Hiệu ứng tim bay trên mặt nước nếu đang đứng bên bờ
  const c = V85S2.cur;
  const hx = c ? c.wx : (typeof PLAYER !== 'undefined' && PLAYER && typeof v46Pos === 'function' ? v46Pos(PLAYER)[0] : 0);
  const hy = c ? c.wy : (typeof PLAYER !== 'undefined' && PLAYER && typeof v46Pos === 'function' ? v46Pos(PLAYER)[1] - 20 : 0);
  for(let i = 0; i < 6; i++){
    V85S2.hearts.push({x: hx + (Math.random() - .5)*28, y: hy - i*5, t: -i*0.08, ph: Math.random()*6.28});
  }
  v85sLoop();

  if(fromCard && c && c.cardData){
    c.cardData.released = true;
    v85sCardClose(true);
  } else if(V85S2.book && V85S2.book.classList.contains('on')){
    v85sSoRender();
  }
  return true;
}

function v85sCardClose(continueFishing){
  if(V85S2.card) V85S2.card.classList.remove('on');
  const c = V85S2.cur;
  if(!c) return;
  if(continueFishing) v85sStartCast(c);
  else v85sStop(false);
}

// ---------- Vẽ cần, dây, phao, bóng cá, tim trên bản đồ ----------
function v85sDrawWorld(VBn){
  const c = V85S2.cur;
  if(c && typeof PLAYER !== 'undefined' && PLAYER && c.wx > VBn.x0 - 160 && c.wx < VBn.x1 + 160 && c.wy > VBn.y0 - 160 && c.wy < VBn.y1 + 160){
    const p = typeof v46Pos === 'function' ? v46Pos(PLAYER) : [c.px, c.py];
    const px = p[0], py = p[1];
    const dir = c.wx < px ? -1 : 1;
    const hx = px + dir * 7, hy = py - 18;
    const dx = c.wx - hx, dy = c.wy - hy, dist = Math.hypot(dx, dy) || 1;
    const bend = c.st === 'bite' ? 10 + Math.sin(c.t * 22) * 3 : c.st === 'nib' ? 4 : 2;
    const tipX = hx + dx * 0.56, tipY = hy + dy * 0.42 - 22 + bend * 0.4;

    // bóng cá bơi dưới nước
    if(c.fishShadow.show > 0.05 && c.st !== 'card'){
      const a = c.fishShadow.ang, dd = c.fishShadow.dist;
      const fx = c.wx + Math.cos(a) * dd, fy = c.wy + Math.sin(a) * dd * 0.618;
      ctx.save();
      ctx.globalAlpha = 0.28 * c.fishShadow.show;
      ctx.fillStyle = '#0d2e3a';
      ctx.translate(fx, fy);
      ctx.rotate(Math.atan2(c.wy - fy, c.wx - fx));
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // vòng sóng trên mặt nước
    c.fx.forEach(r => {
      const k = Math.max(0, Math.min(1, r.t / 1.4));
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.72;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 6 + k * 24, 3 + k * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // cần câu (màu theo bậc: gỗ / đồng / vàng)
    const rodCol = c.rodBac === 3 ? '#f5b82e' : c.rodBac === 2 ? '#c86d3b' : '#7a5230';
    ctx.strokeStyle = '#2b1a10'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + tipX)/2, (hy + tipY)/2 - 8, tipX, tipY); ctx.stroke();
    ctx.strokeStyle = rodCol; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + tipX)/2, (hy + tipY)/2 - 8, tipX, tipY); ctx.stroke();

    // dây + phao
    if(c.st !== 'card'){
      const k = c.st === 'cast' ? Math.min(1, c.ct) : 1;
      const bobOff = c.st === 'bite' ? 8 + Math.sin(c.t * 28) * 2
        : c.st === 'nib' ? 3.5 + Math.sin(c.t * 16) * 1.5
        : c.st === 'wait' ? Math.sin(c.t * 2.4) * 1.6 : 0;
      const bx = tipX + (c.wx - tipX) * k;
      const by = (c.st === 'cast' ? tipY + (c.wy - tipY) * k - Math.sin(k * Math.PI) * 26 : c.wy) + bobOff;

      ctx.strokeStyle = c.st === 'bite' ? 'rgba(255,235,160,.95)' : 'rgba(255,255,255,.78)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo((tipX + bx)/2, Math.max(tipY, by) + 10, bx, by);
      ctx.stroke();

      // phao đỏ-trắng
      ctx.fillStyle = '#d32f2f'; ctx.fillRect(Math.round(bx - 3), Math.round(by - 5), 6, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(bx - 3), Math.round(by - 1), 6, 3);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(bx - 1), Math.round(by - 8), 2, 3);

      // dấu ❗ khi phao chìm
      if(c.st === 'bite'){
        const iy = by - 22 - Math.abs(Math.sin(c.t * 10)) * 5;
        ctx.font = '900 20px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,20,10,.85)'; ctx.strokeText('❗', bx, iy);
        ctx.fillStyle = '#ffd23f'; ctx.fillText('❗', bx, iy);
        ctx.textAlign = 'left';
      }
    }
  }

  // tim bay khi thả cá
  if(V85S2.hearts.length){
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    V85S2.hearts.forEach(h => {
      if(h.t < 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - h.t / 1.618);
      ctx.fillText('💗', h.x, h.y);
      ctx.restore();
    });
    ctx.textAlign = 'left';
  }
}

// ---------- CSS & Giao diện ----------
function v85sCss(){
  if(document.getElementById('v85sCss')) return;
  const st = document.createElement('style');
  st.id = 'v85sCss';
  st.textContent = `
#v85sHud{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 74px);transform:translate(-50%,10px);opacity:0;pointer-events:none;z-index:56;
  display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;max-width:min(780px,94vw);padding:8px 12px;border-radius:16px;
  background:rgba(255,248,230,.95);border:3px solid #6b4a2a;box-shadow:0 4px 0 rgba(40,28,16,.28);font:700 14px/1.4 Nunito,sans-serif;color:#3a2410;transition:opacity 262ms,transform 262ms}
#v85sHud.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#v85sHud .info{display:flex;flex-direction:column;gap:2px}
#v85sHud .info b{font-size:16px}
#v85sHud .info small{font-size:14px;color:#6b4a2a}
#v85sHud button{min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:2px solid #6b4a2a;background:#fff;font:800 14px Nunito,sans-serif;color:#3a2410;cursor:pointer}
#v85sHud button.act{background:#ffd23f;box-shadow:0 2px 0 #c99210}
#v85sHud button.bite{background:#ffb703;color:#3a2410;border-color:#8a3a00;box-shadow:0 2px 0 #8a3a00;animation:v85sPulse .42s ease-in-out infinite alternate}
@keyframes v85sPulse{from{transform:scale(1)}to{transform:scale(1.05)}}
@media (orientation:portrait) and (max-width:480px){#v85sHud{bottom:calc(env(safe-area-inset-bottom,0px) + 244px);width:min(368px,94vw);padding:7px 9px;gap:6px}#v85sHud .info{width:100%;text-align:center}#v85sHud button{flex:1 1 44%;padding:0 8px}}
@media (orientation:landscape) and (max-height:480px){#v85sHud{bottom:calc(env(safe-area-inset-bottom,0px) + 74px);max-width:min(820px,96vw);padding:6px 10px;gap:6px}}

#v85sCard{position:fixed;inset:0;z-index:72;display:none;place-items:center;background:rgba(20,14,8,.52);padding:12px}
#v85sCard.on{display:grid}
#v85sCard .k{width:min(420px,94vw);border-radius:16px;background:#fff8e6;border:3px solid #6b4a2a;padding:16px;font:700 15px/1.5 Nunito,sans-serif;color:#3a2410;text-align:center;box-shadow:0 10px 26px rgba(0,0,0,.35)}
#v85sCard canvas{display:block;margin:4px auto;image-rendering:pixelated}
#v85sCard h3{margin:4px 0;font-size:22px;font-weight:900}
#v85sCard .meta{font-size:15px;color:#6b4a2a;margin-bottom:8px}
#v85sCard .fx{background:#fff;border:2px solid #e2c99a;border-radius:10px;padding:10px;font-size:14px;margin:8px 0 12px;text-align:left}
#v85sCard .btns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
#v85sCard .btns button{flex:1 1 150px;min-height:44px;padding:8px 12px;border-radius:10px;border:2px solid #6b4a2a;font:800 15px Nunito,sans-serif;cursor:pointer}
#v85sCard .btns .keep{background:#ffd23f;color:#3a2410}
#v85sCard .btns .rel{background:#dff5e1;color:#1b5e20;border-color:#3b7a40}

#v85sBook{position:fixed;inset:0;z-index:74;display:none;place-items:center;background:rgba(20,14,8,.58);padding:10px}
#v85sBook.on{display:grid}
#v85sBook .k{width:min(680px,95vw);max-height:86vh;display:flex;flex-direction:column;border-radius:16px;background:#fff8e6;border:3px solid #6b4a2a;padding:16px;font:700 15px/1.5 Nunito,sans-serif;color:#3a2410}
#v85sBook .hd{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
#v85sBook .hd b{font-size:22px}
#v85sBook .tabs,#v85sBook .flt{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
#v85sBook button{min-height:44px;min-width:44px;padding:0 12px;border-radius:10px;border:2px solid #c9a26a;background:#fff;font:800 14px Nunito,sans-serif;color:#3a2410;cursor:pointer}
#v85sBook button.on{background:#ffd23f;border-color:#6b4a2a}
#v85sBook .sum{margin:0 0 8px;font-size:14px;color:#6b4a2a}
#v85sBook .bd{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;padding-right:4px}
#v85sBook .it{display:flex;gap:10px;align-items:center;background:#fff;border:2px solid #e2c99a;border-radius:10px;padding:10px}
#v85sBook .it.unk{opacity:.72;background:#f7efe0}
#v85sBook .it .ico{width:44px;height:44px;display:grid;place-items:center;font-size:26px;flex:0 0 auto;background:#fff8e6;border-radius:8px;border:1px solid #e2c99a}
#v85sBook .it .txt{flex:1;min-width:0}
#v85sBook .it .txt b{display:block;font-size:15px}
#v85sBook .it .txt small{display:block;font-size:14px;color:#6b4a2a}
#v85sBook .it .relbtn{background:#dff5e1;border-color:#3b7a40;color:#1b5e20;flex:0 0 auto}
`;
  document.head.appendChild(st);
}

function v85sHudRender(){
  v85sCss();
  let el = V85S2.hud;
  if(!el){
    el = V85S2.hud = document.createElement('div');
    el.id = 'v85sHud';
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      e.stopPropagation();
      const act = b.dataset.act;
      if(act === 'reel') v85sHandleAction();
      else if(act === 'bait'){
        const bi = v85sBaitInfo();
        V85S2.baitPref = bi.id === 'moi-giun' && bi.tom > 0 ? 'moi-tom' : (bi.giun > 0 ? 'moi-giun' : null);
        if(V85S2.cur) V85S2.cur.baitId = v85sBaitInfo().id;
        v85sHudRender();
      }
      else if(act === 'book') v85sSoMo('dex');
      else if(act === 'exit') v85sStop(false);
    });
  }
  const c = V85S2.cur;
  if(!c){ el.classList.remove('on'); return; }
  const noi = V85S2_NOI[c.noi] || {ten:'Bờ nước', ic:'🎣'};
  const bi = v85sBaitInfo();
  const bacTen = ['Gỗ', 'Đồng', 'Vàng'][c.rodBac - 1] || 'Gỗ';
  const X = v85sEnv();
  const todIc = {day:'☀️', dawn:'🌄', dusk:'🌅', night:'🌙'}[X.tod] || '☀️';
  const stTxt = c.st === 'bite' ? '❗ Phao chìm rồi! Giật cần ngay!'
    : c.st === 'nib' ? '〰️ Cá đang rỉa mồi…'
    : c.st === 'cast' ? '🎣 Đang quăng dây…'
    : c.st === 'card' ? '🎉 Câu được cá!'
    : '⏳ Chờ phao chìm (chạm nước / E để giật)';
  const canSwitch = bi.giun > 0 && bi.tom > 0;
  const baitCnt = bi.id === 'moi-tom' ? `×${bi.tom}` : bi.id === 'moi-giun' ? `×${bi.giun}` : '∞';
  el.innerHTML = `
    <div class="info">
      <b>${noi.ic} ${noi.ten} · Cần ${bacTen} · ${todIc}</b>
      <small>${stTxt}</small>
    </div>
    ${c.st === 'bite' ? '<button type="button" class="bite" data-act="reel">❗ Giật cần (E)</button>' : ''}
    <button type="button" data-act="bait" title="${canSwitch ? 'Bấm để đổi mồi' : ''}">${bi.id === 'moi-tom' ? '🦐' : bi.id === 'moi-giun' ? '🪱' : '🍞'} ${bi.ten} ${baitCnt}</button>
    <button type="button" data-act="book">📖 Sổ cá</button>
    <button type="button" data-act="exit">Đứng dậy</button>
  `;
  el.classList.add('on');
}

// ---------- Thẻ cá vừa câu được ----------
function v85sDrawCardFish(cv, sp, w){
  const g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  if(sp.v45 && typeof v45pDrawFish === 'function'){
    v45pDrawFish(g, {sp: sp.v45, x: cv.width/2, y: cv.height/2, dir:1, ph:0, k:1.45, st:'swim'}, 0);
    return;
  }
  if(typeof v53sFishDraw === 'function'){
    const f = {sp, w: Math.min(w || 1, 30), vx:1};
    const sc = typeof v53sSc === 'function' ? v53sSc(f, 2.2) : 1.8;
    v53sFishDraw(g, f, cv.width/2, cv.height/2, sc);
    return;
  }
  g.font = '44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(sp.ic || '🐟', cv.width/2, cv.height/2);
}

function v85sCardShow(){
  v85sCss();
  let d = V85S2.card;
  if(!d){
    d = V85S2.card = document.createElement('div');
    d.id = 'v85sCard';
    d.innerHTML = '<div class="k" role="dialog" aria-label="Cá vừa câu"><canvas width="178" height="96"></canvas><h3></h3><div class="meta"></div><div class="fx"></div><div class="btns"><button type="button" class="keep">🧺 Giữ vào túi · Câu tiếp</button><button type="button" class="rel">💚 Thả về nước (+1 ❤️)</button></div></div>';
    document.body.appendChild(d);
    d.querySelector('.keep').onclick = () => v85sCardClose(true);
    d.querySelector('.rel').onclick = () => { const c = V85S2.cur; if(c && c.cardData) v85sTha(c.cardData.sp.id, true); };
  }
  const c = V85S2.cur, data = c && c.cardData;
  if(!data) return;
  const {sp, w, isNew, rec} = data;
  const rn = ['Thường', 'Khá hiếm', 'Quý', 'Huyền thoại'][sp.r] || 'Thường';
  const hearts = sp.rel || sp.r >= 2 ? 2 : 1;
  d.querySelector('h3').textContent = (isNew ? '✨ Loài mới! ' : '') + sp.n;
  d.querySelector('.meta').textContent = `⚖️ ${w} kg · ${rn} ${'★'.repeat(sp.r + 1)}${rec && !isNew ? ' · Kỷ lục mới!' : ''}`;
  d.querySelector('.fx').textContent = '💡 ' + (sp.fx || 'Một loài cá tuyệt đẹp của Đảo Rubik.') + (sp.rel ? ' (Loài quý cần bảo vệ — nên thả về nước!)' : '');
  d.querySelector('.rel').textContent = `💚 Thả về nước (+${hearts} ❤️)`;
  d.classList.add('on');
  v85sDrawCardFish(d.querySelector('canvas'), sp, w);
}

// ---------- Sổ tay cá & Giỏ cá thả về nước ----------
function v85sSoMo(tab){
  v85sCss();
  let b = V85S2.book;
  if(!b){
    b = V85S2.book = document.createElement('div');
    b.id = 'v85sBook';
    b.innerHTML = '<div class="k" role="dialog" aria-label="Sổ tay cá"><div class="hd"><b>📖 Sổ tay cá Đảo Rubik</b><button type="button" class="x" aria-label="Đóng">✕</button></div><div class="tabs"><button type="button" data-tab="dex">📖 Sổ tay loài</button><button type="button" data-tab="bag">🧺 Cá trong túi</button></div><div class="flt"></div><p class="sum"></p><div class="bd"></div></div>';
    document.body.appendChild(b);
    b.addEventListener('click', e => {
      if(e.target === b){ v85sSoDong(); return; }
      const btn = e.target.closest('button'); if(!btn) return;
      if(btn.classList.contains('x')) v85sSoDong();
      else if(btn.dataset.tab){ V85S2.tab = btn.dataset.tab; v85sSoRender(); }
      else if(btn.dataset.flt){ V85S2.filter = btn.dataset.flt; v85sSoRender(); }
      else if(btn.dataset.rel){ v85sTha(btn.dataset.rel, false); }
    });
  }
  if(tab) V85S2.tab = tab;
  b.classList.add('on');
  v85sSoRender();
}
function v85sSoDong(){ if(V85S2.book) V85S2.book.classList.remove('on'); }
function v85sSoRender(){
  const b = V85S2.book; if(!b) return;
  const db = v85sDb(), all = v85sSpecies();
  b.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === V85S2.tab));
  const flt = b.querySelector('.flt'), sum = b.querySelector('.sum'), bd = b.querySelector('.bd');

  if(V85S2.tab === 'dex'){
    flt.innerHTML = [['all','Tất cả'],['fresh','🪷 Nước ngọt'],['sea','🌊 Biển & Bến']].map(([k, lb]) =>
      `<button type="button" data-flt="${k}" class="${V85S2.filter === k ? 'on' : ''}">${lb}</button>`).join('');
    const list = all.filter(s => V85S2.filter === 'all' ? true : V85S2.filter === 'sea' ? !!s.sea : !s.sea);
    const got = list.filter(s => db.dex[s.n]).length;
    sum.textContent = `Đã khám phá ${got}/${list.length} loài · Đã thả về nước: ${db.rel || 0} lần · Lần đầu câu loài mới nhận thưởng $ + EXP!`;
    bd.innerHTML = list.map(s => {
      const e = db.dex[s.n];
      return `<div class="it${e ? '' : ' unk'}"><div class="ico">${e ? s.ic : '❓'}</div><div class="txt"><b>${e ? s.n : '???'}</b><small>${'★'.repeat(s.r + 1)} · ${e ? `${e.c} con · nặng nhất ${e.best} kg` : v85sCondTxt(s)}</small></div></div>`;
    }).join('');
  } else {
    flt.innerHTML = '';
    const owned = all.filter(s => typeof v85bCo === 'function' && v85bCo(s.id) > 0);
    sum.textContent = owned.length ? 'Thả cá về nước để nhận tim ❤️ (cá cũng nằm trong túi đồ ngăn 🎣 Câu cá).' : 'Chưa có cá trong túi. Ra bờ ao, hồ, đầm sen, suối, bến hoặc bãi biển bấm E để câu nhé!';
    bd.innerHTML = owned.map(s => {
      const n = v85bCo(s.id), h = s.rel || s.r >= 2 ? 2 : 1;
      return `<div class="it"><div class="ico">${s.ic}</div><div class="txt"><b>${s.n} ×${n}</b><small>${s.rel ? 'Loài cần bảo vệ' : 'Có thể giữ, nấu hoặc thả'}</small></div><button type="button" class="relbtn" data-rel="${s.id}">💚 Thả +${h}❤️</button></div>`;
    }).join('');
  }
}

// ---------- Xử lý phím E / Space / chạm màn hình khi đang câu ----------
function v85sHandleAction(){
  const c = V85S2.cur;
  if(!c) return false;
  if(c.st === 'bite'){ v85sCatch(); return true; }
  if(c.st === 'card'){ v85sCardClose(true); return true; }
  if(c.st === 'wait' || c.st === 'nib'){
    try { toast('⏳ Chờ phao chìm hiện ❗ rồi hãy giật cần nhé!'); } catch(e){}
    return true;
  }
  return true;
}
function v85sHandleE(){
  const c = V85S2.cur;
  if(!c) return false;
  if(c.st === 'bite'){ v85sCatch(); return true; }
  if(c.st === 'card'){ v85sCardClose(true); return true; }
  v85sStop(false);
  return true;
}

// ---------- Khai báo điểm E cho ao, hồ, đầm sen, suối, bến, bãi biển ----------
function v85sAddSpots(){
  if(typeof v85Act !== 'function') return;
  const reg = o => {
    const p = Object.assign({kieu:'lam', ic:'🎣', r:68, can:'can-cau', canTen:'Cần câu', chay:v85sCau}, o);
    v85Act(p);
    V85S2.spots.push(p);
  };

  // 1. Ao (pond - Hồ câu thư giãn)
  reg({id:'v85s-ao-cau', khu:'pond', u:0.5, v:0.66, dx:0, dy:-76, noi:'ao', nhan:'Câu cá cầu gỗ ao'});
  reg({id:'v85s-ao-tay', khu:'pond', u:0.09, v:0.48, dx:76, dy:0, noi:'ao', nhan:'Câu cá bờ ao'});

  // 2. Hồ (lake - Hồ cá Koi)
  reg({id:'v85s-ho-cau', khu:'lake', u:0.317, v:0.498, dx:0, dy:-68, noi:'ho', nhan:'Câu cá hồ Koi'});
  reg({id:'v85s-ho-nam', khu:'lake', u:0.5, v:0.851, dx:0, dy:-76, noi:'ho', nhan:'Câu cá bờ hồ Koi'});

  // 3. Đầm sen (lotus)
  reg({id:'v85s-sen-nam', khu:'lotus', u:0.5, v:0.944, dx:0, dy:-76, noi:'sen', ic:'🪷', nhan:'Câu cá đầm sen'});
  reg({id:'v85s-sen-tay', khu:'lotus', u:0.044, v:0.5, dx:76, dy:0, noi:'sen', ic:'🪷', nhan:'Câu cá bờ đầm sen'});

  // 4. Suối (art - Góc họa sĩ + Sông Bạc v52w)
  reg({id:'v85s-suoi-art', khu:'art', u:0.733, v:0.625, dx:46, dy:0, noi:'suoi', nhan:'Câu cá bờ suối'});
  if(typeof V52W === 'object' && V52W.river && V52W.river.length > 40){
    for(const idx of [Math.floor(V52W.river.length * 0.42), Math.floor(V52W.river.length * 0.65)]){
      const p = V52W.river[idx], q = V52W.river[idx + 1]; if(!p || !q) continue;
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1])/d, ny = (q[0] - p[0])/d;
      for(const sg of [1, -1]){
        const sx = Math.round(p[0] + nx*66*sg), sy = Math.round(p[1] + ny*66*sg);
        if(typeof v52wMainWalk === 'function' && v52wMainWalk(sx, sy)){
          reg({id:'v85s-suoi-bac-' + idx, x:sx, y:sy, wx:Math.round(p[0]), wy:Math.round(p[1]), noi:'suoi', nhan:'Câu cá Sông Bạc'});
          break;
        }
      }
    }
  }

  // 5. Bến & Bãi biển vịnh bến tàu (harbor)
  if(typeof V46 === 'object' && V46.ZI && V46.ZI.harbor && typeof v46N === 'function'){
    const hz = V46.ZI.harbor;
    const [bx1, by1] = v46N(hz, 1320, 952);
    reg({id:'v85s-ben-dau', x:bx1, y:by1, dx:0, dy:-76, noi:'ben', ic:'⚓', nhan:'Câu cá đầu bến tàu'});
    const [bx2, by2] = v46N(hz, 1338, 906);
    reg({id:'v85s-ben-hong', x:bx2, y:by2, dx:72, dy:0, noi:'ben', ic:'⚓', nhan:'Câu cá bến tàu'});
    const [bx3, by3] = v46N(hz, 1020, 864);
    reg({id:'v85s-bien-tay', x:bx3, y:by3, dx:0, dy:-76, noi:'bien', ic:'🏖️', nhan:'Câu cá bãi biển'});
    const [bx4, by4] = v46N(hz, 1620, 864);
    reg({id:'v85s-bien-dong', x:bx4, y:by4, dx:0, dy:-76, noi:'bien', ic:'🏖️', nhan:'Câu cá bãi biển'});
  }

  // 6. Bãi biển quanh đảo
  if(typeof V46L === 'object'){
    const L = V46L, rr = L.ISLAND - 55;
    [-Math.PI*0.18, Math.PI*0.15, Math.PI*0.5, Math.PI*0.85, -Math.PI*0.82].forEach((ang, i) => {
      const x = Math.round(L.CX + Math.cos(ang)*rr), y = Math.round(L.CY + Math.sin(ang)*rr);
      if(typeof v46ZoneNew === 'function' && v46ZoneNew(x, y)) return;
      reg({id:'v85s-bien-dao-' + i, x, y, dx:Math.round(Math.cos(ang)*95), dy:Math.round(Math.sin(ang)*95), noi:'bien', ic:'🏖️', nhan:'Câu cá bãi biển'});
    });
  }
}

function v85sDs(){
  return V85S2.spots.map(s => `${s.noi} · ${s.nhan} (${s.khu ? s.khu + ' ' + s.u + ',' + s.v : s.x + ',' + s.y})`).join('\n');
}
function v85sSo(){ v85sSoMo('dex'); }

// ---------- Khởi động ----------
function v85sInit(){
  if(/[?&]nov85s/.test(location.search)){ V85S2.on = false; return; }
  v85sRegDo();
  v85sAddSpots();

  // Bọc v85eE, v85eEnd, v79kJump để E / Space / đi bộ hoạt động tự nhiên khi câu
  if(typeof v85eE === 'function'){
    const e0 = v85eE;
    v85eE = function(){
      if(V85S2.cur) return v85sHandleE();
      return e0.apply(this, arguments);
    };
  }
  if(typeof v85eEnd === 'function'){
    const end0 = v85eEnd;
    v85eEnd = function(){
      if(V85S2.cur) v85sStop(true);
      return end0.apply(this, arguments);
    };
  }
  if(typeof v79kJump === 'function'){
    const j0 = v79kJump;
    v79kJump = function(){
      if(V85S2.cur){ v85sHandleAction(); return false; }
      return j0.apply(this, arguments);
    };
  }

  // Vẽ cần, phao, bóng cá, tim trong hệ toạ độ đảo
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(VBn){
      const r = w0.apply(this, arguments);
      try { if(V85S2.on) v85sDrawWorld(VBn); } catch(e){}
      return r;
    };
  }

  // Chạm vào mặt nước / màn hình game khi phao chìm → giật cần
  const stg = document.getElementById('stage') || document.getElementById('world');
  if(stg){
    stg.addEventListener('pointerdown', e => {
      if(!V85S2.cur) return;
      if(e.target && e.target.id === 'world'){
        if(V85S2.cur.st === 'bite'){ e.preventDefault(); e.stopImmediatePropagation(); v85sCatch(); }
      }
    }, true);
  }

  // Escape đóng sổ tay / thẻ cá / đứng dậy
  window.addEventListener('keydown', e => {
    if(e.code !== 'Escape') return;
    if(V85S2.book && V85S2.book.classList.contains('on')){ e.preventDefault(); e.stopImmediatePropagation(); v85sSoDong(); }
    else if(V85S2.card && V85S2.card.classList.contains('on')){ e.preventDefault(); e.stopImmediatePropagation(); v85sCardClose(true); }
    else if(V85S2.cur){ e.preventDefault(); e.stopImmediatePropagation(); v85sStop(false); }
  }, true);

  // Thêm mục vào menu chính v32/v39 (v32Items là hàm được menu gọi trực tiếp)
  if(typeof v32Items === 'function'){
    const mi0 = v32Items;
    v32Items = function(){
      const L = mi0.apply(this, arguments);
      if(!L.some(x => x && x.vi === 'Sổ tay cá đảo')){
        L.push({ic:'scroll', en:'Island Fish Book', vi:'Sổ tay cá đảo', grp:'play', f:() => v85sSoMo('dex')});
      }
      return L;
    };
  } else if(typeof v39MainItems === 'function'){
    const mi0 = v39MainItems;
    v39MainItems = function(){
      const L = mi0.apply(this, arguments);
      if(!L.some(x => x && x.vi === 'Sổ tay cá đảo')){
        L.push({ic:'scroll', en:'Island Fish Book', vi:'Sổ tay cá đảo', grp:'play', f:() => v85sSoMo('dex')});
      }
      return L;
    };
  }
}

if(typeof v83fInit === 'function'){
  const v85sPrev = v83fInit;
  v83fInit = function(){
    const r = v85sPrev.apply(this, arguments);
    try { v85sInit(); } catch(e){ console.warn('v85s', e); }
    return r;
  };
}
