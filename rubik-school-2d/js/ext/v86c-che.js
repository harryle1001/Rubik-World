// ================= v86c · CHẾ TẠO (lõi 5 — nối V86C_CT + V86_VAT) =================
// - 25 công thức chế tạo (luyện thỏi đồng/sắt/vàng, bù nhìn, bình tưới tự động I/II/III, máy làm mứt, thùng ong, hộp giữ tươi, lò bánh, đồ thám hiểm…).
// - Đưa toàn bộ V86_VAT vào V85B.do để nằm chung túi đồ v85b, ăn được (an > 0) và bán được ở thùng bán v86d.
// - Máy chế tạo đặt lên nông trại có tác dụng thật: bình tưới tự động tưới mỗi sáng ('v86:sang'), thùng ong tạo mật mỗi 2 ngày, máy làm mứt ép trái cây, ghế gỗ ngồi hồi sức.
// - API: v86cMo() · v86cChe(id, n?) · v86cDatMay(id, x?, y?) · v86cTuoiTuDong() · v86cDaMo(ct). Tắt: ?nov86c
'use strict';

const V86C_PHI = 1.61803;
const V86C_KHACH_KEY = 'v86c-khach-v1';
const V86C_DAT_DUOC = new Set([
  'bu-nhin', 'binh-tuoi-tu-dong-1', 'binh-tuoi-tu-dong-2', 'binh-tuoi-tu-dong-3',
  'may-lam-mut', 'thung-ong', 'hop-giu-tuoi', 'lo-banh', 'den-long', 'ghe-go',
  'ban-go-tron', 'chuong-gio-thach-anh', 'thung-u-phan', 'hang-rao-da'
]);
const V86C = {on:true, guest:null, el:null, tab:'tat-ca'};

function v86cEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function v86cCt(){ return typeof V86C_CT === 'object' && Array.isArray(V86C_CT) ? V86C_CT : []; }
function v86cVat(){ return typeof V86_VAT === 'object' && V86_VAT ? V86_VAT : {}; }
function v86cS(){
  if(typeof PROF === 'object' && PROF){
    const v = PROF.v86 || (PROF.v86 = {});
    if(!v.che || typeof v.che !== 'object') v.che = {tong:0, lam:{}, dat:[], ngayGo:-1};
    if(!v.che.lam) v.che.lam = {};
    if(!Array.isArray(v.che.dat)) v.che.dat = [];
    return v.che;
  }
  if(!V86C.guest){
    try { V86C.guest = JSON.parse(localStorage.getItem(V86C_KHACH_KEY) || 'null') || {tong:0, lam:{}, dat:[], ngayGo:-1}; }
    catch(e){ V86C.guest = {tong:0, lam:{}, dat:[], ngayGo:-1}; }
  }
  return V86C.guest;
}
function v86cLuu(){
  try {
    if(typeof PROF === 'object' && PROF){ if(typeof saveProfile === 'function') saveProfile(); }
    else localStorage.setItem(V86C_KHACH_KEY, JSON.stringify(v86cS()));
  } catch(e){}
}
function v86cSfx(k){ try { if(typeof v78fSfx === 'function') v78fSfx(k || 'pop'); } catch(e){} }

function v86cMeta(id){
  if(typeof V85B === 'object' && V85B.do && V85B.do[id]) return V85B.do[id];
  const vat = v86cVat();
  if(vat[id]) return vat[id];
  try { if(typeof v85bMeta === 'function') return v85bMeta(id); } catch(e){}
  return {id, ten:id, ic:'📦', gia:0};
}
function v86cCo(id){
  try { if(typeof v85bCo === 'function') return v85bCo(id); } catch(e){}
  return (typeof PROF === 'object' && PROF && PROF.bag && PROF.bag[id]) || 0;
}
function v86cThem(id, n){
  if(typeof v85bThem === 'function'){ v85bThem(id, n, 1); return; }
  if(typeof PROF === 'object' && PROF){ PROF.bag = PROF.bag || {}; PROF.bag[id] = (PROF.bag[id] || 0) + n; }
}
function v86cBo(id, n){
  if(typeof v85bBo === 'function') return v85bBo(id, n);
  if(typeof PROF === 'object' && PROF && PROF.bag && (PROF.bag[id] || 0) >= n){
    PROF.bag[id] -= n;
    if(PROF.bag[id] <= 0) delete PROF.bag[id];
    return true;
  }
  return false;
}

// ---------- Điều kiện mở công thức ----------
function v86cNgay(){
  const n1 = (typeof PROF === 'object' && PROF && PROF.v86 && PROF.v86.ngay) || 1;
  let n2 = 1;
  try { if(typeof v86lHom === 'function') n2 = (v86lHom().i || 0) + 1; } catch(e){}
  return Math.max(n1, n2);
}
function v86cHangCao(){
  return (typeof PROF === 'object' && PROF && PROF.v86 && PROF.v86.hang && PROF.v86.hang.cao) || 0;
}
function v86cMaxTim(){
  const ban = (typeof PROF === 'object' && PROF && PROF.v86 && PROF.v86.ban) || {};
  let max = 0;
  for(const k in ban){
    const t = typeof v86bTim === 'function' ? v86bTim(k) : 0;
    if(t > max) max = t;
  }
  return max;
}
function v86cCap(){
  const tong = v86cS().tong || 0;
  return tong >= 21 ? 5 : tong >= 13 ? 4 : tong >= 5 ? 3 : tong >= 2 ? 2 : 1;
}
function v86cNongCap(){
  try {
    if(typeof v85fSoDem === 'function'){
      const d = v85fSoDem(), n = d.cay + d.qua + d.vat;
      return n >= 13 ? 5 : n >= 8 ? 3 : n >= 3 ? 2 : 1;
    }
  } catch(e){}
  return 1;
}
function v86cDaMo(ct){
  if(!ct) return {ok:false, lyDo:'Không tìm thấy công thức.'};
  const s = v86cS(), mo = String(ct.mo || '');
  if(s.lam[ct.id]) return {ok:true, lyDo:'Đã chế tạo'};
  if(/Mở sẵn từ ngày 1/i.test(mo)) return {ok:true, lyDo:'Mở sẵn'};
  const ngay = v86cNgay(), hang = v86cHangCao(), tim = v86cMaxTim(), cap = v86cCap(), nong = v86cNongCap();
  const mNgay = mo.match(/Ngày\s+(\d+)/i);
  if(mNgay && ngay >= +mNgay[1]) return {ok:true, lyDo:`Đạt ngày ${mNgay[1]}`};
  const mHang = mo.match(/tầng\s+(\d+)/i);
  if(mHang && hang >= +mHang[1]) return {ok:true, lyDo:`Đã tới hang tầng ${mHang[1]}`};
  const mTim = mo.match(/(\d+)\s*tim/i);
  if(mTim && tim >= +mTim[1]) return {ok:true, lyDo:`Đạt ${mTim[1]} tim kết bạn`};
  const mChe = mo.match(/Chế tạo bậc\s+(\d+)/i);
  if(mChe && cap >= +mChe[1]) return {ok:true, lyDo:`Chế tạo bậc ${mChe[1]}`};
  const mTrong = mo.match(/(?:Trồng trọt|Chăn nuôi|Nấu ăn|Khai khoáng) bậc\s+(\d+)/i);
  if(mTrong){
    const b = +mTrong[1];
    if(nong >= b || cap >= b || hang >= b * 2) return {ok:true, lyDo:mo};
  }
  if(/Chế tạo Máy làm mứt/i.test(mo) && (s.lam['may-lam-mut'] || v86cCo('may-lam-mut') > 0)) return {ok:true, lyDo:'Đã có Máy làm mứt'};
  if(/Chế tạo Lò bánh/i.test(mo) && (s.lam['lo-banh'] || v86cCo('lo-banh') > 0)) return {ok:true, lyDo:'Đã có Lò bánh'};
  // Mở nhẹ nhàng nếu đã đủ nguyên liệu trong túi cho công thức cơ bản
  const duLieu = Object.keys(ct.can || {}).every(k => v86cCo(k) >= ct.can[k]);
  if(duLieu && (hang >= 1 || ngay >= 2)) return {ok:true, lyDo:'Đủ nguyên liệu'};
  return {ok:false, lyDo:mo || 'Chưa mở khoá'};
}

function v86cDu(ct, n){
  const k = Math.max(1, n | 0);
  for(const id in (ct.can || {})){
    if(v86cCo(id) < ct.can[id] * k) return false;
  }
  return true;
}

function v86cChe(id, n){
  const ct = v86cCt().find(x => x.id === id);
  if(!ct) return {ok:false, msg:'Không tìm thấy công thức.'};
  const k = Math.max(1, n | 0);
  const st = v86cDaMo(ct);
  if(!st.ok) return {ok:false, msg:'Chưa mở: ' + st.lyDo};
  if(!v86cDu(ct, k)) return {ok:false, msg:'Chưa đủ nguyên liệu trong túi.'};
  for(const reqId in ct.can){
    if(!v86cBo(reqId, ct.can[reqId] * k)) return {ok:false, msg:'Thiếu ' + v86cMeta(reqId).ten};
  }
  const outParts = [];
  for(const outId in ct.ra){
    const qty = ct.ra[outId] * k;
    v86cThem(outId, qty);
    const m = v86cMeta(outId);
    outParts.push(`${m.ic} ${m.ten} ×${qty}`);
  }
  const s = v86cS();
  s.tong = (s.tong || 0) + k;
  s.lam[ct.id] = (s.lam[ct.id] || 0) + k;
  v86cLuu();
  v86cSfx('sparkle');
  try { if(typeof reward === 'function' && typeof PROF === 'object' && PROF) reward(13 * k, 0, 'Chế tạo ' + ct.ten, true); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v86:che', {detail:{id:ct.id, n:k, cap:v86cCap()}})); } catch(e){}
  return {ok:true, msg:`🔨 Đã chế tạo: ${outParts.join(', ')}`, ra:ct.ra};
}

// ---------- Đặt máy chế tạo & Tác dụng thực tế ----------
function v86cDatMay(id, x, y){
  if(!V86C_DAT_DUOC.has(id)) return {ok:false, msg:'Vật này dùng trực tiếp trong túi, không đặt ra sân.'};
  if(v86cCo(id) <= 0) return {ok:false, msg:'Không có vật này trong túi.'};
  let px = x, py = y;
  if(px == null || py == null){
    if(typeof PLAYER === 'object' && PLAYER && typeof v46Pos === 'function'){
      const p = v46Pos(PLAYER);
      px = Math.round(p[0] + (PLAYER.dir || 1) * 26);
      py = Math.round(p[1]);
    } else if(typeof V46L === 'object'){
      px = V46L.CX + 2160; py = V46L.CY - 340;
    } else {
      px = 0; py = 0;
    }
  }
  if(!v86cBo(id, 1)) return {ok:false, msg:'Không lấy được từ túi.'};
  const s = v86cS();
  s.dat.push({id, x:px, y:py, t:Date.now(), ngayThu:0, san:0});
  v86cLuu();
  v86cSfx('pop');
  try { toast(`🪴 Đã đặt ${v86cMeta(id).ten} lên đảo!`); } catch(e){}
  return {ok:true, x:px, y:py};
}

function v86cThuMay(idx){
  const s = v86cS(), m = s.dat[idx];
  if(!m) return false;
  s.dat.splice(idx, 1);
  v86cThem(m.id, 1);
  v86cLuu();
  v86cSfx('pop');
  try { toast(`📦 Đã cất ${v86cMeta(m.id).ten} vào túi.`); } catch(e){}
  return true;
}

function v86cTuoiTuDong(){
  if(typeof PROF !== 'object' || !PROF || !PROF.v85f || !PROF.v85f.o) return 0;
  const s = v86cS(), O = typeof V85F_O === 'number' ? V85F_O : 26;
  const now = typeof v85fNow === 'function' ? v85fNow() : Date.now();
  let watered = 0;
  for(const m of s.dat){
    let banKinh = 0;
    if(m.id === 'binh-tuoi-tu-dong-1') banKinh = O * 1.5;
    else if(m.id === 'binh-tuoi-tu-dong-2') banKinh = O * 2.1;
    else if(m.id === 'binh-tuoi-tu-dong-3') banKinh = O * 3.1;
    if(!banKinh) continue;
    for(const key in PROF.v85f.o){
      const o = PROF.v85f.o[key];
      if(!o || !o.c) continue;
      const [gx, gy] = key.split(',').map(Number);
      const cx = gx * O + O/2, cy = gy * O + O/2;
      if(Math.hypot(cx - m.x, cy - m.y) <= banKinh){
        try { if(typeof v85fChot === 'function') v85fChot(o); } catch(e){}
        o.w = now;
        watered++;
        try { if(typeof v85fBan === 'function') v85fBan(cx, cy); } catch(e){}
      }
    }
  }
  if(watered){
    try { if(typeof v85fLuu === 'function') v85fLuu(); } catch(e){}
    try { toast(`💦 Bình tưới tự động đã tưới ${watered} luống cây!`); } catch(e){}
  }
  return watered;
}

function v86cLamMut(){
  const traiCay = ['tao-sp', 'cam-sp', 'xoai-sp', 'chuoi-sp', 'dau-tay-sp', 'dao-sp', 'man-sp', 'oi-sp', 'buoi-sp'];
  const hit = traiCay.find(id => v86cCo(id) >= 2);
  if(!hit){
    try { toast('🍓 Cần 2 quả tươi bất kỳ (táo, cam, xoài, dâu tây, chuối…) để ủ thành Mứt trái cây.'); } catch(e){}
    return false;
  }
  if(!v86cBo(hit, 2)) return false;
  v86cThem('mut-trai-cay', 1);
  v86cSfx('sparkle');
  try { toast(`🏺 Đã ủ 2 ${v86cMeta(hit).ten} → +1 🍓 Mứt trái cây mật ong!`); } catch(e){}
  return true;
}

function v86cDungMay(idx){
  const s = v86cS(), m = s.dat[idx]; if(!m) return;
  if(m.id === 'may-lam-mut'){ v86cLamMut(); return; }
  if(m.id === 'thung-ong'){
    if(m.san > 0){
      v86cThem('hu-mat', m.san);
      try { toast(`🍯 Thu được +${m.san} Hũ mật ong từ thùng ong!`); } catch(e){}
      m.san = 0; v86cLuu(); v86cSfx('sparkle');
    } else {
      try { toast('🐝 Thùng ong sẽ tạo 1 hũ mật ong mỗi 2 ngày.'); } catch(e){}
    }
    return;
  }
  if(m.id === 'ghe-go'){
    const hom = (typeof PROF === 'object' && PROF && PROF.v86 && PROF.v86.ngay) || 1;
    if(m.ngayThu === hom){ try { toast('🪑 Bạn đã ngồi nghỉ trên ghế gỗ hôm nay rồi.'); } catch(e){} return; }
    m.ngayThu = hom; v86cLuu();
    if(typeof v86dDoiSuc === 'function') v86dDoiSuc(13, 'nghi');
    try { toast('🪑 Ngồi nghỉ trên ghế gỗ mát rượi (+13 ⚡ sức).'); } catch(e){}
    return;
  }
  if(m.id === 'lo-banh'){ if(typeof v85kMoBep === 'function') v85kMoBep('home'); else if(typeof v85kMo === 'function') v85kMo('home'); else v86cMo(); return; }
  if(m.id.startsWith('binh-tuoi-tu-dong')){ v86cTuoiTuDong(); return; }
  v86cMo();
}

function v86cNhatGo(){
  const s = v86cS();
  const hom = (typeof PROF === 'object' && PROF && PROF.v86 && PROF.v86.ngay) || 1;
  if(s.ngayGo === hom){
    try { toast('🪵 Đống gỗ & dây rừng hôm nay đã gom hết — mai sẽ có thêm cành rụng nhé!'); } catch(e){}
    return false;
  }
  if(typeof v86dSuc === 'function' && v86dSuc() < 2){
    try { toast('😴 Hơi mệt rồi — ăn chút gì hoặc nghỉ ngơi trước khi gom gỗ nhé.'); } catch(e){}
    return false;
  }
  if(typeof v86dDoiSuc === 'function') v86dDoiSuc(-2, 'go');
  s.ngayGo = hom;
  v86cThem('go', 5);
  v86cThem('soi-day', 3);
  v86cLuu();
  v86cSfx('pop');
  try { toast('🪵 Gom được +5 Gỗ thông và +3 Sợi dây thực vật!'); } catch(e){}
  return true;
}

// ---------- Giao diện Chế tạo ----------
function v86cCss(){
  if(document.getElementById('v86cCss')) return;
  const st = document.createElement('style');
  st.id = 'v86cCss';
  st.textContent = `
.v86c-ov{position:fixed;inset:0;z-index:205;background:rgba(20,14,8,.58);display:flex;align-items:center;justify-content:center;padding:10px}
.v86c-box{background:linear-gradient(180deg,#fff9ea,#f6e6c3);color:#3b2a1a;border:3px solid #6b4a2a;box-shadow:inset 0 0 0 2px #dfb97a,0 14px 36px rgba(0,0,0,.5);border-radius:16px;padding:16px;width:min(95vw,680px);max-height:88dvh;overflow:auto;font:700 15px/1.45 Nunito,system-ui,sans-serif}
.v86c-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:2px solid #e0c38c;padding-bottom:8px;margin-bottom:10px;flex-wrap:wrap}
.v86c-hd h3{margin:0;font-size:22px}
.v86c-sub{font-size:14px;color:#7a5230}
.v86c-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:2px solid #8a5a2b;background:#fff;color:#3b2a1a;font:800 14px/1.2 Nunito,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:none}
.v86c-ov button.v86c-btn:hover{background:#fff3c4;color:#3b2a1a}
.v86c-btn.go,.v86c-ov button.v86c-btn.go:hover{background:linear-gradient(180deg,#ffe066,#f6b93b);color:#3b2a1a}
.v86c-btn:disabled,.v86c-ov button.v86c-btn:disabled:hover{opacity:.48;cursor:default;background:#f4ead2;color:#6b4a2a}
.v86c-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.v86c-list{display:grid;gap:8px}
.v86c-row{background:#fffcf2;border:2px solid #dec18d;border-radius:12px;padding:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.v86c-row.lock{opacity:.68}
.v86c-ing{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.v86c-chip{padding:2px 8px;border-radius:8px;background:#efe2c4;font-size:14px}
.v86c-chip.ok{background:#e2f4d8;color:#235314}
.v86c-chip.no{background:#fce2dc;color:#8a2216}
.v86c-msg{margin:6px 0;padding:8px 10px;border-radius:10px;background:#fff;border:2px solid #e0c38c}
`;
  document.head.appendChild(st);
}

function v86cNhom(ct){
  if(/^luyen-thoi-/.test(ct.id)) return 'luyen';
  if(/^(den-hang-dong|thang-day|la-ban-hang|vong-tay-ho-phach)$/.test(ct.id)) return 'hang';
  if(/^(bu-nhin|binh-tuoi|may-|thung-|phan-bon)/.test(ct.id)) return 'nong';
  return 'nha';
}

function v86cMo(){
  v86cCss();
  let w = document.getElementById('v86cModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86cModal';
  w.className = 'v86c-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Bàn chế tạo');
  const dong = () => { w.remove(); V86C.el = null; };
  w.onclick = e => { if(e.target === w) dong(); };
  document.body.appendChild(w);
  V86C.el = w;

  let msg = '';
  const ve = () => {
    const s = v86cS(), cts = v86cCt(), tab = V86C.tab;
    const tabs = [['tat-ca', 'Tất cả'], ['nong', '🌱 Nông trại'], ['luyen', '🔥 Luyện quặng'], ['hang', '⛏️ Thám hiểm'], ['nha', '🏠 Nhà & Bếp'], ['dat', `🪴 Đặt máy (${s.dat.length})`]];
    let body = '';
    if(tab === 'dat'){
      const coDat = [...V86C_DAT_DUOC].filter(id => v86cCo(id) > 0);
      body = `<div class="v86c-sub" style="margin-bottom:8px">Đặt máy lên vị trí hiện tại của bạn (khuyên đặt gần ruộng ở Nông trại Đảo).</div>
        <div class="v86c-list">
          ${coDat.length ? coDat.map(id => {
            const m = v86cMeta(id);
            return `<div class="v86c-row"><div><b>${m.ic} ${v86cEsc(m.ten)} (×${v86cCo(id)})</b><div class="v86c-sub">${v86cEsc(m.mota || '')}</div></div>
              <button type="button" class="v86c-btn go" data-place="${id}">🪴 Đặt xuống đây</button></div>`;
          }).join('') : '<div class="v86c-sub">Chưa có máy nào trong túi — hãy chế tạo Bù nhìn, Bình tưới tự động, Máy làm mứt… ở các thẻ bên cạnh!</div>'}
          ${s.dat.length ? '<div style="margin-top:8px"><b>Đã đặt trên đảo:</b></div>' + s.dat.map((d, idx) => {
            const m = v86cMeta(d.id);
            return `<div class="v86c-row"><div><b>${m.ic} ${v86cEsc(m.ten)}</b> <span class="v86c-sub">@(${Math.round(d.x)}, ${Math.round(d.y)})</span></div>
              <div style="display:flex;gap:6px"><button type="button" class="v86c-btn go" data-use="${idx}">✋ Dùng</button><button type="button" class="v86c-btn" data-pick="${idx}">📦 Cất vào túi</button></div></div>`;
          }).join('') : ''}
        </div>`;
    } else {
      const list = cts.filter(c => tab === 'tat-ca' || v86cNhom(c) === tab);
      body = `<div class="v86c-list">${list.map(c => {
        const st = v86cDaMo(c), du1 = st.ok && v86cDu(c, 1);
        const ings = Object.keys(c.can).map(id => {
          const co = v86cCo(id), can = c.can[id], m = v86cMeta(id);
          return `<span class="v86c-chip ${co >= can ? 'ok' : 'no'}">${m.ic} ${v86cEsc(m.ten)} ${co}/${can}</span>`;
        }).join('');
        const raTxt = Object.keys(c.ra).map(id => `${v86cMeta(id).ic} ×${c.ra[id]}`).join(' ');
        return `<div class="v86c-row ${st.ok ? '' : 'lock'}">
          <div style="flex:1;min-width:220px">
            <div><b>${c.ic} ${v86cEsc(c.ten)}</b> → <span>${raTxt}</span> ${st.ok ? '' : `<span class="v86c-sub">· 🔒 ${v86cEsc(c.mo)}</span>`}</div>
            <div class="v86c-sub">${v86cEsc(c.tac)}</div>
            <div class="v86c-ing">${ings}</div>
          </div>
          <button type="button" class="v86c-btn ${du1 ? 'go' : ''}" data-craft="${c.id}" ${du1 ? '' : 'disabled'}>${st.ok ? '🔨 Chế tạo' : '🔒 Khoá'}</button>
        </div>`;
      }).join('')}</div>`;
    }
    w.innerHTML = `<div class="v86c-box">
      <div class="v86c-hd">
        <div><div class="v86c-sub">Kỹ năng Chế tạo bậc ${v86cCap()}/5 · Đã chế tạo ${s.tong || 0} món</div>
        <h3>⚒️ Bàn chế tạo (${cts.length} công thức)</h3></div>
        <button type="button" class="v86c-btn" data-x>✕</button>
      </div>
      <div class="v86c-tabs">${tabs.map(([k, lb]) => `<button type="button" class="v86c-btn ${tab === k ? 'go' : ''}" data-tab="${k}">${lb}</button>`).join('')}</div>
      ${msg ? `<div class="v86c-msg">${v86cEsc(msg)}</div>` : ''}
      ${body}
    </div>`;

    w.querySelector('[data-x]').onclick = dong;
    w.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { V86C.tab = b.dataset.tab; msg = ''; ve(); }; });
    w.querySelectorAll('[data-craft]').forEach(b => {
      b.onclick = () => { const r = v86cChe(b.dataset.craft, 1); msg = r.msg; ve(); };
    });
    w.querySelectorAll('[data-place]').forEach(b => {
      b.onclick = () => { const r = v86cDatMay(b.dataset.place); msg = r.msg; ve(); };
    });
    w.querySelectorAll('[data-use]').forEach(b => { b.onclick = () => { v86cDungMay(+b.dataset.use); ve(); }; });
    w.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => { v86cThuMay(+b.dataset.pick); ve(); }; });
  };
  ve();
  return w;
}

// ---------- Vẽ máy đã đặt & Điểm E ----------
function v86cDrawWorld(){
  if(!V86C.on || typeof V46L !== 'object' || typeof cam === 'undefined' || cam.z < .35) return;
  const cx = V46L.CX, cy = V46L.CY;
  // Bàn chế tạo & Đống gỗ cố định cạnh nông trại
  const banX = cx + 2162, banY = cy - 322, goX = cx + 2052, goY = cy - 335;
  for(const [x, y, ic, lb] of [[banX, banY, '⚒️', 'Bàn chế tạo'], [goX, goY, '🪵', 'Gỗ & dây']]){
    if(typeof inVB === 'function' && !inVB(x, y)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(107,74,42,.88)'; ctx.fillRect(Math.round(x - 14), Math.round(y - 22), 28, 20);
    ctx.strokeStyle = '#dfb97a'; ctx.lineWidth = 1.5; ctx.strokeRect(Math.round(x - 14), Math.round(y - 22), 28, 20);
    ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ic, x, y - 8);
    ctx.font = '800 12px Nunito, sans-serif'; ctx.fillStyle = '#fff8e6'; ctx.fillText(lb, x, y - 26);
    ctx.restore();
  }
  const s = v86cS();
  for(const d of s.dat){
    if(typeof inVB === 'function' && !inVB(d.x, d.y)) continue;
    const m = v86cMeta(d.id);
    ctx.save();
    ctx.fillStyle = 'rgba(40,30,20,.22)';
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 12, 4, 0, 0, Math.PI*2); ctx.fill();
    ctx.font = '22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(m.ic || '⚙️', d.x, d.y - 4);
    if(d.san > 0){
      ctx.font = '800 12px sans-serif'; ctx.fillStyle = '#ffd23f';
      ctx.fillText('🍯' + d.san, d.x, d.y - 26);
    }
    ctx.restore();
  }
}

function v86cDiem(){
  if(!V86C.on || typeof V46L !== 'object' || !V46L.CX) return [];
  const cx = V46L.CX, cy = V46L.CY, out = [];
  out.push({x:cx + 2162, y:cy - 322, r:44, kieu:'lam', ic:'⚒️', id:'v86c:ban', nhan:'Bàn chế tạo', chay:() => v86cMo()});
  out.push({x:cx + 2052, y:cy - 335, r:44, kieu:'lam', ic:'🪵', id:'v86c:go', nhan:'Gom gỗ & dây rừng', chay:() => v86cNhatGo()});
  const s = v86cS();
  s.dat.forEach((d, idx) => {
    const m = v86cMeta(d.id);
    out.push({x:d.x, y:d.y, r:42, kieu:'lam', ic:m.ic || '⚙️', id:'v86c:may:' + idx, nhan:'Dùng ' + m.ten, chay:() => v86cDungMay(idx)});
  });
  return out;
}

function v86cRegisterItems(){
  if(typeof v85bDo !== 'function') return;
  const vat = v86cVat();
  for(const id in vat){
    const it = vat[id];
    if(typeof V85B === 'object' && V85B.do && !V85B.do[id]) v85bDo(it);
  }
}

function v86cInit(){
  if(/[?&]nov86c/.test(location.search)){ V86C.on = false; return; }
  v86cRegisterItems();
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(){ const r = w0.apply(this, arguments); try { v86cDrawWorld(); } catch(e){} return r; };
  }
  if(typeof v85ActNguon === 'function') v85ActNguon(v86cDiem);
  window.addEventListener('v86:sang', () => {
    v86cTuoiTuDong();
    const s = v86cS(), ngay = v86cNgay();
    for(const d of s.dat){
      if(d.id === 'thung-ong' && ngay % 2 === 0){ d.san = Math.min(3, (d.san || 0) + 1); }
    }
    v86cLuu();
  });
  window.addEventListener('v85:an', () => {
    if(v86cCo('hop-giu-tuoi') > 0 || v86cS().dat.some(d => d.id === 'hop-giu-tuoi')){
      if(typeof v86dDoiSuc === 'function') v86dDoiSuc(5, 'hop-giu-tuoi');
    }
  });
  window.addEventListener('keydown', e => {
    if(e.code === 'Escape'){
      const m = document.getElementById('v86cModal');
      if(m){ e.preventDefault(); e.stopImmediatePropagation(); m.remove(); V86C.el = null; }
    }
  }, true);
}

if(typeof v83fInit === 'function'){
  const v86cPrev = v83fInit;
  v83fInit = function(){
    const r = v86cPrev.apply(this, arguments);
    try { v86cInit(); } catch(e){ console.warn('v86c', e); }
    return r;
  };
}
