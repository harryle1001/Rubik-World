# v81b · Bảng điểm (thang 100: 62 mỹ thuật + 38 kỹ thuật)

Trạng thái 2026-12-05 (sau vòng 2): **ĐẠT — 95/100**, 0 mục chặn. Antigravity chấm mục 2–7 (`BAO-CAO-vong2.md`, Opus trong Antigravity, DIEM 9.0/10);
mục 1, 8–11 do Claude đo. Lỗi duy nhất vòng 2 (gợi ý "Vào nhà" không hiện) đã sửa sau khi chấm — xem `REVIEW-r2.md`.

| # | Mục | Tối đa | Điểm | Ai chấm / căn cứ |
|---|---|---|---|---|
| 1 | Đúng bảng 32 màu | 10 | **10** | `node tools/art/v81b-gen.js` tự kiểm atlas + preview: 0 điểm ảnh ngoài bảng; sprite cache đưa về 32 màu lúc tạo |
| 2 | Khối / ánh sáng (nắng trên-trái) | 10 | **9** | Antigravity: nắng trên-trái + Bayer đạt; trừ 1 vì chưa có bóng đổ xuống đất dưới-phải |
| 3 | Cùng nét với nền/cây v80 | 10 | **10** | Antigravity: viền 1px cùng tông, hoà với cỏ/cây v80 (so `?nov81b`), mái lặp không mối |
| 4 | Dễ nhận ở 390px | 10 | **8** | Antigravity: chữ bảng 16px rõ dấu; trừ 2 vì gợi ý "Vào nhà" không hiện (đã sửa sau chấm) |
| 5 | Sinh động ngày ↔ đêm | 10 | **10** | Antigravity: ~3/4 cửa sáng ấm, 1/4 tắt kính mực, đèn tường vàng |
| 6 | Đa dạng | 6 | **6** | Antigravity: 8 biến thể, nhà liền kề khác kiểu |
| 7 | Tỉ lệ φ | 6 | **5** | Antigravity: trừ 1 — vài nhà 1 tầng giữ khuôn cũ (mái 64px gấp đôi tường 32px) |
| 8 | FPS điện thoại dọc tụt ≤ 5 | 12 | **12** | phonecheck 8762: 60/60 → 57–60/58–60 (tụt tối đa 3); tại chỗ nhiều nhà không tụt (phố 50→54, khu nhà 54,5→55,5) |
| 9 | 0 lỗi / tràn / chữ < 14px / nút < 44px | 10 | **10** | 3 cỡ màn hình sạch ở các lượt vào được game; 1 lượt ngang không vào được game (đồng hồ "?") → chạy lại sạch |
| 10 | Tải thêm ≤ 150 KB | 6 | **6** | atlas 28 KB + v81b-build.js 6,3 KB brotli ≈ 34 KB |
| 11 | Code sạch | 10 | **9** | 1 file lớp mở rộng, chỉ bọc hàm cũ, `?nov81b` tắt hẳn; trừ 1: nhiều bọc hàm cache (4 điểm) cần ghi chú thứ tự bọc |
| | **Claude (1, 8–11)** | 48 | **47** | |
| | **Antigravity (2–7)** | 52 | **48** | |
| | **Tổng** | 100 | **95** | ≥ 80, 0 mục chặn → đạt điều kiện gộp |

Điều kiện gộp: tổng ≥ 80 ở vòng 2 và không mục nào bị chặn. Phonecheck của Antigravity vòng 2 (cổng 8762): điện thoại dọc 60/60 → 60/60, ngang 60/60 → 60/60, máy tính 42/47 → 42/42; 0 lỗi ở cả 3 cỡ.
