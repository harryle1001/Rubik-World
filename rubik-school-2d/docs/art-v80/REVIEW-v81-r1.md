# v81 · Vòng 1

Người chấm: giám đốc mỹ thuật (chỉ xem ảnh: review.png, review-night.png, preview.png, after/*, night-after/*). Chấm bản SAU.

## Bảng điểm

| Tiêu chí | Điểm | Lý do ngắn |
|---|---|---|
| 1. Thống nhất phong cách giữa các vùng | 5/10 | Bộ atlas mới (nhà, cây, đường đá) đồng bộ, nhưng trang trại, chuồng thú, rào mảnh, hồ hình elip vẽ tay và thú nuôi vẫn là nét cũ — hai thế giới cạnh nhau. |
| 2. Bảng màu (cả ban đêm) | 6/10 | Cỏ, nước, mái nhà tươi mềm; nhưng đường đá xám lạnh và cụm "nét đen nguệch ngoạc" trên cỏ lệch tông; ban đêm chỉ tối nhẹ, sạch nhưng phẳng, thiếu ánh đèn ấm. |
| 3. Dễ đọc ở 32px | 6/10 | Nhà, cây, đèn, ghế đọc rõ; cỏ nền quá nhiều chấm tối nên "rè", đường đá xám nhiễu cạnh tranh với nhân vật; nước–cát–cỏ ở bờ biển rõ. |
| 4. Lát liền mạch | 6/10 | Cỏ, cát, nước không lộ mép ô rõ; nhưng đường đá ở bãi cỏ/ao lộ khối vuông lặp và góc rẽ bậc thang; cát bờ biển mảng lớn phẳng, đơn điệu. |
| 5. Chuyển tiếp giữa các nền (gồm bờ biển) | 5/10 | Cỏ→cát có viền răng cưa đẹp; nhưng mép cát→biển là một đường thẳng đứng dài có vệt xanh nhạt như đường nối, không có bọt sóng/vùng nước nông; cầu gỗ nổi trên nước không chân không bóng. |
| 6. Cây, đạo cụ, nhà | 6/10 | Nhà 8 màu mái dễ thương, cây tròn/thông chuẩn hướng sáng trái-trên; nhưng nhà giống hệt nhau (chỉ đổi màu mái), không bóng đổ xuống đất; rào trang trại, thú, chòi canh khác phong cách. |
| 7. Dễ thương cho trẻ em | 7/10 | Tổng thể tươi sáng, thân thiện, nhà như đồ chơi; trừ tuft cỏ đen, sậy nâu sẫm quanh ao và đường đá xám làm cảnh "bẩn" và người lớn hơn. |

**Trung bình ≈ 5,9/10** — tiến bộ rõ so với TRƯỚC (phố, bờ cỏ, đường), nhưng chưa đạt mốc 8 vì thế giới còn hai phong cách và bờ biển còn cứng.

## Sửa (ưu tiên từ trên xuống)

1. **Bờ biển cát→nước** — WHERE: `bobien` (vòng 10–12). WHAT: mép thẳng đứng dài + vệt xanh nhạt 2–3px trông như đường nối. HOW: làm bộ ô chuyển tiếp cát→nước có mép lượn (biến thể 3–4 ô ngẫu nhiên), thêm dải nước nông màu ngọc 1 ô + viền bọt trắng 1–2px nhấp nhô, bỏ vệt cyan thẳng; dọc bờ rải vỏ sò/đá nhỏ thưa.
2. **Thống nhất trang trại với atlas mới** — WHERE: `trangtrai` (chuồng thú, rào, chuồng gà/heo, nhà nông trại, tháp silo). WHAT: rào là nét mảnh tối 1px khác hẳn rào gỗ atlas; thú nhiều kiểu vẽ; bức tranh gà trống trông như ảnh. HOW: thay rào bằng rào gỗ atlas (cột + 2 thanh, viền tối cùng tông nâu), vẽ lại thú theo cùng bảng 32 màu, viền 1px tối cùng tông, sáng từ trái-trên; nền chuồng dùng ô đất atlas.
3. **Đường đá xám** — WHERE: `bai-co`, `ao`, `ho`, `truong`. WHAT: xám lạnh, nhiễu cao, lộ khối vuông, góc rẽ bậc thang. HOW: đổi sang đá ấm (xám-be/kem pha nâu), giảm tương phản trong ô 30–40%, thêm ô góc rẽ cong (trong/ngoài) và viền cỏ phủ mép như bờ cỏ ở cánh đồng hoa.
4. **Bỏ tuft "nét đen nguệch ngoạc" trên cỏ** — WHERE: khắp nơi, rõ nhất `ao`, `pho`, `trangtrai`. WHAT: các cụm nét đen/xanh rất sẫm trông như vết bẩn hoặc côn trùng. HOW: thay bằng bụi cỏ atlas (3 lá xanh sáng, viền xanh sẫm cùng tông), mật độ thấp hơn ~50%.
5. **Hồ câu (ao) hình elip** — WHERE: `ao`. WHAT: viền cát elip trơn kiểu vector, không theo lưới 32px, lệch phong cách với hồ lớn; sậy nâu sẫm dày. HOW: dựng lại bờ hồ bằng ô chuyển tiếp cỏ→cát→nước của atlas (hình bo tròn theo ô), giảm sậy còn vài cụm, dùng màu sậy xanh-oliu + đầu nâu nhạt.
6. **Cầu/bến gỗ ra biển** — WHERE: `bobien` cầu ngang. WHAT: mặt cầu dán phẳng lên nước, không chân, không bóng, viền đá xám mỏng hai bên lạ. HOW: thêm cột gỗ thò xuống nước mỗi 2 ô, bóng tối nửa trong suốt 2–3px dưới mép dưới, gợn nước quanh cột; bỏ viền đá xám trên cát.
7. **Nhà phố quá giống nhau, thiếu bóng** — WHERE: `pho`. WHAT: 8 nhà cùng khung, chỉ đổi màu mái; không có bóng đổ nên "dán" trên nền. HOW: 3–4 biến thể (cửa sổ tròn, mái hiên, hộp hoa, ống khói khác chỗ, nhà 2 tầng), bóng đổ phải-dưới 4–6px màu xanh sẫm 35%; bậc thềm trước cửa nối với lối đi.
8. **Ánh sáng ban đêm** — WHERE: tất cả cảnh đêm. WHAT: đêm chỉ là ngày tối nhẹ, phẳng; đèn đường không sáng. HOW: phủ màu xanh-tím dịu (không đen), giữ độ bão hòa; thêm quầng sáng vàng ấm tròn quanh đèn đường, cửa sổ nhà sáng vàng, phản chiếu nhẹ trên nước.
9. **Nền cỏ quá rè** — WHERE: mọi vùng cỏ. WHAT: hoa văn cỏ dày chấm tối, ở xa thành nhiễu và lặp. HOW: giảm số chấm tối ~40%, dùng 2 sắc xanh gần nhau làm nền + vài ô biến thể có hoa/cỏ cao rải ngẫu nhiên (5–10%) để phá lặp.
10. **Cát bãi biển mảng lớn trống** — WHERE: `bobien`. WHAT: diện tích cát rộng, phẳng, đơn điệu. HOW: thêm 2–3 ô biến thể cát (gợn sóng, vết chân, sao biển, vỏ ốc), vài đạo cụ dễ thương (ô dù, phao, lâu đài cát) theo atlas.
