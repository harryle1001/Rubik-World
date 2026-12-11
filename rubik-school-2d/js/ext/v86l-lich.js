// v86l · LỊCH 4 MÙA + LỄ HỘI (lõi Claude + nâng cấp Anti). Mỗi mùa 28 ngày (112 ngày = 1 năm), thay cho "đổi mùa mỗi ngày" cũ.
// - Ngày lịch = số lần sang ngày (newDay(false): ngủ ở v86d hoặc qua nửa đêm), lưu PROF.v86.lich (0 = Xuân 1, Năm 1).
// - Mùa của trò chơi luôn theo lịch: các lệnh đổi mùa tự động cũ (v21 realSeason / v25 day%4 / v49 ngẫu nhiên) bị vô hiệu hoá;
//   nếu người chơi đổi tay thì giữ tới sáng mai lịch đặt lại.
// - Sang mùa: cây trái mùa trên ruộng v85f không chết — tự thu về 1 hạt giống vào túi ("thu về hạt"), báo nhẹ.
// - Lễ hội V86L_LE: ngày trong mùa + giờ + nơi tổ chức (khu). Sáng hôm đó và hôm trước có báo; trong giờ lễ: lễ hội sẵn có của trường
//   (startFestival: múa lân / picnic / noel…) tự bật, khu lễ hội được trang trí bằng vật Flow sẵn có, ở nơi tổ chức có điểm E "Tham gia …"
//   dẫn tới hoạt động chill riêng cho từng lễ (10 lễ) + quà 1 lần/lễ/năm + dấu Sổ lễ hội.
// - Chip lịch góc trên (≥ 44 px, không che HUD/nút trên 390×844, 844×390, 1440×900; chạm → bảng lịch 28 ô). φ: 14/16/26 px, 44 px, 162/262/424 ms.
// API: v86lHom() → {nam, mua, ngay, i} · v86lLe(le) thêm/ghi đè lễ · v86lLeHom() → lễ hôm nay | null · v86lMoLich() · v86lDat(i) (thử: nhảy tới ngày i)
//      sự kiện 'v86:lich' {nam, mua, ngay, le} mỗi sáng · 'v86:le' {id, pha:'bat-dau'|'ket-thuc'|'tham-gia'}. Lưu PROF.v86.lich, PROF.v86.so {id-năm:1}. Tắt: ?nov86l
'use strict';
const V86L_PHI = 1.61803;
const V86L_NGAY = 28;
const V86L_MUA = ['xuan', 'ha', 'thu', 'dong'];
const V86L_TEN = {xuan:'Xuân', ha:'Hạ', thu:'Thu', dong:'Đông'};
const V86L_IC = {xuan:'🌸', ha:'☀️', thu:'🍂', dong:'❄️'};
const V86L_KHU_TEN = {
  culture:'Nhà văn hoá', flowerfield:'Cánh đồng hoa', rubikyard:'Sân Rubik',
  lake:'Hồ cá Koi & khu cắm trại', lotus:'Đầm sen', market:'Chợ quê',
  chess:'Khu cờ vua', hall:'Hội trường lớn', picnic:'Khu picnic'
};

// {id, mua, ngay, so (số ngày, mặc định 1), ten, ic, khu, u, v (điểm E đứng tới được trong khu), tu, den (phút), fest (kiểu startFestival), qua:{tien, do:{id:n}}, loi}
const V86L_LE = [];
function v86lLe(le){
  const i = V86L_LE.findIndex(x => x.id === le.id);
  if(i >= 0) V86L_LE[i] = Object.assign(V86L_LE[i], le);
  else V86L_LE.push(Object.assign({so:1, u:.5, v:.618, tu:540, den:1020, qua:{tien:68}}, le));
}
[
  {id:'tet', mua:'xuan', ngay:1, so:3, ten:'Tết Nguyên Đán', ic:'🧧', khu:'culture', u:.50, v:.72, fest:'lan', tu:480, den:1020, qua:{tien:110, do:{'banh-chung':1}}, loi:'Chúc mừng năm mới! Nhận lì xì đầu năm nhé.'},
  {id:'hoa-xuan', mua:'xuan', ngay:15, ten:'Hội hoa xuân', ic:'🌷', khu:'flowerfield', u:.50, v:.78, fest:'picnic', qua:{tien:42, do:{'hat-hoa-tulip':5}}, loi:'Cả đảo đi ngắm hoa, tặng bạn ít hạt tulip.'},
  {id:'rubik-xuan', mua:'xuan', ngay:24, ten:'Giải Rubik mùa xuân', ic:'🧩', khu:'rubikyard', u:.50, v:.382, tu:480, den:960, qua:{tien:68}, loi:'Xoay thật nhanh nào! Ai tham gia cũng có quà.'},
  {id:'dua-thuyen', mua:'ha', ngay:8, ten:'Hội đua thuyền', ic:'🚣', khu:'lake', u:.35, v:.88, tu:480, den:1020, qua:{tien:68}, loi:'Hò dô ta! Cổ vũ đội thuyền của lớp mình.'},
  {id:'hoa-dang', mua:'ha', ngay:21, ten:'Đêm hoa đăng', ic:'🏮', khu:'lotus', u:.38, v:.94, tu:1110, den:1380, qua:{tien:42}, loi:'Thả một chiếc đèn hoa đăng, ước một điều thật nhỏ.'},
  {id:'trung-thu', mua:'thu', ngay:15, ten:'Tết Trung thu', ic:'🥮', khu:'culture', u:.50, v:.72, fest:'lan', tu:1080, den:1380, qua:{tien:68, do:{'banh-trung-thu':2}}, loi:'Rước đèn ông sao, phá cỗ trông trăng!'},
  {id:'cho-phien', mua:'thu', ngay:24, ten:'Hội chợ nông sản', ic:'🧺', khu:'market', u:.50, v:.618, fest:'picnic', qua:{tien:68}, loi:'Mang nông sản đẹp nhất tới khoe với cả làng.'},
  {id:'co-dong', mua:'dong', ngay:8, ten:'Giải cờ vua mùa đông', ic:'♟️', khu:'chess', u:.22, v:1.25, tu:480, den:960, qua:{tien:68}, loi:'Một ván cờ ấm áp giữa mùa đông.'},
  {id:'giang-sinh', mua:'dong', ngay:25, ten:'Giáng sinh ở trường', ic:'🎄', khu:'hall', u:.50, v:.55, fest:'noel', qua:{tien:68, do:{'qua-giang-sinh':1}}, loi:'Ông già Noel ghé trường phát quà!'},
  {id:'tat-nien', mua:'dong', ngay:28, ten:'Tất niên bên lửa trại', ic:'🔥', khu:'picnic', u:.50, v:.618, tu:1080, den:1380, qua:{tien:42}, loi:'Cùng nhau nhìn lại một năm thật vui.'}
].forEach(v86lLe);

const V86L = {
  on:true, ep:false, tay:false, le:null, festOn:null, chip:null, ap:false, tTick:0,
  ruocDenUntil:0,
  denDang:[
    {u:.34, v:.42, col:'#ffd23f', ph:0.4, sp:.014},
    {u:.52, v:.36, col:'#ff8fb1', ph:1.9, sp:.011},
    {u:.64, v:.52, col:'#ff9b54', ph:3.1, sp:.016},
    {u:.42, v:.58, col:'#ffe07d', ph:4.7, sp:.012}
  ],
  anhXuan:[],
  loadImg:{}
};

function v86lS(){
  if(typeof PROF === 'undefined' || !PROF) return null;
  const s = PROF.v86 || (PROF.v86 = {});
  if(s.lich == null) s.lich = 0;
  if(!s.so) s.so = {};
  if(!s.kyniem) s.kyniem = {};
  return s;
}
function v86lTu(i){
  i = Math.max(0, i | 0);
  const m = Math.floor(i / V86L_NGAY);
  return {i, nam:Math.floor(m / 4) + 1, mua:V86L_MUA[m % 4], ngay:i % V86L_NGAY + 1};
}
function v86lHom(){ const s = v86lS(); return v86lTu(s ? s.lich : 0); }
function v86lLeNgay(h){ return V86L_LE.find(l => l.mua === h.mua && h.ngay >= l.ngay && h.ngay < l.ngay + (l.so || 1)) || null; }
function v86lLeHom(){ return v86lLeNgay(v86lHom()); }
function v86lTrongGio(le){ return !!le && typeof clock === 'number' && clock >= le.tu && clock < le.den; }
function v86lGio(m){ return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function v86lNoi(t){ try { toast(t); } catch(e){} }
function v86lSfx(k){ try { if(typeof v78fSfx === 'function') v78fSfx(k || 'pop'); } catch(e){} }

function v86lTenKhu(id){
  try { if(typeof v83fName === 'function'){ const n = v83fName(id); if(n && n !== id) return n; } } catch(e){}
  try { if(typeof R === 'object' && R[id] && R[id].name) return R[id].name; } catch(e){}
  try { const k = V83F.khu[id]; if(k && k.name) return k.name; } catch(e){}
  try { const z = V46.ZI[id]; if(z && z.name) return z.name; } catch(e){}
  return V86L_KHU_TEN[id] || id;
}

// ---------- 1. mùa theo lịch ----------
function v86lTatBoCu(){
  // Vô hiệu hoá các hàm đổi mùa tự động cũ (v21 realSeason, v49/v76o v49rDaySeason) để không đè lên lịch 28 ngày
  const theoLich = () => (V86L.tay && typeof season === 'string' ? season : v86lHom().mua);
  try { if(typeof realSeason === 'function') realSeason = theoLich; } catch(e){}
  try { if(typeof v49rDaySeason === 'function') v49rDaySeason = theoLich; } catch(e){}
}
function v86lBocMua(){
  if(typeof setSeason !== 'function') return;
  const s0 = setSeason;
  setSeason = function(s, auto){
    if(V86L.on && !V86L.ep){
      if(auto){
        if(V86L.tay || s !== v86lHom().mua) return; // bỏ qua đổi mùa tự động kiểu cũ (v21 / v25 / v49 / v86d)
      } else {
        V86L.tay = true; // người chơi tự đổi tay: giữ tới sáng mai lịch đặt lại
      }
    }
    const truoc = season;
    const r = s0.apply(this, arguments);
    if(season !== truoc){
      try { v86lTraiMua(season); } catch(e){ console.warn('v86l trai mua', e); }
    }
    return r;
  };
}
function v86lEpMua(){
  v86lTatBoCu();
  const m = v86lHom().mua;
  if(season === m) return;
  V86L.ep = true;
  try { setSeason(m, false); } finally { V86L.ep = false; }
}
function v86lTraiMua(m){
  if(typeof V85F_CAY !== 'object' || typeof v85fS !== 'function') return;
  const S = v85fS(); if(!S || !S.o) return;
  let n = 0;
  for(const k in S.o){
    const o = S.o[k], c = o && o.c && V85F_CAY[o.c];
    if(!c || !c.mua || c.mua.includes(m)) continue;
    try { v85bThem('hat-' + o.c, 1, 1); } catch(e){}
    o.c = null; o.p = 0; o.t = 0; n++;
    try { const [gx, gy] = k.split(',').map(Number); v85fBan(gx*V85F_O + V85F_O/2, gy*V85F_O + V85F_O); } catch(e){}
  }
  if(n){
    try { v85fLuu(); } catch(e){}
    v86lNoi(`${V86L_IC[m]} Sang mùa ${V86L_TEN[m]}: ${n} luống cây trái mùa đã được thu về hạt giống trong túi.`);
  }
}

// ---------- 2. sang ngày ----------
function v86lDongLeCu(){
  if(V86L.festOn){
    try { if(typeof festival === 'object' && festival && festival.kind === V86L.festOn && typeof endFestival === 'function') endFestival(true); } catch(e){}
    V86L.festOn = null;
  }
  V86L.le = null;
}
function v86lBocNgay(){
  if(typeof newDay !== 'function') return;
  const n0 = newDay;
  newDay = function(first){
    const r = n0.apply(this, arguments);
    if(!first){
      const s = v86lS();
      if(s){ s.lich++; try { saveProfile(); } catch(e){} }
      v86lSang();
    } else if(V86L.on && v86lS()){
      V86L.tay = false;
      v86lDongLeCu();
      v86lEpMua();
      v86lVeChip();
    }
    return r;
  };
}
function v86lBaoSangKhiRanh(msg, tries){
  if(!msg) return;
  const n = tries || 0;
  if(typeof V86D === 'object' && V86D && V86D.busy && n < 40){
    setTimeout(() => v86lBaoSangKhiRanh(msg, n + 1), 686);
    return;
  }
  v86lNoi(msg);
}
function v86lSang(){
  if(!V86L.on) return;
  V86L.tay = false;
  v86lDongLeCu();
  v86lEpMua();
  v86lVeChip();
  const h = v86lHom(), le = v86lLeNgay(h), mai = v86lLeNgay(v86lTu(h.i + 1));
  const msg = le
    ? `${le.ic} Hôm nay: ${le.ten} ở ${v86lTenKhu(le.khu)} · ${v86lGio(le.tu)}–${v86lGio(le.den)}`
    : (mai && mai !== le ? `📅 Ngày mai: ${mai.ic} ${mai.ten} (${v86lTenKhu(mai.khu)})` : '');
  if(msg) setTimeout(() => v86lBaoSangKhiRanh(msg, 0), 1618);
  try { window.dispatchEvent(new CustomEvent('v86:lich', {detail:{nam:h.nam, mua:h.mua, ngay:h.ngay, le:le && le.id}})); } catch(e){}
}

// ---------- 3. lễ hội trong giờ + quà 1 lần/năm ----------
function v86lTick(){
  if(!V86L.on) return;
  const s = v86lS(); if(!s) return;
  if(!V86L.ap){ V86L.ap = true; v86lEpMua(); v86lVeChip(); }
  const le = v86lLeHom(), trong = v86lTrongGio(le);
  if(trong && V86L.le !== le.id){
    V86L.le = le.id;
    v86lNoi(`${le.ic} ${le.ten} bắt đầu rồi! Tới ${v86lTenKhu(le.khu)} bấm E để tham gia.`);
    try {
      if(le.fest && typeof startFestival === 'function' && !festival){
        startFestival(le.fest, le.den);
        V86L.festOn = le.fest;
      }
    } catch(e){}
    try { window.dispatchEvent(new CustomEvent('v86:le', {detail:{id:le.id, pha:'bat-dau'}})); } catch(e){}
  } else if(!trong && V86L.le && (!le || le.id === V86L.le)){
    const id = V86L.le;
    v86lDongLeCu();
    try { window.dispatchEvent(new CustomEvent('v86:le', {detail:{id, pha:'ket-thuc'}})); } catch(e){}
  }
  if(++V86L.tTick % 13 === 0) v86lVeChip();
}

function v86lDaNhan(le){
  const s = v86lS(); if(!s) return false;
  return !!s.so[le.id + '-' + v86lHom().nam];
}
function v86lNhanQua(le, thongBao){
  const s = v86lS(); if(!s) return {moi:false, text:''};
  const key = le.id + '-' + v86lHom().nam;
  if(s.so[key]){
    if(thongBao) v86lNoi(`${le.ic} Bạn đã nhận quà ${le.ten} năm nay rồi — cứ vui chơi thoải mái nhé!`);
    return {moi:false, text:`Bạn đã nhận quà ${le.ten} năm nay rồi.`};
  }
  s.so[key] = 1;
  const q = le.qua || {}, parts = [];
  if(q.tien){
    PROF.money += q.tien;
    parts.push('+$' + q.tien);
    try { renderProfHud(); } catch(e){}
  }
  for(const id in (q.do || {})){
    try {
      if(typeof V85B === 'object' && V85B.do[id]){
        v85bThem(id, q.do[id], 1);
        parts.push(`+${q.do[id]} ${V85B.do[id].ten}`);
      }
    } catch(e){}
  }
  try { saveProfile(); } catch(e){}
  v86lSfx('sparkle');
  const msg = `${le.ic} ${le.loi || le.ten}${parts.length ? ' (' + parts.join(', ') + ')' : ''}`;
  if(thongBao) v86lNoi(msg);
  try { if(typeof floatText === 'function') floatText(le.ic + ' ' + le.ten, '#ffd23f'); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('v86:le', {detail:{id:le.id, pha:'tham-gia'}})); } catch(e){}
  return {moi:true, text:parts.join(' · ') || 'Đã ghi sổ lễ hội!'};
}

// ---------- 4. hoạt động chill riêng cho 10 lễ hội (≤ 2 phút) ----------
function v86lEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function v86lMoHop(title, bodyBuilder){
  v86lCss();
  let w = document.getElementById('v86lModal');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86lModal';
  const the = document.createElement('div');
  the.className = 'the';
  the.innerHTML = `<h3>${v86lEsc(title)}</h3><div class="bd"></div>`;
  const bd = the.querySelector('.bd');
  const dong = () => w.remove();
  bodyBuilder(bd, dong);
  const foot = document.createElement('div');
  foot.className = 'ft';
  const bClose = document.createElement('button');
  bClose.type = 'button';
  bClose.className = 'phu';
  bClose.textContent = 'Đóng';
  bClose.onclick = dong;
  foot.appendChild(bClose);
  the.appendChild(foot);
  w.appendChild(the);
  w.onclick = e => { if(e.target === w) dong(); };
  document.body.appendChild(w);
  return w;
}

function v86lHoatDongTet(le){
  const s = v86lS(), nam = v86lHom().nam, key = 'tet-' + nam;
  const chus = [
    ['Tâm', 'Tâm an vạn sự bình an, học tập chăm chỉ ngày càng tiến bộ.'],
    ['An', 'Bình an suốt bốn mùa, quanh đảo lúc nào cũng rộn tiếng cười.'],
    ['Trí', 'Trí tuệ sáng ngời, xoay Rubik chuẩn từng bước, đi cờ sắc bén.'],
    ['Lộc', 'Mùa màng bội thu, hạt giống nảy mầm xanh tốt cả năm.'],
    ['Nhẫn', 'Kiên nhẫn dịu êm như gió xuân, trồng cây gì cũng ra quả ngọt.']
  ];
  v86lMoHop('🧧 Tết Nguyên Đán ở Đình Làng', (bd) => {
    const daXin = s && s.kyniem[key];
    const daQua = v86lDaNhan(le);
    const info = document.createElement('p');
    info.textContent = 'Đầu xuân ghé sân đình xin một chữ đẹp lấy may hoặc mở bao lì xì chúc Tết.';
    bd.appendChild(info);

    const kq = document.createElement('div');
    kq.className = 'kq';
    if(daXin) kq.innerHTML = `📜 Chữ đầu năm ${nam}: <b>${v86lEsc(daXin)}</b>`;
    bd.appendChild(kq);

    const row = document.createElement('div');
    row.className = 'actrow';
    chus.forEach(([ch, loi]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = '🖌️ ' + ch;
      b.onclick = () => {
        if(s){ s.kyniem[key] = ch; try { saveProfile(); } catch(e){} }
        v86lSfx('sparkle');
        kq.innerHTML = `📜 Ông đồ tặng bạn chữ <b>“${ch}”</b>: ${loi}`;
        const q = v86lNhanQua(le, false);
        if(q.moi) kq.innerHTML += `<br><b>🎁 Quà đầu năm:</b> ${q.text}`;
      };
      row.appendChild(b);
    });
    bd.appendChild(row);

    const liXiRow = document.createElement('div');
    liXiRow.className = 'actrow';
    ['🧧 Bao Phúc', '🧧 Bao Lộc', '🧧 Bao Thọ'].forEach((ten, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = ten;
      b.onclick = () => {
        const ch = chus[(nam + idx) % chus.length];
        const q = v86lNhanQua(le, false);
        kq.innerHTML = q.moi
          ? `🧧 Mở ${ten}! <b>${q.text}</b><br>💬 “${ch[1]}”`
          : `🧧 ${ten}: “${ch[1]}” (Bạn đã nhận lì xì năm ${nam} rồi!)`;
      };
      liXiRow.appendChild(b);
    });
    bd.appendChild(liXiRow);
    if(daQua){
      const note = document.createElement('small');
      note.textContent = 'Đã nhận lì xì năm nay · vẫn có thể xin chữ lại cho vui.';
      bd.appendChild(note);
    }
  });
}

function v86lHoatDongHoaXuan(le){
  const h = v86lHom();
  v86lMoHop('🌷 Chụp ảnh Hội hoa xuân', (bd) => {
    const p = document.createElement('p');
    p.textContent = 'Đứng giữa thảm hoa tulip và hướng dương chụp một tấm ảnh kỷ niệm mùa xuân!';
    bd.appendChild(p);
    const cv = document.createElement('canvas');
    cv.width = 320; cv.height = 180;
    cv.style.cssText = 'width:100%;height:auto;border-radius:10px;border:2px solid #d8c29a;display:block;background:#f9f0d8';
    const veAnh = (flash) => {
      const g = cv.getContext('2d');
      const worldCv = document.getElementById('world');
      let drawn = false;
      if(worldCv && worldCv.width > 0 && worldCv.height > 0){
        try {
          const sw = Math.min(worldCv.width, worldCv.height * 16 / 9);
          const sh = sw * 9 / 16;
          g.drawImage(worldCv, (worldCv.width - sw)/2, (worldCv.height - sh)/2, sw, sh, 0, 0, 320, 180);
          drawn = true;
        } catch(e){}
      }
      if(!drawn){
        const gr = g.createLinearGradient(0, 0, 0, 180);
        gr.addColorStop(0, '#9be2ff'); gr.addColorStop(.6, '#d9f5b2'); gr.addColorStop(1, '#7fc96b');
        g.fillStyle = gr; g.fillRect(0, 0, 320, 180);
      }
      g.strokeStyle = '#ff8fb1'; g.lineWidth = 8; g.strokeRect(4, 4, 312, 172);
      g.fillStyle = 'rgba(255,248,230,.9)'; g.fillRect(14, 142, 292, 28);
      g.fillStyle = '#3b2a1a'; g.font = '700 13px system-ui';
      g.fillText(`🌷 Hội hoa xuân · Xuân ${h.ngay}, Năm ${h.nam}`, 22, 161);
      if(flash){ g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(0, 0, 320, 180); }
    };
    veAnh(false);
    bd.appendChild(cv);

    const kq = document.createElement('div');
    kq.className = 'kq';
    bd.appendChild(kq);

    const bSnap = document.createElement('button');
    bSnap.type = 'button';
    bSnap.textContent = '📸 Tách! Chụp ảnh kỷ niệm';
    bSnap.onclick = () => {
      veAnh(true);
      setTimeout(() => veAnh(false), 162);
      v86lSfx('pop');
      try { V86L.anhXuan.push(cv.toDataURL('image/png')); } catch(e){}
      const q = v86lNhanQua(le, false);
      kq.innerHTML = '📸 Đã chụp một tấm ảnh Hội hoa xuân thật tươi!' + (q.moi ? `<br><b>🎁 Quà hội hoa:</b> ${q.text}` : '');
    };
    bd.appendChild(bSnap);
  });
}

function v86lHoatDongRubik(le){
  v86lMoHop('🧩 Giải Rubik mùa xuân', (bd, dong) => {
    const p = document.createElement('p');
    p.textContent = 'Thử sức một lượt xoay Rubik 3D tại Sân Rubik. Chơi vui là chính, không tính thắng thua!';
    bd.appendChild(p);
    const kq = document.createElement('div');
    kq.className = 'kq';
    bd.appendChild(kq);

    const row = document.createElement('div');
    row.className = 'actrow';
    const bPlay = document.createElement('button');
    bPlay.type = 'button';
    bPlay.textContent = '🧩 Mở Rubik 3D ngay';
    bPlay.onclick = () => {
      const q = v86lNhanQua(le, false);
      if(q.moi) v86lNoi(`🧩 Tham gia Giải Rubik mùa xuân! ${q.text}`);
      dong();
      try { if(typeof openRubik === 'function') openRubik(); else if(typeof openLab === 'function') openLab('3'); } catch(e){}
    };
    const bQua = document.createElement('button');
    bQua.type = 'button';
    bQua.className = 'phu';
    bQua.textContent = '🎁 Nhận quà tham dự';
    bQua.onclick = () => {
      const q = v86lNhanQua(le, false);
      kq.textContent = q.moi ? '🎁 ' + q.text : q.text;
    };
    row.appendChild(bPlay); row.appendChild(bQua);
    bd.appendChild(row);
  });
}

function v86lHoatDongDuaThuyen(le){
  v86lMoHop('🚣 Cổ vũ Hội đua thuyền', (bd) => {
    let diem = 0, xong = false;
    const p = document.createElement('p');
    p.textContent = 'Bấm nút cổ vũ thật nhịp nhàng để tiếp sức cho đội thuyền lớp mình về đích!';
    bd.appendChild(p);
    const track = document.createElement('div');
    track.style.cssText = 'position:relative;height:44px;border-radius:10px;background:#cceeff;border:2px solid #5a9bc4;overflow:hidden;margin:10px 0;display:flex;align-items:center;padding:0 10px';
    const boat = document.createElement('span');
    boat.textContent = '🚣';
    boat.style.cssText = 'font-size:26px;transition:transform 162ms;display:inline-block';
    const goal = document.createElement('span');
    goal.textContent = '🏁';
    goal.style.cssText = 'position:absolute;right:10px;font-size:22px';
    track.appendChild(boat); track.appendChild(goal);
    bd.appendChild(track);

    const kq = document.createElement('div');
    kq.className = 'kq';
    kq.textContent = 'Khí thế: 0 / 8 nhịp';
    bd.appendChild(kq);

    const bCheer = document.createElement('button');
    bCheer.type = 'button';
    bCheer.textContent = '📣 Hò dô ta!';
    bCheer.onclick = () => {
      if(xong) return;
      diem = Math.min(8, diem + 1);
      v86lSfx('pop');
      boat.style.transform = `translateX(${diem * 28}px)`;
      if(diem >= 8){
        xong = true;
        const q = v86lNhanQua(le, false);
        kq.innerHTML = '🎉 Đội thuyền về đích rộn ràng tiếng trống!' + (q.moi ? `<br><b>🎁 Phần thưởng:</b> ${q.text}` : '');
      } else {
        kq.textContent = `Khí thế: ${diem} / 8 nhịp — cố lên!`;
      }
    };
    bd.appendChild(bCheer);
  });
}

function v86lHoatDongHoaDang(le){
  v86lMoHop('🏮 Thả hoa đăng trên Đầm sen', (bd) => {
    let mau = '#ffd23f';
    const p = document.createElement('p');
    p.textContent = 'Chọn màu đèn hoa đăng và gửi một điều ước nhỏ trôi nhẹ trên mặt đầm sen.';
    bd.appendChild(p);
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.maxLength = 60;
    inp.placeholder = 'Điều ước nhỏ (tuỳ chọn)…';
    inp.style.cssText = 'width:100%;box-sizing:border-box;min-height:44px;padding:8px 10px;border-radius:10px;border:2px solid #c9b086;background:#fff;color:#3b2a1a;font:16px system-ui;margin-bottom:8px';
    bd.appendChild(inp);

    const cols = document.createElement('div');
    cols.className = 'actrow';
    [['🟡 Vàng ấm', '#ffd23f'], ['🌸 Hồng sen', '#ff8fb1'], ['🟠 Cam nắng', '#ff9b54']].forEach(([ten, c]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'phu';
      b.textContent = ten;
      b.onclick = () => { mau = c; kq.textContent = 'Đã chọn đèn màu ' + ten; };
      cols.appendChild(b);
    });
    bd.appendChild(cols);

    const kq = document.createElement('div');
    kq.className = 'kq';
    bd.appendChild(kq);

    const bTha = document.createElement('button');
    bTha.type = 'button';
    bTha.textContent = '🪷 Thả đèn xuống mặt nước';
    bTha.onclick = () => {
      V86L.denDang.push({u:.25 + Math.random()*.5, v:.28 + Math.random()*.35, col:mau, ph:Math.random()*6.28, sp:.012 + Math.random()*.008});
      if(V86L.denDang.length > 16) V86L.denDang.shift();
      const uoc = inp.value.trim();
      const q = v86lNhanQua(le, false);
      kq.innerHTML = `🏮 Chiếc hoa đăng${uoc ? ` “${v86lEsc(uoc)}”` : ''} đang trôi lung linh trên mặt đầm sen!` + (q.moi ? `<br><b>🎁 Quà đêm hội:</b> ${q.text}` : '');
    };
    bd.appendChild(bTha);
  });
}

function v86lHoatDongTrungThu(le){
  v86lMoHop('🥮 Rước đèn Tết Trung thu', (bd) => {
    const p = document.createElement('p');
    p.textContent = 'Cầm đèn ông sao rước một vòng sân đình cùng tiếng trống múa lân dưới ánh trăng rằm!';
    bd.appendChild(p);
    const kq = document.createElement('div');
    kq.className = 'kq';
    kq.textContent = V86L.ruocDenUntil > Date.now() ? '⭐ Đang cầm đèn ông sao rước hội!' : 'Sẵn sàng thắp sáng đèn ông sao chưa?';
    bd.appendChild(kq);

    const row = document.createElement('div');
    row.className = 'actrow';
    const bGo = document.createElement('button');
    bGo.type = 'button';
    bGo.textContent = '🏮 Thắp đèn rước hội (26 giây)';
    bGo.onclick = () => {
      V86L.ruocDenUntil = Date.now() + 26000;
      const q = v86lNhanQua(le, false);
      kq.innerHTML = '🏮 Đèn ông sao đã sáng rực quanh bạn — đi dạo sân đình nghe trống hội nào!' + (q.moi ? `<br><b>🎁 Phá cỗ:</b> ${q.text}` : '');
    };
    const bStop = document.createElement('button');
    bStop.type = 'button';
    bStop.className = 'phu';
    bStop.textContent = 'Cất đèn';
    bStop.onclick = () => { V86L.ruocDenUntil = 0; kq.textContent = 'Đã cất đèn ông sao.'; };
    row.appendChild(bGo); row.appendChild(bStop);
    bd.appendChild(row);
  });
}

function v86lHoatDongChoPhien(le){
  v86lMoHop('🧺 Chợ phiên: Chấm nông sản đẹp nhất', (bd) => {
    const p = document.createElement('p');
    p.textContent = 'Chọn nông sản từ túi của bạn (không mất đồ!) hoặc chấm sạp mẫu để dự thi nông sản đẹp nhất chợ quê.';
    bd.appendChild(p);
    const bag = (typeof PROF === 'object' && PROF && PROF.bag) ? PROF.bag : {};
    const cands = Object.keys(bag).filter(id => bag[id] > 0 && /-sp$/.test(id) && typeof V85B === 'object' && V85B.do[id]);
    const list = document.createElement('div');
    list.className = 'actrow';
    const kq = document.createElement('div');
    kq.className = 'kq';

    const cham = (ten, ic, gia) => {
      const diem = Math.min(10, 8 + ((gia || 5) % 3) * 0.5 + 0.5);
      const q = v86lNhanQua(le, false);
      kq.innerHTML = `${ic} <b>${v86lEsc(ten)}</b> đạt <b>${diem}/10</b> — “Tươi ngon, đều đẹp, đúng chuẩn nông trại đảo Rubik!”` + (q.moi ? `<br><b>🎁 Giải thưởng chợ phiên:</b> ${q.text}` : '');
    };

    if(cands.length){
      cands.slice(0, 6).forEach(id => {
        const d = V85B.do[id];
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = `${d.ic || '🌱'} ${d.ten}`;
        b.onclick = () => cham(d.ten, d.ic || '🌱', d.gia || 8);
        list.appendChild(b);
      });
    } else {
      [['🍅 Cà chua sạp cô Tư', '🍅', 8], ['🍉 Dưa hấu vườn nắng', '🍉', 42], ['🎃 Bí ngô mùa thu', '🎃', 42]].forEach(([ten, ic, gia]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = ten;
        b.onclick = () => cham(ten, ic, gia);
        list.appendChild(b);
      });
    }
    bd.appendChild(list);
    bd.appendChild(kq);
  });
}

function v86lHoatDongCoDong(le){
  v86lMoHop('♟️ Giải cờ vua mùa đông', (bd, dong) => {
    const p = document.createElement('p');
    p.textContent = 'Ngồi bên bàn cờ ấm áp giữa mùa đông và giao lưu một ván cờ nhẹ nhàng!';
    bd.appendChild(p);
    const kq = document.createElement('div');
    kq.className = 'kq';
    bd.appendChild(kq);

    const row = document.createElement('div');
    row.className = 'actrow';
    const bPlay = document.createElement('button');
    bPlay.type = 'button';
    bPlay.textContent = '♟️ Vào bàn cờ vua';
    bPlay.onclick = () => {
      const q = v86lNhanQua(le, false);
      if(q.moi) v86lNoi(`♟️ Khai cuộc giải cờ mùa đông! ${q.text}`);
      dong();
      try { if(typeof v45PlayChess === 'function') v45PlayChess(); else if(typeof openChess === 'function') openChess(); } catch(e){}
    };
    const bQua = document.createElement('button');
    bQua.type = 'button';
    bQua.className = 'phu';
    bQua.textContent = '🎁 Nhận quà tham dự';
    bQua.onclick = () => {
      const q = v86lNhanQua(le, false);
      kq.textContent = q.moi ? '🎁 ' + q.text : q.text;
    };
    row.appendChild(bPlay); row.appendChild(bQua);
    bd.appendChild(row);
  });
}

function v86lHoatDongGiangSinh(le){
  v86lMoHop('🎄 Cây thông Giáng sinh ở Hội trường', (bd) => {
    const p = document.createElement('p');
    p.textContent = 'Chọn một hộp quà dưới cây thông lung linh để xem lời chúc của thầy cô & bạn bè!';
    bd.appendChild(p);
    const kq = document.createElement('div');
    kq.className = 'kq';
    bd.appendChild(kq);
    const row = document.createElement('div');
    row.className = 'actrow';
    const chuc = [
      'Cô Ngọc: “Chúc em một mùa Giáng sinh ấm áp và luôn giữ niềm vui khám phá!”',
      'Thầy Nam (ông già Noel): “Ho ho ho! Chúc cả đảo Rubik thật nhiều tiếng cười!”',
      'Các bạn lớp Rubik: “Cùng nhau đón năm mới thật chill nhé!”'
    ];
    ['🎁 Hộp Đỏ', '🎁 Hộp Vàng', '🎁 Hộp Xanh'].forEach((ten, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = ten;
      b.onclick = () => {
        const q = v86lNhanQua(le, false);
        kq.innerHTML = `🎄 Mở ${ten}: ${chuc[i]}` + (q.moi ? `<br><b>🎁 Quà Giáng sinh:</b> ${q.text}` : '');
      };
      row.appendChild(b);
    });
    bd.appendChild(row);
  });
}

function v86lHoatDongTatNien(le){
  const s = v86lS(), h = v86lHom();
  const soLe = s ? Object.keys(s.so || {}).filter(k => k.endsWith('-' + h.nam)).length : 0;
  v86lMoHop('🔥 Tất niên bên lửa trại', (bd) => {
    const p = document.createElement('p');
    p.textContent = `Đêm cuối năm ${h.nam}! Quây quần quanh đống lửa trại ấm áp nhìn lại hành trình vừa qua.`;
    bd.appendChild(p);
    const tk = document.createElement('div');
    tk.className = 'kq';
    tk.innerHTML = `📅 Ngày ${h.i + 1} · Đã góp mặt <b>${soLe}</b> lễ hội trong Năm ${h.nam}.`;
    bd.appendChild(tk);

    const bSit = document.createElement('button');
    bSit.type = 'button';
    bSit.textContent = '🔥 Sưởi ấm & nướng kẹo';
    bSit.onclick = () => {
      const q = v86lNhanQua(le, false);
      const kSuc = 'tat-nien-suc-' + h.nam;
      let hoiSuc = false;
      if(!s || !s.kyniem[kSuc]){
        if(s){ s.kyniem[kSuc] = 1; try { saveProfile(); } catch(e){} }
        try { if(typeof v86dDoiSuc === 'function'){ v86dDoiSuc(13, 'tat-nien'); hoiSuc = true; } } catch(e){}
      }
      tk.innerHTML = `🔥 Ngồi bên lửa trại thật ấm áp${hoiSuc ? ' (⚡ +13 sức)' : ''}!` + (q.moi ? `<br><b>🎁 Quà tất niên:</b> ${q.text}` : '');
    };
    bd.appendChild(bSit);
  });
}

function v86lThamGia(le){
  switch(le.id){
    case 'tet': return v86lHoatDongTet(le);
    case 'hoa-xuan': return v86lHoatDongHoaXuan(le);
    case 'rubik-xuan': return v86lHoatDongRubik(le);
    case 'dua-thuyen': return v86lHoatDongDuaThuyen(le);
    case 'hoa-dang': return v86lHoatDongHoaDang(le);
    case 'trung-thu': return v86lHoatDongTrungThu(le);
    case 'cho-phien': return v86lHoatDongChoPhien(le);
    case 'co-dong': return v86lHoatDongCoDong(le);
    case 'giang-sinh': return v86lHoatDongGiangSinh(le);
    case 'tat-nien': return v86lHoatDongTatNien(le);
    default: return v86lNhanQua(le, true);
  }
}

function v86lDiemE(){
  if(typeof v85Act !== 'function') return;
  V86L_LE.forEach(le => v85Act({
    id:'v86l:' + le.id,
    khu:le.khu, u:le.u, v:le.v, r:68, kieu:'lam', ic:le.ic, nhan:'Tham gia ' + le.ten,
    dk:() => { const h = v86lLeHom(); return !!h && h.id === le.id && v86lTrongGio(le); },
    chay:() => le.chay ? le.chay(le) : v86lThamGia(le)
  }));
}

// ---------- 5. trang trí khu ngày lễ bằng vật Flow sẵn có (không gọi Flow) ----------
function v86lSpr(src, key){
  if(typeof V83F !== 'object' || !V83F.at) return null;
  const A = V83F.at[src], q = A && A.spr && A.spr[key];
  if(!q) return null;
  const im = V83F.img && V83F.img[src];
  if(!im && !V86L.loadImg[src]){
    V86L.loadImg[src] = 1;
    const i2 = new Image();
    i2.onload = () => { if(V83F.img) V83F.img[src] = i2; };
    i2.src = (V83F.dir || 'assets/art-v83/') + src + '.png';
  }
  return im ? [im, q] : null;
}
function v86lDrawProp(g, src, key, x, y, s, lat){
  const sp = v86lSpr(src, key);
  if(!sp) return false;
  const [im, q] = sp, sc = s || 1, w = Math.round(q[2]*sc), h = Math.round(q[3]*sc);
  g.fillStyle = 'rgba(40,30,20,.16)';
  g.beginPath(); g.ellipse(x, y - 1, w*.5/V86L_PHI + 2, Math.max(2, w*.09), 0, 0, Math.PI*2); g.fill();
  const dx = Math.round(x - w/2), dy = Math.round(y - h);
  if(lat){ g.save(); g.translate(dx + w, dy); g.scale(-1, 1); g.drawImage(im, q[0], q[1], q[2], q[3], 0, 0, w, h); g.restore(); }
  else g.drawImage(im, q[0], q[1], q[2], q[3], dx, dy, w, h);
  return true;
}

const V86L_TRANG_TRI = {
  tet:[['culture','chau-mai',.22,.86,1], ['culture','chau-dao',.78,.86,1], ['culture','den-long-do',.34,.22,.9], ['culture','den-long-do',.66,.22,.9], ['culture','day-phao',.84,.36,.9]],
  'hoa-xuan':[['flowerfield','tulip-do',.42,.74,1], ['flowerfield','tulip-vang-cam',.58,.74,1], ['garden','bo-hoa',.44,.82,.9], ['culture','den-long-do',.50,.66,.85]],
  'rubik-xuan':[['rubikyard','day-co-tam-giac',.50,.18,1], ['rubikyard','huy-chuong-vang',.42,.36,.85], ['culture','den-long-do',.24,.30,.8]],
  'dua-thuyen':[['rubikyard','day-co-tam-giac',.36,.82,1], ['ski','co-do',.26,.86,.9], ['ski','co-xanh',.44,.86,.9]],
  'hoa-dang':[['cho-dem','den-long-vang',.28,.90,.9], ['cho-dem','den-long-vang',.48,.90,.9], ['lotus','hoa-sen',.34,.86,1]],
  'trung-thu':[['culture','den-ong-sao',.38,.66,1], ['culture','den-ong-sao',.62,.66,1], ['cho-dem','day-den-long',.50,.30,1], ['culture','den-long-do',.30,.72,.9]],
  'cho-phien':[['hall','day-co-duoi-nheo',.50,.22,1], ['hall','gio-hoa',.36,.64,.9], ['hall','gio-hoa',.64,.64,.9], ['market','den-long',.50,.32,1]],
  'co-dong':[['rubikyard','day-co-tam-giac',.50,.20,1], ['chess','cup-1',.42,.48,.8], ['chess','cup-2',.58,.48,.8], ['ski','coc-nong',.50,.56,.8]],
  'giang-sinh':[['ski','cay-thong-tuyet',.28,.44,1.15], ['ski','cay-thong-tuyet',.72,.44,1.15], ['ski','nguoi-tuyet',.36,.52,.9], ['hall','chum-bong-bay',.64,.52,.9]],
  'tat-nien':[['lake','lua-trai',.50,.60,1], ['lake','khuc-go',.38,.66,.9], ['lake','khuc-go',.62,.66,.9], ['lake','den-bao',.44,.52,.8], ['ski','coc-nong',.56,.58,.8]]
};

function v86lBocVeTrangTri(){
  if(typeof extSprites === 'function'){
    const e0 = extSprites;
    extSprites = function(sp){
      const r = e0.apply(this, arguments);
      if(!V86L.on) return r;
      const le = v86lLeHom();
      if(!le || !v86lTrongGio(le)) return r;
      const z = typeof V46 === 'object' && V46.ZI && V46.ZI[le.khu];
      if(!z || z.flip) return r; // khu cũ vẽ ở đây (hệ toạ độ cũ, VB đang cắt theo khu)
      const list = V86L_TRANG_TRI[le.id];
      if(!list) return r;
      const rect = z.o;
      if(rect.x + rect.w < VB.x0 || rect.x > VB.x1 || rect.y + rect.h < VB.y0 || rect.y > VB.y1) return r;
      list.forEach(([src, key, u, v, s]) => {
        const x = Math.round(rect.x + rect.w * u), y = Math.round(rect.y + rect.h * v);
        sp.push({y, f:() => v86lDrawProp(ctx, src, key, x, y, s, 0)});
      });
      // Đèn hoa đăng trôi + thuyền đua động trên khu cũ
      if(le.id === 'hoa-dang'){
        const t = (typeof realT === 'number' ? realT : Date.now()/1000);
        V86L.denDang.forEach(d => {
          const u = (d.u + Math.sin(t * d.sp * 20 + d.ph) * .06);
          const v = (d.v + Math.cos(t * d.sp * 14 + d.ph) * .04);
          const x = rect.x + rect.w * u, y = rect.y + rect.h * v;
          sp.push({y:y + 10, f:() => {
            ctx.save();
            const gr = ctx.createRadialGradient(x, y - 3, 1, x, y - 3, 18);
            gr.addColorStop(0, d.col); gr.addColorStop(1, 'rgba(255,210,63,0)');
            ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y - 3, 18, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = d.col; ctx.beginPath(); ctx.arc(x, y - 3, 4.5, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(x, y - 4, 2, 0, Math.PI*2); ctx.fill();
            ctx.restore();
          }});
        });
      } else if(le.id === 'dua-thuyen'){
        const t = (typeof realT === 'number' ? realT : Date.now()/1000);
        [0, 1].forEach(idx => {
          const u = .32 + ((Math.sin(t * .45 + idx * 1.6) + 1) * .18);
          const v = .36 + idx * .12;
          const x = rect.x + rect.w * u, y = rect.y + rect.h * v;
          sp.push({y, f:() => v86lDrawProp(ctx, idx ? 'pond' : 'lake', idx ? 'thuyen-cheo' : 'xuong-kayak', x, y, .85, Math.cos(t * .45 + idx * 1.6) < 0)});
        });
      }
      return r;
    };
  }
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(VBn){
      const r = w0.apply(this, arguments);
      if(!V86L.on) return r;
      const le = v86lLeHom();
      if(le && v86lTrongGio(le)){
        // Khu mới (culture, market): vẽ trang trí ở toạ độ đảo
        const z = typeof V46 === 'object' && V46.ZI && V46.ZI[le.khu];
        if(!z || z.flip){
          const rect = typeof v83fRect === 'function' ? v83fRect(le.khu) : null;
          const list = V86L_TRANG_TRI[le.id];
          if(rect && list && !(rect.x1 < VBn.x0 || rect.x0 > VBn.x1 || rect.y1 < VBn.y0 || rect.y0 > VBn.y1)){
            const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
            list.forEach(([src, key, u, v, s]) => {
              const x = Math.round(rect.x0 + (rect.x1 - rect.x0) * u);
              const y = Math.round(rect.y0 + (rect.y1 - rect.y0) * v);
              v86lDrawProp(ctx, src, key, x, y, s, 0);
            });
            ctx.imageSmoothingEnabled = ys;
          }
        }
      }
      // Vòng sáng đèn ông sao khi đang rước đèn Trung thu
      if(V86L.ruocDenUntil > Date.now() && typeof PLAYER === 'object' && PLAYER && typeof v46Pos === 'function'){
        const p = v46Pos(PLAYER);
        if(p && p[0] > VBn.x0 && p[0] < VBn.x1 && p[1] > VBn.y0 && p[1] < VBn.y1){
          ctx.save();
          const gx = p[0] + (PLAYER.dir < 0 ? -16 : 16), gy = p[1] - 24;
          const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, 34);
          gr.addColorStop(0, 'rgba(255,210,63,.85)'); gr.addColorStop(1, 'rgba(255,210,63,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, gy, 34, 0, Math.PI*2); ctx.fill();
          v86lDrawProp(ctx, 'culture', 'den-ong-sao', gx, gy + 10, .45, 0);
          ctx.restore();
        }
      }
      return r;
    };
  }
}

// ---------- 6. chip + bảng lịch (tỉ lệ vàng, ≥ 44px, không che nút trên 390×844, 844×390, 1440×900) ----------
function v86lCss(){
  if(document.getElementById('v86lCss')) return;
  const st = document.createElement('style');
  st.id = 'v86lCss';
  st.textContent = `
#v86lChip{position:fixed;top:22px;right:268px;min-height:44px;padding:0 14px;border-radius:22px;border:2px solid #6b4a2a;background:#fff8e6;color:#3b2a1a;font:700 14px/1 system-ui;z-index:40;cursor:pointer;box-shadow:0 2px 6px #0004;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
@media (max-width:1240px){#v86lChip{top:72px;right:268px}}
body.v32phone #v86lChip{top:calc(env(safe-area-inset-top,0px) + 174px);left:68px;right:auto}
body.v32phone.v32land #v86lChip{top:calc(env(safe-area-inset-top,0px) + 58px);left:64px;right:auto}
@media (orientation:landscape) and (max-height:500px){body.v32phone #v86lChip{top:calc(env(safe-area-inset-top,0px) + 58px);left:64px;right:auto}}
#v86lLich,#v86lModal{position:fixed;inset:0;z-index:200;background:#0007;display:flex;align-items:center;justify-content:center;padding:10px}
#v86lLich .the,#v86lModal .the{background:#fff8e6;color:#3b2a1a;border:3px solid #6b4a2a;border-radius:16px;padding:16px;width:min(94vw,424px);max-height:88vh;overflow:auto;font:14px/1.618 system-ui;box-shadow:0 10px 42px #0008}
#v86lLich h3,#v86lModal h3{margin:0 0 8px;font-size:20px;line-height:1.272}
#v86lLich .g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
#v86lLich .o{min-height:42px;border-radius:8px;background:#f3e3bf;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:14px}
#v86lLich .o.nay{outline:3px solid #ffd23f;background:#ffe9a0}
#v86lLich .o.qua{opacity:.618}
#v86lLich .ds{margin-top:10px}
#v86lLich button,#v86lModal button{min-height:44px;min-width:44px;border:0;border-radius:10px;background:#ffd23f;color:#3b2a1a;font:600 15px system-ui;padding:8px 14px;margin-top:8px;cursor:pointer}
#v86lModal button.phu{background:#ead9b5}
#v86lModal .actrow{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#v86lModal .actrow button{margin-top:0}
#v86lModal .kq{margin:8px 0;padding:8px 10px;border-radius:10px;background:#f3e3bf}
#v86lModal .kq:empty{display:none}
#v86lModal .ft{display:flex;justify-content:flex-end;margin-top:6px}
`;
  document.head.appendChild(st);
}
function v86lVeChip(){
  if(!V86L.on) return;
  v86lCss();
  if(!V86L.chip){
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'v86lChip';
    b.onclick = v86lMoLich;
    document.body.appendChild(b);
    V86L.chip = b;
  }
  const s = v86lS();
  V86L.chip.style.display = s ? 'inline-flex' : 'none';
  if(!s) return;
  const h = v86lHom(), le = v86lLeNgay(h);
  V86L.chip.textContent = `${V86L_IC[h.mua]} ${V86L_TEN[h.mua]} ${h.ngay}${le ? ' ' + le.ic : ''}`;
  V86L.chip.title = `Năm ${h.nam} · chạm để xem lịch`;
}
function v86lMoLich(){
  v86lCss();
  const h = v86lHom();
  let w = document.getElementById('v86lLich');
  if(w) w.remove();
  w = document.createElement('div');
  w.id = 'v86lLich';
  const the = document.createElement('div');
  the.className = 'the';
  w.appendChild(the);
  the.innerHTML = `<h3>${V86L_IC[h.mua]} Mùa ${V86L_TEN[h.mua]} · Năm ${h.nam}</h3>`;
  const g = document.createElement('div');
  g.className = 'g';
  for(let d = 1; d <= V86L_NGAY; d++){
    const le = v86lLeNgay({mua:h.mua, ngay:d}), o = document.createElement('div');
    o.className = 'o' + (d === h.ngay ? ' nay' : d < h.ngay ? ' qua' : '');
    o.innerHTML = `<b>${d}</b><span>${le ? le.ic : ''}</span>`;
    if(le) o.title = le.ten;
    g.appendChild(o);
  }
  the.appendChild(g);
  const ds = document.createElement('div');
  ds.className = 'ds';
  ds.innerHTML = V86L_LE.filter(l => l.mua === h.mua).map(l =>
    `${l.ic} <b>Ngày ${l.ngay}${l.so > 1 ? '–' + (l.ngay + l.so - 1) : ''}</b> ${l.ten} · ${v86lTenKhu(l.khu)} ${v86lGio(l.tu)}–${v86lGio(l.den)}`
  ).join('<br>') || 'Mùa này không có lễ hội.';
  the.appendChild(ds);
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Đóng';
  b.onclick = () => w.remove();
  the.appendChild(b);
  w.onclick = e => { if(e.target === w) w.remove(); };
  document.body.appendChild(w);
}
function v86lDat(i){
  const s = v86lS();
  if(!s) return 'chưa có hồ sơ';
  s.lich = Math.max(0, i | 0);
  V86L.tay = false;
  v86lDongLeCu();
  v86lEpMua();
  v86lVeChip();
  try { saveProfile(); } catch(e){}
  const h = v86lHom();
  return `${V86L_TEN[h.mua]} ${h.ngay}, năm ${h.nam}`;
}

function v86lInit(){
  if(/[?&]nov86l/.test(location.search)){ V86L.on = false; return; }
  v86lTatBoCu();
  v86lBocMua();
  v86lBocNgay();
  v86lDiemE();
  v86lBocVeTrangTri();
  // đồ quà lễ hội chưa có trong danh mục túi thì khai (Anti thay hình Flow sau)
  try { if(typeof v85bDo === 'function'){
    if(!V85B.do['banh-chung']) v85bDo({id:'banh-chung', ten:'Bánh chưng', ngan:'nau', ic:'🟩', gia:26, an:42, mota:'Bánh chưng ngày Tết — ăn hồi nhiều sức.'});
    if(!V85B.do['banh-trung-thu']) v85bDo({id:'banh-trung-thu', ten:'Bánh trung thu', ngan:'nau', ic:'🥮', gia:21, an:26, mota:'Bánh nướng nhân thập cẩm đêm rằm.'});
    if(!V85B.do['qua-giang-sinh']) v85bDo({id:'qua-giang-sinh', ten:'Hộp quà Giáng sinh', ngan:'suutam', ic:'🎁', gia:42, mota:'Quà ông già Noel tặng ở trường.'});
  } } catch(e){}
  setInterval(v86lTick, 1000);
}
if(typeof v83fInit === 'function'){
  const v86lPrev = v83fInit;
  v83fInit = function(){
    const r = v86lPrev.apply(this, arguments);
    try { v86lInit(); } catch(e){ console.warn('v86l', e); }
    return r;
  };
}
