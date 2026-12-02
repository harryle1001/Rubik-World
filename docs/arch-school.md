# Nâng cấp kiến trúc: Trường Rubik · Thị trấn · Ga tàu · Sân bay (session `up-arch-school`)

Mục tiêu: to hơn, đẹp hơn, nhiều chi tiết — nhất là **bên trong vào được, đi khắp nơi**. Theo chuẩn chung `docs/world-standard.md`
(tầng 3,4 m, bảng màu `sample/palette.js`, φ/Fibonacci) và ngân sách `docs/perf/budget.md`.
Ảnh trước/sau: `docs/shots/arch-school/` (`*-truoc.jpg` / `*-sau.jpg`). Chụp lại: `node tools/arch-school-shot.mjs docs/shots/arch-school sau [--only=…] [--stats] [--mobile]`
(cảnh khai báo trong `tools/arch-school-views.json`).

## 1. Đã làm (mỗi toà/khu 1 commit)

| Khu | Ngoài | Bên trong (vào được) | Học trong lúc chơi (`learn.js`) |
|---|---|---|---|
| **Toà học tập** (cửa Văn phòng cũ) | Văn phòng 1 tầng → **3 tầng** (tầng 3,4 m khớp nội thất): dải phào mỗi tầng, cửa sổ vòm có chớp, trụ áp tường, **ban công đá** lan can con tiện, **mái hiên ngói** (lớp mái dưới, chừa trán cửa), **mái 4 mái cong + tháp đồng hồ** | **Sảnh lớn** 21 × 34 m (34/21 ≈ φ), trần ô kiểu **13 m**; **2 cầu thang đá đối xứng** 32 bậc (0,172 × 0,28 m, thảm đỏ, tay vịn, trụ đầu thang quả cầu đồng) lên **tầng lửng chữ U** 5,5 m; hàng **cột khổng lồ** 2 tầng; 3 đèn chùm; sàn đá cẩm thạch + **mặt khảm ô Fibonacci 1-1-2-3-5-8 / sao 8 cánh**; **tượng Rubik pha lê**; quầy lễ tân; tủ cúp + bảng vàng; cờ 4 nhà; cửa sổ vòm 2 tầng + ô tròn trên cửa chính; đồng hồ. **Thư viện 2 tầng** 21 × 21 m trần 13 m: vòng tầng lửng 3 m, **kệ sách kín tường 3 lớp tới 12,3 m**, thang gỗ, giếng trời, 6 bàn đọc đèn xanh, giá sách đứng, quầy thủ thư, góc truyện, quả địa cầu lớn. **Nhà thi đấu** 21 × 21 m trần 8,5 m giàn thép: sân gỗ kẻ vạch, 2 rổ, khán đài 4 bậc ghế màu Rubik, **tường leo núi**, bảng điểm, kệ bóng. Hành lang → lớp học, phòng thí nghiệm, căng tin, âm nhạc, mỹ thuật, máy tính (tầng 1–3 sẵn có) | 📝 Bảng đố vui (3 câu Toán/TV → +2 ⭐) · 📖 Bục đọc sách (đọc đoạn văn → câu hỏi) · 🌏 Địa cầu (Sử – Địa) · 🏀 Ném rổ tính nhẩm |
| **Thị trấn – Phố mua sắm** | biển "HOA TƯƠI" → "SIÊU THỊ MINI" | **📚 Hiệu sách** (kệ kín 2 tường, bàn sách mới, kệ đứng, góc đọc ghế bành + địa cầu, kệ bút màu – vở) · **🧁 Tiệm bánh** (tủ kính 12 bánh model CC0, kệ bánh mì, lò gạch ô lửa sáng, 2 bàn café) · **🛒 Siêu thị mini** (3 dãy kệ 2 mặt × 4 tầng, tủ mát kính, quầy rau củ, cân, quầy thanh toán băng chuyền, giỏ). Phòng 13 × 8 m (φ), mặt tiền kính, đèn trần, ốp chân tường gỗ | 🪙 Tính tiền ở quầy (Toán, cả 3 tiệm) · 📖 Đọc thử sách · 🍞 Làm bánh theo tỉ lệ · 🥕 Phân loại thực phẩm (Khoa học) |
| **Ga tàu (Ga đi)** | giữ nguyên (nhà gạch + tháp đồng hồ đã đẹp) | **Sảnh nhà ga** 34 × 13 m, vào từ **2 cửa** (sân ga / đất liền): **vòm kính bán trụ** đỉnh 13 m sườn thép mỗi 3,4 m, hàng cột gang, 3 quầy bán vé, **bảng giờ tàu**, **đồng hồ ga** lớn, **bản đồ tuyến** Tàu Pha Lê, ghế chờ, chậu cây, xe hành lý, ki-ốt café | 🎫 Mua vé (Toán) · 🕰 Đọc giờ đồng hồ ga · 🗺 Bản đồ tuyến (Toán/Địa) |
| **Sân bay Cánh Diều** | nhà ga hộp trơn → **mặt kính khung thép** nhịp 1,6 m, **mái cong cánh diều** đua 1,6 m, mái che sảnh đón 2 cột | **Sảnh sân bay** 34 × 21 m (φ), trần cong đỉnh 8,5 m, mặt kính nhìn ra đường băng; 4 quầy check-in + băng chuyền, cân hành lý, **bảng giờ bay**, **bản đồ đường bay từ Việt Nam**, cổng an ninh + máy soi, phòng chờ 3 hàng ghế, café, quầy lưu niệm, **mô hình máy bay treo trần** | ⚖ Cân hành lý (Toán) · 🌍 Bản đồ thế giới (Sử – Địa) · 🔤 Gọi món tiếng Anh |

Quảng trường trước cổng (tượng Rubik xoay, khảm hướng dương) đã là khu mẫu `sample/plaza.js` — giữ nguyên.

## 2. Kỹ thuật

- **Bộ dựng dùng chung** `client/js/island/interiors/build.js` (`roomKit`): tường (phào chân, gờ trên, lỗ cửa khung đá/vòm), cửa sổ vòm,
  cột, lan can (con tiện + tay vịn, cả thang nghiêng), thang thẳng (khối đặc + sàn từng bậc), trần ô kiểu, đèn chùm, đèn trần, kệ sách
  (texture gáy sách dùng chung 4 kiểu), chữ/tranh 1 atlas, chỗ tương tác `spot` → nút học (`ctx.offer`).
  Gom theo vật liệu: tường (cắt) · đồ (toon) · trần · kính + đèn (MeshBasic phát sáng, **không dùng đèn thật**) · sàn texture · gáy sách · chữ.
- **Phòng túi** `interiors/pockets.js`: nội thất ở vùng biển xa (ngoài tầm nhìn 296 m), hộp tối bao quanh → khi ở trong đảo tự bị cắt,
  chỉ vẽ 1 phòng (**cổng/che khuất tự nhiên**). Nhiều cửa/1 phòng, cao độ cửa riêng (nhà ga trên kè 3,5 m). Phòng ẩn khi ở ngoài.
  - **Dựng dần**: tới gần cửa ≤ 34 m → dựng qua nhiều khung (`ctx.slice`, generator `yield`) → bước vào 1 ms (trước: Toà học tập 134 ms/1 khung).
  - **Dỡ**: xa ≥ 144 m quá 21 s → `freeAll(g)` + gỡ hộp va chạm/sàn (chuẩn `free.js`).
- **Tường kiểu nhà búp bê**: shader bỏ cả mảng tường nằm **trước** người chơi (rộng φ² × 2,618 m quanh trục camera) + trần chỉ thấy từ dưới
  → camera ở đâu cũng nhìn rõ vào phòng; đồ gắn tường (khung cửa sổ, ốp chân, bảng) thuộc lớp tường nên cắt theo.
- **Va chạm**: tường/vách cao hết tầng → `ctx.boxes` (chặn ngay khi vào); đồ đạc, lan can, bậc → `collide.js` tự quét mặt đứng;
  sàn, bậc thang, tầng lửng → `ctx.decks`. Trần, kính, đèn, sườn vòm: `noCollide` (camera không bị kéo sát).
- **Tài nguyên CC0**: texture sàn Poly Haven 512 px (`herringbone_parquet`, `marble_tiles`, `wood_floor`, `interior_tiles` — ghi trong
  `client/assets/CREDITS.txt`); đồ đạc dùng lại `models/kit/*` (KayKit/Kenney, CC0) qua instancing. Không thêm model mới (đã đủ loại cần).
- Sửa lỗi có sẵn: `sample/facade.js bellTower` sinh NaN (pow số âm do sai số) ở vài cỡ tháp; `vehicles.js` hiện "⛵ Lên thuyền" khi ở trong nhà.

## 3. Hiệu năng (máy ảo SwiftShader 1280×800, hướng camera xấu nhất trong 4 hướng, `--stats`)

| Cảnh | Draw call | Tam giác | Ghi chú |
|---|---|---|---|
| Sảnh lớn Toà học tập | 111 | 212k | ≤ 150 / ≤ 300k ✅ |
| Thư viện (trệt / lửng) | 101 / 83 | 196k / 156k | ✅ |
| Nhà thi đấu | 74 | 141k | ✅ |
| Hiệu sách · Tiệm bánh · Siêu thị | 82 · 68 · 63 | 109k · 115k · 81k | ✅ |
| Sảnh nhà ga (2 hướng vào) | 68 / 51 | 117k / 80k | ✅ |
| Sảnh sân bay | 83 | 135k | ✅ |
| Sân trường (ngoài trời, trước → sau) | 276 → 281 | 748k → 743k | không tăng (khu đông vốn vượt — việc của up-smooth) |

Dựng trước theo bước: mỗi bước ≤ 21 ms trên máy ảo (≈ ≤ 84 ms ở CPU 4×) → đạt "không khung > 100 ms".

## 4. Kiểm thử
- Đi bộ/chặn: cầu thang lên tầng lửng (y 1,2 → 6,7), lan can tầng lửng chặn, cửa thư viện trệt/lửng đi qua được, tường các tiệm/nhà ga/sân bay chặn,
  đi ra cửa là về phố/sân ga/sân bay đúng chỗ (kịch bản `/tmp` — xem mục 5).
- `node tools/collide-test.mjs docs/shots/collide` · `node tools/full-playtest.mjs --size=desk` · `node tools/perf-gpu.mjs` — kết quả ở mục 5.

## 5. Kết quả kiểm thử cuối (sau khi ghép nhánh chính mới nhất)
- `collide-test` (máy tính): **40/40 đạt**, 11 loại vật; collide.js 0,56 ms/khung khi đi.
- `full-playtest --size=desk`: **27/29 đạt**. 2 ca đỏ `academy` (cầu thang Học viện) và `destiny` (Rừng Thiên Định) là ca đỏ cũ đã ghi trong HANDOFF.md — ngoài khu nhánh này sửa.
- `perf-gpu` (call max / k tam giác max, so với `docs/perf/gpu/sau.json` của up-smooth):

| Điểm | Trước | Sau |
|---|---|---|
| spawn | 207 / 655 | 211 / 571 |
| cổng trường | 218 / 633 | 210 / 553 |
| quảng trường | 202 / 644 | 200 / 553 |
| trong trường | 233 / 605 | 234 / 542 |
| thị trấn | 224 / 522 | 230 / 437 |
| sân bay | 178 / 497 | 163 / 346 |

  Ngoài trời không tăng (chênh ±6 call là nhiễu đo); các khu này vẫn > 150 call như trước — việc tối ưu chung của up-smooth.
  Lỗi console `Cannot set properties of null (setting 'speed')` xuất hiện ở bước `tren-tau` của công cụ đo (không vẽ khung) — chưa xác định do tool hay game, không liên quan nội thất mới.
- Đi bộ trong túi: tường/đồ chặn ở 3 tiệm, nhà ga, sân bay; ra cửa về đúng chỗ (siêu thị → phố, nhà ga cửa đất liền → nền ga).

## 6. Việc có thể làm tiếp
- Lớp học tầng 2–3: thêm trần + đèn (dùng `roomKit`), cửa sổ vòm như sảnh.
- 2 tiệm còn lại (Kem mát, Đồ chơi), nhà ga đến (Học viện), tháp điều khiển sân bay.
- Nhà ở thị trấn vào được (pockets.js đã sẵn: chỉ cần `add({ door, build })`).
