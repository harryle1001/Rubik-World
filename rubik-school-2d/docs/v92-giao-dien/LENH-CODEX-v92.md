# LỆNH GIAO CODEX · v92 — GIAO DIỆN "CHẠM LÀ LÀM" (Rubik School 2D)

Người giao: Claude (🐸 Pip), 14/12/2026. Người làm: Codex. Người chấm: cổng `tools/build/kiem-v92.mjs`, sau đó Claude xem ảnh.
Người dùng chốt 14/12: giao diện điều khiển giống game nông trại mẫu bản điện thoại. Yêu cầu này THAY luật "chỉ một nút túi" của v89a ở đúng các điểm dưới đây; phần còn lại của v89a giữ nguyên.

## Kết quả cần có (điện thoại cầm ngang là chính)
Khi đang chơi, trên màn chỉ có đúng 5 thứ, không gì khác:

| Thứ | id | Chỗ | Cỡ | Việc |
|---|---|---|---|---|
| Thanh dụng cụ dọc | `#v92Thanh` | sát mép trái, giữa chiều cao | 5 ô, mỗi ô 44–48px, cách 6px | chạm ô = cầm dụng cụ đó (`v85bChon(i)`), ô đang cầm viền vàng `#f4c04e` |
| Đồng hồ + sức | `#v92Gio` | góc trên phải, cạnh bản đồ tròn | tối đa 110×68 | giờ game `fmt(clock)`, ngày và mùa (v86l), thanh sức; thuộc tính `data-suc` = `Math.round(v86dSuc())`; chỉ để xem, không bắt chạm |
| Nút túi | `#v89Btn` (đã có) | góc dưới phải | 52px | mở túi |
| Nút sổ | `#v92So` | ngay trên nút túi, cách 10px | 44–52px | mở Sổ Khám Phá `v91So()`; chưa có v91 thì mở túi tab đầu |
| Bản đồ tròn | (đã có) | góc trên phải | giữ nguyên | giữ nguyên |

- Tổng diện tích 4 thứ đầu ≤ 14,6% màn hình (1/φ⁴). Không đè nhau, không ra ngoài mép, tránh tai thỏ (`env(safe-area-inset-*)`).
- Nét pixel theo `docs/phong-cach-v90/CHUAN.md`: khung nâu `#5a3b2e` 2px, nền kem `#fbf1d3`, góc vuông hoặc bo 6px, không bóng mờ, không `backdrop-filter`. Chữ 16px.
- Khi đang đi, cả 4 thứ mờ còn 38,2% (dùng lại lớp `v88mv`), đứng yên 1,6 giây thì rõ lại.
- Các nút trong `V89_AN` vẫn ẩn (cần điều khiển, nút nhảy, thanh ngang `#v85bBar`, `#v86dBar`, nút zoom…). Chức năng của chúng đã ở trong túi.
- Cầm dọc: giữ lời nhắc xoay ngang của v89a.

## Điều khiển
**Điện thoại**
1. **Chạm 1 lần vào chỗ trống** → nhân vật tự tìm đường đi tới đó (tránh vật cản, dùng bộ dẫn đường sẵn có của v32/v54q nếu được), hiện dấu đích nhỏ 16px nhấp nháy 2 lần rồi tắt. Tới nơi thì dừng.
2. **Chạm vào người hoặc vật tương tác được** (NPC, điểm E của v85e, cửa, luống đất, bờ nước, thùng bán, máy chế tạo) → đi tới ô đứng cạnh vật rồi TỰ tương tác (nói chuyện, hoặc dùng dụng cụ đang cầm đúng như bấm E). Vùng nhận chạm của vật tối thiểu 44×44px.
3. **Vuốt giữ** (ngón di quá 16px) → đi theo hướng vuốt như hiện nay; huỷ lệnh đi tự động đang chạy.
4. **Chạm 2 lần nhanh** (trong 262 ms) → nhảy như hiện nay; lần chạm thứ hai huỷ lệnh đi của lần đầu, nhân vật không trôi đi.
5. Chạm vào 5 thứ giao diện không sinh lệnh đi.
6. Đang mở túi, sổ, hội thoại, câu hỏi `#v91Hoi`, màn chơi v78l thì không nhận lệnh đi.

**Máy tính**: WASD và phím mũi tên đi (đã có) · chuột trái = như chạm 1 lần · E tương tác (đã có) · phím 1–5 chọn ô dụng cụ · I hoặc Tab mở túi · J mở sổ · Space nhảy (đã có).

## Hợp đồng tên (cổng chấm gọi đúng)
```js
const V92 = { on: !/[?&]nov92(&|$)/.test(location.search), PHI: 1.61803 };   // ?nov92: giao diện y như trước v92
function v92ChamToi(wx, wy)   // toạ độ đảo (cùng hệ với v46Pos(PLAYER)) → { dich:[x, y], vat: <id hoặc tên vật> | null }
                              // đặt lệnh đi; vat khác null khi điểm chạm trúng người/vật tương tác được, dich khi đó là ô đứng cạnh vật
function v92Huy()             // huỷ lệnh đi tự động
```

## Nơi làm và giới hạn
- Repo `harryle1001/Rubik-World`, `rubik-school-2d/`. File mới `js/ext/v92a-cham.js`, thêm vào cuối FILES (`index.html`, `tools/build/build.js`), build bằng `node tools/build/build.js`.
- Được sửa tối thiểu `v89a-tui.js` (bỏ `#v85bBar` khỏi vai trò, đặt chỗ nút) và chỗ nhận chạm của `v32-phone-ui.js` / `v89a-tui.js` / `v79k-keys.js` khi không bọc được từ ngoài; mọi chỗ sửa rẽ theo `V92.on`.
- Không sửa `tools/build/kiem-v9*.mjs`, `sw.js`, `dist/`. Không thêm vòng vẽ mỗi khung cho giao diện (HTML/CSS; đồng hồ cập nhật mỗi 1 giây; dấu đích vẽ trong lượt vẽ sẵn có).
- Lệnh đi tự động không được xuyên tường, không kẹt vô hạn: quá 6 giây không tới thì dừng. Không đi vào nước, không rời khu đang bị khoá cốt truyện.
- Toàn bộ chữ tiếng Việt có dấu. Không khoá, token, `.env`.

## Tự kiểm
```
node tools/build/build.js
node tools/build/serve.js . 8761        (chạy nền)
node tools/build/kiem-v92.mjs            → "KẾT QUẢ: ĐẠT" (16/16), mã thoát 0
node tools/build/kiem-v91.mjs  và  node tools/build/kiem-v90.mjs   → không tụt so với trước khi làm
node tools/build/phonecheck.js           → không lỗi console, đi được bằng vuốt như cũ, không nút < 44px
```
Bản main hiện đạt 6 mục (vuốt, nhảy, phím số, không nút cũ) và trượt phần còn lại.

## Tiêu chí đạt
1. `kiem-v92.mjs` đạt 16/16, không sửa file cổng.
2. Thử tay 3 khổ 844×390, 390×844, 1440×900: chạm vào NPC thì tới nơi và mở lời thoại; chạm luống đất khi cầm cuốc thì tới nơi và cuốc; chạm bờ nước khi cầm cần thì tới nơi và câu.
3. `?nov92` giống hệt trước. FPS bầy bot không tụt.

Mục nào không làm được một cách trung thực thì không lách: ghi số đo và lý do vào báo cáo.

## Nộp
Commit trên nhánh; `BAO-CAO.md` ≤ 40 dòng (tóm tắt; bảng 16 mục cổng; 3 ảnh chụp 3 khổ màn; file cũ đã sửa; việc chưa làm và lý do; dòng cuối `DIEM: X/10`), kèm `tools/build/v92-out/choi.png` và `ket-qua.json`.
