# Sổ giám đốc dự án — Rubik School 2D

## 2026-12-05 (NGÀY) — v80 (9 commit, bfedf1b)
- **Trạng thái:** ĐẠT
- **Mới:** v79k phím (Space = nhảy, E = vào nhà / leo thang Cây Thần Kỳ / ngồi xích đu, nút ⤒ trên điện thoại); v80a atlas 32 màu, một nét vẽ cho cả thế giới.
- **Soát:** `dist/`+`sw.js` build cùng commit bfedf1b với `js/` → khớp. 2 file ext mới có trong FILES (index.html). firestore.rules không đổi.
- **Phonecheck:** 0 lỗi, 0 nút nhỏ. Điện thoại dọc 60/59, ngang 57/58. Máy tính 41/39 (12-03: 39/48, đi tụt 19% < ngưỡng 30%). Web 0,6 s.
- **Rủi ro:** v79k gán `setPaused` luôn = false → game không còn tạm dừng được bằng bất kỳ cách nào. 3 nhánh v81 (nhân vật, toà nhà, ánh sáng) sắp gộp cùng lúc.
- **Việc tiếp:** 1. Trả lại tạm dừng bằng phím Esc/P (học sinh cần dừng khi cô gọi). 2. Gộp v81 từng nhánh một, mỗi nhánh chạy `--budget` + phonecheck.

## 2026-12-04 (NGÀY) — v78, 1 commit tự lưu (3d8912d)
- **Trạng thái:** ĐẠT
- **Mới:** chỉ có sổ giám đốc (tinh-trang, kien-thuc). Không đổi `js/`, `dist/`, `sw.js` hay firestore.rules.
- **Phonecheck:** 0 lỗi, 0 nút nhỏ, không tràn. Điện thoại dọc 47/51, ngang 58/49 (hôm qua 60/60). Máy tính 18/19 (hôm qua 39/48), khung chậm nhất 483 ms. Web tải 0,5 s.
- **Nhận định:** code không đổi, nên số tụt do máy đang chạy 5 phiên game 3D lúc 03:00, không phải lỗi game.
- **Rủi ro:** chưa xác nhận lại lúc máy rảnh. WebGL2 chưa thử trên Android thật. Chưa soát "tình bạn" (trẻ có nhắn tin tự do không).
- **Việc tiếp:** 1. Chạy lại phonecheck lúc máy rảnh. Máy tính dưới 30 fps thì đo `--budget`. 2. Soát tính năng tình bạn về an toàn trẻ em.

## 2026-12-03 (NGÀY) — v78 (20 commit, 97c5bbc)
- **Trạng thái:** ĐẠT
- **Mới:** 6 chương truyện, 24 màn chơi, năng lực, sổ sưu tập 65 mục, tình bạn, lớp WebGL2 cho thế giới, đồ hoạ Mượt/Cân bằng/Đẹp, công cụ ngân sách FPS.
- **Soát:** `dist/`+`sw.js` build ở 97c5bbc, sau commit `js/` cuối (46bafff) → khớp. 10 file ext mới đều có trong FILES. firestore.rules không đổi. Không thấy khoá bí mật.
- **Phonecheck:** 0 lỗi, 0 nút nhỏ. Điện thoại 60/60 (trước 34/37). Máy tính 39/48 (trước 20/26). Web tải 0,4 s.
- **Rủi ro:** lớp WebGL2 chưa thử trên điện thoại Android tầm trung thật. Màn chơi mới chưa có học sinh chơi thử. Chưa soát "tình bạn" có cho trẻ nhắn tin tự do không.
- **Việc tiếp:** 1. Thử v78 trên 1 điện thoại Android tầm trung thật. 2. Cho 3–5 học sinh chơi chương 1 và đo thời gian chơi mỗi phiên.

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
