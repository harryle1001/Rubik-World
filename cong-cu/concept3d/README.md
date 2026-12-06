# concept3d — dựng 3D bám concept Flow (Blender 5.3, GPU)

Lõi do Claude viết; Antigravity đọc, sửa, nâng cấp và chạy (luật người dùng 2026-12-06).

```
B="E:/Apps/Blender-5.3/blender.exe"
"$B" -b --factory-startup --python cli.py -- selftest --out <thư mục>          # phải in SELFTEST PASS
"$B" -b mo-hinh.blend --python cli.py -- match   --objs Tau --concept front=f.png,right=r.png,top=t.png --out <thư mục>
"$B" -b mo-hinh.blend --python cli.py -- texture --objs Tau --concept ... --out <thư mục> --glb tau.glb --fbx tau.fbx
```
- Chỉ chạy trên RTX 4060 Ti (OptiX/CUDA); không có card → dừng.
- Ảnh concept Flow: nền trơn, vật ở giữa, nhìn thẳng (ortho), góc front(-Y)/right(+X)/top(+Z) [+ back/left/bottom].
- Điểm = 61.8% bóng (IoU) + 38.2% màu (ΔE Lab), ĐẠT ≥ 9/10. Ngưỡng trong `c3d.NGUONG` — chỉ Claude đổi.
- `so-<góc>.png`: concept | render | chồng bóng (trắng khớp, đỏ thiếu, xanh thừa) — đưa vào báo cáo.
- CẤM công cụ AI biến ảnh thành 3D. Hình dựng bằng Blender (script + chỉnh), concept chỉ dùng làm thước + texture.
