# v81c · Nhân vật vẽ lại theo nét v80

Mục tiêu: người chơi, học sinh, thầy cô, NPC cùng một nét với cảnh quan v80 (`docs/art-v80.md`):
32 màu, viền tối 1px cùng tông, nắng trên-trái, chuyển bậc bằng chấm Bayer 4×4, bóng elip mực.
Trước v81c nhân vật (v66c) chỉ nhìn ngang trái/phải, lưới ½ px mịn hơn nền, màu tự do ngoài bảng.

## Hướng vẽ: chọn concept A1a

Concept (Nano Banana Pro, chỉ tham khảo): `antigravity-viec/ket-qua/20261205-034404-…/A-nhan-vat/` — A1a (đầu to 1:φ), A1b (tỉ lệ cân hơn), A2 (8 NPC), A3 (biểu cảm).
Chọn **A1a** vì: (1) học sinh nhỏ tuổi, đầu to dễ thương và mặt/biểu cảm đọc được ở màn 390 px, A1b mặt quá nhỏ; (2) tỉ lệ đầu 13 : thân 21
đúng φ; (3) cùng khung 24×40 và vị trí đầu với nhân vật cũ nên mũ, đồ cầm tay, trang phục tủ đồ (vẽ đè theo toạ độ cũ) vẫn khớp.
Lấy thêm từ A1b/A2: sải chân rõ khi đi ngang, quần short + chân trần, áo dài, khăn quàng đỏ, cặp to nhìn từ lưng.
Không lấy ảnh nào vào game: mọi điểm ảnh do `tools/art/v81c-gen.js` vẽ.

## Quy tắc vẽ

| Mục | Quy tắc |
|---|---|
| Mật độ | 1 điểm ảnh sprite = 1 đơn vị thế giới (giống atlas v80, ô nền 32×32). |
| Ô hình | 24×40, gốc ở chân (cột 12, hàng 38). Toạ độ trong spec: x từ −12, y âm là lên trên. |
| Tỉ lệ φ | Cao 34 = đầu **13** + thân **21** (Fibonacci 13·21·34); thân 21 = áo **13** + chân **8**. Đầu rộng 13, áo rộng 11. |
| Bảng màu | Chỉ 32 màu v80. Bóng chân `rgba(31,36,51,.2)` là thứ duy nhất ngoài bảng. |
| Viền | Viền ngoài 1px = màu tối nhất của dải bộ phận (da → nâu `#5a3b2e`, tóc đen → mực, áo xanh → `#1f4f8f`…). |
| Ánh sáng | Mỗi mảng: mép trên/trái sáng 1 bậc, mép dưới/phải tối 1 bậc; dải thứ 2 từ mép chấm Bayer. Hướng phải là ảnh lật của hướng trái nhưng **tô sáng sau khi lật** → nắng vẫn từ trên-trái. |
| Hướng | 4 hướng: xuống (mặt trước), lên (lưng), trái, phải. |
| Khung | Đứng · thở (nửa trên hạ 1px) · đi 4 khung (chạm A, lướt, chạm B, lướt; khung lướt nhấc nửa trên 1px) · nhảy (Space v79k): giơ hai tay. |

## Ghép theo bộ phận (NPC không trùng nhau)

Atlas chứa từng **lớp** riêng, mỗi lớp tô bằng "màu giữ chỗ" theo vai trò; trong game thay bằng dải màu thật (bảng tra, 1 lần/nhân vật):

| Vai trò | Màu giữ chỗ (viền→sáng) | Dải thật |
|---|---|---|
| Da | e0 e1 e2 e3 | 5 tông: trắng, sáng, ngăm, nâu, sẫm |
| Tóc | t0 t1 t2 t3 | 16 dải chung (đen, nâu, vàng, cam, đỏ, hồng, tím, xanh, xám, trắng…) |
| Áo | g0 g1 g2 g3 | 16 dải chung |
| Quần/váy | w0 w1 w2 w3 | 16 dải chung |
| Cặp | a0 a1 a2 s3 | 16 dải chung |
| Giày | o1 o2 g4 s2 | đen, nâu, trắng, đỏ |
| Cố định | mực, trắng, mận, đỏ, hồng | mắt, tất, miệng, khăn quàng, má |

Lớp: bóng · tóc sau · chân (quần / váy) · thân (sơ mi trường có cổ+cúc+túi / áo phông / áo dài) · khăn quàng đỏ · cặp ·
mặt (5 biểu cảm) · tóc trước · kính. 9 kiểu tóc (trùng tên với tủ đồ người chơi): ngắn, rẽ ngôi, dựng, dài, bob, đuôi ngựa, búi, hai bím, xoăn bồng.

Màu trong game (áo/quần/tóc của từng nhân vật, đội bóng…) → dải gần nhất. Kiểu tóc, kiểu áo, màu giày, tông da của NPC chọn theo
băm tên (cố định mỗi lần chơi). Người chơi giữ đúng kiểu tóc/màu da đã chọn trong tủ đồ.

## Biểu cảm

| Biểu cảm | Khi nào |
|---|---|
| Bình thường | mặc định; chớp mắt 162 ms mỗi ~4,24 s (lệch pha theo người) |
| Vui | đang chơi, hát, trò chuyện, đá bóng, xoay Rubik, lễ hội, đang nhảy (cười hở răng) |
| Ngạc nhiên | bị điện giật / vừa ngã dậy (mắt tròn trắng, miệng "o") |
| Buồn ngủ | ban đêm (trước 5:30, sau 21:30), ngủ trưa |

Thở: chu kỳ 2618 ms. Đi: nhịp theo `a.walk` như cũ (1,75 bước/giây).

## Trong game — `js/ext/v81c-char.js`

- Thay đúng hàm `v66cSprite` (v66c vẫn lo vị trí, bơi, nằm; v75w đũa phép, v79k nhảy vẫn bọc ngoài). Mũ, đồ cầm tay, trang phục tủ đồ
  (`v66cExtras`, `drawStyle`) vẽ đè như cũ, lệch theo nhịp thở/bước; tóc tủ đồ do v81c vẽ (4 hướng) nên tắt phần tóc của `drawStyle`.
- Sau soát vòng 1 (`docs/art-v81c/REVIEW-r1.md`): trang phục tủ đồ cắt theo đúng thân (11px trước/lưng, 9px ngang), quay lưng vẽ mặt sau riêng,
  màu kéo về 32 màu; mũ lưỡi trai vẽ lại 1px 4 hướng; NPC đám đông tóc tối → xoay 13 dải tóc, học sinh màu cặp theo người;
  lưng: tóc dưới cặp; bím hai bên nằm sau thân; đi ngang sải ±4 (giày không dính).
- Hướng lên/xuống lấy theo chuyển động thật (người chơi: phím đang giữ).
- Vẽ sẵn: mỗi nhân vật 1 tấm 1:1 ghép lúc đầu; mỗi khung (hướng × dáng × biểu cảm) phóng ×4 vào canvas đệm, giữ tối đa 700.
  Mỗi khung trong vòng lặp chỉ còn 1 `drawImage`. Atlas không tải được → giữ hình v66c. Tắt thử: `?nov81c`.

## Sinh ảnh — `node tools/art/v81c-gen.js`

→ `assets/art-v81c/atlas.png` + `atlas.json` + `preview.png`, ghi bảng ô vào `js/ext/v81c-char.js`.
Hạt giống cố định, tự kiểm mọi điểm ảnh thuộc 32 màu (trừ bóng). Không dùng ảnh có bản quyền.

## Nhân vật chính theo ảnh Flow (06/12)

Ảnh mẫu: `antigravity-viec/ket-qua/20261206-120955-…-sheet-spri/` (S1 áo trắng, S1b vest xanh, S2 biểu cảm, S4 bảng màu). Tóc chốt **đen** cho cả 2 bộ.
- Đồng phục trường (`outfit:'school'`, bộ mặc định "Học sinh gương mẫu"): sơ mi trắng, quần **dnavy** (dải mới `ink ink w0 w1`, đậm hơn navy), giày trắng.
- Bộ vest tủ đồ (`outfit:'suit'`): thân mới `vest` trong atlas — vest dnavy tay dài, cổ chữ V trắng (n3/n2), cà vạt đỏ (r0 nút + r1 thân + r0 mũi), 2 khuy s1, ve áo tối;
  nhìn ngang: cổ trắng + cà vạt ở mép trước; lưng: khối vest trơn. Giày đen. Lớp vẽ đè cũ `#1d1d2b` của 'suit' bỏ (`v81cOwn` trả true).
- Preview hàng 6: áo trắng 4 hướng · vest 4 hướng · vest đi trái 4 khung · nhảy 2 bộ · vest đi lên · áo trắng đi phải.
- Chụp trong game: `URL=… PRESET=0 OUTFIT=suit node tools/art/v81c-shots.js <thư-mục>` (PLAYWRIGHT_BROWSERS_PATH=E:\ai-cache\ms-playwright).

## v81p · Nhân vật chính dùng thẳng nét Flow (06/12 chiều)

Người dùng thấy bản dựng bằng khuôn v81c "khác và xấu hơn" ảnh Flow → người chơi mặc 'school'/'suit' dùng khung lấy thẳng từ ảnh Flow.
- Ảnh Flow là pixel art phóng ~5,73 lần (đo bằng biên màu) → `tools/art/flow-cat.js` lấy mẫu giữa ô, bỏ nền/bóng/viền lem, đặt vào ô 24×40 (chân hàng 38, đầu giữa cột 12).
- `node tools/art/v81p-gen.js` → `assets/art-v81c/player.png` (+ preview), ghi bảng ô vào `/*V81P-MAP*/` của `js/ext/v81c-char.js`. Nguồn ở `tools/art/flow-nv/`.
- Vest: tóc nâu → dải tóc đen của S1. Hướng phải = lật hướng trái. Thở: nửa trên hạ 1px. Nhảy: khung S2 (áo trắng) / khung đứng nhấc 3px (vest).
- Chỉ người chơi; NPC và các trang phục khác vẫn là v81c. Tắt thử: `?nov81p`.
- Còn dở: sheet áo trắng (S1 JPEG) và biểu cảm S2 bị nhoè → làm lại trong Flow từ sheet vest (cùng mặt), rồi thay `flow-nv/S1-ao-trang.png`, `S2-bieu-cam.png` và chạy lại gen.
