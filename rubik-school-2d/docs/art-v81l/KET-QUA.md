# v81l · Kết quả đo và ảnh so sánh

Ảnh ghép **trước | sau** (cùng trang, tắt/bật lớp v81l): `so-sanh/<cảnh>-<bậc>-<máy>.jpg`.
Cảnh: `trua` 12:00 nắng hè · `hoanghon` 17:42 nắng hè · `dem` 21:30 hè (có 16 cửa sổ mẫu + 1 quầng phép qua API, giả lập phần v81b) ·
`mua` 16:40 mưa · `thu` 14:00 gió thu · `tuyet` 15:00 tuyết đông. Điểm chụp: phố nhà người chơi (đèn đường, nhà, đường đá).
Công cụ: `node tools/art/v81l-shots.js <thư-mục> both` rồi `bash tools/art/v81l-sheet.sh <thư-mục> docs/art-v81l/so-sanh`.

## FPS đứng yên (lượt r3, sau khi chỉnh màu theo concept; trung bình 2 lần đo xen kẽ trước/sau) — trước → sau (ms CPU của v81l mỗi khung)

Trước = cùng trang, tắt v81l (hạt cũ map.js quay lại). Lượt r1/r2 đo lúc máy chạy nhiều phiên cùng lúc nên nhiễu hơn (fps-r1*.json, fps-r2.json).

### Máy tính 1440×900 (RTX 4060 Ti, bỏ trần 60 fps)

| Cảnh | Mượt | Cân bằng | Đẹp | Đẹp + GPU |
|---|---|---|---|---|
| trua | 281.3 → 289.5 (0.01 ms) | 276.3 → 281.6 (0 ms) | 280.4 → 278.5 (0.01 ms) | 256.9 → 267.9 (0.01 ms) |
| hoanghon | 263.9 → 257.3 (0.03 ms) | 255.4 → 255 (0.03 ms) | 252.3 → 252.3 (0.04 ms) | 241 → 238.7 (0.02 ms) |
| dem | 247.9 → 247 (0.02 ms) | 242.7 → 237.6 (0.08 ms) | 240 → 233.7 (0.09 ms) | 226.8 → 226.3 (0.02 ms) |
| mua | 250.7 → 250.8 (0.03 ms) | 245.6 → 245.3 (0.07 ms) | 245.7 → 235 (0.08 ms) | 235.7 → 221.7 (0.12 ms) |
| thu | 254.1 → 253.5 (0.09 ms) | 259.1 → 252.3 (0.06 ms) | 256.9 → 241.6 (0.13 ms) | 245.4 → 217.8 (0.12 ms) |
| tuyet | 252.1 → 248.2 (0.04 ms) | 253.8 → 245.7 (0.09 ms) | 247.2 → 235.1 (0.16 ms) | 234.6 → 225.9 (0.14 ms) |

### Điện thoại 390×844, CPU ×4

| Cảnh | Mượt | Cân bằng | Đẹp |
|---|---|---|---|
| trua | 48.7 → 56.5 (0.07 ms) | 54.4 → 51.6 (0.09 ms) | 50.9 → 48.9 (0.06 ms) |
| hoanghon | 40.7 → 46.8 (0.15 ms) | 49.7 → 49.1 (0.19 ms) | 48.3 → 47.8 (0.13 ms) |
| dem | 40.6 → 44.8 (0.23 ms) | 47.3 → 46.1 (0.33 ms) | 45.7 → 47.3 (0.5 ms) |
| mua | 42.7 → 47.8 (0.11 ms) | 46.8 → 45.7 (0.37 ms) | 47.8 → 44.5 (0.44 ms) |
| thu | 42.9 → 47.1 (0.31 ms) | 47 → 42.8 (0.37 ms) | 46.5 → 47.2 (0.58 ms) |
| tuyet | 49.1 → 45.5 (0.31 ms) | 47.1 → 47.2 (0.51 ms) | 47.8 → 44.2 (0.82 ms) |

## Đối chiếu yêu cầu

| Yêu cầu | Kết quả |
|---|---|
| Đẹp ≥ 45 fps máy tính thật | thấp nhất 217,8 fps (thu, Đẹp + GPU) — **đạt** |
| Mượt trên điện thoại tụt ≤ 5 fps | 6 cảnh: +7,8 / +6,1 / +4,2 / +5,1 / +4,2 / −3,6 fps (tụt nhiều nhất 3,6, cảnh tuyết) — **đạt**; phonecheck 390×844: 60 → 60 |
| 0 lỗi console | 0 lỗi ở cả máy tính và điện thoại, mọi lượt — **đạt** |
| Màu theo bảng 32 màu, không bẩn | hạt/quầng lấy màu từ bảng; LUT GPU kéo về bảng; canvas dùng multiply (không phủ mờ) |

Số đầy đủ: `fps-r3.json` (r3), `fps-r1.json`, `fps-r1-dem-mua-thu-tuyet.json` (r1, lượt soát vòng 1), `fps-r2.json` (r2). Nhật ký: `logs/`.
Ảnh thô PNG (≈ 22 MB mỗi lượt) không đưa vào repo.
