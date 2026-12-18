// ================= v78r · TIẾN TRÌNH & SƯU TẬP 1/3: dữ liệu — 6 năng lực theo chương, sổ sưu tập 65 mục, bạn bè =================
// Mọi tên toàn cục có tiền tố v78r / V78R. Tiền trong game, không bán gì bằng tiền thật.
// Tỷ lệ vàng: thưởng nhân φ mỗi chương; Bước Chân Nắng nhanh ×√φ; mốc tim 3 · 6 · 10.
const V78R_PHI = 1.618033988749895;
const V78R_COL = ['#f4f1ea', '#ffd23f', '#ff8a2b', '#e53935', '#43a047', '#1e88e5'];
const V78R_CNAME = ['Trắng', 'Vàng', 'Cam', 'Đỏ', 'Xanh lá', 'Xanh dương'];

// ---------- 6 năng lực (chương 1…6) ----------
const V78R_AB = [
  {k:'lamp',  ic:'🔦', n:'Đèn Ánh Sáng',   d:'Soi tan sương xám quanh em, thấy được đồ ẩn trong sương.', sec:'mist'},
  {k:'dash',  ic:'⚡', n:'Bước Chân Nắng', d:'Đi bộ nhanh hơn (×1,27). Bật/tắt được trong sổ.',           sec:'wind'},
  {k:'hop',   ic:'🦘', n:'Nhảy Cam',       d:'Nhảy qua rào thấp và khe nhỏ.',                              sec:'fence'},
  {k:'door',  ic:'🗝️', n:'Chìa Khoá Đỏ',   d:'Mở cửa màu đỏ dẫn tới khu vườn bí mật.',                    sec:'red'},
  {k:'talk',  ic:'🍃', n:'Lời Của Lá',     d:'Hiểu và nói chuyện được với muông thú, nhận nhiệm vụ phụ.',  sec:'wild'},
  {k:'water', ic:'🌊', n:'Bước Trên Sóng', d:'Đi trên mặt nước nông như đi trên cầu.',                      sec:'lagoon'}
];

// ---------- chỗ bí mật (toạ độ đảo mới, quanh cổng trường v46Gate) ----------
// dx, dy so với cổng trường. Mỗi chỗ cho 1 "Ô Rubik bí mật".
const V78R_SEC = {
  mist:   {ab:0, n:'Thung Lũng Sương',  ic:'🌫️', dx:-1650, dy:-2858, r:230},
  wind:   {ab:1, n:'Đường Chuông Gió',  ic:'🔔', dx:0,    dy:1800, b:[0, 1800, 0, 2220]},
  fence:  {ab:2, n:'Vườn Rào Thấp',     ic:'🌼', dx:1299, dy:-750, w:200, h:140},
  red:    {ab:3, n:'Vườn Cửa Đỏ',       ic:'🚪', dx:2140, dy:200,  w:220, h:150},
  wild:   {ab:4, n:'Bạn Muông Thú',     ic:'🐿️', dx:-869, dy:233},
  lagoon: {ab:5, n:'Cồn Cát Giữa Hồ',   ic:'🏝️', dx:1160, dy:-1958, r:130, ri:46}
};
// muông thú (vẽ trên đảo, gặp là ghi vào sổ; có năng lực Xanh lá thì nói chuyện được)
const V78R_ANI = [
  {id:'soc', ic:'🐿️', n:'Bạn Sóc', dx:-869, dy:233,
    hi:'Tớ đánh rơi 3 hạt dẻ quanh đây, em tìm giúp tớ nhé! Hạt dẻ nằm trong bãi cỏ gần gốc cây.',
    tip:'Sóc nhớ chỗ giấu hàng trăm hạt để ăn trong mùa đông. Hạt quên lấy có thể mọc thành cây mới!'},
  {id:'tho', ic:'🐇', n:'Bạn Thỏ', dx:560, dy:759,
    hi:'Ở phía nam có hai chiếc chuông gió. Chạm chuông thứ nhất rồi chạy thật nhanh tới chuông thứ hai nhé!',
    tip:'Thỏ có đôi tai dài giúp nghe rất xa, và răng cửa mọc dài suốt đời nên phải gặm cỏ, rau để mài răng.'},
  {id:'cu', ic:'🦉', n:'Bác Cú Mèo', dx:1900, dy:200,
    hi:'Phía đông có khu vườn tường cây, cửa màu đỏ khoá chặt. Ai có Chìa Khoá Đỏ mới vào được.',
    tip:'Cú mèo xoay đầu được khoảng 270 độ và săn mồi ban đêm nhờ đôi mắt to, tai rất thính.'},
  {id:'rua', ic:'🐢', n:'Cụ Rùa', dx:1340, dy:-1958,
    hi:'Giữa hồ kia có cồn cát nhỏ giấu một ô Rubik. Muốn tới phải bước được trên mặt nước.',
    tip:'Rùa thở bằng phổi. Rùa biển đi rất xa nhưng thường quay về đúng bãi biển nơi mình nở ra để đẻ trứng.'}
];
const V78R_NUT = [[-1020, 130], [-750, 410], [-950, 470]];   // hạt dẻ của Sóc (so với cổng)

// ---------- sổ sưu tập ----------
// cat: ani sinh vật · pla cây cỏ · kno thẻ kiến thức · kee kỷ vật · rub mảnh Rubik.  w = gợi ý nơi tìm.
const V78R_CAT = [['ani', '🐾', 'Sinh vật'], ['pla', '🌿', 'Cây cỏ'], ['kno', '🧠', 'Kiến thức'], ['kee', '🎁', 'Kỷ vật'], ['rub', '🧩', 'Mảnh Rubik']];
const V78R_DEX = [
  // sinh vật (12)
  {id:'soc', c:'ani', ic:'🐿️', n:'Sóc', w:'Bãi cỏ phía tây cổng trường', t:'Sóc có đuôi xù giúp giữ thăng bằng khi nhảy cành. Chúng giấu hạt để dành cho mùa đông.'},
  {id:'tho', c:'ani', ic:'🐇', n:'Thỏ', w:'Bãi cỏ phía nam', t:'Thỏ ăn cỏ, rau. Răng cửa của thỏ mọc dài suốt đời.'},
  {id:'cu', c:'ani', ic:'🦉', n:'Cú mèo', w:'Phía đông đảo', t:'Cú mèo săn chuột vào ban đêm, giúp bảo vệ mùa màng.'},
  {id:'rua', c:'ani', ic:'🐢', n:'Rùa', w:'Bên hồ phía đông bắc', t:'Mai rùa là bộ xương cứng bảo vệ cơ thể. Có loài rùa sống hơn 100 năm.'},
  {id:'koi', c:'ani', ic:'🐟', n:'Cá chép koi', w:'Ao cá koi', t:'Cá chép koi có nhiều màu đẹp và có thể sống rất lâu nếu nước sạch.'},
  {id:'heo', c:'ani', ic:'🐬', n:'Cá heo', w:'Ngoài biển', t:'Cá heo là động vật có vú, thở bằng phổi và gọi nhau bằng tiếng huýt.'},
  {id:'voi', c:'ani', ic:'🐋', n:'Cá voi', w:'Ngoài khơi xa', t:'Cá voi xanh là loài vật lớn nhất từng sống trên Trái Đất.'},
  {id:'muc', c:'ani', ic:'🦑', n:'Mực', w:'Dưới biển', t:'Mực có 10 xúc tu và phun mực đen để lẩn trốn kẻ săn mồi.'},
  {id:'chim', c:'ani', ic:'🕊️', n:'Chim bồ câu', w:'Bãi biển, quảng trường', t:'Bồ câu nhớ đường rất giỏi nên ngày xưa được dùng để đưa thư.'},
  {id:'buom', c:'ani', ic:'🦋', n:'Bướm', w:'Cánh đồng hoa, vườn', t:'Bướm nếm vị bằng chân và giúp hoa thụ phấn.'},
  {id:'ech', c:'ani', ic:'🐸', n:'Ếch', w:'Hồ sen, hồ nước', t:'Nòng nọc sống dưới nước, lớn lên mất đuôi, mọc chân thành ếch.'},
  {id:'ca', c:'ani', ic:'🎣', n:'Cá câu được', w:'Câu cá ở bến, ở hồ', t:'Cá thở bằng mang, lấy oxy hoà tan trong nước.'},
  // cây cỏ (10)
  {id:'sen', c:'pla', ic:'🪷', n:'Hoa sen', w:'Hồ sen', t:'Sen mọc từ bùn mà hoa vẫn thơm, sạch. Lá sen không thấm nước.'},
  {id:'lua', c:'pla', ic:'🌾', n:'Cây lúa', w:'Nông trại', t:'Lúa cho hạt gạo, lương thực chính của người Việt Nam.'},
  {id:'thong', c:'pla', ic:'🌲', n:'Cây thông', w:'Phố núi Đà Lạt', t:'Thông có lá kim, xanh quanh năm, chịu được lạnh.'},
  {id:'huong', c:'pla', ic:'🌻', n:'Hướng dương', w:'Cánh đồng hoa', t:'Một bông hướng dương có thể chứa hàng trăm hạt ăn được.'},
  {id:'tre', c:'pla', ic:'🎋', n:'Cây tre', w:'Vườn thiền', t:'Tre là một loài cỏ khổng lồ, có loài lớn gần 1 mét mỗi ngày.'},
  {id:'dao', c:'pla', ic:'🌸', n:'Hoa đào', w:'Khu vườn', t:'Hoa đào nở vào dịp Tết ở miền Bắc Việt Nam.'},
  {id:'dambut', c:'pla', ic:'🌺', n:'Hoa dâm bụt', w:'Khu dã ngoại', t:'Dâm bụt thường được trồng làm hàng rào, hoa có nhụy dài.'},
  {id:'nam', c:'pla', ic:'🍄', n:'Nấm sương', w:'Thung Lũng Sương (cần Đèn Ánh Sáng)', t:'Nấm không phải là cây: nấm không có lá xanh và không quang hợp. Không ăn nấm lạ nhé!'},
  {id:'co4', c:'pla', ic:'🍀', n:'Cỏ bốn lá', w:'Vườn Rào Thấp (cần Nhảy Cam)', t:'Cỏ ba lá đôi khi mọc ra lá thứ tư, rất hiếm gặp.'},
  {id:'xuong', c:'pla', ic:'🌵', n:'Xương rồng', w:'Vườn Cửa Đỏ (cần Chìa Khoá Đỏ)', t:'Xương rồng trữ nước trong thân; gai chính là lá biến đổi để đỡ mất nước.'},
  // thẻ kiến thức (24 = 6 chương × 4 màn) — nhận khi qua màn lần đầu
  {id:'c1-1', c:'kno', ic:'🌈', n:'Ánh sáng trắng có 7 màu', t:'Ánh sáng Mặt Trời trông trắng nhưng gồm nhiều màu. Qua lăng kính hay giọt mưa, nó tách thành cầu vồng: đỏ, cam, vàng, lục, lam, chàm, tím.'},
  {id:'c1-2', c:'kno', ic:'⚡', n:'Ánh sáng đi rất nhanh', t:'Ánh sáng đi khoảng 300.000 km mỗi giây. Ánh sáng Mặt Trời tới Trái Đất mất khoảng 8 phút 20 giây.'},
  {id:'c1-3', c:'kno', ic:'🌫️', n:'Sương mù là gì?', t:'Sương mù là vô số giọt nước rất nhỏ lơ lửng gần mặt đất, xuất hiện khi không khí ẩm bị lạnh đi.'},
  {id:'c1-boss', c:'kno', ic:'👀', n:'Vì sao ta nhìn thấy?', t:'Ta thấy một vật khi ánh sáng chiếu vào vật rồi hắt vào mắt. Trong bóng tối hoàn toàn, mắt không thấy gì.'},
  {id:'c2-1', c:'kno', ic:'☀️', n:'Mặt Trời là một ngôi sao', t:'Mặt Trời là ngôi sao gần Trái Đất nhất, cách chúng ta khoảng 150 triệu km.'},
  {id:'c2-2', c:'kno', ic:'🌻', n:'Hoa hướng dương', t:'Nụ hướng dương non xoay theo Mặt Trời trong ngày. Khi nở hẳn, hoa thường quay về hướng đông.'},
  {id:'c2-3', c:'kno', ic:'🔋', n:'Điện mặt trời', t:'Tấm pin mặt trời biến ánh nắng thành điện. Đây là nguồn năng lượng sạch, không làm khói bụi.'},
  {id:'c2-boss', c:'kno', ic:'🐝', n:'Ong và mật ong', t:'Ong hút mật hoa về tổ làm mật ong. Bay từ hoa này sang hoa khác, ong giúp cây thụ phấn để ra quả.'},
  {id:'c3-1', c:'kno', ic:'🥕', n:'Cà rốt và đôi mắt', t:'Màu cam của cà rốt đến từ beta-caroten. Cơ thể đổi chất này thành vitamin A giúp mắt khỏe.'},
  {id:'c3-2', c:'kno', ic:'🍊', n:'Quả cam và vitamin C', t:'Cam, bưởi, ổi có nhiều vitamin C giúp cơ thể khỏe mạnh và vết xước mau lành.'},
  {id:'c3-3', c:'kno', ic:'🍂', n:'Vì sao lá đổi màu?', t:'Mùa thu, cây ngừng làm chất diệp lục màu xanh. Màu vàng, cam vốn có trong lá lộ ra.'},
  {id:'c3-boss', c:'kno', ic:'🤸', n:'Nhảy xa an toàn', t:'Gập gối và vung tay giúp em bật xa hơn. Luôn khởi động trước khi chạy nhảy nhé!'},
  {id:'c4-1', c:'kno', ic:'❤️', n:'Trái tim chăm chỉ', t:'Tim như một chiếc bơm, đập khoảng 60–100 lần mỗi phút khi ta nghỉ. Vận động đều giúp tim khỏe.'},
  {id:'c4-2', c:'kno', ic:'🚦', n:'Đèn đỏ thì dừng lại', t:'Gặp đèn đỏ phải dừng, đèn xanh mới đi. Qua đường nhớ nhìn trái, nhìn phải và đi cùng người lớn.'},
  {id:'c4-3', c:'kno', ic:'🍓', n:'Hạt dâu tây ở bên ngoài', t:'Một quả dâu tây có khoảng 200 hạt nhỏ nằm ngay trên vỏ.'},
  {id:'c4-boss', c:'kno', ic:'🧱', n:'Vì sao gạch màu đỏ?', t:'Đất sét làm gạch có chứa sắt. Khi nung trong lò, sắt đổi màu làm viên gạch đỏ lên.'},
  {id:'c5-1', c:'kno', ic:'🍃', n:'Lá cây tự làm thức ăn', t:'Lá dùng ánh sáng, nước và khí cacbonic để làm đường nuôi cây và nhả ra khí oxy. Đó là quang hợp.'},
  {id:'c5-2', c:'kno', ic:'🌳', n:'Cây xanh làm mát', t:'Bóng cây che nắng, hơi nước thoát ra từ lá làm không khí quanh cây mát hơn.'},
  {id:'c5-3', c:'kno', ic:'🐛', n:'Từ sâu thành bướm', t:'Bướm lớn lên qua 4 giai đoạn: trứng → sâu → nhộng → bướm.'},
  {id:'c5-boss', c:'kno', ic:'♻️', n:'Phân loại rác', t:'Tách rác thành hữu cơ, tái chế và rác còn lại giúp giảm ô nhiễm và tiết kiệm tài nguyên.'},
  {id:'c6-1', c:'kno', ic:'🌊', n:'Hành tinh xanh', t:'Khoảng 71% bề mặt Trái Đất được nước bao phủ, phần lớn là đại dương.'},
  {id:'c6-2', c:'kno', ic:'🐬', n:'Cá heo thở bằng phổi', t:'Cá heo là động vật có vú, phải ngoi lên mặt nước để thở qua lỗ trên đỉnh đầu.'},
  {id:'c6-3', c:'kno', ic:'💧', n:'Vòng tuần hoàn của nước', t:'Nước bốc hơi thành mây, mây cho mưa, nước mưa chảy về sông rồi ra biển, cứ thế lặp lại.'},
  {id:'c6-boss', c:'kno', ic:'🌏', n:'Vì sao bầu trời xanh?', t:'Không khí làm ánh sáng xanh lam tán ra khắp nơi mạnh hơn các màu khác, nên bầu trời ban ngày có màu xanh.'},
  // kỷ vật cốt truyện (7)
  {id:'k1', c:'kee', ic:'🕯️', n:'Ngọn Nến Trắng', w:'Hoàn thành Chương 1', t:'Người Thầy Ánh Sáng trao ngọn nến nhỏ: "Em đã nhặt mảnh đầu tiên, các bạn còn chờ em ở phía trước."'},
  {id:'k2', c:'kee', ic:'🌞', n:'Huy Hiệu Nắng', w:'Hoàn thành Chương 2', t:'Huy hiệu ấm như nắng sớm, nhắc em hôm nay làm được một chút, mai làm thêm một chút.'},
  {id:'k3', c:'kee', ic:'🍁', n:'Chiếc Lá Cam', w:'Hoàn thành Chương 3', t:'Chiếc lá rơi xuống sau lần em cùng bạn bè nhảy qua dòng sông. Lần đầu nào cũng hơi run.'},
  {id:'k4', c:'kee', ic:'🗝️', n:'Chìa Khoá Đỏ', w:'Hoàn thành Chương 4', t:'Chiếc chìa nhỏ màu đỏ, mở cánh cửa em đã giúp bạn tìm thấy.'},
  {id:'k5', c:'kee', ic:'🌿', n:'Nhành Lá Biếc', w:'Hoàn thành Chương 5', t:'Nhành lá non xanh mướt. Lắng nghe muông thú, ta hiểu thiên nhiên hơn.'},
  {id:'k6', c:'kee', ic:'🐚', n:'Vỏ Ốc Biển Xanh', w:'Hoàn thành Chương 6', t:'Áp vỏ ốc vào tai, em nghe tiếng sóng thì thầm: "Cảm ơn bạn đã đưa màu trở lại."'},
  {id:'k7', c:'kee', ic:'💌', n:'Lá Thư Của Bóng Xám', w:'Kết bạn với Bóng Xám', t:'"Tớ từng xám vì cô đơn. Giờ tớ có bạn rồi, và tớ thấy mình có màu." — Bóng Xám'},
  // mảnh Rubik (12 = 6 mặt màu + 6 ô bí mật)
  {id:'r1', c:'rub', ic:'⬜', n:'Mặt Trắng', w:'Chương 1', t:'Mặt Rubik trắng tìm lại được. Vùng đất có lại ánh sáng!'},
  {id:'r2', c:'rub', ic:'🟨', n:'Mặt Vàng', w:'Chương 2', t:'Mặt Rubik vàng tìm lại được. Nắng ấm trở về!'},
  {id:'r3', c:'rub', ic:'🟧', n:'Mặt Cam', w:'Chương 3', t:'Mặt Rubik cam tìm lại được. Lá thu lại rực rỡ!'},
  {id:'r4', c:'rub', ic:'🟥', n:'Mặt Đỏ', w:'Chương 4', t:'Mặt Rubik đỏ tìm lại được. Hoa lại thắm sắc!'},
  {id:'r5', c:'rub', ic:'🟩', n:'Mặt Xanh lá', w:'Chương 5', t:'Mặt Rubik xanh lá tìm lại được. Cây cối lại xanh tươi!'},
  {id:'r6', c:'rub', ic:'🟦', n:'Mặt Xanh dương', w:'Chương 6', t:'Mặt Rubik xanh dương tìm lại được. Biển trời lại trong xanh!'},
  {id:'s-mist', c:'rub', ic:'⬜', n:'Ô bí mật: Sương', w:'Thung Lũng Sương', t:'Một ô Rubik nhỏ giấu trong sương. Đèn Ánh Sáng đã soi thấy nó!'},
  {id:'s-wind', c:'rub', ic:'🟨', n:'Ô bí mật: Gió', w:'Đường Chuông Gió', t:'Ô Rubik rơi ra khi hai chuông gió cùng reo.'},
  {id:'s-fence', c:'rub', ic:'🟧', n:'Ô bí mật: Rào', w:'Vườn Rào Thấp', t:'Ô Rubik nằm giữa luống hoa sau hàng rào thấp.'},
  {id:'s-red', c:'rub', ic:'🟥', n:'Ô bí mật: Cửa Đỏ', w:'Vườn Cửa Đỏ', t:'Ô Rubik đỏ trong khu vườn sau cánh cửa đỏ.'},
  {id:'s-wild', c:'rub', ic:'🟩', n:'Ô bí mật: Hạt Dẻ', w:'Nhiệm vụ của Bạn Sóc', t:'Bạn Sóc tặng ô Rubik để cảm ơn em đã tìm hạt dẻ.'},
  {id:'s-lagoon', c:'rub', ic:'🟦', n:'Ô bí mật: Hồ', w:'Cồn Cát Giữa Hồ', t:'Ô Rubik trên cồn cát nhỏ giữa hồ nước.'}
];
// tự ghi sổ khi tới các khu có sẵn (id khu v46 → mục sổ) và các nơi v70e đã ghi
const V78R_ZONE = {lotus:['sen', 'ech'], lake:['ech'], farm:['lua'], dalat:['thong'], flowerfield:['huong', 'buom'], zen:['tre'], garden:['dao', 'buom'], picnic:['dambut'], pond:['koi']};
const V78R_PLACE = {koi:'koi', dolphin:'heo', whale:'voi', squid:'muc', beach:'chim'};

// ---------- bạn bè (NPC có sẵn + Bóng Xám sau Chương 6) ----------
// ch = chương bạn ấy đồng hành (giúp xong chương +2 tim). m = 3 đoạn tâm sự ở 3 · 6 · 10 tim.
const V78R_FR = [
  {id:'uyen', ic:'👧', ch:1, n:'Mỹ Uyên', talk:['Hôm nay em học được điều gì mới thế?', 'Lớp trưởng như tớ cũng có lúc quên bài đấy, hihi.', 'Cùng nhau cố gắng nhé!'],
    m:['Tớ hay lo lắng khi phải nói trước lớp. Nói chuyện với em làm tớ thấy bình tĩnh hơn.', 'Cảm ơn em luôn giúp đỡ các bạn. Tớ học được ở em sự kiên nhẫn.', 'Em là người bạn tốt nhất của tớ ở Trường Rubik!']},
  {id:'thinh', ic:'🧒', ch:2, n:'Thịnh', talk:['Chạy thi tới gốc cây kia không?', 'Tớ vừa giải Rubik dưới 2 phút đó!', 'Nắng đẹp quá, ra sân chơi thôi!'],
    m:['Tớ thích chạy nhảy, nhưng ngồi học lâu thì khó lắm. Em có mẹo gì không?', 'Nhờ em mà tớ biết chia bài thành từng phần nhỏ, học dễ hơn hẳn!', 'Tớ sẽ luôn cổ vũ em, dù em làm gì đi nữa!']},
  {id:'khang', ic:'🚴', ch:3, n:'Khang', talk:['Xe đạp của tớ vừa được tra dầu, chạy êm ru!', 'Em đã thử nhảy qua rào thấp chưa?', 'Mùa thu là mùa tớ thích nhất.'],
    m:['Có lần tớ ngã xe, sợ không dám đạp nữa. Rồi tớ thử lại từng chút một.', 'Em dũng cảm thật đấy. Tớ muốn được như em.', 'Đi đâu cũng được, miễn là có em đi cùng!']},
  {id:'bich', ic:'👩‍🎨', ch:4, n:'Bích', talk:['Tớ đang vẽ một bức tranh toàn màu đỏ!', 'Em thích màu gì nhất?', 'Hoa dâm bụt ở khu dã ngoại đẹp lắm.'],
    m:['Tớ hay ngại khoe tranh của mình. Em là người đầu tiên tớ cho xem đấy.', 'Em khen tranh tớ, tớ vui cả ngày luôn!', 'Tớ vẽ tặng em bức tranh hai đứa mình. Giữ nhé!']},
  {id:'minh', ic:'🧑‍🔬', ch:5, n:'Minh', talk:['Em có biết lá cây tự làm thức ăn không?', 'Tớ đang tìm một con bọ rùa bảy chấm.', 'Muông thú cũng có tình cảm như mình đấy.'],
    m:['Tớ thích quan sát côn trùng, có bạn bảo tớ kỳ lạ. Em thì không, cảm ơn em.', 'Hai đứa mình cùng làm một cuốn sổ thiên nhiên nhé?', 'Sau này lớn lên, tớ muốn cùng em bảo vệ rừng!']},
  {id:'thien', ic:'🏊', ch:6, n:'Anh Thiện', talk:['Biển hôm nay lặng sóng, đẹp quá!', 'Đi biển nhớ mặc áo phao em nhé.', 'Cá heo thông minh lắm đấy.'],
    m:['Anh từng sợ nước, rồi anh học bơi cùng thầy và các bạn.', 'Em làm anh nhớ ngày đầu anh vào trường, cũng háo hức như em.', 'Dù sau này anh lên cấp trên, mình vẫn là anh em tốt nhé!']},
  {id:'ha', ic:'👩‍🏫', ch:0, n:'Cô Hà', talk:['Mỗi ngày tiến bộ một chút là giỏi lắm rồi.', 'Em giải Rubik được mấy tầng rồi?', 'Đừng sợ sai, sai là để học.'],
    m:['Cô rất vui khi thấy em chăm chỉ mỗi ngày.', 'Em biết giúp đỡ bạn bè, đó là điều cô quý nhất.', 'Cô tin em sẽ còn tiến xa. Cô luôn ở đây khi em cần!']},
  {id:'bong', ic:'☁️', ch:7, n:'Bóng Xám', npc:false, talk:['Tớ đang tập nhìn ngắm các màu sắc.', 'Màu em thích nhất là màu gì?', 'Có bạn thật là ấm áp.'],
    m:['Hồi trước chẳng ai nói chuyện với tớ. Cảm ơn em đã ghé thăm.', 'Hôm nay tớ thấy mình hơi… xanh xanh? Chắc là vì vui!', 'Em là người bạn đầu tiên của tớ. Mãi mãi luôn nhé!']}
];
const V78R_MILE = [3, 6, 10];
