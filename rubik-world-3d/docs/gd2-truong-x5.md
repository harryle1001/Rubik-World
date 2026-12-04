# GĐ 2 — Trường + sân trường gấp 5 lần DIỆN TÍCH (chủ dự án chốt 05/12) — BẢN 2

Lớp trên: `docs/ke-hoach-nang-cap-do-hoa.md` mục 0.1 (không vẽ lại), 0.3 (×5 diện tích), **0.5 (luật kiến trúc mở cổ điển châu Âu)**.
Bản 1 (dải chữ nhật + tường rào) bị Antigravity bắt 5 lỗi hình học (vòng xuyến là ĐƯỜNG TRÒN, rào đâm lầu tháp/chắn đường hướng tâm, ô cửa trúng bảng đen) → bỏ.
Toạ độ thế giới (m): x đông, z nam, bắc = −z. Góc θ đo như `zoneAngle`: −90° = bắc, −45° = đông bắc, −135° = tây bắc.

## 1. Ràng buộc đo được
| Vật | Số đo |
|---|---|
| Khối A (trường hiện có) | X −71,9..71,9 · Z −39..39 |
| Lõi trường có tường | X −56,9..18,1 · Z −8..24 = **2 400 m²** · sân hiện có 337 m² |
| Vòng xuyến (tròn, tâm 0,0) | lòng đường r 89,5..94,5 · hàng cây trong r 87,3 · ngoài r 96,7 |
| Đường hướng tâm giữ nguyên (`RADIALS`) | k=0 bắc (x = 0, từ z −39,5) · k=1 ĐB θ −45° và k=7 TB θ −135° (từ r 55,5) · k=2 đông (z = 0) |
| Lầu tháp bắc cổng (school-front.js) | x −61,6..−54,75 · z −28,45..−21,6 — không đụng |
→ Mọi công trình mới nằm trong **r ≤ 81** (cách hàng cây ≥ 6 m) và **z ≤ −39** (ngoài khối A). Không tường rào, không cắt tường cũ, không đổi `RADIALS`.

## 2. Diện tích đạt ×5
- **Khuôn viên trường** (không rào — ranh giới bằng lát nền, bồn cây, cột đèn): A trừ dải biển phía nam (Z 24..39) và sân đón tây (X −71,9..−56,9) = 8 114 m² + **vùng bắc mới** (z ≤ −39, r ≤ 81) ≈ 4 400 m² → **≈ 12 500 m² ≥ 12 000 (5,2×)**.
- **Sân trường**: SÂN DANH DỰ mới (z ≤ −39, r ≤ 68, giữa 2 đại lộ θ −135°..−45°, trừ lề đường 2,5 m mỗi bên) ≈ **2 050 m²** + 337 cũ = 2 387 m² ≥ 1 685 (**7×**).
- Diện tích sàn dinh thự: 1 014 m²/tầng × 3 tầng.

## 3. Bố cục (kiểu cung điện học viện Baroque — trục đối xứng là đường hướng tâm bắc k=0)
| Hạng mục | Hình học | Kiến trúc (tỷ lệ vàng, không gian mở) |
|---|---|---|
| **Dinh thự vòng cung (exedra)** | vành khuyên r 68..81 (sâu 13), θ −120°..−60° (cung 60°, dài 71,2 m ở r 68) | 3 tầng: trệt H1 = 3,4·φ = 5,5 m · tầng 2 H2 = φ³ = 4,24 m · tầng áp mái H3 = 3,4 m. Mặt hướng sân (r = 68): **hành lang vòm mở (arcade/loggia)** 13 nhịp (Fibonacci) × 5,48 m dọc cung; trụ có cột Ionic áp, vòm bán nguyệt, lòng vòm rộng : cao = 1 : φ. Sau hành lang (sâu 5 m) là dãy phòng học, mỗi phòng 2 nhịp, **cửa 2 cánh mở được** (`ctx.doors.add`, rộng φ, cao φ²) + cửa sổ vòm nhìn ra sân; trong phòng: bàn ghế/bảng từ kho `models/kit/school_*`, `furn_*`. Tầng 2: ban công lan can con tiện chạy dọc cung; tầng áp mái: cửa sổ tròn (oculus). Mái bằng lan can + bình hoa đá; phào chỉ đỉnh mỗi tầng. Mặt sau (r = 81): tường đá có cửa sổ vòm, không cửa ra đường vòng |
| **Khải hoàn môn + vòm trung tâm** | giữa cung θ −90°, lối thông rộng 5 m (đường k=0 xuyên qua) | vòm cao 5·φ = 8,1 m, 4 cột Corinth, trán tường tam giác (góc mái theo `roofRise`); trên là trống tròn + **mái vòm (dome)** bán kính φ⁴ = 6,85 m, đèn lồng đỉnh + điểm vàng `PHI_GOLD` |
| **2 điện tròn đầu cung (tholos)** | tâm r 74,5 tại θ −126,4° và −53,6°, bán kính 6,5 (mép ngoài r 81; cách đại lộ 11,1 m; cách đầu cung 1,8 m — nối với cung bằng 1 nhịp hiên cột) | **vòng 13 cột** (Fibonacci) cao 5,5, mái vòm thấp, **không tường** — tây: Nhà thể chất mở (sàn gỗ, xà, thảm), đông: Thư viện mở (kệ sách giữa các cột, ghế đọc) |
| **Sân danh dự** (cour d'honneur) | vùng mục 2 | lát `stoneWarmL`; trục giữa = đường k=0 lát `stoneCreamL`; **đài phun nước tròn** tại điểm vàng của trục: z = −39 − 0,618·(68 − 39) = **−56,9**; cột cờ trước vòm trung tâm (z −64); 4 vườn hoa kiểu Pháp (parterre: viền cây cắt tỉa thấp, hình xoắn ốc vàng) đối xứng 2 bên trục; vạch xếp hàng chào cờ |
| **2 đại lộ chéo** (k=1, k=7 giữ nguyên) | dọc 2 mép sân | hàng cây xén + cột đèn cổ điển mỗi 5 m (Fibonacci) hai bên |
| **2 vườn rừng nhỏ (bosquet)** | phần z ≤ −39, r ≤ 81 nằm NGOÀI 2 đại lộ (ĐB và TB) | lùm cây (qn_*), ghế đá, 1 tượng/vườn — mở, không rào |
| **Lối nối lõi cũ ↔ sân mới** | qua dải công viên bắc trong A (đã mở) | KHÔNG cắt tường cũ. Lối hiện có giữa hội trường (x 18,1) và phòng điện (x 24,1) — Antigravity xác nhận đi qua được; nếu bị chặn → báo, không tự cắt |

## 4. Việc code
1. `client/js/island/layout.js`: `export const CAMPUS_N = { r0: 68, r1: 81, rCourt: 68, rMax: 81, zEdge: A[1], a0: -120 * PI / 180, a1: -60 * PI / 180, tholos: [-126.4, -53.6], tholosR: 6.5 }` (A = mảng r khối A). Không sửa `RADIALS`.
   `flatDist`/danh sách san phẳng (terrain.js:65): thêm vùng z ≤ A[1], r ≤ 84 → đất bằng FLAT.
2. `client/js/island/school-campus.js` (mới): `export function createSchoolCampus(ctx)` → nhóm `school-campus`.
   - Hình cong: dựng bằng `THREE.LatheGeometry`/`RingGeometry`/`CylinderGeometry` mở theo cung (thetaStart/thetaLength) + `ExtrudeGeometry` cho vòm cuốn; KHÔNG dùng BoxGeometry cho thân nhà (chỉ cho bậc/bệ nhỏ).
   - Gộp `Batch` (academy/geo.js) + `matV()`: dinh thự 1 lưới, vòm trung tâm + dome 1 lưới, 2 tholos 1 lưới, sân + đài phun 1 lưới; **cột, trụ lan can, bình hoa, đèn = InstancedMesh** (mỗi loại 1 call). Tổng ≤ 10 draw call, ≤ 80k tam giác. Đồ trong phòng (kit) ẩn khi người chơi > 55 m.
   - Cửa phòng học: `ctx.doors.add({ x, y, z, ry, parent: group, name: 'school-campus-door' })` (client/js/island/doors.js đã có).
   - Va chạm: collide.js tự quét mesh tĩnh (không cần đăng ký); cửa thông thuỷ ≥ 1,5 m, không kê đồ trong 1,6 m quanh ô cửa; hành lang vòm thông suốt.
   - Tầng 2–3 v1: nhìn từ sân (ban công, cửa sổ); cầu thang lên tầng làm ở GĐ 5.
   - Cuối hàm: `applyBaked('school-campus', group)`.
   - Gọi ở `client/js/ocean.js` ngay sau `createSchoolTown(ctx)`; `update(dt)` nếu có nước phun/cờ bay.
3. `tools/bake/zones.mjs`: khu `school-campus` (root/ready `school-campus`, r 89, go: teleport (0, −50)).
4. Bản đồ + `ctx.mapPlaces`: "Học viện vòng cung", "Sân danh dự", "Nhà thể chất mở", "Thư viện mở"; `ctx.waymarks.sign()` ở 2 đầu đại lộ chéo và trước vòm trung tâm.
5. Màu: chỉ `PAL` (đá kem 61,8 % · đá xám ấm 23,6 % · mái/dome 14,6 %), điểm vàng `PHI_GOLD` ≤ 1/13 diện tích.

## 5. Kiểm tra (phải qua hết)
`node --check` · `node tools/asset-lint.mjs` 0 lỗi · `node tools/collide-test.mjs docs/shots/collide-x5 --sweep` (GPU=1; vào được mọi phòng qua cửa, đi suốt hành lang vòm, xuyên vòm trung tâm) · `node tools/walk-bot.mjs --out=docs/shots/nang-cap/x5 --tag=-x5` (mọi cặp khu, cả 3 đường k=0/1/7) · `node tools/perf-opt-cpu.mjs --out=docs/perf/x5` (p99 < 50 ms; ghi draw call/tam giác khu Trường trước/sau) · `node tools/unify-shots.mjs --out=docs/shots/nang-cap/x5` + 6 ảnh mặt đất: sân danh dự nhìn về vòm, hành lang vòm, trong 1 phòng học (cửa mở), tholos thể chất, tholos thư viện, nhìn từ đường vòng · đo diện tích trong code (khuôn viên ≥ 12 000, sân ≥ 1 685) · không vật nào ở r > 81.
