# v81 · Vòng 3

Đánh giá chỉ dựa trên ảnh (review.png, review-night.png, assets/art-v80/preview.png và ảnh SAU cỡ lớn). Chấm ảnh SAU.

**Nhận xét chung:** Phố nhà (pho) giờ đã khớp atlas v80 và là khu đẹp nhất. Đường lát đá be ở hồ, bãi cỏ và ao cũng đã thống nhất. Nhưng còn ba khu kéo điểm xuống: trang trại (chuồng, chuồng trại, con vật vẫn theo phong cách cũ), bờ biển (bờ cát–nước thẳng tắp, mép cỏ răng cưa, cây cầu lỗi mép) và ao (viền nhiều vòng lộn xộn). Ban đêm mới chỉ là một lớp tối phủ lên. Đèn chưa tỏa sáng thật, mà các vệt "nắng" lại xuất hiện cả lúc đêm.

| Tiêu chí | Điểm | Lý do ngắn |
|---|---|---|
| 1. Thống nhất phong cách | 6 | Phố, ao, bãi cỏ đã theo atlas. Trang trại (chuồng đỏ, nhà nông trại cam, thú) và tháp/khối Rubik ở trường vẫn là nét vẽ khác, viền đen dày, độ bão hòa khác. |
| 2. Bảng màu (cả đêm) | 6 | Ban ngày sáng, dịu, hợp. Ban đêm chỉ là lớp xanh-xám phủ đều: tường kem vẫn sáng, cát đêm có quầng nắng vàng to, đèn đường gần như không phát sáng. Riêng cửa sổ vàng ấm thì tốt. |
| 3. Dễ đọc ở 32px | 7 | Nhà, cây, nhân vật đọc rõ. Mái ngói ô caro rất "nhiễu" ở cỡ nhỏ. Cỏ có quá nhiều chấm chữ V nên con vật/vật nhỏ bị chìm. |
| 4. Lát nền liền mạch | 6 | Cỏ lộ nhịp lặp đều như lưới khi nhìn xa. Cát và nước gần như phẳng, trống. Cầu ván trên cát có vệt chấm trắng/xanh ở mép, kiểu lỗi tile. |
| 5. Chuyển tiếp nền (bờ biển) | 5 | Bờ cát–biển là một đường dọc thẳng tắp kèm dải bọt nhạt. Mép cỏ–cát là răng cưa nhọn đều. Ao có 4 lớp viền (nâu, cát, mảng cỏ rách, bọt trắng) chồng lên nhau. Cầu bị một vạch trắng cắt ngang ở mép nước. |
| 6. Cây, đồ vật, công trình | 7 | Bộ nhà 8 màu mái dễ thương và đồng bộ. Cây atlas đẹp. Thiếu bóng đổ dưới nhà, biển tên đè lên mái. Bóng bay khí cầu nằm giữa ao trông lạc chỗ. |
| 7. Dễ thương cho trẻ em | 7 | Màu tươi, nhà xinh, có thú. Nhưng bờ biển và cánh đồng còn trống, đơn điệu. Ban đêm còn u ám, chưa "ấm cúng". |

## Việc cần sửa (quan trọng nhất trước)

1. **Bờ biển: làm lại đường bờ cát–nước** (bobien, cả cột x≈610px). Bỏ đường thẳng đứng. Dùng autotile 47 ô (hoặc ít nhất 16 ô) có mép lượn sóng 2–4px, thêm 1px viền cát ướt sẫm (cùng tông cát) và dải bọt trắng đứt đoạn, nhấp nhô theo khung hình (2–3 khung). Nước sát bờ nên nông, sáng hơn một bậc.
2. **Mép cỏ–cát: bỏ răng cưa** (bobien, cột trái). Thay các gai tam giác đều bằng mép bo tròn không đều (các khối 2–6px), có 1px viền xanh sẫm cùng hue phía cỏ. Rải vài túm cỏ hoặc vỏ sò để phá nhịp.
3. **Cầu ván: sửa lỗi mép và chỗ nối** (bobien). Xóa các chấm trắng/xanh dọc mép trên/dưới cầu. Thêm lan can ván có viền nâu sẫm và bóng đổ 2px xuống cát/nước. Bỏ vạch trắng cắt dọc cầu tại mép nước: bọt nước phải vẽ dưới lớp cầu.
4. **Ao: còn một lớp viền duy nhất** (ao). Bỏ vòng tròn nâu ngoài cùng và các mảng cỏ rách. Chỉ giữ: cỏ → dải cát/đá bo tròn 6–8px có viền sẫm → mép nước có 1px bọt. Chuyển khí cầu lên bãi cỏ, hoặc vẽ bóng đổ cho nó để thấy rõ là đang bay.
5. **Trang trại: vẽ lại theo atlas** (trangtrai). Chuồng đỏ, nhà nông trại, silo và các con vật chuyển sang viền 1px sẫm cùng hue (bỏ viền đen), đổ bóng từ trên-trái, dùng bảng 32 màu. Nền chuồng nên dùng tile đất atlas thay vì nâu loang lổ. Đường đất giữa cần mép chuyển tiếp với cỏ như các tile ở hàng 4 của atlas.
6. **Ban đêm: ánh sáng thật** (mọi khu). Bỏ các quầng "nắng" vàng ở cát/biển khi trời tối. Mỗi đèn đường, cửa sổ, đèn lều cần một vòng sáng ấm (cam nhạt, cộng sáng, bán kính 2–3 ô). Tường kem và cát phải tối, ngả xanh tím theo bảng đêm, không chỉ giảm độ sáng. Dùng một LUT đêm map 32 màu sang 32 màu đêm để màu vẫn sạch.
7. **Mái ngói bớt nhiễu** (pho, atlas nhà). Bỏ dither caro trên mái. Mỗi hàng ngói chỉ cần 1 màu nền, 1 dải sáng ở mép trên và 1 đường sẫm ở mép dưới. Mái sáng ở phía trái, tối ở phía phải để đúng hướng sáng.
8. **Bóng đổ và nền móng cho công trình** (pho, trangtrai, truong). Thêm bóng đổ mềm 3–4px (màu cỏ sẫm, không dùng đen trong suốt) ở chân nhà/chuồng phía dưới-phải. Nâng biển tên lên khỏi mái, hoặc gắn vào cột cạnh cửa, để không che ngói.
9. **Cỏ: giảm chi tiết lặp** (mọi khu cỏ). Giảm mật độ dấu chữ V khoảng 50%. Tạo 4–6 biến thể tile và đặt ngẫu nhiên theo hash vị trí. Thêm vài mảng cỏ sáng/sẫm lớn (3×3 ô) để phá lưới khi nhìn xa.
10. **Làm đầy vùng trống, tăng độ dễ thương** (bobien, canh-dong-hoa, bai-co). Bờ biển: thêm vỏ sò, sao biển, ô dù, lâu đài cát, sóng nhỏ động. Cánh đồng hoa: hàng hoa có viền luống và bướm. Tất cả dùng chung bảng màu và kiểu viền 1px của atlas.
