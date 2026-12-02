# Nâng cấp nhân vật VRM — nhánh `claude/up-char` (02/12/2026)

## Đã làm
| Hạng mục | Kết quả | File |
|---|---|---|
| Hoạt ảnh mới | 6 clip soạn trên xương chuẩn hoá VRM: **Wave** (vẫy tay), **Joy_Jump** (nhảy vui), **Read** (đọc sách, có quyển sách 1 lần vẽ), **Cast** (vung đũa), **Celebrate** (ăn mừng), **Bow** (cúi chào); ngồi ghế dùng `Sit_Chair` có sẵn. Nhịp Fibonacci/φ, 0 byte tải thêm | `vrm/vrm-emotes.js`, `vrm/vrm-hero.js` |
| Nối vào lối chơi | niệm phép → vung đũa · mở 📔 sổ tay (Y) → đọc sách · reo (`cheer`) của nhân vật anime thay phiên Cheer/Celebrate/Joy_Jump · người chibi tự dùng clip dự phòng | `academy/magic.js`, `story/journal.js`, `characters.js` |
| Biểu cảm | `hero.feel('happy'|'surprised'|'sad'|'angry'|'calm', giây)` chuyển mượt; trả lời **đúng** → mắt cười 2,6 s; **sai** → ngạc nhiên 0,6 s rồi hơi buồn 1,6 s (sự kiện `learn:answer` của learn.js) | `vrm/player-vrm.js` |
| Nhìn theo | người chơi: đầu + mắt nhìn bạn/thầy cô đứng gần (≤ 2,6 m), đứng lâu thì ngó quanh, đang rẽ thì đầu đón trước hướng rẽ; mắt VRM qua `vrm.lookAt` | `player.js`, `vrm/vrm-hero.js` |
| NPC anime | < 5 m: quay đầu + đưa mắt nhìn người chơi; chào bằng **vẫy tay**; clip chỉ VRM có chạy riêng tới hết rồi trả về đồng bộ với chibi | `vrm/vrm-npc.js`, `town-people.js` |
| Trình tạo nhân vật | thêm **mũ nồi**, **băng đô** (cạnh mũ chóp), +3 màu tóc (xanh rêu, tím mận, cam), +2 màu mắt (xám, lam ngọc), da 5 mức | `vrm/creator.js`, `vrm/vrm-outfit.js` |

Đã có sẵn từ trước (giữ nguyên): chớp mắt, tóc/vạt áo lò xo (SpringBone), bóng mềm PCFSoft, 4 nhà Tứ Linh, kính/khăn/mũ chóp, kiểu tóc ghép, NPC lịch sinh hoạt theo tiết (`data/people.js`) + câu chuyện ngắn & câu hỏi học qua `learn.js` (`teacher-quiz.js`, `data/talk.js`), LOD hoạt ảnh (`stepAnim`, VRM `full/lite`, bộ VRM mobile cho NPC).

## Hiệu năng (điện thoại giả lập, `tools/perf-gpu.mjs`, draw call trung bình)
| Điểm | Trước | Sau | Δ |
|---|---|---|---|
| spawn | 186 | 193 | +3,8 % |
| quảng trường | 191 | 189 | −1,0 % |
| trong trường | 214 | 216 | +0,9 % |
| thị trấn | 186 | 185 | −0,5 % |
| sân Học viện | 182 | 167 | −8,2 % |
| Đại sảnh | 159 | 158 | −0,6 % |

Mọi điểm < +10 % (yêu cầu). Sách chỉ hiện khi đọc (1 lần vẽ); NPC xa không cập nhật mắt/đầu (chỉ < 5 m, chế độ `full`). Số liệu: `docs/perf/char/truoc.json`, `sau.json` (SwiftShader: chỉ so tương đối).

## Kiểm thử
- `node tools/char-test.mjs docs/shots/char [--base=…] [--yaw=…] [--only=Wave,Cast]` — 7 clip × 3 khung, cận mặt 4 biểu cảm, mắt trái/phải: không lỗi, hông trong 0,2–0,9 m.
- `node tools/char-game-test.mjs docs/shots/char [--mobile]` — trong game: người chơi anime nạp xong, 6 emote đúng clip, đúng → happy 0,73, sai → Surprised 0,38; giờ ra chơi ở sân trường: 7 bạn VRM gắn, `vrmOn`, không lỗi console.
- Ảnh: `docs/shots/char/` (`anim-*`, `face-*`, `eyes-*`, `creator-*`, `game-mt-*`).

## Lỗi đã sửa trong lúc làm
- Chú thích `//` chèn giữa dòng ở `town-people.js` nuốt mất phần lệnh chào → lỗi cú pháp, game không tải (đã sửa thành `/* */`).

## Còn lại / ghi chú
- **Quaternius Universal Animation Library (CC0)** không tải được từ môi trường build tự động (itch.io chặn bước tải). Hoạt ảnh hiện tự soạn bằng code; muốn thay bằng UAL: tải gói Standard, đặt glb vào `client/assets/anim/`, chuyển xương qua `vrm-anim.js` (giữ tên clip để code gọi không đổi).
- Góc nhìn đầu NPC = 0 khi NPC đã quay cả người về phía người chơi (đúng thiết kế); thấy rõ khi người chơi đứng lệch bên.

## Sau khi ghép vào `claude/elegant-archimedes-mdknl3` (cùng up-skill… đã có trên nhánh chính)
`node tools/full-playtest.mjs --size=desk`: **24/29 đạt** (trước: 25/29). Đỏ: `academy`, `destiny`, `lighthouse`, `class` (đã đỏ từ trước, HANDOFF mục 4.1) và `broom` — chạy riêng `--only=broom` trên bản đã ghép thì **đạt** (cao 2,3 m, xuống chổi được), bản trước ghép cũng đạt → chập chờn do bot/thời gian, không phải do thay đổi nhân vật. `train` (máy tính) nay đạt.
