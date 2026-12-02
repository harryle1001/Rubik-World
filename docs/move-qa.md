# NPC sống động + chơi thử tổng phần di chuyển (nhánh `claude/up-npc-qa`, 02/12/2026)

## A. NPC sống động bằng cử chỉ

### 5 cử chỉ mới (không thêm file animation, 0 byte tải thêm)
Dựng thủ tục từ dáng đứng `Idle` trong `people-model.js` (`GESTURES`): mỗi xương xoay quanh trục thế giới theo hàm thời gian, vào/ra mềm 0,2 s.
Tự chuyển sang VRM qua `vrm-anim.js` (cùng tên clip) — VRM có clip `Wave` riêng của up-char thì dùng clip đó.

| Tên ngắn | Clip | Thời lượng | Dùng khi |
|---|---|---|---|
| `nod` | Head_Yes | 1,3 s | gật đầu khi nghe, thầy cô chào |
| `wave` | Wave | 1,6 s | chào người chơi, vẫy lại |
| `talk` | Talk | 2,1 s | khoát tay khi nói chuyện |
| `laugh` | Laugh | 1,3 s | cười (mắt cười trên VRM) |
| `lecture` | Lecture | 3,4 s | giáo viên chỉ bảng giảng bài |

Ảnh: `docs/shots/npc-qa/cu-chi-5-loai.jpg` (chibi học sinh · chibi thầy · VRM học sinh · VRM thầy). Trang kiểm tra: `/gesture-preview.html?g=wave&t=0.6`, chụp lại: `node tools/npc-gesture-test.mjs docs/shots/npc-qa`.

### Hành vi
| Nơi | Hành vi | File |
|---|---|---|
| Thị trấn / sân trường | Cặp đứng gần (≤ 2,1 m) nói chuyện: khoát tay / gật / cười / lắc đầu (~4,6 s/lần mỗi người), người nghe gật/cười đáp lại | `town-people.js` |
| | Người chơi lại gần ≤ 3 m: học sinh/người dân **vẫy tay**, thầy cô **gật đầu** + bong bóng chào | `town-people.js` |
| | Người chơi làm cử chỉ (vẫy, cúi chào, vỗ tay, nhảy…) → tối đa 5 NPC trong 8 m quay lại **đáp lại lần lượt** (0,2–1,2 s) | `town-people.js`, `player.js` (`ctx.playerEmote`, sự kiện `rw-emote`) |
| | Giờ ra chơi: các bạn cùng khu đứng vòng 1,3 m quanh điểm hẹn, tới nơi thì bước lại cạnh bạn đang đứng → thành nhóm | `data/people.js` |
| Sân trước cổng trường | **Nhóm 3 bạn nói chuyện** (lần lượt 1 bạn làm cử chỉ, bạn kế bên đáp), **đuổi bắt** 3 bạn quanh elip 4,2 × 4,2/φ m (bắt được thì đổi vai, bạn bị bắt cười), **2 bạn ngồi ghế đá ăn trưa** (hộp cơm hiện 11–13 h, quay đầu nói chuyện) | `yard-life.js` |
| Lớp học Trường Rubik | Giáo viên luân phiên chỉ bảng · khoát tay · gật đầu (3,4–5,5 s) | `school-interior.js` |
| Lớp học Học viện | Mỗi câu giảng: chỉ bảng → khoát tay → gật đầu | `academy/classes/common.js` |

### Tối ưu
- 3 hoạt động sân trường **nạp lười** (lần đầu người chơi tới ≤ 89 m) và mỗi hoạt động chỉ **hiện + cập nhật khi ≤ 55 m**.
- NPC xa giữ LOD sẵn có (`stepAnim`: 1/2 khung < 21 m, 1/4 khung xa hơn; > 21 m điện thoại dùng hình khối gộp 1 draw call) — cử chỉ ở xa không tốn thêm.
- Đáp cử chỉ: chỉ xét khi có cử chỉ mới (không quét mỗi khung).

### CPU (`tools/perf-opt-cpu.mjs`, điện thoại 390×844, CPU 4×, 40 s/kịch bản, JS ms/khung)
| Kịch bản | Gốc lần 1 | Gốc lần 2 | TB gốc | Sau tối ưu | Chênh |
|---|---|---|---|---|---|
| thi-tran | 101,7 | 94,3 | 98,0 | 96,9 | −1 % |
| quang-truong | 82,6 | 100,3 | 91,5 | 75,8 | −17 % |
| hoc-vien | 119,9 | 124,3 | 122,1 | 122,6 | +0,4 % |

Lần đo đầu (chưa nạp lười) quảng trường tăng (82,6 → 112,9) do 7 bạn sân trường luôn hiện → đã sửa. Máy ảo SwiftShader dao động ±15 % giữa 2 lần đo cùng bản; không hàm nào của NPC/cử chỉ lọt top tốn CPU. **Đạt mục tiêu ≤ 10 %.**

### Kiểm thử — `node tools/npc-qa.mjs --size=desk|port|land --out=docs/shots/npc-qa`
| Ca | Máy tính | Dọc | Ngang |
|---|---|---|---|
| Nhóm 3 bạn nói chuyện có cử chỉ | ✅ | ✅ | ✅ |
| Đuổi bắt (3 bạn chạy, đổi vai) | ✅ | ✅ | ✅ |
| Ngồi ghế đá ăn trưa (hộp cơm 11–13 h) | ✅ | ✅ | ✅ |
| Người chơi vẫy → NPC vẫy lại | ✅ | ✅* | ✅ |
| Cặp đứng nói chuyện có cử chỉ (giờ ra chơi) | ✅ | ✅ | ✅ |
| Clip giáo viên (chibi + VRM) | ✅ | ✅ | ✅ |
| Không lỗi console | ✅ | ✅ | ✅ |

\* lần đầu đỏ do kịch bản thử chờ ngắn (máy ảo nạp người chậm) và 1 lỗi thật: vòng chọn NPC đáp lại dừng (`break`) khi gặp người đầu tiên > 8 m → bỏ sót người gần. Đã sửa (`continue`).

Sau khi ghép up-emote + up-traverse (người chơi vẫy bằng vòng 😊): chạy lại **21/21 PASS** cả 3 cỡ màn hình.

Ảnh: `docs/shots/npc-qa/{desk,port,land}-{nhom-noi-chuyen,duoi-bat,an-trua,vay-lai,cap-noi-chuyen}.jpg`.

## B. Chơi thử tổng phần di chuyển

Nhánh đã ghép (theo dõi `git fetch`): **up-move** ✅ · **up-bike** ✅ · **up-emote** ✅ · **up-traverse** ✅ (ghép lần lượt vào nhánh chính, rồi ghép về `claude/up-npc-qa`).
**up-slope**: không có nhánh — phần dốc (không lơ lửng khi chạy xuống dốc, camera hấp thụ bậc) nằm trong up-move (`docs/move-upgrade.md`), lực dốc xe đạp trong up-bike.

### Ca mới trong `tools/full-playtest.mjs` (điều khiển thật: phím / joystick chạm CDP)
| Ca | Kiểm tra | Đạt khi |
|---|---|---|
| `slopes` | Tự dò **5 dốc chính** trên đường/lối đi (10–45 %, dài 21 m, cách nhau ≥ 89 m), đi/chạy lên từng dốc | tới đỉnh, lên ≥ 60 % độ cao, không kẹt, không lơ lửng > 0,35 m |
| `bike-slope` | Xe đạp lên dốc cao nhất rồi quay xuống | lên/xuống hết dốc, đứng đạp khi leo |
| `bike-curve` | Xe đạp chạy nhanh rồi bẻ lái liên tục | xe nghiêng ≥ 0,05 rad, ghi đông ≥ 0,03 rad |
| `swim` | Thả xuống nước sâu cách bãi thoải ~13 m → bơi vào | đang bơi → lên bờ, chạm đất, hết trạng thái bơi |
| `ledge` | Bãi tập greybox traverse cạnh trường, đi vào mép 1,0 m | hành động `mantle`, đứng trên mặt (cao thêm ≥ 0,5 m) |
| `emotes` | Mở vòng 😊 (nút/phím G) → vẫy tay, cúi chào, vỗ tay, ăn mừng, nhảy; đi thì dừng | đúng cử chỉ + clip, vòng đóng, đi thì thôi nhảy |
| `ferry` | Lên phà ở bến → phà chạy ≥ 21 m → đi dạo ngang mạn → ⏭ tới bến → xuống | không rơi xuống biển, không rời boong, xuống được |

Chạy: `node tools/full-playtest.mjs --size=desk|port|land --only=slopes,bike-slope,bike-curve,swim,ledge,emotes,ferry,ui`

### Kết quả — 3 lượt liên tiếp PASS (lượt 3 → 5), nhánh đã ghép đủ
| Lượt | Máy tính 1280×720 | Dọc 390×844 | Ngang 844×390 |
|---|---|---|---|
| 1 | 11/11 | 10/11 (dốc: đoạn dẫn chuyện bật giữa đường) | 11/11 |
| 2 | 11/11 | 10/11 (bơi: bộ dò bờ phụ thuộc vị trí) | 11/11 |
| 3 | **11/11** | **11/11** | **11/11** |
| 4 | **11/11** | **11/11** | **11/11** |
| 5 | **11/11** | **11/11** | **11/11** |

(11 = 3 bước khởi động + 8 ca: 7 ca di chuyển + rà giao diện `ui`.)

Số đo lượt 3 (máy tính · dọc · ngang):
- Dốc: 5/5 dốc lên tới đỉnh (37 % · 31–33 % · 30 % · 29 % · 28/20 %), mỗi dốc 4–20 s, không kẹt/lơ lửng.
- Xe đạp dốc 22–27 %: lên 8,4–8,5 m (đứng đạp 0,64–0,81), xuống 8,7–8,8 m. Vào cua: nghiêng 0,43–0,45 rad, ghi đông 0,56–0,60 rad.
- Bơi: vào bờ 9,9–11,4 s, lên bờ hết bơi. Trèo gờ 1,0 m: `mantle`, +1,00 m. 5 cử chỉ đúng clip (Wave, Bow, E_clap, Celebrate, U_Dance_Loop).
- Phà: đi 22,8–23,6 m, 0 lần dưới nước, 0 lần rời boong. Giao diện: 0 nút chồng/tràn.

### Lỗi phát sinh do ghép — đã sửa
| # | Lỗi | Nguyên nhân | Sửa |
|---|---|---|---|
| 1 | Đứng trên phà bước lên phần boong cao hơn → **rơi xuống biển** khi phà chạy (điện thoại) | `traverse/deck.js` coi lệch cao > 0,4 m là rời boong → thôi mang người theo phà | đang ở boong đó: cho lệch −0,9…+1,6 m; thành boong giữ tới 2 m/khung (máy chậm) |
| 2 | Nút 🐾 Rón rén (traverse) đè nút hành động 💬 trên máy tính | cùng vị trí giữa đáy | nhánh traverse đã tự sửa trước khi ghép (+63 px) — kiểm lại `ui` xanh |
| 3 | Cử chỉ từ vòng 😊 không làm NPC đáp lại | `emotes.js` chơi thẳng clip, không qua `player.emote` | `emotes.js` báo `ctx.playerEmote` (bỏ qua động tác idle) |
| 4 | Trùng tên clip `Wave` (up-char VRM ↔ cử chỉ NPC) | 2 nhánh cùng thêm | VRM dùng clip của up-char (ghi đè), chibi dùng clip mới; gộp bảng `NAMES` |
| 6 | Mở game báo 72 lỗi 404 `assets/noel/Textures/colormap.png` (cảnh Giáng sinh mới ghép) | `.gitignore` chặn `*.png` nên texture không vào repo | lấy lại file CC0 (Kenney Holiday Kit) từ artifact chơi thử, thêm ngoại lệ `.gitignore` |
| 5 | NPC đáp cử chỉ bỏ sót người gần | `break` khi gặp người đầu tiên > 8 m (danh sách xếp theo khoảng cách cũ) | `continue` |

Lỗi của kịch bản thử (không phải game): đoạn dẫn chuyện chương 1 tự bật làm nhân vật đứng yên (thêm gỡ thoại + đi lại), bãi tập greybox dựng cạnh biển (dựng cạnh trường), nút ⏭ Tới bến là nút riêng.

### Toàn bộ full-playtest trên bản ghép (máy tính): 29/36
Đỏ còn lại **không do ghép** — chạy đối chứng trên nhánh không có traverse cũng đỏ y hệt (đã có trong HANDOFF): `academy` (lên cầu thang tầng 1), `class` (vào lớp Học viện), `destiny` (kẹt ở điểm 7–10/33 thung lũng), `lighthouse` (máy tính: cầu thang xoắn). Cần một phiên riêng xử lý.

Ảnh: `docs/shots/move-qa/{desk,port,land}-{doc-dinh,xe-len-doc,xe-vao-cua,boi-len-bo,treo-go,cu-chi-nhay,dung-tren-pha}.jpg`.

### Ghi chú
- Máy ảo SwiftShader ~1–8 khung/s: các ca đo theo quãng đường/độ cao, không theo thời gian thật.
- Bờ kè đứng (hồ cạnh trường): trước traverse không bơi lên được; nay traverse tự trèo bến ≤ 2,4 m.
