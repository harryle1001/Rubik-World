# v83f · Đặt vật Flow vào từng khu — đề chung cho các việc thi công

Nhánh gốc: `v83f-flow` (lõi do Claude viết). **Không sửa** `js/ext/v83f-flow.js`, `index.html`, `sw.js`, `dist/`, `tools/` — thiếu gì ở lõi thì ghi vào BAO-CAO.md mục "Cần lõi thêm".
Mỗi việc chỉ sửa **đúng 1 file dữ liệu** của mình: `js/ext/v83f-d-<nhóm>.js` (đã có sẵn trong FILES).

## Chỗ làm (các việc chạy song song → mỗi việc 1 worktree + 1 cổng riêng)
```
git -C "E:/CLAUDE CODE/rubikschool2d" worktree add "E:/CLAUDE CODE/rubikschool2d-v83-<nhóm>" -b antigravity/<tên việc> v83f-flow
cd "E:/CLAUDE CODE/rubikschool2d-v83-<nhóm>" && node tools/build/serve.js . <cổng>     → http://localhost:<cổng>
```
Không chuyển nhánh trong `E:/CLAUDE CODE/rubikschool2d` (phiên khác đang dùng). Chế độ dev nạp thẳng file js → sửa xong tải lại trang là thấy, không cần build.

## Cách ghi
```js
v83fDat('rubik', [
  ['ke-rubik', .12, .2],                    // tên vật, u, v  → CHÂN vật (giữa đáy) theo tỉ lệ 0..1 trong hình chữ nhật khu
  ['cay-chau', .9, .95, {s:1.2, lat:1}],    // tuỳ chọn: s cỡ · lat:1 lật ngang · bong:0 bỏ bóng · nen:1 nằm sát đất (thảm, vạch sân)
  ['ghe-do', .5, .5, {tu:'rubikyard'}],     //           tu: lấy vật từ atlas khu khác
]);
```
- Tên vật + cỡ từng khu: `__dbg("v83fTen('<khu>')")` trong console (hoặc `assets/art-v83/atlas.json`); xem hình: `assets/art-v83/<khu>.png`.
- Cảnh mẫu cần bám theo: `assets/art-v83/canh/<khu>.jpg` (ảnh toàn cảnh Flow của khu) — bố cục trong game phải gợi lại cảnh đó.
- Vào game thử (localhost): console `__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame()')`,
  rồi `__dbg("v83fDi('<khu>')")` để tới khu, `__dbg("cam.z = 1.3")` để phóng. Tắt lớp để so trước/sau: thêm `?nov83f`.
- Khu mẫu đã làm: `rubikyard` trong `v83f-d-truong.js`.

## Luật đặt vật
1. Vật cũ của khu (bàn ghế, dụng cụ có chỗ ngồi / va chạm / trò chơi) vẫn chạy như cũ — **không che** cửa, lối đi, chỗ ngồi, bảng tên, điểm bấm trò chơi. Vật Flow đặt vào chỗ trống, sát tường, góc, viền khu; muốn thay vật cũ xấu thì đặt vật Flow cùng loại **đè đúng lên** nó.
2. Vật Flow không có va chạm → không đặt vật to giữa lối đi (nhân vật sẽ đi xuyên qua, trông sai).
3. Tỉ lệ vàng φ = 1.618: vật chính của khu đặt trên đường 0.382 / 0.618; cỡ `s` chỉ dùng 0.618, 1, 1.272, 1.618; mật độ: vùng trống ≈ 61.8%, vật ≈ 38.2%; khoảng cách giữa các cụm theo thang 26 / 42 / 68 px.
4. Mỗi khu 12–26 vật, dùng gần hết bảng vật của khu; không lặp một vật quá 3 lần (trừ ghế, cờ, cây).
5. Vật trang trí treo cao (dây cờ, đèn lồng) đặt `bong:0`.
6. Vật trong atlas bị cắt hỏng (dính nền, mất nửa, dính vật khác) → KHÔNG dùng, liệt kê tên vào BAO-CAO.md mục "Vật hỏng".

## Tự kiểm (bắt buộc, tự chấm theo antigravity-viec/thang-diem.md; < 9 sửa tiếp, tối đa 3 vòng)
- Mỗi khu chụp 2 ảnh `cam.z = 1.3`: có lớp và `?nov83f` (trước/sau) → `ket-qua/<việc>/<khu>-sau.jpg`, `<khu>-truoc.jpg`.
- Đi bộ qua khu ở 390×844 và 844×390: không vật nào che cửa/điểm bấm, nhân vật đi sau vật bị che đúng, console không lỗi mới (so với `?nov83f`).
- FPS đứng yên trong khu không thấp hơn `?nov83f` quá 3 khung/giây. Trình duyệt chạy GPU (`--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`).
- Commit chỉ file dữ liệu của mình lên nhánh `antigravity/<tên việc>`; BAO-CAO.md: bảng khu → số vật, điểm tự chấm, vật hỏng, cần lõi thêm.
