# Hậu kỳ & giao diện điện thoại — luật và công thức

> Phần đánh dấu **[cine]** chép có chọn lọc (dịch, rút gọn, chỉnh cho game) từ
> [michaelheina/threejs-cinematic-skill-for-agents](https://github.com/michaelheina/threejs-cinematic-skill-for-agents)
> — Copyright (c) 2026 Michael Heina, giấy phép MIT. Repo gốc làm **trailer** (hàng chục lớp hậu kỳ, mây raymarch):
> KHÔNG cài thành skill tự bật, chỉ lấy những gì hợp game học sinh chạy trên điện thoại.

## 1. Luật cứng (điện thoại tầm trung ≥ 55 FPS, 1 % low ≥ 45)

- **Điện thoại tối đa 1–2 lớp hậu kỳ toàn màn hình.** Mỗi lớp = vẽ lại cả màn hình thêm 1 lần; 10 lớp → 60 xuống < 30 FPS, nóng máy.
- Hiện tại (`client/js/island/post.js`): **1 pass gộp** `grade+tonemap` làm hết: FXAA rút gọn hoặc làm nét · tia nắng 12 mẫu ·
  **bloom nhẹ** (đọc ảnh điểm sáng 1/8 độ phân giải) · DOF nhẹ · lift/gain theo giờ · bão hoà · tương phản · ấm nhẹ ·
  **ấm sáng / lạnh tối** · vignette · ACES · sRGB. Ảnh điểm sáng 1/8 (`glowPass`) chỉ có 1/64 số điểm ảnh → không tính là 1 lớp.
- PC (và ✨ Đẹp trên điện thoại, mức 0): bật thêm `UnrealBloomPass` — lúc đó bloom gộp tự tắt, không bao giờ 2 lớp bloom chồng nhau.
- Tự hạ chất lượng (`autoq.js`): mức 2–3 tắt bloom gộp (`ocean.js applyQuality → post.setGlow`).
- Thêm hiệu ứng mới: **nhét vào pass gộp** (vài dòng GLSL) thay vì thêm `ShaderPass`. Không SSAO, không DOF thật, không motion blur, không grain từng điểm ảnh trên điện thoại.
- Đo trước/sau mỗi lần sửa: `node tools/post-ab.mjs --out=docs/perf/<thư-mục>` (ảnh trước/sau + ms riêng pass) và `node tools/perf-mobile.mjs`.
  Kết quả đợt này: `docs/perf/hau-ky-1-lop/` (pass gộp + glow: +0,04 ms/khung ở 448×970 trên card PC, 0 lỗi console).

## 2. Công thức chỉnh màu ấm/lạnh **[cine]**

Ấm toàn cảnh (nhân cả ảnh `(1.06, 1, 0.875)`) làm mọi thứ ngả **sepia** (trời, cát, bóng). Phim thật giữ trời xanh, bóng râm
hơi lạnh, chỉ đặt hơi ấm vào chỗ có nắng:

```glsl
col *= mix(vec3(0.98,1.0,1.03), vec3(1.045,1.0,0.91), smoothstep(0.12,0.70,l)); // ấm vùng trung/sáng
col  = mix(col, col*vec3(0.90,0.985,1.10), (1.0-smoothstep(0.0,0.38,l))*0.65); // lạnh vùng tối
col  = col*(1.0-0.012) + vec3(0.009,0.010,0.012);                               // nâng đen rất nhẹ
col  = mix(col, col*col*(3.0-2.0*col), 0.50);                                   // đường cong S
col  = mix(vec3(luma), col, 1.10);                                              // +10 % màu
```

- Game dùng 2 dòng đầu, cường độ `CFG.quality.split = 0.382` (1/φ²) vì đã có lift/gain theo giờ (`ambience.js`). 0 = tắt.
- Tông theo cảnh: đồng trống hơi lạnh `(0.96, 0.99, 1.05)`, cảnh kết ấm hơn `(1.04, 1, 0.93)`.

## 3. Ánh sáng giờ vàng **[cine]**

- Hai kiểu đẹp: *ban ngày* mặt trời ~34° cao, sau camera lệch một bên · *giờ vàng* (mạnh nhất) **12–15° cao, sau nhân vật chính**
  → viền sáng, tia nắng toả sau lưng, bụi/lá ngược sáng phát sáng.
- **Màu nắng lấy theo độ cao mặt trời** (xuyên qua khí quyển) thay vì tô tay: 13° ≈ `(1, 0.76, 0.47)`, 34° ≈ `(1, 0.93, 0.80)`.
- Sương mù/khí quyển: xa mặt trời **xám lam** `(0.60, 0.67, 0.75)`, chỉ phía mặt trời mới ấm. Sương xa quá dày → núi như bìa cứng nhạt.
- Tia nắng (god rays) ăn vào **vùng trời sáng quanh mặt trời**: làm tối vùng đó (mây bão, lớp mới che) là mất tia nắng.

## 4. Mẹo `patch()` / sương mù / chặn điểm ảnh **[cine]**

- Có thay chunk sương mù của three (`fog_pars_*`, `fog_*`) bằng khí quyển riêng thì **mọi vật liệu phải qua cùng một `patch(mat)`**
  (`onBeforeCompile` + `customProgramCacheKey` riêng). Vật liệu sót biên dịch chunk gốc chọi chunk mới → **khối đen NaN**.
- **Chặn độ sáng điểm ảnh ~14** ở cuối chunk khí quyển, trước khi MSAA gộp mẫu: 1 điểm loá HDR đơn lẻ thành vệt nhấp nháy.
  (Game đã chặn 64 + lọc NaN bằng bit `fin()` trong `post.js`; đèn nhỏ loá nhấp nháy → hạ dần về 14.)
- Nhiễu (AO, xoay mẫu) **cố định theo điểm ảnh**, không xoay mỗi khung — xoay mỗi khung làm bóng lấp lánh.

## 5. Giao diện, cảm ứng, toàn màn hình **[cine]**

- Màn chờ: vòng quay + "Đang tải cảnh…" tới khi **đã vẽ thật 3 khung** (điện thoại biên dịch shader mất vài giây), rồi mới hiện nút bắt đầu.
  Âm thanh cần 1 lần chạm của người chơi mới phát được.
- Toàn màn hình: `requestFullscreen || webkitRequestFullscreen`; Android vào xong khoá ngang. **iPhone Safari không có fullscreen phần tử**
  → giả toàn màn hình (sân khấu phủ cửa sổ, dọc thì nhắc "Xoay ngang điện thoại").
- Cảm ứng camera tự do: 1 ngón nhìn, 2 ngón di chuyển. Phím: Space, M, C, F, ←/→.
- Hiệu năng: **giới hạn ~1,45 MP điểm ảnh vẽ, DPR ≤ 2**; đổi độ phân giải tự động ở lúc chuyển cảnh, không giữa chừng.
  Thứ không đổi mỗi khung (bầu trời, sáng nướng sẵn) tính 1 lần mỗi cảnh/mỗi lần tải.

## 6. Danh sách lỗi hay gặp (lọc phần hợp game) **[cine]**

| Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|
| Khối đen / mảng NaN trên vài vật | vật liệu không qua `patch()` biên dịch chunk sương gốc | cho mọi vật liệu qua `patch()` |
| Vệt nhấp nháy từ chấm loá nhỏ | điểm HDR 1 pixel trước khi MSAA gộp | chặn độ sáng ~14 |
| Nhiều chấm mờ khắp khung gần vùng sáng | bóng ma ống kính / bloom thưa từ nhiều chấm loá | chặn chấm loá ở nguồn; bloom đọc ảnh thu nhỏ đã lọc (như `glowPass`) |
| Bóng đổ lấp lánh | nhiễu AO xoay mỗi khung | nhiễu cố định theo điểm ảnh |
| Cả ảnh một màu sepia | ấm toàn cảnh + sương ấm + bụi ấm | ấm vùng sáng, lạnh vùng tối, sương xám lam xa mặt trời |
| Núi như bìa cứng nhạt | sương xa quá dày, thiếu tương phản bóng | sương mỏng đều, thêm đổ bóng đá, phối cảnh khí quyển |
| Sọc "gạch" trên đỉnh xa | gờ răng cưa (`fract`) trong nhiễu pháp tuyến | dạng sin + mờ dần sớm |
| Kim loại xám xỉn, chỉ có viền trắng | metalness cao, roughness thấp, ít phản chiếu trời | chặn mềm specular trực tiếp, roughness ×0,6, env ×1,9 |
| Viền sáng lấp lánh trên mép kim loại | specular góc sát trên dải dưới 1 pixel | giảm specular theo `N·V` ở góc sát |
| Ánh sáng nhảy đột ngột giữa cảnh | bản đồ bóng bám theo xe ở xa rồi giật về | chỉ bám khi camera đi cùng xe |
| Xe rung theo chiều đứng | lấy độ cao địa hình thô | độ cao làm mượt Gauss trên lưới cố định + Catmull-Rom |
| Thêm "nhiều lá" mà cây trụi | đổi số lượng làm lệch chuỗi ngẫu nhiên | đổi ngưỡng, không đổi số lượng |
| Ảnh chụp headless quá thời gian | khung > 30 s khi chạy SwiftShader | chạy card thật (`tools/lib/launch-args.mjs`), tăng thời gian chờ |
| Bản build lại mất hiệu ứng | khoá biến thể bị thay sai, khoá lạ âm thầm rơi về mặc định | grep chuỗi biến thể trong bản build trước khi đăng |
