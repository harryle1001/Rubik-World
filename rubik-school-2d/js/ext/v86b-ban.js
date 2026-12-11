// ================= v86b · KẾT BẠN NPC (lõi 3 — nối V86B_DL) =================
// - 16 NPC trên đảo (thầy cô, bạn học, cư dân): trò chuyện mỗi ngày (+13), tặng quà 1 lần/ngày (thích +42, bình thường +21, ghét +0 không phạt).
// - Sinh nhật trong lịch 4 mùa (v86l): tặng quà đúng sinh nhật nhân ×2 điểm; bảng lịch hiện dấu 🎂 và sáng hôm đó có báo nhẹ.
// - 5 mức tim (mốc φ: 68 · 162 · 262 · 424 · 686 điểm) — mỗi mức mở 1 cảnh truyện ngắn trong V86B_DL[id].canh + thưởng nhẹ.
// - API: v86bTim(id) · v86bNoiChuyen(id) · v86bTangQua(id, itemId) · v86bMo(npcId?) · v86bMoCanh(id, tim) · v86bSinhNhat(h). Tắt: ?nov86b
'use strict';

const V86B_PHI = 1.61803;
const V86B_MOC = [68, 162, 262, 424, 686];
const V86B_KHACH_KEY = 'v86b-khach-v1';
const V86B = {on:true, guest:null, extras:null, lastDay:-1, el:null};

// 3 NPC còn thiếu trong V36/STAFF để đủ cả 16 NPC xuất hiện trên đảo
const V86B_EXTRA_DEF = [
  {id:'ban-han', ten:'Bạn Hân', role:'Bạn trồng hoa', khu:'flowerfield', u:.46, v:.54, shirt:'#ff8fb1', pants:'#4b2f80', hair:'#2a1a12', long:true, skirt:true},
  {id:'co-tu',   ten:'Cô Tư',   role:'Chủ sạp chợ quê', khu:'market',      u:.52, v:.66, shirt:'#2e7d32', pants:'#3e2723', hair:'#241812', long:true, aodai:true},
  {id:'ong-do',  ten:'Ông Đồ',  role:'Nghệ nhân văn hoá', khu:'culture',   u:.34, v:.62, shirt:'#8d2b24', pants:'#3b2a1a', hair:'#d9d9de'}
];

function v86bDl(){ return typeof V86B_DL === 'object' && V86B_DL ? V86B_DL : {}; }
function v86bEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function v86bNgayIdx(){
  try { if(typeof v86lHom === 'function') return v86lHom().i; } catch(e){}
  return typeof day === 'number' ? day : 0;
}
function v86bHom(){
  try { if(typeof v86lHom === 'function') return v86lHom(); } catch(e){}
  const m = typeof season === 'string' ? season : 'xuan';
  return {nam:1, mua:m, ngay:((typeof day === 'number' ? day : 0) % 28) + 1, i:typeof day === 'number' ? day : 0};
}
function v86bS(){
  if(typeof PROF === 'object' && PROF){
    const v = PROF.v86 || (PROF.v86 = {});
    if(!v.ban || typeof v.ban !== 'object') v.ban = {};
    return v.ban;
  }
  if(!V86B.guest){
    try { V86B.guest = JSON.parse(localStorage.getItem(V86B_KHACH_KEY) || '{}') || {}; }
    catch(e){ V86B.guest = {}; }
  }
  return V86B.guest;
}
function v86bLuu(){
  try {
    if(typeof PROF === 'object' && PROF){ if(typeof saveProfile === 'function') saveProfile(); }
    else localStorage.setItem(V86B_KHACH_KEY, JSON.stringify(v86bS()));
  } catch(e){}
}
function v86bSt(id){
  const S = v86bS();
  let o = S[id];
  if(!o || typeof o !== 'object'){
    o = S[id] = {diem:0, chao:-1, qua:-1, canh:{}, thich:{}, ghet:{}, tang:0};
  }
  if(!o.canh) o.canh = {};
  if(!o.thich) o.thich = {};
  if(!o.ghet) o.ghet = {};
  if(o.chao == null) o.chao = -1;
  if(o.qua == null) o.qua = -1;
  return o;
}
function v86bTimTuDiem(diem){
  let t = 0;
  for(let i = 0; i < V86B_MOC.length; i++){ if((diem || 0) >= V86B_MOC[i]) t = i + 1; }
  return t;
}
function v86bTim(id){ return v86bTimTuDiem(v86bSt(id).diem); }
function v86bSinhNhat(h){
  const cur = h || v86bHom(), dl = v86bDl(), out = [];
  for(const id in dl){
    const n = dl[id];
    if(n && n.sinh && n.sinh.mua === cur.mua && n.sinh.ngay === cur.ngay) out.push(Object.assign({id}, n));
  }
  return out;
}
function v86bLaSinhNhat(id){
  const n = v86bDl()[id], h = v86bHom();
  return !!(n && n.sinh && n.sinh.mua === h.mua && n.sinh.ngay === h.ngay);
}
function v86bMuaTen(m){ return ({xuan:'Xuân', ha:'Hạ', thu:'Thu', dong:'Đông'})[m] || m; }
function v86bKhuTen(id){
  try { if(typeof v83fName === 'function'){ const n = v83fName(id); if(n && n !== id) return n; } } catch(e){}
  try { if(typeof R === 'object' && R[id] && R[id].name) return R[id].name; } catch(e){}
  return id;
}
function v86bSfx(k){ try { if(typeof v78fSfx === 'function') v78fSfx(k || 'pop'); } catch(e){} }

// ---------- Vị trí NPC trên đảo ----------
function v86bExtras(){
  if(V86B.extras) return V86B.extras;
  if(typeof mkAgent !== 'function') return [];
  const out = [];
  for(let i = 0; i < V86B_EXTRA_DEF.length; i++){
    const d = V86B_EXTRA_DEF[i];
    let x = 0, y = 0;
    try {
      const r = typeof v83fRect === 'function' ? v83fRect(d.khu) : null;
      if(r){
        x = Math.round(r.x0 + (r.x1 - r.x0)*d.u);
        y = Math.round(r.y0 + (r.y1 - r.y0)*d.v);
        if(typeof V46 === 'object' && V46.ZI && V46.ZI[d.khu] && !V46.ZI[d.khu].flip && typeof v46N === 'function'){
          [x, y] = v46N(V46.ZI[d.khu], x, y);
        }
      }
    } catch(e){}
    if(!x && !y) continue;
    const ag = mkAgent({
      id:d.id, name:d.ten, role:d.role, shirt:d.shirt, pants:d.pants,
      hair:d.hair, long:!!d.long, skirt:!!d.skirt, aodai:!!d.aodai
    }, 40 + i, false);
    ag.x = x + (typeof V46E === 'number' ? V46E : 0);
    ag.y = y;
    ag.host = true;
    ag.npcId = d.id;
    ag.khu = d.khu;
    out.push(ag);
  }
  if(out.length) V86B.extras = out;
  return out;
}

function v86bViTriNpc(id){
  const dl = v86bDl()[id]; if(!dl) return null;
  // 1. Agent trực tiếp (co-ngoc -> A.ngoc, ban-minh -> A.minh)
  const agMap = {'co-ngoc':'ngoc', 'ban-minh':'minh'};
  if(agMap[id] && typeof A === 'object' && A[agMap[id]] && A[agMap[id]].visible){
    const a = A[agMap[id]];
    try { if(typeof v46Pos === 'function') return v46Pos(a); } catch(e){}
    return [a.x, a.y];
  }
  // 2. Host V36 theo tên
  if(typeof V36 === 'object' && Array.isArray(V36.hosts)){
    const norm = s => String(s || '').toLowerCase().replace('hoạ', 'họa');
    const hit = V36.hosts.find(h => norm(h.name) === norm(dl.ten));
    if(hit) return [hit.x, hit.y, hit];
  }
  // 3. NPC bổ sung
  const ex = v86bExtras().find(e => e.npcId === id);
  if(ex){
    try { if(typeof v46Pos === 'function') return v46Pos(ex); } catch(e){}
    return [ex.x, ex.y];
  }
  // 4. Dự phòng: khu đầu tiên trong cảnh 1
  const k = dl.canh && dl.canh[0] && dl.canh[0].khu;
  if(k && typeof v83fRect === 'function'){
    const r = v83fRect(k);
    if(r){
      let px = (r.x0 + r.x1)/2, py = (r.y0 + r.y1)/2;
      try { if(typeof V46 === 'object' && V46.ZI && V46.ZI[k] && !V46.ZI[k].flip && typeof v46N === 'function') [px, py] = v46N(V46.ZI[k], px, py); } catch(e){}
      return [px, py];
    }
  }
  return null;
}

function v86bChiDuong(id){
  const dl = v86bDl()[id]; if(!dl) return false;
  const p = v86bViTriNpc(id); if(!p){ try { toast('Chưa tìm thấy vị trí của ' + dl.ten); } catch(e){} return false; }
  try {
    if(typeof v32Nav === 'function'){
      v32Nav(p[0] + (typeof V46E === 'number' ? V46E : 0), p[1], dl.ten, true);
      toast(`🧭 Đang chỉ đường tới ${dl.ten}`);
      return true;
    }
  } catch(e){}
  return false;
}

// ---------- Trò chuyện & Tặng quà ----------
function v86bDoInfo(id){
  try { if(typeof v85bMeta === 'function') return v85bMeta(id); } catch(e){}
  if(typeof V85B === 'object' && V85B.do && V85B.do[id]) return V85B.do[id];
  if(typeof V86_VAT === 'object' && V86_VAT[id]) return V86_VAT[id];
  return {id, ten:id, ic:'🎁', gia:0};
}
function v86bCoTrongTui(id){
  try { if(typeof v85bCo === 'function') return v85bCo(id); } catch(e){}
  return (typeof PROF === 'object' && PROF && PROF.bag && PROF.bag[id]) || 0;
}
function v86bListQuaTrongTui(){
  const out = [];
  const bag = typeof PROF === 'object' && PROF && PROF.bag ? PROF.bag : {};
  for(const id in bag){
    const n = bag[id] | 0;
    if(n <= 0) continue;
    const d = v86bDoInfo(id);
    if(d && d.dc) continue; // không đem dụng cụ cầm tay đi tặng
    out.push({id, n, ten:d ? d.ten : id, ic:d ? d.ic : '🎁'});
  }
  out.sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
  return out;
}

function v86bCongDiem(id, d){
  const st = v86bSt(id), truoc = v86bTimTuDiem(st.diem);
  st.diem = Math.max(0, Math.min(V86B_MOC[V86B_MOC.length - 1] + 68, (st.diem || 0) + d));
  const sau = v86bTimTuDiem(st.diem);
  v86bLuu();
  const moiMo = [];
  for(let t = truoc + 1; t <= sau; t++){
    if(!st.canh[t]) moiMo.push(t);
  }
  return {truoc, sau, moiMo};
}

function v86bNoiChuyen(id){
  const dl = v86bDl()[id]; if(!dl) return {ok:false, msg:'Không tìm thấy NPC.'};
  const st = v86bSt(id), hom = v86bNgayIdx(), sn = v86bLaSinhNhat(id);
  const ds = dl.loi && dl.loi.chao && dl.loi.chao.length ? dl.loi.chao : ['Xin chào!'];
  const cau = sn && dl.loi && dl.loi.sinhNhat && dl.loi.sinhNhat[0]
    ? dl.loi.sinhNhat[0]
    : ds[(hom + (st.tang || 0)) % ds.length];
  let cong = 0, moiMo = [];
  if(st.chao !== hom){
    st.chao = hom;
    cong = 13;
    const res = v86bCongDiem(id, cong);
    moiMo = res.moiMo;
    try { if(typeof floatText === 'function') floatText(`💞 +${cong} ${dl.ten}`, '#ff8fb1'); } catch(e){}
  } else {
    v86bLuu();
  }
  v86bSfx('pop');
  try { window.dispatchEvent(new CustomEvent('v86:ban-chao', {detail:{id, cong, tim:v86bTim(id), moiMo}})); } catch(e){}
  return {ok:true, cau, cong, tim:v86bTim(id), moiMo, sn};
}

function v86bTangQua(id, itemId){
  const dl = v86bDl()[id]; if(!dl) return {ok:false, msg:'Không tìm thấy NPC.'};
  const st = v86bSt(id), hom = v86bNgayIdx();
  if(st.qua === hom){
    return {ok:false, msg:`Hôm nay bạn đã tặng quà cho ${dl.ten} rồi — mai tặng tiếp nhé!`};
  }
  if(!itemId || v86bCoTrongTui(itemId) <= 0){
    return {ok:false, msg:'Bạn không còn món này trong túi.'};
  }
  const d = v86bDoInfo(itemId);
  if(d && d.dc){
    return {ok:false, msg:'Dụng cụ để dùng làm việc, chọn món quà khác nhé!'};
  }
  const okTru = typeof v85bBo === 'function' ? v85bBo(itemId, 1) : ((PROF && PROF.bag && PROF.bag[itemId] > 0) ? (PROF.bag[itemId]--, true) : false);
  if(!okTru) return {ok:false, msg:'Không lấy được quà từ túi.'};

  const thich = Array.isArray(dl.thich) && dl.thich.includes(itemId);
  const ghet = Array.isArray(dl.ghet) && dl.ghet.includes(itemId);
  const sn = v86bLaSinhNhat(id);
  let muc = thich ? 'thich' : ghet ? 'ghet' : 'binh';
  let cong = thich ? 42 : ghet ? 0 : 21;
  if(sn && cong > 0) cong *= 2;
  if(thich) st.thich[itemId] = 1;
  if(ghet) st.ghet[itemId] = 1;
  st.qua = hom;
  st.tang = (st.tang || 0) + 1;

  const res = v86bCongDiem(id, cong);
  const loi = dl.loi || {};
  let cau = dl.binh || 'Cảm ơn bạn nhé!';
  if(sn && cong > 0 && loi.sinhNhat && loi.sinhNhat[0]) cau = loi.sinhNhat[0];
  else if(thich && loi.quaThich && loi.quaThich.length) cau = loi.quaThich[st.tang % loi.quaThich.length];
  else if(ghet && loi.quaGhet && loi.quaGhet.length) cau = loi.quaGhet[st.tang % loi.quaGhet.length];

  v86bSfx(thich || sn ? 'sparkle' : 'pop');
  if(cong > 0) try { if(typeof floatText === 'function') floatText(`🎁 +${cong} 💞 ${dl.ten}`, '#ff8fb1'); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v86:ban-qua', {detail:{id, itemId, muc, cong, sn, tim:res.sau, moiMo:res.moiMo}})); } catch(e){}
  return {ok:true, muc, cong, sn, cau, tim:res.sau, diem:st.diem, moiMo:res.moiMo};
}

// ---------- Cảnh truyện 5 mức tim ----------
function v86bMoCanh(id, tim){
  const dl = v86bDl()[id]; if(!dl || !Array.isArray(dl.canh)) return false;
  const c = dl.canh.find(x => x.tim === tim); if(!c) return false;
  const st = v86bSt(id);
  const lanDau = !st.canh[tim];
  if(lanDau){
    st.canh[tim] = 1;
    v86bLuu();
    try { if(typeof reward === 'function' && typeof PROF === 'object' && PROF) reward(13, 26, `Cảnh ${tim} tim với ${dl.ten}`, true); } catch(e){}
  }
  v86bCss();
  let w = document.getElementById('v86bCanhModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86bCanhModal';
  w.className = 'v86b-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', c.tieuDe);
  const heartStr = '❤️'.repeat(tim) + '🤍'.repeat(Math.max(0, 5 - tim));
  w.innerHTML = `<div class="v86b-box">
    <div class="v86b-hd">
      <div><div class="v86b-sub">${v86bEsc(dl.ten)} · ${heartStr} · 📍 ${v86bEsc(v86bKhuTen(c.khu))}</div>
      <h3>${v86bEsc(c.tieuDe)}</h3></div>
      <button type="button" class="v86b-x" aria-label="Đóng">✕</button>
    </div>
    <div class="v86b-story">${c.cau.map(line => `<p>${v86bEsc(line)}</p>`).join('')}</div>
    ${lanDau ? '<div class="v86b-bonus">✨ Mở cảnh mới: +13 EXP, +$26</div>' : ''}
    <div class="v86b-ft"><button type="button" class="v86b-btn go">Tiếp tục</button></div>
  </div>`;
  const dong = () => w.remove();
  w.querySelector('.v86b-x').onclick = dong;
  w.querySelector('.v86b-btn.go').onclick = dong;
  w.onclick = e => { if(e.target === w) dong(); };
  document.body.appendChild(w);
  return true;
}

// ---------- Giao diện Sổ Bạn Bè & Gặp NPC ----------
function v86bCss(){
  if(document.getElementById('v86bCss')) return;
  const st = document.createElement('style');
  st.id = 'v86bCss';
  st.textContent = `
.v86b-ov{position:fixed;inset:0;z-index:205;background:rgba(20,14,8,.58);display:flex;align-items:center;justify-content:center;padding:10px}
.v86b-box{background:linear-gradient(180deg,#fff9ea,#f6e6c3);color:#3b2a1a;border:3px solid #6b4a2a;box-shadow:inset 0 0 0 2px #dfb97a,0 14px 36px rgba(0,0,0,.5);border-radius:16px;padding:16px;width:min(95vw,640px);max-height:88dvh;overflow:auto;font:700 15px/1.5 Nunito,system-ui,sans-serif}
.v86b-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:2px solid #e0c38c;padding-bottom:8px;margin-bottom:10px}
.v86b-hd h3{margin:2px 0 0;font-size:22px;line-height:1.25}
.v86b-sub{font-size:14px;color:#7a5230}
.v86b-x,.v86b-btn{min-height:44px;min-width:44px;padding:6px 14px;border-radius:10px;border:2px solid #8a5a2b;background:#fff;color:#3b2a1a;font:800 14px/1.2 Nunito,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-shadow:none}
.v86b-ov button.v86b-x:hover,.v86b-ov button.v86b-btn:hover{background:#fff3c4;color:#3b2a1a}
.v86b-btn.go,.v86b-ov button.v86b-btn.go:hover{background:linear-gradient(180deg,#ffe066,#f6b93b);color:#3b2a1a}
.v86b-btn:disabled,.v86b-ov button.v86b-btn:disabled:hover{opacity:.5;cursor:default;background:#f4ead2;color:#6b4a2a}
.v86b-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:8px}
.v86b-card{background:#fffcf2;border:2px solid #dec18d;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:4px;text-align:left;cursor:pointer;min-height:44px;color:#3b2a1a;font-family:inherit}
.v86b-card:hover,.v86b-card.sel{border-color:#6b4a2a;background:#fff4d1}
.v86b-card .nm{font-size:16px;font-weight:800}
.v86b-card .rl{font-size:14px;color:#7a5230}
.v86b-say{background:#fff;border:2px solid #e0c38c;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:15px}
.v86b-tags{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.v86b-tag{padding:4px 8px;border-radius:8px;background:#f3e3bf;font-size:14px}
.v86b-gifts{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:6px;margin-top:8px}
.v86b-gbtn{min-height:44px;padding:6px 8px;border-radius:10px;border:2px solid #c99d5e;background:#fff;color:#3b2a1a;font:700 14px/1.2 Nunito,system-ui,sans-serif;display:flex;align-items:center;gap:6px;cursor:pointer;text-align:left}
.v86b-gbtn:hover{background:#fff3c4}
.v86b-scenes{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.v86b-story p{margin:0 0 10px;font-size:16px;line-height:1.618}
.v86b-bonus{background:#e9f7df;border:2px solid #7cb342;border-radius:10px;padding:8px 10px;margin:8px 0;color:#2e5b1c}
.v86b-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:12px;flex-wrap:wrap}
`;
  document.head.appendChild(st);
}

function v86bMo(npcId, extra){
  v86bCss();
  const dl = v86bDl();
  const ids = Object.keys(dl);
  if(!ids.length) return null;
  let sel = npcId && dl[npcId] ? npcId : null;
  let w = document.getElementById('v86bModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86bModal';
  w.className = 'v86b-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Sổ kết bạn NPC');
  const dong = () => { w.remove(); V86B.el = null; };
  w.onclick = e => { if(e.target === w) dong(); };
  document.body.appendChild(w);
  V86B.el = w;

  let msgHtml = '';
  const ve = () => {
    if(!sel){
      const homSn = v86bSinhNhat();
      const demTim = ids.reduce((a, k) => a + v86bTim(k), 0);
      w.innerHTML = `<div class="v86b-box">
        <div class="v86b-hd">
          <div><div class="v86b-sub">Tổng ${demTim}/${ids.length * 5} tim${homSn.length ? ' · 🎂 Sinh nhật hôm nay: ' + homSn.map(x => v86bEsc(x.ten)).join(', ') : ''}</div>
          <h3>💞 Kết bạn trên đảo Rubik (${ids.length} người)</h3></div>
          <button type="button" class="v86b-x" aria-label="Đóng">✕</button>
        </div>
        <div class="v86b-grid">${ids.map(id => {
          const n = dl[id], tim = v86bTim(id), sn = v86bLaSinhNhat(id);
          return `<button type="button" class="v86b-card" data-npc="${id}">
            <span class="nm">${v86bEsc(n.ten)}${sn ? ' 🎂' : ''}</span>
            <span class="rl">${v86bEsc(n.vai)}</span>
            <span>${'❤️'.repeat(tim)}${'🤍'.repeat(5 - tim)}</span>
            <span class="rl">🎂 ${v86bMuaTen(n.sinh.mua)} ${n.sinh.ngay}</span>
          </button>`;
        }).join('')}</div>
      </div>`;
      w.querySelector('.v86b-x').onclick = dong;
      w.querySelectorAll('[data-npc]').forEach(b => { b.onclick = () => { sel = b.dataset.npc; msgHtml = ''; ve(); }; });
      return;
    }

    const n = dl[sel], st = v86bSt(sel), tim = v86bTim(sel), hom = v86bNgayIdx(), sn = v86bLaSinhNhat(sel);
    const mocKe = V86B_MOC[tim] || null;
    const daQua = st.qua === hom;
    const tuiQua = v86bListQuaTrongTui();
    const thichBiet = Object.keys(st.thich).map(id => `${v86bDoInfo(id).ic} ${v86bDoInfo(id).ten}`);
    const ghetBiet = Object.keys(st.ghet).map(id => `${v86bDoInfo(id).ic} ${v86bDoInfo(id).ten}`);
    const host = (v86bViTriNpc(sel) || [])[2];

    w.innerHTML = `<div class="v86b-box">
      <div class="v86b-hd">
        <div>
          <div class="v86b-sub">${v86bEsc(n.vai)} · 🎂 ${v86bMuaTen(n.sinh.mua)} ${n.sinh.ngay}${sn ? ' (Hôm nay!)' : ''}</div>
          <h3>${v86bEsc(n.ten)} · ${'❤️'.repeat(tim)}${'🤍'.repeat(5 - tim)} (${st.diem}${mocKe ? '/' + mocKe : ' · Tối đa'})</h3>
        </div>
        <button type="button" class="v86b-x" aria-label="Đóng">✕</button>
      </div>
      ${msgHtml ? `<div class="v86b-say">${msgHtml}</div>` : `<div class="v86b-say">💬 “${v86bEsc((n.loi && n.loi.chao && n.loi.chao[0]) || 'Xin chào!')}”</div>`}
      <div class="v86b-tags">
        <button type="button" class="v86b-btn go" data-act="chat">💬 Trò chuyện${st.chao === hom ? ' (đã nói hôm nay)' : ' (+13 💞)'}</button>
        <button type="button" class="v86b-btn" data-act="nav">🧭 Chỉ đường tới gặp</button>
        ${host && typeof host.open === 'function' ? `<button type="button" class="v86b-btn" data-act="play">🎮 ${v86bEsc(host.game || 'Chơi')}</button>` : ''}
        ${!extra ? '<button type="button" class="v86b-btn" data-act="back">◀ Danh sách</button>' : ''}
      </div>
      <div class="v86b-sub">Đã biết · Thích: ${thichBiet.length ? thichBiet.join(', ') : 'tặng quà để khám phá'} · Không hợp: ${ghetBiet.length ? ghetBiet.join(', ') : '—'}</div>
      <div style="margin-top:10px"><b>🎁 Tặng quà (${daQua ? 'đã tặng hôm nay' : '1 lần/ngày'}${sn ? ' · 🎂 ×2 điểm hôm nay!' : ''}):</b></div>
      <div class="v86b-gifts">${daQua ? '<span class="v86b-tag">Hôm nay đã tặng quà cho ' + v86bEsc(n.ten) + ' rồi.</span>' : (tuiQua.length ? tuiQua.slice(0, 24).map(it =>
        `<button type="button" class="v86b-gbtn" data-gift="${v86bEsc(it.id)}"><span>${it.ic}</span><span>${v86bEsc(it.ten)} ×${it.n}</span></button>`
      ).join('') : '<span class="v86b-tag">Túi chưa có quà — thu hoạch nông sản hoặc nấu ăn để tặng nhé!</span>')}</div>
      <div style="margin-top:12px"><b>📖 Cảnh truyện ngắn (5 mức tim):</b></div>
      <div class="v86b-scenes">${(n.canh || []).map(c => {
        const mo = tim >= c.tim;
        return `<button type="button" class="v86b-btn ${mo ? 'go' : ''}" data-canh="${c.tim}" ${mo ? '' : 'disabled'}>${mo ? '❤️' : '🔒'} Tim ${c.tim}: ${v86bEsc(c.tieuDe)}</button>`;
      }).join('')}</div>
    </div>`;

    w.querySelector('.v86b-x').onclick = dong;
    const back = w.querySelector('[data-act="back"]');
    if(back) back.onclick = () => { sel = null; msgHtml = ''; ve(); };
    w.querySelector('[data-act="nav"]').onclick = () => { if(v86bChiDuong(sel)) dong(); };
    const play = w.querySelector('[data-act="play"]');
    if(play && host) play.onclick = () => { dong(); try { host.open(); } catch(e){} };
    w.querySelector('[data-act="chat"]').onclick = () => {
      const r = v86bNoiChuyen(sel);
      msgHtml = `💬 “${v86bEsc(r.cau)}”${r.cong ? ` <b>(+${r.cong} 💞)</b>` : ''}`;
      ve();
      if(r.moiMo && r.moiMo.length) setTimeout(() => v86bMoCanh(sel, r.moiMo[0]), 262);
    };
    w.querySelectorAll('[data-gift]').forEach(b => {
      b.onclick = () => {
        const r = v86bTangQua(sel, b.dataset.gift);
        if(!r.ok){ msgHtml = v86bEsc(r.msg); ve(); return; }
        const tag = r.muc === 'thich' ? '💖 Rất thích!' : r.muc === 'ghet' ? '😅 Không hợp lắm' : '😊 Vui vẻ nhận quà';
        msgHtml = `${tag}${r.sn ? ' · 🎂 Sinh nhật ×2!' : ''} <b>(+${r.cong} 💞)</b><br>“${v86bEsc(r.cau)}”`;
        ve();
        if(r.moiMo && r.moiMo.length) setTimeout(() => v86bMoCanh(sel, r.moiMo[0]), 262);
      };
    });
    w.querySelectorAll('[data-canh]').forEach(b => {
      b.onclick = () => v86bMoCanh(sel, +b.dataset.canh);
    });
  };
  ve();
  return w;
}

// ---------- Vẽ 3 NPC bổ sung + Điểm E trên đảo ----------
function v86bHookDraw(){
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(VBn){
      const r = w0.apply(this, arguments);
      if(!V86B.on) return r;
      try {
        const list = v86bExtras(), P = typeof PLAYER !== 'undefined' ? PLAYER : null;
        for(const ag of list){
          const p = typeof v46Pos === 'function' ? v46Pos(ag) : [ag.x, ag.y];
          if(p[0] < VBn.x0 - 40 || p[0] > VBn.x1 + 40 || p[1] < VBn.y0 - 40 || p[1] > VBn.y1 + 40) continue;
          if(P && P.visible){ const pp = typeof v46Pos === 'function' ? v46Pos(P) : [P.x, P.y]; ag.dir = pp[0] < p[0] ? -1 : 1; }
          const sx = ag.x, sy = ag.y;
          ag.x = p[0]; ag.y = p[1];
          try { if(typeof drawPerson === 'function') drawPerson(ag); } finally { ag.x = sx; ag.y = sy; }
          const sn = v86bLaSinhNhat(ag.npcId);
          const tag = (sn ? '🎂 ' : '💞 ') + ag.name;
          if(ag._tagK !== tag){ ag._tagK = tag; ctx.font = '800 13px Nunito, sans-serif'; ag._tagW = ctx.measureText(tag).width + 10; }
          const tw = ag._tagW;
          ctx.save();
          ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(59,42,26,.85)'; ctx.fillRect(Math.round(p[0] - tw/2), Math.round(p[1] - 58), Math.round(tw), 17);
          ctx.fillStyle = '#fff8e6'; ctx.fillText(tag, p[0], p[1] - 45);
          ctx.restore();
        }
      } catch(e){}
      return r;
    };
  }
}

function v86bDiem(){
  if(!V86B.on || typeof PLAYER === 'undefined' || !PLAYER) return [];
  const p = typeof v46Pos === 'function' ? v46Pos(PLAYER) : [PLAYER.x, PLAYER.y];
  const out = [], dl = v86bDl();
  const cam = typeof v85bCamGoc === 'function' ? v85bCamGoc() : null;
  const camMeta = cam ? v86bDoInfo(cam) : null;
  const dangCamQua = !!(cam && camMeta && !camMeta.dc);

  // 1. 3 NPC bổ sung + Cô Ngọc + Bạn Minh luôn có điểm E
  const luonCo = ['ban-han', 'co-tu', 'ong-do', 'co-ngoc', 'ban-minh'];
  for(const id of Object.keys(dl)){
    const luon = luonCo.includes(id);
    if(!luon && !dangCamQua) continue;
    const q = v86bViTriNpc(id); if(!q) continue;
    if(Math.hypot(q[0] - p[0], q[1] - p[1]) > 78) continue;
    const n = dl[id];
    out.push({
      x:q[0], y:q[1], r:68, kieu:'lam', ic:v86bLaSinhNhat(id) ? '🎂' : '💞',
      id:'v86b:' + id,
      nhan:(dangCamQua ? 'Tặng quà / Gặp ' : 'Gặp ') + n.ten,
      chay:() => v86bMo(id, true)
    });
    break;
  }
  return out;
}

// ---------- Nối lịch 4 mùa (sinh nhật trên lịch + nút Bạn bè) ----------
function v86bHookLich(){
  if(typeof v86lMoLich === 'function'){
    const ml0 = v86lMoLich;
    v86lMoLich = function(){
      const r = ml0.apply(this, arguments);
      try {
        const w = document.getElementById('v86lLich'); if(!w) return r;
        const h = v86bHom(), dl = v86bDl();
        const os = w.querySelectorAll('.g .o');
        const snByDay = {};
        for(const id in dl){
          const n = dl[id];
          if(n.sinh && n.sinh.mua === h.mua) (snByDay[n.sinh.ngay] = snByDay[n.sinh.ngay] || []).push(n.ten);
        }
        os.forEach((o, idx) => {
          const d = idx + 1, list = snByDay[d];
          if(list && list.length){
            const sp = o.querySelector('span');
            if(sp && !sp.textContent.includes('🎂')) sp.textContent = (sp.textContent ? sp.textContent + ' ' : '') + '🎂';
            o.title = (o.title ? o.title + ' · ' : '') + '🎂 Sinh nhật: ' + list.join(', ');
          }
        });
        const ds = w.querySelector('.ds');
        if(ds){
          const lines = Object.keys(snByDay).sort((a, b) => a - b).map(d => `🎂 <b>Ngày ${d}</b> Sinh nhật ${snByDay[d].join(', ')}`);
          if(lines.length) ds.innerHTML += '<br>' + lines.join('<br>');
        }
        const the = w.querySelector('.the');
        if(the && !the.querySelector('[data-v86b]')){
          const b = document.createElement('button');
          b.type = 'button'; b.dataset.v86b = '1';
          b.textContent = '💞 Sổ bạn bè (16 NPC)';
          b.style.marginRight = '8px';
          b.onclick = () => { w.remove(); v86bMo(); };
          const closeBtn = the.querySelector('button:last-child');
          if(closeBtn) the.insertBefore(b, closeBtn);
          else the.appendChild(b);
        }
      } catch(e){}
      return r;
    };
  }
  window.addEventListener('v86:lich', () => {
    const list = v86bSinhNhat();
    if(list.length) setTimeout(() => { try { toast(`🎂 Hôm nay là sinh nhật ${list.map(x => x.ten).join(', ')}! Tặng quà sẽ được ×2 điểm.`); } catch(e){} }, 2400);
  });
}

function v86bInit(){
  if(/[?&]nov86b/.test(location.search)){ V86B.on = false; return; }
  v86bExtras();
  v86bHookDraw();
  v86bHookLich();
  if(typeof v85ActNguon === 'function') v85ActNguon(v86bDiem);
  window.addEventListener('keydown', e => {
    if(e.code === 'Escape'){
      const cm = document.getElementById('v86bCanhModal');
      if(cm){ e.preventDefault(); e.stopImmediatePropagation(); cm.remove(); return; }
      const m = document.getElementById('v86bModal');
      if(m){ e.preventDefault(); e.stopImmediatePropagation(); m.remove(); V86B.el = null; }
    }
  }, true);
}

if(typeof v83fInit === 'function'){
  const v86bPrev = v83fInit;
  v83fInit = function(){
    const r = v86bPrev.apply(this, arguments);
    try { v86bInit(); } catch(e){ console.warn('v86b', e); }
    return r;
  };
}
