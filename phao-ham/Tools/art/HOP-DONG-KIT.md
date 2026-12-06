# Hợp đồng kit 3D đảo — Blender → Unity (Pháo Hạm)

Mọi kit đảo (props, vách đá, cột đá vôi, san hô, mốc vùng chiếm…) dựng bằng **mã Python chạy Blender 5.3 không giao diện**
và xuất FBX vào `Assets/Resources/Dao/`. Unity (`KhoDao.cs`, Claude viết) tự nạp theo tên — không cần sửa code khi thêm biến thể.

## Chạy
```
"E:/Apps/Blender-5.3/blender.exe" -b --python Tools/art/<script>.py -- Assets/Resources/Dao Tools/art/xem
```
- Render xem trước BẮT BUỘC bằng GPU (luật máy): `scene.render.engine='CYCLES'`, `scene.cycles.device='GPU'`,
  `prefs.addons['cycles'].preferences.compute_device_type` = `'OPTIX'` (lỗi → `'CUDA'`), chỉ bật thiết bị tên chứa "4060".
  Không bao giờ CPU. 64 mẫu + denoise, 1280×800, nền trời xanh nhạt. Ra `Tools/art/xem/<script>_<ten>.png` + 1 ảnh tổng `xem_<script>.jpg`.

## Quy ước lưới
- Đơn vị mét, gốc (0,0,0) = chân vật trên mặt đất/mặt nước, trục cao +Z (Blender). Xuất giống `tau.py:1070`:
  `export_scene.fbx(apply_scale_options="FBX_SCALE_ALL", bake_space_transform=True, object_types={"EMPTY","MESH"}, mesh_smooth_type="FACE", add_leaf_bones=False, bake_anim=False, colors_type="LINEAR")`.
- Hướng: mặt trước / phía ra biển của vật quay về **−Y Blender** (= +Z Unity). Cầu tàu: gốc ở đầu bờ, thân cầu chạy về −Y. Vách: mặt đá lộ ra quay −Y, lưng (+Y) áp vào đảo.
- Một file FBX = một vật = MỘT lưới tên `<TenFile>` (gộp hết bộ phận, áp modifier). Tên file: `Dao_<Loai>_<BienThe>.fbx`, vd `Dao_Dua_A.fbx`.
- **Màu theo đỉnh, không texture**: thuộc tính màu `Col`, miền CORNER, kiểu `FLOAT_COLOR`, giá trị **tuyến tính** (sRGB→linear: c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4).
  Alpha = mức lay theo gió: 0 đứng yên (thân, đá, gỗ) → 1 ngọn lá dừa / mép cờ / ngọn cỏ. Shader `PhaoHam/DatMau` đọc đúng quy ước này.
- Vật liệu: đúng MỘT vật liệu tên `Mat_Dat` (Unity thay bằng `VatLieu/Dat.mat`). Không dùng vật liệu khác.
- Phong cách: hoạt hình tươi, khối mềm vát cạnh (bevel 2 đoạn), màu theo bảng `bang-mau.json` của art bible (thiếu thì dùng bảng dưới).
  Đổ màu theo vùng: gradient tối chân → sáng đỉnh (AO giả bằng màu đỉnh), viền sáng ở cạnh trên. Không màu xám đơn điệu.
- Ngân sách tam giác: vật nhỏ ≤ 1 200 · cây ≤ 2 600 · vật vừa ≤ 6 800 · vật lớn (hải đăng, cầu tàu, vách) ≤ 11 000.
- Số đo theo φ: 0,382 · 0,618 · 1 · 1,618 · 2,618 · 4,236 · 6,854 · 11,09 · 17,94 · 29,03 m.

## Bảng màu tạm (sRGB, tới khi art bible có bang-mau.json)
cát `#F2D49B` · cát ướt `#C9A66B` · cỏ `#5DBB3F` → `#9BE05A` · lá dừa `#3E9E3A` → `#8FD14F` · thân dừa `#9C6B3C`
đá vách `#B98C5E` → `#E3C28E` (đá vàng ấm, KHÔNG xám) · đá vôi `#C9C2A8` → `#EDE6CC` · rêu `#6FA84A`
gỗ `#8A5A32` → `#C08550` · đỏ hải đăng `#D9362B` · trắng kem `#FFF4DE` · mái lá `#C9A04A` · san hô `#FF7A6B #FFB347 #B86BFF`

## Kiểm (lệnh thử của mọi việc kit)
```
"E:/Apps/Blender-5.3/blender.exe" -b --python Tools/art/kiem_kit.py -- Assets/Resources/Dao
```
(`kiem_kit.py` có sẵn — dùng, không sửa: nhập từng FBX vào cảnh trống, kiểm 1 lưới, có `Col` FLOAT_COLOR,
1 vật liệu `Mat_Dat`, số tam giác trong ngân sách, chân vật ở z≈0 (±0,1 m); in bảng + thoát 1 nếu sai.)
