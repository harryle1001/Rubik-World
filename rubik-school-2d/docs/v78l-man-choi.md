# v78l — Màn chơi (bộ máy + 24 màn)

File: `js/ext/v78l-data.js` (bảng màn + câu đố) · `v78l-core.js` (khung, thẻ, sao, lưu) · `v78l-modes.js` (5 kiểu màn).

## Hàm cho session khác
- `v78lStart(id, opts) → Promise<{ok, stars, timeMs}>` — id `'c1-1'…'c6-3'`, `'c1-boss'…'c6-boss'`.
  opts: `{title, chapterName, skipIntro, musicAfter}` (musicAfter: giá trị gửi `v78fMusic` khi rời màn, mặc định `null`).
  `ok=false` khi người chơi rời màn mà chưa thắng.
- `v78lLevels(ch?)` → danh sách màn `{id, ch, type, title, hint, boss}`.
- `v78lBest(id)` → kỷ lục `{s: sao, t: ms, v: giá trị}` hoặc `null` (lưu ở `PROF.v78l[id]`).
- `v78lChapterStars(ch)` → tổng sao của chương (tối đa 12).
- Thắng màn: `window` phát `v78:progress` `{type:'level', id, stars}` — CHỈ khi mở thẳng (không qua v78s). Mở qua v78s (opts có `chapter`/`chapterIndex`/`level`/`fromStory`) thì v78s tự phát, v78l không phát để tránh thưởng 2 lần.
- Dùng `v78fSfx / v78fMusic / v78fTransition('level', cb)` nếu có, không có thì tự dùng âm thanh sẵn.
- Khi màn đang mở, thế giới phía sau không vẽ (đỡ tốn pin) và phím không đi tới nhân vật.

## Thử màn (localhost)
`__dbg("v78lStart('c2-1')")` · `__dbg("v78lPicker()")` (bảng 24 màn) · hoặc `http://localhost:8761/?v78l=c2-1` / `?v78l=pick`.

## Kiểu màn & tiêu chí sao
| Kiểu | Điều khiển | Sao theo |
|---|---|---|
| maze — mê cung màu (mảnh màu, chìa/cửa màu, công tắc) | vuốt / nút mũi tên / phím | thời gian |
| push — đẩy khối Rubik vào ô cùng màu (có ↶ Lùi) | như trên | số bước |
| run — né Sương Xám, đá bước, cầu sụp theo nhịp, cờ điểm lưu (không mất máu) | như trên | thời gian |
| quiz — đố nhanh 5 môn (Toán, Tiếng Việt, Khoa học, LS–ĐL, Tiếng Anh) | chạm đáp án / phím 1–4 | số câu đúng |
| rubik — xoay hàng/cột ghép hình mẫu | chạm mũi tên ở mép / Shift+mũi tên | số lượt xoay |
| boss — Thử thách trí tuệ: chuỗi câu đố của Bóng Xám, Bóng Xám có màu dần, chương 6 kết bạn | — | tổng thời gian |

Độ khó tăng theo φ: tốc độ sương ∝ √φ^((ch−1)/2), nhịp cầu nhanh dần. Mọi bản đồ đã kiểm bằng máy giải (giải được, cửa/công tắc là bắt buộc ở màn có gợi ý).
