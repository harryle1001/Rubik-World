# Nâng cấp 3h — phiên E "dong-bo": độ nét, vật phẩm, đồng bộ, gộp & đăng (04/12/2026)

## 1. Độ nét — hết "rằn rằn"
| Nguyên nhân | Sửa | File |
|---|---|---|
| Điện thoại mức 1–3 và chế độ Mượt tắt MSAA → không còn khử răng cưa, lại làm nét tới 0,62 → mép mái/lan can nhấp nháy | FXAA rút gọn (Lottes) trong pass cuối khi MSAA tắt, bỏ làm nét lúc đó (0 pass thêm) | `post.js` |
| Vân cọ toon `fine` (ô 15 cm, kéo dãn dọc) không mờ theo khoảng cách → sọc ngang/moiré trên tường, mái, sân ở xa | vân nhỏ/vừa mờ dần theo cỡ điểm ảnh trên mặt vật (`fwidth`), về giá trị trung bình (không đổi độ sáng) | `style.js` |
| Viền "vỏ ngược" tự làm ở trường/cổng/quảng trường dày cố định 2,2 cm, không gắn cờ → ở xa < 1 px, nhấp nháy | perf.js tự nhận (MeshBasic mặt sau, cùng lưới vật cha) và ẩn > 34 m (điện thoại > 21 m) | `perf.js` |
| Khung bóng mặt trời bám người chơi liên tục → mép bóng "bơi" từng bước | làm tròn tâm khung bóng theo lưới texel trong hệ toạ độ ánh sáng | `perf.js` |
| Atlas tranh Học viện tắt mipmap, lớp kính trùng nhau | đã gửi D (atlas có mipmap + viền 8 px), C (lớp kính cách ≥ 2 cm) | — |

Ảnh trước/sau (tắt MSAA như điện thoại): `docs/shots/dong-bo/cmp-school-top.jpg` (mái trường), `cmp-school-gate.jpg` (tường cổng). Cách tránh cho mọi phiên: `Rubik-World-3h/yeu-cau-*.md` mục "CHỐNG RẰN".

## 2. Vật phẩm
- `economy/loot-art.js` (mới): 17 món nhặt + 🪙 đồng vàng có model 3D toon dựng bằng mã, màu từ `PAL`, cỡ theo φ, 1 lưới gộp + 1 viền/món; khớp concept `docs/gemini/dong-bo/01-bang-vat-pham.png` (tạo bằng Gemini cho dự án). Khi nhặt: model xoay chậm thay sprite emoji.
- Biểu tượng cặp 🎒 chụp từ chính model (96 px, cùng ánh sáng toon). Ảnh: `docs/shots/dong-bo/loot-models.jpg`, `loot-icons.jpg`.

## 3. Đồng bộ
- Danh sách lệch chuẩn + ai sửa: `docs/dong-bo-lech-chuan.md`.
- Kính cửa sổ chung ngày → đêm: `standard.js` `glassMat()/glassMatV()` (#8fb9cc → #ffd98a, phát sáng 1/φ theo `sky.state.night`) + `docs/world-standard.md` §6; đã báo C đấu cho nhà ở/trường.
- Cột sáng dẫn nhiệm vụ thấp dần khi lại gần (≤ 13 m còn 3,4 m) — hết cắt chữ TRƯỜNG RUBIK (`story/index.js`).
- `academy/far.js` theo mặt cắt xa mới 377/322 m của phiên B.

## 4. Antigravity / Gemini 4 Neon
Đã đọc `Rubik-World-3h/gemini/` (hieu-game, chi-dao-nghe-thuat, baseline, soat 13h45, so-sanh) và làm các mục giao cho E. Nhánh `antigravity/nghe-thuat` chỉ có luật làm chung — không có tài liệu/ảnh mới cần gộp; ảnh concept vật phẩm/bảng màu chép vào `docs/gemini/dong-bo/`.

## 5. Gộp 5 phiên & sửa lỗi gộp
- B và A dừng giữa chừng trước khi push → E gộp phần đã commit; B, C (đợt 3: mặt tiền trường ban đêm) tự đẩy bản cuối; bản cuối của A (sân đón, bảng tin, làn xe đạp — 364668b) chỉ commit không push → E cherry-pick (dd7c6a8). D đủ.
- Lỗi gộp đã sửa: `ocean.js` dòng màn mở đầu bị chú thích nuốt mã (game không tải); file thử tạm bị bản tự lưu đẩy nhầm (đã gỡ).
- **Mượt, không lỗi:**
  - "walk kẹt ở điểm xuất phát", chuỗi ca đỏ sau "train": KHÔNG phải lỗi game — SwiftShader chỉ ~0,4 khung/s ở cổng trường. Thêm `GPU=1` cho `full-playtest`, `collide-test`, `collide-sweep` (card thật, ~50 khung/s) → walk/train/bike/balloon/plane… đạt.
  - Rừng Thiên Định (lỗi thật): đá bước cuối thấp hơn chân khe 0,56 m (bị chặn như vách → trượt xuống lạch) → 5 viên cuối cao dần; 2 cổ thụ trước cầu khỉ gốc rộng 6,4 m chắn lối → thu tỉ lệ 17/21; cổ thụ cách lối ≥ 8,5 m. Kịch bản: đứng cạnh đèn đá thay vì đâm vào.
  - Học viện: kịch bản đi thẳng không tìm đường qua phòng → đặt ở chân thang để thử leo; walkTo tự bấm Bỏ qua đoạn dẫn chuyện.
  - Nhà chứa máy bay (127,140): hết xuyên khi chạy bằng GPU.

## 6. Kiểm thử bản gộp (GPU RTX 4060 Ti, máy chủ riêng cổng 3005 vì :3000 bị giữ)
- `full-playtest --size=desk`: **34/36** lượt tổng; 2 ca đỏ (village, ferry: "rơi nước" dồn từ ca trước) **đạt khi chạy lại riêng**.
- `collide-test --sweep` (39 điểm, 612 lần lao, 86/86 cửa, 0 kẹt cửa): còn 1 ca chổi bay ở gờ mái resort Aqua (-209,-53) — bay đúng cao độ gờ nên bước lên mái, có từ trước; Rừng Thiên Định sau sửa 0 xuyên; thông (11,-252) dò lại 0 xuyên.
- Lần vẽ điện thoại (Android giả lập 390×844, TB 60 khung × 4 hướng): cổng 134 → 113, sân 139 → 126, quảng trường 93 → 105 (≤ 150); tam giác cổng 337k → 306k (điện thoại ẩn viền toon từ 21 m).

- Bản gộp cuối (sau A + C đợt 3): `full-playtest` 34/36, 2 ca (destiny, ferry) đạt khi chạy lại riêng; màn mở đầu ĐẠT, không lỗi console.
- Ảnh tổng: `docs/shots/dong-bo/tong-hop.jpg` (thiền dưới cây bồ đề → nhìn bùng binh + trường; sân đón; cổng nhìn ra bùng binh; phố; phòng khách nhà gỗ), chi tiết trong `docs/shots/dong-bo/tong/`.

## 7. Kết quả 5 phiên
| Phiên | Báo cáo | Chính |
|---|---|---|
| A mở đầu | `docs/nang-cap-3h-mo-dau.md` | thiền dưới cây bồ đề → đứng dậy → nhìn bùng binh Rubik (cách bậc cổng 10 m) + trường, 13 s nhịp Fibonacci |
| B thế giới | `docs/nang-cap-3h-the-gioi.md` | tầm nhìn 377/322 m, trời hoàng hôn/Ngân Hà, nền theo vùng, bờ hồ bán nguyệt, bụi tre |
| C kiến trúc | `docs/nang-cap-3h-kien-truc.md` | vân vật liệu nhìn gần, mặt tiền trường 2 cánh, 13 nhà ở có hiên, đền/tháp sân bay/mái ga |
| D nội thất | `docs/nang-cap-3h-noi-that.md` | nhà 2 tầng, tiệm kem/đồ chơi, tháp điều khiển, thư viện, nhà thi đấu, sảnh resort, vệt nắng |
| E đồng bộ | file này | chống rằn, vật phẩm 3D, kính chung, gộp + sửa lỗi + đăng |

## 8. Còn dở
- Ngân sách điện thoại ở góc nhìn toàn cảnh/cao vẫn vượt (có từ trước các phiên) — cần gộp tĩnh `town-buildings`, LOD xa.
- Đèn/ghế City Kit ở `regions/build.js`, màu kẹo khu Đông/Bắc/resort: đã gửi B/C.
- Kính chung: C đấu nối cho nhà ở/trường.
