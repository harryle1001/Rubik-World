# 🚲 Nâng cấp xe đạp: chạy như thật (nhánh `claude/up-bike`, 02/12/2026)

## Đã làm
| Hạng mục | Cách làm | File |
|---|---|---|
| Vận tốc theo đầu xe | Xe chỉ chạy theo hướng bánh trước, không trượt ngang; joystick lệch thì xe vào cua dần | `player.js` (nhánh `V.bike`) |
| Quán tính · phanh | Thả ga: xe lăn tiếp (cản 0,1/s + ma sát lăn 0,3 m/s²). Phanh: **Space** · nút **🛑 Phanh** (điện thoại) · kéo ngược joystick | `player.js`, `vehicles.js`, `ocean.html` |
| Dốc có lực | Đo độ cao dưới **2 trục bánh** → độ dốc. Lên dốc: tốc độ tối đa ÷(1+3,2·dốc), trọng lực kéo lùi (chân gánh ½). Xuống dốc: thả ga vẫn lăn nhanh dần (g·sinα), tối đa φ × tốc độ đạp | `vehicles.js` |
| Bám địa hình | Xe chúc/ngóc theo mặt đường (−atan dốc) + chúi đầu khi phanh/va; xoay theo thứ tự `YXZ` (trục của xe) | `vehicles.js` |
| Nghiêng cua | tan θ = v·ω/g (≤ 0,5 rad); nhanh thì cua rộng (tốc độ quay ≤ ~4,2/v) | `vehicles.js` |
| Ghi đông | Góc lái Ackermann δ = atan(L·ω/v), bánh trước xoay theo | `vehicles.js` |
| Bánh xe · bàn đạp | Bánh quay đúng quãng đường thật (vướng vật thì bánh đứng); nhịp đạp theo bánh dẫn + líp; líp tự do: thả ga/phanh/xuống dốc nhanh thì ngừng đạp; fixie/1 bánh/penny luôn đạp | `vehicles.js` |
| Va chạm | Đang nhanh mà tốc độ sụt > 60 % (cây, tường, cột) → nảy lùi nhẹ, khựng 0,5 s, chúi đầu, rung máy, nhắc 💥. Mép nước: dừng + lùi + nhắc 🌊 | `vehicles.js` |
| Tư thế | Ngồi yên, 2 tay IK nắm ghi đông (tự rướn thân nếu tay VRM ngắn), 2 chân IK bám bàn đạp; rướn tới khi tăng tốc; **đứng lên đạp** khi leo dốc (> 4°) + xe lắc theo nhịp; **dừng hẳn: chân trái chống đất**, xe nghiêng trái | `ride-pose.js`, `vehicles.js` |
| Lên/xuống xe | Bước tới bên trái, vắt chân qua yên ≈ 0,45 s; xuống ≈ 0,36 s, người bước sang trái, xe đứng tại chỗ | `vehicles.js` |
| Chân chống | Xe đỗ: chân chống dựng, xe nghiêng trái 6°; đang đạp: gập dọc khung (NPC luôn gập) | `bikes.js` |
| Chuông · camera | 🔔 R / nút chuông (có sẵn); camera lùi xa dần theo tốc độ (≤ φ m), mượt | `vehicles.js` |
| Sửa lỗi kèm | `story/journal.js` ghi đè `V.speed` mỗi 0,5 s (làm tốc độ xe nhảy) → đổi sang hệ số `V.skill` nhân trong `player.js` | `journal.js`, `player.js` |

## Kiểm thử — `node tools/bike-test.mjs docs/shots/bike [--size=desk|port|land]`
Tự tìm chỗ thử trên bản đồ (làn trống 70 m, bãi trống, dốc, cầu dài nhất, cây, tường, mép biển). Khi lái không vẽ (mô phỏng nhanh), bật vẽ lúc chụp.

| Ca | Máy tính | Dọc 390×844 | Ngang 844×390 | Số đo (máy tính) |
|---|---|---|---|---|
| Đường bằng | ✅ | ✅ | ✅ | 12,7 m/s · bánh lăn 19,57 m = quãng 19,57 m · đạp 1,48 vòng/s |
| Quán tính + phanh | ✅ | ✅ | ✅ | thả ga 17,0→16,2 m/s sau 0,5 s · phanh từ 17 m/s dừng sau 4,0 m / 1,2 s · chống chân ✓ |
| Dốc (23 %) | ✅ | ✅ | ✅ | bằng 11,8 → lên 7,5 m/s (đứng đạp) · xuống thả ga 14,9 m/s · lệch chúc xe/dốc 0,04 rad |
| Cầu 34,5 m (trên nước) | ✅ | ✅ | ✅ | 366/366 khung trên mặt cầu, không rơi |
| Đường cong | ✅ | ✅ | ✅ | nghiêng 0,45 rad, ghi đông 0,6 rad, cùng phía |
| Va cây / tường | ✅ | ✅ | ✅ | nảy lùi, dừng cách vật 0,35 m, không xuyên |
| Mép biển | ✅ | ✅ | ✅ | 0 khung dưới nước, dừng cách nước 0,25 m, nhắc 🌊 |
| Lên/xuống + chân chống + 🔔 | ✅ | ✅ | ✅ | hoạt ảnh lên/xuống, chân chống 0 rad (dựng), nghiêng −0,11 |
| Điện thoại (joystick + 🛑 + 🔔) | – | ✅ | ✅ | 11,8 m/s, nút không chồng/tràn |
| Tư thế VRM cận cảnh | ✅ | ✅ | ✅ | cổ tay–ghi đông 0,06–0,12 m (lòng bàn tay), chân–bàn đạp 0,08 m |

`tools/full-playtest.mjs --only=bike`: ✅ máy tính · ✅ dọc · ✅ ngang (sau khi ghép nhánh chính). Ca bike chờ hoạt ảnh lên/xuống xe xong (≤ 4 s) và bấm qua thoại tự bật.

Ảnh: `docs/shots/bike/` — `desk-pose-*` (cận cảnh), `desk-slope-up-stand`, `desk-stop-foot-down`, `desk-mount-*`, `desk-parked-kickstand`, `desk-curve`, `desk-tree-hit`, `desk-water-edge`, `port/land-touch-ride`…

## Còn lại / gợi ý
- Tốc độ xe giữ như cũ (12,8 m/s ≈ 46 km/h, theo nhịp game); muốn "thật" hơn có thể hạ `mode.speed` trong `bikes.js`.
- Máy ảo SwiftShader mô phỏng chậm; số ms/khung chỉ đúng trên máy có GPU thật.
- Xe 3 bánh (xích lô, rickshaw, velomobile) và xe 1 bánh không nghiêng, không chân chống (đúng thực tế).
