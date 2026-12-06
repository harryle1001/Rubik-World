---
name: game-design
description: Quy trình thiết kế & làm game (tổng hợp từ các sách kinh điển về game design, game feel, level design, lập trình game, game giáo dục). Dùng khi lên ý tưởng, thiết kế tính năng/mini game/khu vực mới, cân bằng, làm "cảm giác chơi", thiết kế màn, viết code gameplay, hoặc đánh giá vì sao một phần game chưa vui.
---

# Skill: Thiết kế & làm game (Đảo Rubik 3D)

Tổng hợp, viết lại bằng lời riêng, từ: *The Art of Game Design* (Schell – bộ "thấu kính"), *A Theory of Fun* (Koster), *Game Design Workshop* (Fullerton), *Game Feel* (Swink), *Level Up!* (Rogers), *Rules of Play* (Salen & Zimmerman), *Game Programming Patterns* (Nystrom, đọc miễn phí gameprogrammingpatterns.com), Red Blob Games, khung MDA (Hunicke–LeBlanc–Zubek), thuyết Tự quyết SDT, các bài GDC về level design/thế giới mở. Không chép nguyên văn sách.

## 1. Nguyên lý cốt lõi (nhớ 7 câu)
1. **Game là trải nghiệm, không phải code.** Bắt đầu bằng câu: "Người chơi sẽ *cảm thấy* gì?" rồi mới chọn cơ chế.
2. **Vui = học được điều mới** (Koster). Khi người chơi đã "nắm hết" một cơ chế → chán. Luôn có tầng sâu hơn để khám phá.
3. **MDA:** nhà thiết kế làm *Cơ chế* (luật) → sinh *Động lực* (hành vi khi chơi) → tạo *Cảm xúc*. Người chơi cảm nhận ngược lại. Sửa cảm xúc bằng cách sửa cơ chế.
4. **Vòng lặp lõi** (≤ 30 giây): Làm → Phản hồi → Thưởng → Muốn làm tiếp. Mọi tính năng phải gắn vào vòng lặp lõi hoặc vòng lặp lớn hơn (phiên chơi, tuần).
5. **Dòng chảy (Flow):** độ khó bám sát kỹ năng — dễ quá chán, khó quá nản. Nhịp căng–nghỉ xen kẽ như sóng, không tăng thẳng.
6. **Lặp nhanh:** greybox → chơi thử → sửa → chơi thử. Bản thử rẻ nhất trả lời câu hỏi rủi ro nhất trước.
7. **Người chơi không đọc.** Dạy bằng màn chơi, ánh sáng, hình khối, âm thanh — không bằng bảng chữ.

## 2. Quy trình làm 1 tính năng (áp CLAUDE.md)
1. **Viết 1 câu trải nghiệm** + 3 động từ người chơi làm (vd "lượn, ngắm, hạ cánh").
2. **Soi bằng thấu kính** (references/lenses.md) — chọn 8–13 câu hỏi hợp nhất, trả lời ngắn.
3. **Lên kế hoạch bước nhỏ**, chờ chủ dự án duyệt.
4. **Greybox** khối hộp: kiểm vật lý, tỷ lệ (φ, Fibonacci), lối đi, thời gian vòng lặp.
5. **Làm cảm giác chơi** (references/game-feel.md): điều khiển, camera, phản hồi.
6. **Lồng học tập** (references/edu-games.md): kiến thức là *công cụ để thắng*, không phải cửa chặn.
7. **Làm đẹp** bằng tài nguyên CC0, giữ ngân sách hiệu năng (docs/perf/budget.md).
8. **Chơi thử** (references/playtest.md): bot + quan sát, đo số, sửa, lặp. Mỗi tính năng 1 commit có ảnh.

## 3. Bảng tra nhanh khi "chưa vui"
| Triệu chứng | Thường do | Thử |
|---|---|---|
| Chơi 1 lần rồi bỏ | Không có mục tiêu tiếp theo | Thêm mục tiêu ngắn + dài, cho thấy trước phần thưởng |
| Thấy nhàm | Lựa chọn vô nghĩa / 1 cách thắng | Thêm đánh đổi (nhanh vs an toàn, vàng vs kinh nghiệm) |
| Bối rối, đi lạc | Thiếu điểm nhìn, mốc, đường dẫn | Đặt mốc cao, ánh sáng dẫn lối, "breadcrumb" (references/level-world.md) |
| Điều khiển "cứng", "trôi" | Gia tốc/ma sát/độ trễ sai | Chỉnh đường cong gia tốc, coyote time, buffer nhảy |
| Thắng mà không sướng | Thiếu phản hồi | Âm thanh + hạt + rung + chữ bay + dừng khung 50 ms |
| Học sinh bấm bừa đáp án | Câu hỏi là cửa chặn, sai không tốn gì | Câu hỏi thành công cụ, sai có hệ quả nhẹ + gợi ý |
| Điện thoại giật | Vượt ngân sách | references/programming.md mục hiệu năng |

## 4. Tham khảo chi tiết
- `references/lenses.md` — ~60 câu hỏi thấu kính theo nhóm (trải nghiệm, cơ chế, cân bằng, người chơi, thế giới, câu chuyện, giao diện, kinh doanh).
- `references/game-feel.md` — điều khiển, camera, "juice", âm thanh, số chuẩn.
- `references/level-world.md` — thiết kế màn, thế giới mở, dẫn hướng, kể chuyện bằng môi trường, nhịp độ.
- `references/systems-balance.md` — kinh tế, tiến trình, độ khó, phần thưởng, tâm lý động lực.
- `references/edu-games.md` — game học tập cho học sinh: lồng kiến thức, SDT, an toàn trẻ em.
- `references/programming.md` — mẫu lập trình game (vòng lặp, trạng thái, pool, lưới không gian, sự kiện, ECS) + three.js trên điện thoại.
- `references/playtest.md` — chơi thử, đo số, checklist phát hành.

## 5. Ràng buộc dự án (luôn giữ)
- Tỷ lệ vàng φ / Fibonacci / π cho mọi số đo, nhịp, cỡ chữ.
- Chỉ tài nguyên CC0/MIT, ghi CREDITS; không tên/thiết kế có bản quyền.
- Trẻ em: không chat tự do, không lootbox, không quảng cáo trong game, thanh toán sau cổng phụ huynh.
- Điện thoại tầm trung trước: ≤ 150 draw call, ≤ 300k tam giác, p99 < 50 ms.
