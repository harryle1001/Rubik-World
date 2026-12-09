# Mượt mà, trơn chu trên điện thoại tầm trung (claude/up-smooth)

**TRƯỚC** = nhánh chính `c46e670` (đã gồm nhân vật, di chuyển, xe đạp mới của các session khác) · **SAU** = `claude/up-smooth` ghép cùng nhánh chính đó.
Máy đo: 390×844, DPR 2, UA iPhone, **CPU chậm 4×**, GPU giả lập SwiftShader (vẽ bằng CPU → ms tuyệt đối gồm cả vẽ giả lập, chỉ so TRƯỚC/SAU; máy ảo dao động ±20 % giữa các lần chạy).
Ngân sách mỗi khu + API chống khựng cho các session khác: [`docs/perf/budget.md`](budget.md).

## 1. Khựng khi chuyển cảnh — `node tools/perf-smooth.mjs --json=…`
Mỗi ca: làm hành động rồi ghi mọi khung trong 2–12 s. Chỉ tính khung **thấy được** (khung dưới màn chuyển đen ghi riêng ở cột cuối).
Số liệu: `smooth/truoc.json`, `smooth/sau.json`.

| Ca | p95 ms | p99 ms | khung dài nhất ms | khung > 50 ms | khung > 100 ms | SAU: khung bị màn che (dài nhất) |
|---|---|---|---|---|---|---|
| Quay camera 360° ngay khi vào game | 998 → **191** | 998 → **492** | 998 → **492** | 10 → 19 | 2 → 6 | — |
| Dịch chuyển vào Học viện Pha Lê | 390 → 1151 | 2057 → **1151** | 2057 → **1151** | 26 → **18** | 6 → 7 | 26 (223) |
| Về thị trấn | 303 → **80** | 862 → **117** | 862 → **117** | 26 → **12** | 6 → **1** | 4 (308) |
| Làng chài | 82 → **57** | 101 → **66** | 154 → **66** | 11 → **9** | 2 → **0** | 4 (180) |
| Quay camera ở làng | 51 → **43** | 72 → 79 | 72 → 79 | 5 → **2** | 0 → 0 | — |
| Mở / đóng 🎒 cặp | 50 / 47 → 50 / **46** | 59 / 54 → 83 / **49** | 59 / 54 → 83 / **49** | 1 / 1 → 2 / **0** | 0 → 0 | — |
| Mở / đóng 🛒 cửa hàng | 39 / 38 → 42 / 50 | 52 / 45 → 52 / 56 | 52 / 45 → 52 / 56 | 1 / 0 → 1 / 1 | 0 → 0 | — |
| Mở 🗺️ bản đồ (lần đầu) | 29 → 40 | 188 → **93** | 188 → **93** | 1 → 2 | 1 → **0** | — |
| 📔 Sổ tay | 81 → **56** | 84 → 93 | 84 → 93 | 4 → **2** | 0 → 0 | — |
| Bắt đầu mini game (cờ caro) | 66 → **62** | 264 → **91** | 264 → **91** | 13 → **7** | 2 → **0** | 6 (153) |
| Thoát mini game | 67 → **63** | 76 → 76 | 76 → 76 | 14 → **10** | 0 → 0 | 2 (69) |
| Lên / xuống xe đạp | 66 / 59 → 75 / **56** | 80 / 59 → **78 / 56** | 80 / 59 → **78 / 56** | 8 / 4 → 10 / **1** | 0 → 0 | — |
| Lên máy bay | 63 → **50** | 156 → **148** | 156 → **148** | 15 → **4** | 1 → 1 | 8 (93) |
| Rời máy bay | 61 → **58** | 101 → **76** | 101 → **76** | 12 → **5** | 1 → **0** | 4 (50) |
| Chạy xa 12 s | 62 → **57** | 66 → 68 | 68 → 69 | 17 → 20 | 0 → 0 | — |
| **Tổng 19 ca** | 76 → **66** | 246 → **108** | 2057 → **1151** | 169 → **126** | 21 → **15** | |

Lần đo trước khi ghép xe đạp (cùng công cụ, `smooth/b1.json`): tổng p99 196 → 111 ms, khung > 100 ms 20 → 10; vào Học viện có lần đạt khung thấy được tối đa 135 ms
(khung 1,15 s còn lại xuất hiện khi máy ảo bận: màn che hết hạn φ³ s trước khi khu dựng xong — trên máy thật không bị chậm 4× nên dựng xong sớm hơn nhiều).

Phản hồi chạm nút ☰ (bấm → khung vẽ kế tiếp, CPU 4×): 140 / 130 → **112 / 113 ms** (≈ 1 khung giả lập).

## 2. Khung hình ổn định — `node tools/perf-opt-cpu.mjs --only=… --sec=30` (chạy xen kẽ TRƯỚC/SAU 2 lần, lấy trung bình)

| Kịch bản | JS/khung TB | p99 | Logic TB / p99 (trừ vẽ) | Khung > 50 / > 100 ms (30 s) |
|---|---|---|---|---|
| Đi bộ/chạy quanh thị trấn | 71.6 → **57.9** | 189 → **113** | 27.1 / 82 → **21.0 / 45** | 215 / 20 → **194 / 5** |
| Đứng quảng trường (NPC/thú) | 58.6 → **54.3** | 111 → **98** | 17.0 / 41 → **15.4 / 33** | 173 / 5 → **172 / 2** |
| Làng chài | 44.9 → 48.7 | 81 → 92 | 15.0 / 38 → 15.9 / 33 | 85 / 1 → 124 / 3 |

Đủ 8 kịch bản (1 lần mỗi bên, `smooth/cpu-truoc`, `smooth/cpu-sau`): Học viện p99 249 → **120 ms**, logic p99 111 → **55 ms**, khung > 100 ms 15 → 20 (dao động);
phà p99 124 → **84 ms**, logic p99 72 → **34 ms**; giao diện p99 108 → **94 ms**, khung > 100 ms 4 → **2**; máy bay logic p99 52 → **35 ms**.
GC: không đổi (~1 % thời gian; mảng ma trận đều kiểu double, không đóng hộp số).

**Mục tiêu p99 < 50 ms (CPU 4×)**: đạt ở phần **logic** (trừ vẽ) mọi kịch bản trừ thị trấn (45 ms ✔) / Học viện (55 ms); p99 cả khung còn 70–120 ms vì
~65 % khung là vẽ giả lập SwiftShader (không có GPU thật) — trên máy thật phần vẽ chạy ở GPU.

## 3. Tải lần đầu — `node tools/perf-gpu.mjs --load` (4G 9 Mbps, 85 ms, tắt cache)
| | TRƯỚC | SAU |
|---|---|---|
| Đảo dựng / trường sẵn sàng | 5,8 / 7,6 s | 5,8 / 7,6 s |
| Vào chơi được (màn che mở; dao động theo biên dịch shader) | 9,0–12,5 s | 9,1–12,4 s |
| Tải trước khi vào chơi | 406 file · 5,5 MB | **401 file · 5,0 MB** (thú rừng nạp sau) |

## 4. Đã làm (mỗi mục 1 commit)
1. **perf.js** — hình cầu bao SkinnedMesh theo tư thế gốc × φ: three tính bằng biến đổi xương TỪNG ĐỈNH lần đầu vẽ (VRM ~650 ms CPU 4×, mỗi người mới xuất hiện).
2. **smooth.js** (mới) — `ctx.slice / idle / yieldFrame / prewarm / upload / settle`: việc nặng chạy cuối khung ≤ 5 ms (màn che: 55 ms).
   `prewarm` biên dịch shader + tải texture CHỈ phần chưa vẽ lần nào, ép liên kết từng shader một (không có `KHR_parallel_shader_compile` thì chờ liên kết dồn hết vào khung vẽ đầu).
   VRM người chơi + NPC prewarm trước khi gắn; warm định kỳ (ocean.js) 5 s → 1,6 s nhưng chỉ phần mới (trước: cả cảnh trong 1 khung ~240 ms).
3. **Học viện dựng dần** — generator: đảo → lâu đài từng phần (`layoutSteps`) → từng mô-đun; gộp lưới phố (alley-merge) nhường luồng mỗi 6 ms.
4. **Màn chuyển (feel.js)** — dịch chuyển xa / vào mini game: che tối ngay lúc dịch chuyển, giữ tới khi khu dựng + prewarm xong (`ctx.zoneBusy`, ≤ φ³ ≈ 4,2 s), vẽ 2 khung dưới màn rồi mới mở; khi màn che không vẽ cảnh (dồn CPU dựng khu).
5. **Bản đồ** — ảnh nền 9 vùng vẽ dần lúc rảnh (generator 8 hàng/lượt): mở lần đầu hết khựng ~200 ms.
6. **cam-occlude** — danh sách vật che camera dựng dần, cây BVH lưới lớn lập lúc rảnh: hết khựng 200–420 ms khi cảnh thêm/bớt nhóm.
7. **Chất lượng tự động** — điện thoại yếu: khoá **30 fps đều** (bỏ khung theo thời gian, đúng nhịp màn 60/90/120 Hz) trước khi tắt bóng; khi khoá: hụt nhịp < 28,5 là hạ, giữ đủ 30 thì thử tăng (`node tools/quality-cap30-sim.mjs`). Máy mạnh giữ 60 như cũ (độ phân giải động + mức 0–3).
8. **Giao diện** — mọi nút: `touch-action: manipulation` (không chờ chạm đúp) + thu nhẹ `scale .94` khi nhấn (thuộc tính `scale` riêng, chạy 60 fps, không đè `transform`, không đổi bố cục).
9. **Tải đầu** — thú rừng đền/bãi biển nạp sau khi màn che mở (−500 KB tranh băng thông).

## 5. Chơi thử toàn bộ (`node tools/full-playtest.mjs --size=port`, sau khi ghép)
**24/30 đạt** trên điện thoại dọc. Đỏ: `academy`, `destiny`, `lighthouse`, `class` (đã đỏ từ trước — HANDOFF mục 4.1), `avatar` (đỏ cả ở nhánh chính TRƯỚC: chạy riêng `--only=avatar` trên `c46e670` cũng lỗi),
`house` (dao động: chạy riêng TRƯỚC ❌, SAU ✅). Không có ca nào đỏ mới do thay đổi hiệu năng.

## 6. Còn lại / đề xuất
- **Vào Học viện bằng dịch chuyển** trên máy rất chậm: khu dựng ~3,5 s CPU 4× — có thể vượt φ³ s giữ màn → 1 khung dài khi màn mở. Muốn triệt để: chia tiếp `buildIsland` lớn nhất (`range()` cửa sổ lâu đài) hoặc dựng sẵn lúc rảnh khi người chơi tới gần bến phà.
- **Quay camera ngay lúc vào game**: còn tải texture canvas lớn (biển chữ thu nhỏ ½) + vài shader vật nạp sau màn che. Có thể giữ màn che tới khi hàng chờ `smooth` rỗng (đổi: vào chơi chậm hơn ~0,5 s).
- **Tải đầu 9 s (4G)**: ~400 file JS/glb qua HTTP/1.1 — cần đóng gói JS (bundler) + HTTP/2 trên máy chủ thật; `hero-rogue.glb` 890 KB (14 hoạt ảnh) nằm trên đường tải bắt buộc — nén/lọc khung hoạt ảnh bằng gltf-transform (MIT) sẽ còn ~⅓ (chưa làm: công cụ cần chủ dự án cho phép cài).
- `academy/trials.js` (mới): thanh thời gian dựng lại `innerHTML` 4 lần/s + `transition: width` (không chạy) — nên đổi sang `transform: scaleX` khi chỉnh lần sau.
- Chủ dự án nên đo lại trên điện thoại thật (Chrome Android có `KHR_parallel_shader_compile`: prewarm chạy song song GPU, gần như không khựng).
