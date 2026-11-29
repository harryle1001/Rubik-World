# Ghi chú chơi online (v77n) — Trường Rubik của Hà Quân

## 1. Bài học rút ra (có nguồn)

| Chủ đề | Bài học | Nguồn |
|---|---|---|
| Firestore và RTDB | Firestore tính tiền **theo lượt đọc/ghi**. Gói miễn phí cho **50.000 lượt đọc, 20.000 lượt ghi và 20.000 lượt xoá mỗi ngày**. RTDB tính theo **dung lượng tải** (miễn phí 1 GB lưu, 10 GB tải/tháng) và giới hạn **100 kết nối cùng lúc** ở gói Spark. Vị trí người chơi đổi liên tục nên hợp với RTDB hơn. | [Firestore pricing](https://firebase.google.com/docs/firestore/pricing), [RTDB billing](https://firebase.google.com/docs/database/usage/billing), [RTDB limits](https://firebase.google.com/docs/database/usage/limits), [Chọn CSDL](https://firebase.google.com/docs/database/rtdb-vs-firestore) |
| Cách tính lượt đọc khi nghe | Mỗi tài liệu được thêm hoặc đổi trong kết quả đang nghe tính **1 lượt đọc cho từng máy đang nghe**. Nếu mất kết nối quá 30 phút, lần nghe lại tính như truy vấn mới, tức là đọc lại tất cả. | [Firestore pricing](https://firebase.google.com/docs/firestore/pricing) |
| Có mặt (presence) | Firestore **không có sẵn** cơ chế báo ai đang online. RTDB có `onDisconnect()`: máy chủ tự xoá bản ghi khi tab đóng hoặc mất mạng. Ngoài ra RTDB có `.info/connected` để biết lúc mất mạng và lúc kết nối lại. | [Firestore presence](https://firebase.google.com/docs/firestore/solutions/presence), [RTDB offline](https://firebase.google.com/docs/database/web/offline-capabilities) |
| Giờ máy chủ | `.info/serverTimeOffset` cho biết đồng hồ máy lệch bao nhiêu so với máy chủ. Nhờ vậy đồng hồ máy lệch vài phút vẫn tính đúng. | [RTDB offline](https://firebase.google.com/docs/database/web/offline-capabilities) |
| Nội suy (interpolation) | Người khác được vẽ **lùi một chút về quá khứ** và đi trượt giữa hai điểm đã nhận được, không đoán trước. Độ trễ cần lớn hơn khoảng cách giữa hai lần gửi cộng độ chập chờn của mạng. | [Gambetta: Entity Interpolation](https://gabrielgambetta.com/entity-interpolation.html), [Client-side prediction](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html) |
| Chỉ nhận người ở gần | Chia bản đồ thành ô 1600×1600 và chỉ nghe 3×3 ô quanh mình. Người ở xa không tốn mạng. | Kỹ thuật "interest management" phổ biến; áp dụng theo cấu trúc đường dẫn của RTDB |
| Nén gói tin | Vị trí gửi thành một chuỗi ngắn `"x,y,d,cy,bt,t,mt"` (khoảng 40 byte). Diện mạo (khoảng 400 byte) **chỉ gửi khi thay đổi**, tách khỏi vị trí. RTDB tính cả phần đầu gói và SSL, nên càng gửi ít lần càng đỡ tốn. | [RTDB billing](https://firebase.google.com/docs/database/usage/billing) |
| Luật bảo mật | Mọi người phải đăng nhập (ẩn danh cũng được). Mỗi bạn chỉ ghi được bản ghi có tên bắt đầu bằng uid của mình. `.validate` giới hạn độ dài tên và kiểu dữ liệu. Luật không có tác dụng lọc dữ liệu. `.validate` không chạy khi xoá. | [Rules core syntax](https://firebase.google.com/docs/database/security/core-syntax), [Rules conditions](https://firebase.google.com/docs/database/security/rules-conditions) |

## 2. Số liệu đo trước và sau

Đo bằng Firebase Emulator: 3 người (riêng dòng cuối là 8 người), cùng đi 30 giây và cùng đứng 30 giây. Script đo nằm ở `tools/qa/v77n-net.js`. Số ghi/đọc là **của 1 người, tính mỗi phút**, chỉ đếm phần online (`rt_*`, `r1/*`).

| | Trước (Firestore, code cũ) | Sau, bản Firestore (v77n gộp và giữ nhịp) | Sau, bản RTDB (v77n + `fb-rtdb-room.js`) |
|---|---|---|---|
| Ghi khi **đi** | **175–193** | **61** | khoảng 210 lượt ghi rất nhỏ, khoảng 21 KB gửi lên mỗi phút (RTDB không tính tiền theo lượt) |
| Đọc/nhận khi **đi** (2 bạn cùng đi) | **524–557** | **182** | khoảng 390 gói nhỏ, khoảng 50 KB tải về mỗi phút |
| Ghi khi **đứng** | 4 (nhịp tim 25 giây; code cũ còn ghi lại mỗi 20 giây) | 2,7 | khoảng 1 (nhịp tim 60 giây, chỉ ghi một con số) |
| Thấy nhau lần đầu | dưới 1 giây | dưới 1 giây | dưới 0,3 giây |
| Vị trí nhận được chậm hơn thật | khoảng 30 px | khoảng 58 px (gửi 1 lần/giây) | **khoảng 21 px** |
| Độ trễ phát lại khi vẽ | 1,3 giây | 1,3 giây | **0,7 giây** |
| **Tắt tab → biến mất** | **khoảng 70 giây** | khoảng 70 giây | **0,3 giây** (onDisconnect) |
| Mất mạng 8 giây → có lại | khoảng 0,5–1,3 giây | khoảng 1,3 giây | khoảng 0,5–1 giây (tự ghi lại bản ghi) |
| Đồng hồ máy lệch hơn 70 giây | **không thấy nhau** (bridge so `at` bằng giờ máy, xem mục 4) | như trước | **vẫn thấy** (đã thử lệch ±3, ±4, ±5 phút) |
| 8 người, đồng hồ lệch ±5 phút | — | — | thấy nhau 2 chiều sau 3 giây; 0 lỗi console |
| FPS khi có 7 bạn trên màn | — | — | **60** (`tools/qa/v77n-fps.js`) |

Hạn mức miễn phí của Firestore, quy ra thời gian chơi:
- **Trước:** 1 bạn đi liên tục hết 20.000 lượt ghi/ngày sau khoảng **1 giờ 50 phút**. 3 bạn cùng đi hết 50.000 lượt đọc/ngày sau khoảng **30 phút**.
- **Sau (vẫn dùng Firestore):** ghi đủ cho khoảng 5,5 giờ đi. 3 bạn cùng đi thì đọc đủ khoảng 1,5 giờ.
- **RTDB:** không giới hạn lượt. 8 bạn **cùng đi liên tục** tốn khoảng 85 MB/giờ, nên 10 GB/tháng đủ cho khoảng **120 giờ**. Trẻ thường có lúc đứng, nên thực tế còn được nhiều hơn. Giới hạn cần để ý: **100 kết nối cùng lúc**.

## 3. Đã sửa gì

**Game (`js/ext/v77n-net.js`, đã có trong FILES):**
1. **Gộp presence.** Trước đây mở Đấu trường (`onlinePresence`) ghi đè mất vị trí, nên bạn kia thấy mình biến mất tới 20 giây. Ngược lại, đi lại thì xoá mất trạng thái "đang tìm trận". Giờ mỗi lần gửi đều là một bản đầy đủ.
2. **Chỉ còn một nhịp gửi.** Code cũ có 2 bộ đếm (1 giây và 0,5 giây) và còn ghi lại mỗi 20 giây dù đứng yên. Giờ bản Firestore gửi 1 lần/giây, bản RTDB 3 lần/giây, và đứng yên thì không gửi.
3. **Độ trễ phát lại** giảm xuống 0,7 giây khi chạy RTDB.

**Bản web (`net/fb-rtdb-room.js`, chép sang repo web):** room mới chạy trên RTDB, **cùng giao diện** `presence / onPeers / emit / on`:
- Chia phần "chậm" (tên, cấp, diện mạo, trạng thái Đấu trường, vị trí thô) và phần "nhanh" (vị trí).
- Chia ô 3×3, và `onDisconnect` tự xoá bản ghi.
- `onPeers` chỉ báo khi có người vào, ra hoặc đổi phần chậm. Vị trí được cập nhật thẳng vào đối tượng, nên game không phải vẽ lại danh sách 3 lần mỗi giây.
- Tự kết nối lại và ghi lại bản ghi. Nhịp tim nhẹ 60 giây: bản ghi nào không đập quá 150 giây là bóng ma, sẽ bị ẩn và dọn.
- Sự kiện có giờ máy chủ, tự xoá sau 20 giây.
- Đổi tài khoản thì xoá bản ghi cũ trước khi đổi uid.
- **RTDB chưa bật hoặc không vào được trong 6 giây thì tự dùng lại Firestore**, game vẫn chạy (đã thử).

**Luật bảo mật đề xuất:** `net/rtdb-rules.json`. Đã thử trên emulator: ghi đè bạn khác, giả vị trí bạn khác, ghi ngoài `r1`, đặt tên dài quá 24 ký tự đều **bị chặn**.

## 4. Lỗi còn lại ở `fb-bridge.js` (Firestore)

Chỉ ảnh hưởng khi chưa bật RTDB:
- `at: Date.now()` và phép so `now - at < 70000` đều dùng **giờ của từng máy**. Máy nào lệch đồng hồ hơn 70 giây thì **không thấy** bạn kia. Sự kiện cũng vậy: `where('at', '>', t0)` dùng giờ máy, nên máy chạy chậm giờ không nhận được lời mời.
- Cách sửa: dùng `HQFB.now()` (giờ máy chủ) cho `at`, `t0` và phép so.
- Khi mở, máy đọc **toàn bộ** `rt_presence`, kể cả bản ghi cũ tới 24 giờ, và mỗi bản ghi tính 1 lượt đọc. Nên dọn bản ghi cũ hơn 2 phút thay vì đợi 24 giờ.

## 5. Hướng dẫn chủ game bật Realtime Database (khoảng 5 phút)

1. Vào https://console.firebase.google.com và chọn dự án **haquan-rubikschool-2d**.
2. Ở cột trái, chọn **Build → Realtime Database** rồi bấm **Create Database**.
3. Ở mục vị trí, chọn **Singapore (asia-southeast1)** (gần Việt Nam nhất) rồi bấm **Next**.
4. Chọn **Start in locked mode** rồi bấm **Enable**.
5. Ở trên cùng sẽ hiện địa chỉ dạng `https://haquan-rubikschool-2d-default-rtdb.asia-southeast1.firebasedatabase.app`.
   - Nếu địa chỉ **khác**, gửi lại cho Claude để sửa dòng `DB_URL` trong `fb-rtdb-room.js`.
6. Mở thẻ **Rules**, xoá hết nội dung cũ, dán toàn bộ nội dung file `school/net/rtdb-rules.json`, rồi bấm **Publish**.
7. Kiểm tra lại: **Authentication → Sign-in method** phải đang bật **Anonymous** (bản web hiện đã dùng).
8. Bấm **"Đưa lên"** bản web có `fb-rtdb-room.js`. Mở game trên 2 máy. Ở cả hai máy, gõ `__hqNet.mode` vào Console phải ra `"rtdb"`.

Chưa làm các bước trên thì game vẫn chạy bằng Firestore như cũ, không hỏng gì.

## 6. Cách chạy lại bài đo

```
# 1. emulator (thư mục có firebase.json: database 9000, firestore 8080, auth 9099; rules = net/rtdb-rules.json)
npx firebase emulators:start --project demo-hq --only database,firestore,auth
# 2. máy chủ game
node tools/build/serve.js . 8754
# 3. đo (BRIDGE = bản js/fb-bridge.js của repo web; SDK = thư mục chứa firebase-*-compat.js 10.12.2)
NET=fs   OLD=1 N=3 node tools/qa/v77n-net.js     # trước
NET=fs         N=3 node tools/qa/v77n-net.js     # sau, Firestore
NET=rtdb N=8 SKEW=300000 node tools/qa/v77n-net.js   # sau, RTDB, 8 người, đồng hồ lệch ±5 phút
FALLBACK=1 NET=rtdb N=2 node tools/qa/v77n-net.js   # RTDB hỏng → tự về Firestore
N=7 node tools/qa/v77n-fps.js                     # FPS với 7 bạn trên màn
```
