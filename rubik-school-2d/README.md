# The Rubik School — cấu trúc file

`index.html` chỉ còn giao diện (HTML) và một bộ nạp nhỏ. Bộ nạp tải các file `js/` **theo đúng thứ tự trong danh sách FILES**, ghép lại và chạy như MỘT chương trình, nên mọi biến/hàm dùng chung như trước.

| Thư mục / file | Nội dung |
|---|---|
| `css/style.css` | Toàn bộ giao diện (CSS) |
| `js/core/` | Thế giới, trạng thái, nhân vật, sự kiện, thời tiết, camera, vòng lặp game |
| `js/map.js` | Vẽ bản đồ, biển, bầu trời, công viên |
| `js/ui/` | Nút, nhạc nền, nhiệm vụ, thông báo, cửa sổ |
| `js/games/` | Từng trò chơi: cờ vua, Rubik 3D, câu cá, arcade, caro/cờ vây, vẽ & nhạc, thư viện, thế vận hội, Rubik Lab, đọc sách… |
| `js/shop.js`, `js/shop-mall-market.js` | Tài khoản, level, cửa hàng, trung tâm thương mại, chợ |
| `js/world/`, `js/player/` | Khu vực mới, nông trại, phố nhà; điều khiển nhân vật, tự đi |
| `js/online.js` | Sảnh online, game 2 người |
| `js/ext/vNN-*.js` | Các bản nâng cấp v16 → v35 |
| `js/npc-hosts.js` | NPC mời chơi trước mỗi khu (v36) |
| `js/data/` | Dữ liệu lớn: tiếng piano, kho sách |
| `js/main.js` | Khởi động game (luôn đứng CUỐI danh sách) |

**Thêm tính năng mới:** tạo file mới trong `js/` (ví dụ `js/ext/v37-ten.js`) chứa hàm `v37Init()`, thêm tên file vào danh sách FILES trong `index.html` ngay TRƯỚC `'js/main.js'`, rồi gọi `try { v37Init(); } catch(e){ console.warn('v37', e); }` trong `js/main.js` sau v36.

## v61l · Tải nhanh (bản đóng gói `dist/`)

- Trên web, `index.html` nạp **một file** `dist/game.<hash>.js` (đã nối + rút gọn đúng thứ tự FILES). Thiếu bản gói, bản gói lỗi, hoặc danh sách FILES đổi mà chưa build lại → tự quay về tải từng file như cũ.
- Trên `localhost`/`file:` luôn tải từng file (sửa code thấy ngay). Thêm `?bundle` để thử bản gói, `?nobundle` để tắt bản gói trên web.
- **Sửa code xong, trước khi đưa lên web: chạy build** (xem `tools/build/README.md`):
  `cd school/tools/build && npm i && node build.js`
- Sách lớn và mẫu âm piano nằm ở `dist/books.*.json`, `dist/piano.*.json`, chỉ tải khi mở thư viện / đàn. three.js (Rubik 3D) tải lúc rảnh hoặc khi mở Rubik 3D.

## v78 · Nét 2K + lớp hiệu ứng GPU (PixiJS)

- `js/ext/v78h-hd.js`: trần độ nét bản đồ Cao = "2K" (≤ 2560×1440 điểm ảnh, tối đa 3×), Vừa = 2×. v26 vẫn tự hạ 3 → 2.5 → 2 → 1.5 → 1.25 → 1 khi FPS < 50 và nâng lại khi mượt.
- `js/ext/v78g-gpu.js`: canvas WebGL trong suốt trên `#world`, vẽ bằng PixiJS 8: mưa/tuyết/lá/gió, lấp lánh mặt biển, tia nắng sớm, nắng vàng chiều, đom đóm ban đêm.
  PixiJS (`js/vendor/pixi-8.23.0.min.js`, MIT, dự phòng jsDelivr) chỉ tải lúc rảnh khi đồ hoạ ≥ Vừa. Không có WebGL hoặc lỗi → tự tắt, quay về Canvas 2D.
  Bật/tắt: Cài đặt › Đồ hoạ › "Hiệu ứng GPU (PixiJS)".
