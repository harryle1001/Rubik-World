# v81l · Soát vòng 2 (Antigravity opus-high chơi thật + Claude chấm độc lập)

Kết luận: **ĐẠT** — Antigravity 9,5/10 · Claude (cham-diem.mjs, đọc code) 9,5/10. Mục 2–7: **51/52**.
Gốc: `antigravity-viec/ket-qua/20261205-080600-…/` (BAO-CAO-vong2.md, CLAUDE-CHAM-vong2.md, truoc-sau-v2.png).

### TÓM TẮT
- Kiểm vòng 2 (`d67447c`) trên `390×844`, `844×390`, `1440×900` (RTX 4060 Ti), 3 khu (Phố, Bờ biển, Khu game/cỏ), so `?nov81l` & C1–C6.
- 0 lỗi console/pageerror, 0 tràn ngang; chạm kéo & chuyển giờ `1040→1290` mượt.
- **5/5 lỗi vòng 1 đạt**; không lỗi mới. Mục 2–7: **51/52** · **DIEM: 9.5/10 — Đạt**.

### Kiểm 5 lỗi vòng 1
| # | Kết quả | Bằng chứng (`truoc-sau-v2.png`) |
|---|---|---|
| 1 | **Đạt** | `S.sun` phóng bội nguyên (`sc=2` ĐT, `4` PC), Bayer vuông, hết sọc 390×844. |
| 2 | **Đạt** | `dep-gpu` `1290` hiện đủ `S.pool` dưới đèn đường + quầng cửa sổ. |
| 3 | **Đạt** | `S.snowT` hiện cả khi GPU; tuyết `210`, bão tuyết `300/300`; sang Thu tụt `169→61` (2 s). |
| 4 | **Đạt** | Giọt bắn `2×2` (`splat=78`); vòng tròn lớn biển là lớp biển cũ (`?nov81l` đã có). |
| 5 | **Đạt** | Bậc Mượt (`q=0`, `1290`) vẽ `S.pool` dưới chân đèn (tối đa 16). |

### Mục 2–7 (`rubik2d-v81-quy-trinh.md`)
| Mục | Điểm | Lý do |
|---|---|---|
| 2. Khối & ánh sáng | 9.5/10 | `truoc-sau-v2.png` (−0,5): `S.pool` thiếu lõi sáng đậm như C3. |
| 3. Nét cảnh quan v80 | 9.5/10 | `truoc-sau-v2.png` (−0,5): gợn `v81l` ngoài biển nằm lẫn vòng tròn cũ `v55s/v70f`. |
| 4. Rõ trên 390 px | 10/10 | Rõ nhà, đường, chữ, ánh sáng; hết sọc che màn. |
| 5. Sinh động, mượt | 10/10 | Ngày→đêm mượt; tuyết đúng trần, tan 4× khi rời Đông. |
| 6. Đa dạng | 6/6 | Đủ 4 mùa LUT, lá 4 khung, tuyết 4 mức, đèn chập chờn 6%. |
| 7. Tỉ lệ φ | 6/6 | `162/262/424/686 ms`, `S.sun` chuẩn 160:120. |

### FPS (`?nov81l` → `v81l`, Phố đêm mưa)
- **PC 1440×900**: Mượt `217.3→234.2` (`0.08 ms`) · Cân bằng `226.7→221.9` (`0.12 ms`) · Đẹp Canvas `200.1→193.7` (`0.14 ms`) · Đẹp GPU `180.0→157.8 fps` (`0.12 ms`, ≥ 45 fps).
- **ĐT 390×844 (CPU ×4)**: Mượt `17.9→26.5` (`+8.6`, `0.47 ms`) · Cân bằng `27.4→30.4` (`+3.0`, `0.50 ms`) · Đẹp `34.8→32.8 fps` (`−2.0`, tụt ≤ 5 fps, `0.59 ms`).

Lý do điểm: 5/5 lỗi vòng 1 đạt, 0 lỗi nghiêm trọng/nên sửa, còn 2 điểm nhỏ (−0,5: vòng biển cũ lẫn ngoài lớp `v81l` và `S.pool` hơi dịu).
DIEM: 9.5/10

### Claude chấm độc lập — 3 điểm nhỏ, đã sửa sau vòng 2
| Điểm nhỏ | Sửa |
|---|---|
| Ghi chú cũ "khi không có GPU" sai sau khi sửa | sửa ghi chú |
| Bật GPU có 2 lớp tuyết đọng chồng (v78w + v81l) | `v78wEnv`: đặt `V78W.snow = 0` khi v81l vẽ tuyết đọng → chỉ 1 lớp chấm Bayer |
| Góc nắng lệch lưới khi DPR lẻ | `v81lSun` vẽ theo điểm ảnh thiết bị (`setTransform(1,…)`, bội nguyên theo `cvs.width/height`) |
| Vòng tròn lớn ngoài biển khi mưa | thuộc lớp biển cũ v55s/v70f, ngoài phạm vi v81l — giữ nguyên |
