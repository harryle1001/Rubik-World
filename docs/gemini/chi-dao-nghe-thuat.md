# CHỈ ĐẠO NGHỆ THUẬT — Đảo Rubik 3D

> Tài liệu chuẩn mực hình ảnh do Giám đốc Nghệ thuật (Antigravity) ban hành cho 5 phiên Claude (`mo-dau`, `the-gioi`, `kien-truc`, `noi-that`, `dong-bo`) triển khai. Mọi thay đổi hình ảnh phải tuân thủ bảng màu `sample/palette.js`, chuẩn `docs/world-standard.md`, ngân sách `docs/perf/budget.md` và nguyên tắc tỷ lệ vàng `φ = 1,61803`.

---

## 1. Bảng màu theo khu (từ `PAL` / `shade`, cấm tự pha hex lạ)

Quy tắc chung: độ bão hoà ≤ `0,62` (`1/φ`), màu sáng nhất ≤ `#f7efdc` (`stoneCreamL`), vàng `brass` `#d4a24a` ≤ `1/13` diện tích khung hình. Tỷ lệ khối công trình công cộng: **61,8% tường đá kem · 23,6% đá xám ấm · 14,6% ngói**.

| Khu vực | Tông chủ đạo | Điểm nhấn | Ghi chú chuyển tiếp |
|---|---|---|---|
| **Màn mở đầu · Cây bồ đề · Quảng trường** | `stoneCream` `#efe3c8`, `stoneWarmL` `#d6ccbb`, `leaf` `#4f9a4a` / `leafD` `#357040` | `brass` `#d4a24a`, 6 màu Rubik (`rubikR/G/B/Y/O/W`) | Thân bồ đề `woodD` `#6e4a30` pha ấm; tán lá gradient đỉnh sáng `grass` → lòng `leafD` |
| **Trường Rubik (mặt ngoài)** | `stoneCream` `#efe3c8`, phào `stoneCreamL` `#f7efdc`, mái `roof` `#c45a3a` | `shutter` `#3f8a73`, chữ `brass` `#d4a24a` | Khớp 100% khu mẫu `sample/gate.js` + `facade.js` |
| **Vòng nhà ở (13 nhà)** | Mỗi nhà tối đa **1 màu tường pastel** (`shade('flowerYellow'|'glass'|'flowerPink'|'grass', 1.4–1.55)` hoặc `stoneCream`) | Cửa chớp `shutter`, hoa 4 màu (`flower*`), mái `roof`/`roofL` | Đế `stoneWarm`, mái có hàng ngói + máng xối, không dùng hộp phẳng |
| **Phố Đà Lạt & Đồi thông** | Tường kem/pastel ấm, gỗ `wood` `#a8744a`, thông `leafD` `#357040` | Mái `roof`/`roofD`, lá thu `rubikO`/`flowerYellow` dịu | Bỏ màu quá chói; hồ cá Koi viền đá `stoneWarm`/`rock` |
| **Phố mua sắm & Thể thao** | `stoneCream`, mặt tiền kính `glass` `#8fb9cc` có khung `woodD` | Biển hiệu `woodD + brass`, mái hiên sọc 2 tông dịu | Sân thể thao hạn chế xanh dương gắt diện rộng, viền cỏ chuyển tiếp |
| **Bãi biển · Resort · Làng chài** | `sand` `#f3d6a8`, `sandWet` `#e8c391`, gỗ `wood`, tường vôi `stoneCreamL` | Mái lá/ngói ấm, kính `glass`, thuyền `wood`/`roof` | Resort giảm mảng kính cao tầng phẳng; bungalow mái ngói/lá chi tiết |
| **Rừng · Đình làng · Đền Tri Thức** | `forest` `#4d8659`, gỗ lim `woodD` `#6e4a30`, ngói `roofD` `#93402a` | Đồng `brass`, đèn lồng `lampGlow`, rêu `meadow` | **Bỏ** cụm pha lê tím neon ở Đền Tri Thức; thay bằng đèn đá tōrō + đá rêu |
| **Học viện Pha Lê (ngoại lệ Gothic)** | Đá phong hoá `#9f9a92` / `#7f7a73`, chân rêu `#6f7466` | Mái phiến `#3f4a56`, đồng xanh `#4f6f66`, cửa đêm `#ffd98a` | Ban đêm tường đá đủ sáng lam dịu để đọc khối tháp; cửa kính ô vòm chia nan, bỏ sọc pastel |
| **Hải đăng Mũi Sóng** | Đá biển `#8d8790`, sọc tháp `rubikR` + `stoneCreamL` | Bến gỗ `wood`, thấu kính `#bfeee6` | Bám sát §10 `docs/style-guide.md` |

---

## 2. Chất liệu & Độ nét nhìn gần (2–34 m)

1. **Vật liệu duy nhất:** `MeshToonMaterial` 4 bậc qua `mat()`/`matV()`. Không dùng `MeshStandardMaterial`.
2. **Vân vật liệu kiến trúc (≤ 512 px, CC0 Poly Haven/ambientCG):** Trộn 2 tỷ lệ lặp cách nhau `φ³ ≈ 4,236` lần theo toạ độ thế giới (tránh ô lặp), chỉ tác động vào độ sáng trong khoảng **0–34 m** rồi mờ dần về 0 ở `34–55 m` (`smoothstep`). Gắn **riêng trên vật liệu công trình** (tuyệt đối không sửa shader toàn cục lên nhân vật/lá cây).
3. **Tán cây vẽ tay:** Thay/phủ ngoài khối `Icosahedron`/`Cone` trơn bằng tầng tán mềm + lớp lá cắt alpha vẽ tay (nhiều cụm nhỏ xoay ngẫu nhiên, gradient ngọn sáng → lòng tối), tre Vườn Thiền có đốt thân và cụm lá dài rủ thay cho cục lục giác trên cọc.
4. **Cửa sổ ban ngày vs ban đêm:** Ban ngày dùng `glass` (`#8fb9cc` dịu, có đố chia ô sâu ≥ 3 cm); **ban đêm (`sky.state.night > 0,3`) chuyển sang sáng vàng ấm `#ffd98a`** (đồng bộ qua 1 uniform/material emissive dùng chung cho toàn đảo, không cần thêm `PointLight`).
5. **Vật phẩm đồng bộ:** Đồ nhặt, đồ trong cặp, quà tặng dùng chung bảng màu `PAL`, viền `#3d2b3f`, shading toon 4 bậc; biểu tượng 2D trong cặp/UI giữ cùng độ dày nét mực và góc sáng trên-trái.

---

## 3. Ánh sáng theo giờ, Bầu trời & Sương mù

| Giờ | Bầu trời & Chân trời | Nắng / Trăng & Bóng | Môi trường |
|---|---|---|---|
| **08:30 (Sáng)** | Đỉnh `#4a95e2` → chân trời `#cfe6f2` | Nắng `#ffe8c8` cường độ `1,35`; bóng lam mát | Sương `fogNear` mở rộng (≥ `210 m` khi bay/nhìn cao) để đảo rộng không bị trắng xoá |
| **13:00 (Trưa)** | Đỉnh `#3b89dd` → chân trời `#c9e5f5` | Nắng `#fff2de` cường độ `1,45–1,5` (không cháy trắng) | Độ sáng vật liệu cao nhất ≤ `#f7efdc` |
| **17:40 (Hoàng hôn)** | Đỉnh `#6687c6` → chân trời đào `#f2d8bc` | Nắng `#ffe0bc` `1,15`, trời hắt `0,7` → bóng dài êm | Quầng mặt trời ấm ôm chân trời; mây nhuộm cam hồng đáy tím |
| **22:00 (Đêm)** | Đỉnh `#1a2a5e` → chân trời `#3a5288` | Ánh trăng `#b4c6ff` `0,50`, hemi `0,72` (đọc rõ khối lâu đài/nhà) | Sao dùng điểm tròn mịn khử răng cưa (bỏ ô vuông `floor(d*240)`); cửa sổ & đèn lồng `#ffd98a` bật ấm áp, bloom `0,18` |

- **Mây:** Phân 3 tầng độ cao/xa gần (`13 + 8 + 5` cụm), hình khối bồng bềnh đa dạng, không xếp thành hàng ngang đều tăm tắp.
- **Mưa mặc định lúc vào game:** Tránh để trời mưa trắng xoá ngay khi mở màn mở đầu (ưu tiên nắng sáng trong `08:30–10:30` khi bắt đầu).

---

## 4. Mức chi tiết theo khoảng cách (LOD) & Ngân sách

- **0–21 m:** Đầy đủ phào chỉ, nẹp cửa nổi, hàng ngói, chậu hoa bậu cửa, đá lát, đèn, viền mực.
- **21–55 m:** Khối chính, mái có gờ nóc, khung cửa, bỏ hoa/chi tiết nhỏ (`DetailGrid` tự ẩn).
- **55–144 m:** 1 mesh gộp/công trình, tắt viền mực cho vật nhỏ.
- **144–340 m:** Bóng dáng trong sương mỏng (tăng `fogNear` khi camera cao để thấy toàn đảo rộng).
- **Ngân sách bắt buộc:** Khu trung tâm (cổng trường + quảng trường + sân trường) phải giảm từ `423–451` xuống **≤ 150 draw call, ≤ 300k tam giác** trên điện thoại (gộp `Batch`, `InstancedMesh`, cắt ô `splitCells`, không để cây/đồ dư che tầm nhìn).

---

## 5. Quy tắc chống "RẰN RẰN" (BẮT BUỘC kiểm tra mọi công trình)

Hiện tượng "rằn rằn" trên kiến trúc sinh ra từ 4 nguồn chính và phải xử lý triệt để theo chuẩn sau:

1. **Chống Z-fighting (mặt chồng nhau nhấp nháy):**
   - Mọi lớp đắp nổi lên tường/sàn (khung cửa, kính, cửa chớp, biển hiệu, mạch lát, dải phào, thảm, sọc mái) phải tách cách mặt nền **≥ 0,025–0,04 m** (tuyệt đối không đặt `0,001–0,008 m` hoặc `y = 0` trùng mặt).
   - Mặt phẳng chữ/tranh/decal bắt buộc dùng `polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2` (như `gate-sign`).
   - Lều, tảng đá, bồn hoa, bậc thềm trên địa hình dốc/cong phải đặt chân chìm xuống nền ít nhất `0,15 m` và lùi khỏi mép viền hồ/đường ≥ `0,5 m` để không cắt nhau nhấp nháy.

2. **Chống Moiré (sọc dày đặc rung khi di chuyển hoặc nhìn xa):**
   - Cấm lặp các thanh/nan/gạch mảnh có bước sóng `< 0,25 m` hoặc tương phản trắng-đỏ/trắng-đen gắt trên diện tích lớn (VD: mạch trắng sân gạch Đền Tri Thức, nan kính dày đặc của khách sạn Resort, rèm sọc cổng đền).
   - Mạch lát gạch/ngói dùng tông trung bình đồng bộ (`stoneWarmD` trên nền `stoneWarmL`, hoặc `roofD` trên `roof`) để chênh lệch độ sáng ≤ 1 bậc toon (`~1/φ`).
   - Mọi texture lặp phải bật `mipmap` (`LinearMipmapLinearFilter`) + `anisotropy = CFG.quality.anisotropy`, và **giảm dần biên độ vân về 0 trong shader từ 13 → 34 m**.

3. **Chống Viền nhấp nháy (`BackSide` outline shimmer):**
   - **Không** gắn `addOutline()` lên: bậc thềm tròn mỏng (`plaza` steps), bề mặt lát phẳng, lan can nan mảnh, lưới hàng rào, cành lá nhỏ, mái ngói xếp lớp nhiều thanh.
   - Chỉ gắn `outlineMat` lên **thân khối lớn** (tường nhà, trụ cổng, tháp, nhân vật, xe) có cạnh vát (`bevel 0,04–0,08 m`) hoặc đỉnh hàn pháp tuyến mượt (`pushSmooth`) để viền không bị gãy đoạn đen thành răng cưa ở mép cong.

4. **Chống Bóng sọc & Xuyên khối (Shadow acne / Clipping):**
   - Giữ `sun.shadow.bias = -0.0004`, `normalBias = 0.05`; đặt `castShadow = false` cho tất cả thanh ngói nổi, bậu nhỏ, dây leo, cây bụi thấp, biển hiệu.
   - Không để cột/cây xuyên qua mái/tường (VD: dời cột cờ `FLAG` khỏi mái Toà học tập, cắt dầm trần theo tường nhà búp bê hoặc nâng trần cắt gọn khi camera ở trên).

---

## 6. Bố cục Màn Mở Đầu (Yêu cầu trọng tâm của chủ dự án)

> *"Sẽ là cảnh nhân vật của mình ngồi ở dưới gốc cây bồ đề thiền xong đứng dậy. Phía trước là biểu tượng rubik và sau đó là ngôi trường rộng. Biểu tượng rubik ở giữa xung quanh là bùng binh quảng trường rộng xa cách ngôi trường 10m bán kính."*

### 6.1. Sơ đồ mặt bằng trục mở đầu (trục Tây → Đông dọc `z = GATE3[1]`)
1. **Điểm xuất phát — Gốc Cây Bồ Đề Cổ Thụ (Phía Tây):**
   - Đặt trên bãi cỏ hơi nhô nhẹ (`+0,3 m`), cách tâm bùng binh tượng Rubik về phía tây **`R_bùng_binh + 8 m`** (nếu bùng binh bán kính `13 m` + dải hoa/lề `2 m` thì gốc cây cách tâm tượng `~21 m`, vừa khít tầm mắt nhìn bao quát toàn cảnh).
   - **Tạo hình cây bồ đề:** Cao `13 m` (Fibonacci), gốc rễ nổi uốn lượn ôm bệ đá tròn `stoneWarm`, thân gỗ nâu ấm sần nhẹ, tán lá xòe rộng hình vòm với **lá hình tim** vẽ tay xếp tầng (không dùng khối icosahedron cục mịch), có vài dải lụa/chuông gió nhỏ hoặc đốm nắng xuyên kẽ lá.
   - **Tư thế mở đầu:** Nhân vật ngồi xếp bằng thiền trên bệ đá/chiếu cói dưới gốc cây, mặt hướng về **phía Đông** (`+x`, nhìn thẳng qua tượng Rubik tới cổng trường).
2. **Trung cảnh — Bùng binh Quảng trường rộng & Tượng Rubik ở giữa:**
   - **Quảng trường / Bùng binh tròn:** Bán kính mặt sân rộng thoáng (lòng `13 m` + vành đường bùng binh `5 m` = `18–21 m`), khảm hướng dương Fibonacci ở tâm.
   - **Giữa bùng binh:** Tượng **Khối Rubik 3×3** lớn (`cạnh 2,62 m`, nâng trên bệ đá 3 bậc `1,3 m` để nổi bật rõ trên đường chân trời), tầng trên xoay ¼ vòng mỗi `φ³ ≈ 4,24 s`.
   - **Thông thoáng tuyệt đối:** Dẹp bỏ tia sáng vàng khổng lồ chắn lối, không đặt 2 cây đa khối thô hay bảng chữ cao che khuất trục nhìn giữa cây bồ đề – tượng Rubik – cổng trường; chuyển cây Noel mùa đông sang lệch nam `≥ 21 m` và thu gọn bảng chỉ đường để không bật đè giữa màn hình lúc mới vào.
3. **Khoảng đệm 10 m & Ngôi trường rộng bề thế (Phía Đông):**
   - Mép ngoài bùng binh cách **cổng trường / bậc thềm trường đúng ≥ 10 m** (dải sân lát đá rộng nối từ bùng binh tới cổng trường).
   - Qua cổng vòm "TRƯỜNG RUBIK", mở rộng tầm nhìn vào **ngôi trường rộng**: mặt tiền thoáng, dải hành lang vòm, Toà học tập 3 tầng phía sau có tháp đồng hồ cân đối ở trung tâm trục nhìn.

### 6.2. Góc camera & Nhịp hoạt ảnh mở đầu (theo φ)
- **Góc camera lúc bắt đầu:** Đặt sau lưng nhân vật lệch phải nhẹ (`15°`, cách `5,5 m`, cao `2,3 m` dưới tán bồ đề sao cho không bị lá che màn hình), hướng nhìn về `+x`:
  - Khung hình chia theo **tỷ lệ vàng**: nhân vật ngồi thiền dưới gốc bồ đề ở điểm vàng trái-dưới (`0,382`), tượng Rubik giữa bùng binh ở tâm-giữa (`0,5`), cổng trường và ngôi trường rộng mở ở dải hậu cảnh (`0,618`), bầu trời rộng chiếm phần trên.
- **Nhịp hoạt ảnh thiền → đứng dậy (tổng `5,85 s` trước khi trao quyền điều khiển, có nút "Bỏ qua"):**
  1. **`0 → 2,618 s` (`φ²`):** Nhân vật ngồi thiền tĩnh lặng (ngực thở nhịp êm, lá bồ đề vàng rơi nhẹ 2–3 lá, ánh nắng sớm chiếu xiên qua tượng Rubik); camera lùi/nâng cực chậm để người chơi cảm nhận **thế giới rộng mở**.
  2. **`2,618 → 4,236 s` (`φ`):** Nhân vật mở mắt, thu tay, chống gối đứng dậy mượt mà (`crossFade 0,262 s` sang tư thế đứng thẳng vươn nhẹ vai nhìn về phía trước).
  3. **`4,236 → 5,854 s` (`φ`):** Camera trượt êm (`cubic-bezier`) vào góc camera chơi game chuẩn (`dist 8,5 m`, `pitch 13,3°`, `FOV 50°`) và mở HUD mượt trong `262 ms` → người chơi bước ngay ra bùng binh quảng trường.
