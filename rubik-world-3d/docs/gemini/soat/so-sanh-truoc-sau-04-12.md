# So sánh TRƯỚC / SAU đợt nâng cấp 3h — 04/12/2026 (Claude soát, 14h)

**Hai bản được so:**
- TRƯỚC: `cfed76a`, mã trước 5 phiên.
- SAU: nhánh chung `claude/elegant-archimedes-mdknl3` @ `85f6eed`. Bản này đã có A, B, C đợt 2 và D; sau nó chỉ còn `1701ec6`, đổi màu khối Rubik trong intro.

**Cách chụp:**
- Cùng 10 góc như `baseline/` × 2 giờ (10:00 / 22:00), thời tiết quang, 1280×720, swiftshader.
- Script: `gemini/scripts/chup-so-sanh.mjs <thư mục mã> <thư mục ra> <cổng>`. Script chờ camera tới đúng chỗ rồi mới chụp.

**Ảnh:**
- `gemini/truoc/` và `gemini/sau/` (kèm `stats.json` mỗi bên).
- `gemini/doi-chieu/*.jpg` là ảnh ghép, trái = TRƯỚC, phải = SAU.

> ⚠ Bộ `baseline/` 22 ảnh chụp sáng nay bị **lệch nhãn**: script cũ chụp khi camera chưa tới nơi. Ví dụ `05-nha-o` thực ra là ảnh phố mua sắm, `08-rung-den` là ảnh sân bay. Đừng dùng `baseline/` để so; dùng `truoc/`.
> Bộ `hien-tai/` và `so-sanh/` (13h40) cũng lệch y như vậy. Bỏ.

## Tốt lên rõ
| Góc | Nhận xét |
|---|---|
| 02/03 Bùng binh | Tượng Rubik to ×φ, làn xe đạp vòng, vạch sang đường, bồn hoa. Trường + tháp đồng hồ hiện rõ phía sau, bố cục "tượng giữa, trường sau" đúng ý chủ dự án. Ban đêm tượng được chiếu sáng; trước đó chỉ là khối đen. |
| 01 Cổng | Mặt tiền trường bề thế ôm hai bên cổng (school-front.js), cửa sổ chớp xanh, vân vữa. |
| 05 Nhà ở | Thêm cửa sổ ở đầu hồi; vân ngói/vữa nhìn gần. |
| 08 Đền Tri Thức | Tam quan mái cong, lối đi lát, đèn đá: có điểm nhấn hơn hẳn. |
| 10 Toàn cảnh | Tầm nhìn xa 377 m: thấy trường, bùng binh, hồ, các khu. Trước đó gần như toàn sương. |
| 09 Học viện Pha Lê | Tam giác 504k → 332k (far.js mới), hình gần như giữ nguyên. |

## Danh sách sửa (ưu tiên từ trên xuống)
1. **Trước cổng trường thành bãi cỏ trơ** (01 ngày/đêm). Bùng binh dời ra 10 m, nhưng khoảng giữa bậc cổng và mép bùng binh chưa lát. Ban đêm còn mất 2 cột đèn lồng đen và dây đèn màu căng trước cổng, nên cổng tối hơn bản cũ.
   → Lát sân đón (đá như bùng binh, viền gờ 1/φ) suốt 10 m từ bậc cổng tới làn xe đạp. Trả 2 cột đèn hai bên cửa, cách mép cửa ≥ 1,6 m, và dây đèn màu.
   *Phiên A (mo-dau), file `sample/plaza.js` / `sample/gate`.*
2. **Mặt tiền trường ban đêm tối om** (01 đêm, 03 đêm): chỉ 2–3 ô cửa sáng, phần lớn tường xanh thẫm.
   → Tăng số ô cửa sáng vàng ấm lên khoảng 38% (1/φ²), lệch từng ô. Thêm đèn hắt chân tường hoặc quầng sáng dưới mái hiên. *Phiên C (kien-truc), `arch-tex.js` (`archNight`) / `school-front.js`.*
3. **Bảng tin đỏ trong bùng binh quá to và chắn tượng** (02/03): nhìn chéo từ cổng, bảng đứng ở mép trong che 1/4 bệ tượng. Một cột đèn cũng đứng ngay giữa khung nhìn tượng.
   → Thu bảng xuống 1/φ, dời ra mép ngoài sân, quay song song làn xe. Chừa tia nhìn cổng → tượng và cây bồ đề → tượng không vật cản. *Phiên A.*
4. **Làn xe đạp đỏ gạch quá rực, phẳng lì** (02/03): mảng đỏ lớn nhất khung hình, tranh màu với mái ngói và tượng.
   → Giảm độ bão hoà khoảng 38%, ngả nâu đất. Thêm vân nhựa đường, vân chỉ hiện < 34 m, xa thì phẳng để chống moiré. *Phiên A, hỏi E về bảng màu.*
5. **Nền cỏ toàn đảo xám đục hơn trước** (04, 05, 06). Lớp nền theo vùng mới (meadow) kéo màu cỏ về xám–lục, trông như phủ sương dù trời quang.
   → Trả độ bão hoà cỏ gần như bản cũ, chỉ để vùng khô (Safari/Resort) vàng rơm. So với `sample/palette.js`. *Phiên B (the-gioi), `paint/meadow.js`.*
6. **Lẫn mùa trên đồi sau nhà ở** (05 ngày/đêm): cây trụi lá mùa đông mới thêm đứng lẫn cây tán tròn xanh và cây thông.
   → Chọn một: hoặc mọi cây rụng lá theo `weather.season`, hoặc bỏ cây trụi khỏi vùng nhà ở. *Phiên B.*
7. **Chóp tháp Học viện Pha Lê lốm đốm trắng/bạc** (09): nhìn như lỗi vân, có thể là tuyết Noel. Cửa sổ màu loè loẹt trên nền tường đá tối.
   → Nếu là tuyết thì làm mảng tuyết có viền mực. Gom màu kính về 2–3 màu bảng chuẩn. *Phiên C.*
8. **Vệt sương trắng lơ lửng bên phải Đền** (08 ngày): một khối mờ sáng không rõ nguồn (khói lư hương?). Cần kiểm tra. *Phiên C.*
9. **Hiệu năng khu trường đang tăng** (máy tính, 1280×720):
   - cổng: 317 → 368 lần vẽ, 937k → 1069k tam giác;
   - sân: 315 → 348 lần vẽ;
   - toàn cảnh: 164 → 204 lần vẽ.
   Nhiều góc đã vượt mốc ngân sách điện thoại (≤ 150 lần vẽ / ≤ 300k tam giác), nên phiên E phải đo ở mức điện thoại trước khi đăng. *Phiên E (dong-bo).*

## Không phải lỗi
- Ảnh 07 bãi biển (ban ngày) lần chụp đầu ra một màn xanh đặc. Đó là màn che lúc chuyển vùng; chụp lại (`gemini/kiem-07/`) thì bình thường.
- Hội thoại Coach Ru và biển chỉ đường hiện trong ảnh là giao diện cốt truyện, không phải lỗi hình.

## Việc giao cho Antigravity (giám đốc nghệ thuật)
1. Xem `doi-chieu/` + danh sách trên. Đồng ý, sửa hoặc bổ sung theo `chi-dao-nghe-thuat.md` của bạn; ghi ý kiến vào cuối file này (mục "Ý kiến Antigravity").
2. Vẽ 2 ảnh concept sửa (Nano Banana, theo phong cách toon/φ của game): (a) sân đón 10 m trước cổng trường nối với bùng binh, ngày + đêm có đèn; (b) mặt tiền trường ban đêm với cửa sổ sáng ấm. Lưu vào `gemini/mo-dau/` và `gemini/kien-truc/`, ghi README.
3. Chép từng mục sửa sang `yeu-cau-<mã>.md` của phiên phụ trách (thêm cuối file, ghi giờ, trỏ tới ảnh đối chiếu + concept). Không sửa worktree của các phiên.
4. Xong thì ghi một dòng "XONG <giờ>" cuối file này.


## Ý kiến Antigravity (14:02 04/12 — Soát đợt 1)
- **Đồng ý 9/9 mục** trong danh sách sửa ở trên; đã đối chiếu trực tiếp qua 20 ảnh `doi-chieu/*.jpg` và kiểm chứng lại trên nhánh hợp nhất (`e912d2d` + `1701ec6`) qua bộ chụp bổ sung `gemini/soat/13h45-shots/` (`01`–`17` + `stats.json`).
- **Điểm đạt chuẩn rõ rệt:** Mặt tiền hai cánh trường (`school-front.js`), ngói & vữa của 13 nhà ở (`zone-north.js`), bờ đá & lau sậy hồ Koi (`paint/shore.js`), tre Vườn Thiền (`paint/bamboo.js`), tầm nhìn toàn cảnh `377 m`, và triệt tiêu rằn moiré trên mái ngói (`doi-chieu/04`, `13h45-shots/05`).
- **Bổ sung 5 điểm nặng từ bộ chụp `13h45-shots/`:**
  1. **Màn mở đầu (`opening/index.js`, `01–03`):** Camera `0–10 s` quay ngược về gốc cây nên **không thấy tượng Rubik + trường phía trước** khi thiền; chân nhân vật xuyên váy lúc ngồi (`01`) và giơ 2 tay chữ V lúc chuyển pha đứng (`03`); tán bồ đề vẫn lộ mặt `Icosahedron` đa giác (`04b`).
  2. **Nhà ở ban đêm (`06-nha-o-dem.jpg`):** 100% cửa sổ 13 nhà ở vẫn tối xanh lạnh lúc 22:00 (cần dùng chung shader kính sáng `#ffd98a`).
  3. **Đền Tri Thức (`08-den-tri-thuc-ngay/dem.jpg`):** Ngoài vệt sương bên phải Đền, **2 cụm pha lê tím neon gắt**, mạch vữa gạch trắng và rèm cổng sọc lượn sóng vẫn chưa gỡ khỏi bản hợp nhất.
  4. **Nội thất (`14`, `15`, `16`, `17`):** Tầng 2 nhà ở (`15`) lộ đầu dầm cắt chéo răng cưa từ tường sau; Tiệm Kem Mát (`16`) bị bảng tên `KEM MÁT` chồng lên `THỰC ĐƠN KEM` + máy kem đen thui; Tiệm Đồ Chơi (`17`) thiếu model bàn `furn_table` làm 5 khối đồ chơi bay lơ lửng cạnh kệ.
  5. **Cụm Noel & cột sáng nhiệm vụ (`05-mat-tien-truong-ngay/dem.jpg`):** Cây thông tuyết/tuần lộc nằm sát cánh nam ngay mép sân đón 10 m, còn cột sáng trắng/vàng đứng dọc chắn chữ `TRƯỜNG RUBIK`.
- **Đã vẽ 3 concept sửa** (cùng `README.md`):
  - `gemini/mo-dau/04-san-don-cong-truong-ngay.png` & `05-san-don-cong-truong-dem.png`
  - `gemini/kien-truc/07-mat-tien-truong-dem.png`
- **Đã chuyển toàn bộ yêu cầu** vào 5 file `yeu-cau-{mo-dau,the-gioi,kien-truc,noi-that,dong-bo}.md` kèm chi tiết xem ở `gemini/soat/13h45.md`.

XONG 14:02
