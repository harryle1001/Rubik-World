# HA QUAN RUBIK SCHOOL 2D

Thế giới trường học Rubik 2D cho học sinh: vừa học vừa chơi.

- `index.html` — trang game
- `so-do-the-gioi.html` — sơ đồ quy hoạch thế giới tròn
- `js/` — code game (nạp theo thứ tự trong `index.html`), `js/fb-bridge.js` nối Firebase khi chạy ngoài claude.ai
- `css/`, `assets/` — giao diện và âm thanh
- `firestore.rules` — luật bảo mật Firestore (dán vào Firebase Console → Firestore → Rules)

## Đưa lên Netlify
Trang chạy trên GitHub Pages: https://harryle1001.github.io/RubikSchool2D/ (Settings → Pages → Deploy from a branch → `main` / `(root)`). File `.nojekyll` giúp GitHub phục vụ đúng mọi file. Mỗi lần push lên `main`, trang tự cập nhật sau 1–2 phút.

## Bảng chủ game
`/admin.html`: đăng nhập Google bằng email chủ game để tặng tiền, đặt level cho từng người hoặc cả trường.
`firestore.rules` đã có email chủ game, dán nguyên file vào Firebase Console → Firestore → Rules.
