# Kế hoạch v86 — Rubik World theo nhịp nông trại chill

Mục tiêu: cảm giác "chơi mãi không chán" của thể loại nông trại nhẹ nhàng, nhưng là thế giới Rubik riêng — đảo trường học, học sinh,
Rubik + cờ vua là kỹ năng, văn hoá Việt (chợ quê, đình làng, Tết, Trung thu). KHÔNG chép game khác: không tên, nhân vật, hình, nhạc, bản đồ của game nào.
Không thua, không phạt; mọi con số theo φ = 1.618. Claude viết lõi khó; Anti làm nội dung, vẽ Flow (tuần tự, 1 phiên), chơi thử, chấm điểm.

Nhánh gốc: `v86-core` (tách từ `tong-flow` = bản đã gộp Flow v83–v85). Mỗi lõi 1 file `js/ext/v86x-*.js`.

## 7 lõi (Claude)
| # | Lõi | File | Nội dung |
|---|---|---|---|
| 1 | Nhịp một ngày | `v86d-ngay.js` ✅ | Sức 178, việc nông tốn 2/3/5 theo bậc dụng cụ, ăn hồi sức; ngủ từ 18:00 → 6:00 hôm sau, cây +1 ngày, sức đầy; khuya 2:00 tự ngủ gật (sức 61.8 %); thùng bán qua đêm; nhịp ×86 (1 ngày ≈ 14 phút) |
| 2 | Lịch 4 mùa + lễ hội | `v86l-lich.js` ✅ | Mùa 28 ngày (thay đổi mùa mỗi ngày), lịch có ngày lễ: Tết, Hội làng, Đua thuyền, Trung thu, Giáng sinh trường; cây hợp mùa, sang mùa cây trái mùa héo nhẹ (thu về hạt) |
| 3 | Kết bạn NPC | `v86b-ban.js` | Tặng quà 1 lần/ngày, thích/ghét theo nhân vật, 5 mức thân (tim), mỗi mức mở 1 cảnh truyện ngắn; sinh nhật NPC trong lịch |
| 4 | Nhà + nâng cấp | `v86n-nha.js` | Chòi nông trại → nhà gỗ → nhà 2 tầng (bếp, phòng ngủ, nhà kính); giá 1.000 / 2.618 / 6.854 |
| 5 | Chế tạo | `v86c-che.js` | Công thức: bù nhìn, bình tưới tự động, máy làm mứt, thùng ong, hộp giữ tươi; nguyên liệu gỗ/đá/quặng |
| 6 | Khám phá | `v86k-hang.js` | Hang dưới núi đá: tầng sinh ngẫu nhiên, nhặt quặng/đá quý, không quái — câu đố Rubik mở cửa tầng |
| 7 | Vẽ bằng card đồ hoạ | `v86p-pixi.js` | Thay phần vẽ Canvas 2D sang PixiJS (WebGL) nếu FPS điện thoại < 55 — giữ nguyên logic |

## Việc Anti mỗi lõi
- Kiểm tra + nâng cấp + thực thi code lõi (chơi thật, 3 khổ màn hình, tự chấm ≥ 9).
- Nội dung: đặt điểm trên đảo, NPC quà thích/ghét, cảnh truyện, công thức, tầng hang.
- Ảnh Flow: gom vào 1 đợt vẽ tuần tự (chòi/nhà 3 bậc, thùng bán, giường, máy chế tạo, hang, chân dung NPC 5 cảm xúc, icon lịch lễ hội).
- Bản đồ: khu nông trại / trong nhà / hang có thể dựng bằng Tiled (miễn phí, xuất JSON) — lõi đọc JSON đó.

## Đồ hoạ: nâng cấp hết + thế giới đồng bộ (GPU)
**Vẽ bằng card đồ hoạ:** màn chính đã do Chrome vẽ bằng GPU (canvas 2D tăng tốc). 6 canvas phụ dùng `willReadFrequently`/`getImageData`
(v47w-worldfix, v58t-tap, v66t-art, v67l-jobs, v80a-art, v45-shop…) chạy CPU nhưng chỉ khi tải — Anti đo xem có cái nào đọc lại mỗi khung không, có thì bỏ.
Thử nghiệm luôn dùng trình duyệt GPU (`--use-angle=d3d11 --enable-gpu`). Lõi 7 (PixiJS/WebGL) làm khi FPS điện thoại < 55.

**Một phong cách cho cả đảo** (đề chung `docs/art-v83/DE-CHUNG.md`): pixel-art ấm, viền nâu sẫm 1 px, bóng đổ elip nhạt, ánh sáng từ trái-trên,
bảng màu chung (mùa đổi sắc cỏ/lá, không đổi viền). Một model: Nano Banana Pro — hết lượt thì CHỜ, không trộn model khác (tránh lệch nét).

**Thứ tự vẽ** (gom 1 phiên Flow tuần tự, ≤ 2 tab):
1. Bù 4 bảng v85 (vật nuôi, dụng cụ, cây, tư thế) + tấm nền 27 khu + nền mùa/đêm.
2. 192 vật cũ chưa nâng cấp (6 nhóm: nội thất, xe/thuyền/máy bay, giao diện + biểu tượng, hiệu ứng + thời tiết, mini game, công trình + thú + đảo nhỏ).
3. v86: chòi → nhà gỗ → nhà 2 tầng, thùng bán, giường, đồ lễ hội (đèn ông sao, cây nêu, thuyền đua, hoa đăng, cây thông), quà (bánh chưng, bánh trung thu, hộp quà).
4. Chi tiết thêm từng khu: lớp mặt đất (vệt cỏ, sỏi, vũng nước, lá rụng theo mùa), vật nhỏ rải (hoa dại, nấm, đá cuội), vật động (cờ bay, khói bếp, đom đóm đêm hè, tuyết rơi đông), cửa sổ sáng đèn ban đêm.
5. Chân dung NPC 5 cảm xúc (cho lõi 3 kết bạn).

**Rà đồng bộ** (Anti, không cần Flow): chụp mọi khu ngày/đêm/4 mùa, chấm lệch nét (tỉ lệ, viền, bóng, bảng màu) → `docs/art-v83/DONG-BO.md`;
lỗi sửa được bằng code (tỉ lệ, bóng, tông màu theo mùa/đêm, vật chồng/lơ lửng) thì sửa ngay; vật phải vẽ lại thì đưa vào danh sách đợt vẽ.

## Chơi thử + sửa lỗi
- Bản tổng `tong-flow`: việc 20261207-000616 đang chơi thử 38 khu + nông trại + v85, sửa lỗi trên nhánh riêng.
- Mỗi lõi v86: một việc kiểm tra + nâng cấp + thực thi; xong ≥ 9 thì `tu-gop-rubik2d.mjs` tự giao việc gộp vào game.
- Cuối đợt: một lượt chơi thử trọn 1 năm trong game (tua `v86lDat`) trên điện thoại GPU, đo FPS từng khu.
