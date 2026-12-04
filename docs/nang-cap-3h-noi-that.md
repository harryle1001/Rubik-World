# Nâng cấp 3h — phiên D "noi-that": bên trong mọi công trình (04/12/2026)

Theo `Rubik-World-3h/CHUNG.md` + `PROMPT-KIEN-TRUC.md` Phần B. Ảnh: `docs/shots/noi-that/` (chụp lại: `GPU=1 node tools/arch-school-shot.mjs docs/shots/noi-that sau --only=<cảnh> --stats`, cảnh khai báo trong `tools/arch-school-views.json`). Concept Gemini: `docs/gemini/noi-that/` (tạo bằng Gemini cho dự án, chỉ làm tham khảo).

## Bộ dựng chung (`interiors/build.js`, `interiors/pockets.js`, `rooms/core.js`)
- `K.rug(x, z, w, d, draw)` thảm vẽ canvas nằm ngang, cao 3,5 cm trên sàn; `rugPhi()` thảm hoa văn φ (xoắn ốc Fibonacci + hạt hướng dương góc vàng 137,5°).
- `K.paint(x, y, z, ry, w, seed, kind)` tranh phong cảnh vẽ tay (4 kiểu: biển, đồng lúa, rừng, đêm trăng) + khung gỗ; `painting()` dùng lại được.
- `K.plant()` chậu cây · `K.halo()` quầng đèn (1 Points/phòng, đậm hơn về đêm) · `K.light()` ≤ 4 PointLight ấm/phòng (không đổ bóng, cường độ ×0,7 để toon không cháy).
- `K.sunWin(x, y0, z, nx, nz, w, h)` **vệt nắng qua cửa sổ**: dựng lại mỗi khung theo `ctx.sky.state.sunDir`, quay theo hướng thật của nhà (`def.rotSun`), tắt về đêm, cộng sáng, dài tối đa 5,5 m.
- Chống rằn: sàn texture nâng 2,1 cm khỏi nền; thảm kit `furn_rug` tự nâng 3 cm; atlas chữ/tranh có mipmap + `polygonOffset` + viền 8 px giữa các ô; dầm/xà trần chuyển sang lớp **tường cắt** (không che người chơi khi nhìn từ trên).
- `pockets.js`: gọi `K.tick()` mỗi khung khi đang ở trong (vệt nắng, quạt, radar, tàu đồ chơi, kim đồng hồ).
- `rooms/core.js`: `a.light()`, `a.halo()`; phòng nào không tự đặt đèn → 1 đèn ấm giữa phòng. Đền Tri Thức, Đình làng, Chợ cá: quầng đèn lồng + ánh nến bàn thờ.

## Phòng mới / nâng cấp
| Nơi | File | Nội dung | Điểm học |
|---|---|---|---|
| 13 nhà ở (2 tầng) | `interiors/homes.js` | Thang gỗ 20 bậc dọc tường trái, tranh vẽ tay dọc thang; **gác** (sàn +3,74 m, trần 3,4 m): phòng ngủ trẻ em (giường, tủ áo, ngựa gỗ, gấu, tàu gỗ, tranh bé vẽ cầu vồng), góc chơi (lều, kệ đồ chơi, Rubik to, thảm φ), ghế lười; **ban công** nhìn ra sân (tranh nền sân + trường Rubik, đổi màu theo giờ). Tầng 1: ghế dài quay vào lò sưởi, thảm φ, gạch men bếp, góc đọc | bếp (Toán), góc học (môn theo nhà), góc chơi (Toán), ban công (Khoa học) |
| Tiệm Kem mát | `interiors/shops.js` | tủ kem kính 10 vị, ốc quế, máy kem, quầy bar ghế đẩu, cờ đuôi nheo, tường sọc kẹo | vì sao kem tan (Khoa học), tính tiền |
| Tiệm Đồ chơi | `interiors/shops.js` | kệ gấu bông/hộp/bóng, tường 9 khối Rubik, **tàu hoả chạy vòng** trên bục, diều treo trần, thảm đường phố | mặt–cạnh–đỉnh (Toán), tính tiền |
| Phòng chờ ga Học viện | `interiors/arrive.js` | cửa gỗ ở vách mái chờ ga đến; lò sưởi lửa phép xanh, ghế băng, quầy vé, rương hành lý, **đồng hồ ga chạy theo giờ game**, bản đồ Học viện vẽ tay | xem giờ (Toán), bản đồ (Sử – Địa) |
| Cabin tháp điều khiển | `interiors/tower.js` | cửa chân tháp → "thang máy"; cabin kính 13 ô, toàn cảnh 360° vẽ canvas, bàn điều khiển vòng cung, **radar quét**, la bàn trên sàn, ống nhòm | la bàn (Sử – Địa), giờ hạ cánh (Toán) |
| Toà học tập 3 tầng | `school-interior.js` | tường 3,0 → **3,4 m**, **trần + đèn** mọi phòng và hành lang (đèn ống + quầng), vệt nắng qua cửa sổ, 2 đèn ấm/tầng | (giữ nguyên tiết học) |
| Thư viện Tri Thức (phố) | `interiors/big.js` | kệ sách cao 5,5 m + thang, ban công gỗ, giếng trời, bàn đọc đèn xanh, quầy thủ thư, địa cầu lớn, góc đọc cho bé | đọc hiểu (Tiếng Việt), địa cầu (Sử – Địa) |
| Nhà thi đấu (phố) | `interiors/big.js` | sàn gỗ kẻ vạch, giàn thép + đèn, cầu thăng bằng, bục nhảy, vòng treo, thang gióng, rổ bóng, bảng điểm, cờ | vận động (Khoa học), cộng điểm (Toán) |
| Sảnh Resort Biển Xanh | `interiors/resort-lobby.js` | mái lá + xà tre, **quạt trần quay**, mặt kính nhìn ra biển (tranh nền), lễ tân, quầy bar nước dừa ghế mây, cụm ghế mây + thảm φ, dừa cảnh | chào khách (Tiếng Anh), tính tiền (Toán) |
| Nhà sàn Làng nổi | `interiors/float-home.js` | sàn ván hở thấy nước lấp lánh, vách tre, lưới phơi, võng, giàn phơi cá, bếp than, thúng chai, mâm cơm, đèn lồng giấy | thuỷ triều (Khoa học), đếm cá (Toán) |

Gốc phòng túi mới (không trùng): Kem/Đồ chơi `[-760 − i·55, 760]` (i = 3, 4) · ga Học viện `[904, −760]` · tháp `[0, 1244]` · thư viện `[−1100, 760]` · nhà thi đấu `[−1100, 900]` · sảnh resort `[−1100, 1040]` · nhà sàn `[−1100, 1180]`.

## Cửa thật
- Kem mát + Đồ chơi: suy từ khoảng cách đều 5 tiệm (cửa hiệu sách ↔ tiệm bánh) — không sửa `zone-east.js`.
- Sảnh resort: tìm hộp va chạm khách sạn 11 × 45 m trong `ctx.boxes` → mặt đông sảnh tròn.
- Nhà sàn: khung vùng `E` của `layout.js` (mặt nhà vòm nhìn về đảo).
- **Thư viện phố + Nhà thi đấu: chờ `ctx.townBigDoors`** — đã ghi yêu cầu cho phiên kiến trúc (`Rubik-World-3h/yeu-cau-kien-truc.md`); chưa có thì không đăng ký (không lỗi).

## Hiệu năng (RTX 4060 Ti, 1280 × 800, `--stats`, đỉnh trong lúc chờ cảnh)
| Cảnh | Draw call | Tam giác |
|---|---|---|
| Nhà ở tầng 1 / gác | 80–89 | 162–175k |
| Kem / Đồ chơi | 58–70 | 100–183k |
| Tháp điều khiển | 58–72 | 100–167k |
| Ga Học viện | 57 | 98k |
| Thư viện / Nhà thi đấu | 59–68 | 102–110k |
| Sảnh resort / Nhà sàn | 58–62 | 99–104k |
| Toà học tập tầng 3 | 64 | 125k |

Cảnh đầu tiên sau khi tải (và lúc dịch chuyển vào tầng 2 trường) có đỉnh 181–286k / 108–274 call vì còn vẽ ngoài trời trước khi vào — trong phòng đều ≤ 89 call, ≤ 183k tam giác. Dựng: generator chia khung (`ctx.slice`), mỗi `yield` ≤ 1 khu chức năng.

## Kiểm thử
- Cổng 3000 bị khoá suốt 06:55 → 07:40 (các phiên khác cũng tự chạy ở cổng riêng) → phiên D chạy ở cổng 3107/3108 bằng bản sao công cụ (không commit).
- Máy chạy 5 phiên + Antigravity cùng lúc: nhiều ca full-playtest đỏ kiểu "đi 0,0 m / 0,0 s mô phỏng" (xe đạp, khinh khí cầu, máy bay…) là do mô phỏng đứng vì quá tải, không liên quan nội thất; bản gốc (`docs/full-playtest/up-world/desk.json`) đã đỏ sẵn walk, broom, academy, destiny.

- **collide --sweep --only=doors**: 84/84 ô cửa đi qua được, 0 kẹt, 0 lỗi trang (16,8 phút).
- **Leo thang gác** (bot giữ phím W, nhà 0): y 0 → 3,74 m trong ~4 s, dừng đúng chiếu nghỉ, không kẹt.
- **full-playtest (desk)** so cùng lúc với bản gốc dưới cùng mức tải (`--only=avatar,bike,balloon,time,emotes,swim`): bản gốc cũng đỏ bike, balloon, swim, time (máy quá tải); avatar chạy lại riêng → ✅; emotes đỏ do nhịp hoạt ảnh "vẫy tay" (bản gốc cũng đỏ ở lượt toàn bộ) — không ca đỏ mới do nội thất.
- Lỗi đã bắt và sửa trong phiên: chú thích `//` nuốt dấu `}` ở build.js (SyntaxError) — phát hiện nhờ bắt ngoại lệ CDP.

## Còn dở
- Thư viện phố + Nhà thi đấu cần `ctx.townBigDoors` từ `zone-east.js`.
- Hải đăng (`rooms/lighthouse.js`): mới có đèn ấm mặc định, chưa thêm đồ mới.
- Chụp lại toàn bộ ảnh khi máy rảnh (vài ảnh đầu bị chụp lúc đang tải).
