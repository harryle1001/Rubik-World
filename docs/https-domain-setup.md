# Hướng dẫn HTTPS cho máy chủ chung và trỏ tên miền (Trường Rubik 3D)

Tài liệu này mô tả cách bật HTTPS qua reverse proxy **Caddy** cho máy chủ Trường Rubik 3D (`server/index.js` chạy HTTP nội bộ trên `127.0.0.1:3210`) và các bước để người dùng tự trỏ tên miền thật.

> **Lưu ý quan trọng:** Hệ thống chỉ chuẩn bị sẵn cấu hình, chứng chỉ thử cục bộ và hướng dẫn. **KHÔNG** tự ý thay đổi DNS, đăng nhập nhà cung cấp tên miền hay tài khoản thật.

---

## 1. Kiến trúc chạy HTTPS

```
Trình duyệt / App Android (HTTPS + WSS)
        │  443 (sản phẩm) hoặc 8443 (thử cục bộ)
        ▼
  Caddy Reverse Proxy (E:\apps\caddy\caddy.exe)
        │  HTTP nội bộ 127.0.0.1:3210 + header X-Forwarded-Proto: https
        ▼
  Node.js Server (server/index.js) ──► Postgres local (127.0.0.1:5432, E:\apps\postgres-data)
```

Server Express đã bật `app.set('trust proxy', 1)`, nên khi đứng sau Caddy sẽ nhận đúng IP người dùng và biết kết nối là HTTPS (`req.secure === true`) để `FORCE_HTTPS=1` và Socket.IO WebSocket (`wss://`) hoạt động bình thường.

---

## 2. Chạy thử HTTPS cục bộ (đã cấu hình sẵn)

1. Sinh chứng chỉ TLS tự ký (SAN: `localhost`, `127.0.0.1`, `::1`) lưu ở `E:\apps\rubik-server-data\certs\`:
   ```powershell
   powershell -File scripts/https/generate-local-cert.ps1
   ```
2. Khởi động Postgres và máy chủ Node (cổng `3210`), rồi bật Caddy proxy với `deploy/Caddyfile.local`:
   ```powershell
   powershell -File scripts/start-server.ps1 -ForceHttps
   powershell -File scripts/https/start-https-proxy.ps1
   ```
   *(Mặc định `scripts/start-server.ps1` chạy HTTP thuần `FORCE_HTTPS=0` để mở trực tiếp `http://localhost:3210`; chỉ truyền `-ForceHttps` khi đứng sau Caddy.)*
3. Mở `https://localhost:8443/api/health` hoặc `https://localhost:8443/ocean.html`.
   *(Vì là chứng chỉ tự ký thử cục bộ, trình duyệt sẽ cảnh báo bảo mật khi chưa cài chứng chỉ vào Trusted Root; dùng `curl.exe -k` hoặc chấp nhận tạm khi test nội bộ).*

---

## 3. Các bước người dùng cần tự làm để mở tên miền thật (HTTPS Let's Encrypt)

Khi muốn cho cả trường truy cập qua tên miền thật (ví dụ `game.truongrubik.vn`):

### Bước A — Chọn tên miền và trỏ DNS (tại nơi mua tên miền / Cloudflare)
1. Lấy IP tĩnh công cộng (IPv4) của máy chủ hoặc VPS chạy game.
2. Thêm bản ghi DNS:
   - **Loại:** `A`
   - **Name / Host:** `game` (nếu tên miền gốc là `truongrubik.vn` → `game.truongrubik.vn`) hoặc `@`
   - **Value / Target:** `<IPv4 công cộng của máy chủ>`
   - **Proxy / TTL:** nếu dùng Cloudflare thì có thể bật *DNS only* (mây xám) để Caddy tự xin chứng chỉ Let's Encrypt, hoặc bật *Proxied* (mây cam, SSL mode **Full (strict)**).
3. Kiểm tra phân giải DNS đã nhận IP mới trước khi xin chứng chỉ:
   ```powershell
   Resolve-DnsName game.truongrubik.vn -Type A
   ```

### Bước B — Mở cổng mạng (Firewall / Router)
- Nếu chạy trên VPS: mở cổng TCP **80** (ACME HTTP-01 + tự chuyển hướng HTTP→HTTPS) và TCP **443** (HTTPS/WSS).
- Nếu chạy trên máy Windows tại trường/nhà sau router:
  - **Cách 1 (Port Forwarding):** chuyển tiếp cổng WAN `80` và `443` trên router về IP LAN của máy chủ Windows, và mở Inbound Rule cho `caddy.exe` trong Windows Defender Firewall.
  - **Cách 2 (Không cần mở cổng router — khuyên dùng nếu mạng sau NAT):** dùng **Cloudflare Tunnel (`cloudflared`)** trỏ thẳng về `http://127.0.0.1:3210` (Cloudflare cấp HTTPS công cộng tự động, không lộ IP nhà).

### Bước C — Cập nhật biến môi trường và chạy `deploy/Caddyfile.prod`
1. Đặt các biến môi trường cho server Node (`E:\apps\rubik-server-data\server.env` hoặc môi trường hệ thống):
   ```env
   PORT=3210
   PUBLIC_ORIGIN=https://game.truongrubik.vn
   PUBLIC_URL=https://game.truongrubik.vn
   FORCE_HTTPS=1
   DATABASE_URL=postgresql://rubik:<mat-khau>@127.0.0.1:5432/rubik
   ```
2. Đặt biến cho Caddy và khởi chạy với `deploy/Caddyfile.prod`:
   ```powershell
   $env:RUBIK_DOMAIN = "game.truongrubik.vn"
   $env:RUBIK_ACME_EMAIL = "admin@truongrubik.vn"
   powershell -File scripts/https/start-https-proxy.ps1 -Config deploy\Caddyfile.prod
   ```
3. Kiểm tra `https://game.truongrubik.vn/api/health` trả về `{"ok":true,"db":"postgres",...}` và ổ khoá HTTPS hợp lệ.

### Bước D — Cập nhật địa chỉ server khi build app Android
Khi đã có tên miền thật, build lại app (bắt buộc truyền `-IslandServer` HTTPS công cộng cho bản release):
```powershell
powershell -File scripts/android/build-aab.ps1 -IslandServer "https://game.truongrubik.vn" -OutDir "E:\apps\rubik-server-data\android-builds"
```

## 4. Kiểm thử bản Android debug

- AAB không cài trực tiếp. Dùng bundletool `build-apks --bundle=app-debug.aab --output=debug.apks` với khóa debug, rồi `install-apks --apks=debug.apks` trên thiết bị kết nối.
- `10.0.2.2` chỉ dành cho Android Emulator. Để thử TLS cần CA thử trong kho chứng chỉ người dùng và chứng chỉ máy chủ có SAN `10.0.2.2` do CA đó ký; cấu hình debug cho phép tin CA người dùng. Không cài khóa riêng.
- Để tạo CA thử và chứng chỉ máy chủ riêng, chạy `powershell -File scripts/https/generate-debug-ca.ps1 -OutDir <thư-mục-trống>`. Cấu hình Caddy dùng `localhost.crt` và `localhost.key` trong thư mục đó; cài **chỉ** `debug-ca.crt` vào kho CA người dùng của emulator. Giữ kín các file `.key`; không dùng CA thử cho bản release.
- `generate-local-cert.ps1` vẫn tạo chứng chỉ tự ký `CA:FALSE`. Việc tạo CA thử chưa thay thế kiểm tra TLS/WSS thực tế trên emulator. Bản release phải dùng chứng chỉ công cộng hợp lệ.
