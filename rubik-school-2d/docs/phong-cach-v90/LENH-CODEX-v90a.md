# LỆNH GIAO CODEX · v90a — đưa Rubik School 2D về một nét, dựng khu mẫu cổng trường

Người giao: Claude (🐸 Pip). Người làm: Codex. Người chấm: cổng `tools/build/kiem-v90.mjs`, sau đó Claude xem ảnh ghép.

## Đọc trước (theo thứ tự)
1. `rubik-school-2d/docs/phong-cach-v90/CHUAN.md` — chuẩn phong cách. Đây là luật.
2. `rubik-school-2d/CLAUDE.md` — cách chạy, cách build.
3. `rubik-school-2d/docs/art-v80.md` — bảng 32 màu, ô chuyển tiếp, cách v80a đổi màu nền.
4. Mở đầu các file: `js/ext/v80a-art.js`, `v83f-flow.js`, `v84w-ground.js`, `v82b-rung.js`, `v26-performance.js`, `v78h-hd.js`.

## Nơi làm
- Repo `harryle1001/Rubik-World`, thư mục `rubik-school-2d/`. Tách nhánh `codex/v90a-chuan` từ `main` mới nhất.
- Không đẩy thẳng `main`. Không đụng repo `rubik` (Claude đồng bộ sau khi chấm đạt).

## Không được làm
- Không sửa `tools/build/kiem-v90.mjs`, `docs/phong-cach-v90/CHUAN.md`, `sw.js`, `dist/` (dist và sw do `node build.js` sinh).
- Không xoá hay ghi đè ảnh gốc trong `assets/art-v83`, `assets/art-v84`, `assets/art-v80`.
- Không vẽ tay hình mới, không gọi AI tạo hình. Chỉ chuẩn hoá hình sẵn có bằng script.
- Không thêm lệnh vẽ mỗi khung. Không thêm nút nổi (luật v89a).
- Không đổi lối chơi, cốt truyện, dữ liệu học tập.

## Việc 1 — Script chuẩn hoá hình: `tools/art/v90-chuan-mau.mjs`
- Vào: mọi PNG trong `assets/art-v83/` (kể cả thư mục con), `assets/art-v84/ground/`, `assets/art-v84/nen/`, `assets/art-v84/npc/`, `assets/art-v84/games/`, `assets/art-v84/title/`.
- Ra: `assets/art-v90/<cùng đường dẫn con>/<cùng tên>.png`, cùng kích thước, cùng toạ độ. Chép kèm các file `atlas.json`.
- Thuật toán đúng theo CHUAN.md mục 4 (alpha 0/255, màu gần nhất trong 40 màu với trọng số 3·R² 4·G² 2·B², viền ngoài về bậc tối của dải, gạch nền ép về dải chất liệu). Không dither.
- Gạch nền `ground/*.png`: đổi kích thước về 128×128 (lọc điểm gần nhất) để chu kỳ lặp là bội của 32, nối liền 4 mép.
- Lưu PNG 8-bit có bảng màu. In bảng: tên file, số màu trước → sau, KB trước → sau.
- Chạy lại nhiều lần ra đúng kết quả cũ (không ngẫu nhiên). Dùng thư viện đã có trong `tools/build/node_modules` hoặc `sharp`/`pngjs` cài vào `tools/build`.

## Việc 2 — Lõi `js/ext/v90a-chuan.js` (thêm vào cuối FILES trong `index.html` và `tools/build/build.js`)
Khai báo đầu file, đúng tên:
```js
const V90 = { on: !/[?&]nov90(&|$)/.test(location.search), PHI: 1.61803, PX: 1, O: 32,
  BANG: [ /* 40 mã màu ở CHUAN.md mục 3.2, đúng thứ tự */ ], stat: {} };
try { window.V90 = V90; } catch (e) {}
```
Khi `V90.on`:
1. **Hình**: `V83F.dir`, `V84W.dir` và nơi nạp `art-v84/nen|npc|games|title` trỏ sang `assets/art-v90/...`. Thiếu file thì lùi về ảnh gốc và ghi `console.warn`.
2. **Tỉ lệ nguyên**: DPR × `cam.z` luôn là 1, 2 hoặc 3. Sửa chỗ v26 / v70f / v78h tự hạ độ nét để chỉ nhảy bậc nguyên (3 → 2 → 1). Canvas `image-rendering: pixelated`.
3. **Lớp màn hình v82b**: tắt tilt-shift, tia nắng, viền tối; sương chỉ khi `weather === 'suongmu'`, 1 lớp, alpha ≤ 0,16. `V82B.stat` phải phản ánh đúng (`tilt:false`, `fog:0`, `rays:0` lúc trưa nắng). Bạn đồng hành (mèo, cún, cú) và cỏ cao giữ nguyên.
4. **Ánh sáng v81l**: ban ngày không phủ gì. Sáng sớm, hoàng hôn, đêm chỉ phủ màu phẳng theo bậc alpha 0,1 / 0,16 / 0,26 / 0,42; quầng đèn dùng chấm Bayer.
5. **Nền (bọc `v84wPaintBase`)**:
   - bỏ nét viền `edgeCol` 10px và vạch đứt giữa đường;
   - mép cỏ↔đường đá, cỏ↔đường đất, cỏ↔cát, cát↔nước: mép rủ 1–3px theo biên dạng `v80aBuildProf` + viền tối 1px cùng tông ở phía chất liệu trên;
   - bờ nước: bỏ vòng `rgba(191,243,255,.28)`, thay bằng dải bọt 2px màu `#e4ecf4` + nước nông + nước sâu, ranh giới cứng;
   - cỏ: thêm cụm chi tiết từ atlas v80 (búi cỏ, hoa, sỏi), mật độ 1 cụm mỗi 8 ô, mọc theo mảng bằng nhiễu băm theo toạ độ thế giới, không mọc trên đường và trong khu;
   - tất cả nướng trong ô nền (`v46Paint` / `v46Tile`), gọi `v84wRebake()` một lần khi sẵn sàng.
6. **Bóng**: một hàm `v90Bong(g, x, y, w)` theo CHUAN.md mục 3.5; thay các chỗ vẽ elip bóng ở `v83f-flow.js:114`, `v83n-nature.js:221,283`, `v89b-song.js:35,71`, `v80aShadow`. Bóng không được thành mảng mực đặc sau khi v80a đổi màu.
7. **Chữ trong cảnh**: tải VT323 (Google Fonts, giấy phép OFL, bản có tiếng Việt) về `assets/fonts/VT323.woff2` + file giấy phép, khai báo `@font-face` trong `css/`, chờ `document.fonts.load('16px VT323')` trước khi nướng ô có chữ. Thêm vào danh sách tải trước của service worker qua `tools/build`.
8. `?nov90` trả mọi thứ về đúng như trước v90 (để so trước/sau).

Được sửa tối thiểu các file cũ (`v82b-rung.js`, `v84w-ground.js`, `v83f-flow.js`, `v83n-nature.js`, `v89b-song.js`, `v81l-light.js`, `v26-performance.js`, `v78h-hd.js`, `v80a-art.js`) khi không bọc hàm từ ngoài được. Mỗi chỗ sửa phải rẽ theo `V90.on`.

## Việc 3 — Khu mẫu: quảng trường cổng trường — `js/ext/v90a-d-cong.js`
Phạm vi: vòng tròn bán kính 424 quanh tâm đảo (`V46L.CX`, `V46L.CY`): cổng trường, Bảng Vàng, bục tượng 1-2-3, cổng Hội Chợ Khoa Học, bồn hoa, cây, đèn.
Xếp lại theo CHUAN.md mục 3.4:
- Trục chính: lối từ cổng Hội Chợ lên cổng trường, rộng 64, thông thoáng, đối xứng hai bên.
- Điểm nhấn: cổng trường. Bảng Vàng bên trái và bục tượng bên phải cân nhau qua trục, cách trục bằng nhau.
- Đèn đường: từng cặp đối xứng, cách nhau 110 dọc trục.
- Cây: bỏ cây đứng lẻ; gom thành 4 cụm (cây + bụi + hoa) ở 4 góc quảng trường.
- Bồn hoa: căn lưới 32, đối xứng.
- Dây cờ: không cắt ngang biển tên nhân vật; cọc cờ nằm trên lưới 16.
- Biển tên các tượng và nhân vật đứng sẵn không đè nhau, không bị vật che.
- Mọi toạ độ chân vật là bội của 16. Không vật nào chắn lối đi chính.
Vật nào do `map.js` hoặc lớp cũ vẽ cứng thì dời bằng dữ liệu nếu có, không thì ghi vào báo cáo, không viết lại hàm vẽ.

## Việc 4 — Build và tự kiểm
```
cd rubik-school-2d
node tools/art/v90-chuan-mau.mjs
cd tools/build && npm i && node build.js && cd ../..
node tools/build/serve.js . 8761        (để chạy nền)
node tools/build/kiem-v90.mjs            → phải in "KẾT QUẢ: ĐẠT", mã thoát 0
node tools/build/phonecheck.js           → không lỗi console, không mục mới bị đỏ
node bay20.mjs --nhe                     (cổng FPS của SEVERLAB) → FPS không thấp hơn bản main, giật < 1%
```
Chạy cổng trước khi sửa để lấy số gốc (bản main hiện trượt 10/12 mục).

## Tiêu chí đạt
1. `kiem-v90.mjs` đạt 12/12 mục, không sửa file cổng. Ngưỡng chính: khung hình ≤ 6.000 màu và ≤ 14,6% bản trước; bước chuyển mềm ≤ 0,382; góc màn ≥ 90% độ sáng giữa màn; DPR × zoom nguyên; ảnh `art-v90` 0 điểm ngoài bảng; không tải ảnh Flow gốc.
2. `phonecheck.js` sạch; `bay20.mjs --nhe` không tụt FPS.
3. Tổng dung lượng `assets/art-v90` nhỏ hơn tổng các ảnh gốc tương ứng.
4. `?nov90` cho hình giống hệt bản main.
5. Toàn bộ chữ hiển thị là tiếng Việt. Không khoá, token, `.env` trong commit.

Nếu một mục trượt chỉ vì ngưỡng không thể đạt một cách trung thực (ví dụ chữ khử răng cưa của trình duyệt), KHÔNG lách: giữ nguyên, ghi số đo và lý do vào báo cáo để Claude quyết.

## Nộp
- Đẩy nhánh `codex/v90a-chuan`, mở PR nháp vào `main`, tiêu đề `Rubik 2D v90a: một nét, khu mẫu cổng trường`.
- Chép `tools/build/v90-out/ghep-truoc-sau.jpg` và `ket-qua.json` vào `docs/phong-cach-v90/ket-qua-v90a/` trong PR.
- `docs/phong-cach-v90/BAO-CAO-v90a.md` tối đa 40 dòng: tóm tắt; bảng 12 mục cổng (đạt/trượt + số); bảng dung lượng hình trước → sau; FPS bay20 trước → sau; danh sách file cũ đã sửa; việc chưa làm được và lý do. Dòng cuối: `DIEM: X/10`.
- Không tự gộp PR. Claude chạy lại cổng rồi mới gộp.
