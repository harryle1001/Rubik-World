# GĐ 2 — Trường + sân trường gấp 5 lần DIỆN TÍCH (chủ dự án chốt 05/12)

Lớp trên: `docs/ke-hoach-nang-cap-do-hoa.md` mục 0.3 · số đo hiện trạng đo ngày 05/12 (toạ độ thế giới m, x đông, z nam, bắc = −z).
Luật: KHÔNG phóng to model/khối cũ, KHÔNG xoá dựng lại; chỉ THÊM khu đất, nhà, sân, tường rào mới + mở cổng nối. Không dời vòng xuyến/thị trấn.

## 1. Hiện trạng
| Phần | Toạ độ | Diện tích |
|---|---|---|
| Khối A (layout.js:29, `BLOCKS[0]`) | X −71,9..71,9 · Z −39..39 | 143,8 × 78 = 11 216 m² |
| Lõi trường có tường (lớp học + hội trường + văn phòng/Toà học tập) | X −56,9..18,1 · Z −8..24 | 75 × 32 = **2 400 m²** |
| Sân trường (attend −21,9..−2,9 × 12,5..21 + rubikyard −56,9..−40,9 × 13..24) | | 161 + 176 = **337 m²** |
| Dải công viên bắc (cờ vua khổng lồ, công viên Rubik, hồ), đồng hoa, sân bóng, phòng điện | trong A, ngoài tường lõi | |
| Trống phía bắc A tới vòng xuyến (tâm đường z = −92, mép −89,5) | Z −89,5..−39 | 50,5 m |
Cổng chính: GATE3 (−58,6; 9) quay tây ra bùng binh (giữ nguyên). Lô thị trấn 15 và 0 ở bán kính ≈ 114 (ngoài vùng mở rộng).

## 2. Mục tiêu (gấp 5 diện tích)
- **Khuôn viên trường có tường rào** ≥ 5 × 2 400 = **12 000 m²** → rào mới bao: X −56,9..71,9 · Z −73..24 = 128,8 × 97 = **12 494 m²** (5,2×).
  Bên trong rào gồm: lõi cũ (giữ nguyên) + dải công viên/đồng hoa/sân bóng/phòng điện cũ (giữ nguyên, nay thành sân vườn của trường) + **dải mới phía bắc**.
- **Sân trường** ≥ 5 × 337 = **1 685 m²** → thêm SÂN TRƯỜNG LỚN 89 × 21 = **1 869 m²** (Fibonacci) → tổng sân 2 206 m² (6,5×).
- Dải mới: `SCHOOL_EXT` = X −71,9..71,9 · Z −73..−39 (sâu 34 m, Fibonacci) — cách mép vòng xuyến 16,5 m.

## 3. Bố cục dải mới (tây → đông; bắc = −z)
| Hạng mục | Toạ độ | Ghi chú |
|---|---|---|
| **Sân trường lớn** (lát gạch `stoneWarmL`, kẻ vạch xếp hàng, cột cờ giữa) | X −56,9..32,1 · Z −60..−39 | 89 × 21; cột cờ tại (−12,4; −49,5) — thẳng hàng sân attend cũ (x −12,4) |
| **Dãy lớp học mới 3 tầng** | X −56,9..32,1 · Z −73..−60 | 89 × 13; MOD tầng 3,4 m (`floorY`), mái φ (`roofRise`), hành lang hiên phía sân (nam), cửa sổ `winSize()`; **lối xuyên** rộng 5 m tại x −2,5..2,5 cho cổng bắc |
| **Nhà thể chất** | X 38..72 · Z −73..−52 | 34 × 21 (Fibonacci), 1 tầng cao 2 × MOD.floor, mái vòm thấp |
| **Vườn trường + bồn hoa** | X 32,1..71,9 · Z −52..−39 | dùng model kit CC0 sẵn có (qn_*, plant_*), instancing |
| **Cổng bắc** (cổng phụ) | x −2,5..2,5 · Z −73 | đường hướng tâm bắc (RADIALS k=0) nối vào đây |
| **Tường rào khuôn viên** | chu vi X −56,9..71,9 · Z −73..24 | cao 1,6 m, trụ mỗi 5 m (Fibonacci), song sắt; chừa: cổng chính tây (giữ nguyên lối cũ), cổng bắc, mép nam giáp bãi biển/hồ (Z 24) để hở như cũ |
| **Lối nối cũ ↔ mới** | 1 ô cửa rộng 3,4 m ở tường bắc lõi cũ (Z −8) tại x −14..−10,6 | chỉ cắt ô cửa (tách hộp va chạm tường), không đổi hình tường còn lại |

## 4. Việc code (file + hàm)
1. `client/js/island/layout.js`: thêm `export const SCHOOL_EXT = [A[0], A[1] - 34, A[2], A[1]]` (dùng mảng r của khối A) và `export const CAMPUS = [-56.9, A[1] - 34, A[2], 24]`.
   - `RADIALS` (layout.js:94): r0 tính theo `rectDist(A)` **và** `rectDist(SCHOOL_EXT)` (tia ra khỏi cả hai) → đường bắc bắt đầu ở Z −73.
   - `flatDist` (terrain.js:65 dùng): thêm SCHOOL_EXT vào danh sách san phẳng (đất bằng FLAT).
2. `client/js/island/school-campus.js` (mới): `export function createSchoolCampus(ctx)` dựng mục 3 bằng `Batch` (academy/geo.js) + `matV()`/`mat()` của `standard.js`; mỗi hạng mục ≤ 1 lưới gộp (sân, dãy lớp, nhà thể chất, rào, cổng) → **≤ 8 draw call**; vật lặp (ghế đá, đèn, cây, bồn hoa) `scatterModel`/InstancedMesh. Va chạm: đẩy hộp vào `ctx.boxes` như school-town.js; cửa thông thuỷ ≥ 1,5 m, không kê đồ trong 1,6 m quanh ô cửa. Tên lưới `school-campus-*`; gốc nhóm `school-campus` (để nướng sáng).
   Gọi ở `client/js/ocean.js` ngay sau chỗ tạo school-town (tìm `createSchoolTown`/`school-town`).
3. Ô cửa tường bắc lõi cũ: tìm hộp tường bắc trong `zone-school.js`/`school-town.js` (ctx.boxes), tách làm 2 hộp chừa 3,4 m tại x −14..−10,6; thêm khung cửa (Batch) — KHÔNG đổi phần tường khác.
4. `tools/bake/zones.mjs`: thêm khu `school-campus` (root `school-campus`, ready `school-campus`, r 89, go: teleport tới (−12,4; −49,5)). Gọi `applyBaked('school-campus', group)` cuối `createSchoolCampus`.
5. Bản đồ nhỏ (world-map.js) + `ctx.mapPlaces`: thêm "Sân trường lớn", "Dãy lớp học mới", "Nhà thể chất", "Cổng bắc".
6. Biển chỉ đường: `ctx.waymarks.sign()` ở cổng bắc + ngã rẽ sân lớn.

## 5. Ngân sách + kiểm tra (phải qua hết)
- Khu Trường/quảng trường đang ~200 draw call (budget ≤ 150, "không thêm call") → dải mới chỉ vẽ khi trong tầm (ẩn theo khoảng cách như khu khác), tổng thêm ≤ 8 call khi nhìn thấy; ≤ 60k tam giác.
- `node tools/collide-test.mjs docs/shots/collide-x5 --sweep` (không kẹt, cửa đi qua được) · `node tools/walk-bot.mjs --out=docs/shots/nang-cap/x5 --tag=-x5` (đi được mọi cặp khu, gồm cổng bắc) · `node tools/perf-opt-cpu.mjs --out=docs/perf/x5` (CPU 4×, p99 < 50 ms) · `node tools/unify-shots.mjs --out=docs/shots/nang-cap/x5` (ảnh SAU so với `docs/shots/nang-cap/truoc`).
- φ: mọi số đo trên là Fibonacci/φ; tỷ lệ màu tường 61,8 · đá 23,6 · mái 14,6 %.
