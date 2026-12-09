## TÓM TẮT
- CHƯA ĐẠT: chưa chạy lại 36/36 trên cả ba cỡ ở commit `abe18616`; chưa có phép đo PC ≥60 FPS đáng tin cậy tại commit này. Không gộp, không push.
- Tiếp tục việc dở: `desk-v2.json` 36/36 (05:09), `land-v3.json` 36/36 (06:44), `port-v3.json` 36/36 (06:57); cả ba trước commit hiệu năng 08:00. Các lượt này có giới hạn kiểm thử bên dưới.
- Mẫu GPU sau commit: `gpu-fps-v4.json`, GTX 1080 Ti/ANGLE D3D11, 17,06 FPS, p99 633,3 ms, 360 lần vẽ, 829 nghìn tam giác tại điểm xuất phát; không có dữ liệu tải nền tại lúc đo nên chưa kết luận nguyên nhân. Mẫu `gpu-fps-v3.json` trước commit: 41,59 FPS.
- Hai người: `mp-doc-lap.log` ghi A ngồi, B thấy A và ghế khóa; tàu 137,8/138,6 sau 8 giây. Test mở quyền thử nghiệm, không chứng minh mua/quyền thật; chạy trước commit cuối.
- Đã chạy lại `node scripts/build-app.js`: thành công; `node --check` ba tập lệnh kiểm tra: thành công. Chưa chạy lại `app:build`, nhị phân, điện thoại thật.

## LỖI / GIỚI HẠN VÀ CÁCH SỬA
- `tools/full-playtest.mjs:298`: 7 minigame không có trong menu được mở trực tiếp bằng API nhưng vẫn tính PASS; kiểm lối vào thật hoặc đánh dấu chưa kiểm, không thay bằng gọi API.
- `tools/full-playtest.mjs:733`: mưa bật trực tiếp bằng API, chưa chứng minh thao tác người chơi; bổ sung ca qua UI nếu tính đó là yêu cầu.
- `tools/full-playtest.mjs:693`: khi không chờ được phà, test có thể gọi `pilot.board()`; báo riêng đường giả lập, kiểm lại đường lên phà qua giao diện.
- `tools/astra-gpu-check.mjs:30`: mẫu rAF chỉ ở điểm xuất phát trong headless, chưa đủ đại diện toàn hành trình; đo lại sau khi GPU rảnh, lưu tải GPU, mẫu và trạng thái cảnh, rồi chạy ba lượt đầy đủ trên đúng commit.
- Kết quả MP dùng debug/override quyền (`tools/train-mp-test.mjs:16`, `:23`), còn thiếu kiểm chứng hành trình người chơi bình thường.

## KIỂM TRA TIẾP NGÀY 09/12
- `npm.cmd run app:build` đóng gói web nhưng thất bại ở `npx cap sync`: thiếu Capacitor CLI trong node_modules dùng chung; xem `app-build-astra.log`. Cài phụ thuộc vào worktree riêng rồi chạy lại.
- Xếp đo FPS qua GPU 1080 Ti, không được cấp vì tải 99–100%; đã hủy hàng chờ và dừng server riêng. Không có phép đo hay tab mới. Ảnh ghép và hai ảnh từ lượt cũ, không chứng minh commit cuối.
- Cổng tự kiểm sau bổ sung ảnh: còn trượt 8 mục, thiếu dữ liệu đo đáng tin cậy; chưa tạo DO-DAC.json.

## TIẾP TỤC
- Đã thử xếp `astra-215801-fps` qua `gpu-chay.mjs --card 1080 --vram 1.618`; GPU 1080 Ti 98–100% với các công việc khác, hàng đợi chưa cấp card. Đã hủy lượt chờ và dừng server riêng; không mở trình duyệt mới, không đo giả CPU.
- Khi card rảnh: chạy lại FPS, 36 ca từng cỡ và 2 người trên commit cuối; sửa nguyên nhân xác định được, kiểm lại tối đa hai vòng. Còn chờ Flow nếu phát sinh yêu cầu hình/video; đề này không yêu cầu tạo hình.
Lý do điểm: tiêu chí FPS và ba lượt ở commit cuối chưa chứng minh; giới hạn kiểm thử quan trọng, tối đa 6.
DIEM: 6/10
