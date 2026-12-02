// ================= v78r · TIẾN TRÌNH & SƯU TẬP 2/3: lõi — lưu, nghe v78:progress, thưởng ×φ, năng lực, chỗ bí mật trên đảo, tình bạn, thành tựu =================
// Lưu: PROF.v78r (khách: localStorage truong-v78r-guest). Thử trên localhost: __dbg("v78rGrant('chapter', 3)"), __dbg("v78rGrant('upto', 6)"),
// __dbg("v78rGrant('level', 'c2-1', 3)"), __dbg("v78rTp('red')") (đưa nhân vật tới chỗ bí mật).
const V78R = {on:false, G:null, Gs:null, btn:'', run:null, hintT:{}, q:[], popOn:false, hopT:0, plT:0, panel:null, tab:'dex', cat:'all', sel:''};

// ---------- 1. lưu ----------
function v78rDef(){ return {lv:{}, ch:{}, dex:{}, fr:{}, sec:{}, nut:{on:0, got:{}}, dashOff:0}; }
const v78rLogged = () => typeof PROF !== 'undefined' && !!PROF;
function v78rS(){
  let s;
  if(v78rLogged()){ if(!PROF.v78r) PROF.v78r = v78rDef(); s = PROF.v78r; }
  else { if(!V78R.Gs){ let g = null; try { g = JSON.parse(localStorage.getItem('truong-v78r-guest') || 'null'); } catch(e){} V78R.Gs = Object.assign(v78rDef(), g || {}); } s = V78R.Gs; }
  const D = v78rDef(); for(const k in D) if(s[k] == null) s[k] = D[k];
  return s;
}
function v78rSave(){ try { if(v78rLogged()) saveProfile(); else localStorage.setItem('truong-v78r-guest', JSON.stringify(v78rS())); } catch(e){} try { if(typeof v70eCheck === 'function') v70eCheck(); } catch(e){} }
const v78rDay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const v78rHas = i => !!v78rS().ch[i + 1];                    // năng lực i (0…5) mở khi xong chương i+1
const v78rChN = id => { if(typeof id === 'number') return id; const m = /(\d+)/.exec(String(id || '')); return m ? +m[1] : 0; };
const v78rMul = c => Math.pow(V78R_PHI, Math.max(0, c - 1));

// ---------- 2. sổ sưu tập ----------
const v78rDexE = id => V78R_DEX.find(e => e.id === id);
function v78rDex(id, quiet){
  const s = v78rS(), e = v78rDexE(id); if(!e || s.dex[id]) return false;
  s.dex[id] = v78rDay(); if(!quiet) v78rNote(`📒 Sổ sưu tập: ${e.ic} ${e.n}`); v78rSaveSoon(); return true;
}
function v78rSaveSoon(){ clearTimeout(V78R.svT); V78R.svT = setTimeout(v78rSave, 800); }
function v78rDexPct(){ const s = v78rS(); return Math.round(Object.keys(s.dex).filter(k => v78rDexE(k)).length/V78R_DEX.length*100); }
function v78rNote(t){ try { toast(t); } catch(e){} try { blipSfx(988); } catch(e){} }

// ---------- 3. nghe tiến độ cốt truyện / màn chơi ----------
function v78rOnProgress(d){
  if(!d) return;
  try { if(d.type === 'level') v78rLevel(String(d.id || ''), +d.stars || 0, d.first); else if(d.type === 'chapter') v78rChapter(v78rChN(d.id)); } catch(e){ console.warn('v78r progress', e); }
}
// màn chơi: lần đầu qua màn + mỗi sao mới (so với kỷ lục cũ) đều có thưởng, nhân φ theo chương
function v78rLevel(id, stars, first0){
  const c = v78rChN(id); if(c < 1 || c > 6) return; const s = v78rS(), first = !(id in s.lv) && first0 !== false, old = s.lv[id] || 0; stars = Math.max(0, Math.min(3, Math.round(stars)));
  if(!first && stars <= old) return; s.lv[id] = Math.max(old, stars);
  const gain = Math.max(0, stars - old), k = v78rMul(c), exp = Math.round(((first ? 10 : 0) + 12*gain)*k), money = Math.round(((first ? 3 : 0) + 3*gain)*k);
  try { if(exp || money) reward(exp, money, `Màn ${id}${gain ? ' · ' + stars + ' sao' : ''}`); } catch(e){}
  if(first && v78rDexE(id)) setTimeout(() => v78rDex(id), 900);
  v78rSave();
}
// chương: mở năng lực + kỷ vật + mặt Rubik + tim bạn đồng hành
function v78rChapter(n){
  if(n < 1 || n > 6) return; const s = v78rS(); if(s.ch[n]) return;
  s.ch[n] = v78rDay(); v78rDex('k' + n, true); v78rDex('r' + n, true);
  const k = v78rMul(n); try { reward(Math.round(60*k), Math.round(25*k), `Hoàn thành Chương ${n} · ${V78R_CNAME[n - 1]}`); } catch(e){}
  const F = V78R_FR.find(f => f.ch === n); if(F) v78rHeart(F.id, 2, true); v78rHeart('ha', 1, true);
  if(n === 6){ v78rDex('k7', true); v78rHeart('bong', 1, true); }
  v78rSave();
  setTimeout(() => { try { v78rAbPop(n - 1); } catch(e){} }, 1200);
}
// tải lại game: đồng bộ với tiến độ cốt truyện v78s (PROF.v78s, v78sDoneCh) — mở năng lực, ghi sổ, KHÔNG thưởng lặp
function v78rSync(){
  if(!v78rLogged()) return; const s = v78rS(), V = PROF.v78s; let ch = 0;
  try { if(V && V.lv) Object.keys(V.lv).forEach(id => { const c = v78rChN(id), st = +V.lv[id] || 0; if(c < 1 || c > 6) return; if(!(id in s.lv) || st > s.lv[id]){ s.lv[id] = Math.max(s.lv[id] || 0, st); v78rDex(id, true); ch = 1; } }); } catch(e){}
  if(typeof v78sDoneCh === 'function') for(let n = 1; n <= 6; n++){ let d = false; try { d = !!v78sDoneCh('c' + n); } catch(e){} if(d && !s.ch[n]){ s.ch[n] = v78rDay(); v78rDex('k' + n, true); v78rDex('r' + n, true); if(n === 6) v78rDex('k7', true); ch = 1; } }
  if(ch) v78rSaveSoon();
}
// hàm thử (localhost qua __dbg) — phát đúng sự kiện như cốt truyện thật
function v78rGrant(type, id, stars){
  const fire = d => window.dispatchEvent(new CustomEvent('v78:progress', {detail:d}));
  if(type === 'upto'){ for(let i = 1; i <= Math.min(6, +id || 0); i++){ ['1', '2', '3', 'boss'].forEach(l => fire({type:'level', id:`c${i}-${l}`, stars:stars == null ? 3 : stars})); fire({type:'chapter', id:i}); } return 'ok'; }
  fire(type === 'level' ? {type, id, stars:stars == null ? 3 : stars} : {type:'chapter', id}); return 'ok';
}

// ---------- 4. tình bạn ----------
function v78rFr(id){ const s = v78rS(); if(!s.fr[id]) s.fr[id] = {h:0, t:'', g:'', m:0}; return s.fr[id]; }
function v78rHeart(id, n, quiet){
  const F = V78R_FR.find(f => f.id === id); if(!F) return; const f = v78rFr(id), h0 = f.h; f.h = Math.min(10, f.h + n);
  if(f.h > h0 && !quiet) try { floatText(`💞 +${f.h - h0} ${F.n}`, '#ff8fb1'); } catch(e){}
  while(f.m < V78R_MILE.length && f.h >= V78R_MILE[f.m]){ const m = f.m; f.m++; V78R.q.push({fr:id, m}); }
  v78rSaveSoon(); setTimeout(v78rQueue, quiet ? 2600 : 500);
}
const v78rFrOk = F => F.id !== 'bong' || v78rHas(5);
function v78rTalk(id){
  const F = V78R_FR.find(f => f.id === id), f = v78rFr(id), d = v78rDay(); if(!F) return;
  const line = F.talk[Math.floor(Math.random()*F.talk.length)];
  if(f.t === d){ v78rPop({ic:F.ic, h:F.n, t:`“${line}”`, s:'Hôm nay hai bạn đã trò chuyện rồi. Mai gặp lại nhé!'}); return; }
  f.t = d; v78rPop({ic:F.ic, h:F.n, t:`“${line}”`, s:'💞 +1 tim tình bạn'}); v78rHeart(id, 1);
}
const V78R_GIFT = 8;   // $ một món quà nhỏ (hoa, bánh) — tiền trong game
function v78rGift(id){
  const F = V78R_FR.find(f => f.id === id), f = v78rFr(id), d = v78rDay(); if(!F) return 'Không có bạn này.';
  if(!v78rLogged()) return 'Đăng nhập để tặng quà cho bạn nhé!';
  if(f.g === d) return `Hôm nay em đã tặng quà cho ${F.n} rồi. Mai tặng tiếp nhé!`;
  if((PROF.money || 0) < V78R_GIFT) return `Cần $${V78R_GIFT} tiền game để mua quà. Làm việc nhận lương nhé!`;
  PROF.money -= V78R_GIFT; f.g = d; try { renderProfHud(); } catch(e){} try { cheerSfx(); } catch(e){}
  v78rHeart(id, 2); return '';
}
function v78rQueue(){
  if(V78R.popOn || !V78R.q.length) return; const o = V78R.q.shift(), F = V78R_FR.find(f => f.id === o.fr); if(!F) return v78rQueue();
  const k = Math.pow(V78R_PHI, 2*o.m), exp = Math.round(20*k), money = Math.round(10*k);
  v78rPop({ic:F.ic, h:`${F.n} · ${V78R_MILE[o.m]} tim 💞`, t:`“${F.m[o.m]}”`, s:`🎁 Quà của ${F.n}: +${exp} EXP, +$${money}`, onOk:() => { try { reward(exp, money, `Quà tình bạn của ${F.n}`); } catch(e){} }});
}

// ---------- 5. hình học chỗ bí mật (toạ độ đảo mới) ----------
function v78rGeo(){
  const g = v46Gate(), key = g[0] + ',' + g[1]; if(V78R.G && V78R.G.key === key) return V78R.G;
  const P = (dx, dy) => [g[0] + dx, g[1] + dy], S = V78R_SEC, G = {key, g};
  G.mist = P(S.mist.dx, S.mist.dy);
  G.bA = P(S.wind.b[0], S.wind.b[1]); G.bB = P(S.wind.b[2], S.wind.b[3]);
  const box = (o) => { const c = P(o.dx, o.dy); return {c, x0:c[0] - o.w/2, x1:c[0] + o.w/2, y0:c[1] - o.h/2, y1:c[1] + o.h/2}; };
  G.fence = box(S.fence); G.red = box(S.red); G.door = G.red.c[0];
  G.lag = P(S.lagoon.dx, S.lagoon.dy);
  G.ani = V78R_ANI.map(a => ({a, p:P(a.dx, a.dy)})); G.nuts = V78R_NUT.map(q => P(q[0], q[1]));
  V78R.G = G; return G;
}
const v78rD = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const v78rIn = (B, x, y) => x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1;
// mặt hồ là hình elip (dẹt 0,62 như lúc vẽ)
const v78rLagD = (x, y) => { const G = v78rGeo(); return Math.hypot(x - G.lag[0], (y - G.lag[1])/.62); };
function v78rWater(x, y){ const d = v78rLagD(x, y); return d < V78R_SEC.lagoon.r && d > V78R_SEC.lagoon.ri; }
// điểm đến của từng chỗ bí mật (để chỉ đường)
function v78rSecPos(k){ const G = v78rGeo(); return k === 'mist' ? G.mist : k === 'wind' ? G.bA : k === 'fence' ? [G.fence.c[0], G.fence.y1 + 50] : k === 'red' ? [G.door, G.red.y1 + 50] : k === 'wild' ? G.ani[0].p : [G.lag[0], G.lag[1] + Math.round(V78R_SEC.lagoon.r*.62) + 40]; }
function v78rNav(k){ const p = v78rSecPos(k), S = V78R_SEC[k]; try { v32Nav(p[0] + V46E, p[1], S.n, true); toast(`🧭 Đang dẫn đường tới ${S.ic} ${S.n}`); } catch(e){ toast(`${S.ic} ${S.n} ở trên đảo, em tự tìm nhé!`); } }
function v78rTp(k){ const p = v78rSecPos(k); PLAYER.x = p[0] + V46E; PLAYER.y = p[1]; PLAYER._z = null; PLAYER.v46t = null; PLAYER.path = null; cam.x = p[0]; cam.y = p[1]; try { clampCam(); } catch(e){} return k; }

// mở chỗ bí mật → 1 ô Rubik + thưởng
function v78rSecret(k, extra){
  const s = v78rS(); if(s.sec[k]) return; s.sec[k] = v78rDay(); v78rDex('s-' + k, true); if(extra) v78rDex(extra, true);
  const S = V78R_SEC[k], c = S.ab + 1, mul = v78rMul(c);
  try { cheerSfx(); } catch(e){}
  v78rPop({ic:'🧩', h:`Tìm thấy chỗ bí mật!`, t:`${S.n}: em nhận được một ô Rubik bí mật ${['⬜', '🟨', '🟧', '🟥', '🟩', '🟦'][S.ab]}${extra ? ' và ' + v78rDexE(extra).ic + ' ' + v78rDexE(extra).n : ''}.`, s:`+${Math.round(30*mul)} EXP, +$${Math.round(12*mul)} · xem trong 📒 Sổ sưu tập`,
    onOk:() => { try { reward(Math.round(30*mul), Math.round(12*mul), `Chỗ bí mật: ${S.n}`); } catch(e){} }});
  v78rSave();
}
function v78rHint(k, t){ const n = performance.now(); if(n - (V78R.hintT[k] || -1e9) < 20000) return; V78R.hintT[k] = n; try { toast(t); } catch(e){} }

// ---------- 6. mỗi 250 ms: khám phá, muông thú, chuông gió, nút bấm ----------
function v78rTick(){
  const P = typeof PLAYER !== 'undefined' ? PLAYER : null;
  if(!P || !P.visible || !V46.on || V46.sky || (V78R.panel && !V78R.panel.hidden) || V78R.popOn || (typeof V53C !== 'undefined' && V53C.mode)){ v78rBtn(null); return; }
  const p = v46Pos(P), G = v78rGeo(), s = v78rS(), now = performance.now();
  // khu có sẵn → sổ
  try { const z = v46ZoneNew(p[0], p[1]); if(z && V78R_ZONE[z.id]) V78R_ZONE[z.id].forEach(id => v78rDex(id)); } catch(e){}
  if(now - V78R.plT > 5000){ V78R.plT = now; try { v78rSync(); } catch(e){} try { const pl = (PROF && PROF.v70e && PROF.v70e.pl) || {}; Object.keys(V78R_PLACE).forEach(k => { if(pl[k]) v78rDex(V78R_PLACE[k]); }); if(PROF && PROF.stats && PROF.stats.catches > 0) v78rDex('ca'); } catch(e){} }
  let btn = null;
  // chuông gió (năng lực Vàng): chạm chuông 1 rồi tới chuông 2 kịp giờ
  const foot = !P.mount && !P.cycling && !P.boat;
  if(V78R.run){ const R = V78R.run, el = (now - R.t0)/1000;
    if(v78rD(p, G.bB) < 48){ V78R.run = null; if(el <= R.lim) v78rSecret('wind'); else v78rHint('wind2', `🔔 ${el.toFixed(1)} giây, chưa kịp ${R.lim.toFixed(1)} giây! ${v78rHas(1) ? 'Chạy thẳng một mạch nhé.' : 'Cần năng lực ⚡ Bước Chân Nắng (Chương 2).'}`); }
    else if(el > R.lim + 1.5 || !foot || Math.abs(p[0] - G.bA[0]) > 260){ V78R.run = null; v78rHint('wind3', v78rHas(1) ? '🔔 Hết giờ! Chạm chuông 1 để thử lại.' : '🔔 Hết giờ! Chuông gió cần ⚡ Bước Chân Nắng (Chương 2).'); }
    else btn = ['run', `🔔 Chạy tới chuông 2! ${Math.max(0, R.lim - el).toFixed(1)} giây`]; }
  else if(foot && !s.sec.wind && v78rD(p, G.bA) < 46){
    let base = 150*((typeof V35 !== 'undefined' && V35.walk) || 1); try { base *= (V75U.S.play.spd || 1); } catch(e){}
    V78R.run = {t0:now, lim:v78rD(G.bA, G.bB)/(base*1.12)}; try { blipSfx(1320); } catch(e){} }
  // Thung lũng sương (Trắng)
  const dm = v78rD(p, G.mist);
  if(dm < V78R_SEC.mist.r){ if(v78rHas(0)){ if(dm < 42 && !s.sec.mist) v78rSecret('mist', 'nam'); } else v78rHint('mist', '🌫️ Sương xám dày quá, em chưa thấy gì… Cần 🔦 Đèn Ánh Sáng (Chương 1).'); }
  // vườn rào thấp, vườn cửa đỏ, cồn cát
  if(v78rIn(G.fence, p[0], p[1]) && v78rD(p, G.fence.c) < 40) v78rSecret('fence', 'co4');
  if(v78rIn(G.red, p[0], p[1]) && v78rD(p, G.red.c) < 40) v78rSecret('red', 'xuong');
  if(v78rLagD(p[0], p[1]) < 34) v78rSecret('lagoon');
  // hạt dẻ của Sóc
  if(s.nut.on && !s.sec.wild) G.nuts.forEach((q, i) => { if(!s.nut.got[i] && v78rD(p, q) < 40){ s.nut.got[i] = 1; try { blipSfx(1100 + i*120); floatText('🌰 +1', '#ffd23f'); } catch(e){} v78rSaveSoon();
    if(Object.keys(s.nut.got).length >= G.nuts.length) v78rHint('nut', '🌰 Đủ 3 hạt dẻ rồi! Mang về cho Bạn Sóc nhé.'); } });
  // muông thú
  if(!btn) for(const {a, p:q} of G.ani){ const d = v78rD(p, q); if(d < 150) v78rDex(a.id); if(d < 90){ btn = ['ani:' + a.id, `${a.ic} ${v78rHas(4) ? 'Nói chuyện với ' + a.n : a.n}`]; break; } }
  // bạn bè (NPC có sẵn)
  if(!btn) for(const F of V78R_FR){ if(F.npc === false) continue; const a = typeof A !== 'undefined' && A[F.id]; if(!a || !a.visible) continue;
    let q; try { q = v46Pos(a); } catch(e){ continue; } if(v78rD(p, q) < 80){ btn = ['fr:' + F.id, `💬 Trò chuyện với ${F.n}`]; break; } }
  v78rBtn(btn);
}
function v78rBtn(b){
  let el = document.getElementById('v78rGo'); const other = document.getElementById('v70eGo');
  if(b && other && !other.hidden) b = null;
  if(!el){ if(!b) return; el = document.createElement('button'); el.type = 'button'; el.id = 'v78rGo'; el.className = 'v53cEnter v78rGo'; el.onclick = () => v78rBtnGo(el._id); (document.getElementById('stage') || document.body).appendChild(el); }
  if(!b){ el.hidden = true; el._id = ''; return; }
  if(el._id !== b[0] || el._h !== b[1]){ el._id = b[0]; el._h = b[1]; el.textContent = b[1]; } el.hidden = false;
}
function v78rBtnGo(id){
  if(!id) return;
  if(id === 'run'){ V78R.run = null; toast('Đã dừng chạy. Chạm chuông 1 để thử lại.'); return; }
  if(id.indexOf('fr:') === 0) return v78rTalk(id.slice(3));
  if(id.indexOf('ani:') === 0){ const a = V78R_ANI.find(x => x.id === id.slice(4)); if(!a) return; v78rDex(a.id);
    if(!v78rHas(4)){ v78rPop({ic:a.ic, h:a.n, t:'“' + (a.id === 'soc' ? 'Chít chít, chít!' : a.id === 'cu' ? 'Cú… cú…' : a.id === 'tho' ? '(khụt khịt mũi)' : '(chớp chớp mắt)') + '”', s:'Em chưa hiểu tiếng muông thú. Hoàn thành Chương 5 để mở 🍃 Lời Của Lá nhé!'}); return; }
    if(a.id === 'soc') return v78rSoc(a);
    v78rPop({ic:a.ic, h:a.n, t:`“${a.hi}”`, s:`💡 ${a.tip}`}); }
}
function v78rSoc(a){
  const s = v78rS(), n = Object.keys(s.nut.got).length;
  if(s.sec.wild){ v78rPop({ic:a.ic, h:a.n, t:'“Cảm ơn em nhiều! Mùa đông này tớ no bụng rồi.”', s:`💡 ${a.tip}`}); return; }
  if(!s.nut.on){ s.nut.on = 1; v78rSaveSoon(); v78rPop({ic:a.ic, h:a.n, t:`“${a.hi}”`, s:'🌰 Nhiệm vụ phụ: tìm 3 hạt dẻ quanh đây.'}); return; }
  if(n < V78R_NUT.length){ v78rPop({ic:a.ic, h:a.n, t:`“Em tìm được ${n}/${V78R_NUT.length} hạt rồi. Cố lên!”`, s:'🌰 Hạt dẻ nằm rải rác trong bãi cỏ quanh tớ.'}); return; }
  v78rSecret('wild');
}

// ---------- 7. vẽ trên đảo ----------
const V78R_SPR = {};
function v78rSpr(ic){
  if(V78R_SPR[ic]) return V78R_SPR[ic]; const c = document.createElement('canvas'); c.width = c.height = 20; const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '15px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.fillText(ic, 10, 11); V78R_SPR[ic] = c; return c;
}
function v78rSprD(ic, x, y, sc){ const c = v78rSpr(ic), w = 20*sc; ctx.drawImage(c, Math.round(x - w/2), Math.round(y - w), w, w); }
function v78rTile(x, y, ab, t){ const c = V78R_COL[ab], b = RM.matches ? 0 : Math.sin(t*3)*2; y += b; rect('#1a1a1a', x - 8, y - 18, 16, 16); for(let i = 0; i < 3; i++) for(let j = 0; j < 3; j++) rect(c, x - 7 + i*5, y - 17 + j*5, 4, 4);
  if(!RM.matches && Math.floor(t*2) % 2) rect('#fff', x + 6, y - 22, 2, 2); }
function v78rVis(VBn, x, y, r){ return x + r > VBn.x0 && x - r < VBn.x1 && y + r > VBn.y0 && y - r < VBn.y1; }
function v78rGround(VBn){
  if(cam.z < .25) return; const G = v78rGeo(), s = v78rS(), t = realT;
  // chuông gió
  if(v78rVis(VBn, G.bA[0], (G.bA[1] + G.bB[1])/2, 360)){
    for(let y = G.bA[1] + 34; y < G.bB[1] - 26; y += 26) rect('rgba(224,162,26,.8)', G.bA[0] - 3, y, 6, 13);
    [G.bA, G.bB].forEach((q, i) => { const gl = RM.matches ? .5 : .4 + Math.sin(t*3 + i*2)*.15; ctx.fillStyle = `rgba(255,210,63,${gl})`; ctx.beginPath(); ctx.ellipse(q[0], q[1], 34, 13, 0, 0, Math.PI*2); ctx.fill();
      rect('#6d4c2f', q[0] - 3, q[1] - 66, 6, 66); rect('#4a3220', q[0] - 14, q[1] - 70, 28, 5); const sw = RM.matches ? 0 : Math.sin(t*4 + i)*3;
      rect('#b8860b', q[0] - 10 + sw, q[1] - 65, 20, 15); rect('#ffd23f', q[0] - 8 + sw, q[1] - 65, 16, 12); rect('#fff3b0', q[0] - 5 + sw, q[1] - 62, 3, 6); rect('#7a4a0a', q[0] - 2 + sw, q[1] - 50, 4, 4);
      rect('#2b1a10', q[0] - 7, q[1] - 84, 14, 11); rect('#fff', q[0] - 5, q[1] - 82, 10, 7); rect('#2b1a10', q[0] - 1, q[1] - 81, 2, 5); if(i) rect('#2b1a10', q[0] - 3, q[1] - 81, 2, 5); });
    if(!s.sec.wind) v78rTile(G.bB[0] + 22, G.bB[1], 1, t); }
  // vườn rào thấp (Cam)
  const F = G.fence; if(v78rVis(VBn, F.c[0], F.c[1], 160)){
    rect('#8d6e4f', F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0); rect('#7cb342', F.x0 + 6, F.y0 + 6, F.x1 - F.x0 - 12, F.y1 - F.y0 - 12);
    for(let x = F.x0 + 16; x < F.x1 - 10; x += 22) for(let y = F.y0 + 18; y < F.y1 - 10; y += 26) rect(['#ffd23f', '#ff8a2b', '#fff'][(x + y) % 3], x, y, 4, 4);
    const post = (x, y) => { rect('#fff8e1', x - 2, y - 11, 4, 11); rect('#d7ccc8', x - 2, y - 1, 4, 1); };
    for(let x = F.x0; x <= F.x1; x += 12){ post(x, F.y0); post(x, F.y1); } for(let y = F.y0 + 12; y < F.y1; y += 12){ post(F.x0, y); post(F.x1, y); }
    rect('#fff8e1', F.x0, F.y0 - 8, F.x1 - F.x0, 2); rect('#fff8e1', F.x0, F.y1 - 8, F.x1 - F.x0, 2);
    if(!s.sec.fence){ v78rSprD('🍀', F.c[0] - 16, F.c[1] + 4, 1.2); v78rTile(F.c[0] + 10, F.c[1], 2, t); } }
  // vườn cửa đỏ (Đỏ): tường cây + cửa
  const Rr = G.red; if(v78rVis(VBn, Rr.c[0], Rr.c[1], 170)){
    rect('#e6cf98', Rr.x0, Rr.y0, Rr.x1 - Rr.x0, Rr.y1 - Rr.y0);
    if(v78rHas(3) || s.sec.red){ v78rSprD('🌵', Rr.x0 + 40, Rr.y0 + 60, 1.4); v78rSprD('🌵', Rr.x1 - 40, Rr.y0 + 70, 1.2); }
    if(!s.sec.red){ v78rSprD('🌵', Rr.c[0] - 18, Rr.c[1] + 6, 1.3); v78rTile(Rr.c[0] + 12, Rr.c[1], 3, t); }
    const hedge = (x, y, w, h) => { rect('#2e6b30', x, y - 20, w, h + 20); rect('#3f8f3f', x, y - 20, w, 6); };
    hedge(Rr.x0 - 14, Rr.y0 - 14, Rr.x1 - Rr.x0 + 28, 14); hedge(Rr.x0 - 14, Rr.y0, 14, Rr.y1 - Rr.y0); hedge(Rr.x1, Rr.y0, 14, Rr.y1 - Rr.y0);
    hedge(Rr.x0 - 14, Rr.y1 - 7, G.door - 22 - Rr.x0 + 14, 14); hedge(G.door + 22, Rr.y1 - 7, Rr.x1 + 14 - G.door - 22, 14);
    const open = v78rHas(3); rect('#7a1f1f', G.door - 24, Rr.y1 - 40, 48, 6); rect('#7a1f1f', G.door - 24, Rr.y1 - 40, 4, 40); rect('#7a1f1f', G.door + 20, Rr.y1 - 40, 4, 40);
    if(open){ rect('#c62828', G.door - 20, Rr.y1 - 34, 6, 32); rect('#c62828', G.door + 14, Rr.y1 - 34, 6, 32); }
    else { rect('#e53935', G.door - 20, Rr.y1 - 34, 40, 34); rect('#b71c1c', G.door - 1, Rr.y1 - 34, 2, 34); rect('#ffd23f', G.door + 4, Rr.y1 - 18, 3, 3); rect('#ffd23f', G.door - 7, Rr.y1 - 18, 3, 3); } }
  // hồ + cồn cát (Xanh dương)
  const L = G.lag, LR = V78R_SEC.lagoon; if(v78rVis(VBn, L[0], L[1], LR.r + 30)){
    ctx.fillStyle = '#e8d49a'; ctx.beginPath(); ctx.ellipse(L[0], L[1], LR.r + 12, (LR.r + 12)*.62, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#4fb3e8'; ctx.beginPath(); ctx.ellipse(L[0], L[1], LR.r, LR.r*.62, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#7fd0f5'; ctx.beginPath(); ctx.ellipse(L[0], L[1], LR.r - 14, (LR.r - 14)*.62, 0, 0, Math.PI*2); ctx.fill();
    if(!RM.matches){ ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; const k = (t*.6) % 1; ctx.beginPath(); ctx.ellipse(L[0], L[1], LR.ri + 8 + k*(LR.r - LR.ri - 16), (LR.ri + 8 + k*(LR.r - LR.ri - 16))*.62, 0, 0, Math.PI*2); ctx.stroke(); }
    ctx.fillStyle = '#f2dc9b'; ctx.beginPath(); ctx.ellipse(L[0], L[1], LR.ri, LR.ri*.62, 0, 0, Math.PI*2); ctx.fill();
    v78rSprD('🌴', L[0] - 18, L[1] + 2, 1.6); if(!s.sec.lagoon) v78rTile(L[0] + 14, L[1] + 4, 5, t); }
  // muông thú
  G.ani.forEach(({a, p:q}, i) => { if(!v78rVis(VBn, q[0], q[1], 40)) return; const b = RM.matches ? 0 : Math.abs(Math.sin(t*2.2 + i))*3;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 11, 4, 0, 0, Math.PI*2); ctx.fill(); v78rSprD(a.ic, q[0], q[1] - b, 1.5);
    if(v78rHas(4) && !(a.id === 'soc' && s.sec.wild)){ rect('#fff', q[0] + 8, q[1] - 40, 14, 11); rect('#2b1a10', q[0] + 11, q[1] - 36, 2, 2); rect('#2b1a10', q[0] + 14, q[1] - 36, 2, 2); rect('#2b1a10', q[0] + 17, q[1] - 36, 2, 2); } });
  if(s.nut.on && !s.sec.wild) G.nuts.forEach((q, i) => { if(!s.nut.got[i] && v78rVis(VBn, q[0], q[1], 20)) v78rSprD('🌰', q[0], q[1], 1); });
}
// trên cùng: sương xám (đèn soi khoét lỗ), gợn nước dưới chân khi đi trên mặt hồ
function v78rOver(VBn){
  if(cam.z < .25) return; const G = v78rGeo(), s = v78rS(), t = realT, M = G.mist, R = V78R_SEC.mist.r;
  const P = typeof PLAYER !== 'undefined' && PLAYER && PLAYER.visible ? v46Pos(PLAYER) : null;
  if(P && v78rWater(P[0], P[1])){ ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; const k = RM.matches ? .5 : (t*1.6) % 1; ctx.beginPath(); ctx.ellipse(P[0], P[1], 8 + k*10, (8 + k*10)*.45, 0, 0, Math.PI*2); ctx.stroke(); }
  if(!v78rVis(VBn, M[0], M[1], R + 40)) return;
  const lamp = v78rHas(0);
  if(lamp && !s.sec.mist){ v78rSprD('🍄', M[0] - 14, M[1] + 4, 1.2); v78rTile(M[0] + 10, M[1], 0, t); }
  ctx.save();
  if(lamp && P && v78rD(P, M) < R + 120){ ctx.beginPath(); ctx.rect(M[0] - R - 60, M[1] - R - 60, 2*R + 120, 2*R + 120); ctx.arc(P[0], P[1] - 10, 96, 0, Math.PI*2, true); ctx.clip('evenodd'); }
  const dr = RM.matches ? 0 : t*6;
  for(let i = 0; i < 9; i++){ const a = i*0.698 + dr*.01, rr = i ? R*.55 : 0, x = M[0] + Math.cos(a)*rr + Math.sin(dr*.05 + i)*10, y = M[1] + Math.sin(a)*rr*.62;
    ctx.fillStyle = 'rgba(138,142,154,.34)'; ctx.beginPath(); ctx.ellipse(x, y, R*.52, R*.34, 0, 0, Math.PI*2); ctx.fill(); }
  ctx.restore();
  if(lamp && P && v78rD(P, M) < R + 120){ ctx.strokeStyle = 'rgba(255,240,180,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P[0], P[1] - 10, 96, 0, Math.PI*2); ctx.stroke(); }
}

// ---------- 8. móc vào game ----------
function v78rWorldInit(){
  if(typeof V46 === 'undefined' || !V46.ready) return;
  const sh0 = v46Shore; v46Shore = function(VBn){ const r = sh0.apply(this, arguments); try { if(V46.on && !V46.sky) v78rGround(VBn); } catch(e){ console.warn('v78r ground', e); } return r; };
  const ww0 = v47wWorld; v47wWorld = function(VBn){ const r = ww0.apply(this, arguments); try { if(V46.on && !V46.sky) v78rOver(VBn); } catch(e){ console.warn('v78r over', e); } return r; };
  // va chạm: rào thấp (Cam nhảy qua), tường cây + cửa đỏ (Đỏ), mặt hồ (Xanh dương)
  const cm0 = canMove; canMove = function(ox, oy, nx, ny){
    const r = cm0(ox, oy, nx, ny); if(!r || !V46.on || V46.sky || !v46Raw(nx) || !v46Raw(ox)) return r;
    const G = v78rGeo(), x0 = ox - V46E, x1 = nx - V46E;
    if(v78rIn(G.fence, x0, oy) !== v78rIn(G.fence, x1, ny)){ if(!v78rHas(2)){ v78rHint('fence', '🌼 Rào thấp quá cao với em… Cần 🦘 Nhảy Cam (Chương 3).'); return false; }
      const n = performance.now(); if(n - V78R.hopT > 700){ V78R.hopT = n; try { floatText('🦘 Hop!', '#ff8a2b'); blipSfx(740); } catch(e){} } }
    const Rr = G.red, inO = v78rIn(Rr, x0, oy), inN = v78rIn(Rr, x1, ny);
    if(inO !== inN){ const atDoor = Math.abs(x1 - G.door) < 18 && Math.abs(ny - Rr.y1) < 26;
      if(!atDoor) return false; if(!v78rHas(3)){ v78rHint('red', '🚪 Cửa đỏ khóa chặt. Cần 🗝️ Chìa Khóa Đỏ (Chương 4).'); return false; } }
    if(v78rWater(x1, ny) && !v78rWater(x0, oy) && !v78rHas(5)){ v78rHint('lag', '🌊 Nước sâu, không lội được. Cần 🌊 Bước Trên Sóng (Chương 6).'); return false; }
    return r;
  };
  // Bước Chân Nắng: đi bộ nhanh hơn ×√φ
  if(typeof v35Sp === 'function'){ const sp0 = v35Sp; v35Sp = function(c){ const r = sp0.apply(this, arguments); try { if(typeof PLAYER !== 'undefined' && c === PLAYER && !c.mount && !c.cycling && v78rHas(1) && !v78rS().dashOff) return r*Math.sqrt(V78R_PHI); } catch(e){} return r; }; }
  setInterval(() => { try { v78rTick(); } catch(e){ console.warn('v78r tick', e); } }, 250);
}
// thành tựu: mở rộng 20 hạng mục của v70e thêm 5 hạng mục cốt truyện (không làm trùng hệ thống)
function v78rAch(){
  if(typeof V70E_TR === 'undefined' || V70E_TR.some(t => t.k === 'v78ch')) return;
  const S = () => (PROF && PROF.v78r) || v78rDef(), sum = o => Object.values(o).reduce((a, b) => a + (+b || 0), 0);
  V70E_TR.push(
    {k:'v78ch', ic:'📖', n:'Người giữ Ánh Sáng', d:'Hoàn thành chương cốt truyện', t:[1, 3, 6], v:() => Object.keys(S().ch).length},
    {k:'v78st', ic:'🌟', n:'Ngôi sao màn chơi', d:'Tổng sao ở các màn', t:[10, 36, 72], v:() => sum(S().lv)},
    {k:'v78dx', ic:'📒', n:'Nhà sưu tập', d:'Mục trong Sổ sưu tập', t:[10, 30, V78R_DEX.length], v:() => Object.keys(S().dex).length},
    {k:'v78fr', ic:'💞', n:'Bạn tốt của mọi người', d:'Tổng tim tình bạn', t:[6, 24, 60], v:() => Object.values(S().fr).reduce((a, f) => a + (f.h || 0), 0)},
    {k:'v78se', ic:'🗝️', n:'Thám tử bí mật', d:'Chỗ bí mật đã tìm', t:[1, 3, 6], v:() => Object.keys(S().sec).length});
  const N = () => V70E_TR.length*3;
  if(typeof v70eAchHtml === 'function'){ const h0 = v70eAchHtml; v70eAchHtml = function(s){ let h = h0.apply(this, arguments); try { const n = v70eGotN(s);
    h = h.replace(`${n}/60 ·`, `${n}/${N()} ·`).replace(`width:${Math.round(n/60*100)}%`, `width:${Math.round(n/N()*100)}%`).replace('📋 20 hạng mục × 3 bậc', `📋 ${V70E_TR.length} hạng mục × 3 bậc`); } catch(e){} return h; }; }
  if(typeof v70eProfBtn === 'function'){ const p0 = v70eProfBtn; v70eProfBtn = function(){ const r = p0.apply(this, arguments); try { const b = document.querySelector('#pfInfo .v70ePfB small'); if(b) b.innerHTML = b.innerHTML.replace('/60 huy hiệu', `/${N()} huy hiệu`); } catch(e){} return r; }; }
}
function v78rInit(){
  if(V78R.on || /[?&]nov78r/.test(location.search)) return; V78R.on = true;
  window.addEventListener('v78:progress', e => v78rOnProgress(e && e.detail));
  try { v78rCss(); } catch(e){ console.warn('v78r css', e); }
  try { v78rAch(); } catch(e){ console.warn('v78r ach', e); }
  try { v78rWorldInit(); } catch(e){ console.warn('v78r world', e); }
  if(typeof v32Items === 'function'){ const mi = v32Items; v32Items = function(){ const L = mi(); L.push({ic:'star', en:'Collection & Powers', vi:'📒 Sổ sưu tập & Năng lực', grp:'life', f:() => v78rOpen('dex')}); return L; }; }
  if(typeof openProfile === 'function'){ const op = openProfile; openProfile = function(){ const r = op.apply(this, arguments); try { v78rProfBtn(); } catch(e){} return r; }; }
}
