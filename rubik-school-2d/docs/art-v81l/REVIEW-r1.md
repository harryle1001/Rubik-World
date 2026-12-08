# v81l · Soát vòng 1 (Antigravity, opus-high, chơi thật 3 màn hình)

Báo cáo gốc + ảnh lỗi: `antigravity-viec/ket-qua/20261205-080600-kiem-tra-rubik-2d-v81l-choi-that-3-man-cham-diem-an/` (loi-01…04.png, truoc-sau.png).

### TÓM TẮT
- Chơi thật 3 cỡ màn (`390×844`, `844×390`, `1440×900`), 3 khu (`phố`, `bờ biển`, `trang trại/bãi cỏ`), đối chiếu `?nov81l` và C1–C6 (NVIDIA RTX 4060 Ti).
- 0 lỗi console/pageerror, 0 tràn ngang; LUT ngày→hoàng hôn→đêm mượt, quầng cửa sổ và lá thu đúng 32 màu.
- Phát hiện **1 nghiêm trọng**, **2 nên sửa**, **2 nhỏ**: quạt nắng `S.sun` thành sọc dọc trên `390×844`; GPU mất `S.pool` và `S.snowT`.
- Mục 2–7: **40,0 / 52** · Thang 10: **4.5/10 — Chưa đạt (cần sửa vòng 2)**.

### Bảng điểm mục 2–7
| Mục | Điểm | Lý do trừ & ảnh |
|---|---|---|
| 2. Khối & ánh sáng nhất quán | 7/10 | `loi-01.png` (−1,5): `S.sun` thành sọc dọc trên 390×844; `loi-02.png` (−1,5): GPU mất vũng đèn `S.pool`. |
| 3. Cùng nét cảnh quan v80 | 7/10 | `loi-01.png` (−1,5): Bayer `S.sun` lệch lưới 2 px; `loi-03.png`, `loi-04.png` (−1,5): GPU mất `S.snowT`, biển còn vòng cũ. |
| 4. Dễ nhận ra trên 390 px | 8/10 | `loi-01.png` (−2): chiều/thu có sọc dọc cam che nửa trái màn 390×844. |
| 5. Sinh động, chuyển mượt | 8/10 | `loi-02.png`, `loi-03.png` (−2): GPU mất tuyết đọng + vũng đèn; `SNOWLIE` vượt trần `V81L_CAP.snow`. |
| 6. Đa dạng, không lặp | 5.5/6 | `loi-02.png` (−0,5): mất biến thể vũng sáng đèn đường khi bật GPU. |
| 7. Tỉ lệ & khoảng cách φ | 4.5/6 | `loi-01.png` (−1,5): `S.sun` kéo theo `cw×0.5 × ch×0.62` hỏng tỉ lệ trên màn dọc dù `V81L_MS` chuẩn φ. |

### FPS (`?nov81l` trước → sau `v81l`, Phố đêm mưa + 6 đèn)
- **PC 1440×900 (bỏ vsync)**: Mượt `199 fps` (`stat.ms: 0.03`) · Cân bằng `177.2 fps` (`0.11`) · Đẹp Canvas `192.5 fps` (`0.14`) · Đẹp GPU `175.8 fps` (`0.12`, đạt ≥ 45 fps).
- **ĐT 390×844 (CPU ×4, Canvas)**: Mượt `25.9 → 28.5 fps` (`+2.6`, tụt ≤ 5 fps; `0.30 ms`) · Cân bằng `30.1 → 38.2 fps` (`+8.1`, `0.50 ms`) · Đẹp `43.0 → 34.3 fps` (`−8.7`, `0.60 ms`, `snow: 218`).

### Lỗi phát hiện
1. **[Nghiêm trọng]** `js/ext/v81l-light.js:204-205,318-322` — `S.sun` (160×120) vẽ theo `cw*0.5 × ch*0.62` kéo giãn chiều dọc 4,36× trên `390×844`, tạo vệt sọc dọc thô. Tái hiện: `390×844`, `clock=1062` hoặc `season='thu', clock=990` (`loi-01.png`). Sửa: giữ tỉ lệ vuông / bội 2 px cố định theo cạnh nhỏ.
2. **[Nên sửa]** `js/ext/v81l-light.js:330` — `!V81L.gpu` bỏ qua vũng sáng vàng `S.pool` dưới chân đèn đường `V46T.lamps` khi bật GPU. Tái hiện: PC GPU bật, `clock=1290` tại Phố (`loi-02.png`). Sửa: vẫn vẽ `S.pool` hoặc đẩy `V46T.lamps` vào `v25Push`/GPU.
3. **[Nên sửa]** `js/ext/v81l-light.js:246,262,277` — GPU bỏ `S.snowT` dù chưa có tuyết đọng GPU; `SNOWLIE` không tính vào trần `V81L_CAP.snow` nên `stat.snow=427/300` (tới `622/640` khi bão tuyết) và sót 80 hạt khi sang Thu. Tái hiện: `tuyet` 12 s rồi đổi Thu (`loi-03.png`). Sửa: vẽ `S.snowT` trước ghép GPU, gộp `SNOW+SNOWLIE` vào trần, xoá nhanh khi rời Đông.
4. **[Nhỏ]** `js/ext/v81l-light.js:260,291,352` — Ngoài biển khi mưa còn vòng tròn lớn bản cũ lẫn elip `v81l`, giọt bắn `1×1 px` mờ. Tái hiện: `weather='mua'` ở Bờ biển `17250,12200` (`loi-04.png`). Sửa: giọt bắn `2×2 px`, lọc vòng mưa cũ.
5. **[Nhỏ]** `js/ext/v81l-light.js:121,330` — Bậc Mượt dùng `v81lTint0` phẳng và bỏ `S.pool`, hoàng hôn hơi dịu hơn bản GPU. Sửa: giữ nếu ưu tiên FPS ĐT hoặc thêm đốm đèn nhỏ.

Đối chiếu trước/sau: `truoc-sau.png`.

Lý do điểm: 1 lỗi nghiêm trọng (−3: sọc dọc quạt nắng `S.sun` trên 390×844), 2 lỗi nên sửa (−2: mất `S.pool` và `S.snowT` khi bật GPU + tràn pool tuyết), 2 lỗi nhỏ (−0,5).
DIEM: 4.5/10

## Claude xử lý (cả 5 lỗi là lỗi thật)

| Lỗi | Sửa |
|---|---|
| 1 Nghiêm trọng: quạt nắng kéo giãn thành sọc dọc (390×844) | `v81lSun`: phóng **bội nguyên** ≥ 2, giữ tỉ lệ 160:120 theo cạnh nhỏ → chấm Bayer vuông, khớp lưới điểm ảnh |
| 2 Bật GPU mất vũng sáng đèn đường | vũng sáng vẽ ở mọi chế độ (lớp canvas được GPU chép lên) |
| 3 Bật GPU mất tuyết đọng; tuyết nằm vượt trần pool | tuyết đọng vẽ cả khi GPU; trần tuyết/lá tính cả hạt đang nằm; rời mùa → hạt nằm tan nhanh ×4 |
| 4 Giọt bắn 1 px khó thấy | giọt bắn 2×2. Vòng tròn trắng lớn ngoài biển là của lớp biển cũ (v55s/v70f), không thuộc v81l — giữ nguyên |
| 5 Bậc Mượt không có vũng đèn | Mượt có vũng sáng (tối đa 16 đèn) |
