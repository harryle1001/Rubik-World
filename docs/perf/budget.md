# Ngân sách hiệu năng mỗi khu — BẮT BUỘC khi thêm nội dung

Người giữ hiệu năng: session `claude/up-smooth`. Ai thêm kiến trúc/nhân vật/cử chỉ/chi tiết thế giới: **đo trước khi ghép**, vượt ngân sách thì tối ưu (mục "Cách giữ ngân sách") rồi mới ghép.
Máy chuẩn: điện thoại tầm trung (đo giả lập: 390×844, DPR 2, UA iPhone, CPU chậm 4×). Mục tiêu: **30 fps đều** điện thoại yếu, **60 fps** máy mạnh, **p99 < 50 ms** (CPU 4×).

## 1. Ngân sách vẽ (hướng camera xấu nhất, gồm pass bóng) — `node tools/perf-gpu.mjs --json=… --only=<điểm>`

| Khu | Draw call | Tam giác | Texture GPU | Ghi chú |
|---|---|---|---|---|
| Thị trấn / cổng trường / quảng trường | ≤ 150 (đang ~200 → không thêm call) | ≤ 300k | ≤ 64 MB | khu đông nhất: vật mới PHẢI instancing/gộp |
| Học viện Pha Lê (sân, sảnh, nội thất) | ≤ 150 (đang 160–200) | ≤ 300k | ≤ 96 MB | nội thất chỉ hiện khi ở trong (cờ `inside`) |
| Làng chài, bờ biển, hải đăng | ≤ 120 | ≤ 200k | chung | |
| Rừng Thiền, Rừng Thiên Định, Phố Phép Thuật | ≤ 150 | ≤ 300k | chung | cây = InstancedMesh |
| Vùng mới (zone-*.js, regions/) | ≤ 100 | ≤ 150k | ≤ 16 MB riêng | nạp/dỡ theo khoảng cách (`freeAll`) |
| Đi phương tiện (máy bay, chổi, ván, tàu) | ≤ 150 | ≤ 250k | — | nhìn xa: chỉ LOD thấp |

**Mỗi vật mới**: 1 model ≤ 5k tam giác (nhà ≤ 13k, nhân vật VRM bộ `mobile`); ≤ 3 vật liệu; texture ≤ 512² trên điện thoại (gltf-tex.js tự hạ); lặp ≥ 3 lần → `InstancedMesh`/`scatterModel`.

## 2. Ngân sách CPU mỗi khung (CPU 4×) — `node tools/perf-opt-cpu.mjs --only=<kịch bản>` và `node tools/perf-smooth.mjs`

| Hạng mục | Ngân sách |
|---|---|
| `update()` mỗi module (bảng "Module tốn nhất") | ≤ 1 ms TB; module khu chỉ chạy khi người chơi trong khu (kiểm tra khoảng cách trước, `return` sớm) |
| NPC/thú có hoạt ảnh | ≤ 13 cùng lúc gần người chơi; xa > 34 m: cập nhật 1/2–1/4 khung hoặc dừng |
| Cấp phát trong vòng lặp | 0 `new Vector3/Matrix4/[]/{}` mỗi khung — dùng biến tạm ở đầu module |
| DOM mỗi khung | không đọc `innerHeight`/`getBoundingClientRect`/`offsetWidth` mỗi khung; ghi `textContent` chỉ khi giá trị đổi |
| Chuyển cảnh (vào khu, mở bảng, bắt đầu mini game, lên xe) | **không khung > 100 ms**; dựng nặng chia nhỏ qua nhiều khung (mục 6), không dựng đồng bộ cả khu trong 1 khung |
| Biên dịch shader | vật mới nạp SAU lúc vào game (model, VRM, khu) → `await ctx.prewarm(obj)` TRƯỚC khi gắn vào cảnh; không tạo vật liệu mới mỗi lần mở (dùng lại) |

## 3. Ngân sách tải

| Hạng mục | Ngân sách |
|---|---|
| Vào chơi được (4G 9 Mbps, `node tools/perf-gpu.mjs --load`) | ≤ 8 s, ≤ 5,5 MB trước màn che mở |
| Model khu xa (Học viện, vùng mới, hải đăng) | nạp lười theo khoảng cách, KHÔNG nạp lúc khởi động |
| File .glb mới | ≤ 600 KB (nén meshopt/Draco nếu lớn), texture WebP/KTX2 |

## 4. Cách giữ ngân sách (theo thứ tự nên thử)
1. **Instancing**: vật lặp lại → `InstancedMesh` (xem `scatterModel` trong models.js).
2. **Gộp lưới tĩnh** cùng vật liệu → `mergeGeometries`; perf.js tự chia ô khối lớn (split.js).
3. **LOD / ẩn xa**: đăng ký vật nhỏ cho perf.js (tự ẩn theo khoảng cách × `ctx.perfScale`); nội thất ẩn khi ở ngoài.
4. **Bóng**: vật nhỏ/xa `castShadow = false`; chỉ nhà, cây lớn, nhân vật đổ bóng.
5. **Dỡ khu**: `freeAll(root)` (free.js); lưới/texture dùng chung đánh dấu `userData.shared`.
6. **Dựng dần**: dựng khu theo từng phần qua nhiều khung (không chặn > 33 ms một lúc).

## 5. Đo trước/sau khi ghép
```bash
PORT=3000 node server/index.js &
node tools/perf-smooth.mjs --json=docs/perf/smooth/<nhanh>.json      # khựng chuyển cảnh (p99, khung > 50/100 ms)
node tools/perf-opt-cpu.mjs --out=docs/perf/opt-cpu/<nhanh> --sec=30  # CPU từng kịch bản
node tools/perf-gpu.mjs --json=docs/perf/gpu/<nhanh>.json             # draw call / tam giác / bộ nhớ GPU
```
Số liệu trước/sau và lịch sử tối ưu: `docs/perf/smooth.md`.

### Cổng hiệu năng tự động (`tools/perf-gate.mjs`) — chặn thụt lùi trước khi gộp
Chạy một lệnh so sánh cùng điều kiện giữa `--base` và `--head` (nhánh git, số cổng hoặc URL) qua 12 điểm (`Cổng`, `Quảng trường`, `B`, `C`, `Học viện`, `Làng`, `Thiền`, `Định mệnh`, `Hải đăng`, `Làng chài`, `Sân bay`, `Ga` — lấy toạ độ từ `docs/shots/unify/walk-bot.json`) × 2 khổ (`desk` 1280×720, `port` 390×844 CPU 4×), dùng lại `tools/lib/boot.mjs` và `tools/lib/launch-args.mjs`.

```bash
# So sánh hai nhánh git (tự tách worktree tạm, mở server riêng trên cổng 3687+ rồi dọn sạch):
node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 2 --ten perf-gate --khong-thu-lai -- \
  node tools/perf-gate.mjs --base=claude/elegant-archimedes-mdknl3 --head=gop/tong-0712

# Hoặc so sánh hai máy chủ đang chạy qua cổng / URL:
node tools/perf-gate.mjs --base=3687 --head=3688 --json=docs/perf/gate-latest.json
```

- Chỉ số đo tại mỗi điểm × khổ: **FPS**, **p95/p99 thời gian khung (ms)**, **draw call**, **tris**, **heap JS (MB)**, **texture GPU (MB)**.
- **Tiêu chí chặn (mã thoát `1`)**: bất kỳ điểm × khổ nào có bản `head` tệ hơn `base` > **10 %** (chỉnh được bằng `--threshold=<n>`). Đạt toàn bộ → mã thoát `0`, in bảng so sánh và ghi báo cáo JSON (`--json=...`, mặc định `docs/perf/gate-latest.json`).
- Tuỳ chọn lọc nhanh khi gỡ lỗi: `--only=cong,B` · `--sample-ms=3000`. Nếu nhánh cũ không có `server/index.js` / `client/ocean.html` (như nhánh lưu trữ `main`), dùng nhánh phát triển gốc (vd `claude/elegant-archimedes-mdknl3`) làm `--base`.

## 6. API chống khựng (client/js/island/smooth.js) — dùng khi thêm khu/nội dung
| API | Dùng khi |
|---|---|
| `ctx.slice(gen)` | dựng khu bằng generator `function*` có `yield` giữa các phần (≤ ~5 ms mỗi phần); trả Promise. Mẫu: `academy/index.js` `buildSteps`, `castle.js` `layoutSteps` |
| `ctx.idle(fn)` | việc nhỏ không gấp (lập chỉ mục, vẽ ảnh nền bản đồ, tải texture) — chạy cuối khung, ≤ 5 ms/khung (màn che: 55 ms) |
| `await ctx.yieldFrame()` | trong hàm async: nhường 1 khung |
| `await ctx.prewarm(obj)` | biên dịch shader + tải texture của `obj` (chỉ phần chưa vẽ lần nào) trước khi hiện |
| `ctx.zoneBusy++` … `ctx.zoneBusy--` | khu đang dựng sau khi dịch chuyển: màn chuyển (feel.js) giữ tối tới khi xong (≤ φ³ ≈ 4,2 s). Mẫu: `ctx.slice(gen).then(ctx.settle).finally(() => ctx.zoneBusy--)` |
| `ctx.upload(tex)` | ảnh canvas/texture vừa đổi → tải lên GPU lúc rảnh thay vì lúc vẽ |
| Tự động | dịch chuyển xa (`player.teleport` > 21 m) và vào mini game: tự prewarm phần mới dưới màn chuyển; mỗi 1,6 s prewarm vật mới trong cảnh; SkinnedMesh dùng hình cầu bao tư thế gốc × φ (perf.js) |

Điện thoại yếu: chất lượng tự động (autoq.js) khoá **30 fps đều** trước khi tắt bóng (mức 3) — đừng giả định 60 fps cho logic, luôn dùng `dt`.
