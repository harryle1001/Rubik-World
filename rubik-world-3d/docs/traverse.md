# Kiểu di chuyển mới — thế giới mở (traverse)

Nhánh `claude/up-traverse` · mã: `client/js/island/traverse/` · kiểm thử: `node tools/traverse-test.mjs [thư-mục] [--mobile]` · ảnh: `docs/shots/traverse/`

Thiết kế riêng cho Đảo Rubik (không sao chép game khác). Greybox trước: mọi thứ thử trên **bãi tập hộp/rào/tháp** (`traverse/course.js`, chỉ dựng khi kiểm thử) rồi mới đặt vào thế giới.

## 1. Tính năng

| Kiểu | Cách chơi | Máy tính | Điện thoại | Số đo (φ) |
|---|---|---|---|---|
| 🧗 Leo mép | Đi vào bờ/bến/bậc đá/nóc hộp cao 0,6–1,6 m → bám mép, đu lên, bước lên mặt. Dưới nước: bơi vào bến cao ≤ 2,4 m trên mặt nước → tự trèo lên | tự động | tự động | 1/φ s + theo độ cao; > 1,6 m phải dùng thang |
| 🤸 Nhảy rào | Chạy vào rào/ghế/tường thấp 0,35–1,25 m, dày ≤ 0,9 m → chống tay vọt qua, giữ đà chạy | tự động | tự động | 1/φ² … 1/φ s |
| 🏊 Lội / bơi | Nước sâu 0,25–0,9 m: đi chậm dần (sâu tới đùi còn ≈ 1/φ tốc độ), nhấc gối. Sâu hơn: bơi sải (2 tay quay lệch nửa vòng + đập chân), đứng yên đạp nước; lặn: tay kiểu ếch | — | — | nối `dive.js` sẵn có |
| 🐾 Rón rén | Người thấp xuống, đi chậm 1/φ; **thú hoang bớt sợ** (hệ số sợ 0,38 — `wildlife.js`) → lại gần quan sát/chụp ảnh. Nhảy/chạy/bơi → đứng dậy | C (bật/tắt), giữ Ctrl | nút 🐾 hiện khi có thú trong 21 m hoặc đang rón rén | |
| 🛝 Trượt dốc | Đang đi xuống dốc cỏ/cát/bùn 14°–54° → ngồi trượt: gia tốc g·sinθ − μg·cosθ (μ = 1/φ³), lái trái/phải, Nhảy bật ra giữ đà; hết dốc tự đứng | C | nút 🛝 chỉ hiện khi đang xuống dốc trượt được; khi trượt: ⤴ Bật ra · Đứng | ≤ 13 m/s |
| 🪜 Thang leo / thang dây | Đi vào chân thang (hoặc bơi tới) → bám; **đẩy vào thang = lên, kéo ra = xuống** (không phụ thuộc góc camera); tới đỉnh tự bước lên sàn; tới chân đứng xuống / thả xuống nước; Nhảy = buông | W/S hoặc phím hướng | 🪜 Leo/Xuống thang · trên thang ⬆ ⬇ | leo φ ≈ 1,6 m/s, bậc 0,3 m |
| ⛴️ Đứng trên vật động | Phà, ghe đánh cá, thuyền buồm, ca nô của đội tàu: đứng/đi lại trên boong, tàu chạy/quay/nhấp nhô thì người đi theo — không trượt, không trễ khung; mép boong có thành chắn (nhảy thì qua được → xuống biển bơi). Phà: hết bị “ghim” 1 chỗ, đi dạo tự do | — | — | trôi đo được 0,000 m khi phà chạy 8 m/s |

**Thang trong thế giới:** cầu tàu Làng chài Vịnh Én (từ biển lên) · bến gỗ Hải đăng Mũi Sóng · bến hồ Rừng Học viện Pha Lê (đặt khi khu rừng nạp xong) · **chòi cây ngắm chim** trên cổ thụ khổng lồ Rừng Thiên Định (sàn 3,4 × 3,4 m cao 5 m, thang dây, lan can, biển “Rón rén 🐾 · Ống nhòm 🔭”).

**Nút điện thoại theo ngữ cảnh:** tối đa **2 nút (≈ φ)** cùng lúc, xếp theo ưu tiên, chỉ hiện khi dùng được; nằm ngay trên nút Nhảy (không đè cột nút phương tiện). Máy tính: nhãn phím nhỏ giữa đáy màn hình.

## 2. Kiến trúc (không viết lại phần của nhánh khác)

```
traverse/index.js   lõi: móc nối player.js, hành động T.act, nút ngữ cảnh, phím
traverse/ledge.js   dò mép/rào (5 mẫu dọc hướng đi: mặt đỡ + lưới va chạm chung collide.js) + hành động leo/nhảy rào
traverse/water.js   lội, bơi sải, lặn (tư thế) — vật lý bơi vẫn ở dive.js
traverse/crouch.js  rón rén + trượt dốc
traverse/ladder.js  thang (T.addLadder, T.ladderAtEdge: tự tìm mép sàn) · sites.js: đặt thang + chòi cây
traverse/deck.js    boong động: lưới sàn 0,5 m đo bằng tia từ model tàu (mặt ngửa thấp nhất có khoảng trống ≥ 1,1 m), toạ độ cục bộ
traverse/pose.js    chỉnh xương sau anim.update (KayKit chibi + VRM anime) — dùng chung hệ hoạt ảnh characters.js
traverse/course.js  bãi tập greybox (kiểm thử)
```

Móc nối `player.js` (vài dòng): `TR.pre()` đầu khung → `TR.speedMul` nhân tốc độ → đang có `TR.act` thì bỏ qua đi bộ/trọng lực, act tự đặt vị trí → `ACT.anim()` thay `drivePlayer` → `TR.pose()` sau `anim.update` → `TR.post()` cuối khung. `ocean.js`: `createTraverse(ctx)` ngay sau người chơi; `ctx.traverse.late(dt)` sau `sea.update` (người đi theo tàu đã di chuyển). `dive.js`: không bơi khi đang leo. `pilot.js`: phà dùng boong động. `wildlife.js`: rón rén làm thú ít sợ.

Hiệu năng: không cấp phát mỗi khung; dò mép chỉ khi đang đẩy joystick vào hướng mặt (≤ 5 mẫu); boong: nghịch đảo ma trận 1 lần/khung/tàu gần; thang: 1 lưới gộp/thang; quét thú gần 2 lần/giây.

## 3. Kiểm thử

Kết quả chi tiết: `docs/shots/traverse/ket-qua.json` (máy tính) · `ket-qua-dt.json` (điện thoại 390 × 844). Lần chạy cuối **sau khi ghép nhánh chính** (`f0c52a7`):

| Ca | Máy tính | Điện thoại | Ghi chú |
|---|---|---|---|
| Leo mép 0,6 / 1,0 / 1,6 m | ✅✅✅ | ✅✅✅ | đứng đúng nóc khối |
| Mép 2,2 m: không leo | ✅ | ✅ | phải dùng thang |
| Nhảy rào 0,9 m · tường 1,5 m không qua | ✅ ✅ | ✅ ✅ | |
| Thang tháp 5 m: lên đỉnh / xuống đất | ✅ ✅ | ✅ ✅ | điện thoại: nút 🪜 Xuống thang ở đỉnh, ⬆ ⬇ trên thang (2 nút) |
| Rón rén (≤ 3,4 m/s, nút Đứng) · đứng dậy | ✅ ✅ | ✅ ✅ | |
| Trượt dốc cỏ 32–36° | ✅ | ✅ | nút 🛝 chỉ hiện khi xuống dốc |
| Bơi vào cầu tàu → tự trèo lên | ✅ | ⚠️ 21/22 | lúc đạt lúc trượt trên điện thoại: ghe chạy ra/vào bến che chỗ bơi (đứng dưới thân ghe thì không leo — đúng) |
| Bơi tới thang cầu tàu → lên mặt cầu | ✅ | ✅ | |
| Lội nước sâu 0,5 m chậm lại (×0,65) | ✅ | ✅ | |
| Chạy ra biển giữ Q: bơi trên mặt, không tự lặn | ✅ | ✅ | |
| Phà chạy 8 m/s: đứng yên không trượt (trôi 0,000 m) · đi dạo trên boong | ✅ ✅ | ✅ ✅ | |
| Thang trong thế giới · chòi cây thang dây 5 m | ✅ ✅ | ✅ ✅ | |
| **Tổng** | **20/20** | **21/22** | 0 lỗi console |

**Full-playtest máy tính trên nhánh chính sau khi ghép (`0509418`): 25/29** — bằng mức trước khi ghép (HANDOFF/emote: 25/29). Đỏ: `academy`, `destiny`, `lighthouse` (đỏ sẵn), `bike` (chạy riêng thì đạt, xem dưới).

**Full-playtest máy tính** (lượt trước, trên nhánh riêng) (`tools/full-playtest.mjs --size=desk`, sau khi ghép): 23/29. Đỏ: `academy`, `destiny`, `lighthouse` (đã đỏ từ trước — HANDOFF.md mục 4), `bike`, `broom`, `house`: chạy riêng `--only=bike,broom,house` thì **đạt cả 3** ở nhánh này lẫn nhánh chính gốc → đỏ do trạng thái tích luỹ trong lượt chạy dài (sau 520 s mini game), không do traverse.

## 4. Còn lại / gợi ý

- Hoạt ảnh leo/trèo/bơi là chỉnh xương thủ công trên các clip sẵn có (KayKit chỉ có 12 clip) — đủ cho greybox; khi có clip CC0 leo/bơi (Quaternius “Universal Animation Library” CC0) thì thay vào `act.anim()`.
- Boong động: cabin kín/mái cao được coi là ô chặn; chưa có va chạm với cột buồm/thành cabin ở giữa boong (đi xuyên được vài chỗ trên thuyền buồm).
- Có thể biến bãi tập greybox thành “Sân tập thể chất” thật cạnh trường (bài học: lực, trọng lực, ma sát trên dốc).
