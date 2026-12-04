# Kế hoạch nâng cấp đồ hoạ toàn đảo — Đảo Rubik 3D (bản web)

Chủ dự án duyệt 2026-12-05. Lớp trên: `docs/world-standard.md` (màu, mô-đun φ), `docs/perf/budget.md` (ngân sách), `client/assets/CREDITS.txt` (nguồn).
Nguyên tắc: nâng cấp trên khung đang chạy, không viết lại; mỗi khu 1 nhánh + 1 commit; chỉ tài nguyên CC0.

## 0. Ghi chú của chủ dự án (2026-12-05 — bắt buộc, thắng mọi mục dưới)
1. **Không vẽ lại cái đã có trong game.** Chỉ THÊM, nâng cấp chi tiết, làm rộng/to hơn, đồng bộ thế giới. Khu, nhà, nhân vật, đồ vật đang có giữ nguyên hình; nâng cấp = thêm chi tiết lên trên, đổi màu/vật liệu về bảng chung, không xoá dựng lại.
2. **Rubik ở quảng trường luôn xoay ngẫu nhiên** (`sample/plaza.js`, tượng 3×3): hiện chỉ tầng trên xoay ¼ vòng đều đặn mỗi φ³ ≈ 4,24 s → đổi thành mỗi lượt chọn ngẫu nhiên 1 trong 9 lớp (3 trục × 3 lớp, gồm lớp giữa), chiều ngẫu nhiên, ¼ vòng; xoay liên tục, không bao giờ dừng, cả ngày lẫn đêm. Giữ hiệu năng hiện có (8 draw call, xoay bằng ma trận instance, không tạo vật mới mỗi lượt).
3. **Trường to gấp 5 lần, sân trường rộng gấp 5 lần** (gấp 5 **diện tích** — chủ dự án đã chốt; mỗi cạnh × √5 ≈ 2,236; √5 = 2φ − 1). Áp cho khối nhà trường (`school-front.js`, `school-interior.js`, `school-town.js`) và sân (`school-yard.js`). Mở rộng bằng cách **thêm** dãy nhà, tầng, sân chơi, sân bóng, vườn, hành lang, không phóng to (scale) model cũ. Các khu xung quanh, đường, biển chỉ đường (`layout.js`, `unify.js`, `waymarks.js`) dời theo; chạy lại `walk-bot` + `collide-test --sweep`. Làm ở GĐ 2 (khu mẫu Trường + Quảng trường).
4. **Camera khoá cố định góc nhìn thứ 3** (`player.js`): không chuyển sang góc nhìn thứ nhất, khoảng cách camera cố định (vẫn tự kéo gần khi bị tường che — `cam-occlude.js`, `collide.camClear` — rồi trả lại). **Nhân vật lệch trái một chút**, không ở chính giữa: đặt nhân vật trên đường dọc 0,382 màn hình (đường vàng bên trái), camera dịch ngang sang phải tương ứng; áp cho máy tính, điện thoại dọc/ngang, khi đi xe/thuyền/ván. Hướng ngắm, chạm/nhấn tương tác vẫn tính từ nhân vật. Làm sớm ở GĐ 1. Kiểm: ảnh `full-playtest`, `hud-test` (HUD không che nhân vật), `traverse-test --mobile`.
5. **LUẬT KIẾN TRÚC** (nguyên văn): "những kiến trúc trong game sẽ là kiến trúc dạng mở, không đóng, cửa có thể mở, đi vô trong không gian mở, không dùng hình hộp vuông chữ nhật vẽ nhà, dùng tỷ lệ vàng, mẫu nhà cổ điển châu Âu quý tộc, chỉ vẽ biệt thự đẳng cấp 10 sao, resort lâu đài giới quý tộc. thiền viện, nhà thờ, đều không gian mở".
   Áp cho MỌI công trình mới và mọi lần nâng cấp công trình cũ:
   - **Không gian mở, vào được tại chỗ**: không dùng "phòng trong túi" dịch chuyển đi chỗ khác cho công trình mới; tầng trệt là sảnh/hành lang vòm (loggia, arcade) thông ra ngoài; cửa là **cánh cửa mở được** (xoay bản lề khi người chơi tới gần, chặn va chạm khi đóng); trong nhà đi lại được, nhìn xuyên ra ngoài.
   - **Không vẽ nhà bằng hộp chữ nhật**: hình khối cổ điển châu Âu — cột (Doric/Ionic/Corinth), vòm cuốn, mái vòm (dome), tháp tròn, trán tường tam giác (pediment), ban công lan can con tiện, phào chỉ, cửa sổ vòm; mặt bằng có cánh, sân trong, hiên cột.
   - **Tỷ lệ vàng**: mặt đứng, cửa, cửa sổ, nhịp cột (khoảng cột : cao cột theo φ), chiều cao tầng, mặt bằng (khối chính 61,8 % · cánh 38,2 %).
   - **Loại công trình**: biệt thự quý tộc "10 sao", resort/lâu đài quý tộc, thiền viện, nhà thờ — tất cả không gian mở. Trường học, nhà thể chất… dựng theo kiểu cung điện/học viện cổ điển châu Âu.
   - Công trình CŨ đang là hộp: KHÔNG xoá dựng lại (mục 0.1) mà **nâng cấp bằng cách thêm** hiên cột, vòm, mái vòm, phào, trán tường, mở mặt tiền thành sảnh mở với cửa mở được — dần theo từng khu (GĐ 3).
   - Hiệu năng vẫn theo `docs/perf/budget.md`: chi tiết cổ điển gộp Batch (1 lưới/hạng mục), cột/lan can lặp dùng InstancedMesh, nội thất chỉ vẽ khi người chơi ở gần (ẩn theo khoảng cách, không dịch chuyển).

## 1. Mục tiêu
1. Thay khối tự dựng bằng code (người, nhà, đồ vật) bằng model thật CC0.
2. Mọi model chung 1 kiểu: bảng `PAL`, vật liệu `mat()`, tỷ lệ `MOD`, 1 bộ đèn/sương/hậu kỳ.
3. Thêm chi tiết sống: cây cỏ đung đưa, đồ vật bày khu, nội thất, thú, ánh sáng theo giờ.
4. **Ánh sáng kiểu Blender trong game**: nướng sáng (bake) công trình đứng yên bằng Blender (mục 5).

## 2. Nguồn model (chỉ CC0, ghi CREDITS.txt)
KayKit (kiểu khớp nhất) · Quaternius · Kenney · Poly Pizza (chỉ bản CC0) · ambientCG / Poly Haven (HDRI, texture — dùng ít).
Không CC-BY Sketchfab, không model có bản quyền.
Không có sẵn → Blender 5.3 dựng bằng script (kiến trúc Việt: mái đầu đao, đình, cầu tre, thuyền thúng) hoặc
ảnh Gemini Nano Banana Pro → Hunyuan3D 2.1 (ComfyUI) → Blender giảm mặt + tô lại màu (vật đặc trưng).

## 3. Dây chuyền chuẩn hoá (bắt buộc cho mọi .glb mới) — `node tools/asset-normalize.mjs <vào.glb> <ra.glb> [--cao=m] [--tamgiac=n]` (Blender 5.3 ngầm: tools/blender/normalize.py → meshopt)
1. Bỏ texture riêng → map màu về màu gần nhất trong `PAL`, vật liệu toon chung (mở rộng `NATURE.bake` của terrain.js).
2. Tỷ lệ theo `MOD` (tầng 3,4 m), gốc ở chân, ≤ 5k tam giác (nhà ≤ 13k), ≤ 3 vật liệu, ≤ 600 KB (meshopt).
3. Ghi `client/assets/manifest.json`: nguồn, giấy phép, tam giác, độ lệch màu.
Kiểm: `node tools/asset-lint.mjs [--baseline]` (manifest `client/assets/manifest.json`, 614 model cũ ghi `cu:true` ngày 05/12) báo lỗi khi thiếu giấy phép / quá tam giác / lệch màu / sai tỷ lệ.

## 4. Trình tự
| GĐ | Việc | Ra |
|---|---|---|
| 0 | Kiểm kê: chụp mỗi khu từ góc cố định (ảnh "trước"), liệt kê khối tự dựng + màu lệch; viết dây chuyền chuẩn hoá + asset-lint | `docs/shots/nang-cap/truoc/`, báo cáo kiểm kê |
| 1 | Camera khoá góc nhìn thứ 3, nhân vật lệch trái (mục 0.4) · Rubik quảng trường xoay ngẫu nhiên (mục 0.2) · ánh sáng, bầu trời, sương, nước toàn đảo (1 bộ đèn mỗi buổi trong ngày) | |
| **1b** | **Nướng sáng bằng Blender** — thí điểm Hải đăng Mũi Sóng, đạt thì nhân ra mọi khu (mục 5) | `tools/bake/` |
| 2 | Khu mẫu Trường + Quảng trường làm tới 10/10 → mẫu chuẩn; trường + sân trường to gấp 5 lần (mục 0.3) — thiết kế `docs/gd2-truong-x5.md` bản 2 (học viện vòng cung cổ điển mở r 68..81 + sân danh dự ≈ 2 050 m², khuôn viên ≈ 12 500 m², không rào, không dời vòng xuyến) | |
| 3 | Lần lượt: thị trấn → làng chài → hải đăng → rừng → Học viện Pha Lê → Phố Phép Thuật → vùng còn lại (khu nào xong kiến trúc thì nướng sáng lại) | |
| 4 | Nhân vật + NPC chung 1 bộ xương, tô theo bảng | |
| 5 | Nội thất nhà vào được (nướng sáng riêng từng phòng) | |
| 6 | Hoàn thiện: hiệu ứng nhỏ, âm thanh môi trường, đo hiệu năng cuối | |

## 5. Nướng sáng bằng Blender (GĐ 1b)
Lý do: ảnh Blender đẹp nhờ ánh sáng toàn cục (bóng mềm, góc khuất tối dần, hắt màu). Tính sẵn 1 lần trong Blender, game chỉ hiển thị lại → điện thoại vẫn mượt.

Cách làm:
1. **Xuất hình khu**: công trình hiện dựng bằng code lúc chạy → Chromium (card NVIDIA, `tools/lib/launch-args.mjs`) dựng khu, `GLTFExporter` xuất phần đứng yên ra .glb kèm id từng lưới.
2. **Nướng trong Blender 5.3 chạy ngầm** (`blender -b --python tools/bake/bake.py`), Cycles **OptiX trên 4060 Ti**, cùng hướng mặt trời/màu trời như GĐ 1:
   - Mặc định: nướng **AO + ánh sáng gián tiếp vào màu đỉnh** (vertex color) — không thêm texture, không thêm draw call, khớp lối gộp `matV()` hiện tại. Lưới thưa thì chia nhỏ trước khi nướng.
   - Công trình điểm nhấn (hải đăng, đình, Học viện): **lightmap atlas** ≤ 512² (điện thoại), UV thứ 2, `texture.channel = 1`, nén KTX2.
3. **Nạp lại vào game**: `client/js/island/baked.js` nhân màu nướng vào lưới theo id; thiếu file nướng hoặc hình khu đổi (so mã băm hình học) → bỏ qua, dùng ánh sáng thường, ghi cảnh báo.
4. Nhân vật, thú, xe, nước, cây đung đưa: vẫn ánh sáng thời gian thực. Ngày/đêm: nướng 2 bộ (ngày, đêm) hoặc chỉ AO nếu đổi giờ liên tục.
5. Sửa kiến trúc khu → chạy lại `node tools/bake/run.mjs --zone=<khu>` (tự xuất → nướng → ghi file).

Ngân sách: không thêm draw call; texture nướng ≤ 16 MB toàn đảo trên điện thoại; tải thêm ≤ 600 KB mỗi khu, nạp lười theo khoảng cách.
Đạt thí điểm khi: ảnh trước/sau cùng góc rõ chiều sâu hơn, fps điện thoại (CPU 4×) không giảm quá 5 %, `perf-smooth` không khung > 100 ms.
Rủi ro: hình khu sinh bằng code đổi giữa các lần chạy (ngẫu nhiên) → phải cố định seed; không cố định được thì khu đó chỉ nướng AO lên model .glb rời.

## 6. Giao việc
- **Claude**: spec từng khu, dây chuyền chuẩn hoá, `baked.js` + script nướng, lõi ánh sáng/hiệu năng, duyệt, chốt.
- **Antigravity** (hàng việc `antigravity-viec`, nhánh `antigravity/<việc>`): tìm model CC0 + link giấy phép, chạy chuẩn hoá, đặt model theo spec, ảnh concept Gemini, mọi lần chạy trình duyệt + chụp ảnh, soát 2 vòng.
- Cổng Đạt: Claude và Antigravity cùng chấm ≥ 9/10 mới gộp.

## 7. Kiểm tra mỗi khu
`asset-lint` · `unify-shots` · `arch-test --before` · `walk-bot` · `collide-test --sweep` · `perf-opt-cpu` (CPU 4×) · `perf-smooth` · `perf-gpu` · `full-playtest` — vẽ bằng card NVIDIA. Ảnh trước/sau cùng góc đặt cạnh nhau để chấm.

## 8. Chất lượng
Low-poly toon đồng bộ, mức indie làm kỹ trên điện thoại (không tả thực/AAA).
Máy bàn 60 fps; Android tầm trung ≥ 30 fps đều, p99 < 50 ms; không khựng chuyển khu; không khối thô trong tầm nhìn người chơi; không màu ngoài bảng; mỗi khu ≥ 9/10.
