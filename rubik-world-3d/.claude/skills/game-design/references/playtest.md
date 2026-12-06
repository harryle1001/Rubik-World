# Chơi thử, đo lường, phát hành

## 1. Chơi thử (playtest)
- **Sớm và thường xuyên**: greybox đã chơi thử được.
- **Quan sát, đừng giải thích**: để người chơi tự chơi; ghi lại chỗ dừng, lạc, bấm sai, cười, bỏ.
- **Nghĩ to (think aloud)** với học sinh lớn; với học sinh nhỏ quan sát nét mặt.
- **Hỏi sau**: "Phần nào em thích nhất? Chán nhất? Muốn làm gì mà không làm được?"
- 5 người chơi tìm ra ~80% vấn đề lớn; sửa rồi thử nhóm mới.
- **Bot playtest** (Playwright): chạy hằng ngày các ca 3 cỡ màn hình — `tools/full-playtest.mjs`, va chạm, xe, leo, cử chỉ.

## 2. Đo lường (khi có máy chủ)
- Phễu: mở game → qua màn đầu → hoàn thành nhiệm vụ 1 → quay lại hôm sau.
- Nơi người chơi bỏ cuộc (bản đồ nhiệt vị trí thoát).
- Tỉ lệ đúng theo câu hỏi (câu quá khó/dễ, phương án nhiễu tệ).
- Thời gian mỗi hoạt động; FPS theo thiết bị.
- Ẩn danh, gộp; không thu dữ liệu cá nhân trẻ em.

## 3. Checklist trước khi phát hành 1 tính năng
- [ ] Trải nghiệm 1 câu đạt chưa (chơi thử xác nhận)?
- [ ] Chạy được trên điện thoại dọc, ngang, máy tính; nút không che nhau, ≥ 44 px.
- [ ] Có ✕ / thoát ở mọi bảng; Esc đóng được.
- [ ] Không kẹt, không xuyên, không rơi biển (collide-test, walk-bot).
- [ ] Ngân sách hiệu năng giữ nguyên hoặc tốt hơn (số đo trước/sau).
- [ ] Không lỗi console; tải lại không mất dữ liệu lưu.
- [ ] Nội dung học đúng kiến thức, phù hợp lớp; chữ tiếng Việt chuẩn.
- [ ] An toàn trẻ em: không chat tự do, không quảng cáo, không mua bằng cảm xúc.
- [ ] Tài nguyên CC0/MIT, đã ghi CREDITS.
- [ ] 1 commit có ảnh chụp; cập nhật HANDOFF/CLAUDE.md nếu thêm hệ thống mới.

## 4. Khi cắt bớt
Ưu tiên giữ: vòng lặp lõi > cảm giác chơi > nội dung học > lượng nội dung > trang trí. Cắt tính năng làm rối hơn là làm dở tất cả.
