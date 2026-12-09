# HA QUAN RUBIK SCHOOL 2D

Thế giới trường học Rubik 2D cho học sinh: vừa học vừa chơi.

- `index.html` — trang game
- `so-do-the-gioi.html` — sơ đồ quy hoạch thế giới tròn
- `js/` — code game (nạp theo thứ tự trong `index.html`), `js/fb-bridge.js` nối Firebase khi chạy ngoài claude.ai
- `css/`, `assets/` — giao diện và âm thanh
- `firestore.rules` — luật bảo mật Firestore (dán vào Firebase Console → Firestore → Rules)

## Đưa lên Netlify
Trang chạy trên GitHub Pages: https://harryle1001.github.io/rubik/ (Settings → Pages → Deploy from a branch → `main` / `(root)`). File `.nojekyll` giúp GitHub phục vụ đúng mọi file. Mỗi lần push lên `main`, trang tự cập nhật sau 1–2 phút.

## Bảng chủ game
`/admin.html`: đăng nhập Google bằng email chủ game để tặng tiền, đặt level cho từng người hoặc cả trường.
`firestore.rules` đã có email chủ game, dán nguyên file vào Firebase Console → Firestore → Rules.

## v78h · Nét 2K trên điện thoại

- `js/ext/v78h-hd.js`: trần độ nét bản đồ Cao = "2K" (≤ 2560×1440 điểm ảnh, tối đa 3×), Vừa = 2×. v26 vẫn tự hạ 3 → 2.5 → 2 → 1.5 → 1.25 → 1 khi FPS < 50 và nâng lại khi mượt.
- Khi lớp GPU v78w đang bật (máy tính), giữ tối đa 2× vì v78w chép canvas sang GPU mỗi khung.
