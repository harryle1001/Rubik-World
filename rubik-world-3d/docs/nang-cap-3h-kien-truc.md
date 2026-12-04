# Nâng cấp 3h — phiên C "kien-truc": mặt ngoài công trình (04/12/2026)

Concept Gemini (tạo bằng Gemini cho dự án): `docs/gemini/kien-truc/truong-concept.jpg` — toà Đông Dương 3 tầng, tháp đồng hồ, 2 cánh dài, quảng trường bùng binh Rubik phía trước.

## Đã làm
| Phần | Nội dung |
|---|---|
| `arch-tex.js` (mới) | Vân vật liệu nhìn gần tự vẽ (không tải ảnh, 256² RGBA: vữa · đá khối có mạch · ngói vảy từng hàng · ván gỗ). Chọn vân theo **màu đỉnh bảng chuẩn** (ngói đỏ → ngói, gỗ → ván, đá kem → vữa, đá xám ấm → đá khối; màu khác phẳng). Chiếu 3 mặt theo toạ độ thế giới, **2 tỷ lệ cách φ³**, mipmap + anisotropy, **mờ hẳn trước 34 m** (xa không moiré). Rêu/ố chân tường ≤ 0,7 m, vệt mưa mờ. Kính: phản chiếu trời theo góc nhìn (ngày), **sáng vàng ấm lệch từng ô khi đêm** (`archNight` ← `sky.state.night`). Chỉ gắn cho lưới kiến trúc → **0 draw call mới**, không đụng shader toon chung. |
| | Gắn cho: trường + cổng (`zone-school`, `sample/gate`), nhà ở, phố Đà Lạt, khu đông (thư viện, phố mua sắm, nhà thể chất…), trang trại, làng nổi (E), Học viện Hoa Phượng (G), resort (H), thân tháp hải đăng, ngoại thất + mặt tiền Học viện Pha Lê. |
| chống rằn | `sample/facade.js` `archWindow`/`blindArch`/`wallBody`: các lớp kính – bóng trong – khung vòm – song – chớp trước cách nhau 2–5 **mm** → nay ≥ 2 cm; gờ diềm trán không còn trùng đáy với diềm (z-fighting dưới mái). |
| `school-front.js` (mới) | **Mặt tiền trường bề thế** (khung nền màn mở đầu): 2 cánh 2 tầng × 21 m (Fibonacci), sâu φ³; trệt hành lang vòm cuốn 8 nhịp φ² + cột tròn đế đá (đi bộ được, chỉ cột chặn), lầu cửa sổ vòm có chớp + bậu + bồn hoa + lan can con tiện, gờ ban công, phào răng cưa, mái 4 mái ngói cong đầu đao, máng xối + ống thoát, 7 đèn tường đồng/cánh; mặt sau có cửa sổ nhìn vào sân. 2 **lầu tháp 3 tầng** vuông φ⁴ ≈ 6,85 m, góc đá chẻ so le 13 viên, cửa đôi gỗ + 3 bậc 0,15 × 0,39 + ô văng đá + 2 đèn, **tháp đồng hồ** quay ra quảng trường. Mặt trước thẳng mép bậc cổng (`GATE3.x − 3`) → giữ đúng **10 m tới mép bùng binh** của phiên mở đầu. 4 draw call, ~30k tam giác. Bỏ cây phượng chồng nền (`inFront`). |
| Noel | `paint/noel.js` chỉ dời `NOEL.tree` tây 3,4 m (chừa cánh nam). Đã báo phiên mở đầu (yeu-cau-mo-dau.md). |
| 13 nhà ở | `zone-north.js house()`: chân đá 0,5 m + gờ, cửa sổ đố kính chữ thập + bậu đá + mi cửa (lớp cách ≥ 2 cm), **hiên trước 2,1 m** (sàn đá, 4 cột cách cửa ≥ 1,6 m, mái ngói, xà gỗ, 2 đèn tường, hòm thư, chậu cây) cho nhà chưa có hiên riêng, ống khói gạch + máng xối + ống thoát cho mái dốc. |
| phiên D | `zone-east.js`: `ctx.townBigDoors` cho Thư viện + Nhà thi đấu (theo yeu-cau-kien-truc.md). |

## Ảnh trước/sau (`docs/shots/kien-truc/*-truoc.jpg` / `*-sau.jpg`)
- Trường: `truong-mat-tien-8h/21h`, `truong-cheo-8h/21h`, `truong-gan-8h` (cột vòm + vân vữa/đá nhìn gần), `truong-lop-8h/21h` (kính đêm sáng ấm).
- Nhà ở: `nha-o-8h`, `nha-o-gan-8h`, `nha-o-21h`. Khu xa: `lang-noi-8h`, `resort-8h`, `hoc-vien-phuong-8h` (vân chỉ hiện < 34 m nên ảnh xa gần như không đổi — đúng thiết kế).
- Cảnh khai báo ở `docs/shots/kien-truc/views*.json` (có `hour`, `cam`).

## Số đo (ANGLE d3d11 1280×800, max trong 800 ms, gồm bóng)
| Cảnh | Trước | Sau |
|---|---|---|
| mặt tiền trường 8h | 345 call / 1031k | 382 / 1057k |
| chéo trường 8h | 263 / 743k | 273 / 791k |
| gần cánh trường | 265 / 714k | 273 / 770k |
| nhà ở gần | 114 / 259k | 151 / 367k* |

*nhiễu đo lớn (cùng bản dựng chạy 2 lần lệch 185 ↔ 273 call, máy đang chạy 5 phiên); phần mới khu trường = 4 lưới (+ bóng), khu nhà = 0 lưới mới (gộp vào Batch homes) — trong ngân sách ≤ 55 call/khu.

## Kiểm thử
- `collide-test --sweep` (máy chủ riêng :3021; máy tải nặng → dừng ở 1500 s): không có ca xuyên ở khu trường/nhà ở; 1 ca "XUYÊN run thẳng town-hills (5,-255)" ở đồi phía bắc — khu không sửa; cần chạy lại toàn bộ trên :3000.
- `full-playtest --size=desk`: ca `walk` kẹt tại điểm xuất phát (-65,9); **bản gốc nhánh chung cũng đứng yên y hệt** khi thử phím W → không do kiến trúc mới. Khoá :3000 bị giữ suốt phiên nên chạy trên cổng riêng 3021/3022.

## Còn dở
- Ga tàu (mái vòm sắt kính ngoài trời), sân bay (đài kiểm soát), nhà thể thao, đền (mái cong nhiều tầng, lư hương), làng nổi (nhà sàn, lưới phơi): mới có vân vật liệu, chưa thêm khối mới.
- Model Blender tháp đồng hồ/đình chưa làm (dựng bằng code đủ đẹp ở tầm nhìn từ quảng trường).
- `regions/`, `sea/village.js`, khu F (safari) chưa gắn arch-tex: lẫn đá tự nhiên trong cùng Batch → vân đá khối sẽ sai trên đá tảng; cần tách Batch đá trước.
- Sọc ngói roof/roofL theo hàng (`hipRoofPlus` N=8) giữ nguyên, chênh màu ±φ¹ (đúng luật phiên E); vân ngói tự mờ > 34 m.
