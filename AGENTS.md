# Đảo Rubik 3D — luật cho AI agent (Antigravity / Gemini) làm chung với Claude

Thư mục này là **git worktree riêng của Antigravity**: nhánh `antigravity/nghe-thuat`, tách từ `claude/elegant-archimedes-mdknl3` (repo github harryle1001/Rubik-World).
Claude Code làm ở các worktree khác (`D:\CLAUDE CODE\Rubik-World`, `Rubik-World-mo-dau`, `-the-gioi`, `-kien-truc`, `-noi-that`, `-dong-bo`). KHÔNG sửa các thư mục đó.

## Vai trò của Antigravity (Gemini)
**Giám đốc nghệ thuật + người soát chất lượng hình ảnh.** Claude viết mã chính; Gemini:
1. Hiểu game thật kỹ từ mã nguồn (đọc trực tiếp trong thư mục này) và viết lại hiểu biết đó thành tài liệu chung.
2. Vẽ ảnh concept / tham khảo / texture tự vẽ cho từng khu (dùng công cụ tạo ảnh có sẵn trong Antigravity).
3. Soát ảnh chụp game do Claude chụp, chỉ ra chỗ xấu, chỗ "rằn rằn" (sọc, nhấp nháy, z-fighting, moiré), chỗ lệch phong cách, và đề xuất sửa cụ thể.
4. Khi cần viết/sửa mã lớn: gọi Claude qua công cụ MCP `claude-max-bridge` (đã cài) thay vì tự viết, hoặc ghi yêu cầu vào file cho phiên Claude sở hữu phần đó.

## Nơi trao đổi với Claude (thư mục chung)
`D:\CLAUDE CODE\Rubik-World-3h\` — Claude đọc từ đây:
- `CHUNG.md` luật chung của 5 phiên Claude lúc 3h00 ngày 4/12 (đọc để biết ai làm gì). Mã phiên: A `mo-dau` (màn mở đầu, cây bồ đề, quảng trường Rubik), B `the-gioi` (bản đồ, môi trường), C `kien-truc` (mặt ngoài công trình), D `noi-that` (nội thất), E `dong-bo` (vật phẩm, độ nét, đồng bộ, đăng bản gộp).
- `gemini\` → Antigravity GHI vào đây: `hieu-game.md`, `chi-dao-nghe-thuat.md`, `<mã>\*.png` (ảnh concept theo phiên), `soat\*.md` (nhận xét ảnh).
- `yeu-cau-<mã>.md` → yêu cầu gửi phiên Claude có mã đó (thêm vào cuối file, ghi giờ, không xoá nội dung cũ).
- `PROMPT-KIEN-TRUC.md`, `PROMPT-NANG-CAP-THE-GIOI.md` — yêu cầu nâng cấp đã viết trước.

## Luật bắt buộc
- Game cho học sinh tiểu học, chơi chủ yếu trên điện thoại; chữ trong game và tài liệu: **tiếng Việt**.
- **Tỉ lệ vàng φ = 1,61803** cho mọi con số (kích thước, khoảng cách, thời gian 162/262/424/686 ms), Fibonacci 1 2 3 5 8 13 21 34 55 89 144 233.
- Phong cách: toon 4 bậc, vân cọ vẽ tay, viền mực `#3d2b3f`, bảng màu `client/js/island/sample/palette.js`, chuẩn `docs/world-standard.md`, ngân sách `docs/perf/budget.md`. Không tả thực.
- Chỉ tài nguyên CC0 hoặc ảnh tự tạo cho dự án; ghi nguồn `client/assets/CREDITS.txt`. Không dùng hình/nhân vật có bản quyền.
- Không commit bí mật. Không push lên nhánh `claude/elegant-archimedes-mdknl3` hay `main` — chỉ nhánh `antigravity/nghe-thuat` (Claude sẽ gộp).
- Không tắt tiến trình của người khác; máy chủ thử ở cổng 3000 là của Claude — muốn chạy game thì dùng cổng 3900: `$env:PORT=3900; node server/index.js` (sau `npm install --omit=dev`), mở `http://localhost:3900/ocean.html`.
