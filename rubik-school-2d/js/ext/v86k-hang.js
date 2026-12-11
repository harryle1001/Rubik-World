// ================= v86k · KHÁM PHÁ HANG ĐỘNG 21 TẦNG (lõi 6 — nối V86K từ v86k-d-hang.js + hang-tang-1..5.tmj) =================
// - Không quái vật, không thua cuộc, không mất đồ (V86K.quy_tac.quai === false, thua === false).
// - Cứ 5 tầng đổi 1 chủ đề (Hang đá vôi · Suối ngầm · Tinh thể · Mạch quặng · Lòng núi lửa nguội).
// - Khai thác quặng & đá quý theo tỉ lệ từng tầng; mở rương kho báu; giải câu đố chill (tìm màu / xếp hình / Rubik 2×2 / Rubik 3×3 1 mặt) để mở cửa xuống tầng sau.
// - API: v86kVao(tang?) · v86kMoChonTang() · v86kDao(idx) · v86kMoCauDo() · v86kTang(n) · V86K_RT. Tắt: ?nov86k
'use strict';

const V86K_PHI = 1.61803;
const V86K_KHACH_KEY = 'v86k-khach-v1';
const V86K_KHU = {id:'hang-da', dx:2850, dy:-1500, w:280, h:220};
const V86K_RT = {on:true, guest:null, cur:null, raf:0, last:0, keys:{}, el:null, puzEl:null};

// Khai khu Hang đá Rubik + đặt sprite Flow từ atlas 'nature' trước v83fInit
if(!/[?&]nov86k/.test(location.search) && typeof v83fKhu === 'function' && typeof v83fDat === 'function'){
  v83fKhu(V86K_KHU.id, 'Hang đá Rubik', V86K_KHU.dx, V86K_KHU.dy, V86K_KHU.w, V86K_KHU.h, {
    ic:'⛏️', desc:'21 tầng hang động 5 chủ đề · nhặt quặng, đá quý & giải câu đố Rubik', cat:'world'
  });
  v83fDat(V86K_KHU.id, [
    ['cay-thong', .12, .32, {tu:'nature'}], ['cay-thong', .88, .30, {tu:'nature'}],
    ['da-lon', .24, .44, {tu:'nature'}], ['cum-da-reu', .78, .46, {tu:'nature'}],
    ['hang-da', .50, .48, {tu:'nature', s:1.382}],
    ['den-da', .34, .62, {tu:'nature'}], ['den-da', .66, .62, {tu:'nature'}],
    ['da-vua', .18, .76, {tu:'nature'}], ['da-nho', .82, .78, {tu:'nature'}]
  ]);
}

function v86kEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function v86kBang(){ return typeof V86K === 'object' && V86K && Array.isArray(V86K.tang) ? V86K : null; }
function v86kTang(n){
  const b = v86kBang();
  if(!b) return null;
  const i = Math.max(1, Math.min(b.tang.length, n | 0)) - 1;
  return b.tang[i] || null;
}
function v86kNgayIdx(){
  try { if(typeof v86lHom === 'function') return v86lHom().i; } catch(e){}
  if(typeof PROF === 'object' && PROF && PROF.v86 && typeof PROF.v86.ngay === 'number') return PROF.v86.ngay - 1;
  return typeof day === 'number' ? day : 0;
}
function v86kS(){
  const hom = v86kNgayIdx();
  const norm = h => {
    if(!h.cao) h.cao = 1;
    if(!h.giai || typeof h.giai !== 'object') h.giai = {};
    if(!h.ruong || typeof h.ruong !== 'object') h.ruong = {};
    if(!h.moDao || typeof h.moDao !== 'object') h.moDao = {};
    if(h.moNgay !== hom){ h.moNgay = hom; h.moDao = {}; }
    return h;
  };
  if(typeof PROF === 'object' && PROF){
    const v = PROF.v86 || (PROF.v86 = {});
    if(!v.hang || typeof v.hang !== 'object') v.hang = {cao:1, giai:{}, daDao:0, ruong:{}, moNgay:hom, moDao:{}};
    return norm(v.hang);
  }
  if(!V86K_RT.guest){
    try { V86K_RT.guest = JSON.parse(localStorage.getItem(V86K_KHACH_KEY) || 'null') || {cao:1, giai:{}, daDao:0, ruong:{}, moNgay:hom, moDao:{}}; }
    catch(e){ V86K_RT.guest = {cao:1, giai:{}, daDao:0, ruong:{}, moNgay:hom, moDao:{}}; }
  }
  return norm(V86K_RT.guest);
}
function v86kLuu(){
  try {
    if(typeof PROF === 'object' && PROF){ if(typeof saveProfile === 'function') saveProfile(); }
    else localStorage.setItem(V86K_KHACH_KEY, JSON.stringify(v86kS()));
  } catch(e){}
}
function v86kSfx(k){ try { if(typeof v78fSfx === 'function') v78fSfx(k || 'pop'); } catch(e){} }
function v86kMeta(id){
  if(typeof V85B === 'object' && V85B.do && V85B.do[id]) return V85B.do[id];
  if(typeof V86_VAT === 'object' && V86_VAT[id]) return V86_VAT[id];
  return {id, ten:id, ic:'🪨'};
}
function v86kThem(id, n){
  if(typeof v85bThem === 'function'){ v85bThem(id, n, 1); return; }
  if(typeof PROF === 'object' && PROF){ PROF.bag = PROF.bag || {}; PROF.bag[id] = (PROF.bag[id] || 0) + n; }
}
function v86kCo(id){
  try { if(typeof v85bCo === 'function') return v85bCo(id); } catch(e){}
  return (typeof PROF === 'object' && PROF && PROF.bag && PROF.bag[id]) || 0;
}

// ---------- Tạo mỏ đá ngẫu nhiên trên nền đi được của .tmj ----------
function v86kBlocked(m, x, y){
  const r = 5;
  if(x < r + 16 || x > m.pw - r - 16 || y < r + 16 || y > m.ph - r - 16) return true;
  for(const o of m.vc){
    const ox = o.x, oy = o.y, ow = o.width || 16, oh = o.height || 16;
    if(x + r > ox && x - r < ox + ow && y + 2 > oy && y - r < oy + oh) return true;
  }
  return false;
}
function v86kSinhTangNgauNhien(baseMap, tang, hom){
  const tw = baseMap.tw, th = baseMap.th, W = baseMap.W, H = baseMap.H;
  const pw = baseMap.pw, ph = baseMap.ph;
  let seed = ((tang * 2654435761) ^ ((hom + 17) * 2246822519)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const flipX = rnd() < 0.5, flipY = rnd() < 0.5;

  const vc = baseMap.vc.map(o => {
    const ow = o.width || tw, oh = o.height || th;
    return {
      x: flipX ? (pw - o.x - ow) : o.x,
      y: flipY ? (ph - o.y - oh) : o.y,
      width: ow,
      height: oh
    };
  });
  const diem = baseMap.diem.map(d => {
    const x = flipX ? (pw - d.x - d.w) : d.x;
    const y = flipY ? (ph - d.y - d.h) : d.y;
    return Object.assign({}, d, { x, y, cx: x + d.w / 2, cy: y + d.h / 2 });
  });

  const cv = document.createElement('canvas');
  cv.width = pw; cv.height = ph;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.save();
  g.translate(flipX ? pw : 0, flipY ? ph : 0);
  g.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  g.drawImage(baseMap.bg, 0, 0);
  g.restore();

  const cua = diem.find(d => d.loai === 'cua') || diem[0];
  const reachAll = (candVc) => {
    if(!cua) return true;
    const mTmp = { pw, ph, vc: candVc };
    const vis = new Uint8Array(W * H);
    const sx = Math.max(0, Math.min(W - 1, Math.floor(cua.cx / tw)));
    const sy = Math.max(0, Math.min(H - 1, Math.floor(cua.cy / th)));
    const q = [sy * W + sx];
    vis[sy * W + sx] = 1;
    for(let qi = 0; qi < q.length; qi++){
      const cur = q[qi], cx = cur % W, cy = (cur / W) | 0;
      const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      for(const [dx, dy] of dirs){
        const nx = cx + dx, ny = cy + dy;
        if(nx < 1 || nx >= W - 1 || ny < 1 || ny >= H - 1) continue;
        const idx = ny * W + nx;
        if(vis[idx]) continue;
        if(v86kBlocked(mTmp, nx * tw + tw / 2, ny * th + th / 2)) continue;
        vis[idx] = 1;
        q.push(idx);
      }
    }
    return diem.every(d => {
      const tx = Math.max(0, Math.min(W - 1, Math.floor(d.cx / tw)));
      const ty = Math.max(0, Math.min(H - 1, Math.floor(d.cy / th)));
      return !!vis[ty * W + tx];
    });
  };

  // Sinh thêm khối đá ngẫu nhiên theo tầng & ngày, đảm bảo BFS thông mọi điểm tương tác
  const rocks = [];
  const targetRocks = 6 + Math.floor(rnd() * 5);
  for(let tries = 0; tries < 50 && rocks.length < targetRocks; tries++){
    const tx = 2 + Math.floor(rnd() * (W - 4));
    const ty = 2 + Math.floor(rnd() * (H - 4));
    const rx = tx * tw, ry = ty * th, cx = rx + tw / 2, cy = ry + th / 2;
    if(v86kBlocked({ pw, ph, vc }, cx, cy)) continue;
    if(diem.some(d => Math.hypot(d.cx - cx, d.cy - cy) < 42)) continue;
    if(rocks.some(r => Math.hypot(r.x + 8 - cx, r.y + 8 - cy) < 28)) continue;
    const obs = { x: rx, y: ry, width: tw, height: th };
    vc.push(obs);
    if(reachAll(vc)){
      rocks.push(obs);
    } else {
      vc.pop();
    }
  }
  for(const r of rocks){
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(r.x + 2, r.y + 11, 12, 4);
    g.fillStyle = '#5a5046';
    g.fillRect(r.x + 2, r.y + 4, 12, 9);
    g.fillStyle = '#7d7063';
    g.fillRect(r.x + 3, r.y + 3, 10, 6);
    g.fillStyle = '#a39484';
    g.fillRect(r.x + 4, r.y + 4, 5, 2);
  }

  return { file: baseMap.file, tang, flipX, flipY, rocks: rocks.length, tw, th, W, H, pw, ph, bg: cv, vc, diem };
}

function v86kSinhMo(m, tangObj, hom, dugMap){
  const nodes = [];
  const cd = tangObj ? tangObj.chu_de : 'hang-da-voi';
  const ic = cd === 'tinh-the' ? '💎' : cd === 'mach-quang' ? '🟡' : cd === 'long-nui-lua-nguoi' ? '🌋' : '🪨';
  let seed = (((tangObj ? tangObj.so : 1) * 9301) ^ ((hom + 31) * 49297)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for(let tries = 0; tries < 220 && nodes.length < 13; tries++){
    const tx = 2 + Math.floor(rnd() * (m.W - 4));
    const ty = 2 + Math.floor(rnd() * (m.H - 4));
    const x = tx * m.tw + m.tw/2, y = ty * m.th + m.th/2;
    if(v86kBlocked(m, x, y)) continue;
    if(m.diem.some(d => Math.hypot(d.cx - x, d.cy - y) < 34)) continue;
    if(nodes.some(n => Math.hypot(n.x - x, n.y - y) < 34)) continue;
    const idx = nodes.length;
    nodes.push({x, y, ic, gem:rnd() < .26, dug:!!(dugMap && dugMap[idx])});
  }
  return nodes;
}

function v86kChonQuang(tangObj){
  const q = (tangObj && tangObj.quang) || {'da':1};
  const r = Math.random();
  let acc = 0, lastId = 'da';
  for(const id in q){
    lastId = id;
    acc += q[id];
    if(r <= acc) return id;
  }
  return lastId;
}

function v86kDao(idx){
  const c = V86K_RT.cur;
  if(!c || !c.nodes[idx] || c.nodes[idx].dug) return {ok:false, msg:'Mỏ này đã khai thác rồi.'};
  if(typeof v86dSuc === 'function' && v86dSuc() < 2){
    try { toast('😴 Hơi mệt rồi — ăn chút gì hoặc nghỉ ngơi rồi đào tiếp nhé (không mất đồ!).'); } catch(e){}
    return {ok:false, msg:'Hết sức nhẹ (cần 2 ⚡).'};
  }
  if(typeof v86dDoiSuc === 'function') v86dDoiSuc(-2, 'hang');
  const node = c.nodes[idx];
  node.dug = true;
  const s = v86kS();
  s.daDao = (s.daDao || 0) + 1;
  const dTang = s.moDao[c.tang] || (s.moDao[c.tang] = {});
  dTang[idx] = 1;
  const drop = v86kChonQuang(c.t);
  const sl = 1 + (Math.random() < .382 ? 1 : 0);
  v86kThem(drop, sl);
  const got = [`${v86kMeta(drop).ic} ${v86kMeta(drop).ten} ×${sl}`];
  const gemRate = v86kCo('vong-tay-ho-phach') > 0 ? .32 : (node.gem ? .26 : .14);
  if(c.t && Array.isArray(c.t.da_quy) && c.t.da_quy.length && Math.random() < gemRate){
    const gid = c.t.da_quy[Math.floor(Math.random() * c.t.da_quy.length)];
    v86kThem(gid, 1);
    got.push(`${v86kMeta(gid).ic} ${v86kMeta(gid).ten} ×1`);
  }
  v86kLuu();
  v86kSfx('pop');
  try { toast(`⛏️ Nhặt được: ${got.join(' · ')}`); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v86:hang-dao', {detail:{tang:c.tang, drop, sl}})); } catch(e){}
  return {ok:true, got};
}

function v86kMoRuong(dIdx){
  const c = V86K_RT.cur; if(!c) return false;
  const s = v86kS();
  const rTang = s.ruong[c.tang] || (s.ruong[c.tang] = {});
  if(rTang[dIdx] || c.chests[dIdx]){ try { toast('📦 Rương tầng này đã mở rồi.'); } catch(e){} return false; }
  rTang[dIdx] = 1;
  c.chests[dIdx] = 1;
  const q1 = v86kChonQuang(c.t);
  v86kThem(q1, 2);
  v86kThem('go', 2);
  v86kThem('soi-day', 2);
  let gemMsg = '';
  if(c.t && Array.isArray(c.t.da_quy) && c.t.da_quy.length){
    const gid = c.t.da_quy[0];
    v86kThem(gid, 1);
    gemMsg = ` + 1 ${v86kMeta(gid).ic}`;
  }
  v86kLuu();
  v86kSfx('sparkle');
  try { toast(`🎁 Mở rương: +2 ${v86kMeta(q1).ic}, +2 🪵, +2 🪢${gemMsg}!`); } catch(e){}
  return true;
}

// ---------- Câu đố mở cửa tầng hang (chill, không hết giờ, không thua) ----------
function v86kGiaiXong(){
  const c = V86K_RT.cur; if(!c) return;
  c.unlocked = true;
  const s = v86kS(), first = !s.giai[c.tang];
  s.giai[c.tang] = 1;
  if(c.tang < 21 && s.cao < c.tang + 1) s.cao = c.tang + 1;
  v86kLuu();
  v86kSfx('sparkle');
  if(first){
    try { if(typeof reward === 'function' && typeof PROF === 'object' && PROF) reward(13, 21, `Giải đố hang tầng ${c.tang}`, true); } catch(e){}
  }
  try { toast(`✨ Cửa xuống ${c.tang < 21 ? 'tầng ' + (c.tang + 1) : 'lối ra'} đã mở!`); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v86:hang-giai', {detail:{tang:c.tang, cao:s.cao}})); } catch(e){}
}

function v86kMoCauDo(){
  const c = V86K_RT.cur; if(!c || !c.t) return;
  if(c.unlocked){
    try { toast('✨ Câu đố tầng này đã giải — đi tới lối xuống (🚪) nhé!'); } catch(e){}
    return;
  }
  v86kCss();
  const cd = c.t.cau_do || {loai:'tim-mau', do_kho:1, goi_y:'Gom các viên đá cùng màu.'};
  let w = document.getElementById('v86kPuzModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86kPuzModal';
  w.className = 'v86k-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Câu đố hang động');
  const dong = () => { w.remove(); V86K_RT.puzEl = null; };
  w.onclick = e => { if(e.target === w) dong(); };
  document.body.appendChild(w);
  V86K_RT.puzEl = w;

  const cols = ['#ffd23f', '#4fc3f7', '#ff6f91', '#7bc950', '#b06bff', '#ff8a2b'];
  const loaiTen = {'tim-mau':'Tìm cặp màu tinh thể', 'xep-hinh':'Xoay cầu ánh sáng', 'rubik-2x2':'Xoay Rubik 2×2', 'rubik-3x3-1mat':'Xoay Rubik 3×3 (1 mặt)'}[cd.loai] || 'Câu đố Rubik';

  if(cd.loai === 'tim-mau'){
    const pairs = Math.min(6, 3 + Math.floor((cd.do_kho || 1)/2));
    const cards = [];
    for(let i = 0; i < pairs; i++){ cards.push({c:i, ok:false}, {c:i, ok:false}); }
    for(let i = cards.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    let sel = -1;
    const ve = () => {
      const done = cards.every(x => x.ok);
      w.innerHTML = `<div class="v86k-box" style="max-width:460px">
        <div class="v86k-hd"><div><div class="v86k-sub">Tầng ${c.tang} · Độ khó ${cd.do_kho}/5</div><h3>🧩 ${loaiTen}</h3></div>
          <button type="button" class="v86k-btn" data-x>✕</button></div>
        <div class="v86k-sub" style="margin-bottom:8px">💡 ${v86kEsc(cd.goi_y)}</div>
        <div class="v86k-pgrid">${cards.map((o, i) => `<button type="button" class="v86k-tile ${o.ok ? 'ok' : ''} ${sel === i ? 'sel' : ''}" data-i="${i}" style="background:${o.ok || sel === i ? cols[o.c] : '#e8d7b3'}">${o.ok ? '✓' : '💎'}</button>`).join('')}</div>
        <div class="v86k-ft">${done ? '<button type="button" class="v86k-btn go" data-win>✨ Mở cửa tầng!</button>' : ''}</div>
      </div>`;
      w.querySelector('[data-x]').onclick = dong;
      const wb = w.querySelector('[data-win]');
      if(wb) wb.onclick = () => { dong(); v86kGiaiXong(); };
      w.querySelectorAll('[data-i]').forEach(b => {
        b.onclick = () => {
          const i = +b.dataset.i;
          if(cards[i].ok || i === sel) return;
          if(sel < 0){ sel = i; ve(); return; }
          if(cards[sel].c === cards[i].c){
            cards[sel].ok = cards[i].ok = true; sel = -1; v86kSfx('pop');
            if(cards.every(x => x.ok)){ v86kGiaiXong(); }
            ve();
          } else {
            sel = i; ve();
          }
        };
      });
    };
    ve();
    return;
  }

  if(cd.loai === 'xep-hinh'){
    const n = (cd.do_kho || 1) >= 4 ? 4 : 3;
    const rots = Array.from({length:n*n}, () => 1 + Math.floor(Math.random()*3));
    rots[0] = 0;
    const ve = () => {
      const done = rots.every(r => r % 4 === 0);
      w.innerHTML = `<div class="v86k-box" style="max-width:460px">
        <div class="v86k-hd"><div><div class="v86k-sub">Tầng ${c.tang} · Chạm từng phiến đá để xoay thẳng hướng (→)</div><h3>🧩 ${loaiTen}</h3></div>
          <button type="button" class="v86k-btn" data-x>✕</button></div>
        <div class="v86k-sub" style="margin-bottom:8px">💡 ${v86kEsc(cd.goi_y)}</div>
        <div class="v86k-pgrid" style="grid-template-columns:repeat(${n},1fr)">${rots.map((r, i) => `<button type="button" class="v86k-tile ${r % 4 === 0 ? 'ok' : ''}" data-i="${i}" style="font-size:24px"><span style="display:inline-block;transform:rotate(${r*90}deg)">➜</span></button>`).join('')}</div>
        <div class="v86k-ft">${done ? '<button type="button" class="v86k-btn go" data-win>✨ Mở cửa tầng!</button>' : ''}</div>
      </div>`;
      w.querySelector('[data-x]').onclick = dong;
      const wb = w.querySelector('[data-win]');
      if(wb) wb.onclick = () => { dong(); v86kGiaiXong(); };
      w.querySelectorAll('[data-i]').forEach(b => {
        b.onclick = () => {
          const i = +b.dataset.i;
          rots[i] = (rots[i] + 1) % 4;
          v86kSfx('pop');
          if(rots.every(r => r % 4 === 0)) v86kGiaiXong();
          ve();
        };
      });
    };
    ve();
    return;
  }

  // rubik-2x2 hoặc rubik-3x3-1mat: trượt hàng / cột khớp hình mẫu
  const n = cd.loai === 'rubik-2x2' ? 2 : 3;
  const tgt = Array.from({length:n}, (_, r) => Array.from({length:n}, (_, col) => (r + col) % Math.min(4, n + 1)));
  const cur = tgt.map(r => r.slice());
  const slide = (r, i, d) => {
    if(r){ if(d > 0) cur[i].unshift(cur[i].pop()); else cur[i].push(cur[i].shift()); }
    else { const col = cur.map(row => row[i]); if(d > 0) col.unshift(col.pop()); else col.push(col.shift()); for(let y = 0; y < n; y++) cur[y][i] = col[y]; }
  };
  const steps = Math.min(4, 1 + Math.ceil((cd.do_kho || 1)/2));
  for(let k = 0; k < steps; k++) slide(k % 2 === 0, k % n, k % 2 ? 1 : -1);
  if(JSON.stringify(cur) === JSON.stringify(tgt)) slide(true, 0, 1);

  const ve = () => {
    const done = JSON.stringify(cur) === JSON.stringify(tgt);
    const gridHtml = [];
    for(let y = 0; y < n; y++){
      gridHtml.push(`<button type="button" class="v86k-rbtn" data-mv="r,${y},-1">◀</button>`);
      for(let x = 0; x < n; x++){
        gridHtml.push(`<div class="v86k-rcell" style="background:${cols[cur[y][x]]}"></div>`);
      }
      gridHtml.push(`<button type="button" class="v86k-rbtn" data-mv="r,${y},1">▶</button>`);
    }
    const topBtns = `<span></span>` + Array.from({length:n}, (_, i) => `<button type="button" class="v86k-rbtn" data-mv="c,${i},-1">▲</button>`).join('') + `<span></span>`;
    const botBtns = `<span></span>` + Array.from({length:n}, (_, i) => `<button type="button" class="v86k-rbtn" data-mv="c,${i},1">▼</button>`).join('') + `<span></span>`;
    const mẫu = `<div style="display:inline-grid;grid-template-columns:repeat(${n},18px);gap:2px;padding:4px;background:#3b2a1a;border-radius:6px">${tgt.flat().map(v => `<span style="width:18px;height:18px;background:${cols[v]};border-radius:3px"></span>`).join('')}</div>`;
    w.innerHTML = `<div class="v86k-box" style="max-width:480px">
      <div class="v86k-hd"><div><div class="v86k-sub">Tầng ${c.tang} · Độ khó ${cd.do_kho}/5</div><h3>🧩 ${loaiTen}</h3></div>
        <button type="button" class="v86k-btn" data-x>✕</button></div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;flex-wrap:wrap">
        <div>Mẫu: ${mẫu}</div>
        <div class="v86k-sub" style="flex:1">💡 ${v86kEsc(cd.goi_y)}</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(${n + 2},46px);gap:4px;justify-content:center">${topBtns}${gridHtml.join('')}${botBtns}</div>
      <div class="v86k-ft">${done ? '<button type="button" class="v86k-btn go" data-win>✨ Mở cửa tầng!</button>' : ''}</div>
    </div>`;
    w.querySelector('[data-x]').onclick = dong;
    const wb = w.querySelector('[data-win]');
    if(wb) wb.onclick = () => { dong(); v86kGiaiXong(); };
    w.querySelectorAll('[data-mv]').forEach(b => {
      b.onclick = () => {
        const [k, i, d] = b.dataset.mv.split(',');
        slide(k === 'r', +i, +d);
        v86kSfx('pop');
        if(JSON.stringify(cur) === JSON.stringify(tgt)) v86kGiaiXong();
        ve();
      };
    });
  };
  ve();
}

// ---------- Khám phá tầng hang (Tiled .tmj + node quặng + rương + câu đố) ----------
function v86kCss(){
  if(document.getElementById('v86kCss')) return;
  const st = document.createElement('style');
  st.id = 'v86kCss';
  st.textContent = `
.v86k-ov{position:fixed;inset:0;z-index:206;background:rgba(12,10,16,.78);display:flex;align-items:center;justify-content:center;padding:8px}
.v86k-box{background:linear-gradient(180deg,#fff9ea,#f6e6c3);color:#3b2a1a;border:3px solid #6b4a2a;box-shadow:inset 0 0 0 2px #dfb97a,0 14px 36px rgba(0,0,0,.55);border-radius:16px;padding:14px;width:min(96vw,780px);max-height:92dvh;overflow:auto;font:700 15px/1.45 Nunito,system-ui,sans-serif}
.v86k-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.v86k-hd h3{margin:0;font-size:20px;line-height:1.25}
.v86k-sub{font-size:14px;color:#7a5230}
.v86k-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:2px solid #8a5a2b;background:#fff;color:#3b2a1a;font:800 14px/1.2 Nunito,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:none}
.v86k-ov button.v86k-btn:hover{background:#fff3c4;color:#3b2a1a}
.v86k-btn.go,.v86k-ov button.v86k-btn.go:hover{background:linear-gradient(180deg,#ffe066,#f6b93b);color:#3b2a1a}
.v86k-btn:disabled,.v86k-ov button.v86k-btn:disabled:hover{opacity:.48;cursor:default;background:#f4ead2;color:#6b4a2a}
.v86k-stage{position:relative;background:#14121d;border:2px solid #6b4a2a;border-radius:12px;overflow:hidden;display:flex;justify-content:center;align-items:center}
#v86kCv{display:block;width:100%;height:auto;max-height:56dvh;image-rendering:pixelated;object-fit:contain}
.v86k-ctl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap}
.v86k-dpad{display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(2,46px);gap:4px}
.v86k-dpad button{min-width:46px;min-height:46px;border-radius:10px;border:2px solid #8a5a2b;background:#fff8e6;color:#3b2a1a;font:900 18px sans-serif;cursor:pointer;box-shadow:none}
.v86k-ov .v86k-dpad button:hover{background:#ffe9a8;color:#3b2a1a}
.v86k-dpad .u{grid-column:2;grid-row:1}.v86k-dpad .l{grid-column:1;grid-row:2}.v86k-dpad .d{grid-column:2;grid-row:2}.v86k-dpad .r{grid-column:3;grid-row:2}
.v86k-pgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0}
.v86k-tile{min-height:56px;border-radius:12px;border:2px solid #6b4a2a;font:800 20px sans-serif;cursor:pointer;color:#3b2a1a;background:#fff;box-shadow:none}
.v86k-ov button.v86k-tile:hover{background:#fff8e6;color:#3b2a1a}
.v86k-tile.ok,.v86k-ov button.v86k-tile.ok:hover{border-color:#2e7d32;background:#d9f5cc;color:#3b2a1a}
.v86k-tile.sel{outline:3px solid #ff8a2b}
.v86k-rbtn{min-width:46px;min-height:46px;border-radius:10px;border:2px solid #6b4a2a;background:#fff;font:800 18px sans-serif;cursor:pointer;color:#3b2a1a;box-shadow:none}
.v86k-ov button.v86k-rbtn:hover{background:#fff3c4;color:#3b2a1a}
.v86k-rcell{width:46px;height:46px;border-radius:8px;border:2px solid #2b2016}
.v86k-floors{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;margin-top:8px}
.v86k-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:10px;flex-wrap:wrap}
`;
  document.head.appendChild(st);
}

function v86kNear(c){
  if(!c || !c.m) return null;
  let best = null, bd = 28;
  c.nodes.forEach((n, idx) => {
    if(n.dug) return;
    const dist = Math.hypot(c.x - n.x, c.y - n.y);
    if(dist < bd){ bd = dist; best = {kind:'node', idx, x:n.x, y:n.y, lbl:'⛏️ Đào đá/quặng'}; }
  });
  c.m.diem.forEach((d, idx) => {
    if(d.loai === 'cua') return;
    const dist = Math.hypot(c.x - d.cx, c.y - d.cy);
    if(dist < bd){
      bd = dist;
      let lbl = d.name;
      if(d.loai === 'thung') lbl = c.chests[idx] ? '📦 Rương (đã mở)' : '🎁 Mở rương kho báu';
      else if(d.loai === 'cau-do') lbl = c.unlocked ? '✨ Trụ Rubik (đã giải)' : '🧩 Giải câu đố mở cửa';
      else if(d.loai === 'loi-ra') lbl = c.tang < 21 ? `🪜 Xuống tầng ${c.tang + 1}` : '🚪 Trở về mặt đất';
      best = {kind:'diem', idx, d, x:d.cx, y:d.cy, lbl};
    }
  });
  return best;
}

function v86kThucHienNear(near){
  const c = V86K_RT.cur;
  if(!c || !near) return;
  if(near.kind === 'node'){ v86kDao(near.idx); return; }
  const d = near.d;
  if(d.loai === 'thung'){ v86kMoRuong(near.idx); return; }
  if(d.loai === 'cau-do'){ v86kMoCauDo(); return; }
  if(d.loai === 'loi-ra'){
    const s = v86kS();
    if(!c.unlocked && !s.giai[c.tang]){
      if(v86kCo('thang-day') <= 0){
        try { toast('🧩 Hãy giải câu đố ở trụ Rubik trong tầng này (hoặc mang Thang dây) để mở lối xuống!'); } catch(e){}
        return;
      }
      v86kThem('thang-day', -1);
      c.unlocked = true;
      s.giai[c.tang] = 1;
      if(c.tang < 21 && s.cao < c.tang + 1) s.cao = c.tang + 1;
      v86kLuu();
      v86kSfx('sparkle');
      try { toast('🪜 Đã dùng 1 Thang dây để mở lối xuống!'); } catch(e){}
    }
    if(c.tang < 21) v86kVao(c.tang + 1);
    else { v86kDong(); try { toast('🌋 Chúc mừng bạn đã thám hiểm hết 21 tầng Hang đá Rubik!'); } catch(e){} }
  }
}

function v86kDong(){
  cancelAnimationFrame(V86K_RT.raf);
  V86K_RT.raf = 0;
  V86K_RT.cur = null;
  V86K_RT.keys = {};
  if(V86K_RT.puzEl){ V86K_RT.puzEl.remove(); V86K_RT.puzEl = null; }
  if(V86K_RT.el){ V86K_RT.el.remove(); V86K_RT.el = null; }
}

async function v86kVao(tang){
  v86kCss();
  const s = v86kS();
  const n = Math.max(1, Math.min(21, tang || 1));
  const tObj = v86kTang(n);
  if(!tObj) return false;
  if(typeof v86nLoadMap !== 'function'){ try { toast('Thiếu bộ nạp bản đồ v86n.'); } catch(e){} return false; }

  const hom = v86kNgayIdx();
  const mapIdx = (((n - 1) + ((hom * 2 + Math.floor((n - 1) / 5)) % 5)) % 5) + 1;
  let baseMap;
  try { baseMap = await v86nLoadMap(`hang-tang-${mapIdx}.tmj`); }
  catch(e){ try { toast('Không tải được hang: ' + e.message); } catch(_){} return false; }

  const m = v86kSinhTangNgauNhien(baseMap, n, hom);
  if(n > s.cao){ s.cao = n; v86kLuu(); }
  const cua = m.diem.find(d => d.loai === 'cua') || {cx:48, cy:48};
  const b = v86kBang(), cd = b && b.chu_de && b.chu_de[tObj.chu_de] || {ten:tObj.chu_de, ic:'🪨', mau:'#d6cbb8'};
  V86K_RT.cur = {
    tang:n, t:tObj, cd, m, x:cua.cx, y:cua.cy, dir:1, walk:0, near:null,
    nodes:v86kSinhMo(m, tObj, hom, s.moDao[n]), chests:Object.assign({}, s.ruong[n] || {}), unlocked:!!s.giai[n]
  };
  V86K_RT.keys = {};

  let w = document.getElementById('v86kModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86kModal';
  w.className = 'v86k-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', `Hang tầng ${n}`);
  w.innerHTML = `<div class="v86k-box">
    <div class="v86k-hd">
      <div><div class="v86k-sub">${cd.ic} ${v86kEsc(cd.ten)} · Không quái, không thua · Kỷ lục tầng ${s.cao}/21</div>
      <h3>⛏️ Tầng ${n}/21: ${v86kEsc(tObj.ten)}</h3></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="v86k-btn" data-puz>🧩 Câu đố</button>
        <button type="button" class="v86k-btn" data-sel>🧭 Chọn tầng</button>
        <button type="button" class="v86k-btn" data-out>🚪 Rời hang</button>
      </div>
    </div>
    <div class="v86k-stage"><canvas id="v86kCv" width="${m.pw}" height="${m.ph}"></canvas></div>
    <div class="v86k-ctl">
      <div class="v86k-dpad">
        <button type="button" class="u" data-k="u" aria-label="Lên">▲</button>
        <button type="button" class="l" data-k="l" aria-label="Trái">◀</button>
        <button type="button" class="d" data-k="d" aria-label="Xuống">▼</button>
        <button type="button" class="r" data-k="r" aria-label="Phải">▶</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span id="v86kHint" class="v86k-sub">Đi đào quặng (⛏️), mở rương (🎁), giải trụ Rubik (🧩)</span>
        <button type="button" id="v86kAct" class="v86k-btn go" disabled>E · Tương tác</button>
      </div>
    </div>
  </div>`;

  w.querySelector('[data-out]').onclick = v86kDong;
  w.querySelector('[data-puz]').onclick = v86kMoCauDo;
  w.querySelector('[data-sel]').onclick = v86kMoChonTang;
  w.querySelector('#v86kAct').onclick = () => { if(V86K_RT.cur && V86K_RT.cur.near) v86kThucHienNear(V86K_RT.cur.near); };
  w.querySelectorAll('[data-k]').forEach(btn => {
    const k = btn.dataset.k, set = v => { V86K_RT.keys[k] = v; };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); set(1); });
    btn.addEventListener('pointerup', () => set(0));
    btn.addEventListener('pointerleave', () => set(0));
    btn.addEventListener('pointercancel', () => set(0));
  });
  w.onclick = e => { if(e.target === w) v86kDong(); };
  document.body.appendChild(w);
  V86K_RT.el = w;

  const cv = w.querySelector('#v86kCv'), actBtn = w.querySelector('#v86kAct'), hintEl = w.querySelector('#v86kHint');
  const g = cv.getContext('2d');
  V86K_RT.last = performance.now();
  const loop = (now) => {
    if(!V86K_RT.cur || !document.body.contains(cv)) return;
    const dt = Math.min(.05, (now - V86K_RT.last)/1000); V86K_RT.last = now;
    const c = V86K_RT.cur, k = V86K_RT.keys;
    const vx = (k.r ? 1 : 0) - (k.l ? 1 : 0), vy = (k.d ? 1 : 0) - (k.u ? 1 : 0);
    if(vx || vy){
      const l = Math.hypot(vx, vy), sp = 110*dt;
      const nx = c.x + vx/l*sp, ny = c.y + vy/l*sp;
      if(!v86kBlocked(c.m, nx, c.y)) c.x = nx;
      if(!v86kBlocked(c.m, c.x, ny)) c.y = ny;
      if(vx) c.dir = vx;
    }
    c.near = v86kNear(c);
    if(actBtn){ actBtn.disabled = !c.near; actBtn.textContent = c.near ? 'E · ' + c.near.lbl : 'E · Tương tác'; }
    if(hintEl) hintEl.textContent = c.near ? c.near.lbl : (c.unlocked ? '✨ Lối xuống (🚪) đã mở — hoặc đào thêm quặng' : 'Giải trụ Rubik (🧩) để mở lối xuống tầng sau');

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(c.m.bg, 0, 0);
    // Ám sắc chủ đề nhẹ
    g.fillStyle = c.cd.mau || '#d6cbb8';
    g.globalAlpha = .14;
    g.fillRect(0, 0, c.m.pw, c.m.ph);
    g.globalAlpha = 1;

    // Vẽ mỏ quặng + điểm tương tác
    g.font = '13px sans-serif'; g.textAlign = 'center';
    for(const nNode of c.nodes){
      if(nNode.dug) continue;
      if(c.near && c.near.x === nNode.x && c.near.y === nNode.y){
        g.fillStyle = 'rgba(255,210,63,.55)';
        g.beginPath(); g.arc(nNode.x, nNode.y, 11, 0, Math.PI*2); g.fill();
      }
      g.fillText(nNode.ic, nNode.x, nNode.y + 4);
    }
    for(let i = 0; i < c.m.diem.length; i++){
      const d = c.m.diem[i]; if(d.loai === 'cua') continue;
      const ic = d.loai === 'thung' ? (c.chests[i] ? '📦' : '🎁') : d.loai === 'cau-do' ? (c.unlocked ? '✅' : '🧩') : '🚪';
      g.fillStyle = c.near && c.near.d === d ? 'rgba(255,210,63,.9)' : 'rgba(20,16,24,.7)';
      g.fillRect(Math.round(d.cx - 10), Math.round(d.cy - 10), 20, 18);
      g.fillStyle = '#fff';
      g.fillText(ic, d.cx, d.cy + 4);
    }

    // Ánh sáng dịu quanh nhân vật (đèn hang động rộng hơn)
    const rSang = v86kCo('den-hang-dong') > 0 ? 110 : 72;
    const gr = g.createRadialGradient(c.x, c.y - 6, 8, c.x, c.y - 6, rSang);
    gr.addColorStop(0, 'rgba(255,240,180,.26)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y - 6, rSang, 0, Math.PI*2); g.fill();

    // La bàn hang chỉ hướng trụ câu đố
    if(v86kCo('la-ban-hang') > 0 && !c.unlocked){
      const cd = c.m.diem.find(d => d.loai === 'cau-do');
      if(cd){
        const ang = Math.atan2(cd.cy - c.y, cd.cx - c.x);
        g.fillStyle = '#ffd23f';
        g.beginPath(); g.arc(c.x + Math.cos(ang)*18, c.y + Math.sin(ang)*18, 3, 0, Math.PI*2); g.fill();
      }
    }

    // Nhân vật
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(c.x, c.y, 7, 3, 0, 0, Math.PI*2); g.fill();
    g.fillStyle = '#3d7bff'; g.fillRect(Math.round(c.x - 5), Math.round(c.y - 13), 10, 10);
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(c.x, c.y - 16, 4.5, 0, Math.PI*2); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(Math.round(c.x - 4), Math.round(c.y - 21), 8, 3); // mũ đèn thám hiểm

    V86K_RT.raf = requestAnimationFrame(loop);
  };
  V86K_RT.raf = requestAnimationFrame(loop);
  return true;
}

function v86kMoChonTang(){
  v86kCss();
  const s = v86kS(), cao = Math.min(21, Math.max(1, s.cao || 1));
  let w = document.getElementById('v86kChonModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86kChonModal';
  w.className = 'v86k-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Chọn tầng hang');
  const b = v86kBang(), ds = b ? b.tang : [];
  w.innerHTML = `<div class="v86k-box" style="max-width:560px">
    <div class="v86k-hd"><div><div class="v86k-sub">Đã mở tới tầng ${cao}/21 · Không quái, không thua</div><h3>⛏️ Hang đá Rubik (21 tầng)</h3></div>
      <button type="button" class="v86k-btn" data-x>✕</button></div>
    <div class="v86k-floors">${ds.map(t => {
      const mo = t.so <= cao;
      const cd = b.chu_de[t.chu_de] || {};
      return `<button type="button" class="v86k-btn ${mo ? 'go' : ''}" data-t="${t.so}" ${mo ? '' : 'disabled'}>${cd.ic || '🪨'} Tầng ${t.so}</button>`;
    }).join('')}</div>
  </div>`;
  const dong = () => w.remove();
  w.querySelector('[data-x]').onclick = dong;
  w.onclick = e => { if(e.target === w) dong(); };
  w.querySelectorAll('[data-t]').forEach(btn => {
    btn.onclick = () => { dong(); v86kVao(+btn.dataset.t); };
  });
  document.body.appendChild(w);
  return w;
}

function v86kDiem(){
  if(!V86K_RT.on || typeof V46L !== 'object' || !V46L.CX) return [];
  const x = V46L.CX + V86K_KHU.dx, y = V46L.CY + V86K_KHU.dy + 16;
  return [{
    x, y, r:68, kieu:'lam', ic:'⛏️', id:'v86k:hang',
    nhan:'Vào Hang đá Rubik',
    chay:() => v86kMoChonTang()
  }];
}

function v86kKey(e, down){
  if(!V86K_RT.cur || V86K_RT.puzEl) return;
  const m = {ArrowLeft:'l', KeyA:'l', ArrowRight:'r', KeyD:'r', ArrowUp:'u', KeyW:'u', ArrowDown:'d', KeyS:'d'}[e.code];
  if(m){ V86K_RT.keys[m] = down ? 1 : 0; e.preventDefault(); e.stopImmediatePropagation(); return; }
  if(down && (e.code === 'KeyE' || e.code === 'Enter') && V86K_RT.cur.near){
    e.preventDefault(); e.stopImmediatePropagation();
    v86kThucHienNear(V86K_RT.cur.near);
  }
}

function v86kInit(){
  if(/[?&]nov86k/.test(location.search)){ V86K_RT.on = false; return; }
  if(typeof v85ActNguon === 'function') v85ActNguon(v86kDiem);
  window.addEventListener('keydown', e => {
    if(e.code === 'Escape'){
      const puz = document.getElementById('v86kPuzModal'); if(puz){ e.preventDefault(); e.stopImmediatePropagation(); puz.remove(); V86K_RT.puzEl = null; return; }
      const ch = document.getElementById('v86kChonModal'); if(ch){ e.preventDefault(); e.stopImmediatePropagation(); ch.remove(); return; }
      if(V86K_RT.cur){ e.preventDefault(); e.stopImmediatePropagation(); v86kDong(); return; }
    }
    v86kKey(e, true);
  }, true);
  window.addEventListener('keyup', e => v86kKey(e, false), true);
}

if(typeof v83fInit === 'function'){
  const v86kPrev = v83fInit;
  v83fInit = function(){
    const r = v86kPrev.apply(this, arguments);
    try { v86kInit(); } catch(e){ console.warn('v86k', e); }
    return r;
  };
}
