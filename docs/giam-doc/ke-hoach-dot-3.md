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
| 6 | Lô đất cho 5 tiệm (gần cổng trường, trên lối đi chung) | Antigravity `nghien-cuu` | đang làm |
| 7 | Kiểm vòng 1 đồ mặc đợt 1+2, soát code wear-art | Antigravity `kiem-tra` / `review-code` | đang làm |
| 8 | Bản thiết kế dựng 3D từng món theo concept (`thiet-ke-cua-hang-dot-3.md`) | Claude (giám đốc thiết kế) | đang làm |
| 9 | Khung: ô `acc` (phụ kiện đeo), `hand` (cầm tay), ngăn 🎁 Vật phẩm (mua theo gói, dùng trong cặp) | Claude | xong (chưa commit) |
| 10 | Xe đạp: dựng lại từng chiếc theo concept, GIỮ mốc yên/ghi đông/đùi đĩa/trục bánh (`ride-pose.js`, vật lý `player.js` không đổi) | Claude | chờ concept |
| 11 | Vật phẩm dùng: `economy/use-items.js` hiệu ứng (magic.burst, model nhỏ bay lên, toast điều học được) | Claude | chờ concept |
| 12 | 5 tiệm: nhà + nội thất (`rooms/core.js`), người bán, mở đúng ngăn cửa hàng | Claude (lõi) + Antigravity `thi-cong` (đồ bày kệ) | chờ lô đất + concept |
| 13 | Thú cưng mới: nạp bộ đồng bộ, ry/size/động tác | Claude | chờ nghiên cứu |
| 13b | 13 vật phẩm dùng còn lại theo concept 21 món (bánh chưng, kẹo bông, kem que, pháo hoa que, bình tưới, chong chóng giấy, diều sáo, đèn kéo quân, trống bỏi, con quay, máy ảnh lấy liền, ống nhòm, la bàn, hộp nhạc…) — `antigravity-viec/ket-qua/20261205-041354-do-hoa-rubik-3d-concept-chi-tiet-21-vat-pham-dung/` | Antigravity `thi-cong` (sau khi thi công đợt 3 xong, cùng file) | chờ |
| 14 | Kiểm 2 vòng toàn bộ, cổng Đạt cả hai ≥ 9/10, đăng artifact | Antigravity + Claude | cuối |

Ràng buộc chung: màu PAL, số đo φ, CC0, điện thoại mượt (xe ≤ 2.000 tam giác/chiếc, đồ đeo ≤ 1.300), phù hợp học sinh.

**Hạn mức (05/12):** Gemini bên Antigravity hết, làm mới **11/12/2026 11:55**. Theo luật người dùng: việc cần Gemini (vẽ nốt 13 concept xe 06, 08–19 + nội thất 3 tiệm 3–5) ĐỢI tới lúc đó, không dùng công cụ vẽ khác; việc chỉ cần code/kiểm tra thì Antigravity chạy bằng Claude Opus bên Anti.
