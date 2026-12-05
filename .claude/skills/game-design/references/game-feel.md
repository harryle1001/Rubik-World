# Cảm giác chơi (Game Feel) — điều khiển, camera, "juice"

Swink chia cảm giác chơi thành 3 phần: **điều khiển thời gian thực**, **không gian mô phỏng** (va chạm, vật lý), **trau chuốt** (hiệu ứng làm hành động "có trọng lượng").

## 1. Điều khiển nhân vật
- **Độ trễ:** từ chạm → nhân vật bắt đầu phản ứng ≤ 100 ms (lý tưởng ≤ 50 ms). Không đợi hoạt ảnh xong mới di chuyển.
- **Gia tốc:** tăng tốc nhanh (đạt 80% tốc độ trong ~0,15–0,2 s), dừng nhanh hơn tăng (~0,1 s). Chậm → cảm giác "trôi"; tức thì → "robot".
- **Quay người:** xoay mượt theo hướng joystick (nội suy góc, ~0,1 s), không lật 180° tức thì.
- **Coyote time:** cho nhảy thêm ~0,1 s sau khi rời mép. **Jump buffer:** bấm nhảy sớm ~0,12 s trước khi chạm đất vẫn nhận.
- **Nhảy:** lên nhanh xuống nhanh hơn (trọng lực khi rơi ×φ); thả nút sớm → nhảy thấp.
- **Joystick điện thoại:** vùng chết 8–12%, đường cong phản hồi bậc 1,5–2 (giữa nhẹ để đi chậm chính xác), joystick nổi đặt nơi ngón chạm.
- **Trượt dọc tường** thay vì dính; **step offset** cho bậc ≤ 0,35 m; dốc ≤ ~45° đi được.
- **Hỗ trợ ngầm (assist):** ngắm/hút nhẹ về đích, nam châm nhặt đồ, tự leo mép thấp — người chơi thấy mình giỏi.

## 2. Camera (góc thứ 3)
- Theo sau bằng lò xo giảm chấn (critically damped), không cứng nhắc gắn chặt.
- Nhìn trước theo hướng di chuyển (look-ahead) ~1/φ² tầm nhìn.
- Tránh tường: dò tia camera → nhân vật, kéo camera vào mượt, trả ra chậm hơn (tránh giật).
- Khi chạy/bay nhanh: tăng FOV vài độ, lùi camera nhẹ → cảm giác tốc độ.
- Không xoay camera ngược ý người chơi; tự canh lại chậm khi người chơi không chạm.
- Trong nhà: camera gần hơn, thấp hơn; ngoài trời rộng: xa và cao hơn.

## 3. "Juice" — phản hồi làm hành động sướng
Mỗi sự kiện quan trọng nên có **3 kênh** trở lên:
| Kênh | Ví dụ |
|---|---|
| Hình | hạt (bụi chân, lấp lánh), co giãn (squash & stretch), nhấp nháy, vệt sáng |
| Chuyển động | rung camera nhỏ (0,05–0,15 m, ≤ 0,2 s), dừng khung (hit-stop 30–60 ms), giật lùi |
| Âm | tiếng ngắn có cao độ ngẫu nhiên ±5–10%, tiếng nền thay đổi theo khu |
| Chữ | "+5 🪙" bay lên, số đếm nhảy dần (không đổi tức thì) |
| Rung máy | `navigator.vibrate(10–20)` cho chạm đúng/nhặt đồ (tôn trọng cài đặt tắt) |

Nguyên tắc: sự kiện càng hiếm/quan trọng → phản hồi càng lớn. Đừng để mọi thứ đều nổ tung (mất tín hiệu).

## 4. Hoạt ảnh
- Trộn (blend) theo tốc độ: đứng → đi → chạy; chân không trượt.
- Dự đoán (anticipation) ngắn trước hành động lớn (nhún trước nhảy) — nhưng không làm trễ điều khiển.
- Chạm đất: nhún + bụi + tiếng theo vật liệu.
- Idle sống: thở, nhìn quanh, đổi tư thế sau vài giây.
- Nghiêng người khi rẽ, nghiêng xe khi vào cua.

## 5. Âm thanh
- Mỗi hành động của người chơi có tiếng. Tiếng bước theo mặt đất (cỏ, đá, gỗ, cát).
- Nhạc nền theo khu, chuyển mượt (crossfade 1–2 s).
- Âm UI riêng: đúng (sáng, đi lên), sai (nhẹ, không chói, không chế giễu trẻ).

## 6. Số tham chiếu cho dự án
- Đi bộ ~3,4 m/s, chạy ~5,5 m/s (tỉ lệ ≈ φ), xe đạp ~8,9 m/s.
- Toast/thông báo ≥ 3,4 s cho học sinh nhỏ; chữ ≥ 16 px trên điện thoại.
- Nút chạm ≥ 44 px (khuyến nghị 52–84 px cho nút chính).
