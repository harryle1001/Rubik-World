# Nâng cấp kiến trúc Biển – Rừng – Đền – Vùng mới (arch-coast)

Nhánh `claude/up-arch-coast`. Code: `client/js/island/rooms/` · kiểm thử: `node tools/arch-test.mjs <thư-mục> [--mobile] [--only=id,…] [--grey] [--before]` · ảnh: `docs/shots/arch-coast/`.

## 1. Cách làm

**Phòng trong túi** (`rooms/core.js`): mỗi nội thất dựng ở một ô riêng ngoài khơi xa (X = 1597 + i·89, Z = 1597, cao 21 m) — ngoài tầm cắt 296 m của mọi khu → khi ở trong, thế giới tự bị `camera.far` cắt khỏi khung hình: **nội thất chỉ vẽ khi ở trong**, ngoài trời không tốn gì.
- Lại gần cửa < 21 m: dựng sẵn lúc rảnh (`requestIdleCallback`) → bước qua ngưỡng là vào, không khựng. Ra ngoài 34 s: dỡ hẳn (`freeAll`).
- Cửa nhà kín: đi thẳng vào là vào; đình/đền/đình lục giác mở (không vách trước): bấm **E** "🚪 Vào …" (nhường nút cho rương, nói chuyện).
- Sàn/bậc/tầng lửng = `ctx.decks`, tường/đồ to = `ctx.boxes` (chặn chắc), đồ nhỏ do `collide.js` tự quét. Tường **cắt quanh nhân vật** (shader) → nhìn vào phòng như nhà búp bê.
- Mỗi phòng: 1 lưới tường + 1 lưới thân (Batch tô màu đỉnh) + 1 atlas chữ/tranh + 1 InstancedMesh/loại đồ CC0 → **43–56 draw call** trong phòng.
- `?greybox`: chỉ dựng khối cơ bản (kiểm tra tỷ lệ, lối đi, va chạm) — ảnh `*-greybox-grey.jpg`.

**Nét kiến trúc Việt** (`rooms/vn.js`, tự dựng, 0 draw call thêm): mái ngói cong (mặt mái lõm, sọc ngói ống, 4 **đầu đao** cong vút, bờ nóc 2 đầu cuộn), mái 2 tầng **chồng diêm**, cột gỗ lim trên **chân tảng** đá có đai đồng, vì kèo, **sân gạch Bát Tràng** ô 1/φ m, lan can con tiện, đèn lồng, **hoành phi** + **câu đối** (chữ tự đặt, không chép câu có bản quyền). Đồ hàng hải/thuỷ cung/thiên văn tự dựng: `rooms/props.js`.

**Ngoại thất** (`rooms/index.js` → `ext()`): dựng khi người chơi < 89–233 m, dỡ khi xa thêm 55 m; nền/bậc xoay theo khu dùng hàm `ground()` gắn vào `ctx.groundExtra`.

**Học tập**: 32 câu mới `rooms/learn-coast.js` (tag `bien` · `hanghai` · `dinh` · `chua` · `thienvan` · `nangluong`) gộp vào `learn.js` (thích ứng lớp, ôn ngắt quãng). Mỗi nội thất có 1 điểm "🧠 3 câu hỏi" (đúng ≥ 2/3 lần đầu: ⭐ +2) + 3–6 bảng/đồ vật bấm E đọc kiến thức + 1–2 người kể chuyện.

## 2. Từng khu

| Khu | Ngoài (mới) | Trong (vào được) | id |
|---|---|---|---|
| ⚓ Hải đăng Mũi Sóng | hiên mái ngói cong + biển tên nhà gác đèn, thuyền chèo buộc bến, thuyền buồm neo ngoài khơi, **xác tàu Sóng Bạc** cạnh rương đáy biển, đá ghềnh chân vách, thùng – lưới – dây, mái lều cầu tàu | **Nhà gác đèn · Bảo tàng Hàng hải** 21 × 13 m: bàn hải đồ vẽ tay, bánh lái, mỏ neo, kính viễn vọng, phao, chuông ca trực, thuyền trong chai, bảng cờ hiệu + mã Morse, khí áp kế (đọc thời tiết thật), địa cầu, tủ mô hình tàu; phòng ngủ + bếp ông Bảy | `lh-house` |
| 🐟 Làng chài Vịnh Én | **Nhà lồng chợ cá** 21 × 13 m mái ngói chồng diêm, hiên 6 cột, cửa chấn song, nền bậc thềm + dãy bậc đá theo địa hình, sân gạch; thuyền buồm neo, thuyền chèo dọc cầu tàu, **thúng chai**, thùng/sọt | **Chợ cá & Quán Vịnh Én**: 6 sạp (cá thu, mực, cua, tôm, nghêu sò, nước mắm) bày hải sản trên đá lạnh, cân đĩa, sọt; quán ăn (nồi nước dùng, bàn ghế đẩu, đèn lồng); cô Năm bán cá, chú Tư chủ quán · **Nhà chài ông Sáu** (nhà sàn thứ 3): bàn thờ + hoành phi "Thuận buồm xuôi gió", võng, lờ – đó, lưới, mái chèo, mô hình ghe, bếp củi, mâm cơm | `fish-market`, `fish-home` |
| 🐠 Resort Biển Xanh | **Thuỷ cung** trắng bo tròn, dải kính xanh, mái vòm ngọc lam, tranh tường sóng – cá, dừa | 21 × 13 m: bể trụ giữa (đàn cá bơi vòng), 4 bể tường (rạn san hô, cá hề – hải quỳ, sứa phát sáng, rùa biển), bể rạn dài, **bể chạm** (sao biển, cầu gai), **mô hình cá voi xanh** treo trần; cá + sứa động (2 InstancedMesh) | `resort-aqua` |
| 🏯 Rừng Thiền | sân gạch + lư hương đồng + 2 đèn đá trước Đền Tri Thức; bàn trà, nệm, đèn lồng, biển "Nhà trà" ở đình lục giác | **Chính điện Đền Tri Thức** (sau cổng phép): 10 cột lim lớn, hương án 3 cấp + **Khối Rubik pha lê** xoay trên đài sen, hoành phi "TRI THỨC SOI ĐƯỜNG", câu đối, chuông đồng, trống cái, cửa bức bàn · **Nhà trà Lá Tre**: sập gỗ + ấm chén, bếp than, tranh thuỷ mặc, vách tre, bà Lan pha trà, bài thở 4-4-6 | `zen-hall`, `zen-tea` |
| ⛩️ Làng Cổ | đình làng: **mái ngói cong 2 tầng chồng diêm có đầu đao**, cột lim chân tảng, **sân gạch Bát Tràng**, 2 trụ biểu, lư hương (sửa `regions/build.js`) | **Đình làng Cổ** 21 × 13 m, 18 cột lim: hậu cung (ngai, bài vị Thành hoàng, đôi hạc trên lưng rùa), cửa võng, hoành phi "LÀNG YÊN NGƯỜI THUẬN", câu đối, kiệu rước, cờ ngũ sắc, trống đồng mô phỏng, chiếu họp việc làng, cụ Từ giữ đình | `village-dinh` |
| 🌳 Rừng Thiên Định | cửa đá phát sáng sau bệ thờ đền đá cổ | **Hang Thiền · Thư viện Rừng** Ø 16 m: rễ cổ thụ xuyên trần, pha lê + nấm phát sáng, hồ ngầm cá phát sáng, lát cắt thân cây 34 vòng tuổi, 5 bệ thiền xoắn Fibonacci, bia kiến thức rừng, ẩn sĩ Mộc | `destiny-cave` |
| 🌆 TP Tương lai | **khối đế kính** trước Tháp Xanh 55 m: mái đua pin mặt trời, vách cây, lam đứng, dải đèn, biển tên | **Sảnh Tháp Xanh** cao 13 m: giếng trời, **tầng lửng chữ U** (cầu thang thẳng), 2 ống thang máy kính có cabin chạy, mô hình tuabin quay, địa cầu ảo, vườn đứng, bảng năng lượng, robot hướng dẫn | `future-lobby` |
| 🔭 Đài thiên văn | (giữ ngoài, nối cửa) | phòng tròn vòm sao: **kính thiên văn lớn** xoay, **ban công vòng 4,2 m**, mô hình Hệ Mặt Trời 8 hành tinh, bản đồ chòm sao (Gáo Bắc Đẩu → Sao Bắc Cực), bảng tuần trăng, Trái Đất – Mặt Trăng quay, đồng hồ mặt trời, cô Ngân | `obs-dome` |

## 3. Tài nguyên CC0 mới
Kenney **Pirate Kit 2.1** (CC0, OpenGameArt): 12 model `kit/pk_*.glb` (thuyền buồm nhỏ/vừa/lớn, xác tàu, thuyền chèo, cột buồm, chai, mái chèo, bến, mái lều, khung chòi, cờ) — gộp mesh, texture 128 px nhúng, Meshopt (`tools/kit/process.mjs`), tổng ~ 300 KB. Ghi nguồn `client/assets/CREDITS.txt`. Đồ còn lại dùng kho kit sẵn có (Kenney, KayKit, Quaternius).

## 4. Số đo (máy ảo SwiftShader 1280 × 720, 10 h sáng; draw call / tam giác trung bình, gồm pass bóng)

Ngoài: đứng trước cửa nhìn vào nhà (góc chụp `*-ngoai-*.jpg`). Trong: góc cửa nhìn vào phòng. "Trước" = `?noarch` (tắt cả gói).

| Khu (id) | Ngoài TRƯỚC | Ngoài SAU | Trong greybox | Trong SAU | Trong điện thoại | Dựng phòng |
|---|---|---|---|---|---|---|
| Nhà gác đèn (`lh-house`) | 72 / 139k | 78 / 136k | 42 / 74k | 65 / 84k | 57 / 79k | 25 ms |
| Chợ cá Vịnh Én (`fish-market`) | 213 / 557k | 219 / 574k | 42 / 80k | 52 / 91k | 53 / 93k | 35 ms |
| Nhà chài ông Sáu (`fish-home`) | 115 / 236k | 120 / 266k | 42 / 72k | 51 / 77k | — | 12 ms |
| Thuỷ cung (`resort-aqua`) | 130 / 248k | 138 / 252k | 54 / 78k | 56 / 82k | 54 / 84k | 34 ms |
| Chính điện Đền Tri Thức (`zen-hall`) | 180 / 316k | 168 / 248k | 46 / 83k | 50 / 85k | 48 / 85k | 34 ms |
| Nhà trà Lá Tre (`zen-tea`) | 195 / 417k | 194 / 384k | 42 / 72k | 50 / 77k | — | 10 ms |
| Đình làng Cổ (`village-dinh`) | 61 / 129k | 60 / 135k | 42 / 83k | 46 / 87k | — | 45 ms |
| Hang Thiền (`destiny-cave`) | 144 / 233k | 150 / 235k | 51 / 75k | 38 / 72k | — | 32 ms |
| Sảnh Tháp Xanh (`future-lobby`) | 62 / 121k | 67 / 122k | 39 / 68k | 42 / 64k | 51 / 74k | 15 ms |
| Đài thiên văn (`obs-dome`) | 125 / 292k | 135 / 302k | 50 / 78k | 45 / 79k | — | 26 ms |

- **Trong phòng: 38–65 draw call, 64–93k tam giác** — đạt ngân sách (≤ 150 / ≤ 300k) ở mọi phòng, cả điện thoại.
- **Ngoài: phần mới thêm +5…+8 draw call** mỗi khu (1 lưới gộp Batch + biển tên + vài nhóm instancing). Chỗ vượt ngân sách (Chợ cá 213, Rừng Thiền 180–195 call) là **mức sẵn có trước khi nâng cấp** (nhìn qua cả vịnh/rừng) — không do gói này; Đài thiên văn +10 do phần ngoài chợ cá nạp từ xa → đã giảm tầm nạp chợ cá 210 → 160 m. Chênh ±10 giữa các lần đo ở Rừng Thiền là do cây/thú di chuyển.
- **Dựng phòng 10–45 ms** (máy ảo, chưa nhân CPU 4×): dựng sẵn khi lại gần cửa < 21 m, chia qua nhiều khung bằng `ctx.slice` (smooth.js, ngân sách 5 ms/khung điện thoại) → bước vào không khựng. Phần ngoài 0–33 ms, dựng 1 lần khi tới gần.
- Sân gạch: mỗi viên 1 mặt (2 tam giác, gộp 1 lưới) thay vì hộp 12 tam giác.
- Va chạm: thử chạy thẳng vào tường sau 4 s ở cả 10 phòng → luôn ở trong phòng (`wall.inside = true`); ra cửa đều về đúng trước cửa ngoài.

## 5. Kiểm thử
```bash
PORT=3000 node server/index.js &
node tools/arch-test.mjs docs/shots/arch-coast --before --tag=truoc     # ảnh/số đo TRƯỚC (tắt gói)
node tools/arch-test.mjs docs/shots/arch-coast --grey --tag=greybox     # greybox
node tools/arch-test.mjs docs/shots/arch-coast --tag=sau                # SAU (máy tính)
node tools/arch-test.mjs docs/shots/arch-coast --mobile --tag=sau --only=lh-house,fish-market
node tools/arch-top.mjs out.jpg x z [cao]                               # ảnh từ trên xuống để chọn chỗ đặt
```
Mỗi lượt: tới trước cửa (ảnh ngoài) → đi bộ phím W qua ngưỡng (cửa kín) hoặc bấm vào (đình/đền mở) → 2 ảnh trong → chạy vào tường 4 s → ra cửa. Kết quả `docs/shots/arch-coast/result-*.json`.
Gỡ lỗi trong trò chơi (`?test`): `__island.rooms.go('zen-hall')` vào thẳng phòng · `__island.rooms.exit()` · `?greybox` · `?noarch`.

### Sau khi ghép nhánh chính
- `tools/collide-test.mjs`: **40/40 đạt** (va chạm chung không đổi).
- `tools/perf-gpu.mjs` (toàn bản đồ, hướng xấu nhất): hải đăng 101 call max · 136k tam giác; làng chài 168 / 259k; bờ biển 150 / 269k; Rừng Thiền 206 / 442k; Thiên Định 202 / 438k; TP Tương lai 77 / 90k; Làng Cổ 74 / 106k. Các khu vùng mới/hải đăng trong ngân sách; làng chài, Rừng Thiền, Thiên Định vượt từ trước (rừng + nhìn cả vịnh) — gói này chỉ thêm ~5–8 call/khu, không làm vượt thêm đáng kể. Gợi ý cho up-smooth: gộp/ẩn xa cây rừng và đội tàu.
- Lỗi console perf-gpu `Cannot set properties of null (setting 'speed')`: từ kịch bản đo phương tiện (đặt `player.vehicle.speed` khi xe chưa sẵn), không thuộc rooms/.

- `tools/full-playtest.mjs --size=desk`: 20/29 đạt (làng chài, thuyền, bản đồ, lưu… đạt). 9 ca đỏ: avatar · walk · npc (nút #bMore/#tQuiz bị dải stBars che — từ nhánh chính), broom, academy, house, class, destiny, lighthouse. **Chạy lại destiny + lighthouse với `?noarch` (tắt toàn bộ gói) vẫn đỏ y hệt** → lỗi sẵn có (HANDOFF mục 4 cũng ghi 2 ca này), không do arch-coast; các ca đỏ còn lại ở khu không bị gói này chạm tới.

## 6. Còn lại / gợi ý
- Phòng đèn trên đỉnh hải đăng giữ nguyên bản cũ (đã đi vào được, có thấu kính quay) — chưa thêm đồ.
- Nhà chài: đi bộ tới cửa qua cầu ván hẹp; bản đo tự động vào bằng lệnh `go()` (cầu ván 1,8 m dễ hụt chân trong kịch bản bot).
- Chợ cá: nền bậc thềm theo dốc đồi — mặt sau nhà lồng chìm một phần vào sườn (cố ý, như nhà đào vào đồi).
- Có thể thêm giờ mở cửa (chợ cá chỉ đông người 5 h – 8 h 30 như sạp ngoài trời) và nhạc nền riêng từng phòng.
