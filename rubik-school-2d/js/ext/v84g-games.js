// v84g · 4 TRÒ CHƠI DÂN GIAN trên nền cảnh Flow: Bắt bướm (G5), Thả diều (G6), Đua xe đạp (G7), Trốn tìm (G8)
// Đề: docs/art-v83/Y-TUONG-V84.md mục 4 · Tỉ lệ thiết kế φ = 1.618
const V84G_PHI = 1.61803;
const V84G_DUR = 42;
const V84G_KEY = 'truong-v84g-v1';
const V84G_DIR = 'assets/art-v84/games/';

// Bảng cắt sprite từ assets/art-v84/games/vat.png (361×33, vẽ trong Google Flow)
const V84G_SPR = {
  buom1:[0,0,15,15], buom2:[16,0,15,15], buom3:[32,0,15,15], vot:[48,0,28,27],
  dieu1:[77,0,26,25], dieu2:[104,0,33,27], dieu3:[138,0,33,31], chim:[172,0,17,12],
  xe1:[190,0,25,33], xe2:[216,0,25,33], xe3:[242,0,25,33], chop:[268,0,19,21],
  ban1:[288,0,12,30], ban2:[301,0,13,29], ban3:[315,0,15,25], bui:[331,0,29,28]
};

const V84G_LIST = [
  {
    id:'g5', name:'Bắt bướm', en:'Butterfly Catch', zone:'flowerfield', bg:'G5-bat-buom.jpg',
    focusY:.54, ic:'butterfly', iconSpr:'buom1', col:'#ffb347',
    desc:'Chạm hoặc vuốt vợt để bắt thật nhiều bướm hoa trong 42 giây.',
    tiers:[1, 10, 18, 28]
  },
  {
    id:'g6', name:'Thả diều', en:'Kite Flying', zone:'picnic', bg:'G6-tha-dieu.jpg',
    focusY:.42, ic:'kite', iconSpr:'dieu1', col:'#ff6f61',
    desc:'Kéo một ngón lái diều đón vòng gió vàng và tránh chim én bay ngang.',
    tiers:[1, 10, 20, 32]
  },
  {
    id:'g7', name:'Đua xe đạp', en:'Bicycle Race', zone:'skate', bg:'G7-dua-xe-dap.jpg',
    focusY:.56, ic:'bike', iconSpr:'xe1', col:'#3d7bff',
    desc:'Chạm trái/phải hoặc vuốt để chuyển 3 làn, ăn xu và vượt bạn đua.',
    tiers:[1, 12, 22, 34]
  },
  {
    id:'g8', name:'Trốn tìm', en:'Hide & Seek', zone:'playground', bg:'G8-tron-tim.jpg',
    focusY:.52, ic:'hide', iconSpr:'ban2', col:'#2fbf71',
    desc:'Quan sát bụi cây rung rồi chạm nhanh vào các bạn đang ló đầu trốn.',
    tiers:[1, 8, 16, 26]
  }
];

const V84G_REWARDS = [10, 16, 26, 42]; // thang thưởng tiền theo φ
const V84G = {
  open:false, id:'', g:null, st:'off', t:V84G_DUR, score:0, streak:0, best:0,
  cw:0, ch:0, dpr:1, raf:0, last:0, shake:0, dom:null, imgs:{}, vat:null,
  ptr:{down:false, x:0, y:0, px:0, py:0, sx:0, sy:0, moved:false},
  state:null, parts:[], floats:[], signs:null
};

// ---------- lưu & đọc kỷ lục ----------
function v84gLoadStore(){
  let ls = {}; try { ls = JSON.parse(localStorage.getItem(V84G_KEY) || '{}') || {}; } catch(e){}
  const p = (typeof PROF === 'object' && PROF && PROF.v84g) ? PROF.v84g : {};
  const out = {};
  for(const g of V84G_LIST) out[g.id] = Math.max(0, +(p[g.id] || 0), +(ls[g.id] || 0));
  return out;
}
function v84gGetBest(id){ return v84gLoadStore()[id] || 0; }
function v84gSaveBest(id, score){
  const cur = v84gLoadStore(), isNew = score > (cur[id] || 0);
  if(isNew){
    cur[id] = score;
    try { localStorage.setItem(V84G_KEY, JSON.stringify(cur)); } catch(e){}
  }
  try {
    if(typeof PROF === 'object' && PROF){
      PROF.v84g = Object.assign({}, PROF.v84g, cur);
      if(typeof saveProfileSoon === 'function') saveProfileSoon();
      else if(typeof saveProfile === 'function') saveProfile();
    }
  } catch(e){}
  return isNew;
}
function v84gCalcMoney(g, score){
  let m = 0;
  for(let i = 0; i < g.tiers.length; i++) if(score >= g.tiers[i]) m = V84G_REWARDS[i];
  return m;
}
function v84gSfx(kind){
  try {
    if(typeof v39Sfx === 'function'){
      const map = {hit:'k-coin', miss:'press', win:'open', start:'select', bump:'close'};
      v39Sfx(map[kind] || 'press');
      return;
    }
  } catch(e){}
  try {
    if(typeof AC === 'object' && AC && typeof tone === 'function'){
      const t = AC.currentTime;
      if(kind === 'hit') tone(t, 784, .09, .08);
      else if(kind === 'bump') tone(t, 196, .14, .09);
      else if(kind === 'win'){ tone(t, 523, .12, .08); tone(t + .1, 659, .14, .08); tone(t + .22, 784, .22, .1); }
    }
  } catch(e){}
}

// ---------- nạp ảnh nền + bảng vật ----------
function v84gPreload(full){
  if(!V84G.vat){
    const im = new Image(); im.onload = () => { V84G.vat = im; }; v90Anh(im, 'assets/art-v90/games/vat.png', V84G_DIR + 'vat.png');
  }
  for(const g of V84G_LIST){
    if(!full || V84G.imgs[g.id]) continue; // ảnh nền trò chơi chỉ nạp khi mở trò (giảm tải đầu cho điện thoại)
    const im = new Image(); im.src = V84G_DIR + g.bg; V84G.imgs[g.id] = im;
  }
}
function v84gDrawSpr(ctx, name, cx, cy, scale, flipX, squashX){
  const im = V84G.vat, q = V84G_SPR[name];
  if(!im || !im.complete || !im.naturalWidth || !q) return;
  const s = scale || 1, w = q[2]*s*(squashX || 1), h = q[3]*s;
  ctx.save();
  ctx.translate(cx, cy);
  if(flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, q[0], q[1], q[2], q[3], -w/2, -h/2, w, h);
  ctx.restore();
}
function v84gDrawBg(ctx, cw, ch, g){
  const im = V84G.imgs[g.id];
  ctx.fillStyle = '#182436'; ctx.fillRect(0, 0, cw, ch);
  if(!im || !im.complete || !im.naturalWidth) return;
  const sc = Math.max(cw/im.naturalWidth, ch/im.naturalHeight);
  const dw = im.naturalWidth*sc, dh = im.naturalHeight*sc;
  const dx = (cw - dw)/2;
  const dy = Math.max(ch - dh, Math.min(0, ch/2 - dh*(g.focusY || .5)));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, dx, dy, dw, dh);
}

// ---------- hiệu ứng hạt & chữ bay ----------
function v84gBurst(x, y, col, n){
  for(let i = 0; i < (n || 10); i++){
    const a = (i/(n || 10))*Math.PI*2 + Math.random()*.4, sp = 50 + Math.random()*110;
    V84G.parts.push({x, y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, r:2 + Math.random()*3, col, t:.424, max:.424});
  }
}
function v84gFloat(x, y, text, col){
  V84G.floats.push({x, y, text, col:col || '#ffd23f', t:.686, max:.686});
}
function v84gScore(pts, x, y, text, col){
  V84G.score = Math.max(0, V84G.score + pts);
  V84G.dom.score.textContent = V84G.score;
  if(x != null) v84gFloat(x, y, text || ('+' + pts), col);
}

// ---------- CSS & DOM toàn màn hình ----------
const V84G_CSS = `
#v84gOv{position:fixed;inset:0;z-index:2147480000;background:#101728;color:#fff8e6;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
#v84gCv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#v84gTop{position:absolute;top:0;left:0;right:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;pointer-events:none}
.v84gGrp{display:flex;align-items:center;gap:8px;pointer-events:auto}
.v84gBtn{min-width:44px;min-height:44px;padding:0 14px;border-radius:16px;border:2px solid rgba(255,248,230,.35);background:rgba(16,23,40,.86);color:#fff8e6;font:800 16px/1 Nunito,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:transform 162ms ease,background 162ms ease}
.v84gBtn:active{transform:scale(.95)}
.v84gBtn.go{background:linear-gradient(135deg,#ff9f1c,#ff6f3c);border-color:#ffe39a;color:#fff;box-shadow:0 4px 16px rgba(255,111,60,.4)}
.v84gPill{min-height:44px;padding:6px 12px;border-radius:16px;background:rgba(16,23,40,.86);border:2px solid rgba(255,248,230,.22);display:flex;align-items:center;gap:8px;font:800 15px/1.2 Nunito,sans-serif;white-space:nowrap}
.v84gPill b{color:#ffd23f;font-size:18px}
.v84gTime{min-width:60px;justify-content:center}
.v84gTime.low b{color:#ff6b6b}
#v84gBar{position:absolute;top:0;left:0;width:100%;height:4px;background:linear-gradient(90deg,#2fbf71,#ffd23f,#ff6f61);transform-origin:0 50%;will-change:transform;z-index:3}
@media (max-width:520px){#v84gTop{padding:calc(env(safe-area-inset-top,0px) + 6px) 8px 6px;gap:6px}.v84gGrp{gap:6px}.v84gBtn{padding:0 10px;font-size:15px}#v84gClose span{display:none}.v84gPill{padding:4px 9px;gap:6px;font-size:14px}.v84gPill b{font-size:16px}.v84gTime{min-width:50px}}
#v84gCard{position:absolute;inset:0;z-index:4;display:grid;place-items:center;padding:16px;background:rgba(10,16,30,.56);backdrop-filter:blur(4px);animation:v84gIn 262ms ease}
#v84gCard[hidden]{display:none}
.v84gPan{width:min(92vw,420px);background:#fff8e6;color:#3a2410;border:4px solid #6b4a2a;border-radius:26px;padding:26px;box-shadow:0 16px 42px rgba(0,0,0,.45);text-align:center}
.v84gTag{display:inline-block;padding:6px 16px;border-radius:16px;background:#6b4a2a;color:#fff8e6;font:800 14px/1.2 Nunito,sans-serif;margin-bottom:10px}
.v84gPan h2{margin:0 0 10px;font:800 26px/1.2 Nunito,sans-serif;color:#3a2410}
.v84gPan p{margin:0 0 16px;font:700 16px/1.5 Nunito,sans-serif;color:#5c3d20}
.v84gStats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 16px}
.v84gStat{background:#f5e7c4;border:2px solid #d4b483;border-radius:16px;padding:10px}
.v84gStat small{display:block;font:700 14px/1.2 Nunito,sans-serif;color:#7a5630}
.v84gStat b{font:800 26px/1.3 Nunito,sans-serif;color:#3a2410}
.v84gRow{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.v84gRow .v84gBtn{flex:1;min-width:120px}
.v84gBtn.sec{background:#e7d5b0;border-color:#9e784b;color:#3a2410}
.v84gNew{display:inline-block;padding:4px 12px;border-radius:12px;background:#ff6f3c;color:#fff;font:800 14px/1.3 Nunito,sans-serif;margin-bottom:10px}
@keyframes v84gIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@media (orientation:landscape) and (max-height:460px){
  #v84gTop{padding:6px 12px}
  .v84gBtn,.v84gPill{min-height:44px;padding:4px 12px;font-size:14px}
  .v84gPan{padding:16px 22px;width:min(88vw,460px)}
  .v84gPan h2{font-size:22px;margin-bottom:6px}
  .v84gPan p{margin-bottom:10px;font-size:15px}
  .v84gStats{margin-bottom:10px}
}`;

function v84gDom(){
  if(V84G.dom) return V84G.dom;
  const st = document.createElement('style'); st.id = 'v84gCss'; st.textContent = V84G_CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'v84gOv'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Trò chơi dân gian');
  ov.innerHTML = `<div id="v84gBar"></div><canvas id="v84gCv"></canvas>
    <div id="v84gTop">
      <div class="v84gGrp"><button type="button" class="v84gBtn" id="v84gClose" aria-label="Thoát trò chơi">✕<span> Thoát</span></button><div class="v84gPill"><span id="v84gTitle"></span></div></div>
      <div class="v84gGrp"><div class="v84gPill">Điểm <b id="v84gScore">0</b></div><div class="v84gPill v84gTime" id="v84gTimeBox">⏱ <b id="v84gTime">42</b>s</div><button type="button" class="v84gBtn" id="v84gRe" aria-label="Chơi lại">↻</button></div>
    </div>
    <div id="v84gCard" hidden></div>`;
  document.body.appendChild(ov);
  const q = s => ov.querySelector(s);
  const d = V84G.dom = {ov, cv:q('#v84gCv'), ctx:q('#v84gCv').getContext('2d'), bar:q('#v84gBar'), title:q('#v84gTitle'), score:q('#v84gScore'), time:q('#v84gTime'), timeBox:q('#v84gTimeBox'), card:q('#v84gCard')};
  q('#v84gClose').onclick = () => v84gClose();
  q('#v84gRe').onclick = () => { if(V84G.g) v84gStartPlay(); };
  v84gBindInput(d.cv);
  window.addEventListener('resize', () => { if(V84G.open) v84gFit(); });
  return d;
}
function v84gFit(){
  const d = V84G.dom; if(!d) return;
  const w = Math.max(1, Math.round(innerWidth)), h = Math.max(1, Math.round(innerHeight)), dpr = Math.min(2, window.devicePixelRatio || 1);
  if(w === V84G.cw && h === V84G.ch && dpr === V84G.dpr) return;
  V84G.cw = w; V84G.ch = h; V84G.dpr = dpr;
  d.cv.width = Math.round(w*dpr); d.cv.height = Math.round(h*dpr);
}

// ---------- chạm / vuốt 1 ngón ----------
function v84gBindInput(cv){
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    if(V84G.st !== 'play') return;
    e.preventDefault();
    const [x, y] = pt(e), P = V84G.ptr;
    P.down = true; P.x = P.px = P.sx = x; P.y = P.py = P.sy = y; P.moved = false;
    try { cv.setPointerCapture(e.pointerId); } catch(_){}
    v84gMode().down && v84gMode().down(x, y);
  });
  cv.addEventListener('pointermove', e => {
    if(V84G.st !== 'play') return;
    const [x, y] = pt(e), P = V84G.ptr;
    if(!P.down && e.pointerType !== 'mouse') return;
    if(P.down && Math.hypot(x - P.sx, y - P.sy) > 16) P.moved = true;
    P.px = P.x; P.py = P.y; P.x = x; P.y = y;
    v84gMode().move && v84gMode().move(x, y, P.down);
  });
  const up = e => {
    const P = V84G.ptr; if(!P.down) return;
    const [x, y] = pt(e); P.down = false;
    if(V84G.st === 'play') v84gMode().up && v84gMode().up(x, y, x - P.sx, y - P.sy, P.moved);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
}

// ---------- 4 chế độ chơi ----------
const V84G_MODES = {
  // G5 · Bắt bướm trên cánh đồng hoa
  g5:{
    init(){
      const S = V84G.state = {flies:[], net:{x:V84G.cw/2, y:V84G.ch*.62, swing:0}, spawnT:0};
      for(let i = 0; i < 7; i++) this.spawn(true);
    },
    spawn(init){
      const cw = V84G.cw, ch = V84G.ch, r = Math.random();
      const kind = r < .55 ? 0 : r < .86 ? 1 : 2; // xanh 1đ, vàng 2đ, tím hồng 3đ
      const spr = ['buom2', 'buom1', 'buom3'][kind], pts = [1, 2, 3][kind];
      const left = Math.random() < .5;
      const x = init ? 42 + Math.random()*(cw - 84) : (left ? -24 : cw + 24);
      const y = 76 + Math.random()*Math.max(80, ch - 130);
      const spd = (48 + kind*26 + Math.random()*36)*(left ? 1 : -1);
      V84G.state.flies.push({x, y, baseY:y, vx:spd, amp:18 + Math.random()*24, freq:2 + Math.random()*2, ph:Math.random()*6.28, spr, pts, t:0});
    },
    swingAt(x, y){
      const S = V84G.state; S.net.x = x; S.net.y = y; S.net.swing = .262;
      const rad = Math.max(44, Math.min(V84G.cw, V84G.ch)*.11);
      let got = 0;
      S.flies = S.flies.filter(f => {
        if(Math.hypot(f.x - x, f.y - y) <= rad){
          got++; V84G.streak++;
          const bonus = V84G.streak >= 3 ? 1 : 0, pts = f.pts + bonus;
          v84gScore(pts, f.x, f.y - 16, '+' + pts + (bonus ? ' ✨' : ''), '#ffd23f');
          v84gBurst(f.x, f.y, ['#5fd3e6', '#ffd23f', '#ff80ab'][f.pts - 1], 10);
          return false;
        }
        return true;
      });
      if(got){ v84gSfx('hit'); while(S.flies.length < 7) this.spawn(false); }
    },
    down(x, y){ this.swingAt(x, y); },
    move(x, y, down){
      if(!down) return;
      const S = V84G.state;
      if(Math.hypot(x - S.net.x, y - S.net.y) > 26) this.swingAt(x, y);
      else { S.net.x = x; S.net.y = y; }
    },
    update(dt){
      const S = V84G.state, cw = V84G.cw, ch = V84G.ch;
      if(S.net.swing > 0) S.net.swing = Math.max(0, S.net.swing - dt);
      S.spawnT += dt;
      if(S.spawnT > .8 && S.flies.length < 8){ S.spawnT = 0; this.spawn(false); }
      for(let i = S.flies.length - 1; i >= 0; i--){
        const f = S.flies[i]; f.t += dt;
        f.x += f.vx*dt; f.y = Math.max(70, Math.min(ch - 36, f.baseY + Math.sin(f.t*f.freq + f.ph)*f.amp));
        if((f.vx > 0 && f.x > cw + 40) || (f.vx < 0 && f.x < -40)) S.flies.splice(i, 1);
      }
      while(S.flies.length < 6) this.spawn(false);
    },
    draw(ctx, cw, ch){
      const S = V84G.state, sc = Math.max(2.2, Math.min(cw, ch)/160);
      for(const f of S.flies){
        const flap = .45 + .55*Math.abs(Math.sin(f.t*14 + f.ph));
        v84gDrawSpr(ctx, f.spr, f.x, f.y, sc, f.vx < 0, flap);
      }
      if(S.net.swing > 0 || V84G.ptr.down){
        const ang = S.net.swing > 0 ? Math.sin(S.net.swing*24)*.35 : 0;
        ctx.save(); ctx.translate(S.net.x, S.net.y); ctx.rotate(ang);
        v84gDrawSpr(ctx, 'vot', 10, -8, sc*.9, false, 1);
        ctx.restore();
      }
    }
  },

  // G6 · Thả diều đón gió
  g6:{
    init(){
      const cw = V84G.cw, ch = V84G.ch;
      V84G.state = {
        kx:cw/2, ky:ch*.38, tx:cw/2, ty:ch*.38,
        rings:[], birds:[], ringT:0, birdT:1.2, inv:0, windT:0, distAcc:0
      };
      for(let i = 0; i < 3; i++) this.spawnRing(true);
    },
    spawnRing(init){
      const cw = V84G.cw, ch = V84G.ch, fromL = Math.random() < .5;
      V84G.state.rings.push({
        x:init ? cw*(.2 + Math.random()*.6) : (fromL ? -24 : cw + 24),
        y:78 + Math.random()*Math.max(80, ch*.52),
        vx:(fromL ? 1 : -1)*(64 + Math.random()*42),
        pts:Math.random() < .3 ? 3 : 2, r:20, ph:Math.random()*6.28
      });
    },
    spawnBird(){
      const cw = V84G.cw, ch = V84G.ch, fromL = Math.random() < .5;
      V84G.state.birds.push({
        x:fromL ? -30 : cw + 30,
        y:78 + Math.random()*Math.max(80, ch*.54),
        vx:(fromL ? 1 : -1)*(110 + Math.random()*65), ph:Math.random()*6.28
      });
    },
    down(x, y){ V84G.state.tx = x; V84G.state.ty = Math.max(70, Math.min(V84G.ch*.76, y)); },
    move(x, y, down){ if(down) this.down(x, y); },
    key(dx, dy){
      const S = V84G.state;
      S.tx = Math.max(30, Math.min(V84G.cw - 30, S.tx + dx*220));
      S.ty = Math.max(70, Math.min(V84G.ch*.76, S.ty + dy*220));
    },
    update(dt){
      const S = V84G.state, cw = V84G.cw, ch = V84G.ch;
      S.kx += (S.tx - S.kx)*Math.min(1, dt*8);
      S.ky += (S.ty - S.ky)*Math.min(1, dt*8);
      if(S.inv > 0) S.inv = Math.max(0, S.inv - dt);
      S.windT += dt; S.ringT += dt; S.birdT += dt; S.distAcc += dt;
      if(S.distAcc >= 2.2){ S.distAcc = 0; v84gScore(1); }
      if(S.ringT > 1.05){ S.ringT = 0; if(S.rings.length < 5) this.spawnRing(false); }
      if(S.birdT > 1.35){ S.birdT = 0; if(S.birds.length < 4) this.spawnBird(); }
      const hitR = Math.max(26, Math.min(cw, ch)*.065);
      for(let i = S.rings.length - 1; i >= 0; i--){
        const r = S.rings[i]; r.x += r.vx*dt; r.y += Math.sin(S.windT*3 + r.ph)*18*dt;
        if(Math.hypot(r.x - S.kx, r.y - S.ky) < hitR + 10){
          V84G.streak++; v84gScore(r.pts, r.x, r.y - 12, '+' + r.pts, '#ffd23f');
          v84gBurst(r.x, r.y, '#ffd23f', 12); v84gSfx('hit'); S.rings.splice(i, 1); continue;
        }
        if(r.x < -40 || r.x > cw + 40) S.rings.splice(i, 1);
      }
      for(let i = S.birds.length - 1; i >= 0; i--){
        const b = S.birds[i]; b.x += b.vx*dt; b.y += Math.sin(S.windT*5 + b.ph)*26*dt;
        if(S.inv <= 0 && Math.hypot(b.x - S.kx, b.y - S.ky) < hitR){
          S.inv = .686; V84G.streak = 0; V84G.shake = .262;
          v84gFloat(S.kx, S.ky - 18, 'Chạm chim!', '#ff6b6b'); v84gSfx('bump');
        }
        if(b.x < -50 || b.x > cw + 50) S.birds.splice(i, 1);
      }
    },
    draw(ctx, cw, ch){
      const S = V84G.state, sc = Math.max(1.8, Math.min(cw, ch)/210);
      const ax = cw*.5, ay = ch*.94;
      // dây diều
      ctx.save();
      ctx.strokeStyle = 'rgba(255,250,235,.88)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + S.kx)/2 + Math.sin(S.windT*3)*22, (ay + S.ky)/2 + 28, S.kx, S.ky + 10);
      ctx.stroke();
      ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.arc(ax, ay, 7, 0, Math.PI*2); ctx.fill();
      ctx.restore();
      // vòng gió vàng
      for(const r of S.rings){
        ctx.save(); ctx.translate(r.x, r.y);
        ctx.strokeStyle = r.pts > 2 ? '#ff8a2b' : '#ffd23f'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 14 + Math.sin(S.windT*6 + r.ph)*2, 0, Math.PI*2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,235,120,.35)'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 14px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
        ctx.restore();
      }
      // chim cản
      for(const b of S.birds) v84gDrawSpr(ctx, 'chim', b.x, b.y, sc*1.15, b.vx < 0, 1);
      // diều theo điểm (thoi -> chim -> rồng)
      const kSpr = V84G.score >= 24 ? 'dieu3' : V84G.score >= 12 ? 'dieu2' : 'dieu1';
      if(S.inv <= 0 || Math.floor(S.inv*16) % 2 === 0){
        ctx.save(); ctx.translate(S.kx, S.ky);
        ctx.rotate(Math.max(-.35, Math.min(.35, (S.tx - S.kx)*.004)) + Math.sin(S.windT*4)*.06);
        v84gDrawSpr(ctx, kSpr, 0, 0, sc*1.25, false, 1);
        ctx.restore();
      }
    }
  },

  // G7 · Đua xe đạp 3 làn
  g7:{
    init(){
      V84G.state = {lane:1, downLane:1, lx:1, obs:[], spawnT:.3, scroll:0, slow:0, distAcc:0};
    },
    laneGeo(cw){
      const roadW = Math.min(cw*.82, 420), x0 = (cw - roadW)/2, lw = roadW/3;
      return {roadW, x0, lw, cx:i => x0 + lw*(i + .5)};
    },
    setLane(l){
      const S = V84G.state, nl = Math.max(0, Math.min(2, l));
      if(nl !== S.lane){ S.lane = nl; v84gSfx('miss'); }
    },
    down(x){
      V84G.state.downLane = V84G.state.lane;
      const g = this.laneGeo(V84G.cw);
      if(x < g.x0 + g.lw) this.setLane(0);
      else if(x > g.x0 + g.lw*2) this.setLane(2);
      else this.setLane(1);
    },
    up(x, y, dx, dy, moved){
      if(moved && Math.abs(dx) > 26){ this.setLane(V84G.state.downLane + (dx > 0 ? 1 : -1)); }
    },
    key(dx){ if(dx) this.setLane(V84G.state.lane + (dx > 0 ? 1 : -1)); },
    spawnObj(){
      const lane = Math.floor(Math.random()*3), r = Math.random();
      const kind = r < .42 ? 'coin' : r < .72 ? 'cone' : 'rival';
      const spr = kind === 'rival' ? (Math.random() < .5 ? 'xe2' : 'xe3') : 'chop';
      V84G.state.obs.push({lane, y:-40, kind, spr, spd:kind === 'rival' ? 185 : 250, passed:false});
    },
    update(dt){
      const S = V84G.state, ch = V84G.ch, py = ch*.82;
      S.lx += (S.lane - S.lx)*Math.min(1, dt*14);
      if(S.slow > 0) S.slow = Math.max(0, S.slow - dt);
      const mult = S.slow > 0 ? .55 : 1 + Math.min(.5, V84G.score*.012);
      S.scroll = (S.scroll + 260*mult*dt) % 52;
      S.distAcc += dt*mult;
      if(S.distAcc >= 1.5){ S.distAcc = 0; v84gScore(1); }
      S.spawnT -= dt*mult;
      if(S.spawnT <= 0){ S.spawnT = .55 + Math.random()*.35; this.spawnObj(); }
      const g = this.laneGeo(V84G.cw);
      for(let i = S.obs.length - 1; i >= 0; i--){
        const o = S.obs[i]; o.y += o.spd*mult*dt;
        const ox = g.cx(o.lane), px = g.cx(S.lx);
        if(Math.abs(o.y - py) < 28 && Math.abs(ox - px) < g.lw*.44){
          if(o.kind === 'coin'){
            V84G.streak++; v84gScore(2, ox, o.y - 16, '+2', '#ffd23f');
            v84gBurst(ox, o.y, '#ffd23f', 9); v84gSfx('hit'); S.obs.splice(i, 1); continue;
          } else if(!o.hit){
            o.hit = true; S.slow = .686; V84G.streak = 0; V84G.shake = .262;
            v84gFloat(px, py - 24, 'Va chạm!', '#ff6b6b'); v84gSfx('bump');
          }
        }
        if(o.kind === 'rival' && !o.passed && !o.hit && o.y > py + 30){
          o.passed = true; v84gScore(1, ox, py, '+1 Vượt!', '#7cf29c');
        }
        if(o.y > ch + 60) S.obs.splice(i, 1);
      }
    },
    draw(ctx, cw, ch){
      const S = V84G.state, g = this.laneGeo(cw), sc = Math.max(1.8, Math.min(cw, ch)/195);
      // mặt đường 3 làn nổi nhẹ trên nền đất Flow
      ctx.save();
      ctx.fillStyle = 'rgba(136, 94, 58, 0.72)'; ctx.fillRect(g.x0, 0, g.roadW, ch);
      ctx.fillStyle = '#c8a26a'; ctx.fillRect(g.x0 - 6, 0, 6, ch); ctx.fillRect(g.x0 + g.roadW, 0, 6, ch);
      ctx.strokeStyle = 'rgba(255, 245, 214, 0.78)'; ctx.lineWidth = 3; ctx.setLineDash([26, 26]); ctx.lineDashOffset = -S.scroll;
      for(let k = 1; k <= 2; k++){ ctx.beginPath(); ctx.moveTo(g.x0 + g.lw*k, 0); ctx.lineTo(g.x0 + g.lw*k, ch); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.restore();
      for(const o of S.obs){
        const x = g.cx(o.lane);
        if(o.kind === 'coin'){
          ctx.save(); ctx.translate(x, o.y);
          ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI*2); ctx.fill();
          ctx.strokeStyle = '#9c6210'; ctx.lineWidth = 3; ctx.stroke();
          ctx.fillStyle = '#9c6210'; ctx.font = '800 14px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 1);
          ctx.restore();
        } else {
          v84gDrawSpr(ctx, o.spr, x, o.y, sc*(o.kind === 'cone' ? 1.15 : 1.35), false, 1);
        }
      }
      const px = g.cx(S.lx), py = ch*.82;
      if(S.slow <= 0 || Math.floor(S.slow*14) % 2 === 0){
        v84gDrawSpr(ctx, 'xe1', px, py, sc*1.45, false, 1);
      }
    }
  },

  // G8 · Trốn tìm sân trường
  g8:{
    init(){
      const spots = [
        [.22, .36], [.5, .32], [.78, .36],
        [.22, .68], [.5, .74], [.78, .68]
      ].map(([u, v], idx) => ({idx, u, v, st:'idle', timer:.4 + idx*.25, spr:'ban1', pts:1, shake:0}));
      V84G.state = {spots, nextT:.3};
    },
    pos(sp){
      const cw = V84G.cw, ch = V84G.ch;
      return [cw*sp.u, 64 + (ch - 106)*sp.v];
    },
    down(x, y){
      const S = V84G.state, rad = Math.max(46, Math.min(V84G.cw, V84G.ch)*.13);
      let hit = null;
      for(const sp of S.spots){
        const [sx, sy] = this.pos(sp);
        if(sp.st === 'peek' && Math.hypot(x - sx, y - (sy - 18)) <= rad){ hit = sp; break; }
      }
      if(hit){
        const [sx, sy] = this.pos(hit);
        hit.st = 'idle'; hit.timer = .8 + Math.random()*1.1;
        V84G.streak++;
        const pts = hit.pts + (V84G.streak >= 4 ? 1 : 0);
        v84gScore(pts, sx, sy - 34, '+' + pts + ' Bắt được!', '#7cf29c');
        v84gBurst(sx, sy - 16, '#7cf29c', 12); v84gSfx('hit');
      }
    },
    update(dt){
      const S = V84G.state;
      const peekDur = Math.max(.72, 1.45 - V84G.score*.02);
      let active = 0;
      for(const sp of S.spots) if(sp.st !== 'idle') active++;
      for(const sp of S.spots){
        sp.timer -= dt;
        if(sp.st === 'idle' && sp.timer <= 0){
          if(active < 2){
            sp.st = 'rustle'; sp.timer = .32; sp.shake = 1; active++;
          } else sp.timer = .35;
        } else if(sp.st === 'rustle' && sp.timer <= 0){
          sp.st = 'peek'; sp.timer = peekDur;
          const r = Math.random();
          sp.spr = r < .45 ? 'ban1' : r < .8 ? 'ban2' : 'ban3';
          sp.pts = sp.spr === 'ban3' ? 3 : sp.spr === 'ban2' ? 2 : 1;
        } else if(sp.st === 'peek' && sp.timer <= 0){
          sp.st = 'idle'; sp.timer = .7 + Math.random()*1.2; V84G.streak = 0;
        }
      }
    },
    draw(ctx, cw, ch){
      const S = V84G.state, sc = Math.max(1.9, Math.min(cw, ch)/185);
      for(const sp of S.spots){
        const [x, y] = this.pos(sp);
        const wag = sp.st === 'rustle' ? Math.sin(performance.now()*.04)*4 : 0;
        if(sp.st === 'peek'){
          const pop = Math.min(1, (1.4 - sp.timer)/.16)*10;
          v84gDrawSpr(ctx, sp.spr, x + (sp.idx % 2 ? 14 : -14), y - 22 - pop*.3, sc*1.1, sp.idx % 2 === 1, 1);
        }
        v84gDrawSpr(ctx, 'bui', x + wag, y, sc*1.35, false, 1);
        if(sp.st === 'peek'){
          ctx.fillStyle = sp.pts > 2 ? '#ffd23f' : '#7cf29c';
          ctx.font = '800 16px Nunito,sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(sp.pts > 2 ? '★' : '!', x, y - sc*24);
        }
      }
    }
  }
};

function v84gMode(){ return V84G_MODES[V84G.id] || V84G_MODES.g5; }

// ---------- mở / chơi / kết thúc ----------
function v84gOpen(id){
  const g = V84G_LIST.find(x => x.id === id) || V84G_LIST[0];
  v84gPreload(true);
  const d = v84gDom();
  V84G.open = true; V84G.id = g.id; V84G.g = g; V84G.st = 'intro';
  V84G.best = v84gGetBest(g.id);
  V84G.parts = []; V84G.floats = []; V84G.score = 0; V84G.streak = 0; V84G.t = V84G_DUR;
  d.title.textContent = g.name; d.score.textContent = '0'; d.time.textContent = V84G_DUR;
  d.timeBox.classList.remove('low'); d.bar.style.transform = 'scaleX(1)'; V84G._bar = '1';
  d.ov.hidden = false; v84gFit();
  try { if(typeof keys === 'object') for(const k in keys) keys[k] = false; } catch(e){}
  v84gShowCard(`
    <span class="v84gTag">${g.en} · ${V84G_DUR} giây</span>
    <h2>${g.name}</h2>
    <p>${g.desc}</p>
    <div class="v84gStats">
      <div class="v84gStat"><small>Kỷ lục của bạn</small><b>${V84G.best}</b></div>
      <div class="v84gStat"><small>Thưởng (φ)</small><b>$${V84G_REWARDS[0]}–$${V84G_REWARDS[3]}</b></div>
    </div>
    <div class="v84gRow">
      <button type="button" class="v84gBtn sec" id="v84gCClose">Đóng</button>
      <button type="button" class="v84gBtn go" id="v84gCGo">Bắt đầu ▶</button>
    </div>`);
  d.card.querySelector('#v84gCClose').onclick = v84gClose;
  d.card.querySelector('#v84gCGo').onclick = v84gStartPlay;
  cancelAnimationFrame(V84G.raf); V84G.last = performance.now(); V84G.raf = requestAnimationFrame(v84gFrame);
}
function v84gShowCard(html){
  const c = V84G.dom.card; c.innerHTML = `<div class="v84gPan">${html}</div>`; c.hidden = false;
}
function v84gStartPlay(){
  const d = V84G.dom; V84G.st = 'play'; V84G.t = V84G_DUR; V84G.score = 0; V84G.streak = 0;
  V84G.parts = []; V84G.floats = []; V84G.shake = 0;
  d.score.textContent = '0'; d.time.textContent = V84G_DUR; d.timeBox.classList.remove('low'); d.bar.style.transform = 'scaleX(1)'; V84G._bar = '1';
  d.card.hidden = true; v84gMode().init(); v84gSfx('start');
}
function v84gFinish(){
  V84G.st = 'done'; v84gSfx('win');
  const g = V84G.g, sc = V84G.score, isNew = v84gSaveBest(g.id, sc);
  V84G.best = v84gGetBest(g.id);
  const base = v84gCalcMoney(g, sc), bonus = isNew && sc > 0 ? 10 : 0, money = base + bonus;
  const exp = Math.round(sc*V84G_PHI) + (money ? 10 : 0);
  const loggedIn = typeof PROF === 'object' && !!PROF;
  if(loggedIn && typeof reward === 'function' && (money || exp)){
    try { reward(exp, money, g.name + ' (' + sc + ' điểm)'); } catch(e){}
  }
  const rewardLine = money
    ? (loggedIn ? `Nhận <b>+$${money}</b> và <b>+${exp} EXP</b>!` : `Đạt mức thưởng <b>$${money}</b> (đăng nhập để nhận vào túi).`)
    : 'Thử lại để đạt mốc thưởng đầu tiên nhé!';
  v84gShowCard(`
    ${isNew && sc > 0 ? '<span class="v84gNew">★ Kỷ lục mới!</span><br>' : ''}
    <h2>Hoàn thành · ${g.name}</h2>
    <div class="v84gStats">
      <div class="v84gStat"><small>Điểm lượt này</small><b>${sc}</b></div>
      <div class="v84gStat"><small>Kỷ lục</small><b>${V84G.best}</b></div>
    </div>
    <p>${rewardLine}</p>
    <div class="v84gRow">
      <button type="button" class="v84gBtn sec" id="v84gCEnd">Thoát</button>
      <button type="button" class="v84gBtn go" id="v84gCAgain">Chơi lại ↻</button>
    </div>`);
  V84G.dom.card.querySelector('#v84gCEnd').onclick = v84gClose;
  V84G.dom.card.querySelector('#v84gCAgain').onclick = v84gStartPlay;
}
function v84gClose(){
  V84G.open = false; V84G.st = 'off'; cancelAnimationFrame(V84G.raf);
  if(V84G.dom){ V84G.dom.ov.hidden = true; V84G.dom.card.hidden = true; }
  try { if(typeof keys === 'object') for(const k in keys) keys[k] = false; } catch(e){}
}

// ---------- vòng lặp vẽ ----------
function v84gFrame(now){
  if(!V84G.open) return;
  const dt = Math.min(.05, Math.max(0, (now - V84G.last)/1000)); V84G.last = now;
  const d = V84G.dom, ctx = d.ctx, cw = V84G.cw, ch = V84G.ch;
  if(V84G.st === 'play'){
    V84G.t = Math.max(0, V84G.t - dt);
    const sec = Math.ceil(V84G.t);
    if(d.time.textContent !== String(sec)) d.time.textContent = sec;
    d.timeBox.classList.toggle('low', sec <= 10);
    const bs = (V84G.t/V84G_DUR).toFixed(3);
    if(V84G._bar !== bs){ V84G._bar = bs; d.bar.style.transform = 'scaleX(' + bs + ')'; }
    v84gMode().update(dt);
    if(V84G.t <= 0) v84gFinish();
  }
  if(V84G.shake > 0) V84G.shake = Math.max(0, V84G.shake - dt);
  ctx.save();
  ctx.setTransform(V84G.dpr, 0, 0, V84G.dpr, 0, 0);
  if(V84G.shake > 0) ctx.translate((Math.random() - .5)*8, (Math.random() - .5)*8);
  v84gDrawBg(ctx, cw, ch, V84G.g);
  if(V84G.st === 'play' || V84G.st === 'done') v84gMode().draw(ctx, cw, ch);
  // hạt & chữ bay
  for(let i = V84G.parts.length - 1; i >= 0; i--){
    const p = V84G.parts[i]; p.t -= dt; if(p.t <= 0){ V84G.parts.splice(i, 1); continue; }
    p.x += p.vx*dt; p.y += p.vy*dt;
    ctx.globalAlpha = p.t/p.max; ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for(let i = V84G.floats.length - 1; i >= 0; i--){
    const f = V84G.floats[i]; f.t -= dt; if(f.t <= 0){ V84G.floats.splice(i, 1); continue; }
    f.y -= 36*dt; ctx.globalAlpha = Math.min(1, f.t*2);
    ctx.font = '800 18px Nunito,sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#101728'; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1; ctx.restore();
  V84G.raf = requestAnimationFrame(v84gFrame);
}

// ---------- biển trò chơi trong thế giới (4 khu hợp cảnh) ----------
function v84gSigns(){
  const hasPg = typeof v83fRect === 'function' && typeof V83F === 'object' && !!(V83F.khu && V83F.khu.playground);
  if(V84G.signs && V84G._pg === hasPg) return V84G.signs;
  V84G._pg = hasPg;
  const out = [];
  if(typeof R !== 'object') return out;
  if(R.flowerfield) out.push({id:'g5', name:'Bắt bướm', x:R.flowerfield.x + 680, y:R.flowerfield.y + R.flowerfield.h - 58, spr:'buom1', col:'#ffb347'});
  if(R.picnic) out.push({id:'g6', name:'Thả diều', x:Math.round(R.picnic.x + R.picnic.w*.82), y:R.picnic.y + R.picnic.h - 32, spr:'dieu1', col:'#ff6f61'});
  if(R.skate) out.push({id:'g7', name:'Đua xe đạp', x:R.skate.x + 36, y:R.skate.y + R.skate.h + 14, spr:'xe1', col:'#3d7bff'});
  // Trốn tìm: ưu tiên khu mới 'playground' (nếu đã khai ở v83f-d-moi), dự phòng đặt ở góc mở Khu chơi Rubik (rubikyard)
  let g8Added = false;
  if(hasPg && typeof v46ToOld === 'function'){
    try {
      const r = v83fRect('playground');
      if(r){
        const nx = Math.round(r.x0 + (r.x1 - r.x0)/V84G_PHI), ny = Math.round(r.y1 - 26);
        const o = v46ToOld(nx, ny);
        out.push({id:'g8', name:'Trốn tìm', x:o[0], y:o[1], nx, ny, island:true, spr:'ban2', col:'#2fbf71'});
        g8Added = true;
      }
    } catch(e){}
  }
  if(!g8Added && R.rubikyard){
    out.push({id:'g8', name:'Trốn tìm', x:R.rubikyard.x + R.rubikyard.w - 42, y:R.rubikyard.y + R.rubikyard.h - 16, spr:'ban2', col:'#2fbf71'});
  }
  return (V84G.signs = out);
}
function v84gDrawSign(s, x, y){
  ctx.save();
  // bóng + cột gỗ + bảng tên
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 5, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 3, y - 30, 6, 30);
  ctx.fillStyle = '#8d5b32'; ctx.fillRect(x - 28, y - 54, 56, 28);
  ctx.fillStyle = '#fff8e6'; ctx.fillRect(x - 25, y - 51, 50, 22);
  ctx.fillStyle = s.col; ctx.fillRect(x - 25, y - 51, 50, 4);
  if(V84G.vat && V84G.vat.complete && V84G.vat.naturalWidth) v84gDrawSpr(ctx, s.spr, x, y - 40, .65, false, 1);
  const near = typeof PLAYER === 'object' && PLAYER && Math.hypot(PLAYER.x - s.x, PLAYER.y - s.y) < 88;
  ctx.font = "800 13px 'Be Vietnam Pro', Nunito, sans-serif";
  const lbl = (near ? '▶ ' : '') + s.name, tw = ctx.measureText(lbl).width + 12;
  ctx.fillStyle = near ? s.col : 'rgba(26,18,10,.84)';
  ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x - tw/2, y - 74, tw, 18, 6); else ctx.rect(x - tw/2, y - 74, tw, 18); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(lbl, x, y - 65);
  ctx.restore();
}

// ---------- khởi tạo & gắn móc vào game ----------
function v84gInit(){
  v84gPreload();
  // 1) Biểu tượng SVG trắng cho Menu v39
  if(typeof V39_P === 'object'){
    V39_P.butterfly = '<path d="M12 7v10M12 9C9 4.5 3.5 5 4 10c.3 2.8 3.2 4 6 3-2.5 1-3.5 3.8-1.5 5.5 1.8 1.5 3.5-.5 3.5-2.5M12 9c3-4.5 8.5-4 8 1-.3 2.8-3.2 4-6 3 2.5 1 3.5 3.8 1.5 5.5-1.8 1.5-3.5-.5-3.5-2.5"/>';
    V39_P.kite = '<path d="M12 3l7 7-7 9-7-9z"/><path d="M12 3v16M5 10h14M12 19c1.5 1.5 1 3 3 3.5"/>';
    V39_P.hide = '<circle cx="12" cy="8" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/><path d="M3 16.5c2-1.5 4.5-1.5 6.5 0 2-1.5 4.5-1.5 6.5 0 1.5-1 3.5-1 5 0"/>';
  }
  if(typeof V39_IPA === 'object'){
    V39_IPA['Butterfly Catch'] = 'ˈbʌtərflaɪ kætʃ';
    V39_IPA['Kite Flying'] = 'kaɪt ˈflaɪɪŋ';
    V39_IPA['Bicycle Race'] = 'ˈbaɪsɪkəl reɪs';
    V39_IPA['Hide & Seek'] = 'haɪd ənd siːk';
  }
  // 2) Thêm vào Menu Trò chơi sẵn có (tab Vui chơi + Đua xe đạp ở Thể thao)
  if(typeof v32SubItems === 'function'){
    const ms0 = v32SubItems;
    v32SubItems = function(kind){
      const L = ms0.apply(this, arguments);
      if(kind === 'games' && typeof V39 === 'object'){
        if(V39.tab === 'play'){
          const add = V84G_LIST.map(g => ({ic:g.ic, en:g.en, vi:g.name, grp:'play', f:() => v84gOpen(g.id)}));
          return add.concat(L);
        }
        if(V39.tab === 'sports'){
          const g7 = V84G_LIST[2];
          return L.concat([{ic:g7.ic, en:g7.en, vi:g7.name, grp:'sports', f:() => v84gOpen(g7.id)}]);
        }
      }
      return L;
    };
  }
  // 3) Biển trò chơi ở 4 khu: DOORS + HOTSPOTS + vẽ sprite
  if(typeof v36Doors === 'function'){
    const vd0 = v36Doors;
    v36Doors = function(d){
      vd0(d);
      for(const s of v84gSigns()) d.push({x:s.x, y:s.y, n:'Chơi ' + s.name, f:() => v84gOpen(s.id)});
    };
  }
  if(Array.isArray(HOTSPOTS)){
    for(const s of v84gSigns()){
      HOTSPOTS.unshift({r:{x:s.x - 30, y:s.y - 58, w:60, h:66}, f:() => v84gOpen(s.id)});
    }
  }
  if(typeof extSprites === 'function'){
    const es0 = extSprites;
    extSprites = function(sp){
      es0.apply(this, arguments);
      for(const s of v84gSigns()){
        if(!s.island && typeof inVB === 'function' && inVB(s.x, s.y)){
          sp.push({y:s.y, f:() => v84gDrawSign(s, s.x, s.y)});
        }
      }
    };
  }
  if(typeof v47wWorld === 'function'){
    const vw0 = v47wWorld;
    v47wWorld = function(VBn){
      vw0.apply(this, arguments);
      for(const s of v84gSigns()){
        if(s.island && s.nx > VBn.x0 - 80 && s.nx < VBn.x1 + 80 && s.ny > VBn.y0 - 80 && s.ny < VBn.y1 + 80){
          v84gDrawSign(s, s.nx, s.ny);
        }
      }
    };
  }
  // 4) Tạm dừng vẽ thế giới khi mở game toàn màn hình để giữ 60 FPS
  if(typeof v39Covered === 'function'){
    const vc0 = v39Covered;
    v39Covered = function(){ return V84G.open || vc0.apply(this, arguments); };
  }
  // 5) Phím mũi tên / WASD / Esc khi đang chơi
  window.addEventListener('keydown', e => {
    if(!V84G.open) return;
    if(e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); v84gClose(); return; }
    if(V84G.st !== 'play') return;
    const m = v84gMode();
    if(e.code === 'ArrowLeft' || e.code === 'KeyA'){ e.preventDefault(); m.key && m.key(-1, 0); }
    else if(e.code === 'ArrowRight' || e.code === 'KeyD'){ e.preventDefault(); m.key && m.key(1, 0); }
    else if(e.code === 'ArrowUp' || e.code === 'KeyW'){ e.preventDefault(); m.key && m.key(0, -1); }
    else if(e.code === 'ArrowDown' || e.code === 'KeyS'){ e.preventDefault(); m.key && m.key(0, 1); }
  }, true);
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__v84g = {V84G, open:v84gOpen, close:v84gClose, finish:v84gFinish, signs:v84gSigns};
}

if(typeof v80aInit === 'function'){
  const v84gPrev = v80aInit;
  v80aInit = function(){
    try { return v84gPrev.apply(this, arguments); }
    finally { try { v84gInit(); } catch(e){ console.warn('v84g', e); } }
  };
}
