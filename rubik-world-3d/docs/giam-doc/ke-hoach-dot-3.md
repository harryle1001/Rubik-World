# Kế hoạch đợt 3 — cửa hàng lớn: phụ kiện, vật phẩm, xe đạp, thú cưng, 5 tiệm mới

Ngày 2026-12-05. Chủ game: "thêm nhiều vật phẩm, cửa hàng mới. sửa lại hình ảnh xe đạp luôn, tất cả loại đều khác nhau thật, vật phẩm đều vẽ ra chi tiết từng cái, và làm thật đẹp, đúng để dùng … k cần nhanh" · "mấy con vật làm lại luôn".

Phân công (luật người dùng): Claude = bản thiết kế + code lõi + chốt; Antigravity (Gemini) = concept đồ hoạ, khảo sát, kiểm tra 2 vòng, thi công rập khuôn. Hàng việc `D:\CLAUDE CODE\antigravity-viec`.

| # | Phần việc | Ai | Trạng thái |
|---|---|---|---|
| 1 | Concept phụ kiện đeo · đồ cầm tay · vật phẩm (đợt 3) | Antigravity `do-hoa` | đang làm |
| 2 | Concept chi tiết 20 xe đạp (nhìn ngang + 3/4) | Antigravity `do-hoa` | đang làm |
| 3 | Concept 5 cửa hàng mới (ngoài + trong) | Antigravity `do-hoa` | đang làm |
| 4 | Concept chi tiết 21 vật phẩm dùng được | Antigravity `do-hoa` | đang làm |
| 5 | Bộ thú cưng CC0 đồng bộ có động tác (thay 18 con) | Antigravity `nghien-cuu` | đang làm |
| 6 | Lô đất cho 5 tiệm (gần cổng trường, trên lối đi chung) | Antigravity `nghien-cuu` | **xong, Đạt 9,5/9,5** — PA1-A: khe Lô 10–11 cạnh bùng binh, dãy dọc khe, ry −2,7489, vỉa hè 2,6 m (-89.28,30.97)→(-125.46,45.96), biển wm.sign(-91.07,29.44), unify 'shops' (-109.76,39.46); toạ độ: `antigravity-viec/ket-qua/20261205-041431-…/du-lieu.json` |
| 7 | Kiểm vòng 1 đồ mặc đợt 1+2, soát code wear-art | Antigravity `kiem-tra` / `review-code` | đang làm |
| 8 | Bản thiết kế dựng 3D từng món theo concept (`thiet-ke-cua-hang-dot-3.md`) | Claude (giám đốc thiết kế) | đang làm |
| 9 | Khung: ô `acc` (phụ kiện đeo), `hand` (cầm tay), ngăn 🎁 Vật phẩm (mua theo gói, dùng trong cặp) | Claude | xong (b839af3) |
| 10 | Xe đạp: dựng lại từng chiếc theo concept, GIỮ mốc yên/ghi đông/đùi đĩa/trục bánh (`ride-pose.js`, vật lý `player.js` không đổi) | Claude | chờ concept |
| 11 | Vật phẩm dùng: `economy/use-items.js` hiệu ứng (magic.burst, model nhỏ bay lên, toast điều học được) | Claude | chờ concept |
| 12 | 5 tiệm: nhà + nội thất (`rooms/core.js`), người bán, mở đúng ngăn cửa hàng | Claude (lõi) + Antigravity `thi-cong` (đồ bày kệ) | chờ lô đất + concept |
| 13 | Thú cưng mới: nạp bộ đồng bộ, ry/size/động tác | Claude | chờ nghiên cứu |
| 14 | Kiểm 2 vòng toàn bộ, cổng Đạt cả hai ≥ 9/10, đăng artifact | Antigravity + Claude | cuối |

Ràng buộc chung: màu PAL, số đo φ, CC0, điện thoại mượt (xe ≤ 2.000 tam giác/chiếc, đồ đeo ≤ 1.300), phù hợp học sinh.

**05/12 11h:** Thi công đợt 3 (8 acc + 8 hand + 8 đồ mặc + 8 vật phẩm dùng, use-fx.js) Đạt 10/9 → đã gộp vào nhánh claude (2a2c7d2). Áo dài dựng lại trong vrm-outfit (65271a2), đang chờ Antigravity kiểm (20261205-105312). Lỗi nhỏ để sau: chong chóng/đèn kéo quân không quay trên người chơi khác (dressHero bỏ spins), dò chơi nhạc qua chữ toast, dây diều theo chest.
