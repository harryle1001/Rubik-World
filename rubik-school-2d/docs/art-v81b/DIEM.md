# v81b · Bảng điểm (thang 100: 62 mỹ thuật + 38 kỹ thuật)

Trạng thái 2026-12-05 08:00: **chưa chốt** — Antigravity đã nhận vòng 2 (23:25 UTC, Opus trong Antigravity) nhưng chưa nộp `BAO-CAO-vong2.md`.
Mục 2–7 chờ Antigravity chấm; mục 1, 8–11 do Claude đo.

| # | Mục | Tối đa | Điểm | Ai chấm / căn cứ |
|---|---|---|---|---|
| 1 | Đúng bảng 32 màu | 10 | **10** | `node tools/art/v81b-gen.js` tự kiểm atlas + preview: 0 điểm ảnh ngoài bảng; sprite cache đưa về 32 màu lúc tạo |
| 2 | Khối / ánh sáng (nắng trên-trái) | 10 | chờ | Antigravity vòng 2 |
| 3 | Cùng nét với nền/cây v80 | 10 | chờ | Antigravity vòng 2 |
| 4 | Dễ nhận ở 390px | 10 | chờ | Antigravity vòng 2 |
| 5 | Sinh động ngày ↔ đêm | 10 | chờ | Antigravity vòng 2 |
| 6 | Đa dạng | 6 | chờ | Antigravity vòng 2 (đã thêm 4 biến thể sau vòng 1) |
| 7 | Tỉ lệ φ | 6 | chờ | Antigravity vòng 2 |
| 8 | FPS điện thoại dọc tụt ≤ 5 | 12 | **12** | phonecheck 8762: 60/60 → 57–60/58–60 (tụt tối đa 3); tại chỗ nhiều nhà không tụt (phố 50→54, khu nhà 54,5→55,5) |
| 9 | 0 lỗi / tràn / chữ < 14px / nút < 44px | 10 | **10** | 3 cỡ màn hình sạch ở các lượt vào được game; 1 lượt ngang không vào được game (đồng hồ "?") → chạy lại sạch |
| 10 | Tải thêm ≤ 150 KB | 6 | **6** | atlas 28 KB + v81b-build.js 6,3 KB brotli ≈ 34 KB |
| 11 | Code sạch | 10 | **9** | 1 file lớp mở rộng, chỉ bọc hàm cũ, `?nov81b` tắt hẳn; trừ 1: nhiều bọc hàm cache (4 điểm) cần ghi chú thứ tự bọc |
| | **Claude (1, 8–11)** | 48 | **47** | |
| | **Antigravity (2–7)** | 52 | chờ | |

Điều kiện gộp: tổng ≥ 80 ở vòng 2 và không mục nào bị chặn. Cần ≥ 33/52 ở mục 2–7.
