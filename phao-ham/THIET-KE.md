# Pháo Hạm — hải chiến tàu buồm 3 đấu 3

Game bắn pháo bằng thuyền buồm hoạt hình, tươi sáng, chơi mạng. Kỹ năng quyết định; tiến bộ bằng kinh nghiệm, **không bán sức mạnh**.

## Vòng chơi & chế độ
- 2 đội (Xanh / Đỏ), mỗi đội 3 tàu (thiếu người thì bot lấp). Chọn chế độ bằng `-chedo 0|1` (hoặc `TranDau.CheDoMacDinh` từ menu).
- **Chế độ 0 · Hạm đội** — không hồi sinh. Thắng khi: đánh chìm cả hạm đội địch · hoặc chiếm vòng tròn giữa đủ 100 điểm (1,618 điểm/s mỗi tàu, tối đa 3) · hoặc hết 618 giây thì đội còn nhiều % máu hơn thắng.
- **Chế độ 1 · Chiếm 3 vùng** — 3 vùng A/B/C (bán kính 162 m, đối xứng qua tâm, tránh đảo). Chiếm: 100/26 điểm/s cho 1 tàu, mỗi tàu thêm +61,8% (tối đa 3); hai đội cùng trong vùng → đứng yên. Mỗi vùng đang giữ +1,618 điểm đội/s, hạ tàu địch +110. Đủ **1000** điểm thắng; hết giờ thì nhiều điểm hơn (hòa → nhiều % máu). Mỗi tàu **hồi sinh một lần** sau 11 s ở điểm xuất phát; hạ hết địch (không còn lượt hồi sinh) cũng thắng.
- **Người bỏ trận**: tàu không biến mất — bot lái thay đến hết trận để đội không thiếu người; người bỏ không nhận thưởng, trận sau KN ×0,618.
- **Bắn đồng đội**: vẫn gây sát thương; bị trừ KN (sát thương/13, hạ đồng đội −420). Bắn quá 10% máu của chính mình → từ đó mọi sát thương lên đồng đội **phản lại** chính người bắn.

## Kinh nghiệm theo đóng góp
KN = 100 + sát thương/26 + 260 × hạ + 110 × hỗ trợ + 2,618 × điểm chiếm + phát hiện/42 − đồng đội/13 − 420 × hạ đồng đội + 420 nếu thắng (tối thiểu 26).
- **Hỗ trợ**: đã gây sát thương lên tàu bị người khác hạ. **Phát hiện**: sát thương đồng đội gây lên tàu mà bạn (Cá Voi) đang định vị.
- **Điểm trận** (bảng điểm, `ShipNet.diemTran`) = phần đóng góp ở trên (không tính 100 cơ bản và thưởng thắng).

## Cách bắn (kỹ năng quyết định)
- **Đạn bay vòng cung, mất 3–6 giây** → phải ngắm đón đầu. **Vạch quỹ đạo** vẽ đường bay dự đoán từ khẩu pháo tới điểm rơi + **vòng tản** (elip: ngang r, dọc r·φ). Màu: xanh = có khẩu sẵn sàng · trắng = đang nạp · cam = ngoài tầm · đỏ = chưa khẩu nào quay tới (phải quay mạn).
- **Tản đạn động** (`doTan` 0,618 → 1,618): giữ ngắm ổn định → co về 0,618 (hằng số thời gian 1,618 s); tàu quay gắt hoặc vẩy ngắm nhanh → nở tới 1,618; mỗi loạt bắn giật nở thêm 0,236.
- **Chế độ bắn (X)**: *Cả mạn* — mọi khẩu sẵn sàng nổ cùng lúc. *So le* — từng khẩu cách nhau 0,236 s, tản ×0,786 (1/√φ), giật ít hơn → chỉnh ngắm giữa loạt.
- **Nạp từng khẩu**: mỗi khẩu nạp riêng; vòng nạp trên HUD theo từng khẩu.
- **Pháo hai mạn chỉ bắn được ±62°** → phải quay mạn về phía địch, đổi lại lộ mạn.
- **Chọn đạn**: 1 xuyên giáp (mạnh, cần đúng góc, xuyên quá tàu nhỏ chỉ 10%) · 2 nổ mảnh (đều tay, gây cháy) · **3 đạn xích** (giới hạn 5/8/13 viên mỗi trận theo lớp): sát thương ×0,382, không xuyên; trúng là **chậm ×0,786 trong 6,8 s** và xé buồm (~3 phát cùng lớp → hỏng buồm/máy). Đổi đạn = nạp lại từ đầu.
- **Giáp có góc**: AP đánh mạn chéo quá 60° thì **nảy**. Mũi/đuôi giáp mỏng nhưng chỉ mất 38,2% sát thương.

## Máu & hư hại bộ phận
- **Thân** = máu chính. Các bộ phận có máu riêng (phần trăm máu tàu):
  - **Bánh lái** (16,2%, trúng phần đuôi, sát thương ×φ): hỏng → **kẹt lái** ở góc lúc hỏng trong 11 s.
  - **Buồm/máy** (23,6%, trúng phần cao hoặc nổ mảnh ×0,382, đạn xích): hỏng → **tốc độ ×0,618** trong 16 s.
  - **Kho đạn** (hiếm 1,6% mỗi phát xuyên vào giữa thân, thấp): **nổ lớn** mất thêm 38,2% máu + cháy. Mỗi trận tối đa một lần.
  - **Cháy**: 0,31% máu/s trong 26 s. **Thủng nước** (23,6% mỗi phát xuyên sát mặt nước): 0,42% máu/s trong 26 s và tốc ×0,854.
- **Sửa chữa (E)**: dập lửa, bịt thủng, sửa lái + máy; nghỉ 68 s. Tự hết hỏng sau thời gian trên (bộ phận về 61,8%).
- **Hồi máu giới hạn**: 38,2% sát thương đạn (100% sát thương cháy/thủng) thành "máu có thể hồi"; chỉ Cá Voi (Sửa nhanh) hồi được, mỗi lần ≤16,2% máu, cả trận ≤38,2% máu.

## Kỹ năng chủ động (F / G, hồi chiêu theo dãy φ)
| Tàu | F | G |
|---|---|---|
| Cá Heo | **Tăng tốc** — tốc ×1,382, bẻ lái ×1,236, tăng tốc ×φ; 6,8 s, hồi 42 s | **Màn khói** — khói bán kính 110 m 16 s, hồi 68 s: địch bắn vào khói tản ×2,618; tàu trong khói không hiện với địch ở xa hơn 260 m, bot không nhắm được |
| Cá Voi | **Định vị** — đánh dấu mọi địch trong 1,618× tầm 11 s, hồi 42 s: cả đội bắn chúng tản ×0,618, lộ cả trong khói | **Sửa nhanh** — sửa mọi bộ phận + hồi phần máu có thể hồi; hồi 68 s |
| Rùa Biển | **Giáp tạm** — nhận sát thương ×0,618 trong 6,8 s, hồi 42 s | **Bắn chụm** — tản ×0,618 và không nở khi quay trong 11 s, hồi 42 s |

Trạng thái hồi chiêu đồng bộ qua `sanKN1/2` (giờ máy chủ sẵn sàng) và `hetKN1/2` (giờ hết hiệu lực); HUD đọc `HoiConLai(k)`, `TiLeHoi(k)`, `DangHieuLuc(k)`, `KyNangCua(k)`; điện thoại gọi `ShipNet.CuaToi.YeuCau(HanhDong.KyNang1)`.

## Ba lớp tàu — bảng cân bằng theo φ
Mỗi bậc lớp: **máu, sát thương/phát, xuyên ×φ²** · **nạp, tản, tỉ lệ cháy ×φ** · **tầm ×√φ** · **tốc ×1/√φ** · **bẻ lái, xoay pháo ×1/φ**.

| Tàu | Dài | Máu | Giáp mạn | Tốc độ | Tầm | Nạp | AP / HE | Xuyên | Pháo/mạn | Xích | Vai trò |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Cá Heo | 26 m | 6.800 | 16 mm | 31 hải lý | 1.272 m | 4,2 s | 560 / 350 | 68 mm | 3 | 5 | nhanh, đốt tàu lớn bằng nổ mảnh, khói để thoát |
| Cá Voi | 42 m | 17.800 | 110 mm | 24,5 hải lý | 1.618 m | 6,8 s | 1.466 / 916 | 178 mm | 4 | 8 | cân bằng, định vị cho cả đội |
| Rùa Biển | 68 m | 46.600 | 288 mm | 19 hải lý | 2.058 m | 11 s | 3.838 / 2.399 | 466 mm | 5 | 13 | trâu, kết liễu bằng bắn chụm |

**Lý do:**
- Máu và sát thương/phát cùng ×φ² → số phát cần để hạ tàu *cùng lớp* như nhau ở mọi bậc; nhưng nạp ×φ nên sát thương/giây mỗi khẩu chỉ ×φ → Rùa không "một loạt xóa sổ" Cá Heo đang chạy (tản ×φ, Cá Heo nhỏ và nhanh).
- Tầm ×√φ, tốc ×1/√φ: tàu lớn bắn xa hơn nhưng không chạy thoát; tàu nhỏ quyết định khoảng cách giao chiến.
- Giáp mạn 16 / 110 / 288: AP Cá Heo không thủng mạn Rùa → phải dùng nổ mảnh/xích (đúng vai); AP Cá Voi thủng mạn Cá Voi khi đánh vuông, nảy khi đặt chéo → đặt góc là kỹ năng.
- Đạn xích 5 / 8 / 13 (dãy Fibonacci ≈ φ) — tỉ lệ với số pháo mỗi mạn.

Cá Voi mở khi đạt 2.618 kinh nghiệm tổng, Rùa Biển 6.854.

## Nâng cấp (mỗi tàu 5 nhánh × 5 cấp, giá 100 → 162 → 262 → 424 → 685 KN)
Pháo −4,2% nạp · Đạn +4,2% sát thương · Máy +2,6% tốc độ · Giáp +4,2% máu · Lái +6,8% bẻ lái/xoay pháo.
Tối đa ~21% — người mới vẫn thắng được người cày nếu chơi giỏi hơn. Kỹ năng, đạn xích, hồi máu **không** nâng cấp được.

## Luồng trận (vòng 2)
- **Đếm ngược**: đầu vòng báo luật của chế độ; 3 · 2 · 1 · **KHAI HỎA!**; trong trận báo còn 60 / 30 / 10 giây; vùng bị chiếm; tàu mình hồi sinh sau 11 s.
- **Hồi sinh** (chế độ 3 vùng): ở ô xuất phát xa địch nhất, **được bảo vệ 2,618 s** (đạn chỉ nảy), nạp sẵn pháo, xóa định vị/xích.
- **Kết thúc**: đạn đang bay bị xóa (không ai chìm sau khi chấm điểm); **bảng thành tích** mọi tàu (điểm, sát thương, hạ, hỗ trợ, chiếm, phát hiện, số lần chìm, bỏ trận) + **MVP** (điểm cao nhất, hòa thì đội thắng) gửi cho mọi máy qua `CongTran` để giao diện vẽ.
- **Chống lạm dụng**: hành động (kỹ năng/chế độ bắn/xích) tối đa ~10 lần/s mỗi tàu; nòng pháo chạm hoặc bị đảo che thì không bắn được (không bắn xuyên đảo); đạn va đảo do máy chủ dò từng bước.
- **Tự kiểm**: `-batchmode -nographics -server -tuthu N` chạy N trận bot-đấu-bot, ghi `[PH-TUTHU]` tóm tắt mỗi trận + bất biến (máu, vị trí, tản), đếm lỗi, thoát mã 0/1 (`Tools/tuthu.bat`).

## Bot
Chọn mục tiêu theo điểm ưu tiên (gần · yếu máu · thủng được giáp · đang lộ mạn · bị định vị; bỏ qua tàu trong khói) · giữ cự ly 0,618 tầm và đặt chéo góc (Rùa chéo hơn) · **né đạn bằng đổi số máy** khi thấy đạn địch sắp rơi quanh mình · đổi nhịp tốc độ định kỳ cho khó đoán · ngắm đón đầu có sai số riêng · chọn đạn theo giáp, dùng xích hãm tàu nhanh · dùng kỹ năng theo lớp · sửa chữa khi hỏng lái/máy · chế độ 3 vùng: mỗi bot ưu tiên một vùng · **giữ đội hình** (lạc xa đồng đội quá φ× tầm thì nhập lại) · **rút lui khi máu < 38,2%** · **gỡ kẹt đảo** (đứng yên > 4,2 s khi đang chạy → lùi + bẻ ngược) · **không bắn** khi đồng đội ở trong vòng tản quanh điểm rơi hoặc chắn trước nòng · bẻ lái analog tỉ lệ góc lệch.

## Điều khiển (bổ sung)
F / G kỹ năng · X đổi chế độ bắn · 3 nạp/bỏ đạn xích · E sửa chữa (dập lửa, bịt thủng, sửa lái/máy).

## Kỹ thuật
- Unity 6000.3.29f1, URP, Netcode for GameObjects 2.14 (máy chủ quyết định mọi thứ: di chuyển, đạn, trúng, máu → chống gian lận). Máy khách chỉ gửi phím + điểm ngắm.
- Chơi mạng qua IP, cổng 7777: LAN, hoặc Tailscale (bạn bè gõ IP 100.x của máy chủ). Máy chủ riêng: `PhaoHam.exe -batchmode -nographics -server`.
- Tàu dựng bằng Blender bằng mã: `D:\CLAUDE CODE\PhaoHam-art\tau.py` → FBX vào `Assets/Resources/Tau/`.
- Dựng lại dự án + build: `Unity.exe -batchmode -quit -projectPath D:/CLAUDE CODE/PhaoHam -executeMethod PhaoHam.XayDung.ChayHet` → `Build/PhaoHam.exe`.

## Còn làm sau (để lên online thật)
- Hồ sơ/kinh nghiệm đang lưu trên máy người chơi → chuyển lên máy chủ (Unity Cloud Save hoặc máy chủ riêng) để không sửa được.
- Ghép trận qua Internet không cần IP: Unity Relay + Lobby (cần tạo tổ chức Unity Cloud).
- Bán đồ chỉ để trang trí (màu buồm, cờ, tượng mũi) — không bao giờ bán chỉ số.
