// ================= v76o · CHƠI CHUNG: THẤY ĐÚNG NHAU, ĐI MƯỢT, CÙNG GIỜ – MÙA – THỜI TIẾT =================
// Chủ game (video 2 máy): người chơi bên kia hiện sai đồ (mất áo choàng, thú cưng, đồ chơi, đũa), đi giật giật,
// mỗi máy một kiểu thời tiết. Sửa:
// 1. Gửi đủ diện mạo: bộ đồ + phụ kiện (áo choàng lưng, mũ màu…), áo choàng Học viện, thú cưng/đồ chơi đi theo, đũa, thú đang cưỡi.
// 2. Đi mượt: mỗi gói vị trí mang giờ gửi; máy nhận phát lại trễ ~1,3 giây và nội suy giữa các điểm → đi đều, không giật.
// 3. Cùng giờ: rsNow() = giờ máy chủ (fb-bridge đo độ lệch đồng hồ máy). Giờ trong ngày, mùa, thời tiết đều tính từ giờ đó
//    bằng số ngẫu nhiên có hạt giống chung → mọi máy online cùng thấy một mùa, một thời tiết.
// Tên toàn cục tiền tố v76o / V76O.
const V76O = {st:{}, lastKey:'', lastSend:0, DELAY:1300, MAXGAP:3000, WMIN:15};   // WMIN: thời tiết đổi mỗi 15 phút thật
function rsNow(){ try { if(window.HQFB && typeof window.HQFB.now === 'function') return window.HQFB.now(); } catch(e){} return Date.now(); }
// số ngẫu nhiên có hạt giống (mọi máy ra cùng dãy số)
function v76oRng(seed){ let a = (seed ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
const V76O_TZ = 7*3600e3;   // giờ Việt Nam: ô thời gian cắt theo giờ VN cho dễ hiểu

// ---------- mùa & thời tiết chung ----------
// mùa: đổi mỗi 6 giờ thật (giống v49b), cùng hạt giống → cùng mùa trên mọi máy
v49rDaySeason = function(){ const k = Math.floor((rsNow() + V76O_TZ)/(V49R_SEASON_MIN*60e3)); if(V49R.d !== k || !V49R.s){ V49R.d = k; V49R.s = V49R_SEASONS[Math.floor(v76oRng(k*7 + 1)()*4)]; } return V49R.s; };
function v76oWeather(force){
  if(typeof SETTINGS !== 'undefined' && !SETTINGS.weatherHourly) return;
  const slot = Math.floor((rsNow() + V76O_TZ)/(V76O.WMIN*60e3)); if(!force && typeof V25 !== 'undefined' && slot === V25.wslot) return; if(typeof V25 !== 'undefined') V25.wslot = slot;
  const s = v49rDaySeason(); if(s !== season) v49rSS0(s, true);
  const wts = Object.assign({}, W_WEIGHTS[season]); ['songthan', 'dongdat', 'sieubao'].forEach(k => delete wts[k]); let tot = 0; for(const k in wts) tot += wts[k];
  let r = v76oRng(slot*13 + 5)()*tot, choice = 'nang'; for(const k in wts){ r -= wts[k]; if(r <= 0){ choice = k; break; } }
  if(choice !== weather) setWeather(choice, false); weatherUntil = 1e9;
}

// ---------- gửi vị trí + diện mạo đầy đủ ----------
function v76oLook(){
  const L = lookWithEquip(), o = {s:L.skin, hs:L.hs, hc:L.hc, sh:L.shirt, p:L.pants, sk:L.skirt ? 1 : 0, gl:L.glasses ? 1 : 0, o:L.outfit || '', h:L.hat || '', hC:L.hatC || '', a:(L.acc || []).slice(0, 6), aC:L.accC || {}};
  try { const s = v50State(); if(s.wear && (s.house >= 0 || s.own.length > 1 || s.robe.c !== 1)){ const h = s.house >= 0 ? V50_HOUSES[s.house] : null; o.rb = [(V50_ROBE_COLS[s.robe.c] || V50_ROBE_COLS[1])[0], s.robe.s, h ? h.c : null]; } } catch(e){}
  try { const s = v51aState(); if(s.pet >= 0) o.pt = s.pet; if(s.toy >= 0) o.ty = s.toy; } catch(e){}
  try { if(typeof V48C !== 'undefined' && V48C.on) o.wd = 1; } catch(e){}
  return o;
}
posPresence = function(){
  if(!ONLINE.room || !PLAYER || !PLAYER.visible || !PROF) return;
  const x = Math.round(PLAYER.x), y = Math.round(PLAYER.y), lk = v76oLook(), mt = PLAYER.mount && !PLAYER.flying ? PLAYER.mount : '';
  const key = `${x >> 2},${y >> 2},${PLAYER.cycling ? 1 : 0},${PLAYER.boat ? 1 : 0},${PLAYER.dir},${mt},${JSON.stringify(lk)}`, now = Date.now();
  if(key === V76O.lastKey && now - V76O.lastSend < 20000) return; V76O.lastKey = key; V76O.lastSend = now;
  ONLINE.room.presence({x, y, t:now, rg:regionAt(x, y), cy:PLAYER.cycling ? 1 : 0, bt:PLAYER.boat ? 1 : 0, d:PLAYER.dir, mt, lk, n:PROF.name, l:PROF.level}).catch(() => {});
};

// ---------- nhận: phát lại trễ + nội suy ----------
function v76oTrack(id, pr){
  const S = V76O.st[id] = V76O.st[id] || {q:[], off:null, walk:0, x:+pr.x, y:+pr.y}, t = +pr.t || 0, q = S.q, last = q[q.length - 1], now = Date.now();
  if(!last || t !== last.t || !t){
    if(t){ const o = now - t; S.off = S.off == null ? o : Math.min(S.off + 2, o); }      // độ lệch đồng hồ + trễ mạng nhỏ nhất (trôi lên chậm nếu mạng chậm dần)
    const tt = t || (now - (S.off || 0));
    if(last && (tt - last.t > V76O.MAXGAP)) q.push({t:tt - 1000, x:last.x, y:last.y});   // đứng yên lâu rồi mới đi: bắt đầu đi từ 1 giây trước
    if(last && Math.hypot(+pr.x - last.x, +pr.y - last.y) > 900) q.length = 0;          // dịch chuyển xa (vào nhà, bay): nhảy luôn
    q.push({t:tt, x:+pr.x, y:+pr.y}); if(q.length > 12) q.splice(0, q.length - 12);
  }
  const tgt = now - (S.off || 0) - V76O.DELAY, pn = performance.now(), dt = S.pn ? Math.min(250, pn - S.pn) : 0; S.pn = pn;
  // đồng hồ phát lại chạy đều, chỉ nhanh/chậm nhẹ (±25%) để đuổi theo → độ trễ mạng thay đổi không làm nhân vật giật
  if(S.pt == null || Math.abs(tgt - S.pt) > 2500) S.pt = tgt; else S.pt += dt*Math.max(.75, Math.min(1.25, 1 + (tgt - S.pt)/800));
  const play = S.pt; let x = q[q.length - 1].x, y = q[q.length - 1].y;
  if(play <= q[0].t){ x = q[0].x; y = q[0].y; }
  else for(let i = q.length - 1; i > 0; i--){ const a = q[i - 1], b = q[i]; if(play >= a.t && play <= b.t){ const k = (play - a.t)/Math.max(1, b.t - a.t); x = a.x + (b.x - a.x)*k; y = a.y + (b.y - a.y)*k; break; } }
  const sp = Math.hypot(x - S.x, y - S.y); S.moving = sp > .15; if(S.moving) S.walk += Math.min(.35, sp*.12); if(x !== S.x) S.dir = x > S.x ? 1 : -1; S.x = x; S.y = y;
  return S;
}
function v76oApply(f, lk){
  applyLook(f, {skin:+lk.s || 0, hs:String(lk.hs || 'short'), hc:+lk.hc || 0, shirt:String(lk.sh || '#3d7bff').slice(0, 9), pants:String(lk.p || '#24356b').slice(0, 9), skirt:!!lk.sk, glasses:!!lk.gl, outfit:String(lk.o || '').slice(0, 24), hat:String(lk.h || '').slice(0, 24)});
  const L = f.style; if(lk.hC) L.hatC = String(lk.hC).slice(0, 9);
  L.acc = Array.isArray(lk.a) ? lk.a.slice(0, 6).map(v => String(v).slice(0, 24)) : []; L.accC = {}; if(lk.aC && typeof lk.aC === 'object') for(const k in lk.aC) if(L.acc.includes(k)) L.accC[k] = String(lk.aC[k]).slice(0, 9);
}
onlineSprites = function(sp){
  (ONLINE.peers || []).forEach(p => { const pr = p.presence || {}; if(pr.x == null || pr.lk == null) return;
    // ảnh thu nhỏ (v60t) mượn hàm này với toạ độ giả → vẽ thẳng, không đụng bộ nhớ chuyển động
    const fake = typeof VB !== 'undefined' && VB && VB.x0 === 1400 && VB.y0 === 200 && VB.x1 === 1800;
    const S = fake ? {x:+pr.x, y:+pr.y, moving:false, walk:0, dir:pr.d} : v76oTrack(p.peer, pr);
    if(!inVB(S.x, S.y)) return;
    sp.push({y:S.y, f:() => { const lk = pr.lk || {}, f = lookFor(1); v76oApply(f, lk);
      f.x = S.x; f.y = S.y; f.dir = S.moving ? (S.dir || 1) : (pr.d < 0 ? -1 : 1); f.moving = S.moving; f.walk = S.walk; f.name = String(pr.n || 'Bạn').slice(0, 20); f.idx = 77;
      const mt = pr.mt && typeof ANI !== 'undefined' && ANI[pr.mt] ? pr.mt : '';
      if(mt){ f.mount = mt; try { drawMountPerson(f); } catch(e){} }
      else { ctx.save(); ctx.translate(Math.round(S.x), Math.round(S.y)); if(pr.cy){ drawFancyBike(0, 0, ITEM.bike1, [], S.walk); ctx.translate(-1, -8); f.moving = false; } drawBody(f, !!pr.bt);
        if(!pr.bt){ const d = f.dir < 0 ? -1 : 1, t = performance.now()/1000;
          try { if(lk.rb) v50Robe(ctx, String(lk.rb[0]).slice(0, 9), +lk.rb[1] || 0, lk.rb[2] ? String(lk.rb[2]).slice(0, 9) : null, f.dir, f.moving, f.walk); } catch(e){}
          try { if(lk.pt != null && V51A_PETS[+lk.pt]){ const P = V51A_PETS[+lk.pt]; v51aDrawPet(ctx, +lk.pt, -16*d, P.fly ? -40 : 2, t, d, f.moving); } if(lk.ty != null && lk.ty >= 0) v51aDrawToy(ctx, +lk.ty, 15*d, -46, t, 1); } catch(e){}
          try { if(lk.wd && typeof v75wDrawWand === 'function'){ const k = V75W.sw; V75W.sw = -99; try { v75wDrawWand(f); } finally { V75W.sw = k; } } } catch(e){} }
        ctx.restore(); }
      const lift = typeof v72Lift === 'function' ? v72Lift(f) : 0;
      ctx.font = '13px VT323, monospace'; const t = `${f.name} · Lv ${+pr.l || 1}`, w = ctx.measureText(t).width + 8, ty = S.y - 56 - lift; ctx.fillStyle = 'rgba(10,15,34,.75)'; ctx.fillRect(S.x - w/2, ty, w, 13); ctx.fillStyle = '#26c6da'; ctx.textAlign = 'center'; ctx.fillText(t, S.x, ty + 10); ctx.textAlign = 'left'; }}); });
  // dọn bộ nhớ của người đã rời
  if(Math.random() < .01){ const ids = new Set((ONLINE.peers || []).map(p => p.peer)); for(const k in V76O.st) if(!ids.has(k) && !k.startsWith('raw:')) delete V76O.st[k]; }
};

function v76oInit(){
  // thời tiết theo giờ máy chủ: thay bản của v49 (gọi từ v25AfterSim) + tự kiểm mỗi 2 giây kể cả khi không bật giờ thật
  v25Weather = function(){ v76oWeather(false); };
  setInterval(() => { try { v76oWeather(false); } catch(e){} }, 2000);
  // khi vừa đo được giờ máy chủ: tính lại ngay
  setTimeout(() => { try { v76oWeather(true); } catch(e){} }, 4000);
  // vị trí: gửi mỗi 0,5 giây khi đang đi (đứng yên thì không gửi) → nội suy mịn hơn
  setInterval(() => { try { if(PLAYER && PLAYER.moving) posPresence(); } catch(e){} }, 500);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v76o = {V76O, v76oTrack, v76oWeather, v76oLook, rsNow};
}
