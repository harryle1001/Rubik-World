# v81 · Vòng 2

Nhận xét của art director, chỉ dựa trên ảnh: review.png, review-night.png, atlas art-v80/preview.png và các ảnh SAU cỡ đầy đủ. Chấm điểm bản SAU.

**Tóm tắt:** Bước tiến rõ nhất là khu phố: 8 nhà giờ cùng một bộ atlas (mái ngói 5 màu, tường kem, cửa sổ xanh), nhìn gọn và dễ thương. Đường đất/đá cuội đã hợp tông hơn, mép cỏ–cát ở bờ biển đã có răng cưa. Nhưng thế giới vẫn chưa là MỘT phong cách. Có 3 nhóm đồ còn "lạc tông": (a) mốc cảnh trường (khối Rubik và tháp kính vẽ kiểu vector, tô dải màu chuyển mượt); (b) thú và chuồng ở trang trại (phẳng, không viền, mỗi con một kiểu); (c) hình vẽ nguệch ngoạc màu tối rải trên cỏ. Mép cát–nước vẫn là một đường thẳng đứng. Ban đêm đọc được nhưng chỉ là ban ngày bị tối đi: cửa sổ không sáng đèn.

## Bảng điểm

| Tiêu chí | Điểm | Lý do (1 dòng) |
|---|---|---|
| 1. Thống nhất phong cách giữa các khu | **6** | Phố, hồ, bãi cỏ đã cùng một kiểu, nhưng khối Rubik và tháp kính (vector, dải màu chuyển) cùng thú/kho thóc trang trại (phẳng, không viền) vẫn lệch hẳn. |
| 2. Bảng màu (cả ban đêm) | **6** | Màu ngày tươi và mềm, nhưng kho thóc đỏ chói, cam của "Nhà nông trại", xanh của tháp và vàng chanh của hàng bụi nằm ngoài bộ 32 màu. Đêm chỉ là lớp phủ xanh tối, thiếu điểm sáng ấm ở nhà. |
| 3. Dễ đọc ở 32px | **7** | Nhà, cây, đèn, nhân vật đọc tốt. Luống hoa và sân lát xoáy ở trường rối mắt, nét nguệch ngoạc trên cỏ trông như bụi bẩn. |
| 4. Lát nền liền mạch | **6** | Không thấy mép ô, nhưng cỏ có mẫu chấm chéo lặp đều nên thấy rõ lưới trên bãi rộng, nhất là ban đêm và ở bai-co. |
| 5. Chuyển tiếp nền (cả bờ biển) | **5** | Cỏ–cát và bờ hồ đã ổn. Cát–nước vẫn là một đường thẳng tuyệt đối, không có dải cát ướt hay bọt sóng. Đường cuội cắt vào cỏ mép cứng. Cầu ván trên bờ biển có pixel nhiễu trắng dọc lan can. |
| 6. Cây, đồ vật & nhà | **7** | Bộ nhà và cây trong atlas đạt chuẩn indie. Trang trại (thú, chuồng, kho thóc, nhà nông trại) và mốc cảnh ở trường kéo điểm xuống. Nhà chưa có bóng đổ dưới chân. |
| 7. Dễ thương với trẻ em | **7** | Phố nhà màu, cờ, sạp hàng, lều cắm trại ở hồ rất vui mắt. Khu trang trại và bờ biển còn trống, lộn xộn, thiếu "điểm cưng". |

**Trung bình ≈ 6,3 / 10.** Chưa đạt mức 8. Phần khung (tile, nhà, cây) đã tốt; phần còn thiếu là đưa các vùng đặc biệt về cùng chuẩn.

## Việc cần sửa (quan trọng nhất trước)

1. **Mép cát–nước ở bờ biển (bobien).** *Ở đâu:* đường thẳng đứng giữa cát và biển. *Cách làm:* làm bộ tile chuyển tiếp cát→nước có mép lượn 2–4px như mép cỏ–cát. Thêm dải cát ướt (màu cát đậm hơn 1 bậc, rộng 4–6px) và một dải bọt trắng ngắt quãng, có hoạt ảnh 2–3 khung. Bỏ các vệt "vũng xanh" uốn lượn trên cát (trông như lỗi), thay bằng vài vũng thủy triều tròn có viền.
2. **Vẽ lại mốc cảnh ở trường.** *Ở đâu:* khối Rubik khổng lồ và tháp kính xanh (truong). *Cách làm:* vẽ lại bằng pixel trong bảng 32 màu: mặt khối 3 mức sáng (sáng từ trên-trái), viền 1px tối cùng sắc, bỏ dải màu chuyển mượt. Tháp kính: 2–3 sọc phản chiếu cứng thay cho gradient. Bệ đá dùng texture đá của atlas.
3. **Thống nhất thú trang trại.** *Ở đâu:* voi, hươu cao cổ, ngựa vằn, đà điểu, hồng hạc, lạc đà (trangtrai). *Cách làm:* vẽ lại theo cùng tỉ lệ chibi (đầu to, khoảng 24–32px), viền 1px tối cùng sắc, 3 mức sáng, bóng đổ elip dưới chân. Bỏ kiểu phẳng không viền.
4. **Kho thóc và "Nhà nông trại".** *Ở đâu:* trangtrai. *Cách làm:* kho thóc thêm texture ván dọc và mái ngói theo atlas, hạ đỏ về màu đỏ ngói trong bảng. "Nhà nông trại" (cam, phẳng) thay bằng một biến thể nhà atlas (mái đỏ hoặc cam có ngói), giữ biển tên.
5. **Bỏ hoặc thay nét nguệch ngoạc màu tối trên cỏ.** *Ở đâu:* khắp truong, pho, ho (các nét đen ngoằn ngoèo kiểu "ﾂ"). *Cách làm:* xóa hẳn, hoặc thay bằng khóm cỏ trong atlas (3 lá xanh đậm, cao 6–8px) và chỉ rải thưa.
6. **Bớt lặp lưới trên tile cỏ.** *Ở đâu:* mọi bãi cỏ rộng (bai-co, ao, ho), lộ rõ nhất ban đêm. *Cách làm:* làm 4–6 biến thể tile cỏ (khác vị trí chấm, thêm 1 biến thể sáng hơn, 1 biến thể có hoa li ti), chọn theo hash tọa độ. Giảm độ tương phản của mẫu chấm chéo xuống 1 bậc.
7. **Đêm: cửa sổ phải sáng.** *Ở đâu:* toàn bộ nhà ở pho, trường, trang trại (night). *Cách làm:* ban đêm đổi kính cửa sổ sang vàng ấm (#ffd27a hoặc màu gần nhất trong bảng), thêm quầng sáng nhỏ trước cửa. Giảm quầng đèn quá to trên cát ở bobien. Sắc lớp phủ đêm nghiêng tím-xanh thay vì xanh lá để cỏ đỡ "bẩn".
8. **Cầu ván ở bờ biển.** *Ở đâu:* bobien, hai lan can. *Cách làm:* bỏ pixel nhiễu trắng hoặc xám dọc mép. Mặt cầu dùng tile ván gỗ của atlas (ván ngang có khe), không dùng texture đất nâu. Đoạn trên nước thêm cọc chống và bóng đổ xuống nước.
9. **Chuyển tiếp đường cuội và đường đất với cỏ.** *Ở đâu:* bai-co, ao, pho, lối đất trang trại. *Cách làm:* dùng bộ autotile mép cuội→cỏ có sẵn trong atlas (mép lượn, vài viên đá lẻ). Đường đất trang trại hạ bão hòa cho cùng tông nâu với đất atlas.
10. **Giảm nhiễu ở sân trường và luống hoa.** *Ở đâu:* sân lát xoáy ở trường, các luống hoa ở canh-dong-hoa. *Cách làm:* sân đổi sang tile đá lát lớn 2 tông. Luống hoa thì mỗi hàng hoa là cụm 2×2px rõ màu, đất luống phẳng hơn, thêm viền mép luống. Đồng thời thêm bóng đổ mềm 1–2px dưới mọi nhà ở pho để nhà "đứng" trên nền.
