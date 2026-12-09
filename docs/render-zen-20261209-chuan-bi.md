# Chuẩn bị render khu zen ngày 09/12/2026

- Nhánh xuất phát: `gop/tong-0712` (2f18a131); đường dẫn game `client/ocean.html`, máy chủ `server/index.js`.
- Chủ đề mới: mưa nhẹ tại rừng thiền quanh Đền Tri Thức. Không dùng lại các góc bờ biển ngày 07/12 và đường sắt ngày 08/12 trong sổ cảnh.
- Nguồn bố trí: `client/js/island/zone-zen.js`: hệ tọa độ địa phương quanh `TEMPLE_C`, xoay π/4; hồ sen (13,-6), cầu (13,-14) tới (13,2), vườn đá (-12.5,4), đình (-30,15), chuông (-11,-13). Cần kiểm góc máy thật trước khi chốt.
- Tham khảo quy trình khung hình tất định: `tools/render-train-20261208.mjs` trong worktree `Rubik-World-render-08`; không sao chép các góc hoặc khung hình tàu.
- Tiếp theo: tạo kịch bản camera mới, mưa nhẹ; chạy preview GPU để xác minh cảnh và renderer NVIDIA, sửa nếu cần; xuất 4–6 ảnh 3840×2160 và video 20–40 giây 1080p60 bằng NVENC qua hàng đợi; kiểm ffprobe, xem ảnh/video, ghi bằng chứng và sổ footage. Chưa có sản phẩm hoặc kiểm thử thực tế.

## Ki?m tra b? sung
- `client/js/island/weather.js:7` h? tr? `ctx.weather.set('drizzle')` cho m?a ph?n; ph?i ki?m tra th?c t? khi quay.
- `client/js/island/zone-zen.js:368`: `root.add(im)` n?m sau `//` n?n c?c c?m tre kh?ng ???c th?m v?o c?nh; c?n s?a v? x?c nh?n h?nh ?nh tr??c khi ch?n b? c?c.
- H?ng ??i GPU l?c ki?m tra ?ang ??y, ch?a ch?y preview v? ch?a x?c minh WebGL NVIDIA. C?ng ki?m tr??t do thi?u s?n ph?m, ?nh gh?p v? s? ?o; xem b?o c?o vi?c.

## Kiểm tra tiếp ngày 09/12
- Kiểm tra cú pháp zone-zen.js đạt; chưa kiểm thử trình duyệt hoặc render.
- Dòng 368: root.add(im) bị chú thích; cần sửa và kiểm chứng trực quan trước khi quay.
- Cổng còn trượt vì chưa có sản phẩm và số đo; xem báo cáo việc.
