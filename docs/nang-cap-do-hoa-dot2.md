# Nâng cấp đồ hoạ đợt 2 — mọi khu theo concept Flow (chủ dự án duyệt 2026-12-06)

Nhánh nền: **`do-hoa/dot2`** (worktree `E:\CLAUDE CODE\Rubik-World-dot2`) = `gop/antigravity` + `antigravity/truong-x5` (GĐ1, GĐ2, bộ nướng sáng) + `nang-cap/lau-dai-phep-thuat` + `antigravity/xe-dap`.
Mọi việc đợt 2 tách nhánh `antigravity/<việc>` TỪ `do-hoa/dot2`, Claude duyệt rồi gộp lại vào `do-hoa/dot2`.
Luật gốc giữ nguyên: `docs/ke-hoach-nang-cap-do-hoa.md` mục 0 (không vẽ lại cái đã có, chỉ THÊM chi tiết; camera thứ 3 lệch 0,382; Rubik quảng trường xoay ngẫu nhiên), `docs/world-standard.md` (PAL, MOD), `docs/perf/budget.md`.

## Phân vai
- **Claude (bộ não)**: kế hoạch này, duyệt concept, viết spec từng nhóm khu (file, hàm, số đo φ, ngân sách), code lõi (ánh sáng, shader, hiệu năng), duyệt + chấm + gộp.
- **Antigravity (tay chân)**: làm concept trong xưởng Flow, dựng code theo spec, tìm model CC0, nướng sáng Blender, chạy trình duyệt chụp ảnh, kiểm 2 vòng.

## Dây chuyền mỗi khu
1. **Concept Flow** (`the-gioi`, làn neon/opus): ảnh "trước" của khu (`docs/shots/unify/before/<id>-top.jpg`, `-ground.jpg`) làm **ingredient/khung đầu** → ảnh "sau" CÙNG góc, CÙNG bố cục, chỉ thêm chi tiết + `chi-tiet.json` (danh sách thứ thêm: vật, vật liệu PAL, vị trí tương đối, số lượng).
2. **Spec** (Claude): chọn mục trong chi-tiet.json làm được trong ngân sách → spec thi-cong.
3. **Dựng** (`thi-cong`, Anti): code + model CC0, gộp lưới/instancing.
4. **Nướng sáng Blender** (GPU): `node tools/bake/run.mjs --zone=<khu>` — Cycles **OptiX trên RTX 4060 Ti**, không bao giờ CPU. Chromium xuất khu dùng `tools/lib/launch-args.mjs` (card NVIDIA, không SwiftShader).
5. **Kiểm** (`test-web`): ảnh trước/sau cùng góc, `collide-test --sweep`, `walk-bot`, `perf-opt-cpu`, `perf-smooth`.

## Nhóm khu (27 khu của `tools/unify-shots.mjs`)
| Nhóm | Khu (id) |
|---|---|
| N1 Đất liền vòng trong | B Đồi thông & Phố Đà Lạt · C Thư viện & Phố mua sắm · D Thể thao & Rubik Kart · K Sân bay Cánh Diều |
| N2 Rừng & vòng ngoài | F Safari · G Học viện Hoa Phượng · H Resort Biển Xanh · I Rừng & Đền Tri Thức · zen Rừng Thiền · destiny Rừng Thiên Định |
| N3 Biển | E Làng nổi · mp:Hải đăng Mũi Sóng · mp:Làng chài Vịnh Én · islet Đảo Đồi Thông · reg:coral Quần đảo San Hô |
| N4 Học viện Pha Lê | acad-quay · acad-castle · alley Phố Phép Thuật · acad-forest · acad-village · trainB |
| N5 Vùng xa | reg:snow Núi Tuyết · reg:village Làng Cổ Việt Nam · reg:future Thành phố Tương lai · trainA |
| N6 Trung tâm | spawn Cổng trường (trường ×5 mới) · plaza Quảng trường — dùng ảnh trước MỚI (việc nướng sáng bước 0) |
| N7 Thư viện cảnh | 4 mùa × toàn đảo, 4 buổi + thời tiết ở 3 góc mốc → bảng màu trời/sương/nắng cho `sky.js` |

## Ngân sách theo mức chất lượng (chủ dự án 2026-12-06: bỏ giới hạn cứng 150)
- **Cao (máy tính)**: KHÔNG giới hạn lần vẽ / tam giác — chỉ cần ≥ 60 fps trên máy bàn. Chi tiết đợt 2 vẽ đầy đủ.
- **Vừa / Thấp (điện thoại)**: giữ ≤ 150 lần vẽ, ≥ 40 fps. Mọi chi tiết thêm của đợt 2 nằm trong **lớp chi tiết** riêng của khu (`group.userData.detail = true`, đặt tên `<khu>-detail`): mức Vừa chỉ hiện trong φ⁵ ≈ 11 m… 68 m quanh người chơi, mức Thấp tắt hẳn. Tự hạ chất lượng (FPS < 40) cũng tắt lớp này.
- Vẫn gộp lưới tĩnh (`mergeGeometries`/Batch `matV`) và InstancedMesh cho vật lặp — rẻ cho cả hai mức. Nướng sáng không thêm lần vẽ.

## Cổng Đạt
Claude + Antigravity cùng chấm ≥ 9/10 (`antigravity-viec/thang-diem.md`) → gộp vào `do-hoa/dot2`. Hết đợt: test-web toàn đảo → gộp lên nhánh chính.
