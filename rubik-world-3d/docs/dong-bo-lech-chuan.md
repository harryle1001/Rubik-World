# Danh sách lệch chuẩn toàn game (phiên E "Đồng bộ & độ nét", 04/12/2026)

Soát theo `docs/world-standard.md` + `standard.js` + `sample/palette.js`. Cột "Ai sửa": E = đã sửa trong phiên này; A/B/C/D = đã gửi yêu cầu qua `Rubik-World-3h/yeu-cau-<mã>.md`.

## 1. Độ nét / "rằn rằn"
| # | Lệch | Chỗ | Ai sửa |
|---|---|---|---|
| 1 | Điện thoại mức 1–3 + chế độ Mượt tắt MSAA, không còn khử răng cưa nào, lại làm nét tới 0,62 → mép mái/lan can nhấp nháy | `post.js` | **E**: FXAA rút gọn khi MSAA tắt, bỏ làm nét lúc đó |
| 2 | Vân cọ toon `fine` (ô 15 cm, kéo dãn dọc ×2) không mờ theo khoảng cách → sọc ngang/moiré trên tường, mái, sân ở xa | `style.js` | **E**: mờ theo cỡ điểm ảnh (`fwidth`) |
| 3 | Viền "vỏ ngược" tự làm dày cố định 2,2 cm, không gắn cờ outline → ở xa < 1 px, nhấp nháy | `zone-school.js:42`, `sample/gate.js:11`, `sample/plaza.js:235` | **E** (chung): `perf.js` tự nhận và ẩn > 34 m; nên đổi sang `addOutline` (C) |
| 4 | Khung bóng mặt trời bám người chơi liên tục → mép bóng "bơi" theo từng bước | `sky.js:230` | **E**: `perf.js` làm tròn tâm khung bóng theo lưới texel |
| 5 | Atlas tranh tắt mipmap | `academy/paintings.js:352` | D |

## 2. Màu (ngoài bảng PAL, khoảng cách RGB > 40 tới màu PAL gần nhất)
Đếm bằng `node <scratch>/palaudit.mjs client/js/island`. Phần lớn là **ngoại lệ có chủ đích** (ánh phép, quần áo NPC, sinh vật biển, bầu trời) — giữ. Lệch cần sửa:
| # | Lệch | Chỗ | Ai sửa |
|---|---|---|---|
| 6 | Khối Rubik màn mở đầu dùng màu Rubik quốc tế (#c41e3a #ff8c00 #ffd500 #009e60 #0051ba) ≠ `PAL.rubik*` của tượng quảng trường | `intro.js` | A |
| 7 | Vật nhặt là emoji (mỗi hệ điều hành vẽ một kiểu, không viền, không cùng ánh sáng toon) | `economy/pickups.js`, `backpack.js` | **E**: model 3D toon `economy/loot-art.js` + biểu tượng chụp từ model |
| 8 | Khu Đông / Bắc / resort dùng nhiều màu kẹo bão hoà > 0,62 (b07ad8, 3d7bff, ff7a6a…) cho tường/mái | `zone-east.js`, `zone-north.js`, `rooms/resort.js` | B/C (đề nghị `shade(PAL…)`) |

## 3. Đồ đường phố (một kiểu cho cả đảo)
| # | Lệch | Chỗ | Đề nghị |
|---|---|---|---|
| 9 | 3 kiểu cột đèn ngoài trời: `prop_lamppost` (Kenney, terrain/alley), `prop_streetlight` (City Kit, regions), đèn lồng sắt cổng trường (gate.js), đèn đồng cầu (links.js) | terrain.js, regions/build.js, sample/gate.js, links.js | Chuẩn = đèn sắt `iron` + chụp `brass` + `lampGlow` như cổng trường; vùng mới (regions) bỏ `prop_streetlight` → B |
| 10 | 3 kiểu ghế: `prop_bench`, `prop_bench_park` (City Kit, khác bảng màu atlas), ghế đá quảng trường | terrain.js, regions/build.js, sample/plaza.js | Ngoài trời: `prop_bench` (gỗ) + ghế đá ở quảng trường; bỏ `prop_bench_park` → B |
| 11 | Biển chỉ đường: đã 1 kiểu (`waymarks.js`, gỗ `wood/woodD` + mũ `brass`) | — | Đạt |
| 12 | Cầu bộ hành/bậc đá: 1 kiểu (`links.js`) | — | Đạt |

## 4. Số đo
| # | Lệch | Chỗ | Ghi chú |
|---|---|---|---|
| 13 | Vật nhặt trước là sprite 0,72 m nổi 0,62 m, không theo tỉ lệ vật thật | pickups.js | **E**: model ~0,42 m × √φ, đáy cách đất 0,24 m |
