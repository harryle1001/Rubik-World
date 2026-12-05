# v81c · phonecheck trước / sau (2026-12-05)

`PC_AT=2026-12-04T10:00:00+07:00 node tools/build/phonecheck.js <url>` — 10:00 nắng, chạy xen kẽ 2 lượt:
trước = main bfedf1b (cổng 8770), sau = nhánh v81c-nhan-vat (cổng 8771). FPS dạng đứng / đi.

| Màn hình | Trước lượt 1 | Sau lượt 1 | Trước lượt 2 | Sau lượt 2 |
|---|---|---|---|---|
| Điện thoại dọc 390×844 | 60 / 60 | 57 / 60 | 57 / 59 | 60 / 59 |
| Điện thoại ngang 844×390 | 60 / 60 | 60 / 59 | 60 / 58 | 60 / 59 |
| Máy tính 1440×900 (headless, không GPU) | 35 / 36 | 31 / 31 | 33 / 32 | 45 / 41 |

- Điện thoại dọc: không tụt (chênh ≤ 3 fps theo cả hai chiều = nhiễu đo). Yêu cầu "không tụt quá 5 fps": đạt.
- Máy tính dao động 31–45 ở cả hai bản do máy đang chạy song song nhiều phiên game; chỉ dùng để so cùng lượt.
- Cả 12 lần chạy: 0 lỗi console, 0 nút nhỏ, 0 chữ nhỏ, nhân vật đi được 282–415 px.
- Ghép tấm nhân vật: ~1,3 ms/nhân vật, một lần (27 nhân vật = 33 ms, ghép ngầm mỗi 1618 ms ≤ 6 tấm). Vẽ mỗi khung: 1 drawImage/người như v66c.

## Lượt r1 (sau khi sửa theo soát vòng 1, 2026-12-05)

| Màn hình | Trước (main) 1 | Sau (v81c) 1 | Trước 2 | Sau 2 |
|---|---|---|---|---|
| Điện thoại dọc 390×844 | 59 / 60 | 60 / 60 | 60 / 60 | 60 / 60 |
| Điện thoại ngang 844×390 | 60 / 60 | 60 / 60 | 60 / 60 | 60 / 60 |
| Máy tính 1440×900 (headless) | 50 / 45 | 47 / 43 | 50 / 46 | 48 / 48 |

0 lỗi console, 0 nút nhỏ, 0 chữ nhỏ ở cả 12 lần chạy. Điện thoại dọc không tụt.

## Lượt r2 (sau sửa vòng 2: bỏ phóng v53v, thầy cô v81c)

| Màn hình | Trước (main) 1 | Sau (v81c) 1 | Trước 2 | Sau 2 |
|---|---|---|---|---|
| Điện thoại dọc 390×844 | 60 / 52 | 60 / 60 | 60 / 59 | 60 / 56 |
| Điện thoại ngang 844×390 | 60 / 60 | 60 / 60 | 60 / 60 | 60 / 60 |
| Máy tính 1440×900 (headless) | 48 / 54 | 48 / 47 | 50 / 49 | 51 / 46 |

0 lỗi console, 0 nút nhỏ, 0 chữ nhỏ ở cả 12 lần chạy. Điện thoại dọc không tụt (chênh nằm trong nhiễu đo, cả hai chiều).
