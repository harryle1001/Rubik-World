// rooms/learn-coast.js — câu hỏi cho nội thất arch-coast (gộp vào learn.js → học thích ứng, ôn ngắt quãng như mọi câu khác).
// Mỗi câu: { s: môn, g: lớp, tag, q, c: [ĐÚNG, sai…], e: giải thích }. Tag: bien · hanghai · dinh · chua · thienvan · nangluong.
const X = (s, g, tag, q, a, w1, w2, w3, e) => ({ s, g, tag, q, c: [a, w1, w2, w3].filter(v => v != null), e });
export const COAST_Q = [
  // 🐠 sinh vật biển (thuỷ cung, chợ cá)
  X('kh', 2, 'bien', 'Cá thở bằng gì?', 'Mang', 'Phổi', 'Vây', 'Đuôi', 'Mang lọc ô-xi hoà tan trong nước; nước vào miệng, chảy qua mang ra ngoài.'),
  X('kh', 3, 'bien', 'Con nào KHÔNG phải là cá?', 'Cá voi', 'Cá thu', 'Cá ngừ', 'Cá hề', 'Cá voi là thú: thở bằng phổi, đẻ con và nuôi con bằng sữa.'),
  X('kh', 3, 'bien', 'Sao biển bị đứt một cánh thì sao?', 'Mọc lại cánh mới', 'Chết ngay', 'Hoá thành cá', 'Không sao, nhưng mãi thiếu cánh', 'Sao biển có khả năng tái sinh: cánh đứt mọc lại sau vài tháng.'),
  X('kh', 4, 'bien', 'Bạch tuộc có mấy xúc tu?', '8', '6', '10', '4', 'Bạch tuộc (octopus: octo = 8) có 8 xúc tu đầy giác hút; còn mực có 10.'),
  X('kh', 4, 'bien', 'Sứa được tạo nên phần lớn bởi…', 'Nước (khoảng 95 %)', 'Xương', 'Đá vôi', 'Mỡ', 'Cơ thể sứa gần như toàn nước, không có não, tim hay xương.'),
  X('kh', 5, 'bien', 'Rùa biển con nở trên bãi cát rồi làm gì?', 'Bò ra biển', 'Ở lại đào hang', 'Leo lên cây', 'Bay về tổ', 'Rùa con nở ban đêm, theo ánh trăng phản chiếu trên mặt biển mà bò ra khơi.'),
  X('kh', 5, 'bien', 'Cá ngựa đặc biệt vì con nào mang trứng?', 'Cá bố', 'Cá mẹ', 'Cả hai không', 'Cá ông', 'Cá ngựa mẹ đẻ trứng vào túi bụng cá bố; cá bố "mang thai" rồi sinh con.'),
  X('kh', 6, 'bien', 'Chuỗi thức ăn đúng ở biển là…', 'Tảo → tôm nhỏ → cá → cá mập', 'Cá mập → tảo → cá', 'Cá → tảo → tôm', 'Tôm → cá mập → tảo', 'Tảo tự làm thức ăn nhờ ánh sáng; con nhỏ ăn tảo, con lớn ăn con nhỏ.'),
  X('kh', 7, 'bien', 'Vì sao nước biển mặn?', 'Có muối hoà tan từ đất đá', 'Cá thải ra muối', 'Mưa mặn', 'Băng tan', 'Sông suối mang khoáng chất từ đất đá ra biển; nước bốc hơi, muối ở lại.'),
  // ⚓ hàng hải (nhà gác đèn, bến cảng)
  X('lsdl', 3, 'hanghai', 'Kim la bàn luôn chỉ về hướng nào?', 'Bắc', 'Đông', 'Tây', 'Mặt Trời', 'Kim nam châm của la bàn quay theo từ trường Trái Đất, đầu kim chỉ hướng Bắc.'),
  X('lsdl', 4, 'hanghai', 'Đèn hải đăng giúp tàu thuyền điều gì?', 'Biết bờ và đá ngầm ở đâu', 'Bắt cá nhiều hơn', 'Đi nhanh hơn', 'Sạc điện', 'Mỗi hải đăng có kiểu chớp riêng → thuyền trưởng nhận ra mình đang ở đâu.'),
  X('lsdl', 5, 'hanghai', '1 hải lý dài khoảng bao nhiêu mét?', '1 852 m', '1 000 m', '100 m', '5 000 m', '1 hải lý = 1 852 m (bằng 1 phút cung trên kinh tuyến Trái Đất).'),
  X('lsdl', 5, 'hanghai', 'Mỏ neo dùng để làm gì?', 'Giữ tàu đứng yên một chỗ', 'Lái tàu', 'Đo độ sâu', 'Bắt cá', 'Neo móc vào đáy biển, dây xích giữ tàu không bị sóng gió đẩy trôi.'),
  X('lsdl', 6, 'hanghai', 'Thuyền buồm có thể đi ngược gió bằng cách…', 'Chạy chữ chi (zíc zắc) chéo gió', 'Hạ buồm', 'Chạy lùi', 'Không thể', 'Buồm như cánh máy bay: gió chéo tạo lực kéo; đổi mạn liên tục để tiến lên.'),
  X('lsdl', 7, 'hanghai', 'Tín hiệu cấp cứu bằng mã Morse là…', 'SOS (··· — — — ···)', 'ABC', 'HELP', 'OK', 'SOS dễ gõ, dễ nhận ra: 3 chấm, 3 gạch, 3 chấm.'),
  // ⛩️ đình làng (Làng Cổ)
  X('lsdl', 3, 'dinh', 'Ngôi nhà chung của cả làng ngày xưa là…', 'Đình làng', 'Chợ', 'Nhà sàn', 'Lũy tre', 'Đình là nơi thờ Thành hoàng, họp việc làng, mở hội.'),
  X('lsdl', 4, 'dinh', '"Cây đa, bến nước, …" — vế còn lại là gì?', 'sân đình', 'mái chùa', 'cánh đồng', 'con đò', '"Cây đa, bến nước, sân đình" — 3 hình ảnh quen thuộc của làng Việt.'),
  X('lsdl', 5, 'dinh', 'Cột đình làng thường làm bằng gỗ gì quý, rất bền?', 'Gỗ lim', 'Gỗ thông', 'Tre', 'Gỗ dán', 'Gỗ lim nặng, cứng, chịu mối mọt — nhiều đình gỗ lim đã đứng vững hàng trăm năm.'),
  X('lsdl', 5, 'dinh', 'Chân cột đình kê trên vật gì để không mục?', 'Chân tảng bằng đá', 'Thùng nước', 'Đất ướt', 'Cát', 'Cột đặt trên chân tảng đá, không chôn xuống đất → không ẩm, không mục.'),
  X('lsdl', 6, 'dinh', 'Hoành phi là gì?', 'Bảng gỗ ngang khắc chữ treo trên cao', 'Đôi câu viết dọc', 'Cái trống to', 'Mái ngói cong', 'Hoành phi treo ngang; câu đối là 2 bảng dọc treo đối nhau hai bên cột.'),
  X('lsdl', 7, 'dinh', 'Góc mái đình cong vút lên gọi là gì?', 'Đầu đao', 'Bờ rào', 'Xà ngang', 'Ngạch cửa', 'Đầu đao cong như mũi thuyền, làm mái nặng mà vẫn trông thanh thoát.'),
  // 🍵 chùa – nhà trà (Rừng Thiền)
  X('lsdl', 3, 'chua', 'Khi vào chùa em nên…', 'Đi nhẹ, nói khẽ', 'Chạy nhảy', 'Hét to', 'Leo lên tượng', 'Chùa là nơi tĩnh lặng: đi nhẹ, nói khẽ, ăn mặc gọn gàng.'),
  X('kh', 4, 'chua', 'Cây chè (trà) dùng phần nào để pha nước uống?', 'Lá (búp non)', 'Rễ', 'Thân', 'Hoa', 'Người ta hái búp và lá non, sao khô rồi pha với nước sôi.'),
  X('kh', 5, 'chua', 'Hít thở sâu, chậm giúp cơ thể…', 'Bình tĩnh, tim đập đều hơn', 'Đói hơn', 'Mỏi chân', 'Cao lên', 'Thở chậm làm nhịp tim chậm lại, đầu óc thư thái, tập trung tốt hơn.'),
  X('lsdl', 6, 'chua', 'Chùa Một Cột ở Hà Nội có hình dáng giống…', 'Bông sen nở trên mặt nước', 'Con thuyền', 'Ngọn núi', 'Cây tre', 'Chùa dựng trên một cột đá giữa hồ, như đoá sen vươn lên.'),
  // 🔭 thiên văn (đài thiên văn)
  X('kh', 2, 'thienvan', 'Mặt Trời mọc ở hướng nào?', 'Đông', 'Tây', 'Bắc', 'Nam', 'Trái Đất quay từ tây sang đông nên ta thấy Mặt Trời mọc đằng đông, lặn đằng tây.'),
  X('kh', 3, 'thienvan', 'Hành tinh nào gần Mặt Trời nhất?', 'Sao Thuỷ', 'Trái Đất', 'Sao Mộc', 'Sao Hoả', 'Thứ tự: Thuỷ, Kim, Trái Đất, Hoả, Mộc, Thổ, Thiên Vương, Hải Vương.'),
  X('kh', 4, 'thienvan', 'Hành tinh có vành đai đẹp, rõ nhất là…', 'Sao Thổ', 'Sao Hoả', 'Sao Kim', 'Trái Đất', 'Vành Sao Thổ là hàng tỉ mảnh băng đá nhỏ quay quanh hành tinh.'),
  X('kh', 5, 'thienvan', 'Mặt Trăng tự phát sáng hay không?', 'Không, nó phản chiếu ánh Mặt Trời', 'Có, như bóng đèn', 'Chỉ ngày rằm', 'Chỉ khi có mây', 'Phần Mặt Trăng được Mặt Trời chiếu sáng thay đổi → ta thấy trăng khuyết, trăng tròn.'),
  X('kh', 6, 'thienvan', 'Trái Đất quay quanh Mặt Trời một vòng mất khoảng…', '365 ngày (1 năm)', '1 ngày', '30 ngày', '24 giờ', 'Quay quanh mình 1 vòng = 1 ngày; quay quanh Mặt Trời 1 vòng ≈ 365,25 ngày = 1 năm.'),
  X('kh', 7, 'thienvan', 'Kính thiên văn giúp nhìn rõ sao vì…', 'Gom được nhiều ánh sáng hơn mắt', 'Làm sao to ra thật', 'Kéo sao lại gần', 'Phát ra ánh sáng', 'Ống kính/gương lớn gom nhiều ánh sáng → thấy được sao mờ, xa.'),
  // ⚡ năng lượng – khoa học (TP Tương lai)
  X('kh', 3, 'nangluong', 'Nguồn năng lượng nào KHÔNG bao giờ cạn?', 'Ánh nắng Mặt Trời', 'Than đá', 'Dầu mỏ', 'Khí đốt', 'Nắng, gió, sóng là năng lượng tái tạo; than, dầu sẽ hết và gây ô nhiễm.'),
  X('kh', 4, 'nangluong', 'Tuabin gió biến gió thành…', 'Điện', 'Mưa', 'Nước', 'Ánh sáng', 'Gió quay cánh quạt → quay máy phát điện.'),
  X('kh', 5, 'nangluong', 'Tiết kiệm điện ở nhà, em nên…', 'Tắt đèn khi ra khỏi phòng', 'Mở tủ lạnh lâu', 'Bật quạt khi không ai ngồi', 'Để ti vi chạy cả đêm', 'Mỗi việc nhỏ cộng lại giúp giảm khói than, bảo vệ môi trường.'),
  X('kh', 6, 'nangluong', 'Toà nhà "xanh" dùng giếng trời để…', 'Lấy ánh sáng và gió tự nhiên', 'Chứa rác', 'Nuôi cá', 'Đỗ xe', 'Giếng trời đưa nắng và gió vào sâu trong nhà → bớt đèn, bớt máy lạnh.'),
];
