# v81c · Soát vòng 1 (Antigravity, Claude Opus bên Anti) → Claude sửa

Báo cáo gốc: `antigravity-viec/ket-qua/20261205-035643-…-kiem-vong-1-net-v80/BAO-CAO-vong1.md` (+ `loi-01..08.png`).
Kết luận vòng 1 của Antigravity: 1 nghiêm trọng · 5 nên sửa · 3 nhỏ · mục 2–7 = **41/52** · cổng 1,5/10 → Chưa đạt.

| # | Mức | Lỗi Antigravity báo | Claude đã sửa | File |
|---|---|---|---|---|
| 1 | nghiêm trọng | `drawStyle` vẽ áo/cà vạt/khoá mặt trước lên LƯNG khi đi lên; rộng 12–14px lố thân; cổ hoodie che miệng | Trang phục vẽ trong vùng cắt đúng thân v81c (áo 11px trước/lưng, 9px ngang, dưới hông rộng ±10 cho váy/áo choàng); quay lưng vẽ mặt sau riêng (`v81cBack`: chỉ khối màu, hoodie thành mũ trùm sau gáy, áo đấu giữ số); cổ hoodie bị cắt ở vai → hết che miệng. Mọi màu `drawStyle` kéo về 32 màu, toạ độ làm tròn 1px | `js/ext/v81c-char.js` |
| 2 | nên sửa | 22 NPC chỉ ra 2 màu tóc tối; học sinh sân trường gần như giống hệt | NPC đám đông (không phải người chơi / thầy cô có màu riêng) tóc tối → xoay 13 dải tóc tự nhiên theo băm tên (đen, nâu sẫm, nâu, than, nâu nhạt, cam, vàng); học sinh: màu cặp theo người (10 dải). Kiểu tóc/da/giày vẫn theo băm | `js/ext/v81c-char.js` |
| 3 | nên sửa | Kính viền kín 4×6 che mắt + biểu cảm ngang | Gọng mảnh: viền trên + 2 cạnh ngắn, hở dưới, chấm phản sáng `n2`; dãy biểu cảm ngang trong `preview.png` đổi sang người không kính | `tools/art/v81c-gen.js` |
| 4 | nên sửa | Tóc dài/bob có vạch cắt ngang (2 ô tách viền); tóc dài che ~80% cặp khi quay lưng | `cap()` trả ô và đuôi tóc `long`/`bob` dùng chung ô → hết vạch; lưng: tóc trước ghép TRƯỚC cặp (cặp đè lên tóc) cả trong game lẫn preview | gen + char |
| 5 | nên sửa | Đi ngang 2 giày dính thành khối 9px | Sải chân ngang ±4 (đùi theo nửa sải) → sau viền vẫn còn 1px nền giữa 2 giày (kiểm bằng đọc atlas: `#######.#######`) | gen |
| 6 | nên sửa | Mũ `a.cap` của v66c nửa pixel, ngoài bảng, lưỡi trai chĩa ngang cả khi nhìn thẳng | `v81cCap`: mũ 1px theo 4 hướng (trước: lưỡi trai ngang trán; ngang: chĩa về phía trước; lưng: không lưỡi), màu = dải gần nhất | char |
| 7 | nhỏ | Mắt buồn ngủ ≈ chớp mắt; mắt ngạc nhiên ngang liếc ngược | Buồn ngủ = mí sụp dài 4 + vạch mắt + quầng (khác hẳn chớp mắt 1 vạch); ngạc nhiên ngang: con ngươi về phía trước | gen |
| 8 | nhỏ | Miệng cười dính viền trên khăn quàng | Khăn quàng bỏ viền trên ở hàng −22 (cằm) | gen |
| 9 | nhỏ | Tay giơ khi nhảy bị bím tóc che | Bím hai bên chuyển sang lớp sau thân (HB) khi nhìn trước/ngang; lưng giữ ở lớp trước | gen |

Kiểm lại sau sửa:
- `node tools/art/v81c-gen.js` → 179 ô, mọi điểm thuộc 32 màu (tự kiểm), `node --check` OK.
- Chụp lại `docs/art-v81c/after/*` (SPOT sân trường, PRESET 4): v81c on, 0 lỗi console; đám đông có tóc nâu/cam/đen xen kẽ.
- Vẽ thẳng người chơi 6 bộ đồ × 4 hướng (`docs/art-v81c/outfits-r1.png`: hoodie, vest, giáp, áo đấu, váy công chúa, áo Rubik; 2 hàng đầu có mũ lưỡi trai): lưng không còn cà vạt/khoá/túi, hoodie không che miệng, mũ 1px. 0 lỗi trang.
- FPS: xem `phonecheck.md` (lượt r1).

Còn lại (không sửa, ghi nhận): cà vạt vest vẫn thấy ở góc nhìn ngang (như mép cà vạt); số "10" áo đấu là chữ font của game cũ (có từ trước v81c).

## Claude chấm độc lập vòng 1 (`cham-diem.mjs`, 7,5/10) → sửa thêm (commit sau 134ed17)

| Mức | Lỗi Claude chấm thấy (Antigravity bỏ sót) | Đã sửa |
|---|---|---|
| nên sửa | Ống quần tĩnh của vest/giáp/phi hành gia lọt qua vùng cắt dưới hông, đè lên chân đang bước | Dưới hông chỉ mở vùng cắt cho váy công chúa/áo phù thuỷ; mặt sau không vẽ ống quần → chân v81c tự bước |
| nên sửa | Số "10" (`fillText`) và váy/áo choàng (`ctx.fill`) đi vòng qua bảng màu | `v81cOwn`: số 3×5 bằng ô 1px, váy/áo choàng vẽ từng hàng 1px qua `rect` (kéo về 32 màu) |
| nhỏ | Khoá hoodie/jacket, cà vạt vest vẫn là sọc giữa ở góc ngang | Góc ngang: khoá/cổ trắng + cà vạt nằm ở mép trước, hoodie chỉ còn cổ |
| nhỏ | Mũ tủ đồ chưa theo hướng (đá quý vương miện, mặt nạ ninja khi quay lưng) | Quay lưng: vương miện không đá quý, ninja chỉ còn khăn + nút đỏ sau gáy |

Kiểm: `docs/art-v81c/outfits-r1.png` vẽ lại 8 bộ × 4 hướng (thêm jacket, phù thuỷ; hàng 3 vương miện, hàng 4 mũ ninja), 0 lỗi trang.
