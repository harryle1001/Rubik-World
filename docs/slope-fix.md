# Sửa lỗi không lên được dốc (12/2026, nhánh `claude/up-slope`)

## 1. Cách dò
`node tools/slope-test.mjs <thư-mục> [--step=12] [--routes-only] [--route=<tên>] [--same=<slope.json cũ>]`
- **Lưới điểm**: mỗi 12 m trên đảo chính + 4 vùng (Núi Tuyết, Làng Cổ, San Hô, Thành phố Tương lai), lấy mọi chỗ dốc ≥ 8° và dốc/bậc/cầu của công trình (~965 điểm). Ở mỗi điểm: đi bộ ↑, chạy ↑, chạy ↓ (khung chậm 1/20 s), xe đạp ↑ và ↓. Ghi:
  - **kẹt**: đi được < 40 % quãng mong đợi, phía trước không có vật cản, dốc ≤ 45°
  - **trượt**: dốc ≤ 45° mà bị tụt lùi · **giật**: độ cao/hướng đi đổi dấu ≥ 3 lần · **lơ lửng**: xuống dốc ≤ 50° mà rời mặt đất
- **Tuyến chính** (13 tuyến × đi bộ + xe đạp, bot lái theo điểm mốc thật, đi bộ biết né vật nhỏ): Học viện (bến → đường mòn 2 nhánh khắc vách → cổng → đại sảnh), Rừng Học viện, Rừng Thiên Định (bia đá → đá bước → khe dốc → ngã ba → cầu khỉ → hang → hồ), Hải đăng, Đền Tri Thức, Núi Tuyết, Làng Cổ (ruộng bậc thang), Làng chài, 5 lối vườn tròn.
- Ảnh: `docs/shots/slope/truoc/`, `sau/` (cùng toạ độ) và cặp leo dốc có nhân vật `*-truoc.png` / `*-sau.png` (`node tools/slope-shot.mjs`).

## 2. Kết quả lưới điểm (trước → sau)
| Loại (số điểm) | Trước | Sau |
|---|---:|---:|
| kẹt | 25 | 5 |
| trượt | 18 | 3 |
| giật | 99 | 20 |
| lơ lửng | 137 | **0** |
| **Điểm có lỗi / tổng** | **202 / 961** | **28 / 966** |

| Khu | Trước | Sau |
|---|---:|---:|
| Đảo chính | 72 | 26 |
| Công trình (cầu, bậc, sàn) | 3 | 2 |
| Núi Tuyết & Đài khí tượng | 81 | **0** |
| Làng Cổ Việt Nam | 46 | **0** |

28 điểm còn lại (xem `docs/shots/slope/sau/slope.json`):
- **8 điểm vách đá 63–78°** (rìa Rừng Thiên Định −221…−89, −293…−257; 67,−197): đúng thiết kế — không leo được, đẩy cần vào vách thì trượt/rơi xuống; bot đếm vài lần đổi hướng nhỏ lúc rơi.
- **6 điểm 42–49°** (91,−113 · 103,−113 · −65,−233 · 79,−257 · −221,−281 · −101,115): mặt tam giác lưới đất ở đó gắt hơn trung bình (cục bộ > 46°) → dừng/tụt nhẹ đúng giới hạn.
- **Xe đạp** ở 9 điểm: va đá/bụi (lưới va chạm), mặt đất gồ ghề khi lao dốc ≥ 17 m/s (bot đếm nhấp nhô) — không phải lỗi dốc.

## 3. Tuyến chính (trước → sau)
| Tuyến | Kiểu | Trước | Sau |
|---|---|---|---|
| Học viện: bến → đường mòn 2 nhánh → cổng → đại sảnh | đi bộ | ❌ đỉnh nhánh 2 (−824.8, −761.2) | ✅ 3/5 lần chạy · ❌ 2/5 lần kẹt ở bến (−811, −750) đất bằng — xem §5 |
| | xe đạp | ❌ | ❌ bến + khúc cua gắt chiếu nghỉ (xem §5) |
| Rừng Học viện: cổng rừng → hồ | đi bộ / xe | ✅ / ✅ | ✅ / ✅ |
| Rừng Thiên Định: bia đá → khe dốc → cầu khỉ → hồ | đi bộ | ❌ chân khe dốc 51°, cửa đông ngã ba, cầu khỉ | ✅ |
| | xe đạp | ❌ | ❌ đá bước qua lạch (xe không xuống nước — đúng), đầu cầu khỉ |
| Hải đăng: bến → bậc đá → cửa tháp | đi bộ / xe | ✅ / ✅ | ✅ / ✅ |
| Đền Tri Thức | đi bộ / xe | ✅ / ✅ | ✅ / ✅ |
| Núi Tuyết: chân núi → Đài khí tượng | đi bộ / xe | ❌ 49° / ❌ 44° (lưới chặn) | ✅ / ✅ |
| Làng Cổ: đình → ruộng bậc thang → đỉnh | đi bộ / xe | ❌ 3 bờ ruộng / ❌ | ✅ / ✅ |
| Làng chài Vịnh Én: cầu tàu | đi bộ / xe | ✅ / ✅ | ✅ / ✅ |
| 5 lối vườn tròn | đi bộ | 4/5 (vườn 3 kẹt vòng hoa) | **5/5** |
| | xe đạp | 2/5 | 2/5 (vật nhỏ 0,5 m ở đầu lối, xem §5) |
| **Tổng đi bộ** | | **7/13** | **12–13/13** |

Ảnh leo dốc (cùng điểm đầu, cùng 300 khung 1/30 s):
| Chỗ | Trước | Sau |
|---|---|---|
| Ruộng bậc thang Làng Cổ | leo 0,02 m, đứng chân bờ ruộng (`lang-co-ruong-bac-thang-truoc.png`) | leo 6 m, tới đích |
| Khe dốc Rừng Thiên Định | đi đúng tim lối qua được; lệch 1,8 m thì kẹt (tuyến) | leo 6,3 m, không trượt lại |
| Sườn Núi Tuyết | leo 9 m rồi kẹt vách 49° | leo 26 m, tới gần đỉnh |

## 4. Đã sửa (mỗi mục 1 commit)
1. `player.js` — vật lý dốc:
   - Leo tối đa **46°** (≈ 45°), đo dốc trên đoạn **nhìn trước 0,5 m** thay vì từng bước 0,25 m → mép tam giác lưới đất không còn "vấp".
   - **Trượt chỉ khi > 50°** (trễ 4° so với ngưỡng leo) → hết rung qua lại ở mép dốc; đang trượt thì bỏ phần vận tốc hướng lên dốc (không "treo" giữa dốc khi đẩy cần).
   - **Bước bậc** (step offset): gờ/bậc đất ≤ 0,6 m mà mặt trên đi được (≤ 46°) → bước lên.
   - **Pháp tuyến minmod** (lấy sai phân phía thoải hơn): đứng chân vách/mép đỉnh không bị đẩy trượt oan.
   - **Hút mặt đất theo tốc độ** (ngưỡng = quãng ngang khung × tan 55°): xe đạp 17 m/s, khung chậm 1/20 s vẫn bám dốc → hết lơ lửng.
   - Đang rơi/nhảy không "trèo" vách đất cao hơn chân > 0,45 m; dịch chuyển xoá vận tốc trượt; kiểm tra mép nước theo độ cao chân (xe đạp qua cầu cao, thuyền chui gầm cầu).
2. `regions/plan.js`, `regions/build.js` — bờ ruộng Làng Cổ thành dốc ≤ 42° (trước vách 0,88 m), sườn Núi Tuyết ≤ 45° (nhiễu sống núi ×3 thay ×8), mặt đất 4 vùng `noCollide` (trước bị quét mặt dốc thành tường vô hình).
3. `zone-destiny.js` — bụi rậm va chạm đúng vòng tròn r 1,3 m (không quét tán tới 1,8 m) → cửa đông Ngã ba 1 qua được.
4. `destiny-plan.js` — chân khe dốc nối đá bước 42° (trước 52°: bước lên rồi bị trượt lại).
5. `town-buildings.js` — vòng hoa vườn tròn chừa lối vào.

## 5. Còn lại (ngoài phạm vi dốc)
- **Bến Học viện (−811, −750)**: 2/5 lần chạy bị 1 ô lưới va chạm chặn trên đất bằng (nguồn: mesh `academy`), chạy riêng tuyến thì thông. Nghi vật động (thuyền/NPC) đứng yên đủ 2 lần quét bị tính là vật tĩnh — cần xem `collide.js` (bỏ vật có `userData.dynamic`).
- **Xe đạp** (`claude/up-bike`): kiểu lái mới "vận tốc theo đầu xe" áp sát tường thì dừng hẳn (không trượt dọc tường) — kẹt ở tường bến, khúc cua chiếu nghỉ 180° đường mòn Học viện, đầu cầu khỉ.
- **Vật nhỏ 0,5 m ở đầu 3 lối vườn tròn** (InstancedMesh không tên, 21 bản sao): đi bộ né được, xe đạp đi thẳng bị chặn.
- **Cầu khỉ Rừng Thiên Định**: thỉnh thoảng bot tuyến đứng yên ở đầu cầu (tốc độ 0, không có ô chặn) — dò riêng (đi bộ, xe đạp, khung 1/20 s) đều qua; nghi sự kiện trên cầu tạm khoá điều khiển.
- **Làng chài (sau khi ghép nhánh chính 02/12)**: nhà `fish-market-out` mới (arch-coast) nằm trên tuyến thử đầu cầu tàu — không phải dốc, cần xem lại lối đi quanh chợ cá.
- **full-playtest** (máy tính, trước lần ghép cuối): **26/29** (nhánh chính trước đó 25/29) — đỏ `academy` (cầu thang trong lâu đài), `lighthouse` (leo tháp, chỉ máy tính), `destiny`; cả 3 đỏ sẵn từ trước. `destiny` trong lượt chạy đầy đủ kẹt ở cửa khe sau khi bot rơi xuống lạch; dò riêng (phím W thật, 250 ms đổi hướng, cả xuất phát dưới nước) đều leo qua khe tới y 3,5 m.
- `collide-test`: máy tính **40/40**, điện thoại **39/40** (ca thùng rác sân trường — đã đỏ từ trước trên nhánh chính, `docs/arch-academy.md`).
