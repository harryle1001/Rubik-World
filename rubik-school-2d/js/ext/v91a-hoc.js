// v91 · dữ liệu học qua việc làm; khóa là giá trị sự kiện hiện có.
const V91 = {on: !/[?&]nov91(&|$)/.test(location.search), PHI: 1.61803, thongBaoLuc: 0};
const V91_DU_LIEU = [
 ['farm','sinh-hoc',[
 ['ca-rot','Cà rốt là rễ củ, nơi cây dự trữ chất dinh dưỡng.'],['cai-xanh','Lá cải hấp thụ ánh sáng để giúp cây tạo chất dinh dưỡng.'],['xa-lach','Rễ cây hút nước và muối khoáng từ đất.'],['hanh-la','Lá hành có màu xanh nhờ chất diệp lục.'],['ca-chua','Quả cà chua chứa hạt, giúp cây sinh sản.'],['dua-leo','Hoa dưa leo cần được thụ phấn để tạo quả.'],['ot','Hạt ớt có thể nảy mầm khi đủ nước, không khí và nhiệt độ phù hợp.'],['khoai-tay','Củ khoai tây là phần thân biến đổi nằm dưới đất.'],['ngo','Ngô là cây có hoa; hạt ngô nằm trên bắp.'],['lua','Cây lúa cần nước và ánh sáng để sinh trưởng.']]],
 ['cau','moi-truong',[
 ['Cá rô phi','Cá rô phi sống được trong nhiều môi trường nước khác nhau.'],['Cá chép','Cá chép có râu gần miệng giúp tìm thức ăn.'],['Cá vàng','Cá vàng thở bằng mang, lấy ôxy hòa tan trong nước.'],['Cá trắm cỏ','Cá trắm cỏ ăn thực vật như cỏ và lá non.'],['Cá trê','Cá trê thường tìm thức ăn ở gần đáy nước.'],['Cá mè','Một số loài cá mè lọc sinh vật phù du làm thức ăn.'],['Cá lóc','Cá lóc ăn các động vật nhỏ trong môi trường nước.'],['Cá rô đồng','Cá rô đồng có cơ quan hô hấp phụ giúp lấy thêm ôxy từ không khí.'],['Cá koi','Cá koi là một giống cá chép được nuôi làm cảnh.'],['Rùa nhỏ (thả lại hồ)','Rùa thở bằng phổi nên cần ngoi lên mặt nước để lấy không khí.']]],
 ['nau','khoa-hoc',[
 ['vk-canhrau','Rau cung cấp chất xơ và nhiều vitamin cho cơ thể.'],['vk-trungchien','Trứng là nguồn cung cấp chất đạm.'],['vk-cakho','Cá cung cấp chất đạm cho cơ thể.'],['vk-sinhtoxoai','Xoài chín chứa vitamin và chất xơ.'],['vk-canhchua','Rửa tay trước khi nấu giúp hạn chế vi khuẩn vào thức ăn.'],['vk-comchien','Gạo là thực phẩm cung cấp nhiều chất bột đường.'],['vk-nomdualeo','Rau quả cần được rửa sạch trước khi ăn.'],['vk-chengo','Ngô cung cấp chất bột đường cho cơ thể.'],['vk-bapnuong','Nhiệt làm thức ăn nóng lên khi nướng.'],['vk-khoainuong','Khoai lang cung cấp chất bột đường và chất xơ.']]],
 ['ban','toan',[
 ['ca-rot-sp','Bán hai củ giá 6 đồng mỗi củ thì thu được 12 đồng.'],['cai-xanh-sp','Ba bó rau giá 5 đồng mỗi bó có giá 15 đồng.'],['xa-lach-sp','Hai bó giá 5 đồng mỗi bó có giá 10 đồng.'],['hanh-la-sp','Bốn bó hành giá 3 đồng mỗi bó có giá 12 đồng.'],['ca-chua-sp','Hai quả giá 8 đồng mỗi quả có giá 16 đồng.'],['dua-leo-sp','Hai quả giá 7 đồng mỗi quả có giá 14 đồng.'],['ot-sp','Ba quả giá 6 đồng mỗi quả có giá 18 đồng.'],['khoai-tay-sp','Ba củ giá 7 đồng mỗi củ có giá 21 đồng.'],['ngo-sp','Hai bắp giá 13 đồng mỗi bắp có giá 26 đồng.'],['lua-sp','Hai phần lúa giá 9 đồng mỗi phần có giá 18 đồng.']]],
 ['ngam','dia-li',[
 ['binh-minh','Mặt Trời mọc ở phía đông và lặn ở phía tây.'],['hoang-hon','Hoàng hôn là khoảng thời gian quanh lúc Mặt Trời lặn.'],['sao-bang','Sao băng là vệt sáng do vật thể nhỏ đi vào khí quyển.'],['cau-vong','Giọt nước làm ánh sáng Mặt Trời bị tách thành nhiều màu.'],['trang-tron','Trăng tròn xuất hiện khi ta thấy gần như toàn bộ mặt sáng của Mặt Trăng.'],['duoi-mua','Mưa hình thành khi các giọt nước trong mây đủ lớn để rơi xuống.'],['may-thu','Mây gồm những giọt nước rất nhỏ hoặc tinh thể băng.'],['dem-sao','Các vì sao là những thiên thể phát sáng.'],['bien-dem','Gió trên mặt nước có thể tạo ra sóng.'],['dan-chim','Chim có lông vũ và đẻ trứng.']]],
 ['ban-be','tieng-viet',[
 ['co-lan','Lời chào lễ phép thể hiện sự tôn trọng người đối diện.'],['thay-duc','Khi chưa hiểu, em có thể lịch sự đặt câu hỏi.'],['bac-nam','Từ láy có các tiếng giống nhau về âm hoặc vần.'],['co-tu','Lời cảm ơn thể hiện sự biết ơn.'],['ban-minh','Một câu kể thường dùng để kể hoặc giới thiệu sự việc.'],['ban-vy','Khi bạn nói, lắng nghe giúp em hiểu bạn hơn.'],['ban-long','Dấu hỏi đặt ở cuối câu hỏi.'],['ban-nhi','Từ đồng nghĩa là những từ có nghĩa giống hoặc gần giống nhau.'],['ban-han','Chia sẻ và nói lời xin lỗi giúp bạn bè hiểu nhau hơn.'],['chi-mai','Khi kể chuyện, em có thể nói rõ sự việc theo thứ tự.']]]
];
const V91_THE = V91_DU_LIEU.flatMap(([nguon, mon, ds]) => ds.map(([khoa, chu], i) => ({id:nguon+'-'+i, mon, nguon, khoa, chu})));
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
