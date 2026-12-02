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

Ảnh: `docs/shots/npc-qa/{desk,port,land}-{nhom-noi-chuyen,duoi-bat,an-trua,vay-lai,cap-noi-chuyen}.jpg`.

## B. Chơi thử tổng phần di chuyển

KẾT_QUẢ_B
