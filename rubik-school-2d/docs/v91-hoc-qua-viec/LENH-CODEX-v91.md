# LỆNH GIAO CODEX · v91 — HỌC QUA VIỆC LÀM (Rubik School 2D)

Người giao: Claude (🐸 Pip), 14/12/2026. Người làm: Codex. Người chấm: cổng `tools/build/kiem-v91.mjs`, sau đó Claude chơi thử.
Làm SAU việc v90a (cùng repo, tránh đụng file).

## Vì sao
Game mẫu (Stardew Valley) cuốn nhờ 4 thứ: ngày ngắn có mục tiêu, nhiều việc đan nhau, bộ sưu tập dài hơi, dân làng có chuyện riêng.
Rubik 2D đã có gần đủ phần "việc": nông trại (v85f), câu cá (v85s), nấu ăn và chợ (v85k), ngắm cảnh (v85c), nhịp ngày và sức (v86d), lịch 4 mùa và lễ hội (v86l), kết bạn 16 NPC (v86b), nhà (v86n), chế tạo (v86c), hang 21 tầng (v86k), album bưu thiếp (v84a).
Còn thiếu đúng phần làm nên game học tập: **kiến thức chưa gắn vào việc làm**, chưa có bộ sưu tập dài hơi, buổi chơi chưa có mục tiêu ngắn. v91 chỉ thêm 4 thứ đó. Không thêm hoạt động mới, không chép tên, nhân vật, hình, bản đồ của game nào.

## Nguyên tắc thiết kế (khoá)
- Học lồng trong việc đang làm, không bật bài giảng. Một thẻ kiến thức tối đa 110 ký tự, đọc trong 3 giây, không chặn thao tác quá 1 lần chạm.
- **Mọi thứ diễn ra ngay trên cảnh** (người dùng chốt 14/12): câu hỏi, thẻ, lời thầy cô là lớp phủ nhỏ neo cạnh nhân vật hoặc vật đang dùng, giống thanh câu cá; thế giới vẫn thấy và vẫn chạy phía sau; làm xong là chơi tiếp. Không chuyển màn, không phủ kín màn hình, không nền tối che cảnh. Lớp phủ chiếm tối đa 38,2% diện tích màn hình.
- Không thua, không phạt. Trả lời sai câu hỏi vẫn được thẻ, chỉ không có thưởng thêm; hiện lời giải thích 1 dòng.
- Biết thì có lợi trong game: kiến thức đúng cho lợi thật (cây lớn nhanh, bán được giá, cá to hơn) để học sinh muốn nhớ.
- Một buổi chơi 10–15 phút có đầu có cuối: 3 việc hôm nay.
- Không thêm nút nổi (luật v89a): mọi thứ vào túi nhân vật `v89Mo(tab)`. Mọi phần tử v91 ẩn khi chưa mở.
- Số theo φ: thưởng 26 / 42 / 68 / 110 / 178; hiệu ứng 162 / 262 / 424 ms; chữ 16 / 26; ô chạm ≥ 44px.
- Nội dung đúng chương trình tiểu học và THCS Việt Nam, câu chữ cho trẻ 8–14 tuổi, toàn bộ tiếng Việt có dấu. Kiến thức phải đúng; không chắc thì bỏ.

## Nơi làm và giới hạn
- Repo `harryle1001/Rubik-World`, thư mục `rubik-school-2d/`, nhánh `codex/v91-hoc` từ `origin/main` mới nhất (đã có v90a nếu v90a gộp trước).
- File mới: `js/ext/v91a-so.js` (lõi), `js/ext/v91a-d-the.js` (thẻ), `js/ext/v91a-d-bo.js` (bộ góp + bài học), thêm vào cuối FILES trong `index.html` và `tools/build/build.js`. Build bằng `node tools/build/build.js`.
- Chỉ bọc hàm và nghe sự kiện có sẵn. Không sửa lõi cũ, trừ một dòng thêm thẻ tab vào `V89_TAB` của `v89a-tui.js`.
- Không sửa `tools/build/kiem-v91.mjs`, `kiem-v90.mjs`, `sw.js`, `dist/` (dist và sw do build sinh).
- Không vòng vẽ mỗi khung, không `setInterval` dưới 250 ms. Giao diện là HTML/CSS trong túi, hình dùng emoji và sprite đã có.
- Lưu trong `PROF.v91 = {the:{id:ts}, bo:{id:{gop:{item:n}, xong}}, ngay:{n, ds:[…], du3}, dung:{id:n}}`, lưu qua `saveProfile` như các lớp v85/v86.

## Hợp đồng tên (cổng chấm gọi đúng các tên này)
```js
const V91 = { on: !/[?&]nov91(&|$)/.test(location.search), PHI: 1.61803 };   // ?nov91 tắt cả lớp
const V91_THE = [ { id, mon, nguon, khoa, chu, hoi?: { q, a:[2–3 đáp án], dung, vi }, loi?: {…} } ];
const V91_BO  = [ { id, ten, mon, can:[{id, n}], thuong:{tien, vat?}, mo_ta } ];
const V91_BAI = [ { npc, tim, the, loi:[≥ 3 câu thoại] } ];
function v91Mo(id)               // mở thẻ; true nếu lần đầu, false nếu đã có
function v91SuKien(nguon, khoa)  // việc vừa làm → mở thẻ gắn với vật đó (nếu có)
function v91Gop(boId, itemId)    // góp 1 món từ túi; false nếu bộ đã xong, không cần món đó, hoặc túi không có
function v91HomNay()             // 3 việc hôm nay: [{id, ten, su_kien, can, co, xong, mau}]
function v91So(tab)              // mở Sổ Khám Phá (#v91So) trong túi; tab: 'the' | 'bo' | 'ngay'
function v91Hoi(id)              // hiện ngay câu hỏi của thẻ đó trên cảnh (#v91Hoi), neo cạnh nhân vật; v91Dong() đóng
```
- `mon`: `toan` · `khoa-hoc` · `sinh-hoc` · `dia-li` · `moi-truong` · `tieng-viet` · `lich-su` (ít nhất 5 môn có thẻ).
- `nguon`: `farm` · `cau` · `nau` · `ban` · `che` · `hang` · `ngam` · `le` · `ban-be` (ít nhất 6 nguồn, mỗi nguồn ≥ 5 thẻ).
- `khoa`: id vật trong túi (`V85B.do`) hoặc khoá của hoạt động đó (tên cá, id công thức, id lễ hội, id khoảnh khắc).
- `su_kien` của việc hôm nay là sự kiện có thật: `v85:thu`, `v85:cau`, `v85:cook`, `v85:ban`, `v85:farm`, `v85:khoanh-khac`, `v86:ban-chao`, `v86:ban-qua`, `v86:che`, `v86:hang-dao`, `v86:hang-giai`. `mau` = chi tiết sự kiện mẫu để đếm (cổng bắn `new CustomEvent(su_kien, {detail: mau})` đủ `can` lần thì việc phải xong).

## Việc 1 — Thẻ kiến thức gắn vào việc làm (≥ 55 thẻ, nên 89)
Nghe sự kiện có sẵn rồi gọi `v91SuKien`:

| Việc làm | Sự kiện | Kiến thức lồng vào | Ví dụ thẻ |
|---|---|---|---|
| Thu hoạch, gieo, tưới | `v85:thu`, `v85:farm` | sinh học: quang hợp, rễ, mùa vụ, thụ phấn | "Cà rốt là rễ củ: cây cất đường ở rễ để dành cho mùa sau." |
| Câu cá, thả cá | `v85:cau` | môi trường, sinh học: nước ngọt/mặn, chuỗi thức ăn, thả cá nhỏ | "Cá rô đồng thở được ngoài nước một lúc nhờ cơ quan hô hấp phụ." |
| Nấu ăn | `v85:cook` | khoa học: sôi 100°C, bay hơi, nhóm chất dinh dưỡng | "Nước sôi ở 100°C. Lên núi cao nước sôi sớm hơn vì áp suất thấp." |
| Bán hàng, mua hạt | `v85:ban` | toán: cộng nhẩm, phần trăm, lãi = bán − vốn | "Mua hạt 10, bán củ 16: lãi 6 đồng mỗi củ." |
| Chế tạo | `v86:che` | khoa học: hợp kim, đòn bẩy, mật ong | "Đồng pha thiếc thành đồng thau, cứng hơn đồng nguyên chất." |
| Đào hang | `v86:hang-dao`, `v86:hang-giai` | địa lí: đá vôi, thạch nhũ, khoáng vật | "Thạch nhũ mọc khoảng 1 cm mỗi 100 năm." |
| Ngắm cảnh | `v85:khoanh-khac` | khoa học, địa lí: cầu vồng, pha trăng, sao băng | "Cầu vồng có 7 màu vì nước mưa tách ánh nắng ra." |
| Lễ hội | `v86:le` | lịch sử, văn hoá Việt: Tết, Trung thu, hội làng | "Bánh chưng vuông tượng trưng cho đất theo truyện Lang Liêu." |
| Trò chuyện, tặng quà | `v86:ban-chao`, `v86:ban-qua` | tiếng Việt: thành ngữ, từ láy, lời chào | "'Có công mài sắt, có ngày nên kim': kiên trì thì thành công." |

- Lần đầu làm việc với một vật: hiện thẻ nhỏ ở mép dưới màn hình 4,2 giây (tự ẩn, không chặn), ghi vào sổ, kêu `v78fSfx` nhẹ nếu có.
- ≥ 21 thẻ có `hoi`: lần thứ 3 làm lại việc đó (đếm trong `PROF.v91.dung`), thẻ hiện kèm 2–3 lựa chọn to (≥ 44px). Đúng: +26 tiền và thẻ lên "bậc vàng". Sai: hiện `vi` (lời giải thích), không trừ gì. Mỗi thẻ chỉ hỏi một lần mỗi ngày chơi.
- ≥ 13 thẻ có `loi` (lợi thật) áp sau khi trả lời đúng, nối vào số có sẵn, ví dụ: biết cây hợp mùa → cây đó lớn nhanh ×1,0618; biết tính lãi → bán món đó +6,18%; biết thả cá nhỏ → tim thả cá ×φ. Lợi nhỏ, không phá cân bằng, ghi rõ trong thẻ.
- Không hiện thẻ khi đang hội thoại cốt truyện, đang trong màn chơi v78l, hoặc đang có thẻ khác. Tối đa 1 thẻ mỗi 26 giây.

## Việc 2 — Sổ Khám Phá + Góc Truyền Thống (bộ sưu tập dài hơi)
- Thêm 1 thẻ tab `['so', '📔', 'Sổ']` vào túi (`V89_TAB`), mở `#v91So` có 3 mục: **Thẻ** (lưới theo môn, thẻ chưa mở hiện bóng mờ + gợi ý "Thử câu cá ở hồ"), **Bộ góp**, **Hôm nay**. Đầu sổ ghi đúng dạng `đã mở/tổng` (ví dụ `12/89`).
- Mốc thẻ theo Fibonacci 5 · 8 · 13 · 21 · 34 · 55 · 89: mỗi mốc thưởng tiền theo thang φ và 1 danh hiệu (ví dụ "Nhà khoa học nhí") hiện cạnh tên trong túi.
- **Bộ góp** (≥ 8 bộ, nên 13): mỗi bộ là một dự án của lớp cần 3–5 món người chơi tự làm ra, gắn một bài học. Ví dụ: "Bữa trưa đủ chất" (1 món bột đường + 1 đạm + 1 rau + 1 quả) · "Chuỗi thức ăn ao làng" (rong, cá nhỏ, cá lớn) · "Vườn bốn mùa" (mỗi mùa 1 nông sản) · "Bộ khoáng vật" (đồng, sắt, vàng, thạch anh) · "Mâm ngũ quả ngày Tết". Chỉ dùng id món có thật trong `V85B.do`.
- Góp tại sổ (bấm món trong bộ khi túi có). Đủ bộ: thẻ chúc mừng 1 dòng giải thích bài học của bộ, cộng `thuong.tien`, phát `v91:bo`. Bộ đã xong không nhận thêm đồ.
- Đủ 3 · 5 · 8 · 13 bộ: mở thưởng lớn hơn (hạt giống hiếm, công thức chế tạo, đồ trang trí nhà) lấy từ vật đã có trong game.

## Việc 3 — Ba việc hôm nay (buổi chơi 10–15 phút)
- Nghe `v86:sang`: chọn 3 việc từ 3 nhóm khác nhau (trồng trọt · câu hoặc nấu · bạn bè, hang hoặc ngắm), hợp mùa và hợp thứ người chơi đã mở. Không ngẫu nhiên thuần: băm theo số ngày để cùng ngày ra cùng việc. Người chơi mới (chưa có `v86:sang`) cũng có 3 việc ngay khi vào game.
- Thẻ tổng kết sáng của v86d thêm 3 dòng việc. Trong ngày xem ở mục **Hôm nay** của sổ. Không hiện gì nổi trên màn chơi.
- Xong 1 việc: +42 tiền, báo nhẹ qua `toast` có sẵn. Xong cả 3: +110 và `PROF.v91.ngay.du3 = true`, thẻ "Hôm nay thế là đủ rồi, mai chơi tiếp nhé" (khuyến khích nghỉ, không ép chơi thêm).
- Chuỗi ngày đủ 3 việc: 3 · 5 · 8 · 13 ngày có quà nhỏ. Lỡ một ngày không mất chuỗi, chỉ không tăng.

## Việc 4 — Bài học cùng thầy cô (≥ 8 cảnh)
- `V91_BAI`: mỗi cảnh gắn một NPC là thầy cô hoặc người lớn trong `V86B_DL`, ở một mức tim (1–5), 3–6 câu thoại, kết bằng một thẻ kiến thức đúng chuyên môn người đó (thầy toán → toán, bác nông dân → sinh học, cô đầu bếp → dinh dưỡng).
- Phát khi người chơi đạt mức tim đó: nối sau cảnh truyện có sẵn của v86b (bọc `v86bMoCanh`), dùng khung thoại v70s. Bỏ qua được.
- Cảnh là chuyện đời thường có tình huống (thầy nhờ đếm giúp số ghế xếp hàng, bác kể vì sao phải luân canh), không phải bài giảng.

## Việc 5 — Đưa việc đang "nhảy màn" về ngay trên cảnh
- Câu hỏi của thẻ (`#v91Hoi`): bong bóng neo cạnh nhân vật (theo toạ độ thế giới → màn hình), 2–3 nút đáp án ≥ 44px, không nền tối, ≤ 38,2% màn hình, không ra ngoài mép. Đi chỗ khác hoặc sau 10 giây thì tự đóng, coi như chưa hỏi.
- Bài học thầy cô (Việc 4): bong bóng thoại trên đầu NPC ngay trên bản đồ, chạm để sang câu; không dùng khung thoại phủ nửa màn.
- Nấu ăn (v85k, mini game 5 bước của `v52l-cook.js`): khi `V91.on`, nấu ngay tại bếp trên bản đồ bằng một thanh thao tác nhỏ cạnh nhân vật (giữ đúng 5 bước và kết quả cũ), không mở màn riêng.
- Chế tạo (v86c), chợ (v85k), thùng bán (v86d): bảng gọn neo cạnh vật, ≤ 38,2% màn hình trên điện thoại ngang, cảnh vẫn thấy.
- Ngắm cảnh (v85c) và hang (v86k) giữ nguyên: đó là đổi góc nhìn và đổi khu, không phải mini game. Màn chơi cốt truyện v78l không đụng trong việc này (ghi vào báo cáo danh sách màn nào còn màn riêng để làm đợt sau).
- Không viết lại luật chơi của các hoạt động cũ, chỉ đổi nơi hiển thị. Chỗ nào không bọc được từ ngoài thì ghi vào báo cáo, không sửa bừa lõi cũ.

## Tự kiểm
```
node tools/build/build.js
node tools/build/serve.js . 8761        (chạy nền)
node tools/build/kiem-v91.mjs            → "KẾT QUẢ: ĐẠT" (17/17), mã thoát 0
node tools/build/kiem-v90.mjs            → không tụt so với trước khi làm
node tools/build/phonecheck.js           → không lỗi console, không nút < 44px, không chữ < 14px mới
```
Chạy cổng trước khi sửa để thấy số gốc (bản main trượt 14/17).

## Tiêu chí đạt
1. `kiem-v91.mjs` đạt 17/17, không sửa file cổng.
2. `?nov91` thì game y như trước. Hồ sơ cũ không có `PROF.v91` vẫn vào game bình thường.
3. Không thêm nút nổi, không thêm vòng vẽ; FPS bầy bot không tụt.
4. Kiến thức đúng, chữ đúng chính tả tiếng Việt. Tự soát lại toàn bộ thẻ một lượt, ghi số thẻ đã soát trong báo cáo.
5. Không khoá, token, `.env` trong commit.

Mục nào không làm được một cách trung thực thì không lách: ghi số đo và lý do vào báo cáo.

## Nộp
Commit trên nhánh, `BAO-CAO.md` ≤ 40 dòng (tóm tắt; bảng 17 mục cổng; số thẻ theo môn và theo nguồn; danh sách bộ góp; việc chưa làm và lý do; dòng cuối `DIEM: X/10`), kèm `tools/build/v91-out/so.png` và `ket-qua.json`.
