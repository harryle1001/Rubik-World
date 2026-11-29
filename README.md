# Trường Rubik của Hà Quân

Repo gồm hai thư mục game, tách riêng hoàn toàn:

| Thư mục | Nội dung |
|---|---|
| `rubik-school-2d/` | **Game chính: Rubik School 2D** (pixel, chạy trên trình duyệt). Mở `rubik-school-2d/index.html`. Đóng gói: `cd rubik-school-2d/tools/build && node build.js`. |
| `rubik-school-2d/ban-online-phaser-cu/` | Bản 2D nhiều người chơi đời đầu (Node.js + Express + Socket.io + Phaser), giữ để tham khảo. Chạy: `cd rubik-school-2d/ban-online-phaser-cu && npm install && npm start`. |
| `rubik-school-3d/` | Các bản 3D: `school-3d-open/` (3D Thế Giới Mở), `school-3d-world/` (3D World v2), `school-3d/` (3D đảo tròn). |

- Bản web 2D chạy trên GitHub Pages từ repo **RubikSchool2D** (bản sao của `rubik-school-2d/` kèm phần kết nối Firebase).
- Bản 2D trên Claude: https://claude.ai/artifact/BCQWbhwEeZWHN6VFxRGgvx
- Xem thêm `VERSIONS.md` và quy tắc thiết kế trong `CLAUDE.md`.
