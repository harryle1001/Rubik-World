# Giới thiệu game cho Gemini — "Đảo Rubik 3D"

Dán nguyên file này cho Gemini (Antigravity hoặc gemini.google.com) kèm các ảnh trong `docs/gemini/ref/`, rồi yêu cầu Gemini **tóm tắt lại bằng lời của nó** trước khi xin ảnh concept. Hiểu đúng = nêu được: toon vẽ tay, φ, học sinh tiểu học, điện thoại.

## Game là gì
- Thế giới mở 3D cho **học sinh tiểu học Việt Nam**, chơi chủ yếu trên **điện thoại**, chạy trên trình duyệt (three.js r169, không cài đặt).
- Đi bộ, đạp xe, bay chổi, lái thuyền khắp một hòn đảo; vào nhà, gặp 21 nhân vật theo thời khoá biểu, chơi mini game (Rubik, cờ, câu cá, thể thao…), trả lời câu hỏi học tập lồng vào lối chơi; cốt truyện 8 chương "Khối Rubik Pha Lê".
- Giờ trong game theo giờ thật, có ngày/đêm, 4 mùa, thời tiết; mùa Noel có cây thông lớn trước cổng trường.

## Bố cục đảo (client/js/island/layout.js)
- Đảo tròn bán kính 305 m. **Trường Rubik ở tâm**; người chơi xuất hiện trước cổng trường (phía tây), trước cổng là quảng trường tròn có tượng Rubik 3×3 xoay.
- **Vòng nhà ở**: đường vòng bán kính 92 m, 13 nhà trên lô 21 × 34 m (34/21 ≈ φ), nhà 13 × 8 m, sân vườn, vào được bên trong.
- **8 khu trên vòng 223 m** (cách nhau 45°, nối bằng 8 đường hướng tâm): Đồi thông & phố Đà Lạt (bắc), Thư viện & phố mua sắm, Thể thao & Rubik Kart, Sân bay Cánh Diều, Công viên Safari, Học viện Hoa Phượng, Resort Biển Xanh, Rừng & Đền Tri Thức.
- Ngoài khơi: Làng nổi, **Học viện Pha Lê** (đảo riêng phía tây bắc, phong cách phép thuật), **Hải đăng Mũi Sóng** (tây nam, tháp 34 m). 8 vườn tròn bán kính 8 m giữa thị trấn và các khu.

## Phong cách hình ảnh (bắt buộc giữ)
- **Toon 4 bậc sáng + vân cọ vẽ tay** theo toạ độ thế giới (style.js): bóng ngả tím oải hương, sáng ngả vàng ấm, viền mực nâu tím `#3d2b3f` cho nhà, cột, nhân vật. Kiểu tranh màu nước / Zelda / Genshin, **không tả thực**.
- Bảng màu duy nhất `client/js/island/sample/palette.js` (đá kem, đá xám ấm, ngói đỏ đất, gỗ, cửa chớp xanh, cỏ `#7fbf5e`, cát `#f3d6a8`) + 6 màu Rubik làm điểm nhấn (đỏ `#ef4b4b`, vàng `#ffd23f`, xanh dương `#3d7bff`, xanh lá `#2fbf71`, cam `#ff8a2b`, tím `#b06bff`). Tường pastel chỉ cho nhà ở và làng chài.
- Nét Việt: mái ngói cong đầu đao, cột lim, sân gạch, hoành phi, đèn lồng; trường có tháp đồng hồ, cổng "HỌC · CHƠI · KHÁM PHÁ".

## Tỷ lệ vàng (mọi con số)
- φ = 1,618; Fibonacci 1 2 3 5 8 13 21 34 55 89 144 233. Tầng 3,4 m; cửa đơn 0,8 × 2,1 m; cửa đôi 1,6 × 2,6 m; cửa sổ 0,8 × 1,3 m; mái dốc ≈ 31,7°; mặt tiền rộng : cao = φ. Chuẩn đầy đủ: `docs/world-standard.md`.
- Bố cục khung hình: chủ thể trên đường 0,382 / 0,618; hoạt ảnh 162 / 262 / 424 / 686 ms.

## Giới hạn kỹ thuật (để concept làm được thật)
- Điện thoại tầm trung: ≤ 150 lần vẽ, ≤ 300k tam giác mỗi khung (`docs/perf/budget.md`). Model ≤ 5k tam giác (nhà ≤ 13k), texture ≤ 512 px, không dùng đèn thật hàng loạt (đèn = vật phát sáng + quầng).
- Hình khối gọn, mảng màu rõ, chi tiết đọc được ở khoảng cách 2–34 m; tránh hoa văn sọc nhỏ dễ "rằn" (moiré) khi nhìn xa.
- Chỉ tài nguyên CC0 hoặc ảnh tự tạo cho dự án; không nhân vật/thương hiệu có bản quyền.

## Ảnh tham khảo (docs/gemini/ref/)
| Ảnh | Nơi |
|---|---|
| `school-gate-truoc.jpg` | Cổng trường (trước nâng cấp) |
| `plaza-truoc.jpg` | Quảng trường tượng Rubik |
| `school-fountain-sau.jpg` | Sân trường, đài phun nước |
| `airport-term-sau.jpg` | Nhà ga sân bay (công trình đã nâng cấp) |
| `home-in-sau.jpg` | Trong nhà ở (phòng khách, bếp, góc học) |
| `village-dinh-ngoai-sau.jpg` | Đình làng chài (nét kiến trúc Việt) |

## Đang làm (4/12/2026)
- Màn mở đầu mới: nhân vật ngồi thiền dưới **cây bồ đề cổ thụ**, thiền xong đứng dậy; phía trước là **tượng Rubik giữa bùng binh quảng trường tròn rộng**, sau đó là **ngôi trường rộng** (mép quảng trường cách trường 10 m). Thế giới phải cảm thấy rộng ngay khi vào game.
- Nâng cấp toàn bộ kiến trúc (rộng hơn, chi tiết, đẹp cả trong lẫn ngoài), môi trường, vật phẩm; hết hiện tượng sọc/nhấp nháy ở kiến trúc.

## Khi xin ảnh concept
Nêu: góc nhìn chéo 3/4, ánh sáng giờ cụ thể (8 h / 17 h 30 / 21 h), phong cách toon vẽ tay khớp ảnh tham khảo, không chữ ký/logo, không người thật. Mỗi ảnh một chủ đề.
