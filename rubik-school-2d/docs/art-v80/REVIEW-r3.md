# Vòng 3

Người chấm: giám đốc mỹ thuật (chỉ xem ảnh: `docs/art-v80/review.png`, `assets/art-v80/preview.png`, `docs/art-v80/after/*.png`). Chấm bên SAU.

Nhận xét chung: **bộ atlas v80 tự nó đẹp** (cỏ, đất, cát, đá, gỗ, cây tròn, thông, bụi, hoa, ghế, đèn cùng một nét, sáng, dễ thương). Nhưng **trong game mới chỉ thay nền cỏ và một phần cây**; còn rất nhiều đồ cũ (bụi tròn vàng-xanh, nét cỏ đen nguệch ngoạc, đường mòn vẽ vector mượt, nhà phố, hồ/biển) và thêm một lớp phủ màu tối/vignette làm cả cảnh xỉn hơn atlas. Vì vậy thế giới vẫn chưa thành "một nét vẽ".

## Bảng điểm

| Tiêu chí | Điểm | Lý do ngắn |
|---|---|---|
| 1. Thống nhất phong cách | 5/10 | Atlas thống nhất, nhưng trong game còn trộn: đường mòn vector mượt, khối Rubik/tháp kính 3D trơn, bụi tròn vàng cũ, nhà phố mật độ pixel khác. |
| 2. Bảng màu | 5/10 | Atlas sáng và mềm; trong game lớp phủ tối + vignette làm cỏ xanh rêu, cát xám bùn, mái nhà nâu xám — mất cảm giác "sáng, tươi". |
| 3. Dễ đọc ở 32px | 6/10 | Cây, hoa, hàng rào đọc tốt; nhưng nét cỏ đen nguệch ngoạc trông như vết bẩn/côn trùng, bụi chỉ còn viền (trường) đọc như lỗi. |
| 4. Lát liền mạch | 6/10 | Cỏ lát tốt, không thấy lặp; cát ở bờ biển lộ rõ lưới ô 32px và vệt lặp đều. |
| 5. Chuyển tiếp giữa nền | 4/10 | Atlas có ô chuyển tiếp nhưng góc vuông như khối; trong game bờ cỏ–cát, cát–nước là đường thẳng đứng cắt dao, đường mòn chỉ là dải màu phẳng có viền. |
| 6. Cây & đồ vật | 6/10 | Cây/thông/bụi v80 rất ổn (7–8); kéo xuống bởi bụi tròn vàng chậu cam cũ, thông xanh lam đậm ở ao, nhà "của Minh" là khối trống, viền đen dày ở thú nông trại. |
| 7. Dễ thương cho trẻ | 7/10 | Nông trại, cánh đồng hoa, ao câu, cây tròn đều vui mắt; bờ biển trống trải và màu tối làm giảm độ "vui". |

**Trung bình ≈ 5,6/10** — atlas đạt chuẩn indie, phần ghép vào game chưa.

## Việc cần sửa (ưu tiên từ trên xuống)

1. **Bỏ/giảm lớp phủ tối và vignette** — TOÀN BỘ các vùng. Lớp phủ đang kéo cỏ từ xanh tươi (atlas) sang xanh rêu và cát thành be xám. CÁCH: tắt tint/vignette ban ngày hoặc giảm ≤ 10% độ mờ; so màu cỏ trong ảnh chụp với ô cỏ trong `preview.png` phải gần như trùng.
2. **Vẽ lại đường mòn bằng ô pixel, không dùng đường vector mượt** — bãi cỏ, hồ, ao, trường. Đường đất/cát hiện là polyline khử răng cưa, gấp góc 45° cứng. CÁCH: lát bằng ô đất/cát 32px của atlas + bộ ô chuyển tiếp cỏ↔đất (đủ 47 ô "blob" hoặc tối thiểu 16 ô 4-bit), mép răng cưa 1–2px, có bóng đổ 1px phía dưới-phải.
3. **Thay toàn bộ nét cỏ đen nguệch ngoạc** — trường, nông trại, cánh đồng hoa, phố. Trông như vết bẩn/con kiến. CÁCH: dùng sprite "khóm cỏ" xanh 3 sắc của atlas (đã có), viền xanh đậm cùng tông, không dùng đen.
4. **Bờ biển: thêm chuyển tiếp và chống lưới** — vùng bobien. CÁCH: ô cát có 3–4 biến thể xoay/ngẫu nhiên + chấm sỏi/vỏ sò thưa; mép cát–nước dùng ô bọt sóng uốn lượn (không thẳng đứng), dải cát ướt sẫm 4–6px; mép cỏ–cát dùng ô chuyển tiếp cỏ↔cát có búi cỏ lấn ra. Thêm vài đồ trang trí (sao biển, ô dù, lâu đài cát) cho đỡ trống.
5. **Thay bụi tròn vàng-xanh chậu cam và hàng rào bụi tròn** — trường (cột bụi dọc đường), nông trại, ao. CÁCH: dùng bụi v80 (xanh 3 sắc, viền đậm cùng tông, ánh sáng trên-trái); hàng rào bụi dùng ô hedge nối liền được.
6. **Sửa bụi chỉ còn viền đen ở trường** (2 vòng tròn rỗng bên trái + 1 nhỏ). Trông như sprite nạp lỗi. CÁCH: kiểm tra sprite/thứ tự vẽ; thay bằng bụi hoặc cây tròn v80 có tô màu.
7. **Thống nhất cây thông** — ao (thông xanh lam đậm) vs hồ/atlas (thông xanh lá). CÁCH: dùng một sprite thông atlas cho mọi vùng; chỉ đổi theo mùa (tuyết) chứ không đổi tông.
8. **Đồng bộ nhà phố với atlas** — vùng pho. Mái nâu xám/cam xỉn, pixel to nhỏ không đều; "Nhà của Minh" là khối be trống. CÁCH: vẽ lại 3–4 mẫu nhà 3/4 cùng mật độ 1px = 1 pixel game, mái tươi (đỏ, xanh lam, cam, tím nhạt) có bóng mái 1px, cửa sổ sáng; hoàn thiện nhà Minh (mái + cửa + cửa sổ).
9. **Viền 1px cùng tông cho thú và đồ nông trại** — trangtrai. Bò, ngựa vằn, đà điểu, hàng rào đang viền đen/xám đậm dày. CÁCH: đổi viền sang màu đậm nhất cùng sắc của vật (nâu đậm cho gỗ, xám-xanh cho đá…), giữ đúng 1px.
10. **Hồ & ao: thêm chi tiết nước và mép bờ mềm** — ho, ao. Nước là mảng xanh phẳng, mép trắng 1px như đường kẻ. CÁCH: 2–3 sắc nước (nông sáng ở mép, sâu ở giữa), gợn sóng 2–3px rải thưa, mép bờ dùng ô chuyển tiếp cỏ↔nước của atlas có đá/cỏ lau; hình chữ nhật/elip ghép theo ô thay vì elip vector.
