# Vòng 1 — Đánh giá mỹ thuật v80 (giám đốc mỹ thuật)

Chỉ chấm theo ảnh: `docs/art-v80/review.png` (bên SAU), `assets/art-v80/preview.png`, `docs/art-v80/after/1…8`.

Nhận xét chung: **bộ atlas** (preview.png) khá đẹp, đúng hướng: cây tròn dễ thương, đá cuội rõ, ánh sáng từ trên trái. **Trong game** chưa đạt: atlas mới chỉ thay *nền*, còn đồ vật cũ (bụi cây vàng ô liu, thông xanh đậm, nét cỏ vẽ tay màu đen, nhà, khối Rubik, tháp kính) vẫn giữ nét cũ. Viền chuyển nền gần như không dùng. Lớp phủ tối/nâu làm mất màu tươi của atlas. Lưới 32px còn lộ rõ ở cát, cỏ và nước.

## Bảng điểm

| Tiêu chí | Điểm | Lý do ngắn |
|---|---|---|
| 1. Thống nhất phong cách giữa các vùng | 5/10 | Nền mới thống nhất, nhưng đồ vật cũ (bụi vàng ô liu, thông đậm, nét cỏ đen, nhà phố, khối Rubik) lệch hẳn với atlas |
| 2. Bảng màu | 6/10 | Atlas tươi và mềm, nhưng trong game bị phủ tối/nâu và vignette, cỏ thành xanh xỉn, cát hơi bẩn |
| 3. Dễ đọc ở 32px / độ phóng game | 6/10 | Đường, nhà, ao đọc tốt; cỏ và nước quá nhiều chấm nên “sần”, đồ vật nhỏ (hoa, nấm, đá) chìm vào nền |
| 4. Lát liền mạch | 4/10 | Lộ ô vuông 32px ở cát (bờ biển), vệt lưới mờ trên cỏ (bãi cỏ, ao), nước có hoa văn lặp và đường nối thẳng đứng |
| 5. Chuyển tiếp giữa các loại nền | 3/10 | Cỏ→cát và cát→nước là đường thẳng cứng; bờ hồ là răng cưa trắng; atlas có viền chuyển nhưng game không dùng |
| 6. Cây và đồ vật | 6/10 | Cây atlas đẹp (7), nhưng trong game trộn với bụi/thông/cột rào kiểu cũ; nét cỏ đen trông như vết bẩn |
| 7. Dễ thương với trẻ em | 6/10 | Trang trại, cây tròn, hồ câu dễ thương; tổng thể hơi tối và rối, thiếu “sáng sủa, vui vẻ” |

## Việc cần sửa (quan trọng nhất trước)

1. **Lớp phủ tối/nâu và vignette làm xỉn toàn bộ màu.** Ở đâu: mọi ảnh SAU (rõ nhất 1-truong, 5-bai-co, 8-pho). Cách sửa: bỏ hoặc giảm lớp tint nâu ≥70%, vignette chỉ ở 10% mép màn hình với độ mờ ≤0,15. Đặt mục tiêu: màu cỏ trong game chênh không quá ~5% độ sáng so với ô cỏ trong preview.png.
2. **Đồ vật cũ không cùng nét với atlas.** Ở đâu: bụi cây vàng ô liu đế đỏ cam (2-ho, 7-ao, 3-trangtrai), thông xanh lam đậm (2-ho, 7-ao), bụi tròn đen viền (1-truong). Cách sửa: thay hết bằng cây/bụi/thông trong atlas (bush, pine, tree tròn). Bỏ đế đỏ cam dưới bụi và dùng bóng elip xanh đậm cùng tông với cỏ.
3. **Nét cỏ vẽ tay màu đen trông như vết xước hoặc côn trùng.** Ở đâu: 1-truong (số 1–3), 3-trangtrai (số 9), 8-pho (số 22–24), 2-ho. Cách sửa: xoá các nét này và thay bằng búi cỏ trong atlas (3 màu xanh, viền xanh đậm), mật độ ~1 búi / 4 ô.
4. **Cát bờ biển lộ lưới ô vuông.** Ở đâu: 4-bobien (số 10–12). Cách sửa: giảm tương phản vân cát khoảng 50%, bỏ đường sáng/tối dọc mép ô, làm 3–4 biến thể ô cát rồi xếp ngẫu nhiên theo hash (x,y). Quầng sáng vàng tròn trên cát (hiệu ứng mặt trời) quá chói và làm lộ lưới, nên giảm 60% hoặc bỏ.
5. **Chuyển nền cứng như thước kẻ.** Ở đâu: 4-bobien (cỏ→cát, cát→nước), 2-ho và 7-ao (bờ hồ). Cách sửa: dùng các ô viền chuyển trong atlas (hàng 4–6 của preview) bằng autotile 16/47 ô. Bờ nước cần dải bọt trắng 1–2px không liên tục và dải nước nông sáng hơn 2–3 px, không dùng một viền trắng răng cưa liền.
6. **Bờ hồ elip bị răng cưa trắng, nhòe.** Ở đâu: 2-ho (số 4–6), 7-ao (số 19–20). Cách sửa: vẽ bờ theo ô (autotile) hoặc làm tròn bậc thang pixel đều (bước 1-2-3), viền ngoài 1px xanh đậm, bên trong 1 dải cát/đất 2px rồi đến cỏ.
7. **Nước quá nhiễu và lặp lộ rõ.** Ở đâu: 4-bobien (khối lặp, ranh giới dọc giữa nước nông và nước sâu ở ~x=715), 2-ho, ô nước trong preview.png. Cách sửa: bỏ lớp chấm trắng dither, chỉ giữ 2 tông xanh với vài gợn sóng ngang 3–5px thưa (khoảng 1 gợn / 2 ô). Chuyển nông→sâu bằng ô chuyển có mép lượn, không cắt thẳng.
8. **Cỏ sần và nhiễu.** Ở đâu: mọi vùng, rõ ở 5-bai-co, 6-canh-dong-hoa. Cách sửa: giảm mật độ chấm khoảng 40%, dùng 3 tông thay vì 4–5, thêm vài mảng lớn (khoảng 8–12px) sáng/tối để mắt có chỗ nghỉ. Thêm 1–2 biến thể “cỏ trơn” chiếm khoảng 60% diện tích.
9. **Vệt lưới mờ trên cỏ.** Ở đâu: 5-bai-co, 7-ao (đường thẳng sáng ngang/dọc mỗi 32px). Cách sửa: kiểm tra mép ô có hàng pixel sáng hơn không và cho trùng màu mép trái-phải, trên-dưới. Khi vẽ ảnh, dùng toạ độ nguyên và `imageSmoothingEnabled=false` để không lộ đường nối do nội suy.
10. **Cầu gỗ ở bờ biển trông như dải đất.** Ở đâu: 4-bobien. Cách sửa: dùng ô ván gỗ trong atlas (ván ngang, khe tối 1px), thêm cột cầu và bóng đổ 2px xuống nước/cát. Bỏ đường nối dọc ở chỗ cát gặp nước.
11. **Nhà phố và khối công trình lệch nét.** Ở đâu: 8-pho (nhà mái ngói nhiều chi tiết nhỏ, nét mượt), 1-truong (khối Rubik và tháp kính kiểu vector). Cách sửa: thêm viền 1px cùng tông tối cho mọi công trình, giảm chi tiết mái còn 2–3 tông và đặt ánh sáng trên trái nhất quán (mặt phải/dưới tối hơn). Tháp kính cần viền và bóng đổ như đồ vật khác.
12. **Hàng rào/ranh giới là nét đen 1px mảnh.** Ở đâu: 5-bai-co (đường đen dọc), 7-ao, 2-ho (khung đen quanh khu). Cách sửa: thay bằng hàng rào gỗ hoặc dải bụi trong atlas, hoặc bỏ đi. Không dùng đường đen thuần.
13. **Đồ vật nhỏ chìm vào nền.** Ở đâu: hoa, nấm, đá nhỏ trong 5-bai-co, 7-ao, phía phải 2-ho. Cách sửa: phóng hoa/nấm lên tối thiểu 6–8px, thêm viền tối 1px và bóng 1px. Tăng bão hoà hoa khoảng 15% để nổi trên cỏ.
14. **Cánh đồng hoa đều như thước, hoa quá nhỏ.** Ở đâu: 6-canh-dong-hoa (số 16–18). Cách sửa: hoa to hơn (khoảng 8px), lệch hàng ±1–2px ngẫu nhiên, thêm lá xanh giữa các bông. Luống đất cần mép cỏ lượn (ô chuyển đất→cỏ), không cắt thẳng.
15. **Đường đi vàng phẳng và đường cát sáng không có vân.** Ở đâu: 3-trangtrai (đường vàng giữa), 7-ao và 5-bai-co (đường cát). Cách sửa: dùng ô đất hoặc đá cuội trong atlas cho đường, thêm viền chuyển cỏ ở hai bên, bỏ viền nâu đậm liền nét.
