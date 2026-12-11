// ================= v84a · ALBUM BƯU THIẾP: sưu tầm 32 cảnh Flow =================
// Đề: docs/art-v83/Y-TUONG-V84.md mục 2. Dùng V83F.canh, v83fName, v83fHere; bọc v83fCard.
const V84A_PHI = 1.61803;
const V84A_GUEST_KEY = 'v84a-album-guest-v1';
const V84A_TITLE = '🧭 Nhà thám hiểm';
const V84A_MILES = [[5, 26], [8, 42], [13, 68], [21, 110], [32, 178]];

const V84A_GROUPS = [
  ['all', 'Tất cả'],
  ['school', 'Trường học'],
  ['sport', 'Thể thao'],
  ['nature', 'Thiên nhiên'],
  ['world', 'Phố & Biển'],
  ['got', 'Đã sưu tầm']
];

const V84A_ZONES = {
  attend:      {grp:'school', name:'Khu điểm danh', desc:'Cổng trường rộn ràng mỗi sáng với trống trường và bảng điểm danh chào đón bạn bè.'},
  rubik:       {grp:'school', name:'Lớp Rubik', desc:'Phòng học đầy những khối Rubik sắc màu, đồng hồ bấm giờ và cúp vô địch.'},
  rubikyard:   {grp:'school', name:'Sân Rubik', desc:'Khoảng sân thoáng mát với khối Rubik khổng lồ và bục trao giải thi đấu.'},
  chess:       {grp:'school', name:'Khu cờ vua', desc:'Giàn gỗ xanh mát nơi các kỳ thủ trẻ rèn luyện tư duy bên bàn cờ.'},
  music:       {grp:'school', name:'Khu âm nhạc', desc:'Không gian ngân vang tiếng đàn piano, guitar, trống và những giai điệu rộn rã.'},
  elec:        {grp:'school', name:'Lớp lắp ráp điện', desc:'Xưởng sáng tạo với bàn thực hành, máy in 3D, bảng mạch và những chú robot nhỏ.'},
  office:      {grp:'school', name:'Văn phòng', desc:'Nơi thầy cô và ban giám hiệu làm việc, lưu giữ hồ sơ và đón tiếp phụ huynh.'},
  hall:        {grp:'school', name:'Hội trường lớn', desc:'Sân khấu màn đỏ trang trọng cho những buổi lễ, văn nghệ và sự kiện toàn trường.'},
  field:       {grp:'sport',  name:'Sân bóng đá', desc:'Bãi cỏ xanh mướt cùng khung thành và khán đài cổ vũ những trận cầu sôi động.'},
  basket:      {grp:'sport',  name:'Sân bóng rổ', desc:'Sân đấu năng động với cột rổ, bảng điểm và tiếng bóng nảy rộn ràng.'},
  patin:       {grp:'sport',  name:'Sân trượt patin', desc:'Vòng sân trượt tròn rực rỡ sắc màu để lướt nhẹ trên đôi giày patin.'},
  skate:       {grp:'sport',  name:'Sân trượt ván', desc:'Những con dốc, thanh ray và bức tường graffiti dành cho tín đồ trượt ván.'},
  ski:         {grp:'sport',  name:'Đồi trượt tuyết', desc:'Dốc tuyết trắng xóa quanh năm cùng cáp treo, nhà gỗ ấm áp và lửa trại.'},
  bpad:        {grp:'sport',  name:'Khu khinh khí cầu', desc:'Bãi cất cánh rực rỡ sắc màu đưa bạn bay lên ngắm toàn cảnh hòn đảo từ trên cao.'},
  art:         {grp:'nature', name:'Góc họa sĩ', desc:'Giá vẽ giữa trời xanh, nơi lưu giữ những bức tranh và sắc màu sáng tạo.'},
  rubikpark:   {grp:'nature', name:'Tượng đài Rubik', desc:'Công viên trung tâm có đài phun nước, bồn hoa và tượng đài khối Rubik biểu tượng.'},
  giantchess:  {grp:'nature', name:'Quảng trường cờ vua khổng lồ', desc:'Bàn cờ khổng lồ ngoài trời với những quân cờ cao ngang tầm người.'},
  flowerfield: {grp:'nature', name:'Cánh đồng hoa', desc:'Thảm hoa hướng dương, oải hương và cối xay gió rực rỡ dưới nắng.'},
  garden:      {grp:'nature', name:'Vườn hoa Đà Lạt', desc:'Khu vườn ngát hương sắc bốn mùa cùng lối dạo thơ mộng.'},
  pond:        {grp:'nature', name:'Hồ câu thư giãn', desc:'Mặt hồ phẳng lặng với cầu gỗ cong, khóm liễu rủ và những chú cá tung tăng.'},
  lake:        {grp:'nature', name:'Hồ cá Koi & khu cắm trại', desc:'Làn nước trong veo đầy cá Koi rực rỡ bên khu cắm trại bình yên.'},
  lotus:       {grp:'nature', name:'Đầm sen', desc:'Mặt nước xanh mát phủ đầy lá sen và những đóa sen hồng dịu dàng.'},
  farm:        {grp:'nature', name:'Nông trại', desc:'Trang trại vui nhộn với luống rau, cây ăn trái và những người bạn động vật.'},
  picnic:      {grp:'nature', name:'Khu picnic', desc:'Bãi cỏ râm mát lý tưởng để trải thảm, thưởng thức đồ ăn và trò chuyện cùng bạn bè.'},
  dalat:       {grp:'world',  name:'Phố nhà Đà Lạt', desc:'Dãy nhà gỗ mái dốc xinh xắn mang hơi thở cao nguyên giữa lòng đảo.'},
  houses:      {grp:'world',  name:'Khu nhà học sinh', desc:'Khu dân cư ấm cúng nơi các bạn học sinh trang trí và đón bạn tới thăm nhà.'},
  lighthouse:  {grp:'world',  name:'Ngọn hải đăng', desc:'Tháp đèn sừng sững bên bờ biển, chiếu sáng dẫn lối cho những chuyến tàu.'},
  pier:        {grp:'world',  name:'Bến tàu', desc:'Cầu gỗ vươn ra mặt biển xanh thẳm, điểm khởi hành của mọi hải trình.'},
  playground:  {grp:'world',  name:'Sân chơi', desc:'Thiên đường tuổi thơ với cầu trượt, xích đu, bập bênh và hố cát.'},
  market:      {grp:'world',  name:'Chợ quê', desc:'Khu chợ nhộn nhịp sạp rau quả, bánh trái và đèn lồng thân thương.'},
  busstop:     {grp:'world',  name:'Trạm xe buýt', desc:'Điểm dừng chân gọn gàng với mái che, đồng hồ cột và bảng lịch trình.'},
  culture:     {grp:'world',  name:'Khu văn hóa', desc:'Không gian mái ngói cổ truyền lưu giữ trống đại, cồng chiêng và lễ hội dân gian.'}
};

const V84A = {filter:'all', modal:null, detailId:'', guest:null, hooked:false};

function v84aZoneIds(){
  const canh = typeof V83F === 'object' && V83F && V83F.canh ? V83F.canh : null;
  const base = Object.keys(V84A_ZONES);
  if(!canh) return base;
  const out = base.filter(id => canh[id]);
  for(const id in canh) if(canh[id] && !V84A_ZONES[id]) out.push(id);
  return out;
}

function v84aZoneName(id){
  try {
    if(typeof v83fName === 'function'){
      const n = v83fName(id);
      if(n && n !== id) return n;
    }
  } catch(e){}
  return (V84A_ZONES[id] && V84A_ZONES[id].name) || id;
}

function v84aZoneDesc(id){
  return (V84A_ZONES[id] && V84A_ZONES[id].desc) || ('Bưu thiếp kỷ niệm tại ' + v84aZoneName(id) + '.');
}

function v84aZoneGrp(id){
  return (V84A_ZONES[id] && V84A_ZONES[id].grp) || 'world';
}

function v84aNormState(raw){
  const s = raw && typeof raw === 'object' ? raw : {};
  if(!s.cards || typeof s.cards !== 'object' || Array.isArray(s.cards)) s.cards = {};
  if(!Array.isArray(s.milestones)) s.milestones = [];
  s.title = !!s.title;
  s.wearTitle = !!s.wearTitle;
  return s;
}

function v84aState(){
  if(typeof PROF === 'object' && PROF){
    PROF.v84a = v84aNormState(PROF.v84a);
    return PROF.v84a;
  }
  if(!V84A.guest){
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(V84A_GUEST_KEY) || 'null'); } catch(e){}
    V84A.guest = v84aNormState(saved);
  }
  return V84A.guest;
}

function v84aSave(){
  if(typeof PROF === 'object' && PROF){
    try { if(typeof saveProfile === 'function') saveProfile(); } catch(e){}
    return;
  }
  try { localStorage.setItem(V84A_GUEST_KEY, JSON.stringify(v84aState())); } catch(e){}
}

function v84aCount(st){
  const ids = v84aZoneIds(), s = st || v84aState();
  let c = 0;
  for(const id of ids) if(s.cards[id]) c++;
  return c;
}

function v84aTitleText(){
  const s = v84aState();
  return s.title && s.wearTitle ? V84A_TITLE : '';
}

/** Ghi nhận bưu thiếp lần đầu bước vào khu và kiểm tra mốc thưởng φ. */
function v84aCollect(id){
  if(!id) return false;
  const canh = typeof V83F === 'object' && V83F && V83F.canh;
  if(canh && !canh[id]) return false;
  const s = v84aState();
  if(s.cards[id]) return false;
  s.cards[id] = Date.now();
  const count = v84aCount(s), total = v84aZoneIds().length;
  const hasProf = typeof PROF === 'object' && PROF;
  for(const [m, coin] of V84A_MILES){
    if(count < m) continue;
    if(m === 32 && !s.title){ s.title = true; s.wearTitle = true; }
    if(!hasProf){
      if(count === m){
        const msg = m === 32
          ? `🏆 Đủ ${m}/${total} bưu thiếp! Mở khóa danh hiệu "Nhà thám hiểm". Đăng nhập để nhận thưởng $${coin}!`
          : `📮 Đạt mốc ${m} bưu thiếp (+$${coin})! Đăng nhập để nhận tiền thưởng.`;
        setTimeout(() => { try { if(typeof toast === 'function') toast(msg); } catch(e){} }, 424);
      }
      continue;
    }
    if(s.milestones.includes(m)) continue;
    s.milestones.push(m);
    PROF.money = (PROF.money || 0) + coin;
    try { if(typeof floatText === 'function') floatText('+$' + coin, '#ffd23f'); } catch(e){}
    try { if(typeof renderProfHud === 'function') renderProfHud(); } catch(e){}
    try { if(typeof log === 'function') log('event', `${PROF.name} nhận $${coin} từ Album bưu thiếp (mốc ${m}/${total}).`); } catch(e){}
    try { if(typeof v39Sfx === 'function') v39Sfx(m === 32 ? 'achievement' : 'k-coin', .6); } catch(e){}
    if(m === 32) try { if(typeof confetti === 'function') confetti(); } catch(e){}
    const msg = m === 32
      ? `🏆 Sưu tầm đủ ${total}/${total} bưu thiếp! Nhận +$${coin} và danh hiệu "Nhà thám hiểm"!`
      : `🎉 Album đạt mốc ${m} bưu thiếp! Nhận +$${coin}`;
    setTimeout(() => { try { if(typeof toast === 'function') toast(msg); } catch(e){} }, 424);
  }
  v84aSave();
  if(V84A.modal && !V84A.modal.hidden) v84aRender();
  return true;
}

function v84aEsc(t){
  return String(t || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function v84aInjectCss(){
  if(document.getElementById('v84aCss')) return;
  const st = document.createElement('style');
  st.id = 'v84aCss';
  st.textContent = `
    #v83fCard[data-v84a]:not([data-v84a=""])::after{
      content:attr(data-v84a);display:block;padding:0 10px 10px;
      font:700 14px/1.38 Nunito,"Be Vietnam Pro",sans-serif;color:#2b6b45;text-align:center;
    }
    #v84aModal{
      position:fixed;inset:0;z-index:82;display:flex;align-items:center;justify-content:center;
      padding:16px;background:rgba(10,15,32,.84);backdrop-filter:blur(10px);
      opacity:0;transition:opacity 262ms ease;font-family:Nunito,"Be Vietnam Pro",sans-serif;color:#f6f2e8;
    }
    #v84aModal.on{opacity:1}
    #v84aModal[hidden]{display:none}
    #v84aBox{
      position:relative;width:min(980px,100%);max-height:min(92vh,820px);display:flex;flex-direction:column;
      background:linear-gradient(160deg,#1b2442 0%,#121930 100%);border:1.5px solid rgba(255,210,63,.28);
      border-radius:16px;box-shadow:0 26px 68px rgba(0,0,0,.55);overflow:hidden;
      transform:translateY(16px);transition:transform 424ms cubic-bezier(.2,.8,.2,1);
    }
    #v84aModal.on #v84aBox{transform:translateY(0)}
    .v84aHead{
      flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
      padding:16px 26px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.1);
    }
    .v84aTitleWrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .v84aTitleWrap h2{margin:0;font-size:26px;line-height:1.2;font-weight:800;color:#ffe69b}
    .v84aCount{
      padding:6px 10px;border-radius:10px;background:rgba(63,212,160,.18);
      border:1px solid rgba(63,212,160,.45);font-size:14px;font-weight:800;color:#8ff3ce;
    }
    .v84aHeadAct{display:flex;align-items:center;gap:10px}
    .v84aBtn{
      min-height:44px;min-width:44px;padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.22);
      background:rgba(255,255,255,.08);color:#f6f2e8;font:700 14px/1.2 Nunito,"Be Vietnam Pro",sans-serif;
      cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;
      transition:transform 262ms ease,background 262ms ease,border-color 262ms ease;
    }
    .v84aBtn:hover{background:rgba(255,255,255,.16);border-color:rgba(255,210,63,.5)}
    .v84aBtn:active{transform:scale(.97)}
    .v84aBtn.on{background:rgba(255,210,63,.22);border-color:#ffd23f;color:#ffe69b}
    .v84aBtn.close{padding:0;width:44px;font-size:20px}
    .v84aBody{padding:16px 26px 26px;overflow-y:auto;display:flex;flex-direction:column;gap:16px}
    .v84aProg{flex:0 0 auto;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;background:rgba(0,0,0,.24);border:1px solid rgba(255,255,255,.08)}
    .v84aBarTrack{height:10px;border-radius:10px;background:rgba(255,255,255,.1);overflow:hidden}
    .v84aBarFill{height:100%;width:0;border-radius:10px;background:linear-gradient(90deg,#3fd4a0,#ffd23f);transition:width 424ms ease}
    .v84aMiles{display:flex;flex-wrap:wrap;gap:10px}
    .v84aMile{
      padding:6px 10px;border-radius:10px;font-size:14px;font-weight:700;
      background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#c2cce3;
    }
    .v84aMile.done{background:rgba(63,212,160,.18);border-color:#3fd4a0;color:#9ff7d6}
    .v84aMile.next{border-color:rgba(255,210,63,.65);color:#ffe69b}
    .v84aTabs{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:10px}
    .v84aTab{
      min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.16);
      background:rgba(255,255,255,.06);color:#d7dff2;font:700 14px/1.2 Nunito,"Be Vietnam Pro",sans-serif;
      cursor:pointer;transition:background 262ms ease,border-color 262ms ease;
    }
    .v84aTab.on{background:#ffd23f;border-color:#ffd23f;color:#1b2442}
    .v84aGrid{flex:0 0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(204px,1fr));gap:16px}
    .v84aCard{
      position:relative;display:flex;flex-direction:column;padding:0;margin:0;text-align:left;
      border-radius:16px;overflow:hidden;border:2px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);
      color:#f6f2e8;cursor:pointer;transition:transform 262ms ease,border-color 262ms ease,box-shadow 262ms ease;
    }
    .v84aCard.got{border-color:rgba(255,210,63,.45);background:rgba(255,248,230,.08)}
    .v84aCard:hover{transform:translateY(-2px);border-color:#ffd23f;box-shadow:0 10px 26px rgba(0,0,0,.35)}
    .v84aThumb{position:relative;width:100%;aspect-ratio:16/9;background:#262f45;overflow:hidden;display:flex;align-items:center;justify-content:center}
    .v84aThumb img{width:100%;height:100%;object-fit:cover;display:block;transition:transform 262ms ease}
    .v84aCard:hover .v84aThumb img{transform:scale(1.03)}
    .v84aSil{
      width:100%;height:100%;display:flex;align-items:center;justify-content:center;
      background:linear-gradient(180deg,#394259 0%,#262d3f 61.8%,#1c2231 100%);
      color:rgba(220,230,250,.72);font-size:32px;font-weight:800;position:relative;
    }
    .v84aSil svg{position:absolute;inset:0;width:100%;height:100%;opacity:.28}
    .v84aSil span{position:relative;z-index:1;text-shadow:0 2px 8px rgba(0,0,0,.5)}
    .v84aTag{
      position:absolute;top:10px;right:10px;padding:6px 10px;border-radius:10px;
      background:rgba(16,24,48,.78);border:1px solid rgba(63,212,160,.7);color:#8ff3ce;font-size:14px;font-weight:800;
    }
    .v84aCap{
      padding:10px 16px;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:10px;
      font-size:15px;font-weight:700;line-height:1.35;
    }
    .v84aCard:not(.got) .v84aCap{color:#9ca8c6}
    .v84aEmpty{padding:26px;text-align:center;font-size:16px;color:#b8c3de}
    #v84aDetail{
      position:absolute;inset:0;z-index:5;background:rgba(12,17,34,.94);backdrop-filter:blur(10px);
      display:flex;align-items:center;justify-content:center;padding:26px;
      opacity:0;pointer-events:none;transition:opacity 262ms ease;
    }
    #v84aDetail.on{opacity:1;pointer-events:auto}
    .v84aSheet{
      width:min(680px,100%);max-height:100%;overflow-y:auto;border-radius:16px;
      background:#fff8e6;color:#3d2612;border:3px solid #7a542e;box-shadow:0 26px 68px rgba(0,0,0,.55);
      padding:16px;display:flex;flex-direction:column;gap:16px;
    }
    .v84aBigPic{width:100%;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#262f45;display:flex;align-items:center;justify-content:center}
    .v84aBigPic img{width:100%;height:100%;object-fit:cover;display:block}
    .v84aSheet h3{margin:0;font-size:26px;line-height:1.25;font-weight:800;color:#4a2f14}
    .v84aSheet p{margin:0;font-size:16px;line-height:1.618;color:#5a3c1f}
    .v84aMeta{font-size:14px;font-weight:700;color:#7d5b36}
    .v84aNav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .v84aNav .v84aBtn{background:#efe2c2;border-color:#b89262;color:#4a2f14}
    .v84aNav .v84aBtn:hover{background:#e4d1a3}
    @media (max-width:520px){
      #v84aModal{padding:10px}
      .v84aHead{padding:10px 16px}
      .v84aTitleWrap h2{font-size:20px}
      .v84aBody{padding:10px 16px 16px;gap:10px}
      .v84aGrid{grid-template-columns:repeat(2,1fr);gap:10px}
      .v84aCap{padding:10px;font-size:14px}
      #v84aDetail{padding:10px}
      .v84aSheet h3{font-size:20px}
    }
    @media (orientation:landscape) and (max-height:480px){
      #v84aModal{padding:10px}
      #v84aBox{max-height:96vh}
      .v84aHead{padding:6px 16px}
      .v84aTitleWrap h2{font-size:18px}
      .v84aBody{padding:10px 16px 16px;gap:10px}
      .v84aProg{padding:10px;gap:10px}
      .v84aMiles{flex-wrap:wrap;gap:6px}
      .v84aMile{padding:4px 8px;white-space:nowrap}
      .v84aTabs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}
      .v84aTab{white-space:nowrap;flex:0 0 auto}
      .v84aGrid{grid-template-columns:repeat(4,1fr);gap:10px}
      .v84aCap{padding:6px 10px;font-size:14px}
      #v84aDetail{padding:10px}
      .v84aSheet{flex-direction:row;align-items:stretch;gap:16px;width:min(760px,100%)}
      .v84aBigPic{width:46%;flex:0 0 46%;aspect-ratio:16/9;align-self:center}
      .v84aSheetInfo{flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:10px}
      .v84aSheet h3{font-size:18px}
      .v84aSheet p{font-size:14px}
    }
  `;
  document.head.appendChild(st);
}

function v84aEnsureModal(){
  if(V84A.modal) return V84A.modal;
  v84aInjectCss();
  const m = document.createElement('div');
  m.id = 'v84aModal';
  m.hidden = true;
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-labelledby', 'v84aH2');
  m.innerHTML = `
    <div id="v84aBox">
      <div class="v84aHead">
        <div class="v84aTitleWrap">
          <h2 id="v84aH2">📮 Album bưu thiếp</h2>
          <span class="v84aCount" id="v84aCount"></span>
        </div>
        <div class="v84aHeadAct">
          <button type="button" class="v84aBtn" id="v84aWearBtn"></button>
          <button type="button" class="v84aBtn close" id="v84aClose" aria-label="Đóng album">✕</button>
        </div>
      </div>
      <div class="v84aBody">
        <div class="v84aProg">
          <div class="v84aBarTrack"><div class="v84aBarFill" id="v84aBar"></div></div>
          <div class="v84aMiles" id="v84aMiles"></div>
        </div>
        <div class="v84aTabs" id="v84aTabs"></div>
        <div class="v84aGrid" id="v84aGrid"></div>
      </div>
      <div id="v84aDetail" aria-hidden="true"></div>
    </div>`;
  document.body.appendChild(m);
  m.querySelector('#v84aClose').onclick = () => v84aClose();
  m.addEventListener('click', e => { if(e.target === m) v84aClose(); });
  m.querySelector('#v84aWearBtn').onclick = () => v84aToggleWear();
  V84A.modal = m;
  return m;
}

function v84aToggleWear(){
  const s = v84aState();
  if(!s.title){
    try { if(typeof toast === 'function') toast('Sưu tầm đủ 32 bưu thiếp để nhận danh hiệu "Nhà thám hiểm".'); } catch(e){}
    return;
  }
  s.wearTitle = !s.wearTitle;
  if(s.wearTitle){
    try {
      if(typeof v70eState === 'function' && typeof v70eSave === 'function'){
        const s70 = v70eState();
        if(s70 && s70.title){ s70.title = ''; v70eSave(); }
      }
    } catch(e){}
  }
  v84aSave();
  v84aRender();
  try { if(typeof toast === 'function') toast(s.wearTitle ? '🧭 Đã đeo danh hiệu: Nhà thám hiểm' : 'Đã bỏ đeo danh hiệu Nhà thám hiểm.'); } catch(e){}
}

function v84aSilSvg(){
  return '<div class="v84aSil"><svg viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90L0 62Q26 42 52 58T110 46L160 60L160 90Z" fill="#0f1526"/><circle cx="126" cy="24" r="10" fill="#0f1526"/></svg><span>?</span></div>';
}

function v84aRenderDetail(){
  const box = V84A.modal && V84A.modal.querySelector('#v84aDetail');
  if(!box) return;
  const id = V84A.detailId;
  if(!id){
    box.classList.remove('on');
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '';
    return;
  }
  const ids = v84aZoneIds(), s = v84aState(), got = !!s.cards[id];
  const nm = v84aZoneName(id), idx = ids.indexOf(id) + 1;
  const desc = got ? v84aZoneDesc(id) : 'Bạn chưa đặt chân tới khu vực này. Hãy khám phá trên đảo để mở khóa bưu thiếp!';
  const dt = got ? 'Đã sưu tầm: ' + new Date(s.cards[id]).toLocaleString('vi-VN') : 'Chưa sưu tầm · Bưu thiếp #' + idx + '/' + ids.length;
  const pic = got ? `<img src="assets/art-v83/canh/${v84aEsc(id)}.jpg" alt="${v84aEsc(nm)}">` : v84aSilSvg();
  box.innerHTML = `
    <div class="v84aSheet">
      <div class="v84aBigPic">${pic}</div>
      <div class="v84aSheetInfo">
        <div>
          <h3>${v84aEsc(nm)}</h3>
          <p>${v84aEsc(desc)}</p>
          <div class="v84aMeta">${v84aEsc(dt)}</div>
        </div>
        <div class="v84aNav">
          <button type="button" class="v84aBtn" id="v84aPrev">◀ Trước</button>
          <button type="button" class="v84aBtn" id="v84aNext">Sau ▶</button>
          <button type="button" class="v84aBtn" id="v84aDetClose">Đóng</button>
        </div>
      </div>
    </div>`;
  box.querySelector('#v84aDetClose').onclick = () => { V84A.detailId = ''; v84aRenderDetail(); };
  box.onclick = e => { if(e.target === box){ V84A.detailId = ''; v84aRenderDetail(); } };
  const step = d => {
    const list = v84aFilteredIds();
    const cur = list.indexOf(id);
    if(!list.length) return;
    V84A.detailId = list[(cur + d + list.length) % list.length];
    v84aRenderDetail();
  };
  box.querySelector('#v84aPrev').onclick = () => step(-1);
  box.querySelector('#v84aNext').onclick = () => step(1);
  box.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => box.classList.add('on'));
}

function v84aFilteredIds(){
  const ids = v84aZoneIds(), s = v84aState();
  if(V84A.filter === 'all') return ids;
  if(V84A.filter === 'got') return ids.filter(id => !!s.cards[id]);
  return ids.filter(id => v84aZoneGrp(id) === V84A.filter);
}

function v84aRender(){
  const m = v84aEnsureModal(), ids = v84aZoneIds(), s = v84aState();
  const count = v84aCount(s), total = ids.length || 32;
  m.querySelector('#v84aCount').textContent = `${count} / ${total} khu`;
  m.querySelector('#v84aBar').style.width = Math.min(100, Math.round(count*100/total)) + '%';

  const wb = m.querySelector('#v84aWearBtn');
  if(s.title){
    wb.textContent = s.wearTitle ? '🧭 Đang đeo: Nhà thám hiểm' : '🧭 Đeo: Nhà thám hiểm';
    wb.classList.toggle('on', !!s.wearTitle);
  } else {
    wb.textContent = '🧭 Mốc 32: Nhà thám hiểm';
    wb.classList.remove('on');
  }

  const miles = m.querySelector('#v84aMiles');
  let nextFound = false;
  miles.innerHTML = V84A_MILES.map(([n, coin]) => {
    const done = count >= n, isNext = !done && !nextFound;
    if(isNext) nextFound = true;
    const extra = n === 32 ? ' + Nhà thám hiểm' : '';
    return `<span class="v84aMile${done ? ' done' : isNext ? ' next' : ''}">${done ? '✓ ' : ''}${n} thẻ → $${coin}${extra}</span>`;
  }).join('');

  const tabs = m.querySelector('#v84aTabs');
  tabs.innerHTML = '';
  V84A_GROUPS.forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'v84aTab' + (V84A.filter === k ? ' on' : '');
    b.textContent = k === 'got' ? `${label} (${count})` : label;
    b.onclick = () => { V84A.filter = k; try { if(typeof v39Sfx === 'function') v39Sfx('select'); } catch(e){} v84aRender(); };
    tabs.appendChild(b);
  });

  const grid = m.querySelector('#v84aGrid'), list = v84aFilteredIds();
  grid.innerHTML = '';
  if(!list.length){
    grid.innerHTML = '<div class="v84aEmpty">Chưa có bưu thiếp nào trong mục này. Hãy đi khám phá các khu trên đảo nhé!</div>';
  } else {
    list.forEach(id => {
      const got = !!s.cards[id], nm = v84aZoneName(id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'v84aCard' + (got ? ' got' : '');
      b.innerHTML = `<div class="v84aThumb">${got ? `<img src="assets/art-v83/canh/${v84aEsc(id)}.jpg" loading="lazy" alt="${v84aEsc(nm)}"><span class="v84aTag">✓</span>` : v84aSilSvg()}</div><div class="v84aCap"><span>${v84aEsc(nm)}</span></div>`;
      b.onclick = () => {
        try { if(typeof v39Sfx === 'function') v39Sfx('press'); } catch(e){}
        V84A.detailId = id;
        v84aRenderDetail();
      };
      grid.appendChild(b);
    });
  }
  v84aRenderDetail();
}

function v84aOpen(){
  const m = v84aEnsureModal();
  V84A.detailId = '';
  m.hidden = false;
  v84aRender();
  requestAnimationFrame(() => m.classList.add('on'));
  try { if(typeof v39Sfx === 'function') v39Sfx('open', .45); } catch(e){}
}

function v84aClose(){
  if(!V84A.modal || V84A.modal.hidden) return;
  V84A.detailId = '';
  V84A.modal.classList.remove('on');
  setTimeout(() => { if(V84A.modal) V84A.modal.hidden = true; }, 262);
  try { if(typeof v39Sfx === 'function') v39Sfx('close', .4); } catch(e){}
}

function v84aDrawTitlePill(text, sx, sy){
  ctx.font = '800 16px Nunito, "Be Vietnam Pro", sans-serif';
  const w = Math.min(240, Math.ceil(ctx.measureText(text).width) + 14), h = 20;
  const x = Math.round(sx - w/2), yy = Math.round(sy - 14 + 12 + 1);
  ctx.fillStyle = 'rgba(122,74,10,.9)';
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x, yy, w, h, 10); else ctx.rect(x, yy, w, h);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(text, Math.round(sx), yy + h/2 + 1, w - 10);
  ctx.font = '700 16px Nunito, "Be Vietnam Pro", sans-serif';
}

function v84aInit(){
  if(V84A.hooked) return;
  V84A.hooked = true;
  v84aInjectCss();

  try {
    if(typeof V39_P === 'object' && V39_P && !V39_P.album){
      V39_P.album = '<rect x="3" y="4.5" width="18" height="15" rx="2.2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 15.5l-5-4.5-6.5 6.5M4 17l4.2-3.5 3.3 3"/>';
    }
    if(typeof V39_IPA === 'object' && V39_IPA && !V39_IPA.Album) V39_IPA.Album = 'ˈælbəm';
  } catch(e){}

  if(typeof v32Items === 'function'){
    const mi = v32Items;
    v32Items = function(){
      const L = mi();
      if(!L.some(it => it && (it.vi === 'Album' || it.en === 'Album'))){
        L.push({ic:'album', en:'Album', vi:'Album', grp:'world', f:() => v84aOpen()});
      }
      return L;
    };
  }

  if(typeof v83fHere === 'function'){
    const h0 = v83fHere;
    v83fHere = function(){
      const id = h0.apply(this, arguments);
      if(id) return id;
      try {
        if(typeof V46 === 'object' && V46.on && typeof PLAYER === 'object' && PLAYER && PLAYER.x < 1e5){
          if(typeof onPier === 'function' && onPier(PLAYER.x, PLAYER.y)) return 'pier';
          if(typeof LIGHTHOUSE !== 'undefined' && Math.hypot(PLAYER.x - LIGHTHOUSE[0], PLAYER.y - LIGHTHOUSE[1]) < 150) return 'lighthouse';
        }
      } catch(e){}
      return '';
    };
  }

  if(typeof v83fCard === 'function'){
    const c0 = v83fCard;
    v83fCard = function(id){
      const firstInSession = typeof V83F === 'object' && V83F && !V83F.seen[id] && V83F.canh && V83F.canh[id];
      const collectedNow = firstInSession ? v84aCollect(id) : false;
      const r = c0.apply(this, arguments);
      if(firstInSession){
        const el = document.getElementById('v83fCard');
        if(el){
          const nm = v84aZoneName(id);
          if(el.lastChild && el.lastChild.textContent === id) el.lastChild.textContent = nm;
          if(collectedNow) el.dataset.v84a = 'Đã sưu tầm bưu thiếp ' + nm;
          else delete el.dataset.v84a;
        }
      }
      return r;
    };
  }

  if(typeof v53vPill === 'function'){
    const pl0 = v53vPill;
    v53vPill = function(text, sx, sy, bg){
      const isMe = typeof PLAYER !== 'undefined' && PLAYER && bg === 'rgba(18,110,72,.86)' && String(text).indexOf(PLAYER.name) === 0;
      const has70 = typeof v70eTitleText === 'function' && !!v70eTitleText();
      const t = isMe && !has70 ? v84aTitleText() : '';
      if(!t) return pl0.apply(this, arguments);
      const y = pl0.call(this, text, sx, sy - 14, bg);
      try { v84aDrawTitlePill(t, sx, sy); } catch(e){}
      return y;
    };
  }

  if(typeof v39Covered === 'function'){
    const cov0 = v39Covered;
    v39Covered = function(){ return cov0.apply(this, arguments) || !!(V84A.modal && !V84A.modal.hidden); };
  }

  window.addEventListener('keydown', e => {
    if(e.key !== 'Escape' || !V84A.modal || V84A.modal.hidden) return;
    e.stopImmediatePropagation();
    if(V84A.detailId){ V84A.detailId = ''; v84aRenderDetail(); }
    else v84aClose();
  }, true);
}

if(typeof v80aInit === 'function'){
  const v84aPrev = v80aInit;
  v80aInit = function(){ try { return v84aPrev.apply(this, arguments); } finally { try { v84aInit(); } catch(e){ console.warn('v84a', e); } } };
}
