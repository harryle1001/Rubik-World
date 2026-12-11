// ================= v86n · NHÀ + NÂNG CẤP 3 BẬC + NHÀ KÍNH (lõi 4) =================
// - Bậc 1: Chòi nông trại (choi.tmj, có sẵn $0)
// - Bậc 2: Nhà gỗ (nha-go.tmj, nâng cấp $1.000)
// - Bậc 3: Nhà 2 tầng (nha-2-tang-t1.tmj + nha-2-tang-t2.tmj, nâng cấp $2.618)
// - Mở rộng Nhà kính 4 mùa (tầng 2): nâng cấp $6.854 — trồng 6 chậu cây mọi mùa nhanh ×1,618, không héo trái mùa.
// - Đọc trực tiếp bản đồ Tiled (.tmj) + tileset-tam-v86.png trong assets/map-v86/, hỗ trợ va-cham + diem (cua, giuong, bep, thung, cau-do, loi-ra).
// - API: v86nVao(mapId?) · v86nNangCap() · v86nMoNangCap() · v86nMoKinh() · v86nBac() · V86N_BAC. Tắt: ?nov86n
'use strict';

const V86N_PHI = 1.61803;
const V86N_KHACH_KEY = 'v86n-khach-v1';
const V86N_DIR = 'assets/map-v86/';
const V86N_BAC = [
  {bac:1, ten:'Chòi nông trại', gia:0,    map:'choi.tmj',          mota:'Chòi gỗ nhỏ ấm cúng có giường ngủ, bếp củi và thùng đồ.'},
  {bac:2, ten:'Nhà gỗ',         gia:1000, map:'nha-go.tmj',        mota:'Nhà gỗ rộng rãi 16×10 ô, bếp tiện nghi và không gian thoáng.'},
  {bac:3, ten:'Nhà 2 tầng',     gia:2618, map:'nha-2-tang-t1.tmj', mota:'Nhà lớn 2 tầng có cầu thang, bàn chế tạo và góc nhà kính tầng 2.'}
];
const V86N_KINH_GIA = 6854;
const V86N = {on:true, guest:null, maps:{}, ts:null, tsImg:null, tsLoad:0, cur:null, raf:0, last:0, keys:{}, el:null};

function v86nEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function v86nS(){
  if(typeof PROF === 'object' && PROF){
    const v = PROF.v86 || (PROF.v86 = {});
    if(!v.nha || typeof v.nha !== 'object') v.nha = {bac:1, kinh:0, pots:{}};
    if(!v.nha.bac) v.nha.bac = 1;
    if(!v.nha.pots) v.nha.pots = {};
    return v.nha;
  }
  if(!V86N.guest){
    try { V86N.guest = JSON.parse(localStorage.getItem(V86N_KHACH_KEY) || 'null') || {bac:1, kinh:0, pots:{}}; }
    catch(e){ V86N.guest = {bac:1, kinh:0, pots:{}}; }
  }
  return V86N.guest;
}
function v86nLuu(){
  try {
    if(typeof PROF === 'object' && PROF){ if(typeof saveProfile === 'function') saveProfile(); }
    else localStorage.setItem(V86N_KHACH_KEY, JSON.stringify(v86nS()));
  } catch(e){}
}
function v86nBac(){ return Math.max(1, Math.min(3, v86nS().bac | 0)); }
function v86nCoKinh(){ return !!(v86nS().kinh); }
function v86nSfx(k){ try { if(typeof v78fSfx === 'function') v78fSfx(k || 'pop'); } catch(e){} }

// ---------- Nạp & vẽ bản đồ Tiled (.tmj) dùng chung cho v86n & v86k ----------
function v86nLoadTileset(){
  if(V86N.tsImg) return Promise.resolve(V86N.tsImg);
  if(V86N.tsLoad) return V86N.tsLoad;
  V86N.tsLoad = new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => { V86N.tsImg = im; res(im); };
    im.onerror = () => rej(new Error('Không tải được tileset-tam-v86.png'));
    im.src = V86N_DIR + 'tileset-tam-v86.png';
  });
  return V86N.tsLoad;
}
function v86nProp(obj, key){
  if(!obj || !Array.isArray(obj.properties)) return undefined;
  const hit = obj.properties.find(p => p && p.name === key);
  return hit ? hit.value : undefined;
}
async function v86nLoadMap(file){
  if(V86N.maps[file]) return V86N.maps[file];
  const [data, img] = await Promise.all([
    fetch(V86N_DIR + file).then(r => { if(!r.ok) throw new Error(file + ' HTTP ' + r.status); return r.json(); }),
    v86nLoadTileset()
  ]);
  const ts = (data.tilesets && data.tilesets[0]) || {};
  const firstgid = ts.firstgid || 1;
  const cols = ts.columns || Math.max(1, Math.floor(img.width / (data.tilewidth || 16)));
  const tw = data.tilewidth || 16, th = data.tileheight || 16;
  const W = data.width, H = data.height;
  const cv = document.createElement('canvas');
  cv.width = W * tw; cv.height = H * th;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;

  const layers = data.layers || [];
  for(const lname of ['nen', 'vat']){
    const L = layers.find(l => l.name === lname && l.type === 'tilelayer');
    if(!L || !Array.isArray(L.data)) continue;
    for(let i = 0; i < L.data.length; i++){
      const raw = L.data[i] >>> 0;
      if(!raw) continue;
      const gid = raw & 0x1FFFFFFF;
      const lid = gid - firstgid;
      if(lid < 0) continue;
      const sx = (lid % cols) * tw, sy = Math.floor(lid / cols) * th;
      const dx = (i % W) * tw, dy = Math.floor(i / W) * th;
      const fh = !!(raw & 0x80000000), fv = !!(raw & 0x40000000), fd = !!(raw & 0x20000000);
      if(!fh && !fv && !fd){
        g.drawImage(img, sx, sy, tw, th, dx, dy, tw, th);
      } else {
        g.save();
        g.translate(dx + tw/2, dy + th/2);
        if(fd){ g.rotate(Math.PI/2); g.scale(1, -1); }
        g.scale(fh ? -1 : 1, fv ? -1 : 1);
        g.drawImage(img, sx, sy, tw, th, -tw/2, -th/2, tw, th);
        g.restore();
      }
    }
  }
  const vc = (layers.find(l => l.name === 'va-cham') || {}).objects || [];
  const diem = ((layers.find(l => l.name === 'diem') || {}).objects || []).map(o => ({
    name:o.name || '',
    loai:o.type || o.class || v86nProp(o, 'loai') || o.name || '',
    dich:v86nProp(o, 'dich') || '',
    tu:v86nProp(o, 'tu') || '',
    x:o.x, y:o.y, w:o.width || tw, h:o.height || th,
    cx:o.x + (o.width || tw)/2, cy:o.y + (o.height || th)/2
  }));
  const parsed = {file, data, tw, th, W, H, pw:W*tw, ph:H*th, bg:cv, vc, diem};
  V86N.maps[file] = parsed;
  return parsed;
}

// ---------- Nâng cấp nhà & Nhà kính 4 mùa ----------
function v86nNangCap(){
  const s = v86nS(), b = v86nBac();
  if(b < 3){
    const next = V86N_BAC[b];
    const money = (typeof PROF === 'object' && PROF ? +PROF.money || 0 : 0);
    if(money < next.gia) return {ok:false, msg:`Cần $${next.gia} để nâng cấp lên ${next.ten} (hiện có $${money}).`};
    if(typeof PROF === 'object' && PROF) PROF.money -= next.gia;
    s.bac = next.bac;
    v86nLuu();
    try { if(typeof renderProfHud === 'function') renderProfHud(); } catch(e){}
    v86nSfx('sparkle');
    try { toast(`🏠 Đã nâng cấp lên ${next.ten}!`); } catch(e){}
    try { window.dispatchEvent(new CustomEvent('v86:nha', {detail:{bac:s.bac, kinh:s.kinh}})); } catch(e){}
    return {ok:true, bac:s.bac, ten:next.ten};
  }
  if(!s.kinh){
    const money = (typeof PROF === 'object' && PROF ? +PROF.money || 0 : 0);
    if(money < V86N_KINH_GIA) return {ok:false, msg:`Cần $${V86N_KINH_GIA} để mở Nhà kính 4 mùa trên tầng 2 (hiện có $${money}).`};
    if(typeof PROF === 'object' && PROF) PROF.money -= V86N_KINH_GIA;
    s.kinh = 1;
    v86nLuu();
    try { if(typeof renderProfHud === 'function') renderProfHud(); } catch(e){}
    v86nSfx('sparkle');
    try { toast('🌿 Đã mở Nhà kính 4 mùa trên tầng 2! Trồng cây bất chấp mùa.'); } catch(e){}
    try { window.dispatchEvent(new CustomEvent('v86:nha', {detail:{bac:s.bac, kinh:1}})); } catch(e){}
    return {ok:true, bac:s.bac, kinh:1, ten:'Nhà kính 4 mùa'};
  }
  return {ok:false, msg:'Nhà của bạn đã đạt mức hoàn thiện cao nhất!'};
}

function v86nMoNangCap(){
  v86nCss();
  const s = v86nS(), b = v86nBac(), money = typeof PROF === 'object' && PROF ? +PROF.money || 0 : 0;
  let w = document.getElementById('v86nUpModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86nUpModal';
  w.className = 'v86n-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Nâng cấp nhà');
  const next = b < 3 ? V86N_BAC[b] : (!s.kinh ? {ten:'Nhà kính 4 mùa (tầng 2)', gia:V86N_KINH_GIA, mota:'Trồng 6 chậu cây bất chấp mùa, lớn nhanh ×1,618.'} : null);
  w.innerHTML = `<div class="v86n-card">
    <div class="v86n-hd">
      <div><div class="v86n-sub">Ngôi nhà nông trại · Hiện có $${money}</div>
      <h3>🔨 Nâng cấp Nhà (${V86N_BAC[b - 1].ten}${s.kinh ? ' + Nhà kính' : ''})</h3></div>
      <button type="button" class="v86n-btn" data-x>✕</button>
    </div>
    <div class="v86n-tiers">${V86N_BAC.map(t => `<div class="v86n-tier ${b >= t.bac ? 'ok' : ''}">
      <b>${b >= t.bac ? '✅' : '🔒'} Bậc ${t.bac}: ${t.ten}</b> · <span>${t.gia ? '$' + t.gia : 'Có sẵn'}</span>
      <div class="v86n-sub">${t.mota}</div>
    </div>`).join('')}
      <div class="v86n-tier ${s.kinh ? 'ok' : ''}">
        <b>${s.kinh ? '✅' : '🔒'} Mở rộng: Nhà kính 4 mùa (tầng 2)</b> · <span>$${V86N_KINH_GIA}</span>
        <div class="v86n-sub">Góc nhà kính trồng 6 chậu cây quanh năm, không héo khi sang mùa, tốc độ ×1,618.</div>
      </div>
    </div>
    <div id="v86nUpMsg" class="v86n-sub" style="margin-top:8px"></div>
    <div class="v86n-ft">
      ${next ? `<button type="button" class="v86n-btn go" data-up>🔨 Nâng cấp ${next.ten} ($${next.gia})</button>` : '<span class="v86n-sub">✨ Đã mở hết toàn bộ bậc nhà!</span>'}
      <button type="button" class="v86n-btn" data-x>Đóng</button>
    </div>
  </div>`;
  const dong = () => w.remove();
  w.querySelectorAll('[data-x]').forEach(x => { x.onclick = dong; });
  w.onclick = e => { if(e.target === w) dong(); };
  const up = w.querySelector('[data-up]');
  if(up) up.onclick = () => {
    const r = v86nNangCap();
    if(!r.ok){ w.querySelector('#v86nUpMsg').textContent = r.msg; return; }
    dong();
    if(V86N.cur) v86nVao(V86N_BAC[v86nBac() - 1].map);
  };
  document.body.appendChild(w);
  return w;
}

// ---------- Nhà kính 4 mùa (6 chậu trồng mọi mùa trên tầng 2) ----------
function v86nPotTien(p, t){
  if(!p || !p.c || typeof V85F_CAY !== 'object' || !V85F_CAY[p.c]) return 0;
  const T = V85F_CAY[p.c].ngay * (typeof V85F_NGAY === 'number' ? V85F_NGAY : 24*60*1000);
  return Math.min(1, (p.p || 0) + Math.max(0, t - (p.t || t)) * V86N_PHI / T);
}
function v86nMoKinh(){
  v86nCss();
  if(!v86nCoKinh()){ v86nMoNangCap(); return; }
  const s = v86nS(), now = typeof v85fNow === 'function' ? v85fNow() : Date.now();
  const cays = typeof V85F_CAY === 'object' ? Object.keys(V85F_CAY) : [];
  const hatTrongTui = cays.filter(k => (typeof v85bCo === 'function' ? v85bCo('hat-' + k) : 0) > 0);
  let chonHat = hatTrongTui[0] || '';

  let w = document.getElementById('v86nKinhModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86nKinhModal';
  w.className = 'v86n-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Nhà kính 4 mùa');
  const dong = () => w.remove();
  w.onclick = e => { if(e.target === w) dong(); };
  document.body.appendChild(w);

  const ve = () => {
    const t = typeof v85fNow === 'function' ? v85fNow() : Date.now();
    w.innerHTML = `<div class="v86n-card">
      <div class="v86n-hd">
        <div><div class="v86n-sub">Trồng bất chấp mùa · Không héo · Nhanh ×1,618</div>
        <h3>🌿 Nhà kính 4 mùa (6 chậu)</h3></div>
        <button type="button" class="v86n-btn" data-x>✕</button>
      </div>
      <div style="margin-bottom:8px">${hatTrongTui.length ? `<label>Chọn hạt: <select id="v86nHatSel" class="v86n-sel">${hatTrongTui.map(k => {
        const c = V85F_CAY[k], sl = typeof v85bCo === 'function' ? v85bCo('hat-' + k) : 0;
        return `<option value="${k}" ${k === chonHat ? 'selected' : ''}>${c.ic} ${c.ten} (×${sl})</option>`;
      }).join('')}</select></label>` : '<span class="v86n-sub">Trong túi chưa có hạt giống — mua ở chợ để trồng trong nhà kính nhé!</span>'}</div>
      <div class="v86n-pots">${[0, 1, 2, 3, 4, 5].map(idx => {
        const p = s.pots[idx], c = p && p.c && V85F_CAY[p.c], pct = p && c ? Math.round(v86nPotTien(p, t)*100) : 0;
        return `<div class="v86n-pot">
          <b>Chậu ${idx + 1}</b>
          ${c ? `<div>${c.ic} ${c.ten} (${pct}%)</div>
            <button type="button" class="v86n-btn ${pct >= 100 ? 'go' : ''}" data-pot="${idx}" data-act="${pct >= 100 ? 'thu' : 'xem'}">${pct >= 100 ? '🧺 Thu hoạch' : '🌱 Đang lớn'}</button>`
            : `<div>🪴 Trống</div><button type="button" class="v86n-btn go" data-pot="${idx}" data-act="gieo" ${chonHat ? '' : 'disabled'}>🌱 Trồng</button>`}
        </div>`;
      }).join('')}</div>
    </div>`;
    w.querySelector('[data-x]').onclick = dong;
    const sel = w.querySelector('#v86nHatSel');
    if(sel) sel.onchange = () => { chonHat = sel.value; };
    w.querySelectorAll('[data-pot]').forEach(b => {
      b.onclick = () => {
        const idx = b.dataset.pot, act = b.dataset.act;
        if(act === 'gieo' && chonHat){
          if(typeof v85bBo === 'function' && !v85bBo('hat-' + chonHat, 1)) return;
          s.pots[idx] = {c:chonHat, p:0, t:typeof v85fNow === 'function' ? v85fNow() : Date.now()};
          v86nLuu(); v86nSfx('pop'); ve();
        } else if(act === 'thu'){
          const p = s.pots[idx], c = p && p.c && V85F_CAY[p.c];
          if(!c) return;
          if(typeof v85bThem === 'function') v85bThem(p.c + '-sp', c.sl || 2);
          if(c.lai){ p.p = Math.max(0, 1 - c.lai/c.ngay); p.t = typeof v85fNow === 'function' ? v85fNow() : Date.now(); }
          else delete s.pots[idx];
          v86nLuu(); v86nSfx('sparkle');
          try { window.dispatchEvent(new CustomEvent('v85:thu', {detail:{loai:'cay', id:c ? p.c : ''}})); } catch(e){}
          ve();
        }
      };
    });
  };
  ve();
}

// ---------- Vào nhà (khung chạy Tiled map) ----------
function v86nCss(){
  if(document.getElementById('v86nCss')) return;
  const st = document.createElement('style');
  st.id = 'v86nCss';
  st.textContent = `
.v86n-ov{position:fixed;inset:0;z-index:206;background:rgba(16,12,8,.72);display:flex;align-items:center;justify-content:center;padding:8px}
.v86n-card{background:linear-gradient(180deg,#fff9ea,#f6e6c3);color:#3b2a1a;border:3px solid #6b4a2a;box-shadow:inset 0 0 0 2px #dfb97a,0 14px 36px rgba(0,0,0,.55);border-radius:16px;padding:14px;width:min(96vw,760px);max-height:92dvh;overflow:auto;font:700 15px/1.45 Nunito,system-ui,sans-serif}
.v86n-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.v86n-hd h3{margin:0;font-size:20px;line-height:1.25}
.v86n-sub{font-size:14px;color:#7a5230}
.v86n-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:10px;border:2px solid #8a5a2b;background:#fff;color:#3b2a1a;font:800 14px/1.2 Nunito,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:none}
.v86n-ov button.v86n-btn:hover{background:#fff3c4;color:#3b2a1a}
.v86n-btn.go,.v86n-ov button.v86n-btn.go:hover{background:linear-gradient(180deg,#ffe066,#f6b93b);color:#3b2a1a}
.v86n-btn:disabled,.v86n-ov button.v86n-btn:disabled:hover{opacity:.5;cursor:default;background:#f4ead2;color:#6b4a2a}
.v86n-ov select.v86n-sel{min-height:44px;border-radius:8px;padding:4px 10px;border:2px solid #8a5a2b;background:#fff;color:#3b2a1a;font:800 14px/1.2 Nunito,system-ui,sans-serif;box-shadow:none}
.v86n-stage{position:relative;background:#1e140c;border:2px solid #6b4a2a;border-radius:12px;overflow:hidden;display:flex;justify-content:center;align-items:center}
#v86nCv{display:block;width:100%;height:auto;max-height:56dvh;image-rendering:pixelated;object-fit:contain}
.v86n-ctl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap}
.v86n-dpad{display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(2,46px);gap:4px}
.v86n-dpad button{min-width:46px;min-height:46px;border-radius:10px;border:2px solid #8a5a2b;background:#fff8e6;color:#3b2a1a;font:900 18px sans-serif;cursor:pointer;box-shadow:none}
.v86n-ov .v86n-dpad button:hover{background:#ffe9a8;color:#3b2a1a}
.v86n-dpad .u{grid-column:2;grid-row:1}.v86n-dpad .l{grid-column:1;grid-row:2}.v86n-dpad .d{grid-column:2;grid-row:2}.v86n-dpad .r{grid-column:3;grid-row:2}
.v86n-tiers{display:grid;gap:8px;margin-top:8px}
.v86n-tier{background:#fffcf2;border:2px solid #dec18d;border-radius:10px;padding:8px 10px}
.v86n-tier.ok{border-color:#7cb342;background:#f4fbe9}
.v86n-pots{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;margin-top:8px}
.v86n-pot{background:#fffcf2;border:2px solid #dec18d;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}
.v86n-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:10px;flex-wrap:wrap}
`;
  document.head.appendChild(st);
}

function v86nBlocked(m, x, y){
  const r = 5;
  if(x < r || x > m.pw - r || y < r + 4 || y > m.ph - r) return true;
  for(const o of m.vc){
    const ox = o.x, oy = o.y, ow = o.width || 16, oh = o.height || 16;
    if(x + r > ox && x - r < ox + ow && y + 2 > oy && y - r < oy + oh) return true;
  }
  return false;
}
function v86nNearDiem(c){
  if(!c || !c.m) return null;
  let best = null, bd = 26;
  for(const d of c.m.diem){
    if(d.loai === 'cua') continue;
    const dist = Math.hypot(c.x - d.cx, c.y - d.cy);
    if(dist < bd){ bd = dist; best = d; }
  }
  return best;
}
function v86nDiemLabel(d){
  if(!d) return '';
  if(d.loai === 'giuong') return '🛏️ Đi ngủ tới sáng';
  if(d.loai === 'bep') return '🍳 Nấu ăn';
  if(d.loai === 'thung') return '📦 Thùng bán nông sản';
  if(d.loai === 'loi-ra'){
    if(d.dich === 'nha-2-tang-t2') return '🪜 Lên tầng 2';
    if(d.dich === 'nha-2-tang-t1') return '🪜 Xuống tầng 1';
    return '🚪 Ra ngoài';
  }
  if(d.loai === 'cau-do'){
    return (V86N.cur && V86N.cur.m && V86N.cur.m.file === 'nha-2-tang-t2.tmj') ? '🌿 Nhà kính 4 mùa' : '⚒️ Bàn chế tạo';
  }
  return d.name || d.loai;
}
function v86nThucHienDiem(d){
  if(!d) return;
  if(d.loai === 'giuong'){
    v86nDong();
    if(typeof v86dNgu === 'function') v86dNgu(false);
    return;
  }
  if(d.loai === 'bep'){
    if(typeof v85kMoBep === 'function'){
      v85kMoBep('home');
      const km = document.getElementById('v85kM');
      if(km) km.style.zIndex = '220';
    } else if(typeof v85kMo === 'function') v85kMo('home');
    else try { toast('🍳 Bếp sẵn sàng!'); } catch(e){}
    return;
  }
  if(d.loai === 'thung'){
    if(typeof v86dThung === 'function') v86dThung();
    return;
  }
  if(d.loai === 'loi-ra'){
    if(d.dich === 'nha-2-tang-t2' || d.dich === 'nha-2-tang-t1'){
      v86nVao(d.dich + '.tmj');
    } else {
      v86nDong();
    }
    return;
  }
  if(d.loai === 'cau-do'){
    if(V86N.cur && V86N.cur.m && V86N.cur.m.file === 'nha-2-tang-t2.tmj') v86nMoKinh();
    else if(typeof v86cMo === 'function') v86cMo();
  }
}

function v86nDong(){
  cancelAnimationFrame(V86N.raf);
  V86N.raf = 0;
  V86N.cur = null;
  V86N.keys = {};
  if(V86N.el){ V86N.el.remove(); V86N.el = null; }
}

async function v86nVao(mapFile){
  v86nCss();
  const b = v86nBac();
  const file = mapFile || V86N_BAC[b - 1].map;
  let m;
  try { m = await v86nLoadMap(file); }
  catch(e){ try { toast('Không mở được bản đồ nhà: ' + e.message); } catch(_){} return false; }

  const cua = m.diem.find(d => d.loai === 'cua') || {cx:m.pw/2, cy:m.ph - 24};
  V86N.cur = {m, x:cua.cx, y:cua.cy, dir:1, moving:false, walk:0, near:null};
  V86N.keys = {};

  let w = document.getElementById('v86nModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86nModal';
  w.className = 'v86n-ov';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', V86N_BAC[b - 1].ten);
  const tangStr = file === 'nha-2-tang-t2.tmj' ? ' · Tầng 2' : (b === 3 ? ' · Tầng 1' : '');
  w.innerHTML = `<div class="v86n-card">
    <div class="v86n-hd">
      <div><div class="v86n-sub">Bậc ${b}/3${v86nCoKinh() ? ' · Nhà kính 4 mùa' : ''} · Đi bằng WASD/Mũi tên, bấm E tại đồ vật</div>
      <h3>🏠 ${v86nEsc(V86N_BAC[b - 1].ten + tangStr)}</h3></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${b === 3 ? `<button type="button" class="v86n-btn" data-floor>${file === 'nha-2-tang-t2.tmj' ? '⬇️ Tầng 1' : '⬆️ Tầng 2'}</button>` : ''}
        <button type="button" class="v86n-btn go" data-up>🔨 Nâng cấp</button>
        <button type="button" class="v86n-btn" data-out>🚪 Ra ngoài</button>
      </div>
    </div>
    <div class="v86n-stage"><canvas id="v86nCv" width="${m.pw * 2}" height="${m.ph * 2}"></canvas></div>
    <div class="v86n-ctl">
      <div class="v86n-dpad">
        <button type="button" class="u" data-k="u" aria-label="Lên">▲</button>
        <button type="button" class="l" data-k="l" aria-label="Trái">◀</button>
        <button type="button" class="d" data-k="d" aria-label="Xuống">▼</button>
        <button type="button" class="r" data-k="r" aria-label="Phải">▶</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span id="v86nHint" class="v86n-sub">Gần cửa / giường / bếp bấm E</span>
        <button type="button" id="v86nAct" class="v86n-btn go" disabled>E · Tương tác</button>
      </div>
    </div>
  </div>`;

  w.querySelector('[data-out]').onclick = v86nDong;
  w.querySelector('[data-up]').onclick = v86nMoNangCap;
  const flBtn = w.querySelector('[data-floor]');
  if(flBtn) flBtn.onclick = () => v86nVao(file === 'nha-2-tang-t2.tmj' ? 'nha-2-tang-t1.tmj' : 'nha-2-tang-t2.tmj');
  w.querySelector('#v86nAct').onclick = () => { if(V86N.cur && V86N.cur.near) v86nThucHienDiem(V86N.cur.near); };
  w.querySelectorAll('[data-k]').forEach(btn => {
    const k = btn.dataset.k;
    const set = v => { V86N.keys[k] = v; };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); set(1); });
    btn.addEventListener('pointerup', () => set(0));
    btn.addEventListener('pointerleave', () => set(0));
    btn.addEventListener('pointercancel', () => set(0));
  });
  w.onclick = e => { if(e.target === w) v86nDong(); };
  document.body.appendChild(w);
  V86N.el = w;

  const cv = w.querySelector('#v86nCv'), actBtn = w.querySelector('#v86nAct'), hintEl = w.querySelector('#v86nHint');
  const g = cv.getContext('2d');
  V86N.last = performance.now();
  const loop = (now) => {
    if(!V86N.cur || !document.body.contains(cv)) return;
    const dt = Math.min(.05, (now - V86N.last)/1000); V86N.last = now;
    const c = V86N.cur, k = V86N.keys;
    const vx = (k.r ? 1 : 0) - (k.l ? 1 : 0), vy = (k.d ? 1 : 0) - (k.u ? 1 : 0);
    c.moving = !!(vx || vy);
    if(c.moving){
      const l = Math.hypot(vx, vy), sp = 78*dt;
      const nx = c.x + vx/l*sp, ny = c.y + vy/l*sp;
      if(!v86nBlocked(c.m, nx, c.y)) c.x = nx;
      if(!v86nBlocked(c.m, c.x, ny)) c.y = ny;
      if(vx) c.dir = vx;
      c.walk += dt*7;
    }
    c.near = v86nNearDiem(c);
    const lbl = v86nDiemLabel(c.near);
    if(actBtn){ actBtn.disabled = !c.near; actBtn.textContent = c.near ? 'E · ' + lbl : 'E · Tương tác'; }
    if(hintEl) hintEl.textContent = c.near ? lbl : 'Đi tới giường, bếp, thùng, cầu thang hoặc cửa ra';

    g.setTransform(2, 0, 0, 2, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(c.m.bg, 0, 0);
    // nhãn các điểm tương tác
    g.font = 'bold 8px sans-serif'; g.textAlign = 'center';
    for(const d of c.m.diem){
      if(d.loai === 'cua') continue;
      const ic = ({giuong:'🛏️', bep:'🍳', thung:'📦', 'loi-ra':'🚪', 'cau-do':(c.m.file === 'nha-2-tang-t2.tmj' ? '🌿' : '⚒️')})[d.loai] || '•';
      g.fillStyle = c.near === d ? 'rgba(255,210,63,.95)' : 'rgba(59,42,26,.72)';
      g.fillRect(Math.round(d.cx - 8), Math.round(d.cy - 16), 16, 11);
      g.fillStyle = '#fff';
      g.fillText(ic, d.cx, d.cy - 8);
    }
    // nhân vật
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath(); g.ellipse(c.x, c.y, 6, 2.5, 0, 0, Math.PI*2); g.fill();
    g.fillStyle = '#3d7bff'; g.fillRect(Math.round(c.x - 4), Math.round(c.y - 12), 8, 9);
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(c.x, c.y - 15, 4, 0, Math.PI*2); g.fill();
    g.fillStyle = '#241a24'; g.fillRect(Math.round(c.x + (c.dir > 0 ? 1 : -3)), Math.round(c.y - 16), 2, 2);

    V86N.raf = requestAnimationFrame(loop);
  };
  V86N.raf = requestAnimationFrame(loop);
  return true;
}

// ---------- Vẽ nhãn bậc nhà trên đảo + Điểm E vào nhà ----------
function v86nDrawWorld(){
  if(!V86N.on || typeof V46L !== 'object' || typeof V86D_CHO !== 'object' || typeof cam === 'undefined' || cam.z < .35) return;
  const gx = V46L.CX + V86D_CHO.giuong[0], gy = V46L.CY + V86D_CHO.giuong[1];
  if(typeof inVB === 'function' && !inVB(gx, gy)) return;
  const b = v86nBac(), ten = V86N_BAC[b - 1].ten + (v86nCoKinh() ? ' 🌿' : '');
  ctx.save();
  ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center';
  if(V86N._lblK !== ten){ V86N._lblK = ten; V86N._lblW = ctx.measureText('🏠 ' + ten).width + 10; }
  const tw = V86N._lblW;
  ctx.fillStyle = 'rgba(59,42,26,.85)';
  ctx.fillRect(Math.round(gx - tw/2), Math.round(gy - 94), Math.round(tw), 17);
  ctx.fillStyle = '#fff8e6';
  ctx.fillText('🏠 ' + ten, gx, gy - 81);
  ctx.restore();
}

function v86nDiem(){
  if(!V86N.on || typeof V46L !== 'object' || typeof V86D_CHO !== 'object') return [];
  const gx = V46L.CX + V86D_CHO.giuong[0], gy = V46L.CY + V86D_CHO.giuong[1] + 22;
  const b = v86nBac();
  return [{
    x:gx, y:gy, r:48, kieu:'lam', ic:'🏠', id:'v86n:nha',
    nhan:'Vào ' + V86N_BAC[b - 1].ten,
    chay:() => v86nVao()
  }];
}

function v86nKey(e, down){
  if(!V86N.cur) return;
  const m = {ArrowLeft:'l', KeyA:'l', ArrowRight:'r', KeyD:'r', ArrowUp:'u', KeyW:'u', ArrowDown:'d', KeyS:'d'}[e.code];
  if(m){ V86N.keys[m] = down ? 1 : 0; e.preventDefault(); e.stopImmediatePropagation(); return; }
  if(down && (e.code === 'KeyE' || e.code === 'Enter') && V86N.cur.near){
    e.preventDefault(); e.stopImmediatePropagation();
    v86nThucHienDiem(V86N.cur.near);
  }
}

function v86nInit(){
  if(/[?&]nov86n/.test(location.search)){ V86N.on = false; return; }
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(){ const r = w0.apply(this, arguments); try { v86nDrawWorld(); } catch(e){} return r; };
  }
  if(typeof v85ActNguon === 'function') v85ActNguon(v86nDiem);
  window.addEventListener('keydown', e => {
    if(e.code === 'Escape'){
      const k = document.getElementById('v86nKinhModal'); if(k){ e.preventDefault(); e.stopImmediatePropagation(); k.remove(); return; }
      const u = document.getElementById('v86nUpModal'); if(u){ e.preventDefault(); e.stopImmediatePropagation(); u.remove(); return; }
      if(V86N.cur){ e.preventDefault(); e.stopImmediatePropagation(); v86nDong(); return; }
    }
    v86nKey(e, true);
  }, true);
  window.addEventListener('keyup', e => v86nKey(e, false), true);
}

if(typeof v83fInit === 'function'){
  const v86nPrev = v83fInit;
  v83fInit = function(){
    const r = v86nPrev.apply(this, arguments);
    try { v86nInit(); } catch(e){ console.warn('v86n', e); }
    return r;
  };
}
