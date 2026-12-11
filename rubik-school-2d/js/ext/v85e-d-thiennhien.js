// v85e · điểm E nhóm thiên nhiên + nhà + biển + khu mới (Anti)
// Khu: farm, garden, picnic, lotus, lake, dalat, houses, pier, lighthouse, beach + doi/rung ngoài khu.
// Ghi chú vòng sau: nhánh bảng vật sân chơi v85-choi chưa có commit khi thực hiện vòng 1 → bổ sung đặt vật v85-choi nếu cần ở vòng 2.
(() => {
  const cauCa = (ho, spot) => a => {
    if(typeof v85sCau === 'function') return v85sCau(a);
    if(ho != null && typeof v45pOpenPond === 'function') return v45pOpenPond(ho);
    if(typeof openFishing === 'function') return openFishing(spot || 'sea');
    return false;
  };
  const nguiHoa = () => {
    try { toast('🌹 Thơm ngát hương hoa Đà Lạt!'); if(typeof v78fSfx === 'function') v78fSfx('sparkle'); } catch(e){}
  };

  // ---------- 1. Nông trại & Sở thú (farm) ----------
  v85Act({khu:'farm', u:.889, v:.976, kieu:'ngoi', nhan:'Ngồi nghỉ ngắm nông trại', loi:'Nghe tiếng gà gáy với gió đồng quê thật dễ chịu!'});
  v85Act({khu:'farm', u:.345, v:.300, kieu:'leo', ray:[[.5,.98],[.5,.3]], tuDinh:'ngoi', nhan:'Trèo đống rơm', loi:'Đống rơm thơm mùi nắng mới!'});
  v85Act({khu:'farm', u:.648, v:.324, kieu:'ngam', nhan:'Nằm đống rơm ngắm trời', loi:'Nằm trên rơm êm như nệm bông!'});
  v85Act({khu:'farm', u:.060, v:.608, kieu:'leo', ray:[[.5,.98],[.46,.1],[.54,-.85]], tuDinh:'ngoi', nhan:'Leo cây vườn trái cây', loi:'Từ ngọn cây nhìn thấy cả trang trại và đàn thú!'});
  v85Act({khu:'farm', u:.384, v:.968, kieu:'ngoi', nhan:'Ngồi xem hồng hạc', loi:'Đàn hồng hạc đứng một chân khéo ghê!'});

  // ---------- 2. Vườn hoa Đà Lạt (garden) ----------
  v85Act({khu:'garden', u:.267, v:1.096, kieu:'ngoi', nhan:'Ngồi ghế vườn hoa', loi:'Hương hoa Đà Lạt thơm dịu cả góc trời!'});
  v85Act({khu:'garden', u:.733, v:1.096, kieu:'ngoi', nhan:'Ngồi nghỉ ngắm bướm', loi:'Mấy chú bướm bay rập rờn quanh luống hoa!'});
  v85Act({khu:'garden', u:.500, v:.536, kieu:'ngam', nhan:'Nằm giữa vườn hoa ngắm mây', loi:'Giữa ngàn hoa Đà Lạt nhìn mây trôi thật bình yên!'});
  v85Act({khu:'garden', u:.133, v:.296, kieu:'lam', ic:'🌹', nhan:'Ngửi hương hoa hồng', chay:nguiHoa});

  // ---------- 3. Khu picnic (picnic) ----------
  v85Act({khu:'picnic', u:.148, v:.235, kieu:'ngoi', nhan:'Ngồi thảm picnic', loi:'Trải khăn ca-rô ra nào, có bánh mì với trái cây!'});
  v85Act({khu:'picnic', u:.785, v:.235, kieu:'ngam', nhan:'Nằm thảm picnic ngắm trời', loi:'Ăn no rồi nằm ngửa ngắm mây trôi thật thích!'});
  v85Act({khu:'picnic', u:.148, v:.706, kieu:'ngoi', nhan:'Ngồi ăn trưa dã ngoại', loi:'Cùng bạn bè chia nhau hộp cơm trưa!'});
  v85Act({khu:'picnic', u:.785, v:.706, kieu:'ngam', nhan:'Ngả lưng dưới nắng', loi:'Gió rừng thông thổi mát rượi!'});

  // ---------- 4. Đầm sen (lotus) — ngắm sen + câu cá ----------
  v85Act({khu:'lotus', u:.194, v:1.004, kieu:'ngoi', nhan:'Ngồi ghế ngắm đầm sen', loi:'Hương sen thoang thoảng trong gió nhẹ.'});
  v85Act({khu:'lotus', u:.806, v:1.004, kieu:'ngam', tu:'ngoi', nhan:'Ngồi ngắm hoa sen nở', loi:'Từng cánh sen hồng rung rinh trên mặt nước.'});
  v85Act({khu:'lotus', u:.500, v:.928, kieu:'lam', ic:'🎣', nhan:'Câu cá', chay:cauCa(2)});
  v85Act({khu:'lotus', u:.069, v:.500, kieu:'lam', ic:'🎣', nhan:'Câu cá bên lá sen', chay:cauCa(2)});
  v85Act({khu:'lotus', u:.931, v:.500, kieu:'lam', ic:'🎣', nhan:'Câu cá góc đầm sen', chay:cauCa(2)});

  // ---------- 5. Hồ cá Koi & khu cắm trại (lake) — cầu gỗ, lều, lửa trại, câu cá ----------
  v85Act({khu:'lake', u:.500, v:.498, kieu:'ngam', tu:'ngoi', nhan:'Ngồi đình giữa hồ ngắm cá Koi', loi:'Đàn cá Koi bơi lượn ngay dưới chân cầu gỗ!'});
  v85Act({khu:'lake', u:.280, v:.498, kieu:'lam', ic:'🎣', nhan:'Câu cá trên cầu gỗ', chay:cauCa(1)});
  v85Act({khu:'lake', u:.720, v:.498, kieu:'lam', ic:'🎣', nhan:'Câu cá bên lan can cầu', chay:cauCa(1)});
  v85Act({khu:'lake', u:.500, v:.834, kieu:'lam', ic:'🎣', nhan:'Câu cá bờ hồ Koi', chay:cauCa(1)});
  v85Act({khu:'lake', u:.548, v:.934, kieu:'ngam', nhan:'Nằm lều cắm trại ngắm sao', loi:'Nghe tiếng lửa trại tí tách bên hồ…'});
  v85Act({khu:'lake', u:.950, v:.596, kieu:'ngoi', nhan:'Sưởi ấm bên lửa trại', loi:'Ấm áp quá, nướng thêm bắp ngô thôi!'});
  v85Act({khu:'lake', u:.452, v:.132, kieu:'ngoi', nhan:'Nghỉ chân trước lều trại', loi:'Góc cắm trại yên tĩnh nhất bên bờ bắc hồ.'});

  // ---------- 6. Phố nhà Đà Lạt (dalat) ----------
  v85Act({khu:'dalat', u:.048, v:.78, kieu:'ngoi', nhan:'Ngồi hiên Homestay Đà Lạt', loi:'Không khí se lạnh đặc trưng của Đà Lạt!'});
  v85Act({khu:'dalat', u:.202, v:.78, kieu:'ngoi', nhan:'Ngồi quán cà phê phố núi', loi:'Nhâm nhi ly cacao nóng giữa phố thông!'});
  v85Act({khu:'dalat', u:.437, v:.78, kieu:'ngam', tu:'ngoi', nhan:'Ngắm hoa phố Đà Lạt', loi:'Cẩm tú cầu và dã quỳ nở rực bên cửa sổ!'});
  v85Act({khu:'dalat', u:.729, v:.78, kieu:'ngoi', nhan:'Ngồi bàn ngoài Tiệm bánh', loi:'Mùi bánh mì nướng bơ thơm phức cả dãy phố!'});
  v85Act({khu:'dalat', u:.887, v:.78, kieu:'leo', ray:[[.5,.98],[.5,.15],[.5,-.65]], tuDinh:'ngoi', nhan:'Leo cây thông Đà Lạt', loi:'Nhìn xuống cả dãy phố mái ngói đỏ!'});

  // ---------- 7. Khu nhà học sinh (houses) — sân chơi nhỏ + hồ bơi Resort/Villa ----------
  v85Act({khu:'houses', u:.952, v:.954, kieu:'cau-tuot', ray:[[.15,.98],[.25,.2]], ray2:[[.35,.2],[.85,.95]], r:26, nhan:'Chơi cầu tuột khu nhà', loi:'Cầu tuột nhỏ xinh ngay sân xóm nhà!'});
  v85Act({khu:'houses', u:.866, v:.950, kieu:'du', ray:[[.5,.75]], r:26, nhan:'Chơi xích đu khu nhà', loi:'Đu đưa đón gió chiều trước sân nhà!'});
  v85Act({khu:'houses', u:.032, v:.359, kieu:'ngam', tu:'ngoi', nhan:'Ngồi ghế hồ bơi Resort', loi:'Thư giãn bên làn nước xanh mát!'});
  v85Act({khu:'houses', u:.770, v:.884, kieu:'ngoi', nhan:'Nghỉ mát sân Villa', loi:'Gió thổi qua hàng dừa cạnh hồ bơi!'});

  // ---------- 8. Cầu cảng / bến tàu (pier) — ngắm trời + câu cá biển ----------
  v85Act({khu:'pier', x:10920, y:7486, kieu:'ngam', tu:'ngoi', nhan:'Ngồi đầu cầu cảng ngắm trời', loi:'Ngồi đung đưa chân ở mũi cầu cảng nghe sóng vỗ!'});
  v85Act({khu:'pier', x:10906, y:7516, kieu:'lam', ic:'🎣', nhan:'Câu cá cầu cảng', chay:cauCa(null, 'sea')});
  v85Act({khu:'pier', x:10934, y:7538, kieu:'ngoi', nhan:'Ngồi hóng gió bến tàu', loi:'Nhìn những con tàu ra khơi xa tít tắp…'});

  // ---------- 9. Ngọn hải đăng (lighthouse) — leo tháp, leo đá, ngắm trời biển ----------
  v85Act({khu:'lighthouse', x:12070, y:7536, kieu:'leo', ray:[[.5,.98],[.5,-1.5],[.5,-4.0]], tuDinh:'nam-ngam', nhan:'Leo ngọn hải đăng ngắm trời', loi:'Từ đỉnh hải đăng nhìn thấy cả đại dương mênh mông!'});
  v85Act({khu:'lighthouse', x:12020, y:7544, kieu:'leo', ray:[[.5,.98],[.5,.15]], tuDinh:'ngoi', nhan:'Leo mỏm đá hải đăng', loi:'Sóng vỗ tung bọt trắng xoá quanh chân đá!'});
  v85Act({khu:'lighthouse', x:12116, y:7544, kieu:'ngam', nhan:'Ngắm biển từ mũi hải đăng', loi:'Gió biển mát lồng lộng, nghe tiếng hải âu gọi đàn.'});

  // ---------- 10. Bãi biển (beach) — bờ biển bến tàu, vành cát đảo & bãi biển bắc ----------
  v85Act({khu:'beach', x:10540, y:7612, kieu:'ngam', nhan:'Nằm bãi cát ngắm mây', loi:'Nắng vàng, cát trắng, tiếng sóng rì rào…'});
  v85Act({khu:'beach', x:10700, y:7574, kieu:'lam', ic:'🎣', nhan:'Câu cá bờ biển', chay:cauCa(null, 'sea')});
  v85Act({khu:'beach', x:16923, y:13465, kieu:'ngam', tu:'ngoi', nhan:'Ngồi bờ biển ngắm sóng', loi:'Bình minh trên biển đông đẹp như tranh!'});
  v85Act({khu:'beach', x:12200, y:17090, kieu:'ngam', nhan:'Nằm bãi biển nam ngắm trời', loi:'Gió nam thổi qua hàng dừa rì rào.'});
  v85Act({khu:'beach', x:11257, y:1180, kieu:'ngam', nhan:'Nằm dưới dù bãi biển ngắm trời', loi:'Nghỉ dưới chiếc dù sặc sỡ nghe sóng biển!'});
  v85Act({khu:'beach', x:11989, y:1210, kieu:'ngoi', nhan:'Ngồi bờ biển bắc ngắm sóng', loi:'Nước biển xanh trong vắt tới tận chân trời!'});

  // ---------- 11. Đồi & rừng ngoài khu (rung / doi) — leo cây to, leo mỏm đá, nằm bãi cỏ ----------
  v85Act({khu:'rung', x:12046, y:7871, kieu:'leo', ray:[[.5,.98],[.48,.1],[.52,-.9]], tuDinh:'ngoi', nhan:'Leo cây thông lớn', loi:'Từ ngọn thông nhìn ra cả vịnh hải đăng!'});
  v85Act({khu:'rung', x:14327, y:8241, kieu:'leo', ray:[[.5,.98],[.5,-.85]], tuDinh:'ngoi', nhan:'Leo cây cổ thụ đông bắc', loi:'Lá reo xào xạc trên cành cao!'});
  v85Act({khu:'rung', x:9813, y:8447, kieu:'leo', ray:[[.5,.98],[.5,-.85]], tuDinh:'ngoi', nhan:'Leo cây to tây bắc', loi:'Tìm tổ chim nhỏ trên chạc cây cao!'});
  v85Act({khu:'rung', x:15000, y:12200, kieu:'ngam', nhan:'Nằm bãi cỏ ngắm mây', loi:'Bãi cỏ xanh mướt, mây trôi lững lờ…'});
  v85Act({khu:'rung', x:12200, y:15000, kieu:'ngam', nhan:'Nằm bãi cỏ nam ngắm trời', loi:'Gió đồng nội thổi mát rượi cả buổi trưa!'});
  v85Act({khu:'rung', x:10800, y:9775, kieu:'ngam', nhan:'Nằm bãi cỏ tây bắc ngắm mây', loi:'Thả hồn theo những đám mây bồng bềnh.'});
  v85Act({khu:'rung', x:2749, y:14427, kieu:'ngoi', nhan:'Ngồi lều rừng thông', loi:'Rừng thông reo vi vu quanh khu cắm trại!'});
  v85Act({khu:'doi', x:4948, y:7900, kieu:'ngam', nhan:'Nằm đỉnh đồi đông ngắm trời', loi:'Đồi Mây cao vút, gió thổi mây bay ngay trước mặt!'});
  v85Act({khu:'doi', x:3488, y:7850, kieu:'leo', ray:[[.5,.98],[.35,.2],[.5,-.7]], tuDinh:'nam-ngam', nhan:'Leo đồi tây ngắm mây', loi:'Leo lên đỉnh đồi nhìn xuống rừng thông bạt ngàn!'});
  v85Act({khu:'doi', x:5228, y:5087, kieu:'leo', ray:[[.5,.98],[.45,.25],[.5,-.4]], tuDinh:'ngoi', nhan:'Leo mỏm đá Đồi Mây', loi:'Ngồi trên mỏm đá cao ngắm mây núi!'});
})();
