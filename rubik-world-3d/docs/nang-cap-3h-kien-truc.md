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

## Đợt 2 (chạy tiếp theo yêu cầu phiên điều phối, 04/12)
| Phần | Nội dung |
|---|---|
| `site-extras.js` (mới, không sửa file khu khác) | **Đền Tri Thức**: tam quan mái ngói cong đầu đao (`rooms/vn.js vnRoof`) trên 2 cột cổng, 2 đèn lồng đỏ, tường gạch thấp mũ đá đúng theo hàng va chạm sẵn có, lối gạch Bát Tràng ô 1/φ, lư hương đồng 3 chân + 3 nén nhang sáng đêm, 2 đèn đá kiểu đình. **Sân bay**: đài kiểm soát cao φ⁶ ≈ 18 m (gờ mỗi 3,4 m, ô cửa xoắn, ca-bin kính 8 mặt, ban công lan can, mái nón, ăng-ten, đèn hiệu đỏ) ở đầu tây, cách mép đường băng 14 m. **Ga Đảo Rubik**: mái che kính khung sắt có diềm sắt lượn trên cửa phía phố, 2 cột đèn ga, 2 chậu cây. Mỗi công trình 2 lưới (khối + đèn). |
| làng nổi (`zone-extra.js` E) | cọc nhà sàn dưới sảnh (13) và mỗi biệt thự (8); 2 giàn phơi lưới (3 cọc + xà + lưới ô 0,26 m + phao cam) ngoài đầu 2 nhánh bến, không chắn lối. |
| nhà thể chất (`zone-east.js`) | sân thềm đá 4,2·φ², 2 cột cờ băng rôn 4 màu Rubik, 2 cột đèn sân. |
| `arch-tex.js` | tuỳ chọn `stone:false` (bỏ vân đá khối nơi lẫn đá tự nhiên); gắn vân cho `regions/` (vùng mới), gỗ Làng chài (`sea/village.js`), làng nổi/Hoa Phượng/resort dùng `stone:false`. |
| sửa lỗi | lưới dựng bằng `position/rotation` phải `updateMatrixWorld()` ngay: bộ ẩn-xa của town-buildings đọc tâm bao lúc dựng → trước đó ẩn nhầm mái che ga khi đêm. |

Ảnh: `den-8h/21h`, `san-bay-thap-8h`, `lang-noi-gan-8h`, `nha-the-chat-8h`, `ga-8h/21h` (`*-truoc` = nhánh chung trước phiên C, `*-sau`). Cảnh khai báo `docs/shots/kien-truc/views-dot2.json`.

Draw call (max 800 ms): đền 254 → 252–210 (đêm), sân bay 192 → 202, làng nổi 68 → 68, ga 253 (trước không đo).

Kiểm thử đợt 2 (cổng riêng 3021, chạy lần lượt): `collide-test --sweep` 2832 s / đủ các điểm tới hải đăng → **1 ca xuyên duy nhất là nhà chứa máy bay (127, 140) — ca có sẵn**; ca đồi (5,-255) của đợt 1 không lặp lại.

Full-playtest đợt 2 (desk, :3021): 12 đạt / 21 lỗi. Ca `walk` kẹt ở điểm xuất phát như bản gốc (đã đối chứng đợt 1). Từ ca `train` trở đi người chơi còn ở trên tàu (mọi toast sau đều "Chào mừng lên Tàu Pha Lê") → các ca academy/house/class/forest/destiny/lighthouse/village/slopes/bike/swim/ledge/emotes/ferry/time/photo lỗi dây chuyền, không thuộc khu kiến trúc; cần phiên E chạy lại trên :3000 khi máy rảnh.

## Đợt 3 — mặt tiền trường ban đêm (theo soát hình 04/12, mục 2)
- Vấn đề: mặt tiền trường ban đêm tối om, tường xanh thẫm, hành lang vòm đen.
- `arch-tex.js`: thêm **đèn hắt tính trong shader** (`archMat({ wash: true })`, `addWashLight(x, y, z, kiểu)`, tối đa 36 nguồn). Kiểu 0 = đèn hắt chân tường (nón sáng lên mặt đứng, cao ~5 m), kiểu 1 = đèn treo (quầng cầu 2,4 m). Chỉ tính khi đêm (`uArchNight > 0,02`), chỉ ở vật liệu có cờ `wash` → không ảnh hưởng toà khác. Kính cửa sổ: ô sáng 68 % → 61,8 % nhưng ô tắt vẫn ấm nhẹ (giữ nhịp lệch từng ô).
- `school-front.js`: 7 đèn hắt chân cột vòm + 8 đèn treo giữa nhịp hành lang mỗi cánh, 2 đèn hắt góc đá mỗi lầu tháp (34 nguồn). Hộp đèn đồng + mắt kính sáng nằm trong 2 batch có sẵn.
- **0 draw call mới**, 0 PointLight; thêm ~40 hộp nhỏ (~0,5k tam giác).
- Ảnh: `docs/shots/kien-truc/truong-den-21h-truoc.jpg` / `-sau.jpg`, `truong-den-gan-21h-sau.jpg`, `truong-den-gan-8h-sau.jpg` (ban ngày không đổi).
- Cổng (sample/gate.js, phiên A) vẫn tối hơn hai cánh; nếu muốn đồng bộ thì đổi vật liệu cổng sang `archMat({ ground: Y, wash: true })` và gọi `addWashLight` ở chân 4 trụ cổng (còn 2 chỗ trống trong 36).
- Kiểm thử (cổng riêng 3022, 1 Chrome mỗi lúc): collide `--sweep` 49 phút: cửa 86/86, 1 ca xuyên (aqua resort −209, −53, đã có từ trước). Full-playtest 20/36 đạt (lần trước 12/33); ca walk nay đạt. Lần chạy dài có lỗi "getProgramInfoLog null" (mất ngữ cảnh WebGL lúc máy bận); chạy lại `mg,balloon` và `balloon,time` trên bản mới: 0 lỗi, đều đạt, giống bản gốc (cổng 3023).
