# Cửa hàng đợt 3: phụ kiện đeo, đồ cầm tay, 8 đồ mặc mới, vật phẩm dùng được. Quyết định của Giám đốc thiết kế

Ngày 2026-12-05. Chủ game yêu cầu: "thêm nhiều đồ mới, có thêm cả phụ kiện vật phẩm". Đây là bản thiết kế, chưa sửa code.
Vẫn theo mọi nguyên tắc của đợt 1 và đợt 2 (`thiet-ke-cua-hang.md`, `thiet-ke-cua-hang-dot-2.md`): mỗi món một hình khối, màu chỉ lấy từ PAL, số đo theo φ, ≤ 1.300 tam giác/món đeo, 💎 chỉ đẹp hơn chứ không mạnh hơn, không vũ khí, không đồ đáng sợ, không chép đồ phim/truyện có bản quyền.

Đợt này có 32 món:
- Ô mới **acc** (phụ kiện đeo): 8 món.
- Ô mới **hand** (cầm tay phải): 8 món.
- 8 đồ mặc mới cho các ô cũ.
- Ngăn mới **use** (vật phẩm dùng được, mua theo gói): 8 món.

Ký hiệu giống đợt 2: mọi số đo nhân `s = K.S`; mốc `K.top`, `K.head`, `K.eyeY`, `K.ex`, `K.faceZ`, `K.neckY`, `K.chestY`, `K.chestZ`, `K.shY`, `K.hipsY`, `K.kneeY`, `f = K.footL/footR`, `g0 = f.y − 0.089·s`. Hàm `part`, `M`, `rod`, `star`, `starN`, `shell`, `recolor`, `warp`, `pair`, `strapTo`, `onShell`. Màu `C(k)`, `sh(k, f)`, `mix(a, b, t)`, `NIGHT()`, `PURPLE()`. `kind`: `solid` (mặc định) · `shell` · `glass` · `glow` · `feather`.
Trục root: +y lên, +z trước mặt, +x bên TRÁI nhân vật. Tay phải nằm ở x âm.

---

## 0. Việc cho thợ code, làm trước khi dựng món

1. **Mốc tay trong K** (`measure()` trong `wear-art.js`):
   - `bonesOf`: thêm `handL: raw('leftHand')`, `handR: raw('rightHand')`, `foreL: raw('leftLowerArm')`, `foreR: raw('rightLowerArm')`. Nhân vật học sinh (people-model) dùng `by(...)` theo tên xương thật, thợ code kiểm bằng `tools/wear-probe.mjs`.
   - `K.handL`, `K.handR` = vị trí xương cổ tay trong toạ độ root, đo **ngay lúc gắn** như các mốc khác.
   - `K.dirL`, `K.dirR` = vector đơn vị từ khuỷu tay tới cổ tay (hướng cẳng tay). Lúc đứng thả tay, vector này ≈ (0, −1, 0).
   - Giá trị mặc định khi không đo được (thêm vào `K0`): `handL: V(0.19, 0.8, 0.02)`, `handR: V(−0.19, 0.8, 0.02)`, `dirL = dirR = V(0, −1, 0)`.
   - Vì đồ được dựng theo đúng tư thế đo lúc gắn và `bone.attach` giữ nguyên tư thế đó, nên dù lúc gắn nhân vật đang thả tay hay giơ tay thì đồ vẫn nằm đúng trong lòng bàn tay.
2. **Khung bàn tay `H(K, side)`.** Hàm trả về `Matrix4`. Mọi món cầm tay và đeo cổ tay trong file này đều ghi toạ độ trong khung H:
   - Gốc toạ độ = tâm nắm tay = `K.handR + 0.055s · K.dirR` (cổ tay dịch xuống phía ngón tay một đoạn).
   - Trục **+y** = `−dirR` (hướng lên, về phía khuỷu tay). Trục **+z** = hướng trước mặt (+z root, trực giao hoá với +y). Trục **+x** = tích có hướng của y và z, nên +x hướng vào thân người với tay phải.
   - Món dựng xong thì nhân `H(K, 'R')` rồi gắn xương `handR`. Món ở cổ tay trái dùng `H(K, 'L')` và gắn xương `handL`; với tay trái, +x hướng ra ngoài thân.
   - Toạ độ trong khung H vẫn nhân `s`. Ví dụ "(0, 0.55s, 0.21s)" nghĩa là cao hơn nắm tay 0.55s và ra trước 0.21s.
3. **Hai ô mới `acc` và `hand`** trong `academy/wear.js`: thêm vào danh sách ô ở dòng 51 (`['cape', 'hat', 'shoes', 'pack', 'glasses', 'scarf', 'acc', 'hand']`), vào `lookIds()` / `wx` trong hồ sơ, và vào gói `sendLook` để người chơi khác cũng thấy. Mỗi ô chỉ đeo 1 món.
4. **Lúc nào ẩn đồ cầm tay.** Ẩn món ô `hand` (`visible = false`, không gỡ) khi:
   - đang cưỡi xe đạp, chổi, ván, máy bay, phà (dùng cùng điều kiện ẩn thú cưng ở dòng 117–121 của wear.js);
   - đang cầm đũa phép bắn phép (`magic.hasWand` và đang ngắm);
   - đang chơi nhạc cụ.
   Món ô `acc` có cờ `hatOff: true` thì ẩn khi đang đội mũ (để tai mèo, nơ không xuyên qua mũ).
5. **Nắm tay.** Khi có món ô `hand`, gập các đốt ngón tay phải của VRM (`rightIndexProximal…rightLittleDistal`, xoay z 1.2 rad; ngón cái 0.6 rad) để trông như đang cầm. Bỏ món ra thì trả về như cũ. Nhân vật học sinh không có ngón tay thì bỏ qua bước này.
6. **Phần quay `spin`** (chong chóng, đèn kéo quân). Mục entry thêm trường `spin: { c: V(tâm), ax: V(trục đơn vị), w: tốc độ khi đứng yên (rad/s), run: hệ số theo tốc độ chạy }`.
   - `build()` để riêng phần có `spin` thành 1 lưới, kẹp giữa 2 Group làm trục quay (giống cách làm vạt `sw`).
   - `swingWear` quay thêm `(w + run·speed)·dt` quanh trục `ax`. Lấy `dt` từ `t` của lần gọi trước.
   - Mỗi món chỉ có 1 phần quay, tốn thêm 1 draw call.
7. **Ngăn `use`** trong `catalog.js`. Hàm mới: `U(id, icon, name, gold, pack, desc) => ({ id, tab: 'use', icon, name, price: { gold }, pack, desc })`.
   - Mua 1 lần thì `addItem(id, +pack)`. Server (`server/economy.js`) phải cộng đúng `pack` cái, không phải 1 cái.
   - Túi đồ (`alley-bag.js` và `economy/backpack.js`) thêm mục "🎁 Vật phẩm dùng", mỗi dòng ghi `×số còn`, có nút **Dùng**. Mỗi lần dùng trừ 1, giống `firework()`.
8. **Hàm hiệu ứng chung `useFx`** (file mới `economy/use-fx.js`, nhận `ctx` và `magic`):
   - `prop(group, { life, rise, sway, out })`: thả 1 model nhỏ vào cảnh, cho bay lên với tốc độ `rise` m/s, lắc ngang `sway`, tự thu nhỏ trong `out` giây cuối, rồi gỡ và `dispose` khi hết `life`. Mọi model dựng một lần rồi cache geometry, mỗi lần dùng chỉ clone Mesh.
   - Thời gian chỉ dùng các mốc φ: **0.162 · 0.262 · 0.424 · 0.686 · 1.11 · 1.618 · 2.618 · 4.236 s**. Riêng hạt giống hoa ở lại 21 s.
   - Chống bấm liên tục: mỗi người chơi phải chờ 1.618 s giữa 2 lần Dùng. Cùng một loại hiệu ứng chỉ có tối đa 3 cái đang chạy, cái thứ 4 xoá cái cũ nhất.
   - Mỗi hiệu ứng đang chạy ≤ 1.300 tam giác. Không thêm đèn (PointLight), vì điện thoại chạy không nổi.
   - Đợt này hiệu ứng chỉ hiện trên máy mình. Gửi qua mạng cho người khác thấy (`ctx.net.sendFx(id)`) để đợt sau.

---

## 1. Ô mới `acc`: phụ kiện đeo (8 món)

### 1a. Bảng catalog

| id | gắn | icon | tên | giá | mô tả (1 điều học được) | cờ |
|---|---|---|---|---|---|---|
| acc-kep-buom | head | 🦋 | Kẹp tóc Bướm | 🪙 13 | Hai cánh bướm giống hệt nhau như soi gương: đó là đối xứng trục. Gấp đôi tờ giấy, cắt một nửa hình, mở ra là được con bướm. | |
| acc-no-lua | head | 🎀 | Nơ lụa Vạn Phúc | 🪙 13 | Một sợi tơ rút ra từ kén tằm dài gần 1 km. Làng lụa Vạn Phúc (Hà Đông) dệt lụa tơ tằm đã hơn 1.000 năm. | hatOff |
| acc-hoa-sen | head | 🪷 | Hoa sen cài tóc | 🪙 21 | Mặt lá sen có vô số gai siêu nhỏ, nên giọt nước lăn tròn mà không thấm. Người ta gọi đó là "hiệu ứng lá sen". | |
| acc-tai-meo | head | 🐱 | Băng đô Tai Mèo | 🪙 21 | Mỗi tai mèo có khoảng 32 cơ, nên mèo xoay tai gần nửa vòng để nghe tiếng động mà không cần quay đầu. | hatOff |
| acc-hoa-tai | head | 💧 | Hoa tai Giọt Nước | 🪙 13 | Giọt mưa đang rơi thực ra gần tròn. Hình giọt nước nhọn đầu chỉ là cách vẽ cho dễ nhận ra. | |
| acc-vong-cuom | handL | 📿 | Vòng tay Cầu Vồng | 🪙 8 | 21 hạt cườm xếp đúng thứ tự 7 màu cầu vồng: đỏ, cam, vàng, lục, lam, chàm, tím. Vòng lặp lại 3 lần. | |
| acc-dong-ho | handL | ⌚ | Đồng hồ đeo tay | 🪙 21 | Mỗi ngày kim phút quay 24 vòng, còn kim giờ chỉ quay 2 vòng. | |
| acc-tram-phuong | head | 🐦 | Trâm cài Phượng Hoàng | 💎 13 | Đồ đặc biệt. Long, Lân, Quy, Phụng là "tứ linh", bốn con vật linh thiêng hay được chạm trên mái đình, mái chùa Việt Nam. | hatOff |

Dạng dòng: `W('acc-kep-buom', 'acc', '🦋', 'Kẹp tóc Bướm', 13, '…')`. Món 💎 thì thêm `{ price: { gem: 13 } }` như `cape-hong`.

### 1b. Cách dựng

Đặt món trên đầu: tâm đầu lấy là `Hc = (K.head.x, K.top − 0.11s, K.head.z)` (giống tâm mũ `hat-mo-qua`). Vị trí tai lấy là `(K.head.x ± 0.122s, K.eyeY − 0.02s, K.head.z)`. Hai số này cần chụp `lab` kiểm lại: tóc dài che tai thì đẩy x ra thêm 0.008s.

**acc-kep-buom · Kẹp tóc Bướm** (~200 tam giác, `kind: 'shell'`). Dáng: con bướm dẹt cài **bên thái dương trái**, cánh xoè ra ngoài. Mọi phụ kiện khác đều không có dáng cánh mỏng như thế này.
- 2 cánh trên: `CircleGeometry(0.03s, 9)` scale (1, 0.75), tâm (±0.026s, 0.012s), xoay ±0.5 rad. Màu `rubikB`.
- 2 cánh dưới: `CircleGeometry(0.02s, 7)` tâm (±0.018s, −0.014s). Màu `rubikY`.
- 4 chấm, mỗi cánh 1 chấm: `CircleGeometry(0.006s, 6)` nổi 0.001s. Màu `flowerWhite`.
- Thân: `CylinderGeometry(0.005s, 0.004s, 0.05s, 5)`, màu `ink`, `kind` solid. Râu: 2 `rod` r 0.0015s dài 0.021s. Màu `ink`.
- Cả con bướm đặt tại (K.head.x + 0.118s, K.eyeY + 0.075s, K.head.z + 0.04s), xoay y π/2 (mặt cánh hướng ra ngoài), nghiêng z 0.3 rad.

**acc-no-lua · Nơ lụa Vạn Phúc** (~260 tam giác). Dáng: nơ to sau gáy, hai quai tròn, hai đuôi rủ. Nhìn từ sau lưng là thấy ngay.
- 2 quai: `TorusGeometry(0.04s, 0.014s, 4, 10)` scale z 0.4, tâm (K.head.x ± 0.044s, K.top − 0.07s, K.head.z − 0.125s), mặt nơ hướng ra sau. Màu `rubikR`.
- Nút giữa: `SphereGeometry(0.016s, 8, 6)`, màu `sh('rubikR', 0.618)`.
- 2 đuôi: `BoxGeometry(0.024s, 0.089s, 0.004s)` rủ xuống từ nút, xoay z ±0.2 rad. `warp`: mép dưới khoét chữ V sâu 0.013s. Màu `rubikR`.
- Một sọc vân lụa trên mỗi quai: `recolor`, dải giữa (|y| < 0.004s) màu `mix('rubikR', 'flowerWhite', 0.236)`.

**acc-hoa-sen · Hoa sen cài tóc** (~320 tam giác). Dáng: bông sen hé nở 2 tầng cánh, có lá đỡ, cài **bên thái dương phải**. Đối xứng với kẹp bướm ở bên trái, nên đeo món nào cũng nhận ra từ xa.
- 8 cánh ngoài: `ConeGeometry(0.014s, 0.044s, 4)` dẹt z × 0.38, xếp vòng quanh tâm, mỗi cánh ngả ra ngoài 0.5 rad.
- 5 cánh trong: như cánh ngoài nhưng dài 0.034s, ngả 0.2 rad, xoay so le.
- Màu cánh: `recolor` từ `flowerWhite` ở gốc tới `flowerPink` ở đầu cánh.
- Gương sen: `CylinderGeometry(0.01s, 0.012s, 0.008s, 8)`, màu `rubikY`.
- Lá: `CircleGeometry(0.03s, 10)` nằm sau bông, mép `warp` gợn nhẹ 0.004s, `kind: 'shell'`, màu `leaf`.
- Đặt tại (K.head.x − 0.118s, K.eyeY + 0.07s, K.head.z + 0.03s), mặt bông hướng ra ngoài (xoay y −π/2), nghiêng 0.382 rad.

**acc-tai-meo · Băng đô Tai Mèo** (~260 tam giác, `hatOff`). Dáng: vòng băng đô vắt qua đỉnh đầu, hai tai tam giác dựng đứng. Bóng nhìn có 2 gai nhọn trên đỉnh, nhưng thấp hơn mũ chóp nhiều.
- Băng: `TorusGeometry(0.15s, 0.006s, 4, 21, π)` dựng đứng trong mặt phẳng x–y, tâm (K.head.x, K.top − 0.155s, K.head.z + 0.015s). Màu `iron`.
- 2 tai: `ConeGeometry(0.036s, 0.055s, 3)` dẹt z × 0.4, đặt trên băng ở góc ±0.55 rad tính từ đỉnh. Màu `mix('wood', 'sand', 0.382)` (lông mèo mướp).
- Lòng tai: `ConeGeometry(0.022s, 0.034s, 3)` dẹt, lệch về trước 0.004s. Màu `flowerPink`.

**acc-hoa-tai · Hoa tai Giọt Nước** (~160 tam giác cho 2 bên). Dáng: hai giọt nước trong suốt đung đưa dưới dái tai.
- Móc: `rod` r 0.0015s dài 0.013s, đi từ tai xuống. Màu `brass`.
- Hạt nối: `IcosahedronGeometry(0.006s, 0)`, màu `brass`.
- Giọt nước: `SphereGeometry(0.014s, 8, 6)`, `warp` vuốt nhọn phần trên (với v.y > 0: x, z × (1 − v.y / 0.014s)). Đặt tại (K.head.x ± 0.122s, K.eyeY − 0.075s, K.head.z + 0.005s). `kind: 'glass'`, màu `glass`. Bên trong có lõi `IcosahedronGeometry(0.005s, 0)` màu `flowerWhite` để nhìn thấy được trên nền trời.

**acc-vong-cuom · Vòng tay Cầu Vồng** (~420 tam giác, cổ tay trái, khung `H(K, 'L')`). Dáng: chuỗi hạt tròn 7 màu quanh cổ tay.
- 21 hạt `IcosahedronGeometry(0.0075s, 0)` trên vòng bán kính 0.036s, nằm trong mặt phẳng x–z của khung H, tâm (0, 0.089s, 0) (từ nắm tay lên phía cổ tay).
- Màu theo thứ tự lặp 3 lần: `rubikR`, `rubikO`, `rubikY`, `rubikG`, `rubikB`, `NIGHT()` (chàm), `PURPLE()` (tím).
- Nút buộc: 1 hạt `brass` to hơn (0.01s) chen giữa hạt thứ 21 và hạt thứ 1.

**acc-dong-ho · Đồng hồ đeo tay** (~300 tam giác, cổ tay trái, khung `H(K, 'L')`). Dáng: dây da quanh cổ tay, mặt tròn quay ra phía ngoài.
- Dây: `CylinderGeometry(0.037s, 0.037s, 0.016s, 16, 1, true)`, trục theo +y của khung H, tâm (0, 0.089s, 0). `kind: 'shell'`, màu `woodD`.
- Vỏ: `CylinderGeometry(0.021s, 0.021s, 0.008s, 16)` nằm trên dây ở phía +x (mặt ngoài cổ tay), mặt hướng ra +x. Màu `brass`.
- Mặt số: `CircleGeometry(0.018s, 16)` nổi 0.001s. Màu `flowerWhite`.
- 4 vạch tại 12, 3, 6, 9 giờ: `BoxGeometry(0.002s, 0.005s, 0.001s)`. Màu `ink`.
- 2 kim: `BoxGeometry(0.0025s, 0.012s, 0.001s)` (kim giờ) và `BoxGeometry(0.002s, 0.016s, 0.001s)` (kim phút), đặt cố định chỉ **10 giờ 10 phút**. Màu `ink`.
- Núm vặn: `CylinderGeometry(0.003s, 0.003s, 0.005s, 6)` ở vị trí 3 giờ. Màu `brass`.

**acc-tram-phuong 💎 · Trâm cài Phượng Hoàng** (~540 tam giác, `hatOff`). Dáng: cây trâm cắm chéo qua búi tóc sau đầu. Đầu trâm là chim phượng nhỏ có đuôi 5 lông cong, dưới chim treo 3 chuỗi ngọc đung đưa.
- Thân trâm: `rod` r 0.004s dài 0.144s, từ (K.head.x + 0.055s, K.top − 0.05s, K.head.z − 0.13s) chéo xuống (K.head.x − 0.07s, K.top − 0.12s, K.head.z − 0.11s). Màu `brass`.
- Chim phượng ở đầu trâm phía trên:
  - thân: `SphereGeometry(0.016s, 8, 6)` scale (1, 0.8, 1.6);
  - cổ và đầu: `ConeGeometry(0.008s, 0.021s, 5)` chĩa lên;
  - 2 cánh: `ConeGeometry(0.012s, 0.034s, 3)` dẹt, xoè hai bên;
  - 5 lông đuôi: `ConeGeometry(0.006s, 0.055s…0.089s, 3)` dẹt z × 0.3, cong xuống theo dãy góc 0.2·i rad.
  - Màu: `recolor` từ `brass` ở gốc qua `rubikR` tới `flowerYellow` ở đầu lông. Cả chim `kind: 'glow'`.
- 3 chuỗi ngọc: mỗi chuỗi `rod` r 0.001s dài 0.034s, 0.055s, 0.034s, cuối có `IcosahedronGeometry(0.007s, 0)` màu `flowerWhite`.

---

## 2. Ô mới `hand`: cầm tay phải (8 món)

Chọn 8: ô giấy, quạt nan, đèn ông sao, chong chóng, diều giấy, cần câu tre, kính lúp, và đèn kéo quân 💎.
Không chọn vợt cầu lông: cán dài thẳng đứng dễ xuyên vào đùi khi chạy, và đèn kéo quân là món Việt hơn.
Mọi toạ độ dưới đây tính trong **khung H của tay phải**: +y lên, +z ra trước, +x vào thân. Món nào cũng phải **nghiêng ra ngoài (−x) hoặc ra trước (+z)** cho khỏi đâm vào thân, đùi.

### 2a. Bảng catalog

| id | icon | tên | giá | mô tả (1 điều học được) |
|---|---|---|---|---|
| hand-o-giay | ☂️ | Ô giấy dầu | 🪙 21 | Giấy được quét dầu nên nước mưa không thấm qua: dầu và nước không hoà tan vào nhau. |
| hand-quat-nan | 🪭 | Quạt nan | 🪙 13 | Quạt làm mồ hôi bay hơi nhanh hơn. Mồ hôi bay hơi mang theo hơi nóng của da, nên em thấy mát. |
| hand-den-ong-sao | 🌟 | Đèn ông sao | 🪙 21 | Đêm rằm tháng Tám, Mặt Trăng nằm phía đối diện Mặt Trời nên cả mặt trăng được chiếu sáng: trăng tròn. |
| hand-chong-chong | 🌀 | Chong chóng giấy | 🪙 8 | Gió đẩy vào cánh nghiêng làm chong chóng quay. Tua-bin gió phát điện cũng quay theo cách này. Em chạy càng nhanh, chong chóng quay càng nhanh. |
| hand-dieu-giay | 🪁 | Diều giấy | 🪙 13 | Gió thổi vào mặt diều nghiêng tạo lực nâng diều lên. Đuôi diều giữ cho diều không lộn vòng. |
| hand-can-cau | 🎣 | Cần câu tre | 🪙 13 | Phao nổi vì nó nhẹ hơn lượng nước mà nó chiếm chỗ. Đó là định luật Ác-si-mét. |
| hand-kinh-lup | 🔍 | Kính lúp | 🪙 13 | Thấu kính lồi bẻ cong ánh sáng nên vật nhìn to hơn. Đừng bao giờ soi Mặt Trời qua kính lúp: nắng hội tụ có thể gây cháy và làm hỏng mắt. |
| hand-den-keo-quan | 🏮 | Đèn kéo quân | 💎 21 | Đồ đặc biệt. Hơi nóng bay lên làm tán giấy trên đỉnh quay, kéo theo vòng hình cá chép chạy quanh đèn. Đây là đèn Trung Thu cổ của Việt Nam. |

Dạng dòng: `W('hand-o-giay', 'hand', '☂️', 'Ô giấy dầu', 21, '…')`.

### 2b. Cách dựng

**hand-o-giay · Ô giấy dầu** (~280 tam giác). Dáng: ô mở **che trên đầu**. Cán chéo vào trong và ra trước, nên tán ô nằm trên đỉnh đầu mà cán không đâm vào vai.
- Tay cầm: `CylinderGeometry(0.014s, 0.014s, 0.1s, 6)` từ y −0.05s tới 0.05s. Màu `woodD`.
- Cán: `rod` r 0.007s từ (0, 0.05s, 0) tới đỉnh `T = (0.089s, 0.95s, 0.144s)`. Màu `wood`.
- Tán: `ConeGeometry(0.34s, 0.144s, 21, 2, true)`, đỉnh nón trùng T, trục nón theo hướng cán. `kind: 'shell'`.
  - Màu tán: `recolor` theo bán kính. Phần lớn màu `rubikR`. Một vòng hoa văn rộng 0.021s ở bán kính 0.618·R màu `flowerYellow`. Mặt trong tán màu `sh('rubikR', 0.618)` (với shell hai mặt cùng màu thì chấp nhận được).
- Vành tán: `TorusGeometry(0.34s, 0.005s, 3, 21)`. Màu `woodD`.
- Núm đỉnh: `SphereGeometry(0.016s, 6, 4)` tại T. Màu `woodD`.

**hand-quat-nan · Quạt nan** (~210 tam giác). Dáng: quạt giấy xoè nửa hình quạt, dựng thẳng trên nắm tay, mặt quạt hướng ra trước và ra ngoài.
- Góc xoè = **137.5°**, tức góc vàng 2π/φ².
- Giấy: `RingGeometry(0.07s, 0.21s, 13, 1, θ0, 2.4)` với θ0 = π/2 − 1.2 (đối xứng quanh trục +y). Đinh quạt ở (0, 0.03s, 0.02s). Mặt quạt xoay y −0.4 rad cho quay ra ngoài. `kind: 'shell'`.
  - Màu giấy: `flowerWhite`, viền ngoài rộng 0.021s màu `rubikR` (`recolor` theo bán kính), 13 ô giấy xen kẽ đậm nhạt 0.95.
- 13 nan: `rod` r 0.003s từ đinh ra bán kính 0.21s. Màu `wood`.
- Đinh: `CylinderGeometry(0.008s, 0.008s, 0.012s, 6)`. Màu `brass`.

**hand-den-ong-sao · Đèn ông sao** (~310 tam giác). Dáng: cán tre chĩa lên và ra trước, đầu cán là ngôi sao 5 cánh đỏ phát sáng nhẹ, viền khung vàng.
- Cán: `rod` r 0.006s từ (0, −0.03s, 0) tới đỉnh `T = (−0.03s, 0.55s, 0.21s)`. Màu `mix('meadow', 'sand', 0.5)` (tre khô). Thêm 3 đốt tre `TorusGeometry(0.007s, 0.002s, 3, 8)` chia đều.
- Sao: `star(0.12s, 0.034s)` có tâm cao hơn T một đoạn 0.12s. Mặt sao xoay y −π/4 (nhìn được từ trước và từ bên). `kind: 'glow'`, màu `rubikR`.
- Khung: 10 `rod` r 0.003s nối 10 đỉnh của sao, mặt trước. Màu `flowerYellow`.
- Tua giấy: ở 2 cánh dưới, mỗi cánh 3 `ConeGeometry(0.006s, 0.08s, 3)` mũi chĩa xuống. Màu `flowerYellow`.
- Lõi đèn: `IcosahedronGeometry(0.021s, 0)` ở tâm sao, `kind: 'glow'`, màu `lampGlow`.

**hand-chong-chong · Chong chóng giấy** (~140 tam giác, có `spin`). Dáng: que dựng đứng, đầu que có 4 cánh giấy 4 màu Rubik, mặt cánh hướng ra trước để đón gió khi chạy.
- Que: `rod` r 0.005s từ (0, −0.03s, 0) tới `T = (−0.02s, 0.34s, 0.055s)`. Màu `shutter`.
- 4 cánh: `CircleGeometry(0.07s, 3)` (hình tam giác). Cánh thứ i xoay i·π/2 quanh trục +z tại T, nghiêng 0.4 rad quanh trục bán kính (tạo góc đón gió). `kind: 'shell'`. Màu lần lượt `rubikR`, `rubikY`, `rubikB`, `rubikG`.
- Đinh trục: `SphereGeometry(0.01s, 6, 4)` tại T. Màu `brass`.
- **spin**: phần 4 cánh và đinh, `c = T`, `ax = +z` của khung H, `w = 0.618` rad/s, `run = 1.618`. Đứng yên thì quay chậm, chạy 13 m/s thì quay khoảng 21 rad/s.

**hand-dieu-giay · Diều giấy** (~260 tam giác). Dáng: em cầm ống cuộn dây, con diều hình thoi bay sau lưng, cao hơn đầu, có đuôi 5 nơ.
- Ống cuộn: `CylinderGeometry(0.021s, 0.021s, 0.055s, 8)` nằm ngang trong lòng tay (khung H, xương `handR`). Màu `woodD`.
- Diều và dây gắn **xương `chest`, có `sw: 1`**. Không gắn tay, vì tay vung khi chạy làm diều giật. Gắn ngực có `sw` thì khi chạy diều tự ngả ra sau, đúng như diều bay theo gió.
  - Vị trí diều (toạ độ root): `D = (−0.21s, K.top + 0.38s, K.chestZ − 0.55s)`.
  - Thân diều: `CircleGeometry(0.144s, 4)` scale (0.618, 1), mặt diều quay ra sau và ngửa lên 0.382 rad. `kind: 'shell'`, màu `rubikY`. Hình thoi nhỏ ở giữa `CircleGeometry(0.055s, 4)` nổi 0.001s, màu `rubikR`.
  - 2 nan chéo: `rod` r 0.003s. Màu `woodD`.
  - Dây: 1 `rod` r 0.0015s từ vị trí tay lúc đứng (`K.handR`) tới D. Màu `flowerWhite`.
  - Đuôi: 5 nơ, mỗi nơ là 2 `ConeGeometry(0.01s, 0.021s, 3)` dẹt chụm mũi. Đặt trên đường cong rủ từ đáy diều xuống 0.34s, cong dạng y = −t, x = 0.055s·sin(πt). Màu xen kẽ `rubikR` và `rubikB`.

**hand-can-cau · Cần câu tre** (~250 tam giác). Dáng: cần tre chĩa ra trước, chếch lên 50°, dây thả thẳng xuống, cuối dây là phao đỏ trắng. **Không có lưỡi câu**: cuối dây chỉ có phao và một hòn chì tròn, để không có vật nhọn.
- Cần: `CylinderGeometry(0.004s, 0.011s, L, 6)` (thon dần lên ngọn) từ (0, −0.1s, −0.03s) tới ngọn `T = (−0.04s, 0.57s, 0.68s)`. L ≈ 0.89s. 3 đốt tre `TorusGeometry` như đèn ông sao. Màu `mix('meadow', 'sand', 0.5)`.
- Máy câu: `CylinderGeometry(0.018s, 0.018s, 0.013s, 8)` ở sát trên tay, trục theo x. Màu `iron`.
- Dây: `rod` r 0.0015s từ T thẳng xuống 0.55s. Đây là hướng −y của khung H, tức thẳng xuống đất khi thả tay. Màu `flowerWhite`.
- Phao: `SphereGeometry(0.016s, 8, 6)` ở giữa dây. `recolor` nửa trên `rubikR`, nửa dưới `flowerWhite`.
- Chì: `IcosahedronGeometry(0.008s, 0)` ở cuối dây. Màu `ironL`.

**hand-kinh-lup · Kính lúp** (~300 tam giác). Dáng: cán gỗ trong nắm tay, vòng kính tròn vành đồng ở trên, mặt kính hướng ra trước và ra ngoài.
- Cán: `CylinderGeometry(0.011s, 0.013s, 0.1s, 8)` từ y −0.05s tới 0.05s. Màu `wood`.
- Cổ nối: `CylinderGeometry(0.008s, 0.008s, 0.021s, 6)` ở y 0.06s. Màu `brass`.
- Vành: `TorusGeometry(0.055s, 0.009s, 5, 21)` tâm (−0.01s, 0.125s, 0.02s), xoay y −0.6 rad. Màu `brass`.
- Mắt kính: 2 `CircleGeometry(0.055s, 21)` quay lưng vào nhau, vì vật liệu `glass` chỉ vẽ một mặt. `kind: 'glass'`, màu `glass`.

**hand-den-keo-quan 💎 · Đèn kéo quân** (~620 tam giác, có `spin`). Dáng: lồng đèn lục giác giấy vàng trong mờ treo ở đầu cán ngắn. Bên trong có vòng hình 5 con cá chép đen chạy quanh, đáy có tua đỏ.
- Cán: `rod` r 0.006s từ (0, −0.03s, 0) tới `T = (−0.02s, 0.38s, 0.18s)`. Màu `woodD`. Móc: `rod` từ T xuống 0.034s.
- Lồng: `CylinderGeometry(0.089s, 0.089s, 0.144s, 6, 1, true)`, tâm dưới T một đoạn 0.034s + 0.072s. `kind: 'glass'`, màu `mix('lampGlow', 'flowerYellow', 0.382)`.
- Khung: 2 `TorusGeometry(0.089s, 0.006s, 3, 6)` ở miệng trên và đáy lồng, cộng 6 `rod` r 0.003s dọc theo 6 cạnh. Màu `rubikR`.
- Trống quay bên trong: `CylinderGeometry(0.055s, 0.055s, 0.1s, 8, 1, true)`, `kind: 'glow'`, màu `lampGlow`.
  - 5 con cá chép dán trên mặt trống. Mỗi con gồm thân `ConeGeometry(0.012s, 0.034s, 4)` nằm ngang và đuôi `ConeGeometry(0.008s, 0.013s, 3)` dẹt. Màu `ink`.
  - Tán quay trên đỉnh trống: 8 cánh `CircleGeometry(0.03s, 3)` nghiêng 0.4 rad. Màu `flowerYellow`.
- **spin**: trống, cá và tán; trục +y của lồng; `w = 0.618` rad/s; `run = 0`. Đèn này quay nhờ hơi nóng chứ không nhờ chạy.
- Tua đáy: 6 `ConeGeometry(0.006s, 0.055s, 3)`, mỗi góc lục giác 1 cái. Màu `rubikR`.
- Trong game đèn sáng bằng "bóng đèn", không có ngọn lửa thật. Toast lần đầu đeo: "Đèn kéo quân xưa thắp bằng nến, người lớn phải trông."

---

## 3. 8 đồ mặc mới cho các ô cũ

### 3a. Bảng catalog

| id | slot | icon | tên | giá | mô tả (1 điều học được) | col |
|---|---|---|---|---|---|---|
| hat-noi | hat | 🎨 | Mũ nồi Hoạ Sĩ | 🪙 13 | Từ 3 màu cơ bản pha ra được nhiều màu khác: đỏ + vàng = cam, vàng + lam = lục, lam + đỏ = tím. | #2f3a6b |
| hat-bao-hiem | hat | ⛑️ | Mũ bảo hiểm xe đạp | 🪙 21 | Đội mũ bảo hiểm vừa đầu và cài quai mỗi khi đi xe giúp giảm rất nhiều chấn thương đầu nặng khi ngã. | #f0c232 |
| cape-ao-phao | cape | 🦺 | Áo phao cứu sinh | 🪙 21 | Áo phao giữ đầu em nổi khỏi mặt nước, còn gối cổ giữ mặt ngửa lên để thở. Đi thuyền luôn phải mặc áo phao, kể cả khi biết bơi. | #ef8530 |
| glass-3d | glasses | 🕶️ | Kính 3D Đỏ–Xanh | 🪙 13 | Hai mắt em cách nhau khoảng 6 cm nên mỗi mắt thấy hình hơi lệch nhau. Kính đỏ–xanh cho mỗi mắt một hình riêng, rồi não ghép lại thành hình nổi. | v: 'glass-3d' |
| scarf-huy-chuong | scarf | 🥇 | Huy chương Vàng | 🪙 21 | Việt Nam dự Olympic Toán học quốc tế lần đầu năm 1974 và giành huy chương vàng ngay năm đó. | — |
| shoe-chan-nhai | shoes | 🐸 | Chân nhái lặn | 🪙 13 | Chân nhái làm mặt đẩy nước rộng ra nên bơi nhanh mà ít tốn sức, giống màng chân của ếch nhái. | #f0c232 |
| bag-tui-coi | pack | 👜 | Túi cói Nga Sơn | 🪙 13 | Cây cói mọc ở vùng nước lợ cửa sông. Chiếu cói, túi cói Nga Sơn (Thanh Hoá) nổi tiếng khắp nước. | #e8c391 |
| bag-gau-bong | pack | 🧸 | Ba lô Gấu Bông | 🪙 34 | Khi ngủ đông, tim gấu đập chậm lại, chỉ còn khoảng 8–13 nhịp mỗi phút để tiết kiệm năng lượng suốt mùa lạnh. | #a8744a |

Kính: thêm `'glass-3d': 'glass-3d'` vào `GLASS_ID`. Áo phao: thêm cờ `keepUniform: true`, nghĩa là **mặc ngoài áo đồng phục, không tháo áo đồng phục**. Thợ code thêm nhánh này trong `vrm-outfit`. Cờ này cũng giải quyết luôn chuyện lộ đồ bó của mẫu `vita` ghi ở đợt 2.

### 3b. Cách dựng

**hat-noi · Mũ nồi Hoạ Sĩ** (~300 tam giác). Dáng: **chiếc bánh dẹt** lệch hẳn sang bên phải, có núm nhỏ trên đỉnh và 3 giọt sơn. Mũ len đợt 1 là vòm ôm đầu, còn mũ nồi là đĩa phẳng nghiêng.
- Thân: `SphereGeometry(0.16s, 16, 5, 0, 2π, 0, 0.32π)` scale y 0.382, tâm (K.head.x − 0.02s, K.top − 0.035s, K.head.z − 0.01s), nghiêng z −0.236 rad (xuống phía tay phải). Màu `NIGHT()`.
- Đai: `TorusGeometry(0.128s, 0.008s, 3, 16)` ở mép dưới. Màu `sh('rubikB', 0.382)`.
- Núm: `CylinderGeometry(0.006s, 0.008s, 0.021s, 5)` ở đỉnh. Màu `NIGHT()`.
- 3 giọt sơn trên mặt mũ: `CircleGeometry(0.013s, 8)` warp mép gợn, nổi 0.001s, xếp trên 3 đỉnh một tam giác. Màu `rubikR`, `rubikY`, `rubikB`.

**hat-bao-hiem · Mũ bảo hiểm xe đạp** (~520 tam giác). Dáng: vỏ hình trứng dài trước–sau, có **4 sống gió chạy dọc** từ trán ra gáy, lưỡi trai ngắn, đèn hậu đỏ, quai cài dưới cằm. Bóng nhìn có sọc dọc, không giống mũ nào trước.
- Vỏ: `SphereGeometry(0.165s, 16, 7, 0, 2π, 0, 0.47π)` scale (1, 0.89, 1.14), tâm (K.head.x, K.top − 0.125s, K.head.z − 0.01s). Màu `rubikY`.
- 4 sống gió: `TorusGeometry(0.168s, 0.008s, 3, 13, 0.75π)` dựng đứng trong mặt phẳng y–z, đặt ở x = ±0.034s và ±0.089s, cùng tâm và cùng scale với vỏ. Màu `ink`.
- Lưỡi trai: `CylinderGeometry(0.17s, 0.17s, 0.008s, 12, 1, false, −0.5, 1.0)` ở mép trước, chúc xuống 0.15 rad. Màu `sh('rubikY', 0.618)`.
- Đèn hậu: `BoxGeometry(0.03s, 0.013s, 0.008s)` ở gáy. `kind: 'glow'`, màu `rubikR`. Đây là chi tiết an toàn khi đạp xe tối nên giữ lại.
- Quai: 2 `rod` r 0.003s đi từ mép vỏ ở tai, ngay trước tai, tới (K.head.x, K.eyeY − 0.12s, K.faceZ − 0.02s). Khoá cài `BoxGeometry(0.013s, 0.008s, 0.006s)`. Màu `ink`.

**cape-ao-phao · Áo phao cứu sinh** (~640 tam giác, `keepUniform`). Dáng: áo ghi-lê phồng ngắn ngang hông, **gối cổ tròn to** quanh gáy, có dải phản quang và cái còi. Mọi áo trước đều là vạt vải rủ, còn áo phao là khối phồng cứng.
- Thân: `shell({ yT: K.shY − 0.03s, yB: K.hipsY + 0.05s, rT: 0.16s, rB: 0.165s, cz: K.chestZ, th: 2π, nA: 21, nY: 3, sz: 0.75 })`. `kind: 'shell'`, màu `rubikO`.
  - `yT` thấp hơn khớp vai, để khoét nách mà tay thả xuống không xuyên áo.
- 6 múi phồng: 3 tầng trước và 3 tầng sau, `TorusGeometry(0.163s, 0.021s, 4, 21)` scale z 0.75, nằm ngang ở 3 mức chia đều thân. Màu `rubikO`. Múi phồng tạo bóng gợn như phao thật.
- 2 dải phản quang: `TorusGeometry(0.168s, 0.006s, 3, 21)` scale z 0.75, nằm giữa các múi. Màu `flowerWhite`.
- Gối cổ: `TorusGeometry(0.089s, 0.034s, 6, 13)` nằm ngang ở K.neckY − 0.02s, scale z 1.1. Màu `rubikO`.
- 2 quai vai: `BoxGeometry(0.034s, 0.012s, 0.2s)` vắt qua vai, nối mép trước với mép sau. Màu `rubikO`.
- Khoá trước ngực: 2 `BoxGeometry(0.034s, 0.021s, 0.008s)`. Màu `iron`. Đai ngang: `rod` r 0.005s. Màu `rubikB`.
- Còi: `CylinderGeometry(0.008s, 0.006s, 0.034s, 6)` treo ngực trái (+x), dây `rod` ngắn. Màu `flowerYellow`.

**glass-3d · Kính 3D Đỏ–Xanh** (~180 tam giác). Dáng: gọng bìa phẳng chữ nhật màu trắng, mắt trái đỏ, mắt phải xanh. Không giống gọng tròn, cốc phi công, mặt lặn hay ngôi sao của các kính trước.
- Gọng: làm 5 thanh cho mắt kính lộ ra, không dùng một tấm đặc che mất mắt kính.
  - Thanh trên và thanh dưới: `BoxGeometry(0.17s, 0.008s, 0.006s)` ở y = K.eyeY ± 0.021s.
  - 3 thanh đứng (trái, cầu mũi, phải): `BoxGeometry(0.008s, 0.05s, 0.006s)` ở x = K.head.x + 0 và ± 0.085s.
  - Tất cả ở z = K.faceZ + 0.016s. Màu `flowerWhite`.
- 2 mắt kính: `BoxGeometry(0.075s, 0.034s, 0.002s)`, `kind: 'glass'`. Mắt trái nhân vật (+x) màu `rubikR`. Mắt phải (−x) màu `mix('glass', 'shutter', 0.382)` (xanh lơ).
- 2 càng: `BoxGeometry(0.004s, 0.008s, 0.12s)` chạy ra sau tai. Màu `flowerWhite`.

**scarf-huy-chuong · Huy chương Vàng** (~260 tam giác). Dáng: dải ruy băng hình chữ V từ sau cổ xuống ngực, đầu dải là đồng huy chương tròn có ngôi sao nổi.
- Vòng sau cổ: `TorusGeometry(0.1s, 0.006s, 3, 13, π)`, nửa vòng phía sau. Màu `rubikB`.
- 2 dải: `BoxGeometry(0.021s, L, 0.003s)`, mỗi dải nối từ (±0.07s, K.neckY − 0.01s, K.chestZ + 0.06s) tới (0, K.chestY − 0.03s, K.chestZ + 0.12s), xoay theo hướng nối (dùng cùng phép đặt với `rod`). Dải trái màu `rubikR`, dải phải `rubikB`, mỗi dải có sọc giữa `flowerWhite` rộng 0.006s (`recolor`).
- Huy chương: `CylinderGeometry(0.034s, 0.034s, 0.006s, 21)` mặt hướng ra trước, tâm (0, K.chestY − 0.067s, K.chestZ + 0.125s). Màu `brass`.
- Viền: `TorusGeometry(0.034s, 0.003s, 3, 21)`. Màu `sh('brass', 0.8)`.
- Sao nổi giữa huy chương: `star(0.016s, 0.003s)`. Màu `flowerYellow`.

**shoe-chan-nhai · Chân nhái lặn** (~500 tam giác/đôi, `pair()`). Dáng: túi chân ôm bàn chân, phía trước là lá chân vịt dài, loe rộng, mũi vểnh. Món giày duy nhất dài vượt hẳn mũi chân.
- Túi chân: `SphereGeometry(0.055s, 10, 6)` scale (0.9, 0.7, 1.6), tâm (f.x, g0 + 0.04s, f.z + 0.04s). Màu `ink`.
- Lá: `BoxGeometry(0.1s, 0.008s, 0.26s, 3, 1, 4)`, tâm z = f.z + 0.06s + 0.13s, đáy ở g0 + 0.004s.
  - `warp` theo t từ 0 (gót lá) tới 1 (mũi lá): bề ngang × (1 + 0.618·t); y += 0.021s·t² (vểnh lên cho khỏi cạ đất khi bước); mép mũi lá khoét chữ V sâu 0.034s ở giữa.
  - Màu `rubikY`.
- 2 gân dọc lá: `BoxGeometry(0.008s, 0.01s, 0.21s)` cùng `warp`. Màu `rubikO`.
- Quai gót: `TorusGeometry(0.045s, 0.007s, 3, 9, π)` dựng sau gót. Màu `ink`.

**bag-tui-coi · Túi cói Nga Sơn** (~380 tam giác). Dáng: túi hình thang dẹt **đeo chéo** từ vai trái xuống hông phải, nằm phía trước bên hông. Mọi ba lô trước đều đeo sau lưng.
- Túi: `CylinderGeometry(0.089s, 0.11s, 0.144s, 4, 3)` xoay y π/4, scale z 0.34 (thành hình thang dẹt, đáy rộng). Tâm (−0.14s, K.hipsY + 0.07s, K.chestZ + 0.03s). **Gắn xương `hips`** để túi đi theo hông, không theo ngực.
- Vân đan: `recolor` 5 dải ngang xen kẽ `sand` và `mix('sand', 'wood', 0.382)`. Dải ở độ cao 0.618 của túi (đường vàng) đổi sang `rubikR` (cói nhuộm).
- Miệng túi: `TorusGeometry` dẹt theo miệng túi. Màu `woodD`.
- Quai chéo: các đoạn `rod` r 0.006s, gắn xương `chest`, đi từ `strapTo(K, 1)` chéo qua ngực tới mép túi (−0.12s, K.hipsY + 0.15s, K.chestZ + 0.1s). Thêm 1 đoạn sau lưng từ `strapTo(K, 1)` về hông phải. Màu `woodD`.

**bag-gau-bong · Ba lô Gấu Bông** (~760 tam giác). Dáng: chú gấu ngồi **ôm sau lưng**, hai tay gấu vắt qua vai thay cho quai ba lô, đầu gấu nhô trên vai nhìn ra sau. Không có ba lô nào trước đây có hình con vật.
- Đặt theo z của `bag-cam`: `zb = K.chestZ − (K.back || 0) − 0.14s − 0.075s`.
- Thân: `SphereGeometry(0.1s, 12, 8)` scale (1, 1.2, 0.75) tại (0, K.chestY − 0.12s, zb). Màu `wood`.
- Mảng bụng (áp vào lưng em, ít khi thấy) và mõm: `mix('wood', 'sand', 0.618)`.
- Đầu: `SphereGeometry(0.075s, 12, 8)` tại (0, K.chestY + 0.06s, zb − 0.02s), mặt hướng −z.
- Mõm: `SphereGeometry(0.03s, 8, 6)`. Mũi: `SphereGeometry(0.01s, 6, 4)` màu `ink`. 2 mắt: `IcosahedronGeometry(0.008s, 0)` màu `ink`.
- 2 tai: `SphereGeometry(0.026s, 8, 6)` scale z 0.6. Lòng tai: `CircleGeometry(0.014s, 8)` màu `flowerPink`.
- 2 tay ôm: mỗi tay 2 đoạn `CapsuleGeometry(0.024s, 0.12s, 3, 6)`, đi từ vai gấu qua `strapTo(K, ±1)` xuống trước ngực (±0.07s, K.chestY + 0.02s, K.chestZ + 0.1s). Bàn tay gấu là cục tròn `SphereGeometry(0.026s, 8, 6)`. Màu `wood`.
- 2 chân: `SphereGeometry(0.034s, 8, 6)` ở đáy thân. Gan bàn chân `CircleGeometry(0.018s, 8)` màu `flowerPink`.

### 3c. Kiểm tra trùng dáng với đợt 1 và đợt 2

| ô | đã có | đợt 3 | nét bóng phân biệt |
|---|---|---|---|
| hat | chóp gập, nón lá, mũ len, khăn đóng, quai thao, mỏ quạ | mũ nồi (đĩa dẹt nghiêng), mũ bảo hiểm (trứng 4 sống dọc) | đĩa nghiêng một bên · sọc dọc |
| cape | 7 áo choàng, áo dài, Chim Lạc | áo phao (khối phồng + gối cổ) | ngắn, cứng, cổ tròn to |
| glasses | tròn, phi công, kính lặn, kính sao | kính 3D (gọng bìa chữ nhật) | thẳng góc, 2 màu đỏ/xanh |
| scarf | khăn len, khăn rằn, vòng hoa, cổ xếp | huy chương (chữ V + đĩa) | dải hẹp + một đĩa tròn trước ngực |
| shoes | giày cánh, guốc, ủng vịt, dép tổ ong, bata | chân nhái | dài vượt mũi chân gấp đôi |
| pack | cặp, gùi, ốc, khối Rubik, bình khí | túi cói đeo chéo, gấu bông ôm lưng | nằm trước hông · hình con vật |
| acc (mới) | — | bướm trái, sen phải, nơ sau, tai trên, giọt dưới tai, trâm chéo búi, 2 món cổ tay | mỗi món một vị trí riêng trên người |
| hand (mới) | — | tán trên đầu, quạt xoè, sao, chong chóng, diều trên lưng, cần chĩa trước, vòng kính, lồng lục giác | mỗi món một bóng riêng ở bên phải |

Ngân sách nặng nhất có thể đeo cùng lúc trong đợt 3 (áo phao + mũ bảo hiểm + kính 3D + huy chương + chân nhái + gấu bông + trâm phượng + đèn kéo quân) ≈ 640 + 520 + 180 + 260 + 500 + 760 + 540 + 620 = **4.020 tam giác**. Vẫn dưới mức nặng nhất của đợt 1 (4.860).
Số draw call tăng thêm: ô `acc` 1–2, ô `hand` 1–3 (có `spin` hoặc `glass` thì thêm 1).

---

## 4. Ngăn mới `use`: vật phẩm dùng được (8 món)

### 4a. Bảng catalog

Dạng dòng: `U('use-bong-bay', '🎈', 'Bong bóng bay', 5, 3, '…')`. Số thứ 4 là giá 🪙 cho cả gói, số thứ 5 là số cái trong gói.

| id | icon | tên | giá / gói | điều học được (toast khi dùng) |
|---|---|---|---|---|
| use-bong-bay | 🎈 | Bong bóng bay | 🪙 5 / 3 cái | Bóng bơm khí heli nhẹ hơn không khí nên bay lên. Ngoài đời đừng thả bóng bay: vỏ bóng rơi xuống biển thành rác, rùa biển tưởng là sứa nên ăn phải. |
| use-den-troi | 🪔 | Đèn trời | 🪙 8 / 2 cái | Không khí nóng nhẹ hơn không khí lạnh nên đèn bay lên, giống khinh khí cầu. **Chỉ thả trong game!** Ngoài đời đèn trời mang lửa, rơi xuống gây cháy rừng, cháy nhà, nên nhiều nơi cấm thả. |
| use-phao-giay | 🎉 | Pháo giấy | 🪙 3 / 5 cái | Khí nén trong ống bị giữ chặt. Khi giật dây, khí bung ra cùng lúc và đẩy giấy màu bay xa. |
| use-banh-trung-thu | 🥮 | Bánh trung thu | 🪙 8 / 2 cái | Bánh trung thu tròn như trăng rằm, là dịp cả nhà sum họp. Ăn vừa phải thôi: một chiếc bánh nướng nhiều năng lượng gần bằng 2 bát cơm. |
| use-hat-giong-hoa | 🌻 | Hạt giống hướng dương | 🪙 5 / 3 cái | Hạt trên bông hướng dương xếp thành các đường xoắn ốc, đếm được 34 đường xoắn theo một chiều và 55 đường theo chiều kia. Đó là hai số Fibonacci! |
| use-xa-phong | 🫧 | Bong bóng xà phòng | 🪙 3 / 5 cái | Bong bóng luôn tròn, vì hình cầu chứa được nhiều khí nhất với ít màng nhất. Màng xà phòng mỏng nên ánh sáng phản xạ hai mặt tạo ra màu cầu vồng. |
| use-but-cau-vong | 🖍️ | Bút màu cầu vồng | 🪙 5 / 3 cái | Ánh nắng đi qua giọt mưa bị tách ra 7 màu. Cầu vồng luôn hiện ở phía đối diện với Mặt Trời. |
| use-chuong-gio | 🎐 | Chuông gió | 🪙 5 / 3 cái | Ống ngắn kêu cao, ống dài kêu trầm. Người làm chuông cắt 5 ống dài ngắn khác nhau để ra 5 nốt Đô, Rê, Mi, Son, La. |

Bán ở cửa hàng, tab mới **"🎁 Dùng"**. Món nào cũng thấy rõ giá và biết chắc mình nhận được gì, không có hộp quà may rủi.

### 4b. Hiệu ứng từng món

Quy ước: `p` = vị trí người chơi, `fw` = hướng nhìn trước mặt (nằm ngang), `up = (0, 1, 0)`. Vị trí tay = p + (0, 1.11, 0) + 0.21·fw. Màu viết theo khoá PAL, khi gọi `magic.burst` thì truyền mã hex của khoá đó. Số hạt chỉ dùng 3, 5, 8, 13, 21, 34, 55.

**use-bong-bay** (~250 tam giác/quả).
- Model: quả bóng `SphereGeometry(0.21, 12, 8)` scale y 1.18, núm `ConeGeometry(0.03, 0.05, 6)` ở dưới, dây `rod` r 0.004 dài 0.55, màu dây `flowerWhite`.
- Màu quả xoay vòng theo lần dùng: `rubikR` → `rubikY` → `rubikB`.
- Hiện từ tay, `prop` với `rise` 1.618 m/s, `sway` x = 0.13·sin(2.618·t), `life` 4.236 s, `out` 0.686 s.
- Lúc bắt đầu: `sfx('swoosh')`. Lúc biến mất: `magic.burst(vị trí, up, màu quả, 8, 2, 1)`.

**use-den-troi** (~180 tam giác).
- Model: thân đèn `CylinderGeometry(0.21, 0.13, 0.34, 8, 1, true)`, `kind: 'feather'` (hai mặt, sáng nhẹ), màu `mix('lampGlow', 'flowerYellow', 0.382)`; vòng đáy `TorusGeometry(0.13, 0.008, 3, 8)` màu `woodD`; ngọn lửa `IcosahedronGeometry(0.034, 0)` `kind: 'glow'` màu `lampGlow`.
- Đèn hiện trước mặt cao 1.618 m. `rise` 1.0 m/s (chậm hơn bóng bay), `sway` 0.08, `life` 4.236 s, `out` 0.686 s.
- Lúc bắt đầu: `sfx('burner')` và `magic.burst(đáy đèn, up, lampGlow, 13, 2, 0.6)`.
- Toast phải có câu an toàn in đậm: **"Chỉ thả trong game!"**

**use-phao-giay** (không có model, chỉ có hạt).
- Hướng bắn: `d = normalize(fw + 0.618·up)`, từ vị trí tay, cùng lúc 5 lần `magic.burst`:
  - 21 hạt `rubikR` · 13 hạt `rubikY` · 8 hạt `rubikB` · 8 hạt `rubikG` · 5 hạt `flowerWhite`. Tổng 55 hạt.
  - Tất cả cùng tốc độ 8 và độ toả 0.382.
- Âm thanh `sfx('pop')`. Nhân vật làm `emote('cheer')`.

**use-banh-trung-thu** (~200 tam giác).
- Model:
  - thân bánh `CylinderGeometry(0.089, 0.089, 0.055, 13)`, `recolor` mặt trên `mix('wood', 'rubikO', 0.382)`, mặt bên `sh('wood', 0.85)`;
  - viền khuôn `TorusGeometry(0.08, 0.008, 3, 13)` trên mặt bánh;
  - hoa nổi giữa mặt: 8 `SphereGeometry(0.013, 5, 3)` dẹt, xếp vòng. Màu `sand`.
- Bánh hiện trước mặt (p + 1.45·up + 0.34·fw) trong 1.618 s, chia 3 lần "cắn": cứ 0.424 s thì scale giảm 1 → 0.618 → 0.382 → 0. Mỗi lần cắn có `magic.burst(bánh, up, sand, 5, 1.6, 1)` (vụn bánh) và `ctx.note(392, 0.05, 0.162)`.
- Ăn xong:
  - `emote('cheer')`;
  - trái tim: `magic.burst(đầu, up, flowerPink, 13, 2, 1)`;
  - hợp âm vui rải 3 nốt `ctx.note(262 / 330 / 392, 0.07, 0.424)`, mỗi nốt cách nhau 0.162 s.
- Không cộng chỉ số hay năng lượng. "Vui" ở đây chỉ là hiệu ứng.

**use-hat-giong-hoa** (~160 tam giác/cây, 3 cây = 480).
- Vị trí gieo: ô đất ngay trước mặt (p + 0.89·fw). Nếu chỗ đó là nước hoặc trong nhà thì toast "Gieo trên đất nhé!" và **không trừ hạt**.
- Mọc 3 cây (số Fibonacci) xếp thành tam giác cạnh 0.34 m.
- Mỗi cây:
  - thân `rod` r 0.012 cao 0.55, màu `leafD`;
  - 2 lá `ConeGeometry(0.03, 0.089, 3)` dẹt, màu `leaf`;
  - nhị: đĩa `CylinderGeometry(0.089, 0.089, 0.021, 13)` màu `woodD`, `recolor` thêm chấm `soil` theo xoắn góc vàng 137.5°;
  - 13 cánh `ConeGeometry(0.021, 0.089, 3)` dẹt xếp vòng quanh đĩa, màu `flowerYellow`.
- Mọc: scale từ 0 tới 1 trong 0.686 s (dãn theo trục y trước). Mỗi cây mọc cách nhau 0.162 s. Lúc nhú mầm: `magic.burst(gốc, up, leaf, 8, 1.6, 1)` và `ctx.note(523 / 659 / 784, 0.05, 0.262)`.
- Bông hoa quay mặt về phía Mặt Trời (lấy hướng nắng từ `ctx.sky`). Hoa hướng dương còn non làm đúng như vậy.
- Hoa ở lại **21 s**, rồi thu nhỏ trong 0.686 s và gỡ. Tối đa 3 lần gieo cùng lúc (9 cây). Gieo lần thứ 4 thì khóm cũ nhất tự thu lại.

**use-xa-phong** (~80 tam giác/bong bóng, 13 cái ≈ 1.040).
- Model dùng chung 1 geometry: `IcosahedronGeometry(1, 1)`, vật liệu `glass`, màu `glass`. Mỗi bong bóng có bán kính riêng 0.055 → 0.144, lấy theo bảng cố định hạt giống 13 (không gọi `Math.random` lúc chạy).
- Thổi ra từ tay 13 bong bóng trong 1.11 s (cứ khoảng 0.085 s một cái). Mỗi cái bay theo hướng `fw` 0.618 m/s, đi lên 0.382 m/s, lắc nhẹ.
- Mỗi bong bóng vỡ ở một thời điểm trong khoảng 1.618 → 4.236 s (theo bảng). Lúc vỡ: `magic.burst(vị trí, up, flowerWhite, 5, 1.6, 1)` và `ctx.note(1568, 0.02, 0.06)` ("tách"). Chỉ phát tiếng cho 1 trong 3 cái vỡ để đỡ ồn.
- Máy yếu (chất lượng thấp): chỉ thổi 8 bong bóng.

**use-but-cau-vong** (~880 tam giác).
- Model: 7 dải `TorusGeometry(R − i·0.089, 0.044, 3, 21, π)` với R = 1.618 m. Cầu vồng dựng đứng trước mặt cách 2.618 m, chân cầu chạm đất. Mặt cầu vồng quay về phía camera.
- Màu từ ngoài vào trong: `rubikR`, `rubikO`, `rubikY`, `rubikG`, `rubikB`, `NIGHT()`, `PURPLE()`.
- Vẽ ra: mỗi dải hiện cách nhau 0.162 s (cả 7 dải mất 1.13 s). Mỗi dải kèm 1 nốt đi lên `ctx.note(262 · 2^(n/12), 0.06, 0.424)` với n = 0, 2, 4, 7, 9, 12, 14 (Đô, Rê, Mi, Son, La, Đô cao, Rê cao).
- Giữ nguyên tới 2.618 s, rồi thu nhỏ dần về chân cầu, mất hẳn ở 4.236 s.
- Dải cuối hiện xong: `magic.burst(đỉnh cầu, up, flowerWhite, 13, 2, 1)` (lấp lánh).

**use-chuong-gio** (~300 tam giác).
- Model, hiện treo trên đầu (p + 2.1·up):
  - đĩa treo `CylinderGeometry(0.089, 0.089, 0.013, 13)`, màu `woodD`;
  - 5 ống `CylinderGeometry(0.013, 0.013, Lᵢ, 6)` màu `brass`, với Lᵢ = 0.21 × (1, 0.943, 0.894, 0.816, 0.775). Ống đứng tự do thì cao độ tỉ lệ với 1/L², nên các độ dài này cho đúng 5 nốt ngũ cung;
  - quả lắc `SphereGeometry(0.021, 6, 4)` ở giữa, màu `rubikR`;
  - lá đón gió `CircleGeometry(0.034, 6)`, màu `flowerWhite`.
- Các ống lắc `rotation.x = 0.13·sin(…)`, mỗi ống lệch pha nhau.
- Phát 10 nốt (5 nốt × 2 vòng), mỗi nốt cách nhau lần lượt 0.262 s và 0.424 s xen kẽ, theo thứ tự cố định 0, 2, 4, 1, 3, 4, 2, 0, 3, 1. Tần số 523 / 587 / 659 / 784 / 880 Hz, `ctx.note(f, 0.06, 1.11)` (tiếng ngân).
- Mỗi lần ống kêu: `magic.burst(ống, up, lampGlow, 3, 1, 1)`. Cả hiệu ứng `life` 4.236 s.

### 4c. Ghi chú chung cho ngăn `use`

- Hiệu ứng trên chỉ dùng công cụ có sẵn: `magic.burst`, `ctx.toast`, `ctx.sfx`, `ctx.note`, `emote('cheer')`, cộng model nhỏ qua `useFx.prop`. Không thêm thư viện, không thêm âm thanh tải về.
- Toast hiện 5 s như pháo hoa. Lần đầu dùng mỗi món thì toast đủ "điều học được". Từ lần thứ 2 trở đi chỉ hiện tên món và icon, để không lặp chữ dài.
- Không món nào làm ảnh hưởng người chơi khác (không bắn trúng, không đẩy), và không món nào có lửa thật hay vật nhọn.

---

## 5. Thứ tự dựng gợi ý

1. Mục 0: mốc tay, khung H, 2 ô mới, `U()` + server cộng gói, `use-fx.js`, `spin`.
2. Ngăn `use`. Làm trước vì chỉ cần dữ liệu và hiệu ứng, không đụng xương: phao giấy, bóng bay, xà phòng, cầu vồng, chuông gió, bánh, đèn trời, hạt giống.
3. Ô `acc`: hoa tai, kẹp bướm, hoa sen, nơ, tai mèo, trâm phượng, rồi 2 món cổ tay (dùng để kiểm khung H trước khi làm đồ cầm tay).
4. Ô `hand`: kính lúp, quạt, chong chóng (thử `spin`), đèn ông sao, cần câu, ô, diều, đèn kéo quân.
5. 8 đồ mặc: mũ nồi, kính 3D, huy chương, mũ bảo hiểm, chân nhái, túi cói, gấu bông, áo phao (cần `keepUniform`).
6. Mỗi bước chạy `lab` như các đợt trước (trước / sau / 3/4 / đang chạy), đo `renderer.info`, lưu ảnh vào `docs/shots/wear/lab-acc-*.png`, `lab-hand-*.png`, `lab-D3-*.png`, `use-*.png`.
   - Kiểm riêng 3 việc: đồ cầm tay không xuyên đùi khi chạy; tóc dài có che hoa tai không; áo phao mặc trên váy xoè của `hair-f` và `dshibu`.

## 6. Đã cân nhắc nhưng không làm (ghi lại để khỏi bàn lại)

- Vợt cầu lông: cán dài xuyên đùi khi chạy; đã có đèn kéo quân thay.
- Giày patin: phải nâng cả nhân vật 0.055s, đụng tới hệ di chuyển. Để dành.
- Kính bơi: dáng quá gần kính lặn.
- Mũ cối: gắn với hình ảnh quân phục. Khăn quàng đỏ: là biểu tượng của tổ chức Đội, không bán làm đồ trang trí.
- Súng nước, cung tên đồ chơi, kiếm gỗ: vẫn là hình vũ khí.
- Mặt nạ, đầu lâu, phù thuỷ: dễ làm trẻ nhỏ sợ.
- Pháo nổ, pháo hoa cầm tay ngoài đời: thay bằng pháo giấy và pháo hoa phép đã có.
- Kẹo, nước ngọt: không khuyến khích đồ ngọt. Chỉ giữ bánh trung thu vì gắn với lễ hội, và có câu "ăn vừa phải".
