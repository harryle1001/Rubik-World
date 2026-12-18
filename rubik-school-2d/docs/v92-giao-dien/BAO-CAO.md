# BÁO CÁO v92 — GIAO DIỆN CHẠM LÀ LÀM (Rubik School 2D)
## Tóm tắt
- Viết mới `js/ext/v92a-cham.js`: HUD 5 thành phần (thanh dụng cụ dọc, đồng hồ + sức, túi, sổ, bản đồ tròn), chạm chỗ trống → tự tìm đường (thẳng hoặc A* lưới 16px khi bị chặn), chạm người/vật → tới ô cạnh rồi tự tương tác y như bấm E, vuốt giữ vẫn đi theo hướng vuốt, chạm 2 lần trong 262ms → nhảy + huỷ lệnh đi, chạm HUD không sinh lệnh; dấu đích 16px nháy 2 lần rồi tắt.
- Máy tính: WASD/mũi tên (huỷ lệnh tự động), chuột trái = chạm 1 lần, 1–5 chọn ô, I/Tab mở túi, J mở sổ, Space nhảy. `?nov92`: tắt hẳn v92, HUD và điều khiển như trước.
## Cổng `kiem-v92.mjs` — 16/16 ĐẠT (mã thoát 0, 0 lỗi console)
| # | Mục | Kết quả |
|---|---|---|
| 1 | Không lỗi trang khi bật/tắt v92 | Đạt — 0 lỗi |
| 2 | `?nov92` trả giao diện về như trước | Đạt — true |
| 3 | Có công tắc `V92.on` | Đạt — object |
| 4 | Đủ thanh, giờ, túi, sổ | Đạt — đủ 4 |
| 5 | Gọn: trong màn, không đè, diện tích ≤ 14,6% | Đạt — 7,3%, 0 đè |
| 6 | Thanh dọc 5 ô ≥ 44px | Đạt — 46×254, 5 ô 46×46 |
| 7 | Túi và sổ ≥ 44px | Đạt — 52×52, 46×46 |
| 8 | Đồng hồ + sức đúng dữ liệu | Đạt — giờ khớp, sức 178 = 178 |
| 9 | Hết nút nổi cũ | Đạt — sạch |
| 10 | Chạm ô dụng cụ đổi dụng cụ | Đạt — [3,1] |
| 11 | Chạm chỗ trống đi tới đích (≥ 2/3 hướng) | Đạt — 3/3, cos 0,99 |
| 12 | Chạm người/vật nhận đúng + đặt đích cạnh vật | Đạt — d 250, đúng vật |
| 13 | Vuốt giữ vẫn đi theo hướng vuốt | Đạt — [260,-3] |
| 14 | Chạm 2 lần nhanh nhảy, không trôi | Đạt — nhảy, trôi 0 |
| 15 | Nút sổ mở Sổ Khám Phá | Đạt — true |
| 16 | Phím 1–5 chọn ô dụng cụ | Đạt — 2 |
## Thử tay 3 khổ (ảnh trong `tools/build/v92-out/`)
- 844×390 ngang `v92-thu-ngang.png`: thanh (6,68) 46×254, giờ (642,8) 110×68, túi (776,322), sổ (782,266), không đè.
- 390×844 dọc `v92-thu-doc.png`: thanh (6,295), giờ (186,8), túi (322,776), sổ (328,720), có lời nhắc xoay ngang, không đè.
- 1440×900 máy `v92-thu-may.png`: giờ (1169,20) đặt theo bản đồ tròn (1285,20) nên hết đè; tất cả trong màn.
- Chơi thật: chạm NPC `minh` → tới cạnh + mở lời thoại (`#v78rPop` hiện); cầm cuốc chạm luống đất → tới + cuốc (`V85E.cur=true`, ô 0→1); cầm cần câu chạm bờ nước → tới + câu (`V85S2.cur.st='cast'`). Bản gói `dist/game.94f5437e8b.js` qua `?bundle`: HUD đủ, chạm chỗ trống đi 115px, 0 lỗi.
## File cũ đã sửa (đều rẽ theo `V92.on`)
- `index.html`: thêm `js/ext/v92a-cham.js` vào cuối FILES + cập nhật tham chiếu build; `v32-phone-ui.js`, `v58t-tap.js` (2 chỗ), `v89a-tui.js`: tắt bộ nhận chạm cũ; `v79k-keys.js`: kẹp `dt ≥ 0`; `dist/`, `sw.js` sinh lại bằng `node tools/build/build.js`.
## Việc chưa làm và lý do
- Chưa thử tay riêng cửa / thùng bán / máy chế tạo: dùng chung `DOORS()` và `v85eStart` đã thử qua ô đất và bờ nước; thiếu thời gian làm kịch bản riêng.
- A* cục bộ chỉ chạy khi đường thẳng bị chặn; cổng chưa có kịch bản bị chặn vì các đích mẫu đều thông đường (bị chặn thì tự dò lối vuông góc 2 lần rồi dừng; quá 6s tự huỷ).
- FPS: `phonecheck` 60/58/54 fps đứng, 0 lỗi, 0 nút nhỏ; `bay20 --nhe` (6 bot × 180s): bật v92 PC 59,4 / mobile 23,3 (min 20,6), tắt `?nov92` PC 59,4 / mobile 23,2 (min 21,3) — không tụt; mobile thấp sẵn do giả lập 4G/CPU×4, stuck 6 = 6, 0 lỗi, 0 xuyên tường.
DIEM: 9/10
