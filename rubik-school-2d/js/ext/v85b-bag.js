// ================= v85b · TÚI ĐỒ + DỤNG CỤ (lõi) =================
// Đồ lưu chung kho đếm sẵn có PROF.bag (bagAdd / bagN của chợ) → đồ mua ở chợ, đồ trồng, cá câu… nằm chung một túi.
// Riêng v85b: PROF.v85b = {thanh:[5 id], cam:0..4, bac:{<dụng cụ>:1..3}, moi:1}.
// Danh mục đồ: v85bDo({id, ten, ngan, ic, spr, gia, dc, an, mota}) — ngan: hoc | trong | cau | nuoi | nau | suutam
//   dc:1 = dụng cụ cầm tay (3 bậc go/dong/vang: sprite atlas 'v85-dungcu' tên '<id>-go|-dong|-vang'); spr = tên sprite khác (atlas v85-dungcu, v85-cay, v85-vatnuoi)
//   an: số năng lượng khi ăn (đồ ăn được) · gia: giá bán ở chợ ($), giá mua hạt = gia × φ làm tròn
// API cho các phần khác: v85bCo(id) · v85bThem(id, n, lang) · v85bBo(id, n) → bool · v85bCam() id đang cầm kèm bậc ('binh-tuoi-dong') · v85bCamGoc() · v85bBac(id)
//   v85bNangCap(id) · v85bMo(ngan) mở túi · window 'v85:tui' khi túi đổi.
// Giao diện ở đây là bản chạy được, gọn; v85u-bag-ui.js (Anti) thay bằng nét Flow qua V85B.ve.thanh(el) / V85B.ve.tui(el, ngan).
// Phím: 1–5 chọn ô · I hoặc B mở túi · Q đổi ô kế tiếp. Điện thoại: chạm ô, nút 🎒, chạm giữ xem mô tả, kéo thả giữa túi và thanh.
const V85B_PHI = 1.61803;
const V85B_NGAN = [['hoc', '📚', 'Học tập'], ['trong', '🌱', 'Trồng trọt'], ['cau', '🎣', 'Câu cá'], ['nuoi', '🐔', 'Chăn nuôi'], ['nau', '🍳', 'Nấu ăn'], ['suutam', '⭐', 'Sưu tầm']];
const V85B_BAC = ['go', 'dong', 'vang'], V85B_BACTEN = ['gỗ', 'đồng', 'vàng'];
const V85B_SAP = [['mac-dinh', 'Mặc định'], ['ten', 'Tên A–Z'], ['so-luong', 'Số lượng'], ['gia', 'Giá trị'], ['dung-cu', 'Dụng cụ']];
const V85B_KHACH_KEY = 'v85b-khach-v1';
const V85B = {do:{}, ve:{}, el:null, tui:null, tip:null, ngan:'trong', sap:'mac-dinh', chon:null, on:true, _inThem:false, _holdSkip:0};

function v85bDo(d){
  V85B.do[d.id] = Object.assign({ngan:'suutam', ic:'📦', gia:0}, V85B.do[d.id] || {}, d);
  return V85B.do[d.id];
}
[
  {id:'cuoc', ten:'Cuốc', ngan:'trong', ic:'⛏️', dc:1, mota:'Cuốc đất tạo luống trồng trọt. Nâng bậc để cuốc nhiều ô một lúc.'},
  {id:'binh-tuoi', ten:'Bình tưới', ngan:'trong', ic:'🚿', dc:1, mota:'Tưới nước cho cây lớn nhanh ×1,618 trong nửa ngày.'},
  {id:'liem', ten:'Liềm', ngan:'trong', ic:'🌾', dc:1, mota:'Thu hoạch nhanh hoa màu và cỏ dại trên đồng.'},
  {id:'xeng', ten:'Xẻng', ngan:'trong', ic:'🪏', dc:1, mota:'Lấp luống đất hoặc nhổ cây trồng không còn dùng.'},
  {id:'keo-cat-canh', ten:'Kéo cắt cành', ngan:'trong', ic:'✂️', dc:1, mota:'Tỉa cành gọn gàng cho cây ăn quả và vườn hoa.'},
  {id:'can-cau', ten:'Cần câu', ngan:'cau', ic:'🎣', dc:1, mota:'Cần câu chill bên ao, hồ và bờ biển. Bậc cao kéo mượt hơn.'},
  {id:'vot-ca', ten:'Vợt cá', ngan:'cau', ic:'🥅', dc:1, mota:'Vớt cá nhỏ hoặc thả cá về nước nhẹ nhàng.'},
  {id:'gio-ca', ten:'Giỏ cá', ngan:'cau', ic:'🧺', dc:1, mota:'Đựng cá tươi mang về nấu ăn hoặc ghi vào sổ tay cá.'},
  {id:'moi-giun', ten:'Mồi giun', ngan:'cau', ic:'🪱', gia:2, mota:'Mồi câu thông dụng, dễ thu hút cá nước ngọt.'},
  {id:'moi-tom', ten:'Mồi tôm', ngan:'cau', ic:'🦐', gia:3, mota:'Mồi thơm béo hấp dẫn các loài cá biển quý.'},
  {id:'but-chi', ten:'Bút chì', ngan:'hoc', ic:'✏️', dc:0, mota:'Bút chì gỗ vẽ phác thảo và ghi chép bài học.'},
  {id:'thuoc-ke', ten:'Thước kẻ', ngan:'hoc', ic:'📏', mota:'Thước kẻ thẳng đo đạc chính xác từng mi-li-mét.'},
  {id:'compa', ten:'Com-pa', ngan:'hoc', ic:'📐', mota:'Dụng cụ vẽ đường tròn chuẩn xác trong giờ Hình học.'},
  {id:'sach-toan', ten:'Sách Toán', ngan:'hoc', ic:'📘', mota:'Sách Toán bổ ích với nhiều bài toán tư duy thú vị.'},
  {id:'sach-van', ten:'Sách Văn', ngan:'hoc', ic:'📕', mota:'Tuyển tập văn hay giúp thư giãn sau giờ học.'},
  {id:'vo', ten:'Vở', ngan:'hoc', ic:'📓', mota:'Vở ghi chép nhật ký đảo Rubik và công thức.'},
  {id:'rubik-3x3', ten:'Rubik 3×3', ngan:'hoc', ic:'🧩', mota:'Khối Rubik cổ điển 3×3 để giải trí mọi lúc mọi nơi.'},
  {id:'kinh-lup', ten:'Kính lúp', ngan:'hoc', ic:'🔍', mota:'Soi cận cảnh lá cây, côn trùng và mẫu vật sưu tầm.'},
  {id:'ong-nhom', ten:'Ống nhòm', ngan:'hoc', ic:'🔭', mota:'Ngắm chim, mây và cảnh biển xa từ đỉnh đồi.'},
  {id:'bao-thuc-an', ten:'Bao thức ăn', ngan:'nuoi', ic:'🌽', gia:3, mota:'Thức ăn thơm ngon cho gà, vịt, bò, cừu… mỗi ngày.'},
  {id:'choi-quet', ten:'Chổi', ngan:'nuoi', ic:'🧹', dc:1, mota:'Quét dọn chuồng trại sạch sẽ cho vật nuôi vui vẻ.'},
  {id:'luoc-chai-long', ten:'Lược chải lông', ngan:'nuoi', ic:'🪮', dc:1, mota:'Chải lông mềm mượt giúp vật nuôi thêm gắn bó.'},
  {id:'noi', ten:'Nồi', ngan:'nau', ic:'🍲', mota:'Nồi nấu canh, hầm rau củ từ nông sản tự trồng.'},
  {id:'chao', ten:'Chảo', ngan:'nau', ic:'🍳', mota:'Chảo chiên xào món ngon từ trứng, cá và rau tươi.'}
].forEach(v85bDo);

const V85B_MOI = {cuoc:1, 'binh-tuoi':1, 'can-cau':1, 'moi-giun':5, 'but-chi':1, vo:1, 'sach-toan':1, 'rubik-3x3':1, 'ong-nhom':1, 'bao-thuc-an':3};

// ---------- tiện ích đọc thông tin đồ + định dạng ----------
function v85bEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function v85bDemDep(n){
  n = Math.floor(Number(n) || 0);
  if(n >= 1000000) return (n/1000000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'M';
  if(n >= 10000) return Math.floor(n/1000) + 'k';
  if(n >= 1000) return (n/1000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'k';
  return String(n);
}
function v85bMeta(id){
  if(!id) return null;
  if(V85B.do[id]) return V85B.do[id];
  // hỗ trợ đồ cũ trong PROF.bag (nội thất / giấy tường / sàn nhà từ shop-mall-market.js)
  try {
    const it = typeof mallItem === 'function' ? mallItem(id) : (typeof itemOf === 'function' ? itemOf(id) : null);
    if(it) return {
      id, ten:it.name || id, ngan:'suutam',
      ic:it.kind === 'wallp' ? '🧱' : it.kind === 'floorp' ? '🪵' : '🏠',
      gia:it.price || 0,
      mota:'Đồ trang trí trong nhà và cửa hàng (' + (it.price ? 'giá gốc $' + it.price : 'đồ sưu tầm') + ').'
    };
  } catch(e){}
  return {id, ten:id, ngan:'suutam', ic:'📦', gia:0, mota:'Vật phẩm lưu trữ trong túi đồ.'};
}
function v85bMoTa(d){
  if(!d) return '';
  if(d.mota) return d.mota;
  if(d.id && d.id.startsWith('hat-')) return 'Hạt giống nông trại. Cầm trên tay và bấm E ở luống đất đã cuốc để gieo.';
  if(d.id && d.id.startsWith('cay-con-')) return 'Cây ăn quả giống. Cầm trên tay và bấm E vào hố đất để trồng.';
  if(d.an) return 'Món ăn tươi ngon. Ăn để khoẻ thêm ' + d.an + ' năng lượng hoặc mang bán ở chợ.';
  if(d.ngan === 'nuoi') return 'Sản phẩm chăn nuôi thu được từ vật nuôi khi được cho ăn đầy đủ.';
  return 'Vật phẩm trong túi đồ.';
}

// ---------- dữ liệu + lưu trữ ----------
function v85bLuuKhach(){
  if(typeof PROF === 'undefined' || !PROF) return;
  if(typeof ACC_NAME !== 'undefined' && ACC_NAME) return;
  try { localStorage.setItem(V85B_KHACH_KEY, JSON.stringify({v85b:PROF.v85b, bag:PROF.bag || {}})); } catch(e){}
}
function v85bLuuNgay(){
  clearTimeout(v85bT); v85bT = 0;
  try { if(typeof saveProfile === 'function') saveProfile(); } catch(e){}
  v85bLuuKhach();
}
function v85bS(){
  if(typeof PROF === 'undefined' || !PROF) return null;
  let s = PROF.v85b;
  if(!s && !(typeof ACC_NAME !== 'undefined' && ACC_NAME)){
    try {
      const k = JSON.parse(localStorage.getItem(V85B_KHACH_KEY) || 'null');
      if(k && k.v85b){ s = PROF.v85b = k.v85b; if(k.bag && !PROF.bag) PROF.bag = k.bag; }
    } catch(e){}
  }
  const def = ['cuoc', 'binh-tuoi', 'can-cau', 'bao-thuc-an', 'rubik-3x3'];
  let dirty = false;
  if(!s || typeof s !== 'object'){
    s = PROF.v85b = {thanh:def.slice(), cam:0, bac:{}, moi:0};
    dirty = true;
  }
  if(!Array.isArray(s.thanh)){ s.thanh = def.slice(); dirty = true; }
  while(s.thanh.length < 5) s.thanh.push(null);
  if(s.thanh.length > 5) s.thanh.length = 5;
  if(typeof s.cam !== 'number' || !isFinite(s.cam)) s.cam = 0;
  s.cam = ((Math.floor(s.cam) % 5) + 5) % 5;
  if(!s.bac || typeof s.bac !== 'object') s.bac = {};
  if(!s.moi){
    s.moi = 1;
    PROF.bag = PROF.bag || {};
    for(const k in V85B_MOI){
      if(!v85bCo(k)){
        const n = V85B_MOI[k];
        if(typeof bagAdd === 'function') bagAdd(k, n);
        else PROF.bag[k] = (PROF.bag[k] || 0) + n;
      }
    }
    dirty = true;
  }
  if(dirty) v85bLuuNgay();
  return s;
}
function v85bCo(id){
  if(!id) return 0;
  return typeof bagN === 'function' ? bagN(id) : ((typeof PROF !== 'undefined' && PROF && PROF.bag && PROF.bag[id]) || 0);
}
function v85bThem(id, n, lang){
  if(typeof PROF === 'undefined' || !PROF || !id) return;
  n = n == null ? 1 : n;
  if(!n) return;
  V85B._inThem = true;
  try {
    if(typeof bagAdd === 'function') bagAdd(id, n);
    else {
      PROF.bag = PROF.bag || {};
      PROF.bag[id] = (PROF.bag[id] || 0) + n;
      if(PROF.bag[id] <= 0) delete PROF.bag[id];
    }
  } finally { V85B._inThem = false; }
  if(!lang && n > 0){
    const d = v85bMeta(id);
    try { toast((d ? d.ic + ' ' + d.ten : id) + ' +' + n); } catch(e){}
  }
  v85bDoi();
}
function v85bBo(id, n){
  n = n == null ? 1 : n;
  if(n <= 0) return true;
  if(v85bCo(id) < n) return false;
  v85bThem(id, -n, 1);
  return true;
}
function v85bBac(id){
  const s = v85bS();
  return s ? Math.max(1, Math.min(3, s.bac[id] || 1)) : 1;
}
function v85bCamGoc(){
  const s = v85bS();
  if(!s) return null;
  const id = s.thanh[s.cam];
  return id && v85bCo(id) > 0 ? id : null;
}
function v85bCam(){
  const id = v85bCamGoc();
  if(!id) return null;
  const d = V85B.do[id];
  return d && d.dc ? id + '-' + V85B_BAC[v85bBac(id) - 1] : id;
}
// nâng bậc: giá theo φ (bậc 2 = 68$, bậc 3 = 178$)
function v85bGiaNang(id){ return [0, 68, 178][v85bBac(id)] || 0; }
function v85bNangCap(id){
  const s = v85bS(), d = V85B.do[id];
  if(!s || !d || !d.dc) return false;
  const b = v85bBac(id);
  if(b >= 3){ try { toast(d.ten + ' đã là bậc vàng rồi!'); } catch(e){} return false; }
  const g = v85bGiaNang(id), money = Number(PROF.money || 0);
  if(money < g){
    try { toast('Cần $' + g + ' để nâng ' + d.ten + ' lên bậc ' + V85B_BACTEN[b] + '.'); } catch(e){}
    return false;
  }
  PROF.money = money - g;
  s.bac[id] = b + 1;
  try {
    if(typeof renderProfHud === 'function') renderProfHud();
    if(typeof floatText === 'function') floatText('-$' + g, '#ef4b4b');
    if(typeof v78fSfx === 'function') v78fSfx('sparkle');
  } catch(e){}
  v85bLuuNgay();
  try { toast('✨ ' + d.ten + ' bậc ' + V85B_BACTEN[b] + ': làm nhanh hơn, rộng hơn!'); } catch(e){}
  v85bDoi();
  return true;
}
// sức dụng cụ theo bậc: tốc độ ×φ^(bậc-1), vùng 1 / 3 / 5 ô
function v85bSuc(id){
  const b = v85bBac(id);
  return {toc:Math.pow(V85B_PHI, b - 1), vung:[1, 3, 5][b - 1]};
}
let v85bT = 0;
function v85bDoi(){
  clearTimeout(v85bT);
  v85bT = setTimeout(v85bLuuNgay, 686);
  v85bVe();
  if(V85B.tui && V85B.tui.classList.contains('on')) v85bTui();
  try { window.dispatchEvent(new CustomEvent('v85:tui')); } catch(e){}
}
function v85bChon(i){
  const s = v85bS();
  if(!s) return;
  s.cam = ((i % 5) + 5) % 5;
  clearTimeout(v85bT);
  v85bT = setTimeout(v85bLuuNgay, 686);
  v85bVe();
  const id = v85bCamGoc(), d = id && v85bMeta(id);
  if(d) try { toast(d.ic + ' Cầm ' + d.ten + (d.dc ? ' (' + V85B_BACTEN[v85bBac(id) - 1] + ')' : '')); } catch(e){}
}
function v85bGan(id, i){
  const s = v85bS();
  if(!s || i < 0 || i > 4) return;
  const j = s.thanh.indexOf(id);
  if(j >= 0) s.thanh[j] = s.thanh[i];
  s.thanh[i] = id;
  s.cam = i;
  v85bDoi();
}
function v85bDoiCho(a, b){
  const s = v85bS();
  if(!s || a < 0 || a > 4 || b < 0 || b > 4 || a === b) return;
  const tmp = s.thanh[a];
  s.thanh[a] = s.thanh[b];
  s.thanh[b] = tmp;
  s.cam = b;
  v85bDoi();
}
function v85bBoThanh(i){
  const s = v85bS();
  if(!s || i < 0 || i > 4 || !s.thanh[i]) return;
  s.thanh[i] = null;
  v85bDoi();
}
function v85bAn(id){
  const d = v85bMeta(id);
  if(!d || !d.an) return false;
  if(!v85bBo(d.id, 1)) return false;
  if(v85bCo(d.id) <= 0 && V85B.chon === d.id) V85B.chon = null;
  try {
    toast('😋 Ngon quá! Khoẻ thêm ' + d.an + '.');
    if(typeof floatText === 'function') floatText('+' + d.an + ' ❤️', '#2fbf71');
    if(typeof v78fSfx === 'function') v78fSfx('pop');
    window.dispatchEvent(new CustomEvent('v85:an', {detail:{id:d.id, an:d.an}}));
  } catch(e){}
  v85bLuuNgay();
  return true;
}

// ---------- hình 1 món (sprite Flow nếu có, không thì biểu tượng) ----------
function v85bHinh(id, px){
  const d = v85bMeta(id) || {}, name = d.dc ? id + '-' + V85B_BAC[v85bBac(id) - 1] : (d.spr || id);
  for(const k of ['v85-dungcu', 'v85-cay', 'v85-vatnuoi']){
    const A = typeof V83F === 'object' && V83F.at && V83F.at[k];
    const q = A && (A.spr[name] || A.spr[id]);
    if(q){
      const sc = Math.min(px/q[2], px/q[3]);
      return `<i style="display:inline-block;width:${q[2]*sc}px;height:${q[3]*sc}px;background:url(${V83F.dir}${k}.png) -${q[0]*sc}px -${q[1]*sc}px/${A.w*sc}px ${A.h*sc}px;image-rendering:pixelated"></i>`;
    }
  }
  return `<span style="font-size:${Math.round(px*.75)}px;line-height:1">${d.ic || '📦'}</span>`;
}

// ---------- thanh công cụ 5 ô ----------
function v85bCss(){
  if(document.getElementById('v85bCss')) return;
  const st = document.createElement('style');
  st.id = 'v85bCss';
  st.textContent =
    ':root{--phi:1.61803}' +
    '@keyframes v85bPop{0%{transform:scale(.94);opacity:0}100%{transform:scale(1);opacity:1}}' +
    '@keyframes v85bTipPop{0%{transform:translateY(4px) scale(.96);opacity:.9}100%{transform:none;opacity:1}}' +
    '@keyframes v85bPulse{0%{transform:scale(1)}50%{transform:scale(1.08)}100%{transform:scale(1)}}' +
    '#v85bBar{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);transform:translateX(-50%);display:flex;gap:6px;z-index:56;padding:6px;border-radius:16px;background:rgba(40,28,16,.78);border:2px solid rgba(107,74,42,.85);box-shadow:0 4px 16px rgba(0,0,0,.35);user-select:none;-webkit-user-select:none}' +
    // Tránh nút "n bạn online" (#v76gChip) đè lên thanh công cụ 5 ô
    'body:has(#v85bBar:not([style*="display: none"])) #v76gChip{left:auto;right:16px;bottom:16px;transform:none}' +
    '@media (orientation:portrait) and (max-width:540px){body.v32phone:has(#v85bBar:not([style*="display: none"])) #v76gChip{right:auto;bottom:auto;top:calc(max(6px,env(safe-area-inset-top,0px)) + 54px);left:68px;transform:none}}' +
    '@media (orientation:landscape) and (max-height:500px){body.v32phone:has(#v85bBar:not([style*="display: none"])) #v76gChip{right:auto;bottom:auto;top:max(6px,env(safe-area-inset-top,0px));left:calc(50% - 20px);transform:translateX(-50%)}}' +
    '#v85bBar button{position:relative;width:48px;height:48px;min-width:44px;min-height:44px;border-radius:10px;border:2px solid #6b4a2a;background:#fff3d6;display:grid;place-items:center;padding:0;cursor:pointer;touch-action:none;transition:transform 162ms ease,border-color 162ms ease,box-shadow 162ms ease,background-color 162ms ease}' +
    '#v85bBar button:active{transform:scale(.93)}' +
    '#v85bBar button.on{border-color:#ffd23f;background:#fffbe8;box-shadow:0 0 0 2px #ffd23f;transform:translateY(-2px)}' +
    '#v85bBar button.v85b-drop{border-color:#2fbf71;box-shadow:0 0 0 3px rgba(47,191,113,.6);transform:scale(1.06)}' +
    '#v85bBar button.v85b-pulse{animation:v85bPulse 262ms ease}' +
    '#v85bBar button small{position:absolute;right:2px;bottom:1px;padding:0 3px;border-radius:6px;background:rgba(255,248,230,.92);font:800 14px/1.1 Nunito,sans-serif;font-variant-numeric:tabular-nums;color:#4a2f14;pointer-events:none}' +
    '#v85bBar button kbd{position:absolute;left:3px;top:1px;font:800 14px/1 Nunito,sans-serif;color:#7a5832;pointer-events:none}' +
    'body.touchdev #v85bBar button kbd{display:none}' +
    '@media (pointer:coarse){#v85bBar button kbd{display:none}}' +
    '#v85bBar button[data-tui]{font-size:22px}' +
    // Điện thoại dọc (390x844): v32phone ẩn joystick cố định -> 1 hàng gọn đáy trái, né nút ↑ phải và pill Bottom 96px; không có v32phone -> lưới 3x2 giữa .mjoy và .mbtns
    '@media (orientation:portrait) and (max-width:540px){' +
      'body.v32phone #v85bBar{left:10px;transform:none;gap:4px;padding:4px;border-radius:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}' +
      'body.v32phone #v85bBar button{width:44px;height:44px}' +
      'body.touchdev:not(.v32phone) #v85bBar{display:grid;grid-template-columns:repeat(3,44px);gap:4px;padding:5px;border-radius:14px;left:calc(50% + 22px);bottom:calc(env(safe-area-inset-bottom,0px) + 6px)}' +
      'body.touchdev:not(.v32phone) #v85bBar button{width:44px;height:44px}' +
    '}' +
    // Điện thoại ngang (844x390): 1 hàng nằm giữa .mjoy (14..118) và .mbtns (608..830)
    '@media (orientation:landscape) and (max-height:500px){' +
      '#v85bBar{gap:4px;padding:5px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}' +
      '#v85bBar button{width:44px;height:44px}' +
      'body.touchdev #v85bBar{left:calc(50% - 58px)}' +
    '}' +
    '@media (orientation:landscape) and (max-height:500px) and (max-width:680px){' +
      'body.touchdev #v85bBar{left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 68px)}' +
    '}' +
    // Modal túi đồ
    '#v85bTui{position:fixed;inset:0;z-index:125;display:none;place-items:center;background:rgba(20,14,8,.58);opacity:0;transition:opacity 262ms ease}' +
    '#v85bTui.on{display:grid;opacity:1}' +
    '#v85bTui .k{width:min(620px,94vw);max-height:88dvh;overflow:auto;border-radius:16px;background:#fff8e6;border:3px solid #6b4a2a;padding:16px;font:700 16px/1.618 Nunito,sans-serif;color:#3a2410;box-shadow:0 16px 42px rgba(0,0,0,.45)}' +
    '#v85bTui.v85b-anim .k{animation:v85bPop 262ms cubic-bezier(.2,.8,.2,1)}' +
    '#v85bTui .h{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;font-size:24px;font-weight:800}' +
    '#v85bTui .h-act{display:flex;align-items:center;gap:6px}' +
    '#v85bTui .tab{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}' +
    '#v85bTui .tab button,#v85bTui .x,#v85bTui .sap-btn{min-height:44px;padding:0 12px;border-radius:10px;border:2px solid #c9a26a;background:#fff;font:800 14px/1.2 Nunito,sans-serif;color:#3a2410;cursor:pointer;transition:transform 162ms ease,background-color 162ms ease,border-color 162ms ease}' +
    '#v85bTui .tab button:active,#v85bTui .x:active,#v85bTui .sap-btn:active{transform:scale(.96)}' +
    '#v85bTui .tab button.on{background:#ffd23f;border-color:#6b4a2a}' +
    '#v85bTui .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px;min-height:84px;padding:4px;border-radius:12px;transition:background-color 162ms ease}' +
    '#v85bTui .g.v85b-drop{background:rgba(47,191,113,.14);outline:2px dashed #2fbf71}' +
    '#v85bTui .o{position:relative;min-height:80px;border-radius:12px;border:2px solid #e2c99a;background:#fff;color:#3a2410;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:700 14px/1.2 Nunito,sans-serif;padding:8px 6px;text-align:center;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;transition:transform 162ms ease,border-color 162ms ease,box-shadow 162ms ease;animation:v85bPop 162ms ease}' +
    '#v85bTui .o.on{border-color:#6b4a2a;background:#fff3d6;box-shadow:0 0 0 2px #ffd23f}' +
    '#v85bTui .o b{font-size:14px;color:#3a2410;word-break:break-word}#v85bTui .o .cnt{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;color:#6b4a2a;background:#f7e8c8;padding:1px 6px;border-radius:8px}' +
    '#v85bTui .ct{margin-top:10px;padding:10px 12px;border-radius:12px;background:#fff;border:2px solid #e2c99a;color:#3a2410;display:flex;gap:6px;flex-wrap:wrap;animation:v85bPop 162ms ease}' +
    '#v85bTui .ct .mota{width:100%;font-size:14px;font-weight:600;color:#5c4226;margin:2px 0 4px}' +
    '#v85bTui .dock{margin-top:12px;padding-top:10px;border-top:2px dashed #e2c99a}' +
    '#v85bTui .dock-hd{font-size:14px;font-weight:800;color:#6b4a2a;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}' +
    '#v85bTui .dock-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
    '#v85bTui .dock-o{position:relative;width:62px;height:62px;min-width:44px;min-height:44px;border-radius:12px;border:2px solid #8b6a44;background:#fff3d6;color:#3a2410;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;transition:transform 162ms ease,border-color 162ms ease,box-shadow 162ms ease}' +
    '@media (max-width:440px){#v85bTui .dock-row{gap:6px}#v85bTui .dock-o{width:54px;height:54px}}' +
    '#v85bTui .dock-o.on{border-color:#ffd23f;box-shadow:0 0 0 2px #ffd23f;background:#fffbe8}' +
    '#v85bTui .dock-o.v85b-drop{border-color:#2fbf71;box-shadow:0 0 0 3px rgba(47,191,113,.65);transform:scale(1.06)}' +
    '#v85bTui .dock-o.v85b-pulse{animation:v85bPulse 262ms ease}' +
    '#v85bTui .dock-o kbd{position:absolute;left:4px;top:2px;font:800 14px/1 Nunito,sans-serif;color:#7a5832;pointer-events:none}' +
    '#v85bTui .dock-o small{position:absolute;right:3px;bottom:2px;font:800 14px/1 Nunito,sans-serif;font-variant-numeric:tabular-nums;color:#4a2f14;background:rgba(255,248,230,.92);padding:0 3px;border-radius:6px;pointer-events:none}' +
    // Bóng kéo thả & thẻ mô tả chạm giữ
    '.v85b-ghost{position:fixed;z-index:130;pointer-events:none;width:54px;height:54px;border-radius:12px;background:#fff8e6;border:2px solid #ffd23f;box-shadow:0 8px 20px rgba(0,0,0,.35);display:grid;place-items:center;transform:translate(-50%,-50%) scale(1.08);opacity:.94}' +
    '#v85bTip{position:fixed;z-index:132;max-width:min(280px,86vw);padding:10px 12px;border-radius:14px;background:#fffaf0;border:2px solid #6b4a2a;box-shadow:0 10px 26px rgba(0,0,0,.38);font:600 14px/1.5 Nunito,sans-serif;color:#3a2410;animation:v85bTipPop 162ms ease}' +
    '#v85bTip b{font-size:16px;display:block;margin-bottom:2px}#v85bTip .meta{font-size:14px;color:#7a5832;margin-bottom:4px}' +
    '@media (prefers-reduced-motion:reduce){#v85bBar button,#v85bTui,#v85bTui .k,#v85bTui .o,#v85bTui .ct,#v85bTui .dock-o,#v85bTip{animation:none!important;transition:none!important}}';
  document.head.appendChild(st);
}

// ---------- chạm giữ xem mô tả ----------
function v85bDongTip(){
  if(V85B.tip){ V85B.tip.remove(); V85B.tip = null; }
}
function v85bMoTip(id, anchorEl, clientX, clientY){
  if(!id) return;
  const d = v85bMeta(id);
  if(!d) return;
  v85bCss();
  v85bDongTip();
  const tip = V85B.tip = document.createElement('div');
  tip.id = 'v85bTip';
  tip.setAttribute('role', 'status');
  const sl = v85bCo(id);
  const ng = (V85B_NGAN.find(n => n[0] === d.ngan) || ['', '📦', 'Sưu tầm']);
  const metaParts = [ng[1] + ' ' + ng[2]];
  if(d.dc){
    const b = v85bBac(id), suc = v85bSuc(id);
    metaParts.push('Bậc ' + V85B_BACTEN[b - 1] + ' (tốc ×' + suc.toc.toFixed(1).replace('.0', '') + ', ' + suc.vung + ' ô)');
  }
  if(sl > 0) metaParts.push('Có: ' + sl.toLocaleString('vi'));
  if(d.gia) metaParts.push('Bán $' + d.gia);
  if(d.an) metaParts.push('Ăn +' + d.an);
  tip.innerHTML = `<b>${d.ic || '📦'} ${v85bEsc(d.ten)}</b><div class="meta">${v85bEsc(metaParts.join(' · '))}</div><div>${v85bEsc(v85bMoTa(d))}</div>`;
  document.body.appendChild(tip);
  const r = anchorEl ? anchorEl.getBoundingClientRect() : {left:clientX, top:clientY, right:clientX, bottom:clientY, width:0};
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = (r.left + r.width/2) - tw/2;
  let y = r.top - th - 10;
  if(y < 8) y = r.bottom + 10;
  x = Math.max(8, Math.min(innerWidth - tw - 8, x));
  y = Math.max(8, Math.min(innerHeight - th - 8, y));
  tip.style.left = Math.round(x) + 'px';
  tip.style.top = Math.round(y) + 'px';
}

// ---------- kéo thả + chạm giữ dùng chung ----------
function v85bBindDragHold(root, cfg){
  let st = null;
  const clear = () => {
    if(!st) return;
    clearTimeout(st.timer);
    if(st.ghost) st.ghost.remove();
    root.ownerDocument.querySelectorAll('.v85b-drop').forEach(el => el.classList.remove('v85b-drop'));
    st = null;
  };
  root.addEventListener('pointerdown', e => {
    if(e.button > 0) return;
    const item = cfg.pick(e.target);
    if(!item || !item.id) return;
    v85bDongTip();
    st = {
      pid:e.pointerId, x0:e.clientX, y0:e.clientY,
      item, el:item.el, drag:false, held:false, ghost:null, timer:0
    };
    st.timer = setTimeout(() => {
      if(!st || st.drag) return;
      st.held = true;
      V85B._holdSkip = Date.now() + 400;
      v85bMoTip(st.item.id, st.el, st.x0, st.y0);
    }, 424);
  });
  window.addEventListener('pointermove', e => {
    if(!st || e.pointerId !== st.pid) return;
    const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
    if(!st.drag && Math.hypot(dx, dy) > 8){
      if(st.held){ clear(); return; }
      clearTimeout(st.timer);
      if(!cfg.canDrag(st.item)){ clear(); return; }
      st.drag = true;
      const g = st.ghost = document.createElement('div');
      g.className = 'v85b-ghost';
      g.innerHTML = v85bHinh(st.item.id, 34);
      document.body.appendChild(g);
    }
    if(st.drag && st.ghost){
      e.preventDefault();
      st.ghost.style.left = e.clientX + 'px';
      st.ghost.style.top = e.clientY + 'px';
      document.querySelectorAll('.v85b-drop').forEach(el => el.classList.remove('v85b-drop'));
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const dropEl = cfg.findDrop(under, st.item);
      if(dropEl) dropEl.classList.add('v85b-drop');
    }
  });
  const end = e => {
    if(!st || e.pointerId !== st.pid) return;
    if(st.drag){
      V85B._holdSkip = Date.now() + 262;
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const dropEl = cfg.findDrop(under, st.item);
      const curItem = st.item;
      clear();
      if(dropEl) cfg.onDrop(curItem, dropEl);
      return;
    }
    clear();
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

function v85bPulse(el){
  if(!el) return;
  el.classList.remove('v85b-pulse');
  void el.offsetWidth;
  el.classList.add('v85b-pulse');
}

function v85bVe(){
  const s = v85bS();
  if(!s || !V85B.on) return;
  v85bCss();
  let el = V85B.el;
  if(!el){
    el = V85B.el = document.createElement('div');
    el.id = 'v85bBar';
    el.setAttribute('aria-label', 'Thanh dụng cụ 5 ô');
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      if(Date.now() < V85B._holdSkip) return;
      const b = e.target.closest('button');
      if(!b) return;
      e.stopPropagation();
      if(b.dataset.tui) v85bMo();
      else v85bChon(+b.dataset.i);
    });
    v85bBindDragHold(el, {
      pick(t){
        const b = t && t.closest('button[data-i]');
        if(!b) return null;
        const i = +b.dataset.i, ss = v85bS();
        return {type:'bar', i, id:ss && ss.thanh[i], el:b};
      },
      canDrag(it){ return it.type === 'bar' && !!it.id; },
      findDrop(u, it){
        const b = u && u.closest && u.closest('#v85bBar button[data-i]');
        return b && +b.dataset.i !== it.i ? b : null;
      },
      onDrop(it, dropEl){
        const j = +dropEl.dataset.i;
        v85bDoiCho(it.i, j);
        const nb = el.querySelector(`button[data-i="${j}"]`);
        v85bPulse(nb);
      }
    });
  }
  if(V85B.ve.thanh){ try { V85B.ve.thanh(el, s); return; } catch(e){ console.warn('v85u thanh', e); } }
  el.innerHTML = s.thanh.map((id, i) => {
    const c = id ? v85bCo(id) : 0, d = id ? v85bMeta(id) : null;
    const lbl = d ? `${d.ten}${c > 1 ? ' ×' + c : ''}` : 'Ô trống';
    return `<button type="button" data-i="${i}" class="${i === s.cam ? 'on' : ''}" aria-label="${v85bEsc(lbl)}"><kbd>${i + 1}</kbd>${id && c > 0 ? v85bHinh(id, 26) : ''}${id && c > 1 ? '<small>' + v85bDemDep(c) + '</small>' : ''}</button>`;
  }).join('') + '<button type="button" data-tui="1" aria-label="Túi đồ">🎒</button>';
}

// ---------- túi đồ ----------
function v85bMo(ngan){
  if(!v85bS()) return;
  if(typeof openModal !== 'undefined' && openModal) return;
  if(ngan) V85B.ngan = ngan;
  v85bCss();
  v85bDongTip();
  let t = V85B.tui;
  if(!t){
    t = V85B.tui = document.createElement('div');
    t.id = 'v85bTui';
    document.body.appendChild(t);
    t.addEventListener('click', e => {
      if(Date.now() < V85B._holdSkip) return;
      if(e.target === t){ v85bDong(); return; }
      const b = e.target.closest('button');
      if(!b) return;
      if(b.dataset.ng){ V85B.ngan = b.dataset.ng; V85B.chon = null; v85bTui(); }
      else if(b.dataset.sap){
        const idx = V85B_SAP.findIndex(x => x[0] === V85B.sap);
        V85B.sap = V85B_SAP[(idx + 1) % V85B_SAP.length][0];
        v85bTui();
      }
      else if(b.dataset.x) v85bDong();
      else if(b.dataset.chon){ V85B.chon = b.dataset.chon; v85bTui(); }
      else if(b.dataset.dock != null){
        const s = v85bS(), di = +b.dataset.dock, did = s && s.thanh[di];
        if(V85B.chon){ v85bGan(V85B.chon, di); }
        else if(did){ v85bChon(di); V85B.chon = did; v85bTui(); }
      }
      else if(b.dataset.gan != null){ v85bGan(V85B.chon, +b.dataset.gan); }
      else if(b.dataset.nang){ v85bNangCap(V85B.chon); }
      else if(b.dataset.an){ v85bAn(V85B.chon); }
    });
    v85bBindDragHold(t, {
      pick(target){
        const o = target && target.closest('button.o[data-chon]');
        if(o) return {type:'bag', id:o.dataset.chon, el:o};
        const dk = target && target.closest('button.dock-o[data-dock]');
        if(dk){
          const i = +dk.dataset.dock, ss = v85bS();
          return {type:'dock', i, id:ss && ss.thanh[i], el:dk};
        }
        return null;
      },
      canDrag(it){ return !!it.id; },
      findDrop(u, it){
        if(!u || !u.closest) return null;
        const dk = u.closest('#v85bTui .dock-o[data-dock]');
        if(dk && !(it.type === 'dock' && +dk.dataset.dock === it.i)) return dk;
        if(it.type === 'dock'){
          const gr = u.closest('#v85bTui .g');
          if(gr) return gr;
        }
        return null;
      },
      onDrop(it, dropEl){
        if(dropEl.classList.contains('dock-o')){
          const j = +dropEl.dataset.dock;
          if(it.type === 'bag') v85bGan(it.id, j);
          else if(it.type === 'dock') v85bDoiCho(it.i, j);
          const nd = t.querySelector(`.dock-o[data-dock="${j}"]`);
          v85bPulse(nd);
        } else if(dropEl.classList.contains('g') && it.type === 'dock'){
          v85bBoThanh(it.i);
        }
      }
    });
  }
  t.style.display = 'grid';
  t.classList.add('v85b-anim');
  void t.offsetWidth;
  t.classList.add('on');
  setTimeout(() => { if(V85B.tui) V85B.tui.classList.remove('v85b-anim'); }, 270);
  v85bTui();
}
function v85bDong(){
  v85bDongTip();
  if(V85B.tui){
    V85B.tui.classList.remove('on');
    setTimeout(() => { if(V85B.tui && !V85B.tui.classList.contains('on')) V85B.tui.style.display = 'none'; }, 262);
  }
  V85B.chon = null;
}
function v85bSapXep(ids){
  const m = V85B.sap || 'mac-dinh';
  if(m === 'mac-dinh') return ids;
  return ids.slice().sort((a, b) => {
    const da = v85bMeta(a), db = v85bMeta(b);
    if(m === 'ten') return (da.ten || a).localeCompare(db.ten || b, 'vi');
    if(m === 'so-luong') return v85bCo(b) - v85bCo(a);
    if(m === 'gia') return (db.gia || 0) - (da.gia || 0) || (da.ten || a).localeCompare(db.ten || b, 'vi');
    if(m === 'dung-cu') return ((db.dc ? 1 : 0) - (da.dc ? 1 : 0)) || (da.ten || a).localeCompare(db.ten || b, 'vi');
    return 0;
  });
}
function v85bTui(){
  const t = V85B.tui;
  if(!t) return;
  if(V85B.ve.tui){ try { V85B.ve.tui(t, V85B.ngan); return; } catch(e){ console.warn('v85u tui', e); } }
  const s = v85bS();
  if(V85B.chon && v85bCo(V85B.chon) <= 0) V85B.chon = null;
  const rawIds = Object.keys((PROF && PROF.bag) || {}).filter(id => v85bCo(id) > 0 && v85bMeta(id).ngan === V85B.ngan);
  const ids = v85bSapXep(rawIds);
  const c = V85B.chon ? v85bMeta(V85B.chon) : null;
  const sapLabel = (V85B_SAP.find(x => x[0] === V85B.sap) || V85B_SAP[0])[1];
  const thanhHtml = s ? `<div class="dock"><div class="dock-hd"><span>Thanh công cụ (kéo thả để sắp xếp · giữ để xem)</span></div><div class="dock-row">${s.thanh.map((id, i) => {
    const co = id ? v85bCo(id) : 0, dm = id ? v85bMeta(id) : null;
    return `<button type="button" class="dock-o${i === s.cam ? ' on' : ''}" data-dock="${i}" aria-label="Ô ${i + 1}${dm ? ': ' + v85bEsc(dm.ten) : ' trống'}"><kbd>${i + 1}</kbd>${id && co > 0 ? v85bHinh(id, 28) : '<span style="opacity:.35">+</span>'}${id && co > 1 ? '<small>' + v85bDemDep(co) + '</small>' : ''}</button>`;
  }).join('')}</div></div>` : '';
  t.innerHTML = `<div class="k" role="dialog" aria-label="Túi đồ"><div class="h"><span>🎒 Túi đồ</span><div class="h-act"><button type="button" class="sap-btn" data-sap="1" aria-label="Đổi kiểu sắp xếp">⇅ ${v85bEsc(sapLabel)}</button><button type="button" class="x" data-x="1" aria-label="Đóng">✕</button></div></div>
    <div class="tab">${V85B_NGAN.map(n => `<button type="button" data-ng="${n[0]}" class="${n[0] === V85B.ngan ? 'on' : ''}">${n[1]} ${n[2]}</button>`).join('')}</div>
    <div class="g">${ids.length ? ids.map(id => { const d = v85bMeta(id), sl = v85bCo(id); return `<button type="button" class="o${V85B.chon === id ? ' on' : ''}" data-chon="${v85bEsc(id)}" aria-label="${v85bEsc(d.ten)} ×${sl}">${v85bHinh(id, 34)}<b>${v85bEsc(d.ten)}</b><span class="cnt">×${v85bDemDep(sl)}</span></button>`; }).join('') : '<p style="grid-column:1/-1;margin:8px 4px">Ngăn này còn trống.</p>'}</div>
    ${c ? `<div class="ct"><b style="width:100%">${c.ic || '📦'} ${v85bEsc(c.ten)} (×${v85bCo(c.id).toLocaleString('vi')})${c.dc ? ' · bậc ' + V85B_BACTEN[v85bBac(c.id) - 1] : ''}${c.gia ? ' · bán $' + c.gia : ''}</b>
      <div class="mota">${v85bEsc(v85bMoTa(c))}</div>
      ${[0, 1, 2, 3, 4].map(i => `<button type="button" class="x" data-gan="${i}">Để ô ${i + 1}</button>`).join('')}
      ${c.dc && v85bBac(c.id) < 3 ? `<button type="button" class="x" data-nang="1">Nâng bậc ($${v85bGiaNang(c.id)})</button>` : ''}${c.an ? `<button type="button" class="x" data-an="1">Ăn (+${c.an})</button>` : ''}</div>` : ''}
    ${thanhHtml}</div>`;
}

// ---------- dụng cụ trên tay (đúng hướng nhân vật + hoạt ảnh tay) ----------
function v85bVeTayMacDinh(id, tier){
  const cols = ['#8d6e4a', '#d4783c', '#ffd23f'], col = cols[(tier || 1) - 1] || '#8d6e4a';
  ctx.fillStyle = '#5a3a1e';
  if(id === 'cuoc'){ ctx.fillRect(0, -10, 2, 12); ctx.fillStyle = col; ctx.fillRect(0, -11, 7, 3); }
  else if(id === 'binh-tuoi'){ ctx.fillStyle = col; ctx.fillRect(-1, -7, 7, 6); ctx.fillRect(6, -9, 3, 2); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(8, -10, 2, 2); }
  else if(id === 'can-cau'){ ctx.save(); ctx.rotate(-.35); ctx.fillStyle = col; ctx.fillRect(0, -14, 2, 16); ctx.strokeStyle = '#e0f7fa'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(2, -14); ctx.lineTo(5, -4); ctx.stroke(); ctx.restore(); }
  else if(id === 'liem'){ ctx.fillRect(0, -7, 2, 8); ctx.fillStyle = col; ctx.fillRect(1, -10, 5, 2); ctx.fillRect(5, -8, 2, 3); }
  else if(id === 'xeng'){ ctx.fillRect(0, -11, 2, 11); ctx.fillStyle = col; ctx.fillRect(-1, -3, 4, 5); }
  else if(id === 'keo-cat-canh'){ ctx.fillStyle = col; ctx.fillRect(0, -7, 6, 2); ctx.fillRect(1, -9, 5, 2); }
  else if(id === 'vot-ca'){ ctx.fillRect(0, -11, 2, 12); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(-1, -15, 6, 5); }
  else if(id === 'gio-ca'){ ctx.fillStyle = col; ctx.fillRect(-1, -6, 6, 6); ctx.fillStyle = '#4a2f14'; ctx.fillRect(0, -8, 4, 2); }
  else if(id === 'choi-quet'){ ctx.fillRect(0, -12, 2, 10); ctx.fillStyle = col; ctx.fillRect(-2, -3, 6, 4); }
  else if(id === 'luoc-chai-long'){ ctx.fillStyle = col; ctx.fillRect(0, -8, 5, 3); ctx.fillRect(1, -5, 1, 2); ctx.fillRect(3, -5, 1, 2); }
  else { ctx.fillStyle = col; ctx.fillRect(0, -8, 5, 5); }
}
const v85bDB0 = drawBody;
drawBody = function(a, swim){
  const r = v85bDB0.apply(this, arguments);
  if(typeof PLAYER !== 'undefined' && a === PLAYER && !swim && !(typeof V85E === 'object' && V85E.cur && V85E.cur.q.k !== 'lam')){
    if(typeof V79K === 'object' && ((V79K.mode === 'swing' && !V79K.inSeat) || (V79K.mode === 'ladder' && !V79K.inTree))) return r;
    const id = v85bCamGoc(), d = id && V85B.do[id];
    if(d){
      const dir = a.dir > 0 ? 1 : -1;
      const ph = a.moving ? Math.floor(a.walk*1.5) % 6 : 0;
      const by = a.moving && (ph === 1 || ph === 4) ? -1 : 0;
      const aw = a.moving ? [1, 1, 0, -1, -1, 0][ph] : 0;
      const z = typeof v79kZ === 'function' ? v79kZ() : 0;
      const lam = typeof V85E === 'object' && V85E.cur && V85E.cur.lam;
      const hx = dir*(d.dc ? 7 : 8), hy = -14 + by - (dir > 0 ? aw : -aw) - z;
      if(d.dc){
        const A = typeof V83F === 'object' && V83F.at && V83F.at['v85-dungcu'];
        const im = typeof V83F === 'object' && V83F.img && V83F.img['v85-dungcu'];
        const q = A && A.spr[v85bCam()];
        ctx.save();
        ctx.translate(hx, hy);
        if(dir < 0) ctx.scale(-1, 1);
        if(lam) ctx.rotate(.35);
        if(q && im){
          const sc = Math.min(1, 16/Math.max(q[2], q[3])), ys = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(im, q[0], q[1], q[2], q[3], 0, -q[3]*sc*.75, q[2]*sc, q[3]*sc);
          ctx.imageSmoothingEnabled = ys;
        } else {
          v85bVeTayMacDinh(id, v85bBac(id));
        }
        ctx.restore();
      } else if(id === 'rubik-3x3' && typeof miniCube === 'function'){
        miniCube(dir > 0 ? 8 : -14, hy - 6, 2.2);
      }
    }
  }
  return r;
};

// ---------- phím ----------
function v85bGameKeyConflict(code){
  if(typeof KEYMAP === 'object' && KEYMAP && KEYMAP[code]) return true;
  if(typeof SETTINGS === 'object' && SETTINGS && SETTINGS.keys){
    const ks = SETTINGS.keys;
    for(const k in ks) if(ks[k] === code) return true;
  }
  return false;
}
function v85bKey(e){
  if(!V85B.on) return;
  const tg = e.target && e.target.tagName;
  if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (e.target && e.target.isContentEditable) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if(V85B.tui && V85B.tui.classList.contains('on')){
    if(e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyB'){
      e.preventDefault(); e.stopImmediatePropagation();
      v85bDong();
      return;
    }
    if(e.code === 'Space' || e.code.startsWith('Arrow') || /^Key[A-Z]$/.test(e.code) || /^Digit[0-9]$/.test(e.code)){
      if(e.code === 'Space' && tg === 'BUTTON') return;
      e.stopImmediatePropagation();
    }
    return;
  }
  if(V85B.tip && e.code === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); v85bDongTip(); return; }
  if(typeof v79kWorld === 'function' && !v79kWorld()) return;
  if(!v85bS()) return;
  if(v85bGameKeyConflict(e.code)) return;
  if(/^Digit[1-5]$/.test(e.code)){
    e.preventDefault(); e.stopImmediatePropagation();
    v85bChon(+e.code.slice(5) - 1);
  }
  else if(e.code === 'KeyQ'){
    const s = v85bS();
    if(s){ e.preventDefault(); e.stopImmediatePropagation(); v85bChon(s.cam + 1); }
  }
  else if(e.code === 'KeyI' || e.code === 'KeyB'){
    e.preventDefault(); e.stopImmediatePropagation();
    v85bMo();
  }
}

function v85bInit(){
  if(/[?&]nov85b/.test(location.search)){ V85B.on = false; return; }
  window.addEventListener('keydown', v85bKey, true);
  window.addEventListener('pointerdown', e => {
    if(V85B.tip && !e.target.closest('#v85bTip') && Date.now() > V85B._holdSkip) v85bDongTip();
  });
  window.addEventListener('pagehide', () => { if(v85bT) v85bLuuNgay(); });
  window.addEventListener('beforeunload', () => { if(v85bT) v85bLuuNgay(); });
  // đồng bộ khi chợ / cửa hàng gọi bagAdd trực tiếp
  if(typeof bagAdd === 'function' && !bagAdd._v85b){
    const ba0 = bagAdd;
    const w = function(k, n){
      const r = ba0.apply(this, arguments);
      if(!V85B._inThem){
        v85bVe();
        if(V85B.tui && V85B.tui.classList.contains('on')) v85bTui();
        try { window.dispatchEvent(new CustomEvent('v85:tui')); } catch(e){}
      }
      return r;
    };
    w._v85b = true;
    bagAdd = w;
  }
  // nạp ảnh dụng cụ + tư thế khi atlas có (v83f chỉ nạp ảnh của khu có đặt vật)
  const t = setInterval(() => {
    if(typeof V83F !== 'object' || !V83F.at) return;
    clearInterval(t);
    ['v85-dungcu', 'v85-tuthe', 'v85-cay', 'v85-vatnuoi'].forEach(k => {
      if(V83F.at[k] && !V83F.img[k]){
        const im = new Image();
        im.onload = () => { V83F.img[k] = im; v85bVe(); };
        im.src = V83F.dir + k + '.png';
      }
    });
  }, 686);
  // tránh thanh 5 ô che #toast trên điện thoại (kể cả khi toast hiện trước hoặc v75u dời vị trí sau)
  function v85bNeToast(){
    const t = document.getElementById('toast'), b = V85B.el;
    if(!t) return;
    if(!b || b.style.display === 'none' || !document.body.classList.contains('v32phone') || t.hidden || !t.textContent){
      if(t.dataset.v85bLift){ t.style.marginTop = ''; delete t.dataset.v85bLift; }
      return;
    }
    const br = b.getBoundingClientRect(), tr = t.getBoundingClientRect();
    if(tr.width <= 0 || br.width <= 0) return;
    const curLift = parseFloat(t.style.marginTop || 0);
    const natBottom = tr.bottom - curLift, natTop = tr.top - curLift;
    if(tr.right > br.left - 4 && tr.left < br.right + 4 && natBottom > br.top - 6 && natTop < br.bottom + 4){
      const need = -Math.ceil(natBottom - br.top + 8) + 'px';
      if(t.style.marginTop !== need){ t.style.marginTop = need; t.dataset.v85bLift = '1'; }
    } else if(t.dataset.v85bLift){
      t.style.marginTop = ''; delete t.dataset.v85bLift;
    }
  }
  if(typeof toast === 'function' && !toast._v85b){
    const t0 = toast;
    const tw = function(){
      const r = t0.apply(this, arguments);
      requestAnimationFrame(v85bNeToast);
      return r;
    };
    tw._v85b = true;
    toast = tw;
  }
  // hiện thanh khi đã vào game (có hồ sơ), ẩn khi ở màn hình đầu
  setInterval(() => {
    const ok = typeof PROF !== 'undefined' && PROF && typeof PLAYER !== 'undefined' && PLAYER;
    if(ok && !V85B.el) v85bVe();
    const vis = !!(ok && (typeof v79kWorld !== 'function' || v79kWorld()));
    if(V85B.el) V85B.el.style.display = vis ? '' : 'none';
    v85bNeToast();
  }, 424);
}
if(typeof v83fInit === 'function'){
  const v85bPrev = v83fInit;
  v83fInit = function(){
    const r = v85bPrev.apply(this, arguments);
    try { v85bInit(); } catch(e){ console.warn('v85b', e); }
    return r;
  };
}
