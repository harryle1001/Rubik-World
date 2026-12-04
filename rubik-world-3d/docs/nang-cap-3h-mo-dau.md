# Nâng cấp 3h — phiên A "mo-dau": màn mở đầu + khu đón người chơi (04/12/2026)

## Đã làm
- **Màn mở đầu mỗi lần vào game** (`client/js/island/opening/index.js`): nhân vật ngồi thiền dưới gốc cây bồ đề (clip `Sit_Floor_Idle` + chỉnh xương: lưng thẳng, đầu cúi, thở theo nhịp φ³ s, mắt nhắm qua biểu cảm VRM `blink`) → mở mắt → đứng dậy (hoà trộn sang `Idle` trong φ s, nghiêng người tới trước) → camera qua vai nhìn ra bùng binh Rubik và Trường Rubik (người 1/3 trái, tượng giữa khung) → trao quyền điều khiển, nhìn về trường.
  - Nhịp Fibonacci 5 · 2 · 3 · 3 = 13 s; chú thích (có "nhịp Fibonacci"), thanh điện ảnh, nút **Bỏ qua ⏭** 44 px, Esc / Space / Enter.
  - Lần đầu: clip "giấc mơ lớp 5A" (`intro.js`) tới giữa vòng xoáy trắng thì chuyển thẳng sang màn thiền (giấc mơ lúc đang thiền) — không đổi lời thoại; cốt truyện chỉ bắt đầu sau khi màn mở đầu xong (`ctx.intro.open`).
  - Tắt: `?test`, `navigator.webdriver` (công cụ tự động), `localStorage island.opening = '0'`; ép chạy: `?opening`.
- **Bùng binh Rubik** (`sample/plaza.js`, hằng số ở `layout.js`): sân lát R = 13 m + làn xe đạp vòng rộng φ² (vạch giữa đứt 1 : φ) + gờ 1/φ → mép ngoài R ≈ 16,54 m, **cách bậc cổng trường đúng 10 m**; tâm `PLAZA_C = (-88,14; 9)` trên trục cổng, đúng chỗ đường vòng R 92 gặp đường hướng tâm tây. 4 vạch sang đường (cổng, cây bồ đề, bắc, nam). Tượng Rubik lớn hơn φ lần (cạnh φ³ ≈ 4,24 m, bệ ×φ), bảng đồng quay về cây bồ đề; bồn hoa lưỡi liềm vào trong sân, ghế đá ra vòng R/φ, bảng Toán ở mép nam; bỏ 2 cây đa (cây bồ đề là điểm nhấn).
- **Cây bồ đề cổ thụ** (`opening/bodhi.js`, dựng bằng mã theo ảnh concept Gemini `docs/gemini/mo-dau/concept-thien-bo-de.jpg`): thân 13 sợi xoắn + 5 dây rễ quấn ngược chiều, 13 rễ nổi theo góc vàng, 13 cành + 7 nhánh phụ, 21 rễ phụ thõng (chừa tầm nhìn trước mặt người thiền), tán 26 cụm + 233 lá hình tim có đuôi nhọn (vài lá vàng), bờ đá ôm gốc + rêu, bệ thiền đá 2 bậc (cao 0,27 m < bậc bước 0,3 m) + bồ đoàn màu nghệ. Chỗ thiền cách mép bùng binh 8 m; người — tượng — cổng thẳng hàng.
- `layout.js`: `PLAZA_RP, PLAZA_LANE, PLAZA_RO, PLAZA_C, BODHI, nearOpening()`; `blocked()` tránh bùng binh + gốc cây. SPAWN/GATE3 giữ nguyên (Coach Ru, ki-ốt, đua vòng vẫn ở trước cổng).
- `paint/noel.js`: dây đèn quảng trường theo bán kính sân `PLAZA.Rp`; cây thông Noel giữ chỗ cũ (nam cổng, không chắn trục cây – tượng – cổng).

## Ảnh
- Trước: `docs/shots/opening/truoc/top.png` (quảng trường R 13 sát cổng).
- Sau (`node tools/opening-shot.mjs docs/shots/opening/sau --top --stats`): `1-thien.png`, `2-mo-mat.png`, `3-dung-day.png`, `4-nhin-quang-truong.png`, `5-dieu-khien.png`, `quang-truong.png`, `cay-bo-de.png`, `top-bo-cuc.png`, `tu-cho-thien.png`.

## Số đo
- Cây bồ đề: gần ≈ 11,9k tam giác / 4 draw call (gỗ+đá, viền, tán, lá); xa > 55 m: 1,3k tam giác / 1 draw call (THREE.LOD). Bùng binh: vẫn 8 draw call như cũ.
- Cả cảnh khi chạy màn mở đầu + các góc trên cao (swiftshader, 1280×800): tối đa ≈ 300 draw call / ≈ 700k tam giác — là tổng của cả thị trấn ở góc nhìn toàn cảnh; phần thêm của phiên này +4 draw call, +12k tam giác. Chưa đo fps thật trên điện thoại (swiftshader chỉ 0,5–5 fps).
- `tools/opening-shot.mjs`: ĐẠT (4 pha, hết đóng băng, đứng ở bệ thiền, đi được 2,2 m, Esc bỏ qua, 0 lỗi console).
- `collide-test --sweep` (cổng 3011): 86/86 cửa, 3 xuyên đều ở khu khác (aqua resort, town-eastC, nội thất Học viện) — không ca nào ở bùng binh/cây bồ đề. Kết quả `docs/shots/collide-mo-dau/sweep.json`.
- `full-playtest --size=desk`: load/guest/intro ✅. `walk` ❌ là lỗi có sẵn — chạy trên bản gốc ed766a8 cũng kẹt y hệt ở SPAWN (thoại Coach Ru bật giữa bài đi). Các ca đỏ khác (mg, plane, academy, destiny, village, ferry, time) ở khu khác, không đụng file phiên này.
- Đã sửa trong vòng kiểm thử: chú thích `//` nuốt mất code ở `ocean.js` (game không tải ở `/`); intro → màn thiền cũng tắt khi `navigator.webdriver` (trừ `?opening`).

## Còn dở / nhờ phiên khác
- Nhờ phiên the-gioi (đã ghi `yeu-cau-the-gioi.md`): bỏ cây/đèn đường vòng, hàng rào + đèn lô 11, hoa `nature-flowers`, cây `nature-fat` sát gốc bồ đề, điểm tụ NPC yard-life trên làn xe đạp — dùng `nearOpening(x, z, 1)`. Kiểm lại bằng `node tools/opening-scan.mjs`.
- Dáng ngồi đang là `Sit_Floor_Idle` (gối co), chưa phải kiết già thật — cần clip CC0 "lotus/meditation" hoặc chỉnh xương chân.
- Tán cây còn khối đa giác to; có thể thay bằng model Blender (≤ 13k tam giác) sau.
- Cổng 3000 bị các phiên khác giữ/chạy sweep dài → phiên này kiểm thử trên máy chủ riêng cổng 3011.

## Đợt sửa theo soát Đồ hoạ 04/12 (mục 1, 3, 4) + đèn cổng
- Sân đón lát đá 10 m trước cổng, viền 1/φ, đầu cong ôm bùng binh; 2 cột đèn cách mép cửa φ² + dây đèn màu; bảng tin thu 1/φ ra mép sân (thông tầm nhìn cổng→tượng, bồ đề→tượng); làn xe đạp `#9f7a60` (dịu −38 % ngả nâu đất). Đã lên nhánh chung dưới mã `dd7c6a8` (phiên E cherry-pick). `paint/meadow.js` thêm 1 điều kiện `nearFore` (cỏ không mọc trên sân đón).
- Cổng (`sample/gate.js`): thân đá dùng `archMat({ ground: Y, wash: true })` + 2 đèn hắt chân 2 trụ chính mặt trước (`addWashLight`, 0 draw call mới). Chỉ 2 đèn vì shader còn 2/36 nguồn (mặt tiền trường dùng 34). Ảnh `docs/shots/mo-dau-sua/03-cong-den-hat-dem.jpg`.
- Kiểm thử (cổng 3013, 1 Chrome không giao diện): `collide-test --sweep` 86/86 cửa, 1 xuyên có sẵn (aqua resort −209, −53), không ca nào ở sân đón/bùng binh; `opening-shot` ĐẠT, 0 lỗi console.
- Chưa làm: vân nhựa đường cho làn xe đạp — chờ bảng màu của phiên E.
