# v84 · Đưa thế giới Flow lên game chính — ý tưởng + chia việc

Nguồn: 32 cảnh Flow từng khu (`assets/art-v83/canh/*.jpg`), bảng vật 23 khu (`assets/art-v83/*.png`), 4 cảnh trò chơi dân gian + 6 cảnh khu mở rộng
(`antigravity-viec/ket-qua/20261206-162033-the-gioi-rubik-2d-v83-f-*/G-tro-choi/`, `…/moi/`).
Mục tiêu: người chơi mở game là thấy **đúng thế giới trong ảnh Flow** — không còn là "game cũ có dán thêm vài vật".
Tỉ lệ nội dung theo φ: 61,8% công sức cho hình ảnh thế giới (mục 1, 3), 38,2% cho lối chơi mới quanh ảnh Flow (mục 2, 4, 5).
Lõi (Claude): `js/ext/v83f-flow.js` nhánh `v83f-flow` — đặt vật (`v83fDat`), khu mới (`v83fKhu`), thẻ cảnh, **tấm nền khu** (`_nen`).
Mỗi việc 1 worktree tách từ `v83f-flow` + 1 cổng + 1 file code riêng (đã có sẵn trong FILES) → chạy song song, không đụng nhau. Luật chung: `docs/art-v83/DAT-VAT.md`.

## 1. Tấm nền khu — cả khu vẽ lại bằng Flow, đúng góc nhìn game  (ảnh Flow + khai báo)
Cảnh Flow hiện là góc chéo (isometric) nên không dán thẳng vào game được. Mỗi khu vẽ thêm **một tấm nền**: cùng nội dung với `canh/<khu>.jpg`
nhưng nhìn **thẳng từ trên xuống hơi nghiêng (top-down 3/4 như game)**, cạnh khu song song cạnh ảnh, KHÔNG người, KHÔNG vật rời có thể đặt riêng
(bàn ghế, cây chậu — chúng đã có trong bảng vật), chỉ: sàn/nền, vạch sân, thảm, lối đi, tường thấp, mặt nước, luống hoa liền đất.
- Lõi vẽ tấm nền phủ kín hình chữ nhật thật của khu (`V46.ZI[id].o`), đè lên nền + đồ cũ, dưới vật Flow và người.
- File: `assets/art-v84/nen/<khu>.png`, cỡ đúng `o.w × o.h` điểm ảnh (1 điểm ảnh = 1 đơn vị thế giới; thu nhỏ bằng lấy mẫu gần nhất). Khai: thêm `"_nen": {"<khu>": 1}` vào `assets/art-v83/atlas.json`.
- Cửa, chỗ ngồi, điểm bấm trò chơi của khu cũ vẫn ở toạ độ cũ → tấm nền phải vẽ cửa/lối vào/đích đến đúng vị trí đó (lấy toạ độ qua `__dbg("JSON.stringify(R.<khu>)")`, `DOORS`).
- Làm trước 8 khu trường (rubik, chess, music, hall, rubikyard, office, attend, elec), tự chấm đạt rồi làm tiếp 20 khu còn lại.

## 2. Album bưu thiếp — sưu tầm 32 cảnh Flow  (code: `js/ext/v84a-album.js`)
- Lần đầu bước vào khu → thẻ cảnh hiện (đã có) + "Đã sưu tầm bưu thiếp <tên khu>" và lưu vào hồ sơ (`PROF.v84a`, khách: localStorage).
- Nút "Album" trong Menu: lưới thẻ 16:9 (khu chưa tới = bóng xám + dấu ?), bấm thẻ xem ảnh lớn + tên + 1 câu giới thiệu khu.
- Thưởng theo φ: mốc 5 / 8 / 13 / 21 / 32 thẻ → tiền 26 / 42 / 68 / 110 / 178 + danh hiệu "Nhà thám hiểm".
- Giao diện: chữ ≥ 14 px, nút ≥ 44 px, thang 10/16/26/42, chuyển động 262/424 ms, tiếng Việt, chạy 390×844 và 844×390.

## 3. Sáu khu mở rộng từ cảnh Flow mới  (ảnh Flow + code: `js/ext/v83f-d-moi2.js`)
Thư viện, Bể bơi, Vườn thú, Chợ đêm, Sân bay giấy, Nhà trên cây — đã có cảnh trong `…v83-f-*/moi/`.
- Mỗi khu vẽ `vat-lon.png` + `vat-nho.png` (đề `DE-CHUNG.md`) + `vat.json` → `node tools/art/v83-atlas.js` → atlas khu (mã: `thu-vien`, `be-boi`, `vuon-thu`, `cho-dem`, `san-bay-giay`, `nha-cay`); `canh.png` chép từ cảnh sẵn có.
- Đặt lên đất trống bằng `v83fKhu` + `v83fDat` như việc "khu mới" đã làm (xem `v83f-d-moi.js` trên nhánh `…-nhom-moi`), tránh 4 khu đó; khu cách nhau theo φ, sát đường.

## 4. Bốn trò chơi dân gian trên nền cảnh Flow  (code: `js/ext/v84g-games.js`)
Bắt bướm (G5), Thả diều (G6), Đua xe đạp (G7), Trốn tìm (G8) — ảnh nền trong `…v83-f-*/G-tro-choi/` (chép sang `assets/art-v84/games/`, rộng 1220 px, jpg).
- Mỗi trò 1 màn toàn màn hình: ảnh Flow làm nền, vật chơi vẽ đè (bướm bay, diều theo ngón tay, xe đạp 3 làn, bạn nấp sau vật), chơi 42 giây, chạm/vuốt một ngón, có điểm + kỷ lục + thưởng tiền theo φ.
- Lối vào: biển trò chơi đặt ở 4 khu hợp cảnh (đồng hoa → bắt bướm, picnic → thả diều, sân trượt/đường → đua xe đạp, sân chơi → trốn tìm) + mục trong Menu trò chơi sẵn có.
- Cần thêm vật (bướm, diều, xe đạp, bạn nấp): vẽ 1 bảng Flow `assets/art-v84/games/vat.png` hoặc lấy từ atlas v83.

## 5. Màn hình tiêu đề + tải game bằng Flow / Veo  (ảnh/video Flow + code: `js/ext/v84t-title.js`)
- Ảnh toàn cảnh đảo (mẫu `docs/art-v83/_ref/P1-tong-the.png`) vẽ lại bản đẹp nhất 16:9 và 9:16; Veo 3.1 Quality làm 1 vòng lặp 8 giây (mây trôi, cờ bay, nước lấp lánh, học sinh đi lại) cho mỗi tỉ lệ.
- Màn tải game + màn tiêu đề dùng ảnh (hiện ngay) rồi chuyển sang video khi tải xong; điện thoại yếu / tiết kiệm dữ liệu chỉ dùng ảnh. Video ≤ 2,6 MB, h264 (mã hoá bằng `h264_nvenc`), tắt tiếng, tự lặp.
- Tên game + nút "Vào chơi" đặt trên đường 0,618 chiều cao; không che nhân vật trong ảnh.

## 6. Nền thế giới nét Flow  (ảnh Flow + code: `js/ext/v84w-ground.js`)
Cỏ, đường, cát, nước của đảo hiện là màu phẳng + ô vuông → thay bằng gạch nền vẽ trong Flow, lặp liền mạch.
- Ảnh: `assets/art-v84/ground/` — cỏ 4 mùa (`co-xuan|ha|thu|dong.png`), đường đất, đường lát đá, cát, nước nông, nước sâu; mỗi gạch 68×68 hoặc 110×110 điểm ảnh, ghép 3×3 không thấy mép; cùng bảng màu với bảng vật v83.
- Code: bọc `v46Paint` (xem `js/ext/v46/bake.js`) — sau lượt vẽ gốc, phủ gạch lên vòng cỏ / vành cát / biển bằng `createPattern` + cắt theo hình tròn đảo; đường: vẽ lại theo `V46R.lines` bằng nét có hoa văn. Nền được nướng sẵn nên không tốn mỗi khung; đổi mùa → nền tự nướng lại.
- Không làm mất vạch đường, bóng, vật trang trí cũ vẽ sau; lod 2 (toàn cảnh) dùng màu trung bình của gạch. Tắt bằng `?nov84w`.

## 7. Nhân vật phụ nét Flow  (ảnh Flow + code: `js/ext/v84n-npc.js`)
Nhân vật chính đã theo nét Flow (v81p/v81c); thầy cô, bạn học, người bán hàng vẫn nét cũ.
- Đọc `js/ext/v81c-char.js` + `tools/art/v81p-gen.js` (cách sheet Flow của nhân vật chính được cắt và vẽ: ô 24×40, 4 hướng, bước đi) và làm ĐÚNG khuôn đó.
- Ảnh: mỗi loại 1 sheet 4 hướng × (đứng + 2 bước đi) theo mẫu `docs/art-v83/_ref/S1-sheet-4-huong.png`: học sinh nam/nữ 6 kiểu, thầy, cô, bảo vệ, cô bán hàng, bác nông dân, ngư dân, huấn luyện viên, nghệ sĩ → `assets/art-v84/npc/`.
- Code: bọc hàm vẽ người (`drawPerson`, `drawNpc`) — nhân vật có sheet thì vẽ sheet (giữ tên, biểu tượng, hành vi, va chạm); chưa có sheet giữ nét cũ. Tắt bằng `?nov84n`.

## 8. Tấm nền khu theo mùa + ban đêm  (ảnh Flow + khai báo)
Làm SAU khi mục 1 có tấm nền thường của khu đó (lấy tấm thường làm ảnh gốc để Flow sửa — giữ nguyên bố cục từng điểm ảnh lớn).
- Mùa: `assets/art-v84/nen/<khu>-xuan|thu|dong.png` (hạ = bản thường) → khai `"_nenMua": {"<khu>": ["xuan","thu","dong"]}` trong atlas.json. Chỉ khu ngoài trời.
- Đêm: `<khu>-dem.png` = cùng tấm nền nhưng cửa sổ sáng đèn, đèn lồng, đèn sân bật, phần còn lại giữ nguyên → khai `"_nenDem": {"<khu>": 1}`; lõi vẽ chồng theo độ tối `lightLevel()`.
