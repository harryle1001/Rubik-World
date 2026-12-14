// ================= v78l · MÀN CHƠI 2/3: bộ máy màn chơi — khung toàn màn hình, thẻ hướng dẫn / tạm dừng / kết quả 1–3 sao, điều khiển, lưu kỷ lục =================
// Gọi: v78lStart('c2-1', opts) → Promise<{ok, stars, timeMs}>. opts: {chapterName, title, skipIntro, musicAfter}. Dữ liệu màn ở v78l-data.js, các kiểu màn ở v78l-modes.js.
// Sau mỗi màn thắng: window 'v78:progress' {type:'level', id, stars}. Kỷ lục từng màn: PROF.v78l[id] = {s, t, v}.
// Thử màn (localhost): __dbg("v78lStart('c2-1')") · __dbg("v78lPicker()") mở bảng chọn 24 màn.
const V78L = {on:false, st:'off', L:null, ch:1, opts:{}, res:null, sub:null, si:0, tPlay:0, best:0, bestMs:0, raf:0, last:0, dom:null, cw:0, chh:0, dpr:1, touch:false, hold:null, ptr:null, msgT:0, ver:0};
const V78L_CSS = `
#v78lOv{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;font-family:Nunito,'Be Vietnam Pro',sans-serif;color:var(--ink);background:var(--bg);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#v78lOv[hidden]{display:none}
#v78lOv button{font-family:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}
.v78lTop{flex:none;display:flex;align-items:center;gap:10px;padding:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left))}
.v78lB{min-width:48px;min-height:48px;border:0;border-radius:16px;background:rgba(255,255,255,.88);color:var(--ink);font-weight:800;font-size:20px;box-shadow:0 3px 0 rgba(0,0,0,.18);display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px}
#v78lOv .v78lB:hover{background:rgba(255,255,255,.88)}#v78lOv .v78lRow .v78lB:hover{background:#e3e8f2}#v78lOv .v78lRow .v78lB.go:hover{background:var(--main)}#v78lOv .v78lPad button:hover{background:rgba(255,255,255,.9)}#v78lOv .v78lQ button:hover:not(.ok):not(.no){background:#fff}#v78lOv .v78lList button:hover{filter:brightness(1.05)}
.v78lB:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.18)}
.v78lTitle{flex:1;min-width:0;text-align:center;line-height:1.2}
.v78lTitle b{display:block;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v78lTitle span{display:block;font-size:16px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v78lMain{flex:1;min-height:0;display:flex;flex-direction:column}
.v78lStage{flex:1;min-height:0;position:relative}
#v78lCv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#v78lStat{position:absolute;left:10px;top:6px;padding:6px 12px;border-radius:26px;background:rgba(255,255,255,.82);font-weight:800;font-size:16px;pointer-events:none;box-shadow:0 2px 0 rgba(0,0,0,.12)}
#v78lMsg{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);max-width:92%;padding:8px 16px;border-radius:26px;background:rgba(20,24,40,.82);color:#fff;font-weight:700;font-size:16px;text-align:center;pointer-events:none;opacity:0;transition:opacity 262ms}
#v78lMsg.on{opacity:1}
.v78lCtl{flex:none;display:flex;align-items:center;justify-content:center;gap:16px;padding:6px max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}
.v78lCtl[hidden]{display:none}
.v78lPad{display:grid;grid-template-columns:repeat(3,62px);grid-template-rows:repeat(3,62px);gap:4px}
.v78lPad button{border:0;border-radius:16px;background:rgba(255,255,255,.9);color:var(--ink);font-size:26px;font-weight:900;box-shadow:0 3px 0 rgba(0,0,0,.2);touch-action:none}
.v78lPad button.on{background:var(--main);color:#fff}
.v78lPad .u{grid-area:1/2}.v78lPad .l{grid-area:2/1}.v78lPad .r{grid-area:2/3}.v78lPad .d{grid-area:3/2}
.v78lSide{display:flex;flex-direction:column;gap:10px}
.v78lQ{width:100%;max-width:640px;display:flex;flex-direction:column;gap:10px}
.v78lQ p{margin:0;font-size:20px;font-weight:800;text-align:center;line-height:1.3;background:rgba(255,255,255,.9);border-radius:16px;padding:10px 16px}
.v78lQ div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.v78lQ button{min-height:56px;border:0;border-radius:16px;background:#fff;color:var(--ink);font-size:18px;font-weight:800;padding:6px 10px;box-shadow:0 3px 0 rgba(0,0,0,.18);line-height:1.2}
.v78lQ button.ok{background:#3cb371;color:#fff}.v78lQ button.no{background:#e8413c;color:#fff}
.v78lQ button:disabled{cursor:default}
#v78lCard{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,14,30,.5);z-index:2}
#v78lCard[hidden]{display:none}
.v78lPan{width:min(440px,100%);max-height:100%;overflow:auto;background:#fffdf7;border-radius:26px;padding:16px 16px 16px;box-shadow:0 10px 0 rgba(0,0,0,.18);text-align:center;color:#1d2233;animation:v78lPop 262ms ease-out}
@keyframes v78lPop{from{transform:scale(.9);opacity:0}to{transform:none;opacity:1}}
.v78lPan h2{margin:6px 0 6px;font-size:26px;line-height:1.2}
.v78lPan p{margin:6px 0;font-size:16px;line-height:1.45}
.v78lChip{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:26px;background:var(--main);color:var(--chipInk);font-weight:800;font-size:16px}
.v78lRow{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;position:sticky;bottom:-16px;padding:6px 0;background:#fffdf7}
.v78lRow .v78lB{background:#eef1f7;color:#1d2233;font-size:18px;min-height:52px;padding:0 16px}
.v78lRow .v78lB.go{background:var(--main);color:var(--chipInk)}
.v78lStars{font-size:42px;letter-spacing:6px;margin:6px 0;line-height:1.1}
.v78lStars i{font-style:normal;color:#cfd3dc;display:inline-block}
.v78lStars i.on{color:#ffc21a;animation:v78lStar 424ms ease-out both;text-shadow:0 2px 0 #c98a00}
@keyframes v78lStar{0%{transform:scale(0) rotate(-30deg)}62%{transform:scale(1.3)}100%{transform:none}}
.v78lCrit{display:inline-block;text-align:left;font-size:16px;margin:6px 0;padding:6px 16px;border-radius:16px;background:#f2f4f9}
.v78lSay{display:flex;gap:10px;align-items:center;text-align:left}
.v78lSay canvas{flex:none;width:96px;height:96px}
.v78lSay p{font-size:18px;font-weight:700;background:#eef0f5;border-radius:16px;padding:10px 12px;margin:0}
.v78lList{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}
.v78lList button{min-height:48px;border:0;border-radius:10px;font-weight:800;font-size:16px;color:#1d2233}
@media (orientation:landscape) and (max-height:540px){
  .v78lMain{flex-direction:row}
  .v78lCtl{flex-direction:column;justify-content:center;padding:6px max(10px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) 6px}
  .v78lMain.q .v78lCtl{flex:0 0 52%}
  .v78lQ p{font-size:18px;padding:6px 10px}.v78lQ button{min-height:48px;font-size:16px}
  .v78lPad{grid-template-columns:repeat(3,56px);grid-template-rows:repeat(3,56px)}
  .v78lTop{padding-top:max(4px,env(safe-area-inset-top));padding-bottom:4px}.v78lTitle span{display:none}
  #v78lCard{padding:6px}.v78lPan{width:min(620px,100%);padding:10px 16px}.v78lPan h2{font-size:22px;margin:2px 0}.v78lPan p{margin:2px 0}.v78lSay canvas{width:64px;height:64px}.v78lSay p{font-size:16px;padding:6px 10px}.v78lRow{margin-top:6px}.v78lStars{font-size:34px;margin:0}
}`;
// ---------- âm thanh: dùng v78fSfx nếu có, không thì tự tạo tiếng ngắn bằng WebAudio sẵn có ----------
const V78L_SND = {step:[[520, .04, .02]], pick:[[880, .08, .07], [1175, .08, .07], [1568, .14, .06]], key:[[660, .1, .07], [990, .16, .07]], door:[[330, .1, .07, 'square'], [440, .16, .06, 'square']],
  bump:[[150, .08, .06, 'square']], push:[[220, .07, .05]], right:[[784, .09, .08], [1047, .16, .08]], wrong:[[330, .12, .07, 'square'], [262, .18, .06, 'square']],
  win:[[523, .12, .08], [659, .12, .08], [784, .12, .08], [1047, .3, .09]], star:[[1319, .16, .07]], splash:[[392, .1, .06], [262, .2, .05]], 'switch':[[600, .07, .06, 'square'], [450, .1, .05, 'square']],
  save:[[700, .08, .06], [940, .14, .06]], fog:[[262, .14, .05], [220, .2, .05]], click:[[700, .05, .05]], turn:[[440, .06, .05]], open:[[523, .1, .07], [784, .1, .07], [1047, .2, .07]]};
function v78lSfx(name){
  try { if(typeof v78fSfx === 'function'){ v78fSfx(name); return; } } catch(e){}
  try { const seq = V78L_SND[name]; if(!seq || typeof tone !== 'function' || typeof sfx !== 'function') return; sfx(); if(!AC || AC.state !== 'running') return;
    let t = AC.currentTime + .01; for(const s of seq){ tone(t, s[0], s[1] + .04, s[2], s[3] || 'triangle'); t += s[1]*.8; } } catch(e){}
}
// ---------- tiện ích ----------
function v78lRng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0)/4294967296; }; }
function v78lHash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function v78lShuffle(a, rnd){ rnd = rnd || Math.random; for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd()*(i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function v78lFmt(ms){ const s = Math.round(ms/1000); return Math.floor(s/60) + ':' + String(s % 60).padStart(2, '0'); }
function v78lEsc(s){ return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]); }
function v78lPal(){ return V78L_CH[V78L.ch] || V78L_CH[1]; }
function v78lMsg(t, ms){ const m = V78L.dom && V78L.dom.msg; if(!m) return; m.textContent = t; m.classList.add('on'); clearTimeout(V78L.msgT); V78L.msgT = setTimeout(() => m.classList.remove('on'), ms || 1800); }
// ---------- dữ liệu công khai cho session khác (v78s bản đồ chương, v78r sưu tập) ----------
function v78lLevels(ch){ return V78L_LV.filter(L => !ch || L.ch === ch).map(L => ({id:L.id, ch:L.ch, type:L.type, title:L.title, hint:L.hint, boss:L.type === 'boss'})); }
function v78lBest(id){ try { return (PROF && PROF.v78l && PROF.v78l[id]) || null; } catch(e){ return null; } }
function v78lChapterStars(ch){ return V78L_LV.filter(L => L.ch === ch).reduce((n, L) => n + ((v78lBest(L.id) || {}).s || 0), 0); }
function v78lSave(id, stars, ms, val){
  try { if(typeof PROF === 'undefined' || !PROF) return false; const all = PROF.v78l = PROF.v78l || {}, b = all[id];
    const better = !b || stars > b.s || (stars === b.s && ms < b.t); if(!better) return false;
    all[id] = {s:stars, t:Math.round(ms), v:val, at:Date.now()};
    if(typeof saveProfileSoon === 'function') saveProfileSoon(); else if(typeof saveProfile === 'function') saveProfile(); return true; } catch(e){ return false; }
}
function v78lStarsFor(star, st){
  if(!star) return 3; const v = star.by === 'time' ? st.timeMs/1000 : star.by === 'steps' ? st.steps : star.by === 'moves' ? st.moves : st.correct;
  if(star.by === 'correct') return v >= star.s3 ? 3 : v >= star.s2 ? 2 : 1;
  return v <= star.s3 ? 3 : v <= star.s2 ? 2 : 1;
}
function v78lCritText(star){
  if(!star) return ''; const u = {time:' giây', steps:' bước', moves:' lượt xoay', correct:' câu đúng'}[star.by];
  return star.by === 'correct' ? `★★★ đúng ${star.s3}${u} · ★★ đúng từ ${star.s2}${u}` : `★★★ tối đa ${star.s3}${u} · ★★ tối đa ${star.s2}${u}`;
}
function v78lValText(star, st){ if(!star) return ''; return star.by === 'time' ? 'Thời gian: ' + v78lFmt(st.timeMs) : star.by === 'steps' ? 'Số bước: ' + st.steps : star.by === 'moves' ? 'Số lượt xoay: ' + st.moves : `Câu đúng: ${st.correct}/${st.n}`; }
// ---------- khung DOM ----------
function v78lDom(){
  if(V78L.dom) return V78L.dom;
  const css = document.createElement('style'); css.id = 'v78lCss'; css.textContent = V78L_CSS; document.head.appendChild(css);
  const ov = document.createElement('div'); ov.id = 'v78lOv'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Màn chơi');
  ov.innerHTML = `<div class="v78lTop"><button class="v78lB" id="v78lPause" aria-label="Tạm dừng">❚❚</button><div class="v78lTitle"><b id="v78lT"></b><span id="v78lSub"></span></div><button class="v78lB" id="v78lRe" aria-label="Chơi lại">↻</button></div>
<div class="v78lMain" id="v78lMain"><div class="v78lStage" id="v78lStage"><canvas id="v78lCv"></canvas><div id="v78lStat"></div><div id="v78lMsg"></div></div><div class="v78lCtl" id="v78lCtl"></div></div><div id="v78lCard" hidden></div>`;
  document.body.appendChild(ov);
  const q = s => ov.querySelector(s);
  const d = V78L.dom = {ov, main:q('#v78lMain'), stage:q('#v78lStage'), cv:q('#v78lCv'), stat:q('#v78lStat'), msg:q('#v78lMsg'), ctl:q('#v78lCtl'), card:q('#v78lCard'), t:q('#v78lT'), sub:q('#v78lSub')};
  d.ctx = d.cv.getContext('2d');
  q('#v78lPause').onclick = () => { v78lSfx('click'); v78lPause(); };
  q('#v78lRe').onclick = () => { v78lSfx('click'); if(V78L.st === 'play' || V78L.st === 'pause') v78lRestart(); };
  // vuốt / chạm trên sân chơi
  d.cv.addEventListener('pointerdown', e => { if(V78L.st !== 'play') return; V78L.ptr = {x:e.clientX, y:e.clientY, id:e.pointerId}; try { d.cv.setPointerCapture(e.pointerId); } catch(_){} e.preventDefault(); });
  d.cv.addEventListener('pointerup', e => { const p = V78L.ptr; V78L.ptr = null; if(!p || V78L.st !== 'play') return; const dx = e.clientX - p.x, dy = e.clientY - p.y, r = d.cv.getBoundingClientRect();
    if(Math.hypot(dx, dy) > 22){ if(Math.abs(dx) > Math.abs(dy)) v78lDir(dx > 0 ? 1 : -1, 0); else v78lDir(0, dy > 0 ? 1 : -1); }
    else v78lTap(e.clientX - r.left, e.clientY - r.top); });
  d.cv.addEventListener('pointercancel', () => { V78L.ptr = null; });
  ov.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('resize', () => { if(V78L.on) v78lFit(); });
  document.addEventListener('visibilitychange', () => { if(document.hidden && V78L.on && V78L.st === 'play') v78lPause(); });
  return d;
}
function v78lFit(){
  const d = V78L.dom; const r = d.stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if(w === V78L.cw && h === V78L.chh && dpr === V78L.dpr) return; V78L.cw = w; V78L.chh = h; V78L.dpr = dpr;
  d.cv.width = Math.round(w*dpr); d.cv.height = Math.round(h*dpr); V78L.ver++;
}
function v78lTheme(){
  const P = v78lPal(), ov = V78L.dom.ov;
  ov.style.setProperty('--bg', `linear-gradient(180deg, ${P.bg}, ${P.floor2})`); ov.style.setProperty('--ink', P.ink); ov.style.setProperty('--main', P.main);
  ov.style.setProperty('--chipInk', V78L.ch === 1 ? '#24324a' : V78L.ch === 2 ? '#3a2a06' : '#fff');
}
// ---------- bàn điều khiển dưới sân chơi ----------
function v78lCtl(kind){
  const d = V78L.dom, c = d.ctl; c.innerHTML = ''; d.main.classList.toggle('q', kind === 'quiz'); V78L.hold = null;
  const sub = V78L.sub, undo = sub && sub.M.undo;
  if(kind === 'pad'){
    if(undo){ const s = document.createElement('div'); s.className = 'v78lSide'; s.innerHTML = '<button class="v78lB" id="v78lUndo" aria-label="Hoàn tác">↶ Lùi</button>'; c.appendChild(s); s.firstChild.onclick = () => { v78lSfx('click'); if(V78L.st === 'play') sub.M.undo(sub.S); }; }
    if(V78L.touch){
      const p = document.createElement('div'); p.className = 'v78lPad';
      p.innerHTML = '<button class="u" aria-label="Lên">▲</button><button class="l" aria-label="Trái">◀</button><button class="r" aria-label="Phải">▶</button><button class="d" aria-label="Xuống">▼</button>';
      const D = {u:[0, -1], l:[-1, 0], r:[1, 0], d:[0, 1]};
      p.querySelectorAll('button').forEach(b => { const v = D[b.className];
        const stop = () => { b.classList.remove('on'); if(V78L.hold && V78L.hold.b === b){ clearTimeout(V78L.hold.t); V78L.hold = null; } };
        b.addEventListener('pointerdown', e => { e.preventDefault(); if(V78L.st !== 'play') return; b.classList.add('on'); v78lDir(v[0], v[1]);
          if(V78L.hold) clearTimeout(V78L.hold.t); const rep = () => { if(V78L.st === 'play' && V78L.hold && V78L.hold.b === b){ v78lDir(v[0], v[1]); V78L.hold.t = setTimeout(rep, 140); } };
          V78L.hold = {b, t:setTimeout(rep, 262)}; try { b.setPointerCapture(e.pointerId); } catch(_){} });
        b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('lostpointercapture', stop); });
      c.appendChild(p);
    }
  }
  c.hidden = !c.childNodes.length && kind !== 'quiz';
  requestAnimationFrame(() => { if(V78L.on) v78lFit(); }); v78lFit();
}
// ---------- vào màn ----------
function v78lStart(id, opts){
  opts = opts || {}; const L = V78L_BY[id];
  if(!L){ console.warn('v78l: không có màn', id); return Promise.resolve({ok:false, stars:0, timeMs:0}); }
  if(V78L.on) v78lClose(false);
  return new Promise(res => {
    const go = () => { try { v78lOpen(L, opts, res); } catch(e){ console.warn('v78l', e); res({ok:false, stars:0, timeMs:0}); } };
    let done = false; const once = () => { if(!done){ done = true; go(); } };
    if(typeof v78fTransition === 'function'){ try { v78fTransition('level', once); setTimeout(once, 1200); return; } catch(e){} }
    once();
  });
}
function v78lOpen(L, opts, res){
  const d = v78lDom(); V78L.L = L; V78L.ch = L.ch; V78L.opts = opts; V78L.res = res; V78L.best = 0; V78L.bestMs = 0; V78L.won = false;
  V78L.touch = (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
  try { if(typeof keys === 'object') for(const k in keys) keys[k] = false; } catch(e){}
  try { if(typeof v78fMusic === 'function') v78fMusic(L.ch); } catch(e){}
  v78lTheme(); d.t.textContent = opts.title || (typeof opts.name === 'string' && opts.name) || L.title; d.sub.textContent = `Chương ${L.ch} · ${opts.chapterName || V78L_CH[L.ch].region}`;
  d.ov.hidden = false; V78L.on = true; V78L.cw = 0; v78lFit();
  v78lReset(); if(opts.skipIntro) v78lGo(); else v78lIntro();
  cancelAnimationFrame(V78L.raf); V78L.last = performance.now(); V78L.raf = requestAnimationFrame(v78lFrame);
}
function v78lReset(){
  const L = V78L.L; V78L.tPlay = 0; V78L.si = 0;
  V78L.sub = v78lStage(L.type === 'boss' ? L.stages[0] : L, L.type === 'boss');
  v78lCtl('none'); V78L.dom.stat.textContent = '';
}
function v78lStage(cfg, boss){
  const M = V78L_MODES[cfg.type]; const sub = {cfg, M, S:{cfg, boss:!!boss, t:0, ver:-1}};
  M.init(sub.S, cfg, V78L.L.id + '#' + V78L.si); return sub;
}
function v78lGo(){ V78L.st = 'play'; V78L.dom.card.hidden = true; v78lCtl(V78L.sub.M.ctl); if(V78L.sub.M.begin) V78L.sub.M.begin(V78L.sub.S); V78L.last = performance.now(); }
function v78lRestart(){ v78lReset(); v78lGo(); v78lMsg('Chơi lại từ đầu nhé!'); }
// ---------- thẻ (hướng dẫn, tạm dừng, Bóng Xám nói, kết quả) ----------
function v78lCard(html, btns){
  const c = V78L.dom.card; c.innerHTML = `<div class="v78lPan">${html}<div class="v78lRow"></div></div>`; const row = c.querySelector('.v78lRow');
  btns.forEach(b => { const e = document.createElement('button'); e.className = 'v78lB' + (b.go ? ' go' : ''); e.textContent = b.t; e.onclick = () => { v78lSfx('click'); b.f(); }; row.appendChild(e); });
  c.hidden = false; const f = row.querySelector('.go') || row.firstChild; try { f && f.focus({preventScroll:true}); } catch(e){}
  c.querySelectorAll('canvas[data-shadow]').forEach(cv => v78lShadowCard(cv, +cv.dataset.shadow));
}
function v78lHowTo(type){
  const t = V78L.touch;
  const mv = t ? 'Vuốt trên sân hoặc bấm nút mũi tên để đi.' : 'Dùng phím mũi tên hoặc W A S D để đi (chạm/nhấp vào ô cũng được).';
  return {maze:mv + ' Nhặt hết mảnh màu ✦ rồi tới cổng sáng.', push:mv + ' Đẩy khối vào ô cùng màu. Lỡ tay thì bấm ↶ Lùi' + (t ? '.' : ' (phím Z).'),
    run:mv + ' Né Sương Xám, chờ cầu hiện rồi mới bước. Chạm sương thì về cờ điểm lưu.',
    quiz:t ? 'Chạm vào đáp án đúng trước khi hết giờ.' : 'Nhấp đáp án hoặc bấm phím 1 2 3 4 trước khi hết giờ.',
    rubik:t ? 'Chạm mũi tên ở mép để xoay hàng hoặc cột cho giống hình mẫu.' : 'Nhấp mũi tên ở mép để xoay. Phím: mũi tên chọn ô, giữ Shift + mũi tên để xoay.',
    boss:'Bóng Xám sẽ đố em nhiều câu đố liên tiếp: tìm đường, đẩy khối, xoay hình, trả lời câu hỏi.'}[type] || mv;
}
function v78lIntro(){
  V78L.st = 'intro'; const L = V78L.L, P = v78lPal(), b = v78lBest(L.id);
  const best = b ? `<p>Kỷ lục: <b>${'★'.repeat(b.s)}${'☆'.repeat(3 - b.s)}</b> · ${v78lFmt(b.t)}</p>` : '';
  const boss = L.type === 'boss' ? `<div class="v78lSay"><canvas data-shadow="0" width="192" height="192"></canvas><p>${v78lEsc(L.say[0])}</p></div>` : '';
  v78lCard(`<span class="v78lChip">● Chương ${L.ch} · ${v78lEsc(P.n)}</span><h2>${v78lEsc(V78L.opts.title || L.title)}</h2>${boss}<p>${v78lEsc(L.hint)}</p><p style="opacity:.85">${v78lEsc(v78lHowTo(L.type))}</p>
    <div class="v78lCrit">${v78lCritText(L.star)}</div>${best}`,
    [{t:'Rời màn', f:() => v78lClose(false)}, {t:'Bắt đầu ▶', go:1, f:v78lGo}]);
}
function v78lPause(){
  if(V78L.st !== 'play') return; V78L.st = 'pause'; if(V78L.hold){ clearTimeout(V78L.hold.t); V78L.hold = null; }
  v78lCard(`<h2>Tạm dừng</h2><p>${v78lEsc(V78L.L.title)} · ${v78lFmt(V78L.tPlay*1000)}</p>`,
    [{t:'Rời màn', f:() => v78lClose(false)}, {t:'↻ Chơi lại', f:v78lRestart}, {t:'Tiếp tục ▶', go:1, f:() => { V78L.st = 'play'; V78L.dom.card.hidden = true; V78L.last = performance.now(); }}]);
}
// ---------- kết thúc một chặng / cả màn ----------
function v78lStageWin(st){
  if(V78L.st !== 'play') return; const L = V78L.L;
  if(L.type === 'boss' && V78L.si < L.stages.length - 1){
    V78L.st = 'say'; v78lSfx('open'); const i = V78L.si + 1, k = L.stages.length;
    v78lCard(`<span class="v78lChip">Câu đố ${i}/${k} xong!</span><div class="v78lSay" style="margin-top:10px"><canvas data-shadow="${i/k}" width="192" height="192"></canvas><p>${v78lEsc(L.say[i] || '…')}</p></div>`,
      [{t:`Câu đố tiếp theo ▶`, go:1, f:() => { V78L.si = i; V78L.sub = v78lStage(L.stages[i], true); v78lGo(); }}]);
    return;
  }
  v78lFinish(st);
}
function v78lStageFail(text){
  if(V78L.st !== 'play') return; V78L.st = 'fail'; v78lSfx('wrong');
  v78lCard(`<h2>Gần được rồi!</h2><p>${v78lEsc(text)}</p><p>Thử lại một lần nữa nhé — em làm được mà!</p>`,
    [{t:'Rời màn', f:() => v78lClose(false)}, {t:'Thử lại ▶', go:1, f:() => { V78L.sub = v78lStage(V78L.sub.cfg, V78L.L.type === 'boss'); v78lGo(); }}]);
}
function v78lFinish(st){
  const L = V78L.L; V78L.st = 'done'; st = Object.assign({}, st, {timeMs:V78L.tPlay*1000});
  const stars = v78lStarsFor(L.star, st), rec = v78lSave(L.id, stars, st.timeMs, st[{time:'timeMs', steps:'steps', moves:'moves', correct:'correct'}[(L.star || {}).by]]);
  if(stars > V78L.best || (stars === V78L.best && st.timeMs < V78L.bestMs)){ V78L.best = stars; V78L.bestMs = st.timeMs; }
  V78L.won = true; v78lSfx('win'); [0, 1, 2].forEach(i => { if(i < stars) setTimeout(() => { if(V78L.on) v78lSfx('star'); }, 262 + i*262); });
  // v78s (cốt truyện) tự phát 'v78:progress' khi mở màn qua bản đồ chương → chỉ phát ở đây khi mở thẳng (__dbg, bảng thử) để không thưởng 2 lần
  const O = V78L.opts; if(!(O.fromStory || O.chapter != null || O.chapterIndex != null || O.level != null)){ try { window.dispatchEvent(new CustomEvent('v78:progress', {detail:{type:'level', id:L.id, stars}})); } catch(e){} }
  const boss = L.type === 'boss';
  const head = boss ? `<div class="v78lSay"><canvas data-shadow="1" width="192" height="192"></canvas><p>${v78lEsc(L.say[L.say.length - 1])}</p></div>` : `<h2>Hoàn thành!</h2>`;
  const sv = '<div class="v78lStars">' + [0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${162 + i*262}ms">★</i>`).join('') + '</div>';
  v78lCard(`${boss ? `<span class="v78lChip">Đã lấy lại Mặt ${v78lEsc(v78lPal().n)}!</span>` : ''}${head}${sv}<p><b>${v78lValText(L.star, st)}</b>${L.star && L.star.by !== 'time' ? ' · ' + v78lFmt(st.timeMs) : ''}</p>
    ${rec ? '<p style="color:#2c8a52;font-weight:800">Kỷ lục mới!</p>' : ''}${stars < 3 ? `<p style="opacity:.85">${v78lCritText(L.star)}</p>` : '<p>Tuyệt vời! Em đạt điểm tối đa!</p>'}`,
    [{t:'↻ Chơi lại', f:v78lRestart}, {t:'Tiếp tục ▶', go:1, f:() => v78lClose(true)}]);
}
function v78lClose(ok){
  const d = V78L.dom; if(!V78L.on) return; V78L.on = false; V78L.st = 'off'; cancelAnimationFrame(V78L.raf);
  if(V78L.hold){ clearTimeout(V78L.hold.t); V78L.hold = null; } if(d){ d.ov.hidden = true; d.card.hidden = true; d.ctl.innerHTML = ''; }
  try { if(typeof keys === 'object') for(const k in keys) keys[k] = false; } catch(e){}
  try { if(typeof v78fMusic === 'function') v78fMusic(V78L.opts.musicAfter !== undefined ? V78L.opts.musicAfter : null); } catch(e){}
  const r = V78L.res; V78L.res = null; const won = V78L.won && ok !== null;
  if(r) r({ok:won, stars:won ? V78L.best : 0, timeMs:Math.round(won ? V78L.bestMs : V78L.tPlay*1000)});
}
// ---------- vòng lặp ----------
function v78lFrame(now){
  if(!V78L.on) return; V78L.raf = requestAnimationFrame(v78lFrame);
  const dt = Math.min(.05, Math.max(0, (now - V78L.last)/1000)); V78L.last = now;
  const sub = V78L.sub; if(!sub) return;
  if(V78L.st === 'play'){ V78L.tPlay += dt; sub.S.t += dt; sub.M.tick(sub.S, dt); }
  const d = V78L.dom, c = d.ctx, w = V78L.cw, h = V78L.chh;
  if(!(typeof V93 === 'object' && V93.on)){   // v93: màn vẽ ngay trong lượt vẽ thế giới (v93a-san.js), không vẽ vào canvas riêng
  c.setTransform(V78L.dpr, 0, 0, V78L.dpr, 0, 0); c.clearRect(0, 0, w, h);
  try { sub.M.draw(sub.S, c, w, h, now/1000); } catch(e){ if(!V78L.errd){ V78L.errd = 1; console.warn('v78l draw', e); } }
  }
  const L = V78L.L, stat = (L.type === 'boss' ? `Câu đố ${V78L.si + 1}/${L.stages.length} · ` : '') + sub.M.stat(sub.S);
  if(stat !== V78L.statTxt){ V78L.statTxt = stat; d.stat.textContent = stat; }
}
// ---------- điều khiển ----------
function v78lDir(dx, dy, shift){ if(!V78L.on || V78L.st !== 'play') return; const sub = V78L.sub; if(sub.M.dir) sub.M.dir(sub.S, dx, dy, shift); }
function v78lTap(x, y){ if(!V78L.on || V78L.st !== 'play') return; const sub = V78L.sub; if(sub.M.tap) sub.M.tap(sub.S, x, y, V78L.cw, V78L.chh); }
function v78lKey(e){
  if(!V78L.on) return; const k = e.key, st = V78L.st;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if(e.type === 'keyup'){ stop(); return; }
  if(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if(k === 'Escape' || k === 'p' || k === 'P'){ stop(); if(st === 'play') v78lPause(); else if(st === 'pause'){ V78L.st = 'play'; V78L.dom.card.hidden = true; V78L.last = performance.now(); } return; }
  if(st !== 'play'){ if(k === 'Enter' || k === ' '){ const b = V78L.dom.card.querySelector('.go'); if(b && !V78L.dom.card.hidden){ stop(); b.click(); return; } } if(k === 'Tab') return; stop(); return; }
  const D = {ArrowUp:[0, -1], ArrowDown:[0, 1], ArrowLeft:[-1, 0], ArrowRight:[1, 0], w:[0, -1], s:[0, 1], a:[-1, 0], d:[1, 0], W:[0, -1], S:[0, 1], A:[-1, 0], D:[1, 0]};
  const sub = V78L.sub;
  if(D[k]){ stop(); v78lDir(D[k][0], D[k][1], e.shiftKey); return; }
  if((k === 'z' || k === 'Z' || k === 'Backspace') && sub.M.undo){ stop(); sub.M.undo(sub.S); return; }
  if(k === 'r' || k === 'R'){ stop(); v78lRestart(); return; }
  if(/^[1-4]$/.test(k) && sub.M.key){ stop(); sub.M.key(sub.S, +k - 1); return; }
  if(k !== 'Tab' && k !== 'Enter' && k !== ' ') stop();
}
// ---------- Bóng Xám (sương buồn, đáng yêu — càng giải đố càng có màu) ----------
function v78lMix(a, b, k){ const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v)*k)).join(',') + ')'; }
function v78lShadow(c, x, y, r, k, t, ch){
  const P = V78L_CH[ch] || V78L_CH[1], bob = Math.sin(t*2.2)*r*.06, rain = ch === 6 && k >= 1;
  const puffs = [[-.55, .12, .52], [.55, .12, .52], [-.28, -.28, .58], [.3, -.3, .56], [0, .2, .66], [0, -.42, .46]];
  c.save(); c.translate(x, y + bob);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(0, r*.95, r*.8, r*.16, 0, 0, 7); c.fill();
  const cols = ['W', 'Y', 'O', 'R', 'G', 'B'];
  puffs.forEach((p, i) => { c.fillStyle = rain ? V78L_COL[cols[i]] : v78lMix('#8d929c', P.main === '#f4f2e8' ? '#e9eef6' : P.main, Math.min(1, k)); c.globalAlpha = .92;
    c.beginPath(); c.arc(p[0]*r + Math.sin(t*1.7 + i)*r*.03, p[1]*r, p[2]*r, 0, 7); c.fill(); });
  c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(-r*.32, -r*.42, r*.2, 0, 7); c.fill();
  // mắt + miệng: buồn → mỉm cười
  const blink = (t % 3.6) < .12 ? .15 : 1;
  c.fillStyle = '#23262e'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(s*r*.24, -r*.02, r*.075, r*.11*blink, 0, 0, 7); c.fill(); });
  c.fillStyle = '#fff'; [-1, 1].forEach(s => { c.beginPath(); c.arc(s*r*.24 + r*.025, -r*.06, r*.025, 0, 7); c.fill(); });
  c.strokeStyle = '#23262e'; c.lineWidth = Math.max(1.5, r*.05); c.lineCap = 'round'; c.beginPath();
  if(k < .5) c.arc(0, r*.3, r*.13, Math.PI*1.15, Math.PI*1.85); else c.arc(0, r*.12, r*.14, Math.PI*.15, Math.PI*.85); c.stroke();
  if(k >= .5){ c.fillStyle = 'rgba(255,120,140,.45)'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(s*r*.42, r*.12, r*.09, r*.055, 0, 0, 7); c.fill(); }); }
  else { c.fillStyle = 'rgba(140,190,255,.7)'; c.beginPath(); c.ellipse(r*.3, r*.14, r*.035, r*.06, 0, 0, 7); c.fill(); }
  c.restore();
}
function v78lShadowCard(cv, k){
  const c = cv.getContext('2d'); let t0 = performance.now();
  const draw = () => { if(!cv.isConnected || !V78L.on) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); v78lShadow(c, cv.width/2, cv.height*.47, cv.width*.34, k, (performance.now() - t0)/1000, V78L.ch); requestAnimationFrame(draw); };
  draw();
}
// ---------- bảng chọn màn để thử (chủ game / session khác) ----------
function v78lPicker(){
  const d = v78lDom(); if(V78L.on) return; V78L.ch = 1; v78lTheme(); d.ov.hidden = false; V78L.on = true; V78L.st = 'pick'; V78L.sub = null;
  d.t.textContent = 'Chọn màn để thử'; d.sub.textContent = '24 màn · 6 chương'; d.ctl.innerHTML = ''; d.ctl.hidden = true;
  const btn = L => { const b = v78lBest(L.id); return `<button data-id="${L.id}" style="background:${V78L_CH[L.ch].main};color:${L.ch < 3 ? '#222' : '#fff'}">${L.id.replace('-boss', '★')}${b ? '<br>' + '★'.repeat(b.s) : ''}</button>`; };
  v78lCard(`<h2>Thử màn chơi</h2><div class="v78lList">${V78L_LV.map(btn).join('')}</div>`, [{t:'Đóng', f:() => v78lClose(null)}]);
  d.card.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const id = b.dataset.id; v78lClose(null); v78lStart(id).then(r => console.log('v78l', id, r)); });
}
function v78lInit(){
  window.addEventListener('keydown', v78lKey, true); window.addEventListener('keyup', v78lKey, true);
  // khi màn chơi phủ kín màn hình thì không vẽ thế giới phía sau (đỡ tốn pin, giữ FPS)
  try { if(typeof render === 'function' && !render.v78l){ const r0 = render; render = function(){ if(V78L.on && !(typeof V93 === 'object' && V93.on)) return; return r0.apply(this, arguments); }; render.v78l = 1; } } catch(e){ console.warn('v78l render', e); }
  Object.assign(window, {v78lStart, v78lLevels, v78lBest, v78lChapterStars, v78lPicker});
  try { const q = new URLSearchParams(location.search).get('v78l'); if(q && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) setTimeout(() => q === 'pick' ? v78lPicker() : v78lStart(q), 1500); } catch(e){}
}
