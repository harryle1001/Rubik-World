# Sổ giám đốc dự án — Rubik School 2D

## 2026-12-01 (THÁNG) — không có commit mới
- **Trạng thái:** CẦN SỬA (FPS điện thoại dọc tụt)
- **Phonecheck:** 0 lỗi, 0 nút nhỏ, web tải 0,6 s. FPS điện thoại dọc đứng/đi: 60 → 34/37 (tụt 43%). Ngang 45/41. Máy tính 20/26.
- **Rủi ro:** FPS tụt 2 lần liên tiếp mà chưa tìm ra nguyên nhân. Luật dữ liệu cá nhân 91/2025 và Nghị định 356/2025 đã có hiệu lực, cần rà dữ liệu học sinh trong Firebase.
- **Chiến lược:** viết lại định hướng 12 tháng, đặt 3 mục tiêu quý 1 có số đo. Tháng 11 đạt 0/3 so với dự kiến.
- **Việc tiếp:** 1. Đo profile tìm nguyên nhân FPS tụt (v76 so với hiện tại). 2. Chủ dự án gửi thư mời thí điểm cho 3 giáo viên hoặc trung tâm.

## 2026-11-30 (TUẦN) — v77b + đổi địa chỉ web sang /rubik
- **Trạng thái:** CẦN SỬA (hiệu năng tụt)
- **Mới:** v77b đặt vùng bấm tối thiểu 44px trên màn cảm ứng. Web chuyển sang harryle1001.github.io/rubik, tải 0,4 s.
- **Phonecheck:** 0 lỗi, 0 nút nhỏ. Điện thoại dọc 60 fps. Điện thoại ngang 52 fps khi đứng, 41 fps khi đi, khung chậm nhất 50 ms. Máy tính 21/26 fps, lần trước 36–38.
- **Rủi ro:** FPS tụt sau v77b hoặc tầng RTDB, cần tìm nguyên nhân. Tên miền /rubik mới phải có trong Firebase Auth. RTDB chưa thử với 2 máy.
- **Doanh thu:** xếp hạng lại trong chien-luoc.md. Gói trường đứng số 1, cổng game có quảng cáo bị loại.
- **Việc tiếp:** 1. Tìm nguyên nhân FPS tụt (so profile giữa v76 và v77b). 2. Chủ dự án tìm 1 lớp chơi thử miễn phí.

## 2026-11-30 — v76 (+ chuẩn bị v77, commit cb25dbb)
- **Trạng thái:** ĐẠT
- **Kiểm tra (phonecheck):** 0 lỗi console ở cả 3 màn hình. Điện thoại 57–58 fps, nhân vật đi được ~390 px. Máy tính headless 36–38 fps (máy ảo không có GPU, chỉ dùng để so giữa các lần chạy). Không tràn ngang, không có chữ < 14px.
- **Build:** khớp — `dist/` + `sw.js` build cùng commit với `js/`.
- **Nút nhỏ:** #prof cao 38px (điện thoại). Máy tính: hàng nút trên cao 32px, #mtrackFold/#mlogFold 29×27.
- **Rủi ro:** nhánh `v77-ready` mới chỉ là tầng mạng RTDB; RTDB chưa bật thì game tự quay về Firestore — cần thử chơi chung 2 máy trước khi gộp. Web đã chuyển sang GitHub Pages: kiểm tra Firebase Auth đã thêm tên miền harryle1001.github.io.
- **Việc tiếp:** 1. Thử chơi chung 2 máy với RTDB (v77). 2. Nâng #prof và hàng nút trên lên ≥ 42px (bậc φ). 3. Artifact claude.ai vẫn là bản cũ ~v42 — chỉ cập nhật khi chủ dự án yêu cầu.
