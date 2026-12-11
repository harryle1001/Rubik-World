// ================= v78s · CỐT TRUYỆN CHƯƠNG 2/3: lõi — tiến độ (PROF.v78s), mở khoá, cảnh phim, nối màn chơi, dẫn đường, vùng xám → trả màu =================
// Dùng lại khung hội thoại v70s (v70sLines / v70sChoice / v70sType, chân dung, chữ hiện dần) — không làm hệ thống thứ hai.
// Màn chơi: v78lStart(id, {chapter}) → Promise<{ok, stars, timeMs}> (session v78l). Chưa có thì chơi bản dự phòng: câu đố nhỏ trong khung thoại.
// Sau màn: phát window 'v78:progress' {type:'level'|'chapter', id, stars}, lưu PROF.v78s (máy + tài khoản qua saveProfile), mở màn kế.
// Hàm của v78f (nếu có): v78fTransition(kind, cb), v78fMusic(ch|'map'|null), v78fSfx(name). Nhịp kiểm tra 250 ms, không vòng vẽ riêng.
const V78S = {guest:null, ready:false, t0:0, ui:{}, cam:null, fade:{}, fog:null, pick:{}, act:'', skip:false, lastName:'', gems:null};
function v78sDef(){ return {v:1, on:0, intro:0, lv:{}, ch:[], seen:[], last:''}; }
function v78sSt(){
  if(typeof PROF === 'undefined' || !PROF){
    if(!V78S.guest){ let g = null; try { g = JSON.parse(localStorage.getItem('truong-v78s-guest') || 'null'); } catch(e){} V78S.guest = g && typeof g === 'object' ? Object.assign(v78sDef(), g) : v78sDef(); }
    return V78S.guest;
  }
  if(!PROF.v78s || typeof PROF.v78s !== 'object') PROF.v78s = v78sDef();
  const s = PROF.v78s; if(!s.lv) s.lv = {}; if(!Array.isArray(s.ch)) s.ch = []; if(!Array.isArray(s.seen)) s.seen = []; return s;
}
function v78sSave(){
  try { if(typeof PROF !== 'undefined' && PROF){ saveProfile(); return; } localStorage.setItem('truong-v78s-guest', JSON.stringify(V78S.guest || v78sDef())); } catch(e){}
}
function v78sF(name, ...a){ try { const f = window[name] || (typeof globalThis !== 'undefined' && globalThis[name]); if(typeof f === 'function') return f(...a); } catch(e){ console.warn('v78s→' + name, e); } return undefined; }
function v78sSfx(n, hz){ if(typeof v78fSfx === 'function'){ try { v78fSfx(n); return; } catch(e){} } try { if(hz) blipSfx(hz); else cheerSfx(); } catch(e){} }
function v78sMusic(k){ if(typeof v78fMusic === 'function') try { v78fMusic(k); } catch(e){} }
function v78sTrans(kind, cb){ if(typeof v78fTransition === 'function'){ try { v78fTransition(kind, cb); return; } catch(e){} } cb(); }
function v78sToast(t){ try { toast(t); } catch(e){} }
function v78sEmit(detail){ try { window.dispatchEvent(new CustomEvent('v78:progress', {detail})); } catch(e){} }

// ---------- chương & màn ----------
function v78sLevel(id){ for(const C of V78S_CH){ const k = C.L.findIndex(L => L.id === id); if(k >= 0) return {L:C.L[k], C, k, ci:V78S_CH.indexOf(C)}; } return null; }
function v78sChOpen(i){ const s = v78sSt(); return i === 0 || (i > 0 && i < V78S_CH.length && s.ch.includes(V78S_CH[i - 1].id)); }
function v78sLvOpen(id){ const x = v78sLevel(id); if(!x || !v78sChOpen(x.ci)) return false; return x.k === 0 || !!v78sSt().lv[x.C.L[x.k - 1].id]; }
function v78sStars(id){ return v78sSt().lv[id] || 0; }
function v78sChStars(C){ return C.L.reduce((a, L) => a + v78sStars(L.id), 0); }
function v78sDoneCh(id){ return v78sSt().ch.includes(id); }
function v78sNext(){ for(let i = 0; i < V78S_CH.length; i++){ const C = V78S_CH[i]; if(!v78sChOpen(i)) return null; const L = C.L.find(L => !v78sStars(L.id)); if(L) return v78sLevel(L.id); } return null; }
function v78sLabel(x){ return `Chương ${x.ci + 1} · ${x.L.boss ? 'Thử thách' : 'Màn ' + (x.k + 1)}`; }
function v78sShort(L){ return L.n.replace(/^Thử thách trí tuệ:\s*/, ''); }
function v78sOn(){ const s = v78sSt(); return !!(s.on && s.intro); }

// ---------- nơi chốn ----------
function v78sTowerPt(){ try { const G = v53cGeo('tower81'); return [G.cx + 190, G.gy + 300]; } catch(e){ return null; } }
function v78sPt(at){ if(at === 'tower81') return v78sTowerPt(); try { return v70sPt(at); } catch(e){ return null; } }
function v78sZonePt(at){ if(at === 'tower81'){ try { const G = v53cGeo('tower81'); return [G.cx, G.gy - 260]; } catch(e){ return null; } } try { const z = V46.ZI[at]; if(z && z.n) return [(z.n.x0 + z.n.x1)/2, (z.n.y0 + z.n.y1)/2]; } catch(e){} return v78sPt(at); }
function v78sDist(pt){ const me = v70sMe(); if(!me || !pt) return 1e9; const p = v46Pos(me); return Math.hypot(p[0] - pt[0], p[1] - pt[1]); }
function v78sGuide(quiet){
  const x = v78sNext(); if(!x){ if(!quiet) v78sToast('🌈 Em đã hoàn thành cả 6 chương!'); return false; }
  const pt = v78sPt(x.L.at); if(!pt || !v70sMe()){ if(!quiet) v78sToast('⭐ ' + v78sLabel(x) + ': ' + x.L.n); return false; }
  try { const o = v46ToOld(pt[0], pt[1]); v32Nav(o[0], o[1], '⭐ ' + v78sLabel(x), false); if(!quiet) v78sToast(`👣 Đi theo dấu chân tới ${v78sPlaceName(x.L.at)} — ${v78sLabel(x)}`); return true; } catch(e){ return false; }
}
function v78sPlaceName(at){ return at === 'tower81' ? 'Tháp Rubik 81' : v70sPlace(at); }
function v78sClearGuide(){ try { if(typeof GUIDE !== 'undefined' && GUIDE && String(GUIDE.name || '').startsWith('⭐')){ GUIDE = null; V32.nav = null; } } catch(e){} }

// ---------- camera: lia tới điểm, giữ trong lúc thoại, rồi trả về nhân vật ----------
const v78sEase = u => u < .5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2;
function v78sCamGo(pt){
  if(!pt || typeof cam === 'undefined') return; const from = V78S.cam ? V78S.cam.cur : [cam.x, cam.y], T = performance.now();
  const C = V78S.cam = {from, to:pt, T, cur:from.slice(), dur:1100, back:false}; followCam = false;
  const step = now => {
    if(V78S.cam !== C) return; if(followCam && !C.back){ V78S.cam = null; return; }
    const u = Math.min(1, (now - C.T)/C.dur), e = v78sEase(u), to = C.back ? v78sMeCam() : C.to;
    C.cur = [C.from[0] + (to[0] - C.from[0])*e, C.from[1] + (to[1] - C.from[1])*e]; cam.x = C.cur[0]; cam.y = C.cur[1];
    if(C.back && u >= 1){ V78S.cam = null; followCam = true; return; } requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function v78sMeCam(){ const me = v70sMe(); try { return me ? v46CamT(me) : [cam.x, cam.y]; } catch(e){ return [cam.x, cam.y]; } }
function v78sCamBack(){ const C = V78S.cam; if(!C){ return; } C.from = C.cur.slice(); C.T = performance.now(); C.dur = 900; C.back = true; }

// ---------- cảnh phim: chuỗi lời thoại / lựa chọn / lia camera; ⏭ Bỏ qua = bỏ cả cảnh ----------
function v78sScene(steps, done){
  V70S.busy = true; v78sUiSync(); let i = 0, over = false; V78S.skip = false;
  const fin = () => { if(over) return; over = true; try { v70sHide(); } catch(e){} V70S.busy = false; v78sCamBack(); v78sUiSync(); try { if(done) done(); } catch(e){ console.warn('v78s scene', e); } v78sUndefer(); };
  const step = () => {
    if(over) return; if(i >= steps.length){ fin(); return; } const st = steps[i];
    if(Array.isArray(st)){ const run = []; while(i < steps.length && Array.isArray(steps[i])) run.push(steps[i++]); v70sLines(run, step); v78sSkipAll(fin); return; }
    i++;
    if(st.pan){ v78sCamGo(v78sZonePt(st.pan)); step(); return; }
    if(st.ask){ v70sChoice(st.ask, st.q, st.o.map(o => o[0]), k => { if(st.key) V78S.pick[st.key] = k; const r = st.o[k][1] || []; if(r.length){ v70sLines(r, step); v78sSkipAll(fin); } else step(); }); return; }
    step();
  };
  step();
}
function v78sUndefer(){ if(!V78S.defer || V78S.deferT) return; V78S.deferT = setInterval(() => { const a = V78S.defer; if(!a){ clearInterval(V78S.deferT); V78S.deferT = 0; return; } if(V70S.busy || (V78S.ui.card && !V78S.ui.card.hidden) || (V78S.ui.map && !V78S.ui.map.hidden)) return; clearInterval(V78S.deferT); V78S.deferT = 0; V78S.defer = null; try { v70eOpen.apply(null, a); } catch(e){} }, 1000); }
function v78sSkipAll(fin){
  const d = V70S.ui.dlg; if(!d) return; const sk = d.querySelector('.v70sFt .v70sSk'), box = d.querySelector('.v70sBox'); if(!sk) return;
  sk.textContent = '⏭ Bỏ qua';
  sk.onclick = e => { e.stopPropagation(); V78S.skip = true; if(V70S.typing) V70S.typing(); if(box) box.onclick = null; V70S.adv = null; fin(); };
}

// ---------- bản dự phòng (chưa có v78lStart): 2–3 câu đố trong khung thoại, chấm sao theo số lần chọn sai ----------
function v78sFallback(x){
  return new Promise(res => {
    const t0 = performance.now(), list = x.L.q || []; let miss = 0; V70S.busy = true; v78sUiSync();
    const who = x.L.boss ? 'thay' : (['ha', 'bo', 'tun', 'rubi'])[x.k % 4];
    const end = () => { v70sHide(); V70S.busy = false; v78sUiSync(); res({ok:true, stars:miss === 0 ? 3 : miss === 1 ? 2 : 1, timeMs:Math.round(performance.now() - t0), fallback:true}); };
    const ask = i => {
      if(i >= list.length){ end(); return; } const Q = list[i];
      const head = (x.L.boss ? '🧠 ' : '🎯 ') + (list.length > 1 ? `Câu ${i + 1}/${list.length}: ` : '');
      v70sChoice(who, head + Q.q, Q.a.map((t, j) => String.fromCharCode(65 + j) + '. ' + t), () => {}, (b, j, o) => {
        if(o.dataset.done) return false;
        if(j !== Q.k){ miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); v78sSfx('wrong', 300); v70sWhy(o, '💡 Gần đúng rồi — đọc kỹ lại đề nhé!'); return false; }
        o.dataset.done = 1; b.classList.add('ok'); v78sSfx('right', 1046); v70sWhy(o, '✅ ' + Q.why);
        const nx = document.createElement('button'); nx.type = 'button'; nx.className = 'v70sSk'; nx.textContent = i + 1 < list.length ? '▶ Câu tiếp' : '▶ Xong màn';
        nx.style.cssText = 'grid-column:1/-1;min-height:52px;font-size:17px'; nx.onclick = e => { e.stopPropagation(); ask(i + 1); }; o.parentNode.appendChild(nx); return false;
      });
    };
    ask(0);
  });
}

// ---------- chơi một màn ----------
function v78sPlay(id){
  const x = v78sLevel(id); if(!x) return; const s = v78sSt();
  if(typeof PROF === 'undefined' || !PROF){ v78sToast('⭐ Đăng nhập để bắt đầu cốt truyện nhé!'); return; }
  if(!v78sLvOpen(id)){ v78sToast('🔒 Hoàn thành màn trước để mở màn này nhé!'); return; }
  if(V70S.busy || (V78S.ui.card && !V78S.ui.card.hidden)){ v78sToast('⏳ Đợi xong đoạn hội thoại đã nhé!'); return; }
  v78sMapClose(); if(V78S.afterFree) V78S.afterFree.length = 0; try { if(typeof v70eClose === 'function') v70eClose(); } catch(e){} s.last = id; if(!s.on || !s.intro){ s.on = 1; s.intro = 1; } v78sSave(); v78sClearGuide();
  v78sMusic(x.C.id);
  if(!s.seen.includes('o' + x.C.id)){ v78sChapterCard(x.C, false, () => v78sRunWhenFree(() => v78sScene(x.C.open, () => { if(!s.seen.includes('o' + x.C.id)) s.seen.push('o' + x.C.id); v78sSave(); v78sPlay(id); }))); return; }
  v78sScene(V78S.skip ? [] : (x.L.pre || []), () => v78sTrans(x.L.boss ? 'boss' : 'level', () => v78sRunLevel(x)));
}
function v78sRunLevel(x){
  let fired = false; const after = r => { if(fired) return; fired = true; v78sAfter(x, r || {ok:false}); };
  const fb = () => v78sFallback(x).then(after);
  if(typeof v78lStart === 'function'){
    try { Promise.resolve(v78lStart(x.L.id, {chapter:x.C.id, chapterIndex:x.ci + 1, level:x.k + 1, boss:!!x.L.boss, name:x.L.n, col:x.C.col})).then(after, e => { console.warn('v78lStart', e); fb(); }); }
    catch(e){ console.warn('v78lStart', e); fb(); }
  } else fb();
}
function v78sAfter(x, r){
  const s = v78sSt(); v78sMusic(null);
  if(!r.ok){ v78sToast('💪 Chưa qua màn — em thử lại bất cứ lúc nào nhé!'); v78sUiSync(); return; }
  const stars = Math.max(1, Math.min(3, Math.round(+r.stars || 1))), id = x.L.id, first = !s.lv[id], better = stars > (s.lv[id] || 0);
  if(better) s.lv[id] = stars; v78sSave();
  v78sEmit({type:'level', id, stars, chapter:x.C.id, first, timeMs:r.timeMs || 0});
  if(first){ try { reward(x.L.boss ? 60 : 30, 0, 'Cốt truyện: ' + x.L.n, true); } catch(e){} }
  v78sSfx('star'); v78sToast(`${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)} ${v78sLabel(x)} hoàn thành!${better && !first ? ' · Kỷ lục mới' : ''}`);
  try { if(typeof trackRender === 'function') trackRender(); } catch(e){}
  if(x.L.boss && !s.ch.includes(x.C.id)){ v78sChapterDone(x.C); return; }
  const nx = v78sNext();
  v78sScene(first ? (x.L.win || []) : [], () => { v78sUiSync(); if(nx && first){ v78sToast(`➡️ Tiếp theo: ${v78sLabel(nx)} · ${v78sShort(nx.L)}`); setTimeout(() => v78sGuide(true), 500); } });
}
function v78sChapterDone(C){
  const s = v78sSt(); if(!s.ch.includes(C.id)) s.ch.push(C.id); v78sSave();
  v78sEmit({type:'chapter', id:C.id, stars:v78sChStars(C)});
  V78S.fade[C.id] = performance.now() + 1100;    // trả màu bắt đầu khi camera tới nơi
  v78sSfx('restore'); v78sMusic(C.id);
  v78sScene(C.end, () => {
    v78sMusic(null); try { cheerSfx(); } catch(e){}
    v78sToast(`${C.ic} Mặt ${C.face} đã về! Vùng ${C.name} có lại màu · ${v78sChStars(C)}/12 ⭐`);
    const i = V78S_CH.indexOf(C), N = V78S_CH[i + 1];
    setTimeout(() => v78sRunWhenFree(() => { if(N) v78sChapterCard(N, true, () => { v78sUiSync(); v78sGuide(true); }); else v78sChapterCard({fin:1, ic:'🌈', name:'Khối Rubik Ánh Sáng rực rỡ!', col:'#ffd23f'}, false, () => v78sUiSync()); }), 700);
  });
}

// ---------- mở đầu (lần đầu vào game) ----------
function v78sPrologue(){
  const s = v78sSt(); s.intro = 1; v78sSave();
  const steps = V78S_PRO.map(st => st.ask ? Object.assign({key:'join'}, st) : st);
  v78sChapterCard({pro:1, ic:'🧊', name:'Sáu Mặt Màu', col:'#ffd23f'}, false, () => v78sRunWhenFree(() => v78sScene(steps, () => {
    const yes = V78S.pick.join !== 1 && !V78S.skip; s.on = yes || V78S.skip ? 1 : 0; v78sSave(); v78sUiSync();
    if(s.on){ v78sToast('⭐ Nhiệm vụ chính: ' + v78sLabel(v78sNext()) + ' · ' + v78sNext().L.n); setTimeout(() => v78sGuide(false), 600); }
  })));
}

function v78sUiBlocked(allowStoryMap){
  if(typeof openModal !== 'undefined' && openModal) return true;
  if(!allowStoryMap && V78S.ui.map && !V78S.ui.map.hidden) return true;
  if(typeof V32 !== 'undefined' && (V32.mapOpen || V32.menuOpen)) return true;
  try {
    if(document.querySelector('.modal:not([hidden]), #v32Map:not([hidden]), #v32Menu:not([hidden]), #v78lOv:not([hidden]), #v78fTitle, #v75uPanel:not([hidden]), #v75uLay:not([hidden]), #v40Coach:not([hidden]), #v70ePanel:not([hidden]), #v67lPanel:not([hidden]), #v66tPanel:not([hidden]), #v48mEd:not([hidden]), #v51aPan:not([hidden]), #v51tPan:not([hidden]), #v52wdev:not([hidden]), #v52wsPan:not([hidden])')) return true;
  } catch(e){}
  return false;
}
function v78sRunWhenFree(fn){
  if(typeof fn !== 'function') return;
  if(!v78sUiBlocked(false) && !V70S.busy && !(V78S.ui.card && !V78S.ui.card.hidden)){ fn(); return; }
  (V78S.afterFree = V78S.afterFree || []).push(fn);
}
function v78sFree(){
  if(!v70sFree() || (V78S.ui.map && !V78S.ui.map.hidden) || (V78S.ui.card && !V78S.ui.card.hidden)) return false;
  try { if(typeof V70E !== 'undefined' && V70E.panel && !V70E.panel.hidden) return false; } catch(e){}
  return true;
}
// ---------- nhịp 250 ms: mở đầu, nút "chơi màn" khi tới nơi, bệ đá dưới Tháp Rubik 81 ----------
function v78sTick(){
  if(typeof PROF === 'undefined' || !PROF){ v78sAct(null); return; }
  if(V78S.lastName !== PROF.name){ V78S.lastName = PROF.name; V78S.t0 = performance.now(); V78S.gems = null; v78sUiSync(); }
  if(V78S.ui.card && !V78S.ui.card.hidden && v78sUiBlocked(false) && typeof V78S.cardDismiss === 'function') V78S.cardDismiss();
  const s = v78sSt(), me = v70sMe(); if(!me){ v78sAct(null); return; }
  const free = v78sFree();
  if(free && V78S.afterFree && V78S.afterFree.length){ const fn = V78S.afterFree.shift(); try { fn(); } catch(e){ console.warn('v78s defer', e); } return; }
  if(!s.intro){ if(free && performance.now() - V78S.t0 > 6000) v78sPrologue(); return; }
  if(!free){ v78sAct(null); return; }
  const acts = [], x = s.on ? v78sNext() : null;
  if(x && v78sDist(v78sPt(x.L.at)) < 170){ acts.push({k:'L' + x.L.id, t:`▶ ${v78sLabel(x)}: ${v78sShort(x.L)}`, col:x.C.col, f:() => v78sPlay(x.L.id)}); if(String((typeof GUIDE !== 'undefined' && GUIDE && GUIDE.name) || '').startsWith('⭐')) v78sClearGuide(); }
  if(v78sDist(v78sTowerPt()) < 150) acts.push({k:'map', t:'🗺️ Bệ đá Ánh Sáng · Bản đồ chương', col:'#ffd23f', f:() => v78sMap()});
  v78sAct(acts.length ? acts : null);
}

// ---------- vùng chưa giải: phủ xám nhẹ · vừa giải: trả màu + vòng sáng · bệ đá 6 viên ngọc dưới tháp ----------
function v78sFogSpr(){
  if(V78S.fog) return V78S.fog; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(205,210,222,.55)'); gr.addColorStop(.6, 'rgba(190,196,210,.22)'); gr.addColorStop(1, 'rgba(190,196,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return V78S.fog = c;
}
function v78sDrawGray(VBn){
  const s = v78sSt(); if(!s.intro || !s.on || typeof V46 === 'undefined' || !V46.on || V46.sky) return;
  const now = performance.now(), phone = document.body.classList.contains('v32phone'), t = now/1000;
  for(const C of V78S_CH){
    const fT = V78S.fade[C.id], done = s.ch.includes(C.id); if(done && !fT) continue;
    let a = 1; if(fT){ const u = (now - fT)/2600; if(u >= 1.25){ delete V78S.fade[C.id]; continue; } a = Math.max(0, 1 - Math.max(0, u)); }
    for(const id of C.zones){
      const z = V46.ZI[id]; if(!z || !z.n) continue; const n = z.n, pad = 70, x0 = n.x0 - pad, y0 = n.y0 - pad, x1 = n.x1 + pad, y1 = n.y1 + pad;
      if(x1 < VBn.x0 || x0 > VBn.x1 || y1 < VBn.y0 || y0 > VBn.y1) continue;
      if(a > 0){
        ctx.save();
        const q = pad*.5, qx0 = n.x0 - q, qy0 = n.y0 - q, qw = n.x1 - n.x0 + 2*q, qh = n.y1 - n.y0 + 2*q;
        ctx.globalAlpha = a*.68; ctx.fillStyle = phone ? 'rgba(120,126,140,.46)' : 'rgba(116,122,138,.44)'; ctx.fillRect(qx0, qy0, qw, qh);
        const fog = v78sFogSpr(), w = Math.min(520, (x1 - x0)*.7); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a*.75;
        const fx = x0 + (x1 - x0)*.5 + Math.sin(t*.21 + n.x0)*60, fy = y0 + (y1 - y0)*.5 + Math.cos(t*.17)*30;
        ctx.drawImage(fog, fx - w/2, fy - w*.31, w, w*.62);
        ctx.restore();
      }
    }
    if(fT && now > fT){                                                     // vòng sáng màu chương lan ra từ giữa vùng
      const pt = v78sZonePt(C.zone), u = (now - fT)/2600; if(pt && u < 1.2){ ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = C.col;
        for(let k = 0; k < 3; k++){ const v = u - k*.12; if(v <= 0) continue; ctx.globalAlpha = Math.max(0, .55*(1 - v)); ctx.lineWidth = 18*(1 - v) + 3; ctx.beginPath(); ctx.ellipse(pt[0], pt[1], 60 + v*900, 30 + v*450, 0, 0, Math.PI*2); ctx.stroke(); }
        ctx.restore(); }
    }
  }
}
function v78sDrawStone(VBn, post){
  const pt = v78sTowerPt(); if(!pt || typeof V46 === 'undefined' || !V46.on || V46.sky) return; const [x, y] = pt;
  if(x + 60 < VBn.x0 || x - 60 > VBn.x1 || y + 30 < VBn.y0 || y - 90 > VBn.y1) return;
  const s = v78sSt(), t = performance.now()/1000, nx = v78sNext();
  if(post){ v78sGems(x, y, s, t, nx); return; }
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 46, 12, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#7d7f88'; ctx.fillRect(x - 42, y - 16, 84, 18); ctx.fillStyle = '#9a9ca6'; ctx.fillRect(x - 42, y - 18, 84, 4);
  ctx.fillStyle = '#8b8d97'; ctx.fillRect(x - 30, y - 62, 60, 46); ctx.fillStyle = '#a9abb5'; ctx.fillRect(x - 30, y - 64, 60, 5); ctx.fillStyle = '#5f616b'; ctx.fillRect(x - 30, y - 18, 60, 3);
  ctx.restore();
}
function v78sGems(x, y, s, t, nx){                                          // ngọc vẽ SAU lớp sáng → sáng rõ cả ban đêm / mùa đông
  ctx.save();
  V78S_CH.forEach((C, i) => { const gx = x - 24 + (i % 3)*17, gy = y - 54 + Math.floor(i/3)*17, on = s.ch.includes(C.id);
    ctx.fillStyle = '#2b2d36'; ctx.fillRect(gx - 1, gy - 1, 15, 15); ctx.fillStyle = on ? C.col : '#5a5d68'; ctx.fillRect(gx, gy, 13, 13);
    if(on){ ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(gx + 2, gy + 2, 4, 3); } });
  if(s.intro && nx){ const pl = .5 + .5*Math.sin(t*3); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22 + .25*pl; ctx.fillStyle = nx.C.col; ctx.beginPath(); ctx.ellipse(x, y - 40, 44 + pl*6, 34 + pl*5, 0, 0, Math.PI*2); ctx.fill(); }
  ctx.restore();
}

// ---------- bọc hàm cũ ----------
function v78sV70Ok(){ if(typeof PROF === 'undefined' || !PROF) return true; const o = v70sSt(); return !v78sOn() && !!v78sSt().intro && !!o.intro && !o.fin; }
function v78sWrap(){
  if(typeof v46Lighting === 'function'){ const L0 = v46Lighting; v46Lighting = function(VBn){
    try { if(!(typeof FEED !== 'undefined' && FEED)) v78sDrawStone(VBn); } catch(e){ if(!V78S.e1){ V78S.e1 = 1; console.warn('v78s stone', e); } }
    const r = L0.apply(this, arguments);
    try { if(!(typeof FEED !== 'undefined' && FEED)){ v78sDrawGray(VBn); v78sDrawStone(VBn, true); } } catch(e){ if(!V78S.e2){ V78S.e2 = 1; console.warn('v78s gray', e); } }
    return r; }; }
  // hành trình cũ v70s (Rubi) tạm dừng khi cốt truyện v78 đang chạy, và không tự mở cho người chơi mới
  if(typeof v70sTick === 'function'){ const t0 = v70sTick; v70sTick = function(){ if(!v78sV70Ok()) return; return t0.apply(this, arguments); }; }
  if(typeof v70sUi === 'function'){ const u0 = v70sUi; v70sUi = function(){ if(!v78sV70Ok()){ v78sPill(); return; } return u0.apply(this, arguments); }; }
  // bảng Lễ hội/Điểm danh tự bật giữa cảnh phim → hoãn tới khi cảnh xong
  if(typeof v70eOpen === 'function'){ const o0 = v70eOpen; v70eOpen = function(){ if(V70S.busy || (V78S.ui.card && !V78S.ui.card.hidden) || (V78S.ui.map && !V78S.ui.map.hidden)){ V78S.defer = [...arguments]; return; } return o0.apply(this, arguments); }; }
  if(typeof trackRender === 'function'){ const r0 = trackRender; trackRender = function(){ const r = r0.apply(this, arguments); try { v78sTrack(); } catch(e){} return r; }; }
  if(typeof v32Items === 'function'){ const mi = v32Items; v32Items = function(){ const L = mi(); L.push({ic:'map', en:'Story chapters', vi:'🗺️ Bản đồ chương', grp:'world', f:() => v78sMap()}); return L; }; }
}
function v78sInit(){
  if(V78S.ready) return; V78S.ready = true; V78S.t0 = performance.now();
  v78sUiInit(); v78sWrap(); window.v78sOpenMap = v78sMap; window.v78sPlay = v78sPlay;
  setInterval(() => { try { v78sTick(); } catch(e){ console.warn('v78s tick', e); } }, 250);
}
