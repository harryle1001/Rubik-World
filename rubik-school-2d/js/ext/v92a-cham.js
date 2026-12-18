// v92 · GIAO DIỆN CHẠM LÀ LÀM: HUD gọn 5 thứ (thanh dụng cụ dọc, đồng hồ + sức, túi, sổ, bản đồ tròn)
// + điện thoại: chạm đất tự tìm đường tới, chạm người/vật tới nơi tự tương tác; máy tính: phím đầy đủ. Tắt: ?nov92
const V92 = {on: !/[?&]nov92(&|$)/.test(location.search), PHI: 1.61803, dang: null, moc: null, lan: null};

// ---------- tiện ích ----------
function v92HienThat(e){
  if(!e || e.hidden) return false;
  try {
    const s = getComputedStyle(e);
    if(s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  } catch(err){ return false; }
}
function v92UiBusy(){
  try {
    if(typeof V89 === 'object' && V89 && V89.mo) return true;
    const hoi = document.getElementById('v91Hoi'); if(hoi && v92HienThat(hoi)) return true;
    if(typeof V78L !== 'undefined' && V78L && V78L.st && V78L.st !== 'off') return true;
    if(typeof V32 === 'object' && V32 && (V32.mapOpen || V32.menuOpen)) return true;
    if(typeof openModal !== 'undefined' && openModal) return true;
    if(typeof V67S !== 'undefined' && V67S && V67S.on) return true;
    if(typeof V51T !== 'undefined' && V51T && V51T.open) return true;
    if(typeof V66T !== 'undefined' && V66T && V66T.panel) return true;
    if(typeof V85B === 'object' && V85B && V85B.tui && V85B.tui.classList && V85B.tui.classList.contains('on') && v92HienThat(V85B.tui)) return true;
    if(typeof V70S === 'object' && V70S && V70S.ui){
      if(v92HienThat(V70S.ui.book)) return true;
      if(v92HienThat(V70S.ui.dlg)) return true;
    }
    if(v92HienThat(document.getElementById('v78sCard'))) return true;
    const ov = document.getElementById('v78lOv'); if(ov && !ov.classList.contains('v93') && v92HienThat(ov)) return true;
  } catch(e){}
  return false;
}
function v92ChoiDuoc(){
  if(!V92.on) return false;
  try {
    if(typeof v89Choi === 'function' && !v89Choi()) return false;
  } catch(e){ return false; }
  if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible || !PLAYER.controlled) return false;
  if(typeof V79K === 'object' && V79K && V79K.mode) return false;
  if(typeof v79kWorld === 'function'){ try { if(!v79kWorld()) return false; } catch(e){} }
  if(v92UiBusy()) return false;
  return true;
}
function v92Snap(){
  try {
    if(typeof followCam !== 'undefined') followCam = true;
    if(typeof v46CamT === 'function' && typeof PLAYER !== 'undefined' && PLAYER){
      const t = v46CamT(PLAYER);
      if(Array.isArray(t) && Number.isFinite(t[0]) && Number.isFinite(t[1])){
        cam.x = t[0]; cam.y = t[1] - 20;
        if(typeof clampCam === 'function') clampCam();
      }
    }
  } catch(e){}
}
function v92KhoaToa(x, y){
  try {
    if(typeof LOCKS === 'undefined' || !LOCKS || !LOCKS.length || typeof PROF === 'undefined' || !PROF || typeof v46ToOld !== 'function') return false;
    const o = v46ToOld(x, y), lv = PROF.level || 0;
    for(const z of LOCKS){ if(!z || !z.r) continue; if((z.lvl || 0) > lv && inside(z.r, o[0], o[1])) return true; }
  } catch(e){}
  return false;
}
function v92DatDuoc(x, y){
  if(!Number.isFinite(x) || !Number.isFinite(y)) return false;
  if(typeof canMove !== 'function' || typeof v46ToOld !== 'function') return false;
  try {
    const o = v46ToOld(x, y);
    for(const [dx, dy] of [[10,0],[-10,0],[0,10],[0,-10],[7,7],[-7,7],[7,-7],[-7,-7],[3,0],[-3,0],[0,3],[0,-3]]){
      const o2 = v46ToOld(x + dx, y + dy);
      try { if(canMove(o2[0], o2[1], o[0], o[1])) return true; } catch(e){}
    }
  } catch(e){}
  return false;
}
function v92DiemCanh(qx, qy, p, cach){
  cach = cach || 28;
  const d0 = Math.hypot(p[0] - qx, p[1] - qy);
  if(d0 <= cach + 4 && !v92KhoaToa(p[0], p[1]) && v92DatDuoc(p[0], p[1])) return [p[0], p[1]];
  const base = Math.atan2(p[1] - qy, p[0] - qx);
  const offs = [0, .382, -.382, .786, -.786, 1.2, -1.2, 1.618, -1.618, 2.2, -2.2, 3.14159];
  const cs = [cach, cach*.786, cach*1.27, cach*1.618];
  for(const c of cs) for(const o of offs){
    const a = base + o, x = qx + Math.cos(a)*c, y = qy + Math.sin(a)*c;
    if(!v92KhoaToa(x, y) && v92DatDuoc(x, y)) return [x, y];
  }
  return null;
}
function v92Huy(){
  if(!V92.dang) return;
  V92.dang = null;
  try { keys.left = keys.right = keys.up = keys.down = false; } catch(e){}
  try { if(typeof PLAYER !== 'undefined' && PLAYER){ PLAYER._gx = 0; PLAYER._gy = 0; } } catch(e){}
}
// ô ruộng dưới điểm chạm: trả miền điểm đứng [x0..x1] × [p[1]-6 ∈ y0..y1] nằm trong cả ô 26px lẫn ruộng
function v92OFarm(wx, wy){
  try {
    if(typeof V85F !== 'object' || !V85F.on || typeof v85fO !== 'function' || typeof v85fR !== 'function' || typeof v85fCellOk !== 'function') return null;
    const hit = v85fO(wx, wy); if(!hit) return null;
    const O = typeof V85F_O === 'number' ? V85F_O : 26, b = v85fR(hit.r);
    const hop = (gx, gy) => ({ x0: Math.max(b.x0 + 1, gx*O), x1: Math.min(b.x1 - 1, gx*O + O - 1), y0: Math.max(b.y0 + 1, gy*O), y1: Math.min(b.y1 - 1, gy*O + O - 1) });
    let gx = hit.gx, gy = hit.gy, q = hop(gx, gy);
    if((q.x1 - q.x0) < 12 || (q.y1 - q.y0) < 12){
      const ung = [[hit.gx + (wx > (b.x0 + b.x1)/2 ? -1 : 1), hit.gy], [hit.gx, hit.gy + (wy > (b.y0 + b.y1)/2 ? -1 : 1)]];
      for(const [ax, ay] of ung){
        if(!v85fCellOk(ax, ay)) continue;
        const w = hop(ax, ay);
        if((w.x1 - w.x0) >= 12 && (w.y1 - w.y0) >= 12){ gx = ax; gy = ay; q = w; break; }
      }
    }
    if((q.x1 - q.x0) < 4 || (q.y1 - q.y0) < 4) return null;
    return { gx, gy, x0: q.x0, x1: q.x1, y0: q.y0 + 6, y1: q.y1 + 6 };
  } catch(e){ return null; }
}
function v92TimNguon(id){
  try {
    if(!id || typeof V85E !== 'object' || !Array.isArray(V85E.nguon)) return null;
    for(const fn of V85E.nguon){
      let L = []; try { L = fn() || []; } catch(e){ continue; }
      for(const a of L){
        if(!a) continue;
        const k = a.id || ('nguon:' + a.x + ',' + a.y);
        if(k === id) return { a: a, k: a.kieu || 'lam', b: null, ray: [[a.x, a.y + 2, 0]], x: a.x, y: a.y, r: a.r || 42, id: k };
      }
    }
  } catch(e){}
  return null;
}

// ---------- chạm vào toạ độ đảo (wx, wy) → tìm vật tương tác gần nhất + đặt lệnh đi ----------
function v92ChamToi(wx, wy){
  if(!V92.on || typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible || !Number.isFinite(wx) || !Number.isFinite(wy)) return null;
  v92Huy();
  let p; try { p = v46Pos(PLAYER); } catch(e){ return null; }
  if(!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  const z = (typeof cam === 'object' && cam && Number(cam.z) > 0) ? Math.max(.382, cam.z) : 1;
  const R0 = Math.max(34, 22 / z);
  const now = performance.now();
  let best = null;
  const thu = c => { if(c && Array.isArray(c.dich) && Number.isFinite(c.score) && (!best || c.score < best.score)) best = c; };

  // 1) luống đất nông trại (ưu tiên cao nhất)
  try {
    const o = v92OFarm(wx, wy);
    if(o){
      let dich = null;
      for(const [fx, fy] of [[.5,.5],[.382,.5],[.618,.5],[.5,.382],[.5,.618],[.25,.5],[.75,.5],[.5,.25],[.5,.75],[.382,.382],[.618,.618],[.382,.618],[.618,.382]]){
        const x = o.x0 + (o.x1 - o.x0)*fx, y = o.y0 + (o.y1 - o.y0)*fy;
        if(!v92KhoaToa(x, y) && v92DatDuoc(x, y)){ dich = [x, y]; break; }
      }
      if(dich) thu({ loai: 'dat', vat: 'dat:' + o.gx + ',' + o.gy, dich: dich, q: null, a: null, d: null, gx: o.gx, gy: o.gy, score: 0 });
    }
  } catch(e){}

  // 2) người (NPC)
  try {
    if(typeof agents !== 'undefined' && Array.isArray(agents)){
      for(const a of agents){
        if(!a || a === PLAYER || a.isPlayer || a.hidden) continue;
        let q; try { q = v46Pos(a); } catch(e){ continue; }
        if(!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
        const cx = q[0], cy = q[1] - 16, dn = Math.hypot(cx - wx, cy - wy);
        if(dn >= R0) continue;
        let dich = v92DiemCanh(q[0], q[1], p, 32);
        if(!dich){ const dd = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, c = 32; dich = [q[0] + (p[0] - q[0])*c/dd, q[1] + (p[1] - q[1])*c/dd]; }
        if(v92KhoaToa(dich[0], dich[1])) continue;
        const mo = (a.visible === false || a.fr === false) ? .618 : 0;
        thu({ loai: 'npc', vat: a.id || a.name || 'người', dich: dich, q: null, a: a, d: null, score: dn / R0 + mo });
      }
    }
  } catch(e){}

  // 3) điểm E tĩnh (bờ nước câu cá, xích đu, cầu tuột, ghế…)
  try {
    if(typeof v85eBuild === 'function'){
      for(const q of v85eBuild()){
        if(!q || !Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
        const R = Math.max(q.r || 34, 22 / z);
        const dx = q.x - wx, dy = q.y - wy;
        if(Math.abs(dx) >= R || Math.abs(dy) >= R) continue;
        const dn = Math.hypot(dx, dy * 1.272); if(dn >= R) continue;
        if(q.a && q.a.dk){ try { if(!q.a.dk(q.a)) continue; } catch(e){ continue; } }
        const dich = v92DiemCanh(q.x, q.y, p, 30);
        if(!dich || v92KhoaToa(dich[0], dich[1])) continue;
        thu({ loai: 'e', vat: (q.a && (q.a.id || q.a.nhan)) || q.k || 'vật', dich: dich, q: q, a: q.a, d: null, score: dn / R });
      }
    }
  } catch(e){}

  // 4) nguồn động (thùng bán, máy chế tạo, bàn chế tạo, bếp, vật nuôi, hố cây…)
  try {
    if(typeof V85E === 'object' && V85E && Array.isArray(V85E.nguon)){
      for(const fn of V85E.nguon){
        let L = []; try { L = fn() || []; } catch(e){ continue; }
        for(const a of L){
          if(!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) continue;
          const r = Math.max(a.r || 42, 22 / z);
          const dn = Math.hypot(a.x - wx, a.y - wy); if(dn >= r) continue;
          const dich = v92DiemCanh(a.x, a.y, p, Math.min(30, (a.r || 42) * .618));
          if(!dich || v92KhoaToa(dich[0], dich[1])) continue;
          const id = a.id || ('nguon:' + a.x + ',' + a.y);
          thu({ loai: 'nguon', vat: a.id || a.nhan || 'nguồn', dich: dich, q: { a: a, k: a.kieu || 'lam', b: null, ray: [[a.x, a.y + 2, 0]], x: a.x, y: a.y, r: a.r || 42, id: id }, a: a, d: null, score: dn / r });
        }
      }
    }
  } catch(e){}

  // 5) cửa
  try {
    if(typeof DOORS === 'function' && typeof v46ToNew === 'function'){
      const Rd = Math.max(34, 26 / z);
      for(const d of DOORS()){
        if(!d) continue;
        let q; try { q = v46ToNew(d.x, d.y); } catch(e){ continue; }
        if(!Array.isArray(q) || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
        const dn = Math.hypot(q[0] - wx, q[1] - wy); if(dn >= Rd) continue;
        const dich = v92DiemCanh(q[0], q[1], p, 30);
        if(!dich || v92KhoaToa(dich[0], dich[1])) continue;
        thu({ loai: 'cua', vat: d.n || 'cửa', dich: dich, q: null, a: null, d: d, score: dn / Rd });
      }
    }
  } catch(e){}

  let cand = best;
  if(!cand){
    // đất trống: đứng được thì đi thẳng tới; vướng nước / khoá thì co dần về phía người chơi
    cand = { loai: 'di', vat: null, dich: [wx, wy], q: null, a: null, d: null, score: 2 };
    if(v92KhoaToa(wx, wy)){ cand.khong = true; }
    else if(!v92DatDuoc(wx, wy)){
      let ok = null;
      for(const t of [.786, .618, .5, .382, .25, .162]){
        const x = p[0] + (wx - p[0])*t, y = p[1] + (wy - p[1])*t;
        if(!v92KhoaToa(x, y) && v92DatDuoc(x, y)){ ok = [x, y]; break; }
      }
      if(ok) cand.dich = ok; else cand.khong = true;
    }
  } else if(v92KhoaToa(cand.dich[0], cand.dich[1])) cand.khong = true;

  const dich = [cand.dich[0], cand.dich[1]];
  const kq = { dich: [dich[0], dich[1]], vat: cand.vat == null ? null : cand.vat };
  V92.lan = { loai: cand.loai, vat: kq.vat, dich: [dich[0], dich[1]] };
  if(!cand.khong){
    V92.dang = { dich: dich, vat: cand.vat, loai: cand.loai, q: cand.q || null, a: cand.a || null, d: cand.d || null, gx: cand.gx, gy: cand.gy, den: now + 6000, pts: null, i: 0, ptCu: p.slice(), tiDo: now, keo: 0, vong: 0 };
    V92.moc = { x: dich[0], y: dich[1], den: now + 524 };
  } else { V92.moc = null; }
  return kq;
}

function v92TuongTac(d){
  if(!d) return;
  if(d.loai === 'npc'){
    const a = d.a;
    if(a && typeof V78R_FR !== 'undefined' && V78R_FR && V78R_FR.some(f => f.id === a.id)){ try { v78rTalk(a.id); } catch(e){} }
    return;
  }
  if(d.loai === 'dat'){
    try {
      const L = typeof v85fHanh === 'function' ? (v85fHanh() || []) : [];
      const a = L.find(x => x && x.id === ('o:' + d.gx + ',' + d.gy));
      if(a && typeof v85eStart === 'function') v85eStart({ a: a, k: a.kieu || 'lam', b: null, ray: [[a.x, a.y + 2, 0]], x: a.x, y: a.y, r: a.r || 30, id: a.id });
    } catch(e){}
    return;
  }
  if(d.loai === 'e'){
    try {
      let q = null; const id = d.q && d.q.id;
      if(id && typeof v85eBuild === 'function'){ const B = v85eBuild() || []; q = B.find(x => x && x.id === id) || null; }
      if(!q) q = d.q;
      if(q && typeof v85eStart === 'function') v85eStart(q);
    } catch(e){}
    return;
  }
  if(d.loai === 'nguon'){
    try {
      let q = v92TimNguon(d.q && d.q.id);
      if(!q) q = d.q;
      if(q && typeof v85eStart === 'function') v85eStart(q);
    } catch(e){}
    return;
  }
  if(d.loai === 'cua'){
    try { if(d.d && typeof d.d.f === 'function') d.d.f(); } catch(e){}
    return;
  }
}

// đi thẳng được không (lấy mẫu 10px theo đúng luật canMove của game)
function v92DiDuoc(ax, ay, bx, by){
  try {
    const L = Math.hypot(bx - ax, by - ay); if(L < 1) return true;
    if(typeof canMove !== 'function' || typeof v46ToOld !== 'function') return true;
    const n = Math.max(1, Math.ceil(L / 10));
    let o0 = v46ToOld(ax, ay);
    for(let i = 1; i <= n; i++){
      const o1 = v46ToOld(ax + (bx - ax)*i/n, ay + (by - ay)*i/n);
      if(!canMove(o0[0], o0[1], o1[0], o1[1])) return false;
      o0 = o1;
    }
    return true;
  } catch(e){ return false; }
}
function v92DuongThang(pts){
  for(let i = 0; i < pts.length - 1; i++) if(!v92DiDuoc(pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1])) return false;
  return true;
}
// A* cục bộ (lưới 16px, vùng bao quanh a–b nới 140px) khi đường thẳng bị chặn; null nếu không có lối
function v92TimDuong(a, b, C){
  try {
    if(typeof canMove !== 'function' || typeof v46ToOld !== 'function') return null;
    C = C || 16;
    const x0 = Math.min(a[0], b[0]) - 140, y0 = Math.min(a[1], b[1]) - 140;
    const cols = Math.ceil((Math.max(a[0], b[0]) + 140 - x0) / C) + 1, rows = Math.ceil((Math.max(a[1], b[1]) + 140 - y0) / C) + 1;
    if(cols < 2 || rows < 2 || cols * rows > 6000) return null;
    const N = cols * rows, cx = i => x0 + i*C, cy = j => y0 + j*C;
    const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const si = cl(Math.round((a[0] - x0)/C), 0, cols - 1), sj = cl(Math.round((a[1] - y0)/C), 0, rows - 1);
    const ti = cl(Math.round((b[0] - x0)/C), 0, cols - 1), tj = cl(Math.round((b[1] - y0)/C), 0, rows - 1);
    const g = new Float64Array(N).fill(1e18), prev = new Int32Array(N).fill(-1), dong = new Uint8Array(N);
    const okc = new Int8Array(N).fill(-1);
    const ok = k => { if(okc[k] >= 0) return okc[k] === 1; const i = k % cols, j = (k - i)/cols; let v = 0; try { if(!v92KhoaToa(cx(i), cy(j)) && v92DatDuoc(cx(i), cy(j))) v = 1; } catch(e){} okc[k] = v; return v === 1; };
    const s = sj*cols + si, t = tj*cols + ti; if(!ok(s) || !ok(t)) return null;
    const heap = [[Math.hypot(ti - si, tj - sj), s]]; g[s] = 0; let tim = false;
    const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while(i > 0){ const p = (i - 1) >> 1; if(heap[p][0] <= heap[i][0]) break; const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if(heap.length){ heap[0] = last; let i = 0; for(;;){ const l = i*2 + 1, r = l + 1; let m = i; if(l < heap.length && heap[l][0] < heap[m][0]) m = l; if(r < heap.length && heap[r][0] < heap[m][0]) m = r; if(m === i) break; const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m; } } return top; };
    let it = 0;
    while(heap.length && it++ < 30000){
      const [, k] = pop(); if(dong[k]) continue; dong[k] = 1; if(k === t){ tim = true; break; }
      const i = k % cols, j = (k - i)/cols;
      for(let dj = -1; dj <= 1; dj++) for(let di = -1; di <= 1; di++){
        if(!di && !dj) continue;
        const ii = i + di, jj = j + dj; if(ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue;
        const k2 = jj*cols + ii; if(dong[k2] || !ok(k2)) continue;
        if(di && dj && (!ok(j*cols + ii) || !ok(jj*cols + i))) continue;
        const ng = g[k] + Math.hypot(di, dj) * C;
        if(ng < g[k2] && v92DiDuoc(cx(i), cy(j), cx(ii), cy(jj))){ g[k2] = ng; prev[k2] = k; push(ng + Math.hypot(ti - ii, tj - jj) * C, k2); }
      }
    }
    if(!tim) return null;
    const raw = []; for(let k = t; k >= 0; k = prev[k]){ raw.push([cx(k % cols), cy((k - (k % cols))/cols)]); if(k === s) break; }
    raw.reverse(); raw[0] = [a[0], a[1]]; raw[raw.length - 1] = [b[0], b[1]];
    // kéo căng dây: bỏ điểm giữa thấy thẳng được
    const out = [raw[0]]; let i = 0;
    while(i < raw.length - 1){ let j = raw.length - 1; while(j > i + 1 && !v92DiDuoc(raw[i][0], raw[i][1], raw[j][0], raw[j][1])) j--; out.push(raw[j]); i = j; }
    return out;
  } catch(e){ return null; }
}

// dấu đích 16px nhấp nháy 2 lần (524ms = 4 × 131ms) rồi tắt — vẽ kèm v46DrawGuide
function v92VeDauDich(){
  const m = V92.moc; if(!m) return;
  const now = performance.now();
  if(now >= m.den){ V92.moc = null; return; }
  if(Math.floor((m.den - now) / 131) % 2 !== 0) return;
  try {
    const z = Math.max(.2, cam.z || 1);
    ctx.save(); ctx.beginPath(); ctx.arc(m.x, m.y, 8 / z, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,210,63,.45)'; ctx.fill();
    ctx.lineWidth = Math.max(2, 2.5 / z); ctx.strokeStyle = '#ffd23f'; ctx.stroke(); ctx.restore();
  } catch(e){}
}

// mỗi khung: đi theo đường đã tìm bằng chính keys + canMove; tới nơi thì tự tương tác
function v92Buoc(dt){
  const d = V92.dang; if(!d) return;
  const now = performance.now();
  if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible || !PLAYER.controlled || now > d.den ||
     (typeof v79kWorld === 'function' && !v79kWorld()) || (typeof V79K === 'object' && V79K && V79K.mode) ||
     (typeof V85E === 'object' && V85E && V85E.cur) || (typeof down === 'function' && down(PLAYER)) || v92UiBusy()){
    v92Huy(); return;
  }
  try { followCam = true; } catch(e){}
  dt = Number.isFinite(dt) && dt > 0 ? Math.min(.1, dt) : .016;
  const p = v46Pos(PLAYER);
  if(!d.pts){
    let pts = null;
    try { if(typeof v46Route === 'function') pts = v46Route(p.slice(), d.dich.slice()); } catch(e){}
    if(Array.isArray(pts) && pts.length > 1){
      if(!v92DuongThang(pts)){ const a2 = v92TimDuong(p, d.dich); if(a2 && a2.length > 1) pts = a2; }
    } else pts = [p.slice(), d.dich.slice()];
    pts = pts.slice(1);
    let i0 = 0; while(i0 < pts.length - 1 && Math.hypot(pts[i0][0] - p[0], pts[i0][1] - p[1]) < 12) i0++;
    d.pts = pts; d.i = i0; d.tiDo = now; d.ptCu = p.slice();
  }
  const sp = 150, thr = Math.max(2, sp * dt * .75), denEnd = Math.max(7, sp * dt * 1.6), denGiua = Math.max(12, sp * dt * 2);
  let pt = d.pts[d.i], dist = Math.hypot(pt[0] - p[0], pt[1] - p[1]);
  while(d.i < d.pts.length - 1 && dist < denGiua){ d.i++; pt = d.pts[d.i]; dist = Math.hypot(pt[0] - p[0], pt[1] - p[1]); }
  const cuoi = d.i >= d.pts.length - 1;
  if(cuoi && dist < denEnd){
    const tt = { loai: d.loai, vat: d.vat, q: d.q, a: d.a, d: d.d, gx: d.gx, gy: d.gy };
    v92Huy();
    v92TuongTac(tt);
    return;
  }
  // kẹt: gần như không nhích trong 700ms → thử vòng sang bên (tối đa 2 lần) rồi thôi
  const moved = Math.hypot(p[0] - d.ptCu[0], p[1] - d.ptCu[1]);
  if(moved > 12){ d.ptCu = p.slice(); d.tiDo = now; }
  else if(now - d.tiDo > 700){
    if((d.vong || 0) < 2){
      const dx = pt[0] - p[0], dy = pt[1] - p[1], L = Math.hypot(dx, dy) || 1, px = -dy / L * 44, py = dx / L * 44;
      const lua = [[p[0] + px, p[1] + py], [p[0] - px, p[1] - py]].filter(q => !v92KhoaToa(q[0], q[1]) && v92DatDuoc(q[0], q[1]));
      if(lua.length){ d.vong = (d.vong || 0) + 1; d.pts.splice(d.i, 0, lua[0]); d.tiDo = now; d.ptCu = p.slice(); pt = d.pts[d.i]; }
      else { v92Huy(); return; }
    } else { v92Huy(); return; }
  }
  const dx = pt[0] - p[0], dy = pt[1] - p[1];
  keys.left = dx < -thr; keys.right = dx > thr;
  keys.up = dy < -thr; keys.down = dy > thr;
}

(function v92Init(){
 if(!V92.on) return;
 const css=document.createElement('style'); css.textContent=`
 #v92Thanh,#v92Gio,#v92So{display:none;position:fixed;z-index:60;box-sizing:border-box;font:16px/1.1 sans-serif}
 body.v89g #v92Thanh{display:flex;left:max(6px,env(safe-area-inset-left));top:50%;transform:translateY(-50%);flex-direction:column;gap:6px}
 #v92Thanh button,#v92So{width:46px;height:46px;box-sizing:border-box;border:2px solid #5a3b2e;border-radius:6px;background:#fbf1d3;padding:0;cursor:pointer}
 #v92Thanh button.on{border-color:#f4c04e}
 body.v89g #v92So{display:block;right:max(16px,env(safe-area-inset-right));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 62px);font-size:26px}
 body.v89g #v92Gio{display:block;right:calc(max(10px,env(safe-area-inset-right)) + 84px);top:max(6px,env(safe-area-inset-top));width:110px;height:68px;background:#fbf1d3;border:2px solid #5a3b2e;border-radius:6px;padding:2px;color:#352515;pointer-events:none}
 #v92Gio small{display:block;font-size:16px} #v92Gio progress{display:block;width:100%;height:6px}
 body.v89g #v89Btn{border:2px solid #5a3b2e;border-radius:6px;background:#fbf1d3;box-shadow:none}
 body.v88mv #v92Thanh,body.v88mv #v92Gio,body.v88mv #v92So{opacity:.382}
 `;document.head.appendChild(css);
 const thanh=document.createElement('div');thanh.id='v92Thanh';
 for(let i=0;i<5;i++){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Chọn ô dụng cụ '+(i+1));b.onclick=()=>{v85bChon(i);ve()};thanh.appendChild(b)}
 const gio=document.createElement('div');gio.id='v92Gio';gio.setAttribute('aria-label','Giờ và sức');
 const so=document.createElement('button');so.id='v92So';so.type='button';so.textContent='📔';so.setAttribute('aria-label','Sổ Khám Phá');so.onclick=()=>{if(typeof v91So==='function') v91So();else v89Mo('do')};
 document.body.append(thanh,gio,so);
 function ve(){try{const s=v85bS();if(!s)return;thanh.querySelectorAll('button').forEach((b,i)=>{const id=s.thanh[i];b.innerHTML=id?v85bHinh(id,26):'';b.classList.toggle('on',i===s.cam)});const suc=Math.round(v86dSuc());gio.dataset.suc=String(suc);gio.innerHTML='<b>'+fmt(clock)+'</b><small>'+v89Esc(v89Chu('#v86lChip'))+'</small><progress max="100" value="'+suc+'"></progress>';const mn=document.getElementById('mini');if(mn){const mr=mn.getBoundingClientRect();if(mr.width>0){gio.style.right=Math.max(6,innerWidth-mr.left+6)+'px';gio.style.top=Math.max(6,mr.top)+'px'}}}catch(e){}}
 setInterval(ve,1000);ve();window.addEventListener('resize',ve);
 setTimeout(ve,424);setTimeout(ve,1618);
 if(typeof v91So==='function'){const cu=v91So;v91So=function(){const k=cu.apply(this,arguments);const mon={'sinh-hoc':'Sinh học','moi-truong':'Môi trường','khoa-hoc':'Khoa học',toan:'Toán','dia-li':'Địa lí','tieng-viet':'Tiếng Việt'},goi={farm:'trồng cây',cau:'câu cá',nau:'nấu ăn',ban:'bán hàng',ngam:'ngắm cảnh','ban-be':'kết bạn'};const nd=document.querySelector('#v89Tui .nd');if(nd)nd.querySelectorAll('p').forEach(p=>{p.textContent=p.textContent.replace(/^🔒 ([\w-]+) · Thử hoạt động ([\w-]+)$/,(_,m,g)=>'🔒 '+(mon[m]||m)+' · Hãy thử '+(goi[g]||g))});return k}}

 // dấu đích vẽ kèm chỉ đường (mỗi khung render, không thêm vòng vẽ riêng)
 try { if(typeof v46DrawGuide === 'function'){ const gd0 = v46DrawGuide; v46DrawGuide = function(){ gd0.apply(this, arguments); v92VeDauDich(); }; } } catch(e){}

 // J của sổ Hành trình cũ → Sổ Khám Phá (hoặc túi) khi đang chơi
 try { if(typeof v70sBook === 'function'){ const s0 = v70sBook; v70sBook = function(){ if(V92.on && typeof v89Choi === 'function' && v89Choi() && typeof v91So === 'function'){ v91So(); return; } return s0.apply(this, arguments); }; } } catch(e){}

 // nhảy = huỷ lệnh đi (không trôi)
 try { if(typeof v79kJump === 'function'){ const j0 = v79kJump; v79kJump = function(){ v92Huy(); return j0.apply(this, arguments); }; } } catch(e){}

 // vuốt / tự đi = huỷ lệnh đi
 try { if(typeof cancelAuto === 'function'){ const a0 = cancelAuto; cancelAuto = function(){ v92Huy(); return a0.apply(this, arguments); }; } } catch(e){}

 // điều khiển lệnh đi bằng chính keys (bọc ngoài cùng, trước bản swap của v46)
 try { const eu0 = extUpdate; extUpdate = function(dt){ try { v92Buoc(dt); } catch(e){} return eu0.apply(this, arguments); }; } catch(e){}

 // ---------- chạm / chuột trên bản đồ ----------
 function v92TrongHud(x, y){
  for(const id of ['v92Thanh', 'v92Gio', 'v89Btn', 'v92So', 'mini']){
    const e = document.getElementById(id); if(!e) continue;
    try {
      const s = getComputedStyle(e);
      if(s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = e.getBoundingClientRect();
      if(r.width <= 0 || r.height <= 0) continue;
      if(x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2) return true;
    } catch(err){}
  }
  return false;
 }
 let bam = null, truoc = 0, truocX = 0, truocY = 0;
 cvs.addEventListener('pointerdown', e => {
  if(!V92.on) return;
  bam = null;
  if(e.button !== 0) return;
  if(typeof MOB !== 'undefined' && MOB && MOB.pins && MOB.pins.size > 1) return;
  if(v92TrongHud(e.clientX, e.clientY)) return;
  if(!v92ChoiDuoc()) return;
  v92Huy();
  v92Snap();
  bam = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
 }, true);
 cvs.addEventListener('pointermove', e => {
  if(!V92.on || !bam || e.pointerId !== bam.id) return;
  if(Math.hypot(e.clientX - bam.x, e.clientY - bam.y) > 16){ bam = null; v92Huy(); }
 }, true);
 cvs.addEventListener('pointercancel', e => {
  if(!V92.on) return;
  if(bam && (e.pointerId === bam.id || e.pointerId == null)){ bam = null; v92Huy(); }
 }, true);
 cvs.addEventListener('pointerup', e => {
  if(!V92.on || !bam || e.pointerId !== bam.id) return;
  const b = bam; bam = null;
  if(Math.hypot(e.clientX - b.x, e.clientY - b.y) > 16) return;
  if(!v92ChoiDuoc()) return;
  // chặn handler cũ (ui-music-missions) chọn nhân vật = tước quyền điều khiển khi chạm trúng NPC
  e.stopPropagation(); try { drag = null; } catch(err){}
  const now = performance.now();
  if(e.pointerType !== 'mouse' && now - truoc < 262 && Math.hypot(e.clientX - truocX, e.clientY - truocY) < 68){
    truoc = 0; v92Huy();
    try { if(typeof PLAYER !== 'undefined' && PLAYER){ PLAYER._gx = 0; PLAYER._gy = 0; } } catch(err){}
    try { if(typeof v79kJump === 'function') v79kJump(); } catch(err){}
    return;
  }
  truoc = now; truocX = e.clientX; truocY = e.clientY;
  v92Snap();
  const r = cvs.getBoundingClientRect();
  const q = toWorldRaw(e.clientX - r.left, e.clientY - r.top);
  v92ChamToi(q[0], q[1]);
 }, true);

 // ---------- bàn phím ----------
 window.addEventListener('keydown', e => {
  if(!V92.on) return;
  if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)){ v92Huy(); return; }
  if(e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  const t = e.target; if(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
  if(e.code !== 'KeyI' && e.code !== 'Tab') return;
  if(typeof v89Choi !== 'function' || !v89Choi()) return;
  if(typeof V89 === 'object' && V89 && V89.mo){ e.preventDefault(); e.stopImmediatePropagation(); try { v89Dong(); } catch(err){} return; }
  if(e.code === 'KeyI' && typeof V85B === 'object' && V85B && V85B.tui && V85B.tui.classList && V85B.tui.classList.contains('on')) return;
  if(v92UiBusy()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  try { if(typeof v89Mo === 'function') v89Mo(); } catch(err){}
 }, true);
 window.addEventListener('blur', () => { if(V92.on) v92Huy(); });

 if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v92 = {V92, v92ChamToi, v92Huy, v92UiBusy, v92ChoiDuoc, v92Snap, v92DatDuoc, v92KhoaToa, v92OFarm, v92Buoc};
})();
