# LỆNH GIAO CODEX · v93 — 24 MÀN CỐT TRUYỆN CHƠI NGAY TRÊN CẢNH (Rubik School 2D)

Người giao: Claude (🐸 Pip), 14/12/2026. Người làm: Codex. Người chấm: cổng `tools/build/kiem-v93.mjs`, sau đó Claude xem ảnh và chơi thử.
Người dùng chốt 14/12: "Đổi 24 màn làm luôn đi". Làm SAU v92.

## Hiện trạng
24 màn (6 chương × 3 màn + 1 thử thách) trong `js/ext/v78l-core.js`, `v78l-modes.js`, `v78l-data.js` chạy trong lớp phủ kín màn hình `#v78lOv` (z-index 9000, canvas riêng, bàn phím mũi tên ảo `.v78lPad`, thẻ kết quả 96–99% màn hình). Người chơi bị kéo khỏi thế giới.
6 kiểu màn: `maze` (mê cung màu), `push` (đẩy khối Rubik), `run` (vượt nước, cầu sụp, Sương Xám), `quiz` (đố vui), `rubik` (xoay mặt Rubik), `boss` (chuỗi nhiều chặng).

## Kết quả cần có
Khi `V93.on`, mọi màn diễn ra ngay trên bản đồ, thế giới vẫn thấy và vẫn chạy xung quanh:

1. **Sân thử thách** — mỗi màn có lưới ô hiện ngay trên mặt đất cạnh chỗ nhân vật đang đứng (hoặc tại điểm cốt truyện của chương nếu `opts` có), ô `T` = 32 hoặc 48 (bội của 16), nét theo `docs/phong-cach-v90/CHUAN.md` (40 màu, viền cùng tông, không mờ). Khai `V93.san = {x, y, w, h, T}` theo toạ độ đảo (cùng hệ `v46Pos`); rời màn thì `V93.san = null` và sân biến mất.
   - Chọn chỗ đặt sân: đất trống gần nhất đủ rộng (dùng `v83fTrong` nếu hợp), không đè nhà, nước, đường chính. Không đủ chỗ thì thu `T` về 32; vẫn không đủ thì đưa nhân vật tới bãi trống gần nhất của khu rồi mới trải sân (hiệu ứng 424 ms).
   - Sân vẽ trong lượt vẽ thế giới sẵn có (lớp nền tĩnh nướng một lần vào canvas phụ như v78l đang làm, mỗi khung chỉ vẽ vật động). Không thêm vòng `requestAnimationFrame` thứ hai.
2. **Nhân vật thật là quân cờ** — với `maze`, `push`, `run`: chính `PLAYER` đứng trong sân và di chuyển theo ô (trượt 110 ms/ô như cũ). Máy quay vẫn khoá theo nhân vật. Nhân vật không ra khỏi sân khi đang chơi; muốn ra thì bấm nút rời màn.
3. **Điều khiển bằng cử chỉ sẵn có** — vuốt 4 hướng = đi 1 ô theo hướng đó (giữ vuốt = đi tiếp), chạm vào ô = đi tới ô đó nếu đường thẳng thông (dùng `tap` của kiểu màn nếu có), phím mũi tên / WASD trên máy tính. Bỏ bàn phím mũi tên ảo `.v78lPad`.
4. **`quiz`** — câu hỏi là bong bóng neo cạnh nhân vật (cùng khuôn `#v91Hoi` của v91 nếu đã có), 2–4 nút đáp án ≥ 44px, đồng hồ đếm là thanh mảnh trên bong bóng. Sân là vòng tròn nhỏ dưới chân có nhân vật hỏi đứng đối diện.
5. **`rubik`** — mặt Rubik trải ngay trên mặt đất trong sân (ô 48), chạm hàng hoặc cột để xoay như luật cũ; nếu cần nút phụ thì là thanh nhỏ cạnh sân.
6. **`boss`** — các chặng nối nhau trên cùng một sân (sân đổi hình giữa các chặng, hiệu ứng 424 ms); lời thoại giữa chặng là bong bóng trên đầu nhân vật trùm, chạm để sang chặng kế.
7. **Lớp phủ còn lại** — chỉ một dải nhỏ: tên màn, số bước / thời gian / số câu đúng, nút tạm dừng, nút gợi ý, nút rời màn (mỗi nút ≥ 44px). Thẻ hướng dẫn, tạm dừng, thua, kết quả 1–3 sao đều là thẻ nhỏ neo cạnh nhân vật. Tổng mọi lớp phủ (`[id^="v78l"]`, `[id^="v93"]`) ≤ 38,2% màn hình ở 844×390, không tràn mép, không nền tối, 3 góc và giữa màn hình vẫn là thế giới.
8. **Giữ nguyên luật chơi và dữ liệu**: bản đồ ô, ngưỡng sao, độ khó theo φ, ngân hàng câu đố, kỷ lục `PROF.v78l[id]`, sự kiện `v78:progress`, lời hứa `v78lStart(id, opts) → {ok, stars, timeMs}`, bảng chọn màn `v78lPicker()` (đổi thành bảng nhỏ ≤ 38,2% hoặc đưa vào túi). Cốt truyện v78s gọi `v78lStart` như cũ, không phải sửa.
9. Trong lúc chơi màn: tắt lệnh chạm-để-đi của v92 ngoài sân, tắt thẻ kiến thức v91, giao diện v92 mờ còn 38,2%. Rời màn thì trả lại hết, `PLAYER.controlled` như trước khi vào.
10. `?nov93` → màn chơi toàn màn hình như cũ (giữ nguyên code cũ làm đường lùi).

## Hợp đồng tên
```js
const V93 = { on: !/[?&]nov93(&|$)/.test(location.search), PHI: 1.61803, san: null };
// giữ nguyên: v78lStart, v78lClose, v78lStageWin, v78lFinish, v78lPicker, V78L.on, V78L.st, V78L.sub.S, V78L_LV
```

## Nơi làm và giới hạn
- Repo `harryle1001/Rubik-World`, `rubik-school-2d/`. File mới `js/ext/v93a-san.js` (+ `v93a-ve.js` nếu cần tách phần vẽ), thêm vào cuối FILES (`index.html`, `tools/build/build.js`), build bằng `node tools/build/build.js`.
- Ưu tiên bọc `v78lDom`, `v78lGo`, `v78lCard`, hàm `draw` của từng kiểu màn. Được sửa tối thiểu 3 file v78l khi không bọc được; mọi chỗ sửa rẽ theo `V93.on`.
- Không sửa `tools/build/kiem-v9*.mjs`, `sw.js`, `dist/`. Không vẽ hình mới bằng AI: dùng ô nền, vật và bảng màu sẵn có (atlas v80, art-v90).
- Hiệu năng: khi một màn đang chạy, ms/khung không tăng quá 10% so với lúc đi bộ thường.
- Toàn bộ chữ tiếng Việt có dấu. Không khoá, token, `.env`.

## Thứ tự làm (commit sau mỗi bước)
1. Khung chung: `V93`, chọn chỗ và trải sân, dải lớp phủ nhỏ, thẻ nhỏ, `?nov93`. Chạy cổng.
2. `maze` → 3. `push` → 4. `run` → 5. `quiz` → 6. `rubik` → 7. `boss` → 8. bảng chọn màn, nối v91/v92, build, cổng cuối.

## Tự kiểm
```
node tools/build/build.js
node tools/build/serve.js . 8761        (chạy nền)
node tools/build/kiem-v93.mjs            → "KẾT QUẢ: ĐẠT" (14/14), mã thoát 0
node tools/build/kiem-v92.mjs, kiem-v91.mjs, kiem-v90.mjs → không tụt so với trước khi làm
node tools/build/phonecheck.js           → không lỗi console
```
Bản main hiện đạt 8/14 (đủ 24 màn, lưu kỷ lục, vuốt, nút đủ to) và trượt phần "trên cảnh".

## Tiêu chí đạt
1. `kiem-v93.mjs` đạt 14/14, không sửa file cổng.
2. Chơi tay trọn 6 màn đầu (c1-1, c1-2, c1-3, c1-boss, c2-1, c2-2) trên 844×390 bằng cử chỉ, thắng thật không dùng hàm thắng tắt; ghi số bước / thời gian vào báo cáo.
3. `?nov93` giống hệt trước. FPS bầy bot không tụt.

Mục nào không làm được một cách trung thực thì không lách: ghi số đo và lý do vào báo cáo. Hết thời gian giữa chừng thì ghi rõ đã tới bước mấy; không báo xong khi cổng chưa ĐẠT.

## Nộp
Commit trên nhánh; `BAO-CAO.md` ≤ 40 dòng (tóm tắt; bảng 14 mục cổng; bảng 6 kiểu màn: đã chuyển / chưa; file cũ đã sửa; việc chưa làm và lý do; dòng cuối `DIEM: X/10`), kèm 6 ảnh trong `tools/build/v93-out/` và `ket-qua.json`.
