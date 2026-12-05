# Kiểm định thế giới & mini game theo skill `game-design`

Nhánh `claude/gd-world`. Phạm vi: `references/level-world.md`, thấu kính nhóm E (thế giới & không gian) và F (câu chuyện & nhân vật).
Đọc kèm: [`world-standard.md`](world-standard.md), [`world-unify.md`](world-unify.md), [`perf/budget.md`](perf/budget.md).

## 0. Cách đo (lặp lại được)
| Bước | Lệnh | Ra |
|---|---|---|
| Lưới đi bộ toàn đảo 1 m, liên thông, khoảng đi bộ | `node tools/walk-bot.mjs --out=docs/shots/gd-world --tag=-before` | `walk-bot-before.json`, `walk-map-before.jpg` |
| Mật độ điểm quan tâm (POI) | `node tools/gd-density.mjs --grid=<cache walk-grid> --out=… --tag=… [--greedy=13 --inland=13]` | `density-*.json/.jpg`, `stations-*.json` |
| Chụp trạm ngày/đêm trước–sau | `node tools/unify-shots.mjs --marks=docs/shots/gd-world/stations-marks.json [--hour=20]` | `world-before/`, `world-after/` |
| Mini game trước–sau | `node tools/gd-mg-shot.mjs --out=… [--url=…] [--only=…]` | `mg-before/`, `mg-after/` |

**POI** (315, gom tự động trong game): 68 cửa, 28 biển mini game, 69 điểm Học viện, 35 điểm ngắm thú, 26 bí mật + 8 khối Rubik ẩn, 13 rương, 13 địa danh, 12 điểm vùng mới, 11 lửa trại, 8 đá quý nhiệm vụ, bia đá, chỗ thiền, lô đất… **Không tính** biển chỉ đường (dẫn lối, không phải thứ để làm) và đồng xu rải ngẫu nhiên (vụn bánh mì).
**Ngưỡng:** khoảng đi bộ tới POI gần nhất = ½ khoảng giữa 2 lần gặp → ≤ 15 s (5,5 m/s ≈ 82 m) nghĩa là "gặp thứ gì đó mỗi ≤ 30 s".

## 1. Kết quả đo
| Chỉ số | Trước | Sau |
|---|---|---|
| Khu đi bộ được từ cổng trường | 21/36 mốc (+13 qua phà/tàu) | không đổi (không đụng lưới va chạm) |
| Ô đi bộ gặp POI mỗi ≤ 30 s | **78,1 %** | **92,5 %** |
| Ô đi bộ gặp POI mỗi ≤ 60 s | 99,1 % | 99,6 % |
| Vùng trống lớn nhất | 35 639 m² (vành Làng Cổ + cầu) | 7 168 m² (mặt cầu Làng Cổ) |

Ảnh: `docs/shots/gd-world/density-before.jpg` → `density-after.jpg` (xanh ≤ 30 s, vàng 30–60 s, đỏ > 60 s, chấm trắng = POI).

**Vùng trống còn lại (giữ có chủ đích):** mặt cầu bộ hành dài (Làng Cổ 201 m, Đồi Thông, Núi Tuyết) — là nhịp **nghỉ** sau khu đông (ngắm biển, đèn đồng 21 m); mép bãi biển sát nước. Các đảo chỉ tới bằng phà (Học viện, Hải đăng, San Hô, Tương lai, Làng nổi) không nằm trong lưới đi bộ của bot → chưa đo mật độ (Học viện đã dày: 69 điểm neo).

## 2. Kiểm định từng khu (5 yếu tố Lynch · điểm hút · dẫn hướng · nhịp · kể chuyện)
Ký hiệu: ✅ đạt · ⚠️ yếu · ❌ thiếu. Nguồn: ảnh `docs/shots/unify/after/*-top|ground.jpg`, `world-before/`, số đo §1.

| Khu (vai trò Lynch) | Điểm hút nhìn xa | Dẫn hướng | Mật độ | Nhịp căng–nghỉ | Kể chuyện môi trường | Việc đã làm |
|---|---|---|---|---|---|---|
| Trường Rubik + cổng (nút trung tâm) | ✅ tháp chuông, cổng đá | ✅ 8 tia đường + biển chỉ đường | ✅ dày nhất | ✅ sân ↔ lớp | ✅ ghế đá ăn trưa, nhóm bạn | — |
| Quảng trường (nút) | ✅ đài phun nước | ✅ | ✅ | ✅ | ✅ | — |
| Thị trấn, Thư viện & phố mua sắm (khu) | ✅ mái ngói đỏ | ✅ | ✅ | ✅ | ✅ cửa hàng, NPC | NPC nhớ người chơi + mục tiêu |
| Đồi thông & Phố Đà Lạt, Thể thao & Kart, Sân bay, Safari, Học viện Hoa Phượng, Resort (8 khu tia) | ✅ mỗi khu 1 hình khối riêng | ✅ biển cuối tia | ✅ | ✅ | ⚠️ ít đồ "dở dang" | — |
| Rừng & Đền Tri Thức / Rừng Thiền | ✅ mái đền | ✅ lối `path` | ✅ | ✅ yên tĩnh = nghỉ | ✅ | — |
| Bờ tây gần ga tàu (cạnh đảo chính) | ⚠️ | ⚠️ | ❌ 35 s | — | ❌ | 🗿 Đồi Ngắm Ga + đèn lồng |
| Làng chài Vịnh Én, bến phà (cạnh biển) | ✅ thuyền, cầu tàu | ✅ | ✅ | ✅ | ✅ lưới, cá phơi | — |
| Hải đăng Mũi Sóng (mốc xa nhất) | ✅ tháp 34 m sọc đỏ | ✅ bến thuyền | ✅ | ✅ leo tháp = cao trào | ✅ ông Bảy gác đèn | — |
| Làng Cổ Việt Nam (khu) | ✅ đình mái cong | ⚠️ vành đảo rộng, không lối | ❌ 51 s mép tây | ⚠️ | ⚠️ chỉ quanh đình | 🗿 Bến Đá Làng Cổ, Giếng Làng Cũ + đèn lồng |
| Núi Tuyết & Đài khí tượng (mốc) | ✅ đỉnh trắng | ⚠️ sườn bắc/đông trống | ❌ 30 s | ✅ leo = căng | ✅ nhiệt độ theo độ cao | 🗿 Đỉnh Gió Bắc, Dốc Băng Đông, Trạm Đo Mưa |
| Đảo Đồi Thông (khu) | ⚠️ rừng thông đều màu | ⚠️ | ❌ 29 s | ✅ cầu = nghỉ | ❌ | 🗿 Rừng Thông Reo, Mỏm Chim Biển |
| Rừng Thiên Định (khu ẩn) | ✅ cây ước nguyện | ✅ đá bước, ngã ba | ✅ 5 bia | ✅ sương → hang → thung lũng | ✅ | — (bot ❌ do cầu khỉ hẹp hơn ô lưới, đi thật ✅) |
| Học viện Pha Lê + Phố Phép Thuật (khu ngoại lệ) | ✅ lâu đài 8 tầng | ✅ phà, tàu | ✅ 69 điểm | ✅ nén–mở sảnh | ✅ | — |
| Cầu bộ hành dài (đường) | ✅ đèn đồng | ✅ | ⚠️ 30–39 s | ✅ = nghỉ có chủ đích | — | giữ |

**5 yếu tố Lynch toàn đảo:** mốc ✅ (tháp chuông, hải đăng, lâu đài, Núi Tuyết; thêm 8 cột trạm ở ngoại vi) · nút ✅ (cổng trường, quảng trường, ngã tư đường vòng × 8 tia, ga, bến) · đường ✅ (đường vòng + 8 tia + cầu, `ROADS`) · cạnh ✅ (bờ biển, vách núi; không tường vô hình) · khu ✅ (mỗi khu màu/kiến trúc riêng — world-standard §1.4).
**Bản đồ khớp thế giới:** ✅ `world-map.js` vẽ từ `terrain.heightAt` + `unify.js`; trạm mới vào `ctx.mapPlaces` (🗿).
**Thế giới sống:** ✅ đã có lịch học sinh theo thời khoá biểu (`data/clock.js`), người dân ngày/đêm + mùa (`data/people.js npcShown`: tắm biển/lướt sóng/thả diều chỉ ban ngày & không mùa đông, cắm trại cả đêm), ngày đêm + kính sáng đèn (`standard.js GLASS`), thời tiết, thú. Bổ sung: NPC **nhớ người chơi** và nói **mình đang đi làm gì** theo tiết.

### Thấu kính E–F (trả lời 1 dòng)
- E31 thế giới tồn tại ngoài màn hình: ✅ lịch NPC, ngày đêm, thời tiết, tàu/phà chạy theo giờ.
- E32 tầm nhìn: ⚠️→✅ ngoại vi Làng Cổ/Núi Tuyết/Đồi Thông trước không có mốc gần; nay cột 8 m + đèn đỉnh (hiện trong 144 m).
- E33 lối đi không mũi tên: ✅ đường + biển; vùng trống nay có **đèn lồng 13 m** (vụn bánh mì có ánh sáng, sáng ban đêm).
- E34 mật độ 30–60 s: 78 % → 92,5 % ô đạt ≤ 30 s.
- E35 tỷ lệ: ✅ MOD tầng 3,4 m, cửa ≥ 1,5 m (collide-test).
- E36 kể chuyện môi trường: ⚠️→✅ mỗi trạm 1 "dấu vết" (vết dây buộc thuyền, găng tay quên trên đá, lịch tàu khắc trên ghế…) dẫn vào 1 câu hỏi.
- E37 âm nền riêng: ✅ `ambience.js` theo khu.
- F38 truyện phục vụ lối chơi: ✅ bia kể 1 câu rồi hỏi — không chặn đường.
- F40 NPC muốn gì / nhớ người chơi: ❌→✅ `npc-memory.js`.
- F41 người chơi thay đổi thế giới: ⚠️ trạm ✔ trên nhãn sau khi khám phá; đề xuất sau: cột đá sáng màu Rubik khi đã đọc.

## 3. Mini game — kiểm định 4 bước dạy cơ chế
Chấm 0–2: **I** giới thiệu · **P** luyện → biến tấu → kiểm tra · **C** lựa chọn có nghĩa · **A** thích ứng · **F** phạt nhẹ · **X** thoát ✕/Esc · **L** học lồng vào lối chơi.
X = 2 ở mọi game (✕ trên thanh, Esc, ✕ trên khung câu hỏi, thẻ kết quả). A ≈ 0 ở hầu hết (chỉ chọn tay Dễ/Vừa/Khó; `learn.js` thích ứng câu nhưng lối chơi thì không).

| Hạng | Game | I P C A F X L | /14 | Nhận xét |
|---|---|---|---|---|
| 1 | fishing, fishing-boat | 2 2 2 1 2 2 2 | 13 | mẹo theo pha, giữ/thả cá, sinh thái là lối chơi |
| 2 | board-race | 1 2 2 1 2 2 2 | 12 | cổng kiến thức vật lý, đối thủ bám đuôi |
| 3 | rubik | 2 2 1 1 2 2 1 | 11 | công thức từng bước, xáo 3→21 nước |
| 3 | art / music | 2 1 2 0 2 2 2 | 11 | pha màu là kiến thức thật |
| 5 | chess · skate/patin/ski/kart · arcade | — | 10 | ↩ đi lại; lái vào làn đáp án; luật đổi mỗi 13 s |
| 8 | go · olympics · library · telescope | — | 9 | |
| 12 | caro · animal-race · missile · academy (mạch điện) | — | 8 | |
| 16 | balloon | 1 1 0 1 1 2 1 | 7 | điều khiển = trả lời câu |
| 17 | football · basketball · zen · mall · coach | — | 6 | **sửa** football, basketball, mall, coach |
| 22 | house-tour · bbq · garden | — | 5 | **sửa** cả 3 |
| 25 | reader (hội trường) | 1 0 0 0 0 2 1 | 4 | **sửa** |

### 5 game dở nhất đã sửa (commit `Mini game (skill game-design)…`, ảnh `docs/shots/gd-world/mg-before|mg-after`)
| Game | Vấn đề | Sửa | Tiêu chí tăng |
|---|---|---|---|
| reader `arts/hall.js` | nghe thụ động 5 trang, sai là xong | **tự chọn** 1 trong 3 danh nhân · 1 câu **chen giữa chuyện** · sai lần 1 → cô chiếu lại **đúng trang có đáp án**, hỏi lại (½ điểm) | C, P, F: 4 → ~9 |
| garden `arts/garden.js` | máy tự chọn luống, sai không hậu quả | **chạm chọn luống**: vòng xanh = chín (điểm chắc) vs luống non (đầu tư) · sai → **cây héo 1 bậc** · sai 2 lần → bỏ 1 đáp án nhiễu | C, F, P: 5 → ~9 |
| house-tour / bbq / mall / coach `visit/index.js` | điểm luôn 65, không cao trào | điểm **13·8·5 theo lần thử** + chuỗi đúng +3 · **vật cuối ×φ** · sau 2 lần sai bỏ 1 nhiễu | P, F: 5–6 → ~8 |
| football `sport/shots.js` | 10 cú y hệt, độ khó chỉ tăng | **cú tập** sai không mất lượt · chọn **🎯 góc cao** (câu +1 cấp, ×φ) / **⚽ sút chắc** · cấp câu thích ứng ×√φ / ÷φ · **2 cú cuối ×2** | I, C, A, P: 6 → ~11 |
| basketball `sport/shots.js` | câu hỏi là cổng chặn, vị trí ngẫu nhiên | chọn **📍 gần 2đ / 🎯 xa 3đ (câu khó hơn)** · vùng xanh **giãn ×φ** khi trượt 2 lần, **co ÷√φ** khi trúng 3 lần · sai 2 câu → câu dễ hơn | C, A, F: 6 → ~10 |
| (chung) `meta.js` | A = 0 mọi game | thẻ kết quả gợi ý **⬆️ Thử mức khó hơn** sau 2 ván ≥ 0,8 kỷ lục / **⬇️ mức dễ hơn** sau 2 ván < kỷ lục ÷ φ² — em tự bấm (systems-balance §4) | A +1 cho 22 game |

### Đề xuất cắt/gộp (CHỈ đề xuất, chưa xoá)
- **coach** — trùng hỏi đáp thầy cô / `learn.js`, không cơ chế riêng → gộp vào mall hoặc chuyển cửa Coach Ru sang `ctx.learn.askSet`.
- **reader** — nếu bản sửa vẫn ít người chơi: gộp vào library thành kệ "📖 Sách nói danh nhân".
- **bbq + house-tour** — đã cứu bằng khuôn điểm mới; nếu vẫn nhạt → 1 khuôn "ghé thăm" chung.
- **zen** — giữ: hoạt động thư giãn (nhịp nghỉ), không chấm theo thang thử thách.
- Việc tiếp: balloon (7/14) — cho lái bằng nhiệt độ khí (kiến thức = điều khiển) thay vì chọn đáp án.

## 4. Ngân sách & an toàn
- Trạm khám phá: 5 InstancedMesh (~2k tam giác), `castShadow=false`, **ẩn hết khi người chơi xa mọi trạm > 144 m** (cổng trường cách trạm gần nhất 161 m → thị trấn +0 draw call). Không cấp phát mỗi khung; dò trạm gần 4 lần/giây.
- Cột đèn 8 cm `noCollide` (không chặn lối); cột đá trạm có va chạm (lưới chung `collide.js`).
- Không chat tự do, không dữ liệu cá nhân: ký ức NPC chỉ lưu id NPC + số lần + ngày ở máy này. Không tài nguyên ngoài (hình khối code + vật liệu `standard.js`).

## Kiểm thử cuối (nhánh gd-world)
- `collide-test --sweep`: 39 điểm, 594 lao, 86/86 cửa qua được; **5 xuyên** ở thuỷ cung resort, sân trường (18,19), Học viện tầng -1/2, toà học tập tầng 2 — đều xa trạm 🗿/đèn lồng mới (không do thay đổi này, cần phiên kiến trúc xem). Log: `docs/shots/gd-world/collide/sweep.log`.
- `full-playtest`: desk 36/36 ✅, port 36/36 ✅; land: lượt dài hết giờ ở npc/ferry → chạy lại `--only=npc,ferry` ✅ cả hai.
