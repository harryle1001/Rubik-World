# BÁO CÁO VÒNG 3 — TÀU HỎA

## TÓM TẮT
Chưa đạt: video và sáu ảnh vòng 2 còn lỗi hình; không khai đã sửa hoặc đã qua cổng. Ảnh ghép và thông số được kiểm tra lại trên sản phẩm hiện có. Chưa có sản phẩm Flow trong đề quay game; còn chờ Flow nếu cần bổ sung ảnh hoặc video từ Flow.

## Đã kiểm tra
- Nhánh giao tại E:/CLAUDE CODE/Rubik-World-render-08; báo cáo chấm vòng 2 và tập lệnh dựng đã được đọc.
- ffprobe: HEVC, 1920×1080, 60 fps, 1800 khung, 30 giây; sáu ảnh 3840×2160. Ảnh ghép ANH-GHEP.jpg tạo từ sản phẩm hiện có; ffprobe-vong3.json chứa kết quả đo.
- Log vòng 2 gpu-render-frames-v2.log ghi ANGLE NVIDIA GTX 1080 Ti và 1082.7 giây dựng khung video. Đây là log cũ, không phải lượt dựng mới.

## Còn dở
- tools/render-train-20261208.mjs:309: scanDecor chỉ ẩn Sprite và Torus; quả cầu trong mờ ở cảnh ga chưa xác định nguồn và vẫn hiện trong ảnh/video. Cần truy vết đối tượng rồi render lại.
- client/js/island/train/consist.js:167: khói SphereGeometry và opacity thay đổi trong game, chưa có số đo FPS; cần giới hạn thay đổi vào bản render hoặc đo ảnh hưởng. Khói còn tách cụm; cần sửa và render kiểm tra lại.
- Bố cục hai cảnh không đúng tọa độ vàng đã công bố; chưa đo lại đầy đủ, cần căn camera và ghi tọa độ thực có bằng chứng.
- Chưa chạy lại render, chưa kiểm thử hình sau sửa, chưa đạt cổng. Báo cáo sản phẩm được bỏ các khẳng định tọa độ chưa đo.

Lý do điểm: lỗi hình và bố cục chưa sửa, kiểm tra quan trọng sau sửa chưa thực hiện; tối đa 6 điểm.
DIEM: 6/10
