# Kiểm kê: làm phiên bản 3D Unity của Đảo Rubik (dựa trên bản web Three.js)

> **Quyết định 04/12/2026:** giữ bản web, phát triển tiếp như cũ. Phiên bản 3D Unity là **sản phẩm riêng**, làm song song, dùng chung máy chủ và tài khoản. "Chuyển" trong tài liệu này nghĩa là mang nội dung từ web sang bản Unity, không phải bỏ bản web.

Ngày 04/12/2026. Mã web đọc ở nhánh gộp mới nhất `nang-cap-3h/dong-bo` (`ccbad99`, worktree `Rubik-World-dong-bo`). Thư mục chính `Rubik-World` (`cfe97c5`) chậm 50 commit nên chưa có bùng binh và cây bồ đề.

**Quy mô bản web:** `client/js` có 48.893 dòng trong 295 file (dòng rất dài, mã đặc). Máy chủ `server/` có 1.335 dòng. Tài nguyên `client/assets` nặng 79 MB.

---

## (a) Giữ được nguyên hoặc gần nguyên

| Phần | Ở đâu (web) | Cách mang sang Unity | Công sức |
|---|---|---|---|
| **Bố cục bản đồ** | `layout.js`: ISLAND_R 305, vòng khu 223, đường vòng R 92, 16 lô 21×34, bùng binh `PLAZA_C` (-88,14; 9), bồ đề (-115,29; 8,38), cổng (-58,6; 9) | Chép hằng số sang C# (`Hang.cs`, đã làm trong bản thử). Đổi trục: Unity z = −z web (Three.js là hệ tay phải) | 0,5 ngày |
| **Hàm độ cao địa hình** | `terrain.js`: `rawHeight` (fbm 4 tầng, seed 7), làm phẳng thị trấn | Chép công thức sang C#, ra cùng hình đảo | 1 ngày |
| **Câu hỏi học tập** | `data/quiz-bank.json` 218 câu; 124 câu `X(...)` (66 trong `learn.js`); `quiz-data.js` ~32 câu + bộ sinh toán; `mg/quiz.js` | Xuất ra JSON (`{q, c, e}`) rồi Unity đọc bằng `JsonUtility`. Thuật toán học thích ứng (`learn.js`, 216 dòng) viết lại 1:1 | 1 ngày |
| **Cốt truyện, thoại** | `story/data.js` (8 chương, 16 nhiệm vụ, ~118 đoạn); `data/people.js` 21 nhân vật; `data/talk.js` ~248 câu thoại + thời khoá biểu; `academy/content.js` | Xuất JSON. Kiểu nhiệm vụ (talk/quiz/collect/goto/cond/cast) giữ nguyên | 1–2 ngày |
| **Sách đọc** | `data/books.js` ~31 truyện; `books-text.js` 4,2 MB | Đóng thành TextAsset hoặc Addressables, tải khi cần | 0,5 ngày |
| **Kỹ năng, kinh tế** | `skill-data.js` (4 nhánh, 16 nút); `economy/catalog.js` (44 món, 20 xe, START_GOLD 34) | Chuyển thành JSON hoặc ScriptableObject; máy chủ vẫn giữ số dư | 0,5 ngày |
| **Luật mini game** | `mg/` 35 file, 4.946 dòng; khung chung `host.js` + `meta.js` | Giữ luật, điểm, huy hiệu, nhiệm vụ ngày. Phần hình và giao diện phải làm lại (mục b) | luật giữ nguyên |
| **Máy chủ + tài khoản** | Express 5 + Socket.IO 4.8, SQLite/Postgres, scrypt + token Bearer; REST `/api/auth`, `/me`, `PUT /progress`, `/wallet`, `/class`, `/tasks`, thanh toán MoMo/ZaloPay/VNPay | **Giữ nguyên máy chủ.** Unity gọi REST bằng `UnityWebRequest`, kênh trực tuyến `/island` dùng thư viện Socket.IO cho .NET. Trang phụ huynh, admin và thanh toán vẫn để trên web | 2–3 ngày làm lớp kết nối |
| **Mô hình CC0** | 614 GLB (29,4 MB): Kenney, KayKit, Quaternius | Nhập bằng glTFast (Unity đọc .glb), hoặc tải bản FBX gốc của các bộ kit (cả 3 hãng đều có FBX), đổi vật liệu sang URP | 1–2 ngày |
| **Nhân vật VRM** | 24 file (12 nhân vật × bản full/mobile), 35,9 MB | UniVRM (MIT) nhập thẳng vào Unity, giữ khung xương humanoid | 1 ngày |
| **Âm thanh** | 56 MP3 (13,8 MB, CC0) | Chép thẳng vào Unity. Các tiếng web sinh bằng code WebAudio (mưa, tàu, chuông) phải thu ra file hoặc làm lại | 0,5 ngày |
| **Bảng màu, chuẩn kiến trúc** | `sample/palette.js`, `standard.js` (tầng 3,4 m, cửa, mái theo φ) | Chép số đo sang C#, dùng làm luật dựng nhà | 0,5 ngày |

**Không giữ được:** gần hết kiến trúc (trường, nhà phố, Học viện Pha Lê, tàu hoả, hải đăng, bồ đề, tượng Rubik) vì bản web dựng chúng bằng code JS (`decor.js` Batch, `standard.js`), không có file mô hình. Hai cách mang sang: (1) viết lại bộ dựng hình bằng C#, như bản thử này; (2) chạy bản web rồi xuất từng khu bằng GLTFExporter. Cách 2 nhanh nhưng mang theo nguyên kiểu hình khối thô mà người dùng đang chê. Đề xuất dùng cách 1 cho khu trung tâm, cách 2 cho các khu xa để có chỗ đứng tạm.

---

## (b) Phải viết lại bằng C#

| Hệ thống | Dòng JS | Ghi chú Unity | Ước lượng |
|---|---|---|---|
| Hiển thị: hậu kỳ, toon, trời, thời tiết, LOD | ~1.800 | URP Volume (bloom, chỉnh màu, SSAO) có sẵn. Trời, nước và mây lấy từ Pháo Hạm | 2 ngày (bản thử đã làm phần lớn) |
| Địa hình, sơn, rải cây | ~1.250 | Mesh tự sinh hoặc Unity Terrain; cỏ/cây vẽ hàng loạt bằng GPU instancing | 3 ngày |
| Biển, lặn, sinh vật biển, `sea/*` | ~2.500 | Shader nước Pháo Hạm, đội tàu, làng chài | 5 ngày |
| Nhân vật người chơi, vật lý, va chạm, camera, `traverse/*` | ~1.800 | CharacterController + Cinemachine. Leo, bơi, thang, đứng trên phà viết lại | 5 ngày |
| Nhân vật, VRM, cử chỉ | ~2.200 | UniVRM + Animator (21 cử chỉ, clip UAL CC0) | 3 ngày |
| NPC, động vật | ~1.900 | NavMesh + máy trạng thái | 4 ngày |
| Xe cộ (20 xe đạp, ván bay, chổi, tàu lượn, tàu hoả 1.814 dòng) | ~4.100 | Mỗi loại một bộ điều khiển; tàu hoả theo spline | 8 ngày |
| Các khu, trường, phố, vùng, hải đăng | ~6.900 | Dựng lại bằng C#/Blender theo `standard.js` | 15 ngày |
| Học viện Pha Lê (`academy/*`, 67 file) | 11.361 | Khu lớn nhất, nên làm sau cùng | 15 ngày |
| Nội thất (`interiors`, `rooms`) | ~2.200 | Scene cộng thêm (additive) hoặc prefab bật khi vào cửa | 5 ngày |
| Giao diện, HUD (HTML/CSS) | ~1.500 | UI Toolkit; chữ tiếng Việt cần font có đủ dấu | 5 ngày |
| Học tập, nhiệm vụ, cốt truyện, kỹ năng | ~1.750 | Logic viết lại, dữ liệu giữ (mục a) | 4 ngày |
| Mini game (35 file) | 4.946 | Mỗi game 0,5–2 ngày; cờ vua dùng thư viện C# | 20 ngày |
| Mạng, xã hội, kinh tế | ~1.330 | Chọn một trong hai: (1) giữ Socket.IO; (2) chuyển chuyển động sang Netcode for GameObjects và giữ REST. Bản thử dùng Netcode | 5 ngày |
| Âm thanh | ~660 | AudioSource + Mixer | 2 ngày |
| Trứng phục sinh | 691 | Làm cuối | 2 ngày |

**Tổng:** khoảng 105–115 ngày công cho một người làm đủ như bản web. Nếu nhiều phiên Claude chạy song song theo khu (như cách 3h A–E), ước chừng 6–8 tuần lịch.

---

## (c) Cần nâng cấp nhất, xếp theo ưu tiên

1. **Đồ hoạ và mỹ thuật.** Đây là lý do chuyển. Cần ánh sáng thật (bóng mềm, SSAO, bloom, chỉnh màu ACES/Neutral), nước phản chiếu có khúc xạ và bọt bờ, mây trôi có bóng, cỏ và cây lay theo gió thay cho khối Icosahedron/Cone, và kiến trúc có chi tiết thật (cửa sổ, gờ, mái, ánh đèn đêm). Bản web đang bị Gemini chê "cây như đá khối", "sương xoá đảo", "mây dẹt".
2. **Sự sống trên đảo.** Cần người đi lại, học sinh chạy chơi, xe đạp quanh bùng binh, chim bay, tượng Rubik xoay, đèn bật lúc chiều tối. Bản web có NPC nhưng thưa và đứng yên nhiều.
3. **Hiệu năng điện thoại.** Bản web vượt ngân sách 150 draw call ở góc rộng (205–217), và chưa đo fps trên máy thật (chỉ đo SwiftShader). Unity có SRP Batcher, GPU instancing, mức chất lượng Mobile, nén ASTC và build APK thật.
4. **Chơi online đông người.** Hiện chỉ có Socket.IO 10 Hz, không dự đoán chuyển động. Netcode for GameObjects có nội suy, quyền sở hữu, và chạy được máy chủ riêng không đồ hoạ (`-batchmode -nographics`) như Pháo Hạm.
5. **Màn mở đầu điện ảnh.** Thiền dưới bồ đề → đứng dậy → nhìn ra tượng Rubik → trường. Làm bằng Cinemachine + Timeline.
6. **Âm thanh không gian.** Tiếng chim, gió lá, chuông xe đạp theo vị trí, nhạc đổi theo giờ.
7. **Giao diện.** UI Toolkit tỉ lệ φ, cỡ chữ 10/16/26/42.

---

## Lộ trình chuyển theo đợt

| Đợt | Nội dung | Thời gian (1 người / song song) | Kết quả |
|---|---|---|---|
| **0 – Bản thử** (phiên này) | Khu trung tâm (bùng binh, trường, bồ đề, đường vòng, nhà), trời, nước, cỏ, cây, ngày/đêm, NPC, xe đạp, chim, Netcode 3 người, đo Mobile, APK | đã làm | `BAO-CAO-THU.md` |
| **1 – Nền** | Hàm địa hình đầy đủ; người chơi VRM + Animator + Cinemachine; nối máy chủ cũ (đăng nhập, `PUT /progress`, ví); dữ liệu câu hỏi/truyện ra JSON; giao diện HUD + hỏi đáp | 15 ngày / 1,5 tuần | Đăng nhập tài khoản cũ, đi trong thị trấn, trả lời câu hỏi |
| **2 – Thị trấn + 8 khu** | Dựng lại 8 khu quanh vòng 223 m theo `standard.js`; nội thất trường; nhà ở 13 lô; NPC NavMesh; màn mở đầu | 30 ngày / 2,5 tuần | Thế giới chính chơi được |
| **3 – Biển + xe** | Biển, làng chài, đội tàu, lặn; 20 xe đạp, ván bay, tàu hoả, phà | 15 ngày / 1,5 tuần | Đi khắp đảo |
| **4 – Mini game + Học viện** | 20 mini game; Học viện Pha Lê; hải đăng | 40 ngày / 3 tuần | Đủ nội dung như web |
| **5 – Phát hành** | Tối ưu điện thoại thật; app riêng "Đảo Rubik 3D Unity" (`vn.truongrubik.island3d`, Android/iOS) bên cạnh app web hiện có; kiểm thử 30 người online | 10 ngày / 1 tuần | Lên cửa hàng ứng dụng |

**Tổng:** ~110 ngày công, tức khoảng 9–10 tuần lịch nếu chạy 3–5 phiên song song mỗi đợt. Bản web giữ lâu dài và vẫn được cập nhật. Phiên bản 3D Unity là sản phẩm riêng; máy chủ dùng chung nên tài khoản và tiến độ đi theo học sinh ở cả hai bản.
