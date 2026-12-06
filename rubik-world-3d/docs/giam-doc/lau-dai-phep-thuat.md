# Lâu đài phép thuật — bản thiết kế thi công (Giám đốc thiết kế, 05/12/2026)

> Yêu cầu chủ dự án: thêm chi tiết cho lâu đài, thêm nhiều khu phép thuật, hội trường to gấp 10, phép thuật khắp nơi, tranh biết tương tác,
> cầu thang di chuyển, nét sắc hơn; lấy đồ miễn phí có sẵn trên mạng.
> Phạm vi: Học viện Pha Lê (`client/js/island/academy/`). Tài liệu này KHÔNG sửa code. Mỗi gói ở mục 9 làm và commit riêng được.
> Hằng số: φ = 1,618 (dùng `PHI` của `layout.js`). Mọi số đo dưới đây là Fibonacci hoặc nhân/chia φ, đơn vị mét.

---

## 0. Chẩn đoán hiện trạng (vì sao chủ dự án chê)

Ảnh `docs/shots/phep-thuat/jank-sau.png` (sân, ban đêm, mưa):
1. **Tường là một khối phẳng tối**: không đế tường, không gờ, không trụ ở mặt trong sân (facade.js chỉ làm mặt ngoài). Vân đá của `arch-tex.js` mờ hẳn trước 34 m nên nhìn hơi xa là thấy tường trơn.
2. **Cửa sổ là mảng màu** (các hình chữ nhật pastel trên mái): không khung đá, không vòm, không đố chì, ban đêm không sáng ấm.
3. **Sân là một mặt phẳng**: không lát đá, không viền, không rãnh, không bồn cỏ, không bóng đèn hắt xuống nền.
4. **Đêm thiếu nguồn sáng ấm**: không có điểm sáng nào kể chuyện (đèn lồng, đuốc, cửa sổ), cảnh thành màu tím xám đều.
5. **Thiếu "vật ở tầm mắt"** (0–3,4 m): tượng, ghế, chậu cây, cột đèn, bậc thềm — thứ làm cảnh "dày".

Nguyên tắc sửa: **tầng chi tiết theo khoảng cách** — xa (> 89 m) giữ bóng khối; trung (21–89 m) thêm nhịp đứng (trụ, cửa sổ vòm, gờ); gần (< 21 m) thêm vân + vật tầm mắt. Không vẽ thêm gì người chơi không nhìn thấy.

---

## 1. Tầm nhìn, phong cách, bảng màu

**Tầm nhìn**: "Học viện Pha Lê — lâu đài đá kem dựng trên vách, mỗi viên đá biết thở ánh sáng". Phép thuật của Học viện có MỘT ngôn ngữ thị giác riêng (nguyên bản):
- **Khối Rubik pha lê** (chủ đề cả game): ô vuông 3×3 phát sáng là "chữ ký" của mọi phép — rune, cổng, điểm nhà, trần nhà đều là ô 3×3 xoay.
- **Hoa đăng & đèn lồng Việt** thay cho nến bay kiểu phương Tây: đèn hoa sen giấy, đèn lồng lụa, đèn kéo quân.
- **Tứ Linh (Long – Lân – Quy – Phụng)** là 4 nhà; họa tiết mây cuộn, sóng nước, hoa sen khắc trên đá.

**Phong cách**: toon low-poly (vật liệu `toon` của `style.js` + viền), khối chunky, cạnh vát 1 lớp, tỷ lệ hơi phóng (cửa cao φ × người lớn). Nhìn được ở 96 px.

**Không chép tác phẩm có bản quyền**: không dùng tên/nhà/biểu tượng/nhân vật/địa danh của truyện-phim phù thủy nổi tiếng (không đồng hồ cát điểm nhà, không mũ phân loại, không tên trường/nhà/môn của họ, không huy hiệu sư tử–rắn–lửng–đại bàng). Ý tưởng chung (sảnh lớn, cầu thang đổi hướng, tranh biết nói) là mô-típ dân gian/kiến trúc chung — được dùng nhưng tạo hình phải khác: cầu thang xoay bằng **trục Rubik**, điểm nhà là **tháp Rubik**, nến là **hoa đăng**.

**Bảng màu** (lấy từ `PAL` trong `sample/palette.js`; mã dưới đây là màu chuẩn để đối chiếu, đã có trong code hiện tại):

| Vai trò | Mã | Tỷ trọng khung hình |
|---|---|---|
| Đá kem (tường chính) | `#d9cfbd` sáng · `#a39d94` (COL.wall) · `#7f7a73` (COL.wallD) | 61,8 % |
| Mái đá lam | `#3f4a56` (SLATE facade.js) | 23,6 % |
| Đồng vàng (viền, nụ tháp, khung) | `#c9a24a` (BRASS) · ánh `#ffd27a` | 5 % |
| Pha lê (phép, rune) | `#8fd3e8` · `#9fe6ff` | 5 % |
| Kính màu (đúng bộ GLASS của hall-magic.js) | `#ff5a4a #ffc23a #5ab0ff #9a6aff #4ad890 #ff7ad0` | 4 % |
| Ánh đèn đêm (cửa sổ, đèn lồng) | `#ffc35a` emissive, cường độ 1,6 | điểm nhấn |
| Màu 4 nhà | lấy `HOUSES` trong `houses-data.js` (không gõ cứng) | cờ, bàn, đèn |

Ánh sáng đêm: mỗi sân phải có **≥ 3 cụm sáng ấm** ở tầm 0–8 m (đèn lồng cột, cửa sổ tầng trệt, đài phun phát sáng) để phá màu tím đều.

---

## 2. Hội Trường Vạn Đăng (đại sảnh ×10)

### 2.1 Khái niệm
Đại sảnh ngoài vẫn 34 × 21 × 21 (castle.js, hall-magic.js giữ nguyên). Cuối sảnh (u = −89, sau bục giáo viên hiện tại) mở một **Cổng Gương Rubik** cao 8,4 × rộng 3,4. Bước qua → dịch chuyển vào **Hội Trường Vạn Đăng** đặt trong "không gian phép" **Tầng Mây** ở độ cao **OY = 2584 m** (Fibonacci). Lý do chọn: cách nội thất 1597 m đúng 987 m, cách thế giới > tầm cắt xa (máy tính 377 m, điện thoại 322 m) → hai bên không vẽ chồng nhau, không tốn draw call của nhau.

- Kích thước trong lòng: **dài 110 × rộng 68 m** (110/68 = 1,618) = 7 480 m² ≈ **10,5 lần** sảnh cũ (714 m²).
- Tường cao **42 m**, vòm nhọn lên tới **68 m** (42 × φ).
- Toạ độ cục bộ hội trường: **a** dọc (0 = cửa vào phía nam → 110 = bục phía bắc), **b** ngang (−34 tây … +34 đông), **y** tính từ sàn (sàn thế giới = 2584). Tâm mặt bằng: a = 55, b = 0, đặt tại toWorld(0,0) của đảo, y 2584.

### 2.2 Mặt bằng (nhìn từ trên, bắc ở trên)

```
a=110 ┌──────────── cửa sổ hoa hồng R13 (tâm y 26) ────────────┐
      │      [Tháp Rubik điểm 4 nhà, a 107, b −8,5 … +8,5]       │
a=105 │  S3╲  ═══════ BỤC (cao 1,6) bàn GV 34 m ═══════   ╱S4   │  ← cầu thang Xoay (ban công 1 ↔ 2)
a=92  │  ║        bục giảng Cú Pha Lê (a 93, b 0)          ║    │
a=89  │  ║ ▓    ▓          ▓        ▓          ▓    ▓     ║    │  ← cuối 4 dãy bàn
      │ S1│ ▓ L ▓          ▓ Q      ▓ P        ▓ N  ▓     │S2  │  ← cầu thang Trượt (sàn ↔ ban công 1)
      │  ║ ▓    ▓   lối giữa 16 m (thảm hoa văn sóng)  ▓    ║    │     chạy dọc a 21 ↔ 55 ↔ 89
a=21  │  ║ ▓    ▓          ▓        ▓          ▓    ▓     ║    │  ← đầu 4 dãy bàn
a=13  │ ─── tiền sảnh: 4 tượng Tứ Linh trên bệ (a 6,5) ───     │
a=0   └─[lò sưởi b −21]──── CỔNG GƯƠNG b ±4 ────[lò sưởi b +21]┘
       b=−34      −21        −8    0    +8        +21       +34
       ban công 1 (y 8,4) sâu 5 m: b ±29…±34 · ban công 2 (y 21) sâu 3,4 m: b ±30,6…±34
```

### 2.3 Bảng thi công từng hạng mục

Ký hiệu: Δ = tam giác ước tính, DC = draw call. "Code" = dựng bằng `Batch` (geo.js) như hall-magic.js. "CC0" = model tải về.

| # | Hạng mục | Vị trí / số đo | Nguồn | Δ | DC |
|---|---|---|---|---|---|
| H1 | Vỏ: sàn, 4 tường, gờ chân tường 0,55, gờ đỉnh y 42 | sàn 110 × 68 · tường dày 1,6 | Code, vật liệu `stoneMaterial` + `archMat` | 3k | 1 |
| H2 | Sàn lát đá cờ 2 màu, ô 3,4 m, viền đồng | toàn sàn; thảm lối giữa b ±8 → rộng 16 m, a 13…92 | Code + tex `marble_tiles-512.jpg` (đã có) | 1k | 1 |
| H3 | Nhịp tường: 8 khoang × 13,75 m mỗi bên dài; trụ ốp 1,6 × 1,0 lên tới 42, đầu trụ khắc sen | b = ±34, a = 0, 13,75, … 110 | Code, 1 InstancedMesh trụ | 2k | 1 |
| H4 | Vòm nhọn: 9 vòm ngang (xương 0,8 m) + 2 xương dọc, ô trần giữa xương | y 42 → 68 | Code | 6k | 1 |
| H5 | **Trần Rubik sao**: ô trần chia 3×3, mỗi ô là mặt trời thật (dùng chung uniform sky của wonders.js), cứ 13 s một ô "xoay" 90° như mặt Rubik | ô giữa các xương vòm | Shader (Claude) | 1k | 1 |
| H6 | Ban công 1 (y 8,4, sâu 5) chạy 2 cạnh dài + cạnh nam; dưới là dãy vòm (hành lang có mái); lan can đá 1,1 m, con tiện 0,34 m | b ±29…±34, a 0…92 | Code; con tiện = InstancedMesh | 6k | 2 |
| H7 | Ban công 2 (y 21, sâu 3,4) 2 cạnh dài, công-xon đá đỡ mỗi 3,4 m | b ±30,6…±34, a 13…105 | Code | 3k | (gộp H6) |
| H8 | Cửa sổ kính màu nhọn: 7 cửa/bên, khung đá vòm, **đố chì kim cương**, cao 16 + mũi 2,6, rộng 3,4, đáy y 23,6 | giữa các trụ H3 | Code khung + shader kính (G5) | 3k | 1 |
| H9 | Cửa sổ hoa hồng bắc R 13, 3 vòng cánh 21 / 13 / 8 (dùng hàm `rose()` của hall-magic.js, tham số R) | tâm a 110, b 0, y 26 | Code (tái dụng) | 2k | (gộp H8) |
| H10 | Nắng màu: 13 dải sáng cộng màu từ hoa hồng + 21 đốm màu trôi trên sàn | như hall-magic.js (beams/spots) | Tái dụng | 0,5k | 2 |
| H11 | **4 dãy bàn Tứ Linh**: mỗi dãy 1 bàn dài 68 (a 21…89) × 1,3 × cao 0,8; 2 băng ghế cao 0,45 rộng 0,4 cách trục bàn ±0,95; khăn trải bàn màu nhà rủ 0,34 | trục bàn b = −21, −8, +8, +21 | Code (bàn gộp 1 lưới) + bát đĩa KayKit Restaurant Bits (đã có `kit/`) InstancedMesh | 8k | 3 |
| H12 | Chỗ ngồi: 76 chỗ/băng × 8 băng = 608 điểm ngồi; chỉ 13 điểm gần nhất bật trong seats.js | cách nhau 0,89 m | Dữ liệu (Anti) | 0 | 0 |
| H13 | Bục giáo viên: nền a 92…105 × b ±21, cao 1,6 (3 bậc 0,53 × sâu 0,55), mép chạm sóng nước; bàn GV 34 × 1,3; 13 ghế lưng cao | | Code + `furn_*` (Kenney Furniture, đã có) | 4k | 2 |
| H14 | Bục giảng Cú Pha Lê: cú đồng dang cánh 2,6, mắt pha lê sáng khi giáo viên nói | a 93, b 0 | Code | 1,3k | (gộp H13) |
| H15 | **Tháp Rubik điểm nhà** (thay đồng hồ cát): 4 cột khối lập phương pha lê 0,89 m, mỗi 13 điểm nhà thêm 1 khối bay vào xếp lên, tối đa 21 khối; khối mới xoay 1 vòng như Rubik rồi khớp | a 107, b = −8,5 −2,8 +2,8 +8,5 | Code, 1 InstancedMesh 84 khối | 1k | 1 |
| H16 | **Vạn đăng**: hoa đăng sen bay (thay nến) 233 cái (điện thoại 89), trôi y 13…30 trên bàn, lắc nhẹ, đêm sáng hơn | vùng a 21…89, b ±25 | InstancedMesh 2 lớp (giấy + lửa) | 233 × 40 = 9k | 2 |
| H17 | Đèn chùm pha lê: 5 cái, vòng R 4,2, 21 tinh thể, xoay 1 vòng / 89 s | a 21, 38, 55, 72, 89 · b 0 · y 26 | Tái dụng code chand của hall-magic.js (gộp 5 vào 1 lưới, xoay bằng shader) | 5 × 0,8k | 1 |
| H18 | Cờ 4 nhà dài 21 m treo dưới ban công 2 | b ±34, a 30, 46, 64, 80 (2 cờ/nhà) | `kk_banner_patternA_*` (đã có) phóng to + tô màu nhà | 1k | 1 |
| H19 | Lò sưởi đá 2 cái: miệng 5,5 × 3,4, khung 8,9 × 6,8, ống khói ốp tường lên 21; lửa = 3 mặt phẳng shader + đốm than | a 0 (tường nam), b ±21 | Code + lửa shader (G5) | 2k | 2 |
| H20 | Tiền sảnh: 4 tượng Tứ Linh trên bệ 1,6 × 1,6 × 1,0, cao 3,4 | a 6,5 · b −16, −8,5, +8,5, +16 | Long: Quaternius Dragon (đã dùng ở exterior.js) tô màu đá; Lân/Quy/Phụng: code low-poly ≤ 1,3k Δ mỗi con | 5k | 1 |
| H21 | Cổng Gương (vào/ra): khung đá vòm 8,4 × 3,4, mặt gương = shader xoáy 3×3 ô | a 0, b 0 | Code + shader | 0,5k | 2 |
| H22 | Tranh tương tác: 21 khung ở tầng trệt (giữa trụ, đáy y 2,1, khung 2,1 × 3,4) + 8 khung lớn 5,5 × 3,4 ở ban công 1 | xem mục 5 | paintings.js mở rộng | 2k | 2 |
| H23 | Cầu thang di chuyển S1–S4 | xem mục 6 | Code (G3) | 6k | 2 |
| H24 | Bụi sao + 3 vòng rune nổi | như hall-magic.js | Tái dụng | 1k | 3 |
| H25 | Nhạc nền riêng + tiếng vọng (convolver ngắn) | | audio CC0 đã có | 0 | 0 |
| | **Tổng hội trường** | | | **≈ 75k** | **≈ 36** |

Va chạm: tường, trụ, bàn, ghế, bục, lò sưởi → `collide.js` tự quét (mesh tĩnh). Ban công + cầu thang: `ctx.groundExtra` như stairs.js. Lối đi giữa bàn ≥ 2,6 m (ngoài 2 dãy bàn tới chân ban công: 25,2 − 22,2 = 3 m; giữa bàn b −8 và +8: 16 m trừ ghế ≈ 14 m). Không kê vật trong 1,6 m quanh Cổng Gương.

Sự kiện: giờ ăn (life.js) → 4 dãy bàn đầy học sinh NPC (chỉ 13 NPC có hoạt ảnh, còn lại tĩnh tư thế ngồi, InstancedMesh); lễ chọn nhà (houses.js) chuyển từ đại sảnh cũ sang bục ở đây.

---

## 3. Năm khu phép thuật mới (có nội dung học)

Câu hỏi luôn qua `learn.js` (học thích ứng). Tên khu nguyên bản.

| Khu | Môn | Đặt ở đâu | Kích thước | Lối vào |
|---|---|---|---|---|
| Z1 **Vườn Phân Số Bay** | Toán | Sân Thảo Mộc, u −55…−34, v 55…89 (giữa thư viện và nhà kính) | 21 × 34 | đi bộ |
| Z2 **Đài Vòng Nước** | Khoa học | Sân Luyện Đũa, tâm u −50, v −74 | r 13 | đi bộ |
| Z3 **Phòng Bản Đồ Sống** | Địa lý | Tầng Mây, tâm = tâm hội trường + (x +610, z 0) | 55 × 34, cao 21 | tranh-cổng "Vịnh Hạ Long" trong hội trường |
| Z4 **Thư Viện Chữ Bay** | Tiếng Việt + Tiếng Anh | Tầng Mây + (x −610) | 34 × 55, tháp cao 55 | tranh-cổng "Trang sách mở" + cửa thư viện cũ (u −98…−85) |
| Z5 **Hành Lang Thời Gian** | Lịch sử | Tầng Mây + (z +610) | 89 × 13, cao 13 | tranh-cổng "Trống đồng" |

Khoảng cách các khu Tầng Mây: 610 − 55 − 45 = 510 m > 377 m tầm cắt → không bao giờ vẽ chồng. Chỉ dựng khu mình đang ở (+ hội trường nếu vừa rời < 21 s, để quay lại không khựng).

**Z1 Vườn Phân Số Bay** — 13 phiến đá nổi 1,6 × 2,6 (cao 0,34 trên mặt nước nông) xếp lưới, mỗi phiến khắc 1 phân số/biểu thức. Đề ở bia đầu vườn: "Bước lên mọi phiến bằng 1/2". Đúng → phiến sáng vàng và nâng thành bậc; đủ chuỗi → cầu 8 bậc bay lên đảo nổi y +8,4 (r 5,5) có Rương Sao. 3 cấp: phân số bằng nhau → phép nhân/chia → diện tích hình (phiến hình chữ nhật thật, đọc số đo trên cạnh). Sai → phiến chìm nhẹ, nước bắn (không phạt). Δ 6k, DC 4.

**Z2 Đài Vòng Nước** — hồ tròn r 8,4 viền đá; trên cao 13 m một đám mây nhỏ (mesh 1k Δ). Đũa phép (F) có 4 phép theo thứ tự: ☀️ Nắng (hơi nước bốc lên — hạt bay), 💨 Gió (mây trôi về núi mini r 3,4), ❄️ Lạnh (mưa rơi xuống núi, suối chảy về hồ), 🌈 sau mưa → cầu vồng. Mỗi bước 1 câu giải thích + 1 câu đố (bay hơi, ngưng tụ, giáng thủy, dòng chảy). Δ 5k, DC 5 (hạt = 1 Points).

**Z3 Phòng Bản Đồ Sống** — sàn là bản đồ Việt Nam nổi 3D (lưới 89 × 55 ô, cao tối đa 2,1 m), tô 7 vùng. Bước vào vùng → núi mọc lên, sông phát sáng, biểu tượng địa danh nổi (34 địa danh: Phan Xi Păng, Hạ Long, Phong Nha, Mê Kông…). Bàn đá giữa phòng ra câu: "Đứng lên tỉnh có cố đô Huế". Tường: 4 cửa sổ trời nhìn ra mây. Bản đồ: dựng từ ảnh độ cao/ranh giới **Natural Earth (public domain)** hạ xuống 89 × 55 (Anti xuất JSON). Δ 12k, DC 6.

**Z4 Thư Viện Chữ Bay** — tháp tròn r 17 cao 55, kệ sách ốp tường 5 tầng (ban công vòng mỗi 8,4 m, dùng lại hàm ban công của stairs.js), giữa là cột chữ cái bay (InstancedMesh 144 chữ, atlas 1 texture). Trò: chữ bay qua, chạm để ghép từ theo gợi ý; đặt dấu thanh đúng (Tiếng Việt); bật song ngữ → đáp tiếng Anh (từ vựng lớp 3–5). Ca dao/tục ngữ hiện thành dải chữ bay vòng. Lên tầng bằng 1 cầu thang Xoay (G3). Δ 14k, DC 7.

**Z5 Hành Lang Thời Gian** — hành lang 89 m, 8 cửa vòm (mỗi 11 m), sau mỗi cửa là một ô diorama 8,4 × 5,5: Văn Lang–Âu Lạc (trống đồng, nhà sàn) · Hai Bà Trưng · Bạch Đằng 938 (cọc gỗ, thủy triều) · Lý – dời đô Thăng Long 1010 · Trần – 3 lần thắng Nguyên Mông · Lê sơ – Lam Sơn · Quang Trung · Việt Nam hôm nay. Mỗi ô 1 NPC kể 3 câu + 1 câu đố; cuối hành lang trò **xếp mốc thời gian** (kéo 8 thẻ vào đúng thứ tự). Nội dung hợp lứa tuổi, không cảnh bạo lực (chỉ biểu tượng). Δ 18k (8 × ≤ 2k + hành lang), DC 6 (diorama gộp theo vật liệu).

---

## 4. Phép thuật khắp nơi + nét sắc cho mặt ngoài và các sân

### 4.1 Quy tắc chung
- Vật lặp ≥ 3 lần → `InstancedMesh`; khối tĩnh cùng vật liệu → gộp (Batch / `mergeGeometries`); vật nhỏ đăng ký perf.js để ẩn xa (× `ctx.perfScale`).
- Vật nhỏ, xa: `castShadow = false`. Chỉ tường, tháp, tượng lớn đổ bóng.
- Chi tiết "gần" (< 21 m) chỉ dựng cho sân người chơi đang đứng (3 sân → 3 nhóm, bật/tắt theo vị trí, không dỡ).

### 4.2 Bảng hạng mục mặt ngoài & sân

| # | Hạng mục | Chỗ đặt | Số đo | Cách làm | Δ | DC |
|---|---|---|---|---|---|---|
| E1 | **Vân đá PBR thật** thay vân tự vẽ ở tầm gần: màu + pháp tuyến đá khối, chiếu 3 mặt, giữ cơ chế mờ dần 34 m của arch-tex.js nhưng nâng lên 55 m | mọi lưới đá lâu đài | ô vân 2,6 m | Thêm 2 texture vào `archMat` (không thêm DC). Poly Haven `castle_brick_07` hoặc `medieval_blocks_02` (CC0) / ambientCG `Bricks076` dự phòng — **chọn bản sáng màu kem, kiểm tên khi tải**; 1024² máy tính, 512² điện thoại, WebP/KTX2 | 0 | 0 |
| E2 | **Hành lang vòm tầng trệt** quanh mặt trong 3 sân (đây là thứ làm sân "dày" nhất) | chân mọi dãy nhà phía sân | khoang 5,5 m, vòm bán nguyệt cao 5,5, cột tròn r 0,34 có đế + đầu cột, sâu 3,4, mái nghiêng lên tường | Module code trong kit.js: 1 InstancedMesh cột + 1 lưới vòm gộp/sân | 3 sân × 8k | 3 |
| E3 | Đế tường vát 0,89 m + gờ ngang y 8 và 16 (như facade.js) cho mặt trong | mặt trong dãy bao + dãy ngăn | | Batch, gộp vào lưới đá E2 | 4k | 0 |
| E4 | **Cửa sổ thật**: khung đá vòm nhọn (dày 0,34, sâu lõm 0,55), bậu cửa, kính đố chì kim cương; ban đêm 1/2 cửa sáng ấm `#ffc35a`, đổi ngẫu nhiên theo giờ | thay mảng màu hiện tại, cùng vị trí `winAt` của kit.js | 1,6 × 3,4 (tầng trệt) · 1,3 × 2,1 (tầng trên) | 1 InstancedMesh khung + 1 InstancedMesh kính (shader đố chì G5) | 1 600 cửa × 24 = 38k | 2 |
| E5 | **Sân lát đá**: cobble ở lối đi, đá phiến lớn 1,6 × 2,6 ở giữa sân, viền đá 0,34, rãnh thoát nước, bồn cỏ thấp viền đá | 3 sân + Sân Bắc | | Decal/lưới phẳng nhiều đỉnh màu + `tex/cobble.jpg` (đã có) + ambientCG `PavingStones` dạng tấm lớn | 6k | 2 |
| E6 | **Đài phun Tứ Linh** giữa Sân Đại Sảnh: bồn 2 tầng (r 5,5 và 3,4), 4 linh vật phun nước ở 4 hướng, nước phát sáng pha lê ban đêm | u −21, v 0 | cao 4,2 | Code lathe + nước shader (G5) | 4k | 3 |
| E7 | Tượng: 8 tượng danh nhân/linh vật trên bệ dọc lối chính các sân | mỗi sân 2–3 | bệ 1,3 × 1,3 × 1,6, tượng 2,6 | `prop_statue`, `qn_stag_statue` (đã có) + Quaternius **Fantasy Props MegaKit** (CC0) | 8 × 2k | 2 |
| E8 | Đèn lồng cột (cột đen 3,4 m, lồng lụa) cách 13 m dọc lối đi + đèn lồng treo dưới vòm E2 cách 2 khoang | 3 sân | 89 cái | InstancedMesh 2 lớp (khung + giấy phát sáng); KHÔNG đèn PointLight thật (chỉ emissive + 1 decal hắt sáng xuống nền) | 89 × 120 | 3 |
| E9 | Đèn lồng bay thả trời (đã có 34 ở wonders.js) → 89, thêm đèn hoa đăng trôi trên hồ quanh cao nguyên | hồ 55 m | | Tăng số instance, không thêm DC | +3k | 0 |
| E10 | Cờ đuôi nheo trên mọi đỉnh tháp (màu 4 nhà xen kẽ), bay bằng vertex shader | 8 tháp + 7 tháp góc | dài 5,5 | 1 InstancedMesh | 2k | 1 |
| E11 | **Vòng rune Rubik** trên nền: ô 3×3 phát sáng xoay, ở trước mỗi cổng/khu phép, sáng mạnh khi người chơi đứng vào | 13 chỗ | r 2,6 | 1 InstancedMesh + shader (G5) | 0,3k | 1 |
| E12 | Bậc thềm 3 bậc + mái hiên nhỏ ở mọi cửa vào sân | | rộng cửa + 1,6 | gộp vào lưới E2 | 2k | 0 |
| E13 | Cây cảnh: tùng tạo dáng, chậu đá, bờ giậu thấp (đã có `plant_hedge_*`, `qn_bush_*`) | bồn cỏ E5 | | `scatterModel` | 5k | 2 |
| E14 | Lan can răng cưa (`MERLON`) có lỗ châu mai + đá đỉnh vát cho mép mái dãy ngăn (lối đi trên mái, xem 6.3) | dãy ngăn v ±32…±40 | | Instanced, đã có kit | 2k | 0 |
| E15 | Ánh đêm: 3 cụm sáng/sân (cửa sổ trệt + đèn lồng + đài phun), giảm nhẹ màu tím phủ của sương đêm ở bán kính 89 m quanh lâu đài | atmos.js | | chỉnh tham số (Claude) | 0 | 0 |

**Tổng mặt ngoài/sân (thêm)**: Δ ≈ 120k (nhưng thấy cùng lúc ≈ 60k vì chỉ sân đang đứng có chi tiết gần), **DC thêm ≈ 20** (sân đang đứng) — bù bằng mục 7.2.

### 4.3 Nguồn CC0 cần tải (gói G6)

| Gói | Món dùng | Link (CC0) |
|---|---|---|
| KayKit Dungeon Remastered | cột trang trí, giá nến, rương, bàn dài, ghế, kệ sách, đuốc, cờ treo (đối chiếu tên trong gói) | github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 (tải qua cdn.jsdelivr.net/gh — github web bị chặn) |
| Quaternius Fantasy Props MegaKit / Medieval Village MegaKit | tượng, đèn, chậu, thùng, biển hiệu | quaternius.com (tải qua opengameart.org nếu quaternius chặn) |
| Kenney Castle Kit | đá đỉnh tường, tháp nhỏ, cổng (tham khảo mô-đun, chỉ lấy món khớp) | opengameart.org (kenney.nl bị chặn) |
| Poly Haven textures | `castle_brick_07` / `medieval_blocks_02` / `castle_wall_slates` (diff + nor_gl, 1k) | polyhaven.com/textures |
| ambientCG | `PavingStones` tấm lớn, `Bricks076` (dự phòng) | ambientcg.com |
| Đã có sẵn trong `assets/models/kit/` (dùng trước) | `kk_pillar_decorated`, `kk_torch_mounted`, `kk_banner_patternA_*`, `kk_candle_triple`, `kk_books`, `kk_shelf*`, `column`, `prop_statue`, `qn_stag_statue`, `fence_iron_gate`, `furn_bookshelf*` | — |

Xử lý mọi .glb: `gltf-transform` → weld, simplify về ≤ 5k Δ, meshopt, texture WebP ≤ 512² (điện thoại), ≤ 600 KB/file; ghi `client/assets/CREDITS.txt`.

---

## 5. Tranh tương tác trên tường (mở rộng paintings.js)

### 5.1 Số lượng & chỗ treo mới
| Chỗ | Số khung | Cỡ | Ghi chú |
|---|---|---|---|
| Hội trường tầng trệt (giữa trụ H3) | 21 | 2,1 × 3,4 (φ) | chân dung + danh họa |
| Hội trường ban công 1 | 8 | 5,5 × 3,4 | danh họa lớn + 3 tranh-cổng (Z3, Z4, Z5) |
| Hành lang vòm 3 sân (E2), mặt tường trong vòm | 13 | 1,3 × 2,1 | chịu mưa? → có mái vòm che, hợp lý |
| Z4, Z5 | 8 | 1,3 × 2,1 | tranh chủ đề khu |
| **Tổng mới** | **50** (+25 cũ = 75) | | |

### 5.2 Kiểu tương tác mới (giữ kiểu cũ: chào, kể, đố, chạy sang khung bạn, cửa bí mật)
1. **Nói chuyện nhiều lượt**: bấm/E → hộp thoại 3 lựa chọn (Hỏi về tranh · Nghe chuyện · Đố em), dữ liệu cây hội thoại ngắn ≤ 5 nút/tranh.
2. **Trao nhiệm vụ**: 8 tranh giao việc tìm vật trong lâu đài ("tìm 3 viên pha lê rơi trong Sân Thảo Mộc"), báo về tranh để nhận thưởng; nối `story/index.js` hệ nhiệm vụ.
3. **Tranh là cổng**: khi đủ điều kiện (trả lời đúng hoặc có nhiệm vụ), khung phát sáng, mặt tranh thành shader xoáy → bước vào = dịch chuyển tới khu Tầng Mây; từ khu đó có tranh ngược để về.
4. **Tranh sống theo giờ/thời tiết**: danh họa phong cảnh đổi sáng/tối theo giờ trời thật, mưa ngoài trời → tranh cũng có giọt mưa.
5. **Nhân vật đi qua tranh khác**: mở rộng "chạy sang khung bạn" ra cả các khung cách ≤ 21 m trong cùng phòng (đã có cơ chế ô atlas).
6. **Danh họa kể chuyện mỹ thuật**: tranh danh họa có một "người dẫn" nhỏ (nhân vật code cũ) bước vào khung, giới thiệu họa sĩ, năm, kỹ thuật, đố 1 câu Mỹ thuật.

### 5.3 Nguồn tranh (chỉ ảnh có nhãn Public Domain/CC0 — ghi link từng ảnh vào CREDITS)
- **The Met Open Access** (CC0): Hokusai "Sóng lừng ngoài khơi Kanagawa", Van Gogh "Cánh đồng lúa mì và cây bách", Monet (tranh có ghi Open Access).
- **Rijksmuseum** (PD): Vermeer "Cô hầu sữa", Rembrandt (chọn tranh thân thiện trẻ em).
- **Art Institute of Chicago** (CC0): Seurat "Chiều chủ nhật ở đảo Grande Jatte", Hokusai bản khắc gỗ.
- **Wikimedia Commons** (chỉ file gắn "Public domain"): tranh khắc gỗ dân gian Đông Hồ (bản cổ), tranh của họa sĩ Việt mất > 50 năm (vd Lê Văn Miến, Nam Sơn) — **kiểm nhãn từng file, không có nhãn PD thì bỏ**.
- 3 tranh-cổng (Vịnh Hạ Long, trang sách mở, trống đồng) và 13 tranh hành lang: **vẽ nguyên bản** (code canvas như PEOPLE hoặc Antigravity vẽ) — không dùng ảnh chụp có bản quyền.

### 5.4 Kỹ thuật
- Danh họa: atlas tĩnh **2048 × 2048** (16 tranh × 512 × 512 hoặc 512 × 828 theo φ), WebP/KTX2 ≈ 2,8 MB GPU (KTX2) / 16 MB (RGBA thường — tránh). Điện thoại 1024².
- "Sống": shader nhẹ trên quad tranh (lượn sóng UV vùng nước theo mặt nạ kênh A, mây trôi, lấp lánh) — không vẽ lại canvas.
- Chân dung code-vẽ: giữ atlas canvas cũ, thêm hàng thứ 4 cho 21 chân dung mới (AH 1558 → 1972, ô 256 × 414).
- DC: +2 cho atlas danh họa (khung gộp chung lưới khung cũ). Cập nhật canvas: vẫn ≤ 2 ô/khung hình.

---

## 6. Cầu thang di chuyển

### 6.1 Module chung `academy/moving-stairs.js` (Claude)
Tách lõi toán từ `stairs.js` (đỡ người `onFlight`, `groundExtra`, chở theo khi xoay) thành hàm dùng chung `createFlight(ctx, def)`, 3 kiểu:

| Kiểu | Chuyển động | Tham số |
|---|---|---|
| **Xoay** (đã có ở stairs.js) | xoay quanh chân thang giữa 2 chỗ cập | `pivot [a,b]`, `L`, `rise`, `rest 8 s`, `swing 5 s` |
| **Trượt** (mới) | cả nhịp trượt dọc ray tường giữa n điểm dừng | `rail a0..a1`, `stops []`, `rest 13 s`, `move 8 s`, ease smoothstep |
| **Bậc Bay** (mới) | 13 bậc rời nằm rải rác lơ lửng; người tới ≤ 5,5 m → từng bậc bay vào chỗ (0,26 s/bậc) thành thang; rời > 8,4 m sau 5 s → bậc tản ra | `from`, `to`, `n 13`, `scatter r 3,4` |

Nhịp tính theo `Date.now()` (như interior/core.js) → mọi người chơi thấy giống nhau (trừ Bậc Bay: theo người gần nhất, đồng bộ qua socket không cần thiết — mỗi máy tự bay).

### 6.2 Vị trí
| Mã | Kiểu | Chỗ | Nối | Số đo |
|---|---|---|---|---|
| S1, S2 | Trượt | Hội trường, b = −26,5 / +26,5, ray a 21…89, dừng a 21 · 55 · 89 | sàn ↔ ban công 1 (8,4) | dài 13,6 (8,4 × φ), rộng 2,6, 21 bậc cao 0,4 |
| S3, S4 | Xoay | Hội trường, chân thang tại a 97, b ±29 | ban công 1 ↔ ban công 2 (21) | dài 21, cao 12,6, rộng 2,6; 2 chỗ cập trên: a 89 hoặc a 105 |
| S5, S6 | Bậc Bay | Sân Đại Sảnh, men mặt trong dãy ngăn, b(v) = ±29,4, chân ở u −13, lên về phía u −34 | sân ↔ **lối đi mái dãy ngăn** (y +13, mới, rộng 5, lan can răng cưa E14) | 13 bậc × 1,6 dài, rộng 2,1 |
| S7 | Bậc Bay | Sân Thảo Mộc, Z1 | mặt nước ↔ đảo nổi y +8,4 | 8 bậc |
| S8 | Xoay | Z4 tháp chữ (r 17) | 5 tầng ban công (8,4 m/tầng) | như stairs.js, L 13 |

Lối đi mái dãy ngăn (mới, đi kèm S5/S6): mặt đi y = Y + 13 trên dãy ngăn v ±32…±40 suốt u −98…30, lan can 2 bên, có 2 chòi ngắm (r 3,4) ở u −34 — nhìn xuống được cả 3 sân.

### 6.3 Quy tắc an toàn (bắt buộc, kiểm bằng collide-test + walk-jank)
1. Lan can 2 bên mọi nhịp, cao 1,1 m, khe con tiện ≤ 0,34 m; va chạm lan can là hộp đi theo nhịp (cập nhật hộp khi nhịp đổi chỗ, không tạo mới mỗi khung).
2. Người đứng trên nhịp đang chuyển động được **chở theo** (cộng dịch chuyển/xoay của nhịp vào vị trí người, như stairs.js); camera không giật (lọc dịch chuyển qua 1 khung).
3. Đầu thang không cập ban công → **rào sáng** (mặt phẳng pha lê) chặn bước ra hư không; ban công chỗ không có thang cập cũng có rào sáng.
4. Rơi khỏi thang/ban công (y tụt > 3,4 m dưới mặt đi) → **Đệm Mây** đỡ ở sàn (không sát thương, hiệu ứng mây bông, âm "bụp").
5. Tốc độ: xoay ≤ 0,8 rad/s đỉnh; trượt ≤ 5,5 m/s đỉnh, smoothstep đầu cuối; không đổi hướng giữa chừng.
6. Trong tầm 55 m tối đa **2 nhịp chuyển động cùng lúc** (lệch pha) → CPU ổn định, không cảnh rối.
7. Điện thoại: nút "⏸ Giữ thang" không cần — thay bằng đếm ngược nhỏ trên đầu thang (3 · 2 · 1) trước khi chuyển động.

---

## 7. Ngân sách hiệu năng

### 7.1 Theo gói (đo hướng camera xấu nhất, gồm pass bóng)

| Gói/khu | DC thêm | Δ thêm (thấy cùng lúc) | Texture GPU thêm | CPU update (CPU 4×) |
|---|---|---|---|---|
| Hội trường Vạn Đăng (khi ở trong; thế giới bên dưới không vẽ) | 36 tổng | 75k tổng | 8 MB | ≤ 0,8 ms (vạn đăng 233 instance, 5 đèn chùm, S1–S4) |
| Mặt ngoài & sân (đứng trong 1 sân) | +20 | +60k | 6 MB (E1 1024² × 2 + cobble) | ≤ 0,3 ms (cờ/đèn bằng shader) |
| Cửa sổ thật E4 | +2 (thay 1 cũ) | +38k (toàn lâu đài, LOD xa: ẩn đố, chỉ quad) | 0 (đố chì bằng shader) | 0 |
| Tranh mới | +2 | +2k | 2,8 MB (KTX2) | ≤ 0,2 ms |
| Z1 / Z2 (ngoài trời) | +4 / +5 | 6k / 5k | 1 MB | ≤ 0,3 ms khi ở trong 34 m, 0 khi xa |
| Z3 / Z4 / Z5 (Tầng Mây, thế giới không vẽ) | 6 / 7 / 6 tổng | 12k / 14k / 18k | 2 / 3 / 3 MB | ≤ 0,5 ms |
| Cầu thang S5–S8 | +1 mỗi cụm | 3k | 0 | ≤ 0,1 ms mỗi cụm đang chạy |

### 7.2 Giữ trần Học viện ≤ 150 DC (đang 160–200 ở sân!)
Sân đang vượt ngân sách → **trước khi thêm** phải bớt (gói G0):
1. Gộp lưới đá của castle.js + facade.js + exterior.js + E2/E3 theo **từng sân** thành 1 lưới/vật liệu (split.js đã chia ô khối lớn) → mục tiêu −25 DC.
2. Model KayKit/Kenney rải ở sân (đuốc, cờ, cột) → InstancedMesh theo loại (hiện nhiều cái là mesh rời) → −10 DC.
3. Bóng: vật < 2 m `castShadow = false` → giảm DC pass bóng ≈ −15.
4. Nhóm chi tiết gần (E5–E13) chỉ bật cho sân đang đứng.
Mục tiêu sau G0: sân ≤ 130 DC → thêm gói 4 xong ≤ 150.

### 7.3 Dựng dần, LOD, điện thoại
- Mọi khu dựng bằng `ctx.slice(function* …)`, mỗi phần ≤ 5 ms, `yield` sau mỗi hạng mục của bảng (H1…H25, E1…E15).
- Hội trường + khu Tầng Mây: **dựng sẵn khi người chơi cách Cổng Gương / tranh-cổng < 21 m** (như "phòng trong túi" rooms/core.js), `await ctx.prewarm(G)` trước khi cho dịch chuyển; rời khu > 89 s → `freeAll(G)`.
- LOD: cửa sổ E4 > 89 m chỉ còn quad sáng; tượng/đèn > 55 m ẩn (perf.js); vạn đăng điện thoại 89; đèn chùm điện thoại 3; nắng màu điện thoại 7 dải.
- Điện thoại: texture ≤ 512² (gltf-tex.js tự hạ), tắt bóng cho mọi vật Tầng Mây trừ bàn và sàn.
- Không khung > 100 ms khi bước qua cổng (đo `perf-smooth.mjs`).

---

## 8. Phân vai Claude ↔ Antigravity

Theo luật chủ dự án: **Claude** = toàn bộ code lõi/khó + sửa lỗi + chốt; **Antigravity** = đồ họa, ảnh, tranh vẽ, rải dữ liệu rập khuôn theo bảng toạ độ ở tài liệu này, kiểm tra 2 vòng. Giao qua hàng việc `D:\CLAUDE CODE\antigravity-viec` (skill `giao-antigravity`).

---

## 9. Gói việc

Lệnh đo chung (chạy server trước: `PORT=3000 node server/index.js`):
- `GPU=1 node tools/walk-jank.mjs --at=academy --prof` (khựng khi đi trong sân)
- `node tools/collide-test.mjs docs/shots/collide --sweep` (va chạm, cửa)
- `node tools/perf-gpu.mjs --json=docs/perf/gpu/lau-dai-<gói>.json --only=academy` (DC / Δ / bộ nhớ)
- `node tools/perf-smooth.mjs --json=docs/perf/smooth/lau-dai-<gói>.json` (chuyển cảnh)

| Gói | Ai | File tạo/sửa | Nội dung (hàm, tham số) | Tài nguyên | Tiêu chí đạt | Thử |
|---|---|---|---|---|---|---|
| **G0 Giảm DC sân** | Claude | castle.js, facade.js, exterior.js, split.js | gộp lưới đá theo sân, instancing model rải, tắt bóng vật nhỏ (mục 7.2) | — | sân ≤ 130 DC, fps không giảm, ảnh trước/sau giống nhau | perf-gpu, walk-jank |
| **G1 Tầng Mây** | Claude | `academy/pocket.js` (mới), index.js | `createPocket(ctx, {id, OY:2584, off:[x,z], build: function*, enter:{at,face}, exits:[]})`: dựng sẵn khi < 21 m, prewarm, dịch chuyển, cờ `ctx.inPocket` (far.js, hall-magic, atmos tắt phần ngoài), freeAll sau 89 s | — | vào/ra không khung > 100 ms, không thấy thế giới khi ở trong, rò rỉ 0 sau 5 lần ra vào | perf-smooth, `perf-opt-cpu --leak` |
| **G2 Vỏ Hội trường** | Claude | `academy/grand-hall/plan.js` (số liệu mục 2.3), `grand-hall/build.js` | H1–H10, H17, H19 khung, H21 cổng; `buildSteps*` yield mỗi hạng mục; groundExtra ban công | tex marble/wood đã có | đúng số đo; ≤ 24 DC phần này; đi được khắp sàn + 2 ban công qua cửa tạm | collide-test --sweep, ảnh 4 góc |
| **G3 Cầu thang di chuyển** | Claude | `academy/moving-stairs.js` (mới), stairs.js dùng lại lõi | `createFlight(ctx, {kind:'swing'|'slide'|'hover', …})` mục 6.1–6.3; S1–S8 | — | 7 quy tắc an toàn đạt; chở người không giật; stairs.js cũ vẫn chạy | collide-test, quay video bot đi lên xuống 13 lượt không rơi |
| **G4 Nội thất Hội trường** | Antigravity (Claude duyệt) | `grand-hall/furnish.js` | H11–H16, H18, H20, H22 vị trí theo bảng 2.3; dữ liệu 608 điểm ngồi cho seats.js | KayKit Restaurant/Furniture (đã có), banner, Quaternius Dragon | đúng toạ độ ±0,1 m; ≤ 12 DC; mọi lặp = Instanced | perf-gpu, ảnh 6 góc |
| **G5 Shader phép** | Claude | `academy/fx-magic.js` (mới) | kính đố chì (lưới kim cương theo UV, sáng đêm), trần Rubik sao, vòng rune 3×3, nước đài phun, lửa lò sưởi, mặt cổng xoáy, tranh "thở"; 1 vật liệu/hiệu ứng, dùng lại giữa các khu, prewarm | — | mỗi shader biên dịch 1 lần; ≤ 0,1 ms; đẹp ở 96 px | perf-smooth |
| **G6 Tải & tối ưu CC0** | Antigravity | `client/assets/models/kit/*`, `assets/tex/*`, CREDITS.txt | bảng 4.3: tải, gltf-transform (≤ 5k Δ, meshopt, WebP ≤ 512²/1024²), ghi nguồn | link mục 4.3 | mọi file ≤ 600 KB, có dòng CREDITS, không món thiếu giấy phép | `node tools/...` không cần; Claude kiểm CREDITS |
| **G7a Vân đá + cửa sổ** | Claude | arch-tex.js, kit.js | E1 (thêm normal + màu PBR vào `archMat`, mờ 55 m), E4 (InstancedMesh khung + kính thay `winAt`) | tex Poly Haven (G6) | ảnh sân ban ngày/đêm hết "tường phẳng, cửa mảng màu"; DC không tăng quá +2 | perf-gpu, ảnh so `jank-sau.png` |
| **G7b Hành lang vòm sân** | Claude | kit.js (`arcade(u0,u1,v0,v1,side)`), castle.js gọi | E2, E3, E12; va chạm cột | — | 3 sân có vòm; lối đi vòm rộng ≥ 2,6 | collide-test --sweep |
| **G7c Rải trang trí sân** | Antigravity | `academy/court-dress.js` (mới, chỉ dữ liệu + `scatterModel`) | E5–E11, E13, E14 theo bảng 4.2 | model G6 + đã có | đúng chỗ; chỉ sân đang đứng bật chi tiết gần; ≤ +16 DC | walk-jank --prof, perf-gpu |
| **G7d Ánh đêm** | Claude | atmos.js | E15 | — | ảnh đêm có ≥ 3 cụm sáng ấm/sân | ảnh đêm 3 sân |
| **G8a Tranh: tương tác mới** | Claude | paintings.js | 6 kiểu mục 5.2 (hội thoại, nhiệm vụ, cổng → `pocket.enter`, đổi theo giờ…) | — | 2 DC như cũ (+2 atlas); cổng hoạt động 2 chiều | thử tay + perf-smooth |
| **G8b Tranh: dữ liệu + atlas** | Antigravity | `academy/paintings-data.js` (mới), `assets/tex/danh-hoa.ktx2` | 50 khung: vị trí, cỡ, nội dung hội thoại/đố/nhiệm vụ; 16 danh họa PD; 16 tranh vẽ nguyên bản | mục 5.3 | mỗi ảnh có link + nhãn PD trong CREDITS; câu hỏi đúng kiến thức, hợp lứa tuổi | Claude duyệt nội dung |
| **G9a Z1 Vườn Phân Số** | Claude (luật chơi) + Anti (câu đố, trang trí) | `academy/zones/fraction-garden.js` | mục 3 Z1; S7 | — | 3 cấp chạy, câu qua learn.js | collide, walk-jank |
| **G9b Z2 Đài Vòng Nước** | Claude + Anti | `zones/water-cycle.js` | mục 3 Z2 | — | 4 phép theo thứ tự, ≤ 5 DC | perf-gpu |
| **G9c Z3 Bản Đồ Sống** | Claude (lưới nổi, chạm vùng) + Anti (JSON bản đồ, 34 địa danh, câu hỏi) | `zones/living-map.js`, `zones/vn-map.json` | mục 3 Z3, cổng G1 | Natural Earth (PD) | đúng địa lý; ≤ 6 DC | ảnh + thử tay |
| **G9d Z4 Chữ Bay** | Claude + Anti (từ vựng VN/EN, ca dao) | `zones/word-tower.js` | mục 3 Z4; S8 | atlas chữ | ghép từ + dấu thanh + song ngữ chạy | perf-gpu |
| **G9e Z5 Hành Lang Thời Gian** | Anti (8 diorama + lời NPC) + Claude (trò xếp mốc, cổng) | `zones/time-hall.js` | mục 3 Z5 | model đã có + code | nội dung đúng sử, không bạo lực; ≤ 6 DC | Claude duyệt |
| **G10 Kiểm tra & chốt** | Antigravity 2 vòng → Claude sửa → chốt | `docs/perf/...`, `docs/shots/lau-dai/` | ảnh 3 sân ngày/đêm, hội trường 6 góc, 5 khu; bảng DC/Δ/fps; thêm điểm `--at=hoitruong` vào walk-jank.mjs (Claude) | — | Học viện ≤ 150 DC, ≤ 300k Δ, ≤ 96 MB; sân ≥ 46 fps máy bàn (không tụt so với hiện tại); điện thoại 30 fps đều; p99 < 50 ms | toàn bộ lệnh đo |

### 9.1 Thứ tự & song song

```
Đợt 1 (song song):  G0 (Claude) ─┐   G6 (Anti) ─────────┐   G8b (Anti: dữ liệu tranh)
                    G1 (Claude) ─┤                       │
Đợt 2:              G2 (Claude) ─┴─► G5 (Claude) ∥ G7a (Claude, cần tex G6) ∥ G7b (Claude)
Đợt 3 (song song):  G3 (Claude) ∥ G4 (Anti, cần G2+G6) ∥ G7c (Anti, cần G6+G7b) ∥ G7d (Claude)
Đợt 4:              G8a (Claude, cần G1+G8b) ─► G9a ∥ G9b (ngoài trời, chỉ cần G3/G5)
Đợt 5:              G9c ∥ G9d ∥ G9e (cần G1, G3, G8a)
Đợt 6:              G10 (Anti vòng 1 → Claude sửa → Anti vòng 2 → Claude chốt)
```

Ưu tiên nếu chỉ làm được một phần: **G0 → G7a → G7b → G7c** (sửa ngay điều chủ dự án chê: tường phẳng, cửa mảng màu, sân trống), rồi **G1 → G2 → G3 → G4** (hội trường ×10 + cầu thang), cuối cùng tranh và 5 khu.

Mỗi gói: 1 commit riêng, kèm ảnh trước/sau ở `docs/shots/lau-dai/<gói>/` và số đo perf-gpu.
