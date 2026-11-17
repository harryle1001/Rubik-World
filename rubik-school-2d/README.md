# HA QUAN RUBIK SCHOOL 2D

Thế giới trường học Rubik 2D cho học sinh: vừa học vừa chơi.

- `index.html` — trang game
- `so-do-the-gioi.html` — sơ đồ quy hoạch thế giới tròn
- `js/` — code game (nạp theo thứ tự trong `index.html`), `js/fb-bridge.js` nối Firebase khi chạy ngoài claude.ai
- `css/`, `assets/` — giao diện và âm thanh
- `firestore.rules` — luật bảo mật Firestore (dán vào Firebase Console → Firestore → Rules)

## Đưa lên Netlify
Kết nối repo này trên app.netlify.com, để trống Build command, Publish directory là `.` (đã có trong `netlify.toml`).

## Bảng chủ game
`/admin.html`: đăng nhập Google bằng email chủ game để tặng tiền, đặt level cho từng người hoặc cả trường.
Trong `firestore.rules`, thay `EMAIL_CHU_GAME` bằng email chủ game trước khi dán vào Firebase Console.
