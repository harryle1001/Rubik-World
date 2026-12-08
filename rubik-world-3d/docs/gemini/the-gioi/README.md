# Concept Thế Giới & Môi Trường (`the-gioi`) — Phiên B

Dùng cho: `client/js/island/sky.js`, `client/js/island/terrain.js`, `client/js/island/paint/meadow.js`, `client/js/island/zone-north.js`, `client/js/island/zone-extra.js`, `client/js/island/zone-zen.js`, `client/js/island/ocean-water.js`.

| Ảnh | Dùng cho phần nào | Chi tiết bắt buộc phải dựng |
|---|---|---|
| `01-toan-canh-dao.jpg` | Toàn đảo khi bay cao / nhìn xa (`sky.js`, `config.js`) | • Mở rộng `fogNear` khi camera ở độ cao > 25 m để toàn đảo hiện rõ nét trong nắng sáng, không bị trắng xoá sương mù.<br>• Ranh giới 8 tia đường, vòng nhà ở 13 lô, các khu chức năng và Học viện Pha Lê ngoài khơi hoà mềm vào địa hình. |
| `02-bai-bien.jpg` | Bờ biển & Resort Biển Xanh (`zone-extra.js`, `terrain.js`) | • Chuyển tiếp mềm 4 dải: sóng bọt trắng → `sandWet` `#e8c391` → `sand` `#f3d6a8` → cỏ lau `meadow` → dừa/cỏ xanh.<br>• Bungalow thấp tầng mái ngói/lá có hiên gỗ (giảm mảng trống cỏ trơn và bỏ khối kính cao tầng khô cứng), cầu gỗ có đèn lồng, thuyền buồm neo tự nhiên. |
| `03-rung-thong.jpg` | Đồi thông Đà Lạt & Rừng Thiên Định/Thiền | • Thay thế tán nón/đa giác thô bằng tán thông xếp tầng nhiều nhánh và cây lá đỏ/vàng kiểu vẽ tay (tấm lá alpha/cụm tán mềm).<br>• Đường mòn đất nện + đá bước, dương xỉ, hoa dại, cột mốc gỗ thống nhất. |
| `04-suoi-ho.jpg` | Hồ cá Koi, suối & hồ sen (`zone-north.js`, `zone-zen.js`) | • Dùng shader nước gợn nhẹ phản chiếu trời (thay mặt xanh nhựa phẳng), thấy cá Koi bơi bên dưới.<br>• Bờ hồ xếp đá cuội tròn + lau sậy + hoa súng hoà mượt vào cỏ (bỏ mép bê tông cắt cứng).<br>• Lều trại đặt lùi lên bãi cỏ phẳng cách bờ hồ ≥ 2 m (không đâm xuyên viền hồ). |
| `05-bau-troi-hoang-hon-dem.png` | Bầu trời hoàng hôn (`17:40`) & đêm (`22:00`) (`sky.js`) | • Mây tích 3 tầng bồng bềnh (đỉnh sáng đào/vàng, đáy tím dịu), không xếp hàng dẹt đều.<br>• Ban đêm: sao tròn nhỏ mịn (bỏ ô vuông `floor(d*240)`), trăng có quầng lam mềm, núi xa silhouette 2 lớp và cửa sổ nhà dưới đất phát sáng vàng ấm `#ffd98a`. |

## Ảnh tham khảo bổ sung (từ phiên B, 04/12/2026)
- `concept-dao-hoang-hon.jpg` — toàn đảo lúc 17h30: tham khảo tầm nhìn rộng, mây tích nhiều tầng, chuyển tiếp nước → cát → cỏ → rừng, hồ có lau sậy.
