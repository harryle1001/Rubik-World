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
