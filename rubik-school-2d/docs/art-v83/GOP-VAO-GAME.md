# v84 · GỘP VÀO GAME — đưa một phần đã xong (khu / tính năng) lên game để CHƠI được

Mỗi việc "Rubik 2D gop vao game: …" nhận **một nhánh đã xong** (tự chấm ≥ 9) và làm cho nó chạy trọn vẹn trong game thật như người chơi thấy.
Nhiều việc gộp chạy song song, mỗi việc 1 worktree + 1 cổng + chỉ sửa file của phần mình → không đụng nhau. Claude duyệt rồi gộp tất cả vào `v83f-flow` → `main` → web.

## 1. Chuẩn bị
```
R="E:/CLAUDE CODE/rubikschool2d"
git -C "$R" worktree add "E:/CLAUDE CODE/rubikschool2d-gop-<khoá>" -b antigravity/<tên việc gộp> v83f-flow
cd "E:/CLAUDE CODE/rubikschool2d-gop-<khoá>"
git config merge.jsonunion.driver "node tools/git/json-union.js %O %A %B"     # atlas.json gộp không xung đột
git merge --no-edit <NHÁNH NGUỒN>
node tools/build/serve.js . <CỔNG>
```
Không chuyển nhánh trong thư mục repo chính. Xung đột ngoài `atlas.json` → giữ cả hai phần, ghi vào BAO-CAO.md.

## 2. Chơi thật như người chơi (không chỉ dịch chuyển bằng __dbg)
Vào game bằng nhân vật thử (`__dbg('PROF = newProfile("QA-thu", …); enterGame()')`, xem `DAT-VAT.md`), rồi:
- **Đi tới được:** từ cổng trường đi bộ/đạp xe theo đường tới phần mới. Mở Bản đồ: khu mới có tên + biểu tượng, bấm "đi tới" dẫn đúng chỗ. Khu không có đường tới → thêm lối đi (vật nền `nen:1`) trong file dữ liệu của mình.
- **Tương tác:** với khu — mọi cửa, chỗ ngồi, trò chơi, NPC cũ còn dùng được, không vật nào chặn/che; thẻ cảnh hiện đúng tên. Với tính năng (album, trò chơi, màn tiêu đề…) — chơi trọn một vòng từ lúc mở tới lúc nhận thưởng/thoát, thử cả lần đầu (hồ sơ mới) và lần sau (tải lại trang, dữ liệu còn).
- **Mọi tình huống:** ngày + đêm (`__dbg("clock = 1320")`), 4 mùa (`__dbg("season='dong'")`), mưa, góc nhìn thứ 3 (nút camera), bản đồ toàn cảnh (thu nhỏ hết cỡ), 390×844, 844×390, 1440×900.
- **Bản gói như web thật:** `cd tools/build && node build.js` rồi mở `http://127.0.0.2:<CỔNG>/` chơi lại phần mới (bắt lỗi chỉ có ở bản gói). Sau đó `git checkout -- dist sw.js index.html` + xoá file mới trong `dist/` — KHÔNG commit bản gói (Claude build một lần khi gộp tất cả).
- **Kiểm tự động:** `PLAYWRIGHT_BROWSERS_PATH='D:\ai-cache\ms-playwright' node tools/build/phonecheck.js http://localhost:<CỔNG>/ ket-qua/<việc>/phonecheck` — 0 lỗi console mới, FPS không tụt quá 3 so với `?nov83f` (trình duyệt GPU: `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`).

## 3. Sửa
Lỗi nào thấy được thì sửa ngay, nhưng **chỉ trong file của phần mình** (file dữ liệu `js/ext/v83f-d-*.js`, file tính năng `js/ext/v84*.js`, `v83n-nature.js`, ảnh `assets/art-v83|v84/<phần mình>`).
Lỗi nằm ở lõi (`v83f-flow.js`) hay ở game cũ → không sửa, ghi BAO-CAO.md mục "Cần lõi thêm" kèm cách tái hiện + đề xuất sửa.
Vật Flow cắt hỏng → bỏ vật đó; ảnh hỏng nặng cần vẽ lại → ghi mục "Cần ảnh lại" (tên bảng, lý do).

## 4. Nộp
- Commit lên nhánh việc gộp (gồm commit merge nhánh nguồn + các sửa của mình).
- `ket-qua/<việc>/`: BAO-CAO.md (đã chơi những gì, lỗi tìm thấy → đã sửa / cần lõi, số đo FPS trước/sau, kết quả phonecheck), ảnh chụp trong lúc chơi (ít nhất 4: tới nơi, đang tương tác, đêm, điện thoại ngang), 1 đoạn ghi hình ngắn nếu là trò chơi.
- Tự chấm theo `antigravity-viec/thang-diem.md`; < 9 sửa tiếp (tối đa 3 vòng). Dòng cuối BAO-CAO.md: `DIEM: x/10`.
