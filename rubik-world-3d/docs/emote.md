# 😊 Cử chỉ & hành động nhân vật (claude/up-emote)

## Chơi thế nào
- **Nút 😊** góc trái dưới (cạnh joystick) hoặc **phím G** → mở vòng cử chỉ **21 ô** (số Fibonacci) xếp theo **xoắn ốc hoa hướng dương**: ô thứ n ở góc n·137,5° (= 360°/φ²), bán kính c·√n. Máy tính: phím 1–9 chọn nhanh, G/Esc đóng.
- Cử chỉ 1 lần (vẫy tay, cúi chào…) tự hết; cử chỉ giữ (nhảy, ngồi, nằm, đọc sách…) **giữ tới khi đi** — đẩy joystick / WASD / nhảy là dừng ngay, chuyển mượt sang đi (crossfade 0,25 s).
- **Nút ✋** gợi ý theo chỗ đứng: 🥕 *Cho bạn thú ăn* (gần thú < 2,6 m), 💧 *Tưới cây* (gần hoa/cây kit < 1,9 m) — ưu tiên thấp nhất, không che nút khác. Bấm ✋ ở cửa 🚪 → động tác mở cửa; ở cửa nhà trong thị trấn → gõ cửa 3 tiếng; nhặt ✨/🪙 → cúi nhặt.
- **Idle sống động**: đứng yên 8 s → vươn vai / chỉnh tóc / nhìn quanh / đổi chân, lần sau cách 13–21 s (Fibonacci). Không gửi lên mạng.

## Danh sách
| Vòng (21) | Nguồn hoạt ảnh |
|---|---|
| 👋 Vẫy tay · 🙇 Cúi chào · 🎉 Ăn mừng · 🤸 Nhảy vui · 📖 Đọc sách (có sách) · 🪄 Vung đũa phép (có đũa + tia vàng) | `vrm-emotes.js` của claude/up-char (dùng chung, không làm lại) |
| 💃 Nhảy Sóng Biển · 🪑 Ngồi ghế · 🌌 Nằm ngắm sao · 🌅 Tựa lan can · 😤 Giận dỗi (khoanh tay) | Quaternius UAL (CC0) retarget |
| 👏 Vỗ tay · 👍 Tuyệt! · 🕺 Nhảy Sóng Lúa · 🎶 Nhảy Rubik Xoay · 👉 Chỉ tay (duỗi ngón trỏ) · 🤔 Suy nghĩ · 🥱 Ngáp · 🤳 Tự sướng (điện thoại + chớp flash) · 😢 Buồn | dựng bằng code (`vrm-emote.js`, xoay xương chuẩn hoá VRM, có ngón tay) |
| 🧘 Ngồi bệt | KayKit (có sẵn) |

Ngoài vòng: ✊ gõ cửa, 🚪 mở cửa (UAL Interact), ✨ nhặt đồ, 🥕 cho thú ăn (UAL Farm_PlantSeed), 💧 tưới cây (UAL Farm_Watering + bình tưới + giọt nước), 🙆 đồng ý (UAL Yes), 🙅 lắc đầu (UAL Idle_No), 4 động tác idle.

Biểu cảm mặt qua `hero.feel()` (claude/up-char): vui (👍, nhảy, ăn mừng, tự sướng), buồn (😢), giận nhẹ (😤), thư thái (🤔, 🌌), **ngáp** (thêm `yawn` = há miệng + thư thái).

## Ngồi ghế/băng đá gần nhất
Quét cảnh khi cần (≤ 1 lần/8 s): InstancedMesh `kit-prop_bench|sport_bench|school_chair|furn_chair*|furn_stool|furn_armchair` + mesh tên bench/chair/seat. Ghế gần nhất < 3,4 m → tia từ trên xuống lấy **mặt ghế**, đứng trước ghế 0,62 m (ngoài vật cản va chạm), quay lưng vào ghế; hình nhân vật lệch `player.emoOff` (đo từ clip UAL Sitting: hông ngồi so với đứng) để hông đặt đúng mặt ghế. Không có ghế → nhắc + ngồi bệt.

## Online
`emo` chỉ gửi **số thứ tự** (−1 = dừng); máy chủ (`server/online.js`) bỏ gói < 450 ms và ngoài 0..63, chỉ gửi cho người nhìn thấy mình. Bên nhận chơi cùng cử chỉ (VRM) hoặc clip gần nghĩa + bong bóng biểu tượng (chibi); bạn đi tiếp → tự hết (`net.js`).

## Tài nguyên
- `client/assets/models/ual-emotes.glb` — 19 clip + 25 xương rút từ **Quaternius Universal Animation Library 1 & 2 (CC0)** bằng `tools/ual-strip.mjs` (bỏ mesh, ngón tay; góc xoay int16): **285 KB, 140 KB nén gzip**, chỉ tải khi nhân vật VRM đã vào game. Ghi nguồn: `client/assets/CREDITS.txt`.
- Retarget (`vrm/vrm-emote.js`): q_vrm = R_cha(nghỉ) · q · R_xương(nghỉ)⁻¹ — tư thế nghỉ UAL là T-pose mặt +Z như VRM 1.0; VRM 0.x đảo x, z. Hông: vị trí thế giới × (cao hông VRM / cao hông UAL).
- Clip dựng bằng code luôn có đủ xương của Idle (xương không nêu giữ dáng Idle) → khi Idle mờ hẳn không bật về T-pose.

## Kiểm thử
| Lệnh | Kết quả |
|---|---|
| `node tools/emote-test.mjs docs/shots/emote` (trang `/emote-lab.html`) | 32/32 cử chỉ chụp được, không lỗi — ảnh `docs/shots/emote/<id>.png` |
| `node tools/emote-game-test.mjs docs/shots/emote [--desktop]` (game thật, 2 người) | điện thoại 10/11, máy tính 12/12 — bảng dưới |

| Ca | Điện thoại 390×844 | Máy tính 1280×800 |
|---|---|---|
| Nhân vật VRM nạp, có 32 clip cử chỉ | ĐẠT | ĐẠT |
| Nút 😊 hiện (ẩn khi đoạn phim/bảng mở) | ĐẠT | ĐẠT |
| Vòng 21 ô nằm trọn màn hình, ô ≥ 40 px | ĐẠT (46 px) | ĐẠT (58 px) |
| Chạm 👋 → vẫy tay, vòng tự đóng | ĐẠT | ĐẠT |
| Nhảy giữ tới khi đi; đi là dừng ngay, chuyển sang bước đi | ĐẠT | ĐẠT |
| Phím G mở vòng, phím 3 → vỗ tay | — | ĐẠT |
| Ngồi băng ghế gần nhất (kit-prop_bench) — ảnh `game-sit-chair.png` | ĐẠT | ĐẠT |
| Đi → đứng dậy, bỏ lệch ngồi | ĐẠT | ĐẠT |
| Không có ghế → nhắc + ngồi bệt | ĐẠT | ĐẠT |
| Đứng yên 8 s → tự đổi tư thế | chưa thấy trong 45 s* | ĐẠT (nhìn quanh) |
| Online: người B thấy cử chỉ của A | ĐẠT | ĐẠT |
| Máy chủ chặn gửi dồn (20 gói → 2) | ĐẠT | ĐẠT |

\* Máy ảo không GPU (SwiftShader) chạy thời gian game ~⅓ đồng hồ thật, cộng Coach Ru đứng cạnh hay chào (động tác chen vào → tạm ngừng đếm) nên 8 s game chưa tới trong 45 s thật; bản máy tính cùng mã đạt. Ảnh trong game: `docs/shots/emote/game-*.png` (điện thoại), `game-*-desk.png` (máy tính).

## Chơi thử toàn bộ sau khi ghép nhánh chính
`node tools/full-playtest.mjs --size=port` trên bản đã ghép (claude/up-emote = nhánh chính + cử chỉ): **25/29**, 1754 s. Mini game 35 game 0 lỗi; rà giao diện cuối (nút chồng/tràn/cắt/nhỏ) sạch — nút 😊 không đè nút nào.
Đỏ: `house`, `class`, `destiny`, `lighthouse` — chạy đối chứng cùng 4 ca trên nhánh chính **chưa có cử chỉ** (90b3939): cũng đỏ cả 4 → lỗi có sẵn, không do cử chỉ.

## Đã sửa trong lúc kiểm tra
- Clip dựng bằng code thiếu xương Idle → tay bật T-pose khi Idle mờ hết → thêm track giữ dáng Idle cho mọi xương.
- Dấu xoắn tay phải (soi gương) sai → bỏ nhân dấu ở trục xoắn.
- Sách lệch khỏi tay / nghiêng ra ngoài → (về sau dùng sách của up-char).
- Phím G trùng với “ngắm trời” (skyshow.js) → G mở vòng cử chỉ; ô 🌌 *Nằm ngắm sao* gọi đúng chế độ ngắm trời có sẵn (nằm ngửa, camera ngửa, sao băng, ước điều); nút ⭐ giữ nguyên.
- Idle bị khoá vĩnh viễn bởi `oneShot` cũ đã hết hạn của hệ khác → chỉ tính khi còn hạn; hệ khác chen động tác thì tạm ngừng đếm.
- Ngồi ghế đặt trên bục: lấy mặt đất thật chỗ đứng (terrain + groundExtra) thay vì gốc model ghế.
- `living.js` gọi `emote('pick')` (không có clip) → `pickup`.
- Chờ nạp clip lần đầu có thể lặp vô hạn nếu tải lỗi → chỉ thử lại 1 lần, rồi dùng clip KayKit gần nghĩa.

## Phối hợp
Đã ghép `claude/elegant-archimedes-mdknl3` (có claude/up-char): bỏ 3 cử chỉ tự làm trùng (vẫy tay, cúi chào, đọc sách) để dùng `Wave/Bow/Read/Cast/Celebrate/Joy_Jump` + `feel()` của họ; chỉ thêm 1 dòng `yawn` vào bảng biểu cảm `vrm-hero.js`.
