# Nâng cấp kiến trúc: 13 ngôi nhà ở vào được (phiên máy chủ dự án, 2026-12-03)

Theo `docs/world-standard.md` (tầng 3,4 m, màu `PAL`), `docs/perf/budget.md`, và yêu cầu chủ dự án: "làm rộng những công trình ra và thật chi tiết tỉ mỉ, từ trong ra ngoài, bên trong còn đẹp nữa".
Việc này nối tiếp mục 6 của `docs/arch-school.md` ("Nhà ở thị trấn vào được").

## Đã làm
- `client/js/island/interiors/homes.js` (mới): 13 phòng túi `home-0…12`, mỗi phòng 13 × 8 m (đúng `HOUSE_W × HOUSE_D`, 13/8 ≈ φ), trần 3,4 m.
  - Phòng khách: lò sưởi gạch có lửa, ghế dài, bàn thấp, thảm, ghế bành, kệ sách, tranh, đồng hồ tường.
  - Bếp + bàn ăn: quầy, bếp 2 lò, bồn rửa, tủ lạnh, chạn bát, bàn 4 ghế, bảng thực đơn.
  - Góc học tập: bàn, ghế, đèn bàn, địa cầu, khối Rubik, kệ sách, biển tên môn.
  - Góc ngủ sau vách lửng: giường, tủ đầu giường, đèn ngủ, thảm tròn, hộp đồ chơi.
  - Mỗi nhà một vẻ: 6 màu tường pastel (1 màu/nhà), 2 loại sàn, màu chăn – rèm – chao đèn, bố cục lật trái ↔ phải (nhà lẻ), 5 bức tranh, môn học ở góc học xoay vòng 5 môn.
  - Học trong lúc chơi (`learn.js`): 🍳 phụ bếp (Toán, 2 câu), 📚 ngồi học bài (3 câu theo môn của nhà), 🛏 mẹo ngủ đủ giấc.
  - Mùa Noel (`paint/noel.js` `NOEL.on`): cây thông nhỏ có đèn + 2 hộp quà trong phòng khách.
- `client/js/ocean.js`: 3 chỗ nối (`import` · `homeIn = createHomeInteriors(ctx)` · `homeIn.update()`).
- Cửa: ô cửa thông thuỷ 1,6 m ở giữa mặt tiền; không kê đồ trong 1,6 m quanh cửa (vách lửng cách mép cửa 1,8 m).
- Gốc túi: `[-360 + i·55, -900]` (biển bắc xa, cách nhau 55 m; không trùng tiệm `[-760 − i·55, 760]`, ga `[760, -760]`, sân bay `[0, 1100]`, trường `700, 700`).

## Hiệu năng (GPU thật RTX 4060 Ti, 1280 × 800, `--stats`)
| Cảnh | Draw call | Tam giác |
|---|---|---|
| Trong nhà `home-0` | 95 | 248k |
| Trong nhà `home-1` | 88 | 216k |
Trong ngân sách ≤ 150 / ≤ 300k. Phòng chỉ dựng khi tới gần cửa ≤ 34 m (chia khung), dỡ khi xa ≥ 144 m quá 21 s (pockets.js).

## Ảnh
`docs/shots/arch-homes/`: `home-in-sau.jpg`, `home-in2-sau.jpg`, `home-in-living-sau.jpg`, `home-door-sau.jpg`.
Chụp lại: `GPU=1 node tools/arch-school-shot.mjs docs/shots/arch-homes sau --only=home-in,home-in2,home-in-living,home-door --stats`
(`GPU=1` = dùng card thật thay SwiftShader; cảnh khai báo trong `tools/arch-school-views.json`).

## Việc tiếp theo (theo thứ tự)
1. Tầng 2 cho nhà ở (ngoài trời nhà 2 tầng, trong mới 1 phòng): thang + phòng ngủ trên gác.
2. Hai tiệm còn lại (Kem mát, Đồ chơi), nhà ga đến, tháp điều khiển sân bay (mục 6 `arch-school.md`).
3. Vân vật liệu nhìn gần cho tường/mái ngoài trời (gắn theo vật liệu công trình, không vá toàn cục shader toon).

## Cập nhật 04/12 (phiên 3h "noi-that")
Nhà ở đã có tầng 2 (gác, ban công), thảm φ, tranh vẽ tay, vệt nắng — xem `docs/nang-cap-3h-noi-that.md`.
