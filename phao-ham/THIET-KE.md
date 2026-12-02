# Pháo Hạm — hải chiến tàu buồm 3 đấu 3

Game bắn pháo bằng thuyền buồm hoạt hình, tươi sáng, chơi mạng. Kỹ năng quyết định; tiến bộ bằng kinh nghiệm, **không bán sức mạnh**.

## Vòng chơi
- 2 đội (Xanh / Đỏ), mỗi đội 3 tàu (thiếu người thì bot lấp). Không hồi sinh.
- Thắng khi: đánh chìm cả hạm đội địch · hoặc chiếm vòng tròn giữa biển đủ 100 điểm · hoặc hết 618 giây thì đội còn nhiều % máu hơn thắng.
- Hết trận: nhận kinh nghiệm = 100 + sát thương/26 + 260 mỗi tàu hạ + 420 nếu thắng.

## Kỹ năng (vì sao không phải cày là thắng)
- **Đạn bay vòng cung, mất 3–6 giây** → phải ngắm đón đầu theo hướng chạy của địch. Tâm ngắm hiện khoảng cách + thời gian bay.
- **Pháo hai mạn chỉ bắn được ±62°** → phải quay mạn về phía địch, đổi lại lộ mạn ra cho địch bắn.
- **Giáp có góc**: đạn xuyên giáp đánh vào mạn chéo quá 60° thì **nảy**. Đặt tàu chéo góc = sống lâu hơn. Mũi/đuôi giáp mỏng nhưng chỉ mất 38,2% sát thương.
- **Chọn đạn**: xuyên giáp (mạnh, cần đúng góc, xuyên quá tàu nhỏ thì chỉ 10%) / nổ mảnh (đều tay, gây cháy). Đổi đạn = nạp lại từ đầu.
- **Cháy** mất máu dần 26 giây; E dập lửa, nghỉ 68 giây → dùng đúng lúc.
- **Số máy theo nấc** (lùi, dừng, 1/4…hết máy) + bánh lái có quán tính → né đạn bằng đổi tốc độ.

## Ba lớp tàu (số theo φ)
| Tàu | Dài | Máu | Tốc độ | Tầm | Nạp | Xuyên | Vai trò |
|---|---|---|---|---|---|---|---|
| Cá Heo | 26 m | 6.800 | 31 hải lý | 1.100 m | 4,2 s | 68 mm | nhanh, đốt tàu lớn bằng nổ mảnh |
| Cá Voi | 42 m | 16.800 | 25 hải lý | 1.600 m | 6,8 s | 178 mm | cân bằng |
| Rùa Biển | 68 m | 42.000 | 20 hải lý | 2.200 m | 11 s | 466 mm | trâu, một loạt mạn có thể xóa sổ |

Cá Voi mở khi đạt 2.618 kinh nghiệm tổng, Rùa Biển 6.854.

## Nâng cấp (mỗi tàu 5 nhánh × 5 cấp, giá 100 → 162 → 262 → 424 → 685 KN)
Pháo −4,2% nạp · Đạn +4,2% sát thương · Máy +2,6% tốc độ · Giáp +4,2% máu · Lái +6,8% bẻ lái/xoay pháo.
Tối đa ~21% — người mới vẫn thắng được người cày nếu chơi giỏi hơn.

## Kỹ thuật
- Unity 6000.3.29f1, URP, Netcode for GameObjects 2.14 (máy chủ quyết định mọi thứ: di chuyển, đạn, trúng, máu → chống gian lận). Máy khách chỉ gửi phím + điểm ngắm.
- Chơi mạng qua IP, cổng 7777: LAN, hoặc Tailscale (bạn bè gõ IP 100.x của máy chủ). Máy chủ riêng: `PhaoHam.exe -batchmode -nographics -server`.
- Tàu dựng bằng Blender bằng mã: `D:\CLAUDE CODE\PhaoHam-art\tau.py` → FBX vào `Assets/Resources/Tau/`.
- Dựng lại dự án + build: `Unity.exe -batchmode -quit -projectPath D:/CLAUDE CODE/PhaoHam -executeMethod PhaoHam.XayDung.ChayHet` → `Build/PhaoHam.exe`.

## Còn làm sau (để lên online thật)
- Hồ sơ/kinh nghiệm đang lưu trên máy người chơi → chuyển lên máy chủ (Unity Cloud Save hoặc máy chủ riêng) để không sửa được.
- Ghép trận qua Internet không cần IP: Unity Relay + Lobby (cần tạo tổ chức Unity Cloud).
- Bán đồ chỉ để trang trí (màu buồm, cờ, tượng mũi) — không bao giờ bán chỉ số.
