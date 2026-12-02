# Nâng cấp di chuyển mượt (nhánh `claude/up-move`, 02/12/2026)

Mục tiêu: di chuyển mượt kiểu game thế giới mở cao cấp, nhất là trên điện thoại.
Đo bằng `tools/move-test.mjs` (mới) + `tools/perf-opt-cpu.mjs`. Máy ảo cloud dùng SwiftShader (~8–12 khung/s) → số ms chỉ so **tương đối**.

## Đã sửa / nâng cấp
| # | Hạng mục | Trước | Sau | File |
|---|---|---|---|---|
| 1 | **Lỗi: người lơ lửng khi chạy xuống dốc** — `else` nằm trong chú thích nên `prevDy` luôn 0 → mọi khung đổi cao > 7 cm bị coi là "xuống bậc" | lơ lửng tới **0,49 m** | **0 m** (dốc + bậc) | `player.js` |
| 2 | Bậc chỉ tính trên công trình (đỉnh dốc địa hình không bị nhận nhầm); so độ cao theo m/s nên FPS dao động không gây nhận nhầm; khung tiếp đất/dịch chuyển không làm mốc | — | — | `player.js` |
| 3 | **Camera hấp thụ bậc thang 2 chiều** (`camStep`, tan dần 1/φ² s) | gia tốc dọc camera trên bậc hải đăng RMS 4,63 · p95 11,5 | **3,04 · 6,5** | `player.js` |
| 4 | **Blend space đứng ↔ đi ↔ chạy** trộn liên tục theo tốc độ (không "bật" dáng ở 1 ngưỡng); 2 clip bước chung nhịp + khớp pha → chân không đổi giữa chừng; tổng trọng số luôn = 1 (không lộ T-pose). Dùng chung KayKit chibi + VRM (`animCtl`) | crossfade rời rạc | trọng số min 0,999–1 | `models.js`, `characters.js`, `vrm/vrm-hero.js` |
| 5 | **Joystick**: vùng chết 12 %, đường cong mềm (dễ đi chậm), kéo quá vòng thì gốc trôi theo ngón (đổi hướng tức thì), chạy theo bán kính thật | rung ngón 5 px → đi 0,53 m/s | **0 m/s** | `player.js` |
| 6 | Lên/xuống xe, thuyền, ván: hướng nhân vật xoay dần (`rotOff` ≈ 1/φ³ s) thay vì giật | quay tức thì | xoay mượt | `player.js` |

Đã có sẵn và đo lại vẫn đạt: quán tính tăng/giảm tốc φ⁴/φ⁵, quay người lò xo giới hạn tốc độ, nghiêng khi rẽ, nhún khi tiếp đất,
trượt dọc tường (tốc độ trượt 7,5 m/s ≥ lý thuyết 6,7), camera lò xo + né tường (`cam-occlude.js`), đa chạm/nhả ngón không kẹt, phương tiện có lò xo nghiêng.

## Số đo move-test (điện thoại 390×844) — `docs/shots/move/truoc.json` → `sau.json`
| Ca | Chỉ số | Trước | Sau |
|---|---|---|---|
| Đi → chạy → dừng | gia tốc dọc camera RMS / ngang RMS | 9,88 / 32,4 | 0,08 / 9,6 |
| Quay đầu 180° | thời gian quay | 0,87 s | 0,56 s |
| Chạy dốc (lên + xuống) | lơ lửng tối đa · gia tốc dọc camera RMS | 0,49 m · 19,9 | 0 · 6,9 |
| Bậc đá hải đăng | gia tốc dọc camera RMS / p95 · lên tới đỉnh | 4,63 / 11,5 · 5 m | 3,04 / 6,5 · 5 m |
| Trượt tường 45° | tốc độ dọc tường | 6,68 | 7,49 |
| Chạm thật | rung 5 px · nửa vòng · nhả hết | 0,53 · 2,73 · 0 m/s | 0 · 1,46 · 0 m/s |

Lưu ý: điểm xuất phát của ca "dốc", "đi-chạy" chọn ngẫu nhiên mỗi lần chạy → so độ lớn, không so từng số lẻ.
Khựng > 50 ms ở máy ảo do SwiftShader (cả trước lẫn sau); trên máy có GPU thật cần đo lại.

## CPU (perf-opt-cpu, CPU 4×, 30 s/kịch bản)
| Kịch bản | JS/khung trước | sau | logic trước | sau |
|---|---|---|---|---|
| thi-tran | 68,3 | 82,3 | 27,0 | 30,9 |
| hoc-vien | 109,1 | 96,2 | 37,7 | 34,4 |
| lang-chai | 60,5 | 64,0 | 20,5 | 22,2 |

Không hàm nào của player/animation lọt top tốn CPU ở cả 2 lần → chênh lệch ±15 % là nhiễu máy ảo (học viện nhanh hơn, thị trấn chậm hơn).

## Ảnh
`docs/shots/move/{truoc,sau}-*.jpg`: đi-chạy-dừng, dốc, bậc hải đăng, trượt tường, dải 5 khung đi→chạy (`*-blend.jpg`).

## Chạy lại
```bash
node server/index.js &
node tools/move-test.mjs docs/shots/move --label=sau            # điện thoại
node tools/move-test.mjs docs/shots/move --label=sau-desk --desk  # máy tính
node tools/move-test.mjs /tmp/x --only=stairs,slope --dump        # gỡ lỗi
```

## Còn có thể làm
- IK bàn chân (đặt bàn chân theo mặt bậc) — cần xương chân, để sau.
- Bước chân ở tốc độ tối đa vẫn trượt nhẹ do clip bị giới hạn timeScale (đi 5,5 m/s nhanh hơn clip đi bộ tự nhiên).

## Sau khi ghép vào nhánh chính (02/12)
- Giải xung đột với up-char (`player.js`: nhìn theo hướng rẽ; `vrm-hero.js`: play() bọc `animCtl` giữ sách/đũa/mắt cười).
- Joystick: bỏ đường cong, ngoài vùng chết tăng tuyến tính (kéo 80 % ≈ 77 % tốc độ như cũ).
- `collide-test --mobile`: 39/40 (ca lều "tooClose" 0,33 m, không xuyên — lưới va chạm không đổi).
- `full-playtest --size=port`: 25/29. Đỏ: `avatar`, `destiny`, `lighthouse` (đều đỏ cả trên nhánh chính trước khi ghép — đã chạy lại bản 8402bc2 để so),
  `bike` (1,9 m/s < 2 m/s): vẫn đỏ khi trả toàn bộ code up-move về bản gốc → do thay đổi vật lý xe đạp của nhánh khác (`e2e7e66`), không phải up-move.
