# Rubik-World — quy tắc làm việc cho Claude

## Cách làm tính năng lớn
1. **Lên kế hoạch trước (chế độ plan):** chia tính năng thành các bước nhỏ, ví dụ: địa hình → điều khiển nhân vật → load chunk → rải cây/NPC. Đưa kế hoạch cho chủ dự án duyệt rồi mới viết code hàng loạt.
2. **Greybox trước, làm đẹp sau:** dựng thử bằng khối cơ bản (hộp, cầu, trụ) để kiểm tra vật lý, tỷ lệ bản đồ và lối chơi; chỉ nạp model 3D và hiệu ứng khi khung đã chạy đúng.
3. **Mỗi tính năng một commit:** chạy thử (có ảnh chụp màn hình) rồi commit riêng. Không sửa lan sang file đang chạy ổn định nếu không cần. Sau mỗi tính năng lớn, chủ dự án có thể gõ `/clear` để làm mới ngữ cảnh: đọc lại file này và lịch sử git để nắm tiến độ.

## Tỷ lệ vàng (bắt buộc)
- Áp φ ≈ 1,618 (hằng PHI trong client/js/island/layout.js), dãy Fibonacci và π vào mọi thiết kế: kiến trúc, lô đất, khoảng cách, nhân vật, camera, HUD, cỡ chữ, hiệu ứng.

## Phong cách trả lời
- Tiếng Việt, ngắn gọn, đi thẳng vào việc; chỉ sửa đúng phần cần sửa.
- Game cho học sinh: ưu tiên chạy mượt trên điện thoại, nội dung học lồng vào lối chơi, phù hợp lứa tuổi.

## Bản đồ dự án
- `client/` đảo 3D (`ocean.html`, `js/island/`) — game duy nhất, mở ở `/`. Game 2D (`client/school/`, `world-2d.html`) chỉ lưu trữ, không liên kết.
- `client/js/island/story/` cốt truyện 8 chương "Khối Rubik Pha Lê" (data.js nội dung, index.js nhiệm vụ/dẫn đường/đoạn dẫn chuyện, journal.js cấp độ-kỹ năng-danh hiệu-📔 sổ tay, valley.js Thung lũng Rồng); `learn.js` ngân hàng câu hỏi chung + học thích ứng (mọi nơi hỏi câu đều qua đây).
- `client/js/island/sea/` thế giới đại dương: đội tàu thuyền theo tuyến (`fleet.js`), Làng chài Vịnh Én (`village.js`), ngư dân & câu cá (`folk.js`), lái buồm/ca nô/đi phà (`pilot.js`), cá heo – cá voi – sương – giông (`wild.js`); số liệu bố cục ở `site.js`.
- `client/js/island/economy/` ví 🪙 đồng vàng (kiếm khi chơi) · 💎 kim cương hồng (chỉ nạp qua cổng phụ huynh), 🎒 cặp sách 4 ngăn (B/I), 🛒 cửa hàng, ✨ nhặt đồ; `catalog.js` = giá dùng chung client + `server/economy.js` (máy chủ giữ số dư). Không lootbox.
- `client/js/island/lighthouse/` Hải đăng Mũi Sóng (đảo đá tây nam, tháp 34 m vào được, ông Bảy gác đèn): `plan.js` số đo + mặt đi, `build.js` dựng hình, `keeper.js` nhiệm vụ, `index.js` nối vào thế giới.
- `client/js/island/rooms/` nội thất vào được ("phòng trong túi" `core.js`: dựng sẵn khi gần cửa, chỉ vẽ khi ở trong) + nét kiến trúc Việt `vn.js` (mái ngói cong đầu đao, cột lim, sân gạch, hoành phi) cho hải đăng, làng chài, thuỷ cung, Rừng Thiền, đình Làng Cổ, hang Thiên Định, Tháp Xanh, đài thiên văn · kiểm thử: `node tools/arch-test.mjs <thư-mục> [--only=id] [--grey] [--before]` (docs/arch-coast.md).
- `client/js/island/hud-bar.js` dải HUD gọn 1 hàng trên cùng + viên 📜 nhiệm vụ (chạm mở chi tiết) + menu ☰; nút 📷 chụp nhanh (wild/naturalist.js) · kiểm tra bố cục: `node tools/hud-test.mjs docs/shots/hud-compact sau`.
- **Hậu kỳ (bắt buộc đọc khi đụng post.js/hiệu ứng):** `docs/hau-ky-dien-thoai.md` — điện thoại tối đa 1–2 lớp hậu kỳ, hiệu ứng mới nhét vào pass gộp; công thức ấm/lạnh, giờ vàng, mẹo patch()/sương, giao diện điện thoại, lỗi hay gặp · đo: `node tools/post-ab.mjs --out=<thư-mục>`.
- **Hiệu năng (bắt buộc đọc khi thêm nội dung):** `docs/perf/budget.md` ngân sách mỗi khu + API chống khựng `smooth.js` (`ctx.slice`/`ctx.idle`/`ctx.prewarm`/`ctx.zoneBusy`); đo khựng chuyển cảnh: `node tools/perf-smooth.mjs --json=<file>` (docs/perf/smooth.md).
- Đo CPU/bộ nhớ điện thoại (CPU 4×, 8 kịch bản + rò rỉ vào/ra): `node tools/perf-opt-cpu.mjs --out=<thư-mục> [--leak]` (docs/perf/opt-cpu.md). Dỡ khu/nhóm: dùng `freeAll(root)` (client/js/island/free.js); lưới/texture dùng chung đánh dấu `userData.shared`.
- **Chuẩn chung toàn thế giới** `docs/world-standard.md` + `client/js/island/standard.js` (MOD: tầng 3,4 m, cửa, cửa sổ, mái φ; màu = `PAL/mat` của `sample/palette.js`). Đồng bộ thế giới `unify.js` (điểm đến chung), biển chỉ đường `waymarks.js` (`ctx.waymarks.sign()`), cầu bộ hành/bậc đá `links.js` (`ctx.links.bridge()`), báo cáo `docs/world-unify.md` · bot đi bộ mọi cặp khu: `node tools/walk-bot.mjs --out=<thư-mục> --tag=<tên>` (ảnh `walk-map<tên>.png`), chụp kiểm kê `node tools/unify-shots.mjs`.
- `client/js/island/collide.js` lưới va chạm CHUNG cho mọi mesh tĩnh (tự quét, không cần đăng ký; vật mới tự chặn) · kiểm thử: `node tools/collide-test.mjs docs/shots/collide [--mobile]`; dò toàn đảo + trong nhà + cửa: thêm `--sweep` (docs/collide-test.md). Nhà/nội thất mới: cửa thông thuỷ ≥ 1,5 m, không kê đồ trong 1,6 m quanh ô cửa.
- **Cảm giác chơi** (`docs/gd-audit-feel.md`): số điều khiển ở đầu `player.js` (ACC/DEC/FALL/CUT/JOY_CURVE/FOV_KICK) · phản hồi thống nhất `juice.js` → `ctx.juice('pickup'|'correct'|'wrong'|'quest'|'unlock'|'levelup'|'land'|'bump', { pos, el, text, power })` (≥ 3 kênh, pool, sự kiện hiếm → to hơn; dùng thay cho tự gọi sfx+toast) · đo: `node tools/feel-audit.mjs --tag=<tên>` + `tools/feel-chart.mjs`, `tools/juice-test.mjs [--mobile]`, `tools/audio-feel-test.mjs`.
- Kiểm định game-design `docs/gd-audit-world.md`: mật độ điểm quan tâm `node tools/gd-density.mjs --grid=<walk-grid> [--greedy=K]`, 🗿 trạm khám phá + 🏮 đèn lồng dẫn lối `gd-world.js` (STATIONS), NPC nhớ người chơi + mục tiêu theo tiết `npc-memory.js`, chụp mini game `node tools/gd-mg-shot.mjs`.
- `client/js/island/emotes.js` 😊 vòng cử chỉ 21 ô (G) + ngồi ghế/tựa lan can/cho thú ăn/tưới cây/idle + đồng bộ 'emo'; clip: `vrm/vrm-emote.js` (UAL CC0 `models/ual-emotes.glb` + dựng code) & `vrm/vrm-emotes.js` (up-char) · thử: `/emote-lab.html`, `node tools/emote-test.mjs`, `node tools/emote-game-test.mjs` (docs/emote.md).
- NPC cử chỉ (gật/vẫy/khoát tay/cười/giảng bài): `people-model.js` GESTURES → `town-people.js` (nói chuyện, đáp cử chỉ người chơi qua `ctx.playerEmote`), `yard-life.js` (nhóm bạn, đuổi bắt, ăn trưa) · kiểm thử: `node tools/npc-qa.mjs --size=desk|port|land`; ca di chuyển tổng trong `tools/full-playtest.mjs` (`--only=slopes,bike-slope,bike-curve,swim,ledge,emotes,ferry`) — báo cáo `docs/move-qa.md`.
- `server/index.js` Express + Socket.io (namespace `/island` cho đảo 3D).
- 🚲 Xe đạp: `bikes.js` (20 kiểu, chân chống) · `vehicles.js` (dốc, bám 2 bánh, nghiêng cua, va chạm, lên/xuống) · `ride-pose.js` (IK tay/chân) · vật lý `player.js` nhánh `V.bike` · kiểm thử: `node tools/bike-test.mjs docs/shots/bike [--size=port|land]` (docs/bike-upgrade.md).
- 🧗 Kiểu di chuyển mới `client/js/island/traverse/`: leo mép 0,6–1,6 m, nhảy rào, lội/bơi sải, 🐾 rón rén (C), 🛝 trượt dốc, 🪜 thang (`T.addLadder`/`T.ladderAtEdge`), đứng trên phà/thuyền đang chạy (`deck.js`), nút điện thoại theo ngữ cảnh ≤ 2 · móc nối `player.js` (`TR.pre/act/pose/post`) · kiểm thử: `node tools/traverse-test.mjs docs/shots/traverse [--mobile]` (docs/traverse.md).
- `client/js/island/silver-board.js` 🏄 Ván bạc bay (phím U) · `mg/sport/board-race.js` đua ván 3 đường · kiểm thử: `node tools/board-test.mjs <thư-mục> [--mobile] [--track=coast|canyon|cloud]`.
- **Kế hoạch nâng cấp đồ hoạ toàn đảo** (GĐ 0–6, dây chuyền chuẩn hoá model CC0, nướng sáng Blender GĐ 1b): `docs/ke-hoach-nang-cap-do-hoa.md`.
- `client/assets/` model .glb, âm thanh; nguồn ghi trong `client/assets/CREDITS.txt` (chỉ dùng tài nguyên CC0).
- `.claude/skills/` skill dùng chung: `game-design` (quy trình thiết kế game: thấu kính, game feel, level/thế giới mở, cân bằng-kinh tế, game học tập, mẫu lập trình, chơi thử — đọc trước khi làm tính năng mới), `lowpoly-style`, `open-world-lowpoly` (giới hạn tam giác, instancing, fog, chunk).
- `docs/` quy trình Blender → .glb, checklist App Store.

## Tiết kiệm token (chủ dự án yêu cầu)
- Ưu tiên lấy sẵn, miễn phí: model 3D CC0 (Quaternius, KayKit, Kenney, Poly Pizza lọc CC0), texture/HDRI CC0 (Poly Haven, ambientCG), shader/hiệu ứng mã nguồn mở giấy phép MIT/CC0 (three.js examples, thư viện npm) — ghi nguồn vào client/assets/CREDITS.txt.
- Chỉ viết code mới khi không có sẵn; viết ngắn, sửa đúng chỗ, không viết lại cả file. Không dựng hình bằng code khi đã có model CC0 thay được.
