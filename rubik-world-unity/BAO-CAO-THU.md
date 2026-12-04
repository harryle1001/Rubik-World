# Báo cáo bản thử — Đảo Rubik, phiên bản 3D Unity (04/12/2026)

> Giữ bản web. Phiên bản 3D Unity là sản phẩm riêng, xem `README.md`.

## Kết luận

**Nên làm phiên bản 3D Unity riêng** (bản web vẫn giữ). Bản thử làm lại khu trung tâm (bùng binh Rubik, Trường Rubik, cây bồ đề, đường vòng, 13 nhà ở) trong một phiên, đúng toạ độ `layout.js`. So với bản web cùng góc, bản Unity hơn rõ ở 5 điểm:

- **Ánh sáng thật:** bóng nắng dài giờ vàng, AO, bloom, chỉnh màu ACES.
- **Nước biển:** sóng Gerstner, phản chiếu trời.
- **Cỏ và cây lay theo gió:** thay cho khối Icosahedron/Cone.
- **Ban đêm:** đèn đường chiếu sáng xung quanh, cửa sổ vàng ấm, sao tròn.
- **Sự sống:** 28 người đi lại, 7 xe đạp, 34 con chim, tượng Rubik xoay tầng.

Chơi mạng bằng Netcode for GameObjects chạy ngay lần đầu (1 host + 2 client). Ở mức Mobile, draw call đã nằm trong ngân sách nhưng số tam giác vẫn vượt; xem phần hiệu năng.

Bản web hiện **nhiều nội dung hơn**: trang trí Noel, nhân vật VRM, cổng kiểu mới, hải đăng, 8 khu, mini game. Bản thử Unity chỉ có **hình và cảm giác** của khu trung tâm. Phần nội dung mang dần sang theo lộ trình trong `KIEM-KE.md` (~110 ngày công, 9–10 tuần nếu chạy song song).

## Đã làm

| Hạng mục | Kết quả |
|---|---|
| Kiểm kê | `KIEM-KE.md`: giữ gì / viết lại gì / nâng cấp gì + lộ trình 5 đợt |
| Dự án | `D:\CLAUDE CODE\RubikWorld-Unity` (git cục bộ), Unity 6000.3.29f1, URP 17.3, 2 mức chất lượng **Mobile** / **PC**, Netcode 2.14 |
| Dựng + build | `Unity.exe -batchmode -quit -projectPath "D:/CLAUDE CODE/RubikWorld-Unity" -executeMethod RubikWorld.XayDung.ChayHet` → `Build/DaoRubik3DUnity.exe` (124 MB, 0 lỗi). APK: `…XayDung.BuildAndroid` → `Build/DaoRubik3DUnity.apk` (**39,3 MB**, ARM64 IL2CPP, ASTC, mức Mobile; build OK, chưa cài máy thật) |
| Cảnh | Dựng bằng mã C# lúc chạy (`DungCanh.cs`, 1,7 s): địa hình theo hàm `rawHeight` của web, biển, đường vòng R 92 + 8 đường hướng tâm, bùng binh (sân 13 m, làn xe đạp φ², tượng Rubik 3×3 cao ~8 m xoay tầng), cổng trường 4 trụ, toà chính 3 tầng + tháp đồng hồ + khối Rubik đồng, 2 cánh nhà, sân cờ, 13 nhà pastel, bồ đề (rễ bạnh, rễ khí sinh, 233 cụm lá), ~200 cây phượng/bàng/thông, 29 cột đèn |
| Làm đẹp | Giờ vàng 16:48 (nắng 26°, bóng mềm 4 tầng) và đêm 22:00 (trăng lam, đèn 21 đơn vị, cửa sổ #ffd98a, sao tròn). Hậu kỳ: bloom, ACES, chỉnh màu, cân trắng ấm, vignette, SSAO (PC). Nước biển + trời + mây trôi có bóng mây: lấy shader Pháo Hạm. Cỏ + hoa dại lay gió dựng theo ô quanh camera; cây lay 2 nhịp (cả cây + rung lá) |
| Sự sống | Người đi dạo quanh tượng, học sinh đi giữa bùng binh và cửa trường, trẻ con chạy quanh cột cờ, người đi vỉa hè; xe đạp đạp chân, bánh quay, nghiêng vào cua; đàn bồ câu + én |
| Mạng | `-host` / `-client 127.0.0.1` / `-tudi`. Đã thử 3 máy: mỗi máy thấy đủ 3 người, áo theo số máy. Ảnh: `Shots/mang/mang-3-may.jpg` |
| So sánh | 5 góc × ngày/đêm, cùng toạ độ, fov 42°: `Shots/so-sanh/` (20 ảnh) + ghép đôi `Shots/ghep/*.jpg` (10 ảnh) |
| Video | `Video/dao-rubik-unity-13s.mp4` (1920×1080, 30 fps, h264_nvenc cq 18, 27,4 MB) + `Video/dao-rubik-unity-13s-nho.mp4` (25,8 MB). Quay bằng bước thời gian cố định 1/30 s, mỗi khung 1 PNG |

## Hiệu năng (đo dọc đường bay video, lặp 26 s, card RTX 4060 Ti, khoá 60 fps)

| Mức | Độ phân giải | fps TB | khung P99 | draw call TB / max | SetPass | tam giác TB / max |
|---|---|---|---|---|---|---|
| **Mobile, giờ vàng** | 1600×720 (vẽ 80 %) | **58,4** | 29,8 ms | **131** / 178 | 59 | **418k** / 555k |
| **Mobile, đêm** | 1600×720 | 58,2 | 31,3 ms | 132 / 181 | 59 | 416k / 535k |
| PC, giờ vàng | 1600×900 | 52,6 | 68,6 ms | 351 / 513 | 139 | 1,30M / 2,07M |

File gốc: `Do/mobile-ngay.json`, `Do/mobile-dem.json`, `Do/pc-ngay.json`.

- **Đạt ngân sách draw call trung bình** (≤150), sau khi đã tối ưu cho Mobile:
  - tầm nhìn 377 m, có sương che chỗ cắt;
  - bóng chỉ trong 55 m, 1 tầng;
  - người không đổ bóng;
  - cỏ bán kính 26 m, bước 0,618 m.

  Trước tối ưu đo được 174 draw call và 481k tam giác.
- **Còn vượt ngân sách tam giác** (300k): phần lớn do cây (mỗi cây là nhiều ống cành 5–7 cạnh và nhiều tấm lá) và lưới địa hình 2,6 m. Cách sửa: thêm LOD (cây xa → billboard 2 tấm) và địa hình thưa dần theo khoảng cách.
- Số đo trên là **máy tính giả lập mức Mobile**, chưa có máy điện thoại thật. APK đã có để cài thử.
- P99 trên PC 69 ms: lúc dựng ô cỏ mới (1 ô/khung) và lúc bóng 4 tầng xử lý ~2M tam giác. Cách sửa: dựng cỏ bằng job hoặc compute, và giảm số tầng bóng.

## Đã kiểm tra

- 10 ảnh Unity + 10 ảnh web đã xem từng tấm.
- Video:
  - `blackdetect` và `freezedetect` báo **0 khung đen, 0 đứng hình**;
  - đã xem lưới 30 khung;
  - bản quay đầu tiên có khung camera xuyên thân bồ đề (màu nâu kín màn hình); đã đổi đường bay và quay lại.
- Lỗi đã sửa trong lúc làm:
  - bóng nắng quá nhạt so với ánh trời (đã dò bằng chế độ `-goloi`, rồi tăng nắng và giảm ánh trời);
  - vệt cát loang trên cỏ;
  - hàng rào nhà lấn vào bùng binh;
  - cột đèn chắn giữa góc 3;
  - lỗi NullReference ở trình dựng cỏ;
  - mức Mobile bị loại khỏi bản Windows nên không đo được (đã bỏ loại trừ).

## Hạn chế của bản thử (nói thẳng)

- Người là khối hộp, chân tay cử động trong shader. Bản thật nên dùng 12 nhân vật VRM có sẵn (UniVRM) cùng clip cử chỉ UAL.
- Chưa có va chạm với nhà. Người chơi chỉ bám độ cao mặt đất.
- Cổng trường theo layout cũ (x = −58,6). Bản web mới nhất (`dd7c6a8`) đã có cổng vòm kiểu mới và 2 cánh nhà ngay sát cổng. Khi chuyển thật, lấy số đo từ `school-front.js`.
- Lá cây vẽ bằng mã. Bước sau thay bằng texture lá do Gemini vẽ, theo luật máy.
- "Unity Recorder" chưa dùng. Video quay bằng cách khoá bước thời gian 1/30 s (`Time.captureFramerate`) và lưu từng khung; cách này chính là cơ chế của Recorder và chạy được trong bản build. Muốn đúng Recorder thì thêm gói `com.unity.recorder` và quay trong Editor.
- Thư mục khung PNG `Video/khung` (900 MB, bản quay lỗi) và `Video/khung2` (916 MB) vẫn còn trên ổ D:. Công cụ an toàn không cho tôi xoá hàng loạt; có thể xoá tay.

## Bước tiếp theo (đề xuất)

1. **Đợt 1 – Nền** (`KIEM-KE.md`):
   - người chơi VRM + Cinemachine + va chạm;
   - nối máy chủ cũ (đăng nhập, `PUT /progress`, ví);
   - đưa câu hỏi và cốt truyện ra JSON;
   - HUD bằng UI Toolkit.
2. **Hiệu năng điện thoại thật:**
   - cài `Build/DaoRubik3DUnity.apk` lên 1 máy Android tầm trung và đo;
   - thêm LOD cây và LOD địa hình để xuống dưới 300k tam giác.
3. **Mỹ thuật theo `Rubik-World-3h/gemini/chi-dao-nghe-thuat.md`:**
   - texture lá, ngói, đá do Gemini vẽ;
   - nhà có ban công, mái hiên, chậu hoa;
   - dựng lại cổng/trường theo bản web mới nhất.
4. **Màn mở đầu:** thiền dưới bồ đề → đứng dậy → nhìn ra tượng Rubik, làm bằng Timeline.

## Cách chạy

```
Build/DaoRubik3DUnity.exe                               # đứng ở góc mở đầu, giờ vàng
Build/DaoRubik3DUnity.exe -host -tudi                   # chủ phòng, tự đi quanh tượng
Build/DaoRubik3DUnity.exe -client 127.0.0.1             # vào phòng (WASD để đi, giữ chuột phải xoay camera)
Build/DaoRubik3DUnity.exe -chatluong Mobile -gio dem    # mức điện thoại, ban đêm
Build/DaoRubik3DUnity.exe -chup <thư-mục>               # 5 góc × ngày/đêm
Build/DaoRubik3DUnity.exe -quay <thư-mục> -giay 13      # khung PNG → bash tools/ma-hoa.sh <thư-mục> <ra.mp4>
Build/DaoRubik3DUnity.exe -chatluong Mobile -do <file.json> -giay 26
node tools/chup-web.mjs Shots/so-sanh            # ảnh bản web (máy chủ worktree RubikWorld-web-sosanh, cổng 3021)
```

## Thử lối vẽ hoạt hình (toon) kiểu Genshin — 05/12/2026

Bật bằng cờ `-toon` (ví dụ `Build/DaoRubik3DUnity.exe -toon`); không có cờ thì giữ lối ảnh thật.

- **Nắng chia 4 nấc** (0 · 0,38 · 0,72 · 1), mép nấc mềm 0,04 để không răng cưa. Áp cho nhà, đất, cây, cỏ, người (`RW_ToonBac` trong `RWChung.hlsl`).
- **Bóng ngả tím lạnh** thay cho xám, và **viền sáng (rim)** ở mép vật nhìn nghiêng; người có rim mạnh hơn.
- **Viền mực** màu #3d2b3f (`Shaders/VienMuc.shader`): một lượt vẽ toàn màn hình trước hậu kỳ, dò cạnh theo độ sâu và pháp tuyến, mờ dần từ 34 tới 144 m. Lá và cỏ được đánh dấu trong lớp pháp tuyến nên chỉ có viền ở rìa tán, không vẽ nguệch ngoạc bên trong.
- **Chỉ bật trên PC.** Mức Mobile có tô màu theo nấc nhưng không có viền, để đỡ tốn thêm lượt vẽ pháp tuyến.
- **Hiệu năng gần như không đổi:**
  - PC: ảnh thật 54,5 fps / 345 draw call; toon 54,2 fps / 344 draw call.
  - Mobile toon: 58,2 fps / 129 draw call.
  - Số liệu ở `Do/toon-*.json`.
- **Ảnh so sánh** ảnh thật và toon, 5 góc × ngày/đêm: `Shots/toon/ghep/*.jpg` (ảnh gốc: `Shots/toon/thuc`, `Shots/toon/hoat`).
- **Lỗi đã sửa trong lúc thử:**
  - viền mực vẽ nguệch ngoạc giữa các tấm lá: sửa bằng cách đánh dấu lá trong kênh alpha của lớp pháp tuyến;
  - cành cây hiện xuyên qua tán khi lá bị bỏ khỏi lớp độ sâu: sửa bằng cách cho lá vẫn ghi độ sâu.
