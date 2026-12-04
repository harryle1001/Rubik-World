# Vòng 2

Đánh giá chỉ dựa trên hình: `docs/art-v80/review.png` (bên SAU), `assets/art-v80/preview.png`, `docs/art-v80/after/*.png`.
Bỏ qua lóa nắng, hạt sáng và bảng tên nhân vật (hiệu ứng/UI).

## Bảng điểm

| Tiêu chí | Điểm | Lý do ngắn |
|---|---|---|
| 1. Thống nhất phong cách giữa các vùng | 6 | Cỏ, nước, cây mới đã đồng bộ, nhưng nhiều đồ cũ (bụi vàng-ô liu, thông xanh ngả lam ở ao, nét viền đen nguệch ngoạc) vẫn lẫn vào nên trông như hai bộ tranh ghép lại. |
| 2. Bảng màu | 6 | Atlas sạch, sáng, dịu; trong game thì bụi vàng chanh, đất chuồng cam-vàng gắt và mái nâu xám ở phố lệch khỏi bảng 32 màu. |
| 3. Dễ đọc ở 32px | 7 | Cây, bụi, đèn, ghế, hoa đọc rõ; các nét đen nhỏ trên cỏ và hoa văn lát sân trường gây nhiễu. |
| 4. Lát liền mạch | 5 | Cỏ lộ lưới ô vuông 32px sáng/tối (trường, bãi cỏ, ao); cát bờ biển lặp vân "viên gạch" thấy rõ. |
| 5. Chuyển tiếp giữa các nền | 5 | Atlas có viền chuyển cỏ–đất/cát/nước, nhưng trong game bờ biển vẫn là đường thẳng đứng cứng (cỏ→cát, cát→nước), không có cát ướt hay bọt sóng. |
| 6. Cây và đồ vật | 7 | Bộ cây/bụi/đá/hàng rào/đèn trong atlas đạt chất lượng tốt, nhất là ở hồ; có bụi chỉ còn viền không có màu tô (trường, bãi cỏ) và nhiều đồ cũ chưa vẽ lại. |
| 7. Dễ thương với trẻ em | 7 | Màu tươi, tròn trịa, thân thiện; bờ biển trống trơn, sân trường và đồng hoa hơi rối mắt nên giảm sức hút. |

**Tổng thể: khoảng 6/10.** Atlas đã đạt mức bán được (8). Phần còn thiếu nằm ở chỗ áp dụng vào game: đồ cũ, lưới cỏ lộ ra và bờ biển.

## Việc cần sửa (theo thứ tự ưu tiên)

1. **Bụi bị rỗng, chỉ còn viền.** Ở `1-truong.png` (bên trái, khoảng x60,y360 và x110,y70) và `5-bai-co.png` (các vòm "∩" quanh nhà, góc dưới trái). Phần tô màu bị mất hoặc sprite nạp sai. Thay bằng bụi trong atlas, hoặc sửa lớp tô để mỗi bụi có màu đầy đủ, viền đậm cùng tông và đổ bóng.
2. **Cỏ lộ lưới ô 32px.** Gặp ở trường, bãi cỏ, ao và phố (các ô vuông sáng/tối cạnh nhau). Cách sửa: dùng 3–4 biến thể ô cỏ có cùng độ sáng trung bình, chọn ngẫu nhiên theo vị trí (hash x,y), bỏ chấm đậm sát mép ô và kiểm tra bằng một mảng 8×8 ô.
3. **Bờ biển (`4-bobien.png`).** Cạnh cỏ→cát và cát→nước đang thẳng như kẻ thước. Dùng các ô chuyển tiếp trong atlas để mép lượn tự nhiên, thêm dải cát ướt sẫm hơn và một hàng bọt trắng 1–2px ở mép nước.
4. **Bờ biển trống và cát lặp vân gạch.** Bỏ vân gạch, chuyển sang cát có hạt li ti nhiều biến thể. Rải thêm vỏ sò, sao biển, đá nhỏ, ô dù hay phao để trẻ có thứ khám phá. Cầu gỗ đi trên cát nên đổi thành lối ván có cọc, hoặc chỉ bắt đầu từ mép nước.
5. **Nét đen nguệch ngoạc trên cỏ** (các dấu "ʌʌ", "⌒" ở trường, hồ, trang trại, ao, phố). Màu đen tuyền đọc như vết bẩn hoặc côn trùng. Thay bằng cụm cỏ xanh sẫm cùng tông (sprite cỏ trong atlas), có 1px sáng ở phía trên-trái.
6. **Bụi cũ vàng-ô liu đế cam.** Gặp ở hàng rào cây trường học, chuồng trang trại, quanh ao và trước nhà phố. Vẽ lại bằng bảng màu mới (xanh lá của bụi atlas) và bỏ đế cam.
7. **Đường viền đen mảnh bao quanh khu** (hình chữ nhật quanh ao, rào mảnh ở hồ và trang trại). Trông như khung gỡ lỗi. Đổi thành hàng rào gỗ của atlas, hoặc bỏ hẳn.
8. **Nền chuồng trang trại cam-vàng phẳng** (`3-trangtrai.png`). Dùng ô đất/rơm có vân nhẹ, kèm viền chuyển sang cỏ. Giảm độ bão hòa cho khớp với đất trong atlas. Ruộng cày góc trên-trái nên dùng ô đất atlas thay cho kiểu nhiễu cũ.
9. **Cây thông ở ao ngả xanh lam, đậm hơn thông atlas** (`7-ao.png`). Thay bằng thông atlas để mọi vùng chỉ có một kiểu cây.
10. **Hoa văn lát sân trường ("ಎ" lặp dày, nét nâu nặng)** (`1-truong.png`, phía trên). Giảm độ tương phản, dùng ô đá lát đơn giản (giống ô đá cuội atlas, sáng hơn) và để vài biến thể.
11. **Mái nhà phố lệch tông** (`8-pho.png`). Mái nâu xám (QA Shop, Thịnh) đục và xỉn, trong khi mái be của nhà Minh lại phẳng không có ngói. Đưa cả dãy về cùng bảng màu và cùng kiểu ngói, có sáng ở trên-trái và viền sẫm cùng tông.
12. **Đồng hoa quá dày, rối mắt** (`6-canh-dong-hoa.png`). Giãn khoảng cách giữa các bông, thêm lá xanh xen kẽ, và cho mỗi luống một mép đất có bóng để luống nổi khối kiểu 3/4.
