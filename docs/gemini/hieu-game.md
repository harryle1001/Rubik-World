# HIỂU GAME — Đảo Rubik 3D (Báo cáo Giám đốc Nghệ thuật)

> Tổng hợp từ mã nguồn nhánh `antigravity/nghe-thuat` (đã gộp `origin/claude/elegant-archimedes-mdknl3` tới `ed766a8`) và 24 ảnh chụp thực tế ở cổng `3900` (`D:\CLAUDE CODE\Rubik-World-3h\gemini\baseline\`).

## 1. Game là gì
- **Thế giới mở 3D trên trình duyệt** (Three.js r169, không cài đặt) dành cho **học sinh tiểu học Việt Nam**, ưu tiên **điện thoại tầm trung** (≥ 30 fps đều, ≤ 150 draw call, ≤ 300k tam giác).
- Người chơi nhập vai học sinh VRM (tự chọn trang phục): đi bộ, leo/nhảy/bơi, đạp 20 kiểu xe đạp, bay chổi, khinh khí cầu, ván bạc, lái thuyền/phà/Tàu Pha Lê; khám phá đảo, gặp 21 NPC theo thời khoá biểu, chơi ~26 mini game, trả lời câu hỏi học tập thích ứng (`learn.js`) và theo cốt truyện 8 chương *"Khối Rubik Pha Lê"*.
- Thời gian trong game đồng bộ ngày/đêm, 4 mùa, thời tiết, sự kiện Noel (`paint/noel.js`).

## 2. Bố cục đảo (`client/js/island/layout.js`)
- **Đảo tròn chính** bán kính `ISLAND_R = 305 m`:
  - **Tâm (0,0):** Trường Rubik (`BLOCKS[0]`), cổng trường hướng tây (`GATE3`), phía tây cổng là Quảng trường Rubik (`PLAZA.R = 13 m`), phía nam trường là hồ bán nguyệt (`LAGOON_R = 34 m`).
  - **Vòng nhà ở (`RING_ROAD_R = 92 m`):** 16 lô `21 × 34 m` (13 nhà ở `13 × 8 m` + 3 vườn cộng đồng), đường vòng rộng `ROAD_W = 5 m`.
  - **Vòng 8 khu chức năng (`RING = 223 m`, mỗi 45°):** B Đồi thông & Phố Đà Lạt (Bắc), C Thư viện & Phố mua sắm, D Thể thao & Rubik Kart, K Sân bay Cánh Diều, F Công viên Safari, G Học viện Hoa Phượng, H Resort Biển Xanh, I Rừng & Đền Tri Thức; xen kẽ 8 vườn tròn `MEADOW_R = 8 m`.
  - **Ngoài khơi:** Làng nổi (Đông Nam, `404 m`), Hải đăng Mũi Sóng (Tây Nam, `538 m`, tháp `34 m`), Học viện Pha Lê (Tây Bắc, `1148 m`, lâu đài Gothic).

## 3. Phong cách, bảng màu & số đo φ
- **Phong cách (`style.js`, `docs/style-guide.md`):** `MeshToonMaterial` 4 bậc `[0.42, 0.62, 0.82, 1.0]` + nhiễu nét cọ theo toạ độ thế giới (`pN`), bóng ngả tím oải hương, sáng ngả vàng ấm, viền mực `#3d2b3f` (`BackSide` đẩy đỉnh theo khoảng cách). Không dùng `MeshStandardMaterial` hay nhiều `PointLight`; phát sáng dùng emissive + bloom nhẹ (`0.18`).
- **Bảng màu (`sample/palette.js`, `docs/world-standard.md`):** Đá kem `stoneCream` (`#efe3c8`, 61,8%), đá xám ấm `stoneWarm` (`#bdb2a0`, 23,6%), ngói đỏ đất `roof` (`#c45a3a`, 14,6%), gỗ `wood`/`woodD`, cửa chớp `shutter` (`#3f8a73`), cỏ `grass` (`#7fbf5e`), cát `sand` (`#f3d6a8`), đồng thau `brass` (`#d4a24a` ≤ 1/13 khung), 6 màu Rubik. Pastel chỉ cho nhà ở/làng chài; ngoại lệ Học viện (đá xám `#9f9a92`, mái phiến `#3f4a56`) & Hải đăng (đá tím `#8d8790`).
- **Số đo φ = 1,61803 & Fibonacci (`standard.js`):** Tầng `3,4 m`; chân tường `0,55 m`; gờ `0,5 m`; cửa đơn `0,8 × 2,1 m`, cửa đôi `1,6 × 2,6 m`; cửa sổ `0,8 × 1,3 m` (nhịp `2,1 m`, bệ `0,9 m`); mái dốc `31,7°`, đua `0,236 × rộng`; bậc `0,15 × 0,39 m`; hoạt ảnh `162/262/424/686 ms`.

## 4. Điểm mạnh hiện có (qua ảnh chụp)
- **Cổng trường (`01-cong-truong-ngay.jpg`) & Quảng trường (`02-quang-truong-ngay.jpg`):** Tỷ lệ cổng vòm, cột rãnh, đầu đao mái ngói, chữ vàng nổi "TRƯỜNG RUBIK", khảm hướng dương Fibonacci và khối Rubik xoay rất có bản sắc; đèn lồng ban đêm ấm áp (`02-quang-truong-dem.jpg`).
- **Thảm cỏ & hoa dại (`09-hoc-vien-pha-le-ngay.jpg`):** Cỏ hoa 2D vẽ tay (`paint/meadow.js`) sinh động, nhẹ GPU.
- **Hệ khung phòng túi (`home-in-sau.jpg`):** Đủ công năng (phòng khách, bếp, góc học, góc ngủ), sàn xương cá sắc nét.

## 5. 10 chỗ xấu nhất thấy trong ảnh (kèm tên ảnh & mã phiên sở hữu)
1. **[A `mo-dau`] Màn mở đầu chưa có cây bồ đề & quảng trường bị bít (`01-cong-truong-ngay.jpg`, `03-san-truong-ngay.jpg`):** Chưa có cảnh nhân vật ngồi thiền dưới gốc cây bồ đề rồi đứng dậy nhìn thẳng ra tượng Rubik giữa bùng binh rộng cách trường 10 m bán kính; hiện có tia sáng vàng to đứng chắn cổng, cây đa khối thô và biển chỉ đường chen sát lối vào.
2. **[B `the-gioi` / A] Cây cối góc cạnh như đá khối (`03-san-truong-ngay.jpg`, `04-thi-tran-pho-ngay.jpg`, `06-pho-da-lat-ngay.jpg`):** Tán cây đa quảng trường, phượng sân trường, cây thông và tre vườn thiền (cục lục giác trên ống xanh như kẹo mút) dựng bằng `Icosahedron`/`Cone` trơn, lệch tông với thảm cỏ vẽ tay.
3. **[B `the-gioi`] Sương mù trắng xoá đảo & mây/sao thô (`10-toan-canh-dao-ngay.jpg`, `03-san-truong-dem.jpg`):** `fogNear=144` làm mờ mịt toàn đảo khi nhìn cao; mây trời dẹt xếp hàng; sao đêm là các ô vuông thô (`floor(d*240)`).
4. **[B `the-gioi`] Mặt đất, bờ biển & hồ phẳng lì, lều chìm viền (`07-bai-bien-ngay.jpg`, `07b-resort-bai-bien-ngay.jpg`, `08-rung-den-ngay.jpg`):** Bãi cỏ Resort/bờ biển trống trải một màu; hồ cá Koi phẳng lặng như nhựa, lều hồng cắm xuyên mép hồ; dốc đồi cắt gắt xuống đường.
5. **[C `kien-truc`] Mái & tường công trình phẳng trơn như hộp (`06-pho-da-lat-ngay.jpg`, `07b-resort-bai-bien-ngay.jpg`, `08-rung-den-ngay.jpg`):** Nhà ở, Học viện Hoa Phượng, bungalow Resort và tiệm phố mua sắm có mái đỏ trơn không hàng ngói/diềm, cửa sổ dán phẳng thiếu chiều sâu; khách sạn Resort tầng kính lặp đơn điệu.
6. **[C `kien-truc` / E] Lỗi "rằn rằn" viền đứt đoạn, moiré & xuyên hình (`02-quang-truong-ngay.jpg`, `03-san-truong-ngay.jpg`, `08-rung-den-dem.jpg`):** Viền `BackSide` ở bậc tròn quảng trường bị răng cưa đứt nét; nan mảnh khách sạn/cầu thang dễ moiré; sân gạch Bát Tràng lưới trắng-đỏ gắt + rèm cổng đền sọc sóng; cột cờ sân trường đâm xuyên mái.
7. **[C `kien-truc` / E] Ban đêm nhà và trường tối om (`03-san-truong-dem.jpg`, `04-thi-tran-pho-dem.jpg`, `05-nha-o-dem.jpg`, `09-hoc-vien-pha-le-dem.jpg`):** Kính Toà học tập 3 tầng, 13 nhà ở và phố mua sắm tối đen không phát sáng `#ffd98a`; cửa sổ Học viện Pha Lê kẻ sọc pastel sặc sỡ trên nền tường gần như đen kịt.
8. **[C `kien-truc` / B] Cụm pha lê tím neon lạc quẻ ở Đền Tri Thức (`09-hoc-vien-pha-le-ngay.jpg`, `08-rung-den-dem.jpg`):** Hai cụm đá tím rực bên cạnh mái ngói truyền thống gây chói và phá bảng màu êm dịu.
9. **[D `noi-that`] Dầm trần & thanh rèm bay lơ lửng trong nhà ở (`home-in-sau.jpg`, `home-in-living-sau.jpg`, `home-in2-sau.jpg`):** Dầm trần không cắt cùng tường nhà búp bê nên vắt ngang camera; thanh rèm tường trước lơ lửng; nhà 2 tầng nhưng bên trong mới có 1 tầng; nền ngoài phòng túi tối đen.
10. **[E `dong-bo`] Quá tải draw call khu trường & UI đè hình (`stats.json`, `01-cong-truong-ngay.jpg`):** Sân trường/quảng trường đạt **423–451 draw call · 1.099k–1.181k tam giác** (gấp 3× ngân sách điện thoại); nhãn "Cửa hàng" đè nút bên phải, bảng chỉ đường che nhân vật ở cổng.
