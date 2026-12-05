# v81c · Soát vòng 2 (Antigravity, Claude Opus bên Anti) → Claude sửa

Báo cáo gốc: `antigravity-viec/ket-qua/20261205-035643-…/BAO-CAO-vong2.md` (+ `loi-r2-01..03.png`, `r2-390x844.png`, `r2-twin-jump.png`).
Antigravity xác nhận **9/9 lỗi vòng 1 đã hết**. Chơi thật ở 3 cỡ màn, 3 khu và ban đêm thì thấy thêm 2 lỗi nghiêm trọng và 1 lỗi nhỏ.
Mục 2–7 = **40,5/52**, cổng 3,5/10, kết luận Chưa đạt.

| # | Mức | Lỗi vòng 2 | Claude đã sửa | File |
|---|---|---|---|---|
| 1 | nghiêm trọng | `v53v-vibe.js` (lớp cũ) vẽ lại mọi nhân vật: chấm mắt trắng ½ px, má, miệng, viền thứ hai, phóng 1,25×. Hậu quả: đi lên lộ mắt/miệng trên gáy, ban đêm mắt trắng đè lên mặt buồn ngủ, cache v53v không theo hướng/biểu cảm | Khi v81c bật, `v53vDrawPerson` vẽ thẳng qua v81c, không qua lớp vẽ lại của v53v; tắt `v53vDetail` cho nhân vật v81c; `V53V.K = 1`. Kết quả: đúng mật độ v80 (1 điểm ảnh = 1 đơn vị), mặt theo hướng và biểu cảm, vẫn giữ vòng sáng dưới chân người chơi. Ngồi, sư tử, `V51P` vẫn đi đường cũ | `js/ext/v81c-char.js` |
| 2 | nghiêm trọng | Thầy cô đi dạo `V62K` (`v62k-core.js`) còn sprite phẳng kiểu cũ, đứng ngay cạnh nhân vật v81c | `v62kDraw` khi v81c bật: mỗi thầy cô là một "người" v81c ghép từ màu riêng (da, tóc, áo; áo blouse trắng nếu có `coat`; váy; kính; mũ → mũ 1px). Kiểu tóc map sang 9 kiểu v81c (bald → tóc ngắn bạc, curly → xoăn bồng, beret → bob). 4 hướng, đi, biểu cảm (đêm buồn ngủ). Bong bóng hạ theo chiều cao 40 | char |
| 3 | nhỏ | Mặt lưng `v81cBack` (rubik/astro…) tô phẳng; váy dùng `ctx.fill`; cà vạt vest ở góc ngang đè lên tay | Mặt lưng có khối (mép trái sáng, phải/dưới tối, theo dải gần nhất); váy/áo choàng đã vẽ từng hàng 1px ở bản 7142f5a; vest nhìn ngang chỉ còn cổ áo trắng ở mép trước | char |

Kiểm lại sau sửa:
- `node --check` OK; `docs/art-v81c/after/*` chụp lại (sân trường); chụp riêng cạnh Văn phòng BGH: thầy cô cùng nét v81c, có bong bóng, 0 lỗi console.
- Đi lên (hoodie): chỉ thấy lưng, mũ trùm và đuôi tóc, không còn mắt/miệng giả. Ban đêm: không còn chấm mắt trắng.
- `docs/art-v81c/outfits-r2.png`: 8 bộ × 4 hướng; mặt lưng có khối; vest ngang không còn cà vạt.
- FPS: `phonecheck.md` lượt r2.

Lưu ý: nhân vật giờ nhỏ hơn bản cũ 20%, vì bỏ phóng 1,25× của v53v để khớp mật độ điểm ảnh của cảnh quan v80 (tiêu chí 3). Đầu to theo φ nên mặt vẫn đọc được ở 390 px (`after/1-dam-dong.png`).

## Claude chấm độc lập vòng 2 (`cham-diem.mjs`, trên 2731bfc: 8,5/10) → sửa thêm

| Mức | Lỗi | Đã sửa |
|---|---|---|
| nên sửa | Người đang ngồi (`a._v53r.sit`) vẫn đi đường vẽ lại của v53v (viền đôi ngoài bảng, tỉ lệ R làm tròn) | Người ngồi cũng vẽ thẳng qua v81c, chỉ hạ chiều cao ×0,78 quanh chân |
| nhỏ | `V53V.K = 1` áp cho cả sư tử, `V51P`, và khi v81c tắt | Đường cũ (sư tử, V51P, v81c tắt) dùng lại K gốc 1,25 trong lúc vẽ; K = 1 chỉ cho nhân vật v81c |
| nhỏ | Lỗi giữa vòng thầy cô → vẽ lại cả nhóm bằng cách cũ (vẽ 2 lần, `near` không cập nhật) | Lỗi một người thì bỏ qua người đó, vòng lặp chạy tiếp |

Kiểm: chụp lại cạnh Văn phòng BGH và sân trường, v81c on, 0 lỗi console.
