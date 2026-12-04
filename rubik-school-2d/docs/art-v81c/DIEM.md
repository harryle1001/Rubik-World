# v81c · Bảng điểm (thang 100 = 62 mỹ thuật + 38 kỹ thuật, `notes/rubik2d-v81-quy-trinh.md`)

| # | Tiêu chí | Tối đa | Vòng 1 | Vòng 2 | Ai chấm / căn cứ |
|---|---|---|---|---|---|
| 1 | Đúng 32 màu, viền cùng tông | 10 | 10 | | Script: `v81c-gen.js` tự kiểm, 0 điểm ảnh ngoài bảng (chỉ bóng chân mực trong suốt, đúng spec v80) |
| 2 | Khối + ánh sáng nhất quán | 10 | chờ | | Antigravity |
| 3 | Cùng nét cảnh quan v80 | 10 | chờ | | Antigravity |
| 4 | Dễ nhận ra trên 390 px | 10 | chờ | | Antigravity |
| 5 | Sinh động (đi, biểu cảm, ngày–đêm) | 10 | chờ | | Antigravity |
| 6 | Đa dạng, không lặp | 6 | chờ | | Antigravity |
| 7 | Tỉ lệ, khoảng cách theo φ | 6 | chờ | | Antigravity |
| 8 | FPS điện thoại dọc (tụt ≤ 5 → 12) | 12 | 12 | | phonecheck: trước 60/60 · 57/59, sau 57/60 · 60/59 (`phonecheck.md`) |
| 9 | 0 lỗi console, không tràn, chữ ≥ 14, nút ≥ 44 | 10 | 10 | | phonecheck 12 lần: 0 lỗi, 0 nút nhỏ, 0 chữ nhỏ |
| 10 | Tải thêm ≤ 150 KB → 6 | 6 | 6 | | atlas.png 8,9 KB + v81c-char.js 18 KB (7 KB gzip) ≈ 27 KB |
| 11 | Mã sạch, chạy lại y hệt, không ảnh bản quyền | 10 | 10 | | Chỉ file mới + 1 dòng FILES; chạy lại `v81c-gen.js` → git không đổi byte nào; mọi điểm ảnh vẽ bằng code |
| | **Tổng** | 100 | 48 + (2–7) | | Gộp khi ≥ 80 ở vòng 2 và không có mục chặn |

Mục chặn: màu ngoài bảng (không) · lỗi console (không) · FPS tụt > 10 (không) · ảnh bản quyền (không).
