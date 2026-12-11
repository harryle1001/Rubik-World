// ================= v85e · KHUNG HOẠT ĐỘNG "BẤM E" (lõi) =================
// Mọi vật chơi được trên đảo (cầu tuột, xích đu, xà, bạt nhún, leo cây, leo núi, ghế, bờ nước, luống đất…) khai 1 dòng là chơi được:
//   v85Act({khu:'playground', vat:'cau-tuot', kieu:'cau-tuot', nhan:'Chơi cầu tuột'})
//     · gắn vào vật Flow đã đặt bằng v83fDat (khu + tên vật; i = thứ tự nếu khu có nhiều vật cùng tên, mặc định 0 = mọi bản sao)
//     · ray = các điểm theo TỈ LỆ trong hộp vật [fx, fy] (0,0 = góc trên trái hình; 1,1 = góc dưới phải) — độ cao vẽ tự suy ra từ fy
//   v85Act({khu:'pond', u:.4, v:1.02, kieu:'lam', nhan:'Câu cá', chay:a => …})        → điểm theo tỉ lệ hình chữ nhật khu (như v83fDat)
//   v85Act({x, y, …})                                                                  → toạ độ đảo
//   v85ActNguon(() => [ {x, y, kieu:'lam', nhan, chay, ic}, … ])                       → nguồn điểm động (luống đất, vật nuôi…), gọi mỗi lần quét
// Kiểu (kieu) có sẵn — đường ray mặc định nếu không khai ray:
//   ngoi (ghế, bậc) · du (xích đu) · treo (xà đơn/kép: Space = kéo xà) · nhun (bạt nhún) · quay (đu quay) · bap-benh · ngam (nằm ngắm trời, nối v85c)
//   leo (thang, cây, vách, lưới, núi: lên tới đỉnh rồi ở đó ngắm; E = xuống) · cau-tuot (leo ray → trượt ray2) · lam (gọi chay(a), vd câu cá, tưới)
// Tuỳ chọn: r bán kính bắt (px, mặc định theo cỡ vật) · ic biểu tượng · can:'binh-tuoi' cần cầm dụng cụ (v85b) · dk:a => bool điều kiện thêm
//           · tu:'ngoi' tư thế vẽ (mặc định theo kieu) · s thời gian bước di chuyển (giây) · loi câu nói vui khi bắt đầu
// Tư thế: sprite atlas khoá 'v85-tuthe' tên '<tư thế>-1|2' (cao như nhân vật, chân ở đáy); chưa có ảnh → vẽ nhân vật thường + nghiêng/nhún giả.
// Thử: __dbg("v85eDs('playground')") liệt kê điểm E của khu · ?nov85e tắt lớp.
const V85E_PHI = 1.61803;
const V85E = {list:[], nguon:[], all:null, src:null, srcL:null, srcAt:null, near:null, cur:null, t:0, frame:0, raf:0, last:0, pill:null, scanT:0, dem:{}, on:true, keo:0, tilt:0, squash:0, ttLoad:0, ngay:null};
const V85E_TU = {ngoi:'ngoi', du:'du', treo:'treo', nhun:'nhun', quay:'ngoi', 'bap-benh':'ngoi', ngam:'nam-ngam', leo:'leo', 'cau-tuot':'leo', lam:'cui-lam'};
const V85E_IC = {ngoi:'🪑', du:'🪢', treo:'🤸', nhun:'🦘', quay:'🎠', 'bap-benh':'⚖️', ngam:'☁️', leo:'🧗', 'cau-tuot':'🛝', lam:'✋'};
const V85E_LOI = {ngoi:'Ngồi nghỉ chút, gió mát ghê.', du:'Đu cao lên nào!', treo:'Bấm Space (⤒) để kéo xà!', nhun:'Nhún nhún… cao quá!', quay:'Quay vòng vòng!',
  'bap-benh':'Lên… xuống… lên… xuống!', ngam:'Nằm ngắm mây trôi…', leo:'Leo lên thôi!', 'cau-tuot':'Leo lên rồi trượt xuống nhé!', lam:''};
const V85E_TEN = {ngoi:'Ngồi nghỉ', du:'Chơi xích đu', treo:'Tập xà đơn', nhun:'Nhảy bạt nhún', quay:'Chơi đu quay', 'bap-benh':'Chơi bập bênh', ngam:'Ngắm cảnh', leo:'Leo trèo', 'cau-tuot':'Chơi cầu tuột', lam:'Hoạt động ngoài trời'};
function v85Act(a){ V85E.list.push(a); V85E.all = null; return a; }
function v85ActNguon(fn){ V85E.nguon.push(fn); }
// ---------- nạp sheet tư thế v85-tuthe (khi atlas có khai mà v83fDat chưa đặt) ----------
function v85eTuTheImg(){
  if(typeof V83F !== 'object' || !V83F.at) return null;
  const A = V83F.at['v85-tuthe']; if(!A) return null;
  if(V83F.img && V83F.img['v85-tuthe']) return V83F.img['v85-tuthe'];
  if(!V85E.ttLoad){
    V85E.ttLoad = 1;
    const im = new Image();
    im.onload = () => { if(V83F.img) V83F.img['v85-tuthe'] = im; V85E.ttLoad = 2; };
    im.onerror = () => { V85E.ttLoad = -1; };
    im.src = (V83F.dir || 'assets/art-v83/') + 'v85-tuthe.png';
  }
  return null;
}
// ---------- đổi điểm khai báo ra toạ độ đảo ----------
function v85eBox(a){
  // trả về [{x0, y0, w, h, fx (chân x), fy (chân y), lat}] toạ độ đảo của mọi bản sao vật (hoặc 1 hộp ảo cho điểm)
  if(a.x != null) return [{x0:a.x - 20, y0:a.y - 40, w:40, h:40, fx:a.x, fy:a.y, lat:!!a.lat}];
  if(a.vat){ if(typeof V83F !== 'object' || !v83fBuild()) return [];
    const L = V83F.zo.concat(V83F.list).filter(t => t.khu === a.khu && t.k === a.vat), out = [];
    L.forEach((t, i) => { if(a.i != null && a.i !== i) return; let fx = t.x, fy = t.y;
      if(t.old){ const z = V46.ZI[t.khu]; if(!z) return; [fx, fy] = v46N(z, t.x, t.y); }
      out.push({x0:fx - t.w/2, y0:fy - t.h, w:t.w, h:t.h, fx, fy, lat:!!t.lat}); });
    return out; }
  if(a.khu && a.u != null){ const r = typeof v83fRect === 'function' && v83fRect(a.khu); if(!r) return []; let x = r.x0 + (r.x1 - r.x0)*a.u, y = r.y0 + (r.y1 - r.y0)*a.v;
    const z = V46.ZI[a.khu]; if(z && !z.flip && typeof v83fZone === 'function' && v83fZone(a.khu)) [x, y] = v46N(z, x, y);
    return [{x0:x - 20, y0:y - 40, w:40, h:40, fx:x, fy:y, lat:!!a.lat}]; }
  return [];
}
// điểm ray → [x đảo, y mặt đất, z độ cao vẽ]
function v85eP(b, f){ const fx = b.lat ? 1 - f[0] : f[0]; return [b.x0 + b.w*fx, b.fy + 2, Math.max(0, (b.fy - (b.y0 + b.h*f[1])))]; }
function v85eRayMacDinh(k){
  return k === 'leo' ? [[.5, .98], [.5, .1]] : k === 'cau-tuot' ? [[.2, .98], [.2, .18]] : k === 'treo' ? [[.5, .45]] : k === 'du' ? [[.5, .8]] :
    k === 'nhun' ? [[.5, .7]] : k === 'ngam' ? [[.5, .9]] : [[.5, .92]];
}
function v85eBuild(){
  const hasV83 = typeof V83F === 'object', ref = hasV83 ? V83F.zo : null, refL = hasV83 ? V83F.list : null, refAt = hasV83 ? V83F.at : null;
  if(V85E.all && V85E.src === ref && V85E.srcL === refL && V85E.srcAt === refAt) return V85E.all;
  const out = [];
  for(const a of V85E.list){ const k = a.kieu || 'lam';
    v85eBox(a).forEach((b, j) => { const ray = (a.ray || v85eRayMacDinh(k)).map(f => v85eP(b, f)), ray2 = a.ray2 ? a.ray2.map(f => v85eP(b, f)) : (k === 'cau-tuot' ? [[.25, .18], [.85, .95]].map(f => v85eP(b, f)) : null);
      out.push({a, k, b, ray, ray2, x:b.fx, y:b.fy, r:a.r || Math.max(34, Math.min(110, b.w*.5)), id:(a.id || (a.khu || '') + ':' + (a.vat || a.nhan || k)) + '#' + j}); }); }
  if(!hasV83 || V83F.at){ V85E.src = ref; V85E.srcL = refL; V85E.srcAt = refAt; V85E.all = out; }
  return out;
}
function v85eDs(khu){ return v85eBuild().filter(p => !khu || p.a.khu === khu).map(p => p.k + ' ' + (p.a.vat || p.a.nhan || '') + ' @' + Math.round(p.x) + ',' + Math.round(p.y)).join(' · '); }
// ---------- tìm điểm gần nhất (ưu tiên vật phía trước mặt người chơi) ----------
function v85eFree(){
  if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible) return false;
  if(typeof V79K === 'object' && (V79K.mode || (typeof v79kNear === 'function' && v79kNear()))) return false;
  if(typeof V53C === 'object' && V53C.mode) return false;
  if(typeof V51P === 'object' && V51P.on) return false;
  if(typeof V52LD === 'object' && V52LD.on) return false;
  return typeof v79kWorld === 'function' ? v79kWorld() && v79kFree() : true;
}
function v85eDirVec(){
  if(typeof V60T === 'object' && V60T.act) return [Math.cos(V60T.hdg), Math.sin(V60T.hdg)];
  if(PLAYER && (Math.abs(PLAYER._gx || 0) + Math.abs(PLAYER._gy || 0) > 5)){ const L = Math.hypot(PLAYER._gx, PLAYER._gy); return [PLAYER._gx/L, PLAYER._gy/L]; }
  const f = PLAYER && PLAYER._v81f;
  if(f === 'u') return [0, -1]; if(f === 'd') return [0, 1];
  return [PLAYER && PLAYER.dir < 0 ? -1 : 1, 0];
}
function v85eNear(){
  if(!V85E.on || !PLAYER || V85E.cur) return null;
  const p = v46Pos(PLAYER), dir = v85eDirVec(); let best = null, bs = 1e9;
  const thu = (q) => {
    const dx = q.x - p[0], dy = q.y - p[1];
    if(Math.abs(dx) >= q.r || Math.abs(dy) >= q.r) return;
    const d = Math.hypot(dx, dy*1.272); if(d >= q.r) return;
    if(q.a.dk && !q.a.dk(q.a)) return;
    const len = Math.hypot(dx, dy), dot = len > 8 ? (dx*dir[0] + dy*dir[1])/len : 1;
    const sc = d*(1 - .382*dot);   // φ: phía trước mặt giảm 38.2% khoảng cách hiệu dụng
    if(sc < bs){ best = q; bs = sc; }
  };
  for(const q of v85eBuild()) thu(q);
  for(const fn of V85E.nguon){ let L = []; try { L = fn() || []; } catch(e){} for(const a of L){ const k = a.kieu || 'lam'; thu({a, k, b:null, ray:[[a.x, a.y + 2, 0]], x:a.x, y:a.y, r:a.r || 42, id:a.id || ('nguon:' + a.x + ',' + a.y)}); } }
  return best;
}
// ---------- bắt đầu / kết thúc ----------
function v85eCam(){ return typeof v85bCam === 'function' ? v85bCam() : null; }   // dụng cụ đang cầm (v85b)
function v85eDirRay(ray){
  if(!PLAYER || !ray || ray.length < 2) return;
  const dx = ray[ray.length - 1][0] - ray[0][0]; if(Math.abs(dx) > 4) PLAYER.dir = dx < 0 ? -1 : 1;
}
function v85eStart(q){
  const a = q.a; if(a.can && v85eCam() !== a.can && !(v85eCam() || '').startsWith(a.can)){ try { toast('Cần cầm ' + (a.canTen || a.can) + ' trên tay (mở túi đồ để chọn).'); } catch(e){} return false; }
  if(q.k === 'lam'){ try { a.chay && a.chay(a, q); } catch(e){ console.warn('v85e chay', e); } v85eDem(q); return true; }
  try { keys.up = keys.down = keys.left = keys.right = false; } catch(e){}
  const steps = [], startPos = v46Pos(PLAYER);
  if(q.k === 'leo') steps.push({tu:'leo', ray:q.ray, s:a.s || Math.max(1.2, q.ray.reduce((s, p, i) => i ? s + Math.hypot(p[0] - q.ray[i - 1][0], p[2] - q.ray[i - 1][2]) : 0, 0)/68)}, {tu:a.tuDinh || 'ngoi', ray:[q.ray[q.ray.length - 1]], o:1});
  else if(q.k === 'cau-tuot') steps.push({tu:'leo', ray:q.ray, s:a.s || 1.6}, {tu:'truot', ray:q.ray2, s:.686, het:1});
  else steps.push({tu:a.tu || V85E_TU[q.k] || 'ngoi', ray:[q.ray[0]], o:1});
  V85E.cur = {q, steps, i:0, k:0, t:0, ve:0, startPos, bounce:-1}; V85E.keo = 0; V85E.tilt = 0; V85E.squash = 0;
  v85eDirRay(steps[0].ray);
  if(steps[0].tu === 'leo' || steps[0].tu === 'treo') PLAYER._v81f = 'u';
  v85ePlace(q.ray[0]); v85eLoop();
  const loi = a.loi != null ? a.loi : V85E_LOI[q.k]; if(loi) try { toast((a.ic || V85E_IC[q.k] || '') + ' ' + loi + ' (E hoặc đi để thôi)'); } catch(e){}
  try { if(typeof v78fSfx === 'function') v78fSfx('pop'); } catch(e){}
  v85ePill(null); v85eMobileBtn(true);
  v85eDem(q); return true;
}
function v85eNgayState(){
  const d = typeof day === 'number' ? day : 0;
  if(typeof PROF === 'object' && PROF){
    if(!PROF.v85eNg || PROF.v85eNg.d !== d) PROF.v85eNg = {d, k:{}};
    return PROF.v85eNg;
  }
  if(!V85E.ngay || V85E.ngay.d !== d){
    let s = null; try { s = JSON.parse(localStorage.getItem('truong-v85e-day') || 'null'); } catch(e){}
    V85E.ngay = (s && s.d === d && s.k) ? s : {d, k:{}};
  }
  return V85E.ngay;
}
function v85eSaveNgay(st){
  try {
    if(typeof PROF === 'object' && PROF){ if(typeof saveProfile === 'function') saveProfile(); }
    else localStorage.setItem('truong-v85e-day', JSON.stringify(st));
  } catch(e){}
}
function v85eDem(q){
  const d = V85E.dem; d[q.k] = (d[q.k] || 0) + 1;
  try {
    const ng = v85eNgayState();
    if(!ng.k[q.k]){
      ng.k[q.k] = 1; v85eSaveNgay(ng);
      const ten = q.a.nhan || V85E_TEN[q.k] || q.k, ic = q.a.ic || V85E_IC[q.k] || '✨';
      if(typeof reward === 'function' && typeof PROF === 'object' && PROF) reward(8, 5, ic + ' ' + ten + ' lần đầu hôm nay', true);
      else if(typeof log === 'function') log('event', `${ic} Lần đầu ${ten.toLowerCase()} hôm nay (+8 EXP, +$5 khi đăng nhập).`);
    }
  } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v85:act', {detail:{id:q.id, kieu:q.k, khu:q.a.khu, vat:q.a.vat}})); } catch(e){}
}
function v85eLeave(){
  const c = V85E.cur; if(!c) return; const st = c.steps[c.i];
  // đang leo lên hoặc đang đứng trên đỉnh sau khi leo → leo xuống theo ray ngược rồi mới thôi
  if(st && st.tu === 'leo' && !st.o && !c.xuong){
    if(c.k < .12){ v85eEnd(); return; }
    const curP = v85eLerp(st.ray, c.k);
    c.xuong = 1; c.steps.push({tu:'leo', ray:[curP, st.ray[0]], s:Math.max(.262, st.s*c.k*.618), het:1});
    c.i = c.steps.length - 1; c.k = 0; c.t = 0; return;
  }
  if(st && st.o && c.i > 0 && c.steps[c.i - 1].tu === 'leo' && !c.xuong){
    const up = c.steps[c.i - 1]; c.xuong = 1;
    c.steps.push({tu:'leo', ray:up.ray.slice().reverse(), s:Math.max(.262, up.s*.618), het:1});
    c.i = c.steps.length - 1; c.k = 0; c.t = 0; return;
  }
  v85eEnd();
}
function v85eSafeExit(c){
  const q = c.q, b = q.b, onSlide = q.k === 'cau-tuot' && q.ray2 && c.i >= 1;
  const p = onSlide ? q.ray2[q.ray2.length - 1] : q.ray[0];
  const cand = q.a.vat || onSlide ? [p[0], (b ? b.fy : p[1]) + 18, 0] : (c.startPos ? [c.startPos[0], c.startPos[1], 0] : [p[0], p[1], 0]);
  if(typeof canMove === 'function' && c.startPos){
    const o0 = v46ToOld(c.startPos[0], c.startPos[1]), o1 = v46ToOld(cand[0], cand[1]);
    if(typeof V46 === 'object' && V46.on && !V46.sky){
      const wasCur = V85E.cur; V85E.cur = null;
      const ok = canMove(o0[0], o0[1], o1[0], o1[1]);
      V85E.cur = wasCur;
      if(!ok) return [c.startPos[0], c.startPos[1], 0];
    }
  }
  return cand;
}
function v85eEnd(){
  const c = V85E.cur; if(!c) return;
  const exitP = c.lam ? null : v85eSafeExit(c);
  V85E.cur = null; V85E.tilt = 0; V85E.squash = 0;
  try { V79K.z = 0; } catch(e){}
  v85eMobileBtn(!!V85E.near);
  if(c.lam) return;   // động tác ngắn (cúi làm) không dời chỗ
  v85ePlace(exitP); PLAYER.moving = false;
  try { followCam = true; } catch(e){}
}
function v85ePlace(p){
  const o = v46ToOld(p[0], p[1]); PLAYER.x = o[0]; PLAYER.y = o[1];
  PLAYER.path = []; PLAYER.queue = []; PLAYER.cur = null;
  if(typeof v46Raw === 'function' && typeof v46ZoneNew === 'function'){
    const z = v46Raw(o[0]) ? null : v46ZoneNew(p[0], p[1]);
    PLAYER._z = z ? z.id : null; PLAYER._lx = o[0]; PLAYER._ly = o[1];
  }
  try { V79K.z = p[2] || 0; } catch(e){}
}
function v85eLerp(ray, k){
  if(ray.length < 2) return ray[0]; const L = []; let T = 0; for(let i = 1; i < ray.length; i++){ const d = Math.hypot(ray[i][0] - ray[i - 1][0], ray[i][1] - ray[i - 1][1], ray[i][2] - ray[i - 1][2]); L.push(d); T += d; }
  let s = k*T; for(let i = 1; i < ray.length; i++){ if(s <= L[i - 1] || i === ray.length - 1){ const f = L[i - 1] ? Math.min(1, s/L[i - 1]) : 1, A = ray[i - 1], B = ray[i]; return [A[0] + (B[0] - A[0])*f, A[1] + (B[1] - A[1])*f, A[2] + (B[2] - A[2])*f]; } s -= L[i - 1]; }
  return ray[ray.length - 1];
}
function v85eBoingSfx(){
  try {
    if(typeof ensureAC === 'function') ensureAC();
    if(typeof AC !== 'undefined' && AC && AC.state === 'running' && typeof V39S === 'object' && V39S.vol.sfx > 0 && typeof v39Bus === 'function'){
      const t = AC.currentTime + .005, o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(196, t); o.frequency.exponentialRampToValueAtTime(523.25, t + .162);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .018); g.gain.exponentialRampToValueAtTime(.0001, t + .24);
      o.connect(g); g.connect(v39Bus()); o.start(t); o.stop(t + .26); return;
    }
    if(typeof v78fSfx === 'function') v78fSfx('pop');
  } catch(e){}
}
function v85eWantLeave(){
  if(typeof keys === 'object' && keys && (keys.up || keys.down || keys.left || keys.right)) return true;
  if(typeof SW === 'object' && SW && SW.on) return true;
  if(typeof V60T === 'object' && V60T.act && (V60T.k.up || V60T.k.down || V60T.k.left || V60T.k.right || Math.abs(V60T.fw) > .1)) return true;
  return false;
}
// ---------- vòng cập nhật (chỉ chạy khi đang chơi) ----------
function v85eLoop(){ if(V85E.raf) return; V85E.last = performance.now(); V85E.raf = requestAnimationFrame(v85eStep); }
function v85eStep(now){
  V85E.raf = 0; const c = V85E.cur; if(!c) return;
  const dt = Math.max(0, Math.min(.05, (now - V85E.last)/1000)); V85E.last = now; c.t += dt;
  if(!PLAYER || (typeof v79kWorld === 'function' && !v79kWorld() && !c.lam)){ v85eEnd(); return; }
  if(v85eWantLeave()){ v85eLeave(); if(!V85E.cur) return; }
  const st = c.steps[c.i]; V85E.frame = Math.floor(c.t/.262) % 2;
  V85E.squash = Math.max(0, V85E.squash - dt/.162);
  let curZ = 0;
  if(st.o){ const p = st.ray[0], T = c.t, q = c.q; let x = p[0], y = p[1], z = p[2];
    if(q.k === 'du'){ const A = .25 + .75*(1 - Math.exp(-T*.618)), ph = T*2.2; x += Math.sin(ph)*(q.b ? q.b.w*.236 : 20)*A; z += (1 - Math.cos(ph*2))*9*A; V85E.tilt = Math.sin(ph)*.22*A; }
    else if(q.k === 'nhun'){ const bIdx = Math.floor(T*3.4/Math.PI); if(bIdx !== c.bounce){ c.bounce = bIdx; if(T > .05){ V85E.squash = 1; v85eBoingSfx(); } } z += Math.abs(Math.sin(T*3.4))*42; }
    else if(q.k === 'bap-benh'){ z += (1 + Math.sin(T*2.6))*10; V85E.tilt = Math.cos(T*2.6)*.1; }
    else if(q.k === 'quay'){ const R = q.b ? q.b.w*.3 : 26, ang = T*1.618; x += Math.cos(ang)*R; y = (q.b ? q.b.fy : p[1]) + (Math.sin(ang) >= 0 ? 4 : -2); z += 2; PLAYER.dir = Math.sin(ang) >= 0 ? -1 : 1; }
    else if(q.k === 'treo'){ z += V85E.keo > 0 ? 10*Math.sin(Math.min(1, V85E.keo)*Math.PI) : Math.sin(T*1.6)*2; V85E.keo = Math.max(0, V85E.keo - dt*2.4); }
    curZ = z; v85ePlace([x, y, z]); PLAYER.moving = false;
  } else {
    c.k = Math.min(1, c.k + dt/st.s);
    const u = st.tu === 'truot' ? Math.pow(c.k, V85E_PHI) : c.k;   // cầu tuột tăng tốc cuối máng theo φ
    const p = v85eLerp(st.ray, u); curZ = p[2] || 0;
    v85ePlace(p);
    if(st.tu === 'truot'){ PLAYER.moving = false; v85eDirRay(st.ray); }
    else { PLAYER.moving = true; PLAYER.walk = (PLAYER.walk || 0) + dt*8; }
    if(c.k >= 1){
      if(st.het){ if(st.tu === 'truot') try { if(typeof v78fSfx === 'function') v78fSfx('drop'); } catch(e){} v85eEnd(); return; }
      c.i++; c.k = 0; c.t = 0;
      const nx = c.steps[c.i];
      if(nx && nx.tu === 'truot'){ v85eDirRay(nx.ray); PLAYER._v81f = PLAYER.dir < 0 ? 'l' : 'r'; try { if(typeof v78fSfx === 'function') v78fSfx('whoosh'); } catch(e){} }
    }
  }
  // máy quay nâng nhẹ khi leo cao (như v79k)
  if(curZ > 2 && !(typeof V60T === 'object' && V60T.act) && typeof cam === 'object'){
    try { followCam = false; const qp = v46Pos(PLAYER), k = Math.min(1, dt*8);
      cam.x += (qp[0] - cam.x)*k; cam.y += (qp[1] - 20 - curZ*.85 - cam.y)*k; if(typeof clampCam === 'function') clampCam(); } catch(e){}
  } else if(curZ <= 2 && typeof followCam !== 'undefined' && !followCam && !(typeof V60T === 'object' && V60T.act)){
    followCam = true;
  }
  v85eLoop();
}
// ---------- vẽ tư thế & tên trên đầu ----------
function v85eDrawPose(a, tu, z, origFn, args){
  const A = typeof V83F === 'object' && V83F.at && V83F.at['v85-tuthe'], im = v85eTuTheImg();
  const q = A && (A.spr[tu + '-' + (V85E.frame + 1)] || A.spr[tu + '-1']);
  if(z > 1){
    const rs = Math.max(.45, 1 - z/260);
    ctx.fillStyle = 'rgba(10,8,20,.24)'; ctx.beginPath(); ctx.ellipse(0, 0, 8*rs, 2.6*rs, 0, 0, Math.PI*2); ctx.fill();
  }
  if(q && im){
    const sc = q[3] > 52 ? 38/q[3] : 1, dw = Math.round(q[2]*sc), dh = Math.round(q[3]*sc);
    const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.save(); if(z > .5) ctx.translate(0, -z);
    if(a.dir < 0 && tu !== 'leo' && tu !== 'treo') ctx.scale(-1, 1);
    if(V85E.tilt) ctx.rotate(V85E.tilt);
    if(V85E.squash > 0){ const sq = V85E.squash*.16; ctx.scale(1 + sq, 1 - sq); }
    ctx.drawImage(im, q[0], q[1], q[2], q[3], Math.round(-dw/2), Math.round(-dh), dw, dh);
    ctx.restore(); ctx.imageSmoothingEnabled = ys; return;
  }
  // chưa có ảnh tư thế: dịch lên độ cao z trước rồi mới xoay/thu người quanh nhân vật
  ctx.save();
  if(z > .5) ctx.translate(0, -z);
  const d = a.dir < 0 ? -1 : 1;
  if(tu === 'nam-ngam'){ ctx.translate(0, -6); ctx.rotate(-Math.PI/2*d); }
  else if(tu === 'truot'){ ctx.translate(0, -10); ctx.rotate(-.38*d); ctx.translate(0, 10); }
  else if(tu === 'ngoi' || tu === 'du'){ ctx.translate(0, 5); ctx.scale(1, .87); if(V85E.tilt) ctx.rotate(V85E.tilt); }
  else if(tu === 'treo'){ const pull = V85E.keo > 0 ? Math.sin(Math.min(1, V85E.keo)*Math.PI)*3 : 0; ctx.translate(0, -pull); }
  else if(tu === 'cui-lam'){ ctx.translate(0, 3); ctx.rotate(.22*d); }
  if(V85E.squash > 0){ const sq = V85E.squash*.16; ctx.scale(1 + sq, 1 - sq); }
  const hasV79k = typeof V79K === 'object' && V79K, keepZ = hasV79k ? V79K.z : 0;
  if(hasV79k) V79K.z = 0;
  try { return origFn.apply(this, args); } finally { if(hasV79k) V79K.z = keepZ; ctx.restore(); }
}
const v85eDB0 = drawBody;
drawBody = function(a, swim){
  const c = V85E.cur; if(!c || typeof PLAYER === 'undefined' || a !== PLAYER) return v85eDB0.apply(this, arguments);
  const st = c.steps[c.i] || {}, tu = st.tu || 'ngoi', z = typeof v79kZ === 'function' ? v79kZ() : 0;
  return v85eDrawPose.call(this, a, tu, z, v85eDB0, arguments);
};
if(typeof v72Lift === 'function'){
  const v85eLF0 = v72Lift;
  v72Lift = function(a){
    let h = v85eLF0(a);
    const c = V85E.cur;
    if(c && typeof PLAYER !== 'undefined' && a === PLAYER){
      const st = c.steps[c.i] || {};
      if(st.tu === 'nam-ngam') h -= 18;
      else if(st.tu === 'ngoi' || st.tu === 'du') h -= 4;
    }
    return h;
  };
}
if(typeof v60tDrawItem === 'function'){
  const v85e60D0 = v60tDrawItem;
  v60tDrawItem = function(g, o, C, se, dt, dark){
    if(o && o.t === 0){
      const zH = typeof v79kZ === 'function' ? v79kZ() : 0, c = V85E.cur;
      if(zH > .5 || c){
        const z = o.z, k = C.F/z, sx = C.bw/2 + ((o.x - C.cX)*C.rx + (o.y - C.cY)*C.ry)*k, sy = C.yh + C.H*k;
        const a = o.r, ride = !!a.cycling, mv = !!(a.moving || V60T.mv), sq = C.H/Math.hypot(z, C.H), rs = Math.max(.45, 1 - zH/260);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .3*rs; g.fillStyle = '#000';
        g.beginPath(); g.ellipse(sx, sy, (ride ? 9 : 10)*k*rs, (ride ? 16 : 10)*k*sq*rs, 0, 0, 7); g.fill(); g.globalAlpha = 1;
        const st = c ? (c.steps[c.i] || {}) : {}, tu = st.tu || '';
        let ang = Math.max(-.12, Math.min(.12, V60T.turn*(ride ? .14 : .06))) + (V85E.tilt || 0);
        if(tu === 'nam-ngam') ang = -Math.PI/2; else if(tu === 'truot') ang = -.38;
        const cs = Math.cos(ang), sn = Math.sin(ang), scY = (tu === 'ngoi' || tu === 'du') ? .87 : 1;
        g.setTransform(k*cs, k*sn, -k*sn*scY, k*cs*scY, sx, sy - zH*k + (tu === 'ngoi' || tu === 'du' ? 5*k : 0));
        v60tBack(g, a, mv, a.walk || V60T.walk || 0, ride);
        g.globalAlpha = 1; return;
      }
    }
    return v85e60D0.apply(this, arguments);
  };
}
// đang chơi thì không đi; Space khi treo xà = kéo xà; Space khi khác = không nhảy
if(typeof canMove === 'function'){ const cm0 = canMove; canMove = function(ox, oy, nx, ny){ if(V85E.cur && typeof PLAYER !== 'undefined' && PLAYER && ox === PLAYER.x && oy === PLAYER.y) return false; return cm0(ox, oy, nx, ny); }; }
if(typeof v79kJump === 'function'){ const j0 = v79kJump; v79kJump = function(){ const c = V85E.cur; if(c){ if(c.q.k === 'treo' && V85E.keo <= 0){ V85E.keo = 1; c.keo = (c.keo || 0) + 1; try { toast('🤸 Kéo xà: ' + c.keo + (c.keo % 5 === 0 ? ' — giỏi quá!' : '')); } catch(e){} } return false; } return j0.apply(this, arguments); }; }
// ---------- gợi ý "E · …" + nút E điện thoại ----------
function v85eEnsureCss(){
  if(V85E.pill) return;
  const st = document.createElement('style');
  st.textContent = '#v85ePill{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 110px);max-width:calc(100vw - 180px);transform:translate(-50%,10px);opacity:0;pointer-events:none;z-index:55;' +
    'display:flex;align-items:center;gap:10px;padding:6px 16px 6px 6px;border-radius:26px;background:rgba(40,28,16,.84);color:#fff8e6;font:800 16px/1.618 Nunito,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity 262ms cubic-bezier(.2,.8,.2,1),transform 262ms cubic-bezier(.2,.8,.2,1)}' +
    '#v85ePill.on{opacity:1;transform:translate(-50%,0)}#v85ePill b{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:6px;background:#ffd23f;color:#3a2410;font-size:16px}' +
    'body.v32phone:not(.v32land) #v85ePill{left:12px;max-width:calc(100vw - 100px);padding:5px 12px;font-size:14px;transform:translate(0,10px)}body.v32phone:not(.v32land) #v85ePill.on{transform:translate(0,0)}' +
    '@media (pointer:coarse){#v85ePill b{display:none}#v85ePill{padding-left:16px}}@media (orientation:landscape) and (max-height:480px){#v85ePill{bottom:68px}}' +
    'body.v32phone.v85e-has #stage #mBtnE{display:grid!important;width:68px;height:68px;font-size:22px;transition:transform 162ms cubic-bezier(.2,.8,.2,1),background 262ms;animation:v85ePop 162ms cubic-bezier(.2,.8,.2,1)}' +
    'body.v32phone.v85e-has #stage #mBtnE:active{transform:scale(.92)}' +
    'body.v32phone.v85e-has.v85e-play #stage #mBtnE{background:#fff8e6;color:#3a2410;border-color:#ffd23f;font-size:16px;font-weight:800}' +
    '@media (orientation:landscape) and (max-height:500px){body.v32phone.v85e-has #stage #mBtnE{width:58px;height:58px;font-size:20px}}' +
    '@media (max-width:480px){body.v32phone.v85e-has #v70eGo.v53cEnter{left:calc(50% - 40px);max-width:calc(100vw - 110px);padding:8px 14px;font-size:16px;overflow:hidden;text-overflow:ellipsis}}' +
    '@keyframes v85ePop{from{transform:scale(.82);opacity:.5}to{transform:scale(1);opacity:1}}';
  document.head.appendChild(st);
  const el = V85E.pill = document.createElement('div'); el.id = 'v85ePill'; document.body.appendChild(el);
}
function v85eMobileBtn(on){
  if(typeof document === 'undefined' || !document.body) return;
  v85eEnsureCss();
  const play = !!V85E.cur, show = !!on && (play || !!V85E.near);
  if(document.body.classList.contains('v85e-has') !== show) document.body.classList.toggle('v85e-has', show);
  if(document.body.classList.contains('v85e-play') !== play) document.body.classList.toggle('v85e-play', play);
  const be = document.getElementById('mBtnE');
  if(!be) return;
  if(play){ if(be.dataset.v85 !== 'stop'){ be.dataset.v85 = 'stop'; be.textContent = 'Thôi'; be.setAttribute('aria-label', 'Thôi hoạt động (E)'); } }
  else if(show && V85E.near){ const ic = V85E.near.a.ic || V85E_IC[V85E.near.k] || 'E';
    if(be.dataset.v85 !== ic){ be.dataset.v85 = ic; be.textContent = ic; be.setAttribute('aria-label', V85E.near.a.nhan || 'Chơi (E)'); } }
  else if(be.dataset.v85){ delete be.dataset.v85; be.textContent = 'E'; be.setAttribute('aria-label', 'Vào cửa / tương tác'); }
}
function v85ePill(q){
  v85eEnsureCss(); const el = V85E.pill;
  if(!q){ if(el.classList.contains('on')) el.classList.remove('on'); return; }
  const t = (q.a.ic || V85E_IC[q.k] || '✋') + ' ' + (q.a.nhan || 'Chơi'); if(el.dataset.t !== t){ el.dataset.t = t; el.innerHTML = '<b>E</b><span></span>'; el.lastChild.textContent = t; }
  if(!el.classList.contains('on')) el.classList.add('on');
}
function v85eScan(){
  try {
    if(V85E.cur){
      if(!PLAYER || (typeof v79kWorld === 'function' && !v79kWorld() && !V85E.cur.lam)){ v85eEnd(); return; }
      v85ePill(null); v85eMobileBtn(true); return;
    }
    const blocked = (typeof NEAR_DOOR !== 'undefined' && NEAR_DOOR) ||
      (typeof V79K === 'object' && (V79K.mode || (typeof v79kNear === 'function' && v79kNear()))) ||
      (typeof down === 'function' && typeof PLAYER !== 'undefined' && PLAYER && down(PLAYER));
    const n = blocked ? null : (v85eFree() ? v85eNear() : null);
    V85E.near = n; v85ePill(n); v85eMobileBtn(!!n);
  } catch(e){ V85E.near = null; v85eMobileBtn(false); }
}
// ---------- phím + nút E điện thoại ----------
function v85eE(){
  if(V85E.cur){ v85eLeave(); return true; }
  if(typeof NEAR_DOOR !== 'undefined' && NEAR_DOOR) return false;
  if(typeof PLAYER !== 'undefined' && PLAYER && typeof down === 'function' && down(PLAYER)) return false;
  if(typeof V79K === 'object' && (V79K.mode || (typeof v79kNear === 'function' && v79kNear()))) return false;
  const n = V85E.near || (v85eFree() ? v85eNear() : null); if(!n) return false;
  return v85eStart(n);
}
function v85eKey(e){
  const tg = e.target && e.target.tagName; if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (e.target && e.target.isContentEditable) || e.ctrlKey || e.metaKey || e.altKey) return;
  if(typeof v79kWorld === 'function' && !v79kWorld()){ if(V85E.cur && !V85E.cur.lam) v85eEnd(); return; }
  if(e.code === 'KeyE'){ if(e.repeat){ if(V85E.cur || V85E.near) e.preventDefault(); return; } if(v85eE()){ e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if(V85E.cur && /^(Arrow|Key[WASD])$/.test(e.code)){ e.preventDefault(); e.stopImmediatePropagation(); v85eLeave(); }
}
function v85eInit(){
  if(/[?&]nov85e/.test(location.search)){ V85E.on = false; return; }
  v85eEnsureCss();
  window.addEventListener('keydown', v85eKey, true);
  const be = document.getElementById('mBtnE'); if(be) be.addEventListener('click', e => { if(v85eE()){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  setInterval(() => { v85eScan(); if(V85E.cur && v85eWantLeave()) v85eLeave(); }, 162);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v85e = {V85E, v85Act, v85ActNguon, v85eBuild, v85eDs, v85eNear, v85eStart, v85eLeave, v85eEnd, v85eE, v85eScan};
}
if(typeof v83fInit === 'function'){ const v85ePrev = v83fInit; v83fInit = function(){ const r = v85ePrev.apply(this, arguments); try { v85eInit(); } catch(e){ console.warn('v85e', e); } return r; }; }
