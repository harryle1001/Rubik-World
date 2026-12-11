# v83 · Đồ hoạ Flow cho mọi khu — ĐỀ CHUNG (mọi việc v83 đọc file này trước)

Game: Trường Rubik Của Hà Quân (Rubik School 2D), thế giới mở pixel art nhìn từ trên xuống 3/4.
Người dùng muốn MỌI KHU trong game đẹp như các ảnh Flow đã làm (xem `_ref/`). Ảnh của việc này sẽ được Claude cắt thành sprite đưa thẳng vào game, nên phải đúng khuôn dưới đây.

## Ảnh mẫu phong cách (đưa vào Flow làm ingredient ở MỌI lần tạo)
- `E:/CLAUDE CODE/rubikschool2d/docs/art-v83/_ref/P1-tong-the.png` — nét chuẩn: cỏ, cây, ghế, đường lát, đồ chơi, học sinh.
- `_ref/K2-cho.png` — nét chuẩn nhà cửa. `_ref/V1-bang-vat-pham.png` — nét chuẩn bảng vật phẩm rời.
- `_ref/S1-sheet-4-huong.png` — nhân vật chính (thước đo tỉ lệ).

## Phong cách bắt buộc
Pixel art sạch, điểm ảnh vuông to đều (không mờ, không khử răng cưa, không gradient mượt), viền tối 1px cùng tông, nắng từ trên-trái, bóng đổ elip mềm dưới-phải, góc nhìn trên xuống 3/4 (thấy mặt trên + mặt trước). Màu tươi dịu, không neon. Cùng độ to điểm ảnh với `P1-tong-the.png`. Không chữ, không logo, không dấu sao Gemini, không khung viền ảnh. Biển hiệu để TRỐNG (game tự viết chữ).

## Mỗi khu giao 3 ảnh, khổ 16:9 (bản gốc lớn nhất Flow cho tải)
1. `<khu>/vat-lon.png` — BẢNG VẬT RỜI cỡ lớn: 4–6 công trình/vật lớn của khu, mỗi vật đứng RIÊNG, cách nhau ≥ 1/10 chiều ngang ảnh, không chạm mép, không chồng nhau, trên nền TRƠN một màu `#fbf1d3` (không cỏ, không sàn, không bóng nền lan rộng — chỉ bóng elip nhỏ ngay dưới vật). Góc dưới-trái đặt nhân vật chính đứng nhìn thẳng làm THƯỚC: vật vẽ đúng tỉ lệ với cậu bé như trong `P1-tong-the.png` (cây cao ≈ 3 lần người, ghế dài ≈ 1,6 lần chiều ngang người).
2. `<khu>/vat-nho.png` — BẢNG VẬT RỜI cỡ nhỏ: 10–16 đồ vật nhỏ + mảnh trang trí của khu, cùng luật nền trơn / cách nhau / có thước nhân vật.
3. `<khu>/canh.png` — CẢNH hoàn chỉnh của khu như `P1-tong-the.png`: đủ các vật ở 2 bảng trên bày thành khu sống động, có 6–10 học sinh áo trắng quần navy đang chơi/hoạt động đúng khu. Chủ thể chính trên đường 0,382 / 0,618. Ảnh này dùng làm thẻ giới thiệu khu trong game.

Vật trong `canh.png` và trong 2 bảng phải là CÙNG một thiết kế (tạo cảnh trước, rồi đưa cảnh làm ingredient để tách vật ra bảng; hoặc ngược lại).

## Quy trình tiết kiệm
- Viết sẵn mọi prompt, mỗi lần tạo x2 biến thể, chọn từ lưới thu nhỏ, tải một lượt cuối. Tối đa 3 lượt/ảnh.
- Kiểm trên đĩa: đúng 16:9, nền bảng vật đúng trơn một màu, vật không dính nhau, không chữ.
- Tải bản gốc: ảnh Flow đổi đuôi `=sNNN-rw` thành `=s0` là ảnh gốc.

## Giao
`E:/CLAUDE CODE/antigravity-viec/ket-qua/<việc>/<khu>/vat-lon.png | vat-nho.png | canh.png` (tên thư mục khu đúng mã khu trong đề, chữ thường không dấu) + `BAO-CAO.md` ≤ 40 dòng: TÓM TẮT, link project Flow, bảng file ↔ danh sách vật trong mỗi bảng theo thứ tự trái→phải, trên→dưới (Claude dùng để đặt tên sprite), lỗi nhỏ. Dòng cuối `Lý do điểm: …` rồi `DIEM: X/10`.
Trình duyệt báo "not open in any Hub window" → ghi vào BAO-CAO, đặt `trang_thai: loi`, dừng.
