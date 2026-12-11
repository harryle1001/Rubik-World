# v85 · Đề chung: khai điểm "bấm E" cho mọi vật chơi được

Lõi: `js/ext/v85e-act.js` (nhánh `v85-core`) — đọc phần chú thích đầu file. Mẫu: `js/ext/v85e-d-truong.js` (Sân Rubik).
Mỗi việc chỉ sửa **1 file** `js/ext/v85e-d-<nhóm>.js`. Không sửa lõi, `index.html`, `dist/`. Thiếu gì ở lõi → BAO-CAO.md mục "Cần lõi thêm".

## Chuẩn bị
```
git -C "E:/CLAUDE CODE/rubikschool2d" worktree add "E:/CLAUDE CODE/rubikschool2d-v85e-<nhóm>" -b antigravity/<tên việc> v85-core
cd "E:/CLAUDE CODE/rubikschool2d-v85e-<nhóm>"; git config merge.jsonunion.driver "node tools/git/json-union.js %O %A %B"
git merge --no-edit <các nhánh dữ liệu đặt vật của nhóm — ghi trong đề việc>     # để có vật Flow đã đặt trong khu
node tools/build/serve.js . <CỔNG>
```
Nhánh bảng vật sân chơi `antigravity/20261206-195826-do-hoa-rubik-2d-v85-bang-vat-flow-san-choi-ngoai-` (khoá atlas `v85-choi`) đang vẽ: có commit thì merge vào, đặt thêm vật sân chơi bằng `v83fDat(khu, [[tên, u, v, {tu:'v85-choi'}]])` NGAY TRONG file `v85e-d-<nhóm>.js` của mình (lệnh v83fDat gọi ở file nào cũng được), rồi khai điểm E cho chúng. Chưa có thì làm với vật đang có, ghi lại để vòng sau bổ sung.

## Khai gì
1. **Mọi** vật trong khu mà người thật có thể chơi / ngồi / leo / nằm: ghế, bậc, xích đu, cầu tuột, xà, thang, cây có thang, vách đá, lưới, bạt nhún, bập bênh, đu quay, chòi, ụ đất, mỏm đá ven biển, cầu gỗ, thuyền neo (ngồi), võng…
2. Chọn `kieu` đúng (ngoi, du, treo, nhun, quay, bap-benh, ngam, leo, cau-tuot, lam). Vật lớn khai `ray` theo hình vẽ thật (mở `assets/art-v83/<khoá>.png` xem dáng): chân thang → đỉnh; cầu tuột: `ray` = thang, `ray2` = máng trượt. Điểm ray tính TỈ LỆ trong hộp vật (0..1).
3. Điểm không gắn vật (bãi cỏ nằm ngắm mây, bờ ao ngồi câu, mép vách núi…) → `{khu, u, v, kieu, nhan}`. Bờ nước ngồi câu: `kieu:'lam'` + `nhan:'Câu cá'` + `chay: a => typeof v85sCau === 'function' && v85sCau(a)` (việc câu cá sẽ viết hàm này).
4. `nhan` tiếng Việt ngắn có động từ ("Chơi cầu tuột", "Leo vách đá", "Nằm ngắm mây"); `loi` câu vui riêng cho vật đặc biệt.
5. Mật độ: khu nào cũng phải có ít nhất 3 điểm E; khu sân chơi / công viên ≥ 8.

## Tự kiểm (bắt buộc)
- Chơi thật từng điểm: đi tới → thấy gợi ý "E · …" → bấm E (máy tính) và nút E (điện thoại 390×844, 844×390) → động tác đúng (leo theo thang, trượt theo máng, đu đúng ghế) → E hoặc đi để thôi → nhân vật đứng lại đúng chỗ, không kẹt trong vật.
- Không điểm E nào giành chỗ với cửa / bảng sáng / trò chơi cũ (cửa luôn ưu tiên — kiểm vẫn vào được cửa).
- `__dbg("v85eDs('<khu>')")` liệt kê đủ; console không lỗi mới; FPS không tụt quá 3.
- Ảnh: mỗi khu ≥ 2 ảnh đang chơi; 1 đoạn ghi hình ngắn cầu tuột/xích đu nếu có. BAO-CAO.md: bảng khu → số điểm E, kiểu; tự chấm, dòng cuối `DIEM: x/10`.
