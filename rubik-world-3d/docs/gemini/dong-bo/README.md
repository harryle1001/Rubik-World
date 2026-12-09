# Concept Đồng Bộ Vật Phẩm & Chất Liệu (`dong-bo`) — Phiên E

Dùng cho: `client/js/island/economy/`, `client/js/island/sample/palette.js`, `client/js/island/style.js`, `client/js/island/post.js`, `client/js/island/perf.js`, `client/js/island/hud-bar.js`.

| Ảnh | Dùng cho phần nào | Chi tiết bắt buộc phải dựng |
|---|---|---|
| `01-bang-vat-pham.png` | Đồ nhặt ngoài thế giới, vật phẩm trong cặp, quà & trang phục (`economy/catalog.js`) | • Đồng bộ 100% phong cách toon 4 bậc + viền mực `#3d2b3f` + hướng sáng trên-trái cho toàn bộ vật phẩm (vỏ sò, ốc xà cừ, ngọc trai, pha lê, hồng ngọc, hổ phách, nấm, hoa, lá thuốc, lông chim, khúc gỗ, đá cuội, sách cổ, cuộn giấy, bản đồ, chìa khoá, ba lô, áo choàng, mũ chóp, chổi bay, hộp quà).<br>• Tăng độ sắc nét cho mô hình 3D vật phẩm nhặt và icon trong túi đồ, không dùng biểu tượng lệch nét hoặc quá sơ sài. |
| `02-bang-mau-vat-lieu.png` | Chuẩn vật liệu & đồng bộ toàn đảo (`palette.js`, `standard.js`, `post.js`) | • Chuẩn bề mặt 8 nhóm chất liệu (tường kem cọ vẽ tay, đá lát mạch dịu, ngói ống đất nung, gỗ sồi vân nhẹ, cửa chớp xanh, đồng thau ánh nhẹ, cỏ lá vẽ tay, cát gợn) + 6 khối màu Rubik.<br>• Mọi vật liệu tuân theo quy tắc **không rằn rằn**: mipmap + anisotropy, vân chi tiết mờ dần theo khoảng cách 13 → 34 m, không đặt viền `BackSide` lên các bậc mỏng/nan nhỏ, và gom draw call toàn khu trung tâm xuống ≤ 150. |
