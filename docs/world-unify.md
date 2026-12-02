# Đồng bộ toàn thế giới — một hòn đảo liền mạch

Nhánh `claude/up-unify` · chuẩn chung: [`docs/world-standard.md`](world-standard.md) (đã đẩy lên nhánh chính sớm cho các session kiến trúc).

## 1. Kiểm kê (27 khu × 2 góc)

Ảnh trước: `docs/shots/unify/before/<khu>-top.jpg` (chéo 55 m) · `<khu>-ground.jpg` (camera người chơi). Ảnh sau: `docs/shots/unify/after/`.
Công cụ: `node tools/unify-shots.mjs --out=… [--url=…] [--only=id,…]` (đọc mốc từ `walk-bot.json`).

### 1.1 Lệch phong cách
| Khu | Lệch | Xử lý |
|---|---|---|
| Phố Phép Thuật | mái tím/xanh lavender (nhân màu Kenney), lệch hẳn bảng màu đảo | ✅ mái về đá phiến `#3f4a56` · đồng xanh `#4f6f66` · ngói `#c45a3a/#93402a` |
| Nền khu trường/phố (BLOCKS) | tấm nền chữ nhật màu vùng, mép cắt thẳng trên cỏ | ✅ mép hoà vào cỏ 8 m, gợn sóng |
| Cầu 4 vùng mới, bến, cầu tàu | hex viết tay (trùng bảng) | giữ — đã đúng bảng; khu mới dùng `standard.js` |
| Học viện / Hải đăng | đá Gothic, đá biển tím | ngoại lệ có chủ đích (world-standard §1.4), bến/cầu nối dùng màu chung |
| Rừng Phép Thuật, Thành phố Tương lai | cây tím-hồng, kính xanh | ngoại lệ chủ đề; ghi vào world-standard §1.4 để session sau nối màu |
| `art-style.md` ↔ `style-guide.md` | 2 bảng màu khác nhau (cát/pastel vs đá kem) | gộp: `palette.js` thêm màu đất nền (`sand`, `meadow`, `forest`, `soil`, `path`, `rock`, `rockSea`) |

### 1.2 Chỗ đứt đoạn (bot + lái nhân vật đi thử)
| Chỗ | Nguyên nhân | Sửa |
|---|---|---|
| Bến Học viện → lâu đài | dốc nhánh 1 dùng `atan2` → khối dốc lật 180°, cao hơn mặt đi 1,2 m, chân dốc thành tường 1,14 m | `academy/island.js`: `atan` |
| Đường băng → cầu cạn → cổng sau | khối chèn dưới nhịp vòm lấy đỉnh ở giữa nhịp → nhô 0,6 m xuyên mặt cầu dốc | `academy/kit.js`: đỉnh = đáy cầu ở đầu thấp |
| Cổng Phố Phép Thuật | hộp lan can tường thành không có đáy (cao 61 m) chặn cả mặt đất; tường mặt nam không có khe | `castle.js` khe 123,6–131,2 · `exterior.js` chừa khe · `unify.js` 2 bậc đá 0,25 m |
| Bến Tây (cầu Làng Cổ) | 3 bậc 0,5 m > 0,3 m (`collide.js` chỉ cho bước 0,3 m) | 8 bậc 0,26 m |
| Rừng Thiên Định: đá bước | 13 viên cách 1,62 m → khe nước | 21 viên (Fibonacci) |
| Rừng Thiên Định: cầu khỉ | chân chống chữ X chụm giữa lối, nhô 0,78 m; lối 0,84 m hở 0,07 m mỗi bên; đầu tây thấp hơn nền hang 0,3 m | chân hạ 1 m, lối 1,1 m, đầu tây +0,25 m |
| Đảo Đồi Thông | chỉ Tàu Pha Lê chạy xuyên qua, không ga, không cầu | **cầu bộ hành 201 m** (`links.js`), băng ray ngang mặt ray cách đuôi tàu đỗ ≥ 25 m |
| Lồng bè nuôi cá | giữa biển | giữ: tới bằng ca nô / thuyền (pilot.js) |
| Làng nổi, Hải đăng, San Hô, Tương lai, Học viện | đảo ngoài khơi | giữ: phà / thuyền / tàu, bến hai đầu đi bộ tới được (bot kiểm cạnh bến ↔ bến) |

## 2. Thống nhất
- **1 bảng màu + 1 bộ vật liệu**: `standard.js` re-export `PAL/mat/matV/shade` của `sample/palette.js`; thêm màu đất nền.
- **1 hệ mô-đun** (`MOD`): tầng 3,4 m, chân tường 0,55 m, cửa 0,8 × 2,1 (φ²) / 1,6 × 2,6 (φ), cửa sổ 0,8 × 1,3 bệ 0,9 nhịp 2,1 m, mái atan(1/φ), đua 0,236 × rộng, bậc 0,15 × 0,39, lan can 0,9 m. Hàm `floorY`, `roofRise`, `eaveOf`, `bays`.
- **Chuyển tiếp mềm**: `BIOME` (thứ tự cát ướt → cát 8 m → đồng cỏ 5 m → cỏ → bìa rừng 13 m), nền khu hoà vào cỏ.

## 3. Liền mạch
- **Biển chỉ đường + cột mốc** (`waymarks.js`): 1 kiểu (cột `woodD`, mũ `brass`, tấm mũi tên `wood` quay đúng hướng), 22 biển ở mọi ngã tư đường vòng × 8 tia, cuối tia, cổng trường, ga tàu, 2 đầu cầu Đồi Thông, 2 cổng Phố Phép Thuật. Cả đảo **1 draw call**. Đứng gần ≤ 8 m: thẻ HUD "⬆️ 🛫 Sân bay Cánh Diều · 267 m" (mũi tên theo hướng camera).
- **Điểm đến dùng chung** (`unify.js`): 1 danh sách cho biển chỉ đường, bản đồ M, bot.
- **Bản đồ** (`world-map.js`): nền ngoài khơi vẽ dần từ ĐÚNG `terrain.heightAt` (Học viện, hải đăng, 4 vùng, Đồi Thông; 0,4 px/m, ≤ 21 hàng/khung) → bản đồ khớp thế giới, không vẽ tay; lớp tuyến tàu (nét đứt), cầu bộ hành, tuyến phà Học viện; địa danh Học viện, Phố Phép Thuật, Đảo Đồi Thông, 2 ga.
- **Cầu bộ hành** (`links.js`): kiểu cầu chung (mặt `stoneWarm` 3 m, lan can gỗ 0,9 m, trụ đá 13 m, đèn đồng 21 m, vồng 3 m), tự hạ bằng mặt ray khi băng qua đường tàu; `steps()` cho bậc đá ngắn.

## 4. Bot kiểm tra đi bộ — `node tools/walk-bot.mjs [--out=…] [--tag=…]`
1. Lưới 1 m toàn thế giới (2221 × 1940 m): nền = max(địa hình, `groundExtra`), nước không tính (bơi ≠ đi bộ), bước ≤ 1,1 m/ô (dốc ≤ 48°).
2. Chặn = `collide.js` (≥ 3/16 ô con 0,25 m trong dải thân 0,3–1,4 m) + hộp `ctx.grid` + cây tròn. Lưới va chạm chỉ dựng quanh người chơi → bot dịch chuyển qua 385 điểm có đất (mỗi 56 m), đo lại nền tại chỗ (sàn/cầu dựng lười), lấy mẫu va chạm **2 lần cách 1,2 s** (bỏ tàu/thuyền/thú đang chạy).
3. Thành phần liên thông 8 hướng + khoảng cách đi bộ (Dial 10/14) từ cổng trường; cạnh phà/thuyền/tàu bến ↔ bến (`ctx.unify.links()`).
4. Ra: `walk-bot<tag>.json`, ảnh `walk-map<tag>.png` (xanh lá = đi bộ từ cổng trường, xanh ngọc = qua phà/tàu, màu khác = thành phần rời, đen = vật chặn), cache `walk-grid<tag>/` (bỏ qua git) để phân tích lại: `node tools/lib/walk-analyze.mjs <cache> <out> [tag]`.
5. Chỗ bot báo đứt đều **lái nhân vật đi thật** để xác nhận (lỗi thật hay lỗi lấy mẫu) trước khi sửa.

### Kết quả (`docs/shots/unify/walk-bot-before.json` → `walk-bot-after.json`, ảnh `walk-map-before.png` → `walk-map-after.png`)
| Khu | Trước | Sau | Đi bộ từ cổng trường |
|---|---|---|---|
| Đồi thông & Phố Đà Lạt · Thư viện & Phố mua sắm · Thể thao & Kart · Sân bay · Safari · Học viện Hoa Phượng · Resort · Đền Tri Thức / Rừng Thiền · Quảng trường | ✅ | ✅ | 24–308 m |
| Làng chài Vịnh Én · bến phà Làng chài · bến thuyền ra Hải đăng · Ga Tàu Pha Lê | ✅ | ✅ | 229–388 m |
| Núi Tuyết (cầu) · Làng Cổ (cầu) | ✅ | ✅ | 690 · 646 m |
| **Bến Tây (cầu Làng Cổ)** | ⛴️ chỉ tới bằng phà | ✅ | 254 m |
| **Đảo Đồi Thông** | ❌ không tới được | ✅ cầu bộ hành | 532 m |
| **Phố Phép Thuật · Rừng Phép Thuật · Làng Học viện** | ❌ kể cả khi đi phà | ⛴️ phà/tàu → đi bộ khắp đảo Học viện | — |
| Học viện (bến, lâu đài, ga) · Hải đăng · Làng nổi · San Hô · Tương lai | ⛴️ | ⛴️ | bến 2 đầu đi bộ tới được |
| Rừng Thiên Định | ❌ | ✅ lái thật (bot ❌: cầu khỉ 1,1 m hẹp hơn ô lưới 1 m) | — |
| Lồng bè nuôi cá | ❌ | giữa biển — ca nô | — |

**Lái nhân vật đi thật** (`tools/walk-drive.mjs`, 10/10 ✅): bến Học viện → dốc lên lâu đài (lên tới 11 m) · đường băng → cầu cạn · cổng Phố Phép Thuật · cầu Đồi Thông (băng ray) · Bến Tây bậc lên bờ · Thiên Định: đá bước → ngã ba 1 → bãi sương → ngã ba 2 → cầu khỉ → hang → thung lũng.

## 5. Ngân sách điện thoại — `tools/perf-gpu.mjs` (390 × 844, DPR 2, mức 1)

Đo **đồng thời** 2 máy chủ (trước = nhánh chính `ad63f80`, sau = `up-unify` đã ghép), 21 điểm × 4 hướng (`docs/perf/unify/gpu-truoc.json`, `gpu-sau.json`):

| Điểm | draw call max trước → sau | draw call TB trước → sau | tam giác max (k) trước → sau |
|---|---|---|---|
| spawn | 210 → 209 | 192 → 190 | 566 → 579 |
| cong-truong | 215 → 214 | 208 → 207 | 548 → 562 |
| quang-truong | 201 → 229 | 187 → 202 | 553 → 603 |
| trong-truong | 244 → 286 | 227 → 256 | 553 → 609 |
| thi-tran | 219 → 227 | 193 → 196 | 427 → 429 |
| san-bay | 160 → 152 | 138 → 134 | 351 → 351 |
| bo-bien | 155 → 158 | 113 → 118 | 272 → 283 |
| lang-chai | 176 → 171 | 147 → 145 | 260 → 273 |
| hai-dang | 101 → 102 | 91 → 92 | 137 → 146 |
| hv-san | 190 → 169 | 175 → 164 | 416 → 388 |
| hv-dai-sanh | 179 → 174 | 163 → 157 | 439 → 441 |
| hv-noi-that | 143 → 132 | 126 → 123 | 191 → 188 |
| pho-phep-thuat | 175 → 171 | 159 → 153 | 440 → 446 |
| rung-phep-thuat | 140 → 140 | 115 → 113 | 174 → 184 |
| rung-thien | 216 → 221 | 208 → 218 | 487 → 497 |
| thien-dinh | 206 → 214 | 146 → 150 | 444 → 457 |
| vung-tuong-lai | 76 → 77 | 73 → 74 | 93 → 103 |
| vung-lang-co | 77 → 76 | 73 → 72 | 109 → 117 |
| may-bay | 155 → 156 | 151 → 153 | 181 → 197 |
| choi-bay | 168 → 163 | 161 → 154 | 183 → 190 |
| van-bay | 204 → 201 | 199 → 200 | 386 → 392 |
| **tổng 21 điểm** | | **3245 → 3271** | **7210 → 7435** |

- Phần thêm của nhánh này đo A/B trên CÙNG một trang (bật/tắt): **1 draw call, 7,6 k tam giác** (biển chỉ đường + cầu bộ hành + bậc đá gộp 1 lưới, không đổ bóng). Không thêm texture, không thêm đèn.
- Chênh còn lại (sân trường +15…+29) là nhiễu: học sinh/NPC VRM đứng ngẫu nhiên khác nhau giữa 2 trang (bật/tắt lưới trên cùng trang cho ±30 draw call ngược chiều).
- Các điểm > 150 draw call đã vượt từ TRƯỚC nhánh này (trường, quảng trường, thị trấn, Học viện, Rừng Thiền, Thiên Định) → việc của session tối ưu GPU.

## 6. Kiểm thử sau khi ghép nhánh chính
- `collide-test` (máy tính): **40/40** — có loại mới "biển chỉ đường".
- `full-playtest --size=desk`: **24/29**. Đỏ có sẵn: `academy` (cầu thang xoay trong lâu đài), `destiny` (kịch bản bot nhắm đúng vị trí đèn đá trên lối), `lighthouse` (leo 144 bậc). `broom`, `class`: nhánh chính gốc `ad63f80` chạy riêng cũng đỏ y hệt → không do nhánh này. `train`, `bike` xanh.
- Sau khi ghép thêm traverse (leo mép, thang…): `walk-drive` 10/10 ✅.
- Lỗi có sẵn của nhánh chính: `assets/noel/Textures/colormap.png` 404 (commit Giáng sinh — `.gitignore` chặn `*.png`, cần `git add -f`).

## 7. Việc cho session khác
- Nhiều điểm đã > 150 draw call TỪ TRƯỚC (không do nhánh này): xem bảng §5 — cần session tối ưu GPU.
- Rừng Thiên Định: bãi sương có cổng sương dịch chuyển về nếu rẽ sai — đúng thiết kế đố hướng; lối đúng đi bộ được.
- Khu mới / dựng lại: lấy số đo từ `standard.js`, màu từ `PAL`, cầu từ `links.bridge()`, biển từ `ctx.waymarks.sign()`.
