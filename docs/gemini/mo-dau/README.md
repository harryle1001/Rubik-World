# Concept Mở Đầu (`mo-dau`) — Phiên A

Dùng cho: `client/js/island/intro.js`, `client/js/island/sample/plaza.js`, `client/js/island/sample/gate.js`, `client/js/island/layout.js` (trục mở đầu từ gốc cây bồ đề → bùng binh quảng trường tượng Rubik → khoảng đệm ≥ 10 m → cổng & ngôi trường).

| Ảnh | Dùng cho phần nào | Chi tiết bắt buộc phải dựng |
|---|---|---|
| `01-mo-dau-toan-canh.png` | Màn mở đầu (`intro.js`) + góc camera lúc vào game | • Nhân vật ngồi thiền trên chiếu cói ở bệ đá dưới gốc cây bồ đề (tiền cảnh trái 0,382), quay mặt nhìn thẳng sang đông.<br>• Trục nhìn thông thoáng tuyệt đối (bỏ cột sáng vàng, cây đa thô, biển chắn lối): thấy trọn **bùng binh quảng trường rộng** → **tượng Rubik** ở giữa → **khoảng sân ≥ 10 m** → **cổng Trường Rubik** → **Toà học tập 3 tầng** rộng bề thế.<br>• Camera đặt sau lưng chếch 15°, nhịp thiền 2,618 s (`φ²`) → đứng dậy 1,618 s (`φ`) → về góc chơi 1,618 s (`φ`). |
| `02-cay-bo-de-can-canh.png` | Cây bồ đề cổ thụ bên tây quảng trường | • Bệ đá tròn `stoneWarm` có viền bo; rễ nổi uốn lượn bám tự nhiên xuống bệ.<br>• Thân gỗ nâu ấm có nhánh chính phân tầng; tán lá hình tim vẽ tay nhiều lớp (`grass` sáng trên đỉnh, `leafD` mát bên dưới — tuyệt đối không dùng `Icosahedron` cục mịch).<br>• Chiếu cói nhỏ dưới gốc và đốm nắng xuyên kẽ lá. |
| `03-quang-truong-tuong-rubik.png` | Quảng trường bùng binh (`sample/plaza.js`) | • Tượng Rubik 3×3 (27 khối bo góc + 54 miếng dán lõm nhẹ) đặt trên bệ đá tròn 3 bậc ở chính giữa bùng binh.<br>• Nền lát đá khảm hướng dương Fibonacci đồng tâm (13 & 21 vòng xoắn), vòng đồng `brass`, 8 đèn lồng cột sắt cổ điển, 4 ghế đá cong, bồn hoa thấp ở rìa.<br>• Khoảng trống từ mép đông bùng binh tới bậc cổng trường **≥ 10 m**, không vật cản. |
