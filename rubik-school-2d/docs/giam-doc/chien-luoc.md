# Chiến lược — Rubik School 2D

Giám đốc cập nhật vào Thứ Hai (phương án doanh thu) và ngày 1 hằng tháng (định hướng). Số ước tính phải ghi giả định; chưa kiểm chứng thì ghi "giả thuyết".

## Định hướng 12 tháng (viết lại 2026-12-01)
- **Sản phẩm:** game học tập trên web cho học sinh tiểu học và THCS Việt Nam. Chạy mượt trên điện thoại tầm trung, không cần cài.
- **Khách trả tiền:** nhà trường và trung tâm (B2B) trước, phụ huynh sau. Không quảng cáo, không hộp may rủi.
- **Lộ trình:**
  - Quý 1 (12/2026–2/2027): sửa hiệu năng, thêm "chế độ lớp học" và bộ đếm giữ chân ẩn danh, chạy 1 lớp thí điểm.
  - Quý 2: 3 lớp và người trả tiền đầu tiên.
  - Quý 3: gói trường có giá thật, có bảng theo dõi cho giáo viên.
  - Quý 4: gói phụ huynh.
- **Đích tháng 11/2027 (giả thuyết):** 10 lớp trả tiền × 300k = 3 tr đ/tháng. Chi phí hạ tầng gần 0 đ.
- **An toàn trẻ em:** từ 1/1/2026 áp dụng Luật Bảo vệ dữ liệu cá nhân 91/2025 và Nghị định 356/2025. Nghị định 330/2026 quy định xử phạt từ 19/8/2026. Game chỉ lưu tên hiển thị, không lưu tên thật, email hay ảnh của học sinh. Phụ huynh hoặc nhà trường phải đồng ý bằng văn bản.

## Mục tiêu quý 1 (1/12/2026 – 28/2/2027)
| # | Mục tiêu | Số đo | Hiện tại (1/12) |
|---|---|---|---|
| 1 | Điện thoại mượt trở lại | Phonecheck điện thoại dọc ≥ 55 fps khi đứng và khi đi | 34 / 37 fps |
| 2 | Có 1 lớp thí điểm và đo được giữ chân | ≥ 20 học sinh chơi; tỉ lệ quay lại sau 7 ngày (D7) ≥ 30%, đếm ẩn danh | 0 lớp, chưa có bộ đếm |
| 3 | Có tín hiệu trả tiền | Có 1 trường hoặc trung tâm đồng ý trả ≥ 300k/lớp/tháng sau thí điểm (thư hoặc tin nhắn xác nhận) | 0 |

**Đánh giá tháng 11/2026:** tháng trước chưa đặt mục tiêu có số đo, chỉ có dự kiến. Kết quả so với dự kiến: 0/3.
- Lớp thí điểm: 0.
- D7: chưa đo được.
- Người trả tiền: 0.

Phần kỹ thuật đã làm được:
- Chuyển web sang GitHub Pages, tải 0,6 s.
- Không còn nút nhỏ hơn 44px.
- Thêm tầng mạng RTDB.

Phần kỹ thuật còn lùi: FPS điện thoại dọc tụt từ 60 xuống 34.

## Phương án doanh thu (xếp hạng 2026-12-01)
Giá tham chiếu (dữ kiện):
- Kahoot EDU khoảng $12.99 mỗi giáo viên mỗi tháng.
- Blooket Plus $4.99 mỗi tháng.
- Prodigy $58.95–118.95 mỗi năm.

Giá các app Việt Nam (VioEdu, Monkey) chưa có nguồn chính thức nên chưa dùng làm căn cứ.

| # | Phương án | Ai trả | Giá dự kiến (giả thuyết) | Chi phí | Ước tính/tháng (giả định) | Rủi ro | Bước đầu tuần này | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| 1 | Gói trường hoặc trung tâm (giấy phép theo lớp) | Nhà trường, trung tâm | 300k đ/lớp/tháng, bậc φ: 300k → 485k → 785k | gần 0 (Firebase miễn phí) | 1 trường × 5 lớp = 1,5 tr đ (giả định đã thí điểm xong và họ đồng ý trả) | bán chậm; chưa có chế độ lớp học; chưa có số D7 | Chủ dự án gửi thư mời thí điểm cho 3 giáo viên hoặc trung tâm quen | ƯU TIÊN 1 |
| 2 | Gói phụ huynh | Phụ huynh | 49k đ/tháng hoặc 299k đ/năm | phí cổng thanh toán 2–3% | 1.000 người chơi × 2% trả = 20 × 49k ≈ 1 tr đ | chưa có người chơi; phụ huynh phải xác nhận | Chờ số D7 (quý 2) | ĐỀ XUẤT |
| 3 | Đồ trang trí (không ảnh hưởng thắng thua) | Phụ huynh | 10k–26k đ/món | gần 0 | < 0,5 tr đ khi chưa có > 1.000 người chơi/ngày | luật trẻ em; trẻ dễ bị dụ tiêu tiền | Chưa làm | ĐỀ XUẤT |
| – | Cổng game web có quảng cáo | Nhà quảng cáo | chia doanh thu | 0 | — | quảng cáo hiện cho trẻ em | — | LOẠI |

## Chiến lược phát triển công ty (2026-12-01, gần 0 đồng)
- **Sản phẩm:**
  - Sửa FPS trước mọi tính năng mới.
  - Sau đó làm "chế độ lớp học": giáo viên tạo mã lớp, học sinh vào bằng tên hiển thị, có bảng ai chơi bao lâu. Đây chính là thứ nhà trường trả tiền.
- **Kênh:** giáo viên quen, rồi nhóm Facebook giáo viên tiểu học và THCS, rồi trung tâm dạy kèm và trung tâm Rubik. Không chạy quảng cáo trả tiền.
- **Đối tác:** 1 giáo viên "đại sứ" được dùng miễn phí trọn đời, đổi lại góp ý và cho phép dùng lời nhận xét để giới thiệu.
- **Nhân lực:**
  - Chủ dự án: bán hàng, gặp trường.
  - AI (giám đốc và nhân viên): code, kiểm tra, viết tài liệu.
  - Ollama: soạn nội dung câu hỏi số lượng lớn.
- **Ngân sách:** 0 đ. Khoản chi đầu tiên chỉ khi có người trả tiền: tên miền khoảng 300k đ/năm.

## Quyết định đang chờ chủ dự án
- (2026-11-30, chưa trả lời) Anh có quen giáo viên hoặc trung tâm nào cho 1 lớp chơi thử miễn phí 4 tuần không? Cần phụ huynh đồng ý; game chỉ lưu tên hiển thị.
- (2026-11-30, chưa trả lời) Anh có đồng ý giá thử 300k đ/lớp/tháng không?
- (2026-12-01) Anh có duyệt 3 mục tiêu quý 1 ở trên không? Thứ tự đề xuất: FPS → chế độ lớp học và bộ đếm D7 ẩn danh → thí điểm.
