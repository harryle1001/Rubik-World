// ================= v78g · LỚP HIỆU ỨNG GPU (PixiJS 8, WebGL) phủ toàn bản đồ đảo =================
// Một canvas WebGL trong suốt nằm ngay trên #world. Chuyển sang GPU: mưa/tuyết/lá/cánh hoa/gió/mưa đá (hạt có sẵn),
// lấp lánh mặt biển (v70fGlints), tia nắng sớm + nắng vàng chiều (v70fSky), thêm đom đóm ban đêm.
// PixiJS chỉ tải lúc rảnh, khi đồ hoạ ≥ Vừa. Không có WebGL / tải lỗi / mất ngữ cảnh → tự tắt, mọi thứ vẽ lại bằng Canvas 2D như cũ.
// Mọi tên toàn cục có tiền tố v78g / V78G. Bật/tắt trong Cài đặt › Đồ hoạ (lưu 'truong-v78-gpu').
const V78G_KEY = 'truong-v78-gpu';
const V78G_SRC = ['js/vendor/pixi-8.23.0.min.js', 'https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.js'];
const V78G_GK = new Set(['rain', 'snow', 'petal', 'leaf', 'wind', 'hail']);
const V78G = {want:true, ok:false, loading:false, failed:false, app:null, cv:null, in:false, drew:false, w:0, h:0, res:0,
  T:{}, world:null, screen:null, P:{}, gp:[], glint:null, sky:-1, flies:[], t:0, why:''};

function v78gRes(){ return Math.max(1, Math.min(2, DPR)); }      // hiệu ứng mềm: 2× là đủ nét, đỡ tốn GPU
function v78gLive(){ return V78G.ok && V78G.want && V78G.in && typeof V70F === 'object' && V70F.q >= 1 && !(typeof FEED !== 'undefined' && FEED); }
function v78gMk(w, h, f){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function v78gTex(c){ const t = PIXI.Texture.from(c); try { t.source.scaleMode = 'linear'; } catch(e){} return t; }

// ---------- vùng sprite tái dùng (không tạo/huỷ mỗi khung hình) ----------
function v78gPool(name, parent, blend){ return V78G.P[name] = {c:parent, a:[], n:0, blend:blend || 'normal'}; }
function v78gTake(P, tex){
  let s = P.a[P.n];
  if(!s){ s = new PIXI.Sprite(tex); s.anchor.set(.5); s.blendMode = P.blend; P.c.addChild(s); P.a.push(s); }
  else if(s.texture !== tex) s.texture = tex;
  s.visible = true; s.rotation = 0; s.alpha = 1; s.tint = 0xffffff; P.n++; return s;
}
function v78gEnd(){ for(const k in V78G.P){ const P = V78G.P[k]; for(let i = P.n; i < P.a.length; i++) P.a[i].visible = false; P.n = 0; } }
function v78gWH(s, w, h){ s.scale.set(w/s.texture.width, h/s.texture.height); }

// ---------- tải PixiJS (bản đóng kèm trước, CDN dự phòng) ----------
function v78gLoad(){
  if(V78G.loading || V78G.ok || V78G.failed || !V78G.want) return; V78G.loading = true;
  const go = i => {
    if(window.PIXI && PIXI.Application) return v78gStart();
    if(i >= V78G_SRC.length){ V78G.loading = false; v78gOff('không tải được PixiJS'); return; }
    const s = document.createElement('script'); s.src = V78G_SRC[i]; s.async = true;
    s.onload = () => v78gStart(); s.onerror = () => { s.remove(); go(i + 1); }; document.head.appendChild(s);
  };
  go(0);
}
async function v78gStart(){
  try {
    const cv = document.createElement('canvas'); cv.id = 'v78gCv'; cv.className = 'off'; cv.setAttribute('aria-hidden', 'true'); cvs.after(cv);
    V78G.cv = cv; V78G.res = v78gRes(); V78G.w = Math.max(1, Math.round(cw)); V78G.h = Math.max(1, Math.round(ch));
    const app = new PIXI.Application();
    await app.init({canvas:cv, width:V78G.w, height:V78G.h, resolution:V78G.res, autoDensity:false, backgroundAlpha:0, antialias:false,
      autoStart:false, sharedTicker:false, preference:'webgl', powerPreference:'low-power', hello:false});
    try { app.ticker.stop(); } catch(e){}
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); v78gOff('mất ngữ cảnh WebGL'); });
    V78G.app = app; v78gBuild(); V78G.ok = true; V78G.why = '';
  } catch(e){ console.warn('v78g', e); v78gOff('máy không hỗ trợ WebGL'); }
  V78G.loading = false; try { v70fSetUi(); } catch(e){}
}
function v78gOff(why){
  V78G.ok = false; V78G.failed = V78G.failed || !!why; V78G.why = why || ''; V78G.gp.length = 0;
  if(V78G.cv) V78G.cv.classList.add('off');
  try { v70fSetUi(); } catch(e){}
}

// ---------- kết cấu (vẽ một lần bằng canvas nhỏ) + lớp ----------
function v78gBuild(){
  const T = V78G.T, app = V78G.app;
  T.px = v78gTex(v78gMk(4, 4, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }));
  T.streak = v78gTex(v78gMk(4, 32, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(1, 0, 2, h); }));
  T.glow = v78gTex(v78gMk(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }));
  T.cross = v78gTex(v78gMk(32, 32, (g, w) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 15, w, 2); g.fillRect(15, 3, 2, 26); }));
  T.gold = v78gTex(v78gMk(128, 128, (g, w, h) => { const l = g.createLinearGradient(w, 0, 0, h); l.addColorStop(0, 'rgba(255,170,80,.2)'); l.addColorStop(.62, 'rgba(255,140,90,.06)'); l.addColorStop(1, 'rgba(255,120,90,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
  try { const S = v70fSpr(); if(S && S.ray) T.ray = v78gTex(S.ray); } catch(e){}
  V78G.world = new PIXI.Container(); V78G.screen = new PIXI.Container(); app.stage.addChild(V78G.world, V78G.screen);
  v78gPool('glint', V78G.world, 'add'); v78gPool('part', V78G.world); v78gPool('fly', V78G.world, 'add');
  v78gPool('gold', V78G.screen); v78gPool('ray', V78G.screen, 'add');
}

// ---------- hạt mưa/tuyết/lá… (vật lý giữ nguyên như drawParticles gốc) ----------
function v78gParts(){
  const P = V78G.P.part, T = V78G.T;
  for(const p of V78G.gp){
    if(p.k === 'rain'){ const a = p.vx*.03, L = Math.hypot(a, 16), s = v78gTake(P, T.streak); s.anchor.set(.5, 1); s.position.set(p.x, p.y); v78gWH(s, 3, L); s.rotation = Math.atan2(-a, 16); s.tint = 0xc8dcff; s.alpha = .6;
      if(p.life < .03){ const q = v78gTake(P, T.px); q.anchor.set(.5); q.position.set(p.x, p.y + 1); v78gWH(q, 6, 2); q.tint = 0xdcebff; q.alpha = .5; } continue; }
    const s = v78gTake(P, T.px); s.anchor.set(0);
    if(p.k === 'snow'){ s.position.set(p.x + Math.sin(p.y*.05)*4, p.y); v78gWH(s, 3, 3); }
    else if(p.k === 'petal'){ s.position.set(p.x + Math.sin(p.y*.06)*6, p.y); v78gWH(s, 4, 3); s.tint = 0xff9ccf; }
    else if(p.k === 'leaf'){ s.position.set(p.x + Math.sin(p.y*.05)*8, p.y); v78gWH(s, 5, 4); s.tint = p.c || '#e0832d'; }
    else if(p.k === 'hail'){ s.position.set(p.x, p.y); v78gWH(s, 4, 4); s.tint = 0xf4f8ff; }
    else if(p.k === 'wind'){ s.position.set(p.x, p.y + Math.sin(p.x*.02)*6); v78gWH(s, 40, 2); s.alpha = .35; }
  }
}
// ---------- lấp lánh mặt biển: cùng công thức v70fGlints, vẽ bằng GPU ----------
function v78gGlints(VBn){
  const q = V70F.q, L = V46L, C = q === 2 ? 70 : 100, R2 = (L.ISLAND + 60)**2, i0 = Math.floor(VBn.x0/C), i1 = Math.floor(VBn.x1/C), j0 = Math.floor(VBn.y0/C), j1 = Math.floor(VBn.y1/C);
  if((i1 - i0)*(j1 - j0) > 1400) return; const d = lightLevel(), cloudy = V70F_RAIN.has(weather) || weather === 'suongmu' || weather === 'may';
  const col = d > .45 ? 0xc8e1ff : 0xfffce6, base = cloudy ? .35 : 1, t = realT, P = V78G.P.glint, tex = V78G.T.cross;
  for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const x = i*C + v70fH(i, j)*C, y = j*C + v70fH(j, i)*C; if((x - L.CX)**2 + (y - L.CY)**2 < R2) continue;
    const s = Math.sin(t*(1.4 + v70fH(i + 3, j)*2.2) + v70fH(i, j + 5)*40); if(s < .72) continue; const a = (s - .72)/.28*base, w = 3 + v70fH(j + 2, i)*6;
    const g = v78gTake(P, tex); g.position.set(x, y); v78gWH(g, w*2.2, w*2.2); g.tint = col; g.alpha = a*.9; }
}
// ---------- tia nắng sớm + nắng vàng chiều (theo màn hình) ----------
function v78gSky(){
  const q = V70F.q, T = V78G.T, t = clock, clear = !V70F_RAIN.has(weather) && weather !== 'suongmu' && weather !== 'tuyet' && weather !== 'baotuyet';
  if(q === 2 && clear && T.ray && t >= 330 && t <= 510){ const a = Math.min(1, (t - 330)/30, (510 - t)/50)*.55, P = V78G.P.ray;
    for(let k = 0; k < 5; k++){ const x = cw*(.08 + k*.21) + Math.sin(realT*.13 + k*2.1)*cw*.03, w = cw*(.07 + .05*v70fH(k, 3)), al = a*(.55 + .45*Math.sin(realT*.4 + k*1.7));
      const s = v78gTake(P, T.ray); s.anchor.set(.5, 0); s.position.set(x, -ch*.05); v78gWH(s, w, ch*1.6); s.rotation = -.5; s.alpha = Math.max(0, al); } }
  if(clear && t >= 1010 && t <= 1110){ const a = Math.min(1, (t - 1010)/30, (1110 - t)/30), s = v78gTake(V78G.P.gold, T.gold); s.anchor.set(0); s.position.set(0, 0); v78gWH(s, cw, ch); s.alpha = a; }
}
// ---------- đom đóm ban đêm trên đảo (mới, chỉ GPU) ----------
function v78gFlies(dt, VBn){
  const d = lightLevel(), F = V78G.flies, L = V46L;
  if(d < .35 || V70F_RAIN.has(weather) || weather === 'suongmu' || (typeof RM === 'object' && RM.matches) || cam.z < .25){ F.length = 0; return; }
  const want = V70F.q === 2 ? 46 : 24, R = (L.GRASS || L.ISLAND) - 40, inV = f => f.x > VBn.x0 - 40 && f.x < VBn.x1 + 40 && f.y > VBn.y0 - 40 && f.y < VBn.y1 + 40;
  for(let k = F.length - 1; k >= 0; k--) if(!inV(F[k])) F.splice(k, 1);
  for(let n = 0; F.length < want && n < 60; n++){ const x = VBn.x0 + Math.random()*(VBn.x1 - VBn.x0), y = VBn.y0 + Math.random()*(VBn.y1 - VBn.y0);
    if((x - L.CX)**2 + (y - L.CY)**2 > R*R) continue; F.push({x, y, a:Math.random()*6.283, p:Math.random()*6.283, s:.6 + Math.random()*.7}); }
  const P = V78G.P.fly, tex = V78G.T.glow, k = Math.min(1, (d - .35)/.2);
  for(const f of F){ f.a += (Math.random() - .5)*dt*3; f.x += Math.cos(f.a)*14*dt; f.y += Math.sin(f.a)*10*dt; f.p += dt*(1.6 + f.s);
    const b = Math.max(0, Math.sin(f.p)); if(b < .05) continue; const s = v78gTake(P, tex); s.position.set(f.x, f.y); v78gWH(s, 14*f.s, 14*f.s); s.tint = 0xd8ff7a; s.alpha = b*k*.9; }
}

// ---------- mỗi khung hình: đồng bộ camera rồi vẽ ----------
function v78gFrame(){
  if(!V78G.ok) return; const cv = V78G.cv, app = V78G.app;
  const live = V78G.drew && V78G.want && V70F.q >= 1 && !(typeof FEED !== 'undefined' && FEED);
  if(!live){ if(!cv.classList.contains('off')) cv.classList.add('off'); V78G.gp.length = 0; V78G.glint = null; V78G.sky = -1; return; }
  try {
    const now = performance.now(), dt = Math.min(.1, V78G.t ? (now - V78G.t)/1000 : .016), run = !(typeof paused !== 'undefined' && paused); V78G.t = now;
    const w = Math.max(1, Math.round(cw)), h = Math.max(1, Math.round(ch)), r = v78gRes();
    if(w !== V78G.w || h !== V78G.h || r !== V78G.res){ V78G.w = w; V78G.h = h; V78G.res = r; app.renderer.resize(w, h, r); }
    V78G.world.scale.set(cam.z); V78G.world.position.set(cw/2 - cam.x*cam.z, ch/2 - cam.y*cam.z);
    const VBn = V46.VBn || VB;
    if(V78G.glint) v78gGlints(V78G.glint);
    v78gParts(); v78gFlies(run ? dt : 0, VBn);
    if(V78G.sky >= 0) v78gSky();
    v78gEnd(); app.render();
    if(cv.classList.contains('off')) cv.classList.remove('off');
  } catch(e){ console.warn('v78g frame', e); v78gOff('lỗi vẽ GPU'); }
  V78G.glint = null; V78G.sky = -1;
}

// ---------- Cài đặt › Đồ hoạ: công tắc "Hiệu ứng GPU" ----------
function v78gUi(){
  const box = document.getElementById('v70fGfx'); if(!box) return;
  let l = document.getElementById('v78gT');
  if(!l){ l = document.createElement('label'); l.className = 'v70fauto'; l.innerHTML = '<input type="checkbox" id="v78gC"> Hiệu ứng GPU (PixiJS) <small id="v78gS"></small>';
    const a = box.querySelector('.v70fauto'); a ? a.after(l) : box.appendChild(l); l.id = 'v78gT';
    l.querySelector('input').onchange = e => { V78G.want = e.target.checked; try { localStorage.setItem(V78G_KEY, V78G.want ? '1' : '0'); } catch(x){} if(V78G.want){ V78G.failed = false; v78gLoad(); } v78gUi(); }; }
  l.querySelector('input').checked = V78G.want;
  l.querySelector('small').textContent = !V78G.want ? '' : V78G.ok ? '· đang chạy' : V78G.loading ? '· đang tải…' : V78G.why ? '· ' + V78G.why : V70F.q < 1 ? '· cần đồ hoạ Vừa/Cao' : '';
}

function v78gInit(){
  try { V78G.want = localStorage.getItem(V78G_KEY) !== '0'; } catch(e){}
  // đánh dấu: đang ở trong v46Render (đảo) → các hàm hiệu ứng bên dưới biết GPU sẽ vẽ thay
  if(typeof v46Render === 'function'){ const v0 = v46Render; v46Render = function(){ V78G.in = true; try { return v0.apply(this, arguments); } finally { V78G.in = false; V78G.drew = true; } }; }
  const r0 = render; render = function(){ V78G.drew = false; const r = r0.apply(this, arguments); v78gFrame(); return r; };
  const d0 = drawParticles; drawParticles = function(dt){
    if(!v78gLive()) return d0.apply(this, arguments);
    const keep = [], gp = []; for(const p of parts) (V78G_GK.has(p.k) ? gp : keep).push(p);
    parts = keep; d0.apply(this, arguments); const rest = parts;
    for(const p of gp){ p.life -= dt; p.x += p.vx*dt; p.y += p.vy*dt; }
    V78G.gp = dt > 0 ? gp.filter(p => p.life > 0 && p.x < W + 60) : gp; parts = rest.concat(V78G.gp);
  };
  if(typeof v70fGlints === 'function'){ const g0 = v70fGlints; v70fGlints = function(VBn){ if(!v78gLive()) return g0.apply(this, arguments); if(V70F.q >= 1) V78G.glint = VBn; }; }
  if(typeof v70fSky === 'function'){ const s0 = v70fSky; v70fSky = function(d){ if(!v78gLive()) return s0.apply(this, arguments); V78G.sky = d;
    if(V70F.q >= 1 && d > .15){ const S = v70fSpr(), g = ctx; g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = Math.min(.55, (d - .15)*1.1); g.drawImage(S.vig, -cw*.12, -ch*.12, cw*1.24, ch*1.24); g.restore(); } }; }
  if(typeof v70fSetUi === 'function'){ const u0 = v70fSetUi; v70fSetUi = function(){ const r = u0.apply(this, arguments); try { v78gUi(); } catch(e){} return r; }; }
  if(typeof v70fApply === 'function'){ const a0 = v70fApply; v70fApply = function(){ const r = a0.apply(this, arguments); if(V70F.q >= 1) v78gLoad(); return r; }; }
  const go = () => { if(V78G.want && typeof V70F === 'object' && V70F.q >= 1) v78gLoad(); };
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, {timeout:6000}) : go()), 3000);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v78g = V78G;
}
