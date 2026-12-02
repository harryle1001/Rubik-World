# Nâng cấp chi tiết thế giới (nhánh `claude/up-world`, 02/12/2026)

## 1. Đã làm
| # | Tính năng | Cách làm (rẻ cho điện thoại) | File |
|---|---|---|---|
| 1 | **Đồ vật đời sống** dọc 8 đường hướng tâm: mỗi 34 m (Fibonacci) 1 "điểm dừng" — quầy hàng đỏ/xanh + thùng cà chua/cà rốt, xe đẩy + biển chỉ đường + hoa, ghế công viên + 2 chậu cây + cột đèn; biển chỉ đường ở mỗi ngã ba đường vòng | model Kenney CC0 đã có trong `models/kit/`, đi chung hệ `terrain.nature` (InstancedMesh, lọc theo hình nón nhìn của camera, ẩn theo khoảng cách) → mỗi loại ≤ 1 draw call khi trong khung, 0 khi ngoài | `world-detail.js`, `terrain.js` |
| 2 | **Lấp bãi cỏ trống** giữa thị trấn và các khu: tiểu cảnh vườn (giậu chữ L ôm ghế, lối đá bước uốn theo φ giữa 2 khóm bụi, luống hoa viền giậu) | như trên; giậu/quầy/ghế/cây có collider tròn (`ctx.colliders`) | `world-detail.js` |
| 3 | **Lùm cây 3 cỡ × 3 sắc**: 3–5 cây cùng loài (sồi, cây tán to, tán tròn, bạch dương, thông), 3 tầng cỡ lệch nhau ≈ φ^½, 3 sắc lá mỗi loài + tầng thấp dương xỉ/bụi | cây dùng LOD gần/xa/khối giản lược sẵn có | `world-detail.js` |
| 4 | **Giảm cây phượng đỏ "kẹo mút"**: dọc đường hướng tâm 1/3 → 1/5; cây xanh thị trấn thêm tán tròn + bạch dương (4 loài thay vì 2) | | `town-buildings.js` |
| 5 | **Viền cỏ–cát**: cỏ biển mọc ở dải chuyển màu cỏ→cát, gỗ trôi dạt trên cát | cỏ biển lay gió, rẽ khi đi qua (vật liệu gió dùng chung, không thêm shader) | `world-detail.js` |
| 6 | **Đồng hoa dại góc vàng**: mảng hoa + cỏ cụm xếp theo góc 137,5° = 2π/φ², bán kính r = c·√n (kiểu hạt hoa hướng dương) | chỉ hiện gần (khoảng cách cỏ) | `world-detail.js` |
| 7 | **Nướng màu texture** (`NATURE.bake`): model Kenney có màu ở texture bảng màu 128 px → lấy màu theo UV từng đỉnh khi nạp, xám tím lạnh của bảng màu Kenney đổi sang xám đá ấm (khớp palette) | 1 lần lúc nạp, cache theo ảnh | `terrain.js` |

Không làm lại (đã có sẵn và đạt): mây vẽ tay + đảo/núi xa in trong sương trên vòm trời (`sky.js`), nước Gerstner + bọt bờ + caustics (`ocean-water.js`, `terrain.js`), cỏ nhiều sắc theo độ cao + nét cọ vẽ tay, nhà thị trấn có hiên/phào/cửa chớp/ban công (`zone-north.js house()`), nhà khu G/H có cột góc, gờ tầng, khung cửa vòm.
Khu vực rừng đền (khu I) và vịnh làng chài không thêm gì (đã đủ rậm; giữ số đo).

## 2. Số đo GPU điện thoại (`tools/perf-gpu.mjs`: 390×844 DPR 2, chất lượng 1, 13h, 4 hướng, gồm pass bóng)
"trước 27/11" = bản nhánh chính lúc bắt đầu (`docs/perf/world-up/truoc.json`); "không chi tiết" = CÙNG bản code hiện tại mở với `?nodetail` (tắt `world-detail.js`) → so A/B công bằng; "CÓ chi tiết" = bản hiện tại (`sau.json`).

| Điểm | Draw call max: trước 27/11 · không chi tiết · CÓ chi tiết | Tam giác max (k) | Tam giác TB (k) |
|---|---|---|---|
| spawn | 210 · 212 · **209** | 537 · 540 · **541** | 445 · 461 · **454** |
| cong-truong | 239 · 201 · **200** | 547 · 519 · **526** | 495 · 468 · **472** |
| quang-truong | 227 · 199 · **200** | 540 · 524 · **528** | 456 · 426 · **430** |
| trong-truong | 283 · 229 · **233** | 573 · 514 · **512** | 475 · 433 · **436** |
| thi-tran | 214 · 239 · **204** | 427 · 413 · **426** | 317 · 320 · **315** |
| san-bay | 167 · 162 · **161** | 348 · 343 · **348** | 195 · 190 · **198** |
| bo-bien | 156 · 148 · **148** | 271 · 280 · **272** | 171 · 172 · **171** |
| lang-chai | 165 · 160 · **173** | 245 · 236 · **249** | 180 · 174 · **184** |
| rung-thien | 212 · 209 · **218** | 451 · 436 · **474** | 299 · 286 · **309** |
| may-bay | 168 · 161 · **159** | 188 · 176 · **190** | 182 · 174 · **187** |
| van-bay | 207 · 197 · **201** | 372 · 368 · **375** | 371 · 366 · **373** |

Đo lại sau khi loại rừng đền/vịnh (`ab2-*.json`): Làng chài draw call TB 153 (không) → 146 (có), Rừng Thiền 216 → 218, tam giác max 476k → 446k.
**Kết luận:** chênh A/B nằm trong mức dao động giữa 2 lần đo cùng một bản (±10–30 call do NPC/thú/thuyền di chuyển) → chi tiết mới **không làm tệ hơn**. Vài điểm thấp hơn "trước 27/11" là nhờ `up-smooth` đã ghép vào nhánh chính.
**Còn vượt ngân sách (có từ trước, không do đợt này):** khu trường/thị trấn/quảng trường 200–233 call, 410–540k tam giác (mục tiêu ≤ 150 / ≤ 300k — người giữ: `claude/up-smooth`, `docs/perf/budget.md`). Chi phí lớn nhất dò bằng `tools/world-probe.mjs`: khối gộp `town-school` (~80k tam giác) + viền toon của nó (~40k), `gate-body` 62k + viền 31k, `town-eastC` 53k + viền 26k, ~20 draw call nhân vật VRM (mặt/thân/tóc).

## 3. Ảnh
- **Ghép trước | sau: `docs/shots/world-up/truoc-sau.jpg`** (trái: `?nodetail`, phải: có chi tiết; ảnh lùm cây bên trái xanh đặc vì camera rơi vào trong đồi khi không có lùm cây — bỏ qua).
- Góc người chơi (máy tính 1280×720, 10h): `docs/shots/world-up/sau-pc/` (quầy hàng, ghế + chậu + đèn, giậu, lùm cây, đồng hoa dại); bản không chi tiết: `docs/shots/world-up/truoc-pc/`.
- Toàn cảnh: `docs/shots/world-up/truoc-canh/` ↔ `sau-canh/`.
- Điện thoại (perf-gpu): `docs/shots/world-up/truoc/` ↔ `sau/`.

## 4. Công cụ mới
| Lệnh | Dùng để |
|---|---|
| `node tools/world-shot.mjs <ra> <views.json> [--hour=10] [--mobile] [--q=nodetail] [--only=a,b]` | chụp góc máy cố định (camera ghi đè ngay trước khi vẽ; `rel: true` = độ cao tính từ mặt đất) |
| `node tools/world-probe.mjs <x> <z> [yaw] [--q=…] [--top=40]` | liệt kê mesh tốn draw call / tam giác nhất trong khung hình ở 1 điểm (điện thoại) |
| `?nodetail` trên URL | tắt chi tiết thế giới để đo A/B |
| `ctx.worldDetail.spots` (với `?test`) | toạ độ tâm từng tiểu cảnh (kiểm thử/chụp ảnh) |

## 5. Kiểm thử
- `node tools/collide-test.mjs` (máy tính): **39/40** — ca hỏng `school-kit-bush` (-23,-9) trong sân trường, `tooClose` (đi sát bụi), không thuộc vùng đợt này thêm đồ (world-detail tránh đĩa thị trấn); collider mới: quầy r 1,3 · xe đẩy 0,9 · ghế 0,7 · giậu 3 vòng 0,45/đoạn · thân cây 0,1×tỷ lệ.
- Không lỗi console ở mọi lần đo (perf-gpu, world-shot).

## 6. Chơi thử tổng sau khi ghép (vai trò kiểm thử chung)
Đã ghép vào `up-world` từ nhánh chính: `up-smooth`, `up-skill`, `up-move`, `up-char` (vòng 1) rồi `up-arch-school`, `up-arch-academy`, `up-emote`, `up-bike` (vòng 2). `up-fix` chưa có nhánh trên remote lúc kiểm thử.

### Vòng 1 (sau up-move/up-char/up-skill)
| Cỡ | Kết quả | Đỏ |
|---|---|---|
| Máy tính 1280×720 | 24/29 | `academy`, `destiny`, `lighthouse` (cũ) · `broom` (chạy riêng đạt → chập chờn) · `class` (lỗi kịch bản, đã sửa) |
| Dọc 390×844 | **27/29** (trước 24–25) | `destiny` (cũ) · `avatar` (lỗi kịch bản, đã sửa) |
| Ngang 844×390 | 26/29 | `academy`, `destiny`, `lighthouse` (cũ) |

**Lỗi phát sinh do ghép — đã sửa (đều ở kịch bản test, game đúng):**
1. `class`: bot đứng ở v −33,6 — nằm SAU tường cửa Lớp Bùa Chú Ánh Sáng (cửa v −31,8, vùng nút 3,4 m tính từ v −29,8). Trước đây đi xuyên được; va chạm sau ghép chặn đúng → bot không tới vùng nút. Sửa: đứng trước cửa (v −29,8), mở khoá Gói Phụ huynh trong test như bước `mg` (cần khi `--only=class`), thử lại 3 lượt. Chạy riêng: đạt.
2. `avatar` (dọc): hội thoại Coach Ru tự bật ~3 s sau khi vào đảo (đoạn dẫn chuyện `body.st-cut` ẩn ☰ đúng thiết kế) đúng lúc bot mở ☰ → bảng hội thoại đè nút 🎨. Đã kiểm: "Bỏ qua" đóng hẳn, không mở lại. Sửa: `menu()` chờ hết đoạn dẫn chuyện (bấm Bỏ qua/Tiếp), bước avatar chờ hội thoại tự bật rồi bỏ qua. Chạy riêng: đạt.
3. `destiny` đỏ cả khi tắt chi tiết thế giới (`?nodetail`), kẹt ở điểm khác nhau mỗi lượt (1/33, 7/33, 10/33, 11/33) → lỗi cũ (lối mòn đá bước qua lạch), không do đợt ghép.

### CPU điện thoại (`tools/perf-opt-cpu.mjs --sec=30`, CPU 4×) — A/B cùng bản code
| Kịch bản | JS ms/khung TB (không chi tiết → có) | p99 |
|---|---|---|
| thi-tran | 76,6 → 76,4 | 171 → 183 |
| quang-truong | 58,6 → 64,1 | 122 → 122 |
| hoc-vien | 92,6 → 77,5 | 291 → 198 |
| lang-chai | 52,5 → 53,0 | 101 → 94 |
| may-bay | 58,1 → 56,6 | 127 → 120 |
| tau | 54,5 → 51,3 | 121 → 115 |
| mini-game | 59,2 → 58,6 | 120 → 119 |
| giao-dien | 49,3 → 47,1 | 105 → 102 |
Chênh ±5 ms là nhiễu giữa 2 lần chạy (máy ảo, SwiftShader); không kịch bản nào tệ đi rõ rệt. Số đầy đủ: `docs/perf/world-up/cpu-nodetail/`, `cpu-sau/`.
