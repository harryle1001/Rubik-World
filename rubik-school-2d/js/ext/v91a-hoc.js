// v91 · dữ liệu học qua việc làm; khoá là giá trị sự kiện hiện có.
const V91 = {on: !/[?&]nov91(&|$)/.test(location.search), PHI: 1.61803, thongBaoLuc: 0};
const V91_DU_LIEU = [
 ['farm','sinh-hoc',[
 ['ca-rot','Cà rốt là rễ củ, nơi cây dự trữ chất dinh dưỡng.'],['cai-xanh','Lá cải hấp thụ ánh sáng để giúp cây tạo chất dinh dưỡng.'],['xa-lach','Rễ cây hút nước và muối khoáng từ đất.'],['hanh-la','Lá hành có màu xanh nhờ chất diệp lục.'],['ca-chua','Quả cà chua chứa hạt, giúp cây sinh sản.'],['dua-leo','Hoa dưa leo cần được thụ phấn để tạo quả.'],['ot','Hạt ớt có thể nảy mầm khi đủ nước, không khí và nhiệt độ phù hợp.'],['khoai-tay','Củ khoai tây là phần thân biến đổi nằm dưới đất.'],['ngo','Ngô là cây có hoa; hạt ngô nằm trên bắp.'],['lua','Cây lúa cần nước và ánh sáng để sinh trưởng.']]],
 ['cau','moi-truong',[
 ['Cá rô phi','Cá rô phi sống được trong nhiều môi trường nước khác nhau.'],['Cá chép','Cá chép có râu gần miệng giúp tìm thức ăn.'],['Cá vàng','Cá vàng thở bằng mang, lấy ôxy hoà tan trong nước.'],['Cá trắm cỏ','Cá trắm cỏ ăn thực vật như cỏ và lá non.'],['Cá trê','Cá trê thường tìm thức ăn ở gần đáy nước.'],['Cá mè','Một số loài cá mè lọc sinh vật phù du làm thức ăn.'],['Cá lóc','Cá lóc ăn các động vật nhỏ trong môi trường nước.'],['Cá rô đồng','Cá rô đồng có cơ quan hô hấp phụ giúp lấy thêm ôxy từ không khí.'],['Cá koi','Cá koi là một giống cá chép được nuôi làm cảnh.'],['Rùa nhỏ (thả lại hồ)','Rùa thở bằng phổi nên cần ngoi lên mặt nước để lấy không khí.']]],
 ['nau','khoa-hoc',[
 ['vk-canhrau','Rau cung cấp chất xơ và nhiều vitamin cho cơ thể.'],['vk-trungchien','Trứng là nguồn cung cấp chất đạm.'],['vk-cakho','Cá cung cấp chất đạm cho cơ thể.'],['vk-sinhtoxoai','Xoài chín chứa vitamin và chất xơ.'],['vk-canhchua','Rửa tay trước khi nấu giúp hạn chế vi khuẩn vào thức ăn.'],['vk-comchien','Gạo là thực phẩm cung cấp nhiều chất bột đường.'],['vk-nomdualeo','Rau quả cần được rửa sạch trước khi ăn.'],['vk-chengo','Ngô cung cấp chất bột đường cho cơ thể.'],['vk-bapnuong','Nướng làm thức ăn chín nhờ nhiệt.'],['vk-khoainuong','Khoai lang cung cấp chất bột đường và chất xơ.']]],
 ['ban','toan',[
 ['ca-rot-sp','Bán hai củ giá 6 đồng mỗi củ thì thu được 12 đồng.'],['cai-xanh-sp','Ba bó rau giá 5 đồng mỗi bó có giá 15 đồng.'],['xa-lach-sp','Hai bó giá 5 đồng mỗi bó có giá 10 đồng.'],['hanh-la-sp','Bốn bó hành giá 3 đồng mỗi bó có giá 12 đồng.'],['ca-chua-sp','Hai quả giá 8 đồng mỗi quả có giá 16 đồng.'],['dua-leo-sp','Hai quả giá 7 đồng mỗi quả có giá 14 đồng.'],['ot-sp','Ba quả giá 6 đồng mỗi quả có giá 18 đồng.'],['khoai-tay-sp','Ba củ giá 7 đồng mỗi củ có giá 21 đồng.'],['ngo-sp','Hai bắp giá 13 đồng mỗi bắp có giá 26 đồng.'],['lua-sp','Hai phần lúa giá 9 đồng mỗi phần có giá 18 đồng.']]],
 ['ngam','dia-li',[
 ['binh-minh','Mặt Trời mọc ở phía đông và lặn ở phía tây.'],['hoang-hon','Hoàng hôn là khoảng thời gian quanh lúc Mặt Trời lặn.'],['sao-bang','Sao băng là vệt sáng do vật thể nhỏ đi vào khí quyển.'],['cau-vong','Giọt nước làm ánh sáng Mặt Trời bị tách thành nhiều màu.'],['trang-tron','Trăng tròn xuất hiện khi ta thấy gần như toàn bộ mặt sáng của Mặt Trăng.'],['duoi-mua','Mưa hình thành khi các giọt nước trong mây đủ lớn để rơi xuống.'],['may-thu','Mây gồm những giọt nước rất nhỏ hoặc tinh thể băng.'],['dem-sao','Các vì sao là những thiên thể phát sáng.'],['bien-dem','Gió trên mặt nước có thể tạo ra sóng.'],['dan-chim','Chim có lông vũ và đẻ trứng.']]],
 ['ban-be','tieng-viet',[
 ['co-lan','Lời chào lễ phép thể hiện sự tôn trọng người đối diện.'],['thay-duc','Khi chưa hiểu, em có thể lịch sự đặt câu hỏi.'],['bac-nam','Từ láy có các tiếng giống nhau về âm hoặc vần.'],['co-tu','Lời cảm ơn thể hiện sự biết ơn.'],['ban-minh','Một câu kể thường dùng để kể hoặc giới thiệu sự việc.'],['ban-vy','Khi bạn nói, lắng nghe giúp em hiểu bạn hơn.'],['ban-long','Dấu chấm hỏi đặt ở cuối câu hỏi.'],['ban-nhi','Từ đồng nghĩa là những từ có nghĩa giống hoặc gần giống nhau.'],['ban-han','Chia sẻ và nói lời xin lỗi giúp bạn bè hiểu nhau hơn.'],['chi-mai','Khi kể chuyện, em có thể nói rõ sự việc theo thứ tự.']]]
];
const V91_MON = {'sinh-hoc':'Sinh học','moi-truong':'Môi trường','khoa-hoc':'Khoa học','toan':'Toán','dia-li':'Địa lí','tieng-viet':'Tiếng Việt'};
const V91_VIEC_MO = {farm:'Thu hoạch nông sản để mở thẻ này',cau:'Câu cá để mở thẻ này',nau:'Nấu một món để mở thẻ này',ban:'Bán nông sản để mở thẻ này',ngam:'Ngắm cảnh để mở thẻ này','ban-be':'Trò chuyện với bạn bè để mở thẻ này'};
const V91_THE = V91_DU_LIEU.flatMap(([nguon, mon, ds]) => ds.map(([khoa, chu], i) => ({id:nguon+'-'+i, mon, nguon, khoa, chu})));
// Câu hỏi gắn với kiến thức của từng thẻ, không phạt khi trả lời sai.
const V91_CAU_HOI = [
 ['farm-0','Cà rốt là bộ phận nào của cây?','Rễ củ','Hoa'],
 ['farm-1','Lá cải dùng ánh sáng để làm gì?','Tạo chất dinh dưỡng','Hút muối khoáng'],
 ['farm-2','Bộ phận nào hút nước từ đất?','Rễ','Hoa'],
 ['farm-3','Chất nào giúp lá hành có màu xanh?','Diệp lục','Tinh bột'],
 ['farm-4','Bên trong quả cà chua có gì giúp cây sinh sản?','Hạt','Rễ'],
 ['farm-5','Hoa dưa leo cần gì để tạo quả?','Thụ phấn','Đóng băng'],
 ['farm-6','Hạt ớt cần gì để nảy mầm?','Nước, không khí và nhiệt độ phù hợp','Chỉ cần ánh sáng'],
 ['farm-7','Củ khoai tây là phần nào biến đổi?','Thân','Hoa'],
 ['farm-8','Hạt ngô nằm ở đâu?','Trên bắp','Trong rễ'],
 ['farm-9','Cây lúa cần gì để sinh trưởng?','Nước và ánh sáng','Chỉ cần ánh sáng mặt trời'],
 ['cau-1','Râu gần miệng giúp cá chép làm gì?','Tìm thức ăn','Bắt mồi trên không'],
 ['cau-2','Cá vàng lấy ôxy hoà tan bằng gì?','Mang','Lông vũ'],
 ['cau-3','Cá trắm cỏ ăn gì?','Thực vật','Đá'],
 ['cau-4','Cá trê thường tìm thức ăn ở đâu?','Gần đáy nước','Trên cây'],
 ['cau-8','Cá koi là giống cá nào?','Cá chép','Cá mập'],
 ['cau-9','Rùa cần ngoi lên mặt nước để làm gì?','Lấy không khí','Hút nước bằng mang'],
 ['nau-0','Rau cung cấp những gì?','Chất xơ và vitamin','Chỉ có nước'],
 ['nau-1','Trứng là nguồn cung cấp chất gì?','Chất đạm','Chỉ có nước'],
 ['nau-4','Trước khi nấu nên làm gì?','Rửa tay','Lau tay vào áo'],
 ['nau-5','Gạo cung cấp nhiều chất gì?','Chất bột đường','Chỉ chất béo'],
 ['nau-6','Trước khi ăn, rau quả cần được làm gì?','Rửa sạch','Chỉ lau qua bằng tay']
];
V91_CAU_HOI.forEach(([id,q,dung,sai]) => {
  const the = V91_THE.find(t => t.id === id);
  if(the) the.hoi = {q, a:[dung,sai], dung:0, vi:the.chu};
});
// Các dự án dùng sản phẩm đã có trong danh mục túi v85b.
const V91_BO = [
  ['bua-trua','Bữa trưa đủ chất',['lua-sp','trung-ga','cai-xanh-sp','cam-sp'],'Bữa ăn đa dạng giúp cung cấp nhiều chất dinh dưỡng.'],
  ['vuon-rau','Vườn rau xanh',['cai-xanh-sp','xa-lach-sp','hanh-la-sp'],'Các loại rau cung cấp chất xơ và vitamin.'],
  ['cu-qua','Giỏ củ quả',['ca-rot-sp','ca-chua-sp','dua-leo-sp'],'Củ và quả là những bộ phận khác nhau của cây.'],
  ['ngu-coc','Hạt và củ',['lua-sp','ngo-sp','khoai-lang-sp'],'Ngũ cốc và củ cung cấp chất bột đường.'],
  ['vuon-qua','Vườn quả',['xoai-sp','tao-sp','cam-sp'],'Quả giúp bảo vệ hạt và hỗ trợ phát tán hạt.'],
  ['trai-he','Trái hè',['xoai-sp','vai-sp','nhan-sp'],'Mỗi loại cây có mùa ra quả phù hợp.'],
  ['nong-trai','Nông trại nhỏ',['trung-ga','sua-bo','hu-mat'],'Vật nuôi cung cấp nhiều sản phẩm khác nhau.'],
  ['hoa-vuon','Vườn hoa',['hoa-hong-sp','hoa-cuc-sp','hoa-huong-duong-sp'],'Hoa giúp cây có hoa sinh sản.']
].map(([id,ten,vat,mo_ta]) => ({id,ten,mon:'sinh-hoc',can:vat.map(id => ({id,n:1})),thuong:{tien:42},mo_ta}));
function v91Gop(boId, itemId){
  const s = v91TrangThai(), b = V91_BO.find(x => x.id === boId);
  if(!s || !b || !b.can.some(x => x.id === itemId)) return false;
  const st = s.bo[boId] || {gop:{}, xong:false}, can = b.can.find(x => x.id === itemId);
  if(st.xong || (st.gop[itemId] || 0) >= can.n || !PROF.bag || !(PROF.bag[itemId] > 0)) return false;
  bagAdd(itemId, -1); s.bo[boId] = st; st.gop[itemId] = (st.gop[itemId] || 0) + 1;
  if(b.can.every(x => (st.gop[x.id] || 0) >= x.n)){
    st.xong = true; PROF.money = (PROF.money || 0) + b.thuong.tien;
    try { toast(b.ten + ': ' + b.mo_ta); } catch(e){}
    window.dispatchEvent(new CustomEvent('v91:bo', {detail:{id:boId}}));
  }
  if(typeof saveProfile === 'function') saveProfile();
  return true;
}
function v91TrangThai(){
  if(!V91.on || typeof PROF === 'undefined' || !PROF) return null;
  const s = PROF.v91 || (PROF.v91 = {the:{}, bo:{}, ngay:{n:0, ds:[], du3:false}, dung:{}});
  s.the = s.the || {}; s.bo = s.bo || {}; s.dung = s.dung || {};
  return s;
}
function v91Mo(id){
  const s = v91TrangThai(), t = V91_THE.find(x => x.id === id);
  if(!s || !t || s.the[id]) return false;
  s.the[id] = Date.now();
  if(typeof saveProfile === 'function') saveProfile();
  return true;
}
function v91SuKien(nguon, khoa){
  const s = v91TrangThai(); if(!s || !khoa) return false;
  const t = V91_THE.find(x => x.nguon === nguon && x.khoa === khoa); if(!t) return false;
  s.dung[t.id] = (s.dung[t.id] || 0) + 1;
  const moi = v91Mo(t.id);
  // Lần mở đầu tiên không tính là một lần làm lại; nếu bỏ qua thì có thể hỏi lại.
  if(!moi && t.hoi && s.dung[t.id] >= 4) v91Hoi(t.id);
  if(!moi && typeof saveProfile === 'function') saveProfile();
  if(moi && Date.now() - V91.thongBaoLuc >= 26000 && typeof toast === 'function'){
    V91.thongBaoLuc = Date.now(); toast(t.chu);
  }
  return moi;
}
if(V91.on){
  [['v85:thu','farm','id'],['v85:cau','cau','sp'],['v85:cook','nau','id'],['v85:ban','ban','id'],['v85:khoanh-khac','ngam','id'],['v86:ban-chao','ban-be','id'],['v86:ban-qua','ban-be','id']].forEach(([event, nguon, key]) => {
    window.addEventListener(event, e => v91SuKien(nguon, e.detail && e.detail[key]));
  });
}

// Câu hỏi nhỏ trên cảnh, tự đóng khi người chơi di chuyển hoặc hết giờ.
function v91Dong(){
  clearTimeout(V91.hoiGio); clearInterval(V91.hoiTheo);
  const el = document.getElementById('v91Hoi'); if(el) el.remove();
}
function v91Hoi(id){
  if(!V91.on || document.getElementById('v91Hoi')) return false;
  const t = V91_THE.find(x => x.id === id), s = v91TrangThai();
  if(!t || !t.hoi || !s) return false;
  const ngay = (s.ngay && s.ngay.n) || 1;
  s.daHoi = s.daHoi || {}; if(s.daHoi[id] === ngay) return false;
  const el = document.createElement('div'); el.id = 'v91Hoi';
  el.setAttribute('role','dialog'); el.setAttribute('aria-label','Câu hỏi khám phá');
  el.style.cssText = 'position:fixed;z-index:90;left:50%;top:50%;transform:translate(-50%,-100%);width:min(38.2vw,262px);max-height:38.2vh;overflow:auto;box-sizing:border-box;background:#fff8e6;border:2px solid #6b4a2a;border-radius:10px;padding:6px;color:#352515;font:16px/1.3 sans-serif';
  const q = document.createElement('div'); q.textContent = t.hoi.q; el.appendChild(q);
  t.hoi.a.forEach((a,i) => { const b = document.createElement('button'); b.type='button'; b.textContent=a; b.style.cssText='min-height:44px;min-width:44px;font:16px sans-serif;margin:2px'; b.onclick=()=>{
    s.daHoi[id]=ngay;
    if(i===t.hoi.dung){ PROF.money=(PROF.money||0)+26; s.vang=s.vang||{}; s.vang[id]=true; if(typeof toast==='function') toast('Chính xác! +26'); }
    else if(typeof toast==='function') toast(t.hoi.vi);
    if(typeof saveProfile==='function') saveProfile(); v91Dong();
  }; el.appendChild(b); });
  document.body.appendChild(el);
  const p = typeof PLAYER !== 'undefined' && PLAYER ? [PLAYER.x,PLAYER.y] : null;
  V91.hoiTheo=setInterval(()=>{ if(p && (PLAYER.x!==p[0] || PLAYER.y!==p[1])) v91Dong(); },262);
  V91.hoiGio=setTimeout(v91Dong,10000); return true;
}

// Ba việc được chọn ổn định theo ngày, mỗi việc thuộc một nhóm hoạt động.
const V91_VIEC = [
 [{id:'thu-hoach',ten:'Thu hoạch nông sản',su_kien:'v85:thu',can:2,mau:{loai:'cay',id:'ca-rot'}}, {id:'cham-vuon',ten:'Chăm sóc vườn',su_kien:'v85:farm',can:2,mau:{}}],
 [{id:'cau-ca',ten:'Câu cá',su_kien:'v85:cau',can:2,mau:{sp:'Cá chép'}}, {id:'nau-an',ten:'Nấu một món',su_kien:'v85:cook',can:1,mau:{id:'vk-canhrau'}}],
 [{id:'chao-ban',ten:'Chào một người bạn',su_kien:'v86:ban-chao',can:1,mau:{id:'co-lan'}}, {id:'ngam-canh',ten:'Ngắm một khoảnh khắc',su_kien:'v85:khoanh-khac',can:1,mau:{id:'binh-minh'}}]
];
function v91TaoNgay(n){
 const s=v91TrangThai(); if(!s) return;
 if(s.ngay && s.ngay.n===n && Array.isArray(s.ngay.ds) && s.ngay.ds.length===3) return;
 s.ngay={n,ds:V91_VIEC.map((nhom,i)=>({...nhom[Math.abs(n+i)%nhom.length],co:0,xong:false})),du3:false};
 if(typeof saveProfile==='function') saveProfile();
}
function v91HomNay(){
 const s=v91TrangThai(); if(!s) return [];
 if(!s.ngay || !Array.isArray(s.ngay.ds) || s.ngay.ds.length!==3) v91TaoNgay((typeof PROF.v86==='object' && PROF.v86.ngay)||1);
 return s.ngay.ds;
}
if(V91.on){
 window.addEventListener('v86:sang',e=>v91TaoNgay(Number(e.detail && e.detail.ngay)||1));
 [...new Set(V91_VIEC.flat().map(v=>v.su_kien))].forEach(ten=>window.addEventListener(ten,()=>{
  const s=v91TrangThai(); if(!s) return; const ds=v91HomNay(); let doi=false;
  ds.forEach(v=>{if(v.su_kien!==ten || v.xong) return; v.co=Math.min(v.can,v.co+1); doi=true;
   if(v.co>=v.can){v.xong=true; PROF.money=(PROF.money||0)+42; if(typeof toast==='function') toast('Hoàn thành: '+v.ten+' · +42');}
  });
  if(!s.ngay.du3 && ds.every(v=>v.xong)){s.ngay.du3=true; PROF.money=(PROF.money||0)+110; if(typeof toast==='function') toast('Hôm nay thế là đủ rồi, mai chơi tiếp nhé!');}
  if(doi && typeof saveProfile==='function') saveProfile();
 }));
}

// Sổ nằm trong túi, không tạo nút nổi trên cảnh.
function v91So(tab){
 if(!V91.on) return;
 V91.soTab=tab || V91.soTab || 'the';
 if(!V91.dangVeSo) { v89Mo('so'); return; }
 const nd=V89.el.querySelector('.nd'), s=v91TrangThai(); if(!nd || !s) return;
 const el=document.createElement('div'); el.id='v91So'; el.style.cssText='font:16px/1.618 sans-serif;overflow-wrap:anywhere;color:#352515';
 const tieu=document.createElement('strong'); tieu.textContent='Sổ Khám Phá · '+Object.keys(s.the).length+'/'+V91_THE.length; el.appendChild(tieu);
 const tabs=document.createElement('div');
 [['the','Thẻ'],['bo','Bộ góp'],['ngay','Hôm nay']].forEach(([id,ten])=>{const b=document.createElement('button'); b.type='button';b.textContent=ten;b.style.cssText='min-width:44px;min-height:44px;font:16px sans-serif';b.onclick=()=>v91So(id);tabs.appendChild(b)});el.appendChild(tabs);
 if(V91.soTab==='the') V91_THE.forEach(t=>{const p=document.createElement('p');p.textContent=s.the[t.id] ? t.chu : '🔒 '+(V91_MON[t.mon]||t.mon)+' · '+(V91_VIEC_MO[t.nguon]||'Thử một hoạt động để mở thẻ');p.style.opacity=s.the[t.id]?'1':'.618';el.appendChild(p)});
 if(V91.soTab==='ngay') v91HomNay().forEach(v=>{const p=document.createElement('p');p.textContent=(v.xong?'✓ ':'')+v.ten+' · '+v.co+'/'+v.can;el.appendChild(p)});
 if(V91.soTab==='bo') V91_BO.forEach(bo=>{const section=document.createElement('section');const h=document.createElement('strong');h.textContent=bo.ten;section.appendChild(h);const state=s.bo[bo.id]||{gop:{}};bo.can.forEach(c=>{const b=document.createElement('button');b.type='button';b.style.cssText='display:block;min-height:44px;min-width:44px;font:16px sans-serif';b.textContent=c.id+' · '+(state.gop[c.id]||0)+'/'+c.n;b.onclick=()=>{v91Gop(bo.id,c.id);v91So('bo')};section.appendChild(b)});el.appendChild(section)});
 nd.replaceChildren(el);
}
if(V91.on && typeof V89_TAB !== 'undefined'){
 V89_TAB.push(['so','📔','Sổ']);
 const v91VeTuiCu=v89Ve;
 v89Ve=function(){v91VeTuiCu();if(V89.tab==='so'){V91.dangVeSo=true;try{v91So(V91.soTab)}finally{V91.dangVeSo=false}}};
}

// Những tình huống nhỏ nối tiếp cảnh kết bạn của người lớn.
const V91_BAI = [
 {npc:'co-lan',tim:1,the:'ban-be-0',loi:['Cô Lan đang đón cả lớp vào sân.','Em chào cô và giúp bạn xếp hàng nhé!','Một lời chào làm buổi sáng thêm vui.']},
 {npc:'thay-duc',tim:1,the:'ban-0',loi:['Thầy Đức xếp hai hàng ghế, mỗi hàng sáu chiếc.','Em đếm giúp thầy nhé!','Hai nhóm sáu là mười hai chiếc.']},
 {npc:'co-thu',tim:1,the:'ban-be-7',loi:['Cô Thư tìm từ thích hợp cho một câu chuyện.','Em tìm thêm một từ gần nghĩa nhé!','Những từ gần nghĩa giúp câu văn phong phú.']},
 {npc:'bac-nam',tim:1,the:'farm-2',loi:['Bác Nam thấy luống rau hơi khô.','Em giúp bác tưới quanh gốc nhé!','Rễ hút nước từ đất để nuôi cây.']},
 {npc:'co-tu',tim:1,the:'ban-1',loi:['Cô Tư cần tính giá ba bó rau.','Mỗi bó năm đồng, em nhẩm giúp cô nhé!','Ba lần năm là mười lăm đồng.']},
 {npc:'bac-ba',tim:1,the:'cau-1',loi:['Bác Ba quan sát cá chép dưới hồ.','Em thấy hai chiếc râu gần miệng cá không?','Chúng giúp cá tìm thức ăn.']},
 {npc:'chu-hai',tim:1,the:'cau-3',loi:['Chú Hải kể về cá trắm cỏ.','Em nhìn xem trong ao có những cây gì?','Cá trắm cỏ ăn các loại thực vật.']},
 {npc:'hoa-si-nam',tim:1,the:'ngam-3',loi:['Sau cơn mưa, họa sĩ Nam thấy cầu vồng.','Em cùng bác tìm các màu trên trời nhé!','Giọt nước tách ánh sáng thành nhiều màu.']}
];
function v91Canh(b){
 if(!V91.on || document.getElementById('v91Canh')) return;
 const el=document.createElement('div');el.id='v91Canh';el.setAttribute('role','dialog');
 el.style.cssText='position:fixed;z-index:90;left:50%;top:38.2%;transform:translateX(-50%);width:min(38.2vw,262px);max-height:38.2vh;overflow:auto;box-sizing:border-box;background:#fff8e6;border:2px solid #6b4a2a;border-radius:10px;padding:6px;color:#352515;font:16px/1.3 sans-serif';
 let i=0;const p=document.createElement('p'),next=document.createElement('button'),skip=document.createElement('button');
 next.textContent='Tiếp';skip.textContent='Bỏ qua';[next,skip].forEach(x=>{x.style.cssText='min-width:44px;min-height:44px;font:16px sans-serif';el.appendChild(x)});el.prepend(p);p.textContent=b.loi[i];
 const dong=()=>{el.remove();v91Mo(b.the)};next.onclick=()=>{i++;if(i>=b.loi.length) dong();else p.textContent=b.loi[i]};skip.onclick=dong;document.body.appendChild(el);
}
if(V91.on && typeof v86bMoCanh==='function'){
 const v91CanhCu=v86bMoCanh;
 v86bMoCanh=function(id,tim){
  const b=V91_BAI.find(x=>x.npc===id && x.tim===tim), result=v91CanhCu(id,tim);
  const modal=document.getElementById('v86bCanhModal');
  if(result && b && modal){const observer=new MutationObserver(()=>{if(!modal.isConnected){observer.disconnect();v91Canh(b)}});observer.observe(document.body,{childList:true})}
  return result;
 };
}
