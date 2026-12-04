# CHUẨN CHUNG TOÀN THẾ GIỚI — Đảo Rubik 3D

Một hòn đảo liền mạch: **1 bảng màu · 1 bộ vật liệu · 1 hệ mô-đun kiến trúc · 1 mạng đường**. Áp cho MỌI khu
(trường, thị trấn, quảng trường, sân bay, bờ biển, làng chài, hải đăng, Học viện Pha Lê, Phố Phép Thuật, rừng, Rừng Thiền,
Rừng Thiên Định, 4 vùng mới, ga tàu…). Session kiến trúc (`up-arch-*`) làm theo file này; muốn lệch chuẩn → sửa file này +
`client/js/island/standard.js` trong 1 commit riêng.

Nguồn mã: `client/js/island/standard.js` (số đo) · `client/js/island/sample/palette.js` (màu + vật liệu) · `layout.js` (PHI, FIB, vị trí khu).
Chi tiết khu mẫu: `docs/style-guide.md` (bảng 1–8 vẫn đúng; file này là lớp trên cùng, thắng khi mâu thuẫn).

φ = 1,618 · 1/φ = 0,618 · 1/φ² = 0,382 · 1/φ³ = 0,236 · 1/φ⁴ = 0,146 · Fibonacci 1 2 3 5 8 13 21 34 55 89 144 233.

---

## 1. Bảng màu & vật liệu

### 1.1 Một bảng duy nhất
```js
import { mat, matV, PAL, shade } from './standard.js';
new THREE.Mesh(geo, mat('stoneCream'));     // vật liệu toon dùng chung (cache 1 material/tên)
batch.push(geo, PAL.roof.hex, ...);          // khối gộp tô màu đỉnh + matV()
```
- **Cấm** viết hex mới trong file khu. Cần sáng/tối hơn → `shade('tên', φ^±n)`.
- Bảng đầy đủ: `docs/style-guide.md` §1 (đá kem, đá xám ấm, ngói đỏ đất, gỗ, cửa chớp, cây cỏ, hoa, kim loại, Rubik).
- `docs/art-style.md` (cát `#f3d6a8`, cỏ, gỗ…) đã gộp vào bảng; tường pastel (hồng/bạc hà/xanh trời/vàng bơ) chỉ dùng
  cho **nhà ở thị trấn & làng chài**, tối đa 1 màu pastel/nhà, phần còn lại vẫn theo tỷ lệ 61,8 · 23,6 · 14,6 % (tường · đá · mái).

### 1.2 Màu đất nền & vùng (mới, dùng chung với terrain.js)
| Tên | Hex | Dùng |
|---|---|---|
| `sandWet` · `sand` | `#e8c391` · `#f3d6a8` | mép nước · bãi cát |
| `meadow` | `#a7c172` | đồng cỏ khô, dải chuyển cỏ ↔ cát |
| `grass` · `grassD` | `#7fbf5e` · `#5a9a48` | cỏ · cỏ bóng râm |
| `forest` | `#4d8659` | nền rừng dưới tán |
| `soil` · `path` | `#a9845c` · `#cdb894` | đất rừng · lối đi đất nện/sỏi |
| `rock` · `rockSea` | `#b3aa9b` · `#8d8790` | vách núi · đá biển (hải đăng, mỏm đá) |

### 1.3 Vật liệu
- Mọi khối: `MeshToonMaterial` 4 bậc qua `mat()` / `toon()` (style.js). **Không** `MeshStandardMaterial`, không `PointLight/SpotLight`.
- Viền toon: `addOutline()` cho nhà, cột, nhân vật, cầu; không cho cỏ/hoa/đá nhỏ. Màu viền `ink #3d2b3f`.
- Phát sáng: `mat('lampGlow')` / emissive; cửa sổ đêm `#ffd98a`.
- Texture ≤ 512 px, chỉ chữ/biển (+ vân đá lâu đài, ngoại lệ §9 style-guide).

### 1.4 Ngoại lệ có chủ đích (giữ, nhưng phải "nối" về bảng chung)
| Khu | Lệch | Điều kiện nối |
|---|---|---|
| Học viện Pha Lê | đá xám Gothic, mái đá phiến | bến phà + cầu dùng `wood/woodD`, `stoneWarm`; đèn `brass/lampGlow` như thị trấn |
| Hải đăng | đá biển tím, sọc `rubikR/stoneCreamL` | bến gỗ `wood`; bậc đá `stoneWarm` |
| Phố Phép Thuật | mặt tiền màu đậm hơn | mái vẫn `roof*`/đá phiến; biển hiệu cùng khung `woodD + brass` |
| Rừng Thiên Định / Rừng Thiền | lá thu, đá rêu | lối đi `path`, cổng gỗ `wood/woodD`, cột mốc chung |

## 2. Hệ mô-đun kiến trúc (`MOD` trong standard.js)

| Thành phần | Số đo | Quy tắc φ |
|---|---|---|
| Tầng | **3,4 m** sàn → sàn (`floorY(n) = 0,55 + 3,4·n`) | ≈ 2φ + 1/φ |
| Chân tường đá | 0,55 m, màu `stoneWarm` | |
| Gờ giữa tầng | dày 3,4/φ⁴ ≈ 0,5 m · nhô 3,4/φ⁵ ≈ 0,31 m | |
| Cửa đơn | 0,8 × 2,1 m | cao : rộng = φ² |
| Cửa đôi / cổng phụ | 1,6 × 2,6 m | cao : rộng = φ |
| Cửa sổ | 0,8 × 1,3 m, bệ 0,9 m, nhịp 2,1 m (`bays(L)`) | cao : rộng = φ; nhịp = rộng × φ² |
| Vòm | cao chân vòm : rộng lòng = φ, đỉnh bán nguyệt | π |
| Mái | dốc atan(1/φ) ≈ 31,7° (`roofRise(span)`), đua = 0,236 × rộng (`eaveOf`) | |
| Bậc thềm | 0,15 × 0,39 m; 3 · 5 · 8 · 13 bậc | |
| Lan can | 0,9 m | an toàn trẻ em |
| Mặt tiền | rộng : cao = φ (13 × 8 m) | |
| Số tầng tối đa | thị trấn 3 · làng chài/bờ biển 2 · lâu đài 8 | |

Nhân vật cao ~1,6 m → cửa 2,1 m, tầng 3,4 m luôn đọc đúng tỷ lệ. Công trình mới **không** đặt chiều cao tầng/cửa riêng.

## 3. Chuyển tiếp mềm giữa vùng
- Thứ tự: nước → `sandWet` → `sand` (8 m) → `meadow` (5 m) → `grass` → bìa rừng (13 m, cây thưa dần) → `forest`.
- Đá chỉ ở dốc > 35° hoặc mỏm biển. **Không** ranh giới cắt thẳng: mép vùng gợn theo `fbm` biên độ ≥ 3 m.
- Nền khu (sân, quảng trường) cao hơn cỏ ≤ 0,15 m, viền bó vỉa `stoneWarmD`; khu nổi trên mặt đất > 0,3 m phải có bậc/dốc ở mọi phía có lối vào.

## 4. Mạng đường & dẫn đường (`ROADS`)
- Đường chính 5 m (vòng quanh trường + 8 tia) · lối đi bộ 2,6 m · lối mòn rừng 1,6 m · cầu ≥ 3 m. Dốc ≤ 30 %, dốc hơn → bậc.
- **Mọi khu nối vào mạng**: không đường cụt (trừ điểm ngắm cảnh có biển "Điểm ngắm"), không khu phải dịch chuyển mới tới.
- Đảo phụ: cầu (đi bộ) hoặc phà/thuyền có bến hai đầu (đứng ở bến → chạm 1 nút là đi, không cần mua vé).
- Cột mốc/biển chỉ đường: mọi ngã rẽ + mỗi ≤ 89 m; 1 kiểu dùng chung (cột `woodD`, bảng `wood`, chữ `ink`, mũ `brass`).
- Bản đồ (`world-map.js`) phải vẽ đúng mạng đường này (lấy từ cùng số liệu, không vẽ tay).
- Kiểm tra bằng bot: `node tools/walk-bot.mjs` (tìm đường trên lưới va chạm, mọi cặp khu) — xem `docs/world-unify.md`.

## 5. Ngân sách (điện thoại)
- Toàn khung hình: **draw call ≤ 150, tam giác ≤ 300 k** (`node tools/perf-gpu.mjs`). Mỗi khu ≤ 55 draw call, ≤ 89 k tam giác.
- Biển chỉ đường, cột mốc, bó vỉa: InstancedMesh/gộp — cả đảo ≤ 3 draw call cho hệ dẫn đường.

## 6. Kính cửa sổ chung ngày → đêm (`standard.js`: `glassMat()`, `glassMatV()`, `GLASS`)
- Ngày: `PAL.glass` #8fb9cc, không phát sáng. Đêm (`sky.state.night` = 1): ngả #ffd98a, phát sáng 1/φ (đèn trong nhà) — cập nhật mỗi khung ở `perf.js` (1 vật liệu, 0 draw call thêm).
- Mesh kính riêng: `glassMat()`; khối gộp tô màu đỉnh: tô `PAL.glass` rồi dùng `glassMatV()`. Mọi nhà ở, trường, tiệm dùng chung → cả đảo sáng đèn đồng bộ lúc tối.
