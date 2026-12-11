# Danh sách ô gạch & vật phẩm cần vẽ thêm cho bản đồ v86 (`assets/map-v86/`)

Hiện tại `assets/map-v86/tileset-tam-v86.png` (ô 16×16 px) ghép tạm từ các atlas đang có trong `assets/art-v83/*`. Để bản đồ trong nhà 3 bậc và 5 tầng hang đồng bộ nét pixel-art 3/4 ấm áp theo `docs/art-v83/DE-CHUNG.md`, đợt vẽ v86 cần bổ sung các ô dưới đây.

## 1. Gạch nền & tường trong nhà / hang (16×16 px, ghép liền mạch)
| Mã ô (tileset ID) | Tên cần vẽ | Nguồn tạm đang dùng | Mô tả vẽ mới |
|---|---|---|---|
| `0` | `san-go-choi` | `lake:cau-tau` | Sàn ván gỗ mộc ấm, vân gỗ nhẹ (chòi bậc 1) |
| `1` | `san-go-nha` | `picnic:ban-picnic` | Sàn gỗ đánh bóng màu mật ong ấm (nhà gỗ & nhà 2 tầng) |
| `2` | `san-gach-nha2` | `houses:cong-da` | Sàn gạch men kem-nâu nhạt cho khu bếp & đại sảnh |
| `3` | `tham-nha` | `hall:tham-do-cuon` | Bộ thảm dệt viền hoa văn (giữa + góc + cạnh 16×16) |
| `4` | `san-dat-hang` | `nature:hang-da` | Nền đất hang nâu sẫm ấm, 3 biến thể ngẫu nhiên đỡ lặp |
| `5` | `san-dat-hang-soi` | `nature:hang-da` + `houses:da-lat` | Nền đất hang rải đá cuội nhỏ |
| `6` | `san-da-hang` | `nature:da-vua` | Nền đá phiến hang sâu (tầng 3–5), tông xám lam dịu |
| `7` | `nuoc-ngam` | `nature:vung-nuoc` | Ô nước ngầm xanh ngọc có viền bờ đá nối liền |
| `8` | `tuong-go-than` | `lake:nha-go` | Tường ván gỗ đứng trong nhà (mặt trước) |
| `9` | `tuong-go-mai` | `lake:nha-go` | Viền nóc/xà gỗ tối ngăn cách khung phòng |
| `10` | `tuong-vach-kem` | `houses:nha-cam` | Tường vữa kem có chân gỗ ốp dưới (nhà 2 tầng) |
| `11` | `tuong-cua-so` | `houses:nha-do` + `nha-cam` | Cửa sổ gỗ trong nhà có ánh sáng ngày/đêm |
| `12` | `tuong-da-hang` | `nature:hang-da` | Bộ vách đá hang tự nhiên (mặt đứng + đỉnh vách) |
| `13` | `tuong-da-hang-reu` | `nature:cum-da-reu` | Vách đá hang bám rêu xanh (tầng 2, 4) |
| `14` | `san-nha-kinh` | `nature:bui-xanh` | Nền đất vườn + viền gạch cho góc nhà kính tầng 2 |

## 2. Cửa, cầu thang & điểm tương tác bắt buộc (`diem`)
| Mã ô | Tên cần vẽ | Nguồn tạm đang dùng | Kích thước | Mô tả vẽ mới |
|---|---|---|---|---|
| `15` | `tham-cua` | `houses:tham-chui-chan` | 32×16 | Thảm chùi chân trong nhà trước cửa ra vào |
| `16` | `cua-go-vao` | `houses:nha-do` | 16×24 | Cửa gỗ nhìn từ trong nhà |
| `17` | `cua-doi-vao` | `hall:cua-doi` | 32×24 | Cửa đôi gỗ lớn (nhà 2 tầng) |
| `18`, `86..` | `cua-hang-da` | `nature:hang-da` | 48×32 | Cửa hầm nhìn từ trong hang ra ánh sáng ngoài |
| `19`, `122` | `cau-thang-len` | `dalat:bac-da` | 32×32 | Cầu thang gỗ/đá đi lên tầng trên |
| `20`, `95` | `cau-thang-xuong` | `nha-cay:thang-day` + `thang-go-leo` | 16×32 | Ô cửa sàn có thang gỗ/thang dây đi xuống tầng hang |
| `48..49` | `tui-ngu` / `giuong-choi` | `lake:tui-ngu` | 32×16 | Giường rơm gỗ đơn giản cho chòi bậc 1 |
| `52..53` | `giuong-go` / `giuong-doi` | `cho-dem:ban-go-cho` + `dem-ngoi-do` + `khan-gap` | 32×32 | Giường gỗ ấm có gối chăn (nhà gỗ & nhà 2 tầng) |
| `50..51` | `bep-choi` | `lake:noi-treo` | 32×32 | Bếp củi gạch nhỏ gọn trong nhà (thay lửa trại ngoài trời) |
| `54..55` | `bep-nha` | `market:quay-banh` + `cho-dem:noi-nuoc-leo` | 32×32 | Bếp nấu + chậu rửa + tủ bếp gỗ |
| `21`, `22` | `thung-do` / `thung-bau` | `cho-dem:thung-go-cho` + `thung-da-xanh` | 16×16 | Rương gỗ trong nhà & rương kho báu nắp mở trong hang |
| `80..` | `tru-cau-do-rubik` | `rubik:ban-giao-vien-rubik` | 32×32 | Bệ đá cổ đặt khối Rubik phát sáng (mở cửa tầng hang) |

## 3. Quặng, đá quý & đồ nhà kính bổ sung cho hang & nhà bậc 3
- `quang-dong` (16×16): mỏ đá ánh cam đồng (tạm chưa có, hang tầng 1–2 đang dùng đá thường).
- `quang-sat` (16×16): mỏ đá ánh xám thép (hang tầng 2–3).
- `quang-vang` (16×16): mỏ đá ánh vàng kim (hang tầng 4–5).
- `pha-le-rubik` (16×16): cụm tinh thể pha lê 6 màu (hang tầng 5, đang tạm đặt `rubik-3x3`, `rubik-2x2`, `pyraminx`, `megaminx`).
- `chau-cay-nha-kinh` (16×16): chậu cây mini trồng trong nhà kính tầng 2 (đang tạm dùng `garden:nha-kinh` thu nhỏ + `farm:luong-ca-chua`).
