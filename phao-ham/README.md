# Pháo Hạm

Hải chiến tàu buồm hoạt hình 3 đấu 3, chơi mạng — kỹ năng quyết định, không bán sức mạnh.
Thiết kế chi tiết: [THIET-KE.md](THIET-KE.md).

- **Engine:** Unity 6000.3.29f1 (URP), Netcode for GameObjects 2.14 (máy chủ quyết định mọi thứ).
- **Tàu:** dựng bằng mã Blender 5.3 — `Tools/art/tau.py` → FBX vào `Assets/Resources/Tau/`.
- **Ảnh nền, texture (gỗ, buồm, nước, cỏ, cát, đá, bầu trời):** vẽ bằng Gemini (Nano Banana Pro), xóa dấu bằng `Tools/art/xoa_dau*.py`.
- **Mọi con số theo φ = 1,61803.**

## Dựng & build
```
Unity.exe -batchmode -quit -projectPath <thư mục> -executeMethod PhaoHam.XayDung.ChayHet      # PC → Build/PhaoHam.exe
Unity.exe -batchmode -quit -projectPath <thư mục> -buildTarget Android -executeMethod PhaoHam.XayDung.BuildAndroid   # → Build/PhaoHam.apk
```

## Tham số dòng lệnh (thử tự động)
`-autohost` `-autojoin <ip>` `-server` (dùng với `-batchmode -nographics`) `-bots N` `-demnguoc s` `-thoigiantran s`
`-lop 0|1|2` `-chedo 0|1` (0 Hạm đội · 1 Chiếm 3 vùng) `-tuthu N` (tự kiểm: N trận bot-đấu-bot, thoát mã 0 sạch / 1 lỗi; kèm `-tocdothu k` `-tuthulog file`) `-mokhoa` `-tulai` `-dienthoai` `-camung` `-chup file.png -chupsau s` `-thoatsau s`
Sinh vật biển: `-megalodon [giây]` (ép megalodon xuất hiện, mặc định giây 26 của trận) `-camap` (ép cá mập cắn tàu cháy/dưới 61,8% máu) `-khongsinhvat` (tắt cảnh vật)

## Mã nguồn chính (`Assets/PhaoHam/Scripts`)
Core (thông số φ, nâng cấp, hồ sơ, đạn đạo) · KyNang (kỹ năng, luật bộ phận/thưởng) · Mang (mạng) · TranDau (luật trận, chế độ) · ShipNet (tàu) + ShipNet.ChienDau (bắn, trúng, bộ phận, kỹ năng) · ChienDauKhach (vạch quỹ đạo, khói, phím F/G/X/3) · NaoBot · QuanLyDan ·
HieuUng (hạt + âm thanh tổng hợp) · TheGioi (biển, đảo) · DieuKhien (camera ngang mạn, bàn phím/chuột/cảm ứng) · GiaoDien (uGUI) · CamUng · Game.
Editor: `Assets/PhaoHam/Editor/XayDung.cs`. Shader: `Assets/PhaoHam/Shaders`.
