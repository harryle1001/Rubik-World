# Nâng cấp 3h — phiên B "the-gioi" (bản đồ & môi trường toàn đảo), 04/12/2026

## Đã làm
| Mục | File | Nội dung |
|---|---|---|
| Thế giới rộng | `config.js`, `sky.js` | Tầm nhìn máy tính 144/296 → **178/377 m** (Fibonacci), điện thoại → 144/322 m; vòm trời co theo `CFG.view.far` (0,92·far). Từ cổng trường thấy trọn đảo + núi xa 2 lớp. Không đổi `ISLAND_R`/`RING` (đo: đường, khu, va chạm, world-map đều phụ thuộc → không an toàn trong 1 phiên). |
| Bầu trời | `sky.js` | Dải màu hoàng hôn/bình minh xếp tầng (cam → hồng đào → tím oải hương, đậm phía mặt trời); Ngân Hà có lõi sáng + vệt bụi tối, sao 3 cỡ dày hơn trong dải + bụi sao li ti; vầng 22° quanh trăng; mây xa **3 tầng thị sai 13 + 8 + 5** (điện thoại 8 + 3 + 2) xen kẽ theo φ để weather.js cắt bớt vẫn đủ 3 tầng. 0 draw call thêm. |
| Nền theo vùng | `paint/meadow.js` | Texture kiểu nền 2 m: **cỏ khô vàng rơm + cỏ cao** quanh Safari & ven Resort; **rêu mát, cỏ thấp** quanh Rừng Đền & Đồi thông; cát ven bờ có cỏ lau thưa; mép vùng gợn fbm ±8 m (world-standard §3). **Dải sỏi 1,6 m** mép đường & mép sân khu: viên sỏi vẽ trong shader mặt đất, chỉ < 34 m (xa thành màu trung bình → không moiré), hash không dùng sin×43758 (an toàn mediump). Cỏ thưa/thấp dần trên dải sỏi & cát. 0 draw call thêm. |
| Bờ hồ | `paint/shore.js` (mới) | Hồ bán nguyệt nam trường: 377 viên cuội, 144 khóm lau sậy/cỏ nến lay gió, 89 lá + hoa súng dập dềnh (polygonOffset, không z-fighting), 8 chuồn chuồn bay số 8 trên GPU (chỉ ban ngày). 4 draw call, chỉ vẽ trong 144 m. |
| Cây | `terrain.js` `natureMat`, `paint/bamboo.js` (mới) | Tán lá: mặt hướng lên sáng ấm, lòng tán mát; nhìn ngược nắng lá ánh vàng lục (ánh sáng xuyên tán, emissive theo đèn mặt trời). **Bụi tre** (cây đặc trưng còn thiếu — thông/phượng/dừa đã có): 34 bụi × 8 thân có đốt + chùm lá vẽ tay, bìa Rừng Đền & Đồi thông, lay gió, 2 draw call, ẩn > 233 m. |
| Công cụ | `tools/world-shot.mjs` | `--port=`, `--q=` giữ dấu `=` (trước đây `--q=weather=clear` bị cắt). |

Gemini: brief tự viết (docs/gemini-brief.md lúc đó chưa có trên nhánh) → ảnh concept toàn đảo 17h30 `docs/gemini/the-gioi/concept-dao-hoang-hon.jpg`.

## Ảnh trước/sau
`docs/shots/the-gioi/so-sanh/<cảnh>-<giờ>.jpg` — 8 cảnh (cổng trường, toàn cảnh, đồi ngoài khu, safari, thị trấn, bãi biển, rừng, hồ) × 8h / 17h30 / 21h, trời quang (`?weather=clear`). Chụp lại: `node tools/world-shot.mjs <ra> docs/shots/the-gioi/views.json --hour=17.5 --q=weather=clear` (cảnh `_warm` đầu tiên chỉ để khởi động camera).

## Số đo (điện thoại, `tools/perf-world.mjs`, mức chất lượng 1)
| Điểm | calls trước → sau | ktris trước → sau |
|---|---|---|
| cổng trường | 203 → 205 | 606 → 623 |
| quảng trường | 210 → 209 | 443 → 455 |
| thị trấn | 207 → 208 | 335 → 349 |
| rừng/đồi | 223 → 217 | 295 → 291 |
| bờ biển | 138 → 142 | 182 → 204 |
Draw call gần như không đổi; tam giác +3…12 % (tầm nhìn xa hơn). Thời gian GPU SwiftShader dao động ±30 % giữa các lần chạy → chưa đo được fps thật trên GPU; cần đo lại trên máy thật.
(Ngân sách 150 call điện thoại đã bị vượt từ trước phiên này ở mọi điểm — không phải do nâng cấp.)

## Kiểm thử
KIEM_THU_PLACEHOLDER

## Còn dở
- Đốm nắng lung linh dưới tán (cần can thiệp bóng đổ), lớp lá vẽ tay InstancedMesh phủ ngoài tán.
- Suối Safari (dải xanh phẳng, bờ khối hồng) thuộc `zone-extra.js` — chưa thay bằng bờ cuội/lau sậy.
- `academy/far.js` còn giả định mặt cắt xa 296 m (đã báo phiên E).
- Nới `ISLAND_R`/`RING`: không làm (ảnh hưởng đường, khu, va chạm, bản đồ).
