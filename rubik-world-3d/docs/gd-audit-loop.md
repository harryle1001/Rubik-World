# Kiểm định game-design: VÒNG LẶP · TIẾN TRÌNH · HỌC TẬP (nhánh `claude/gd-loop`)

Soi bằng skill `.claude/skills/game-design` (thấu kính nhóm A, B, C, D, H, I — `references/lenses.md`).
Bằng chứng: bot tự lái Playwright từ hồ sơ trắng (`docs/shots/gd-loop/truoc-*.png`), đọc code `story/`, `quests.js`, `learn.js`, `economy/`, `mg/meta.js`, `server/economy.js`.
Phối hợp: cảm giác chơi/camera → `claude/gd-feel`; thế giới/màn/mini game → `claude/gd-world`. Ở đây chỉ vòng lặp, tiến trình, kinh tế, học tập.

## 1. Ba vòng lặp hiện có

| Vòng | Có gì | Đứt ở đâu |
|---|---|---|
| **Lõi (giây)** | đi/chạy/xe/chổi → nhặt (pha lê ngày, giọt màu, 🪙 rải) → toast + âm → nhặt tiếp; trả lời câu → +XP, +năng lượng phép | Câu hỏi chỉ phản hồi bằng chữ trong thẻ; thế giới không đổi gì khi đúng. Năng lượng phép (công cụ tốt) chỉ có ý nghĩa khi đã có đũa. |
| **Phiên (10–20 phút)** | 8 chương "Khối Rubik Pha Lê" (3–5 việc/chương, có mũi tên + chấm + cột sáng), 3 nhiệm vụ ngày, 3 nhiệm vụ mini game/ngày, ~26 mini game | Hết chương 8 hoặc xong nhiệm vụ ngày → viên 📜 chỉ còn "Xong hôm nay ✓", **không còn mục tiêu tiếp theo**. Không có điểm dừng tự nhiên / nhắc nghỉ. |
| **Dài hạn (tuần)** | cấp độ + điểm kỹ năng, danh hiệu, 📖 21 bí mật, 🧰 13 kho báu, 93 loài sổ tay, cửa hàng, lặp lại giãn cách (Leitner) | Đường cong cấp `100·L^1,75` — cấp 2 cần 100 XP (~20 câu đúng): **lên cấp đầu quá chậm**, không theo Fibonacci. Cửa hàng mua hết được trong 1 ngày (xem §4). |

## 2. 60 giây đầu của người chơi mới (đo thật, máy tính 1280×720)

| Giây | Thấy gì | Làm được gì |
|---|---|---|
| 0–12 | màn tải xoắn ốc vàng | chờ |
| 12 | **bảng Đăng nhập** (6 dòng chữ, 2 ô nhập, 2 ô tick, 3 nút) | phải đọc để hiểu cần bấm "Chơi khách" |
| 12–27 | clip mở đầu ngủ gật (bỏ qua được) | xem |
| 27–60+ | 4 câu thoại Coach Ru + Bà Mù Màu | bấm "Tiếp" ×4 |
| ~66 | việc đầu tiên: "Gặp Coach Ru ở cổng trường — 5 m" | **lại nói chuyện** với chính người vừa nói 4 câu, rồi 2 câu nữa, rồi mới tới đố Toán, cuối cùng mới được nhặt giọt màu |

Kết luận (thấu kính 30): **60 giây đầu không có hành động vui nào**, toàn đọc. Việc vui nhất của chương 1 (chạy nhặt giọt màu có hiệu ứng) bị xếp cuối.

## 3. Thấu kính

### A. Trải nghiệm
- (1) Cảm giác cốt lõi "đi khám phá đảo phép thuật, trả màu cho thế giới" rõ trong cốt truyện; thế giới nhạt màu theo số mảnh (tốt).
- (3) Vui không cần thưởng: lái xe/chổi/ván, ngắm cảnh, chụp ảnh — có. (4) Tò mò: 📖 bí mật có gợi ý, tốt.
- (6) Đường cong cảm xúc phiên: đầu phiên phẳng (đọc), giữa có đỉnh (mini game, bay), **cuối phiên không có "hạ cánh"** (không điểm dừng).

### B. Cơ chế & vòng lặp
- (8) Vòng lõi nhặt–thưởng ~10–30 s: đạt. (9) Động từ: đi, chạy, leo, bơi, lái, bay, niệm phép, chụp, trả lời, xây — rất nhiều.
- (16) **Lựa chọn thống trị:** chổi/ván xếp theo giá = tốc độ (Chổi Sao Băng 144 luôn tốt nhất) — chấp nhận được vì là bậc tiến trình, nhưng không có đánh đổi. Xe đạp 20 kiểu chủ yếu là ngoại hình (tốt: không thống trị).
- (17) Mục tiêu ngắn (việc chương) rõ; **mục tiêu vừa/dài bị tản** qua 5 bộ đếm (📖 0/21, 🧰 0/13, 📋 0/3, Lv, 📔) mà không cái nào nói "làm gì tiếp".

### C. Cân bằng & kinh tế
- (20)(23) **Bảng nguồn/hố 🪙 (trước khi sửa):**

| Nguồn (vào) | Lượng | Giới hạn |
|---|---|---|
| Tài khoản mới | 34 | 1 lần |
| Mini game mỗi ván | 1–5 (+2 nếu kỷ lục) | **không** (lặp vô hạn) |
| Nhiệm vụ mini game ngày | 8 ×3 + 21 | /ngày |
| Huy hiệu mini game | 5 ×13 | 1 lần |
| 🪙 rải trên đảo (`pickups.js`) | 2–5 mỗi đồng | vị trí theo ngày |
| Lớp học, Học viện (cú thư, cầu thang, phố phép, kho báu, sân bóng…) | 2–8 | phần lớn không giới hạn |
| Thưởng mạng (`social.js`) | theo server | — |
| **Máy chủ** | 377 / 10 phút, **2 584 / ngày** | khách & ngoại tuyến: **không giới hạn** |

| Hố (ra) | Lượng |
|---|---|
| Toàn bộ cửa hàng (49 món 🪙) | 2 003 |
| Nâng cặp 3 bậc | 576 |
| Đồ ăn tàu, phố phép (năng lượng phép), kho báu | 2–21 mỗi lần (vô hạn nhưng nhỏ) |

→ **Lạm phát:** tổng hố hữu hạn ≈ 2 579 < trần 1 ngày 2 584. Chăm "cày" mini game 1 ngày là mua sạch, sau đó 🪙 vô nghĩa. Khách ngoại tuyến không có trần.
- **Tiền "chết":** ⭐ sao (nhiệm vụ ngày + thầy cô) không tiêu được ở đâu; 💠 Pha lê Tri Thức chỉ đếm. Quá nhiều loại thưởng ngoại tại cùng lúc: 🪙, 💎, ⭐, 💠, 🏰 điểm nhà, XP, năng lượng phép, huy hiệu, danh hiệu.
- (21) Phạt: sai câu cốt truyện chỉ "thử lại", không mất gì — tốt. (19) Thích ứng: độ khó ±1 lớp theo 8 câu gần nhất, ngưỡng 80 % / 50 % — lệch khỏi vùng 60–85 % của skill.

### D. Người chơi
- (25) Học sinh lớp 1–9, điện thoại ở nhà. (26) Bartle: thành tích (cấp, huy hiệu), khám phá (bí mật, loài), xã hội (cử chỉ, chơi cùng), cạnh tranh (bảng xếp hạng mini game) — đủ 4.
- (27) SDT: tự chủ tốt (đi đâu cũng được); năng lực — cấp đầu chậm, thiếu "em giỏi lên"; gắn kết — NPC có tên, cử chỉ.
- (28) Bị kéo ra khỏi game: bảng đăng nhập + 6 câu thoại liên tiếp + đố ngay đầu.
- (30) **60 giây đầu: không có gì vui, phải đọc** (xem §2).

### H. Cộng đồng & phụ huynh
- (49) Không lootbox, 💎 chỉ qua cổng phụ huynh, món 💎 chỉ trang trí — đạt.
- (51) Lý do quay lại: nhiệm vụ ngày + chuỗi 🔥 — **chuỗi bị đặt về 1 nếu lỡ 1 ngày** (phạt nhẹ nhưng là mẫu gây áp lực). **Không có nhắc nghỉ** (~34 phút). Bảng xếp hạng toàn trường chỉ trong mini game (giữ, không công khai tên thật).

### I. Nhà thiết kế
- (53) Bằng chứng nói: phần mở đầu đẹp nhưng dài; nhiều hệ thống song song.
- (54) Nên cắt/gộp: ⭐ sao (gộp vào hồ sơ học tập), việc "gặp Coach Ru" trùng với thoại mở đầu.
- (55) Nếu còn 1 tuần: giữ cốt truyện 8 chương + mũi tên dẫn đường + học thích ứng + phép thuật dùng năng lượng-từ-câu-hỏi (đây là điểm lồng kiến thức tốt nhất game đang có).

## 4. Điểm tốt nên giữ
- `learn.js`: ngân hàng chung, lặp lại giãn cách Fibonacci (1·5·34·233·1597 phút), ưu tiên câu đến hạn 1/φ, giải thích khi sai.
- **Năng lượng phép nạp bằng câu đúng** (`academy/magic.js`, xây nhà `build.js`): kiến thức là công cụ, đúng tinh thần edu-games §1.
- Cốt truyện có dẫn đường 3 lớp (mũi tên, chấm, cột sáng) và thế giới mất màu theo tiến độ.

## 5. Kế hoạch sửa (thứ tự ưu tiên `references/playtest.md` §4: vòng lõi > cảm giác > học > lượng nội dung)

| # | Việc | File | Đo |
|---|---|---|---|
| 1 | 60 giây đầu: nút **▶ Chơi ngay** to (đăng nhập thu gọn), chương 1 bắt đầu bằng **chạy nhặt giọt màu**, bỏ việc "gặp lại Coach Ru", thoại mở đầu gọn | `account-hud.js`, `story/data.js` | giây tới hành động đầu tiên |
| 2 | **Luôn có mục tiêu tiếp theo**: khi hết việc cốt truyện/nhiệm vụ ngày → gợi ý khu chưa tới (có mũi tên) / câu đến hạn ôn / bí mật | `goals.js`, `hud-bar.js` | viên 📜 không bao giờ trống |
| 3 | **Cấp độ Fibonacci**: XP cần = 21·F(n) (cấp 2 sau ~3 phút), trần tăng tuyến tính sau cấp 8 | `data/account.js` | phút tới cấp 2, 3, 5 |
| 4 | **Kinh tế chống lạm phát**: trần kiếm/ngày giảm dần (đủ 144, nửa tới 377, rồi chỉ còn XP), máy chủ khớp (377/ngày, 144/10 phút) | `economy/wallet.js`, `server/economy.js` | ngày để mua hết cửa hàng |
| 5 | **Câu hỏi là công cụ**: đúng → 🔍 Mắt Tri Thức 21 s (hút đồ từ xa ×φ³) + màu bừng lại quanh em; vùng thích ứng 60–85 % | `learn.js`, `story/index.js`, `quests.js` | tỉ lệ đúng bot |
| 6 | **Nhắc nghỉ ~34 phút** + điểm dừng sau mỗi chương; chuỗi 🔥 → "📅 n/7 ngày" (không mất khi lỡ) | `rest.js`, `quests.js` | thẻ hiện ở 34′ |

Mỗi mục 1 commit có ảnh; đo hiệu năng trước/sau; chạy `full-playtest` 3 cỡ + `collide-test` trước khi ghép.

## 6. Kết quả sau sửa

| # | Đã làm | Trước → Sau | Ảnh |
|---|---|---|---|
| 1 | Bảng vào game: **▶ Chơi ngay** 1 chạm (đăng nhập thu gọn, tự mở nếu máy nhớ tên). Chương 1: **nhặt giọt màu trước**, đố Toán sau (bỏ việc "gặp lại Coach Ru"), thoại mở 4 → 3 câu. Sửa lỗi cốt truyện bật thoại *trước* khi clip mở đầu tải xong (thoại bị clip che) — `ctx.intro.pending/decided`. | Việc đầu: "nói chuyện" ở ~66 s → **chạy nhặt** ở ~45 s (SwiftShader, đã gồm clip 26 s bỏ qua được) | `sau-01-choi-ngay*.png`, `sau-02-viec-dau*.png` |
| 2 | `goals.js`: viên 📜 **không bao giờ trống** — hết việc cốt truyện → 📚 ôn câu đến hạn (chạm là ôn, ưu tiên câu đến hạn 100 %) → 🧭 nơi chưa tới gần nhất (mũi tên + mét, toast "Đã tới n/N nơi") → 📖 bí mật | Hết chương 8 + xong nhiệm vụ ngày: "Xong hôm nay ✓" → luôn có đích | `sau-03-muc-tieu-kham-pha.png`, `sau-04-on-bai.png` |
| 3 | Cấp độ Fibonacci 21·F(L+3), từ cấp 8 +987/cấp | cấp 1→2: 100 → **63 XP** (≈ hết chương 1); tới cấp 8: 13 040 → 4 788 XP | `sau-05-cap-do-fibonacci.png` |
| 4 | Trần 🪙 mềm/ngày: đủ 144 · nửa tới 377 · dừng (XP, đồ nhặt vẫn còn). Máy chủ 377/ngày, 144/10 phút. Toast hiện số thật nhận | mua sạch cửa hàng (2 579): **1 ngày → ≥ 7 ngày** chơi chăm; khách hết "không trần" | `sau-06-tran-vang-ngay.png` |
| 5 | `sight.js` 🔍 **Mắt Tri Thức**: câu đúng (mọi nơi) → 21 s nhặt từ xa ×φ³ (giọt màu, pha lê, đồ rải) + vòng 7 màu quanh chân. Thích ứng 60–85 % | câu hỏi chỉ đổi XP → câu hỏi giúp chơi nhanh hơn, thấy trong thế giới | `sau-07-mat-tri-thuc.png` |
| 6 | `rest.js` nhắc nghỉ 34′ (nghỉ mắt 20 s), nhắc lại 21′, điểm dừng đẹp sau mỗi chương; 🔥 chuỗi → 📅 n/7 ngày | không nhắc nghỉ, chương tự nối → có điểm dừng; lỡ ngày không mất gì | `sau-08-nhac-nghi-34-phut.png`, `sau-09-diem-dung-chuong.png` |

**Hiệu năng:** `goals.update` + `learn.stats()` ≈ 0,03 ms mỗi 1,618 s; vòng 🔍 = 1 draw call chỉ khi bật (21 s). Không thêm tải lúc vào khu.

**Bảng nguồn/hố 🪙 sau sửa:** nguồn như §3C nhưng tổng/ngày ≤ 377 (đủ 144 + nửa); hố hữu hạn 2 579 + tiêu hao nhỏ → chơi chăm ~1 tuần mua hết, chơi vừa (~89 🪙/phiên) mua món 21–55 sau 1 phiên, món 144–233 sau 2–3 phiên (đúng mục tiêu skill §3).

## 7. Để chủ dự án quyết (chưa làm)
- **⭐ sao & 💠 Pha lê Tri Thức** chưa có chỗ tiêu: gộp vào hồ sơ học tập (báo cáo phụ huynh) hay mở hố (vd. đổi ⭐ lấy trang trí nhà)?
- **Lần đầu vào:** clip 26 s + màn thiền bồ đề 13 s chạy liền nhau (≈ 39 s xem). Đề xuất: lần đầu chỉ clip, màn thiền từ lần 2 (hoặc ngược lại).
- **Hố vô hạn** cho 🪙 (đồ trang trí nhà, nhuộm áo) để người chơi lâu năm vẫn có mục tiêu tiêu tiền.
- Chổi/ván xếp tốc độ theo giá (lựa chọn thống trị): thêm đánh đổi (chổi nhanh khó cua, ván chỉ trên nước…) — thuộc nhánh `gd-feel`/`gd-world`.

## 8. Kiểm thử trước khi ghép (SwiftShader)
- `full-playtest`: máy tính 36/36 (lượt đầu đỏ `plane`, `board` do bot tự cấp 700 🪙 bị trần chặn → bot bỏ trần, trừ `?cap`; `village` chập chờn — chạy lại cả 3 đều ✅), dọc **36/36**, ngang **36/36**.
- `collide-test`: máy tính **40/40**, điện thoại 39/40 — ca hỏng: hàng rào `kit-fence_simple` (46,3; −86,6) khe 0,1 m, hình học thế giới có sẵn (không thuộc nhánh này, báo `gd-world`).
- Bot tự động (`navigator.webdriver`): không nhắc nghỉ (`?rest` để thử), không trần 🪙 (`?cap` để thử).
