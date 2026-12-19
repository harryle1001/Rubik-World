# OpenCode: hàng việc + bot quản lý (bản cho VPS)

Bản sao có tham số hoá từ SEVERLAB (`scripts/opencode-*.mjs`). Không chứa khoá; mọi giá trị cấu hình ở `.env.mau`.

| File | Việc |
|---|---|
| `opencode-lam.mjs` | Daemon nhận việc `giao_cho: opencode` (tối đa 3 cùng lúc), model khoá `xah/levuphong2909/deepseek-v4.1-flash-1214`, hết số dư thì nghỉ 1 giờ và báo ngay. |
| `opencode-bao-cao.mjs` | Bot quản lý: kiểm việc, tự giao lại tới 4 vòng, ghi `TRANG-THAI.md`, báo sáng 8h VN, báo Telegram khi đổi/kẹt. Chạy mỗi 10 phút. |
| `opencode-tele.mjs` | Nghe Telegram: `/ketnoi <mã>` (ghép một lần), `/viec <mô tả>`, `/trangthai`. Chỉ nhận từ chat đã ghép. |
| `telegram.mjs` | Gửi Telegram (đọc token từ môi trường). |

Chạy: `set -a; . ./.env; set +a; node opencode-lam.mjs` (và `opencode-tele.mjs`; `opencode-bao-cao.mjs` qua cron 10 phút).
Phụ thuộc ngoài repo: cây `antigravity-viec/` (giao.mjs, viec/, ket-qua/) và opencode CLI đã đăng nhập; cổng chấm `cong-cham.mjs` tuỳ chọn (không có thì bỏ qua).
Không nạp tiền, không đăng nhập thay, không tự đổi model.
