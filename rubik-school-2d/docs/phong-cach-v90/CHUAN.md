# v90 · CHUẨN PHONG CÁCH GỐC — Rubik School 2D

Bản gốc do Claude viết ngày 13/12/2026. Mọi hình, mọi khu, mọi prompt Flow từ nay theo file này.
File này nối tiếp `docs/art-v80.md` (32 màu, ô 32, viền cùng tông) và `docs/v81c-nhan-vat.md`. Chỗ nào khác nhau thì file này thắng.

## 1. Vì sao game đang xấu (số đo ngày 13/12, điện thoại ngang 844×390)

| Nguyên nhân | Số đo | Ảnh hưởng |
|---|---|---|
| Hình Flow v83/v84 là ảnh thu nhỏ mịn, không phải pixel art thật | mỗi tấm 9.000–45.000 màu, không có lưới điểm ảnh (v80: 33 màu) | cạnh nhoè, lệch nét với nhân vật và nền v80 |
| Nền Flow v84w cố ý bỏ qua bảng 32 màu, mép đường chỉ là nét nâu 10px | gạch nền 1.700–2.200 màu | cỏ phẳng, không có mép cỏ/đất/nước |
| Lớp v82b: tilt-shift, sương, viền tối | góc màn chỉ còn 40–49% độ sáng giữa màn, khung hình 104.000–137.000 màu | nhoè, bạc màu, tối |
| v26 tự hạ độ nét về số lẻ | DPR × zoom = 1,25 hoặc 1,5 | điểm ảnh to nhỏ không đều |
| Chữ trong cảnh dùng phông mạng VT323, mất mạng thì ra phông trơn | — | chữ trơn nằm trên hình pixel |
| Vật rải ngẫu nhiên theo tỉ lệ u,v, không theo lưới | — | cảnh rối, không có điểm nhìn |

Ảnh hiện trạng: `hien-trang.jpg`.

## 2. Nguyên tắc rút từ game mẫu (Stardew Valley)

Chỉ lấy nguyên tắc. Không chép hình, tên, nhân vật, bản đồ của game đó.

1. Một lưới duy nhất: mọi thứ vẽ trên cùng một cỡ điểm ảnh và phóng lên bằng số nguyên. Không có vật nào nét hơn hay mờ hơn vật bên cạnh.
2. Ít màu, có dải: mỗi chất liệu một dải 4–5 bậc, bậc tối ngả lạnh (lam, tím), bậc sáng ngả ấm (vàng). Không tô chuyển mượt.
3. Viền cùng tông, không viền đen: vật tách khỏi nền nhờ viền đậm của chính màu nó.
4. Nền yên, vật nổi: cỏ tương phản thấp, chi tiết thưa; vật thể tương phản cao hơn nền một bậc.
5. Mép chất liệu luôn có ô chuyển tiếp: cỏ phủ lên đất, đất viền bờ nước, không có đường cắt thẳng tắp.
6. Xếp cảnh theo cụm trên lưới: cây đi theo nhóm 3–5, hoa bám chân rào, đèn cách đều, lối đi dẫn tới điểm nhấn, chừa khoảng trống để đi.
7. Bóng đơn giản, cùng một kiểu cho mọi vật. Không hậu kỳ làm mờ. Sáng tối theo giờ chỉ là một lớp phủ màu phẳng.
8. Giao diện và chữ cũng là pixel: phông điểm ảnh, khung gỗ/giấy cùng bảng màu.

## 3. Luật khoá

### 3.1 Cỡ điểm ảnh và lưới
- `V90.PX = 1`: 1 điểm ảnh hình = 1 đơn vị thế giới (đúng với atlas v80 và nhân vật 24×40 của v81c).
- `V90.O = 32`: ô nền 32×32. Đồ vật đặt chân trên lưới 16. Vật lớn (nhà, cổng) căn lưới 32.
- Ra màn hình: DPR × zoom phải là số nguyên 1, 2 hoặc 3. Máy yếu hạ từ 3 xuống 2 xuống 1, không dùng 1,25 / 1,5. Canvas để `image-rendering: pixelated`, `imageSmoothingEnabled = false`.
- Không vẽ sprite ở tỉ lệ lẻ. Tuỳ chọn `s` của `v83fDat` chỉ nhận 1 hoặc 2. Muốn vật to hơn thì vẽ bản to.

### 3.2 Bảng màu `V90.BANG` (40 màu)
32 màu v80 giữ nguyên:
`#1f2433` · cỏ `#2c5e3b #3e8045 #5aa24d #7fc25c #b4e07a` · cỏ úa `#7d8a3a #a8a64a` · đất/gỗ `#5a3b2e #84553a #b07a4c #d3a46a` · cát `#e6c98a #f2dfac #fbf1d3` · đá `#4a5066 #6e7690 #9aa2b8 #c8cedd` · tuyết `#e4ecf4 #ffffff` · nước `#1f4f8f #2f74c0 #4aa3e0 #8fd3f4` · nắng `#c75b2c #e8913a #f4c04e` · nhấn `#d8483e #ff9fc0 #8b5fc0 #6b2f4a`

8 màu thêm, chỉ dùng cho vật thể và nhà cửa, không dùng cho nền:
đỏ đậm `#a3312f` · gạch `#a8553a` · hồng đậm `#d9628f` · tím đậm `#5b3d8f` · ngọc `#3fb5a8` · ngọc đậm `#23806f` · vàng sáng `#ffe58a` · da sáng `#f6c9a0`

- Ảnh trong `assets/art-v90/` chỉ chứa 40 màu này, alpha chỉ 0 hoặc 255. Không dither ngẫu nhiên; chuyển bậc dùng chấm Bayer 4×4.
- Phân bổ diện tích trong một khung hình: nền (cỏ, đường, nước) khoảng 61,8%, vật thể 38,2%; màu nhấn (đỏ, hồng, tím, vàng sáng) không quá 1/φ⁴ ≈ 14,6%.
- Viền 1px bằng bậc tối nhất của dải màu vật đó (bảng viền ở `art-v80.md`). Chỉ điểm tối nhất mới dùng `#1f2433`.

### 3.3 Nền và ô chuyển tiếp
- Nền của mọi khu lấy từ một bộ gạch đã chuẩn hoá màu (cỏ 4 mùa, đất, đá lát, cát, nước nông, nước sâu), chu kỳ lặp là bội của 32.
- Thứ tự chồng: cỏ > tuyết > đất > cát > đá lát > nước. Chất liệu nằm trên phủ mép rủ 1–3px không đều lên chất liệu dưới, kèm viền tối 1px cùng tông ở phía chất liệu trên. Dùng lại biên dạng mép của atlas v80 (`v80aBuildProf`, nhóm `trans`).
- Bờ nước: viền cát hoặc đất 1 ô, rồi dải bọt sáng 2px, rồi nước nông, rồi nước sâu. Không dùng vòng tròn mờ alpha.
- Cỏ không để phẳng: mỗi 8 ô có 1 cụm chi tiết (búi cỏ, hoa nhỏ, sỏi) lấy từ atlas v80, mọc theo mảng (dùng nhiễu, không rải đều), không mọc trên đường. Nướng vào ô nền, không tốn gì mỗi khung.
- Đường: rộng theo bội 16 (32, 48, 64). Hai mép có viền và mép cỏ rủ. Bỏ vạch đứt giữa đường đi bộ.

### 3.4 Xếp cảnh
- Mỗi khu có 1 điểm nhấn (cổng, tượng, nhà chính) đặt trên đường 0,382 hoặc 0,618 của khung nhìn khi nhân vật đứng ở lối vào.
- Vật trang trí theo cụm: cây lớn + bụi + hoa, 3–5 vật một cụm, các cụm cách nhau 110 hoặc 178. Không có vật đứng lẻ giữa bãi cỏ.
- Vật lặp (đèn, cờ, ghế, rào) cách đều theo thang 68, 110, 178 và đối xứng qua trục lối đi chính.
- Chừa ít nhất 61,8% diện tích khu là chỗ đi được. Lối đi chính rộng tối thiểu 64, không có vật chắn.
- Không vật nào đè lên biển tên, bảng, nhân vật đứng sẵn. Biển tên nhân vật không đè nhau.
- Vật cao che nhân vật thì xếp theo y (đã có trong `extSprites`), chân vật nằm trên lưới 16.

### 3.5 Bóng
- Một kiểu cho mọi vật: elip mực `rgba(31,36,51,.2)`, mép cứng, rộng bằng bề ngang vật chia φ, dẹt 1:3, lệch 1px về dưới-phải, sát chân.
- Bóng vẽ sau bước đổi màu của v80a, hoặc nướng bằng chấm caro 50% màu bậc tối của nền. Không để bóng bị bảng màu làm thành mảng mực đặc.

### 3.6 Lớp màn hình
- Tắt hẳn: tilt-shift, tia nắng xiên, viền tối.
- Sương: chỉ khi thời tiết là sương mù, 1 lớp, alpha tối đa 0,16.
- Sáng tối theo giờ: một lớp phủ màu phẳng cả màn (đêm phủ lam `#1f4f8f`, hoàng hôn phủ cam `#e8913a`), alpha theo bậc 0,1 / 0,16 / 0,26 / 0,42. Đèn là quầng sáng chấm Bayer, không phải gradient mượt.
- Mưa, tuyết, lá rơi: hạt 1–2px màu trong bảng, giữ nguyên.
- Hiệu ứng động theo thang 162, 262, 424, 686 ms.

### 3.7 Chữ
- Chữ trong cảnh (biển, bảng, tên): phông VT323 đặt sẵn trong `assets/fonts/` (giấy phép OFL, có đủ dấu tiếng Việt), cỡ 16 hoặc 26, toạ độ nguyên. Không phụ thuộc mạng.
- Chữ giao diện HTML: cỡ theo thang 10, 16, 26, 42; trên điện thoại không dưới 16.

### 3.8 Hiệu năng (không được đổi lấy đẹp)
- Mọi thứ ở mục 3.3–3.5 nướng vào ô nền. Không thêm lệnh vẽ mỗi khung.
- Ảnh chuẩn hoá lưu PNG 8-bit có bảng màu (nhẹ hơn ảnh RGBA hiện tại). Tổng dung lượng tải không tăng.
- Cổng FPS: `bay20.mjs --nhe` trên SEVERLAB không thấp hơn bản trước đó.

## 4. Cách đưa hình cũ về chuẩn (bằng script, không vẽ lại)
1. Alpha: ≥ 128 thành 255, còn lại thành 0.
2. Mỗi điểm ảnh về màu gần nhất trong `V90.BANG` (trọng số 3·R², 4·G², 2·B² như `v80aBuildLut`). Không dither.
3. Điểm ảnh mép ngoài của vật (kề vùng trong suốt) hạ về bậc tối nhất của dải màu nó.
4. Gạch nền: sau bước 2, ép về dải màu của đúng chất liệu (cỏ chỉ dùng dải cỏ, đá chỉ dải đá) để nền yên.
5. Ghi ra `assets/art-v90/` cùng tên, cùng toạ độ atlas. Ảnh gốc giữ nguyên để so.

## 5. Hình mới bằng Flow (khi cần)
Khu mẫu không cần hình mới. Khi nhân bản mà thiếu vật, dùng prompt gốc này rồi chạy script mục 4:

> Pixel art sprite sheet for a top-down 3/4 school adventure game. True low-resolution pixel art: every pixel is a crisp square on one uniform grid, hard edges, no anti-aliasing, no blur, no smooth gradients, no glow. Limited palette of about 40 soft bright colours: greens, warm browns, sand, slate greys, sky blues, with small accents of red, pink, purple and yellow. Each object has a 1-pixel darker outline in its own hue, never pure black. Sunlight from the upper left; shading in 3 flat steps with small checker dithering. Objects stand separately on a plain flat `#fbf1d3` background, well spaced, not touching, no ground, no shadows, no text, no logos, no frame. Subject: [DANH SÁCH VẬT]. Scale reference: a child character 24 pixels wide by 40 pixels tall in the lower-left corner.

## 6. Cổng chấm
`node tools/build/kiem-v90.mjs` (máy chủ thử 8761 đang mở) so bản `?nov90` với bản mặc định ở cổng trường, 12h trưa, trời nắng. Ra `tools/build/v90-out/ghep-truoc-sau.jpg` và `ket-qua.json`. Đạt khi cả 12 mục đạt. Ngưỡng nằm trong file cổng; không ai ngoài Claude sửa file đó.

## 7. Nhân bản sang khu khác (việc sau, cho Sonnet/Anti/Codex)
Mỗi khu một việc nhỏ: (1) xếp lại vật theo mục 3.4 trong file dữ liệu `js/ext/v90?-d-<khu>.js`; (2) chạy cổng với `--khu x,y`; (3) nộp ảnh ghép. Không sửa lõi `v90a-chuan.js`.
