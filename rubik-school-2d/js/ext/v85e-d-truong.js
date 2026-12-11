// v85e · điểm E nhóm trường: rubik, chess, music, hall, rubikyard, office, attend, elec + sân trường (yard), Cây Thần Kỳ (v66t), Tháp Rubik 81 (tower81)
// Ghi chú: v85-choi (atlas sân chơi mới) chưa có commit dữ liệu ảnh nên dùng khu vui chơi v64sPlay + vật hiện có; bổ sung khi v85-choi xong.

(() => {
  const act = o => v85Act(o);

  // ---------- 1. rubik (Lớp Rubik, 320×240, cửa dưới u=0.50 v=0.92..1.0) ----------
  act({khu:'rubik', vat:'ban-giao-vien-rubik', kieu:'leo', ray:[[.5, .98], [.5, .56]], tuDinh:'dung', ic:'🧑‍🏫', nhan:'Lên bục giảng Rubik', loi:'Hôm nay em làm thầy cô dạy công thức R U R\' U\'!'});
  act({khu:'rubik', vat:'tham-tap-bam-gio', kieu:'lam', ic:'⏱️', nhan:'Bấm giờ giải Rubik', chay:() => { if(typeof openLab === 'function') openLab('3'); else if(typeof openRubik === 'function') openRubik(); }});
  act({khu:'rubik', vat:'tu-cup-kinh', kieu:'ngam', ic:'🏆', nhan:'Ngắm tủ cúp Rubik', loi:'Nhiều cúp vàng quá, cố gắng giành thêm nhé!'});
  // 6 bàn học sinh (SEAT_RUBIK) — giữ v ≤ 0.855 ở hàng dưới để đứng dậy không chạm tường dưới
  [[.219, .617], [.50, .617], [.781, .617], [.219, .855], [.50, .855], [.781, .855]].forEach(([u, v], i) => {
    act({khu:'rubik', u, v, r:26, kieu:'ngoi', ic:'🪑', nhan:'Ngồi bàn học ' + (i + 1), loi:'Ngồi ngay ngắn tập xoay Rubik 3×3!'});
  });

  // ---------- 2. chess (Khu cờ vua, 290×240, cửa dưới u=0.55) ----------
  act({khu:'chess', vat:'ghe-dau', kieu:'ngoi', nhan:'Ngồi ghế cờ vua', loi:'Ngồi suy nghĩ nước cờ tiếp theo…'});
  act({khu:'chess', vat:'ban-co-go-2-ghe', kieu:'ngoi', nhan:'Ngồi bàn cờ gỗ', loi:'Sẵn sàng khai cuộc nào!'});
  act({khu:'chess', vat:'ban-co-da', kieu:'lam', ic:'♟️', nhan:'Chơi cờ vua', chay:() => { if(typeof v45PlayChess === 'function') v45PlayChess(); else if(typeof openChess === 'function') openChess(); }});
  act({khu:'chess', vat:'bang-xep-hang', kieu:'ngam', ic:'📋', nhan:'Xem bảng xếp hạng cờ', loi:'Ai đang dẫn đầu câu lạc bộ cờ vua đây?'});
  // 5 bàn cờ trong lớp (CHESS_T)
  [[.19, .33], [.50, .33], [.81, .33], [.345, .69], [.655, .69]].forEach(([u, v], i) => {
    act({khu:'chess', u, v, r:26, kieu:'ngoi', ic:'♟️', nhan:'Ngồi bàn cờ ' + (i + 1), loi:'Cầm quân trắng đi trước nhé!'});
  });

  // ---------- 3. music (Khu âm nhạc, 360×240, sân khấu v=0.10..0.44, cửa dưới u=0.50) ----------
  act({khu:'music', vat:'dan-piano', kieu:'lam', ic:'🎹', nhan:'Ngồi đàn piano', chay:() => { if(typeof openMusic === 'function') openMusic('piano'); }});
  act({khu:'music', vat:'guitar', kieu:'lam', ic:'🎸', nhan:'Chơi đàn guitar', chay:() => { if(typeof openMusic === 'function') openMusic('guitar'); }});
  act({khu:'music', vat:'bo-trong', kieu:'ngoi', ic:'🥁', nhan:'Ngồi đánh trống', loi:'Tùng tùng cheng — giữ nhịp thật đều nhé!'});
  act({khu:'music', vat:'dan-tranh', kieu:'ngoi', ic:'🎶', nhan:'Ngồi gảy đàn tranh', loi:'Tiếng đàn tranh ngân vang dịu êm…'});
  act({khu:'music', vat:'ghe-tron', kieu:'ngoi', nhan:'Ngồi ghế phòng nhạc'});
  act({khu:'music', vat:'chan-micro', i:0, kieu:'leo', ray:[[.5, .98], [.5, .58]], tuDinh:'dung', ic:'🎤', nhan:'Lên sân khấu hát', loi:'Hát vang một khúc ca vui nào!'});

  // ---------- 4. hall (Hội trường lớn, 370×600, cửa trái u=0.07 v=0.567) ----------
  act({khu:'hall', vat:'san-khau-man-do', kieu:'leo', ray:[[.5, .98], [.5, .64]], tuDinh:'dung', ic:'🎭', nhan:'Lên sân khấu hội trường', loi:'Ánh đèn sân khấu sáng rực rồi!'});
  act({khu:'hall', vat:'buc-phat-bieu', kieu:'leo', ray:[[.5, .98], [.5, .56]], tuDinh:'dung', ic:'🎙️', nhan:'Đứng lên bục phát biểu', loi:'Xin chào toàn thể các bạn học sinh trường Rubik!'});
  act({khu:'hall', vat:'cum-ghe-khan-gia', kieu:'ngoi', nhan:'Ngồi ghế khán giả', loi:'Ngồi hàng ghế khán giả chờ tiết mục hay!'});
  act({khu:'hall', vat:'ghe-go', kieu:'ngoi', nhan:'Ngồi ghế gỗ'});
  act({khu:'hall', vat:'cup-tren-be', kieu:'ngam', ic:'🏆', nhan:'Ngắm cúp danh dự', loi:'Cúp vinh danh của Hội trường lớn!'});

  // ---------- 5. rubikyard (Sân Rubik, 320×220, mở) ----------
  act({khu:'rubikyard', vat:'ghe-do', kieu:'ngoi', nhan:'Ngồi ghế đỏ'});
  act({khu:'rubikyard', vat:'ghe-xanh-duong', kieu:'ngoi', nhan:'Ngồi ghế xanh dương'});
  act({khu:'rubikyard', vat:'ghe-xanh-la', kieu:'ngoi', nhan:'Ngồi ghế xanh lá'});
  act({khu:'rubikyard', vat:'ghe-vang', kieu:'ngoi', nhan:'Ngồi ghế vàng'});
  act({khu:'rubikyard', vat:'buc-trao-giai', kieu:'leo', ray:[[.5, .98], [.5, .3]], tuDinh:'dung', nhan:'Đứng lên bục trao giải', loi:'Nhà vô địch Rubik đây!'});
  act({khu:'rubikyard', vat:'dong-ho-thi-dau', kieu:'lam', ic:'⏱️', nhan:'Thi bấm giờ Rubik', chay:() => { if(typeof openRubik === 'function') openRubik(); }});
  act({khu:'rubikyard', vat:'rubik-khong-lo', kieu:'ngam', ic:'🧊', nhan:'Ngắm khối Rubik khổng lồ', loi:'Khối Rubik khổng lồ giữa sân tập!'});
  act({khu:'rubikyard', vat:'leu-ban-thi', kieu:'ngoi', ic:'⛺', nhan:'Nghỉ ở lều ban thi', loi:'Nghỉ tay uống nước trước lượt thi mới.'});

  // ---------- 6. office (Văn phòng, 290×220, cửa trên u=0.50 v=0.11) ----------
  act({khu:'office', vat:'sofa', kieu:'ngoi', nhan:'Ngồi ghế sofa', loi:'Ghế sofa văn phòng êm ghê!'});
  act({khu:'office', vat:'ban-may-tinh', kieu:'ngoi', nhan:'Ngồi bàn máy tính', loi:'Xem bảng điểm thi đua của lớp…'});
  act({khu:'office', vat:'ke-sach', kieu:'ngam', ic:'📚', nhan:'Xem kệ sách văn phòng', loi:'Nhiều hồ sơ và sách hay của ban giám hiệu.'});
  act({khu:'office', vat:'bang-ghim', kieu:'ngam', ic:'📌', nhan:'Xem bảng tin văn phòng', loi:'Lịch hoạt động tuần này của trường!'});
  act({khu:'office', u:.24, v:.58, r:26, kieu:'ngoi', ic:'🪑', nhan:'Ngồi bàn Cô Ngọc', loi:'Thưa cô, em nộp bài tập ạ!'});
  act({khu:'office', u:.76, v:.58, r:26, kieu:'ngoi', ic:'🪑', nhan:'Ngồi bàn Cô Lai', loi:'Cùng cô kiểm tra sổ điểm nhé!'});

  // ---------- 7. attend (Khu điểm danh, 380×170) ----------
  act({khu:'attend', vat:'ban-diem-danh', kieu:'ngoi', nhan:'Ngồi bàn điểm danh', loi:'Trực ban điểm danh buổi sáng!'});
  act({khu:'attend', vat:'trong-truong', kieu:'lam', ic:'🥁', nhan:'Đánh trống trường', chay:() => { try { if(typeof v78fSfx === 'function') v78fSfx('pop'); toast('🥁 Tùng! Tùng! Tùng! Giờ học bắt đầu rồi!'); } catch(e){} }});
  act({khu:'attend', vat:'cot-co', kieu:'ngam', ic:'🏳️', nhan:'Đứng nghiêm chào cờ', loi:'Chào cờ đầu tuần thật trang nghiêm!'});
  act({khu:'attend', vat:'bang-trang-chan', kieu:'ngam', ic:'📋', nhan:'Xem bảng thông báo', loi:'Bảng thông báo thi đua buổi sáng.'});

  // ---------- 8. elec (Lớp lắp ráp điện, 340×240, cửa dưới u=0.50) ----------
  act({khu:'elec', vat:'ban-thuc-hanh', kieu:'ngoi', ic:'🔌', nhan:'Ngồi bàn thực hành điện', loi:'Cẩn thận nối đúng cực âm dương nhé!'});
  act({khu:'elec', u:.54, v:.20, r:26, kieu:'leo', ray:[[.5, .98], [.5, .52]], tuDinh:'dung', ic:'🧑‍🏫', nhan:'Lên bục giảng lớp điện', loi:'Hôm nay cả lớp lắp mạch đèn LED và robot!'});
  act({khu:'elec', vat:'robot', kieu:'ngam', ic:'🤖', nhan:'Thử robot lắp ráp', loi:'Robot nhấp nháy đèn sẵn sàng chạy dò line!'});
  act({khu:'elec', vat:'may-in-3d', kieu:'ngam', ic:'🖨️', nhan:'Xem máy in 3D', loi:'Máy in 3D đang tạo linh kiện vỏ robot…'});
  act({khu:'elec', vat:'tu-linh-kien', kieu:'ngam', ic:'🧰', nhan:'Xem tủ linh kiện', loi:'Đủ pin, LED, điện trở, bánh răng cho mọi mạch!'});
  // 7 bàn học sinh (SEAT_ELEC)
  [[.147, .567], [.388, .567], [.629, .567], [.871, .567], [.147, .855], [.388, .855], [.629, .855]].forEach(([u, v], i) => {
    act({khu:'elec', u, v, r:26, kieu:'ngoi', ic:'⚡', nhan:'Ngồi bàn lắp mạch ' + (i + 1), loi:'Kiểm tra lại dây nối trước khi bật công tắc!'});
  });

  // ---------- 9. Sân trường (yard — Khu vui chơi v64sPlay + ao cá + vườn + sân bóng rổ + quảng trường) ----------
  const CX = typeof V46L === 'object' ? V46L.CX : 12200;
  const CY = typeof V46L === 'object' ? V46L.CY : 12200;
  // Khu vui chơi trong sân trường (x0=CX+1200, y0=CY-700, 330×204)
  const px = CX + 1200, py = CY - 700;
  act({khu:'yard', x:px + 51, y:py + 122, r:38, kieu:'cau-tuot', ray:[[.5, .98], [.5, -1.25]], ray2:[[1.075, -1.25], [2.975, .98]], s:1.4, ic:'🛝', nhan:'Chơi cầu tuột', loi:'Leo thang lên rồi trượt vèo xuống!'});
  act({khu:'yard', x:px + 238, y:py + 126, r:26, kieu:'du', ray:[[.5, .3]], ic:'🪢', nhan:'Chơi xích đu', loi:'Đu cao chạm gió sân trường!'});
  act({khu:'yard', x:px + 272, y:py + 126, r:26, kieu:'du', ray:[[.5, .3]], ic:'🪢', nhan:'Chơi xích đu', loi:'Cùng bạn đu nhịp nhàng nào!'});
  act({khu:'yard', x:px + 48, y:py + 172, r:30, kieu:'bap-benh', ic:'⚖️', nhan:'Chơi bập bênh'});
  act({khu:'yard', x:px + 152, y:py + 172, r:30, kieu:'bap-benh', ic:'⚖️', nhan:'Chơi bập bênh'});
  // Ao cá sân trường (x0=CX+704, y0=CY+420, 288×192, cầu gỗ px=x0+162)
  const ax = CX + 704, ay = CY + 420;
  act({khu:'yard', x:ax + 178, y:ay + 194, r:36, kieu:'lam', ic:'🎣', nhan:'Câu cá', chay:a => typeof v85sCau === 'function' ? v85sCau(a) : (typeof openFishing === 'function' && openFishing('pond'))});
  act({khu:'yard', x:ax + 96, y:ay + 198, r:34, kieu:'ngoi', ic:'🐟', nhan:'Ngồi ngắm ao cá', loi:'Cá bơi tung tăng dưới cầu gỗ…'});
  // Vườn trường (x0=CX-1200, y0=CY+70, 360×222, đài phun nước tâm φ)
  const gx = CX - 1200, gy = CY + 70;
  act({khu:'yard', x:gx + 223, y:gy + 172, r:36, kieu:'ngoi', ic:'⛲', nhan:'Ngồi bên đài phun nước', loi:'Tiếng nước chảy róc rách giữa vườn hoa.'});
  act({khu:'yard', x:gx + 90, y:gy + 70, r:36, kieu:'ngam', ic:'🌷', nhan:'Ngắm vườn hoa trường', loi:'Hoa nở rực rỡ bốn mùa!'});
  // Vườn rau trường (x0=CX+1080, y0=CY+450, 230×142)
  act({khu:'yard', x:CX + 1195, y:CY + 521, r:40, kieu:'lam', ic:'🥬', nhan:'Chăm sóc vườn rau', chay:() => { if(typeof openGarden === 'function') openGarden(); }});
  // Sân bóng rổ trường (x0=CX+600, y0=CY-210, 300×186)
  act({khu:'yard', x:CX + 750, y:CY - 117, r:42, kieu:'nhun', ic:'🏀', nhan:'Tập bật nhảy ném rổ', loi:'Nhảy cao lên ném bóng vào rổ nào!'});
  // Sân trường & quảng trường cổng trường (tránh attend, V40, cột cổng)
  act({khu:'yard', x:CX - 430, y:CY - 340, r:40, kieu:'ngam', ic:'☁️', nhan:'Nằm ngắm mây sân trường', loi:'Gió lồng lộng giữa sân trường rộng.'});
  act({khu:'yard', x:CX + 430, y:CY - 340, r:40, kieu:'ngam', ic:'☁️', nhan:'Nằm ngắm mây sân trường', loi:'Mây trôi lững lờ trên mái trường.'});
  act({khu:'yard', x:CX - 190, y:CY + 80, r:36, kieu:'ngoi', ic:'🏛️', nhan:'Ngồi nghỉ quảng trường', loi:'Quảng trường cổng trường nhộn nhịp quá!'});
  act({khu:'yard', x:CX + 190, y:CY + 80, r:36, kieu:'ngoi', ic:'🏛️', nhan:'Ngồi nghỉ quảng trường', loi:'Ngồi ngắm sân trường rợp bóng cây.'});
  act({khu:'yard', x:CX - 780, y:CY - 728, r:36, kieu:'ngam', ic:'🌳', nhan:'Nghỉ dưới tán cây cổ thụ', loi:'Dưới gốc cây cổ thụ mát rượi.'});

  // ---------- 10. Cây Thần Kỳ (v66t — thang & xích đu đã có ở v79k, không khai lại; giữ ngoài vùng bắt v79kNear) ----------
  if(typeof v66tGeo === 'function'){
    const G = v66tGeo(), bx = G.bx, by = G.by, R8 = 346*.8;
    // 2 ghế đá phía trước + rễ cây hai bên (tránh ghế sau phải bị thang dây che và ghế sau trái trong vùng xích đu v79k)
    act({khu:'v66t', x:Math.round(bx + Math.cos(.52)*R8), y:Math.round(by + Math.sin(.52)*R8), r:34, kieu:'ngoi', ic:'🪑', nhan:'Ngồi ghế đá Cây Thần Kỳ', loi:'Lắng nghe tiếng lá xào xạc…'});
    act({khu:'v66t', x:Math.round(bx + Math.cos(Math.PI - .52)*R8), y:Math.round(by + Math.sin(Math.PI - .52)*R8), r:34, kieu:'ngoi', ic:'🪑', nhan:'Ngồi ghế đá Cây Thần Kỳ', loi:'Ngắm cầu dây trên tán cây cổ thụ.'});
    act({khu:'v66t', x:bx + 145, y:by + 64, r:34, kieu:'ngoi', ic:'🪵', nhan:'Ngồi nghỉ trên rễ cây', loi:'Rễ cây cổ thụ to như chiếc ghế gỗ tự nhiên!'});
    act({khu:'v66t', x:bx - 150, y:by + 64, r:34, kieu:'ngoi', ic:'🪵', nhan:'Ngồi tựa rễ Cây Thần Kỳ', loi:'Ngồi dưới bóng Cây Thần Kỳ thật yên bình.'});
    act({khu:'v66t', x:bx - 120, y:by + 230, r:38, kieu:'ngam', ic:'🌳', nhan:'Nằm ngắm tán Cây Thần Kỳ', loi:'Ánh nắng xuyên qua tán lá lấp lánh…'});
    act({khu:'v66t', x:bx + 74, y:by + 372, r:36, kieu:'ngam', ic:'🪧', nhan:'Đọc biển Cây Thần Kỳ', loi:'Cây Thần Kỳ — ước một điều đẹp mỗi ngày!'});
  }

  // ---------- 11. Tháp Rubik 81 (tower81) ----------
  if(typeof v53cGeo === 'function'){
    const G = v53cGeo('tower81');
    act({khu:'tower81', x:G.x1 - 76, y:G.gy + 58, r:36, kieu:'ngoi', ic:'🪑', nhan:'Ngồi nghỉ chân Tháp 81', loi:'Gió dưới chân Tháp Rubik 81 mát quá!'});
    act({khu:'tower81', x:G.x0 + 76, y:G.gy + 58, r:36, kieu:'ngam', ic:'🏙️', nhan:'Ngước ngắm Tháp Rubik 81', loi:'81 tầng vươn cao theo tỷ lệ vàng 1 : 1,618!'});
    act({khu:'tower81', x:G.cx + 72, y:G.y1 - 12, r:36, kieu:'ngam', ic:'🌀', nhan:'Ngắm đài nước xoắn ốc vàng', loi:'Đài phun nước xoắn ốc Fibonacci trước sảnh Tháp 81.'});
    act({khu:'tower81', x:G.door[0], y:G.gy + 24, r:52, kieu:'lam', ic:'🏙️', nhan:'Vào Tháp Rubik 81', chay:() => { if(typeof v53cOpen === 'function') v53cOpen('tower81'); }});
  }
})();
