# Nâng cấp kiến trúc Học viện Pha Lê + Phố Phép Thuật (nhánh `claude/up-arch-academy`)

Thiết kế nguyên bản (4 nhà Tứ Linh Long · Lân · Quy · Phụng, kiến trúc đá Gothic Việt hoá) — không dùng tên/hình của tác phẩm có bản quyền.
Ảnh: `docs/shots/arch-academy/truoc/` · `docs/shots/arch-academy/sau/` (máy tính 1280×720, `-dt` = điện thoại 390×844).
Chụp lại: `PORT=3400 node server/index.js &` rồi `node tools/arch-shot.mjs <thư-mục> [--mobile] [--views=tools/arch-views.json]`
(hỗ trợ góc ngoài trời toạ độ đảo, góc trong lâu đài theo tầng, góc trong cửa hiệu).

## Hiện trạng trước khi làm (đã có sẵn, giữ nguyên)
Lâu đài 233 × 144 m, 8 tháp phụ + tháp thiên văn 89 m, tường thành, cầu kéo + cổng sắt, cầu có mái 89 m, 3 sân, nhà kính vòm, Đại sảnh phép
cao 210 m (cửa sổ hoa hồng, 144 nến bay, 4 cờ nhà), nội thất 7 tầng (giếng cầu thang xoay, thư viện 2 tầng, phòng tranh, 4 phòng nhà, 3 lối
bí mật), 2 Phố Phép Thuật (21 tiệm, chỉ mở bảng hàng ngoài cửa), Làng Phù Thuỷ Nhỏ. → Đợt này lấp các chỗ còn thiếu trong yêu cầu.

## Đã làm (mỗi khu 1 commit)

| # | Khu | Nội dung | File |
|---|---|---|---|
| 1 | **Nội thất v3** | **Nhà Ăn Tứ Linh** (tầng 0, thay Phòng Truyền Thống): 4 bàn dài theo màu nhà + ghế băng, bàn giáo viên trên bục, 4 cờ nhà, 2 lò sưởi, đồ ăn KayKit, **89 nến bay** nhấp nhô (điện thoại 55) · **Phòng Thư Cú** (tầng 3): giàn đậu 3 tầng, 13 cú CC0 quay đầu, bàn viết thư, hộp thư 4 nhà, cửa sổ tròn · **Lớp Thảo Dược** (tầng 2): 9 bàn trồng cây, kệ chum hạt giống, giàn treo dương xỉ, bể nước, bảng · **Lớp Thiên Văn** trong nhà (phòng Thiên Văn tầng 3) | `interior/plan.js`, `interior/furnish.js`, `interior/v3.js` |
| 1b | **Học tập trong phòng** | **Bục bài giảng** ở 7 phòng (Ánh Sáng, Hình Học, Sinh Vật, Pha Chế, Thảo Dược, Thiên Văn, Thư Viện–Sử Việt): đọc 1 điều thú vị → 3 câu hỏi qua `learn.js` (thích ứng theo lớp, ôn ngắt quãng), đúng ≥ 2/3 → +5 🪙 (1 lần/phòng/ngày). +30 câu mới gắn tag `anhsang · hinh · sinhvat · chat · sao` (thêm cuối mảng, không đổi id câu cũ). Lớp Thảo Dược / Thiên Văn trong nhà mở luôn mini game `cls-herb` / `cls-astro` | `interior/v3.js`, `learn.js`, `academy/index.js` |
| 2 | **Cửa hiệu vào được** | Cả 21 tiệm của 2 phố: đứng trước cửa → "🚪 Vào trong …" → phòng 13 × 8 × 5 m (13/8 ≈ φ) theo 17 chủ đề (đũa, kẹo, sách, sách cũ, cú & thú cưng, chổi, áo choàng, trà, bản đồ, đồng hồ, pháo hoa, nhạc cụ, ngân hàng, thảo dược, đồ chơi, kính thiên văn, màu vẽ): kệ 3 tường **chất đầy 200–400 món** (1 InstancedMesh tô màu), đồ chủ lực model CC0, quầy + chủ tiệm (chạm → bảng hàng/hoạt động cũ), biển tên, đèn lồng, thảm, cửa sổ sáng. Dựng khi vào, dỡ khi ra | `shop-rooms.js` (+ đăng ký cửa ở `alley.js`, `pho2.js`) |
| 3 | **Ngoại thất v3** | Trụ chống 2 tầng (13 + 6 m) cách 21 m xen giữa máng xối rồng trên mặt tiền, mặt sau, mặt tây; mỗi trụ đội tháp nhọn bát giác + 4 chóp con + nụ đồng (vượt mái 6,5 m); 2 gờ đá ngang (8 m, 16 m) chạy suốt 3 mặt, ngắt ở cổng. Mặt đông để trống (sát Phố Phép Thuật) | `facade.js` |

## Tài nguyên CC0
Không cần tải thêm: dùng kho sẵn có `client/assets/models/kit/` (Kenney Furniture/Food, KayKit Dungeon, Quaternius) và `models/alley/`
(Kenney Fantasy Town 2.0, cú/chổi/mũ OpenGameArt CC0) — nguồn đã ghi trong `client/assets/CREDITS.txt`. Phần không có model (khung phòng
tiệm, kệ, hàng hoá nhỏ, trụ chống, nến bay, bục giảng) dựng bằng khối gộp/instancing.

## Hiệu năng (SwiftShader, so tương đối)
- Phòng mới: Nhà Ăn ~109 draw call · Thư Cú ~87 · Thảo Dược ~96 · trong tiệm 28–64 (≤ 90k tam giác) — đều < 150 / 300k.
- Ngoại thất: +2 draw call, ≈ 6k tam giác. Nến bay/cú: 3 draw call, chỉ cập nhật khi đang ở đúng tầng.
- Vật liệu toon theo `docs/world-standard.md`; nội thất & tiệm chỉ vẽ khi ở trong (không gian phép cao 1597 m / 987 m, ngoài tầm cắt 296 m).
- Bảng đo đầy đủ trước/sau: mục "Số đo" bên dưới.

## Số đo (draw call / nghìn tam giác, SwiftShader; ngoài trời dao động ±20 theo lúc tải)

| Góc | Trước | Sau (máy tính) | Sau (điện thoại) |
|---|---|---|---|
| `ngoai-mat-tien` | 119 / 161k | 121 / 164k | 118 / 166k |
| `ngoai-tren-cao` | 116 / 152k | 120 / 158k | 134 / 180k |
| `ngoai-cong` | 153 / 451k | 180 / 477k | 182 / 295k |
| `san-trong` | 248 / 543k | 247 / 545k | 201 / 415k |
| `dai-sanh` | 245 / 371k | 224 / 357k | 222 / 357k |
| `pho-phep` | 200 / 608k | 195 / 602k | 176 / 576k |
| `trong-sanh-don` | 97 / 185k | 124 / 215k | 86 / 166k |
| `trong-hanh-lang` | 110 / 193k | 110 / 203k | 100 / 193k |
| `trong-gieng` | 95 / 160k | 109 / 179k | 99 / 180k |
| `trong-thu-vien` | 78 / 166k | 86 / 181k | 86 / 190k |
| `trong-lop-anh-sang` | 85 / 158k | 94 / 172k | 83 / 170k |
| `trong-nha-long` | 53 / 67k | 50 / 63k | 47 / 59k |
| `trong-bep` | 71 / 113k | 80 / 136k | 83 / 138k |
| `trong-nha-an` | — (phòng mới) | 88 / 158k | 77 / 146k |
| `trong-thu-cu` | — (phòng mới) | 67 / 114k | 66 / 114k |
| `trong-lop-thao-duoc` | — (phòng mới) | 96 / 158k | 92 / 172k |
| `tiem-dua` | — (phòng mới) | 58 / 80k | 38 / 56k |
| `tiem-banh-keo` | — (phòng mới) | 62 / 79k | 40 / 54k |

Lỗi console khi chụp: 0 (máy tính và điện thoại).

## Kiểm thử sau khi ghép nhánh chính (2/12/2026)
**perf-gpu** (điện thoại 390×844, 4 hướng; trước = nhánh chính gốc, sau = nhánh này; `docs/perf/gpu/arch-academy-sau.json`):

| Điểm | Draw call max (trước → sau) | TB | Tam giác max | GPU MB |
|---|---|---|---|---|
| hv-san | 221 → 223 | 190 → 191 | 558k → 561k | 183 → 179 |
| hv-dai-sanh | 178 → 180 | 160 → 162 | 436k → 438k | 168 → 177 |
| hv-noi-that | 126 → 140 | 119 → 123 | 165k → 188k | 184 → 180 |
| pho-phep-thuat | 177 → 176 | 157 → 157 | 438k → 440k | 184 → 181 |

Nội thất vẫn ≤ 150. Sân / Đại sảnh / Phố vượt 150 **từ trước** (chỉ +2 do trụ chống) → việc của `up-smooth`.

**collide-test**: 39/40 (ca trượt: thùng rác sân trường `school-kit-prop_bin`, không liên quan Học viện).
**full-playtest --size=desk**: 25/29. Đỏ: `academy` (chân cầu thang đá ở Sảnh Đón — đỏ từ trước, `up-fix` đang sửa), `destiny`, `lighthouse`
(đỏ từ trước theo HANDOFF), `broom` (chỉ khi chạy song song collide-test; chạy riêng 2/2 đạt, nhánh chính gốc cũng đạt).

## Va chạm
Nội thất: đồ kit được `collide.js` tự quét như cũ · trong tiệm: kẹp người chơi trong lòng phòng trước quầy (phòng xoay theo mặt tiền) ·
chân trụ chống ngoài lâu đài → `ctx.boxes`.

## Còn lại / gợi ý đợt sau
- Trần nội thất vẫn phẳng 8 m (chỉ Đại sảnh ngoài có vòm 210 m) — có thể thêm sườn vòm cho Thư viện/Nhà Ăn.
- Làng Học Viện (village.js) chưa đụng tới đợt này.
- Draw call sân trong/Đại sảnh ngoài trời vẫn ~200–250 (có từ trước) — thuộc phần `up-smooth`.
