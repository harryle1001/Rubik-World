# GĐ 2 — Trường + sân trường gấp 5 lần DIỆN TÍCH (chủ dự án chốt 05/12) — BẢN 3 (đã đối chiếu code)

Lớp trên: `docs/ke-hoach-nang-cap-do-hoa.md` mục 0.1 (không vẽ lại), 0.3 (×5 diện tích), **0.5 (kiến trúc mở cổ điển châu Âu: không nhà hộp, cửa mở được)**.
Toạ độ thế giới (m): x đông, z nam, bắc = −z. Góc θ như `zoneAngle`: −90° bắc, −45° ĐB, −135° TB (x = r·cosθ, z = r·sinθ).
Bản 3 = bản 2 + sửa số liệu/ghi chú sau khi soi `layout.js`, `town-buildings.js`, `terrain.js`, `school-town.js` và nhánh `antigravity/truong-x5` (đã có `school-campus.js`). Bản 1 (dải chữ nhật + tường rào) đã bỏ.

## 0. Bốn mâu thuẫn Antigravity báo (bản 1) → cách chốt
| # | Mâu thuẫn | Chốt |
|---|---|---|
| 1 | đường vòng là ĐƯỜNG TRÒN r 89,5..94,5 (không phải z = −92); khối mới đè đường + cây | Mọi công trình nằm trong **r ≤ 81** (+ phào chỉ/mái vòm nhô ≤ 0,4 → r ≤ 81,4) và **z ≤ −39**; cách hàng cây trong r = 87,3 ≥ 5 m |
| 2 | đẩy `r0` các `RADIALS` làm đứt k=1/k=7, rào đông bịt k=2 | **Không đổi `RADIALS`**, không rào. k=2 (z = 0) ngoài vùng campus (z ≤ −39) |
| 3 | rào tây đâm lầu tháp (x −61,6..−54,75 · z −28,45..−21,6) | **Không có tường rào**; ranh giới = lát nền + bồn cây + cột đèn. Lầu tháp không đụng |
| 4 | z = −8 là tường bắc phòng nhạc + bảng đen 6 m | **Không cắt/dời gì trong `zone-school.js`**. Sân mới ở z ≤ −39, ngoài khối A; không dùng cửa mở trong tường cũ |
| 5 | frontmatter job ghi nhánh khác; thiếu ảnh `docs/shots/nang-cap/truoc` | Nhánh làm việc = `antigravity/truong-x5` (worktree `D:/CLAUDE CODE/Rubik-World-truong-x5`). Ảnh/số "trước" tự chụp lại từ `nang-cap/do-hoa` (mục 6) |

## 1. Ràng buộc đo được (đã chạy `tools/campus-geom-test.mjs`)
- Khối A: X −71,9..71,9 · Z −39..39. Lõi có tường: X −56,9..18,1 · Z −8..24 = 2 400 m²; sân cũ 337 m².
- Vòng xuyến tâm (0,0): lòng đường r 89,5..94,5; hàng cây trong r = 87,3, ngoài r = 96,7.
- `RADIALS` (giữ nguyên): k=0 x = 0 từ z −39,5; k=1 (−45°) và k=7 (−135°) từ r 55,5; k=2 z = 0 từ r 72.
- Địa hình trong r ≤ `TOWN_DISC` (139,5) **đã phẳng** (`flatDist` = 0, độ cao `FLAT` = 1,05); mặt đứng đi được `TOWN_Y` = 1,2 chỉ ở chỗ `groundExtra` nói (đường, lô, khu `LAND`). Vì vậy CẦN đăng ký vùng campus vào `onFlat`/`landDist` (mục 4.1) — KHÔNG cần sửa san phẳng địa hình.
- `landDist()` là cửa chung: `blocked()` (rải cây/đá ngẫu nhiên), `okTree` (hàng cây dọc đường, `town-buildings.js:184`) và cỏ (`terrain.js:327`) đều gọi nó → gộp `campusDist` vào `landDist` thì cây k=0/k=1/k=7 cũ (x = ±4,7 · z −45,5..−71,5 …) và cỏ tự biến mất trong campus; campus tự trồng lại hàng cây của nó.
- Mặt đường k=0/1/7 là hộp ở `Y+0.015`; vòng xuyến `Y+0.022`. Nền/lát campus phải ≥ `Y+0.04` ở chỗ phủ lên đường, để khỏi z-fighting.

## 2. Diện tích (đo bằng lưới 0,25 m; kiểm trong `tools/campus-geom-test.mjs`)
| Hạng mục | m² | So mốc |
|---|---|---|
| Phần khối A tính vào khuôn viên (bỏ sân đón tây X −71,9..−56,9 và dải biển Z 24..39) | 8 114 | |
| Vùng bắc mới {z ≤ −39, r ≤ 81} | 4 223 | |
| **Khuôn viên** | **12 338** | ≥ 12 000 (**5,14×** lõi 2 400) |
| Sân danh dự {z ≤ −39, r ≤ 68, giữa θ −135°..−45°, cách tim đường k=1/k=7 ≥ 2,5} | 2 029 | |
| **Sân trường** = sân danh dự + 337 cũ | **2 366** | ≥ 1 685 (**7,0×** sân cũ) |
| Sàn dinh thự / tầng (3 tầng) | 1 014 | |
(Bản 2 ghi ≈ 4 400 / 2 050 / 2 387: sai số, đã thay.)

## 3. Bố cục (tâm đối xứng = trục đường k=0, θ = −90°)
| Hạng mục | Hình học chính xác | Kiến trúc |
|---|---|---|
| **Dinh thự vòng cung** | vành r 68..81, θ −120°..−60° (60°), **13 nhịp** mỗi nhịp 4,615° = **5,478 m ở r = 68** (nhịp 7 nằm đúng θ = −90°, rộng ≥ đường 5 m) | 3 tầng: H1 = 3,4·φ = 5,5 · H2 = φ³ = 4,24 · H3 = 3,4 (tổng 13,14). Nền nhô `Y_FLOOR = TOWN_Y + 0.30` (≤ `LOW` 0,3 → bước lên được, không cần bậc). Mặt sân r = 68: hành lang vòm mở 13 nhịp, vòm bán nguyệt, lòng rộng : cao = 1 : φ. Sau hành lang (r 68..73) là 6 phòng học (nhịp 1–6 và 8–13, mỗi phòng 2 nhịp), mỗi phòng 1 cửa 2 cánh `ctx.doors.add({w: φ, h: φ²})` ở r = 73, cửa sổ vòm ở mặt sau r = 81 (không cửa ra đường vòng). Tầng 2 ban công lan can con tiện; tầng 3 cửa sổ tròn oculus; mái bằng lan can + bình hoa |
| **Khải hoàn môn + vòm trung tâm** | nhịp 7, tâm (0, −74,5); lối thông 5,0 m × 8,09 (= 5φ) suốt chiều sâu 13 m; đường k=0 xuyên qua | 4 cột Corinth, trán tường tam giác (`roofRise`), trống tròn + mái vòm bán kính **φ⁴ = 6,85** (tâm r 74,5 → nhô tới r = 81,35 — được phép, xem mục 5), đèn lồng + điểm vàng `PHI_GOLD` |
| **2 tholos** | tâm r = 74,5 tại θ −126,4° và −53,6° ⇒ (**∓44,2; −60,0**), bán kính **6,5** (mép ngoài đúng r = 81; cách mép đường k=7/k=1 2,14 m; khe tới đầu cung 1,82 m — để trống làm lối đi, thông thuỷ ≥ 1,5) | vòng **13 cột** (khoảng cách 3,14 m = π) cao 5,5, mái vòm thấp, không tường. Tây: Nhà thể chất mở; Đông: Thư viện mở |
| **Sân danh dự** | vùng mục 2 | lát `stoneWarmL`; trục giữa `stoneCreamL` (phủ lên đường k=0); **đài phun nước** tâm (0, **−56,9**) = điểm vàng z = −39 − (68−39)/φ, bán kính 2,6; cột cờ (0, −64) (người đi vòng được); 4 vườn hoa parterre đối xứng; vạch xếp hàng |
| **2 đại lộ chéo** (k=1, k=7 giữ nguyên) | dọc 2 mép sân | hàng cây xén + cột đèn mỗi 8 m (Fibonacci) hai bên |
| **2 bosquet** | phần {z ≤ −39, r ≤ 81} ngoài 2 đại lộ (mỗi bên ≈ 302 m²) | lùm cây (`qn_*`), ghế đá, 1 tượng; mở, không rào |
| **Lối nối lõi cũ ↔ sân** | không cắt tường cũ. Đã kiểm bằng `walk-bot`: điểm "Học viện vòng cung" (0, −74,5) đi bộ tới được từ điểm xuất phát | nếu bot báo đứt sau khi sửa → báo Claude, không tự cắt tường |

Màu: chỉ `PAL` (đá kem 61,8 % · đá xám ấm 23,6 % · mái/dome 14,6 %), `PHI_GOLD` ≤ 1/13 diện tích mặt đứng.

## 4. Việc code (file · hàm)
1. `client/js/island/layout.js` (ngay sau `const A = BLOCKS[0].r`):
   `export const CAMPUS_N = { r0: 68, r1: 81, rCourt: 68, rMax: 81, zEdge: A[1], a0: -120*PI/180, a1: -60*PI/180, tholos: [-126.4, -53.6], tholosR: 6.5 }` ·
   `export const campusDist = (x,z) => Math.hypot(Math.max(0, Math.hypot(x,z) - CAMPUS_N.rMax), Math.max(0, z - CAMPUS_N.zEdge))` ·
   `landDist` khởi đầu từ `campusDist`; `onFlat` thêm `|| campusDist(x,z) <= m`. (`flatDist` thêm đĩa r ≤ 84 là thừa — đã phẳng — nhưng vô hại.) **Không sửa `RADIALS`.**
2. `client/js/island/terrain.js:327`: điều kiện cỏ dùng `landDist(x,z) < 2` thay `LAND.some(rectDist…)`.
3. `client/js/island/school-campus.js` (mới): `createSchoolCampus(ctx)` → `{ group, interiorGroup, outdoorGroup, doors, bindWaymarks, update(dt,t), metrics }`; export `measureCampusAreas()`.
   - Hình cong: lăng trụ cung (`arcPrism`), ExtrudeGeometry, Lathe/Cylinder; **không BoxGeometry cho thân nhà**. Gộp `Batch` (`academy/geo.js`) + `matV()`; cột/trụ lan can/bình hoa/đèn = `InstancedMesh`; tổng ≤ 10 draw call, ≤ 80k tam giác; đồ nội thất (`assets/models/kit/school_desk|school_chair|school_chalkboard.glb`) ẩn khi người chơi cách (0,−65) > 55 m.
   - Cửa: `ctx.doors.add` (đã tạo trước `createSchoolTown`). Va chạm: `collide.js` tự quét mesh tĩnh (mặt đứng); đặt cờ `userData.noCollide` cho vải cờ.
   - Cuối hàm: `applyBaked('school-campus', group)`.
4. `client/js/ocean.js`: `createSchoolCampus(ctx)` ngay sau `createSchoolTown` ; `schoolCampus.update(dt, t)` trong vòng lặp; sau `createUnify(ctx)` gọi `schoolCampus.bindWaymarks()` (vì `ctx.waymarks` chỉ có sau unify; `update` cũng tự gọi lại nếu chưa).
5. Bản đồ + biển: `ctx.mapPlaces.push` 4 mốc ("Học viện vòng cung" (0,−74,5), "Sân danh dự" (0,−53), "Nhà thể chất mở", "Thư viện mở") và `wm.place('campus-…')` + `wm.sign` ở đầu 2 đại lộ chéo và trước vòm (ID biển ≤ 4 mục). `world-map.js` vẽ campus từ `CAMPUS_N`.
6. `tools/bake/zones.mjs`: khu `school-campus` (root/ready `school-campus`, r 89, teleport (0, −50)). Nướng thật cần Blender → làm sau cùng, không chặn nghiệm thu.
7. `tools/walk-bot.mjs`: tham số `--url=` (đã có) để chạy máy chủ riêng của worktree (`PORT=3622`).

## 5. Quy ước cuối cùng cho "r ≤ 81"
Thân nhà, cột, tường, tholos: r ≤ 81,0. Phào chỉ mái, mái vòm trung tâm (R 6,85) được nhô ≤ 0,4 m (r ≤ 81,4). Nền lát/cỏ campus kéo tới r = 81 (`campusDist`); trong r 81..87 để cỏ + cây có sẵn (không đụng hàng cây r = 87,3). Bước chênh nền ở mép r = 81: terrain FLAT 1,05 ↔ nền 1,2 = 0,15 m < `LOW` → đi qua được; che bằng bó vỉa đá 0,3 m.

## 6. Kiểm tra (phải qua hết)
Máy chủ riêng worktree: `cd D:/CLAUDE CODE/Rubik-World-truong-x5 && PORT=3622 node server/index.js` (GPU D3D11, không SwiftShader).
1. `node --check client/js/island/school-campus.js client/js/island/layout.js client/js/ocean.js`
2. `node tools/campus-geom-test.mjs` — thuần Node, phải "Tất cả đạt" (khuôn viên ≥ 12 000, sân ≥ 1 685, tholos/khe/nhịp).
3. `node tools/asset-lint.mjs` — 0 lỗi.
4. `PORT=3622 node tools/collide-test.mjs docs/shots/collide-x5 --sweep` — 0 xuyên; vào được mọi phòng qua cửa; đi suốt hành lang vòm; xuyên vòm trung tâm; qua khe tholos–đầu cung.
5. `PORT=3622 node tools/walk-bot.mjs --out=docs/shots/nang-cap/x5 --tag=-x5 --url=http://localhost:3622/ocean.html` — mọi mốc campus `ok:true`; không cặp khu nào mới bị đứt so với `docs/shots/unify/walk-bot.json`.
6. Hiệu năng: chạy `node tools/perf-opt-cpu.mjs --out=docs/perf/x5-truoc --only=thi-tran,quang-truong` trên `nang-cap/do-hoa` (chính máy này) rồi `--out=docs/perf/x5` trên nhánh mới; đạt = JS p99 không tệ hơn > 15 % so với "truoc" cùng máy, khu Trường ≤ 10 draw call và ≤ 80k tam giác thêm (ghi trước/sau). (Con số tuyệt đối p99 < 50 ms không áp dụng: máy thử không GPU chạy 5–6 khung/s.)
7. Ảnh: `node tools/unify-shots.mjs --out=docs/shots/nang-cap/x5` + 7 ảnh mặt đất `campus-01..07` (sân nhìn về vòm, hành lang, trong phòng học cửa mở, tholos thể chất, tholos thư viện, từ đường vòng, tổng quan trên cao). Cả ĐT dọc 390×844 và ngang 844×390.
8. Báo cáo ghi: số đo từ `school-campus.metrics` (≈ 12 338 / 2 366), draw call/tam giác, kết quả từng lệnh trên.
