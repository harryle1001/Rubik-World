# Sổ kiến thức giám đốc — Rubik School 2D

Giám đốc đọc file này đầu mỗi lần làm việc và ghi thêm bài học. Mục mới lên trên cùng trong từng phần.

## Bài học từ dự án
- 2026-12-05: Khi đổi phím (v79k: Space từ tạm dừng → nhảy), code đã ghi đè hẳn hàm `setPaused` thành không làm gì, nên mất luôn chức năng cũ. Áp dụng: bản nào đổi phím thì Grep hàm bị ghi đè (`= function`) và hỏi "chức năng cũ giờ ở phím nào?". Đổi phím phải chuyển chức năng sang phím khác, không được xoá.
- 2026-12-04: Hôm nay không đổi code (commit chỉ là sổ giám đốc) mà FPS máy tính tụt 39/48 → 18/19, điện thoại 60/60 → 47–58. Lúc 03:00 máy đang chạy 5 phiên làm game 3D song song. Vậy số tụt khi máy bận là do máy, không phải do game. Áp dụng: commit không có `js/` thì không đánh CẦN SỬA vì FPS. Ghi lại để so, và hẹn chạy phonecheck lúc máy rảnh.
- 2026-12-03: v78 có thêm công cụ ngân sách FPS (`tools/build/v78p-perf.js --budget`) và đồ hoạ tự chọn Mượt/Cân bằng/Đẹp. Sau đó FPS điện thoại về lại 60, máy tính 20/26 → 39/48 dù thêm 2.200 chi tiết. Áp dụng: bản lớn nào cũng phải qua `--budget` trước khi gộp. Soát build thì so commit cuối của `dist/`+`sw.js` với commit cuối của `js/`. build.js đọc FILES từ index.html nên chỉ cần soát index.html.
- 2026-12-01 (tháng): Tháng 11 chỉ đặt mục tiêu "dự kiến", không có số đo nên không đánh giá được. Từ nay mỗi mục tiêu phải có số đo và số hiện tại. FPS điện thoại dọc tụt 60 → 34 mà không có commit mới, nên có thể phonecheck dao động hoặc máy đang tải nặng. Trước khi kết luận, nhờ nv-kiem-tra chạy lại 2 lần.
- 2026-11-30 (tuần): Sau v77b, FPS máy tính headless tụt 36–38 → 21–26, ngang điện thoại 57 → 52/41. Bản nào có số tụt hơn 30% so với lần trước thì đánh CẦN SỬA và so profile trước khi làm tính năng mới.
- 2026-11-30: Chromium headless trên máy này không có GPU → FPS máy tính (36–38) chỉ để so giữa các lần, không phải số thật. FPS điện thoại giả lập 57–58 là chuẩn tham chiếu hiện tại.
- 2026-11-30: Chơi chung lệch giờ giữa các máy làm máy này thấy máy kia mà máy kia không thấy → dùng giờ máy chủ (HQFB.now), không so giờ máy khách (commit 0dd55b3, 32dbd06).
- 2026-11-30: Web chuyển Netlify → GitHub Pages (v76). Đổi tên miền thì phải thêm tên miền mới vào Firebase Auth "Authorized domains".

## Thị trường
- 2026-12-01: Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 có hiệu lực từ 1/1/2026 (nguồn: EY, 7/2025). Nghị định 356/2025 thay Nghị định 13/2023 (luatvietnam, 31/12/2025). Nghị định 330/2026 quy định xử phạt từ 19/8/2026 (EY, 10/2026). Trẻ từ 7 tuổi: muốn công bố đời tư phải có đồng ý của cả trẻ và cha mẹ. Giá VioEdu và Monkey chỉ thấy trên blog, không có nguồn gốc, nên không dùng. Lingokids khoảng $377k/tuần iOS Mỹ (Sensor Tower, Q4 2025).
- 2026-11-30: Gói trường: Kahoot EDU ~$12.99/giáo viên/tháng (tối thiểu 3 ghế, kahoot.com/schools/plans). Gói tiêu dùng: Blooket Plus $4.99/tháng (ahaslides, 10/2026), Prodigy gia đình $58.95–118.95/năm (pricingsaas, 2026). Cổng web: Poki/CrazyGames chia doanh thu quảng cáo, tỉ lệ đàm phán theo từng game (playgama, 9/2026). Edtech VN ~$1–1,2 tỷ, top 3 Đông Nam Á (vneconomy, 27/7/2026). Nhận định: giá VN phải thấp hơn nhiều so với giá Mỹ, đây là giả thuyết.

## Nguyên tắc cố định
- Người chơi là học sinh: an toàn và lòng tin của phụ huynh/nhà trường là tài sản lớn nhất; kiếm tiền theo hướng nhà trường/phụ huynh trả, không ép trẻ tiêu tiền.
