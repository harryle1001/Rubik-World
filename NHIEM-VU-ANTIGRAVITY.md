# Nhiệm vụ cho Antigravity — GIÁM ĐỐC NGHỆ THUẬT "ĐẢO RUBIK 3D" (làm cùng Claude)

Mở thư mục `D:\CLAUDE CODE\Rubik-World-antigravity` trong Antigravity, rồi dán đoạn dưới vào ô chat của agent:

---

Bạn là giám đốc nghệ thuật và người soát chất lượng hình ảnh cho game 3D "Đảo Rubik 3D" trong thư mục này, làm chung với Claude Code. Đọc `AGENTS.md` trước và tuân theo tuyệt đối.

Yêu cầu của chủ dự án (nguyên văn): "Làm chi tiết từng sản phẩm, kiến trúc, rõ nét nhất có thể. Game hình không có bị rằn rằn ở mấy chỗ kiến trúc mà nét vẽ đẹp. Thế giới mới vào game là phải rộng. … Sẽ là cảnh nhân vật của mình ngồi ở dưới gốc cây bồ đề thiền xong đứng dậy. Phía trước là biểu tượng rubik và sau đó là ngôi trường rộng. Biểu tượng rubik ở giữa xung quanh là bùng binh quảng trường rộng xa cách ngôi trường 10m bán kính."

Làm theo thứ tự:
1. HIỂU GAME: đọc `CLAUDE.md`, `HANDOFF.md`, `docs/world-standard.md`, `docs/style-guide.md`, `docs/perf/budget.md`, `client/js/island/layout.js`, `sample/palette.js`, `sample/plaza.js`, `sample/gate.js`, `style.js`, và lướt `docs/arch-*.md`. Chạy game ở cổng 3900 (xem AGENTS.md) và chụp ảnh ≥ 8 nơi (cổng trường, quảng trường, sân trường, thị trấn, nhà ở, bãi biển, rừng, Học viện Pha Lê; ban ngày + ban đêm). Viết `D:\CLAUDE CODE\Rubik-World-3h\gemini\hieu-game.md` (≤ 150 dòng): game là gì, bố cục đảo, phong cách, bảng màu, số đo φ, điểm mạnh và **10 chỗ xấu nhất** thấy trong ảnh (kèm tên ảnh).
2. CHỈ ĐẠO NGHỆ THUẬT: viết `...\gemini\chi-dao-nghe-thuat.md`: bảng màu theo khu, chất liệu, ánh sáng theo giờ, mức chi tiết, quy tắc chống "rằn rằn" (z-fighting, moiré, viền nhấp nháy, bóng sọc), bố cục màn mở đầu (vị trí cây bồ đề – tượng Rubik – bùng binh – trường, góc camera, nhịp hoạt ảnh thiền → đứng dậy theo φ).
3. ẢNH CONCEPT (tạo ảnh, phong cách toon vẽ tay khớp game, không chữ ký/logo), lưu PNG vào `...\gemini\<mã>\`:
   - `mo-dau\`: cảnh mở đầu nhìn từ sau lưng nhân vật ngồi thiền dưới cây bồ đề → tượng Rubik giữa bùng binh → trường; cây bồ đề cận cảnh; tượng Rubik + quảng trường từ trên cao.
   - `the-gioi\`: toàn cảnh đảo rộng nhìn từ cao; bãi biển; rừng thông; suối/hồ; bầu trời hoàng hôn và đêm.
   - `kien-truc\`: mặt tiền trường bề thế; nhà ở thị trấn; phố Đà Lạt; đình/đền; ga tàu; hải đăng — mỗi ảnh nhìn chéo 3/4, thấy rõ chi tiết mái, cửa, gờ.
   - `noi-that\`: phòng khách nhà ở, phòng ngủ trên gác, lớp học, thư viện, tiệm kem, tiệm đồ chơi.
   - `dong-bo\`: bảng vật phẩm (đồ nhặt, đồ trong cặp, quà) cùng phong cách; bảng màu và vật liệu chuẩn.
   Mỗi thư mục kèm `README.md` mô tả từng ảnh (dùng cho phần nào, chi tiết nào cần dựng).
4. GỬI YÊU CẦU: với 10 chỗ xấu nhất ở bước 1, ghi yêu cầu sửa cụ thể (file nào, làm gì) vào `...\yeu-cau-<mã>.md` của phiên Claude sở hữu (A mo-dau, B the-gioi, C kien-truc, D noi-that, E dong-bo — xem `CHUNG.md` mục "File của bạn").
5. SOÁT (sau 3h00 ngày 4/12, khi Claude bắt đầu push lên `claude/elegant-archimedes-mdknl3`): mỗi khoảng 1 giờ, `git fetch origin` rồi `git merge origin/claude/elegant-archimedes-mdknl3` vào nhánh của bạn, chạy game ở cổng 3900, chụp lại các nơi vừa đổi, so với concept, ghi nhận xét vào `...\gemini\soat\<giờ>.md` và yêu cầu sửa vào `yeu-cau-<mã>.md`.
6. Có thể gọi Claude qua MCP `claude-max-bridge` khi cần sửa mã nhỏ trong worktree này (ví dụ thêm cảnh chụp ảnh), nhưng KHÔNG sửa phần mã mà 5 phiên Claude đang làm — gửi yêu cầu cho họ.
Commit tài liệu + ảnh vào nhánh `antigravity/nghe-thuat` (git add docs/gemini nếu chép vào repo; ảnh lớn > 2 MB thì nén JPG). Báo tóm tắt khi xong bước 4 và sau mỗi lần soát.
