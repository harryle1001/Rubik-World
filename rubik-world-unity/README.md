# Đảo Rubik — phiên bản 3D Unity

Đây là **sản phẩm riêng**, làm song song với bản web và **không thay thế** bản web.

| | Bản web (giữ nguyên, vẫn phát triển) | **Phiên bản 3D Unity** (dự án này) |
|---|---|---|
| Mã nguồn | `D:\CLAUDE CODE\Rubik-World` (github harryle1001/Rubik-World) | `D:\CLAUDE CODE\RubikWorld-Unity` (git cục bộ) |
| Công nghệ | Three.js + Capacitor | Unity 6000.3.29f1, URP (Mobile/PC), Netcode for GameObjects |
| App điện thoại | `vn.truongrubik.island` — "Đảo Rubik" | `vn.truongrubik.island3d` — "Đảo Rubik 3D Unity" |
| File build | (trang web, app Capacitor) | `Build/DaoRubik3DUnity.exe`, `Build/DaoRubik3DUnity.apk` |

## Dùng chung với bản web

- Bố cục và toạ độ lấy từ `client/js/island/layout.js`. Câu hỏi, cốt truyện và thoại lấy từ bản web rồi xuất ra JSON.
- Máy chủ và tài khoản: phiên bản 3D Unity sẽ gọi API của máy chủ web (đăng nhập, lưu tiến độ, ví), nên học sinh dùng một tài khoản cho cả hai bản.
- Quy tắc: **không sửa repo web từ dự án này**. Nếu cần lấy dữ liệu, dùng worktree riêng (ví dụ `RubikWorld-web-sosanh`).

## Tài liệu

- `KIEM-KE.md`: những gì lấy được từ bản web, những gì phải viết lại, lộ trình theo đợt.
- `BAO-CAO-THU.md`: kết quả bản thử (ảnh so sánh, hiệu năng, video, mạng, APK).

## Dựng và build

```
Unity.exe -batchmode -quit -projectPath "D:/CLAUDE CODE/RubikWorld-Unity" -executeMethod RubikWorld.XayDung.ChayHet       # Windows
Unity.exe -batchmode -quit -projectPath "D:/CLAUDE CODE/RubikWorld-Unity" -buildTarget Android -executeMethod RubikWorld.XayDung.BuildAndroid   # APK
```

## Lối tắt (Start Menu + Desktop)

- **Đảo Rubik (bản web)** → `D:\Apps\dao-rubik\choi-ban-web.cmd`: bật máy chủ Node của `D:\CLAUDE CODE\Rubik-World` ở cổng **3618** (nếu chưa chạy; log `D:\Apps\dao-rubik\web-server.log`) rồi mở `http://localhost:3618/ocean.html`. Bản đưa lên Render (`truong-rubik.onrender.com`) đang trả 404.
- **Đảo Rubik 3D Unity** → `Build\DaoRubik3DUnity.exe`. Muốn xem lối hoạt hình thì sửa lối tắt, thêm `-toon`.
- Tạo lại 2 lối tắt: `powershell -File D:\Apps\dao-rubik\tao-loi-tat.ps1`.

## Kiểm kê thư mục (05/12/2026)

| Thư mục | Cỡ | Nội dung |
|---|---|---|
| `Build/` | 162 MB | `DaoRubik3DUnity.exe` + `_Data`, `DaoRubik3DUnity.apk` (39 MB) |
| `Video/` | 51 MB | `dao-rubik-unity-13s.mp4` (27 MB), `-nho.mp4` (26 MB) |
| `Shots/` | 71 MB | `so-sanh/` (web + Unity, 20 ảnh), `ghep/` (10 cặp web–Unity), `mang/` (3 máy), `toon/` (`thuc`, `hoat`, `ghep` ảnh thật – hoạt hình) |
| `Do/` | 10 KB | số đo hiệu năng JSON (Mobile/PC, ảnh thật/toon) |
| `Assets/` | 23 MB | mã C#, shader, texture, vật liệu, cảnh |
| `Library/` | 8 GB | bộ đệm Unity (tự sinh, không lưu git, xoá được — Unity dựng lại khi mở) |

Đã dọn: khung PNG quay video (1,8 GB), bản build trước khi đổi tên, ảnh thử toon trung gian, worktree so sánh `RubikWorld-web-sosanh` (tạo lại bằng `git -C "D:/CLAUDE CODE/Rubik-World" worktree add --detach "D:/CLAUDE CODE/RubikWorld-web-sosanh" <commit>` nếu cần chạy lại `tools/chup-web.mjs`).

## Chạy thử tự động: KHÔNG hiện cửa sổ (luật 05/12/2026)

Chơi thử, chụp ảnh, đo hoặc quay bản build thì **không chạy thẳng `Build\*.exe`** (hook `unity-batch-guard` sẽ chặn). Phải chạy trên màn hình ẩn:

```
powershell -NoProfile -File "D:/CLAUDE CODE/scripts/chay-an/chay-an.ps1" -Exe "D:/CLAUDE CODE/RubikWorld-Unity/Build/DaoRubik3DUnity.exe" -Args "-chup <thư-mục>" [-TimeoutSec 600] [-NoWait]
```

Unity Editor chỉ chạy `-batchmode`. Lối tắt Desktop là để người dùng tự mở chơi.
