# Va chạm kín toàn đảo — không xuyên tường, cây, vật (collide.js · 12/2026)

## Kết quả cuối (bot dò toàn đảo, sau khi ghép up-arch-academy/coast/school)

| Chế độ | Điểm thử | Lần lao (chạy · xe đạp · chổi bay thấp, thẳng + chéo 35°) | Xuyên | Thân lấn sâu > 12 cm | Cửa qua được | Lỗi console |
|---|---|---|---|---|---|---|
| Máy tính 1280×800 (sau ghép up-traverse/up-unify) | 25 (16 ngoài trời + 9 trong nhà) | 396 | **0** | 6 | **86/86** | 0 (chỉ 404 tài nguyên của nhánh khác) |
| Điện thoại 390×844 (bản cuối) | 25 | 414 | **0** | 6 | **86/86** | 0 |

Lượt kiểm chứng trên code cuối (`dat/`, chạy + chổi, 14 điểm): **164 lần lao, 0 xuyên, 86/86 cửa**.
Lần dò ĐẦU (trước khi sửa): 216 lần lao → **29 xuyên**, 82/86 cửa (`docs/shots/collide-all/truoc/`).
Máy thử không GPU chạy 4–8 khung/s → dt luôn bị kẹp 1/20 s: mọi lần thử đều là tình huống "máy chậm" (bước dài nhất).

Trong nhà đã dò: Học viện Pha Lê tầng −1…3 (lớp học, phòng nhà, phòng Hiệu trưởng, Phòng Thư Cú, tháp xoắn), Toà học tập 3 tầng, trong tháp hải đăng.
Ngoài trời: lưới điểm 34 m trên mọi vùng đất + cạnh từng toà nhà/tường (ctx.boxes), rải đều; điểm trống (không vật trong 16 m) bỏ qua.

Ảnh: `docs/shots/collide-all/dat/` (nhân vật dừng sát vật — đạt) · `truoc/` (lỗi trước khi sửa: lọt trong bình gốm Học viện, xuyên cây sồi, chổi xuyên trường…).
Chi tiết từng lần: `sweep.json`, `sweep-mobile.json`.

### Lỗi tìm ra và cách sửa
| Lỗi (bot tìm) | Nguyên nhân | Sửa |
|---|---|---|
| Đồ nội thất Học viện (bình, sofa, ghế bành, bàn) không chặn | độ cao lưu Int16 1/32 m chỉ ±1000 m; nội thất ở ~1600 m → bị kẹp | độ cao **tương đối gốc chunk** (`ch.y0`); chunk dựng lại khi người lên/xuống > 600 m |
| Chổi xuyên trường, nhà, đồ trong lâu đài | `fly` bỏ qua mọi va chạm; trong lâu đài camera "cao" so với mặt đất đảo | chổi/khinh khí cầu tra lưới khi cách mặt đỡ < 21 m; collide.js chỉ nghỉ khi thật sự bay cao |
| Chổi bị nhấc vọt lên đỉnh hải đăng / xuyên vách | mặt đỡ trong bề dày vách = đỉnh tháp (30,9 m) — luật mép bậc coi vách là bậc | bay thấp: mặt đỡ phía trước cao hơn chân > 1,1 m = tường; mép bậc chỉ tính khi mặt đỡ ≤ 1,1 m trên chân |
| Xuyên thân cây (cây khu khác thêm, cây khổng lồ ×27 cành sà thấp 4,5 m) | vòng tròn đặt tay (hoặc không có) | `terrain.js trunkCols`: bán kính **đo từ model** (dải 0,3–1,4 m trên gốc), cho mọi cây/đá/gốc/khúc gỗ; cây phóng > ×3 đo từng đỉnh |
| Vừa dịch chuyển/vào khu lao ngay → xuyên | lưới cần 2 lần quét (~1,6 s) + ngân sách nhỏ | **làm nóng đồng bộ** khi vào game (600/400 ms) và khi dịch chuyển > 12 m (250/150 ms máy tính/điện thoại); vật mới trong 60 m đăng ký ngay; 3 s sau đó quét 0,2 s, ngân sách ×4 |
| Tâm lọt vào ô vừa nạp → bị đẩy ra SAU tường | hướng đẩy tính từ tâm ô tới chỗ mới | đẩy về phía **chỗ cũ** |
| Nhà nhiều tầng: tường tầng trên bị bỏ | mỗi ô ≤ 2 dải độ cao, dải thứ 3 bị vứt | giữ 2 dải **gần chân người chơi**; người lên/xuống > 6 m → dựng lại chunk |
| Kẹt ở cửa tháp xoắn | mép bậc xoắn đầu tiên (0,41 m) chạy đúng tim cửa, mặt đỡ chỉ tính trong cung bậc | ô mép bậc tìm mặt đỡ trong ô ± 0,2 m |
| Khựng ở cửa hẹp khi đi chéo | 3 lượt đẩy vẫn bị 2 phía ép → đứng lại | 4 lượt; còn lấn ≤ 3 cm thì cho đi |
| Phòng khách 1 (T2) / Nhà Long (T3) bị bịt kín | cửa (7, 30) nằm lọt trong tháp xoắn tây | dời cửa ra hành lang (11,5; 30) |
| Đồ chắn lối cửa (bàn, sofa Hiệu trưởng, bàn viết thư Phòng Thư Cú) | trước đây đồ không chặn nên không lộ | lùi đồ; furnish.js bỏ model đặt trong 1,6 m quanh ô cửa |

Còn 404 tải tài nguyên (không thuộc va chạm) xuất hiện sau khi ghép nhánh chính 12/2026.

Ghi riêng (không tính xuyên): **bậc thềm/gờ thấp ~0,45 m chưa có mặt đỡ** (bậc trước Học viện Trí Tuệ, chân tháp hải đăng, thùng hàng…: 10–11 chỗ) — nhân vật lướt qua thay vì bước lên; cần mặt đỡ (groundExtra) → việc của session mặt đi/dốc (up-slope).

### Hiệu năng (`tools/perf-opt-cpu.mjs`, điện thoại 390×844, CPU chậm 4×, 30 s/kịch bản) — `docs/perf/collide/`
| Kịch bản | collide.js ms/khung: trước → sau → **cuối** | JS/khung TB trước → cuối | p99 trước → cuối |
|---|---|---|---|
| Thị trấn | 3,60 → 1,48 → **1,69** | 76,2 → 77,1 | 169 → 150 |
| Quảng trường | 0,86 → 0,90 → **0,72** | 69,5 → 58,7 | 135 → 92 |
| Học viện | 2,43 → 2,51 → **2,87** | 76,1 → 79,4 | 160 → 147 |
("cuối" = có thêm làm ngay khi ô dưới chân chưa dựng; +0,44 ms ở CPU chậm 4× ≈ +0,1 ms máy thật · `sau-cuoi.txt`)
Không tụt (chênh trong biên nhiễu máy ảo; Học viện có 1 khung làm nóng khi dịch chuyển). Không lỗi console.

## Bot dò toàn đảo — `node tools/collide-test.mjs <thư-mục> --sweep [--mobile]`
- Trọng tài **độc lập** với lưới: tia raycast vào mesh thật. Mỗi khung: tia chỗ cũ → chỗ mới ở 0,45 m và 1,0 m trên chân cắt mặt đứng (cao hơn sàn > 0,32 m) = **XUYÊN**; 8 tia quanh thân 0,23 m = **LẤN SÂU**; chỉ vướng ở 0,45 m = bậc thấp (ghi riêng).
- Không làm nóng lưới trước khi lao (dịch chuyển 0,4 s là lao) → bắt cả lỗi "vừa vào khu".
- Cửa: Học viện (mọi tầng) + hải đăng; tới tâm cửa trước, chọn chỗ đứng trống 2 bên, đi thẳng qua; qua = vượt tâm cửa ≥ 1,2 m.
- Tuỳ chọn: `--spots=N` · `--modes=run,bike,broom` · `--only=outdoor|interior|doors` · `--at=x,z` · `--shots=N` · `--okshots=N`. Lâu: ~45 phút máy tính, ~32 phút điện thoại.
- Gỡ lỗi trong trang: `__island.collide.srcAt(x, z)`, `.debugSrc(mesh)`, `.cellAt/.idx`, `resolve(...)` với `out.dbg = []` → danh sách ô đã đẩy.

**Chuẩn cho session khác thêm nhà/nội thất:** không cần đăng ký va chạm (tự quét). Mesh nào không được chặn: `userData.noCollide = true`. Cửa phải rộng ≥ 1,5 m thông thuỷ; không kê đồ trong 1,6 m trước/sau ô cửa. Chạy `--sweep --only=interior` (hoặc `--at=x,z`) sau khi ghép.

---

# (Lần 1, 11/2026) Va chạm chung — nhân vật không xuyên cây, ghế đá, cột đèn… (collide.js)

Lỗi chủ dự án báo: nhân vật đi **xuyên** cây, ghế đá và nhiều loại vật thể.

## 1. Rà soát hệ va chạm cũ

| Cơ chế cũ | Ai dùng | Ghi chú |
|---|---|---|
| `ctx.colliders` (vòng tròn x, z, r) | terrain.js (cây, đá lớn, gốc, khúc gỗ), plaza, ga tàu, đền, yard-life, easter-eggs, hải đăng, làng chài, zen, destiny… | mỗi file tự đẩy tay; bụi `colR = 0` → đi xuyên |
| `ctx.boxes` (hộp AABB + top) | nhà/tường school-town, school-interior `solid()`, zone-east, sân bay, regions t1, cổng | chỉ tường/nhà lớn |
| `ctx.grid` (physics.js) | lưới 8 m tra nhanh 2 loại trên | |

**Nguồn vật thể CHƯA đăng ký va chạm** (đi xuyên được trước khi sửa):
- Toàn bộ đồ `placeKit` (InstancedMesh KayKit/Kenney): ghế `prop_bench`, đèn `prop_lantern`/`prop_light_apron`, hàng rào `fence_simple`/`fence_picket_low`, sạp `prop_stall_*`, thùng rác `prop_bin`, bồn cây `prop_planter`, biển chỉ đường, ô bãi biển, thùng hàng/thùng phuy, lều, xe đỗ (xe đạp, máy kéo, xe tải, cứu hoả…), khúc gỗ, bồn/bụi sân trường — ở thị trấn, sân trường, bãi biển, nông trại, sân bay, cắm trại, vùng mới (regions t2), hải đăng, Học viện.
- Đồ dựng gộp bằng `Batch` (merged mesh): ghế đá + bồn phượng sân trường (zone-school.js), ghế đá/cột cờ/cột đèn trong town-buildings, đồ trang trí Phố Phép Thuật, làng chài, tàu, Rừng Thiên Định, làng phù thuỷ xây nhà (academy/build.js).
- Bụi cây terrain (`bush`, `berry`: colR = 0).

## 2. Cơ chế chung mới — `client/js/island/collide.js`

- **Không cần từng file đăng ký.** Mỗi φ/2 s quét cảnh; Mesh/InstancedMesh **đứng yên qua 2 lần quét** được lập chỉ mục 1 lần: chỉ lấy **mặt đứng** (pháp tuyến nghiêng > 45°) → thân cây/cột/chân ghế/hàng rào chặn, **tán cây/mái/mặt ghế không chặn**.
- **Lưới không gian theo chunk 16 m, ô 0,25 m**, mỗi ô ≤ 2 khoảng độ cao `[lo, hi]` (Int16). Chunk chỉ **nạp trong 40 m quanh người chơi, gỡ khi xa > 72 m** (≈ 1 MB); InstancedMesh đăng ký **theo từng instance matrix**.
- Luật chặn (so với chân người, nền đích): vật cao **≤ 0,3 m** (cỏ, hoa, nấm, gờ) → đi qua; đáy vật cao hơn **1,4 m** (tán, đèn treo, mái hiên) → đi dưới; còn lại chặn. Nhảy lên cao thì vượt được vật thấp. Bậc thềm/sàn đã có mặt đỡ (groundExtra/hộp) vẫn bước lên như cũ.
- **Trượt dọc** vật cản (đẩy vòng tròn thân người R = 0,35 m ra khỏi ô), chia bước ≤ 0,25 m; khe hẹp hơn thân người → đứng lại, không chen; đã lấn (vừa lên/xuống xe, dịch chuyển) → không lún sâu thêm, tự đẩy ra 2 cm/bước.
- **Vật động tự loại:** đổi vị trí ở 3 lần quét liên tiếp (người, xe chạy, thuyền, chim, cá), SkinnedMesh, `person-*`, mesh gắn xương, nhân vật chính, viền toon, vật trong suốt/nước. Vật bị ẩn rồi hiện lại không đổi chỗ → đăng ký lại ngay. Cây/đá/bụi terrain (`nature-*`, đổi bản sao theo khoảng cách) dùng vòng tròn cũ; bụi nay có lõi chặn.
- Dùng ở: `player.js` (đi, chạy, xe đạp, thú cưỡi — cùng vòng va chạm), `silver-board.js` (ván bay khi sát đất ≤ 2,6 m), **camera** (`camClear`: tia điểm nhìn → camera dừng trước thân cây/cột chạm xuống gần điểm nhìn). NPC đi bộ: chưa nối (có sẵn `ctx.collide.blocked(x, z, y)` để dùng sau).

## 3. Tự kiểm tra — `tools/collide-test.mjs`

`node server/index.js &` rồi `node tools/collide-test.mjs docs/shots/collide [--mobile] [--n=34]`

Mỗi ca: dịch chuyển cách vật 3,2 m (hướng có đường trống, mặt phẳng), **chạy thẳng vào tâm vật 2,4 s**, rồi **đi vòng ra sau vật** (qua 1 điểm bên hông). Đo mỗi khung khoảng hở nhỏ nhất từ tâm người tới vật chặn **dọc cả đoạn đi giữa 2 khung** (bắt "nhảy cóc"). Đạt khi: không xuyên (hở ≥ 0,05), không lấn (hở ≥ R − 0,05 = 0,30 m), không kẹt cứng (thử 8 hướng, có hướng đi được), không lỗi console.

| Chế độ | Ca thử | Đạt | Loại vật (13) | Khu (~15 ô 60 m) | Lỗi console |
|---|---|---|---|---|---|
| Máy tính 1280×800 | 34 | **33** | ghế, ghế đá, cây, đá, bụi, đèn, biển chỉ đường, thùng rác, bồn cây, sạp, lều, xe đỗ, khúc gỗ | sân trường, thị trấn, công viên, nông trại, bãi biển, khu cắm trại, sân bay… | 0 |
| Điện thoại 390×844 | 34 | **33** | (12 loại tương tự) | ~15 | 0 |

Một lần chạy máy tính trước đó (ngưỡng bước qua 0,4 m, chưa có luật "khe hẹp"): **34/34**.

**Không ca nào xuyên qua vật.** Ca chưa đạt duy nhất (cả 2 chế độ, cùng 1 chỗ): thùng rác sân trường (−1,4; 10,8) đặt cách trụ cổng 0,5 m (hẹp hơn thân người 0,7 m). Trụ có hộp chính xác cũ (`ctx.boxes`), nhân vật dừng cách **mặt trụ thật** đúng 0,35 m, nhưng cách **ô lưới lượng tử 0,25 m** của trụ 0,15 m → test tính là "lấn". Không phải xuyên.

Ảnh: `docs/shots/collide/*.png` (máy tính) và `*-mobile.png` (điện thoại) — nhân vật dừng sát ghế, thùng rác, đèn, lều, cây… Kết quả chi tiết từng ca: `result.json`, `result-mobile.json`.

### Chi phí JS/khung (điện thoại, chỉ phần collide.js = phần thêm vào)

| | đứng yên | đi bộ 8 s (nạp chunk mới) |
|---|---|---|
| tra va chạm + camera / khung | 0,014 ms | 0,009 ms |
| việc nền (quét + lập chỉ mục + vẽ chunk) / giây | 1,2 ms/s | 4,1 ms/s |
| **quy về 60 khung/s** | **≈ 0,03 ms** | **≈ 0,08 ms** |

Máy thử không GPU chỉ chạy 5–10 khung/s nên việc nền định kỳ dồn vào ít khung (số "mỗi khung" thô: 0,19 / 0,43 ms); quy đổi theo giây cho máy thật 60 khung/s. Trần cứng: việc nền ≤ **0,25 ms/khung** trên điện thoại (0,5 ms máy tính), tra cứu không cấp phát bộ nhớ → tổng ≤ +0,3 ms/khung. Bộ nhớ: ~35–42 chunk ≈ 1,1–1,3 MB + chỉ mục ~0,42 triệu số.

Hạn chế đã biết: vật xuất hiện lần đầu cần ~0,8–1,6 s mới chặn (đủ xa vì vùng/đồ nạp từ 89–144 m); vật cao 0,3 m – STEP chặn chứ chưa "đứng lên" được (trừ khi đã có mặt đỡ); ô 0,25 m làm vật mảnh "dày" thêm tối đa 0,25 m.
