# v81b · Kiểm vòng 2 (Antigravity)

- Việc `20261205-035515-kiem-tra-rubik-2d-v81b-toa-nha-kiem-vong-1-cham-muc`, gửi 06:25 (giờ VN). Lần đầu treo do canh-lib dùng sai mã model Opus;
  phiên chính sửa và giao lại 02:35Z. Antigravity (Opus) nộp `BAO-CAO-vong2.md`: **DIEM 9.0/10**, mục 2–7 = **48/52**, 0 lỗi nghiêm trọng, 0 lỗi console.

## 5 lỗi vòng 1
| Lỗi | Vòng 2 |
|---|---|
| Hộp thông gió mái bằng lặp dọc | Đạt |
| Gợi ý "Vào nhà · …" bị bảng hàng dưới đè | **Chưa đạt** → sửa dưới đây |
| 4 kiểu nhà lặp khắp đảo | Đạt (8 biến thể) |
| Cửa sổ tắt đèn ban đêm vẫn kính trời | Đạt |
| Mạch vữa gắt ở 390px | Đạt |

## Lỗi vòng 2 và cách sửa
- **Nên sửa · gợi ý "Vào nhà · …" không hiện khi đứng trước cửa.** Nguyên nhân (Antigravity chỉ đúng): mục gợi ý được `sp.push` bên trong `f()`
  — lúc đó vòng vẽ đã duyệt xong mảng `sp` nên mục mới không bao giờ được vẽ. Sửa ở `js/ext/v81b-build.js` (bọc `v65dStreetSprites`):
  tính `near` trong `PLOTS.forEach` và đẩy mục gợi ý thẳng vào `sp` trước khi sắp xếp (y = đáy lô + 4000 → vẽ sau mọi toà nhà/bảng tên).
- Kiểm: mô phỏng đoạn bọc với người chơi đứng trước cửa → vẽ đủ 2 chữ "Nhà của QA" và "Vào nhà · Phòng khách". Chưa xem trên trình duyệt thật
  (hook chia việc chặn Claude điều khiển trình duyệt) → nhờ Antigravity nhìn lại khi gộp.

## Còn lại (không chặn, để bản sau)
- Bóng đổ xuống đất dưới-phải toà nhà (mục 2, −1).
- Nhà 1 tầng giữ khuôn cũ: mái 64px gấp đôi tường 32px, lệch φ (mục 7, −1) — đổi khuôn sẽ xê dịch va chạm/cửa.
