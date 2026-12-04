# v80 · Một nét vẽ cho cả thế giới

Mục tiêu: mọi khu trên đảo (cỏ, đất, cát, đường, đá, nước, tuyết, cây cối, đồ vật) nhìn như do **một người vẽ**.
Trước v80 mỗi chỗ một nguồn: cỏ ô cờ xanh của v46, cỏ vàng úa trong nền khu cũ (map.js), cát trắng phẳng, mẫu lát của v65b,
ảnh CC0 (Ninja Adventure, Tiny Swords) của v78w-deco, cây tròn vẽ bằng vòng tròn… → chỗ đậm chỗ nhạt, chỗ phẳng chỗ có hoa văn.

## Quy tắc vẽ

| Mục | Quy tắc |
|---|---|
| Bảng màu | **Đúng 32 màu** (bên dưới). Tươi, dịu, không màu gắt. Không dùng màu ngoài bảng. |
| Viền | 1px tối **cùng tông** với khối (cỏ → xanh đậm `#2c5e3b`, gỗ/đất/cát → nâu `#5a3b2e`, đá/tuyết → `#4a5066`, nước → `#1f4f8f`, đỏ/hồng/tím → `#6b2f4a`). Màu tối nhất của dải dùng `#1f2433`. |
| Ánh sáng | Nắng chiếu từ **trên-trái**: mép trên-trái sáng hơn, dưới-phải tối hơn; chuyển bậc bằng chấm Bayer 4×4 (không tô dải mượt). |
| Góc nhìn | Từ trên xuống 3/4: thấy mặt trên + mặt trước của vật. |
| Lưới | Ô nền 32×32, nối liền 4 phía (nhiễu lặp chu kỳ 32). Đồ vật căn theo lưới 16px. |
| Bóng | Bóng đổ dưới vật: elip `rgba(31,36,51,.2)` (màu mực, trong suốt) — chỉ thứ không thuộc bảng màu. |

## 32 màu

| Nhóm | Màu (tối → sáng) |
|---|---|
| Mực | `#1f2433` |
| Cỏ | `#2c5e3b` `#3e8045` `#5aa24d` `#7fc25c` `#b4e07a` |
| Cỏ úa (thu) | `#7d8a3a` `#a8a64a` |
| Đất / gỗ | `#5a3b2e` `#84553a` `#b07a4c` `#d3a46a` |
| Cát | `#e6c98a` `#f2dfac` `#fbf1d3` |
| Đá | `#4a5066` `#6e7690` `#9aa2b8` `#c8cedd` |
| Tuyết | `#e4ecf4` `#ffffff` |
| Nước | `#1f4f8f` `#2f74c0` `#4aa3e0` `#8fd3f4` |
| Lá thu / nắng | `#c75b2c` `#e8913a` `#f4c04e` |
| Điểm nhấn | đỏ `#d8483e` · hồng `#ff9fc0` · tím `#8b5fc0` · mận `#6b2f4a` |

Dải màu chất liệu (ô 0 = viền, **đậm** = màu nền chính):
cỏ `g0 g1 **g2** g3 g4` · cỏ thu `g0 o1 **o2** a2 s2` · đất `e0 e1 **e2** e3` · cát `e2 s1 **s2** s3` · đá `t0 t1 **t2** t3` ·
gỗ `e0 e1 **e2** e3` · tuyết `t2 t3 **n2** n3` · nước `w0 w1 **w2** w3`.

## Ảnh atlas — `assets/art-v80/`

Sinh bằng code, không dùng ảnh có bản quyền, không cần AI ngoài: `node tools/art/v80-gen.js` (hạt giống cố định → chạy lại ra đúng ảnh cũ;
tự kiểm mọi điểm ảnh thuộc 32 màu; tự ghi bảng toạ độ vào `js/ext/v80a-art.js`).

- `atlas.png` (512×416): ô nền cỏ, cỏ thu, đất, cát, đường đá, sàn gỗ, tuyết (mỗi loại 4 biến thể) · nước 4 khung × 4 biến thể ·
  ô chuyển tiếp cỏ↔đất / cát / nước / đường đá (4 cạnh + 4 góc ngoài + 4 góc trong) · cây tròn (2 cỡ), thông, cây ăn quả, bụi, bụi quả,
  cỏ (đều có 4 mùa), 8 hoa, đá, sỏi, gốc cây, nấm, hàng rào (thanh + cọc), ghế dài, đèn đường.
- `atlas.json`: toạ độ từng ô / sprite + bảng màu + dải màu.
- `preview.png`: atlas phóng ×2 + một cảnh mẫu ghép từ ô nền, ô chuyển tiếp và đồ vật.

## Trong game — `js/ext/v80a-art.js`

Thế giới mở không dựng theo lưới ô (đường cong, khu hình chữ nhật, vòng tròn), nên v80a **không** đặt lại từng ô 32×32 lên bản đồ.
Thay vào đó, mỗi ô nền đảo đã nướng sẵn (`v46Paint`, sau khi mọi lớp cũ vẽ xong) được đổi màu đúng một lần:

1. Mỗi điểm ảnh được xếp vào chất liệu theo màu: cỏ · đất · cát · đá · tuyết · nước · khác.
   Nước chỉ tính ở biển + các khu có hồ (giống mặt nạ nước của v78w); tuyết chỉ tính vào mùa đông.
2. Điểm ảnh chất liệu lấy màu từ ô 32×32 tương ứng của atlas theo **toạ độ thế giới** (4 biến thể chọn theo băm ô) → cùng hoa văn ở mọi khu.
   Sáng/tối gần với nền chính của ô → coi là nền (cỏ ô cờ cũ, cỏ vàng úa cũ, cỏ xanh v46 đều thành một màu cỏ);
   lệch nhiều (bóng, mép, vật tối) → lùi/tiến bậc trong cùng dải màu.
3. Giáp hai chất liệu → viền tối 1px ở phía chất liệu "nằm trên" (cỏ > tuyết > đất > cát > đá > nước): mép cỏ, mép đường, bờ biển đồng loạt.
   Đây là bản "tự động" của ô chuyển tiếp trong atlas (ô chuyển tiếp dùng cho phòng / bản đồ dựng theo lưới sau này).
4. "Khác" (mái nhà, sân bóng, biển hiệu…) → màu gần nhất trong 32 màu (không thêm hoa văn).
5. Cây, thông, bụi, hoa, cỏ, đèn đường (v46) và cây ăn quả, bụi quả, đá, gốc cây, cỏ, hoa, sỏi, nấm (v78w-deco, trước là ảnh CC0)
   được vẽ lại bằng sprite atlas theo mùa **sau** bước đổi màu. Lều trại tự vẽ của v78w-deco giữ nguyên hình, đổi màu chung.
6. Chữ trên cổng trường được giữ nguyên (không đổi màu).

Hiệu năng: chỉ chạy lúc nướng ô nền (ô đã có cache thì không tốn gì mỗi khung). Ô mới được đổi màu từng dải 64 hàng,
tối đa ~5 ms mỗi khung; trong lúc chờ, ảnh toàn cảnh lót bên dưới như cũ. Ảnh toàn cảnh / bản đồ nhỏ / ô nền góc nhìn thứ 3 (v60t)
được đổi màu cùng lúc với lúc chúng được nướng. Atlas không tải được → giữ nguyên cách vẽ cũ. Tắt thử: `?nov80a`.

Không đụng: toà nhà và nội dung động trong khu (cache khu V46ZC, người, xe), lớp GPU v78w (vẫn nhận nước theo màu xanh → gợn sóng chạy như cũ).

## Kiểm tra

- `node tools/art/v80-shots.js <thư-mục>` — chụp 8 điểm cố định (10:00, nắng): trường, hồ, trang trại, bờ biển, bãi cỏ, cánh đồng hoa, ao, phố.
- Trước / sau: `docs/art-v80/before/`, `docs/art-v80/after/`, so sánh `docs/art-v80/review.png` (vòng đỏ đánh số = chỗ thay đổi).
