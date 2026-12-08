# v81b · Toà nhà cùng một nét với v80

Mục tiêu: mọi toà nhà trên đảo nhìn như do **cùng người vẽ nền và cây v80** (`docs/art-v80.md`): 32 màu, viền 1px cùng tông,
nắng trên-trái, chấm Bayer 4×4, góc 3/4 (thấy mặt mái + mặt tường trước), lưới 16px.

## Hiện trạng trước v81b

- Gần như mọi nhà (phố nhà người chơi, khu nhà học sinh, Đà Lạt, phố mua sắm, quảng trường, nhà game 2 người, nông trại, chùa, cổng trường,
  mái phòng học…) được ghép từ tileset Ninja Adventure (ảnh CC0, `assets/cc0/ninja-adventure/.../TilesetHouse.png`) qua **2 hàm**:
  `v64sHouse` (js/ext/v64s-build.js:3, tỷ lệ 2) và `v65dHouse` (js/ext/v65d-core.js:11, tỷ lệ s). Thêm `v65dWhole` (nhà nguyên khối).
- Hệ quả: điểm ảnh ×2 (thô hơn nền 1px), màu ngoài bảng 32 màu, mái 1 kiểu vòm cam, cửa sổ là ô kính trơn, không có đèn ban đêm.
- v80a chỉ đổi màu **nền** và **cache khu** (V46ZC); sprite toà nhà riêng (v64s/v65b/v65c/v65d) không qua bước đó.

## Cách làm

1. **Atlas tự sinh** `tools/art/v81b-gen.js` → `assets/art-v81b/atlas.png` (480×896, 28 KB), `atlas.json`, `preview.png`.
   Hạt giống cố định, tự kiểm mọi điểm ảnh thuộc 32 màu (lỗi → dừng). Không ảnh có bản quyền, không AI ngoài.
2. **Cùng khuôn 9 mảnh với tileset cũ** → thay hàm mà không xê dịch bố cục:
   mái `4T × 2T` (trên .75T · giữa .5T lặp · dưới .75T; trái 1.5T · giữa T lặp · phải 1.5T), hàng tường ô `T × T`.
   Hai cỡ vẽ thẳng: T = 32 (tỷ lệ 2) và T = 24 (tỷ lệ 1.5); tỷ lệ khác co từ T = 32.
   Hoa văn phần "giữa" lặp chu kỳ T (ngang) và T/2 (dọc) → nối liền không thấy mối.
3. **4 kiểu kiến trúc** (sty cũ → kiểu mới), cùng nét, khác chất liệu:

| sty | Kiểu | Mái | Tường | Cửa | Rèm |
|---|---|---|---|---|---|
| 0 | Nhà gạch | ngói vảy cá cam (`a0 a1 a2`) | gạch đỏ, mạch vữa `s1` | gỗ nâu | hồng / kem |
| 4 | Nhà phố | mái bằng: lan can đá, sàn sỏi, hộp thông gió | vữa vàng nhạt | xanh dương | tím / xanh |
| 8 | Nhà gỗ | ván lợp so le (`e0–e3`) | ván gỗ ngang | đỏ | đỏ / kem |
| 12 | Nhà cổ | ngói âm dương đỏ (rãnh dọc) | vữa kem + dầm gỗ ngang | gỗ nâu | đỏ / vàng |

   Mỗi kiểu có **1 biến thể** (sau kiểm vòng 1, để các khu không lặp 4 kiểu): ngói vảy cá đá xám + vữa kem · sân thượng vườn xanh + gạch xám ·
   ván xám + mái ván đỏ · ngói âm dương xám. Chọn cố định cho từng nhà theo băm khoá sprite (`v65dCv`/`v64sBuildSpr`/`v65bSprCv`/`v65cBig`)
   + vị trí ô → nửa số nhà dùng biến thể, nhà cạnh nhau thường khác nhau. Mái ngói kiểu 0 lấy màu ngói nung (concept B1/B5 của Antigravity).

4. **Chi tiết chung**: nóc mái có gờ sáng, diềm gỗ dưới mái, mép đầu hồi trái sáng / phải tối; bóng mái hắt lên tường;
   cột góc trái sáng, phải tối; cửa sổ khung gỗ 3 sắc (sáng trên-trái), kính 2 cánh + song ngang + vệt phản chiếu chéo,
   rèm 2 bên có nếp gấp + diềm rèm, bậu đá; cửa ván dọc + ô kính trên + núm vàng + bậc đá; chân tường đá; ống khói gạch nắp đá.
5. **Ban đêm**: theo đồng hồ game (`clock`, có trễ: bật ≥ 18:05 (cùng lúc quầng đèn v81l) hoặc < 06:20, tắt 06:30–17:55) → ô cửa sổ/ô kính trên cửa
   đổi sang bản **sáng đèn** (vàng ấm, sáng giữa, rèm thành bóng cam). ~3/4 số cửa sổ sáng (băm theo vị trí ô) cho tự nhiên;
   1/4 còn lại dùng ô **tắt đèn** riêng (kính mực, ánh trăng mờ, rèm sẫm — không còn kính trời ban ngày).
   Cạnh mỗi cửa có **đèn tường** (concept B5/B6), sáng vàng ban đêm.
   **Quầng sáng (API v81l):** nếu có `V81L` (`typeof V81L === 'object'`), mỗi 2 s kiểm chữ ký (V65D.gen + số nhà phố) và gọi
   `V81L.setLights('v81b', [[x, y, r, '#f4c04e', {kind:'cuaso'|'den', on:'dem'}], …])` (toạ độ đảo): tâm cửa sổ sáng (r = 1.5 ô) + đèn tường (r = 1 ô).
   Vị trí lấy bằng cách vẽ thử từng nhà vào canvas nháp với `V81B.rec` bật (đi qua đúng mọi phép dời của người gọi). ~90–120 đèn.
   Chỉ đổi ô cửa; quầng sáng/ánh đèn toàn cảnh là phiên **v81l**.
6. **Bảng tên** (`v64sBoard`, `v65dPlaque`, bảng tên nhà phố người chơi): bảng gỗ `e1` viền `e0`, vân gỗ, đinh vàng, chữ kem có bóng mực;
   bảng lớn sơn son `r1`; đứng gần → bảng vàng chữ mực. Chữ tiếng Việt Nunito 800 **16px** (lớn 19px) tại toạ độ thế giới.
   Gợi ý "Vào nhà · …" ở phố người chơi vẽ **sau cùng** (không bị bảng hàng nhà dưới đè) trên nền mực 88%.
7. **32 màu cho sprite toà nhà**: sprite cache của v65d (`v65dCv`), v64s (`v64sBuildSpr`), v65b (`v65bSprCv`), v65c (`v65cBig`)
   được đưa về màu gần nhất trong 32 màu **một lần lúc tạo** (điểm ảnh đục; bóng trong suốt giữ nguyên).

## Hiệu năng

- Mỗi khung: 1 phép so sánh giờ (bọc `v46DrawGround`). Không thêm lượt vẽ: nhà vẫn là 1 `drawImage` sprite cache như cũ.
- Lúc tạo sprite: vài chục `drawImage` từ 1 atlas + 1 lượt đổi màu (đo `__v81b.snapMs/snapN`).
- Đổi ngày ↔ đêm (2 lần/ngày game): xoá cache toà nhà; sprite dựng lại dần khi hiện lên màn hình.
- Lúc atlas tải xong: dựng lại cache khu + ô nền (dùng `v80aRebake`).

## File

- Mới: `js/ext/v81b-build.js` (lớp mở rộng, chỉ bọc/ghi đè hàm cũ), `tools/art/v81b-gen.js`, `tools/art/v81b-shots.js`, `tools/art/v81b-spots.json`, `assets/art-v81b/*`.
- Sửa: `index.html` — thêm `'js/ext/v81b-build.js'` ngay sau `'js/ext/v80a-art.js'` trong FILES
  (`tools/build/build.js` tự đọc FILES từ index.html, không có danh sách riêng nên không sửa).
- Không sửa file cũ nào khác. Tắt thử: `?nov81b`.

## Kiểm tra

- `node tools/art/v81b-gen.js` (tự kiểm 32 màu) · `URL=http://localhost:8762/ CLK=600 node tools/art/v81b-shots.js <thư-mục>` (CLK = phút trong ngày).
- Trước/sau: `docs/art-v81b/before|after/{ngay,dem}/` (trước = cùng máy chủ với `?nov81b`).
- Phonecheck cổng 8762: `node tools/build/phonecheck.js http://localhost:8762/ <thư-mục>`.

## Kết quả đo (cổng 8762, Chromium headless)

- Phonecheck trước (`?nov81b`) → sau: điện thoại dọc 60/60 → 57–60/58–60 FPS đứng/đi · ngang 58–60 → 57–59 · máy tính (nhiễu) 33–46 → 35–44.
  0 lỗi console, không tràn ngang, 0 chữ < 14px, 0 nút < 44px ở cả 3 cỡ.
- FPS tại chỗ nhiều nhà (390×844, 2 lượt): phố người chơi 50 → 54 · khu nhà HS 54,5 → 55,5 · phố mua sắm 60 → 60 → không tụt.
- Tải thêm: atlas 28 KB + v81b-build.js ~5,5 KB nén ≈ 34 KB.
- Đổi màu sprite: ~86 sprite, tổng 40–55 ms rải theo lúc nhà hiện lên.

## Chưa làm (để bản sau)

- Nhà vẽ tay vector ở khu nhà học sinh (Bếp nhà tôi, nhà kính, lâu đài, container — v65e/v66): khác nét, chưa có đèn đêm.
- Bảng tên khu bị quầy hàng (Phố mua sắm) / cầu (Đà Lạt) che; bảng tiệm "Tiệm hoa" rộng hơn mái; bảng số nhà Đà Lạt; vị trí ống khói trường, bồn hoa Đà Lạt (do module khác đặt).
- Bóng đổ xuống đất phía dưới-phải toà nhà (vượt khung sprite cache).
- Tỉ lệ mái/tường theo khuôn cũ từng nhà (đổi sẽ xê dịch va chạm, cửa).

- Phòng học trường vẽ từ trên xuống (`walls()/sign()` trong js/map.js), Học viện trí tuệ, thư viện: không dùng tileset nhà → giữ nguyên.
- Sprite `v65cSpr`/`v65eSpr` (đồ vật nhỏ) không đưa về 32 màu; mái `v65eRoof` vẫn bị nhuộm màu theo chế độ 'color' của v65e.
