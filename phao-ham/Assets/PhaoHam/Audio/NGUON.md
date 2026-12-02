# Nguồn âm thanh & nhạc — Pháo Hạm

**Toàn bộ âm thanh và nhạc nền được tổng hợp bằng mã ngay khi chạy game.** Không dùng tệp âm thanh, mẫu (sample)
hay nhạc của bên thứ ba nào → không phát sinh nghĩa vụ giấy phép, dùng thương mại thoải mái, APK nhẹ hơn.

| Âm | Tệp mã | Cách tạo |
|---|---|---|
| Pháo bắn (`ban`) | `Scripts/AmThanh.cs` | tiếng nổ giòn (nhiễu lọc thông cao) + cú đấm trầm quét 90→38 Hz + ầm ì nhiễu nâu |
| Đạn rơi nước (`nuoc`) | `Scripts/AmThanh.cs` | nhiễu thông dải 900 Hz + “tõm” 70 Hz + 9 bọt sủi (sine quét lên) |
| Trúng gỗ (`trung`) | `Scripts/AmThanh.cs` | 7 mảnh vỡ thông dải + gõ gỗ 160/231 Hz + lách tách văng |
| Nảy đạn (`nay`) | `Scripts/AmThanh.cs` | “keng” kim loại (họa âm lệch 1250/1873 Hz) + rít quét xuống |
| Tàu nổ (`no`) | `Scripts/AmThanh.cs` | đấm siêu trầm 70→28 Hz + ầm ì dài + lách tách cháy |
| Sóng biển (`song`, lặp 8,4 s) | `Scripts/AmThanh.cs` | nhiễu nâu lọc 520 Hz, nhịp vỗ 4,2 s, bọt xì; nối vòng liền mạch |
| Gió (`gio`, lặp 10,4 s) | `Scripts/AmThanh.cs` | nhiễu qua bộ lọc trạng thái trượt chậm + tiếng hú nhẹ |
| Gỗ kẽo kẹt (`go`) | `Scripts/AmThanh.cs` | chuỗi xung ma sát (30→80→40 Hz) kích hai cộng hưởng gỗ 420/950 Hz |
| Đạn bay vèo qua (`veo`) | `Scripts/AmThanh.cs` | nhiễu thông dải trượt 1800→600 Hz + rít nhẹ; nguồn bám viên đạn nên Doppler là thật |
| Nước rẽ thân tàu (`songthan`, lặp 6,8 s) | `Scripts/AmThanh.cs` | nhiễu thông dải 380–800 Hz dao động + bọt; to theo tốc độ tàu |
| Chuông máy (`chuong`) | `Scripts/AmThanh.cs` | hai tiếng chuông họa âm 1 · 2,76 · 5,4 (Đô 6) khi đổi số |
| Thủy thủ hô (`ho1`–`ho3`) | `Scripts/AmThanh.cs` | tổng hợp formant (nguồn răng cưa + 3 bộ lọc cộng hưởng nguyên âm ô / a→ê / a), 3 giọng lệch nhau — **không dùng giọng người thật** |
| Giao diện (`bam`, `luot`, `trungdich`, `ha`, `canhbao`) | `Scripts/AmThanh.cs` | sine/nhiễu ngắn; `ha` = hợp âm chuông Rê trưởng |
| Nhạc cảng | `Scripts/NhacNen.cs` | sáng tác gốc: hò biển 6/8, Rê dorian — đàn hạc Karplus–Strong, sáo, đệm hợp âm, trống bodhrán |
| Nhạc trận | `Scripts/NhacNen.cs` | sáng tác gốc: 4/4 nhịp 132, Rê thứ — 2 lớp khớp nhịp: NỀN (đệm, bass dồn, ostinato gảy) + MẠNH (trống trận, kèn đồng) to theo cường độ giao tranh |

Giai điệu, hòa âm và tiết tấu đều là sáng tác gốc viết trong mã (không phỏng theo bài hát có bản quyền).

## Nếu sau này thêm tệp âm thanh ngoài
Chỉ dùng nguồn có giấy phép cho phép **dùng thương mại** và ghi vào bảng dưới đây:

| Tệp | Nguồn (URL) | Tác giả | Giấy phép | Ghi chú |
|---|---|---|---|---|
| _(chưa có)_ | | | | |

Nguồn gợi ý: Kenney.nl (CC0), freesound.org (chỉ lọc CC0 / CC-BY — CC-BY phải ghi tên tác giả), OpenGameArt (lọc CC0).
**Không** dùng CC-BY-NC (cấm thương mại) hay CC-BY-SA (buộc chia sẻ lại cùng giấy phép).
