// v85e · điểm E nhóm công viên + sân chơi (Anti)
// Khu hiện có: playground (trọng tâm), rubikpark, pond, flowerfield, art, market, busstop, culture.
// Lưu ý vòng 1: v85-choi và 6 khu mở rộng (thu-vien, be-boi, vuon-thu, cho-dem, san-bay-giay, nha-cay) chưa có commit ở nhánh gốc — sẽ bổ sung ở vòng 2 khi merge.
'use strict';
(function () {
  if (typeof v85Act !== 'function') return;

  const bao = (msg, sfx) => () => {
    try { if (sfx && typeof v78fSfx === 'function') v78fSfx(sfx); } catch (e) {}
    try { toast(msg); } catch (e) {}
  };
  const cauHo = a => {
    if (typeof v85sCau === 'function') return v85sCau(a);
    if (typeof openFishing === 'function') return openFishing('pond');
    bao('🎣 Đứng bờ hồ ngắm cá bơi…', 'pop')();
  };

  // --- 2. rubikpark (Tượng đài Rubik — tránh Bạn Minh u=0.50, v=1.02) ---
  [
    { vat: 'dai-phun-nuoc-2', kieu: 'ngoi', ray: [[.50, .78]], nhan: 'Ngồi bên đài phun nước', loi: 'Tiếng nước róc rách mát rượi!' },
    { vat: 'rubik-khong-lo-tren-be', kieu: 'leo', ray: [[.35, .95], [.50, .62]], tuDinh: 'ngoi', nhan: 'Leo bệ Tượng đài Rubik', loi: 'Chạm tay vào khối Rubik khổng lồ!' },
    { vat: 'cong-hoa', kieu: 'ngam', tu: 'dung', ray: [[.50, .88]], nhan: 'Ngắm cổng hoa công viên', loi: 'Cổng hoa hồng thơm ngát cả góc công viên!' },
    { vat: 'tuong-dong', kieu: 'ngam', tu: 'dung', ray: [[.50, .90]], nhan: 'Ngắm tượng đồng Rubik', loi: 'Bức tượng người bạn nhỏ nâng khối Rubik!' },
    { vat: 'bia-da', kieu: 'lam', ic: '🪨', nhan: 'Đọc bia kỷ niệm', chay: bao('🪨 Bia kỷ niệm: "Công viên Rubik — nơi trí tuệ gặp thiên nhiên."', 'pop') },
    { vat: 'ghe-bang', kieu: 'ngoi', ray: [[.50, .58]], nhan: 'Ngồi ghế đá công viên', loi: 'Ngắm đài phun nước thật thư thái.' },
    { vat: 'voi-uong-nuoc', kieu: 'lam', ic: '🚰', nhan: 'Uống nước mát', chay: bao('🚰 Nước suối công viên mát lạnh sảng khoái!', 'pop') },
    { vat: 'bo-cau', i: 0, kieu: 'lam', ic: '🕊️', nhan: 'Cho bồ câu ăn', chay: bao('🕊️ Đàn bồ câu vỗ cánh ríu rít quanh chân bạn!', 'pop') },
    { u: .24, v: .34, kieu: 'ngam', nhan: 'Nằm thảm cỏ ngắm mây', loi: 'Thảm cỏ công viên êm như nệm!' }
  ].forEach(d => v85Act(Object.assign({ khu: 'rubikpark' }, d)));

  // --- 3. pond (Hồ câu thư giãn — tránh Bác Ba u=0.50, v=0.76) ---
  [
    { vat: 'nha-san-cau-ca', kieu: 'leo', ray: [[.62, .88], [.52, .62]], tuDinh: 'ngoi', nhan: 'Lên nhà sàn hóng mát', loi: 'Ngồi trên sàn gỗ nhìn ra mặt hồ lăn tăn!' },
    { u: .50, v: .68, r: 44, kieu: 'ngam', tu: 'ngoi', nhan: 'Đứng cầu gỗ ngắm hồ', loi: 'Đứng giữa cầu gỗ ngắm cá Koi bơi lội!' },
    { vat: 'cay-lieu', kieu: 'ngoi', ray: [[.46, .90]], nhan: 'Ngồi dưới gốc liễu', loi: 'Gió thổi nhành liễu đung đưa mát rượi…' },
    { u: .14, v: .54, kieu: 'lam', ic: '🎣', nhan: 'Câu cá bờ Tây', chay: cauHo },
    { u: .50, v: .14, kieu: 'lam', ic: '🎣', nhan: 'Câu cá bờ Bắc', chay: cauHo },
    { u: .84, v: .46, kieu: 'lam', ic: '🎣', nhan: 'Câu cá bên nhà sàn', chay: cauHo },
    { u: .22, v: .84, kieu: 'ngam', nhan: 'Nằm ngắm mặt hồ', loi: 'Nghe tiếng cá quẫy nhẹ bên bờ sen…' }
  ].forEach(d => v85Act(Object.assign({ khu: 'pond' }, d)));

  // --- 4. flowerfield (Cánh đồng hoa) ---
  [
    { vat: 'coi-xay-gio', kieu: 'leo', ray: [[.50, .96], [.50, .55]], tuDinh: 'ngam', nhan: 'Lên cối xay gió ngắm hoa', loi: 'Từ trên cao nhìn xuống cả cánh đồng hoa rực rỡ!' },
    { vat: 'choi-nghi-go', kieu: 'ngoi', ray: [[.50, .70]], nhan: 'Nghỉ chân trong chòi gỗ', loi: 'Ngồi trong chòi gỗ nghe gió đồng hoa thổi qua…' },
    { vat: 'xich-du-hoa', kieu: 'du', ray: [[.52, .68]], nhan: 'Chơi xích đu hoa', loi: 'Đu giữa hương hoa hồng và oải hương!' },
    { vat: 'cong-hoa-hong', kieu: 'ngam', tu: 'dung', ray: [[.50, .86]], nhan: 'Ngắm cổng hoa hồng', loi: 'Cổng hoa hồng nở rộ bốn mùa!' },
    { vat: 'xe-dap-gio-hoa', kieu: 'ngoi', ray: [[.56, .52]], nhan: 'Ngồi xe đạp giỏ hoa', loi: 'Làm một kiểu ảnh bên xe đạp hoa nào!' },
    { u: .30, v: .42, kieu: 'ngam', nhan: 'Nằm giữa đồng hoa ngắm mây', loi: 'Hương oải hương dịu nhẹ khắp xung quanh…' },
    { u: .72, v: .42, kieu: 'ngam', tu: 'dung', nhan: 'Ngắm hoa hướng dương', loi: 'Những bông hướng dương rực vàng đón nắng!' }
  ].forEach(d => v85Act(Object.assign({ khu: 'flowerfield' }, d)));

  // --- 5. art (Góc họa sĩ — tránh Họa sĩ Nam u=0.50, v=1.02) ---
  [
    { vat: 'tuong-tranh', kieu: 'ngam', tu: 'dung', ray: [[.50, .88]], nhan: 'Thưởng lãm tường tranh', loi: 'Những bức tranh sơn dầu rực rỡ sắc màu!' },
    { vat: 'gia-ve-tranh', kieu: 'lam', ic: '🎨', nhan: 'Vẽ tranh trên giá', chay: () => { if (typeof openPaint === 'function') openPaint(); else bao('🎨 Cầm cọ lên vẽ nào!', 'pop')(); } },
    { vat: 'du-che', kieu: 'ngoi', ray: [[.50, .88]], nhan: 'Ngồi nghỉ dưới dù che', loi: 'Dưới bóng dù mát mẻ, nhìn dòng suối róc rách…' },
    { vat: 'ban-ve', kieu: 'lam', ic: '🖌️', nhan: 'Pha màu vẽ', chay: bao('🖌️ Pha thêm chút vàng nắng và xanh trời nào!', 'pop') },
    { vat: 'but-chi-lon', kieu: 'leo', ray: [[.50, .96], [.50, .20]], tuDinh: 'ngam', nhan: 'Leo bút chì khổng lồ', loi: 'Đứng trên đầu bút chì nhìn khắp Góc họa sĩ!' }
  ].forEach(d => v85Act(Object.assign({ khu: 'art' }, d)));

  // --- 6. market (Chợ quê) ---
  [
    { vat: 'nha-cho', kieu: 'ngam', tu: 'dung', ray: [[.50, .88]], nhan: 'Ghé nhà lồng chợ quê', loi: 'Chợ quê tấp nập tiếng rao hàng thân quen!' },
    { vat: 'sap-rau', kieu: 'lam', ic: '🥬', nhan: 'Xem sạp rau xanh', chay: bao('🥬 Rau cải, xà lách tươi rói vừa hái sáng nay!', 'pop') },
    { vat: 'sap-trai-cay', kieu: 'lam', ic: '🍊', nhan: 'Thử trái cây tươi', chay: bao('🍊 Cam ngọt, xoài chín vàng ươm thơm lừng!', 'pop') },
    { vat: 'sap-ca', kieu: 'lam', ic: '🐟', nhan: 'Xem sạp cá tươi', chay: bao('🐟 Cá đồng tươi ngon vừa đánh bắt!', 'pop') },
    { vat: 'xe-hang-rong', kieu: 'lam', ic: '🥖', nhan: 'Ghé xe hàng rong', chay: bao('🥖 Bánh mì nóng giòn và xôi thơm phức!', 'pop') },
    { vat: 'ghe-nhua-do', kieu: 'ngoi', ray: [[.50, .50]], nhan: 'Ngồi ghế nhựa đỏ', loi: 'Ngồi ghế cóc chợ quê uống trà đá mát lòng!' },
    { vat: 'ghe-nhua-xanh', kieu: 'ngoi', ray: [[.50, .50]], nhan: 'Ngồi ghế nhựa xanh', loi: 'Ngồi nghỉ giữa chợ quê thật vui!' },
    { vat: 'can', kieu: 'lam', ic: '⚖️', nhan: 'Cân thử nông sản', chay: bao('⚖️ Cân đúng đủ ký, không thiếu một lạng!', 'pop') }
  ].forEach(d => v85Act(Object.assign({ khu: 'market' }, d)));

  // --- 7. busstop (Trạm xe buýt) ---
  [
    { vat: 'nha-cho-xe-buyt', kieu: 'ngoi', ray: [[.52, .72]], nhan: 'Ngồi nhà chờ xe buýt', loi: 'Chờ chuyến xe buýt màu vàng quanh đảo!' },
    { vat: 'xe-buyt-ngang', kieu: 'ngoi', ray: [[.52, .62]], nhan: 'Lên xe buýt ngắm cảnh', loi: 'Bíp bíp! Chuẩn bị xuất phát quanh Đảo Rubik!' },
    { vat: 'choi-ban-ve', kieu: 'lam', ic: '🎫', nhan: 'Mua vé xe buýt', chay: bao('🎫 Vé xe buýt Đảo Rubik miễn phí cho học sinh!', 'pop') },
    { vat: 'bang-lich-trinh', kieu: 'lam', ic: '🗓️', nhan: 'Xem lịch trình xe buýt', chay: bao('🚌 Tuyến 01: Cổng trường → Công viên → Chợ quê → Bến tàu (10 phút/chuyến).') },
    { vat: 'ghe-go', kieu: 'ngoi', ray: [[.50, .58]], nhan: 'Ngồi ghế gỗ trạm xe', loi: 'Gió chiều thổi qua trạm xe buýt thật êm.' },
    { vat: 'xe-dap', kieu: 'ngoi', ray: [[.50, .52]], nhan: 'Ngồi lên xe đạp', loi: 'Đạp xe một vòng quanh đảo thì tuyệt!' }
  ].forEach(d => v85Act(Object.assign({ khu: 'busstop' }, d)));

  // --- 8. culture (Nhà văn hoá) ---
  [
    { vat: 'nha-ngoi', kieu: 'leo', ray: [[.56, .88], [.52, .72]], tuDinh: 'ngam', nhan: 'Lên thềm Nhà văn hoá', loi: 'Mái ngói đỏ ấm áp giữ hồn văn hoá truyền thống!' },
    { vat: 'trong-dai', kieu: 'lam', ic: '🥁', nhan: 'Đánh trống đại', chay: bao('🥁 TÙNG! TÙNG! TÙNG! Tiếng trống hội vang khắp đảo!', 'pop') },
    { vat: 'cong-chieng', kieu: 'lam', ic: '🔔', nhan: 'Gõ cồng chiêng', chay: bao('🔔 BOONG… âm vang cồng chiêng ngân dài trong gió!', 'sparkle') },
    { vat: 'dau-lan', kieu: 'lam', ic: '🦁', nhan: 'Múa lân sư rồng', chay: bao('🦁 Cắc tùng xèng! Lân nháy mắt chúc mừng bình an!', 'pop') },
    { vat: 'bang-tin-mai-ngoi', kieu: 'lam', ic: '📋', nhan: 'Đọc bảng tin văn hoá', chay: bao('📋 Lễ hội cuối tuần: Múa lân, hội trống, gói bánh chưng!') },
    { vat: 'ghe-dau-go', kieu: 'ngoi', ray: [[.50, .48]], nhan: 'Ngồi bàn trà sân đình', loi: 'Nhâm nhi chén trà nóng, ngắm cành mai đào khoe sắc!' },
    { vat: 'cot-co', kieu: 'ngam', tu: 'dung', ray: [[.50, .92]], nhan: 'Ngắm cờ bay trước sân đình', loi: 'Lá cờ đỏ sao vàng tung bay rực rỡ!' }
  ].forEach(d => v85Act(Object.assign({ khu: 'culture' }, d)));
})();

// --- playground (Sân chơi ngoài trời · 24 đồ chơi/thiết bị v85-choi) ---
v85Act({khu:'playground', vat:'cau-tuot', kieu:'cau-tuot', ray:[[.88,.72],[.78,.25],[.65,.16]], ray2:[[.65,.16],[.40,.50],[.16,.85]], nhan:'Chơi cầu tuột', ic:'🛝', loi:'Leo thang rồi trượt vù xuống nào!'});
v85Act({khu:'playground', vat:'cau-tuot-xoan', kieu:'cau-tuot', ray:[[.85,.76],[.76,.20],[.58,.14]], ray2:[[.58,.14],[.28,.42],[.66,.62],[.22,.84]], nhan:'Trượt cầu tuột xoắn', ic:'🌀', loi:'Xoắn tít mù trong ống trượt!'});
v85Act({khu:'playground', vat:'xich-du', kieu:'du', ray:[[.35,.66]], nhan:'Chơi xích đu', ic:'🪢', loi:'Đu cao lên chạm mây nào!'});
v85Act({khu:'playground', vat:'xich-du-lop', kieu:'du', ray:[[.46,.65]], nhan:'Đu xích đu lốp', ic:'🛞', loi:'Ngồi lốp xe đung đưa thích quá!'});
v85Act({khu:'playground', vat:'bap-benh', kieu:'bap-benh', ray:[[.16,.22]], nhan:'Chơi bập bênh', ic:'⚖️', loi:'Lên… xuống… bập bênh vui quá!'});
v85Act({khu:'playground', vat:'du-quay', kieu:'quay', ray:[[.50,.52]], nhan:'Chơi đu quay', ic:'🎠', loi:'Quay vòng vòng 4 sắc màu!'});
v85Act({khu:'playground', vat:'nha-leo', kieu:'cau-tuot', ray:[[.18,.82],[.40,.56]], ray2:[[.62,.62],[.88,.92]], nhan:'Leo nhà gỗ & trượt', ic:'🏠', loi:'Lên nhà gỗ ngắm sân chơi rồi trượt xuống!'});
v85Act({khu:'playground', vat:'ngua-lo-xo', kieu:'bap-benh', ray:[[.62,.34]], nhan:'Cưỡi ngựa lò xo', ic:'🐴', loi:'Nhong nhong ngựa đỏ phi nước đại!'});
v85Act({khu:'playground', vat:'xa-don', kieu:'treo', ray:[[.50,.21]], nhan:'Kéo xà đơn', ic:'🤸', loi:'Bấm Space để kéo xà đơn!'});
v85Act({khu:'playground', vat:'xa-kep', kieu:'treo', ray:[[.50,.28]], nhan:'Tập xà kép', ic:'💪', loi:'Bấm Space để chống đẩy trên xà kép!'});
v85Act({khu:'playground', vat:'thang-ngang', kieu:'leo', ray:[[.12,.66],[.18,.14],[.50,.26],[.82,.38]], tuDinh:'treo', nhan:'Đu thang ngang', ic:'🪜', loi:'Đu tay từng bậc qua thang ngang!'});
v85Act({khu:'playground', vat:'luoi-leo', kieu:'leo', ray:[[.50,.92],[.38,.52],[.50,.08]], tuDinh:'ngoi', nhan:'Leo lưới chóp', ic:'🕸️', loi:'Leo lên tận đỉnh lưới nhìn toàn đảo!'});
v85Act({khu:'playground', vat:'cot-leo', kieu:'leo', ray:[[.50,.90],[.50,.08]], tuDinh:'leo', nhan:'Leo cột trơn', ic:'🚩', loi:'Bám chặt leo tót lên đỉnh cột!'});
v85Act({khu:'playground', vat:'thang-day', kieu:'leo', ray:[[.54,.82],[.54,.52],[.54,.14]], tuDinh:'ngoi', nhan:'Leo thang dây', ic:'🪢', loi:'Thang dây đung đưa mà vẫn leo băng băng!'});
v85Act({khu:'playground', vat:'vach-leo', kieu:'leo', ray:[[.48,.88],[.42,.64],[.58,.48],[.45,.30],[.54,.12]], tuDinh:'ngoi', nhan:'Leo vách đá màu', ic:'🧗', loi:'Bám từng mấu màu leo lên đỉnh vách!'});
v85Act({khu:'playground', vat:'bat-nhun', kieu:'nhun', ray:[[.50,.36]], nhan:'Nhảy bạt nhún', ic:'🦘', loi:'Nhún cao ơi là cao!'});
v85Act({khu:'playground', vat:'cay-leo', kieu:'leo', ray:[[.38,.92],[.46,.62],[.56,.56]], tuDinh:'ngoi', nhan:'Leo nhà trên cây', ic:'🌳', loi:'Ngồi trên chòi cây hóng gió mát rượi!'});
v85Act({khu:'playground', vat:'doc-leo-nui', kieu:'leo', ray:[[.68,.74],[.60,.42],[.50,.14]], tuDinh:'ngoi', nhan:'Leo dốc núi đá', ic:'⛰️', loi:'Bám dây thừng chinh phục đỉnh núi đá!'});
v85Act({khu:'playground', vat:'cau-day', kieu:'leo', ray:[[.18,.72],[.52,.58],[.84,.44]], tuDinh:'ngoi', nhan:'Đi qua cầu dây', ic:'🌉', loi:'Giữ thăng bằng đi qua cầu treo gỗ!'});
v85Act({khu:'playground', vat:'ho-cat', kieu:'ngoi', ray:[[.50,.48]], nhan:'Chơi hố cát', ic:'🏖️', loi:'Cầm xẻng với xô đắp lâu đài cát thôi!'});
v85Act({khu:'playground', vat:'duong-ong-chui', kieu:'cau-tuot', ray:[[.22,.68],[.54,.48]], ray2:[[.54,.48],[.82,.28]], nhan:'Chui đường ống', ic:'🌈', loi:'Bò chui xuyên ống 3 màu đỏ-vàng-xanh!'});
v85Act({khu:'playground', vat:'bang-ve-phan', kieu:'lam', nhan:'Vẽ bảng phấn', ic:'🖍️', chay:() => { try { toast('🖍️ Vẽ hình khối Rubik rực rỡ lên bảng phấn ngoài trời!'); } catch(e){} }});
v85Act({khu:'playground', vat:'ghe-da', kieu:'ngoi', ray:[[.54,.56]], nhan:'Ngồi ghế đá', ic:'🪑', loi:'Ngồi ghế đá nghỉ mệt, ngắm các bạn chơi.'});
v85Act({khu:'playground', vat:'voi-nuoc-uong', kieu:'lam', nhan:'Uống nước vòi', ic:'💧', chay:() => { try { toast('💧 Uống ngụm nước mát rượi, nạp lại năng lượng!'); } catch(e){} }});
