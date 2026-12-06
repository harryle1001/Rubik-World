# Thiết kế màn & thế giới mở

Tổng hợp từ *Level Up!* (Rogers), *An Architectural Approach to Level Design* (Totten), các bài GDC về thế giới mở và dẫn hướng.

## 1. Dẫn hướng không cần mũi tên
- **Điểm hút (weenie):** công trình cao, dễ nhận (tháp đồng hồ, hải đăng, lâu đài) nhìn thấy từ xa → người chơi tự đi tới.
- **Ánh sáng & màu:** lối đúng sáng hơn, ấm hơn; đồ tương tác có màu nhấn (vàng/cam) thống nhất toàn game.
- **Vụn bánh mì (breadcrumb):** đồng xu, hoa, đèn lồng dọc lối đi.
- **Hình khối dẫn mắt:** đường đi, hàng rào, sông, dây điện chỉ về đích.
- **Cổng & khung:** vòm cổng "đóng khung" đích đến phía sau.
- **Quy tắc tam giác:** từ bất kỳ chỗ đứng nào, thấy ≥ 1 mốc lớn + ≥ 1 thứ nhỏ gần để tương tác.

## 2. Nhịp độ (pacing)
- Xen kẽ: căng (thử thách) → nghỉ (khám phá, cảnh đẹp) → thưởng. Như sóng, không tăng thẳng.
- Mỗi khu có 1 "ý tưởng chính" được giới thiệu → luyện → biến tấu → kiểm tra (4 bước dạy cơ chế).
- Mật độ điểm quan tâm: đi bộ 30–60 s phải gặp thứ gì đó (NPC, rương, cảnh, câu đố).

## 3. Thế giới mở
- **Vùng có cá tính:** mỗi vùng khác hẳn về màu, âm, kiến trúc, hoạt động → nhớ được bản đồ trong đầu.
- **Lớp nội dung:** vòng lặp đường chính (cốt truyện) + hoạt động phụ + bí mật cho người khám phá.
- **Đường tắt mở khoá:** khám phá xong thì mở lối tắt/dịch chuyển → không bắt đi lại nhàm.
- **Ranh giới tự nhiên:** biển, vách, sương — không dùng tường vô hình nếu tránh được.
- **Thế giới sống:** lịch NPC, ngày đêm, thời tiết, động vật → cảm giác tồn tại khi không nhìn.
- **Liền mạch:** đi bộ được giữa mọi khu (cầu, phà, đường); dịch chuyển chỉ là tiện ích.

## 4. Kiến trúc & không gian
- **Tỷ lệ theo nhân vật:** cửa ≥ 1,5 m thông thuỷ, tầng 3,4 m, bậc 0,17 m; khoảng trống quanh cửa 1,6 m.
- **Nén – mở:** hành lang hẹp thấp dẫn vào sảnh rộng cao → cảm giác hoành tráng.
- **Bên trong lớn hơn bên ngoài** được chấp nhận nếu chuyển cảnh mượt (phòng "trong túi").
- **Ba lớp chi tiết:** xa (hình khối, mái), vừa (cửa, cột, mái hiên), gần (vân vật liệu, đồ vật nhỏ).
- **Kể chuyện bằng môi trường:** bàn còn cốc trà dở, sách mở, dấu chân → câu chuyện không lời.

## 5. Bản đồ & ký ức không gian
- Mốc (landmark), nút (node: quảng trường), đường (path), cạnh (edge: bờ biển), khu (district) — 5 yếu tố của Kevin Lynch giúp người chơi nhớ thành phố.
- Bản đồ trong game khớp đúng thế giới, tô ✔ nơi đã đến, ẩn nơi chưa tới (khuyến khích khám phá).

## 6. Kiểm tra màn
- Bot đi bộ mọi cặp khu (tools/walk-bot.mjs) không kẹt, không xuyên.
- Chụp từ trên cao: thấy rõ đường chính, mốc, vùng trống?
- Quan sát 3 người chơi mới: họ đi đâu đầu tiên? Lạc ở đâu? Bỏ qua gì?
