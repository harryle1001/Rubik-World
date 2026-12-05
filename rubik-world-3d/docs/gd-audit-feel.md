# Kiểm định cảm giác chơi (skill game-design · thấu kính G · references/game-feel.md)

Nhánh `claude/gd-feel`. Đo bằng `node tools/feel-audit.mjs --out=docs/shots/gd-feel --tag=<tên>` (máy ảo SwiftShader, không vẽ khi đo, trung vị 3 lần, cùng chỗ thử x −78,7 z −20,2). Số liệu thô: `docs/shots/gd-feel/feel-truoc.json`, `feel-sau.json`.

## 1. Đi bộ / chạy / nhảy (đo trong game)
| Chỉ số | Chuẩn game-feel.md | Trước | Sau | Cách sửa |
|---|---|---|---|---|
| Trễ phím → nhân vật nhúc nhích | ≤ 100 ms (lý tưởng ≤ 50) | 33–42 ms ✅ | 33–56 ms ✅ | (giữ: 1–2 khung) |
| Tăng tốc tới 80 % (đi / chạy) | 150–200 ms | 251 / 249 ms ❌ | 201 / 200 ms ✅ | `ACC` φ⁴ → φ^4,5 (≈ 8,7/s; đo gồm 1 khung trễ) |
| Dừng (còn ≤ 10 % tốc độ) | ~100 ms, nhanh hơn tăng | 216 ms ❌ (trượt 0,38–0,65 m) | 117 ms ✅ (trượt 0,14–0,23 m) | `DEC` φ⁵ → φ^6,5 |
| Quay đầu 180° | mượt ~0,1 s/khúc, không lật tức thì | 382 ms (lì) | 283 ms ✅ | `TURN_MAX` 2πφ → 2πφ² rad/s |
| Coyote time | ~0,1 s | 0,1 s ✅ | 0,1 s ✅ | (giữ) |
| Jump buffer | ~0,12 s | 1/φ⁴ = 0,146 s ✅ | 0,146 s ✅ | (giữ) |
| Nhảy: lên / rơi | rơi nhanh hơn lên (trọng lực rơi ×φ) | 316 / 333 ms ❌ | 316 / 267 ms ✅ | `FALL = φ` khi vy < 0 |
| Thả nút sớm → nhảy thấp | có | chạm 60 ms vẫn cao 1,22 m ❌ | chạm 0,64 m · giữ 1,22 m ✅ | thả Space/nút Nhảy khi đang lên: trọng lực ×φ² (`CUT`), `input.jumpHeld` |
| Joystick vùng chết | 8–12 % | 12 % ✅ | 12 % ✅ | (giữ) |
| Joystick đường cong | bậc 1,5–2 | tuyến tính ❌ (kéo 40 % → 32 % ga) | bậc 1,6 ✅ (kéo 40 % → 16 %, 80 % → 66 %) | `JOY_CURVE = 1.6`; cuối vòng vẫn = chạy |
| Joystick nổi nơi ngón chạm | có | ✅ (gốc trôi theo ngón) | ✅ | |

## 2. Camera góc thứ 3
| Chỉ số | Chuẩn | Trước | Sau |
|---|---|---|---|
| Theo sau bằng lò xo giảm chấn | có | ✅ `dampV3` 1/φ⁴ s | ✅ |
| Nhìn trước (look-ahead) | ~1/φ² tầm nhìn | ✅ vận tốc × 1/φ³ s (chạy ≈ 2,2 m) | ✅ |
| Tránh tường: vào nhanh, ra chậm | có | ✅ dò tia + collide, vào 1/φ⁵ s, ra 1/φ² s | ✅ |
| Tự canh sau lưng khi không chạm | chậm, không giành quyền | ✅ sau 1,5 s, lò xo | ✅ |
| FOV theo tốc độ | +vài độ khi nhanh | chỉ máy bay/ván bạc; **máy bay kéo FOV về gốc mỗi khung** (chặn mọi FOV khác, sai sau xoay màn) ❌ | chạy +2–3°, xe đạp +4°, chổi/rồng ≤ +8° (`FOV_KICK`, lò xo φ/s, cộng dồn kiểu delta → không giành FOV của mini game/ống nhòm); máy bay chỉ trả FOV 1 lần sau khi hạ cánh ✅ |
| Trong nhà gần hơn | có | ❌ giữ 8,5 m (chỉ dò tia kéo vào khi chạm tường → camera giật vào/ra) | ✅ `ctx.indoor` → ≤ φ³ ≈ 4,2 m, lò xo 1/φ² s |

## 3. Phương tiện (t80 = thời gian đạt 80 % tốc độ; chuẩn dự án: xe/chổi/ca nô ≤ 1 s, vật nặng: buồm/khinh khí cầu/máy bay ≤ 1,6 s)
| Phương tiện | Tham số | Trước | Sau |
|---|---|---|---|
| 🚲 Xe đạp (đo) | accel 2,6 | trễ 16 ms · t80 632 ms ✅ · FOV +0° | trễ 12 ms · t80 640 ms ✅ · FOV +4,1° ✅ (phanh/dốc/va: `tools/bike-test.mjs`) |
| 🧹 Chổi | accel 1,6 | t80 1,0 s ✅ | 1,0 s · FOV +6–8° |
| 🏄 Ván bạc | tăng tốc 0,9 (đá ván 2,1) | t80 1,79 s ❌ | 1,618 / 2,618 → t80 0,99 s ✅ (FOV riêng +13°) |
| 🎈 Khinh khí cầu | accel 0,6 | t80 2,68 s ❌ (ì) | 1,0 → 1,61 s ✅ |
| 🚣 Thuyền chèo | accel 0,9 | t80 1,79 s ❌ | φ → 0,99 s ✅ |
| ⛵ Thuyền buồm / 🚤 ca nô | 0,7 / 1,1 | 2,30 s ❌ / 1,46 s ❌ | 1,0 / φ → 1,61 s ✅ / 0,99 s ✅ |
| ✈️ Máy bay | 0,8/s | t80 2,0 s ❌ | 1,0 → 1,61 s ✅ (FOV +12° riêng) |
| 🪂 Diều lượn | glider.js tự lo (rơi chậm, lái nghiêng) | ✅ | ✅ |
| 🐴 Thú cưỡi / 🐉 rồng | 2 / 1,4 | 0,80 s ✅ / 1,15 s ✅ | (giữ) · FOV theo tốc độ |
| 🏊 Bơi / 🧗 leo | bơi dùng gia tốc đi bộ (`ACC/DEC` mới) · leo = hành động có hoạt ảnh (traverse/) | t80 0,25 s | 0,2 s ✅ · leo: `tools/traverse-test.mjs` |

## 4. Phản hồi ("juice") — `client/js/island/juice.js`, `ctx.juice(kind, { pos, el, text, power })`
Trước: mỗi nơi tự phát 1–2 kênh (thường chỉ `sfx` + toast); `economy/pickups.js` gọi `ctx.feel.burst` **không tồn tại** (nhặt đồ không có hạt); đúng/sai câu chỉ có chữ; va xe chỉ tiếng + rung máy.
Sau (kiểm bằng `node tools/juice-test.mjs docs/shots/gd-feel [--mobile]`, 8/8 PASS cả 2 cỡ):

| Sự kiện (hiếm dần ↓) | Hạt | Chuyển động | Âm (cao độ ±8 %) | Chữ bay | Rung máy* | Kênh |
|---|---|---|---|---|---|---|
| Tiếp đất (rơi > 4 m/s) | bụi chân (> 6 m/s) | rung camera 6–10 m/s (> 10: feel.js) | tiếng chân theo mặt đất + "uỵch" khi cao | — | 13 ms (8–10 m/s) | 3 |
| Nhặt đồ ✨ | 8 vàng | — | lách cách 2 nốt | +n | 13 ms | 4 |
| Sai câu | — | nút lắc nhẹ | 2 nốt mềm đi xuống, nhỏ | giải thích + đáp án | — | 3 (không chế giễu) |
| Đúng câu | 13 xanh | nút nảy + rung camera nhẹ | Đô–Mi–Son đi lên | ✓ | 21 ms | 7 |
| Va xe đạp | 8 trắng | rung + dừng khung 30 ms + xe nảy lùi | "bụp" trầm | toast | 40 ms | 5 |
| Xong bước nhiệm vụ | 21 xanh lam | rung camera | 4 nốt đi lên | ✅ | 21-34-21 | 5 |
| Mở khoá (cửa hàng, mảnh pha lê, xong nhiệm vụ ngày) | 34 hồng, to ×φ | rung + dừng khung 40 ms | hợp âm rải + trầm | 🔓/🧩/🎉 | 4 nhịp | 6 |
| Lên cấp | 55 vàng, to ×φ | rung mạnh nhất + dừng khung 60 ms | hợp âm (skills.js) | ⭐ + màn lên cấp | 5 nhịp (skills.js) | 5+ |

\* rung máy chỉ khi bật 📳 trong bảng 🎚️ (mặc định tắt). Hiệu năng: 1 `THREE.Points` 144 hạt (1 draw call, ẩn khi không còn hạt), 8 thẻ chữ DOM dùng lại, âm Web Audio tổng hợp (không file), không cấp phát mỗi khung; dừng khung = `dt × 0,1` trong `ocean.js` (UI vẫn chạy). Tiếng `ok/bad` cũ ngay sau khi trả lời bị bỏ (không chồng tiếng). Ảnh: `docs/shots/gd-feel/juice-*.jpg`.
## 5. Âm thanh (kiểm: `node tools/audio-feel-test.mjs`)
| Chỉ số | Chuẩn | Trước | Sau |
|---|---|---|---|
| Tiếng bước theo mặt đất | cỏ, đá, gỗ, cát… | ✅ 6 loại file CC0 (cỏ/cát/gỗ/đá/sỏi/bùn) qua `ctx.surfaceAt`; **trong nhà & trên công trình (bậc, sân cao, cầu) ra "cỏ"** ❌ | trong nhà → gỗ (`ctx.indoor.floorMat` nếu có), đứng cao hơn đất ≥ 0,4 m ở chỗ cỏ/cát → đá; 4/4 nơi thử đúng ✅ |
| Tiếng chân khi tiếp đất | có | chỉ "uỵch" khi rơi > 6 m/s | bước theo mặt đất mọi lần rơi > 4 m/s + "uỵch" khi > 9 m/s ✅ |
| Cao độ ngẫu nhiên | ±5–10 % | file ±10 % ✅ | + âm tổng hợp ±8 % ✅ |
| Nhạc khu chuyển mượt | crossfade 1–2 s | 0,618/s → 90 % sau ≈ 3,7 s ❌ (lẫn 2 bản lâu) | φ/s → 1,5 s (đo) ✅ |
| Âm đúng / sai | đúng sáng đi lên · sai nhẹ, không chói, không chế giễu | đúng = file "confirm"; sai = tam giác 330→196 Hz | đúng: Đô–Mi–Son (chuông sin); sai: 2 nốt mềm La→Son âm lượng 0,06–0,07; không chồng tiếng cũ ✅ |
| Nguồn âm | CC0 / tự làm | CC0 (CREDITS) | thêm âm tổng hợp bằng mã — ghi `client/assets/CREDITS.txt` (== gd-feel ==) |

Ảnh tổng hợp số trước/sau: `docs/shots/gd-feel/feel-chart.png`.

## 6. Hiệu năng (điện thoại 390×844, CPU chậm 4×, SwiftShader — chỉ so tương đối)
`perf-opt-cpu.mjs --sec=21` (JS/khung TB · p99, ms):

| Kịch bản | Trước | Sau |
|---|---|---|
| Thị trấn | 64,9 · 123 | 68,7 · 141 |
| Quảng trường | 50,0 · 85 | 49,7 · 86 |
| Học viện | 77,7 · 199 | 69,3 · 193 |
| Làng chài | 69,0 · 175 | 48,8 · 94 |
| Máy bay | 61,5 · 104 | 50,5 · 82 |
| Tàu | 60,1 · 98 | 47,2 · 77 |
| Mini game | 60,9 · 93 | 53,3 · 95 |
| Giao diện | 55,4 · 87 | 56,5 · 137 |

Không lỗi console. Dao động giữa 2 lần chạy cùng bản ≈ ±10 ms, không thấy tụt có hệ thống.

`perf-smooth.mjs` (19 ca chuyển cảnh, 2 lần mỗi bản): p95 tổng trước 74 / 94 ms · sau 95 / 97 ms; các ca mở/đóng bảng, xe đạp, máy bay nằm trong dao động. Ca **về thị trấn** có 1 khung ~2 s ở bản sau — đo lại riêng 3 ca (spin0 → vào Học viện → về thị trấn) thì **bản gốc cũng 1,9–2,1 s** và bản sau tắt juice cũng 2,4 s: lỗi có sẵn, do biên dịch shader lần đầu (cỏ, hàng rào, tóc/da VRM NPC) khi màn chuyển đã mở — để lại cho việc perf (smooth.js prewarm VRM NPC). Trong lúc dò đã làm thêm: hạt juice hiện sẵn tới khi làm nóng shader xong (không biên dịch giữa chừng), thẻ chữ bay chỉ bật `will-change` khi đang bay (không giữ 8 lớp compositor).

## 7. Kiểm thử hồi quy (sau khi ghép)
- `full-playtest` desk / port / land: **36/36 · 36/36 · 36/36** (dốc, xe đạp lên dốc + cua, bơi, leo mép, cử chỉ, phà, lưu…), không lỗi console.
- `traverse-test`: **20/20** (leo mép, nhảy rào, thang, rón rén, trượt dốc, bơi lên cầu tàu, phà, chòi cây).
- `bike-test`: 8/10 trong lượt chạy dài. Ca **water** chạy lại thì đạt (lượt đầu lỗi do hết thời gian chờ). Ca **slope** hỏng giống hệt trên bản gốc 92629f5 (dốc 0,12 ở chỗ tự dò, đứng đạp 0), nên đây là lỗi có sẵn của chỗ thử, không do gd-feel; `bike-slope` của full-playtest vẫn đạt (lên 8,2–8,6 m).
