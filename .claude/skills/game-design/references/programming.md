# Lập trình game — mẫu thiết kế & three.js trên điện thoại

Dựa trên *Game Programming Patterns* (Nystrom, miễn phí), Red Blob Games, tài liệu three.js. Ví dụ ánh xạ vào code dự án.

## 1. Mẫu cốt lõi
| Mẫu | Dùng khi | Trong dự án |
|---|---|---|
| **Vòng lặp game** (update theo dt, vẽ) | mọi thứ; kẹp dt ≤ 1/20 s để tránh nhảy cóc | `ocean.js` animate |
| **Bước cố định cho vật lý** | vật lý ổn định bất kể FPS: tích luỹ dt, bước 1/60 | `player.js`, xe |
| **Máy trạng thái** | nhân vật đi/chạy/bơi/leo/lái; mini game | `traverse/`, `player.js` |
| **Lệnh (Command)** | ánh xạ đầu vào → hành động; phát lại, bot thử | điều khiển, bot playtest |
| **Quan sát / sự kiện** | tách hệ thống (nhặt vàng → âm, HUD, nhiệm vụ) | `ctx.on/emit`, `events.js` |
| **Object pool** | hạt, đạn, chữ bay — không cấp phát mỗi khung | hạt, toast |
| **Lưới không gian** (spatial hash) | va chạm, tìm NPC gần | `collide.js` |
| **Dirty flag** | chỉ cập nhật ma trận/khung bao khi đổi | `matrixAutoUpdate=false` đồ tĩnh |
| **Flyweight** | dùng chung lưới/vật liệu cho nhiều bản sao | `InstancedMesh`, `userData.shared` |
| **Thành phần (Component/ECS nhẹ)** | thực thể có nhiều khả năng ghép | NPC, thú |
| **Service locator / ctx** | truy cập hệ thống chung | đối tượng `ctx` |
| **Double buffer** | trạng thái đọc/ghi trong cùng khung | `ctx.offer` 2 slot |

## 2. Thuật toán hay dùng (Red Blob Games)
- **A\*** trên lưới/đồ thị điểm đi (NPC dẫn đường, bot), heuristic khoảng cách thẳng.
- **Nhiễu (noise) fbm** cho địa hình, màu, gió.
- **Nội suy/easing**: lerp với `1 - exp(-k·dt)` để mượt không phụ thuộc FPS.
- **Lò xo giảm chấn** cho camera, UI.
- **Dò tia (raycast)** có giới hạn số tia/khung.

## 3. three.js trên điện thoại — checklist hiệu năng
- Ngân sách: ≤ 150 draw call, ≤ 300k tam giác, texture ≤ 512 px điện thoại; đo `renderer.info`.
- **Gộp lưới tĩnh** (mergeGeometries) theo vật liệu; **InstancedMesh** cho đồ lặp (cây, đèn, ghế).
- **LOD** + ẩn xa (fog che); nội thất chỉ vẽ khi ở trong.
- **Không cấp phát trong vòng lặp** (Vector3 tạm tái dùng) → tránh GC giật.
- **Biên dịch shader trước** (`renderer.compileAsync`) và **làm nóng** texture khi tải → hết khựng lần đầu nhìn.
- Chia việc nặng qua nhiều khung (`ctx.slice`/`ctx.idle`), tải dần theo vùng.
- Bóng: chỉ 1 đèn hướng đổ bóng, vùng bóng nhỏ quanh người chơi; tắt trên máy yếu.
- DPR điện thoại ≤ 1,5–2; tự hạ độ phân giải khi FPS tụt (dynamic resolution).
- Dỡ khu: `freeAll(root)` — dispose geometry/material/texture không dùng chung.
- Đo: `tools/perf-gpu.mjs`, `tools/perf-opt-cpu.mjs`, `tools/perf-smooth.mjs`.

## 4. Tổ chức code
- 1 file ≤ ~800 dòng, 1 trách nhiệm; tính năng mới = file mới móc vào `ctx`.
- Dữ liệu (số đo, câu hỏi, giá) tách khỏi logic (`plan.js`, `data/`, `catalog.js`).
- Hằng số theo φ/Fibonacci ở một chỗ (`layout.js`, `standard.js`).
- Mỗi tính năng có công cụ kiểm thử bằng Playwright (bot chơi, ảnh chụp, số đo).

## 5. Mạng (online)
- Máy chủ có quyền (authoritative) cho tiền, vật phẩm; client chỉ dự đoán vị trí.
- Gửi trạng thái tuyệt đối thưa (~10 Hz), nội suy phía nhận; giới hạn tần suất sự kiện (cử chỉ).
- Không tin dữ liệu client; kiểm tra phía server.
