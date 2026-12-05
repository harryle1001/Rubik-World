# v81c · Bảng điểm (thang 100 = 62 mỹ thuật + 38 kỹ thuật, `notes/rubik2d-v81-quy-trinh.md`)

| # | Tiêu chí | Tối đa | Vòng 1 | Vòng 2 | Ai chấm / căn cứ |
|---|---|---|---|---|---|
| 1 | Đúng 32 màu, viền cùng tông | 10 | 10 | 10 | Script: `v81c-gen.js` tự kiểm, 0 điểm ảnh ngoài bảng (chỉ bóng chân mực trong suốt, đúng spec v80); đồ vẽ đè (mũ, tủ đồ) kéo về 32 màu |
| 2 | Khối + ánh sáng nhất quán | 10 | 8.5 | 7.5 | Antigravity (BAO-CAO-vong1 / vong2, Opus bên Anti) |
| 3 | Cùng nét cảnh quan v80 | 10 | 8 | 5.5 | Antigravity |
| 4 | Dễ nhận ra trên 390 px | 10 | 8.5 | 9 | Antigravity |
| 5 | Sinh động (đi, biểu cảm, ngày–đêm) | 10 | 7.5 | 6.5 | Antigravity |
| 6 | Đa dạng, không lặp | 6 | 2.5 | 6 | Antigravity |
| 7 | Tỉ lệ, khoảng cách theo φ | 6 | 6 | 6 | Antigravity |
| 8 | FPS điện thoại dọc (tụt ≤ 5 → 12) | 12 | 12 | 12 | phonecheck (`phonecheck.md`): r1 60/60 · 60/60; r2 60/60 · 60/56 (main 60/52 · 60/59) |
| 9 | 0 lỗi console, không tràn, chữ ≥ 14, nút ≥ 44 | 10 | 10 | 10 | phonecheck 12 lần mỗi lượt: 0 lỗi, 0 nút nhỏ, 0 chữ nhỏ |
| 10 | Tải thêm ≤ 150 KB → 6 | 6 | 6 | 6 | atlas.png 9,3 KB + v81c-char.js 29,5 KB (11,2 KB gzip) ≈ 39 KB |
| 11 | Mã sạch, chạy lại y hệt, không ảnh bản quyền | 10 | 10 | 10 | Chỉ file mới + 1 dòng FILES; chạy lại `v81c-gen.js` → không đổi byte nào; mọi điểm ảnh vẽ bằng code |
| | **Tổng** | 100 | **89** (48 + 41) | **88,5** (48 + 40,5) | Gộp khi ≥ 80 ở vòng 2 và không có mục chặn |

Mục chặn: màu ngoài bảng (không) · lỗi console (không) · FPS tụt > 10 (không) · ảnh bản quyền (không).

- Vòng 1: Antigravity chấm mục 2–7 = 41/52 trên bản TRƯỚC khi sửa. 9 lỗi đã sửa, thêm 4 lỗi Claude chấm độc lập (7,5/10) tìm thấy (`REVIEW-r1.md`).
- Vòng 2: Antigravity xác nhận 9/9 lỗi vòng 1 đã hết, chấm mục 2–7 = 40,5/52 trên bản 7142f5a, TRƯỚC khi sửa 3 lỗi vòng 2.
  3 lỗi đó đã sửa (`REVIEW-r2.md`): bỏ lớp vẽ lại của v53v, thầy cô V62K vẽ bằng v81c, mặt lưng có khối.
  Điểm mục 3 và 5 (5,5 và 6,5) bị trừ chính vì 2 lỗi nghiêm trọng đó. Tổng vòng 2 = **88,5 ≥ 80**, không có mục chặn → đủ điều kiện gộp theo thang này.
- Cổng của hàng việc Antigravity (cả hai chấm ≥ 9/10) chưa đạt sau 2 vòng: Antigravity 3,5/10 (2 lỗi nghiêm trọng, đã sửa ở 2731bfc), Claude 8,5/10 trên 2731bfc (3 lỗi còn lại đã sửa ở 417d5a6). Bản cuối 417d5a6 chưa ai chấm lại.
