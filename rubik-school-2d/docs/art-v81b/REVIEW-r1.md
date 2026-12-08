# v81b · Kiểm vòng 1 (Antigravity) → Claude sửa

Việc: `antigravity-viec/viec/20261205-035515-kiem-tra-rubik-2d-v81b-toa-nha-kiem-vong-1-cham-muc.md`.
Antigravity (Opus trong Antigravity; Gemini gần hết hạn mức) chơi thử ở 390×844 / 844×390 / 1440×900, để lại **8 ảnh lỗi có chú thích**
(`antigravity-viec/ket-qua/20261205-035515-…/err1…err8.png`, `so-sanh-truoc-sau.png`) nhưng **không ghi được báo cáo chữ / điểm** (việc kẹt ở
`dang-lam` > 1 giờ rồi Antigravity chuyển sang việc khác). Claude đọc từng ảnh, phân loại lỗi thật / ngoài phạm vi.

| # | Antigravity báo | Phân loại | Claude làm |
|---|---|---|---|
| 1 | Mái bằng (sty 4): hộp thông gió + 2 vạch lặp dọc; mái cao hơn tường | **Thật** (hộp nằm vắt sang hàng mái giữa nên bị lặp) | Hộp thông gió dời vào hàng mái trên (`by = .22T`), không còn lặp; sàn sân thượng thêm ô gạch lát mờ. Chiều cao mái = khuôn cũ (rT của từng nhà) — giữ để không xê dịch bố cục. |
| 2 | Khu nhà học sinh: lẫn nhà vector phẳng (Bếp nhà tôi, nhà kính Phạm Bách, lâu đài, container), mảng xanh, không đèn đêm | **Ngoài phạm vi v81b** | Các nhà đó là sprite vẽ tay của v65e/v66 (không qua tileset nhà) → ghi vào "Chưa làm" của spec cho bản sau. |
| 3 | Gợi ý "Vào nhà · …" đè bảng tên hàng nhà dưới (390px); bảng khu Phố mua sắm / Đà Lạt bị quầy/cầu che; "Tiệm hoa" tràn mái | **Thật** (gợi ý) · ngoài phạm vi (bảng khu của v46/v65) | Gợi ý thành mục vẽ **sau cùng** (không bị đè) có nền mực 88% + gạch vàng, chữ 16px. Bảng khu và bảng tiệm của module khác: ghi "Chưa làm". |
| 4 | 3 khu lặp chung 4 kiểu 0/4/8/12 → ít đa dạng | **Thật** | Thêm **4 biến thể** (ngói đá xám + vữa kem · sân thượng vườn xanh + gạch xám · ván xám + mái ván đỏ · ngói âm dương xám). Mỗi nhà chọn cố định theo băm khoá sprite + vị trí → 8 kiểu trên đảo, nhà cạnh nhau khác nhau. |
| 5 | Tỉ lệ mái/tường lệch φ; thiếu bóng đổ dưới-phải | Một phần | Tỉ lệ do khuôn cũ (số hàng mái/tường từng nhà) — đổi sẽ xê dịch va chạm/cửa, không làm. Bóng đổ đất dưới-phải: vượt khung sprite cache → để bản sau (ghi spec). |
| 6 | 21:00 ~1/4 cửa sổ tắt vẫn kính xanh trời + vệt nắng | **Thật** | Ô cửa sổ **tắt đèn ban đêm** riêng (`winAD/winBD`): kính mực + ánh trăng mờ `w0`, rèm sẫm, không vệt nắng. |
| 7 | Ống khói trường kẹt sau trụ cổng; bồn hoa Đà Lạt che nửa cửa sổ; mạch vữa `#f2dfac` gắt ở 390px | Mạch vữa **thật** · 2 cái kia do vị trí module khác | Mạch vữa gạch đổi sang `e3 #d3a46a` (dịu, vẫn 32 màu). Ống khói/bồn hoa: vị trí do v64s/v65d đặt → "Chưa làm". |
| 8 | Mảng vết nền đè mái nhà #7 Đà Lạt; bảng số [7] phẳng cũ | Ngoài phạm vi | Vết là lớp trang trí nền/thời tiết vẽ sau toà nhà; bảng số do v65d. Ghi "Chưa làm". |

Kiểm lại sau sửa: `node tools/art/v81b-gen.js` → atlas 480×896, **32 màu OK** (atlas + preview); ảnh mới `docs/art-v81b/after/{ngay,dem}/`.
