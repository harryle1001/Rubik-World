 6 | 2.5 | 7.5 | 8.5 | 8 | 8.5 |# v81c · Bảng điểm (thang 100 = 62 mỹ thuật + 38 kỹ thuật, `notes/rubik2d-v81-quy-trinh.md`)

| # | Tiêu chí | Tối đa | Vòng 1 | Vòng 2 | Ai chấm / căn cứ |
|---|---|---|---|---|---|
| 1 | Đúng 32 màu, viền cùng tông | 10 | 10 | | Script: `v81c-gen.js` tự kiểm, 0 điểm ảnh ngoài bảng (chỉ bóng chân mực trong suốt, đúng spec v80) |
| 2 | Khối + ánh sáng nhất quán | 10 | 8.5 | | Antigravity (BAO-CAO-vong1, Opus bên Anti) |
| 3 | Cùng nét cảnh quan v80 | 10 | 8 | | Antigravity (BAO-CAO-vong1, Opus bên Anti) |
| 4 | Dễ nhận ra trên 390 px | 10 | 8.5 | | Antigravity (BAO-CAO-vong1, Opus bên Anti) |
| 5 | Sinh động (đi, biểu cảm, ngày–đêm) | 10 | 7.5 | | Antigravity (BAO-CAO-vong1, Opus bên Anti) |
| 6 | Đa dạng, không lặp | 6 | 2.5 | | Antigravity (BAO-CAO-vong1, Opus bên Anti) |
| 7 | Tỉ lệ, khoảng cách theo φ | 6 | 6 | | Antigravity (BAO-CAO-vong1, Opus bên Anti) |
| 8 | FPS điện thoại dọc (tụt ≤ 5 → 12) | 12 | 12 | | phonecheck: trước 60/60 · 57/59, sau 57/60 · 60/59; lượt r1 sau sửa 60/60 · 60/60 (`phonecheck.md`) |
| 9 | 0 lỗi console, không tràn, chữ ≥ 14, nút ≥ 44 | 10 | 10 | | phonecheck 12 lần: 0 lỗi, 0 nút nhỏ, 0 chữ nhỏ |
| 10 | Tải thêm ≤ 150 KB → 6 | 6 | 6 | | atlas.png 9,3 KB + v81c-char.js 22,8 KB (8,8 KB gzip) ≈ 32 KB |
| 11 | Mã sạch, chạy lại y hệt, không ảnh bản quyền | 10 | 10 | | Chỉ file mới + 1 dòng FILES; chạy lại `v81c-gen.js` → git không đổi byte nào; mọi điểm ảnh vẽ bằng code |
| | **Tổng** | 100 | **89** (48 + 41) | | Gộp khi ≥ 80 ở vòng 2 và không có mục chặn |

Mục chặn: màu ngoài bảng (không) · lỗi console (không) · FPS tụt > 10 (không) · ảnh bản quyền (không).

Vòng 1: Antigravity (Opus) chấm mục 2–7 = 41/52 trên bản TRƯỚC khi sửa (`REVIEW-r1.md`); 9 lỗi đã sửa, chờ vòng 2 chấm lại. Phonecheck lượt r1 (sau sửa): dọc 60/60, không tụt.
