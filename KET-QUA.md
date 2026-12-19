# KET-QUA.md — v94c: bầu trời, mây, đá trời xa (Rubik School 2D)

- Nhánh `opencode/20261218-2330-thi-cong-v94c-troi`, worktree `E:/CLAUDE CODE/Rubik-World-oc-v94c-troi`, gốc `47c59d4c`, không push/gộp/PR, không đổi nhánh thư mục gốc. `trang_thai: cho` trong file việc (xem `## CẦN CLAUDE` của BAO-CAO).
- Chỉ thêm `rubik-school-2d/js/ext/v94c-troi.js` (323 dòng) + 1 dòng `'js/ext/v94c-troi.js',` trong `FILES` của `index.html`; build lại `dist/game.da0dc70152.js`, `sw.js`; không sửa `v94a-khoi.js`, `v60t-view.js`, `kiem-v94.mjs`, `chup-v94.mjs`, `cong/`.
- Nội dung: mây pixel 3 tầng (viền 1px cùng tông, dither Bayer 4×4, thang φ, màu `V90.BANG`), đá nổi xa, chim chữ V, diều giấy; lod 2 chỉ mảng lớn; tắt theo `V94.on` (`?nov94`); nướng sẵn qua `V94.hook.truoc`, 0 lệnh vẽ thêm mỗi khung (không parallax — đề ghi "nếu có").
- Kiểm lại 2026-12-20 01:14–01:16: `cd tools/build && node build.js` OK 275 file; `kiem-v94.mjs` qua `gpu-chay` **ĐẠT 14/14**, 0 lỗi JS (`ket-qua/kiem-v94/ket-qua.json`, `log/lenh-1.log`).
- Đo lại (`do-chung.mjs --game rubik-2d --bay20 do/bay20-nhe --lenh node E:/apps-data/temp/opencode/v94c2-kiem-lenh.mjs --anh …`, nguồn `do/bay20-nhe/bay20.json`, bay20 `--nhe` 6/6 bot `?bundle=1`, 180 s): `fps_pc 59,3` ✓ · `fps_dt 23,6` ✗ · `fps_dt_1low 4,5` ✗ · `giat_pct 4,17` ✗ · `loi_console 0` ✓ · `test_dat_pct 100` ✓ · `lenh_thu_exit 0`. Cổng `game-web` TRƯỢT 3 mục hiệu năng nền.
- Đối chứng cùng máy (`log/perf-xoay.txt`): bản gốc `47c59d4c` chưa có v94c cũng 23,5–54,8 FPS, 1% low ≤30, jank 0–1,4% — lớp trời không thêm chi phí mỗi khung. `origin/claude/v94-khoi-noi` @ `6c3859f9` đã gộp `v94c-troi.js` (`6d62d133`). Giữ `trang_thai: cho`.
- File nộp: `E:/CLAUDE CODE/antigravity-viec/ket-qua/20261218-2330-thi-cong-v94c-troi/` — `BAO-CAO.md` (DIEM 9.0/10, `## CẦN CLAUDE`), `DO-DAC.json`, `ANH-GHEP.jpg` (8 ô, 1920×540), `man-1..4.png`, `v94c-*.png`, `kiem-v94/`, `log/`, `do/`. Không còn `[CẦN SỐ LIỆU]`.
- Việc đã bỏ qua: không có (không dùng API trả phí/khoá).
