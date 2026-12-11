# Kế hoạch v85 — "Đảo Rubik thư thả": đồ hoạ Flow toàn bộ + nông trại chill + mọi thứ ngoài trời bấm E là chơi

Mục tiêu người dùng (06/12 19h45): vật nào chưa nâng cấp hình thì nâng cấp; nâng cấp hết khu, thiên nhiên, cảnh, nhân vật;
lối chơi nông trại indie nhẹ nhàng (trồng trọt, chăn nuôi, trồng cây ăn quả, thu hoạch, câu cá chill, ngắm trời mây biển…);
mọi khu trò chơi / ngoài trời đều chơi được bằng **E** (cầu tuột, xích đu, xà đơn, leo cây, leo thang, leo núi…); **túi đồ** dụng cụ học tập, trồng trọt…
Phong cách: tự thiết kế, ấm áp, không áp lực — không thua, không hết giờ, không phạt; làm gì cũng được thưởng nhỏ.

Chia việc như mọi đợt: **Claude viết lõi khó** (khung hệ thống, dữ liệu mẫu, đề), **Anti làm hết phần còn lại** (vẽ Flow, nội dung, đặt vào khu, chơi thử, sửa),
mỗi việc 1 phiên + 1 worktree + 1 file riêng → chạy song song; phần nào xong ≥ 9 điểm thì tự có việc "gộp vào game" (`tu-gop-rubik2d.mjs`).
Mọi con số theo φ: giá, thời gian lớn của cây, XP, khoảng cách, cỡ giao diện, thời lượng chuyển động 162/262/424/686 ms.

## Đã có sẵn trong game (dùng lại, không làm lại)
| Có rồi | File | Nâng lên thành |
|---|---|---|
| Trang trại lớn + sở thú, cho ăn, cưỡi thú, tim ❤️ | `v45-farm.js` | chăn nuôi có sản phẩm (trứng, sữa, len, mật) |
| Khu vườn mở bán: gieo hạt, tưới, thu hoạch | `v16-world-extras.js` (`openGarden`) | luống đất ngoài trời trên đảo, cây lớn theo giờ/mùa |
| Câu cá ngoài biển (phao, chờ cắn, kéo vừa lực, loài theo giờ/mùa/thời tiết) + ao | `v53s-sea-fish.js`, `v45-pond.js` | câu ở mọi bờ nước bằng E, sổ tay cá |
| Nấu ăn 5 bước | `v52l-cook.js` | nấu từ đồ tự trồng/câu |
| E leo thang Cây Thần Kỳ, chơi xích đu | `v79k-keys.js` | khung hoạt động chung cho MỌI vật |
| Trời, mây, mưa, ngày đêm, mùa | `v17-sky.js`, `v49-randomsky.js`, `v64p-sky.js` | chế độ ngắm trời |
| Đồ trong hồ sơ, cửa hàng, nhà riêng | `shop.js`, `v68m-data.js`, `v65f-house.js` | túi đồ + dụng cụ |
| Vật Flow từng khu, thiên nhiên, tấm nền, nền thế giới, NPC | v83f / v83n / v84 (đang làm) | phủ nốt phần còn sót |

## Giai đoạn 1 — Lõi (Claude viết; ~38,2% thời gian, mọi giai đoạn sau dựa vào đây)
1. **`v85e-act.js` · Khung hoạt động "bấm E"** — đăng ký điểm hoạt động: `v85Act({id, x, y, r, nhan:'Chơi xích đu', ic, tu:'ngoi|du|leo|truot|treo|cau|ngam|lam', chay})`.
   Gần điểm → bong bóng gợi ý "E · Chơi xích đu" (điện thoại: nút tròn 68 px góc phải). Ưu tiên: cửa > điểm gần nhất. Gộp luôn thang/xích đu của v79k.
   Tư thế nhân vật cho mỗi kiểu (ngồi, đu, leo dọc, trượt theo đường, treo xà, quăng cần, nằm ngắm trời, cúi làm vườn) — khung hình lấy từ sheet Flow của nhân vật chính (v81p).
   Đi theo **đường ray** cho vật có lộ trình (cầu tuột: đỉnh → đáy; leo núi: chuỗi điểm bám; leo cây: thân → cành) → mỗi vật chỉ cần khai vài điểm.
2. **`v85b-bag.js` · Túi đồ + dụng cụ** — ngăn: Học tập (bút, thước, sách, Rubik…), Trồng trọt (cuốc, bình tưới, hạt giống, phân), Câu cá (cần, mồi, vợt), Chăn nuôi (thức ăn, chổi), Nấu ăn, Sưu tầm (cá, bưu thiếp, hoa ép).
   Thanh công cụ 5 ô dưới màn hình (phím 1–5 / chạm), dụng cụ đang cầm hiện trên tay nhân vật, quyết định E làm gì (cầm bình tưới + E ở luống = tưới).
   Lưu `PROF.v85b` (khách: localStorage), chuyển đồ cũ trong `PROF.items` sang, nâng cấp dụng cụ 3 bậc theo φ (gỗ → đồng → vàng: nhanh hơn, vùng rộng hơn).
3. **`v85f-farm.js` · Nông trại chill** — ô đất trên đảo (cuốc E → luống), cây trồng theo **đồng hồ game**: gieo → nảy mầm → lớn → ra hoa → chín, thời gian theo φ (1 / 1,6 / 2,6 ngày game…),
   tưới thì lớn nhanh ×1,618, **không bao giờ chết** (quên tưới chỉ chậm lại); cây ăn quả trồng một lần, ra quả theo mùa; vật nuôi cho sản phẩm mỗi ngày khi được cho ăn + vuốt ve.
   Dữ liệu cây/vật nuôi là bảng (`V85F_CAY`, `V85F_VAT`) để Anti thêm nội dung không đụng logic. Giá bán / giá hạt theo thang φ.
4. **`v85c-chill.js` · Ngắm cảnh** — ghế, bãi cỏ, bờ biển, đỉnh đồi: E → nằm/ngồi, máy quay lướt lên trời, ẩn giao diện, nhạc nhẹ, mây trôi, chim bay, hoàng hôn/sao;
   chụp ảnh lưu vào album (nối album v84). Sổ "Khoảnh khắc": lần đầu thấy cầu vồng, mưa sao băng, trăng tròn… → thưởng nhỏ.
Mỗi file lõi kèm 1 khu mẫu chạy thật + đề cho Anti (`docs/v85/DE-*.md`), như đã làm với v83f.

## Giai đoạn 2 — Anti làm song song (61,8%; mỗi dòng = 1 việc, phần lớn bắt đầu ngay khi lõi tương ứng có)
| # | Việc | Loại | Cần lõi |
|---|---|---|---|
| A1 | **Rà toàn bộ đồ hoạ cũ**: liệt kê mọi vật/khu/NPC/giao diện/biểu tượng còn vẽ nét cũ (không dùng atlas Flow v80a/v81/v83/v84) → bảng ưu tiên | nghien-cuu | — |
| A2 | Vẽ Flow + thay hình phần còn sót theo bảng A1 (chia 3–5 việc theo nhóm: đồ trong nhà, xe cộ, giao diện, biểu tượng, hiệu ứng) | do-hoa | — |
| A3 | Bảng vật Flow **sân chơi ngoài trời**: cầu tuột, xích đu, xà đơn, xà kép, bập bênh, đu quay, nhà leo, lưới leo, cột leo, thang dây, vách leo núi, bạt nhún, cây leo được | do-hoa | — |
| A4 | Khai điểm E cho **mọi khu ngoài trời** (28 khu + khu mới): mỗi vật chơi được → 1 dòng `v85Act` + đường ray; chia 4 việc theo nhóm khu | thi-cong | 1 |
| A5 | Sheet tư thế nhân vật chính cho 8 kiểu hoạt động (Flow, khuôn v81p) | do-hoa | 1 |
| A6 | Bảng vật Flow **dụng cụ + túi đồ**: 40 dụng cụ 3 bậc, biểu tượng ngăn túi, khung giao diện túi | do-hoa | — |
| A7 | Giao diện túi đồ + thanh công cụ theo nét Flow, điện thoại dọc/ngang | thi-cong | 2 |
| A8 | Bảng vật Flow **cây trồng**: 21 loại rau/hoa/củ × 5 giai đoạn; 13 cây ăn quả × 4 mùa; luống đất khô/ướt | do-hoa | — |
| A9 | Bảng vật Flow **vật nuôi + sản phẩm**: gà, vịt, bò, dê, cừu, thỏ, ong… (đứng, đi, ăn, vui) + chuồng, máng | do-hoa | — |
| A10 | Nội dung nông trại: điền bảng cây/vật nuôi, đặt ô đất + vườn cây ăn quả + chuồng lên đảo, nhiệm vụ nhẹ nhàng hằng ngày | thi-cong | 3 |
| A11 | **Câu cá chill** ở mọi bờ nước bằng E (ao, hồ, đầm sen, bến, bãi biển), sổ tay cá, thả cá về nước được thưởng; dùng lại v53s | thi-cong | 1, 2 |
| A12 | Nấu ăn từ đồ tự làm ra + chợ bán nông sản (nối v52l, chợ quê) | thi-cong | 2, 3 |
| A13 | Chế độ ngắm cảnh: đặt điểm ngắm (ghế, đồi, bờ biển, ngọn hải đăng, nhà cây), nhạc nền chill, sổ Khoảnh khắc | thi-cong | 4 |
| A14 | Âm thanh chill: tiếng chim, gió, sóng, côn trùng theo giờ/mùa; tiếng bước chân theo nền | nghien-cuu + thi-cong | — |
| A15 | Kiểm tra + nâng cấp + thực thi từng file lõi của Claude (quy trình `nang-cap-thuc-thi`) | kiem-tra | 1–4 |
| A16 | Chơi thử cả vòng 1 ngày game (sáng tưới cây → câu cá → ăn trưa → chơi sân chơi → chiều thu hoạch → tối ngắm sao), chấm "cảm giác chill" | test-web | tất cả |

## Thứ tự
1. **Ngay:** Claude viết lõi 1 → 2 → 3 → 4; cùng lúc Anti chạy A1, A3, A6, A8, A9 (ảnh không cần lõi).
2. Lõi nào xong → giao A15 cho file đó + các việc A cần nó.
3. Các việc đang chạy của v83f/v84 vẫn tiếp tục; v85 không sửa file của chúng.
4. Mỗi phần ≥ 9 điểm → tự gộp vào game → Claude duyệt, gộp chung, build, A16, đưa lên main + web.

## Rủi ro đã tính
- Nhiều điểm E chồng nhau → khung lõi chọn điểm gần nhất, ưu tiên cửa; điện thoại có 1 nút duy nhất.
- FPS điện thoại: vật nuôi/cây chỉ cập nhật trong khung nhìn, nướng luống đất vào nền, tối đa 26 con vật chuyển động / khung hình.
- Hạn mức Flow (Pro bị giới hạn lượt): ảnh Anti làm bằng model cao nhất còn lượt, ghi rõ trong báo cáo; giữ một phong cách cho cả game.
- Lưu hồ sơ: thêm trường mới, không đổi trường cũ; người chơi cũ vào vẫn giữ đồ.
