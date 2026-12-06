# Gộp việc làm trên máy tính (DESKTOP-NB55PD1) vào nhánh chính — 06/12/2026

Nhánh gộp: `claude/gop-may-tinh` (từ `claude/elegant-archimedes-mdknl3` @ e1f666cb) → merge vào nhánh chính.
Chỉ merge (không rebase, không force-push). Không xoá nhánh máy tính nào.

## 1. Quan hệ nhánh (đã xác định trước khi gộp)
- Tất cả tách từ nhánh chính ở `b8b14a00` (trừ `nghe-thuat` ở `1ebd7c44`, `trailer` ở `7aadff48`).
- `antigravity/trailer` ⊂ `gop/antigravity`; `gop/antigravity` chứa cả commit `nghe-thuat` (art).
- `nang-cap/do-hoa` chứa phần lớn `truong-x5` (đến ed1f9de3) + GĐ2 bản 3; `truong-x5` còn thêm vài commit Tự lưu.
- `lau-dai-phep-thuat` và `lau-dai-san` chung gốc G7a/G7b; `xe-dap`, `thu-cung`, `cua-hang-dot-3` chung gốc đợt 2–3 cửa hàng.
- Không nhánh nào nằm trọn trong nhánh khác (trừ trailer) → gộp 9 lần, thứ tự:
  truong-x5 → nang-cap/do-hoa → lau-dai-phep-thuat → lau-dai-san → cua-hang-dot-3 → thu-cung → xe-dap → nghe-thuat → gop/antigravity.
- Kiểm: cả 10 nhánh đều là tổ tiên của `claude/gop-may-tinh` (`git merge-base --is-ancestor`), không file nào của nhánh chính hay nhánh máy tính bị xoá.

## 2. Xung đột & cách giải
| Nhánh | File | Cách giải |
|---|---|---|
| truong-x5 | `.gitignore` | giữ cả 2 dòng (walk-grid gd-world + `tools/bake/in/`) |
| truong-x5 | `player.js` | bỏ cuộn chuột phóng/thu (chủ dự án 05/12: khoá camera góc 3) nhưng giữ `input.jumpHeld` (nhảy giữ lâu, gd-feel); FOV theo tốc độ + `shiftView()` lệch trái cùng tồn tại |
| truong-x5 | `ocean.js` | giữ `createGdWorld` + `schoolCampus.bindWaymarks()` |
| lau-dai-phep-thuat, lau-dai-san, thu-cung | `CREDITS.txt` | giữ đủ mọi khối (gd-feel juice + 24 tranh Hội Trường Vạn Đăng + 10 model ld_* + thú cưng) |
| lau-dai-san | `academy/index.js` | giữ cả `createGrandHall` (Hội Trường Vạn Đăng) và `createCourtDress` (trang trí 3 sân) |
| thu-cung | `economy/wear-art.js` | giữ bản cua-hang-dot-3 (cùng bản sửa "kiểm đồ mặc vòng 1", có thêm mốc tay cho đồ cầm tay) |
| gop/antigravity | `ocean.js` | renderer: giữ xử lý mất ngữ cảnh GPU + `preserveDrawingBuffer` khi `?trailer`; intro/opening giữ `pending/decided` (gd-loop) + nhánh `?trailer`; vòng lặp tách `stepOneFrame(dt0)` cho trailer nhưng giữ hit-stop (juice) + cap30 |
| gop/antigravity | `sample/plaza.js` | giữ Rubik quảng trường xoay ngẫu nhiên 9 lớp (chủ dự án) + `itemR` khi `?trailer` |
| gop/antigravity | `tools/lib/boot.mjs` | dùng `launchArgs()` (cùng cờ GPU; `SWIFTSHADER=1` → vẽ bằng CPU) |

## 3. Đối chiếu artifact (https://claude.ai/artifact/TBKNZ3mhwEwU2cQoJxy8jk)
- 489 file. Mã băm `economy/wear-art.js` trên artifact = bản của commit `f4abedba` (05/12 03:19) → artifact đóng gói từ code đã có trong mọi nhánh máy tính.
- Dò mẫu ~40 đường dẫn (vrm, noel, tex, school/, js lẻ): đều có trong repo. `pack*.wasm`, `vrm/*.wasm` là sản phẩm `scripts/build-artifact.sh`.
- **Không thấy file nào chỉ có trên artifact.** Artifact cũ hơn bản gộp (chưa có juice, gd-world, school-campus, grand-hall, trailer…) → nên đóng gói lại.

## 4. Lỗi phát sinh sau gộp (mỗi sửa 1 commit)
| # | Lỗi | Sửa |
|---|---|---|
| 1 | Lúc tải: 404 `/assets/baked/school-campus.json/.bin` (school-campus.js gọi nướng sáng nhưng chưa nướng/không commit trên nhánh nào) | `baked.js`: danh sách `BAKED` khu đã nướng (hiện `lighthouse`), khu khác bỏ qua không gọi mạng. **Máy tính:** nướng xong school-campus thì commit `client/assets/baked/school-campus.*` và thêm tên vào `BAKED`. |

## 5. Kiểm thử (máy cloud, SwiftShader — không có GPU; ms chỉ so tương đối cùng máy)
- `node --check` mọi .js/.mjs đổi: ✅ không lỗi.
- `full-playtest` (36 ca): desk 35/36 → ca `load` (404 trên) chạy lại sau sửa ✅ ⇒ **36/36**; port 34/36 → `destiny` (bot chạm joystick lệch, máy tính qua) và `lighthouse` (thuyền chậm do khung hình CPU) chạy lại ✅ ⇒ **36/36**; land **36/36**.
  Trước gộp (docs/gd-audit-world.md): desk 36/36, port 36/36, land 36/36 sau chạy lại npc/ferry → không tụt.
- `collide-test --sweep`: KQ_SWEEP
- `perf-gpu` / `perf-smooth` (bản cũ cổng 3001 vs bản gộp cổng 3000, cùng máy): KQ_PERF
