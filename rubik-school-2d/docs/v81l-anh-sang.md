# v81l · Ánh sáng, thời tiết, hiệu ứng toàn cảnh

Nhánh `v81l-anh-sang`. Code: **một file mới** `js/ext/v81l-light.js` (shader nằm trong file). Không sửa file cũ, chỉ bọc hàm có sẵn.
Không vẽ lại nhân vật (v81c) hay toà nhà (v81b).

## Hiện trạng trước v81l (đã có, giữ nguyên)

| Lớp | Làm gì | Ghi chú |
|---|---|---|
| v25 | lớp tối đêm, khoét sáng quanh đèn, quầng ấm | `V25` tối đa 120 nguồn sáng mỗi khung |
| v76t | **đêm chỉ tối 40%**: quyết định của chủ game "buổi tối sáng lên chứ không tối om" | v81l tôn trọng: không làm đêm tối thêm |
| v70f | vũng nước mưa, lấp lánh biển, tia nắng sớm, nắng vàng chiều, viền tối đêm, lá/tuyết gần màn hình, bóng đổ theo giờ | bậc 0/1/2 = Mượt/Cân bằng/Đẹp (v78p đổi tên) |
| v78w | lớp WebGL2 (chỉ máy tính, tự bật khi ≥ 55 fps): nước gợn, cây đung đưa, bloom ¼, mưa/tuyết/sương, đom đóm, chỉnh màu theo giờ | điện thoại không bật |
| map.js | hạt mưa (vệt), tuyết, lá, cánh hoa: hình chữ nhật trơn, màu ngoài bảng | v81l thay phần này |

## Mục tiêu v81l

1. **Màu theo giờ giữ bảng 32 màu v80**: pha theo bảng, không phủ lớp mờ làm bẩn màu.
2. **Đèn đêm**: quầng sáng màu bảng quanh đèn đường / cửa sổ; API nhận nguồn sáng cho phiên v81b.
3. **Thời tiết**: mưa có vệt + gợn tròn trên biển + giọt bắn, tuyết rơi + đọng nhẹ, lá thu / cánh hoa rơi rồi nằm lại, đom đóm đêm hè.
4. **3 bậc đồ hoạ** có trần số hạt; Mượt trên điện thoại tụt ≤ 5 fps; Đẹp ≥ 45 fps máy tính thật.
5. Mọi thời gian chuyển theo φ: 162 / 262 / 424 / 686 ms.

## Thiết kế

### 1. Màu theo giờ: 5 mốc + trời u ám

Trọng số theo phút trong ngày (`v81lTimeW`, cộng lại = 1), chuyển bằng smoothstep:

| Mốc | Khoảng | Nhân rgb | Cộng rgb | Bão hoà | Kéo về bảng |
|---|---|---|---|---|---|
| đêm | trước 5:30 · sau 19:00 (dâng 18:00–19:00, tan 5:30–7:00) | .86 .92 1.10 | +.012 +.024 +.055 | .92 | .14 |
| bình minh | 5:30–7:30 (đỉnh ~6:15) | 1.0 .90 .97 | +.035 +.016 +.042 | 1.02 | .22 |
| ngày | phần còn lại | 1 1 1 | 0 | 1.06 | .30 |
| nắng vàng | 16:00–17:50 (đỉnh ~17:00) | 1.08 .96 .80 | +.032 +.012 −.008 | 1.10 | .26 |
| hoàng hôn | 17:20–19:10 | .98 .80 .85 | +.03 0 +.048 | 1.0 | .22 |
| u ám (mưa) | theo thời tiết × 0,7 | .93 .95 1.0 | 0 +.004 +.012 | .82 | .12 |

Thêm tông theo mùa (như v78w cũ). Màu đích lấy từ bảng: bình minh `#ff9fc0`, nắng vàng `#f4c04e`, hoàng hôn `#c75b2c`, đêm `#1f4f8f`.

- **GPU (v78w bật)**: LUT 3D 17³. Mỗi mốc dựng một LUT: nhân + cộng + bão hoà → **kéo về màu gần nhất trong 32 màu**
  (chỉ khi đủ gần, khoảng cách < .26 → chữ, giao diện, màu lạ giữ nguyên). Trộn các mốc theo trọng số, tải lên GPU tối đa mỗi 162 ms
  và chỉ khi trọng số đổi > 1/64. Vá shader ghép của v78w (thêm 1 phép tra `texture(uLut, c)`), tắt chỉnh màu cũ của v78w để không chỉnh 2 lần.
  LUT dâng dần 424 ms khi vừa bật GPU. Viền tối tăng theo đêm (+.08) và hoàng hôn (+.04).
- **Canvas 2D bậc Mượt**: gộp màu giờ vào lớp phủ mùa có sẵn của v46Lighting (`v78pTint`) → **0 lượt tô thêm**.
- **Canvas 2D Cân bằng / Đẹp**: 1 lượt `multiply` cả khung nhìn khi có màu giờ (sáng sớm, chiều, đêm ×0,75, mưa); giữa trưa nắng không vẽ gì.

### 2. Đèn đêm: API nguồn sáng

```js
const id = V81L.addLight(x, y, r, màu, {tag, kind, on, flick});
V81L.removeLight(id); V81L.clearLights(tag); V81L.count(tag);
V81L.setLights(tag, [[x, y, r, màu, tuỳ_chọn], …]);   // thay cả nhóm (dùng khi dựng lại toà nhà)
```

- `x, y`: **toạ độ đảo** (cùng hệ `cam.x/cam.y`, `V46T.lamps`, `V46.ZI[id].n`). `r`: bán kính quầng 16–260 px thế giới.
- `màu`: hex (ngoài bảng tự kéo về màu gần nhất trong 32 màu) · tên `am`/`vang` `#f4c04e`, `cam`/`lua` `#e8913a`, `do`, `hong`, `tim`, `lanh`/`xanh` `#8fd3f4`, `trang`, `la` · `[r,g,b]` · chỉ số 0–31.
- `kind`: `'cuaso'` (mặc định, quầng 0,8×) · `'den'` · `'lua'` (tự chập chờn) · `'phep'`.
- `on`: `'dem'` (mặc định: bật dần 18:05–18:45, tắt 4:50–5:30, mỗi đèn lệch pha theo vị trí) · `'luon'` · `[phútBật, phútTắt]`.
- `flick`: 0–1 độ chập chờn (mặc định 0; ~6% đèn tự chập chờn nhẹ; `lua` 0,6). Tắt khi bật "giảm chuyển động".
- Gọi được ngay khi file được nạp (trước cả lúc khởi động). Lưới ô 512 → hàng nghìn cửa sổ vẫn chỉ duyệt các ô trong khung nhìn.

Đường đi: khoét lớp tối v25 (loại `20 + chỉ số màu`, chung trần 120) → canvas: quầng sprite cộng sáng màu bảng;
GPU: lượt đèn của v78w (thêm `V78W_LCOL[20..51]`). Vũng sáng elip vàng dưới chân đèn đường đảo (`V46T.lamps`): Cân bằng tối đa 32, Đẹp 64.

### 3. Thời tiết: một pool hạt

Mảng cấp sẵn 640 hạt (`Float32Array`), xoá bằng cách đổi chỗ với hạt cuối, không tạo đối tượng mỗi khung.
Hạt mưa/tuyết/lá/hoa cũ của map.js bị lọc bỏ ngay khi sinh (mưa đá, gió, sao băng, nốt nhạc giữ nguyên).
Góc nhìn 3/4: mỗi hạt có "điểm chạm đất" ngẫu nhiên trong khung nhìn → mật độ đều cả màn hình.

| Hạt | Mượt | Cân bằng | Đẹp | Màu (bảng 32) |
|---|---|---|---|---|
| vệt mưa (1 đường gộp, 1 lần vẽ) | 96 | 210 | 360 | `#8fd3f4` |
| gợn tròn trên biển (424 ms) / giọt bắn trên đảo (262 ms) | ½ số gợn, không giọt bắn | có | có | `#e4ecf4` → `#8fd3f4` |
| tuyết rơi → nằm 1,6–3,2 s | 80 | 170 | 300 | `#ffffff`, `#e4ecf4` |
| tuyết đọng (chấm Bayer, dày dần ~40 s, tan ~2 phút) | không | có | có | `#ffffff`, `#e4ecf4` |
| lá thu (4 màu, lật 4 khung) / cánh hoa xuân → nằm 2,6–4,2 s | 14 | 34 | 64 | `#c75b2c #e8913a #f4c04e #7d8a3a`, `#ff9fc0` |
| đom đóm đêm hè/xuân (sau lớp tối, cộng sáng) | 0 | 18 | 36 | `#b4e07a`, lõi `#fbf1d3` |

Cường độ thời tiết dâng/hạ τ = 686 ms. FPS < 38 → còn 55%. Giảm chuyển động → còn 30%.
GPU bật: canvas không vẽ tuyết đọng, đom đóm, quầng đèn (v78w có bản riêng) → không vẽ hai lần.

### 4. Móc vào khung hình (không sửa file cũ)

| Bọc hàm | Để làm |
|---|---|
| `spawnParticles` | lọc hạt mưa/tuyết/lá/hoa cũ |
| `drawParticles` | cập nhật + vẽ pool hạt v81l (trước lớp tối → tối theo đêm) |
| `v78pTint` | màu giờ bậc Mượt gộp vào lớp phủ mùa |
| `v46Lighting` | sau toàn bộ ánh sáng: multiply màu giờ, quầng đèn, vũng sáng, đom đóm |
| `v25Collect` | đẩy nguồn sáng đăng ký vào lớp tối |
| `v78wSetup` / `v78wEnv` / `v78wDraw` | vá shader LUT, tắt chỉnh màu cũ, cập nhật LUT mỗi khung |
| `v80aInit` | tự khởi động sau v80a → **không phải sửa dòng `extFinalInit` dùng chung trong `js/main.js`** |

`tools/build/build.js` đọc danh sách FILES từ `index.html`, nên chỉ cần thêm `js/ext/v81l-light.js` (sau `v80a-art.js`) vào `index.html`.
Tắt thử: `?nov81l`. Thống kê: `V81L.stat` (localhost: `window.__v81l`).

## Kiểm tra

- `node tools/build/serve.js . 8763`
- `node tools/art/v81l-shots.js docs/art-v81l/after both` (và `… before both nov81l`): 6 cảnh (trưa, hoàng hôn, đêm, mưa, thu gió, tuyết)
  × Mượt / Cân bằng / Đẹp (+ Đẹp GPU trên máy tính); máy tính 1440×900, điện thoại 390×844 (CPU ×4). Bỏ trần 60 fps để thấy phần dư.
  Ghi `fps.json` + ảnh. Đạt: 0 lỗi console; Mượt điện thoại tụt ≤ 5 fps so với `nov81l`; Đẹp máy tính ≥ 45 fps.
- Soát hình 2 vòng bằng Antigravity: `docs/art-v81l/REVIEW-r1.md`, `REVIEW-r2.md`.

## Kết quả

Xem `docs/art-v81l/KET-QUA.md`.
