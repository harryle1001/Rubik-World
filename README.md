# Rubik World — kho chung các game

Mỗi game một thư mục riêng, không trùng nhau. Lịch sử commit của từng repo cũ được giữ nguyên (dời vào thư mục con bằng `git filter-repo`).

| Thư mục | Nội dung | Repo cũ (lưu trữ) |
|---|---|---|
| `rubik-school-2d/` | **Rubik School 2D**, game web 2D pixel. Mở `rubik-school-2d/index.html`. | `harryle1001/rubik` (nhánh `main`) |
| `rubik-world-3d/` | **Rubik World 3D WEB**, three.js + máy chủ Node (client, server, android, ios). | `Rubik-World` nhánh `gop/tong-0712` |
| `phao-ham/` | **Pháo Hạm**, game Unity. | `harryle1001/PhaoHam` (nhánh `main`) |
| `rubik-world-unity/` | Bản Rubik dựng bằng Unity (sản phẩm riêng, chung máy chủ). | `RubikWorld-Unity` (chỉ có trên máy) |
| `cong-cu/concept3d/` | Công cụ Blender dựng mô hình từ concept Flow, dùng chung. Không phải game. | `concept3d` (chỉ có trên máy) |
| `luu-tru/` | Bản cũ giữ để tham khảo: `rubik-school-3d/` (các bản 3D đời đầu), `rubik-school-2d-cu/` (bản 2D online Phaser, `net/`, `plan_v65/`). | — |

## File lớn

- Unity: `Library/`, `Temp/`, `Build/`, `Logs/`, `UserSettings/` không đưa lên git (xem `.gitignore` trong từng thư mục Unity).
- File nặng mới của hai thư mục Unity (fbx, exr, psd, tga, blend, ảnh nướng, video) đi qua **Git LFS** theo `.gitattributes`. Lịch sử cũ vẫn là file git thường.
- Hai game web (`rubik-school-2d/`, `rubik-world-3d/`) không dùng LFS để Netlify và GitHub Pages build được như cũ.

## Triển khai

- Netlify / GitHub Pages của Rubik School 2D: đặt thư mục gốc (base directory) là `rubik-school-2d/`.
- Rubik World 3D: chạy lệnh trong `rubik-world-3d/` (`npm install`, `npm start`).
