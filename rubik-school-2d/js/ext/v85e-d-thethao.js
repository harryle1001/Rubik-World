// v85e · điểm E nhóm thể thao (Anti)
// Khu: field, bpad, skate, patin, basket, ski, giantchess + stadium, pool, archery, gym (cụm thể thao v65b)
(function(){
  if(typeof v85Act !== 'function') return;
  const sfx = k => { try { if(typeof v78fSfx === 'function') v78fSfx(k || 'pop'); } catch(e){} };
  const say = m => { try { toast(m); } catch(e){} };

  // --- 1. field (Sân bóng đá) ---
  v85Act({khu:'field', vat:'khan-dai-go', i:0, kieu:'leo', ray:[[.22, .90], [.52, .34]], tuDinh:'ngoi', nhan:'Leo cầu thang khán đài Tây', loi:'Ngồi hàng ghế cao cổ vũ hết mình!'});
  v85Act({khu:'field', vat:'khan-dai-go', i:1, kieu:'ngoi', ray:[[.52, .46]], nhan:'Ngồi khán đài Đông', loi:'Góc nhìn bao quát cả sân bóng!'});
  v85Act({khu:'field', vat:'ghe-du-bi-co-mai', kieu:'ngoi', ray:[[.48, .72]], nhan:'Ngồi ghế dự bị', loi:'Chờ HLV tung vào sân thôi!'});
  v85Act({khu:'field', vat:'khung-thanh', kieu:'treo', ray:[[.50, .28]], nhan:'Đu xà ngang khung thành', loi:'Bấm Space (⤒) để kéo xà như thủ môn!'});
  v85Act({khu:'field', vat:'bong-da', kieu:'lam', nhan:'Tâng bóng đá', chay:() => { sfx('pop'); say('⚽ Tâng bóng 1… 2… 3 nhịp cực khéo!'); }});
  v85Act({khu:'field', u:.50, v:.52, r:48, kieu:'ngam', nhan:'Nằm nghỉ giữa sân cỏ', loi:'Cỏ sân bóng êm quá, ngắm mây chút nào…'});

  // --- 2. bpad (Khu khinh khí cầu — tránh cửa Bay khinh khí cầu 0.50/0.89 & Chị Hương 0.53/1.07) ---
  v85Act({khu:'bpad', vat:'khinh-khi-cau-xanh-trang', kieu:'ngoi', ray:[[.50, .86]], nhan:'Ngồi giỏ khinh khí cầu xanh', loi:'Sẵn sàng cất cánh ngắm toàn đảo!'});
  v85Act({khu:'bpad', vat:'khinh-khi-cau-cau-vong', kieu:'ngoi', ray:[[.50, .86]], nhan:'Ngồi giỏ khinh khí cầu cầu vồng', loi:'Bảy sắc cầu vồng rực rỡ giữa trời!'});
  v85Act({khu:'bpad', vat:'khinh-khi-cau-do-vang', kieu:'ngoi', ray:[[.50, .86]], nhan:'Ngồi giỏ khinh khí cầu đỏ vàng', loi:'Kiểm tra đầu đốt khí nóng trước khi bay!'});
  v85Act({khu:'bpad', vat:'choi-ban-ve', kieu:'ngoi', ray:[[.50, .74]], nhan:'Ngồi trong chòi bán vé', loi:'Phát vé bay khinh khí cầu miễn phí!'});
  v85Act({khu:'bpad', vat:'bao-cat', kieu:'ngoi', ray:[[.50, .55]], nhan:'Ngồi nghỉ trên bao cát'});
  v85Act({khu:'bpad', vat:'bao-cat-3', kieu:'ngoi', ray:[[.50, .55]], nhan:'Ngồi nghỉ trên bao cát'});
  v85Act({khu:'bpad', u:.80, v:.24, r:44, kieu:'ngam', nhan:'Ngắm khinh khí cầu bay', loi:'Gió nhẹ thổi qua bãi khinh khí cầu.'});

  // --- 3. skate (Sân trượt ván — tránh cửa Bạn Long 0.50/1.05) ---
  v85Act({khu:'skate', vat:'doc-half-pipe', kieu:'cau-tuot', s:1.0, ray:[[.86, .88], [.74, .22]], ray2:[[.72, .22], [.48, .62], [.22, .48], [.22, .88]], nhan:'Trượt máng chữ U (Half-pipe)', loi:'Lao xuống máng cong cực đã!'});
  v85Act({khu:'skate', vat:'doc-nhay', kieu:'cau-tuot', s:.9, ray:[[.14, .92], [.25, .18]], ray2:[[.28, .18], [.86, .88]], nhan:'Trượt dốc nhảy ván', loi:'Lướt ván bay qua dốc!'});
  v85Act({khu:'skate', vat:'thanh-ray', kieu:'cau-tuot', s:.8, ray:[[.84, .84], [.80, .22]], ray2:[[.78, .22], [.20, .78]], nhan:'Trượt thanh ray (Grind)', loi:'Giữ thăng bằng trên thanh ray nào!'});
  v85Act({khu:'skate', vat:'ghe-bang', kieu:'ngoi', ray:[[.50, .56]], nhan:'Ngồi ghế sân trượt ván'});
  v85Act({khu:'skate', vat:'ghe-bang-2', kieu:'ngoi', ray:[[.50, .56]], nhan:'Ngồi ghế sân trượt ván'});
  v85Act({khu:'skate', vat:'van-truot-do', kieu:'nhun', tu:'nhun', nhan:'Tập bật ván trượt (Ollie)', loi:'Nhún chân bật ván lên cao nào!'});
  v85Act({khu:'skate', vat:'van-truot-xanh-la', kieu:'nhun', tu:'nhun', nhan:'Tập xoay ván trượt', loi:'Một cú Kickflip gọn gàng!'});

  // --- 4. patin (Sân trượt patin — tránh cửa Bạn Vy 0.50/1.05) ---
  v85Act({khu:'patin', vat:'san-patin-cong-bong-bay', kieu:'quay', tu:'truot', ray:[[.50, .62]], nhan:'Trượt vòng sân patin', loi:'Lướt êm qua cổng bóng bay nhiều màu!'});
  v85Act({khu:'patin', vat:'quay-thue-giay-loa-tu', kieu:'ngoi', ray:[[.45, .74]], nhan:'Thử giày tại quầy thuê patin', loi:'Chọn đôi giày patin vừa chân nhất!'});
  v85Act({khu:'patin', vat:'ghe-bang', kieu:'ngoi', ray:[[.50, .55]], nhan:'Ngồi buộc dây giày patin'});
  v85Act({khu:'patin', vat:'giay-patin-do', kieu:'lam', nhan:'Mang giày patin đỏ', chay:() => { sfx('pop'); say('🛼 Đã mang thử đôi giày patin đỏ rực!'); }});
  v85Act({khu:'patin', vat:'giay-patin-xanh-la', kieu:'lam', nhan:'Mang giày patin xanh', chay:() => { sfx('pop'); say('🛼 Giày patin xanh lướt siêu nhẹ!'); }});
  v85Act({khu:'patin', u:.22, v:.74, r:40, kieu:'ngam', nhan:'Ngồi nghỉ ngắm sân patin', loi:'Nhạc sôi động quá, trượt thêm vòng nữa nào!'});

  // --- 5. basket (Sân bóng rổ — tránh cửa Anh Dũng 0.50/1.05) ---
  v85Act({khu:'basket', vat:'khan-dai-thap', kieu:'leo', ray:[[.38, .88], [.55, .36]], tuDinh:'ngoi', nhan:'Leo lên khán đài bóng rổ', loi:'Ngồi hàng trên cổ vũ cú ném 3 điểm!'});
  v85Act({khu:'basket', vat:'ghe-bang', kieu:'ngoi', ray:[[.50, .52]], nhan:'Ngồi ghế nghỉ đội bóng rổ'});
  v85Act({khu:'basket', vat:'cot-ro', kieu:'nhun', ray:[[.50, .86]], nhan:'Bật nhảy úp rổ', loi:'Nhảy cao chạm bảng rổ nào!'});
  v85Act({khu:'basket', vat:'cot-ro-nghieng', kieu:'treo', ray:[[.50, .32]], nhan:'Đu vành rổ tập xà', loi:'Bấm Space (⤒) để kéo người lên vành rổ!'});
  v85Act({khu:'basket', vat:'xe-bong', kieu:'lam', nhan:'Nhồi bóng rổ', chay:() => { sfx('pop'); say('🏀 Bắt nhịp nhồi bóng thật đều tay!'); }});
  v85Act({khu:'basket', u:.78, v:.90, r:36, kieu:'ngoi', nhan:'Ngồi băng ghế dự bị'});
  v85Act({khu:'basket', u:.50, v:.52, r:42, kieu:'ngam', nhan:'Nghỉ giữa sân bóng rổ', loi:'Hít thở sâu trước hiệp đấu mới.'});

  // --- 6. ski (Sân trượt tuyết — tránh cửa Chị Tuyết 0.50/1.03) ---
  v85Act({khu:'ski', u:.46, v:.78, r:55, kieu:'cau-tuot', s:2.2,
    ray:[[.50, .95], [-1.6, -1.0], [.50, -3.0]],
    ray2:[[.50, -3.0], [-1.0, -2.0], [1.2, -1.0], [-0.6, .0], [.50, .95]],
    nhan:'Trượt dốc tuyết dài', loi:'Lướt ván zig-zag qua hàng cờ slalom!'});
  v85Act({khu:'ski', vat:'cong-xuat-phat', i:0, kieu:'leo', ray:[[.24, .94], [.50, .34]], tuDinh:'ngoi', nhan:'Leo cổng xuất phát đỉnh dốc', loi:'Từ đỉnh dốc nhìn xuống tuyết trắng mênh mông!'});
  v85Act({khu:'ski', vat:'cong-xuat-phat', i:1, kieu:'ngam', nhan:'Nghỉ tại cổng về đích', loi:'Hoàn thành lượt trượt an toàn rồi!'});
  v85Act({khu:'ski', vat:'lua-trai', kieu:'ngoi', ray:[[.50, .72]], nhan:'Sưởi ấm bên lửa trại', loi:'Lửa trại ấm áp giữa trời tuyết rơi!'});
  v85Act({khu:'ski', vat:'ban-go', kieu:'ngoi', ray:[[.50, .58]], nhan:'Ngồi bàn gỗ nghỉ sân tuyết'});
  v85Act({khu:'ski', vat:'van-ski', i:0, kieu:'lam', nhan:'Kiểm tra ván trượt tuyết', chay:() => { sfx('pop'); say('🎿 Ván trượt đã sáp mượt, sẵn sàng lao dốc!'); }});

  // --- 7. giantchess (Quảng trường cờ vua khổng lồ — tránh cửa Ông Tư 0.50/1.03) ---
  v85Act({khu:'giantchess', vat:'ghe-trong-tai', kieu:'leo', ray:[[.34, .95], [.54, .36]], tuDinh:'ngoi', nhan:'Leo lên ghế trọng tài', loi:'Quan sát cả bàn cờ khổng lồ từ trên cao!'});
  v85Act({khu:'giantchess', vat:'ghe-bang', kieu:'ngoi', ray:[[.50, .58]], nhan:'Ngồi ghế xem đấu cờ'});
  v85Act({khu:'giantchess', vat:'vua-trang', kieu:'leo', ray:[[.50, .95], [.50, .42]], tuDinh:'ngoi', nhan:'Leo tượng Vua Trắng', loi:'Đứng trên quân Vua Trắng quan sát thế trận!'});
  v85Act({khu:'giantchess', vat:'vua-den', kieu:'leo', ray:[[.50, .95], [.50, .42]], tuDinh:'ngoi', nhan:'Leo tượng Vua Đen', loi:'Góc nhìn chiến lược từ phe Đen!'});
  v85Act({khu:'giantchess', u:.58, v:.50, r:52, kieu:'ngam', nhan:'Đứng giữa bàn cờ khổng lồ', loi:'Cảm giác như đang hóa thân thành quân cờ thật!'});
  v85Act({khu:'giantchess', u:.85, v:.88, r:40, kieu:'ngoi', nhan:'Ngồi nghỉ góc bàn cờ'});

  // --- 8. stadium (Sân vận động Olympic — tránh cửa HLV Hùng 0.50/1.03) ---
  v85Act({khu:'stadium', u:.18, v:.06, r:52, kieu:'leo', ray:[[.50, .95], [.50, -.45]], tuDinh:'ngoi', nhan:'Leo cầu thang khán đài Tây', loi:'Khán đài Olympic rực rỡ cờ hoa!'});
  v85Act({khu:'stadium', u:.50, v:.05, r:52, kieu:'ngoi', ray:[[.50, .25]], nhan:'Ngồi khán đài trung tâm', loi:'Hò reo cổ vũ các vận động viên!'});
  v85Act({khu:'stadium', u:.82, v:.06, r:52, kieu:'leo', ray:[[.50, .95], [.50, -.45]], tuDinh:'ngoi', nhan:'Leo cầu thang khán đài Đông', loi:'Ngắm trọn đường chạy 6 làn!'});
  v85Act({khu:'stadium', u:.57, v:.39, r:46, kieu:'nhun', nhan:'Bật nhảy qua xà nhảy cao', loi:'Bật cao qua thanh xà rồi đáp xuống đệm êm!'});
  v85Act({khu:'stadium', u:.42, v:.44, r:44, kieu:'nhun', nhan:'Nhảy xa vào hố cát', loi:'Lấy đà và phóng mình vào hố cát!'});
  v85Act({khu:'stadium', u:.50, v:.56, r:52, kieu:'ngam', nhan:'Nằm ngắm trời giữa sân vận động', loi:'Gió mát lồng lộng giữa sân cỏ Olympic.'});
  v85Act({khu:'stadium', u:.50, v:.85, r:44, kieu:'lam', nhan:'Chạm vạch đích đường chạy', chay:() => { sfx('pop'); say('🏁 Cán đích Olympic! Thành tích thật ấn tượng!'); }});

  // --- 9. pool (Hồ bơi Olympic 5 làn) ---
  v85Act({khu:'pool', u:.91, v:.96, r:44, kieu:'leo', ray:[[.50, .95], [.50, -.38]], tuDinh:'ngoi', nhan:'Leo ghế cứu hộ hồ bơi', loi:'Quan sát an toàn cho cả 5 làn bơi!'});
  v85Act({khu:'pool', u:.35, v:.92, r:42, kieu:'ngam', nhan:'Nằm ghế phơi nắng bên hồ', loi:'Nắng ấm và làn nước xanh mát rượi!'});
  v85Act({khu:'pool', u:.57, v:.92, r:42, kieu:'ngam', nhan:'Nằm nghỉ trên ghế hồ bơi', loi:'Thư giãn sau những vòng bơi sảng khoái.'});
  v85Act({khu:'pool', u:.25, v:.96, r:40, kieu:'ngoi', nhan:'Ngồi nghỉ dưới dù che nắng'});
  v85Act({khu:'pool', u:.04, v:.50, r:42, kieu:'nhun', nhan:'Nhún trên bục xuất phát bơi', loi:'Chuẩn bị tư thế… sẵn sàng phóng xuống nước!'});

  // --- 10. archery (Trường bắn cung) ---
  v85Act({khu:'archery', u:.10, v:.26, r:44, kieu:'lam', nhan:'Tập ngắm bắn cung (làn 1)', chay:() => { sfx('pop'); say('🎯 Kéo dây cung, nín thở… trúng hồng tâm!'); }});
  v85Act({khu:'archery', u:.10, v:.52, r:44, kieu:'lam', nhan:'Tập ngắm bắn cung (làn 3)', chay:() => { sfx('pop'); say('🏹 Một mũi tên bay thẳng vào vòng 10 điểm!'); }});
  v85Act({khu:'archery', u:.10, v:.78, r:42, kieu:'ngoi', nhan:'Ngồi nghỉ cạnh giá để cung', loi:'Kiểm tra lại dây cung và ống tên.'});
  v85Act({khu:'archery', u:.86, v:.50, r:48, kieu:'lam', nhan:'Kiểm tra bia bắn cung', chay:() => { sfx('pop'); say('🎯 Mặt bia rơm tròn vành vạnh, sẵn sàng thi đấu!'); }});

  // --- 11. gym (Nhà thi đấu thể dục dụng cụ) ---
  v85Act({khu:'gym', u:.73, v:.78, r:48, kieu:'treo', ray:[[.50, .25]], nhan:'Tập xà kép', loi:'Bấm Space (⤒) để kéo người trên xà kép!'});
  v85Act({khu:'gym', u:.48, v:.18, r:46, kieu:'treo', ray:[[.50, .25]], nhan:'Đu vòng treo thể dục', loi:'Bấm Space (⤒) để kéo xà trên vòng treo!'});
  v85Act({khu:'gym', u:.73, v:.41, r:48, kieu:'leo', ray:[[-1.2, .95], [.50, .35], [1.6, .35]], tuDinh:'nhun', nhan:'Đi trên cầu thăng bằng', loi:'Giữ thăng bằng thật khéo trên thanh gỗ!'});
  v85Act({khu:'gym', u:.29, v:.48, r:50, kieu:'nhun', nhan:'Nhào lộn trên thảm tự do', loi:'Bật nhảy êm ái trên tấm thảm xanh!'});
  v85Act({khu:'gym', u:.31, v:.81, r:42, kieu:'nhun', nhan:'Bật ván dậm nhảy chống', loi:'Chạy đà và bật ván thật cao nào!'});
})();
