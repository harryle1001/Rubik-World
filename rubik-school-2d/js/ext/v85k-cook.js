// ================= v85k · NẤU ĂN TỪ ĐỒ TỰ TRỒNG + CHỢ NÔNG SẢN (A12) =================
// Nối túi đồ (v85b) + nông trại (v85f) + câu cá (v85s/v45/v53s) + mini game nấu ăn 5 bước (v52l-cook.js) + điểm E (v85e).
// - Chợ nông sản: mua hạt giống, cây con, thức ăn gia súc, mồi câu (giá theo φ); bán nông sản, cá, trứng sữa, món ăn (giá `gia` trong v85b).
// - Nấu ăn: 13 công thức Việt quen thuộc lấy nguyên liệu từ PROF.bag → món ăn vào túi (`ngan:"nau"`, `an` > 0), ăn được hoặc bán.
// - Điểm E `kieu:"lam"` tại: chợ quê (`market`), chợ sẵn có (`pstreet`), bếp nhà riêng (`houses` + mRoom), khu picnic (`picnic`), chợ đêm (`cho-dem` + `pstreet`).
// Tắt nhanh qua ?nov85k.

const V85K_PHI = 1.61803;
const V85K = {
  on: true,
  mode: false,
  where: 'home',
  usedBag: [],
  el: null,
  tab: 'cook',      // cook | dishes
  choTab: 'buy',    // buy | sell
  choCat: 'all',    // all | hat | cay | vat
  lastHook: false
};

// ---------- 1. Nguyên liệu ánh xạ sang túi đồ v85b + bảng V52L_ING ----------
// Mỗi mục: {ten, ic, gia, sh, c1, c2, grp, ids, fish?}
const V85K_ING = {
  'vk-rau':      {ten:'Rau xanh',     ic:'🥬', gia:5,  sh:'leaf',  c1:'#43a047', c2:'#a5d6a7', grp:'veg',     ids:['cai-xanh-sp', 'xa-lach-sp']},
  'vk-hanh':     {ten:'Hành lá',      ic:'🌿', gia:3,  sh:'leaf',  c1:'#66bb6a', c2:'#c8e6c9', grp:'veg',     ids:['hanh-la-sp']},
  'vk-nam':      {ten:'Nấm rơm',      ic:'🍄', gia:5,  sh:'round', c1:'#d7ccc8', c2:'#8d6e63', grp:'veg',     ids:['nam-rom-sp', 'nam-truffle']},
  'vk-cachua':   {ten:'Cà chua',      ic:'🍅', gia:8,  sh:'round', c1:'#e53935', c2:'#43a047', grp:'veg',     ids:['ca-chua-sp']},
  'vk-carot':    {ten:'Cà rốt',       ic:'🥕', gia:6,  sh:'long',  c1:'#fb8c00', c2:'#43a047', grp:'veg',     ids:['ca-rot-sp']},
  'vk-dualeo':   {ten:'Dưa leo',      ic:'🥒', gia:7,  sh:'long',  c1:'#2e7d32', c2:'#a5d6a7', grp:'veg',     ids:['dua-leo-sp']},
  'vk-ot':       {ten:'Ớt tươi',      ic:'🌶️', gia:6,  sh:'long',  c1:'#d32f2f', c2:'#388e3c', grp:'veg',     ids:['ot-sp']},
  'vk-dauphong': {ten:'Đậu phộng',    ic:'🥜', gia:8,  sh:'bean',  c1:'#d7a86e', c2:'#f5deb3', grp:'protein', ids:['dau-phong-sp']},
  'vk-ngo':      {ten:'Ngô ngọt',     ic:'🌽', gia:13, sh:'corn',  c1:'#fdd835', c2:'#7cb342', grp:'veg',     ids:['ngo-sp']},
  'vk-lua':      {ten:'Gạo lúa mới',  ic:'🌾', gia:9,  sh:'sack',  c1:'#f4f1e6', c2:'#c9b98a', grp:'grain',   ids:['lua-sp']},
  'vk-khoaitay': {ten:'Khoai tây',    ic:'🥔', gia:7,  sh:'round', c1:'#c89d66', c2:'#8d6e63', grp:'veg',     ids:['khoai-tay-sp']},
  'vk-khoailang':{ten:'Khoai lang',   ic:'🍠', gia:10, sh:'long',  c1:'#ad476e', c2:'#f7c86a', grp:'veg',     ids:['khoai-lang-sp']},
  'vk-bingo':    {ten:'Bí ngô',       ic:'🎃', gia:42, sh:'round', c1:'#ef6c00', c2:'#558b2f', grp:'veg',     ids:['bi-ngo-sp']},
  'vk-sen':      {ten:'Hoa sen',      ic:'🪷', gia:26, sh:'leaf',  c1:'#f48fb1', c2:'#f8bbd0', grp:'fruit',   ids:['hoa-sen-sp']},
  'vk-xoai':     {ten:'Xoài chín',    ic:'🥭', gia:16, sh:'round', c1:'#ffb300', c2:'#e65100', grp:'fruit',   ids:['xoai-sp']},
  'vk-chuoi':    {ten:'Chuối chín',   ic:'🍌', gia:6,  sh:'long',  c1:'#fdd835', c2:'#8d6e63', grp:'fruit',   ids:['chuoi-sp']},
  'vk-cam':      {ten:'Cam tươi',     ic:'🍊', gia:11, sh:'round', c1:'#fb8c00', c2:'#388e3c', grp:'fruit',   ids:['cam-sp']},
  'vk-chanh':    {ten:'Chanh tươi',   ic:'🍋', gia:5,  sh:'round', c1:'#cddc39', c2:'#558b2f', grp:'fruit',   ids:['chanh-sp']},
  'vk-trung':    {ten:'Trứng tươi',   ic:'🥚', gia:5,  sh:'egg',   c1:'#fff8e7', c2:'#f3d9a4', grp:'protein', ids:['trung-ga', 'trung-vit']},
  'vk-sua':      {ten:'Sữa tươi',     ic:'🥛', gia:11, sh:'coco',  c1:'#ffffff', c2:'#cfd8dc', grp:'dairy',   ids:['sua-bo', 'sua-de']},
  'vk-matong':   {ten:'Mật ong',      ic:'🍯', gia:26, sh:'coco',  c1:'#ffb300', c2:'#fff3cd', grp:'other',   ids:['hu-mat']},
  'vk-ca':       {ten:'Cá tươi',      ic:'🐟', gia:8,  sh:'fish',  c1:'#78909c', c2:'#cfd8dc', grp:'protein', ids:['ca-tuoi'], fish:true}
};

// ---------- 2. 13 công thức Việt quen thuộc ----------
const V85K_REC = [
  {id:'vk-canhrau',    vi:'Canh rau nấm',           em:'🥣', o:'🇻🇳', ing:['vk-rau', 'vk-hanh', 'vk-nam'],               cook:'boil',  no:26, gia:21,  v:'bowl',  c:['#8bc34a', '#558b2f', '#fff8e7'], mota:'Canh rau thanh mát cùng nấm rơm ngọt dịu.'},
  {id:'vk-trungchien', vi:'Trứng chiên hành',       em:'🍳', o:'🇻🇳', ing:['vk-trung', 'vk-hanh'],                       cook:'fry',   no:26, gia:13,  v:'egg',   c:['#fff8e7', '#ffc107', '#7cb342'], mota:'Trứng vàng ươm thơm mùi hành lá.'},
  {id:'vk-cakho',      vi:'Cá kho tộ',              em:'🍲', o:'🇻🇳', ing:['vk-ca', 'vk-hanh', 'vk-ot'],                 cook:'boil',  no:42, gia:26,  v:'bowl',  c:['#c87d32', '#8d4916', '#e53935'], mota:'Cá kho đậm đà thơm nồng tiêu ớt.'},
  {id:'vk-sinhtoxoai', vi:'Sinh tố xoài',           em:'🥤', o:'🇻🇳', ing:['vk-xoai', 'vk-sua'],                         cook:'mix',   no:26, gia:42,  v:'glass', c:['#ffb300', '#ffe082', '#ffffff'], mota:'Xoài chín xay mịn cùng sữa tươi mát lạnh.'},
  {id:'vk-canhchua',   vi:'Canh chua cá',           em:'🍲', o:'🇻🇳', ing:['vk-ca', 'vk-cachua', 'vk-rau'],              cook:'boil',  no:42, gia:34,  v:'bowl',  c:['#ffcc80', '#e53935', '#43a047'], mota:'Nồi canh chua thanh vị cà chua và rau xanh.'},
  {id:'vk-comchien',   vi:'Cơm chiên trứng',        em:'🍚', o:'🇻🇳', ing:['vk-lua', 'vk-trung', 'vk-carot', 'vk-hanh'], cook:'fry',   no:42, gia:37,  v:'plate', c:['#f6d77a', '#ff8a2b', '#7cb342'], mota:'Hạt cơm tơi vàng, đủ sắc màu rau củ.'},
  {id:'vk-nomdualeo',  vi:'Nộm dưa leo đậu phộng',  em:'🥗', o:'🇻🇳', ing:['vk-dualeo', 'vk-carot', 'vk-dauphong', 'vk-chanh'], cook:'mix', no:26, gia:42, v:'bowl', c:['#66bb6a', '#ff8a2b', '#d7ccc8'], mota:'Giòn mát vị chanh, bùi béo đậu phộng rang.'},
  {id:'vk-chengo',     vi:'Chè ngô mật ong',        em:'🍧', o:'🇻🇳', ing:['vk-ngo', 'vk-sua', 'vk-matong'],             cook:'boil',  no:34, gia:81,  v:'glass', c:['#fdd835', '#fff8e7', '#ffb300'], mota:'Ngô nếp dẻo ngọt quyện sữa và mật ong rừng.'},
  {id:'vk-bapnuong',   vi:'Bắp nướng mỡ hành',      em:'🌽', o:'🇻🇳', ing:['vk-ngo', 'vk-hanh', 'vk-matong'],            cook:'grill', no:34, gia:68,  v:'plate', c:['#fdd835', '#7cb342', '#ffb300'], mota:'Bắp nướng thơm lừng trên bếp than hồng.'},
  {id:'vk-khoainuong', vi:'Khoai lang nướng',       em:'🍠', o:'🇻🇳', ing:['vk-khoailang', 'vk-sua', 'vk-dauphong'],     cook:'bake',  no:34, gia:47,  v:'half',  c:['#b05478', '#f7c86a', '#fff8e7'], mota:'Khoai lang dẻo thơm nóng hổi ngày gió mát.'},
  {id:'vk-supbingo',   vi:'Súp bí ngô kem sữa',     em:'🎃', o:'🇻🇳', ing:['vk-bingo', 'vk-sua', 'vk-khoaitay'],         cook:'boil',  no:42, gia:97,  v:'bowl',  c:['#ff8a2b', '#fff8e7', '#ffd23f'], mota:'Súp bí ngô sánh mịn ấm bụng.'},
  {id:'vk-chuoichien', vi:'Chuối chiên mật ong',    em:'🍌', o:'🇻🇳', ing:['vk-chuoi', 'vk-lua', 'vk-matong'],           cook:'fry',   no:26, gia:66,  v:'half',  c:['#f2c14e', '#fdd835', '#ffb300'], mota:'Lớp vỏ giòn rụm bọc chuối chín ngọt lịm.'},
  {id:'vk-trasen',     vi:'Trà sen cam mật',        em:'🍵', o:'🇻🇳', ing:['vk-sen', 'vk-matong', 'vk-cam'],             cook:'boil',  no:21, gia:102, v:'glass', c:['#f8bbd0', '#ffb300', '#ff8a2b'], mota:'Hương sen thoang thoảng giúp tinh thần thư thái.'}
];

const V85K_COOK_LBL = {boil:'🍲 Luộc / Kho', fry:'🍳 Chiên', grill:'♨️ Nướng vỉ', bake:'🔥 Nướng lò', mix:'🥣 Trộn / Xay'};
const V85K_WHERE_NAME = {home:'Bếp nhà tôi', picnic:'Bếp nướng picnic', 'cho-dem':'Bếp chợ đêm', market:'Bếp chợ quê'};

// ---------- 3. Đăng ký danh mục túi đồ v85b & V52L_ING ----------
function v85kRegisterCatalog(){
  if(typeof v85bDo === 'function'){
    if(!V85B.do['ca-tuoi']) v85bDo({id:'ca-tuoi', ten:'Cá tươi', ngan:'cau', ic:'🐟', gia:8});
    V85K_REC.forEach(r => {
      v85bDo({id:'mon-' + r.id, ten:r.vi, ngan:'nau', ic:r.em, gia:r.gia, an:r.no});
    });
  }
  if(typeof V52L_ING === 'object' && V52L_ING){
    for(const k in V85K_ING){
      const m = V85K_ING[k];
      V52L_ING[k] = [m.ten, m.ic, m.gia, m.sh, m.c1, m.c2, m.grp];
    }
  }
}

// ---------- 4. Kiểm tra / lấy / trả nguyên liệu từ túi đồ PROF.bag ----------
function v85kBagCount(id){
  if(typeof v85bCo === 'function') return v85bCo(id);
  return (typeof PROF !== 'undefined' && PROF && PROF.bag && PROF.bag[id]) || 0;
}

function v85kIsFishItem(id){
  const d = typeof V85B === 'object' && V85B.do && V85B.do[id];
  if(!d) return /^ca-/.test(id);
  if(d.dc || id.startsWith('moi-') || id.startsWith('hat-') || id.startsWith('cay-con-') || id.startsWith('mon-')) return false;
  return d.ngan === 'cau' || /^ca-/.test(id);
}

function v85kFindIng(vkKey, usedMap){
  const m = V85K_ING[vkKey]; if(!m) return null;
  const used = usedMap || {};
  for(const id of m.ids){
    const avail = v85kBagCount(id) - (used[id] || 0);
    if(avail > 0) return {id, avail};
  }
  if(m.fish && typeof PROF !== 'undefined' && PROF && PROF.bag){
    for(const id in PROF.bag){
      if(!v85kIsFishItem(id)) continue;
      const avail = v85kBagCount(id) - (used[id] || 0);
      if(avail > 0) return {id, avail};
    }
  }
  return null;
}

function v85kCountForIng(vkKey){
  const m = V85K_ING[vkKey]; if(!m) return 0;
  let total = 0; const seen = {};
  for(const id of m.ids){ seen[id] = 1; total += v85kBagCount(id); }
  if(m.fish && typeof PROF !== 'undefined' && PROF && PROF.bag){
    for(const id in PROF.bag){ if(!seen[id] && v85kIsFishItem(id)) total += v85kBagCount(id); }
  }
  return total;
}

function v85kMissing(r){
  const used = {}, miss = [];
  for(const k of r.ing){
    const f = v85kFindIng(k, used);
    if(f) used[f.id] = (used[f.id] || 0) + 1;
    else miss.push(k);
  }
  return miss;
}

function v85kRecById(id){ return V85K_REC.find(r => r.id === id) || null; }

// ---------- 5. Nối mini game v52l-cook.js ----------
function v85kHookCook(){
  if(V85K.lastHook) return;
  V85K.lastHook = true;

  if(typeof v52lMissing === 'function'){
    const m0 = v52lMissing;
    v52lMissing = r => (r && r.id && r.id.startsWith('vk-')) ? v85kMissing(r) : m0(r);
  }
  if(typeof v52lAdd === 'function'){
    const a0 = v52lAdd;
    v52lAdd = (k, n) => {
      if(V85K.mode && V85K_ING[k]){
        const qty = n == null ? 1 : n;
        if(qty < 0){
          for(let i = 0; i < -qty; i++){
            const f = v85kFindIng(k);
            if(f && typeof v85bBo === 'function' && v85bBo(f.id, 1)) V85K.usedBag.push(f.id);
          }
        } else if(qty > 0){
          for(let i = 0; i < qty; i++){
            const backId = V85K.usedBag.pop() || V85K_ING[k].ids[0];
            if(typeof v85bThem === 'function') v85bThem(backId, 1, 1);
          }
        }
        return;
      }
      return a0(k, n);
    };
  }

  if(typeof v52lcOpen === 'function'){
    const o0 = v52lcOpen;
    v52lcOpen = function(id, where){
      const rec = typeof id === 'string' && id.startsWith('vk-') ? v85kRecById(id) : null;
      let pushed = false;
      if(rec){
        v85kRegisterCatalog();
        V85K.mode = true;
        V85K.where = where || 'home';
        V85K.usedBag = [];
        if(typeof V52L_REC !== 'undefined' && Array.isArray(V52L_REC) && !V52L_REC.includes(rec)){
          V52L_REC.push(rec);
          pushed = true;
        }
      } else {
        V85K.mode = false;
      }
      let ok = false;
      try {
        ok = o0.apply(this, arguments);
      } finally {
        if(pushed) V52L_REC.pop();
      }
      if(!ok && rec) V85K.mode = false;
      if(ok && rec && typeof V52LC === 'object' && V52LC.el){
        const ag = V52LC.el.querySelector('.again');
        if(ag) ag.textContent = '🔄 Nấu lại';
        v85kPatchEndButtons(V52LC.el);
      }
      return ok;
    };
  }

  if(typeof v52lcClose === 'function'){
    const c0 = v52lcClose;
    v52lcClose = function(finished){
      const wasVk = V85K.mode;
      const r = c0.apply(this, arguments);
      if(wasVk && !finished){
        V85K.mode = false;
        V85K.usedBag = [];
      }
      return r;
    };
  }

  if(typeof v52lcFinish === 'function'){
    const f0 = v52lcFinish;
    v52lcFinish = function(){
      const r = f0.apply(this, arguments);
      if(V85K.mode && typeof V52LC === 'object' && V52LC.r && V52LC.r.id.startsWith('vk-')){
        const rec = V52LC.r;
        const S = typeof v52lS === 'function' ? v52lS() : null;
        if(S && S.dish && S.dish[rec.id] > 0){
          S.dish[rec.id]--;
          if(!S.dish[rec.id]) delete S.dish[rec.id];
        }
        V85K.usedBag = [];
        if(typeof v85bThem === 'function') v85bThem('mon-' + rec.id, 1, 1);
        if(V52LC.el){
          const ag = V52LC.el.querySelector('.again');
          if(ag) ag.textContent = '🔄 Nấu lại';
          const info = V52LC.el.querySelector('.info');
          if(info) info.textContent += ` · Đã vào Túi đồ (Bán $${rec.gia})`;
          v85kPatchEndButtons(V52LC.el);
        }
        try { window.dispatchEvent(new CustomEvent('v85:cook', {detail:{id:rec.id, bagId:'mon-' + rec.id}})); } catch(e){}
      }
      return r;
    };
  }

  // Ăn món từ Túi đồ (v85b) → hồi no bụng & cập nhật thanh cơm v52l
  window.addEventListener('v85:an', e => {
    const an = (e && e.detail && e.detail.an) || 0;
    if(!an || typeof v52lS !== 'function') return;
    const S = v52lS();
    S.hun = Math.min(100, (S.hun || 0) + an);
    try { if(typeof v52lSnd === 'function') v52lSnd('eat'); } catch(er){}
    try { if(typeof V52L === 'object'){ V52L.hudOn = null; v52lHud(); } } catch(er){}
    try { if(typeof saveProfile === 'function') saveProfile(); } catch(er){}
  });

  // Nối câu cá ao (v45-pond) → thêm cá tươi vào túi đồ để nấu & bán ngay
  if(typeof v45pCaught === 'function'){
    const pc0 = v45pCaught;
    v45pCaught = function(s){
      const r = pc0.apply(this, arguments);
      try {
        if(typeof PROF !== 'undefined' && PROF && typeof v85bThem === 'function'){
          v85bThem('ca-tuoi', 1, 1);
          toast('🐟 +1 Cá tươi vào Túi đồ (nấu ăn hoặc bán ở chợ)!');
        }
      } catch(e){}
      return r;
    };
  }
}

function v85kPatchEndButtons(E){
  if(!E || E.dataset.v85kPatched) return;
  E.dataset.v85kPatched = '1';
  const eatBtn = E.querySelector('.eat');
  const giveBtn = E.querySelector('.give');
  const keepBtn = E.querySelector('.keep');
  const againBtn = E.querySelector('.again');

  const eat0 = eatBtn.onclick;
  eatBtn.onclick = () => {
    if(!V85K.mode || !V52LC.r || !V52LC.r.id.startsWith('vk-')) return eat0 && eat0();
    const r = V52LC.r;
    if(typeof v85bBo === 'function') v85bBo('mon-' + r.id, 1);
    V85K.mode = false;
    v52lcClose(true);
    const veg = r.ing.some(k => /veg|fruit/.test((V52L_ING[k] && V52L_ING[k][6]) || ''));
    if(typeof v52lEat === 'function') v52lEat({name:r.vi, em:r.em, no:r.no, veg});
  };

  const keep0 = keepBtn.onclick;
  keepBtn.onclick = () => {
    if(!V85K.mode || !V52LC.r || !V52LC.r.id.startsWith('vk-')) return keep0 && keep0();
    const r = V52LC.r;
    V85K.mode = false;
    v52lcClose(true);
    try { toast(`🧺 Đã cất ${r.vi} vào Túi đồ (ngăn Nấu ăn). Có thể ăn hoặc bán ở chợ $${r.gia}!`); } catch(e){}
  };

  const give0 = giveBtn.onclick;
  giveBtn.onclick = () => {
    if(!V85K.mode || !V52LC.r || !V52LC.r.id.startsWith('vk-')) return give0 && give0();
    const r = V52LC.r, w = V85K.where || 'home', S = v52lS();
    if(typeof V52L_REC !== 'undefined' && Array.isArray(V52L_REC) && !V52L_REC.includes(r)) V52L_REC.push(r);
    if(typeof v85bBo === 'function' && v85bBo('mon-' + r.id, 1)){
      S.dish[r.id] = (S.dish[r.id] || 0) + 1;
    }
    V85K.mode = false;
    v52lcClose(true);
    V52L.give = r.id;
    v52lPanel(w === 'market' || w === 'cho-dem' || w === 'picnic' ? 'home' : w, 'give');
  };

  const again0 = againBtn.onclick;
  againBtn.onclick = () => {
    if(!V85K.mode || !V52LC.r || !V52LC.r.id.startsWith('vk-')) return again0 && again0();
    const r = V52LC.r, w = V85K.where || 'home';
    V85K.mode = false;
    v52lcClose(true);
    if(v85kMissing(r).length) v85kMoBep(w);
    else v52lcOpen(r.id, w);
  };
}

// ---------- 6. Chợ nông sản: danh sách mua & bán ----------
function v85kBuyList(){
  const list = [];
  if(typeof V85F_CAY === 'object'){
    for(const k in V85F_CAY){
      const c = V85F_CAY[k];
      list.push({
        id:'hat-' + k, cat:'hat', ten:'Hạt ' + c.ten.toLowerCase(), ic:c.ic || '🌱',
        giaMua:c.hat, giaBan:c.gia, ngay:c.ngay,
        mua:c.mua ? c.mua.map(m => ({xuan:'Xuân', ha:'Hạ', thu:'Thu', dong:'Đông'})[m]).join(', ') : 'Mọi mùa',
        sl:c.sl || 1, bulk:5
      });
    }
  }
  if(typeof V85F_QUA === 'object'){
    for(const k in V85F_QUA){
      const q = V85F_QUA[k], id = 'cay-con-' + k, d = (typeof V85B === 'object' && V85B.do[id]) || {};
      const giaMua = d.gia || Math.round((q.gia || 10)*V85K_PHI*V85K_PHI);
      list.push({
        id, cat:'cay', ten:'Cây con ' + q.ten.toLowerCase(), ic:q.ic || '🌳',
        giaMua, giaBan:q.gia || 10, ngay:q.lon || 3,
        mua:q.mua ? q.mua.map(m => ({xuan:'Xuân', ha:'Hạ', thu:'Thu', dong:'Đông'})[m]).join(', ') : 'Mọi mùa',
        sl:q.sl || 3, bulk:0
      });
    }
  }
  const vatTu = ['bao-thuc-an', 'moi-giun', 'moi-tom'];
  vatTu.forEach(id => {
    const d = typeof V85B === 'object' && V85B.do[id];
    if(!d) return;
    const giaMua = Math.max(2, Math.round((d.gia || 2)*V85K_PHI));
    list.push({
      id, cat:'vat', ten:d.ten, ic:d.ic || '📦',
      giaMua, giaBan:0, ngay:0,
      mua:id === 'bao-thuc-an' ? 'Cho vật nuôi ăn mỗi ngày' : 'Mồi câu cá ao, sông, biển',
      sl:1, bulk:5
    });
  });
  return list;
}

function v85kSellable(id, d){
  if(!d || !d.gia || d.gia <= 0 || d.dc) return false;
  if(id.startsWith('hat-') || id.startsWith('cay-con-') || id.startsWith('moi-') || id === 'bao-thuc-an') return false;
  return id.endsWith('-sp') || d.ngan === 'nuoi' || d.ngan === 'cau' || d.ngan === 'nau' || d.ngan === 'trong';
}

function v85kSellList(){
  if(typeof PROF === 'undefined' || !PROF || !PROF.bag) return [];
  const out = [];
  for(const id in PROF.bag){
    const qty = v85kBagCount(id);
    if(qty <= 0) continue;
    const d = typeof V85B === 'object' && V85B.do && V85B.do[id];
    if(!v85kSellable(id, d)) continue;
    out.push({id, ten:d.ten || id, ic:d.ic || '📦', ngan:d.ngan, gia:d.gia, qty});
  }
  const order = {trong:0, nuoi:1, cau:2, nau:3};
  out.sort((a, b) => (order[a.ngan] ?? 9) - (order[b.ngan] ?? 9) || a.ten.localeCompare(b.ten, 'vi'));
  return out;
}

function v85kBuyItem(id, qty, price){
  if(typeof PROF === 'undefined' || !PROF){ try { openLogin(); } catch(e){} return; }
  const cost = price*qty;
  if(PROF.money < cost){ try { toast(`Cần $${cost} để mua ${qty} món này.`); } catch(e){} return; }
  PROF.money -= cost;
  if(typeof v85bThem === 'function') v85bThem(id, qty, 1);
  try {
    if(typeof saveProfile === 'function') saveProfile();
    if(typeof renderProfHud === 'function') renderProfHud();
    if(typeof v52lSnd === 'function') v52lSnd('buy');
    else if(typeof blipSfx === 'function') blipSfx(1046);
  } catch(e){}
  const d = (typeof V85B === 'object' && V85B.do[id]) || {ten:id, ic:'🌱'};
  try { toast(`${d.ic} Mua ${qty} ${d.ten} (-$${cost})`); } catch(e){}
  v85kRender();
}

function v85kSellItem(id, qty){
  if(typeof PROF === 'undefined' || !PROF) return;
  const d = typeof V85B === 'object' && V85B.do[id];
  const have = v85kBagCount(id);
  const n = Math.min(have, qty);
  if(!d || !d.gia || n <= 0) return;
  if(typeof v85bBo === 'function' && !v85bBo(id, n)) return;
  const gain = d.gia*n;
  PROF.money += gain;
  try {
    if(typeof saveProfile === 'function') saveProfile();
    if(typeof renderProfHud === 'function') renderProfHud();
    if(typeof floatText === 'function') floatText(`+$${gain}`, '#ffd23f');
    if(typeof v52lSnd === 'function') v52lSnd('buy');
    else if(typeof blipSfx === 'function') blipSfx(1320);
    window.dispatchEvent(new CustomEvent('v85:ban', {detail:{id, qty:n, money:gain}}));
  } catch(e){}
  try { toast(`💰 Bán ${n} ${d.ten}: +$${gain}`); } catch(e){}
  v85kRender();
}

function v85kSellAll(){
  const list = v85kSellList();
  if(!list.length) return;
  let total = 0, count = 0;
  list.forEach(it => {
    if(typeof v85bBo === 'function' && v85bBo(it.id, it.qty)){
      total += it.gia*it.qty;
      count += it.qty;
    }
  });
  if(!count) return;
  PROF.money += total;
  try {
    if(typeof saveProfile === 'function') saveProfile();
    if(typeof renderProfHud === 'function') renderProfHud();
    if(typeof floatText === 'function') floatText(`+$${total}`, '#ffd23f');
    if(typeof v52lSnd === 'function') v52lSnd('ok');
    window.dispatchEvent(new CustomEvent('v85:ban', {detail:{all:true, qty:count, money:total}}));
  } catch(e){}
  try { toast(`💰 Đã bán hết ${count} món: +$${total}!`); } catch(e){}
  v85kRender();
}

// ---------- 7. Giao diện Chợ & Bếp (tỉ lệ vàng φ, nút ≥ 44px, chữ ≥ 14px) ----------
function v85kCss(){
  if(document.getElementById('v85kCss')) return;
  const st = document.createElement('style');
  st.id = 'v85kCss';
  st.textContent = `
    #v85kM{position:fixed;inset:0;z-index:72;display:none;place-items:center;padding:10px;background:rgba(20,14,8,.58)}
    #v85kM.on{display:grid}
    #v85kM .box{width:min(760px,96vw);max-height:90vh;display:flex;flex-direction:column;border-radius:16px;background:#fff8e6;border:3px solid #6b4a2a;box-shadow:0 10px 32px rgba(20,14,8,.45);font:700 16px/1.5 Nunito,'Be Vietnam Pro',sans-serif;color:#3a2410;overflow:hidden}
    #v85kM .hd{display:flex;align-items:center;justify-content:space-between;gap:8px 10px;padding:10px 16px;background:#f5e5c0;border-bottom:2px solid #d9b983;flex-wrap:wrap}
    #v85kM .hd h2{margin:0;color:#3a2410;text-transform:none;letter-spacing:0;font:800 20px/1.3 Nunito,'Be Vietnam Pro',sans-serif;display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0}
    #v85kM .hd .stat{display:flex;align-items:center;gap:6px;font:800 14px Nunito,sans-serif;flex-wrap:nowrap}
    #v85kM .pill{padding:4px 10px;border-radius:16px;background:#fff;border:1.5px solid #c9a26a;white-space:nowrap}
    #v85kM .x{min-width:44px;min-height:44px;border-radius:10px;border:2px solid #8b5e34;background:#fff;font:800 18px Nunito,sans-serif;color:#3a2410;cursor:pointer}
    #v85kM .tabs{display:flex;gap:6px;flex-wrap:wrap;padding:10px 16px 6px;background:#fff3d6;border-bottom:1.5px solid #e7cf9e}
    #v85kM .tabs button,#v85kM .subtabs button{min-height:44px;padding:6px 14px;border-radius:10px;border:2px solid #c9a26a;background:#fff;font:800 15px Nunito,sans-serif;color:#3a2410;cursor:pointer;transition:background 162ms}
    #v85kM .tabs button.on{background:#ffd23f;border-color:#6b4a2a;color:#3a2410}
    #v85kM .subtabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
    #v85kM .subtabs button{min-height:44px;font-size:14px;padding:4px 12px}
    #v85kM .subtabs button.on{background:#2fbf71;color:#fff;border-color:#1e8449}
    #v85kM .bd{padding:12px 16px 16px;overflow:auto;flex:1;-webkit-overflow-scrolling:touch}
    #v85kM .note{margin:0 0 10px;font:700 14px/1.45 Nunito,sans-serif;color:#6b4a2a}
    #v85kM .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px}
    #v85kM .card{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:#fff;border:2px solid #e2c99a}
    #v85kM .row{display:flex;align-items:center;gap:10px}
    #v85kM .ic{width:52px;height:48px;flex:0 0 52px;display:grid;place-items:center;border-radius:10px;background:#fff3d6;border:1.5px solid #e7cf9e;font-size:28px}
    #v85kM .ic canvas{width:48px;height:40px;image-rendering:pixelated;object-fit:contain}
    #v85kM .tx{flex:1;min-width:0}
    #v85kM .tx b{display:block;font:800 16px/1.25 Nunito,sans-serif;color:#3a2410}
    #v85kM .tx small{display:block;font:700 14px/1.35 Nunito,sans-serif;color:#6b5238;margin-top:2px}
    #v85kM .ings{display:flex;flex-wrap:wrap;gap:6px}
    #v85kM .ing{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:8px;font:700 14px/1.3 Nunito,sans-serif}
    #v85kM .ing.ok{background:#e3f7eb;color:#1b6e3f;border:1px solid #9be3b7}
    #v85kM .ing.no{background:#fdecea;color:#a93226;border:1px solid #f5b7b1}
    #v85kM .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
    #v85kM .btn{min-height:44px;padding:6px 14px;border-radius:10px;border:2px solid #1e8449;background:#2fbf71;color:#fff;font:800 15px Nunito,sans-serif;cursor:pointer;transition:transform 162ms}
    #v85kM .btn.sec{background:#ffd23f;color:#3a2410;border-color:#8b5e34}
    #v85kM .btn.dis{background:#d9d0be;color:#7a6a58;border-color:#bfb39b;cursor:not-allowed}
    #v85kM .sellbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;padding:8px 12px;border-radius:10px;background:#fff3d6;border:1.5px solid #e2c99a}
    @media (max-width:540px){
      #v85kM .grid{grid-template-columns:1fr}
      #v85kM .hd{padding:8px 10px}
      #v85kM .hd h2{font-size:17px;flex:1 1 calc(100% - 54px)}
      #v85kM .hd .stat{width:100%;justify-content:flex-start}
      #v85kM .hd .x{order:-1}
      #v85kM .hd h2{order:-2}
      #v85kM .bd{padding:10px}
    }
    @media (max-height:440px){
      #v85kM .box{max-height:95vh}
      #v85kM .hd{padding:6px 12px}
      #v85kM .tabs{padding:4px 12px}
      #v85kM .note{margin-bottom:6px}
      #v85kM .bd{padding:6px 12px 10px}
    }
  `;
  document.head.appendChild(st);
}

function v85kEnsureModal(){
  v85kCss();
  let m = V85K.el;
  if(m) return m;
  m = V85K.el = document.createElement('div');
  m.id = 'v85kM';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-label', 'Bếp và Chợ nông sản');
  m.innerHTML = '<div class="box"><div class="hd"><h2 id="v85kT"></h2><div class="stat"><span id="v85kStat" style="display:contents"></span></div><button type="button" class="x" data-x="1" aria-label="Đóng">✕</button></div><div class="tabs" id="v85kTabs"></div><div class="bd" id="v85kBd"></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click', e => {
    if(e.target === m){ v85kDong(); return; }
    const b = e.target.closest('button');
    if(!b) return;
    if(b.dataset.x){ v85kDong(); return; }
    if(b.dataset.mode){
      V85K.tab = b.dataset.mode;
      if(V85K.tab === 'buy' || V85K.tab === 'sell') V85K.choTab = V85K.tab;
      V85K.resetScroll = true;
      v85kRender();
    } else if(b.dataset.cat){
      V85K.choCat = b.dataset.cat;
      V85K.resetScroll = true;
      v85kRender();
    } else if(b.dataset.buy){
      v85kBuyItem(b.dataset.buy, +b.dataset.q || 1, +b.dataset.p || 1);
    } else if(b.dataset.sell){
      v85kSellItem(b.dataset.sell, +b.dataset.q || 1);
    } else if(b.dataset.sellall){
      v85kSellAll();
    } else if(b.dataset.cook){
      const id = b.dataset.cook, w = V85K.where || 'home';
      const r = v85kRecById(id);
      if(!r) return;
      if(v85kMissing(r).length){
        try { toast('Thiếu nguyên liệu! Trồng cây, nuôi thú, câu cá hoặc ghé Chợ mua thêm nhé.'); } catch(er){}
        return;
      }
      v85kDong();
      v52lcOpen(id, w);
    } else if(b.dataset.eatdish){
      const id = b.dataset.eatdish, d = typeof V85B === 'object' && V85B.do[id];
      if(!d || !v85bBo(id, 1)) return;
      try {
        toast(`😋 Thưởng thức ${d.ten}! Khoẻ thêm ${d.an} no bụng.`);
        window.dispatchEvent(new CustomEvent('v85:an', {detail:{id, an:d.an}}));
      } catch(er){}
      v85kRender();
    }
  });
  window.addEventListener('keydown', e => {
    if(V85K.el && V85K.el.classList.contains('on') && (e.code === 'Escape' || e.key === 'Escape')){
      e.preventDefault(); e.stopImmediatePropagation(); v85kDong();
    }
  }, true);
  return m;
}

function v85kMoCho(tab){
  if(typeof PROF === 'undefined' || !PROF){ try { openLogin(); } catch(e){} return; }
  v85kRegisterCatalog();
  V85K.choTab = tab === 'sell' ? 'sell' : 'buy';
  V85K.tab = V85K.choTab;
  V85K.where = 'market';
  V85K.resetScroll = true;
  v85kEnsureModal().classList.add('on');
  v85kRender();
}

function v85kMoBep(where){
  if(typeof PROF === 'undefined' || !PROF){ try { openLogin(); } catch(e){} return; }
  v85kRegisterCatalog();
  V85K.where = where || 'home';
  V85K.tab = 'cook';
  V85K.resetScroll = true;
  v85kEnsureModal().classList.add('on');
  v85kRender();
}

function v85kDong(){
  if(V85K.el){ V85K.el.classList.remove('on'); V85K.el.style.removeProperty('z-index'); }
}

function v85kRender(){
  const m = V85K.el; if(!m || !m.classList.contains('on')) return;
  const isCho = V85K.tab === 'buy' || V85K.tab === 'sell';
  const money = typeof PROF !== 'undefined' && PROF ? (PROF.money || 0) : 0;
  const hun = typeof v52lS === 'function' ? Math.round(v52lS().hun || 0) : 100;

  m.querySelector('#v85kT').textContent = isCho
    ? '🌾 Chợ nông sản'
    : ('🍳 ' + (V85K_WHERE_NAME[V85K.where] || 'Bếp nấu ăn'));
  m.querySelector('#v85kStat').innerHTML = `<span class="pill">💵 $${money.toLocaleString('vi')}</span><span class="pill">🍚 No ${hun}%</span>`;

  const tabs = m.querySelector('#v85kTabs');
  if(isCho){
    tabs.innerHTML = `<button type="button" data-mode="buy" class="${V85K.tab === 'buy' ? 'on' : ''}">🛒 Mua hạt & vật tư</button>` +
      `<button type="button" data-mode="sell" class="${V85K.tab === 'sell' ? 'on' : ''}">💰 Bán nông sản, cá & món ăn</button>`;
  } else {
    const dishCnt = V85K_REC.reduce((s, r) => s + v85kBagCount('mon-' + r.id), 0);
    tabs.innerHTML = `<button type="button" data-mode="cook" class="${V85K.tab === 'cook' ? 'on' : ''}">👩‍🍳 Nấu ăn (13 món Việt)</button>` +
      `<button type="button" data-mode="dishes" class="${V85K.tab === 'dishes' ? 'on' : ''}">🍱 Món trong túi (${dishCnt})</button>`;
  }

  const bd = m.querySelector('#v85kBd');
  const prevScroll = bd.scrollTop;
  bd.innerHTML = '';

  if(V85K.tab === 'buy') v85kRenderBuy(bd);
  else if(V85K.tab === 'sell') v85kRenderSell(bd);
  else if(V85K.tab === 'dishes') v85kRenderDishes(bd);
  else v85kRenderCook(bd);
  bd.scrollTop = V85K.resetScroll ? 0 : prevScroll;
  V85K.resetScroll = false;
}

function v85kRenderBuy(bd){
  bd.innerHTML = '<p class="note">🌱 Mua hạt giống, cây con, thức ăn gia súc và mồi câu. Thu hoạch xong mang ra chợ bán hoặc vào bếp nấu ăn nhé!</p>' +
    `<div class="subtabs">${[['all','Tất cả'], ['hat','🌱 Hạt giống'], ['cay','🌳 Cây con'], ['vat','🌽 Thức ăn & Mồi']].map(([k, lb]) => `<button type="button" data-cat="${k}" class="${V85K.choCat === k ? 'on' : ''}">${lb}</button>`).join('')}</div>`;
  const grid = document.createElement('div');
  grid.className = 'grid';
  const items = v85kBuyList().filter(it => V85K.choCat === 'all' || it.cat === V85K.choCat);
  items.forEach(it => {
    const have = v85kBagCount(it.id);
    const imgHtml = typeof v85bHinh === 'function' ? v85bHinh(it.id, 34) : it.ic;
    const info = it.cat === 'vat'
      ? `${it.mua} · Trong túi: ${have}`
      : `${it.mua} · ${it.ngay} ngày · Bán $${it.giaBan}/món · Có: ${have}`;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="row"><div class="ic">${imgHtml}</div><div class="tx"><b>${it.ten}</b><small>${info}</small></div></div>` +
      `<div class="acts">${it.bulk ? `<button type="button" class="btn sec" data-buy="${it.id}" data-q="${it.bulk}" data-p="${it.giaMua}">+${it.bulk} ($${it.giaMua*it.bulk})</button>` : ''}` +
      `<button type="button" class="btn" data-buy="${it.id}" data-q="1" data-p="${it.giaMua}">Mua $${it.giaMua}</button></div>`;
    grid.appendChild(card);
  });
  bd.appendChild(grid);
}

function v85kRenderSell(bd){
  const list = v85kSellList();
  if(!list.length){
    bd.innerHTML = '<p class="note">🧺 Túi đồ chưa có nông sản, trứng sữa, cá hay món ăn nào để bán. Hãy trồng trọt, chăn nuôi, câu cá hoặc nấu ăn rồi ghé lại chợ nhé!</p>';
    return;
  }
  const total = list.reduce((s, it) => s + it.gia*it.qty, 0);
  const bar = document.createElement('div');
  bar.className = 'sellbar';
  bar.innerHTML = `<span>📦 Tổng cộng <b>${list.reduce((s, i) => s + i.qty, 0)}</b> món có thể bán</span>` +
    `<button type="button" class="btn" data-sellall="1">💰 Bán tất cả (+$${total.toLocaleString('vi')})</button>`;
  bd.appendChild(bar);

  const grid = document.createElement('div');
  grid.className = 'grid';
  list.forEach(it => {
    const imgHtml = typeof v85bHinh === 'function' ? v85bHinh(it.id, 34) : it.ic;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="row"><div class="ic">${imgHtml}</div><div class="tx"><b>${it.ten} ×${it.qty}</b><small>Giá bán: $${it.gia}/món</small></div></div>` +
      `<div class="acts">${it.qty > 1 ? `<button type="button" class="btn sec" data-sell="${it.id}" data-q="${it.qty}">Bán hết (+$${it.gia*it.qty})</button>` : ''}` +
      `<button type="button" class="btn" data-sell="${it.id}" data-q="1">Bán 1 (+$${it.gia})</button></div>`;
    grid.appendChild(card);
  });
  bd.appendChild(grid);
}

function v85kRenderCook(bd){
  bd.innerHTML = '<p class="note">👩‍🍳 Chọn món Việt để nấu qua 5 bước (Chọn → Rửa → Thái → Nấu → Bày). Nguyên liệu lấy từ Túi đồ, nấu xong món vào ngăn Nấu ăn (ăn được hoặc bán ở chợ)!</p>';
  const grid = document.createElement('div');
  grid.className = 'grid';
  const sorted = V85K_REC.slice().sort((a, b) => (v85kMissing(a).length ? 1 : 0) - (v85kMissing(b).length ? 1 : 0));
  sorted.forEach(r => {
    const miss = v85kMissing(r), ready = !miss.length;
    const used = {};
    const ingsHtml = r.ing.map(k => {
      const m = V85K_ING[k], f = v85kFindIng(k, used);
      if(f) used[f.id] = (used[f.id] || 0) + 1;
      return `<span class="ing ${f ? 'ok' : 'no'}">${m.ic} ${m.ten} ${f ? '✓' : '✗'}</span>`;
    }).join('');
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="row"><div class="ic" data-spr="1"></div><div class="tx"><b>${r.em} ${r.vi}</b><small>${V85K_COOK_LBL[r.cook] || ''} · +${r.no} no · Bán $${r.gia}</small></div></div>` +
      `<div class="ings">${ingsHtml}</div>` +
      `<div class="acts"><button type="button" class="btn ${ready ? '' : 'dis'}" data-cook="${r.id}">${ready ? '🔥 Nấu món này' : 'Thiếu nguyên liệu'}</button></div>`;
    const icBox = card.querySelector('[data-spr]');
    if(typeof v52lDishSpr === 'function'){
      const sp = v52lDishSpr(r), c = document.createElement('canvas');
      c.width = sp.width; c.height = sp.height; c.getContext('2d').drawImage(sp, 0, 0);
      icBox.appendChild(c);
    } else icBox.textContent = r.em;
    grid.appendChild(card);
  });
  bd.appendChild(grid);
}

function v85kRenderDishes(bd){
  const have = V85K_REC.filter(r => v85kBagCount('mon-' + r.id) > 0);
  if(!have.length){
    bd.innerHTML = '<p class="note">🍱 Bạn chưa có món ăn nào trong ngăn Nấu ăn. Hãy chuyển sang tab Nấu ăn để chế biến nhé!</p>';
    return;
  }
  const grid = document.createElement('div');
  grid.className = 'grid';
  have.forEach(r => {
    const id = 'mon-' + r.id, qty = v85kBagCount(id);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="row"><div class="ic" data-spr="1"></div><div class="tx"><b>${r.em} ${r.vi} ×${qty}</b><small>${r.mota} · +${r.no} no · Bán $${r.gia}</small></div></div>` +
      `<div class="acts"><button type="button" class="btn" data-eatdish="${id}">😋 Ăn (+${r.no} no)</button></div>`;
    const icBox = card.querySelector('[data-spr]');
    if(typeof v52lDishSpr === 'function'){
      const sp = v52lDishSpr(r), c = document.createElement('canvas');
      c.width = sp.width; c.height = sp.height; c.getContext('2d').drawImage(sp, 0, 0);
      icBox.appendChild(c);
    } else icBox.textContent = r.em;
    grid.appendChild(card);
  });
  bd.appendChild(grid);
}

// ---------- 8. Điểm E (v85e) + điểm vẽ nhẹ cho bếp picnic / quầy chợ sẵn có ----------
function v85kPicnicPos(){
  if(typeof v83fZone !== 'function' || typeof v46N !== 'function') return null;
  const z = v83fZone('picnic');
  if(!z) return null;
  return v46N(z, z.o.x + z.o.w*.88, z.o.y + z.o.h*.88);
}

function v85kPstreetPoints(){
  if(typeof V46 === 'undefined' || !V46.ZI || !V46.ZI.pstreet || !V46.ZI.pstreet.n) return null;
  const n = V46.ZI.pstreet.n;
  return {
    cho:[Math.round(n.x0 + 258), Math.round(n.y1 + 172)],
    dem:[Math.round(n.x0 + 710), Math.round(n.y1 + 172)],
    nha:V46.ZI.houses && V46.ZI.houses.n ? [Math.round(V46.ZI.houses.n.x0 - 128), Math.round(V46.ZI.houses.n.y0 + (V46.ZI.houses.n.y1 - V46.ZI.houses.n.y0)/V85K_PHI)] : null
  };
}

function v85kDynamicActs(){
  const out = [];
  const ps = v85kPstreetPoints();
  if(ps){
    if(ps.nha) out.push({x:ps.nha[0], y:ps.nha[1], r:72, kieu:'lam', ic:'🍳', nhan:'Bếp nhà tôi (Nấu ăn)', chay:() => v85kMoBep('home'), id:'v85k:home'});
    out.push({x:ps.cho[0], y:ps.cho[1], r:72, kieu:'lam', ic:'🌾', nhan:'Chợ nông sản (Mua & Bán)', chay:() => v85kMoCho('buy'), id:'v85k:pstreet-cho'});
    out.push({x:ps.dem[0], y:ps.dem[1], r:72, kieu:'lam', ic:'🔥', nhan:'Bếp phố chợ đêm', chay:() => v85kMoBep('cho-dem'), id:'v85k:pstreet-dem'});
  }
  const hasVat = (khu, names) => typeof V83F === 'object' && V83F.list && V83F.list.some(t => t.khu === khu && names.includes(t.k));
  if(typeof v83fRect === 'function'){
    const mk = v83fRect('market');
    if(mk && !hasVat('market', ['nha-cho', 'sap-rau', 'sap-trai-cay', 'sap-ca', 'quay-banh'])){
      out.push({x:(mk.x0 + mk.x1)/2, y:mk.y0 + (mk.y1 - mk.y0)*.618, r:84, kieu:'lam', ic:'🌾', nhan:'Chợ quê nông sản', chay:() => v85kMoCho('buy'), id:'v85k:market'});
    }
    const cd = v83fRect('cho-dem');
    if(cd && !hasVat('cho-dem', ['gian-hang-do-vang', 'gian-hang-do-nau', 'noi-nuoc-leo', 'gian-hang-xanh-la'])){
      out.push({x:(cd.x0 + cd.x1)/2, y:cd.y0 + (cd.y1 - cd.y0)*.618, r:84, kieu:'lam', ic:'🔥', nhan:'Bếp chợ đêm', chay:() => v85kMoBep('cho-dem'), id:'v85k:chodem'});
    }
  }
  return out;
}

function v85kDrawProps(VBn){
  const pp = v85kPicnicPos();
  if(pp && pp[0] > VBn.x0 - 80 && pp[0] < VBn.x1 + 80 && pp[1] > VBn.y0 - 80 && pp[1] < VBn.y1 + 80){
    const x = Math.round(pp[0]), y = Math.round(pp[1]), t = typeof realT === 'number' ? realT : 0;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 20, 6, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#2b1d14'; ctx.fillRect(x - 16, y - 24, 32, 24);
    ctx.fillStyle = '#4a4f57'; ctx.fillRect(x - 14, y - 22, 28, 20);
    ctx.fillStyle = '#ff8a2b'; ctx.fillRect(x - 10, y - 16, 20, 6);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 6, y - 15 + Math.round(Math.sin(t*10)), 12, 4);
    ctx.fillStyle = '#cfd8dc'; ctx.fillRect(x - 15, y - 26, 30, 4);
    if(typeof cam !== 'undefined' && cam.z >= .45){
      ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(11,16,32,.78)'; ctx.fillRect(x - 48, y - 48, 96, 20);
      ctx.fillStyle = '#ffe9a8'; ctx.fillText('🔥 Bếp picnic', x, y - 34); ctx.textAlign = 'left';
    }
  }
  const ps = v85kPstreetPoints();
  if(ps && typeof cam !== 'undefined' && cam.z >= .45){
    const drawBadge = (pt, txt) => {
      if(pt[0] < VBn.x0 - 120 || pt[0] > VBn.x1 + 120 || pt[1] < VBn.y0 - 120 || pt[1] > VBn.y1 + 120) return;
      ctx.font = '800 14px Nunito, sans-serif'; ctx.textAlign = 'center';
      const w = ctx.measureText(txt).width + 16;
      ctx.fillStyle = 'rgba(11,16,32,.84)'; ctx.fillRect(pt[0] - w/2, pt[1] + 6, w, 22);
      ctx.fillStyle = '#ffd23f'; ctx.fillText(txt, pt[0], pt[1] + 22); ctx.textAlign = 'left';
    };
    drawBadge(ps.cho, '🌾 Chợ nông sản (E)');
    drawBadge(ps.dem, '🔥 Bếp chợ đêm (E)');
  }
}

function v85kRegisterActs(){
  if(typeof v85Act === 'function'){
    v85Act({khu:'market', vat:'nha-cho', kieu:'lam', ic:'🌾', nhan:'Chợ nông sản', chay:() => v85kMoCho('buy')});
    v85Act({khu:'market', vat:'sap-rau', kieu:'lam', ic:'🥬', nhan:'Mua hạt & bán rau quả', chay:() => v85kMoCho('buy')});
    v85Act({khu:'market', vat:'sap-trai-cay', kieu:'lam', ic:'🥭', nhan:'Mua cây con & bán quả', chay:() => v85kMoCho('buy')});
    v85Act({khu:'market', vat:'sap-ca', kieu:'lam', ic:'🐟', nhan:'Mua mồi & bán cá', chay:() => v85kMoCho('sell')});
    v85Act({khu:'market', vat:'quay-banh', kieu:'lam', ic:'🍳', nhan:'Bếp chợ quê', chay:() => v85kMoBep('market')});
    v85Act({khu:'picnic', u:.88, v:.88, r:68, kieu:'lam', ic:'🔥', nhan:'Bếp nướng picnic', chay:() => v85kMoBep('picnic')});
    v85Act({khu:'cho-dem', vat:'gian-hang-do-vang', kieu:'lam', ic:'🔥', nhan:'Bếp chợ đêm', chay:() => v85kMoBep('cho-dem')});
    v85Act({khu:'cho-dem', vat:'gian-hang-do-nau', kieu:'lam', ic:'🔥', nhan:'Bếp chợ đêm', chay:() => v85kMoBep('cho-dem')});
    v85Act({khu:'cho-dem', vat:'noi-nuoc-leo', kieu:'lam', ic:'🍲', nhan:'Quầy nước lèo chợ đêm', chay:() => v85kMoBep('cho-dem')});
    v85Act({khu:'cho-dem', vat:'gian-hang-xanh-la', kieu:'lam', ic:'🍢', nhan:'Quầy ăn vặt chợ đêm', chay:() => v85kMoBep('cho-dem')});
  }
  if(typeof v85ActNguon === 'function') v85ActNguon(v85kDynamicActs);
}

// ---------- 9. Nút trong modal Chợ sẵn có (#mMarket) & Nhà riêng (#mRoom) ----------
function v85kHookUi(){
  const mk = document.querySelector('#mMarket .row');
  if(mk && !document.getElementById('v85kMkBtn')){
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'v85kMkBtn'; b.className = 'primary';
    b.textContent = '🌾 Chợ nông sản (Hạt & Bán đồ)';
    b.onclick = () => { try { hideModal(); } catch(e){} v85kMoCho('buy'); };
    mk.appendChild(b);
  }
  const ri = document.getElementById('roomInfo');
  if(ri && !document.getElementById('v85kRoomBtn')){
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'v85kRoomBtn'; b.className = 'primary v52lroomk';
    b.textContent = '👩‍🍳 Nấu ăn (từ túi đồ)';
    b.onclick = () => { try { hideModal(); } catch(e){} v85kMoBep('home'); };
    ri.after(b);
  }
  if(typeof openRoom === 'function'){
    const or0 = openRoom;
    openRoom = function(mode){
      const r = or0.apply(this, arguments);
      const b = document.getElementById('v85kRoomBtn');
      if(b) b.hidden = mode !== 'home' || (typeof ROOM !== 'undefined' && ROOM.readonly);
      return r;
    };
  }
}

// ---------- 10. Khởi động ----------
function v85kInit(){
  if(/[?&]nov85k/.test(location.search)){ V85K.on = false; return; }
  if(typeof v79kWorld === 'function'){
    const wv0 = v79kWorld;
    v79kWorld = function(){
      if(V85K.el && V85K.el.classList.contains('on')) return false;
      return wv0.apply(this, arguments);
    };
  }
  v85kRegisterCatalog();
  v85kHookCook();
  v85kRegisterActs();
  v85kHookUi();
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(VBn){
      const r = w0.apply(this, arguments);
      try { if(V85K.on) v85kDrawProps(VBn); } catch(e){}
      return r;
    };
  }
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1'){
    window.__v85k = {V85K, V85K_REC, V85K_ING, v85kMoCho, v85kMoBep, v85kDong, v85kMissing, v85kBuyList, v85kSellList, v85kPicnicPos, v85kPstreetPoints};
  }
}

if(typeof v83fInit === 'function'){
  const v85kPrev = v83fInit;
  v83fInit = function(){
    const r = v85kPrev.apply(this, arguments);
    try { v85kInit(); } catch(e){ console.warn('v85k', e); }
    return r;
  };
}
